import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from './ui/button';
import { AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error boundary caught an error:', error, errorInfo);
    // Registrar el error para poder revisarlo desde el panel (sin datos personales)
    try {
      void (supabase.from as any)('client_errors').insert({
        message: String(error?.message || error).slice(0, 500),
        stack: `${String(error?.stack || '').slice(0, 2500)}\n---\n${String(errorInfo?.componentStack || '').slice(0, 1500)}`,
        url: window.location.pathname + window.location.search,
        user_agent: navigator.userAgent.slice(0, 300),
      });
    } catch { /* nunca romper por registrar */ }
    // Versión nueva publicada mientras la pestaña estaba abierta → recargar una vez
    if (/dynamically imported module|Importing a module script failed|Loading chunk/i.test(String(error?.message))) {
      const key = "thuis3d:chunk-reload";
      if (Date.now() - Number(sessionStorage.getItem(key) || 0) > 30_000) {
        sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    // Recarga saltándose la caché (por si el navegador guardaba una versión antigua)
    const url = new URL(window.location.href);
    url.searchParams.set('_v', String(Date.now()));
    window.location.replace(url.toString());
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Algo salió mal</h1>
            <p className="text-muted-foreground mb-6">
              La página encontró un error. Por favor, recarga la página para continuar.
            </p>
            <p className="text-xs text-muted-foreground/70 mb-6 break-words">
              {String(this.state.error?.message || '').slice(0, 160)}
            </p>
            <Button onClick={this.handleReload}>
              Recargar página
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
