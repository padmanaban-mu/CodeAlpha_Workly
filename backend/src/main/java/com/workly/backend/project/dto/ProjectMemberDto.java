package com.workly.backend.project.dto;

import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.user.User;
import java.time.Instant;
import java.util.UUID;

public record ProjectMemberDto(
        UUID userId,
        String fullName,
        String email,
        String jobTitle,
        ProjectRole role,
        Instant joinedAt
) {
    public static ProjectMemberDto from(ProjectMember member) {
        User user = member.getUser();
        return new ProjectMemberDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getJobTitle(),
                member.getRole(),
                member.getJoinedAt()
        );
    }
}
