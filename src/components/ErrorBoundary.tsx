import { Component, type ErrorInfo, type ReactNode } from 'react';
import { resetSavedGameData } from '../store/gameStore';

type BoundaryScope = 'app' | 'screen';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** `app` protects the whole shell, `screen` only the lobby / table it wraps. */
  scope?: BoundaryScope;
  /** Changing this key clears a caught error (e.g. when the screen changes). */
  resetKey?: string | number;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * The club never shows a black screen: any render exception is caught and the
 * player gets a readable card with a way back into the lobby.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    if (typeof console !== 'undefined') {
      console.error('[Poker Night Lounge] render failed', error, info.componentStack);
    }
  }

  override componentDidUpdate(previous: ErrorBoundaryProps): void {
    if (this.state.error !== null && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private handleRetry = (): void => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  private handleReload = (): void => {
    resetSavedGameData();
    if (typeof window !== 'undefined') window.location.reload();
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (error === null) return this.props.children;

    const scope = this.props.scope ?? 'app';

    return (
      <div className={`crash crash--${scope}`} role="alert">
        <div className="crash__panel">
          <span className="crash__mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" className="crash__mark-svg">
              <path
                d="M32 9c-4.6 6.2-14 10.4-14 18.4a8.2 8.2 0 0 0 12.8 6.6c-.6 4.6-2.6 8-5.4 10.4h13.2c-2.8-2.4-4.8-5.8-5.4-10.4A8.2 8.2 0 0 0 46 27.4C46 19.4 36.6 15.2 32 9z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeOpacity="0.32" />
            </svg>
          </span>
          <h1 className="crash__title">Poker Night Lounge</h1>
          <p className="crash__text">
            Партия прервалась из-за ошибки интерфейса. Клуб уже готов продолжить.
          </p>
          <p className="crash__text crash__text--muted">The table hit an interface error.</p>
          <code className="crash__code">{error.message || String(error)}</code>
          <div className="crash__actions">
            <button type="button" className="btn btn--gold btn--small" onClick={this.handleRetry}>
              Вернуться в лобби
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={this.handleReload}>
              Сбросить сохранение
            </button>
          </div>
        </div>
      </div>
    );
  }
}
