export const PROJECT_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  descriptionMax: 1000,
  emailMax: 255,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateProjectName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Project name is required.';
  }
  if (trimmed.length < PROJECT_LIMITS.nameMin || trimmed.length > PROJECT_LIMITS.nameMax) {
    return `Project name must be between ${PROJECT_LIMITS.nameMin} and ${PROJECT_LIMITS.nameMax} characters.`;
  }
  return '';
}

export function validateProjectDescription(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length > PROJECT_LIMITS.descriptionMax) {
    return `Description must not exceed ${PROJECT_LIMITS.descriptionMax} characters.`;
  }
  return '';
}

export function validateMemberEmail(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Registered email address is required.';
  }
  if (trimmed.length > PROJECT_LIMITS.emailMax) {
    return `Email address must not exceed ${PROJECT_LIMITS.emailMax} characters.`;
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return '';
}
