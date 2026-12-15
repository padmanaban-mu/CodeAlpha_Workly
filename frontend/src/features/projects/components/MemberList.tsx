import { RoleBadge } from '@/components/domain';
import { Avatar, Button, Card } from '@/components/ui';
import type { ProjectRole } from '@/types/api';
import type { ProjectMember } from '@/types/project';

export interface MemberListProps {
  members: readonly ProjectMember[];
  callerRole: ProjectRole;
  onRequestRemove: (member: ProjectMember) => void;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

function formatJoinedDate(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }
  return DATE_FORMATTER.format(parsed);
}

/**
 * Responsive project roster rendering a semantic desktop table and clean mobile member cards.
 * Enforces WORKLY rule: only Project Owners see Remove controls on non-owner Member rows.
 */
export function MemberList({ members, callerRole, onRequestRemove }: MemberListProps) {
  const canManageMembers = callerRole === 'OWNER';

  return (
    <Card padding="none">
      {/* Desktop / Tablet semantic table */}
      <div tabIndex={0} role="region" aria-label="Project members table" className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-border-soft bg-canvas text-xs font-semibold uppercase tracking-wide text-slate-text">
            <tr>
              <th scope="col" className="px-5 py-3">
                Member
              </th>
              <th scope="col" className="px-5 py-3">
                Role
              </th>
              <th scope="col" className="px-5 py-3">
                Joined
              </th>
              {canManageMembers ? (
                <th scope="col" className="px-5 py-3 text-right">
                  Actions
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-soft text-sm">
            {members.map((member) => {
              const showRemove = canManageMembers && member.role !== 'OWNER';
              return (
                <tr key={member.userId} className="transition-colors hover:bg-[#F9FBF8]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={member.fullName} size="sm" decorative />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-dark-text">{member.fullName}</span>
                          {member.jobTitle ? (
                            <span className="text-xs text-slate-text">• {member.jobTitle}</span>
                          ) : null}
                        </div>
                        <p className="truncate text-xs text-slate-text">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <RoleBadge role={member.role} />
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-text tabular-nums">
                    {formatJoinedDate(member.joinedAt)}
                  </td>
                  {canManageMembers ? (
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {showRemove ? (
                        <Button
                          variant="destructive-outline"
                          size="sm"
                          onClick={() => onRequestRemove(member)}
                        >
                          Remove
                        </Button>
                      ) : (
                        <span className="text-xs font-medium text-slate-text">Project Owner</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards (< 768px) */}
      <ul className="divide-y divide-border-soft md:hidden" aria-label="Project members list">
        {members.map((member) => {
          const showRemove = canManageMembers && member.role !== 'OWNER';
          return (
            <li key={member.userId} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={member.fullName} size="sm" decorative />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-dark-text">
                      {member.fullName}
                    </p>
                    <p className="truncate text-xs text-slate-text">{member.email}</p>
                  </div>
                </div>
                <RoleBadge role={member.role} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-text">
                <span>
                  Joined {formatJoinedDate(member.joinedAt)}
                  {member.jobTitle ? ` • ${member.jobTitle}` : ''}
                </span>
                {showRemove ? (
                  <Button
                    variant="destructive-outline"
                    size="sm"
                    onClick={() => onRequestRemove(member)}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
