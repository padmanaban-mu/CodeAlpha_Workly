package com.workly.backend.project.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Locale;

public record AddProjectMemberRequest(
        @NotBlank(message = "Email is required.")
        @Email(message = "Email must be a valid email address.")
        @Size(max = 255, message = "Email must not exceed 255 characters.")
        String email
) {
    public AddProjectMemberRequest {
        email = email != null ? email.trim().toLowerCase(Locale.ROOT) : null;
    }
}
