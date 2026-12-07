import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { classifyFirebaseError } from '../firebase';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: ErrorBoundaryProps;
  declare state: ErrorBoundaryState;
  declare setState: (state: Partial<ErrorBoundaryState>) => void;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const classified = classifyFirebaseError(error);
    return {
      hasError: true,
      errorMessage: classified.message,
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('TechFlow ErrorBoundary captured error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-base font-bold text-white">
                Ocorreu uma falha de sincronização ou execução
              </h2>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{this.state.errorMessage}</p>
            <p className="text-[11px] text-slate-400">
              Seus dados locais no navegador não foram apagados. Você pode recarregar a interface com segurança.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Restaurar Interface</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
