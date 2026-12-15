import type { ProjectRole } from './api';

export interface ProjectSummary {
  id: string;
  name: string;
  description: string | null;
  myRole: ProjectRole;
  memberCount: number;
  totalTaskCount: number;
  completedTaskCount: number;
  updatedAt: string;
}

export interface ProjectOwnerSummary {
  id: string;
  fullName: string;
  email: string;
}

export interface ProjectTaskBreakdown {
  toDo: number;
  inProgress: number;
  completed: number;
  total: number;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string | null;
  myRole: ProjectRole;
  owner: ProjectOwnerSummary;
  memberCount: number;
  taskCounts: ProjectTaskBreakdown;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  userId: string;
  fullName: string;
  email: string;
  jobTitle: string | null;
  role: ProjectRole;
  joinedAt: string;
}

export interface CreateProjectRequest {
  name: string;
  description: string | null;
}

export interface UpdateProjectRequest {
  name: string;
  description: string | null;
}

export interface AddProjectMemberRequest {
  email: string;
}
