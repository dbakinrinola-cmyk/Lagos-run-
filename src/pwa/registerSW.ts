import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

type StateListener = () => void;

const listeners = new Set<StateListener>();
let needRefreshState = false;
let offlineReadyState = false;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let initialized = false;

function notify(): void {
  listeners.forEach((fn) => fn());
}

export function isNativeCapacitorRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
}

export function initPWA(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // Never keep a browser Service Worker active inside Capacitor Android/iOS native WebView
  if (isNativeCapacitorRuntime()) {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => void r.unregister()))
        .catch(() => {});
    }
    return;
  }

  if (!('serviceWorker' in navigator)) return;

  if (import.meta.env.DEV) {
    navigator.serviceWorker
      .register('./dev-sw.js?dev-sw', { scope: './', type: 'module' })
      .catch(() => {
        navigator.serviceWorker.register('./dev-sw.js?dev-sw', { scope: './' }).catch(() => {});
      });
    return;
  }

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      needRefreshState = true;
      notify();
    },
    onOfflineReady() {
      offlineReadyState = true;
      notify();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Poll gently for updated game builds every 30 minutes when online
      window.setInterval(() => {
        if (navigator.onLine) {
          registration.update().catch(() => {});
        }
      }, 30 * 60 * 1000);
    },
  });
}

export function applyPWAUpdate(): void {
  needRefreshState = false;
  notify();
  if (updateSWFn) {
    void updateSWFn(true);
  } else {
    window.location.reload();
  }
}

export function dismissPWAUpdate(): void {
  needRefreshState = false;
  notify();
}

export function usePWAUpdate(): { needRefresh: boolean; offlineReady: boolean } {
  const [state, setState] = useState({
    needRefresh: needRefreshState,
    offlineReady: offlineReadyState,
  });

  useEffect(() => {
    const sync = () => {
      setState({
        needRefresh: needRefreshState,
        offlineReady: offlineReadyState,
      });
    };
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  return state;
}
