import type { PageQueryParams, PagedResponse, TaskPriority, TaskStatus } from '@/types/api';
import type {
  CreateTaskRequest,
  PatchTaskRequest,
  TaskCardItem,
  TaskDetail,
  UpdateTaskRequest,
  UpdateTaskStatusRequest,
} from '@/types/task';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut, buildQueryString } from './apiClient';

export interface ProjectTasksQueryParams extends PageQueryParams {
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string;
}

export const taskService = {
  listProjectTasks(
    projectId: string,
    params?: ProjectTasksQueryParams,
    signal?: AbortSignal,
  ): Promise<PagedResponse<TaskCardItem>> {
    const query = buildQueryString(
      params
        ? {
            status: params.status,
            priority: params.priority,
            assigneeId: params.assigneeId,
            page: params.page,
            size: params.size,
            sort: params.sort,
          }
        : undefined,
    );
    return apiGet<PagedResponse<TaskCardItem>>(
      `/projects/${encodeURIComponent(projectId)}/tasks${query}`,
      { signal },
    );
  },

  createTask(projectId: string, payload: CreateTaskRequest): Promise<TaskDetail> {
    return apiPost<TaskDetail>(`/projects/${encodeURIComponent(projectId)}/tasks`, payload);
  },

  getTask(taskId: string, signal?: AbortSignal): Promise<TaskDetail> {
    return apiGet<TaskDetail>(`/tasks/${encodeURIComponent(taskId)}`, { signal });
  },

  updateTask(taskId: string, payload: UpdateTaskRequest): Promise<TaskDetail> {
    return apiPut<TaskDetail>(`/tasks/${encodeURIComponent(taskId)}`, payload);
  },

  patchTask(taskId: string, payload: PatchTaskRequest): Promise<TaskDetail> {
    return apiPatch<TaskDetail>(`/tasks/${encodeURIComponent(taskId)}`, payload);
  },

  updateTaskStatus(taskId: string, payload: UpdateTaskStatusRequest): Promise<TaskDetail> {
    return apiPatch<TaskDetail>(`/tasks/${encodeURIComponent(taskId)}/status`, payload);
  },

  deleteTask(taskId: string): Promise<void> {
    return apiDelete<void>(`/tasks/${encodeURIComponent(taskId)}`);
  },
};
