import { useState, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  name: string;
  src?: string;
  size?: AvatarSize;
  /** Marks avatar decorative when the user's name is already rendered right beside it. */
  decorative?: boolean;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-[13px]',
  lg: 'h-11 w-11 text-sm',
  xl: 'h-14 w-14 text-xl',
};

const AVATAR_PALETTE = [
  'bg-[#172C35] text-surface',
  'bg-[#087F6E] text-surface',
  'bg-[#1D5E6B] text-surface',
  'bg-[#356859] text-surface',
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return hash % AVATAR_PALETTE.length;
}

/**
 * Deterministic WORKLY initials avatar with optional image source and accessible naming.
 */
export function Avatar({
  name,
  src,
  size = 'sm',
  decorative = false,
  className,
  ...props
}: AvatarProps) {
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(src) && !imageError;
  const initials = getInitials(name);
  const toneClass = AVATAR_PALETTE[getToneIndex(name)];

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold tracking-tight select-none',
        SIZE_CLASSES[size],
        !showImage && toneClass,
        className,
      )}
      {...props}
    >
      {showImage ? (
        <img
          src={src}
          alt={decorative ? '' : name}
          onError={() => setImageError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}
