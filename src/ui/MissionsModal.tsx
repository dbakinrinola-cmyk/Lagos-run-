import React, { useState } from 'react';
import { Award, CheckCircle2, Coins, Target, X } from 'lucide-react';
import { SaveData } from '../game/SaveManager';
import { lagosGame } from '../main';

interface MissionsModalProps {
  save: SaveData;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({ save, onClose }) => {
  const [tab, setTab] = useState<'missions' | 'achievements'>('missions');

  const claim = (id: string) => {
    const res = lagosGame.missions.claimMission(id);
    if (res) {
      lagosGame.audio.playPowerUp();
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[88vh] rounded-3xl bg-slate-900 border border-slate-700 flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl font-bold text-white">Missions &amp; Badges</h2>
          </div>
          <button
            onClick={() => {
              lagosGame.audio.playClick();
              onClose();
            }}
            aria-label="Close missions"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab Controls */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('missions')}
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'missions' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Missions &amp; Challenges
            </button>
            <button
              onClick={() => setTab('achievements')}
              className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'achievements' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Achievements ({save.achievements.filter((a) => a.unlocked).length}/{save.achievements.length})
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-3">
          {tab === 'missions' ? (
            save.missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              const scopeLabel =
                m.scope === 'daily' ? 'Daily Challenge' : m.scope === 'weekly' ? 'Weekly Mission' : 'Street Mission';

              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Target className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span>{scopeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-amber-300">+{m.rewardCoins} coins</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-emerald-300">+{m.rewardXp} XP</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-white mt-1">{m.title}</h3>
                    <p className="text-xs text-slate-400">{m.description}</p>

                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full transition-all ${m.completed ? 'bg-emerald-500' : 'bg-amber-400'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-xs text-slate-300">
                        {m.progress}/{m.target}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {m.claimed ? (
                      <div className="min-h-[42px] px-4 rounded-xl bg-slate-900 border border-slate-800 text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Claimed</span>
                      </div>
                    ) : m.completed ? (
                      <button
                        onClick={() => claim(m.id)}
                        className="min-h-[44px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Coins className="w-4 h-4" />
                        <span>Claim</span>
                      </button>
                    ) : (
                      <div className="min-h-[42px] px-4 rounded-xl bg-slate-900 text-slate-500 text-xs font-semibold flex items-center">
                        In Progress
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {save.achievements.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-2xl border p-4 ${
                    a.unlocked
                      ? 'bg-slate-950 border-emerald-700/60'
                      : 'bg-slate-950/60 border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        a.unlocked ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-white">{a.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{a.description}</p>
                      <p className="text-[11px] text-emerald-400 mt-1.5 font-medium">
                        {a.unlocked ? `Unlocked · ${a.unlockedAt || 'Completed'}` : 'Locked'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
