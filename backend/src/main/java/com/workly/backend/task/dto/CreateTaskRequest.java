package com.workly.backend.task.dto;

import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public record CreateTaskRequest(
        @NotBlank(message = "Task title is required.")
        @Size(min = 2, max = 160, message = "Task title must be between 2 and 160 characters.")
        String title,

        @Size(max = 4000, message = "Task description must not exceed 4000 characters.")
        String description,

        TaskStatus status,

        TaskPriority priority,

        LocalDate dueDate,

        UUID assigneeId
) {
    public CreateTaskRequest {
        title = title != null ? title.trim() : null;
        if (description != null) {
            String trimmed = description.trim();
            description = trimmed.isEmpty() ? null : trimmed;
        }
    }
}
