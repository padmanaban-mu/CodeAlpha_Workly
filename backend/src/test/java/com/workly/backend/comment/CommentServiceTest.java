package com.workly.backend.comment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.workly.backend.comment.dto.CommentDto;
import com.workly.backend.comment.dto.CreateCommentRequest;
import com.workly.backend.common.PagedResponse;
import com.workly.backend.exception.ForbiddenOperationException;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRepository;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.task.TaskStatus;
import com.workly.backend.user.User;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;

class CommentServiceTest {

    private CommentRepository commentRepository;
    private TaskRepository taskRepository;
    private ProjectRepository projectRepository;
    private ProjectMemberRepository projectMemberRepository;
    private CommentService commentService;

    @BeforeEach
    void setUp() {
        commentRepository = mock(CommentRepository.class);
        taskRepository = mock(TaskRepository.class);
        projectRepository = mock(ProjectRepository.class);
        projectMemberRepository = mock(ProjectMemberRepository.class);
        ProjectAccessSupport accessSupport =
                new ProjectAccessSupport(projectRepository, projectMemberRepository);
        commentService = new CommentService(
                commentRepository,
                taskRepository,
                projectMemberRepository,
                accessSupport
        );
    }

    @Test
    void transactionalAnnotationsAreConfiguredOnCommentServiceMethods() throws NoSuchMethodException {
        Method listMethod = CommentService.class.getMethod(
                "listTaskComments", UUID.class, UUID.class, int.class, int.class);
        Method createMethod = CommentService.class.getMethod(
                "createComment", UUID.class, UUID.class, CreateCommentRequest.class);
        Method deleteMethod = CommentService.class.getMethod(
                "deleteComment", UUID.class, UUID.class);

        assertThat(listMethod.getAnnotation(Transactional.class).readOnly()).isTrue();
        assertThat(createMethod.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(deleteMethod.getAnnotation(Transactional.class).readOnly()).isFalse();
    }

    @Test
    void memberCannotDeleteAnotherMembersCommentButOwnerCan() throws Exception {
        UUID projectId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        UUID authorId = UUID.randomUUID();
        UUID otherMemberId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();
        UUID commentId = UUID.randomUUID();

        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        User author = userWithId(authorId, "Author", "author@workly.io");
        User otherMember = userWithId(otherMemberId, "Other", "other@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);
        Task task = taskWithId(taskId, project, owner);
        Comment comment = commentWithId(commentId, task, author, "Author comment");

        when(commentRepository.findByIdWithDetails(commentId)).thenReturn(Optional.of(comment));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, otherMemberId))
                .thenReturn(Optional.of(new ProjectMember(project, otherMember, ProjectRole.MEMBER)));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(new ProjectMember(project, owner, ProjectRole.OWNER)));

        assertThatThrownBy(() -> commentService.deleteComment(otherMemberId, commentId))
                .isInstanceOf(ForbiddenOperationException.class);
        verify(commentRepository, never()).delete(any());

        commentService.deleteComment(ownerId, commentId);
        verify(commentRepository).delete(comment);
    }

    @Test
    void listCommentsHandlesFormerProjectMemberAuthorsSafely() throws Exception {
        UUID projectId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        UUID formerMemberId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();

        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        User formerMember = userWithId(formerMemberId, "Former Member", "former@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);
        Task task = taskWithId(taskId, project, owner);
        Comment commentByFormer = commentWithId(UUID.randomUUID(), task, formerMember, "Old note");

        when(taskRepository.findByIdWithDetails(taskId)).thenReturn(Optional.of(task));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(new ProjectMember(project, owner, ProjectRole.OWNER)));
        when(commentRepository.findByTaskIdWithAuthor(eq(taskId), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(commentByFormer)));
        when(projectMemberRepository.findAllByProjectIdAndUserIdIn(eq(projectId), any()))
                .thenReturn(List.of());

        PagedResponse<CommentDto> page = commentService.listTaskComments(ownerId, taskId, 0, 50);

        assertThat(page.items()).hasSize(1);
        assertThat(page.items().get(0).author().fullName()).isEqualTo("Former Member");
        assertThat(page.items().get(0).author().role()).isNull();
        assertThat(page.items().get(0).canDelete()).isTrue();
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

    private static Task taskWithId(UUID id, Project project, User creator) throws Exception {
        Task task = new Task(
                project,
                "Task",
                null,
                TaskStatus.TO_DO,
                TaskPriority.MEDIUM,
                null,
                creator,
                null
        );
        setField(task, "id", id);
        return task;
    }

    private static Comment commentWithId(UUID id, Task task, User author, String content)
            throws Exception {
        Comment comment = new Comment(task, author, content);
        setField(comment, "id", id);
        setField(comment, "createdAt", Instant.now());
        return comment;
    }

    private static void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
