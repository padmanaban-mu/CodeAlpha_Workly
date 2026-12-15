import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { PriorityIndicator, StatusBadge } from '@/components/domain';
import {
  Badge,
  Button,
  Card,
  ChevronRightIcon,
  EmptyState,
  ErrorState,
  FolderIcon,
  Input,
  Select,
} from '@/components/ui';
import { normalizeApiError } from '@/features/projects/useProjectData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError, dashboardService } from '@/services';
import type { PagedResponse, TaskPriority, TaskStatus } from '@/types/api';
import type { DashboardSummary } from '@/types/dashboard';
import type { AssignedTaskItem } from '@/types/task';

type StatusFilter = 'ALL' | TaskStatus;

const DEFAULT_PAGE_SIZE = 20;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const STATUS_OPTIONS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'TO_DO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
];

const PRIORITY_FILTER_OPTIONS = [
  { value: '', label: 'All priorities' },
  { value: 'HIGH', label: 'High priority' },
  { value: 'MEDIUM', label: 'Medium priority' },
  { value: 'LOW', label: 'Low priority' },
] as const;

const SORT_OPTIONS = [
  { value: '', label: 'Due date (upcoming first)' },
  { value: 'updatedAt,desc', label: 'Recently updated' },
  { value: 'createdAt,desc', label: 'Newest created' },
  { value: 'priority,desc', label: 'Priority (high–low)' },
  { value: 'title,asc', label: 'Title (A–Z)' },
] as const;

const ALLOWED_SORTS = new Set<string>(SORT_OPTIONS.map((item) => item.value));

const DUE_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function formatDueDate(isoDate: string | null): string {
  if (!isoDate) {
    return 'No due date';
  }
  const parsed = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? isoDate : DUE_DATE_FORMATTER.format(parsed);
}

function resolveStatusFilter(raw: string | null): StatusFilter {
  if (raw === 'TO_DO' || raw === 'IN_PROGRESS' || raw === 'COMPLETED') {
    return raw;
  }
  return 'ALL';
}

function resolvePriorityFilter(raw: string | null): TaskPriority | undefined {
  if (raw === 'LOW' || raw === 'MEDIUM' || raw === 'HIGH') {
    return raw;
  }
  return undefined;
}

function resolveDueDateFilter(raw: string | null): string | undefined {
  return raw && ISO_DATE_PATTERN.test(raw) ? raw : undefined;
}

function resolveSortParam(raw: string | null): string {
  return raw && ALLOWED_SORTS.has(raw) ? raw : '';
}

