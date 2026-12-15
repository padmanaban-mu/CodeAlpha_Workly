package com.workly.backend.project.dto;

import com.workly.backend.project.ProjectRole;
import java.time.Instant;
import java.util.UUID;

public record ProjectSummaryDto(
        UUID id,
        String name,
        String description,
        ProjectRole myRole,
        long memberCount,
        long totalTaskCount,
        long completedTaskCount,
        Instant updatedAt
) {
}
