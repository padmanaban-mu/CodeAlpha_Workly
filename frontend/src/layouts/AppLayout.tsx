import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { CloseIcon, IconButton } from '@/components/ui';
import { ActiveProjectProvider } from '@/features/projects/ActiveProjectProvider';
import { SidebarNav } from './SidebarNav';
import { TopHeader } from './TopHeader';

/**
 * Authenticated WORKLY workspace shell pairing a persistent Deep Navy desktop sidebar
 * with a native top-layer mobile navigation drawer, sticky 64px header, and main content canvas.
 */
export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const drawerDialogRef = useRef<HTMLDialogElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  // Automatically close drawer upon navigating to a route
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Ensure mobile drawer closes cleanly if viewport expands into desktop breakpoint
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMobileMenuOpen(false);
      }
    };
    mediaQuery.addEventListener('change', handleViewportChange);
    return () => mediaQuery.removeEventListener('change', handleViewportChange);
  }, []);

  // Sync mobile drawer `<dialog>` modal state, initial focus, Escape handling, and trigger focus return
  useEffect(() => {
    const dialog = drawerDialogRef.current;
    if (!dialog) {
      return;
    }

    if (mobileMenuOpen && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
    } else if (!mobileMenuOpen && dialog.open) {
      dialog.close();
      if (!window.matchMedia('(min-width: 1024px)').matches) {
        requestAnimationFrame(() => {
          menuButtonRef.current?.focus();
        });
      }
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    const dialog = drawerDialogRef.current;
    if (!dialog) {
      return;
    }

    const handleCancel = (event: Event) => {
      event.preventDefault();
      closeMobileMenu();
    };

    const handleBackdropClick = (event: MouseEvent) => {
      const panel = drawerPanelRef.current;
      if (panel && !panel.contains(event.target as Node)) {
        closeMobileMenu();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('click', handleBackdropClick);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, [closeMobileMenu]);

  return (
    <ActiveProjectProvider>
      <div className="flex min-h-dvh bg-canvas text-dark-text">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Persistent Desktop Sidebar (>= 1024px) */}
      <aside
        data-surface="navy"
        aria-label="Sidebar navigation"
        className="hidden w-[248px] shrink-0 bg-brand-navy lg:block"
      >
        <div className="sticky top-0 h-dvh overflow-y-auto">
          <SidebarNav />
        </div>
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer (< 1024px) */}
      <dialog
        ref={drawerDialogRef}
        id="mobile-sidebar"
        data-surface="navy"
        aria-label="Mobile navigation drawer"
        className="inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 lg:hidden"
      >
        <div
          ref={drawerPanelRef}
          className="flex h-dvh w-[264px] max-w-[85vw] flex-col bg-brand-navy text-surface shadow-[var(--shadow-modal)]"
        >
          <div className="flex items-center justify-end border-b border-brand-navy-border px-3 py-2">
            <IconButton
              ref={closeButtonRef}
              variant="navy-ghost"
              size="md"
              onClick={closeMobileMenu}
              aria-label="Close navigation menu"
              icon={<CloseIcon className="h-5 w-5" />}
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <SidebarNav onNavigate={closeMobileMenu} />
          </div>
        </div>
      </dialog>

      {/* Top Header + Workspace Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          menuButtonRef={menuButtonRef}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
    </ActiveProjectProvider>
  );
}
