import { Component } from 'react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) this.props.onReset();
    else window.location.href = '/dashboard';
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-6">⚠️</div>
          <h1 className="text-2xl font-bold text-white mb-3">Something went wrong</h1>
          <p className="text-[var(--color-muted)] text-sm mb-6 leading-relaxed">
            An unexpected error occurred. Your progress has been saved where possible.
          </p>
          {this.state.error && (
            <details className="mb-6 text-left">
              <summary className="text-xs text-[var(--color-muted)] cursor-pointer hover:text-white transition-colors">
                Technical details
              </summary>
              <pre
                className="mt-2 p-3 rounded-lg text-xs text-red-300 overflow-auto max-h-40"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}
              >
                {this.state.error.toString()}
              </pre>
            </details>
          )}
          <button
            onClick={this.handleReset}
            className="px-6 py-3 rounded-xl text-white font-bold hover:opacity-90 transition-opacity"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
