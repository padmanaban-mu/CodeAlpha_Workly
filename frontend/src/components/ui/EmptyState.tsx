import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FolderIcon } from './icons';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  compact?: boolean;
  className?: string;
}

/**
 * Centered WORKLY empty state communicating zero-data workspaces with optional recovery or creation actions.
 */
export function EmptyState({
  title,
  description,
  icon,
  action,
  secondaryAction,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[12px] border border-border-soft bg-surface text-center shadow-[var(--shadow-card)]',
        compact ? 'px-5 py-8' : 'px-6 py-12',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full border border-border-soft bg-canvas text-slate-text"
      >
        {icon ?? <FolderIcon className="h-5 w-5" />}
      </div>

      <h2 className="mt-4 font-heading text-base font-semibold text-dark-text">{title}</h2>

      {description ? (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-text">{description}</p>
      ) : null}

      {action || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  );
}
