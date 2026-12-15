import { Badge, type BadgeSize, type BadgeTone } from '@/components/ui';
import type { TaskStatus } from '@/types/api';

export interface StatusBadgeProps {
  status: TaskStatus;
  size?: BadgeSize;
}

const STATUS_META: Record<TaskStatus, { label: string; tone: BadgeTone }> = {
  TO_DO: { label: 'To Do', tone: 'neutral' },
  IN_PROGRESS: { label: 'In Progress', tone: 'emerald' },
  COMPLETED: { label: 'Completed', tone: 'success' },
};

function StatusGlyph({ status }: { status: TaskStatus }) {
  if (status === 'COMPLETED') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3 w-3 shrink-0"
      >
        <circle cx="8" cy="8" r="6" />
        <path d="m5.5 8 1.8 1.8 3.2-3.4" />
      </svg>
    );
  }

  if (status === 'IN_PROGRESS') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        className="h-3 w-3 shrink-0"
      >
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 2a6 6 0 0 0 0 12V2Z" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3 w-3 shrink-0">
      <circle cx="8" cy="8" r="5.8" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * Displays an approved WORKLY task status (`To Do`, `In Progress`, `Completed`) pairing icon + label.
 */
export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const { label, tone } = STATUS_META[status];
  return (
    <Badge tone={tone} shape="pill" size={size} icon={<StatusGlyph status={status} />}>
      {label}
    </Badge>
  );
}
