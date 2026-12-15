import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('WORKLY UI ErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-12">
        <section
          role="alert"
          className="w-full max-w-md rounded-[12px] border border-semantic-error-border bg-surface p-6 shadow-[var(--shadow-card)]"
        >
          <div className="mb-4 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-4 py-3">
            <h1 className="font-heading text-lg font-semibold text-semantic-error">
              Something went wrong
            </h1>
            <p className="mt-1 text-sm text-dark-text">
              WORKLY encountered an unexpected problem while rendering this view.
            </p>
          </div>
          <p className="text-xs text-slate-text">{this.state.message}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] bg-brand-emerald px-4 text-sm font-medium text-surface transition-colors hover:bg-brand-emerald-hover active:bg-brand-emerald-active"
            >
              Reload page
            </button>
            <a
              href="/"
              className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] border border-border-soft bg-surface px-4 text-sm font-medium text-dark-text transition-colors hover:bg-canvas"
            >
              Return home
            </a>
          </div>
        </section>
      </main>
    );
  }
}
