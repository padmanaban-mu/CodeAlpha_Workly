package com.workly.backend.project;

import com.workly.backend.project.dto.AddProjectMemberRequest;
import com.workly.backend.project.dto.ProjectMemberDto;
import com.workly.backend.security.WorklyUserPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects/{projectId}/members")
public class ProjectMemberController {

    private final ProjectMemberService projectMemberService;

    public ProjectMemberController(ProjectMemberService projectMemberService) {
        this.projectMemberService = projectMemberService;
    }

    @GetMapping
    public ResponseEntity<List<ProjectMemberDto>> listMembers(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(projectMemberService.listMembers(userId, projectId));
    }

    @PostMapping
    public ResponseEntity<ProjectMemberDto> addMember(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId,
            @Valid @RequestBody AddProjectMemberRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectMemberService.addMember(userId, projectId, request));
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> removeMember(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId,
            @PathVariable UUID userId
    ) {
        UUID currentUserId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        projectMemberService.removeMember(currentUserId, projectId, userId);
        return ResponseEntity.noContent().build();
    }
}
