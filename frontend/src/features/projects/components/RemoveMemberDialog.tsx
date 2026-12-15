import { useEffect, useState } from 'react';
import { AlertCircleIcon, ConfirmationDialog, useToast } from '@/components/ui';
import { ApiClientError, projectService } from '@/services';
import type { ProjectMember } from '@/types/project';

export interface RemoveMemberDialogProps {
  projectId: string;
  member: ProjectMember | null;
  projectName: string;
  onClose: () => void;
  onMemberRemoved?: (userId: string) => void;
}

/**
 * Owner-only confirmation dialog communicating task unassignment before member removal.
 */
export function RemoveMemberDialog({
  projectId,
  member,
  projectName,
  onClose,
  onMemberRemoved,
}: RemoveMemberDialogProps) {
  const { showToast } = useToast();
  const [isRemoving, setIsRemoving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setIsRemoving(false);
    setErrorMessage(null);
  }, [member]);

  const handleConfirm = async () => {
    if (!member || isRemoving) {
      return;
    }
    if (member.role === 'OWNER') {
      setErrorMessage('Project owner cannot be removed without deleting the project.');
      return;
    }

    setIsRemoving(true);
    setErrorMessage(null);

    try {
      await projectService.removeMember(projectId, member.userId);
      const removedName = member.fullName;
      const removedId = member.userId;
      onClose();
      showToast({
        variant: 'success',
        title: 'Member removed',
        message: `Removed ${removedName} from ${projectName}. Any tasks assigned to them are now unassigned.`,
      });
      onMemberRemoved?.(removedId);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Unable to remove this member right now. Please try again.';
      setErrorMessage(message);
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <ConfirmationDialog
      isOpen={Boolean(member)}
      onCancel={onClose}
      onConfirm={() => {
        void handleConfirm();
      }}
      title={member ? `Remove ${member.fullName}?` : 'Remove member?'}
      description={
        <div className="space-y-2.5">
          {errorMessage ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3 py-2.5 text-xs text-semantic-error"
            >
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          ) : null}
          <p>
            Removing <strong className="font-semibold text-dark-text">{member?.fullName}</strong>{' '}
            immediately revokes their access to{' '}
            <strong className="font-semibold text-dark-text">{projectName}</strong>.
          </p>
          <p>
            Any tasks currently assigned to them will become{' '}
            <strong className="font-semibold text-dark-text">Unassigned</strong>. No tasks or
            comments will be deleted.
          </p>
        </div>
      }
      confirmLabel="Remove Member"
      cancelLabel="Cancel"
      variant="destructive"
      isLoading={isRemoving}
    />
  );
}
