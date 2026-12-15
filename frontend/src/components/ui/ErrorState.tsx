import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { AlertCircleIcon } from './icons';

export interface ErrorStateProps {
  title?: string;
  message: string;
  statusCode?: number | string;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: ReactNode;
  className?: string;
}

/**
 * Semantic error panel presenting a clear non-color cue, failure message, and optional retry action.
 */
export function ErrorState({
  title = 'Something went wrong',
  message,
  statusCode,
  onRetry,
  retryLabel = 'Try again',
  secondaryAction,
  className,
}: ErrorStateProps) {
  return (
    <section
      role="alert"
      aria-live="assertive"
      className={cn(
        'rounded-[12px] border border-semantic-error-border bg-semantic-error-bg p-6 shadow-[var(--shadow-card)]',
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-semantic-error-border bg-surface text-semantic-error"
          >
            <AlertCircleIcon className="h-5 w-5" />
          </span>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-base font-semibold text-semantic-error">
                {title}
              </h2>
              {statusCode !== undefined ? (
                <span className="inline-flex rounded-[6px] border border-semantic-error-border bg-surface px-2 py-0.5 text-[11px] font-semibold text-semantic-error">
                  {statusCode}
                </span>
              ) : null}
            </div>
            <p className="text-sm leading-relaxed text-dark-text">{message}</p>
          </div>
        </div>

        {onRetry || secondaryAction ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:pl-4">
            {onRetry ? (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                {retryLabel}
              </Button>
            ) : null}
            {secondaryAction}
          </div>
        ) : null}
      </div>
    </section>
  );
}
