import type { LabelHTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/cn';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  disabled?: boolean;
  ref?: Ref<HTMLLabelElement>;
}

/**
 * Accessible form control label with optional visual/screen-reader required indicator.
 */
export function Label({
  required = false,
  disabled = false,
  className,
  children,
  ref,
  ...props
}: LabelProps) {
  return (
    <label
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1 text-sm font-medium leading-snug text-dark-text',
        disabled && 'text-slate-text opacity-80',
        className,
      )}
      {...props}
    >
      <span>{children}</span>
      {required ? (
        <>
          <span aria-hidden="true" className="text-semantic-error">
            *
          </span>
          <span className="visually-hidden"> (required)</span>
        </>
      ) : null}
    </label>
  );
}
