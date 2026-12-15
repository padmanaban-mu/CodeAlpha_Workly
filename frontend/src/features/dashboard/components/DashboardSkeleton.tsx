import { LoadingState } from '@/components/LoadingState';

/**
 * Layout-matched loading skeleton grid preventing cumulative layout shift while dashboard data loads.
 * Avoids showing placeholder zeros that could be mistaken for actual workspace metrics.
 */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="space-y-6">
      <span className="visually-hidden">Loading dashboard summary and recent work...</span>

      <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-[12px] border border-border-soft bg-surface p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-3">
                <div className="h-3.5 w-28 animate-pulse rounded-[4px] bg-[#E9EFEA]" />
                <div className="h-7 w-12 animate-pulse rounded-[6px] bg-[#E9EFEA]" />
              </div>
              <div className="h-10 w-10 animate-pulse rounded-[10px] bg-[#E9EFEA]" />
            </div>
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LoadingState variant="skeleton" skeletonRows={4} label="Loading assigned tasks..." />
        </div>
        <div className="lg:col-span-5">
          <LoadingState variant="skeleton" skeletonRows={3} label="Loading recent projects..." />
        </div>
      </div>
    </div>
  );
}
