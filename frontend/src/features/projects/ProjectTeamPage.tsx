import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { Button, ErrorState, InfoCircleIcon, PlusIcon } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import type { ProjectMember } from '@/types/project';
import { AddMemberDialog } from './components/AddMemberDialog';
import { MemberList } from './components/MemberList';
import { ProjectErrorState } from './components/ProjectErrorState';
import { ProjectWorkspaceHeader } from './components/ProjectWorkspaceHeader';
import { RemoveMemberDialog } from './components/RemoveMemberDialog';
import { useProjectDetail, useProjectMembers } from './useProjectData';

export function ProjectTeamPage() {
  const { projectId } = useParams();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<ProjectMember | null>(null);

  const {
    project,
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

  useDocumentTitle(project ? `${project.name} — Team` : 'Project Team');

  const handleMembershipChanged = () => {
    reloadMembers();
    reloadProject();
  };

  if (isLoadingProject || (Boolean(project) && isLoadingMembers && members.length === 0)) {
    return (
      <div className="space-y-6">
        <LoadingState variant="skeleton" skeletonRows={4} label="Loading project team..." />
      </div>
    );
  }

  if (projectError) {
    return (
      <ProjectErrorState
        error={projectError}
        onRetry={reloadProject}
        accessDeniedMessage="You must be a member of this project to view its roster."
        fallbackTitle="Unable to load project team"
      />
    );
  }

  if (!project) {
    return (
      <ErrorState
        statusCode={404}
        title="Project not found"
        message="This project does not exist or may have been deleted."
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

  if (membersError) {
    return (
      <div className="space-y-6">
        <ProjectWorkspaceHeader project={project} />
        <ProjectErrorState
          error={membersError}
          onRetry={reloadMembers}
          accessDeniedMessage="You must be a member of this project to view its roster."
          fallbackTitle="Unable to load project members"
        />
      </div>
    );
  }

  const isOwner = project.myRole === 'OWNER';

  return (
    <div className="space-y-6">
      <ProjectWorkspaceHeader
        project={project}
        actions={
          isOwner ? (
            <Button leftIcon={<PlusIcon />} onClick={() => setIsAddOpen(true)}>
              Add Member
            </Button>
          ) : undefined
        }
      />

      {!isOwner ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-[8px] border border-semantic-info-border bg-semantic-info-bg px-4 py-3 text-sm text-semantic-info"
        >
          <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Only the Project Owner can add or remove members in this project.</span>
        </div>
      ) : null}

      <MemberList
        members={members}
        callerRole={project.myRole}
        onRequestRemove={(member) => setMemberToRemove(member)}
      />

      {isOwner && members.length === 1 ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-border-soft bg-surface px-4 py-3 text-sm text-slate-text"
        >
          <div className="flex items-center gap-2.5">
            <InfoCircleIcon className="h-4 w-4 shrink-0 text-semantic-info" />
            <span>
              Working solo right now? Add existing registered teammates by entering their exact email
              address.
            </span>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setIsAddOpen(true)}>
            Add Member by Email
          </Button>
        </div>
      ) : null}

      {isOwner ? (
        <>
          <AddMemberDialog
            isOpen={isAddOpen}
            onClose={() => setIsAddOpen(false)}
            projectId={project.id}
            projectName={project.name}
            onMemberAdded={handleMembershipChanged}
          />
          <RemoveMemberDialog
            projectId={project.id}
            member={memberToRemove}
            projectName={project.name}
            onClose={() => setMemberToRemove(null)}
            onMemberRemoved={handleMembershipChanged}
          />
        </>
      ) : null}
    </div>
  );
}
