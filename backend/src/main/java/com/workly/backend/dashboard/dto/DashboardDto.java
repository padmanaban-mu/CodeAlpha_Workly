package com.workly.backend.dashboard.dto;

import com.workly.backend.project.dto.ProjectSummaryDto;
import java.util.List;

public record DashboardDto(
        DashboardSummaryDto summary,
        List<ProjectSummaryDto> recentProjects,
        List<AssignedTaskPreviewDto> assignedTasksPreview
) {
    public record DashboardSummaryDto(
            long accessibleProjectsCount,
            long assignedToDoCount,
            long assignedInProgressCount,
            long assignedCompletedCount
    ) {
    }
}
