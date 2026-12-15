package com.workly.backend.task.dto;

import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskStatus;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.UUID;

public class PatchTaskRequest {

    @Size(min = 2, max = 160, message = "Task title must be between 2 and 160 characters.")
    private String title;
    private boolean titlePresent;

    @Size(max = 4000, message = "Task description must not exceed 4000 characters.")
    private String description;
    private boolean descriptionPresent;

    private TaskStatus status;
    private boolean statusPresent;

    private TaskPriority priority;
    private boolean priorityPresent;

    private LocalDate dueDate;
    private boolean dueDatePresent;

    private UUID assigneeId;
    private boolean assigneeIdPresent;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title != null ? title.trim() : null;
        this.titlePresent = true;
    }

    public boolean isTitlePresent() {
        return titlePresent;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        if (description != null) {
            String trimmed = description.trim();
            this.description = trimmed.isEmpty() ? null : trimmed;
        } else {
            this.description = null;
        }
        this.descriptionPresent = true;
    }

    public boolean isDescriptionPresent() {
        return descriptionPresent;
    }

    public TaskStatus getStatus() {
        return status;
    }

    public void setStatus(TaskStatus status) {
        this.status = status;
        this.statusPresent = true;
    }

    public boolean isStatusPresent() {
        return statusPresent;
    }

    public TaskPriority getPriority() {
        return priority;
    }

    public void setPriority(TaskPriority priority) {
        this.priority = priority;
        this.priorityPresent = true;
    }

    public boolean isPriorityPresent() {
        return priorityPresent;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
        this.dueDatePresent = true;
    }

    public boolean isDueDatePresent() {
        return dueDatePresent;
    }

    public UUID getAssigneeId() {
        return assigneeId;
    }

    public void setAssigneeId(UUID assigneeId) {
        this.assigneeId = assigneeId;
        this.assigneeIdPresent = true;
    }

    public boolean isAssigneeIdPresent() {
        return assigneeIdPresent;
    }
}
