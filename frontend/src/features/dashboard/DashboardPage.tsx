import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ProjectCard, StatCard } from '@/components/domain';
import {
  CheckCircleIcon,
  ChevronRightIcon,
  EmptyState,
  ErrorState,
  FolderIcon,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authContext';
import { normalizeApiError } from '@/features/projects/useProjectData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError, dashboardService } from '@/services';
import type { DashboardData } from '@/types/dashboard';
import { AssignedTasksPreview } from './components/AssignedTasksPreview';
import { DashboardSkeleton } from './components/DashboardSkeleton';

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function ToDoMetricIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8" />
    </svg>
  );
}

function InProgressMetricIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();

  const [data, setData] = useState<DashboardData | null>(null);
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

    void dashboardService
      .getDashboard(controller.signal)
      .then((dashboard) => {
        if (!controller.signal.aborted) {
          setData(dashboard);
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setError(normalizeApiError(err, 'Your workspace summary could not be loaded right now.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [reloadNonce]);

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there';

  let body: ReactNode;

  if (isLoading) {
    body = <DashboardSkeleton />;
  } else if (error) {
    body = (
      <ErrorState
        statusCode={error.status || 503}
        title="Unable to load your dashboard"
        message={
          error.message ||
          'Your workspace summary and recent tasks could not be loaded right now. Please try again.'
        }
        onRetry={reload}
        secondaryAction={
          <Link
            to={RoutePaths.projects}
            className="inline-flex min-h-[36px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-3 text-xs font-medium text-dark-text hover:bg-canvas"
          >
            Go to Projects
          </Link>
        }
      />
    );
  } else if (!data || data.recentProjects.length === 0) {
    const summary = data?.summary ?? {
      accessibleProjectsCount: 0,
      assignedToDoCount: 0,
      assignedInProgressCount: 0,
      assignedCompletedCount: 0,
    };
    body = (
      <div className="space-y-6">
        <section
          aria-label="Workspace summary metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            label="Accessible Projects"
            value={summary.accessibleProjectsCount}
            icon={<FolderIcon className="h-5 w-5" />}
            to={RoutePaths.projects}
          />
          <StatCard
            label="Assigned To Do"
            value={summary.assignedToDoCount}
            icon={<ToDoMetricIcon />}
            to={`${RoutePaths.myWork}?status=TO_DO`}
          />
          <StatCard
            label="In Progress"
            value={summary.assignedInProgressCount}
            icon={<InProgressMetricIcon />}
            to={`${RoutePaths.myWork}?status=IN_PROGRESS`}
          />
          <StatCard
            label="Completed"
            value={summary.assignedCompletedCount}
            icon={<CheckCircleIcon className="h-5 w-5" />}
            to={`${RoutePaths.myWork}?status=COMPLETED`}
          />
        </section>

        <EmptyState
          title="Your workspace is ready"
          description="You do not belong to any projects yet. Explore Projects to create a workspace or collaborate once a teammate adds you by email."
          action={
            <Link
              to={RoutePaths.projects}
              className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] bg-brand-emerald px-4 text-sm font-medium text-surface transition-colors hover:bg-brand-emerald-hover"
            >
              Go to Projects
            </Link>
          }
          secondaryAction={
            <Link
              to={RoutePaths.profile}
              className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
            >
              View Profile
            </Link>
          }
        />
      </div>
    );
  } else {
    body = (
      <div className="space-y-6">
        <section
          aria-label="Workspace summary metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            label="Accessible Projects"
            value={data.summary.accessibleProjectsCount}
            icon={<FolderIcon className="h-5 w-5" />}
            to={RoutePaths.projects}
          />
          <StatCard
            label="Assigned To Do"
            value={data.summary.assignedToDoCount}
            icon={<ToDoMetricIcon />}
            to={`${RoutePaths.myWork}?status=TO_DO`}
          />
          <StatCard
            label="In Progress"
            value={data.summary.assignedInProgressCount}
            icon={<InProgressMetricIcon />}
            to={`${RoutePaths.myWork}?status=IN_PROGRESS`}
          />
          <StatCard
            label="Completed"
            value={data.summary.assignedCompletedCount}
            icon={<CheckCircleIcon className="h-5 w-5" />}
            to={`${RoutePaths.myWork}?status=COMPLETED`}
          />
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <section aria-label="Assigned tasks preview" className="lg:col-span-7">
            <AssignedTasksPreview tasks={data.assignedTasksPreview} />
          </section>

          <section aria-labelledby="recent-projects-heading" className="space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2
                  id="recent-projects-heading"
                  className="font-heading text-lg font-semibold leading-snug text-dark-text"
                >
                  Recent Projects
                </h2>
                <p className="text-xs text-slate-text">Workspaces you own or collaborate in</p>
              </div>
              <Link
                to={RoutePaths.projects}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-hover"
              >
                <span>All Projects</span>
                <ChevronRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {data.recentProjects.map((project) => (
                <ProjectCard key={project.id} project={project} headingAs="h3" />
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="dashboard-welcome-heading"
        className="flex flex-col gap-4 border-b border-border-soft pb-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-1">
          <h1
            id="dashboard-welcome-heading"
            className="font-heading text-2xl font-bold tracking-[-0.015em] text-dark-text"
          >
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-slate-text">
            Here is an overview of your accessible projects and assigned tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={RoutePaths.myWork}
            className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
          >
            My Work
          </Link>
          <Link
            to={RoutePaths.projects}
            className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] bg-brand-emerald px-4 text-sm font-medium text-surface transition-colors hover:bg-brand-emerald-hover"
          >
            Browse Projects
          </Link>
        </div>
      </section>

      {body}
    </div>
  );
}
