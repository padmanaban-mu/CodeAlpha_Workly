import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ui';
import { RoutePaths } from '@/routes/RouteBoundaries';
import type { ApiClientError } from '@/services';

export interface ProjectErrorStateProps {
  error: ApiClientError;
  onRetry?: () => void;
  accessDeniedMessage?: string;
  fallbackTitle?: string;
}

/**
 * Normalizes 403, 404/400, and generic backend failures across project workspace screens.
 */
export function ProjectErrorState({
  error,
  onRetry,
  accessDeniedMessage = 'Only active members of a project can view this resource.',
  fallbackTitle = 'Unable to load project',
}: ProjectErrorStateProps) {
  const backAction = (
    <Link
      to={RoutePaths.projects}
      className="inline-flex min-h-[36px] items-center rounded-[8px] border border-border-soft bg-surface px-3 text-xs font-medium text-dark-text hover:bg-canvas"
    >
      Back to Projects
    </Link>
  );

  if (error.status === 403) {
    return (
      <ErrorState
        statusCode={403}
        title="You do not have access to this project"
        message={error.message || accessDeniedMessage}
        secondaryAction={backAction}
      />
    );
  }

  if (error.status === 404 || error.status === 400) {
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

  return (
    <ErrorState
      statusCode={error.status || 503}
      title={fallbackTitle}
      message={error.message || 'Could not reach the server. Please try again.'}
      onRetry={onRetry}
      secondaryAction={backAction}
    />
  );
}
