import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, Home, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(_error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    // In production, send to monitoring service if configured
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, showDetails: false });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, showDetails: false });
    window.location.href = '/dashboard';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="min-h-[60vh] flex items-center justify-center p-6 text-center"
        >
          <div className="max-w-md w-full p-8 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(30,41,35,0.08)] dark:border-[rgba(255,255,255,0.08)] shadow-sm space-y-6">
            {/* Mindful calming icon */}
            <div className="w-16 h-16 rounded-2xl bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center mx-auto transition-transform">
              <Sparkles size={28} />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
                {this.props.fallbackTitle || 'Take a deep breath'}
              </h2>
              <p className="text-sm text-[#586860] dark:text-[#94A39A] leading-relaxed">
                {this.props.fallbackMessage ||
                  "Something unexpected happened while rendering this part of your session. Your account and personal data remain completely safe."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={this.handleReset}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#244836] text-white text-sm font-medium transition-colors shadow-xs"
              >
                <RefreshCw size={15} />
                Try Again
              </button>
              <button
                onClick={this.handleGoHome}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[rgba(30,41,35,0.12)] dark:border-[rgba(255,255,255,0.12)] hover:bg-[#F4F2EC] dark:hover:bg-[#222B27] text-[#1C2420] dark:text-[#EDEDE8] text-sm font-medium transition-colors"
              >
                <Home size={15} />
                Return to Sanctuary
              </button>
            </div>

            {/* Developer technical details accordion */}
            {this.state.error && (
              <div className="pt-4 border-t border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] text-left">
                <button
                  type="button"
                  onClick={() => this.setState((s) => ({ showDetails: !s.showDetails }))}
                  className="flex items-center justify-between w-full text-xs text-[#8E9E96] hover:text-[#586860] dark:hover:text-[#EDEDE8] transition-colors"
                >
                  <span>Technical details</span>
                  {this.state.showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {this.state.showDetails && (
                  <pre className="mt-2 p-3 rounded-lg bg-[#F4F2EC] dark:bg-[#111614] text-[11px] font-mono text-[#586860] dark:text-[#94A39A] overflow-x-auto whitespace-pre-wrap max-h-40">
                    {this.state.error.toString()}
                    {this.state.errorInfo?.componentStack}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
