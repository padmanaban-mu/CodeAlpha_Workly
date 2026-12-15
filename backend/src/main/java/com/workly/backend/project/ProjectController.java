package com.workly.backend.project;

import com.workly.backend.common.PagedResponse;
import com.workly.backend.project.dto.CreateProjectRequest;
import com.workly.backend.project.dto.ProjectDetailDto;
import com.workly.backend.project.dto.ProjectSummaryDto;
import com.workly.backend.project.dto.UpdateProjectRequest;
import com.workly.backend.security.WorklyUserPrincipal;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.SortDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @PostMapping
    public ResponseEntity<ProjectSummaryDto> createProject(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @Valid @RequestBody CreateProjectRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectService.createProject(userId, request));
    }

    @GetMapping
    public ResponseEntity<PagedResponse<ProjectSummaryDto>> listProjects(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @SortDefault(sort = "updatedAt", direction = Sort.Direction.DESC) Sort sort
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(projectService.listProjects(userId, page, size, sort));
    }

    @GetMapping("/{projectId}")
    public ResponseEntity<ProjectDetailDto> getProject(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(projectService.getProject(userId, projectId));
    }

    @PutMapping("/{projectId}")
    public ResponseEntity<ProjectDetailDto> updateProject(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId,
            @Valid @RequestBody UpdateProjectRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(projectService.updateProject(userId, projectId, request));
    }

    @DeleteMapping("/{projectId}")
    public ResponseEntity<Void> deleteProject(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        projectService.deleteProject(userId, projectId);
        return ResponseEntity.noContent().build();
    }
}
