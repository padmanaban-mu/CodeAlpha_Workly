import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  content: string;
  placement?: TooltipPlacement;
  delayMs?: number;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

interface Coordinates {
  top: number;
  left: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

function computeTooltipCoordinates(
  triggerRect: DOMRect,
  tooltipRect: DOMRect,
  preferred: TooltipPlacement,
): Coordinates {
  const gap = 8;
  const margin = 8;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let chosen = preferred;
  if (preferred === 'top' && triggerRect.top - tooltipRect.height - gap < margin) {
    chosen = 'bottom';
  } else if (preferred === 'bottom' && triggerRect.bottom + tooltipRect.height + gap > vh - margin) {
    chosen = 'top';
  } else if (preferred === 'left' && triggerRect.left - tooltipRect.width - gap < margin) {
    chosen = 'right';
  } else if (preferred === 'right' && triggerRect.right + tooltipRect.width + gap > vw - margin) {
    chosen = 'left';
  }

  let top = 0;
  let left = 0;

  if (chosen === 'top') {
    top = triggerRect.top - tooltipRect.height - gap;
    left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
  } else if (chosen === 'bottom') {
    top = triggerRect.bottom + gap;
    left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
  } else if (chosen === 'left') {
    top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
    left = triggerRect.left - tooltipRect.width - gap;
  } else {
    top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
    left = triggerRect.right + gap;
  }

  return {
    top: clamp(top, margin, Math.max(margin, vh - tooltipRect.height - margin)),
    left: clamp(left, margin, Math.max(margin, vw - tooltipRect.width - margin)),
  };
}

/**
 * Accessible hover/focus tooltip compliant with WCAG 1.4.13 (dismissible via Escape, hoverable, persistent).
 * Promotes content into the browser Top Layer when supported.
 */
export function Tooltip({
  content,
  placement = 'top',
  delayMs = 180,
  disabled = false,
  className,
  children,
}: TooltipProps) {
  const tooltipId = useId();
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<Coordinates>({ top: 0, left: 0 });

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const hideTooltip = useCallback(() => {
    clearTimers();
    setIsOpen(false);
    const el = tooltipRef.current;
    if (el && 'hidePopover' in el && el.matches(':popover-open')) {
      try {
        el.hidePopover();
      } catch {
        // Ignore if already closed
      }
    }
  }, [clearTimers]);

  const positionTooltip = useCallback(() => {
    const triggerEl = wrapperRef.current;
    const tipEl = tooltipRef.current;
    if (!triggerEl || !tipEl) {
      return;
    }
    const targetRect =
      (triggerEl.firstElementChild as HTMLElement | null)?.getBoundingClientRect() ??
      triggerEl.getBoundingClientRect();
    const tipRect = tipEl.getBoundingClientRect();
    setCoords(computeTooltipCoordinates(targetRect, tipRect, placement));
  }, [placement]);

  const showTooltip = useCallback(
    (immediate = false) => {
      if (disabled || !content.trim()) {
        return;
      }
      clearTimers();
      const open = () => {
        const el = tooltipRef.current;
        if (el && 'showPopover' in el && !el.matches(':popover-open')) {
          try {
            el.showPopover();
          } catch {
            // Fallback to CSS fixed positioning
          }
        }
        setIsOpen(true);
        requestAnimationFrame(() => {
          positionTooltip();
        });
      };

      if (immediate || delayMs <= 0) {
        open();
      } else {
        openTimerRef.current = window.setTimeout(open, delayMs);
      }
    },
    [clearTimers, content, delayMs, disabled, positionTooltip],
  );

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(hideTooltip, 100);
  }, [clearTimers, hideTooltip]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    positionTooltip();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        hideTooltip();
      }
    };
    const handleReposition = () => positionTooltip();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [hideTooltip, isOpen, positionTooltip]);

  // Attach aria-describedby to the interactive child when its label does not duplicate tooltip text
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || disabled) {
      return;
    }
    const target =
      wrapper.querySelector<HTMLElement>('button, a[href], input, select, textarea, [tabindex]') ??
      (wrapper.firstElementChild as HTMLElement | null);
    if (!target) {
      return;
    }
    const targetAriaLabel = target.getAttribute('aria-label')?.trim().toLowerCase();
    if (targetAriaLabel && targetAriaLabel === content.trim().toLowerCase()) {
      return;
    }
    const previous = target.getAttribute('aria-describedby') ?? '';
    const tokens = previous.split(' ').filter(Boolean);
    if (!tokens.includes(tooltipId)) {
      target.setAttribute('aria-describedby', [...tokens, tooltipId].join(' '));
    }
    return () => {
      const current = (target.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter((token) => token && token !== tooltipId);
      if (current.length > 0) {
        target.setAttribute('aria-describedby', current.join(' '));
      } else {
        target.removeAttribute('aria-describedby');
      }
    };
  }, [content, disabled, tooltipId]);

  useEffect(() => clearTimers, [clearTimers]);

  return (
    <span
      ref={wrapperRef}
      onMouseEnter={() => showTooltip(false)}
      onMouseLeave={scheduleClose}
      onFocusCapture={() => showTooltip(true)}
      onBlurCapture={scheduleClose}
      className={cn('inline-flex items-center', className)}
    >
      {children}
      <div
        ref={tooltipRef}
        id={tooltipId}
        role="tooltip"
        popover="manual"
        onMouseEnter={clearTimers}
        onMouseLeave={scheduleClose}
        style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
        className={cn(
          'fixed z-50 m-0 max-w-[260px] rounded-[6px] bg-brand-navy px-2.5 py-1.5 text-xs font-medium leading-snug text-surface shadow-[var(--shadow-popover)]',
          isOpen ? 'block' : 'hidden',
        )}
      >
        {content}
      </div>
    </span>
  );
}
