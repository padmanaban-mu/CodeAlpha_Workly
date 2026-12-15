import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { cn } from '@/lib/cn';
import { LoadingSpinner, type LoadingSpinnerTone } from './LoadingSpinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'destructive-outline';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-emerald text-surface border border-transparent hover:bg-brand-emerald-hover active:bg-brand-emerald-active',
  secondary:
    'bg-surface text-dark-text border border-border-soft hover:bg-canvas hover:border-[#CBD6D0] active:bg-[#EBF0EC]',
  ghost:
    'bg-transparent text-dark-text border border-transparent hover:bg-[#EDF2EE] active:bg-border-soft',
  destructive:
    'bg-semantic-error text-surface border border-transparent hover:bg-[#912018] active:bg-[#7A1B14]',
  'destructive-outline':
    'bg-surface text-semantic-error border border-semantic-error-border hover:bg-semantic-error-bg active:bg-[#FEE4E2]',
};

const DISABLED_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'disabled:bg-brand-mint disabled:text-brand-navy disabled:opacity-75',
  secondary: 'disabled:text-[#94A39D] disabled:border-border-soft disabled:bg-surface disabled:opacity-70',
  ghost: 'disabled:text-[#94A39D] disabled:bg-transparent disabled:opacity-65',
  destructive: 'disabled:bg-semantic-error disabled:opacity-60',
  'destructive-outline': 'disabled:bg-surface disabled:opacity-60',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 text-xs gap-1.5',
  md: 'min-h-[40px] [@media(pointer:coarse)]:min-h-[44px] px-4 text-sm gap-2',
  lg: 'min-h-[44px] px-5 text-sm gap-2',
};

const SPINNER_TONE: Record<ButtonVariant, LoadingSpinnerTone> = {
  primary: 'white',
  secondary: 'emerald',
  ghost: 'emerald',
  destructive: 'white',
  'destructive-outline': 'muted',
};

/**
 * Standard WORKLY interactive button supporting brand variants, sizes, and busy states.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  loadingText,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled = false,
  className,
  children,
  onClick,
  ref,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      onClick={isDisabled ? undefined : onClick}
      className={cn(
        'inline-flex items-center justify-center rounded-[8px] font-medium whitespace-nowrap transition-colors',
        'active:scale-[0.99] disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        isLoading
          ? 'cursor-wait opacity-90'
          : cn('disabled:cursor-not-allowed', DISABLED_VARIANT_CLASSES[variant]),
        SIZE_CLASSES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {isLoading ? (
        <LoadingSpinner size="sm" tone={SPINNER_TONE[variant]} />
      ) : (
        leftIcon && <span className="inline-flex shrink-0 items-center">{leftIcon}</span>
      )}
      <span>{isLoading && loadingText ? loadingText : children}</span>
      {!isLoading && rightIcon ? (
        <span className="inline-flex shrink-0 items-center">{rightIcon}</span>
      ) : null}
    </button>
  );
}
