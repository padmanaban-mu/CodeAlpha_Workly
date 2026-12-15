package com.workly.backend.comment;

import com.workly.backend.comment.dto.CommentDto;
import com.workly.backend.comment.dto.CreateCommentRequest;
import com.workly.backend.common.PagedResponse;
import com.workly.backend.exception.BadRequestException;
import com.workly.backend.exception.ForbiddenOperationException;
import com.workly.backend.exception.ResourceNotFoundException;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

    private static final int MAX_PAGE_SIZE = 100;

    private final CommentRepository commentRepository;
    private final TaskRepository taskRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectAccessSupport accessSupport;

    public CommentService(
            CommentRepository commentRepository,
            TaskRepository taskRepository,
            ProjectMemberRepository projectMemberRepository,
            ProjectAccessSupport accessSupport
    ) {
        this.commentRepository = commentRepository;
        this.taskRepository = taskRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.accessSupport = accessSupport;
    }

    @Transactional(readOnly = true)
    public PagedResponse<CommentDto> listTaskComments(
            UUID currentUserId,
            UUID taskId,
            int page,
            int size
    ) {
        Task task = findTaskOrThrow(taskId);
        UUID projectId = task.getProject().getId();
        ProjectMember callerMembership = accessSupport.findMembershipOrThrow(projectId, currentUserId);

        if (page < 0) {
            throw new BadRequestException("INVALID_REQUEST", "Page index must not be negative.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException(
                    "INVALID_REQUEST",
                    "Page size must be between 1 and " + MAX_PAGE_SIZE + "."
            );
        }

        Page<Comment> commentPage =
                commentRepository.findByTaskIdWithAuthor(taskId, PageRequest.of(page, size));
        if (commentPage.isEmpty()) {
            return PagedResponse.from(commentPage.map(c -> null));
        }

        List<UUID> authorIds = commentPage.getContent().stream()
                .map(c -> c.getAuthor().getId())
                .distinct()
                .toList();
        Map<UUID, ProjectRole> rolesByAuthorId = loadRolesByAuthorId(projectId, authorIds);

        Page<CommentDto> dtoPage = commentPage.map(comment -> {
            UUID authorId = comment.getAuthor().getId();
            ProjectRole authorRole = rolesByAuthorId.get(authorId);
            boolean canDelete = canDeleteComment(comment, callerMembership, currentUserId);
            return CommentDto.from(comment, authorRole, canDelete);
        });

        return PagedResponse.from(dtoPage);
    }

    @Transactional
    public CommentDto createComment(
            UUID currentUserId,
            UUID taskId,
            CreateCommentRequest request
    ) {
        Task task = findTaskOrThrow(taskId);
        ProjectMember callerMembership =
                accessSupport.findMembershipOrThrow(task.getProject().getId(), currentUserId);

        Comment comment = new Comment(task, callerMembership.getUser(), request.content());
        Comment saved = commentRepository.save(comment);
        return CommentDto.from(saved, callerMembership.getRole(), true);
    }

    @Transactional
    public void deleteComment(UUID currentUserId, UUID commentId) {
        Comment comment = commentRepository.findByIdWithDetails(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("RESOURCE_NOT_FOUND", "Comment not found."));

        ProjectMember callerMembership = accessSupport.findMembershipOrThrow(
                comment.getTask().getProject().getId(),
                currentUserId
        );

        if (!canDeleteComment(comment, callerMembership, currentUserId)) {
            throw new ForbiddenOperationException(
                    "ACCESS_DENIED",
                    "Only the comment author or project owner can delete this comment."
            );
        }

        commentRepository.delete(comment);
    }

    private Task findTaskOrThrow(UUID taskId) {
        return taskRepository.findByIdWithDetails(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("RESOURCE_NOT_FOUND", "Task not found."));
    }

    private Map<UUID, ProjectRole> loadRolesByAuthorId(UUID projectId, List<UUID> authorIds) {
        Map<UUID, ProjectRole> roles = new HashMap<>();
        for (ProjectMember member : projectMemberRepository.findAllByProjectIdAndUserIdIn(projectId, authorIds)) {
            roles.put(member.getUser().getId(), member.getRole());
        }
        return roles;
    }

    private static boolean canDeleteComment(
            Comment comment,
            ProjectMember callerMembership,
            UUID currentUserId
    ) {
        return callerMembership.getRole() == ProjectRole.OWNER
                || comment.getAuthor().getId().equals(currentUserId);
    }
}
