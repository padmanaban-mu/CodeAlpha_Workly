import { useRef, type ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { AlertTriangleIcon, InfoCircleIcon } from './icons';

export interface ConfirmationDialogProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'destructive' | 'primary';
  isLoading?: boolean;
}

/**
 * Confirmation dialog prioritizing safe initial focus on Cancel for destructive or high-impact actions.
 */
export function ConfirmationDialog({
  isOpen,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'destructive',
  isLoading = false,
}: ConfirmationDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const isDestructive = variant === 'destructive';

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? () => undefined : onCancel}
      title={title}
      size="sm"
      closeOnBackdropClick={!isLoading}
      closeOnEscape={!isLoading}
      hideCloseButton={isLoading}
      initialFocusRef={cancelButtonRef}
      footer={
        <>
          <Button
            ref={cancelButtonRef}
            variant="secondary"
            size="md"
            disabled={isLoading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={isDestructive ? 'destructive' : 'primary'}
            size="md"
            isLoading={isLoading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden="true"
          className={
            isDestructive
              ? 'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-semantic-error-border bg-semantic-error-bg text-semantic-error'
              : 'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand-mint bg-semantic-success-bg text-brand-emerald'
          }
        >
          {isDestructive ? (
            <AlertTriangleIcon className="h-5 w-5" />
          ) : (
            <InfoCircleIcon className="h-5 w-5" />
          )}
        </span>
        <div className="text-sm leading-relaxed text-slate-text">{description}</div>
      </div>
    </Modal>
  );
}
