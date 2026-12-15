export const PROFILE_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  jobTitleMax: 80,
} as const;

export function validateProfileFullName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Full name is required.';
  }
  if (trimmed.length < PROFILE_LIMITS.fullNameMin || trimmed.length > PROFILE_LIMITS.fullNameMax) {
    return `Full name must be between ${PROFILE_LIMITS.fullNameMin} and ${PROFILE_LIMITS.fullNameMax} characters.`;
  }
  return '';
}

export function validateProfileJobTitle(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length > PROFILE_LIMITS.jobTitleMax) {
    return `Job title must not exceed ${PROFILE_LIMITS.jobTitleMax} characters.`;
  }
  return '';
}
