package com.workly.backend.project;

import com.workly.backend.common.PagedResponse;
import com.workly.backend.exception.BadRequestException;
import com.workly.backend.exception.UnauthorizedException;
import com.workly.backend.project.dto.CreateProjectRequest;
import com.workly.backend.project.dto.ProjectDetailDto;
import com.workly.backend.project.dto.ProjectDetailDto.ProjectOwnerDto;
import com.workly.backend.project.dto.ProjectDetailDto.TaskCountsDto;
import com.workly.backend.project.dto.ProjectSummaryDto;
import com.workly.backend.project.dto.UpdateProjectRequest;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.task.TaskStatus;
import com.workly.backend.user.User;
import com.workly.backend.user.UserRepository;
import java.util.EnumMap;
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

@Service
public class ProjectService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("updatedAt", "createdAt", "name");

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectAccessSupport accessSupport;

    public ProjectService(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            ProjectAccessSupport accessSupport
    ) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.accessSupport = accessSupport;
    }

    @Transactional
    public ProjectSummaryDto createProject(UUID currentUserId, CreateProjectRequest request) {
        User owner = userRepository.findById(currentUserId)
                .orElseThrow(() -> new UnauthorizedException(
                        "AUTHENTICATION_REQUIRED",
                        "Authentication is required to access this resource."
                ));

        Project project = new Project(request.name(), request.description(), owner);
        Project savedProject = projectRepository.save(project);

        ProjectMember ownerMembership = new ProjectMember(savedProject, owner, ProjectRole.OWNER);
        projectMemberRepository.save(ownerMembership);

        return new ProjectSummaryDto(
                savedProject.getId(),
                savedProject.getName(),
                savedProject.getDescription(),
                ProjectRole.OWNER,
                1L,
                0L,
                0L,
                savedProject.getUpdatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProjectSummaryDto> listProjects(
            UUID currentUserId,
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
        Pageable pageable = PageRequest.of(page, size, effectiveSort);
        Page<Project> projectPage = projectRepository.findAllAccessibleByUserId(currentUserId, pageable);

        if (projectPage.isEmpty()) {
            return PagedResponse.from(projectPage.map(p -> null));
        }

        List<UUID> projectIds = projectPage.getContent().stream().map(Project::getId).toList();
        Map<UUID, ProjectRole> rolesByProject = loadRolesByProject(currentUserId, projectIds);
        Map<UUID, Long> memberCountsByProject = loadMemberCountsByProject(projectIds);
        Map<UUID, EnumMap<TaskStatus, Long>> taskCountsByProject = loadTaskCountsByProject(projectIds);

        Page<ProjectSummaryDto> dtoPage = projectPage.map(project -> {
            UUID pid = project.getId();
            EnumMap<TaskStatus, Long> counts = taskCountsByProject.getOrDefault(
                    pid,
                    new EnumMap<>(TaskStatus.class)
            );
            long toDo = counts.getOrDefault(TaskStatus.TO_DO, 0L);
            long inProgress = counts.getOrDefault(TaskStatus.IN_PROGRESS, 0L);
            long completed = counts.getOrDefault(TaskStatus.COMPLETED, 0L);
            long totalTasks = toDo + inProgress + completed;

            return new ProjectSummaryDto(
                    pid,
                    project.getName(),
                    project.getDescription(),
                    rolesByProject.get(pid),
                    memberCountsByProject.getOrDefault(pid, 0L),
                    totalTasks,
                    completed,
                    project.getUpdatedAt()
            );
        });

        return PagedResponse.from(dtoPage);
    }

    @Transactional(readOnly = true)
    public ProjectDetailDto getProject(UUID currentUserId, UUID projectId) {
        Project project = accessSupport.findProjectOrThrow(projectId);
        ProjectMember membership = accessSupport.findMembershipOrThrow(projectId, currentUserId);
        return buildProjectDetailDto(project, membership.getRole());
    }

    @Transactional
    public ProjectDetailDto updateProject(
            UUID currentUserId,
            UUID projectId,
            UpdateProjectRequest request
    ) {
        Project project = accessSupport.findProjectOrThrow(projectId);
        ProjectMember membership = accessSupport.findMembershipOrThrow(projectId, currentUserId);
        accessSupport.requireOwner(membership, "Only the project owner can perform this action.");

        project.setName(request.name());
        project.setDescription(request.description());
        Project saved = projectRepository.saveAndFlush(project);
        return buildProjectDetailDto(saved, membership.getRole());
    }

    @Transactional
    public void deleteProject(UUID currentUserId, UUID projectId) {
        accessSupport.findProjectOrThrow(projectId);
        ProjectMember membership = accessSupport.findMembershipOrThrow(projectId, currentUserId);
        accessSupport.requireOwner(membership, "Only the project owner can perform this action.");

        projectRepository.deleteByProjectId(projectId);
    }

    private ProjectDetailDto buildProjectDetailDto(Project project, ProjectRole myRole) {
        UUID projectId = project.getId();
        long memberCount = projectMemberRepository.countByProjectId(projectId);
        EnumMap<TaskStatus, Long> counts = new EnumMap<>(TaskStatus.class);
        for (Object[] row : taskRepository.countByProjectIdGroupedByStatus(projectId)) {
            TaskStatus status = (TaskStatus) row[0];
            long count = ((Number) row[1]).longValue();
            counts.put(status, count);
        }

        long toDo = counts.getOrDefault(TaskStatus.TO_DO, 0L);
        long inProgress = counts.getOrDefault(TaskStatus.IN_PROGRESS, 0L);
        long completed = counts.getOrDefault(TaskStatus.COMPLETED, 0L);
        long total = toDo + inProgress + completed;

        User owner = project.getOwner();
        return new ProjectDetailDto(
                project.getId(),
                project.getName(),
                project.getDescription(),
                myRole,
                new ProjectOwnerDto(owner.getId(), owner.getFullName(), owner.getEmail()),
                memberCount,
                new TaskCountsDto(toDo, inProgress, completed, total),
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }

    private Map<UUID, ProjectRole> loadRolesByProject(UUID userId, List<UUID> projectIds) {
        Map<UUID, ProjectRole> map = new HashMap<>();
        for (ProjectMember pm : projectMemberRepository.findAllByUserIdAndProjectIdIn(userId, projectIds)) {
            map.put(pm.getProject().getId(), pm.getRole());
        }
        return map;
    }

    private Map<UUID, Long> loadMemberCountsByProject(List<UUID> projectIds) {
        Map<UUID, Long> map = new HashMap<>();
        for (Object[] row : projectMemberRepository.countByProjectIds(projectIds)) {
            map.put((UUID) row[0], ((Number) row[1]).longValue());
        }
        return map;
    }

    private Map<UUID, EnumMap<TaskStatus, Long>> loadTaskCountsByProject(List<UUID> projectIds) {
        Map<UUID, EnumMap<TaskStatus, Long>> map = new HashMap<>();
        for (Object[] row : taskRepository.countByProjectIdsAndStatus(projectIds)) {
            UUID pid = (UUID) row[0];
            TaskStatus status = (TaskStatus) row[1];
            long count = ((Number) row[2]).longValue();
            map.computeIfAbsent(pid, k -> new EnumMap<>(TaskStatus.class)).put(status, count);
        }
        return map;
    }

    private static Sort validateSort(Sort sort) {
        if (sort == null || sort.isUnsorted()) {
            return Sort.by(Sort.Direction.DESC, "updatedAt");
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
