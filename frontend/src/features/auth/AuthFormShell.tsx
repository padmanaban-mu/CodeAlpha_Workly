import type { FormEventHandler, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircleIcon, Divider, InfoCircleIcon } from '@/components/ui';

export interface AuthStatusNotice {
  tone: 'error' | 'info';
  message: string;
}

export interface AuthFormShellProps {
  headingId: string;
  title: string;
  subtitle: string;
  notice?: AuthStatusNotice | null;
  footerPrompt: string;
  footerLinkLabel: string;
  footerLinkTo: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
}

/**
 * Shared form structure for Login and Registration pages inside `PublicLayout`.
 */
export function AuthFormShell({
  headingId,
  title,
  subtitle,
  notice,
  footerPrompt,
  footerLinkLabel,
  footerLinkTo,
  onSubmit,
  children,
}: AuthFormShellProps) {
  return (
    <section aria-labelledby={headingId} className="space-y-6">
      <div className="space-y-1.5">
        <h1
          id={headingId}
          className="font-heading text-[1.5rem] font-bold leading-tight tracking-[-0.015em] text-dark-text"
        >
          {title}
        </h1>
        <p className="text-sm leading-relaxed text-slate-text">{subtitle}</p>
      </div>

      {notice ? (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          aria-live={notice.tone === 'error' ? 'assertive' : 'polite'}
          className={
            notice.tone === 'error'
              ? 'flex items-start gap-2.5 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3.5 py-3 text-sm text-semantic-error'
              : 'flex items-start gap-2.5 rounded-[8px] border border-semantic-info-border bg-semantic-info-bg px-3.5 py-3 text-sm text-semantic-info'
          }
        >
          {notice.tone === 'error' ? (
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span className="leading-snug">{notice.message}</span>
        </div>
      ) : null}

      <form onSubmit={onSubmit} noValidate aria-labelledby={headingId} className="space-y-4">
        {children}
      </form>

      <div className="space-y-4 pt-1">
        <Divider />
        <p className="text-center text-sm text-slate-text">
          {footerPrompt}{' '}
          <Link
            to={footerLinkTo}
            className="font-semibold text-brand-emerald underline-offset-4 hover:text-brand-emerald-hover hover:underline"
          >
            {footerLinkLabel}
          </Link>
        </p>
      </div>
    </section>
  );
}
