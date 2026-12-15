import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import {
  AlertCircleIcon,
  Avatar,
  Button,
  Card,
  Divider,
  ErrorState,
  FormField,
  InfoCircleIcon,
  Input,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/features/auth/authContext';
import { normalizeApiError } from '@/features/projects/useProjectData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError, userService } from '@/services';
import type { UserProfile } from '@/types/user';
import {
  PROFILE_LIMITS,
  validateProfileFullName,
  validateProfileJobTitle,
} from './profileValidation';

interface ProfileNotice {
  tone: 'error' | 'success';
  message: string;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function formatDate(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  return Number.isNaN(parsed.getTime()) ? '—' : DATE_FORMATTER.format(parsed);
}

export function ProfilePage() {
  useDocumentTitle('My Profile');
  const { syncUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [errors, setErrors] = useState<{ fullName?: string; jobTitle?: string }>({});
  const [notice, setNotice] = useState<ProfileNotice | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<ApiClientError | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const jobTitleRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(() => {
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);

    void userService
      .getProfile(controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) {
          return;
        }
        setProfile(loaded);
        setFullName(loaded.fullName);
        setJobTitle(loaded.jobTitle ?? '');
        setErrors({});
        setIsLoading(false);
        syncUser(loaded);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) {
          return;
        }
        setLoadError(normalizeApiError(err, 'Unable to load your profile right now.'));
        setIsLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [reloadNonce, syncUser]);

  const isDirty = Boolean(
    profile &&
      (fullName.trim() !== profile.fullName || jobTitle.trim() !== (profile.jobTitle ?? '')),
  );

  const handleReset = () => {
    if (!profile) {
      return;
    }
    setFullName(profile.fullName);
    setJobTitle(profile.jobTitle ?? '');
    setErrors({});
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile || isSaving) {
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedTitle = jobTitle.trim();
    if (trimmedName !== fullName) {
      setFullName(trimmedName);
    }
    if (trimmedTitle !== jobTitle) {
      setJobTitle(trimmedTitle);
    }

    const fullNameError = validateProfileFullName(trimmedName);
    const jobTitleError = validateProfileJobTitle(trimmedTitle);

    if (fullNameError || jobTitleError) {
      setErrors({
        fullName: fullNameError || undefined,
        jobTitle: jobTitleError || undefined,
      });
      setNotice({
        tone: 'error',
        message: 'Please correct the highlighted profile fields before saving.',
      });
      if (fullNameError) {
        fullNameRef.current?.focus();
      } else {
        jobTitleRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setNotice(null);
    setIsSaving(true);

    try {
      const updated = await userService.updateProfile({
        fullName: trimmedName,
        jobTitle: trimmedTitle.length > 0 ? trimmedTitle : null,
      });
      setProfile(updated);
      setFullName(updated.fullName);
      setJobTitle(updated.jobTitle ?? '');
      syncUser(updated);
      setNotice({
        tone: 'success',
        message: 'Your profile changes have been saved.',
      });
      showToast({
        variant: 'success',
        title: 'Profile updated',
        message: 'Your display name and job title are now up to date.',
      });
    } catch (error) {
      if (error instanceof ApiClientError) {
        const nameErr = error.fieldErrors.fullName;
        const titleErr = error.fieldErrors.jobTitle;
        if (nameErr || titleErr) {
          setErrors({
            fullName: nameErr,
            jobTitle: titleErr,
          });
          if (nameErr) {
            fullNameRef.current?.focus();
          } else if (titleErr) {
            jobTitleRef.current?.focus();
          }
        }
        setNotice({
          tone: 'error',
          message: error.message || 'Unable to save your profile changes right now.',
        });
      } else {
        setNotice({
          tone: 'error',
          message: 'Unable to save your profile changes right now. Please try again.',
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-border-soft pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-[-0.015em] text-dark-text">
            My Profile
          </h1>
          <p className="text-sm text-slate-text">
            Manage how your display name and role appear to WORKLY teammates.
          </p>
        </div>

        <Link
          to={RoutePaths.settings}
          className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
        >
          Account Settings
        </Link>
      </section>

      <div className="max-w-[640px]">
        {isLoading ? (
          <LoadingState variant="skeleton" skeletonRows={4} label="Loading user profile..." />
        ) : loadError || !profile ? (
          <ErrorState
            statusCode={loadError?.status || 503}
            title="Could not load your profile"
            message={
              loadError?.message || 'Your profile details are temporarily unavailable. Please try again.'
            }
            onRetry={reload}
          />
        ) : (
          <Card padding="lg">
            <div className="space-y-6">
              {/* Identity Header */}
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name={fullName.trim() || profile.fullName} size="xl" decorative />
                <div className="min-w-0 space-y-1">
                  <h2 className="truncate font-heading text-lg font-semibold text-dark-text">
                    {fullName.trim() || profile.fullName}
                  </h2>
                  <p className="truncate text-sm text-slate-text">{profile.email}</p>
                  <p className="text-xs text-slate-text tabular-nums">
                    Account created {formatDate(profile.createdAt)} • Updated{' '}
                    {formatDate(profile.updatedAt)}
                  </p>
                </div>
              </div>

              <Divider />

              <form
                onSubmit={(event) => {
                  void handleSubmit(event);
                }}
                noValidate
                className="space-y-4"
              >
                {notice ? (
                  <div
                    role={notice.tone === 'error' ? 'alert' : 'status'}
                    aria-live={notice.tone === 'error' ? 'assertive' : 'polite'}
                    className={
                      notice.tone === 'error'
                        ? 'flex items-start gap-2.5 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3.5 py-3 text-sm text-semantic-error'
                        : 'flex items-start gap-2.5 rounded-[8px] border border-semantic-success-border bg-semantic-success-bg px-3.5 py-3 text-sm text-semantic-success'
                    }
                  >
                    {notice.tone === 'error' ? (
                      <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{notice.message}</span>
                  </div>
                ) : null}

                <FormField
                  id="profile-email"
                  label="Registered email"
                  hint="Email address is used for sign-in and project invites and cannot be changed here."
                >
                  <Input type="email" value={profile.email} readOnly />
                </FormField>

                <FormField
                  id="profile-full-name"
                  label="Full name"
                  required
                  hint={`${PROFILE_LIMITS.fullNameMin} to ${PROFILE_LIMITS.fullNameMax} characters.`}
                  error={errors.fullName}
                >
                  <Input
                    ref={fullNameRef}
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    minLength={PROFILE_LIMITS.fullNameMin}
                    maxLength={PROFILE_LIMITS.fullNameMax}
                    value={fullName}
                    disabled={isSaving}
                    placeholder="Alex Morgan"
                    onChange={(event) => {
                      const next = event.target.value;
                      setFullName(next);
                      if (notice) {
                        setNotice(null);
                      }
                      if (errors.fullName) {
                        setErrors((prev) => ({
                          ...prev,
                          fullName: validateProfileFullName(next) || undefined,
                        }));
                      }
                    }}
                    onBlur={() => {
                      const trimmed = fullName.trim();
                      if (trimmed !== fullName) {
                        setFullName(trimmed);
                      }
                      if (trimmed.length > 0 || errors.fullName) {
                        setErrors((prev) => ({
                          ...prev,
                          fullName: validateProfileFullName(trimmed) || undefined,
                        }));
                      }
                    }}
                  />
                </FormField>

                <FormField
                  id="profile-job-title"
                  label="Job title"
                  hint={`Optional role label (up to ${PROFILE_LIMITS.jobTitleMax} characters).`}
                  error={errors.jobTitle}
                >
                  <Input
                    ref={jobTitleRef}
                    name="jobTitle"
                    type="text"
                    maxLength={PROFILE_LIMITS.jobTitleMax}
                    value={jobTitle}
                    disabled={isSaving}
                    placeholder="e.g., Product Designer, Backend Developer"
                    onChange={(event) => {
                      const next = event.target.value;
                      setJobTitle(next);
                      if (notice) {
                        setNotice(null);
                      }
                      if (errors.jobTitle) {
                        setErrors((prev) => ({
                          ...prev,
                          jobTitle: validateProfileJobTitle(next) || undefined,
                        }));
                      }
                    }}
                    onBlur={() => {
                      const trimmed = jobTitle.trim();
                      if (trimmed !== jobTitle) {
                        setJobTitle(trimmed);
                      }
                      if (trimmed.length > 0 || errors.jobTitle) {
                        setErrors((prev) => ({
                          ...prev,
                          jobTitle: validateProfileJobTitle(trimmed) || undefined,
                        }));
                      }
                    }}
                  />
                </FormField>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                  {isDirty ? (
                    <Button variant="secondary" disabled={isSaving} onClick={handleReset}>
                      Reset
                    </Button>
                  ) : null}
                  <Button
                    type="submit"
                    variant="primary"
                    isLoading={isSaving}
                    loadingText="Saving..."
                  >
                    Save Profile
                  </Button>
                </div>
              </form>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
