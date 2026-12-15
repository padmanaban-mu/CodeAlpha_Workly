import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, projectService } from '@/services';
import type { PagedResponse } from '@/types/api';
import type { ProjectDetail, ProjectMember, ProjectSummary } from '@/types/project';
import { useActiveProject } from './activeProjectContext';

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export function normalizeApiError(error: unknown, fallbackMessage: string): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }
  return new ApiClientError(0, 'REQUEST_FAILED', fallbackMessage);
}

export interface UseProjectsListResult {
  data: PagedResponse<ProjectSummary> | null;
  isLoading: boolean;
  error: ApiClientError | null;
  reload: () => void;
}

export function useProjectsList(
  page: number,
  size: number,
  sort = 'updatedAt,desc',
): UseProjectsListResult {
  const [data, setData] = useState<PagedResponse<ProjectSummary> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void projectService
      .listProjects({ page, size, sort }, controller.signal)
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
        setError(normalizeApiError(err, 'Unable to load your projects right now.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [page, size, sort, reloadNonce]);

  return { data, isLoading, error, reload };
}

export interface UseProjectDetailResult {
  project: ProjectDetail | null;
  setProject: (next: ProjectDetail | null) => void;
  isLoading: boolean;
  error: ApiClientError | null;
  reload: () => void;
}

export function useProjectDetail(projectId?: string): UseProjectDetailResult {
  const { setActiveProject } = useActiveProject();
  const [project, setProjectState] = useState<ProjectDetail | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(projectId));
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const setProject = useCallback(
    (next: ProjectDetail | null) => {
      setProjectState(next);
      setActiveProject(next ? { id: next.id, name: next.name } : null);
    },
    [setActiveProject],
  );

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!projectId) {
      setProjectState(null);
      setActiveProject(null);
      setError(new ApiClientError(404, 'RESOURCE_NOT_FOUND', 'Project not found.'));
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void projectService
      .getProject(projectId, controller.signal)
      .then((detail) => {
        if (!controller.signal.aborted) {
          setProjectState(detail);
          setActiveProject({ id: detail.id, name: detail.name });
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setProjectState(null);
        setActiveProject(null);
        setError(normalizeApiError(err, 'Unable to load project details.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [projectId, reloadNonce, setActiveProject]);

  useEffect(() => {
    return () => {
      setActiveProject(null);
    };
  }, [setActiveProject]);

  return { project, setProject, isLoading, error, reload };
}

export interface UseProjectMembersResult {
  members: ProjectMember[];
  isLoading: boolean;
  error: ApiClientError | null;
  reload: () => void;
}

/**
 * Fetches live project members for Team views and Phase 6.4 task assignee selection.
 */
export function useProjectMembers(projectId?: string, enabled = true): UseProjectMembersResult {
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(projectId && enabled));
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!projectId || !enabled) {
      setMembers([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    void projectService
      .listMembers(projectId, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setMembers(list);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setMembers([]);
        setError(normalizeApiError(err, 'Unable to load project members.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [projectId, enabled, reloadNonce]);

  return { members, isLoading, error, reload };
}
