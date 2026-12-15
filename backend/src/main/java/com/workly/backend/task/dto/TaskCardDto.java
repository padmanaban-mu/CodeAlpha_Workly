package com.workly.backend.task.dto;

import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TaskCardDto(
        UUID id,
        UUID projectId,
        String title,
        TaskStatus status,
        TaskPriority priority,
        LocalDate dueDate,
        UserRefDto assignee,
        UserRefDto createdBy,
        long commentCount,
        Instant createdAt,
        Instant updatedAt
) {
    public static TaskCardDto from(Task task, long commentCount) {
        return new TaskCardDto(
                task.getId(),
                task.getProject().getId(),
                task.getTitle(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                UserRefDto.from(task.getAssignee()),
                UserRefDto.from(task.getCreatedBy()),
                commentCount,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }
}
