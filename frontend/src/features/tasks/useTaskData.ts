import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeApiError } from '@/features/projects/useProjectData';
import {
  ApiClientError,
  commentService,
  taskService,
  type ProjectTasksQueryParams,
} from '@/services';
import type { PagedResponse } from '@/types/api';
import type { TaskCardItem, TaskComment, TaskDetail } from '@/types/task';

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export interface UseProjectTasksResult {
  data: PagedResponse<TaskCardItem> | null;
  setData: React.Dispatch<React.SetStateAction<PagedResponse<TaskCardItem> | null>>;
  isLoading: boolean;
  error: ApiClientError | null;
  reload: () => void;
}

export function useProjectTasks(
  projectId: string | undefined,
  params: ProjectTasksQueryParams,
  enabled = true,
): UseProjectTasksResult {
  const [data, setData] = useState<PagedResponse<TaskCardItem> | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(projectId && enabled));
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  const { status, priority, assigneeId, page, size, sort } = params;

  useEffect(() => {
    if (!projectId || !enabled) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void taskService
      .listProjectTasks(
        projectId,
        { status, priority, assigneeId, page, size, sort },
        controller.signal,
      )
      .then((response) => {
        if (!controller.signal.aborted) {
          setData(response);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setError(normalizeApiError(err, 'Unable to load project tasks right now.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [projectId, enabled, status, priority, assigneeId, page, size, sort, reloadNonce]);

  return { data, setData, isLoading, error, reload };
}

export interface UseTaskDetailResult {
  task: TaskDetail | null;
  setTask: React.Dispatch<React.SetStateAction<TaskDetail | null>>;
  isLoading: boolean;
  error: ApiClientError | null;
  reload: () => void;
}

export function useTaskDetail(
  taskId: string | null,
  expectedProjectId?: string,
  enabled = true,
): UseTaskDetailResult {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(taskId && enabled));
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!taskId || !enabled) {
      setTask(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setTask(null);
    setIsLoading(true);
    setError(null);

    void taskService
      .getTask(taskId, controller.signal)
      .then((detail) => {
        if (controller.signal.aborted) {
          return;
        }
        if (expectedProjectId && detail.projectId !== expectedProjectId) {
          setTask(null);
          setError(
            new ApiClientError(
              404,
              'RESOURCE_NOT_FOUND',
              `Task "${taskId}" does not belong to this project.`,
            ),
          );
          setIsLoading(false);
          return;
        }
        setTask(detail);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setTask(null);
        setError(normalizeApiError(err, 'Unable to load task details right now.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [taskId, expectedProjectId, enabled, reloadNonce]);

  return { task, setTask, isLoading, error, reload };
}

export interface UseTaskCommentsResult {
  comments: TaskComment[];
  totalCount: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: ApiClientError | null;
  loadMore: () => Promise<void>;
  appendCreatedComment: (comment: TaskComment) => void;
  removeDeletedComment: (commentId: string) => void;
  reload: () => void;
}

/**
 * Fetches chronological task comments with page-based load-more pagination and immediate
 * cleanup when switching tasks or when a task becomes inaccessible.
 */
export function useTaskComments(
  taskId: string | null,
  enabled = true,
  pageSize = 50,
): UseTaskCommentsResult {
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(taskId && enabled));
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const loadMoreControllerRef = useRef<AbortController | null>(null);
  const activeTaskIdRef = useRef<string | null>(taskId);

  useEffect(() => {
    activeTaskIdRef.current = taskId;
  }, [taskId]);

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    loadMoreControllerRef.current?.abort();
    loadMoreControllerRef.current = null;
    setComments([]);
    setTotalCount(0);
    setCurrentPage(0);
    setHasMore(false);
    setIsLoadingMore(false);

    if (!taskId || !enabled) {
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void commentService
      .listTaskComments(taskId, { page: 0, size: pageSize }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) {
          return;
        }
        setComments(res.items);
        setTotalCount(res.totalElements);
        setCurrentPage(res.page);
        setHasMore(res.hasNext);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setComments([]);
        setTotalCount(0);
        setHasMore(false);
        setError(normalizeApiError(err, 'Unable to load comments right now.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [taskId, enabled, pageSize, reloadNonce]);

  const loadMore = useCallback(async () => {
    if (!taskId || !enabled || !hasMore || isLoadingMore) {
      return;
    }
    loadMoreControllerRef.current?.abort();
    const controller = new AbortController();
    loadMoreControllerRef.current = controller;

    const nextPage = currentPage + 1;
    setIsLoadingMore(true);

    try {
      const res = await commentService.listTaskComments(
        taskId,
        { page: nextPage, size: pageSize },
        controller.signal,
      );
      if (controller.signal.aborted || activeTaskIdRef.current !== taskId) {
        return;
      }
      setComments((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const additions = res.items.filter((item) => !seen.has(item.id));
        return [...prev, ...additions];
      });
      setTotalCount(res.totalElements);
      setCurrentPage(res.page);
      setHasMore(res.hasNext);
      setError(null);
    } catch (err) {
      if (controller.signal.aborted || isAbortError(err)) {
        return;
      }
      setError(normalizeApiError(err, 'Unable to load additional comments right now.'));
    } finally {
      if (loadMoreControllerRef.current === controller) {
        loadMoreControllerRef.current = null;
      }
      setIsLoadingMore(false);
    }
  }, [taskId, enabled, hasMore, isLoadingMore, currentPage, pageSize]);

  const appendCreatedComment = useCallback(
    (comment: TaskComment) => {
      if (hasMore) {
        // When trailing pages haven't been loaded yet, increment total and reload chronologically or keep consistent
        setTotalCount((prev) => prev + 1);
        reload();
        return;
      }
      setComments((prev) => {
        if (prev.some((item) => item.id === comment.id)) {
          return prev;
        }
        return [...prev, comment];
      });
      setTotalCount((prev) => prev + 1);
    },
    [hasMore, reload],
  );

  const removeDeletedComment = useCallback((commentId: string) => {
    setComments((prev) => prev.filter((item) => item.id !== commentId));
    setTotalCount((prev) => Math.max(0, prev - 1));
  }, []);

  return {
    comments,
    totalCount,
    hasMore,
    isLoading,
    isLoadingMore,
    error,
    loadMore,
    appendCreatedComment,
    removeDeletedComment,
    reload,
  };
}
