package com.workly.backend.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.workly.backend.comment.CommentRepository;
import com.workly.backend.exception.BadRequestException;
import com.workly.backend.exception.ForbiddenOperationException;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRepository;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.task.dto.CreateTaskRequest;
import com.workly.backend.task.dto.PatchTaskRequest;
import com.workly.backend.task.dto.TaskDetailDto;
import com.workly.backend.task.dto.UpdateTaskRequest;
import com.workly.backend.task.dto.UpdateTaskStatusRequest;
import com.workly.backend.user.User;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

class TaskServiceTest {

    private TaskRepository taskRepository;
    private ProjectRepository projectRepository;
    private ProjectMemberRepository projectMemberRepository;
    private CommentRepository commentRepository;
    private TaskService taskService;

    @BeforeEach
    void setUp() {
        taskRepository = mock(TaskRepository.class);
        projectRepository = mock(ProjectRepository.class);
        projectMemberRepository = mock(ProjectMemberRepository.class);
        commentRepository = mock(CommentRepository.class);
        ProjectAccessSupport accessSupport =
                new ProjectAccessSupport(projectRepository, projectMemberRepository);
        taskService = new TaskService(
                taskRepository,
                projectMemberRepository,
                commentRepository,
                accessSupport
        );
    }

    @Test
    void transactionalAnnotationsAreConfiguredOnTaskServiceMethods() throws NoSuchMethodException {
        Method createTask = TaskService.class.getMethod(
                "createTask", UUID.class, UUID.class, CreateTaskRequest.class);
        Method listTasks = TaskService.class.getMethod(
                "listProjectTasks",
                UUID.class,
                UUID.class,
                TaskStatus.class,
                TaskPriority.class,
                UUID.class,
                int.class,
                int.class,
                Sort.class
        );
        Method updateTask = TaskService.class.getMethod(
                "updateTask", UUID.class, UUID.class, UpdateTaskRequest.class);
        Method patchTask = TaskService.class.getMethod(
                "patchTask", UUID.class, UUID.class, PatchTaskRequest.class);
        Method updateStatus = TaskService.class.getMethod(
                "updateTaskStatus", UUID.class, UUID.class, UpdateTaskStatusRequest.class);
        Method deleteTask = TaskService.class.getMethod("deleteTask", UUID.class, UUID.class);

        assertThat(createTask.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(listTasks.getAnnotation(Transactional.class).readOnly()).isTrue();
        assertThat(updateTask.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(patchTask.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(updateStatus.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(deleteTask.getAnnotation(Transactional.class).readOnly()).isFalse();
    }

    @Test
    void createTaskRejectsNonMemberAssigneeWithoutSavingTask() throws Exception {
        UUID projectId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        UUID outsiderId = UUID.randomUUID();

        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);
        ProjectMember ownerMembership = new ProjectMember(project, owner, ProjectRole.OWNER);

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(ownerMembership));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, outsiderId))
                .thenReturn(Optional.empty());

        CreateTaskRequest request = new CreateTaskRequest(
                "Assign task",
                null,
                TaskStatus.TO_DO,
                TaskPriority.HIGH,
                null,
                outsiderId
        );

        assertThatThrownBy(() -> taskService.createTask(ownerId, projectId, request))
                .isInstanceOf(BadRequestException.class);
        verify(taskRepository, never()).save(any());
    }

    @Test
    void patchTaskPreservesOmittedFieldsWhileClearingExplicitNullAssignee() throws Exception {
        UUID projectId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();

        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);
        ProjectMember ownerMembership = new ProjectMember(project, owner, ProjectRole.OWNER);

        Task task = new Task(
                project,
                "Original title",
                "Original description",
                TaskStatus.TO_DO,
                TaskPriority.HIGH,
                LocalDate.of(2026, 12, 25),
                owner,
                owner
        );
        setField(task, "id", taskId);
        setField(task, "createdAt", Instant.now());
        setField(task, "updatedAt", Instant.now());

        when(taskRepository.findByIdWithDetails(taskId)).thenReturn(Optional.of(task));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(ownerMembership));
        when(taskRepository.saveAndFlush(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));
        when(commentRepository.countByTaskId(taskId)).thenReturn(3L);

        PatchTaskRequest patch = new PatchTaskRequest();
        patch.setStatus(TaskStatus.IN_PROGRESS);
        patch.setAssigneeId(null);

        TaskDetailDto updated = taskService.patchTask(ownerId, taskId, patch);

        assertThat(updated.title()).isEqualTo("Original title");
        assertThat(updated.description()).isEqualTo("Original description");
        assertThat(updated.priority()).isEqualTo(TaskPriority.HIGH);
        assertThat(updated.dueDate()).isEqualTo(LocalDate.of(2026, 12, 25));
        assertThat(updated.status()).isEqualTo(TaskStatus.IN_PROGRESS);
        assertThat(updated.assignee()).isNull();
        assertThat(updated.commentCount()).isEqualTo(3L);
    }

    @Test
    void memberCannotDeleteAnotherMembersTaskButOwnerCan() throws Exception {
        UUID projectId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        UUID creatorId = UUID.randomUUID();
        UUID otherMemberId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();

        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        User creator = userWithId(creatorId, "Creator", "creator@workly.io");
        User otherMember = userWithId(otherMemberId, "Other", "other@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);

        Task task = new Task(
                project,
                "Creator task",
                null,
                TaskStatus.TO_DO,
                TaskPriority.MEDIUM,
                null,
                creator,
                null
        );
        setField(task, "id", taskId);

        when(taskRepository.findByIdWithDetails(taskId)).thenReturn(Optional.of(task));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, otherMemberId))
                .thenReturn(Optional.of(new ProjectMember(project, otherMember, ProjectRole.MEMBER)));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(new ProjectMember(project, owner, ProjectRole.OWNER)));

        assertThatThrownBy(() -> taskService.deleteTask(otherMemberId, taskId))
                .isInstanceOf(ForbiddenOperationException.class);
        verify(taskRepository, never()).delete(any());

        taskService.deleteTask(ownerId, taskId);
        verify(taskRepository).delete(task);
    }

    private static User userWithId(UUID id, String fullName, String email) throws Exception {
        User user = new User(fullName, email, "hash", null);
        setField(user, "id", id);
        return user;
    }

    private static Project projectWithId(UUID id, String name, User owner) throws Exception {
        Project project = new Project(name, null, owner);
        setField(project, "id", id);
        return project;
    }

    private static void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
