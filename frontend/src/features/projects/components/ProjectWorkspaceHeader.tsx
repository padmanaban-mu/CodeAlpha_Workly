import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { RoleBadge } from '@/components/domain';
import { cn } from '@/lib/cn';
import type { ProjectDetail } from '@/types/project';

export interface ProjectWorkspaceHeaderProps {
  project: ProjectDetail;
  actions?: ReactNode;
}

/**
 * Shared project workspace header rendering title, role badge, description, primary actions,
 * and sub-navigation tabs (`Overview`, `Board`, `Team`, and Owner-only `Settings`).
 */
export function ProjectWorkspaceHeader({ project, actions }: ProjectWorkspaceHeaderProps) {
  const basePath = `/projects/${project.id}`;
  const isOwner = project.myRole === 'OWNER';

  const tabs = [
    { label: 'Overview', to: basePath, end: true },
    { label: 'Board', to: `${basePath}/board`, end: false },
    { label: 'Team', to: `${basePath}/team`, end: false },
    ...(isOwner ? [{ label: 'Settings', to: `${basePath}/settings`, end: false }] : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-bold tracking-[-0.015em] text-dark-text">
              {project.name}
            </h1>
            <RoleBadge role={project.myRole} />
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-text">
            {project.description?.trim() || 'No project description added yet.'}
          </p>
        </div>

        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>

      <nav
        aria-label="Project sections"
        className="flex items-center gap-1 overflow-x-auto border-b border-border-soft"
      >
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                'inline-flex min-h-[40px] shrink-0 items-center border-b-2 px-3.5 text-sm transition-colors',
                isActive
                  ? 'border-brand-emerald font-semibold text-brand-emerald'
                  : 'border-transparent font-medium text-slate-text hover:text-dark-text',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
