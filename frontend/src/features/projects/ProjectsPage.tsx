import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { ProjectCard } from '@/components/domain';
import { Button, EmptyState, ErrorState, FolderIcon, PlusIcon } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { CreateProjectDialog } from './components/ProjectFormDialog';
import { useProjectsList } from './useProjectData';

const DEFAULT_PAGE_SIZE = 12;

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

export function ProjectsPage() {
  useDocumentTitle('Projects');

  const [searchParams, setSearchParams] = useSearchParams();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const page = parsePageParam(searchParams.get('page'));
  const size = parseSizeParam(searchParams.get('size'));
  const { data, isLoading, error, reload } = useProjectsList(page, size);

  const goToPage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage <= 0) {
      nextParams.delete('page');
    } else {
      nextParams.set('page', String(nextPage));
    }
    setSearchParams(nextParams);
  };

  const handleProjectCreated = () => {
    if (page !== 0) {
      goToPage(0);
    } else {
      reload();
    }
  };

  const projects = data?.items ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const currentPage = data?.page ?? page;
  const hasNext = data?.hasNext ?? false;
  const rangeStart = totalElements === 0 ? 0 : currentPage * (data?.size ?? size) + 1;
  const rangeEnd = totalElements === 0 ? 0 : rangeStart + projects.length - 1;

  let subtitleText = 'Group workspaces you own or collaborate in.';
  if (!isLoading && !error && data) {
    subtitleText =
      totalElements === 0
        ? 'No accessible group workspaces yet.'
        : `Showing ${rangeStart}–${rangeEnd} of ${totalElements} accessible group ${totalElements === 1 ? 'workspace' : 'workspaces'}.`;
  }

  let content: ReactNode;

  if (isLoading) {
    content = (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <LoadingState
            key={index}
            variant="skeleton"
            skeletonRows={3}
            label="Loading project workspace..."
          />
        ))}
      </div>
    );
  } else if (error) {
    content = (
      <ErrorState
        statusCode={error.status || 503}
        title="Could not load your projects"
        message={
          error.message || 'Your accessible project list is temporarily unavailable. Please try again.'
        }
        onRetry={reload}
      />
    );
  } else if (projects.length === 0 && totalElements > 0 && currentPage > 0) {
    content = (
      <EmptyState
        icon={<FolderIcon className="h-5 w-5" />}
        title="No projects on this page"
        description="You navigated beyond the last page of your accessible projects."
        action={
          <Button variant="secondary" onClick={() => goToPage(0)}>
            Return to First Page
          </Button>
        }
      />
    );
  } else if (projects.length === 0) {
    content = (
      <EmptyState
        icon={<FolderIcon className="h-5 w-5" />}
        title="No projects yet"
        description="Create a group project to organize deliverables, assign tasks, and collaborate with teammates."
        action={
          <Button leftIcon={<PlusIcon />} onClick={() => setIsCreateOpen(true)}>
            Create Project
          </Button>
        }
      />
    );
  } else {
    content = (
      <div className="space-y-6">
        <section
          aria-label="Accessible projects"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        >
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </section>

        {totalPages > 1 ? (
          <nav
            aria-label="Projects pagination"
            className="flex flex-col gap-3 border-t border-border-soft pt-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-xs text-slate-text tabular-nums">
              Page <span className="font-semibold text-dark-text">{currentPage + 1}</span> of{' '}
              <span className="font-semibold text-dark-text">{totalPages}</span> ({totalElements}{' '}
              {totalElements === 1 ? 'project' : 'projects'})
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
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-border-soft pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-[-0.015em] text-dark-text">
            Projects
          </h1>
          <p className="text-sm text-slate-text">{subtitleText}</p>
        </div>

        <Button leftIcon={<PlusIcon />} onClick={() => setIsCreateOpen(true)}>
          New Project
        </Button>
      </section>

      {content}

      <CreateProjectDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleProjectCreated}
      />
    </div>
  );
}
