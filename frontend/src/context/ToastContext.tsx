import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  toasts: Toast[];
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info', duration: number = 4500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newToast: Toast = { id, message, type, duration };

    setToasts((prev) => [...prev.slice(-3), newToast]); // Keep max 4 toasts visible

    if (duration > 0) {
      setTimeout(() => {
        dismissToast(id);
      }, duration);
    }
  }, [dismissToast]);

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const config = {
            success: {
              icon: CheckCircle2,
              bg: 'bg-white/95 dark:bg-[#18201D]/95 border-[#2E5A44]/30 dark:border-[#528D6D]/40 text-[#2E5A44] dark:text-[#528D6D]',
              iconColor: 'text-[#2E5A44] dark:text-[#528D6D]',
            },
            error: {
              icon: XCircle,
              bg: 'bg-white/95 dark:bg-[#18201D]/95 border-[#B35638]/30 dark:border-[#B35638]/40 text-[#B35638] dark:text-[#E27D60]',
              iconColor: 'text-[#B35638] dark:text-[#E27D60]',
            },
            warning: {
              icon: AlertCircle,
              bg: 'bg-white/95 dark:bg-[#18201D]/95 border-amber-500/30 text-amber-800 dark:text-amber-300',
              iconColor: 'text-amber-600 dark:text-amber-400',
            },
            info: {
              icon: Info,
              bg: 'bg-white/95 dark:bg-[#18201D]/95 border-[rgba(30,41,35,0.1)] dark:border-[rgba(255,255,255,0.1)] text-[#1C2420] dark:text-[#EDEDE8]',
              iconColor: 'text-[#586860] dark:text-[#94A39A]',
            },
          }[toast.type];

          const Icon = config.icon;

          return (
            <div
              key={toast.id}
              role="alert"
              aria-live="polite"
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2 ${config.bg}`}
            >
              <Icon size={18} className={`flex-shrink-0 mt-0.5 ${config.iconColor}`} />
              <p className="flex-1 text-xs sm:text-sm font-medium leading-relaxed text-[#1C2420] dark:text-[#EDEDE8]">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#8E9E96] hover:text-[#1C2420] dark:hover:text-[#EDEDE8] p-0.5 rounded transition-colors"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

// Global helper so services like ApiClient can trigger toasts without React hooks
let globalToastDispatcher: ((msg: string, type?: ToastType) => void) | null = null;
export const registerGlobalToast = (fn: (msg: string, type?: ToastType) => void) => {
  globalToastDispatcher = fn;
};
export const dispatchGlobalToast = (msg: string, type: ToastType = 'info') => {
  if (globalToastDispatcher) globalToastDispatcher(msg, type);
};
