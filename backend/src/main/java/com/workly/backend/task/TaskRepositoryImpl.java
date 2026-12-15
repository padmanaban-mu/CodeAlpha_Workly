package com.workly.backend.task;

import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.support.PageableExecutionUtils;

class TaskRepositoryImpl implements TaskRepositoryCustom {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "createdAt",
            "updatedAt",
            "dueDate",
            "priority",
            "status",
            "title"
    );

    private final EntityManager entityManager;

    TaskRepositoryImpl(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Override
    public Page<Task> findByProjectIdWithFilters(
            UUID projectId,
            TaskStatus status,
            TaskPriority priority,
            UUID assigneeId,
            Pageable pageable
    ) {
        StringBuilder where = new StringBuilder(" WHERE t.project.id = :projectId");
        Map<String, Object> params = new HashMap<>();
        params.put("projectId", projectId);

        if (status != null) {
            where.append(" AND t.status = :status");
            params.put("status", status);
        }
        if (priority != null) {
            where.append(" AND t.priority = :priority");
            params.put("priority", priority);
        }
        if (assigneeId != null) {
            where.append(" AND t.assignee.id = :assigneeId");
            params.put("assigneeId", assigneeId);
        }

        String orderBy = buildOrderBy(pageable.getSort());
        String selectJpql = "SELECT t FROM Task t JOIN FETCH t.createdBy LEFT JOIN FETCH t.assignee"
                + where + orderBy;
        String countJpql = "SELECT COUNT(t) FROM Task t" + where;

        return executePagedQuery(selectJpql, countJpql, params, pageable);
    }

    @Override
    public Page<Task> findAssignedTasksForUser(
            UUID userId,
            TaskStatus status,
            TaskPriority priority,
            LocalDate dueDate,
            Pageable pageable
    ) {
        StringBuilder where = new StringBuilder(" WHERE t.assignee.id = :userId");
        Map<String, Object> params = new HashMap<>();
        params.put("userId", userId);

        if (status != null) {
            where.append(" AND t.status = :status");
            params.put("status", status);
        }
        if (priority != null) {
            where.append(" AND t.priority = :priority");
            params.put("priority", priority);
        }
        if (dueDate != null) {
            where.append(" AND t.dueDate = :dueDate");
            params.put("dueDate", dueDate);
        }

        String orderBy = buildOrderBy(pageable.getSort());
        String selectJpql = "SELECT t FROM Task t JOIN FETCH t.project p "
                + "JOIN ProjectMember pm ON pm.project = p AND pm.user.id = :userId"
                + where + orderBy;
        String countJpql = "SELECT COUNT(t) FROM Task t "
                + "JOIN ProjectMember pm ON pm.project = t.project AND pm.user.id = :userId"
                + where;

        return executePagedQuery(selectJpql, countJpql, params, pageable);
    }

    private Page<Task> executePagedQuery(
            String selectJpql,
            String countJpql,
            Map<String, Object> params,
            Pageable pageable
    ) {
        TypedQuery<Task> contentQuery = entityManager.createQuery(selectJpql, Task.class);
        TypedQuery<Long> countQuery = entityManager.createQuery(countJpql, Long.class);

        params.forEach((key, value) -> {
            contentQuery.setParameter(key, value);
            countQuery.setParameter(key, value);
        });

        contentQuery.setFirstResult((int) pageable.getOffset());
        contentQuery.setMaxResults(pageable.getPageSize());

        List<Task> results = contentQuery.getResultList();
        return PageableExecutionUtils.getPage(results, pageable, countQuery::getSingleResult);
    }

    private static String buildOrderBy(Sort sort) {
        if (sort == null || sort.isUnsorted()) {
            return "";
        }
        List<String> clauses = new ArrayList<>();
        for (Sort.Order order : sort) {
            String property = order.getProperty();
            if (!ALLOWED_SORT_FIELDS.contains(property)) {
                throw new IllegalArgumentException("Unsupported sort field: " + property);
            }
            StringBuilder clause = new StringBuilder("t.")
                    .append(property)
                    .append(order.isAscending() ? " ASC" : " DESC");
            if (order.getNullHandling() == Sort.NullHandling.NULLS_FIRST) {
                clause.append(" NULLS FIRST");
            } else if (order.getNullHandling() == Sort.NullHandling.NULLS_LAST) {
                clause.append(" NULLS LAST");
            }
            clauses.add(clause.toString());
        }
        return clauses.isEmpty() ? "" : " ORDER BY " + String.join(", ", clauses);
    }
}
