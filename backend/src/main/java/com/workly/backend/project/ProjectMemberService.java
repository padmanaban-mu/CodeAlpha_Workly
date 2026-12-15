package com.workly.backend.project;

import com.workly.backend.exception.BadRequestException;
import com.workly.backend.exception.ConflictException;
import com.workly.backend.exception.ForbiddenOperationException;
import com.workly.backend.exception.ResourceNotFoundException;
import com.workly.backend.project.dto.AddProjectMemberRequest;
import com.workly.backend.project.dto.ProjectMemberDto;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.user.User;
import com.workly.backend.user.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectMemberService {

    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectAccessSupport accessSupport;

    public ProjectMemberService(
            ProjectMemberRepository projectMemberRepository,
            TaskRepository taskRepository,
            UserRepository userRepository,
            ProjectAccessSupport accessSupport
    ) {
        this.projectMemberRepository = projectMemberRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.accessSupport = accessSupport;
    }

    @Transactional(readOnly = true)
    public List<ProjectMemberDto> listMembers(UUID currentUserId, UUID projectId) {
        accessSupport.findProjectOrThrow(projectId);
        accessSupport.findMembershipOrThrow(projectId, currentUserId);

        return projectMemberRepository.findAllWithUserByProjectId(projectId).stream()
                .map(ProjectMemberDto::from)
                .toList();
    }

    @Transactional
    public ProjectMemberDto addMember(
            UUID currentUserId,
            UUID projectId,
            AddProjectMemberRequest request
    ) {
        Project project = accessSupport.findProjectOrThrow(projectId);
        ProjectMember callerMembership = accessSupport.findMembershipOrThrow(projectId, currentUserId);
        accessSupport.requireOwner(callerMembership, "Only the project owner can add members.");

        User targetUser = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "USER_NOT_FOUND",
                        "No registered WORKLY user found with that email address."
                ));

        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, targetUser.getId())) {
            throw new ConflictException(
                    "ALREADY_PROJECT_MEMBER",
                    "User is already a member of this project."
            );
        }

        ProjectMember newMember = new ProjectMember(project, targetUser, ProjectRole.MEMBER);
        ProjectMember savedMember = projectMemberRepository.save(newMember);
        return ProjectMemberDto.from(savedMember);
    }

    @Transactional
    public void removeMember(UUID currentUserId, UUID projectId, UUID targetUserId) {
        Project project = accessSupport.findProjectOrThrow(projectId);
        ProjectMember callerMembership = accessSupport.findMembershipOrThrow(projectId, currentUserId);
        accessSupport.requireOwner(callerMembership, "Only the project owner can remove members.");

        ProjectMember targetMembership = projectMemberRepository.findByProjectIdAndUserId(projectId, targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "RESOURCE_NOT_FOUND",
                        "Project member not found."
                ));

        if (targetMembership.getRole() == ProjectRole.OWNER
                || targetUserId.equals(project.getOwner().getId())) {
            throw new BadRequestException(
                    "INVALID_OPERATION",
                    "Project owner cannot be removed or leave without deleting the project."
            );
        }

        taskRepository.unassignTasksForMember(projectId, targetUserId, Instant.now());
        projectMemberRepository.delete(targetMembership);
    }
}
