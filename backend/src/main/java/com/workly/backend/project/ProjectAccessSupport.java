package com.workly.backend.project;

import com.workly.backend.exception.ForbiddenOperationException;
import com.workly.backend.exception.ResourceNotFoundException;
import com.workly.backend.exception.UnauthorizedException;
import com.workly.backend.security.WorklyUserPrincipal;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class ProjectAccessSupport {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;

    public ProjectAccessSupport(
            ProjectRepository projectRepository,
            ProjectMemberRepository projectMemberRepository
    ) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
    }

    public Project findProjectOrThrow(UUID projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("RESOURCE_NOT_FOUND", "Project not found."));
    }

    public ProjectMember findMembershipOrThrow(UUID projectId, UUID userId) {
        return projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ForbiddenOperationException(
                        "ACCESS_DENIED",
                        "You do not have permission to access this project."
                ));
    }

    public void requireOwner(ProjectMember membership, String message) {
        if (membership.getRole() != ProjectRole.OWNER) {
            throw new ForbiddenOperationException("ACCESS_DENIED", message);
        }
    }

    public static UUID requireAuthenticatedUserId(WorklyUserPrincipal principal) {
        if (principal == null) {
            throw new UnauthorizedException(
                    "AUTHENTICATION_REQUIRED",
                    "Authentication is required to access this resource."
            );
        }
        return principal.getId();
    }
}
