import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { MyWorkPage } from '@/features/my-work/MyWorkPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { ProjectDetailsPage } from '@/features/projects/ProjectDetailsPage';
import { ProjectSettingsPage } from '@/features/projects/ProjectSettingsPage';
import { ProjectTeamPage } from '@/features/projects/ProjectTeamPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { ProjectBoardPage } from '@/features/tasks/ProjectBoardPage';
import { AppLayout } from '@/layouts/AppLayout';
import { PublicLayout } from '@/layouts/PublicLayout';
import { ProtectedRoute, PublicRoute, RoutePaths } from '@/routes/RouteBoundaries';

const DevComponentShowcasePage = import.meta.env.DEV
  ? lazy(() =>
      import('@/features/dev/ComponentShowcasePage').then((module) => ({
        default: module.ComponentShowcasePage,
      })),
    )
  : null;

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState fullScreen label="Loading WORKLY..." />}>
      <Routes>
        <Route path={RoutePaths.root} element={<Navigate to={RoutePaths.dashboard} replace />} />

        <Route element={<PublicRoute />}>
          <Route element={<PublicLayout />}>
            <Route path={RoutePaths.login} element={<LoginPage />} />
            <Route path={RoutePaths.register} element={<RegisterPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path={RoutePaths.dashboard} element={<DashboardPage />} />
            <Route path={RoutePaths.myWork} element={<MyWorkPage />} />
            <Route path={RoutePaths.projects} element={<ProjectsPage />} />
            <Route path={RoutePaths.projectOverview} element={<ProjectDetailsPage />} />
            <Route path={RoutePaths.projectBoard} element={<ProjectBoardPage />} />
            <Route path={RoutePaths.projectTeam} element={<ProjectTeamPage />} />
            <Route path={RoutePaths.projectSettings} element={<ProjectSettingsPage />} />
            <Route path={RoutePaths.profile} element={<ProfilePage />} />
            <Route path={RoutePaths.settings} element={<SettingsPage />} />
          </Route>
        </Route>

        {import.meta.env.DEV && DevComponentShowcasePage ? (
          <Route path="/__dev/components" element={<DevComponentShowcasePage />} />
        ) : null}

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
