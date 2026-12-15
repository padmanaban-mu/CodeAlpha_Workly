import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, FormField, Input, useToast } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError } from '@/services';
import { useAuth } from './authContext';
import { AuthFormShell, type AuthStatusNotice } from './AuthFormShell';
import { PasswordInput } from './PasswordInput';
import {
  AUTH_LIMITS,
  validateEmail,
  validateFullName,
  validateRegisterPassword,
} from './authValidation';

interface RegisterFieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
}

export function RegisterPage() {
  useDocumentTitle('Create Account');

  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<RegisterFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<AuthStatusNotice | null>(null);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handleFullNameChange = (value: string) => {
    setFullName(value);
    if (notice) {
      setNotice(null);
    }
    if (errors.fullName) {
      const nextError = validateFullName(value);
      setErrors((prev) => ({ ...prev, fullName: nextError || undefined }));
    }
  };

  const handleFullNameBlur = () => {
    const trimmed = fullName.trim();
    if (trimmed !== fullName) {
      setFullName(trimmed);
    }
    if (trimmed.length > 0 || errors.fullName) {
      const nextError = validateFullName(trimmed);
      setErrors((prev) => ({ ...prev, fullName: nextError || undefined }));
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (notice) {
      setNotice(null);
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
    if (errors.password) {
      const nextError = validateRegisterPassword(value);
      setErrors((prev) => ({ ...prev, password: nextError || undefined }));
    }
  };

  const handlePasswordBlur = () => {
    if (password.length > 0 || errors.password) {
      const nextError = validateRegisterPassword(password);
      setErrors((prev) => ({ ...prev, password: nextError || undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (trimmedName !== fullName) {
      setFullName(trimmedName);
    }
    if (trimmedEmail !== email) {
      setEmail(trimmedEmail);
    }

    const fullNameError = validateFullName(trimmedName);
    const emailError = validateEmail(trimmedEmail);
    const passwordError = validateRegisterPassword(password);

    if (fullNameError || emailError || passwordError) {
      setErrors({
        fullName: fullNameError || undefined,
        email: emailError || undefined,
        password: passwordError || undefined,
      });
      setNotice({
        tone: 'error',
        message: 'Please correct the highlighted fields before creating your account.',
      });

      if (fullNameError) {
        fullNameRef.current?.focus();
      } else if (emailError) {
        emailRef.current?.focus();
      } else {
        passwordRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setNotice(null);
    setIsSubmitting(true);

    try {
      const user = await register({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      });
      showToast({
        variant: 'success',
        title: 'Welcome to WORKLY',
        message: `Account created for ${user.fullName}.`,
      });
      navigate(RoutePaths.dashboard, { replace: true });
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 409 || error.code === 'EMAIL_ALREADY_EXISTS') {
          const duplicateMessage =
            error.message || 'An account with this email address already exists.';
          setErrors({ email: duplicateMessage });
          setNotice({
            tone: 'error',
            message: duplicateMessage,
          });
          emailRef.current?.focus();
        } else if (error.status === 400 && Object.keys(error.fieldErrors).length > 0) {
          setErrors({
            fullName: error.fieldErrors.fullName,
            email: error.fieldErrors.email,
            password: error.fieldErrors.password,
          });
          setNotice({
            tone: 'error',
            message: error.message || 'Please resolve the highlighted validation errors.',
          });
          if (error.fieldErrors.fullName) {
            fullNameRef.current?.focus();
          } else if (error.fieldErrors.email) {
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
          message: 'Unable to create your account right now. Please try again.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthFormShell
      headingId="register-heading"
      title="Create your WORKLY account"
      subtitle="Set up your profile to start organizing group projects and tasks."
      notice={notice}
      footerPrompt="Already have an account?"
      footerLinkLabel="Sign in"
      footerLinkTo={RoutePaths.login}
      onSubmit={handleSubmit}
    >
      <FormField
        id="register-full-name"
        label="Full name"
        required
        hint="Enter 2 to 100 characters."
        error={errors.fullName}
      >
        <Input
          ref={fullNameRef}
          name="fullName"
          type="text"
          autoComplete="name"
          enterKeyHint="next"
          minLength={AUTH_LIMITS.fullNameMin}
          maxLength={AUTH_LIMITS.fullNameMax}
          value={fullName}
          disabled={isSubmitting}
          placeholder="Maya Chen"
          onChange={(event) => handleFullNameChange(event.target.value)}
          onBlur={handleFullNameBlur}
        />
      </FormField>

      <FormField id="register-email" label="Email address" required error={errors.email}>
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
          placeholder="maya@company.com"
          onChange={(event) => handleEmailChange(event.target.value)}
          onBlur={handleEmailBlur}
        />
      </FormField>

      <FormField
        id="register-password"
        label="Password"
        required
        hint="Use 8 to 72 characters."
        error={errors.password}
      >
        <PasswordInput
          ref={passwordRef}
          name="password"
          autoComplete="new-password"
          enterKeyHint="done"
          minLength={AUTH_LIMITS.passwordMin}
          maxLength={AUTH_LIMITS.passwordMax}
          value={password}
          disabled={isSubmitting}
          placeholder="Create a strong password"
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
          loadingText="Creating account..."
        >
          Create Account
        </Button>
      </div>
    </AuthFormShell>
  );
}
