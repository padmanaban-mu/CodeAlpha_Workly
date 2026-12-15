package com.workly.backend.dashboard.dto;

import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record AssignedTaskItemDto(
        UUID id,
        UUID projectId,
        String projectName,
        String title,
        TaskStatus status,
        TaskPriority priority,
        LocalDate dueDate,
        long commentCount,
        Instant updatedAt
) {
    public static AssignedTaskItemDto from(Task task, long commentCount) {
        return new AssignedTaskItemDto(
                task.getId(),
                task.getProject().getId(),
                task.getProject().getName(),
                task.getTitle(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                commentCount,
                task.getUpdatedAt()
        );
    }
}
