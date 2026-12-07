import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type StateListener = () => void;

const listeners = new Set<StateListener>();
let needRefreshState = false;
let offlineReadyState = false;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
let appInstalledState = false;
let initialized = false;

function notify(): void {
  listeners.forEach((fn) => fn());
}

export function isNativeCapacitorRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.() || window.location.protocol === 'capacitor:');
}

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    isNativeCapacitorRuntime() ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function initPWA(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  appInstalledState = isStandalonePWA();

  // Capture browser install prompt immediately so it is never missed behind splash/menu timing
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredInstallPrompt = e as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    appInstalledState = true;
    deferredInstallPrompt = null;
    notify();
  });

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

export function getInstallSnapshot(): {
  canPromptNative: boolean;
  isInstalled: boolean;
} {
  return {
    canPromptNative: !!deferredInstallPrompt,
    isInstalled: appInstalledState || isStandalonePWA(),
  };
}

export async function triggerNativePWAInstall(): Promise<boolean> {
  if (!deferredInstallPrompt) return false;
  const promptEvent = deferredInstallPrompt;
  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      appInstalledState = true;
      deferredInstallPrompt = null;
      notify();
      return true;
    }
  } catch {
    // Prompt may only be consumed once if browser already used it
    deferredInstallPrompt = null;
    notify();
  }
  return false;
}

export function subscribePWAState(listener: StateListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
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
