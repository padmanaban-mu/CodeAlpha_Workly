import { useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, FormField, Input } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError } from '@/services';
import { useAuth } from './authContext';
import { AuthFormShell, type AuthStatusNotice } from './AuthFormShell';
import { PasswordInput } from './PasswordInput';
import { AUTH_LIMITS, validateEmail, validateLoginPassword } from './authValidation';

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

function resolvePostLoginDestination(
  rawStateFrom: unknown,
  rawQueryRedirect: string | null,
): string {
  const candidate =
    typeof rawStateFrom === 'string' && rawStateFrom
      ? rawStateFrom
      : rawQueryRedirect;

  if (
    candidate &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//') &&
    !candidate.startsWith(RoutePaths.login) &&
    !candidate.startsWith(RoutePaths.register)
  ) {
    return candidate;
  }

  return RoutePaths.dashboard;
}

export function LoginPage() {
  useDocumentTitle('Sign In');

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login, sessionNotice, clearSessionNotice } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<AuthStatusNotice | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const displayedNotice: AuthStatusNotice | null =
    notice ?? (sessionNotice ? { tone: 'info', message: sessionNotice } : null);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (notice) {
      setNotice(null);
    }
    if (sessionNotice) {
      clearSessionNotice();
    }
    if (errors.email) {
      const nextError = validateEmail(value);
      setErrors((prev) => ({ ...prev, email: nextError || undefined }));
    }
  };

  const handleEmailBlur = () => {
    const trimmed = email.trim();
    if (trimmed !== email) {
      setEmail(trimmed);
    }
    if (trimmed.length > 0 || errors.email) {
      const nextError = validateEmail(trimmed);
      setErrors((prev) => ({ ...prev, email: nextError || undefined }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (notice) {
      setNotice(null);
    }
    if (sessionNotice) {
      clearSessionNotice();
    }
    if (errors.password) {
      const nextError = validateLoginPassword(value);
      setErrors((prev) => ({ ...prev, password: nextError || undefined }));
    }
  };

  const handlePasswordBlur = () => {
    if (password.length > 0 || errors.password) {
      const nextError = validateLoginPassword(password);
      setErrors((prev) => ({ ...prev, password: nextError || undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedEmail !== email) {
      setEmail(trimmedEmail);
    }

    const emailError = validateEmail(trimmedEmail);
    const passwordError = validateLoginPassword(password);

    if (emailError || passwordError) {
      setErrors({
        email: emailError || undefined,
        password: passwordError || undefined,
      });
      setNotice({
        tone: 'error',
        message: 'Please correct the highlighted fields before signing in.',
      });

      if (emailError) {
        emailRef.current?.focus();
      } else {
        passwordRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setNotice(null);
    if (sessionNotice) {
      clearSessionNotice();
    }
    setIsSubmitting(true);

    try {
      await login({ email: trimmedEmail, password });
      const rawFrom = (location.state as { from?: unknown } | null)?.from;
      const target = resolvePostLoginDestination(rawFrom, searchParams.get('redirect'));
      navigate(target, { replace: true });
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 400 && Object.keys(error.fieldErrors).length > 0) {
          setErrors({
            email: error.fieldErrors.email,
            password: error.fieldErrors.password,
          });
          setNotice({
            tone: 'error',
            message: error.message || 'Please check your email and password format.',
          });
          if (error.fieldErrors.email) {
            emailRef.current?.focus();
          } else if (error.fieldErrors.password) {
            passwordRef.current?.focus();
          }
        } else {
          setNotice({
            tone: 'error',
            message: error.message,
          });
        }
      } else {
        setNotice({
          tone: 'error',
          message: 'Unable to sign in right now. Please try again.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormShell
      headingId="login-heading"
      title="Sign in to your workspace"
      subtitle="Enter your WORKLY account email and password to continue."
      notice={displayedNotice}
      footerPrompt="New to WORKLY?"
      footerLinkLabel="Create an account"
      footerLinkTo={RoutePaths.register}
      onSubmit={handleSubmit}
    >
      <FormField id="login-email" label="Email address" required error={errors.email}>
        <Input
          ref={emailRef}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          maxLength={AUTH_LIMITS.emailMax}
          value={email}
          disabled={isSubmitting}
          placeholder="you@company.com"
          onChange={(event) => handleEmailChange(event.target.value)}
          onBlur={handleEmailBlur}
        />
      </FormField>

      <FormField id="login-password" label="Password" required error={errors.password}>
        <PasswordInput
          ref={passwordRef}
          name="password"
          autoComplete="current-password"
          enterKeyHint="done"
          value={password}
          disabled={isSubmitting}
          placeholder="Enter your password"
          onChange={(event) => handlePasswordChange(event.target.value)}
          onBlur={handlePasswordBlur}
        />
      </FormField>

      <div className="pt-2">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Signing in..."
        >
          Sign In
        </Button>
      </div>
    </AuthFormShell>
  );
}
