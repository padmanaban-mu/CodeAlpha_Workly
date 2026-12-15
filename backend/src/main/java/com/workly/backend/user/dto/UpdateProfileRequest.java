package com.workly.backend.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "Full name is required.")
        @Size(min = 2, max = 100, message = "Full name must be between 2 and 100 characters.")
        String fullName,

        @Size(max = 80, message = "Job title must not exceed 80 characters.")
        String jobTitle
) {
    public UpdateProfileRequest {
        fullName = fullName != null ? fullName.trim() : null;
        if (jobTitle != null) {
            String trimmed = jobTitle.trim();
            jobTitle = trimmed.isEmpty() ? null : trimmed;
        }
    }
}
