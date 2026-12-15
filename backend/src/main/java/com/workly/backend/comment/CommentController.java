package com.workly.backend.comment;

import com.workly.backend.comment.dto.CommentDto;
import com.workly.backend.comment.dto.CreateCommentRequest;
import com.workly.backend.common.PagedResponse;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.security.WorklyUserPrincipal;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping("/tasks/{taskId}/comments")
    public ResponseEntity<PagedResponse<CommentDto>> listTaskComments(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID taskId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(commentService.listTaskComments(userId, taskId, page, size));
    }

    @PostMapping("/tasks/{taskId}/comments")
    public ResponseEntity<CommentDto> createComment(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID taskId,
            @Valid @RequestBody CreateCommentRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(commentService.createComment(userId, taskId, request));
    }

    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID commentId
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        commentService.deleteComment(userId, commentId);
        return ResponseEntity.noContent().build();
    }
}
