package com.workly.backend.project;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, UUID> {

    Optional<ProjectMember> findByProjectIdAndUserId(UUID projectId, UUID userId);

    boolean existsByProjectIdAndUserId(UUID projectId, UUID userId);

    long countByProjectId(UUID projectId);

    @Query("""
            SELECT pm
            FROM ProjectMember pm
            JOIN FETCH pm.user
            WHERE pm.project.id = :projectId
            ORDER BY pm.joinedAt ASC
            """)
    List<ProjectMember> findAllWithUserByProjectId(@Param("projectId") UUID projectId);

    @Query("""
            SELECT pm.project.id, COUNT(pm)
            FROM ProjectMember pm
            WHERE pm.project.id IN :projectIds
            GROUP BY pm.project.id
            """)
    List<Object[]> countByProjectIds(@Param("projectIds") Collection<UUID> projectIds);

    @Query("""
            SELECT pm
            FROM ProjectMember pm
            WHERE pm.user.id = :userId AND pm.project.id IN :projectIds
            """)
    List<ProjectMember> findAllByUserIdAndProjectIdIn(
            @Param("userId") UUID userId,
            @Param("projectIds") Collection<UUID> projectIds
    );

    @Query("""
            SELECT pm
            FROM ProjectMember pm
            WHERE pm.project.id = :projectId AND pm.user.id IN :userIds
            """)
    List<ProjectMember> findAllByProjectIdAndUserIdIn(
            @Param("projectId") UUID projectId,
            @Param("userIds") Collection<UUID> userIds
    );
}
