package com.workly.backend.user.dto;

import com.workly.backend.user.User;
import java.time.Instant;
import java.util.UUID;

public record UserSummaryDto(
        UUID id,
        String fullName,
        String email,
        String jobTitle,
        Instant createdAt
) {
    public static UserSummaryDto from(User user) {
        return new UserSummaryDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getJobTitle(),
                user.getCreatedAt()
        );
    }
}
