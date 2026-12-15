package com.workly.backend.comment.dto;

import com.workly.backend.comment.Comment;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.user.User;
import java.time.Instant;
import java.util.UUID;

public record CommentDto(
        UUID id,
        UUID taskId,
        String content,
        CommentAuthorDto author,
        boolean canDelete,
        Instant createdAt
) {
    public record CommentAuthorDto(UUID id, String fullName, ProjectRole role) {
    }

    public static CommentDto from(Comment comment, ProjectRole authorRole, boolean canDelete) {
        User author = comment.getAuthor();
        return new CommentDto(
                comment.getId(),
                comment.getTask().getId(),
                comment.getContent(),
                new CommentAuthorDto(author.getId(), author.getFullName(), authorRole),
                canDelete,
                comment.getCreatedAt()
        );
    }
}
