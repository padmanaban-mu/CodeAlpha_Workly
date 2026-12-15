package com.workly.backend.task.dto;

import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TaskDetailDto(
        UUID id,
        UUID projectId,
        String projectName,
        String title,
        String description,
        TaskStatus status,
        TaskPriority priority,
        LocalDate dueDate,
        UserRefDto createdBy,
        UserRefDto assignee,
        long commentCount,
        boolean canDelete,
        Instant createdAt,
        Instant updatedAt
) {
    public static TaskDetailDto from(Task task, long commentCount, boolean canDelete) {
        return new TaskDetailDto(
                task.getId(),
                task.getProject().getId(),
                task.getProject().getName(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                UserRefDto.from(task.getCreatedBy()),
                UserRefDto.from(task.getAssignee()),
                commentCount,
                canDelete,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
