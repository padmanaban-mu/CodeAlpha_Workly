import { Badge, type BadgeSize, type BadgeTone } from '@/components/ui';
import type { TaskPriority } from '@/types/api';

export interface PriorityIndicatorProps {
  priority: TaskPriority;
  size?: BadgeSize;
}

const PRIORITY_META: Record<TaskPriority, { label: string; tone: BadgeTone; level: 1 | 2 | 3 }> = {
  LOW: { label: 'Low', tone: 'neutral', level: 1 },
  MEDIUM: { label: 'Medium', tone: 'warning', level: 2 },
  HIGH: { label: 'High', tone: 'error', level: 3 },
};

function PriorityBars({ level }: { level: 1 | 2 | 3 }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3 shrink-0">
      <rect x="2" y="10" width="2.5" height="4" rx="0.75" />
      <rect x="6.75" y="6.5" width="2.5" height="7.5" rx="0.75" opacity={level >= 2 ? 1 : 0.25} />
      <rect x="11.5" y="3" width="2.5" height="11" rx="0.75" opacity={level >= 3 ? 1 : 0.25} />
    </svg>
  );
}

/**
 * Displays a directional signal-bar badge for `Low`, `Medium`, or `High` task priority.
 */
export function PriorityIndicator({ priority, size = 'sm' }: PriorityIndicatorProps) {
  const { label, tone, level } = PRIORITY_META[priority];
  return (
    <Badge tone={tone} shape="chip" size={size} icon={<PriorityBars level={level} />}>
      {label}
    </Badge>
  );
}
