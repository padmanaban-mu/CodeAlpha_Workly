import { cn } from '@/lib/cn';

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  className?: string;
}

/**
 * Subtle WORKLY hairline divider for separating sections or inline actions.
 */
export function Divider({
  orientation = 'horizontal',
  label,
  className,
}: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <span
        role="separator"
        aria-orientation="vertical"
        className={cn('inline-block h-5 w-px shrink-0 self-center bg-border-soft', className)}
      />
    );
  }

  if (label) {
    return (
      <div
        role="separator"
        aria-orientation="horizontal"
        className={cn('flex items-center gap-3', className)}
      >
        <span className="h-px flex-1 bg-border-soft" />
        <span className="text-xs font-medium text-slate-text">{label}</span>
        <span className="h-px flex-1 bg-border-soft" />
      </div>
    );
  }

  return <hr className={cn('my-0 border-0 border-t border-border-soft', className)} />;
}
