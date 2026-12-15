import { cn } from '@/lib/cn';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

export interface LoadingStateProps {
  label?: string;
  fullScreen?: boolean;
  variant?: 'spinner' | 'skeleton';
  skeletonRows?: number;
  className?: string;
}

/**
 * Reusable WORKLY loading state supporting full-screen Suspense loads, card spinners, and skeleton placeholders.
 */
export function LoadingState({
  label = 'Loading workspace...',
  fullScreen = false,
  variant = 'spinner',
  skeletonRows = 3,
  className,
}: LoadingStateProps) {
  if (variant === 'skeleton' && !fullScreen) {
    const rowCount = Math.max(1, Math.min(skeletonRows, 8));
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className={cn(
          'rounded-[12px] border border-border-soft bg-surface p-5 shadow-[var(--shadow-card)]',
          className,
        )}
      >
        <span className="visually-hidden">{label}</span>
        <div aria-hidden="true" className="space-y-4">
          <div className="h-4 w-40 animate-pulse rounded-[6px] bg-[#E9EFEA]" />
          <div className="space-y-2.5">
            {Array.from({ length: rowCount }).map((_, index) => (
              <div
                key={index}
                className={cn(
                  'h-10 animate-pulse rounded-[8px] bg-[#E9EFEA]',
                  index === rowCount - 1 && 'w-4/5',
                )}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        fullScreen
          ? 'flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas px-4 text-center'
          : 'flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-[12px] border border-border-soft bg-surface p-8 text-center shadow-[var(--shadow-card)]',
        className,
      )}
    >
      <LoadingSpinner size="lg" tone="emerald" />
      <p className="text-sm font-medium text-slate-text">{label}</p>
    </div>
  );
}
