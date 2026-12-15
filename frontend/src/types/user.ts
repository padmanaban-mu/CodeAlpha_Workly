export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  jobTitle: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserProfileRequest {
  fullName: string;
  jobTitle: string | null;
}
