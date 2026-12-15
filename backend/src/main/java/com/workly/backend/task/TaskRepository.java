package com.workly.backend.task;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, UUID>, TaskRepositoryCustom {

    @Query("""
            SELECT t
            FROM Task t
            JOIN FETCH t.project
            JOIN FETCH t.createdBy
            LEFT JOIN FETCH t.assignee
            WHERE t.id = :taskId
            """)
    Optional<Task> findByIdWithDetails(@Param("taskId") UUID taskId);

    @Query("""
            SELECT t.status, COUNT(t)
            FROM Task t
            JOIN ProjectMember pm ON pm.project = t.project AND pm.user.id = :userId
            WHERE t.assignee.id = :userId
            GROUP BY t.status
            """)
    List<Object[]> countAssignedTasksByUserIdGroupedByStatus(@Param("userId") UUID userId);

    @Query("""
            SELECT t.status, COUNT(t)
            FROM Task t
            WHERE t.project.id = :projectId
            GROUP BY t.status
            """)
    List<Object[]> countByProjectIdGroupedByStatus(@Param("projectId") UUID projectId);

    @Query("""
            SELECT t.project.id, t.status, COUNT(t)
            FROM Task t
            WHERE t.project.id IN :projectIds
            GROUP BY t.project.id, t.status
            """)
    List<Object[]> countByProjectIdsAndStatus(@Param("projectIds") Collection<UUID> projectIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE Task t
            SET t.assignee = null, t.updatedAt = :updatedAt
            WHERE t.project.id = :projectId AND t.assignee.id = :userId
            """)
    int unassignTasksForMember(
            @Param("projectId") UUID projectId,
            @Param("userId") UUID userId,
            @Param("updatedAt") Instant updatedAt
    );
}
