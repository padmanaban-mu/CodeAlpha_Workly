export type TaskStatus = 'TO_DO' | 'IN_PROGRESS' | 'COMPLETED';

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type ProjectRole = 'OWNER' | 'MEMBER';

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_REQUEST'
  | 'INVALID_OPERATION'
  | 'AUTHENTICATION_REQUIRED'
  | 'INVALID_CREDENTIALS'
  | 'ACCESS_DENIED'
  | 'CSRF_INVALID'
  | 'RESOURCE_NOT_FOUND'
  | 'USER_NOT_FOUND'
  | 'EMAIL_ALREADY_EXISTS'
  | 'ALREADY_PROJECT_MEMBER'
  | 'CONFLICT'
  | 'METHOD_NOT_ALLOWED'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR'
  | 'REQUEST_FAILED'
  | (string & {});

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  code: ApiErrorCode;
  message: string;
  path: string;
  fieldErrors: Record<string, string>;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface PageQueryParams {
  page?: number;
  size?: number;
  sort?: string;
}
