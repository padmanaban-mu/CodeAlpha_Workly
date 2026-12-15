package com.workly.backend.task;

import com.workly.backend.comment.CommentRepository;
import com.workly.backend.common.PagedResponse;
import com.workly.backend.exception.BadRequestException;
import com.workly.backend.exception.ForbiddenOperationException;
import com.workly.backend.exception.ResourceNotFoundException;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.task.dto.CreateTaskRequest;
import com.workly.backend.task.dto.PatchTaskRequest;
import com.workly.backend.task.dto.TaskCardDto;
import com.workly.backend.task.dto.TaskDetailDto;
import com.workly.backend.task.dto.UpdateTaskRequest;
import com.workly.backend.task.dto.UpdateTaskStatusRequest;
import com.workly.backend.user.User;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class TaskService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt",
            "updatedAt",
            "dueDate",
            "priority",
            "status",
            "title"
    );

    private final TaskRepository taskRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final CommentRepository commentRepository;
    private final ProjectAccessSupport accessSupport;

    public TaskService(
            TaskRepository taskRepository,
            ProjectMemberRepository projectMemberRepository,
            CommentRepository commentRepository,
            ProjectAccessSupport accessSupport
    ) {
        this.taskRepository = taskRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.commentRepository = commentRepository;
        this.accessSupport = accessSupport;
    }

    @Transactional
    public TaskDetailDto createTask(UUID currentUserId, UUID projectId, CreateTaskRequest request) {
        Project project = accessSupport.findProjectOrThrow(projectId);
        ProjectMember callerMembership = accessSupport.findMembershipOrThrow(projectId, currentUserId);
        User creator = callerMembership.getUser();
        User assignee = resolveAssignee(projectId, request.assigneeId());

        Task task = new Task(
                project,
                request.title(),
                request.description(),
                request.status(),
                request.priority(),
                request.dueDate(),
                creator,
                assignee
        );
        Task savedTask = taskRepository.save(task);
        return TaskDetailDto.from(savedTask, 0L, true);
    }

    @Transactional(readOnly = true)
    public PagedResponse<TaskCardDto> listProjectTasks(
            UUID currentUserId,
            UUID projectId,
            TaskStatus status,
            TaskPriority priority,
            UUID assigneeId,
            int page,
            int size,
            Sort sort
    ) {
        accessSupport.findProjectOrThrow(projectId);
        accessSupport.findMembershipOrThrow(projectId, currentUserId);

        if (page < 0) {
            throw new BadRequestException("INVALID_REQUEST", "Page index must not be negative.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException(
                    "INVALID_REQUEST",
                    "Page size must be between 1 and " + MAX_PAGE_SIZE + "."
            );
        }

        Sort effectiveSort = validateSort(sort);
        Pageable pageable = PageRequest.of(page, size, effectiveSort);
        Page<Task> taskPage = taskRepository.findByProjectIdWithFilters(
                projectId,
                status,
                priority,
                assigneeId,
                pageable
        );

        if (taskPage.isEmpty()) {
            return PagedResponse.from(taskPage.map(t -> null));
        }

        List<UUID> taskIds = taskPage.getContent().stream().map(Task::getId).toList();
        Map<UUID, Long> commentCounts = loadCommentCounts(taskIds);

        Page<TaskCardDto> dtoPage = taskPage.map(task ->
                TaskCardDto.from(task, commentCounts.getOrDefault(task.getId(), 0L))
        );
        return PagedResponse.from(dtoPage);
    }

    @Transactional(readOnly = true)
    public TaskDetailDto getTask(UUID currentUserId, UUID taskId) {
        Task task = findTaskOrThrow(taskId);
        ProjectMember callerMembership =
                accessSupport.findMembershipOrThrow(task.getProject().getId(), currentUserId);
        return buildTaskDetailDto(task, callerMembership, currentUserId);
    }

    @Transactional
    public TaskDetailDto updateTask(UUID currentUserId, UUID taskId, UpdateTaskRequest request) {
        Task task = findTaskOrThrow(taskId);
        UUID projectId = task.getProject().getId();
        ProjectMember callerMembership = accessSupport.findMembershipOrThrow(projectId, currentUserId);
        User assignee = resolveAssignee(projectId, request.assigneeId());

        task.setTitle(request.title());
        task.setDescription(request.description());
        task.setStatus(request.status() != null ? request.status() : TaskStatus.TO_DO);
        task.setPriority(request.priority() != null ? request.priority() : TaskPriority.MEDIUM);
        task.setDueDate(request.dueDate());
        task.setAssignee(assignee);

        Task saved = taskRepository.saveAndFlush(task);
        return buildTaskDetailDto(saved, callerMembership, currentUserId);
    }

    @Transactional
    public TaskDetailDto patchTask(UUID currentUserId, UUID taskId, PatchTaskRequest request) {
        Task task = findTaskOrThrow(taskId);
        UUID projectId = task.getProject().getId();
        ProjectMember callerMembership = accessSupport.findMembershipOrThrow(projectId, currentUserId);

        if (request.isTitlePresent()) {
            if (!StringUtils.hasText(request.getTitle())) {
                throw new BadRequestException("VALIDATION_ERROR", "Task title must not be blank.");
            }
            task.setTitle(request.getTitle());
        }
        if (request.isDescriptionPresent()) {
            task.setDescription(request.getDescription());
        }
        if (request.isStatusPresent()) {
            if (request.getStatus() == null) {
                throw new BadRequestException("VALIDATION_ERROR", "Task status must not be null.");
            }
            task.setStatus(request.getStatus());
        }
        if (request.isPriorityPresent()) {
            if (request.getPriority() == null) {
                throw new BadRequestException("VALIDATION_ERROR", "Task priority must not be null.");
            }
            task.setPriority(request.getPriority());
        }
        if (request.isDueDatePresent()) {
            task.setDueDate(request.getDueDate());
        }
        if (request.isAssigneeIdPresent()) {
            task.setAssignee(resolveAssignee(projectId, request.getAssigneeId()));
        }

        Task saved = taskRepository.saveAndFlush(task);
        return buildTaskDetailDto(saved, callerMembership, currentUserId);
    }

    @Transactional
    public TaskDetailDto updateTaskStatus(
            UUID currentUserId,
            UUID taskId,
            UpdateTaskStatusRequest request
    ) {
        Task task = findTaskOrThrow(taskId);
        ProjectMember callerMembership =
                accessSupport.findMembershipOrThrow(task.getProject().getId(), currentUserId);

        task.setStatus(request.status());
        Task saved = taskRepository.saveAndFlush(task);
        return buildTaskDetailDto(saved, callerMembership, currentUserId);
    }

    @Transactional
    public void deleteTask(UUID currentUserId, UUID taskId) {
        Task task = findTaskOrThrow(taskId);
        ProjectMember callerMembership =
                accessSupport.findMembershipOrThrow(task.getProject().getId(), currentUserId);

        if (!canDeleteTask(task, callerMembership, currentUserId)) {
            throw new ForbiddenOperationException(
                    "ACCESS_DENIED",
                    "Project members can delete only tasks they created."
            );
        }

        taskRepository.delete(task);
    }

    private Task findTaskOrThrow(UUID taskId) {
        return taskRepository.findByIdWithDetails(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("RESOURCE_NOT_FOUND", "Task not found."));
    }

    private User resolveAssignee(UUID projectId, UUID assigneeId) {
        if (assigneeId == null) {
            return null;
        }
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, assigneeId)
                .orElseThrow(() -> new BadRequestException(
                        "INVALID_OPERATION",
                        "Assignee must be a current member of this project."
                ));
        return member.getUser();
    }

    private TaskDetailDto buildTaskDetailDto(
            Task task,
            ProjectMember callerMembership,
            UUID currentUserId
    ) {
        long commentCount = commentRepository.countByTaskId(task.getId());
        boolean canDelete = canDeleteTask(task, callerMembership, currentUserId);
        return TaskDetailDto.from(task, commentCount, canDelete);
    }

    private static boolean canDeleteTask(
            Task task,
            ProjectMember callerMembership,
            UUID currentUserId
    ) {
        return callerMembership.getRole() == ProjectRole.OWNER
                || task.getCreatedBy().getId().equals(currentUserId);
    }

    private Map<UUID, Long> loadCommentCounts(List<UUID> taskIds) {
        Map<UUID, Long> map = new HashMap<>();
        for (Object[] row : commentRepository.countByTaskIds(taskIds)) {
            map.put((UUID) row[0], ((Number) row[1]).longValue());
        }
        return map;
    }

    private static Sort validateSort(Sort sort) {
        if (sort == null || sort.isUnsorted()) {
            return Sort.by(Sort.Direction.DESC, "createdAt");
        }
        for (Sort.Order order : sort) {
            if (!ALLOWED_SORT_FIELDS.contains(order.getProperty())) {
                throw new BadRequestException(
                        "INVALID_REQUEST",
                        "Unsupported sort field: " + order.getProperty()
                );
            }
        }
        return sort;
    }
}
