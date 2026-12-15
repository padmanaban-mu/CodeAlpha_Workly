import { Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { RoutePaths } from '@/routes/RouteBoundaries';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-12">
      <section
        aria-labelledby="not-found-heading"
        className="w-full max-w-md rounded-[12px] border border-border-soft bg-surface p-8 text-center shadow-[var(--shadow-card)]"
      >
        <p className="inline-flex rounded-full border border-border-soft bg-canvas px-3 py-1 text-xs font-semibold text-slate-text">
          404 — Not Found
        </p>
        <h1
          id="not-found-heading"
          className="mt-4 font-heading text-2xl font-bold tracking-tight text-dark-text"
        >
          Page not found
        </h1>
        <p className="mt-2 text-sm text-slate-text">
          The page you requested does not exist or may have been moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={RoutePaths.dashboard}
            className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] bg-brand-emerald px-4 text-sm font-medium text-surface transition-colors hover:bg-brand-emerald-hover"
          >
            Go to Dashboard
          </Link>
          <Link
            to={RoutePaths.login}
            className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
          >
            Sign In
          </Link>
        </div>
      </section>
    </main>
  );
}
