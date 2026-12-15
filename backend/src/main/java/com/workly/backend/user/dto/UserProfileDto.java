package com.workly.backend.user.dto;

import com.workly.backend.user.User;
import java.time.Instant;
import java.util.UUID;

public record UserProfileDto(
        UUID id,
        String fullName,
        String email,
        String jobTitle,
        Instant createdAt,
        Instant updatedAt
) {
    public static UserProfileDto from(User user) {
        return new UserProfileDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getJobTitle(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
