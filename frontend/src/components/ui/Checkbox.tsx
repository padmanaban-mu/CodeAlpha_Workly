import {
  useEffect,
  useId,
  useRef,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '@/lib/cn';
import { mergeDescribedBy } from './formFieldContext';
import { AlertCircleIcon } from './icons';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label: ReactNode;
  description?: ReactNode;
  error?: string;
  indeterminate?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/**
 * Accessible native checkbox paired with inline label, optional helper description, and error cue.
 */
export function Checkbox({
  id,
  label,
  description,
  error,
  indeterminate = false,
  disabled = false,
  className,
  'aria-describedby': ariaDescribedBy,
  ref,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-desc` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const innerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (innerRef.current) {
      innerRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const setRefs = (node: HTMLInputElement | null) => {
    innerRef.current = node;
    if (typeof ref === 'function') {
      ref(node);
    } else if (ref && 'current' in ref) {
      (ref as { current: HTMLInputElement | null }).current = node;
    }
  };

  const resolvedDescribedBy = mergeDescribedBy(errorId, descriptionId, ariaDescribedBy);

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-start gap-2.5">
        <input
          ref={setRefs}
          id={inputId}
          type="checkbox"
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={resolvedDescribedBy}
          className={cn(
            'mt-0.5 h-[18px] w-[18px] shrink-0 rounded-[4px] border border-[#CFD9D3] accent-brand-emerald',
            'cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
          )}
          {...props}
        />
        <div className="flex flex-col gap-0.5">
          <label
            htmlFor={inputId}
            className={cn(
              'cursor-pointer text-sm font-medium leading-snug text-dark-text select-none',
              disabled && 'cursor-not-allowed text-slate-text opacity-75',
            )}
          >
            {label}
          </label>
          {description ? (
            <p id={descriptionId} className="text-xs leading-snug text-slate-text">
              {description}
            </p>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 pl-7 text-xs font-medium text-semantic-error"
        >
          <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
