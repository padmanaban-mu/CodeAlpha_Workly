import { PriorityIndicator } from '@/components/domain';
import { Avatar, Select } from '@/components/ui';
import type { TaskStatus } from '@/types/api';
import type { TaskCardItem } from '@/types/task';

export interface TaskCardProps {
  task: TaskCardItem;
  onSelectTask: (taskId: string) => void;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => void;
  isUpdatingStatus?: boolean;
}

const STATUS_SELECT_OPTIONS = [
  { value: 'TO_DO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
] as const;

const DUE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

function formatDueDate(dueDate: string | null): string {
  if (!dueDate) {
    return 'No due date';
  }
  const parsed = new Date(`${dueDate}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? dueDate : DUE_FORMATTER.format(parsed);
}

function CommentCountIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 shrink-0"
    >
      <path d="M13.5 8a5.5 5.5 0 0 1-8.2 4.78L2.5 13.5l.78-2.72A5.5 5.5 0 1 1 13.5 8Z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 shrink-0"
    >
      <rect x="2.5" y="3" width="11" height="10.5" rx="1.5" />
      <path d="M5.5 2v2M10.5 2v2M2.5 6.5h11" />
    </svg>
  );
}

/**
 * Kanban task card presenting title trigger, priority badge, assignee avatar, due date,
 * comment count, and an accessible inline status selector (no drag-and-drop).
 */
export function TaskCard({
  task,
  onSelectTask,
  onStatusChange,
  isUpdatingStatus = false,
}: TaskCardProps) {
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-[10px] border border-border-soft bg-surface p-4 shadow-[var(--shadow-card)] transition-[border-color,box-shadow] hover:border-[#C8D5CE] hover:shadow-[var(--shadow-hover)]">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectTask(task.id)}
          className="text-left font-heading text-sm font-semibold leading-snug text-dark-text transition-colors hover:text-brand-emerald"
        >
          {task.title}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <PriorityIndicator priority={task.priority} />
        <span className="inline-flex items-center gap-1 text-xs text-slate-text tabular-nums">
          <CalendarIcon />
          <span>{formatDueDate(task.dueDate)}</span>
        </span>
        <span
          aria-label={`${task.commentCount} ${task.commentCount === 1 ? 'comment' : 'comments'}`}
          className="inline-flex items-center gap-1 text-xs text-slate-text tabular-nums"
        >
          <CommentCountIcon />
          <span>{task.commentCount}</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-3">
        <div className="flex min-w-0 items-center gap-2">
          {task.assignee ? (
            <>
              <Avatar name={task.assignee.fullName} size="xs" decorative />
              <span className="truncate text-xs font-medium text-dark-text">
                {task.assignee.fullName}
              </span>
            </>
          ) : (
            <span className="text-xs italic text-slate-text">Unassigned</span>
          )}
        </div>

        <div className="min-w-[140px] shrink-0">
          <Select
            compact
            aria-label={`Change status for ${task.title}`}
            value={task.status}
            disabled={isUpdatingStatus}
            options={STATUS_SELECT_OPTIONS}
            onChange={(event) => onStatusChange(task.id, event.target.value as TaskStatus)}
          />
        </div>
      </div>
    </article>
  );
}
