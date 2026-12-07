import React from 'react';
import { Pause, Play, RotateCcw, Home, Zap, Coins, Shield, Magnet, Flame, ArrowUp } from 'lucide-react';
import { GamePhase, HUDSnapshot, PowerUpType } from '../game/GameState';
import { lagosGame } from '../main';

interface GameHUDProps {
  hud: HUDSnapshot;
  showControlHints: boolean;
}

const POWERUP_ICONS: Record<PowerUpType, React.ReactNode> = {
  magnet: <Magnet className="w-4 h-4 text-rose-400" />,
  jetpack: <Flame className="w-4 h-4 text-orange-400" />,
  super_jump: <ArrowUp className="w-4 h-4 text-emerald-400" />,
  speed_boost: <Zap className="w-4 h-4 text-sky-400" />,
  shield: <Shield className="w-4 h-4 text-cyan-400" />,
  double_coins: <Coins className="w-4 h-4 text-amber-400" />,
};

export const GameHUD: React.FC<GameHUDProps> = ({ hud, showControlHints }) => {
  const charSpec = lagosGame.characters.getSelected();

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-5">
      {/* Pursuer Danger Vignette */}
      {hud.pursuerDanger > 0.05 && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            boxShadow: `inset 0 0 ${Math.round(60 + hud.pursuerDanger * 70)}px rgba(239, 68, 68, ${0.22 + hud.pursuerDanger * 0.38})`,
          }}
        />
      )}

      {/* Top HUD Row */}
      <div className="relative z-10 flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Score, Distance & District */}
        <div className="bg-slate-950/85 border border-slate-800 rounded-2xl px-3 sm:px-4 py-2 sm:py-2.5 text-slate-50 shadow-lg min-w-0">
          <div className="flex items-baseline gap-2 sm:gap-3">
            <span className="font-mono-num text-xl sm:text-3xl font-bold tracking-tight text-white">
              {hud.score.toLocaleString()}
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-400">
              {hud.multiplier}x
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-300 mt-0.5">
            <span className="font-mono-num font-semibold text-teal-300 shrink-0">{hud.distance}m</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium truncate max-w-[115px] sm:max-w-none">{hud.districtName}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline font-mono-num text-slate-400">{hud.speedKmh} km/h</span>
          </div>
        </div>

        {/* Top-Right: Coins + Pause Button */}
        <div className="flex items-center gap-2 sm:gap-2.5 pointer-events-auto shrink-0">
          <div className="bg-slate-950/85 border border-slate-800 rounded-2xl px-3 sm:px-3.5 py-2 sm:py-2.5 flex items-center gap-1.5 sm:gap-2 shadow-lg">
            <Coins className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <span className="font-mono-num text-base sm:text-lg font-bold text-amber-300">
              {hud.coins.toLocaleString()}
            </span>
          </div>

          <button
            onClick={() => {
              lagosGame.audio.playClick();
              if (hud.phase === GamePhase.PLAYING) lagosGame.pauseRun();
              else if (hud.phase === GamePhase.PAUSED) lagosGame.resumeRun();
            }}
            aria-label={hud.phase === GamePhase.PAUSED ? 'Resume game' : 'Pause game'}
            className="min-w-[48px] min-h-[48px] rounded-2xl bg-slate-950/85 hover:bg-slate-900 border border-slate-800 flex items-center justify-center text-white shadow-lg transition-colors cursor-pointer"
          >
            {hud.phase === GamePhase.PAUSED ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Center Dynamic Banner (District transition / Power-up / Pursuer Warning) */}
      {hud.bannerMessage && hud.phase === GamePhase.PLAYING && (
        <div className="self-center mt-2 bg-slate-950/90 border border-amber-500/50 rounded-xl px-4 py-2 text-center shadow-xl max-w-[90vw]">
          <p className="font-display text-sm sm:text-base font-bold text-amber-300 tracking-wide">
            {hud.bannerMessage}
          </p>
        </div>
      )}

      {/* Bottom HUD Row: Active Power-ups & Special Ability Button */}
      <div className="relative z-10 flex items-end justify-between gap-3">
        <div className="flex flex-col gap-2 max-w-[210px]">
          {hud.activePowerUps.map((p) => {
            const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
            return (
              <div
                key={p.type}
                className="bg-slate-950/85 border border-slate-800 rounded-xl px-3 py-2 shadow-md"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-100">
                  <span className="flex items-center gap-1.5">
                    {POWERUP_ICONS[p.type]}
                    {p.label}
                  </span>
                  <span className="font-mono-num text-slate-300">{p.remaining.toFixed(1)}s</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-teal-400 transition-all duration-100"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}

          {showControlHints && hud.distance < 85 && (
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5 text-[11px] text-slate-300">
              Swipe or Arrow Keys to steer, jump &amp; slide · Double-tap or E for Special
            </div>
          )}
        </div>

        {/* Special Ability Trigger (thumb-friendly bottom-right) */}
        <div className="pointer-events-auto">
          <button
            onClick={() => lagosGame.triggerAction('special')}
            disabled={!hud.specialReady || hud.phase !== GamePhase.PLAYING}
            className={`min-h-[52px] px-4 py-2.5 rounded-2xl border flex items-center gap-2.5 font-display text-sm font-bold shadow-xl transition-all cursor-pointer ${
              hud.specialReady
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-950/85 text-slate-400 border-slate-800 cursor-not-allowed'
            }`}
          >
            <Zap className="w-4 h-4 shrink-0" />
            <div className="text-left">
              <div className="leading-none whitespace-nowrap">{charSpec.specialName}</div>
              <div className="text-[11px] font-mono-num opacity-80 mt-0.5">
                {hud.specialReady ? 'Ready (E / 2x Tap)' : `${Math.round(hud.specialCharge * 100)}%`}
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Pause Overlay Modal */}
      {hud.phase === GamePhase.PAUSED && (
        <div className="fixed inset-0 z-40 pointer-events-auto bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white text-center">Run Paused</h2>
            <p className="text-xs text-slate-400 text-center mt-1">
              {hud.districtName} · {hud.distance}m · {hud.coins} coins
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                onClick={() => {
                  lagosGame.audio.playClick();
                  lagosGame.resumeRun();
                }}
                className="w-full min-h-[48px] rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-5 h-5" />
                <span>Resume Run</span>
              </button>

              <button
                onClick={() => {
                  lagosGame.audio.playClick();
                  lagosGame.startRun();
                }}
                className="w-full min-h-[48px] rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Run</span>
              </button>

              <button
                onClick={() => {
                  lagosGame.audio.playClick();
                  lagosGame.returnToMenu();
                }}
                className="w-full min-h-[48px] rounded-2xl border border-slate-700 hover:bg-slate-800 text-slate-300 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
