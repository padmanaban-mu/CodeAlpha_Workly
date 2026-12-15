package com.workly.backend.task;

import com.workly.backend.common.PagedResponse;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.security.WorklyUserPrincipal;
import com.workly.backend.task.dto.CreateTaskRequest;
import com.workly.backend.task.dto.PatchTaskRequest;
import com.workly.backend.task.dto.TaskCardDto;
import com.workly.backend.task.dto.TaskDetailDto;
import com.workly.backend.task.dto.UpdateTaskRequest;
import com.workly.backend.task.dto.UpdateTaskStatusRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.SortDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @PostMapping("/projects/{projectId}/tasks")
    public ResponseEntity<TaskDetailDto> createTask(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId,
            @Valid @RequestBody CreateTaskRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.createTask(userId, projectId, request));
    }

    @GetMapping("/projects/{projectId}/tasks")
    public ResponseEntity<PagedResponse<TaskCardDto>> listProjectTasks(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID projectId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) UUID assigneeId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @SortDefault(sort = "createdAt", direction = Sort.Direction.DESC) Sort sort
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(taskService.listProjectTasks(
                userId,
                projectId,
                status,
                priority,
                assigneeId,
                page,
                size,
                sort
        ));
    }

    @GetMapping("/tasks/{taskId}")
    public ResponseEntity<TaskDetailDto> getTask(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID taskId
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(taskService.getTask(userId, taskId));
    }

    @PutMapping("/tasks/{taskId}")
    public ResponseEntity<TaskDetailDto> updateTask(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID taskId,
            @Valid @RequestBody UpdateTaskRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(taskService.updateTask(userId, taskId, request));
    }

    @PatchMapping("/tasks/{taskId}")
    public ResponseEntity<TaskDetailDto> patchTask(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID taskId,
            @Valid @RequestBody PatchTaskRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(taskService.patchTask(userId, taskId, request));
    }

    @PatchMapping("/tasks/{taskId}/status")
    public ResponseEntity<TaskDetailDto> updateTaskStatus(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID taskId,
            @Valid @RequestBody UpdateTaskStatusRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(taskService.updateTaskStatus(userId, taskId, request));
    }

    @DeleteMapping("/tasks/{taskId}")
    public ResponseEntity<Void> deleteTask(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @PathVariable UUID taskId
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        taskService.deleteTask(userId, taskId);
        return ResponseEntity.noContent().build();
    }
}
