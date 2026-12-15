import type {
  LoginRequest,
  LogoutResponse,
  RegisterRequest,
  UserSummary,
} from '@/types/auth';
import { apiGet, apiPost } from './apiClient';
import { ensureCsrfToken } from './csrf';

export const authService = {
  initCsrf(): Promise<string | null> {
    return ensureCsrfToken(false);
  },

  getCurrentUser(): Promise<UserSummary> {
    return apiGet<UserSummary>('/auth/me', {
      skipAuthErrorHandler: true,
    });
  },

  register(payload: RegisterRequest): Promise<UserSummary> {
    return apiPost<UserSummary>('/auth/register', payload, {
      skipAuthErrorHandler: true,
    });
  },

  login(payload: LoginRequest): Promise<UserSummary> {
    return apiPost<UserSummary>('/auth/login', payload, {
      skipAuthErrorHandler: true,
    });
  },

  logout(): Promise<LogoutResponse> {
    return apiPost<LogoutResponse>('/auth/logout', undefined, {
      skipAuthErrorHandler: true,
    });
  },
};