function parsePageParam(raw: string | null): number {
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function parseSizeParam(raw: string | null): number {
  if (!raw) {
    return DEFAULT_PAGE_SIZE;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 100 ? parsed : DEFAULT_PAGE_SIZE;
}

function CommentBubbleIcon() {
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

export function MyWorkPage() {
  useDocumentTitle('My Work');
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilter = resolveStatusFilter(searchParams.get('status'));
  const priorityFilter = resolvePriorityFilter(searchParams.get('priority'));
  const dueDateFilter = resolveDueDateFilter(searchParams.get('dueDate'));
  const sortParam = resolveSortParam(searchParams.get('sort'));
  const page = parsePageParam(searchParams.get('page'));
  const size = parseSizeParam(searchParams.get('size'));

  const [taskPage, setTaskPage] = useState<PagedResponse<AssignedTaskItem> | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiClientError | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    const statusParam = statusFilter === 'ALL' ? undefined : statusFilter;

    void Promise.all([
      dashboardService.getAssignedTasks(
        {
          status: statusParam,
          priority: priorityFilter,
          dueDate: dueDateFilter,
          page,
          size,
          sort: sortParam || undefined,
        },
        controller.signal,
      ),
      dashboardService
        .getDashboard(controller.signal)
        .then((res) => res.summary)
        .catch((err: unknown) => {
          if (isAbortError(err)) {
            throw err;
          }
          return null;
        }),
    ])
      .then(([tasksResponse, summaryData]) => {
        if (!controller.signal.aborted) {
          setTaskPage(tasksResponse);
          setSummary(summaryData);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setError(normalizeApiError(err, 'Your personal task list could not be loaded right now.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [statusFilter, priorityFilter, dueDateFilter, page, size, sortParam, reloadNonce]);

  const updateParams = (updates: Record<string, string | undefined>, resetPage = true) => {
    const nextParams = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, value);
      }
    }
    if (resetPage) {
      nextParams.delete('page');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const goToPage = (nextPage: number) => {
    updateParams({ page: nextPage <= 0 ? undefined : String(nextPage) }, false);
  };

  const clearAllFilters = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    nextParams.delete('priority');
    nextParams.delete('dueDate');
    nextParams.delete('page');
    setSearchParams(nextParams, { replace: true });
  };

  const tasks = taskPage?.items ?? [];
  const totalElements = taskPage?.totalElements ?? 0;
  const totalPages = taskPage?.totalPages ?? 0;
  const currentPage = taskPage?.page ?? page;
  const hasNext = taskPage?.hasNext ?? false;
  const hasSecondaryFilters = Boolean(priorityFilter || dueDateFilter);
  const hasAnyFilter = statusFilter !== 'ALL' || hasSecondaryFilters;

  const totalAssignedFromSummary = summary
    ? summary.assignedToDoCount + summary.assignedInProgressCount + summary.assignedCompletedCount
    : null;

  const getTabCount = (tab: StatusFilter): number | null => {
    if (hasSecondaryFilters) {
      return statusFilter === tab && taskPage ? taskPage.totalElements : null;
    }
    if (summary) {
      if (tab === 'ALL') return summary.assignedToDoCount + summary.assignedInProgressCount + summary.assignedCompletedCount;
      if (tab === 'TO_DO') return summary.assignedToDoCount;
      if (tab === 'IN_PROGRESS') return summary.assignedInProgressCount;
      return summary.assignedCompletedCount;
    }
    if (statusFilter === tab && taskPage) {
      return taskPage.totalElements;
    }
    return null;
  };

  const headerBadgeCount = hasSecondaryFilters
    ? totalElements
    : (totalAssignedFromSummary ?? (statusFilter === 'ALL' ? totalElements : null));

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-border-soft pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-bold tracking-[-0.015em] text-dark-text">
              My Work
            </h1>
            {!isLoading && !error && headerBadgeCount !== null ? (
              <Badge tone="neutral" shape="pill" size="sm" className="tabular-nums">
                {headerBadgeCount} {hasSecondaryFilters ? 'matching' : 'assigned'}
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-slate-text">
            Tasks assigned to you across accessible WORKLY projects.
          </p>
        </div>

        <Link
          to={RoutePaths.projects}
          className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
        >
          Browse Projects
        </Link>
      </section>

      <div className="space-y-4">
        {/* Status Filter Segmented Controls + Priority / Due Date / Sort Bar */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter assigned tasks by status"
            className="flex flex-wrap items-center gap-2"
          >
            {STATUS_OPTIONS.map((option) => {
              const count = getTabCount(option.value);
              const isSelected = statusFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    updateParams({
                      status: option.value === 'ALL' ? undefined : option.value,
                    })
                  }
                  className={cn(
                    'inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border px-3.5 text-sm font-medium transition-colors',
                    isSelected
                      ? 'border-brand-emerald bg-brand-emerald text-surface'
                      : 'border-border-soft bg-surface text-dark-text hover:bg-canvas',
                  )}
                >
                  <span>{option.label}</span>
                  {count !== null ? (
                    <span
                      className={cn(
                        'text-xs tabular-nums',
                        isSelected ? 'text-surface/90' : 'text-slate-text',
                      )}
                    >
                      ({count})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="min-w-[148px]">
              <Select
                compact
                aria-label="Filter assigned tasks by priority"
                value={priorityFilter ?? ''}
                options={PRIORITY_FILTER_OPTIONS}
                onChange={(event) =>
                  updateParams({ priority: event.target.value || undefined })
                }
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Input
                compact
                type="date"
                aria-label="Filter assigned tasks by due date"
                value={dueDateFilter ?? ''}
                onChange={(event) =>
                  updateParams({ dueDate: event.target.value || undefined })
                }
              />
              {dueDateFilter ? (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Clear due date filter"
                  onClick={() => updateParams({ dueDate: undefined })}
                >
                  Clear
                </Button>
              ) : null}
            </div>

            <div className="min-w-[190px]">
              <Select
                compact
                aria-label="Sort assigned tasks"
                value={sortParam}
                options={SORT_OPTIONS}
                onChange={(event) =>
                  updateParams({ sort: event.target.value || undefined })
                }
              />
            </div>

            {hasAnyFilter ? (
              <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                Reset filters
              </Button>
            ) : null}
          </div>
        </div>

        {isLoading ? (
          <LoadingState variant="skeleton" skeletonRows={5} label="Loading assigned tasks..." />
        ) : error ? (
          <ErrorState
            statusCode={error.status || 503}
            title="Unable to load assigned tasks"
            message={
              error.message || 'Your personal task list could not be loaded right now. Please try again.'
            }
            onRetry={reload}
            secondaryAction={
              <Link
                to={RoutePaths.dashboard}
                className="inline-flex min-h-[36px] items-center rounded-[8px] border border-border-soft bg-surface px-3 text-xs font-medium text-dark-text hover:bg-canvas"
              >
                Back to Dashboard
              </Link>
            }
          />
        ) : tasks.length === 0 ? (
          hasAnyFilter ? (
            <EmptyState
              compact
              title="No matching assigned tasks"
              description="No assigned tasks match the currently selected status, priority, or due date filters."
              action={
                <Button variant="secondary" size="sm" onClick={clearAllFilters}>
                  Show all tasks
                </Button>
              }
            />
          ) : totalElements > 0 && currentPage > 0 ? (
            <EmptyState
              compact
              title="No tasks on this page"
              description="You navigated beyond the last page of your assigned tasks."
              action={
                <Button variant="secondary" size="sm" onClick={() => goToPage(0)}>
                  Return to First Page
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<FolderIcon className="h-5 w-5" />}
              title="No tasks assigned to you yet"
              description="Tasks assigned to you inside any accessible project will appear here for focused tracking."
              action={
                <Link
                  to={RoutePaths.projects}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] bg-brand-emerald px-4 text-sm font-medium text-surface transition-colors hover:bg-brand-emerald-hover"
                >
                  Browse Projects
                </Link>
              }
            />
          )
        ) : (
          <div className="space-y-4">
            <Card padding="none">
              {/* Desktop semantic table (>= 1024px) */}
              <div
                tabIndex={0}
                role="region"
                aria-label="Assigned tasks table"
                className="hidden overflow-x-auto lg:block"
              >
                <table className="w-full border-collapse text-left">
                  <thead className="border-b border-border-soft bg-canvas text-xs font-semibold uppercase tracking-wide text-slate-text">
                    <tr>
                      <th scope="col" className="px-5 py-3">
                        Task
                      </th>
                      <th scope="col" className="px-5 py-3">
                        Project
                      </th>
                      <th scope="col" className="px-5 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-5 py-3">
                        Priority
                      </th>
                      <th scope="col" className="px-5 py-3">
                        Due Date
                      </th>
                      <th scope="col" className="px-5 py-3 text-right">
                        Board
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft text-sm">
                    {tasks.map((task) => {
                      const taskLink = `/projects/${task.projectId}/board?task=${task.id}`;
                      return (
                        <tr key={task.id} className="transition-colors hover:bg-[#F9FBF8]">
                          <td className="px-5 py-3.5">
                            <div className="space-y-1">
                              <Link
                                to={taskLink}
                                className="font-heading font-semibold text-dark-text transition-colors hover:text-brand-emerald"
                              >
                                {task.title}
                              </Link>
                              {task.commentCount > 0 ? (
                                <p className="flex items-center gap-1 text-xs text-slate-text tabular-nums">
                                  <CommentBubbleIcon />
                                  <span>
                                    {task.commentCount}{' '}
                                    {task.commentCount === 1 ? 'comment' : 'comments'}
                                  </span>
                                </p>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <Link
                              to={`/projects/${task.projectId}`}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-text transition-colors hover:text-dark-text"
                            >
                              <FolderIcon className="h-3.5 w-3.5" />
                              <span>{task.projectName}</span>
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <StatusBadge status={task.status} />
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <PriorityIndicator priority={task.priority} />
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-text tabular-nums">
                            {formatDueDate(task.dueDate)}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <Link
                              to={taskLink}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-hover"
                            >
                              <span>Open Task</span>
                              <ChevronRightIcon className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile & tablet card stack (< 1024px) */}
              <ul aria-label="Assigned tasks list" className="divide-y divide-border-soft lg:hidden">
                {tasks.map((task) => {
                  const taskLink = `/projects/${task.projectId}/board?task=${task.id}`;
                  return (
                    <li key={task.id} className="space-y-3 p-4">
                      <div className="space-y-1.5">
                        <Link
                          to={taskLink}
                          className="block font-heading text-sm font-semibold leading-snug text-dark-text hover:text-brand-emerald"
                        >
                          {task.title}
                        </Link>
                        <Link
                          to={`/projects/${task.projectId}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-text hover:text-dark-text"
                        >
                          <FolderIcon className="h-3.5 w-3.5" />
                          <span>{task.projectName}</span>
                        </Link>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={task.status} />
                        <PriorityIndicator priority={task.priority} />
                        <span className="text-xs text-slate-text tabular-nums">
                          {formatDueDate(task.dueDate)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-border-soft pt-2.5 text-xs">
                        <span className="inline-flex items-center gap-1 text-slate-text tabular-nums">
                          <CommentBubbleIcon />
                          <span>
                            {task.commentCount} {task.commentCount === 1 ? 'comment' : 'comments'}
                          </span>
                        </span>
                        <Link
                          to={taskLink}
                          className="inline-flex items-center gap-1 font-semibold text-brand-emerald hover:text-brand-emerald-hover"
                        >
                          <span>Open on Board</span>
                          <ChevronRightIcon className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>

            {totalPages > 1 ? (
              <nav
                aria-label="Assigned tasks pagination"
                className="flex flex-col gap-3 border-t border-border-soft pt-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="text-xs text-slate-text tabular-nums">
                  Page <span className="font-semibold text-dark-text">{currentPage + 1}</span> of{' '}
                  <span className="font-semibold text-dark-text">{totalPages}</span> ({totalElements}{' '}
                  {totalElements === 1 ? 'task' : 'tasks'})
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={currentPage <= 0}
                    onClick={() => goToPage(currentPage - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!hasNext}
                    onClick={() => goToPage(currentPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              </nav>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
