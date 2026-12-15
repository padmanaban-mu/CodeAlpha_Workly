import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import {
  ToastContext,
  type ToastContextValue,
  type ToastInput,
  type ToastItem,
  type ToastVariant,
} from './toastContext';
import { CheckCircleIcon, CloseIcon, InfoCircleIcon, AlertCircleIcon } from './icons';

const DEFAULT_DURATION_MS = 4000;
const MAX_VISIBLE_TOASTS = 3;

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    container: string;
    icon: string;
    Icon: typeof CheckCircleIcon;
    label: string;
  }
> = {
  success: {
    container: 'border-brand-mint border-l-4 border-l-brand-emerald',
    icon: 'text-semantic-success bg-semantic-success-bg',
    Icon: CheckCircleIcon,
    label: 'Success',
  },
  error: {
    container: 'border-semantic-error-border border-l-4 border-l-semantic-error',
    icon: 'text-semantic-error bg-semantic-error-bg',
    Icon: AlertCircleIcon,
    label: 'Error',
  },
  info: {
    container: 'border-semantic-info-border border-l-4 border-l-semantic-info',
    icon: 'text-semantic-info bg-semantic-info-bg',
    Icon: InfoCircleIcon,
    label: 'Information',
  },
};

function announceToastMessage(message: string, variant: ToastVariant): void {
  const docWithAriaNotify = document as Document & {
    ariaNotify?: (text: string, options?: { priority?: 'normal' | 'high' }) => void;
  };
  if (typeof docWithAriaNotify.ariaNotify === 'function') {
    docWithAriaNotify.ariaNotify(message, {
      priority: variant === 'error' ? 'high' : 'normal',
    });
  }
}

interface SingleToastProps {
  toast: ToastItem;
  onDismiss: (id: string, restoreFocus?: boolean) => void;
}

function ToastCard({ toast, onDismiss }: SingleToastProps) {
  const [paused, setPaused] = useState(false);
  const { container, icon, Icon, label } = VARIANT_STYLES[toast.variant];

  useEffect(() => {
    if (toast.durationMs <= 0 || paused) {
      return;
    }
    const timer = window.setTimeout(() => {
      onDismiss(toast.id, false);
    }, toast.durationMs);
    return () => window.clearTimeout(timer);
  }, [paused, toast.durationMs, toast.id, onDismiss]);

  return (
    <div
      data-toast-id={toast.id}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      className={cn(
        'pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-[10px] border bg-surface p-3.5 shadow-[var(--shadow-popover)]',
        container,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
          icon,
        )}
      >
        <Icon className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="visually-hidden">{label}:</p>
        {toast.title ? (
          <p className="text-sm font-semibold leading-snug text-dark-text">{toast.title}</p>
        ) : null}
        <p className={cn('text-sm leading-snug text-dark-text', toast.title && 'mt-0.5 text-slate-text')}>
          {toast.message}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id, true)}
        aria-label="Dismiss notification"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-slate-text transition-colors hover:bg-canvas hover:text-dark-text"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

/**
 * Provides global toast notifications with automatic timed dismissal, hover/focus pause,
 * keyboard dismissal, and screen-reader announcements.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [politeAnnouncement, setPoliteAnnouncement] = useState('');
  const [assertiveAnnouncement, setAssertiveAnnouncement] = useState('');
  const regionRef = useRef<HTMLDivElement>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: string, restoreFocus = false) => {
    setToasts((prev) => {
      const index = prev.findIndex((item) => item.id === id);
      const next = prev.filter((item) => item.id !== id);

      if (restoreFocus && regionRef.current) {
        const remaining = next[index] ?? next[index - 1];
        requestAnimationFrame(() => {
          if (remaining && regionRef.current) {
            const nextDismissBtn = regionRef.current.querySelector<HTMLButtonElement>(
              `[data-toast-id="${remaining.id}"] button`,
            );
            nextDismissBtn?.focus();
          } else if (triggerElementRef.current?.isConnected) {
            triggerElementRef.current.focus();
          }
        });
      }
      return next;
    });
  }, []);

  const showToast = useCallback((input: ToastInput): string => {
    counterRef.current += 1;
    const id = `workly-toast-${counterRef.current}`;
    const variant = input.variant ?? 'info';
    const durationMs = input.durationMs ?? DEFAULT_DURATION_MS;

    if (document.activeElement instanceof HTMLElement) {
      triggerElementRef.current = document.activeElement;
    }

    const nextToast: ToastItem = {
      id,
      title: input.title,
      message: input.message,
      variant,
      durationMs,
    };

    setToasts((prev) => [...prev.slice(-(MAX_VISIBLE_TOASTS - 1)), nextToast]);

    const announcementText = input.title ? `${input.title}: ${input.message}` : input.message;
    announceToastMessage(announcementText, variant);
    if (variant === 'error') {
      setAssertiveAnnouncement('');
      requestAnimationFrame(() => setAssertiveAnnouncement(announcementText));
    } else {
      setPoliteAnnouncement('');
      requestAnimationFrame(() => setPoliteAnnouncement(announcementText));
    }

    return id;
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  useEffect(() => {
    const region = regionRef.current;
    if (!region || !('showPopover' in region)) {
      return;
    }
    if (toasts.length > 0 && !region.matches(':popover-open')) {
      try {
        region.showPopover();
      } catch {
        // Fallback to fixed overlay when top-layer popover isn't permitted
      }
    } else if (toasts.length === 0 && region.matches(':popover-open')) {
      try {
        region.hidePopover();
      } catch {
        // Ignore if already closed
      }
    }
  }, [toasts.length]);

  const value = useMemo<ToastContextValue>(
    () => ({ toasts, showToast, dismissToast, clearToasts }),
    [toasts, showToast, dismissToast, clearToasts],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Pre-mounted live regions for screen reader announcements across browsers */}
      <div aria-live="polite" aria-atomic="true" className="visually-hidden">
        {politeAnnouncement}
      </div>
      <div aria-live="assertive" aria-atomic="true" className="visually-hidden">
        {assertiveAnnouncement}
      </div>

      <div
        ref={regionRef}
        role="region"
        aria-label="Notifications"
        popover="manual"
        className={cn(
          'pointer-events-none fixed inset-auto right-4 bottom-4 z-50 m-0 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2.5 border-0 bg-transparent p-0 shadow-none',
          'max-sm:top-4 max-sm:right-4 max-sm:bottom-auto max-sm:left-4 max-sm:items-center',
          toasts.length === 0 && 'hidden',
        )}
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
