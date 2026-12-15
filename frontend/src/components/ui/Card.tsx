import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type CardPadding = 'none' | 'sm' | 'md' | 'lg';
export type CardTone = 'default' | 'subtle' | 'danger';

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  padding?: CardPadding;
  tone?: CardTone;
  interactive?: boolean;
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
};

const TONE_CLASSES: Record<CardTone, string> = {
  default: 'bg-surface border-border-soft',
  subtle: 'bg-canvas border-border-soft',
  danger: 'bg-semantic-error-bg/45 border-semantic-error-border',
};

/**
 * Elevated Pure White content container with WORKLY structural hairlines and optional header/footer slots.
 */
export function Card({
  title,
  subtitle,
  actions,
  footer,
  padding = 'md',
  tone = 'default',
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  const hasHeader = Boolean(title || subtitle || actions);

  return (
    <div
      className={cn(
        'rounded-[12px] border shadow-[var(--shadow-card)]',
        TONE_CLASSES[tone],
        interactive &&
          'transition-[border-color,box-shadow] hover:border-[#C8D5CE] hover:shadow-[var(--shadow-hover)]',
        hasHeader || footer ? 'overflow-hidden' : PADDING_CLASSES[padding],
        className,
      )}
      {...props}
    >
      {hasHeader ? (
        <div
          className={cn(
            'flex flex-wrap items-start justify-between gap-3 border-b border-border-soft',
            padding === 'none' ? 'px-5 py-4' : PADDING_CLASSES[padding],
          )}
        >
          <div className="min-w-0 flex-1">
            {title ? (
              <h2 className="font-heading text-base font-semibold leading-snug text-dark-text">
                {title}
              </h2>
            ) : null}
            {subtitle ? <p className="mt-1 text-sm text-slate-text">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}

      {hasHeader || footer ? (
        <div className={padding === 'none' ? undefined : PADDING_CLASSES[padding]}>{children}</div>
      ) : (
        children
      )}

      {footer ? (
        <div
          className={cn(
            'border-t border-border-soft bg-canvas/55',
            padding === 'none' ? 'px-5 py-3.5' : 'px-5 py-3.5',
          )}
        >
          {footer}
        </div>
      ) : null}
    </div>
  );
}
