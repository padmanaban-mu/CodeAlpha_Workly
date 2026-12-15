package com.workly.backend.task.dto;

import com.workly.backend.user.User;
import java.util.UUID;

public record UserRefDto(UUID id, String fullName) {

    public static UserRefDto from(User user) {
        return user == null ? null : new UserRefDto(user.getId(), user.getFullName());
    }
}
