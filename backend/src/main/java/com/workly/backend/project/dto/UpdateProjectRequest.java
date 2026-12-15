package com.workly.backend.project.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProjectRequest(
        @NotBlank(message = "Project name is required.")
        @Size(min = 2, max = 100, message = "Project name must be between 2 and 100 characters.")
        String name,

        @Size(max = 1000, message = "Project description must not exceed 1000 characters.")
        String description
) {
    public UpdateProjectRequest {
        name = name != null ? name.trim() : null;
        if (description != null) {
            String trimmed = description.trim();
            description = trimmed.isEmpty() ? null : trimmed;
        }
    }
}
