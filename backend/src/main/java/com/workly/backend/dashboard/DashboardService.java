package com.workly.backend.dashboard;

import com.workly.backend.comment.CommentRepository;
import com.workly.backend.common.PagedResponse;
import com.workly.backend.dashboard.dto.AssignedTaskItemDto;
import com.workly.backend.dashboard.dto.AssignedTaskPreviewDto;
import com.workly.backend.dashboard.dto.DashboardDto;
import com.workly.backend.dashboard.dto.DashboardDto.DashboardSummaryDto;
import com.workly.backend.exception.BadRequestException;
import com.workly.backend.project.ProjectService;
import com.workly.backend.project.dto.ProjectSummaryDto;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.task.TaskStatus;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private static final int RECENT_PROJECTS_LIMIT = 5;
    private static final int ASSIGNED_PREVIEW_LIMIT = 5;
    private static final int MAX_PAGE_SIZE = 100;
    private static final Sort DEFAULT_MY_WORK_SORT = Sort.by(
            Sort.Order.asc("dueDate").nullsLast(),
            Sort.Order.desc("updatedAt")
    );
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "dueDate",
            "updatedAt",
            "createdAt",
            "priority",
            "status",
            "title"
    );

    private final ProjectService projectService;
    private final TaskRepository taskRepository;
    private final CommentRepository commentRepository;

    public DashboardService(
            ProjectService projectService,
            TaskRepository taskRepository,
            CommentRepository commentRepository
    ) {
        this.projectService = projectService;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
    }

    @Transactional(readOnly = true)
    public DashboardDto getDashboard(UUID currentUserId) {
        PagedResponse<ProjectSummaryDto> recentProjectsPage = projectService.listProjects(
                currentUserId,
                0,
                RECENT_PROJECTS_LIMIT,
                Sort.by(Sort.Direction.DESC, "updatedAt")
        );

        EnumMap<TaskStatus, Long> statusCounts = new EnumMap<>(TaskStatus.class);
        for (Object[] row : taskRepository.countAssignedTasksByUserIdGroupedByStatus(currentUserId)) {
            TaskStatus status = (TaskStatus) row[0];
            long count = ((Number) row[1]).longValue();
            statusCounts.put(status, count);
        }

        DashboardSummaryDto summary = new DashboardSummaryDto(
                recentProjectsPage.totalElements(),
                statusCounts.getOrDefault(TaskStatus.TO_DO, 0L),
                statusCounts.getOrDefault(TaskStatus.IN_PROGRESS, 0L),
                statusCounts.getOrDefault(TaskStatus.COMPLETED, 0L)
        );

        Page<Task> previewPage = taskRepository.findAssignedTasksForUser(
                currentUserId,
                null,
                null,
                null,
                PageRequest.of(0, ASSIGNED_PREVIEW_LIMIT, DEFAULT_MY_WORK_SORT)
        );

        List<AssignedTaskPreviewDto> previewItems = List.of();
        if (!previewPage.isEmpty()) {
            Map<UUID, Long> commentCounts = loadCommentCounts(previewPage.getContent());
            previewItems = previewPage.getContent().stream()
                    .map(task -> AssignedTaskPreviewDto.from(
                            task,
                            commentCounts.getOrDefault(task.getId(), 0L)
                    ))
                    .toList();
        }

        return new DashboardDto(summary, recentProjectsPage.items(), previewItems);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AssignedTaskItemDto> getAssignedTasks(
            UUID currentUserId,
            TaskStatus status,
            TaskPriority priority,
            LocalDate dueDate,
            int page,
            int size,
            Sort sort
    ) {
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
        Page<Task> taskPage = taskRepository.findAssignedTasksForUser(
                currentUserId,
                status,
                priority,
                dueDate,
                PageRequest.of(page, size, effectiveSort)
        );

        if (taskPage.isEmpty()) {
            return PagedResponse.from(taskPage.map(t -> null));
        }

        Map<UUID, Long> commentCounts = loadCommentCounts(taskPage.getContent());
        Page<AssignedTaskItemDto> dtoPage = taskPage.map(task ->
                AssignedTaskItemDto.from(task, commentCounts.getOrDefault(task.getId(), 0L))
        );
        return PagedResponse.from(dtoPage);
    }

    private Map<UUID, Long> loadCommentCounts(List<Task> tasks) {
        List<UUID> taskIds = tasks.stream().map(Task::getId).toList();
        Map<UUID, Long> map = new HashMap<>();
        for (Object[] row : commentRepository.countByTaskIds(taskIds)) {
            map.put((UUID) row[0], ((Number) row[1]).longValue());
        }
        return map;
    }

    private static Sort validateSort(Sort sort) {
        if (sort == null || sort.isUnsorted()) {
            return DEFAULT_MY_WORK_SORT;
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
