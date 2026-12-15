import { useState, type RefObject } from 'react';
import { Link, matchPath, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  ChevronDownIcon,
  ChevronRightIcon,
  DropdownMenu,
  IconButton,
  useToast,
  type DropdownMenuItem,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authContext';
import {
  useActiveProject,
  type ActiveProjectRef,
} from '@/features/projects/activeProjectContext';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError } from '@/services';

interface BreadcrumbSegment {
  label: string;
  to?: string;
}

interface HeaderContext {
  title: string;
  breadcrumbs: readonly BreadcrumbSegment[];
}

function UserCircleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

function SlidersIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function getHeaderContext(
  pathname: string,
  projectId?: string,
  activeProject?: ActiveProjectRef | null,
): HeaderContext {
  if (matchPath(RoutePaths.dashboard, pathname)) {
    return { title: 'Dashboard', breadcrumbs: [] };
  }
  if (matchPath(RoutePaths.myWork, pathname)) {
    return { title: 'My Work', breadcrumbs: [] };
  }
  if (matchPath(RoutePaths.projects, pathname)) {
    return { title: 'Projects', breadcrumbs: [] };
  }
  if (matchPath(RoutePaths.profile, pathname)) {
    return { title: 'My Profile', breadcrumbs: [] };
  }
  if (matchPath(RoutePaths.settings, pathname)) {
    return { title: 'Settings', breadcrumbs: [] };
  }

  const projectLabel =
    activeProject && projectId && activeProject.id === projectId
      ? activeProject.name
      : 'Project';
  const overviewPath = projectId ? `/projects/${projectId}` : RoutePaths.projects;

  if (matchPath(RoutePaths.projectBoard, pathname)) {
    return {
      title: 'Board',
      breadcrumbs: [
        { label: 'Projects', to: RoutePaths.projects },
        { label: projectLabel, to: overviewPath },
        { label: 'Board' },
      ],
    };
  }
  if (matchPath(RoutePaths.projectTeam, pathname)) {
    return {
      title: 'Team',
      breadcrumbs: [
        { label: 'Projects', to: RoutePaths.projects },
        { label: projectLabel, to: overviewPath },
        { label: 'Team' },
      ],
    };
  }
  if (matchPath(RoutePaths.projectSettings, pathname)) {
    return {
      title: 'Project Settings',
      breadcrumbs: [
        { label: 'Projects', to: RoutePaths.projects },
        { label: projectLabel, to: overviewPath },
        { label: 'Settings' },
      ],
    };
  }
  if (matchPath(RoutePaths.projectOverview, pathname)) {
    return {
      title: 'Overview',
      breadcrumbs: [
        { label: 'Projects', to: RoutePaths.projects },
        { label: projectLabel },
      ],
    };
  }

  return { title: 'Workspace', breadcrumbs: [] };
}

export interface TopHeaderProps {
  mobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Sticky 64px application header with responsive menu toggle, breadcrumb/route title,
 * authenticated user profile dropdown menu, and real logout integration.
 */
export function TopHeader({
  mobileMenuOpen,
  onOpenMobileMenu,
  menuButtonRef,
}: TopHeaderProps) {
  const { pathname } = useLocation();
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { activeProject } = useActiveProject();
  const { showToast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { title, breadcrumbs } = getHeaderContext(pathname, projectId, activeProject);
  const displayName = user?.fullName ?? 'WORKLY User';
  const displaySubtitle = user?.jobTitle || user?.email || 'Signed in';

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      await logout();
      showToast({
        variant: 'info',
        message: 'You have been signed out.',
      });
      navigate(RoutePaths.login, { replace: true });
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Unable to sign out right now. Please try again.';
      showToast({
        variant: 'error',
        title: 'Sign out failed',
        message,
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const accountMenuItems: readonly DropdownMenuItem[] = [
    {
      id: 'profile',
      label: 'Profile',
      icon: <UserCircleIcon />,
      onSelect: () => navigate(RoutePaths.profile),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <SlidersIcon />,
      onSelect: () => navigate(RoutePaths.settings),
    },
    {
      id: 'logout',
      label: isLoggingOut ? 'Signing out...' : 'Log out',
      icon: <LogoutIcon />,
      destructive: true,
      disabled: isLoggingOut,
      separatorBefore: true,
      onSelect: () => {
        void handleLogout();
      },
    },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-soft bg-surface px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <IconButton
          ref={menuButtonRef}
          variant="secondary"
          size="md"
          icon={<MenuIcon />}
          onClick={onOpenMobileMenu}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-sidebar"
          aria-label="Open navigation menu"
          className="lg:hidden"
        />

        {breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex items-center gap-1.5 truncate text-sm">
              {breadcrumbs.map((segment, index) => {
                const isCurrent = index === breadcrumbs.length - 1;
                return (
                  <li key={`${segment.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
                    {index > 0 ? (
                      <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-slate-text" />
                    ) : null}
                    {segment.to && !isCurrent ? (
                      <Link
                        to={segment.to}
                        className="truncate font-medium text-slate-text transition-colors hover:text-dark-text"
                      >
                        {segment.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={isCurrent ? 'page' : undefined}
                        className="truncate font-heading font-semibold text-dark-text"
                      >
                        {segment.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : (
          <p className="truncate font-heading text-base font-semibold text-dark-text">{title}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <DropdownMenu
          align="end"
          triggerAriaLabel={`User menu for ${displayName}`}
          triggerClassName="px-2 sm:px-2.5"
          triggerContent={
            <span className="flex items-center gap-2.5">
              <Avatar name={displayName} size="sm" decorative />
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-medium text-dark-text">
                  {displayName}
                </span>
                <span className="block text-[11px] font-normal text-slate-text">
                  {displaySubtitle}
                </span>
              </span>
              <ChevronDownIcon className="h-4 w-4 text-slate-text" />
            </span>
          }
          items={accountMenuItems}
        />
      </div>
    </header>
  );
}
