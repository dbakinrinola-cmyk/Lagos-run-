import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { applyPWAUpdate, dismissPWAUpdate, usePWAUpdate } from '../pwa/registerSW';

export const OfflineBanner: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode · Progress saved locally</span>
    </div>
  );
};

export const PWAUpdateBanner: React.FC = () => {
  const { needRefresh } = usePWAUpdate();
  if (!needRefresh) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-sky-400/60 bg-slate-900/95 px-3.5 py-2.5 text-xs font-semibold text-slate-100 shadow-2xl">
      <RefreshCw className="w-4 h-4 text-sky-400 shrink-0" />
      <span>New Lagos Run update ready</span>
      <button
        type="button"
        onClick={applyPWAUpdate}
        className="min-h-[32px] px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer transition-colors"
      >
        Update
      </button>
      <button
        type="button"
        onClick={dismissPWAUpdate}
        aria-label="Dismiss update notification"
        className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
