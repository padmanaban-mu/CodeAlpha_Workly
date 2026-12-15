import { useId, useState, type InputHTMLAttributes, type Ref } from 'react';
import { IconButton, Input } from '@/components/ui';

function EyeIcon() {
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
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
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
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <path d="m2 2 20 20" />
    </svg>
  );
}

export interface PasswordInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  error?: boolean | string;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Auth password field built on shared `Input` + `IconButton` with an accessible visibility toggle.
 * Preserves password pasting and exposes `aria-pressed` toggle state.
 */
export function PasswordInput({
  autoComplete,
  disabled,
  ref,
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);
  const visibilityHintId = useId();

  return (
    <>
      <Input
        ref={ref}
        type={isVisible ? 'text' : 'password'}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        disabled={disabled}
        rightAdornment={
          <IconButton
            variant="ghost"
            size="sm"
            disabled={disabled}
            aria-pressed={isVisible}
            aria-label={isVisible ? 'Hide password' : 'Show password'}
            title={isVisible ? 'Hide password' : 'Show password'}
            aria-describedby={visibilityHintId}
            icon={isVisible ? <EyeOffIcon /> : <EyeIcon />}
            onClick={() => setIsVisible((visible) => !visible)}
          />
        }
        {...props}
      />
      <span id={visibilityHintId} className="visually-hidden">
        Toggle password visibility on screen.
      </span>
    </>
  );
}
