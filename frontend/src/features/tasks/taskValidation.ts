export const TASK_LIMITS = {
  titleMin: 2,
  titleMax: 160,
  descriptionMax: 4000,
  commentMin: 1,
  commentMax: 2000,
} as const;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function validateTaskTitle(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Task title is required.';
  }
  if (trimmed.length < TASK_LIMITS.titleMin || trimmed.length > TASK_LIMITS.titleMax) {
    return `Task title must be between ${TASK_LIMITS.titleMin} and ${TASK_LIMITS.titleMax} characters.`;
  }
  return '';
}

export function validateTaskDescription(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length > TASK_LIMITS.descriptionMax) {
    return `Description must not exceed ${TASK_LIMITS.descriptionMax} characters.`;
  }
  return '';
}

export function validateTaskDueDate(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }
  if (!ISO_DATE_PATTERN.test(trimmed)) {
    return 'Enter a valid due date.';
  }
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    return 'Enter a valid calendar due date.';
  }
  return '';
}

export function validateCommentContent(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Comment cannot be empty.';
  }
  if (trimmed.length > TASK_LIMITS.commentMax) {
    return `Comment must not exceed ${TASK_LIMITS.commentMax} characters.`;
  }
  return '';
}
