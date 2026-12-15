import { cn } from '@/lib/cn';
import { Avatar, type AvatarSize } from './Avatar';

export interface AvatarGroupMember {
  id?: string;
  name: string;
  src?: string;
}

export interface AvatarGroupProps {
  members: readonly AvatarGroupMember[];
  max?: number;
  size?: AvatarSize;
  className?: string;
}

const OVERFLOW_SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'h-6 min-w-6 px-1 text-[10px]',
  sm: 'h-8 min-w-8 px-1.5 text-xs',
  md: 'h-9 min-w-9 px-2 text-xs',
  lg: 'h-11 min-w-11 px-2 text-xs',
  xl: 'h-14 min-w-14 px-2.5 text-sm',
};

/**
 * Overlapping stack of member avatars capped cleanly with a contrast-safe overflow counter.
 */
export function AvatarGroup({ members, max = 4, size = 'sm', className }: AvatarGroupProps) {
  const visible = members.slice(0, max);
  const remaining = Math.max(0, members.length - visible.length);

  return (
    <div
      role="group"
      aria-label={`${members.length} ${members.length === 1 ? 'member' : 'members'}`}
      className={cn('inline-flex items-center -space-x-2', className)}
    >
      {visible.map((member, index) => (
        <Avatar
          key={member.id ?? `${member.name}-${index}`}
          name={member.name}
          src={member.src}
          size={size}
          className="ring-2 ring-surface"
        />
      ))}
      {remaining > 0 ? (
        <span
          aria-label={`${remaining} more ${remaining === 1 ? 'member' : 'members'}`}
          className={cn(
            'inline-flex items-center justify-center rounded-full border border-border-soft bg-canvas font-semibold text-dark-text ring-2 ring-surface',
            OVERFLOW_SIZE_CLASSES[size],
          )}
        >
          +{remaining}
        </span>
      ) : null}
    </div>
  );
}
