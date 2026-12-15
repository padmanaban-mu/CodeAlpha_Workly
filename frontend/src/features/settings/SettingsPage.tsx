import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircleIcon,
  Badge,
  Button,
  Card,
  InfoCircleIcon,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authContext';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError } from '@/services';

/**
 * Basic Settings view strictly scoped to approved WORKLY MVP capabilities
 * (account summary navigation and HttpOnly session / sign-out integration).
 */
export function SettingsPage() {
  useDocumentTitle('Settings');
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const displayName = user?.fullName ?? 'WORKLY User';
  const displayEmail = user?.email ?? '—';
  const displayJobTitle = user?.jobTitle ?? null;

  const handleSignOut = async () => {
    if (isLoggingOut) {
      return;
    }
    setLogoutError(null);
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
      setLogoutError(message);
      showToast({
        variant: 'error',
        title: 'Sign out failed',
        message,
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-border-soft pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-[-0.015em] text-dark-text">
            Settings
          </h1>
          <p className="text-sm text-slate-text">
            Account details and session security controls.
          </p>
        </div>

        <Link
          to={RoutePaths.profile}
          className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
        >
          My Profile
        </Link>
      </section>

      <div className="max-w-[640px] space-y-6">
        <Card
          title="Account Identity"
          subtitle="Profile attributes shared across projects you own or belong to."
          actions={
            <Link
              to={RoutePaths.profile}
              className="inline-flex min-h-[36px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-3 text-xs font-medium text-dark-text transition-colors hover:bg-canvas"
            >
              Edit Profile
            </Link>
          }
        >
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-text">Full name</dt>
              <dd className="mt-1 text-sm font-medium text-dark-text">{displayName}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-text">Registered email</dt>
              <dd className="mt-1 text-sm text-dark-text">{displayEmail}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-text">Job title</dt>
              <dd className="mt-1 text-sm text-dark-text">
                {displayJobTitle ?? 'Not specified'}
              </dd>
            </div>
          </dl>
        </Card>

        <Card
          title="Session & Security"
          subtitle="Authentication state and CSRF-protected session controls."
          actions={
            <Badge tone="info" shape="chip" size="sm">
              HttpOnly Cookie
            </Badge>
          }
        >
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-[8px] border border-semantic-info-border bg-semantic-info-bg px-3.5 py-3 text-sm text-semantic-info">
              <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                WORKLY sessions authenticate via server-managed HttpOnly JWT cookies paired with
                CSRF token headers. Password change is deferred per approved MVP scope.
              </span>
            </div>

            {logoutError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3.5 py-3 text-sm text-semantic-error"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{logoutError}</span>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-4">
              <p className="text-xs text-slate-text">
                Signing out clears your HttpOnly session cookie on the server.
              </p>
              <Button
                variant="destructive-outline"
                size="sm"
                isLoading={isLoggingOut}
                loadingText="Signing out..."
                onClick={() => void handleSignOut()}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
