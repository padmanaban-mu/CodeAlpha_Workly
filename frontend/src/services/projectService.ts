import type { PageQueryParams, PagedResponse } from '@/types/api';
import type {
  AddProjectMemberRequest,
  CreateProjectRequest,
  ProjectDetail,
  ProjectMember,
  ProjectSummary,
  UpdateProjectRequest,
} from '@/types/project';
import { apiDelete, apiGet, apiPost, apiPut, buildQueryString } from './apiClient';

export const projectService = {
  listProjects(
    params?: PageQueryParams,
    signal?: AbortSignal,
  ): Promise<PagedResponse<ProjectSummary>> {
    const query = buildQueryString(
      params
        ? {
            page: params.page,
            size: params.size,
            sort: params.sort,
          }
        : undefined,
    );
    return apiGet<PagedResponse<ProjectSummary>>(`/projects${query}`, { signal });
  },

  createProject(payload: CreateProjectRequest): Promise<ProjectSummary> {
    return apiPost<ProjectSummary>('/projects', payload);
  },

  getProject(projectId: string, signal?: AbortSignal): Promise<ProjectDetail> {
    return apiGet<ProjectDetail>(`/projects/${encodeURIComponent(projectId)}`, { signal });
  },

  updateProject(projectId: string, payload: UpdateProjectRequest): Promise<ProjectDetail> {
    return apiPut<ProjectDetail>(`/projects/${encodeURIComponent(projectId)}`, payload);
  },

  deleteProject(projectId: string): Promise<void> {
    return apiDelete<void>(`/projects/${encodeURIComponent(projectId)}`);
  },

  listMembers(projectId: string, signal?: AbortSignal): Promise<ProjectMember[]> {
    return apiGet<ProjectMember[]>(`/projects/${encodeURIComponent(projectId)}/members`, {
      signal,
    });
  },

  addMember(projectId: string, payload: AddProjectMemberRequest): Promise<ProjectMember> {
    return apiPost<ProjectMember>(
      `/projects/${encodeURIComponent(projectId)}/members`,
      payload,
    );
  },

  removeMember(projectId: string, userId: string): Promise<void> {
    return apiDelete<void>(
      `/projects/${encodeURIComponent(projectId)}/members/${encodeURIComponent(userId)}`,
    );
  },
};
