package com.workly.backend.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.workly.backend.comment.CommentRepository;
import com.workly.backend.common.PagedResponse;
import com.workly.backend.dashboard.dto.DashboardDto;
import com.workly.backend.exception.BadRequestException;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.project.ProjectService;
import com.workly.backend.project.dto.ProjectSummaryDto;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.task.TaskStatus;
import com.workly.backend.user.User;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

class DashboardServiceTest {

    private ProjectService projectService;
    private TaskRepository taskRepository;
    private CommentRepository commentRepository;
    private DashboardService dashboardService;

    @BeforeEach
    void setUp() {
        projectService = mock(ProjectService.class);
        taskRepository = mock(TaskRepository.class);
        commentRepository = mock(CommentRepository.class);
        dashboardService = new DashboardService(projectService, taskRepository, commentRepository);
    }

    @Test
    void serviceMethodsUseReadOnlyTransactions() throws NoSuchMethodException {
        Method getDashboard = DashboardService.class.getMethod("getDashboard", UUID.class);
        Method getAssigned = DashboardService.class.getMethod(
                "getAssignedTasks",
                UUID.class,
                TaskStatus.class,
                TaskPriority.class,
                LocalDate.class,
                int.class,
                int.class,
                Sort.class
        );

        assertThat(getDashboard.getAnnotation(Transactional.class).readOnly()).isTrue();
        assertThat(getAssigned.getAnnotation(Transactional.class).readOnly()).isTrue();
    }

    @Test
    void getDashboardReturnsZeroCountsForUserWithNoProjectsOrTasks() {
        UUID userId = UUID.randomUUID();
        when(projectService.listProjects(eq(userId), eq(0), eq(5), any(Sort.class)))
                .thenReturn(new PagedResponse<>(List.of(), 0, 5, 0, 0, false));
        when(taskRepository.countAssignedTasksByUserIdGroupedByStatus(userId)).thenReturn(List.of());
        when(taskRepository.findAssignedTasksForUser(eq(userId), any(), any(), any(), any(Pageable.class)))
                .thenReturn(Page.empty());

        DashboardDto result = dashboardService.getDashboard(userId);

        assertThat(result.summary().accessibleProjectsCount()).isZero();
        assertThat(result.summary().assignedToDoCount()).isZero();
        assertThat(result.summary().assignedInProgressCount()).isZero();
        assertThat(result.summary().assignedCompletedCount()).isZero();
        assertThat(result.recentProjects()).isEmpty();
        assertThat(result.assignedTasksPreview()).isEmpty();
    }

    @Test
    void getDashboardAggregatesStatsProjectsAndTaskPreviews() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();

        User user = new User("Alice", "alice@workly.io", "hash", null);
        setField(user, "id", userId);
        Project project = new Project("Website", "Desc", user);
        setField(project, "id", projectId);
        Task task = new Task(
                project,
                "Hero copy",
                null,
                TaskStatus.IN_PROGRESS,
                TaskPriority.HIGH,
                LocalDate.of(2026, 12, 20),
                user,
                user
        );
        setField(task, "id", taskId);
        setField(task, "updatedAt", Instant.now());

        ProjectSummaryDto projectSummary = new ProjectSummaryDto(
                projectId,
                "Website",
                "Desc",
                ProjectRole.OWNER,
                3,
                10,
                4,
                Instant.now()
        );
        when(projectService.listProjects(eq(userId), eq(0), eq(5), any(Sort.class)))
                .thenReturn(new PagedResponse<>(List.of(projectSummary), 0, 5, 2, 1, false));
        when(taskRepository.countAssignedTasksByUserIdGroupedByStatus(userId))
                .thenReturn(List.of(
                        new Object[]{TaskStatus.TO_DO, 4L},
                        new Object[]{TaskStatus.IN_PROGRESS, 2L},
                        new Object[]{TaskStatus.COMPLETED, 5L}
                ));
        when(taskRepository.findAssignedTasksForUser(eq(userId), any(), any(), any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(task)));
        when(commentRepository.countByTaskIds(List.of(taskId)))
                .thenReturn(List.<Object[]>of(new Object[]{taskId, 2L}));

        DashboardDto dto = dashboardService.getDashboard(userId);

        assertThat(dto.summary().accessibleProjectsCount()).isEqualTo(2);
        assertThat(dto.summary().assignedToDoCount()).isEqualTo(4);
        assertThat(dto.summary().assignedInProgressCount()).isEqualTo(2);
        assertThat(dto.summary().assignedCompletedCount()).isEqualTo(5);
        assertThat(dto.recentProjects()).hasSize(1);
        assertThat(dto.assignedTasksPreview()).hasSize(1);
        assertThat(dto.assignedTasksPreview().get(0).commentCount()).isEqualTo(2);
    }

    @Test
    void getAssignedTasksRejectsInvalidPaginationAndSortFields() {
        UUID userId = UUID.randomUUID();

        assertThatThrownBy(() -> dashboardService.getAssignedTasks(
                userId, null, null, null, -1, 20, Sort.unsorted()))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> dashboardService.getAssignedTasks(
                userId, null, null, null, 0, 101, Sort.unsorted()))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> dashboardService.getAssignedTasks(
                userId, null, null, null, 0, 20, Sort.by("passwordHash")))
                .isInstanceOf(BadRequestException.class);

        verify(taskRepository, never()).findAssignedTasksForUser(any(), any(), any(), any(), any());
    }

    private static void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
