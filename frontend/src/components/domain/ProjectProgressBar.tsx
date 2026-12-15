import { cn } from '@/lib/cn';

export interface ProjectProgressBarProps {
  completedCount: number;
  totalCount: number;
  projectName?: string;
  className?: string;
}

/**
 * Semantic native `<progress>` completion indicator paired with tabular task ratio copy.
 */
export function ProjectProgressBar({
  completedCount,
  totalCount,
  projectName,
  className,
}: ProjectProgressBarProps) {
  const safeTotal = Math.max(0, totalCount);
  const safeCompleted = Math.min(Math.max(0, completedCount), safeTotal);
  const percent = safeTotal > 0 ? Math.round((safeCompleted / safeTotal) * 100) : 0;
  const isComplete = safeTotal > 0 && safeCompleted === safeTotal;
  const ariaLabel = projectName
    ? `${projectName} task completion: ${safeCompleted} of ${safeTotal} tasks completed (${percent}%)`
    : `${safeCompleted} of ${safeTotal} tasks completed (${percent}%)`;

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-text tabular-nums">
          {safeCompleted} of {safeTotal} {safeTotal === 1 ? 'task' : 'tasks'} completed
        </span>
        <span
          className={cn(
            'font-semibold tabular-nums',
            isComplete ? 'text-brand-emerald' : 'text-dark-text',
          )}
        >
          {percent}%
        </span>
      </div>
      <progress
        value={safeCompleted}
        max={Math.max(1, safeTotal)}
        data-complete={isComplete ? 'true' : undefined}
        aria-label={ariaLabel}
        className="workly-progress"
      />
    </div>
  );
}
