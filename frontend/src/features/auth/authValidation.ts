export const AUTH_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 100,
  emailMax: 255,
  passwordMin: 8,
  passwordMax: 72,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateFullName(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Full name is required.';
  }
  if (trimmed.length < AUTH_LIMITS.fullNameMin || trimmed.length > AUTH_LIMITS.fullNameMax) {
    return `Full name must be between ${AUTH_LIMITS.fullNameMin} and ${AUTH_LIMITS.fullNameMax} characters.`;
  }
  return '';
}

export function validateEmail(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (trimmed.length > AUTH_LIMITS.emailMax) {
    return `Email address must not exceed ${AUTH_LIMITS.emailMax} characters.`;
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return '';
}

export function validateLoginPassword(value: string): string {
  if (value.trim().length === 0) {
    return 'Password is required.';
  }
  return '';
}

export function validateRegisterPassword(value: string): string {
  if (value.length === 0) {
    return 'Password is required.';
  }
  if (value.length < AUTH_LIMITS.passwordMin) {
    return `Password must be at least ${AUTH_LIMITS.passwordMin} characters.`;
  }
  if (value.length > AUTH_LIMITS.passwordMax) {
    return `Password must not exceed ${AUTH_LIMITS.passwordMax} characters.`;
  }
  return '';
}
