import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { BrandMark } from '@/components/BrandMark';
import { cn } from '@/lib/cn';
import { RoutePaths } from '@/routes/RouteBoundaries';

interface NavItem {
  label: string;
  to: string;
  end?: boolean;
  icon: ReactNode;
}

function DashboardIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0"
    >
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </svg>
  );
}

function MyWorkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m8 12 2.5 2.5L16 9" />
    </svg>
  );
}

function ProjectsIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0"
    >
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="M8 13h8" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.78 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', to: RoutePaths.dashboard, end: true, icon: <DashboardIcon /> },
  { label: 'My Work', to: RoutePaths.myWork, icon: <MyWorkIcon /> },
  { label: 'Projects', to: RoutePaths.projects, icon: <ProjectsIcon /> },
];

const ACCOUNT_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Profile', to: RoutePaths.profile, icon: <ProfileIcon /> },
  { label: 'Settings', to: RoutePaths.settings, icon: <SettingsIcon /> },
];

export interface SidebarNavProps {
  onNavigate?: () => void;
}

/**
 * WORKLY Deep Navy persistent sidebar navigation used on desktop and inside the mobile drawer.
 */
export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const linkClassName = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex min-h-[40px] items-center gap-3 rounded-[8px] px-3 py-2 text-sm transition-colors',
      isActive
        ? 'border-l-[3px] border-brand-mint bg-brand-emerald pl-[9px] font-semibold text-surface'
        : 'font-medium text-[#CBD8D3] hover:bg-brand-navy-hover hover:text-surface',
    );

  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="border-b border-brand-navy-border px-2 pb-4 pt-1">
          <Link
            to={RoutePaths.dashboard}
            onClick={onNavigate}
            className="inline-block rounded-[6px]"
          >
            <BrandMark tone="light" showTagline />
          </Link>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1.5">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-brand-mint/80">
            Workspace
          </p>
          <ul className="space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={linkClassName}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="space-y-3 border-t border-brand-navy-border pt-4">
        <nav aria-label="Account navigation" className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-brand-mint/80">
            Account
          </p>
          <ul className="space-y-1">
            {ACCOUNT_NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} onClick={onNavigate} className={linkClassName}>
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
