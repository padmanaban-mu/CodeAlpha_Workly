import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';

export interface StatCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  to?: string;
  className?: string;
}

/**
 * Minimal WORKLY dashboard KPI card featuring numeric emphasis (`tabular-nums`) and subtle emerald icon badge.
 */
export function StatCard({ label, value, icon, to, className }: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <p className="text-xs font-medium tracking-wide text-slate-text">{label}</p>
        <p className="font-heading text-[1.75rem] font-bold leading-none tracking-[-0.02em] text-dark-text tabular-nums">
          {value}
        </p>
      </div>
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-brand-mint/70 bg-semantic-success-bg text-brand-emerald"
      >
        {icon}
      </span>
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={cn(
          'block rounded-[12px] border border-border-soft bg-surface p-5 shadow-[var(--shadow-card)]',
          'transition-[border-color,box-shadow] hover:border-[#C8D5CE] hover:shadow-[var(--shadow-hover)]',
          className,
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <Card padding="md" className={className}>
      {content}
    </Card>
  );
}
