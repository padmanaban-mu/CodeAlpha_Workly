package com.workly.backend.task;

import java.time.LocalDate;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface TaskRepositoryCustom {

    Page<Task> findByProjectIdWithFilters(
            UUID projectId,
            TaskStatus status,
            TaskPriority priority,
            UUID assigneeId,
            Pageable pageable
    );

    Page<Task> findAssignedTasksForUser(
            UUID userId,
            TaskStatus status,
            TaskPriority priority,
            LocalDate dueDate,
            Pageable pageable
    );
}
