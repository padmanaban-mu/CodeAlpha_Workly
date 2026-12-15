import type { PageQueryParams, PagedResponse, TaskPriority, TaskStatus } from '@/types/api';
import type { DashboardData } from '@/types/dashboard';
import type { AssignedTaskItem } from '@/types/task';
import { apiGet, buildQueryString } from './apiClient';

export interface AssignedTasksQueryParams extends PageQueryParams {
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
}

export const dashboardService = {
  getDashboard(signal?: AbortSignal): Promise<DashboardData> {
    return apiGet<DashboardData>('/dashboard', { signal });
  },

  getAssignedTasks(
    params?: AssignedTasksQueryParams,
    signal?: AbortSignal,
  ): Promise<PagedResponse<AssignedTaskItem>> {
    const query = buildQueryString(
      params
        ? {
            status: params.status,
            priority: params.priority,
            dueDate: params.dueDate,
            page: params.page,
            size: params.size,
            sort: params.sort,
          }
        : undefined,
    );
    return apiGet<PagedResponse<AssignedTaskItem>>(`/tasks/assigned${query}`, { signal });
  },
};
