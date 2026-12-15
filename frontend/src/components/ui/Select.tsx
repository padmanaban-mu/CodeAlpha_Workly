import type { Ref, SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import {
  getFieldControlClassName,
  mergeDescribedBy,
  useFormFieldContext,
} from './formFieldContext';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  options?: readonly SelectOption[];
  placeholder?: string;
  error?: boolean | string;
  compact?: boolean;
  ref?: Ref<HTMLSelectElement>;
}

/**
 * Native `<select>` wrapper with consistent styling, custom chevron indicator, and accessible FormField binding.
 */
export function Select({
  id,
  options,
  placeholder,
  error,
  compact = false,
  disabled,
  required,
  className,
  children,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...props
}: SelectProps) {
  const field = useFormFieldContext();
  const resolvedId = id ?? field?.id;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedRequired = required ?? field?.required ?? false;
  const isInvalid = Boolean(error) || ariaInvalid === true || ariaInvalid === 'true' || (field?.invalid ?? false);
  const resolvedDescribedBy = mergeDescribedBy(field?.describedBy, ariaDescribedBy);

  return (
    <select
      ref={ref}
      id={resolvedId}
      disabled={resolvedDisabled}
      required={resolvedRequired}
      aria-invalid={isInvalid || undefined}
      aria-describedby={resolvedDescribedBy}
      className={cn(
        getFieldControlClassName({
          invalid: isInvalid,
          disabled: resolvedDisabled,
          compact,
        }),
        'cursor-pointer',
        className,
      )}
      {...props}
    >
      {placeholder ? (
        <option value="" disabled={resolvedRequired}>
          {placeholder}
        </option>
      ) : null}
      {options
        ? options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))
        : children}
    </select>
  );
}
