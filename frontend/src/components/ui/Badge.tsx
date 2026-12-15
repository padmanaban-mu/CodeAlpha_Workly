import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone =
  | 'neutral'
  | 'emerald'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'navy';

export type BadgeShape = 'pill' | 'chip';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  shape?: BadgeShape;
  size?: BadgeSize;
  icon?: ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[#F1F5F3] text-[#4A5A54] border-[#DCE4E0]',
  emerald: 'bg-semantic-success-bg text-brand-emerald border-brand-mint',
  success: 'bg-[#EBF7F4] text-semantic-success border-brand-fresh',
  warning: 'bg-semantic-warning-bg text-semantic-warning border-semantic-warning-border',
  error: 'bg-semantic-error-bg text-semantic-error border-semantic-error-border',
  info: 'bg-semantic-info-bg text-semantic-info border-semantic-info-border',
  navy: 'bg-brand-navy text-surface border-brand-navy',
};

const SHAPE_CLASSES: Record<BadgeShape, string> = {
  pill: 'rounded-full',
  chip: 'rounded-[6px]',
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: 'min-h-[22px] px-2 py-0.5 text-[11px]',
  md: 'min-h-[24px] px-2.5 py-1 text-xs',
};

/**
 * Compact status, priority, or role label supporting accessible non-color icon slots.
 */
export function Badge({
  tone = 'neutral',
  shape = 'pill',
  size = 'md',
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border font-semibold leading-none whitespace-nowrap',
        TONE_CLASSES[tone],
        SHAPE_CLASSES[shape],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {icon ? <span className="inline-flex shrink-0 items-center">{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
}
