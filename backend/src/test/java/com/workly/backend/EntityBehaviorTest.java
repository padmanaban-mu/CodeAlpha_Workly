package com.workly.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.workly.backend.comment.Comment;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import com.workly.backend.user.User;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EntityBehaviorTest {

    @Test
    void userLifecycleSetsTimestampsAndToStringDoesNotExposePasswordHash() throws Exception {
        User user = new User("Alice Example", "alice@workly.io", "$2a$10$secretBcryptHash", "Engineer");

        invokeLifecycleMethod(user, "onCreate");
        Instant createdAt = user.getCreatedAt();
        Instant updatedAt = user.getUpdatedAt();

        assertThat(createdAt).isNotNull();
        assertThat(updatedAt).isEqualTo(createdAt);

        invokeLifecycleMethod(user, "onUpdate");
        assertThat(user.getUpdatedAt()).isAfterOrEqualTo(createdAt);
        assertThat(user.getCreatedAt()).isEqualTo(createdAt);

        String representation = user.toString();
        assertThat(representation).doesNotContain("$2a$10$secretBcryptHash");
        assertThat(representation).doesNotContain("passwordHash");
    }

    @Test
    void projectMemberDefaultsToMemberRoleAndSetsJoinedAt() throws Exception {
        User user = new User("Bob Member", "bob@workly.io", "hash", null);
        Project project = new Project("WORKLY", "Project description", user);
        ProjectMember member = new ProjectMember(project, user, null);

        assertThat(member.getRole()).isEqualTo(ProjectRole.MEMBER);

        invokeLifecycleMethod(member, "onCreate");
        assertThat(member.getJoinedAt()).isNotNull();
    }

    @Test
    void taskDefaultsStatusAndPriorityAndAllowsUnassignedNullableFields() throws Exception {
        User creator = new User("Alice Owner", "alice@workly.io", "hash", null);
        Project project = new Project("WORKLY", null, creator);
        Task task = new Task(
                project,
                "Map JPA entities",
                null,
                null,
                null,
                LocalDate.of(2026, 12, 20),
                creator,
                null
        );

        assertThat(task.getStatus()).isEqualTo(TaskStatus.TO_DO);
        assertThat(task.getPriority()).isEqualTo(TaskPriority.MEDIUM);
        assertThat(task.getAssignee()).isNull();
        assertThat(task.getDueDate()).isEqualTo(LocalDate.of(2026, 12, 20));

        invokeLifecycleMethod(task, "onCreate");
        assertThat(task.getCreatedAt()).isNotNull();
        assertThat(task.getUpdatedAt()).isEqualTo(task.getCreatedAt());

        invokeLifecycleMethod(task, "onUpdate");
        assertThat(task.getUpdatedAt()).isAfterOrEqualTo(task.getCreatedAt());
    }

    @Test
    void commentLifecycleSetsCreatedAt() throws Exception {
        User author = new User("Alice Author", "alice@workly.io", "hash", null);
        Project project = new Project("WORKLY", null, author);
        Task task = new Task(project, "Task title", null, TaskStatus.IN_PROGRESS, TaskPriority.HIGH, null, author, author);
        Comment comment = new Comment(task, author, "Looks good!");

        invokeLifecycleMethod(comment, "onCreate");
        assertThat(comment.getCreatedAt()).isNotNull();
    }

    @Test
    void entityEqualsAndHashCodeUseIdSafelyWithoutTouchingRelationships() throws Exception {
        User u1 = new User("A", "a@workly.io", "h", null);
        User u2 = new User("B", "b@workly.io", "h", null);

        assertThat(u1).isEqualTo(u1);
        assertThat(u1).isNotEqualTo(u2);

        UUID sharedId = UUID.randomUUID();
        setId(u1, sharedId);
        setId(u2, sharedId);

        assertThat(u1).isEqualTo(u2);
        assertThat(u1.hashCode()).isEqualTo(u2.hashCode());
    }

    private static void invokeLifecycleMethod(Object target, String methodName) throws Exception {
        Method method = target.getClass().getDeclaredMethod(methodName);
        method.setAccessible(true);
        method.invoke(target);
    }

    private static void setId(Object target, UUID id) throws Exception {
        Field idField = target.getClass().getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(target, id);
    }
}
