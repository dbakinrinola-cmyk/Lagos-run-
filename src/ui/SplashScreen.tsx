import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { lagosGame } from '../main';
import { PWAInstallButton } from './PWAInstallButton';

const SPLASH_IMAGE_SRC =
  './assets/aistudio/Meta_AI_AQOTZLNzgt6JF9CObjQ-RhyS6RYQNyPskn-xgcKVt0aBfj_V8M5e_pUKMkgJPcQ1BU2yKQjwAL6eK_vV2jeLJ_wC_20261204_165105_b6604ad1.jpg';

interface SplashScreenProps {
  onDismiss: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 1050;
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setReady(true);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleEnter = React.useCallback(() => {
    if (exiting) return;
    setExiting(true);
    lagosGame.audio.unlock();
    lagosGame.audio.playClick();
    lagosGame.audio.startMusic('menu');
    window.setTimeout(() => {
      onDismiss();
    }, 280);
  }, [exiting, onDismiss]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleEnter]);

  return (
    <div
      onClick={handleEnter}
      role="dialog"
      aria-label="Lagos Run opening splash screen"
      className={`fixed inset-0 z-50 bg-slate-950 overflow-hidden flex items-center justify-center cursor-pointer transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-30"
      >
        <PWAInstallButton compact />
      </div>

      {/* Atmospheric widescreen fill behind portrait key art on desktop/landscape screens */}
      {!imgError && (
        <img
          src={SPLASH_IMAGE_SRC}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="hidden sm:block absolute inset-0 w-full h-full object-cover object-center opacity-30 blur-2xl scale-110 pointer-events-none"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/90 pointer-events-none"
      />

      {/* Primary Key Art Poster (full-bleed on portrait mobile, uncropped full-height on desktop) */}
      {!imgError ? (
        <img
          src={SPLASH_IMAGE_SRC}
          alt="Lagos Run — Danfo, Passengers, Wahala"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="relative z-10 w-full h-full object-cover sm:object-contain object-center drop-shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
        />
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-12">
          <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-amber-400">
            LAGOS RUN
          </h1>
          <p className="mt-2 text-sm font-semibold tracking-widest text-emerald-300">
            DANFO · PASSENGERS · WAHALA
          </p>
        </div>
      )}

      {/* Bottom Scrim & Entry CTA */}
      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent px-5 pt-12 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-8 flex flex-col items-center">
        <div className="w-full max-w-xs flex flex-col items-center gap-3">
          {!ready ? (
            <div className="w-full">
              <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-1.5">
                <span>Loading Lagos Streets</span>
                <span className="font-mono-num text-amber-300">{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800/90 overflow-hidden border border-slate-700/70">
                <div
                  className="h-full bg-amber-400 transition-[width] duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEnter();
              }}
              className="min-h-[52px] px-8 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 shadow-2xl transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>TAP TO ENTER</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
