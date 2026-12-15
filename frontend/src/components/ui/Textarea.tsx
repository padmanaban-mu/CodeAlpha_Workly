import type { Ref, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import {
  getFieldControlClassName,
  mergeDescribedBy,
  useFormFieldContext,
} from './formFieldContext';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean | string;
  ref?: Ref<HTMLTextAreaElement>;
}

/**
 * Vertically resizable multi-line textarea styled for descriptions and task discussions.
 */
export function Textarea({
  id,
  rows = 4,
  error,
  disabled,
  readOnly,
  required,
  className,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ref,
  ...props
}: TextareaProps) {
  const field = useFormFieldContext();
  const resolvedId = id ?? field?.id;
  const resolvedDisabled = disabled ?? field?.disabled ?? false;
  const resolvedRequired = required ?? field?.required ?? false;
  const isInvalid = Boolean(error) || ariaInvalid === true || ariaInvalid === 'true' || (field?.invalid ?? false);
  const resolvedDescribedBy = mergeDescribedBy(field?.describedBy, ariaDescribedBy);

  return (
    <textarea
      ref={ref}
      id={resolvedId}
      rows={rows}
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
        }),
        'min-h-[96px] resize-y',
        className,
      )}
      {...props}
    />
  );
}
