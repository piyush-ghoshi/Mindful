import { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';

export const NetworkStatusBanner = () => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [showRestored, setShowRestored] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowRestored(true);
      const timer = setTimeout(() => setShowRestored(false), 3500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowRestored(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline && !showRestored) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center px-4 py-2.5 transition-all duration-300"
      style={{
        background: isOnline ? 'rgba(46, 90, 68, 0.95)' : 'rgba(179, 86, 56, 0.95)',
        backdropFilter: 'blur(12px)',
        color: '#FFFFFF',
      }}
    >
      <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium tracking-wide">
        {isOnline ? (
          <>
            <Wifi size={16} className="text-emerald-200 animate-pulse flex-shrink-0" />
            <span>Connection restored. You're back online.</span>
          </>
        ) : (
          <>
            <WifiOff size={16} className="text-rose-200 animate-pulse flex-shrink-0" />
            <span>
              You appear to be offline. Check your internet connection — your current session progress is preserved locally.
            </span>
            <button
              onClick={() => window.location.reload()}
              className="ml-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-white text-xs font-semibold transition-colors"
            >
              <RefreshCw size={12} />
              Retry
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default NetworkStatusBanner;
