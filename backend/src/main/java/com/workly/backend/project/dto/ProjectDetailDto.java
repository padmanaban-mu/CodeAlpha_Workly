package com.workly.backend.project.dto;

import com.workly.backend.project.ProjectRole;
import java.time.Instant;
import java.util.UUID;

public record ProjectDetailDto(
        UUID id,
        String name,
        String description,
        ProjectRole myRole,
        ProjectOwnerDto owner,
        long memberCount,
        TaskCountsDto taskCounts,
        Instant createdAt,
        Instant updatedAt
) {
    public record ProjectOwnerDto(UUID id, String fullName, String email) {
    }

    public record TaskCountsDto(long toDo, long inProgress, long completed, long total) {
    }
}
