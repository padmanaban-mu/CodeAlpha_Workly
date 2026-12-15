package com.workly.backend.dashboard;

import com.workly.backend.common.PagedResponse;
import com.workly.backend.dashboard.dto.AssignedTaskItemDto;
import com.workly.backend.dashboard.dto.DashboardDto;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.security.WorklyUserPrincipal;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardDto> getDashboard(
            @AuthenticationPrincipal WorklyUserPrincipal principal
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(dashboardService.getDashboard(userId));
    }

    @GetMapping("/tasks/assigned")
    public ResponseEntity<PagedResponse<AssignedTaskItemDto>> getAssignedTasks(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Sort sort
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(dashboardService.getAssignedTasks(
                userId,
                status,
                priority,
                dueDate,
                page,
                size,
                sort
        ));
    }
}
