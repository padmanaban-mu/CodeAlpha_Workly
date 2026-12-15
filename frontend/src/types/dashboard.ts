import type { ProjectRole, TaskPriority, TaskStatus } from './api';

export interface DashboardSummary {
  accessibleProjectsCount: number;
  assignedToDoCount: number;
  assignedInProgressCount: number;
  assignedCompletedCount: number;
}

export interface DashboardProjectSummary {
  id: string;
  name: string;
  description: string | null;
  myRole: ProjectRole;
  memberCount: number;
  totalTaskCount: number;
  completedTaskCount: number;
  updatedAt: string;
}

export interface DashboardAssignedTaskPreview {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  commentCount: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  recentProjects: DashboardProjectSummary[];
  assignedTasksPreview: DashboardAssignedTaskPreview[];
}
