import { Link } from 'react-router-dom';
import { PriorityIndicator, StatusBadge } from '@/components/domain';
import { Card, ChevronRightIcon, EmptyState, FolderIcon } from '@/components/ui';
import { RoutePaths } from '@/routes/RouteBoundaries';
import type { DashboardAssignedTaskPreview } from '@/types/dashboard';

export interface AssignedTasksPreviewProps {
  tasks: readonly DashboardAssignedTaskPreview[];
}

const DUE_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
});

function formatDueDate(isoDate: string | null): string | null {
  if (!isoDate) {
    return null;
  }
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return `Due ${DUE_DATE_FORMATTER.format(parsed)}`;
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
 * Assigned Tasks preview section displaying task title, project context, status, priority,
 * optional due date, and route links to task details (`/projects/:projectId/board?task=:taskId`).
 */
export function AssignedTasksPreview({ tasks }: AssignedTasksPreviewProps) {
  if (tasks.length === 0) {
    return (
      <Card
        title="Assigned Tasks"
        subtitle="Tasks currently assigned to you across accessible projects"
        actions={
          <Link
            to={RoutePaths.myWork}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-hover"
          >
            <span>My Work</span>
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <EmptyState
          compact
          icon={<FolderIcon className="h-5 w-5" />}
          title="No tasks assigned to you yet"
          description="When a project owner or teammate assigns a task to you, it will appear here."
          action={
            <Link
              to={RoutePaths.projects}
              className="inline-flex min-h-[38px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
            >
              Browse Projects
            </Link>
          }
          className="border-0 shadow-none"
        />
      </Card>
    );
  }

  return (
    <Card
      padding="none"
      title="Assigned Tasks"
      subtitle="Your upcoming and active deliverables across projects"
      actions={
        <Link
          to={RoutePaths.myWork}
          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-hover"
        >
          <span>View all in My Work</span>
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <ul className="divide-y divide-border-soft">
        {tasks.map((task) => {
          const dueLabel = formatDueDate(task.dueDate);
          return (
            <li
              key={task.id}
              className="px-5 py-4 transition-colors hover:bg-[#F9FBF8]"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Link
                    to={`/projects/${task.projectId}/board?task=${task.id}`}
                    className="block font-heading text-sm font-semibold leading-snug text-dark-text transition-colors hover:text-brand-emerald"
                  >
                    {task.title}
                  </Link>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-text">
                    <Link
                      to={`/projects/${task.projectId}`}
                      className="inline-flex items-center gap-1 font-medium text-slate-text transition-colors hover:text-dark-text"
                    >
                      <FolderIcon className="h-3.5 w-3.5" />
                      <span>{task.projectName}</span>
                    </Link>

                    {dueLabel ? (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarIcon />
                        <span>{dueLabel}</span>
                      </span>
                    ) : null}

                    {task.commentCount > 0 ? (
                      <span
                        aria-label={`${task.commentCount} ${task.commentCount === 1 ? 'comment' : 'comments'}`}
                        className="inline-flex items-center gap-1 tabular-nums"
                      >
                        <CommentBubbleIcon />
                        <span>{task.commentCount}</span>
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                  <StatusBadge status={task.status} />
                  <PriorityIndicator priority={task.priority} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
