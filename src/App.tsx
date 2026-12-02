import { useEffect, useRef, useState } from 'react';
import { GamePhase, HUDSnapshot, INITIAL_HUD_SNAPSHOT } from './game/GameState';
import { SaveData } from './game/SaveManager';
import { lagosGame } from './main';
import { GameHUD } from './ui/GameHUD';
import { GameOver } from './ui/GameOver';
import { MainMenu } from './ui/MainMenu';
import { OfflineBanner } from './ui/PWAInstallButton';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<HUDSnapshot>(INITIAL_HUD_SNAPSHOT);
  const [save, setSave] = useState<SaveData>(() => ({ ...lagosGame.saveManager.getData() }));

  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;

    lagosGame.mount(el);
    const unsubHud = lagosGame.subscribeHUD((snap) => setHud(snap));
    const unsubSave = lagosGame.saveManager.subscribe(() => {
      setSave({ ...lagosGame.saveManager.getData() });
    });

    const unlockOnce = () => {
      lagosGame.audio.unlock();
      if (lagosGame.getPhase() === GamePhase.MENU) {
        lagosGame.audio.startMusic('menu');
      }
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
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
      {hud.phase === GamePhase.MENU && <MainMenu save={save} />}
      {(hud.phase === GamePhase.PLAYING || hud.phase === GamePhase.PAUSED) && (
        <GameHUD hud={hud} showControlHints={save.settings.showControlHints} />
      )}
      {hud.phase === GamePhase.GAME_OVER && <GameOver hud={hud} />}

      <OfflineBanner />
    </div>
  );
}
