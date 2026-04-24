import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || '' };
  }

  componentDidCatch(error, info) {
    // Ignore external noise (posthog, google translate, etc.)
    const msg = (error?.message || '').toLowerCase();
    if (msg.includes('posthog') || msg.includes('translate')) {
      // eslint-disable-next-line no-console
      console.warn('[ErrorBoundary] Ignoring external error:', error?.message);
      return;
    }
    // eslint-disable-next-line no-console
    console.error('[ErrorBoundary] Captured error:', error, info);
  }

  handleReload = () => {
    try {
      sessionStorage.clear();
      localStorage.clear();
    } catch (_) {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          data-testid="error-boundary-fallback"
          className="min-h-[100dvh] w-full flex items-center justify-center bg-[#0B0F14] p-6"
        >
          <div className="max-w-md w-full glass-card rounded-xl p-6 md:p-8 text-center border border-white/10">
            <div className="w-16 h-16 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-red-400 text-2xl">!</span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white mb-2 font-poppins">
              Algo deu errado
            </h2>
            <p className="text-gray-400 text-sm mb-6">
              Ocorreu um erro inesperado. Recarregue a página para continuar.
            </p>
            <button
              data-testid="error-boundary-reload-button"
              onClick={this.handleReload}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-all"
            >
              Recarregar Página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
