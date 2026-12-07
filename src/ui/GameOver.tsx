import React from 'react';
import { Award, Coins, Home, MapPin, RotateCcw, Trophy } from 'lucide-react';
import { HUDSnapshot } from '../game/GameState';
import { lagosGame } from '../main';

interface GameOverProps {
  hud: HUDSnapshot;
}

export const GameOver: React.FC<GameOverProps> = ({ hud }) => {
  const saveData = lagosGame.saveManager.getData();

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/82 flex items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] overflow-y-auto">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 sm:p-7 shadow-2xl my-auto">
        <div className="text-center">
          <p className="text-xs font-semibold text-amber-400 tracking-wide">
            {hud.wasNewHighScore ? 'New Personal Record' : 'Run Complete'}
          </p>
          <h2 className="font-display text-3xl font-bold text-white mt-1">
            Caught by LASTMA in {hud.districtName}
          </h2>
        </div>

        {/* Primary Score Card */}
        <div className="mt-5 rounded-2xl bg-slate-950 border border-slate-800 p-4 text-center">
          <div className="text-xs text-slate-400">Final Score</div>
          <div className="font-mono-num text-4xl font-bold text-white mt-1">
            {hud.score.toLocaleString()}
          </div>
          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Best:</span>
            <span className="font-mono-num font-semibold text-amber-300">
              {saveData.highScore.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3 text-center">
            <Coins className="w-4 h-4 text-amber-400 mx-auto" />
            <div className="font-mono-num text-lg font-bold text-white mt-1">+{hud.coins}</div>
            <div className="text-[11px] text-slate-400">Coins</div>
          </div>
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3 text-center">
            <MapPin className="w-4 h-4 text-teal-400 mx-auto" />
            <div className="font-mono-num text-lg font-bold text-white mt-1">{hud.distance}m</div>
            <div className="text-[11px] text-slate-400">Distance</div>
          </div>
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3 text-center">
            <Award className="w-4 h-4 text-emerald-400 mx-auto" />
            <div className="font-mono-num text-lg font-bold text-white mt-1">+{hud.xpEarned}</div>
            <div className="text-[11px] text-slate-400">XP</div>
          </div>
        </div>

        {/* Missions completed during run */}
        {hud.runMissionsCompleted.length > 0 && (
          <div className="mt-4 rounded-2xl bg-emerald-950/60 border border-emerald-700/50 p-3.5">
            <div className="text-xs font-bold text-emerald-300">
              Missions Completed ({hud.runMissionsCompleted.length})
            </div>
            <ul className="mt-1.5 space-y-1 text-xs text-emerald-100">
              {hud.runMissionsCompleted.map((title) => (
                <li key={title}>· {title} (Claim in Missions)</li>
              ))}
            </ul>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => {
              lagosGame.audio.playClick();
              lagosGame.returnToMenu();
            }}
            className="min-h-[48px] px-5 rounded-2xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>

          <button
            onClick={() => {
              lagosGame.audio.playClick();
              lagosGame.startRun();
            }}
            className="flex-1 min-h-[48px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Run Again</span>
          </button>
        </div>
      </div>
    </div>
  );
};
