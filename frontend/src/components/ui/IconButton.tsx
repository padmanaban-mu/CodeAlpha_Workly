import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from '@/lib/cn';
import { LoadingSpinner, type LoadingSpinnerTone } from './LoadingSpinner';

export type IconButtonVariant = 'secondary' | 'ghost' | 'primary' | 'destructive' | 'navy-ghost';
export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  icon: ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  isLoading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  secondary:
    'bg-surface text-dark-text border border-border-soft hover:bg-canvas hover:border-[#CBD6D0] active:bg-[#EBF0EC]',
  ghost:
    'bg-transparent text-slate-text border border-transparent hover:bg-[#EDF2EE] hover:text-dark-text active:bg-border-soft',
  primary:
    'bg-brand-emerald text-surface border border-transparent hover:bg-brand-emerald-hover active:bg-brand-emerald-active',
  destructive:
    'bg-transparent text-semantic-error border border-transparent hover:bg-semantic-error-bg active:bg-[#FEE4E2]',
  'navy-ghost':
    'bg-transparent text-surface border border-transparent hover:bg-brand-navy-hover active:bg-brand-navy-border',
};

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'min-h-[36px] min-w-[36px] h-9 w-9',
  md: 'min-h-[40px] min-w-[40px] h-10 w-10 [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px]',
  lg: 'min-h-[44px] min-w-[44px] h-11 w-11',
};

const SPINNER_TONE: Record<IconButtonVariant, LoadingSpinnerTone> = {
  secondary: 'emerald',
  ghost: 'emerald',
  primary: 'white',
  destructive: 'muted',
  'navy-ghost': 'white',
};

/**
 * Icon-only action button enforcing an explicit accessible `aria-label`.
 */
export function IconButton({
  icon,
  variant = 'ghost',
  size = 'md',
  type = 'button',
  isLoading = false,
  disabled = false,
  className,
  onClick,
  ref,
  ...props
}: IconButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      onClick={isDisabled ? undefined : onClick}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[8px] transition-colors',
        'active:scale-[0.98] disabled:opacity-55 disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {isLoading ? <LoadingSpinner size="sm" tone={SPINNER_TONE[variant]} /> : icon}
    </button>
  );
}
