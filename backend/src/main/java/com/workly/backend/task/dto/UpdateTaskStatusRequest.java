package com.workly.backend.task.dto;

import com.workly.backend.task.TaskStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateTaskStatusRequest(
        @NotNull(message = "Task status is required.")
        TaskStatus status
) {
}
