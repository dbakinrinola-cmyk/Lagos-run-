import { useEffect, useState } from 'react';
import {
  getInstallSnapshot,
  subscribePWAState,
  triggerNativePWAInstall,
} from '../pwa/registerSW';

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState(() => getInstallSnapshot());
  const [deviceInfo] = useState(() => {
    if (typeof window === 'undefined') {
      return { isIOS: false, isAndroid: false, isInIframe: false };
    }
    const ua = window.navigator.userAgent.toLowerCase();
    const isIOS =
      /iphone|ipad|ipod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    const isAndroid = /android/.test(ua);
    let isInIframe = false;
    try {
      isInIframe = window.self !== window.top;
    } catch {
      isInIframe = true;
    }
    return { isIOS, isAndroid, isInIframe };
  });

  useEffect(() => {
    setSnapshot(getInstallSnapshot());
    return subscribePWAState(() => {
      setSnapshot(getInstallSnapshot());
    });
  }, []);

  return {
    isInstallable: snapshot.canPromptNative,
    isInstalled: snapshot.isInstalled,
    isIOS: deviceInfo.isIOS,
    isAndroid: deviceInfo.isAndroid,
    isInIframe: deviceInfo.isInIframe,
    install: triggerNativePWAInstall,
  };
}

export function useOnlineStatus(): boolean {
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

  return isOnline;
}
