import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { ChevronDownIcon, MoreVerticalIcon } from './icons';

export interface DropdownMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  icon?: ReactNode;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
}

export interface DropdownMenuProps {
  items: readonly DropdownMenuItem[];
  triggerLabel?: string;
  triggerAriaLabel?: string;
  triggerVariant?: 'button' | 'icon';
  triggerContent?: ReactNode;
  triggerClassName?: string;
  align?: 'start' | 'end';
  disabled?: boolean;
  className?: string;
}

interface MenuCoords {
  top: number;
  left: number;
}

function computeMenuCoordinates(
  triggerRect: DOMRect,
  menuRect: DOMRect,
  align: 'start' | 'end',
): MenuCoords {
  const gap = 6;
  const margin = 8;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const fitsBelow = triggerRect.bottom + gap + menuRect.height <= vh - margin;
  const fitsAbove = triggerRect.top - gap - menuRect.height >= margin;
  const top =
    fitsBelow || !fitsAbove
      ? Math.min(triggerRect.bottom + gap, vh - menuRect.height - margin)
      : Math.max(margin, triggerRect.top - gap - menuRect.height);

  const preferredLeft =
    align === 'end' ? triggerRect.right - menuRect.width : triggerRect.left;
  const left = Math.max(margin, Math.min(preferredLeft, vw - menuRect.width - margin));

  return { top, left };
}

/**
 * Accessible Top-Layer contextual action menu supporting arrow-key navigation, Home/End,
 * Escape focus restoration, and viewport-clamped positioning.
 */
export function DropdownMenu({
  items,
  triggerLabel = 'Actions',
  triggerAriaLabel,
  triggerVariant = 'button',
  triggerContent,
  triggerClassName,
  align = 'end',
  disabled = false,
  className,
}: DropdownMenuProps) {
  const triggerId = useId();
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const openViaKeyboardRef = useRef(false);

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords>({ top: 0, left: 0 });

  const getEnabledMenuItems = useCallback((): HTMLButtonElement[] => {
    const menu = menuRef.current;
    if (!menu) {
      return [];
    }
    return Array.from(
      menu.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)'),
    );
  }, []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) {
      return;
    }
    const triggerRect = trigger.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    setCoords(computeMenuCoordinates(triggerRect, menuRect, align));
  }, [align]);

  const closeMenu = useCallback((restoreTriggerFocus = false) => {
    setIsOpen(false);
    const menu = menuRef.current;
    if (menu && 'hidePopover' in menu && menu.matches(':popover-open')) {
      try {
        menu.hidePopover();
      } catch {
        // Already closed
      }
    }
    if (restoreTriggerFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  const openMenu = useCallback(
    (viaKeyboard: boolean) => {
      if (disabled) {
        return;
      }
      openViaKeyboardRef.current = viaKeyboard;
      const menu = menuRef.current;
      if (menu && 'showPopover' in menu && !menu.matches(':popover-open')) {
        try {
          menu.showPopover();
        } catch {
          // Falls back to fixed positioning
        }
      }
      setIsOpen(true);
      requestAnimationFrame(() => {
        updatePosition();
        if (openViaKeyboardRef.current) {
          const enabled = getEnabledMenuItems();
          enabled[0]?.focus();
        }
      });
    },
    [disabled, getEnabledMenuItems, updatePosition],
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    updatePosition();

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleFocusInOutside = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleKeyDownWindow = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('pointerdown', handlePointerDownOutside);
    document.addEventListener('focusin', handleFocusInOutside);
    window.addEventListener('keydown', handleKeyDownWindow);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      document.removeEventListener('focusin', handleFocusInOutside);
      window.removeEventListener('keydown', handleKeyDownWindow);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [closeMenu, isOpen, updatePosition]);

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) {
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isOpen && event.key !== 'ArrowDown') {
        closeMenu(true);
      } else if (!isOpen) {
        openMenu(true);
      } else {
        getEnabledMenuItems()[0]?.focus();
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openMenu(true);
      requestAnimationFrame(() => {
        const enabled = getEnabledMenuItems();
        enabled[enabled.length - 1]?.focus();
      });
    }
  };

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const enabled = getEnabledMenuItems();
    if (enabled.length === 0) {
      return;
    }
    const currentIndex = enabled.indexOf(document.activeElement as HTMLButtonElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % enabled.length;
      enabled[nextIndex]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIndex =
        currentIndex < 0 ? enabled.length - 1 : (currentIndex - 1 + enabled.length) % enabled.length;
      enabled[prevIndex]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      enabled[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      enabled[enabled.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      closeMenu(false);
    }
  };

  return (
    <div className={cn('relative inline-flex', className)}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={triggerAriaLabel ?? (triggerVariant === 'icon' ? triggerLabel : undefined)}
        onClick={() => {
          if (isOpen) {
            closeMenu(false);
          } else {
            openMenu(false);
          }
        }}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'inline-flex items-center justify-center rounded-[8px] border border-border-soft bg-surface text-dark-text transition-colors',
          'hover:bg-canvas hover:border-[#CBD6D0] disabled:cursor-not-allowed disabled:opacity-60',
          triggerVariant === 'icon'
            ? 'h-9 w-9 min-h-[36px] min-w-[36px]'
            : 'min-h-[40px] gap-2 px-3.5 text-sm font-medium',
          triggerClassName,
        )}
      >
        {triggerContent ? (
          triggerContent
        ) : triggerVariant === 'icon' ? (
          <MoreVerticalIcon className="h-4 w-4 text-slate-text" />
        ) : (
          <>
            <span>{triggerLabel}</span>
            <ChevronDownIcon
              className={cn('h-4 w-4 text-slate-text transition-transform', isOpen && 'rotate-180')}
            />
          </>
        )}
      </button>

      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        popover="manual"
        aria-labelledby={triggerId}
        onKeyDown={handleMenuKeyDown}
        style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
        className={cn(
          'fixed z-50 m-0 min-w-[200px] rounded-[10px] border border-border-soft bg-surface p-1.5 shadow-[var(--shadow-popover)]',
          isOpen ? 'block' : 'hidden',
        )}
      >
        {items.map((item, index) => (
          <div key={item.id}>
            {item.separatorBefore && index > 0 ? (
              <hr aria-hidden="true" className="my-1.5 border-0 border-t border-border-soft" />
            ) : null}
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) {
                  return;
                }
                closeMenu(true);
                item.onSelect();
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-[7px] px-3 py-2 text-left text-sm font-medium transition-colors',
                'focus:bg-canvas focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                item.destructive
                  ? 'text-semantic-error hover:bg-semantic-error-bg focus:bg-semantic-error-bg'
                  : 'text-dark-text hover:bg-canvas',
              )}
            >
              {item.icon ? (
                <span className="inline-flex shrink-0 items-center text-current opacity-85">
                  {item.icon}
                </span>
              ) : null}
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.shortcut ? (
                <span aria-hidden="true" className="text-xs font-normal text-slate-text">
                  {item.shortcut}
                </span>
              ) : null}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
