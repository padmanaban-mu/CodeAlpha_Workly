package com.workly.backend.dashboard.dto;

import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import java.time.LocalDate;
import java.util.UUID;

public record AssignedTaskPreviewDto(
        UUID id,
        UUID projectId,
        String projectName,
        String title,
        TaskStatus status,
        TaskPriority priority,
        LocalDate dueDate,
        long commentCount
) {
    public static AssignedTaskPreviewDto from(Task task, long commentCount) {
        return new AssignedTaskPreviewDto(
                task.getId(),
                task.getProject().getId(),
                task.getProject().getName(),
                task.getTitle(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                commentCount
        );
    }
}
