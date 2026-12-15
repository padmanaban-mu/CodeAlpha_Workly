import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import {
  AlertCircleIcon,
  Button,
  Card,
  ConfirmationDialog,
  ErrorState,
  useToast,
} from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError, projectService } from '@/services';
import { useActiveProject } from './activeProjectContext';
import { ProjectErrorState } from './components/ProjectErrorState';
import { EditProjectDialog } from './components/ProjectFormDialog';
import { ProjectWorkspaceHeader } from './components/ProjectWorkspaceHeader';
import { useProjectDetail } from './useProjectData';

export function ProjectSettingsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setActiveProject } = useActiveProject();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { project, setProject, isLoading, error, reload } = useProjectDetail(projectId);
  useDocumentTitle(project ? `${project.name} — Settings` : 'Project Settings');

  const handleConfirmDeleteProject = async () => {
    if (!project || isDeleting) {
      return;
    }
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await projectService.deleteProject(project.id);
      const deletedName = project.name;
      setIsDeleteConfirmOpen(false);
      setActiveProject(null);
      showToast({
        variant: 'success',
        title: 'Project deleted',
        message: `"${deletedName}" and its workspace data have been permanently deleted.`,
      });
      navigate(RoutePaths.projects, { replace: true });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to delete this project right now. Please try again.';
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return <LoadingState variant="skeleton" skeletonRows={3} label="Loading project settings..." />;
  }

  if (error) {
    return <ProjectErrorState error={error} onRetry={reload} />;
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

  if (project.myRole !== 'OWNER') {
    return (
      <ErrorState
        statusCode={403}
        title="Owner permission required"
        message="Only the Project Owner can update project settings."
        secondaryAction={
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex min-h-[36px] items-center rounded-[8px] bg-brand-emerald px-3.5 text-xs font-medium text-surface hover:bg-brand-emerald-hover"
          >
            Back to Project Overview
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <ProjectWorkspaceHeader project={project} />

      <div className="max-w-[640px] space-y-6">
        <Card
          title="General Project Details"
          subtitle="Update the project name or summary shared across your workspace."
          actions={
            <Button size="sm" onClick={() => setIsEditOpen(true)}>
              Edit Project
            </Button>
          }
        >
          <dl className="space-y-4">
            <div>
              <dt className="text-xs font-medium text-slate-text">Project name</dt>
              <dd className="mt-1 text-sm font-medium text-dark-text">{project.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-text">Description</dt>
              <dd className="mt-1 text-sm leading-relaxed text-dark-text">
                {project.description?.trim() || 'No description provided.'}
              </dd>
            </div>
          </dl>
        </Card>

        <Card
          title="Danger Zone"
          subtitle="Irreversible workspace actions restricted to the Project Owner."
          className="border-semantic-error-border"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-dark-text">Delete this project</p>
              <p className="text-xs leading-relaxed text-slate-text">
                Deleting a project permanently removes all tasks, comments, and member associations.
              </p>
            </div>
            <Button
              variant="destructive-outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setDeleteError(null);
                setIsDeleteConfirmOpen(true);
              }}
            >
              Delete Project
            </Button>
          </div>
        </Card>
      </div>

      <EditProjectDialog
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        project={project}
        onUpdated={(updated) => setProject(updated)}
      />

      <ConfirmationDialog
        isOpen={isDeleteConfirmOpen}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteError(null);
            setIsDeleteConfirmOpen(false);
          }
        }}
        onConfirm={() => {
          void handleConfirmDeleteProject();
        }}
        title={`Delete ${project.name}?`}
        description={
          <div className="space-y-2.5">
            {deleteError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3 py-2 text-xs text-semantic-error"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{deleteError}</span>
              </div>
            ) : null}
            <p>
              Deleting <strong className="font-semibold text-dark-text">{project.name}</strong>{' '}
              permanently removes all tasks, comments, and member associations.
            </p>
          </div>
        }
        confirmLabel="Delete Project"
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={isDeleting}
      />
    </div>
  );
}
