import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';

export type ModalSize = 'sm' | 'md' | 'lg';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  size?: ModalSize;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  hideCloseButton?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-[440px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[680px]',
};

function isPointerOutsideElement(event: PointerEvent, element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

/**
 * Top-layer accessible modal dialog powered by native `<dialog>` and `showModal()`.
 * Inherits browser inert background, focus containment, and trigger focus return without redundant ARIA hacks.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'md',
  closeOnBackdropClick = true,
  closeOnEscape = true,
  hideCloseButton = false,
  initialFocusRef,
  footer,
  className,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      dialog.showModal();
      if (initialFocusRef?.current) {
        requestAnimationFrame(() => {
          initialFocusRef.current?.focus();
        });
      }
    } else if (!isOpen && dialog.open) {
      dialog.close();
      dialog.returnValue = '';
    }
  }, [initialFocusRef, isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    const handleCancel = (event: Event) => {
      // Keep React state authoritative so escape honors closeOnEscape consistently.
      event.preventDefault();
      if (closeOnEscape) {
        onClose();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutsideRef.current = closeOnBackdropClick && isPointerOutsideElement(event, dialog);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (
        closeOnBackdropClick &&
        pressedOutsideRef.current &&
        isPointerOutsideElement(event, dialog)
      ) {
        onClose();
      }
      pressedOutsideRef.current = false;
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [closeOnBackdropClick, closeOnEscape, onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      className={cn(
        'm-auto w-[calc(100vw-2rem)] rounded-[14px] border border-border-soft bg-surface p-0 text-dark-text shadow-[var(--shadow-modal)]',
        'open:flex open:max-h-[calc(100dvh-2rem)] open:flex-col',
        SIZE_CLASSES[size],
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4 border-b border-border-soft px-6 py-4">
        <div className="min-w-0 flex-1">
          <h2
            id={titleId}
            className="font-heading text-lg font-semibold leading-snug text-dark-text"
          >
            {title}
          </h2>
          {subtitle ? (
            <p id={subtitleId} className="mt-1 text-sm text-slate-text">
              {subtitle}
            </p>
          ) : null}
        </div>
        {!hideCloseButton ? (
          <IconButton
            variant="ghost"
            size="sm"
            aria-label="Close dialog"
            icon={<CloseIcon className="h-4 w-4" />}
            onClick={onClose}
            className="-mr-1 -mt-0.5"
          />
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>

      {footer ? (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-soft bg-canvas/55 px-6 py-4">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
