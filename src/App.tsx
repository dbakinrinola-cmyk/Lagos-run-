import { useEffect, useRef, useState } from 'react';
import { GamePhase, HUDSnapshot, INITIAL_HUD_SNAPSHOT } from './game/GameState';
import { SaveData } from './game/SaveManager';
import { lagosGame } from './main';
import { GameHUD } from './ui/GameHUD';
import { GameOver } from './ui/GameOver';
import { MainMenu } from './ui/MainMenu';
import { OfflineBanner, PWAUpdateBanner } from './ui/PWAStatusBanners';
import { SplashScreen } from './ui/SplashScreen';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<HUDSnapshot>(INITIAL_HUD_SNAPSHOT);
  const [save, setSave] = useState<SaveData>(() => ({ ...lagosGame.saveManager.getData() }));
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;

    lagosGame.mount(el);
    const unsubHud = lagosGame.subscribeHUD((snap) => setHud(snap));
    const unsubSave = lagosGame.saveManager.subscribe(() => {
      setSave({ ...lagosGame.saveManager.getData() });
    });

    return () => {
      unsubHud();
      unsubSave();
      lagosGame.unmount();
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* UI Layer */}
      {!showSplash && hud.phase === GamePhase.MENU && <MainMenu save={save} />}
      {(hud.phase === GamePhase.PLAYING || hud.phase === GamePhase.PAUSED) && (
        <GameHUD hud={hud} showControlHints={save.settings.showControlHints} />
      )}
      {hud.phase === GamePhase.GAME_OVER && <GameOver hud={hud} />}

      {showSplash && <SplashScreen onDismiss={() => setShowSplash(false)} />}

      <OfflineBanner />
      <PWAUpdateBanner />
    </div>
  );
}
