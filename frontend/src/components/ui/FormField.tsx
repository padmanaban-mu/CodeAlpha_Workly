import { useId, useMemo, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FormFieldContext, type FormFieldContextValue } from './formFieldContext';
import { Label } from './Label';
import { AlertCircleIcon } from './icons';

export interface FormFieldProps {
  id?: string;
  label?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Wraps a form control with a stacked label, hint text, and accessible inline error banner.
 */
export function FormField({
  id,
  label,
  required = false,
  disabled = false,
  hint,
  error,
  hideLabel = false,
  className,
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;

  const contextValue = useMemo<FormFieldContextValue>(
    () => ({
      id: fieldId,
      describedBy: [errorId, hintId].filter(Boolean).join(' ') || undefined,
      invalid: Boolean(error),
      required,
      disabled,
    }),
    [fieldId, errorId, hintId, error, required, disabled],
  );

  return (
    <FormFieldContext.Provider value={contextValue}>
      <div className={cn('flex flex-col items-stretch gap-1.5', className)}>
        {label ? (
          <Label
            htmlFor={fieldId}
            required={required}
            disabled={disabled}
            className={hideLabel ? 'visually-hidden' : undefined}
          >
            {label}
          </Label>
        ) : null}

        {children}

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="flex items-start gap-1.5 text-xs font-medium leading-snug text-semantic-error"
          >
            <AlertCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : null}

        {hint ? (
          <p id={hintId} className="text-xs leading-snug text-slate-text">
            {hint}
          </p>
        ) : null}
      </div>
    </FormFieldContext.Provider>
  );
}
