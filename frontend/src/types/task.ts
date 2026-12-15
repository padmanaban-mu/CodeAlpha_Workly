import type { ProjectRole, TaskPriority, TaskStatus } from './api';

export interface TaskUserRef {
  id: string;
  fullName: string;
}

export interface TaskCardItem {
  id: string;
  projectId: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assignee: TaskUserRef | null;
  createdBy: TaskUserRef;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TaskDetail extends TaskCardItem {
  projectName: string;
  description: string | null;
  canDelete: boolean;
}

export interface AssignedTaskItem {
  id: string;
  projectId: string;
  projectName: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  commentCount: number;
  updatedAt: string;
}

export interface TaskCommentAuthor {
  id: string;
  fullName: string;
  role: ProjectRole | null;
}

export interface TaskComment {
  id: string;
  taskId: string;
  content: string;
  author: TaskCommentAuthor;
  canDelete: boolean;
  createdAt: string;
}

export interface CreateTaskRequest {
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
}

export interface UpdateTaskRequest {
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  assigneeId: string | null;
}

export interface PatchTaskRequest {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

export interface CreateCommentRequest {
  content: string;
}
