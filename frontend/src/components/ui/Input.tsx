import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from '@/lib/cn';
import {
  getFieldControlClassName,
  mergeDescribedBy,
  useFormFieldContext,
} from './formFieldContext';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  error?: boolean | string;
  compact?: boolean;
  leftAdornment?: ReactNode;
  rightAdornment?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/**
 * WORKLY text input supporting standalone or FormField-bound labeling, error, readOnly, and adornment slots.
 */
export function Input({
  id,
  type = 'text',
  error,
  compact = false,
  leftAdornment,
  rightAdornment,
  disabled,
  readOnly,
  required,
  className,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...props
}: InputProps) {
  const field = useFormFieldContext();
  const resolvedId = id ?? field?.id;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedRequired = required ?? field?.required ?? false;
  const isInvalid = Boolean(error) || ariaInvalid === true || ariaInvalid === 'true' || (field?.invalid ?? false);
  const resolvedDescribedBy = mergeDescribedBy(field?.describedBy, ariaDescribedBy);

  const inputElement = (
    <input
      ref={ref}
      id={resolvedId}
      type={type}
      disabled={resolvedDisabled}
      readOnly={readOnly}
      required={resolvedRequired}
      aria-invalid={isInvalid || undefined}
      aria-describedby={resolvedDescribedBy}
      className={cn(
        getFieldControlClassName({
          invalid: isInvalid,
          disabled: resolvedDisabled,
          readOnly: Boolean(readOnly),
          compact,
        }),
        leftAdornment ? 'pl-10' : undefined,
        rightAdornment ? 'pr-11' : undefined,
        className,
      )}
      {...props}
    />
  );

  if (!leftAdornment && !rightAdornment) {
    return inputElement;
  }

  return (
    <div className="relative flex items-center">
      {leftAdornment ? (
        <span className="pointer-events-none absolute left-3 inline-flex items-center text-slate-text">
          {leftAdornment}
        </span>
      ) : null}
      {inputElement}
      {rightAdornment ? (
        <span className="absolute right-1.5 inline-flex items-center text-slate-text">
          {rightAdornment}
        </span>
      ) : null}
    </div>
  );
}
