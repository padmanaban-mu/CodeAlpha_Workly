package com.workly.backend.project;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectRepository extends JpaRepository<Project, UUID> {

    @Query("""
            SELECT p
            FROM Project p
            JOIN ProjectMember pm ON pm.project = p
            WHERE pm.user.id = :userId
            """)
    Page<Project> findAllAccessibleByUserId(@Param("userId") UUID userId, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Project p WHERE p.id = :projectId")
    void deleteByProjectId(@Param("projectId") UUID projectId);
}
