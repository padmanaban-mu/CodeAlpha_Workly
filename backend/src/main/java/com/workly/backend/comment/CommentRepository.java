package com.workly.backend.comment;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommentRepository extends JpaRepository<Comment, UUID> {

    @Query("""
            SELECT c
            FROM Comment c
            JOIN FETCH c.task t
            JOIN FETCH t.project
            JOIN FETCH c.author
            WHERE c.id = :commentId
            """)
    Optional<Comment> findByIdWithDetails(@Param("commentId") UUID commentId);

    @Query(
            value = """
                    SELECT c
                    FROM Comment c
                    JOIN FETCH c.author
                    WHERE c.task.id = :taskId
                    ORDER BY c.createdAt ASC
                    """,
            countQuery = """
                    SELECT COUNT(c)
                    FROM Comment c
                    WHERE c.task.id = :taskId
                    """
    )
    Page<Comment> findByTaskIdWithAuthor(@Param("taskId") UUID taskId, Pageable pageable);

    long countByTaskId(UUID taskId);

    @Query("""
            SELECT c.task.id, COUNT(c)
            FROM Comment c
            WHERE c.task.id IN :taskIds
            GROUP BY c.task.id
            """)
    List<Object[]> countByTaskIds(@Param("taskIds") Collection<UUID> taskIds);
}
