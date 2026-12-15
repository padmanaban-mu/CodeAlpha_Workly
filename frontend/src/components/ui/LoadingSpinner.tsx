import { cn } from '@/lib/cn';

export type LoadingSpinnerSize = 'sm' | 'md' | 'lg';
export type LoadingSpinnerTone = 'emerald' | 'white' | 'navy' | 'muted';

export interface LoadingSpinnerProps {
  size?: LoadingSpinnerSize;
  tone?: LoadingSpinnerTone;
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<LoadingSpinnerSize, string> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
};

const TONE_CLASSES: Record<LoadingSpinnerTone, string> = {
  emerald: 'text-brand-emerald',
  white: 'text-surface',
  navy: 'text-brand-navy',
  muted: 'text-slate-text',
};

/**
 * Accessible inline spinner indicator adhering to WORKLY brand tones.
 * Renders decoratively unless `label` is provided for standalone loading announcements.
 */
export function LoadingSpinner({
  size = 'md',
  tone = 'emerald',
  label,
  className,
}: LoadingSpinnerProps) {
  const svg = (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={cn('animate-spin shrink-0', SIZE_CLASSES[size], TONE_CLASSES[tone], className)}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="2.5"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );

  if (!label) {
    return svg;
  }

  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-2">
      {svg}
      <span className="visually-hidden">{label}</span>
    </span>
  );
}
