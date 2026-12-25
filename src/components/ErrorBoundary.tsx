import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  compact?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message = error instanceof Error ? error.message : 'Netikėta klaida';
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown) {
    console.error('ErrorBoundary pagavo klaidą:', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className={
          this.props.compact
            ? 'my-8 mx-auto max-w-md card p-6 text-center space-y-3'
            : 'min-h-screen flex items-center justify-center p-4'
        }
        style={
          this.props.compact
            ? undefined
            : { backgroundColor: 'var(--bg)', color: 'var(--text)' }
        }
      >
        <div className={this.props.compact ? 'space-y-3' : 'max-w-md w-full card p-6 text-center space-y-4'}>
          <h2 className="text-lg font-bold">Įvyko laikina klaida</h2>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            Tavo duomenys yra saugūs. Jei ką tik atsinaujino programėlė arba dingo ryšys, perkrauk puslapį.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {this.props.compact && (
              <button type="button" onClick={this.handleRetry} className="btn-ghost text-xs">
                Bandyti dar kartą
              </button>
            )}
            <button type="button" onClick={this.handleReload} className="btn-primary text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
              Perkrauti programėlę
            </button>
          </div>
        </div>
      </div>
    );
  }
}
