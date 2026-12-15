import type { UpdateUserProfileRequest, UserProfile } from '@/types/user';
import { apiGet, apiPut } from './apiClient';

export const userService = {
  getProfile(signal?: AbortSignal): Promise<UserProfile> {
    return apiGet<UserProfile>('/users/me', { signal });
  },

  updateProfile(payload: UpdateUserProfileRequest): Promise<UserProfile> {
    return apiPut<UserProfile>('/users/me', payload);
  },
};
