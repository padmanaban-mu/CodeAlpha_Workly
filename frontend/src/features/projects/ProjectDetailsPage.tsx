import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { ProjectProgressBar, RoleBadge } from '@/components/domain';
import {
  Avatar,
  AvatarGroup,
  Button,
  Card,
  ChevronRightIcon,
  Divider,
  ErrorState,
} from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ProjectErrorState } from './components/ProjectErrorState';
import { EditProjectDialog } from './components/ProjectFormDialog';
import { ProjectWorkspaceHeader } from './components/ProjectWorkspaceHeader';
import { useProjectDetail, useProjectMembers } from './useProjectData';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function formatDate(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  return Number.isNaN(parsed.getTime()) ? '—' : DATE_FORMATTER.format(parsed);
}

export function ProjectDetailsPage() {
  const { projectId } = useParams();
  const [isEditOpen, setIsEditOpen] = useState(false);

  const {
    project,
    setProject,
    isLoading: isLoadingProject,
    error: projectError,
    reload: reloadProject,
  } = useProjectDetail(projectId);

  const {
    members,
    isLoading: isLoadingMembers,
    error: membersError,
    reload: reloadMembers,
  } = useProjectMembers(projectId, Boolean(project));

  useDocumentTitle(project ? project.name : 'Project Overview');

  if (isLoadingProject) {
    return (
      <div className="space-y-6">
        <LoadingState variant="skeleton" skeletonRows={2} label="Loading project summary..." />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <LoadingState variant="skeleton" skeletonRows={3} label="Loading task progress..." />
          </div>
          <div className="lg:col-span-5">
            <LoadingState variant="skeleton" skeletonRows={3} label="Loading member overview..." />
          </div>
        </div>
      </div>
    );
  }

  if (projectError) {
    return <ProjectErrorState error={projectError} onRetry={reloadProject} />;
  }

  if (!project) {
    return (
      <ErrorState
        statusCode={404}
        title="Project not found"
        message="This project does not exist or may have been deleted by its owner."
        secondaryAction={
          <Link
            to={RoutePaths.projects}
            className="inline-flex min-h-[36px] items-center rounded-[8px] bg-brand-emerald px-3.5 text-xs font-medium text-surface hover:bg-brand-emerald-hover"
          >
            Back to Projects
          </Link>
        }
      />
    );
  }

  const isOwner = project.myRole === 'OWNER';

  return (
    <div className="space-y-6">
      <ProjectWorkspaceHeader
        project={project}
        actions={
          <>
            {isOwner ? (
              <Button variant="secondary" onClick={() => setIsEditOpen(true)}>
                Edit Project
              </Button>
            ) : null}
            <Link
              to={`/projects/${project.id}/board`}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] bg-brand-emerald px-4 text-sm font-medium text-surface transition-colors hover:bg-brand-emerald-hover"
            >
              <span>Open Board</span>
              <ChevronRightIcon className="h-4 w-4" />
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card
            title="Completion & Status Breakdown"
            subtitle="Task distribution across approved workflow stages."
            actions={
              <Link
                to={`/projects/${project.id}/board`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-hover"
              >
                <span>View Board</span>
                <ChevronRightIcon className="h-3.5 w-3.5" />
              </Link>
            }
          >
            <div className="space-y-5">
              <ProjectProgressBar
                completedCount={project.taskCounts.completed}
                totalCount={project.taskCounts.total}
                projectName={project.name}
              />

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[10px] border border-border-soft bg-canvas p-3.5">
                  <p className="text-xs font-medium text-slate-text">To Do</p>
                  <p className="mt-1 font-heading text-xl font-bold text-dark-text tabular-nums">
                    {project.taskCounts.toDo}
                  </p>
                </div>
                <div className="rounded-[10px] border border-brand-mint/70 bg-semantic-success-bg/60 p-3.5">
                  <p className="text-xs font-medium text-semantic-success">In Progress</p>
                  <p className="mt-1 font-heading text-xl font-bold text-dark-text tabular-nums">
                    {project.taskCounts.inProgress}
                  </p>
                </div>
                <div className="rounded-[10px] border border-brand-fresh/50 bg-[#EBF7F4] p-3.5">
                  <p className="text-xs font-medium text-semantic-success">Completed</p>
                  <p className="mt-1 font-heading text-xl font-bold text-dark-text tabular-nums">
                    {project.taskCounts.completed}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card title="Project Metadata" subtitle="Ownership, timeline, and workspace scope.">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <dt className="text-xs font-medium text-slate-text">Project Owner</dt>
                <dd className="flex items-center gap-2.5 pt-0.5">
                  <Avatar name={project.owner.fullName} size="xs" decorative />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-dark-text">
                      {project.owner.fullName}
                    </p>
                    <p className="truncate text-xs text-slate-text">{project.owner.email}</p>
                  </div>
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-xs font-medium text-slate-text">Your Role</dt>
                <dd className="pt-0.5">
                  <RoleBadge role={project.myRole} size="md" />
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-xs font-medium text-slate-text">Created</dt>
                <dd className="text-sm font-medium text-dark-text tabular-nums">
                  {formatDate(project.createdAt)}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-xs font-medium text-slate-text">Last Updated</dt>
                <dd className="text-sm font-medium text-dark-text tabular-nums">
                  {formatDate(project.updatedAt)}
                </dd>
              </div>
            </dl>

            {isOwner ? (
              <div className="mt-5 space-y-4">
                <Divider />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-text">
                    As Project Owner, you can edit project details or manage team access.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setIsEditOpen(true)}>
                      Edit Details
                    </Button>
                    <Link
                      to={`/projects/${project.id}/settings`}
                      className="inline-flex min-h-[36px] items-center rounded-[8px] border border-border-soft bg-surface px-3 text-xs font-medium text-dark-text transition-colors hover:bg-canvas"
                    >
                      Owner Settings
                    </Link>
                  </div>
                </div>
              </div>
            ) : null}
          </Card>
        </div>

        <section aria-label="Member overview" className="lg:col-span-5">
          <Card
            title="Team Overview"
            subtitle={`${project.memberCount} ${project.memberCount === 1 ? 'member' : 'members'} in this project`}
            actions={
              <Link
                to={`/projects/${project.id}/team`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-emerald hover:text-brand-emerald-hover"
              >
                <span>{isOwner ? 'Manage Team' : 'View Team'}</span>
                <ChevronRightIcon className="h-3.5 w-3.5" />
              </Link>
            }
          >
            <div className="space-y-4">
              {isLoadingMembers ? (
                <LoadingState variant="skeleton" skeletonRows={3} label="Loading members..." />
              ) : membersError ? (
                <ErrorState
                  statusCode={membersError.status || 503}
                  title="Unable to load members"
                  message={membersError.message || 'Member preview could not be retrieved.'}
                  onRetry={reloadMembers}
                />
              ) : members.length > 0 ? (
                <>
                  <AvatarGroup
                    members={members.map((m) => ({ id: m.userId, name: m.fullName }))}
                    max={5}
                    size="sm"
                  />
                  <ul className="divide-y divide-border-soft border-t border-border-soft pt-1">
                    {members.map((member) => (
                      <li
                        key={member.userId}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar name={member.fullName} size="xs" decorative />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-dark-text">
                              {member.fullName}
                            </p>
                            {member.jobTitle ? (
                              <p className="truncate text-xs text-slate-text">{member.jobTitle}</p>
                            ) : null}
                          </div>
                        </div>
                        <RoleBadge role={member.role} />
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-slate-text">No member preview available.</p>
              )}

              <Link
                to={`/projects/${project.id}/team`}
                className="inline-flex min-h-[38px] w-full items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
              >
                {isOwner ? 'Open Team Management' : 'Open Team Roster'}
              </Link>
            </div>
          </Card>
        </section>
      </div>

      {isOwner ? (
        <EditProjectDialog
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          project={project}
          onUpdated={(updated) => setProject(updated)}
        />
      ) : null}
    </div>
  );
}
