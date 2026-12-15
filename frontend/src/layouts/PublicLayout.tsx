import { Outlet } from 'react-router-dom';
import { BrandMark } from '@/components/BrandMark';

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6"
      >
        <div className="w-full max-w-[440px] rounded-[12px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
          <div className="mb-6 border-b border-border-soft pb-5">
            <BrandMark tone="dark" showTagline />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
