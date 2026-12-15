import { createContext, useContext } from 'react';
import { cn } from '@/lib/cn';

export interface FormFieldContextValue {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
}

export const FormFieldContext = createContext<FormFieldContextValue | null>(null);

export function useFormFieldContext(): FormFieldContextValue | null {
  return useContext(FormFieldContext);
}

export interface ControlStyleOptions {
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  compact?: boolean;
}

/**
 * Shared Tailwind utility classes for WORKLY text inputs, textareas, and native selects.
 */
export function getFieldControlClassName({
  invalid = false,
  disabled = false,
  readOnly = false,
  compact = false,
}: ControlStyleOptions): string {
  return cn(
    'w-full rounded-[8px] border bg-surface text-dark-text placeholder:text-slate-text/75 transition-[border-color,box-shadow,background-color]',
    compact ? 'min-h-[38px] px-2.5 py-1.5 text-sm leading-5' : 'min-h-[44px] px-3 py-2.5 text-base leading-6',
    'focus:outline-none focus:border-brand-emerald focus:shadow-[0_0_0_3px_rgba(8,127,110,0.16)]',
    '[&:user-invalid]:border-semantic-error [&:user-invalid]:bg-semantic-error-bg/40',
    invalid
      ? 'border-semantic-error bg-semantic-error-bg/45 focus:border-semantic-error focus:shadow-[0_0_0_3px_rgba(180,35,24,0.14)]'
      : 'border-[#CFD9D3]',
    (disabled || readOnly) && 'bg-canvas text-slate-text border-border-soft focus:shadow-none focus:border-border-soft',
    disabled && 'cursor-not-allowed opacity-75',
  );
}

export function mergeDescribedBy(...ids: Array<string | undefined>): string | undefined {
  const unique = Array.from(
    new Set(
      ids
        .flatMap((value) => (value ? value.split(' ') : []))
        .map((token) => token.trim())
        .filter(Boolean),
    ),
  );
  return unique.length > 0 ? unique.join(' ') : undefined;
}
