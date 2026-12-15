import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { useAuth } from '@/features/auth/authContext';

export const RoutePaths = {
  root: '/',
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  myWork: '/my-work',
  projects: '/projects',
  projectOverview: '/projects/:projectId',
  projectBoard: '/projects/:projectId/board',
  projectTeam: '/projects/:projectId/team',
  projectSettings: '/projects/:projectId/settings',
  profile: '/profile',
  settings: '/settings',
} as const;

/**
 * Auth-aware guard for public routes (/login, /register).
 * Prevents authenticated users from re-entering auth screens and avoids UI flash during bootstrap.
 */
export function PublicRoute() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <LoadingState fullScreen label="Loading WORKLY..." />;
  }

  if (status === 'authenticated') {
    return <Navigate to={RoutePaths.dashboard} replace />;
  }

  return <Outlet />;
}

/**
 * Auth-aware guard for protected workspace routes.
 * Renders a full-screen loading indicator while `GET /api/auth/me` resolves and redirects
 * unauthenticated visitors cleanly to `/login`.
 */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <LoadingState fullScreen label="Verifying your WORKLY session..." />;
  }

  if (status === 'unauthenticated') {
    const requestedPath = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={RoutePaths.login}
        state={{ from: requestedPath }}
        replace
      />
    );
  }

  return <Outlet />;
}
