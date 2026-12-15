import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import type { DashboardProjectSummary } from '@/types/dashboard';
import { ProjectProgressBar } from './ProjectProgressBar';
import { RoleBadge } from './RoleBadge';

export interface ProjectCardProps {
  project: DashboardProjectSummary;
  className?: string;
  headingAs?: 'h2' | 'h3';
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function formatUpdatedDate(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return 'Recently updated';
  }
  return `Updated ${DATE_FORMATTER.format(parsed)}`;
}

/**
 * Reusable project summary card linking to `/projects/:projectId` with role, description,
 * member count, completion bar, and updated date.
 */
export function ProjectCard({ project, className, headingAs = 'h2' }: ProjectCardProps) {
  const Heading = headingAs;
  return (
    <Link
      to={`/projects/${project.id}`}
      className={cn(
        'group block rounded-[12px] border border-border-soft bg-surface p-5 shadow-[var(--shadow-card)]',
        'transition-[border-color,box-shadow] hover:border-[#C8D5CE] hover:shadow-[var(--shadow-hover)]',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <Heading className="min-w-0 font-heading text-base font-semibold leading-snug text-dark-text transition-colors group-hover:text-brand-emerald">
          {project.name}
        </Heading>
        <RoleBadge role={project.myRole} />
      </div>

      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-text">
        {project.description?.trim() || 'No project description provided.'}
      </p>

      <div className="mt-4">
        <ProjectProgressBar
          completedCount={project.completedTaskCount}
          totalCount={project.totalTaskCount}
          projectName={project.name}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-3 text-xs text-slate-text">
        <span className="font-medium tabular-nums">
          {project.memberCount} {project.memberCount === 1 ? 'member' : 'members'}
        </span>
        <span>{formatUpdatedDate(project.updatedAt)}</span>
      </div>
    </Link>
  );
}
