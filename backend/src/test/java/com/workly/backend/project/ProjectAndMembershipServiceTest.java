package com.workly.backend.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.workly.backend.exception.BadRequestException;
import com.workly.backend.exception.ForbiddenOperationException;
import com.workly.backend.project.dto.CreateProjectRequest;
import com.workly.backend.project.dto.ProjectSummaryDto;
import com.workly.backend.project.dto.UpdateProjectRequest;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.user.User;
import com.workly.backend.user.UserRepository;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

class ProjectAndMembershipServiceTest {

    private ProjectRepository projectRepository;
    private ProjectMemberRepository projectMemberRepository;
    private TaskRepository taskRepository;
    private UserRepository userRepository;
    private ProjectService projectService;
    private ProjectMemberService projectMemberService;

    @BeforeEach
    void setUp() {
        projectRepository = mock(ProjectRepository.class);
        projectMemberRepository = mock(ProjectMemberRepository.class);
        taskRepository = mock(TaskRepository.class);
        userRepository = mock(UserRepository.class);
        ProjectAccessSupport accessSupport =
                new ProjectAccessSupport(projectRepository, projectMemberRepository);
        projectService = new ProjectService(
                projectRepository,
                projectMemberRepository,
                taskRepository,
                userRepository,
                accessSupport
        );
        projectMemberService = new ProjectMemberService(
                projectMemberRepository,
                taskRepository,
                userRepository,
                accessSupport
        );
    }

    @Test
    void transactionalAnnotationsAreConfiguredOnServiceMethods() throws NoSuchMethodException {
        Method createProject = ProjectService.class.getMethod(
                "createProject", UUID.class, CreateProjectRequest.class);
        Method listProjects = ProjectService.class.getMethod(
                "listProjects", UUID.class, int.class, int.class, Sort.class);
        Method updateProject = ProjectService.class.getMethod(
                "updateProject", UUID.class, UUID.class, UpdateProjectRequest.class);
        Method deleteProject = ProjectService.class.getMethod(
                "deleteProject", UUID.class, UUID.class);
        Method removeMember = ProjectMemberService.class.getMethod(
                "removeMember", UUID.class, UUID.class, UUID.class);

        assertThat(createProject.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(listProjects.getAnnotation(Transactional.class).readOnly()).isTrue();
        assertThat(updateProject.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(deleteProject.getAnnotation(Transactional.class).readOnly()).isFalse();
        assertThat(removeMember.getAnnotation(Transactional.class).readOnly()).isFalse();
    }

    @Test
    void createProjectPersistsProjectThenOwnerMembershipInOrder() throws Exception {
        UUID ownerId = UUID.randomUUID();
        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        when(userRepository.findById(ownerId)).thenReturn(Optional.of(owner));
        when(projectRepository.save(any(Project.class))).thenAnswer(inv -> {
            Project p = inv.getArgument(0);
            setField(p, "id", UUID.randomUUID());
            setField(p, "createdAt", Instant.now());
            setField(p, "updatedAt", Instant.now());
            return p;
        });
        when(projectMemberRepository.save(any(ProjectMember.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        ProjectSummaryDto result = projectService.createProject(
                ownerId,
                new CreateProjectRequest("WORKLY Core", "Main workspace")
        );

        assertThat(result.myRole()).isEqualTo(ProjectRole.OWNER);
        assertThat(result.memberCount()).isEqualTo(1L);

        InOrder order = inOrder(projectRepository, projectMemberRepository);
        order.verify(projectRepository).save(any(Project.class));
        order.verify(projectMemberRepository).save(any(ProjectMember.class));
    }

    @Test
    void createProjectPropagatesExceptionIfOwnerMembershipSaveFails() throws Exception {
        UUID ownerId = UUID.randomUUID();
        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        when(userRepository.findById(ownerId)).thenReturn(Optional.of(owner));
        when(projectRepository.save(any(Project.class))).thenAnswer(inv -> {
            Project p = inv.getArgument(0);
            setField(p, "id", UUID.randomUUID());
            return p;
        });
        when(projectMemberRepository.save(any(ProjectMember.class)))
                .thenThrow(new IllegalStateException("Simulated failure"));

        assertThatThrownBy(() -> projectService.createProject(
                ownerId,
                new CreateProjectRequest("WORKLY Core", null)
        )).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void removeMemberUnassignsTasksBeforeDeletingMembership() throws Exception {
        UUID ownerId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();

        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        User memberUser = userWithId(memberId, "Member", "member@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);

        ProjectMember ownerMembership = new ProjectMember(project, owner, ProjectRole.OWNER);
        ProjectMember memberMembership = new ProjectMember(project, memberUser, ProjectRole.MEMBER);

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(ownerMembership));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, memberId))
                .thenReturn(Optional.of(memberMembership));

        projectMemberService.removeMember(ownerId, projectId, memberId);

        InOrder order = inOrder(taskRepository, projectMemberRepository);
        order.verify(taskRepository).unassignTasksForMember(eq(projectId), eq(memberId), any(Instant.class));
        order.verify(projectMemberRepository).delete(memberMembership);
    }

    @Test
    void ownerCannotRemoveSelfFromProject() throws Exception {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);
        ProjectMember ownerMembership = new ProjectMember(project, owner, ProjectRole.OWNER);

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(ownerMembership));

        assertThatThrownBy(() -> projectMemberService.removeMember(ownerId, projectId, ownerId))
                .isInstanceOf(BadRequestException.class);

        verify(taskRepository, never()).unassignTasksForMember(any(), any(), any());
        verify(projectMemberRepository, never()).delete(any());
    }

    @Test
    void memberCannotRemoveSelfOrAnotherMember() throws Exception {
        UUID ownerId = UUID.randomUUID();
        UUID memberAId = UUID.randomUUID();
        UUID memberBId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();

        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        User memberA = userWithId(memberAId, "Member A", "a@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);
        ProjectMember membershipA = new ProjectMember(project, memberA, ProjectRole.MEMBER);

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, memberAId))
                .thenReturn(Optional.of(membershipA));

        assertThatThrownBy(() -> projectMemberService.removeMember(memberAId, projectId, memberAId))
                .isInstanceOf(ForbiddenOperationException.class);
        assertThatThrownBy(() -> projectMemberService.removeMember(memberAId, projectId, memberBId))
                .isInstanceOf(ForbiddenOperationException.class);

        verify(taskRepository, never()).unassignTasksForMember(any(), any(), any());
        verify(projectMemberRepository, never()).delete(any());
    }

    @Test
    void deleteProjectUsesBulkDeleteByProjectIdForOwnerOnly() throws Exception {
        UUID ownerId = UUID.randomUUID();
        UUID projectId = UUID.randomUUID();
        User owner = userWithId(ownerId, "Owner", "owner@workly.io");
        Project project = projectWithId(projectId, "WORKLY", owner);
        ProjectMember ownerMembership = new ProjectMember(project, owner, ProjectRole.OWNER);

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, ownerId))
                .thenReturn(Optional.of(ownerMembership));

        projectService.deleteProject(ownerId, projectId);

        verify(projectRepository).deleteByProjectId(projectId);
        verify(projectRepository, never()).delete(any());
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
