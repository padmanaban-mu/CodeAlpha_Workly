import type { PageQueryParams, PagedResponse } from '@/types/api';
import type { CreateCommentRequest, TaskComment } from '@/types/task';
import { apiDelete, apiGet, apiPost, buildQueryString } from './apiClient';

export const commentService = {
  listTaskComments(
    taskId: string,
    params?: Pick<PageQueryParams, 'page' | 'size'>,
    signal?: AbortSignal,
  ): Promise<PagedResponse<TaskComment>> {
    const query = buildQueryString(
      params
        ? {
            page: params.page,
            size: params.size,
          }
        : undefined,
    );
    return apiGet<PagedResponse<TaskComment>>(
      `/tasks/${encodeURIComponent(taskId)}/comments${query}`,
      { signal },
    );
  },

  createComment(taskId: string, payload: CreateCommentRequest): Promise<TaskComment> {
    return apiPost<TaskComment>(
      `/tasks/${encodeURIComponent(taskId)}/comments`,
      payload,
    );
  },

  deleteComment(commentId: string): Promise<void> {
    return apiDelete<void>(`/comments/${encodeURIComponent(commentId)}`);
  },
};
