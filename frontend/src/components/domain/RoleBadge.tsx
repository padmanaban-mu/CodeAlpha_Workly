import { Badge, type BadgeSize } from '@/components/ui';
import type { ProjectRole } from '@/types/api';

export interface RoleBadgeProps {
  role: ProjectRole;
  size?: BadgeSize;
}

/**
 * Project membership chip (`OWNER` or `MEMBER`) following WORKLY palette rules.
 */
export function RoleBadge({ role, size = 'sm' }: RoleBadgeProps) {
  return (
    <Badge tone={role === 'OWNER' ? 'emerald' : 'neutral'} shape="chip" size={size}>
      {role}
    </Badge>
  );
}
