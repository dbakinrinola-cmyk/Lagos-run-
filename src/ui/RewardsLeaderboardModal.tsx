import React, { useState } from 'react';
import { Calendar, Coins, MapPin, Trophy, X } from 'lucide-react';
import { CHARACTERS, DISTRICTS } from '../game/GameState';
import { SaveData } from '../game/SaveManager';
import { lagosGame } from '../main';

interface RewardsLeaderboardModalProps {
  save: SaveData;
  initialTab: 'rewards' | 'leaderboard' | 'districts';
  onClose: () => void;
}

const DAILY_COIN_REWARDS = [100, 150, 220, 300, 400, 550, 1000];

export const RewardsLeaderboardModal: React.FC<RewardsLeaderboardModalProps> = ({
  save,
  initialTab,
  onClose,
}) => {
  const [tab, setTab] = useState<'rewards' | 'leaderboard' | 'districts'>(initialTab);
  const canClaim = lagosGame.saveManager.canClaimDailyReward();
  const currentStreak = save.dailyRewardStreak;

  const handleClaimDaily = () => {
    const res = lagosGame.saveManager.claimDailyReward();
    if (res) {
      lagosGame.audio.playPowerUp();
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[88vh] rounded-3xl bg-slate-900 border border-slate-700 flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h2 className="font-display text-2xl font-bold text-white">Lagos Hub</h2>
          <button
            onClick={() => {
              lagosGame.audio.playClick();
              onClose();
            }}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              onClick={() => setTab('rewards')}
              className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'rewards' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Daily Rewards
            </button>
            <button
              onClick={() => setTab('leaderboard')}
              className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'leaderboard' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Leaderboard
            </button>
            <button
              onClick={() => setTab('districts')}
              className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'districts' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Districts ({save.unlockedDistricts.length}/{DISTRICTS.length})
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto">
          {tab === 'rewards' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-400" />
                    <span>7-Day Street Bonus</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Come back daily to build your streak and earn bonus coins.
                  </p>
                </div>
                <button
                  onClick={handleClaimDaily}
                  disabled={!canClaim}
                  className={`min-h-[44px] px-5 rounded-xl font-display text-sm font-bold transition-colors ${
                    canClaim
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {canClaim ? 'Claim Today' : 'Claimed Today'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {DAILY_COIN_REWARDS.map((amt, i) => {
                  const dayNum = i + 1;
                  const claimed = dayNum <= currentStreak;
                  const isNext = canClaim && dayNum === (currentStreak % 7) + 1;
                  return (
                    <div
                      key={dayNum}
                      className={`rounded-2xl border p-3.5 text-center ${
                        isNext
                          ? 'bg-amber-500/15 border-amber-400'
                          : claimed
                            ? 'bg-emerald-950/50 border-emerald-700/60'
                            : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="text-xs text-slate-400">Day {dayNum}</div>
                      <Coins className="w-5 h-5 text-amber-400 mx-auto my-2" />
                      <div className="font-mono-num text-base font-bold text-white">+{amt}</div>
                      <div className="text-[11px] mt-1 text-slate-400">
                        {claimed ? 'Claimed' : isNext ? 'Ready' : 'Upcoming'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'leaderboard' && (
            <div className="space-y-2.5">
              {save.leaderboard.length === 0 ? (
                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-8 text-center">
                  <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-white">No Runs Recorded Yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Hit the streets of Lagos to set your first high score!
                  </p>
                </div>
              ) : (
                save.leaderboard.map((entry, idx) => {
                  const charName = CHARACTERS.find((c) => c.id === entry.characterId)?.name || 'Tunde';
                  return (
                    <div
                      key={entry.id}
                      className="rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-num text-base font-bold text-amber-400 w-6">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {charName} · {entry.districtName}
                          </div>
                          <div className="text-xs text-slate-400">
                            {entry.distance}m · {entry.coins} coins · {entry.date}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-lg font-bold text-teal-300 shrink-0">
                        {entry.score.toLocaleString()}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'districts' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DISTRICTS.map((d, idx) => {
                const unlocked = save.unlockedDistricts.includes(d.id);
                const selected = save.selectedStartDistrict === d.id;
                return (
                  <button
                    key={d.id}
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      lagosGame.audio.playClick();
                      lagosGame.saveManager.update((draft) => {
                        draft.selectedStartDistrict = d.id;
                      });
                    }}
                    className={`text-left rounded-2xl border p-3.5 transition-colors ${
                      selected
                        ? 'bg-teal-950/60 border-teal-500 cursor-pointer'
                        : unlocked
                          ? 'bg-slate-950 border-slate-800 hover:border-slate-600 cursor-pointer'
                          : 'bg-slate-950/50 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-white">
                        {String(idx + 1).padStart(2, '0')}. {d.name}
                      </span>
                      <MapPin className={`w-4 h-4 ${unlocked ? 'text-teal-400' : 'text-slate-600'}`} />
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{d.subtitle}</p>
                    <p className="text-[11px] mt-1.5 text-amber-300 font-mono-num">
                      {selected
                        ? 'Starting District'
                        : unlocked
                          ? 'Unlocked · Tap to start here'
                          : `Unlocks at ${d.unlockDistance.toLocaleString()}m career distance`}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
