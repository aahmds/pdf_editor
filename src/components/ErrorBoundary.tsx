import { Component, type ReactNode, type ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

const AUTOSAVE_KEY = 'pdf-editor-autosave';

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Keep this log even in prod (production strip targets console.log/debug,
    // not console.error — see vite.config drop list).
    console.error('PDF Editor crashed:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ error: null });
    window.location.reload();
  };

  private hasAutosave(): boolean {
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed?.annotations) && parsed.annotations.length > 0;
    } catch {
      return false;
    }
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="error-boundary">
        <div className="error-boundary-card">
          <h2>L'application a rencontré une erreur</h2>
          <p>Nous sommes désolés. Une erreur inattendue est survenue.</p>

          {this.hasAutosave() && (
            <p className="error-boundary-recovery">
              ✓ Vos annotations en cours ont été sauvegardées automatiquement.
              Elles seront restaurées au rechargement.
            </p>
          )}

          <details className="error-boundary-details">
            <summary>Détails techniques</summary>
            <pre>{this.state.error.message}</pre>
            {this.state.error.stack && <pre>{this.state.error.stack}</pre>}
          </details>

          <button className="error-boundary-btn" onClick={this.handleReload}>
            Recharger l'application
          </button>
        </div>
      </div>
    );
  }
}
