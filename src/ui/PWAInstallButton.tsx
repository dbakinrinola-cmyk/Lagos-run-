import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { applyPWAUpdate, dismissPWAUpdate, usePWAUpdate } from '../pwa/registerSW';
import { useOnlineStatus, usePWAInstall } from './usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Hide only when already launched as an installed standalone PWA / native APK
  if (isInstalled) return null;

  const handleInstallClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const appUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        aria-label="Install Lagos Run app on phone"
        className={`flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 active:scale-[0.98] text-white font-semibold shadow-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'min-h-[44px] px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>

      {showGuide &&
        createPortal(
          <div
            onClick={(e) => {
              e.stopPropagation();
              setShowGuide(false);
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-5 sm:p-6 text-slate-100 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-600/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-white leading-tight">
                      Install Lagos Run
                    </h3>
                    <p className="text-xs text-slate-400">Play offline from your home screen</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install guide"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isInIframe && (
                <div className="mb-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 p-3.5 text-xs text-amber-100 space-y-2.5">
                  <p className="leading-relaxed">
                    You are viewing inside an embedded frame. Open Lagos Run directly in your phone browser (Chrome on Android or Safari on iPhone) to install the app icon.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={appUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in Browser</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Link Copied' : 'Copy App Link'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {!isIOS && (
                  <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-2">
                      Android (Chrome / Edge / Samsung)
                    </div>
                    <ol className="text-sm text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
                      <li>
                        Tap the browser menu button (<strong>⋮</strong> or <strong>≡</strong>) at the corner.
                      </li>
                      <li>
                        Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                      </li>
                      <li>
                        Confirm <strong>Install</strong> to launch Lagos Run fullscreen offline.
                      </li>
                    </ol>
                  </div>
                )}

                {(!isAndroid || isIOS) && (
                  <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1.5">
                      <Share className="w-3.5 h-3.5" />
                      <span>iPhone / iPad (Safari)</span>
                    </div>
                    <ol className="text-sm text-slate-200 space-y-1.5 list-decimal list-inside leading-relaxed">
                      <li>
                        Open this page in <strong>Safari</strong> and tap the <strong>Share</strong> icon.
                      </li>
                      <li>
                        Scroll down and tap <strong>Add to Home Screen</strong>.
                      </li>
                      <li>
                        Tap <strong>Add</strong> at the top right to install Lagos Run.
                      </li>
                    </ol>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full min-h-[46px] rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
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
