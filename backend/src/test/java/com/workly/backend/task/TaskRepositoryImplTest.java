package com.workly.backend.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

class TaskRepositoryImplTest {

    @Test
    @SuppressWarnings("unchecked")
    void findAssignedTasksOmitsNullFilterPredicatesAndAppliesNullsLastSort() {
        EntityManager em = mock(EntityManager.class);
        TypedQuery<Task> contentQuery = mock(TypedQuery.class);
        TypedQuery<Long> countQuery = mock(TypedQuery.class);

        when(em.createQuery(anyString(), eq(Task.class))).thenReturn(contentQuery);
        when(em.createQuery(anyString(), eq(Long.class))).thenReturn(countQuery);
        when(contentQuery.getResultList()).thenReturn(List.of());
        when(countQuery.getSingleResult()).thenReturn(0L);

        TaskRepositoryImpl repo = new TaskRepositoryImpl(em);
        UUID userId = UUID.randomUUID();
        LocalDate dueDate = LocalDate.of(2026, 12, 25);

        repo.findAssignedTasksForUser(
                userId,
                TaskStatus.IN_PROGRESS,
                null,
                dueDate,
                PageRequest.of(0, 20, Sort.by(Sort.Order.asc("dueDate").nullsLast(), Sort.Order.desc("updatedAt")))
        );

        ArgumentCaptor<String> jpqlCaptor = ArgumentCaptor.forClass(String.class);
        verify(em).createQuery(jpqlCaptor.capture(), eq(Task.class));
        String jpql = jpqlCaptor.getValue();

        assertThat(jpql).contains("AND t.status = :status");
        assertThat(jpql).contains("AND t.dueDate = :dueDate");
        assertThat(jpql).doesNotContain("priority");
        assertThat(jpql).doesNotContain("IS NULL");
        assertThat(jpql).contains("ORDER BY t.dueDate ASC NULLS LAST, t.updatedAt DESC");
    }

    @Test
    @SuppressWarnings("unchecked")
    void findByProjectIdWithFiltersIncludesOnlyProvidedFilters() {
        EntityManager em = mock(EntityManager.class);
        TypedQuery<Task> contentQuery = mock(TypedQuery.class);
        TypedQuery<Long> countQuery = mock(TypedQuery.class);

        when(em.createQuery(anyString(), eq(Task.class))).thenReturn(contentQuery);
        when(em.createQuery(anyString(), eq(Long.class))).thenReturn(countQuery);
        when(contentQuery.getResultList()).thenReturn(List.of());
        when(countQuery.getSingleResult()).thenReturn(0L);

        TaskRepositoryImpl repo = new TaskRepositoryImpl(em);
        UUID projectId = UUID.randomUUID();
        UUID assigneeId = UUID.randomUUID();

        repo.findByProjectIdWithFilters(
                projectId,
                null,
                TaskPriority.HIGH,
                assigneeId,
                PageRequest.of(0, 50, Sort.by(Sort.Direction.DESC, "createdAt"))
        );

        ArgumentCaptor<String> jpqlCaptor = ArgumentCaptor.forClass(String.class);
        verify(em).createQuery(jpqlCaptor.capture(), eq(Task.class));
        String jpql = jpqlCaptor.getValue();

        assertThat(jpql).doesNotContain("status");
        assertThat(jpql).contains("AND t.priority = :priority");
        assertThat(jpql).contains("AND t.assignee.id = :assigneeId");
        assertThat(jpql).doesNotContain("IS NULL");
    }
}
