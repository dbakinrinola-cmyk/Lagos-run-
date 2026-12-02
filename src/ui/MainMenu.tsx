import React, { useState } from 'react';
import {
  Coins,
  Gift,
  MapPin,
  Play,
  Settings,
  ShoppingBag,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DISTRICTS } from '../game/GameState';
import { SaveData } from '../game/SaveManager';
import { lagosGame } from '../main';
import { CharacterShop } from './CharacterShop';
import { MissionsModal } from './MissionsModal';
import { PWAInstallButton } from './PWAInstallButton';
import { RewardsLeaderboardModal } from './RewardsLeaderboardModal';
import { SettingsModal } from './Settings';

interface MainMenuProps {
  save: SaveData;
}

export const MainMenu: React.FC<MainMenuProps> = ({ save }) => {
  const [modal, setModal] = useState<'none' | 'shop' | 'missions' | 'rewards' | 'leaderboard' | 'settings' | 'districts'>('none');

  const charSpec = lagosGame.characters.getSelected();
  const startDistrict = DISTRICTS.find((d) => d.id === save.selectedStartDistrict) || DISTRICTS[0];
  const multiplier = lagosGame.saveManager.getMultiplier();
  const nextXp = lagosGame.saveManager.getXpForNextLevel();
  const unclaimedMissions = save.missions.filter((m) => m.completed && !m.claimed).length;
  const dailyReady = lagosGame.saveManager.canClaimDailyReward();

  const toggleMusic = () => {
    lagosGame.audio.unlock();
    lagosGame.audio.playClick();
    lagosGame.saveManager.update((d) => {
      d.settings.musicEnabled = !d.settings.musicEnabled;
    });
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-6">
      {/* Top Bar: Brand, Player Level & Coins, Quick Audio + Settings */}
      {modal !== 'shop' && (
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-3">
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl px-4 py-2.5 shadow-xl">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap">
              LAGOS <span className="text-amber-400">RUN</span>
            </h1>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num text-xs sm:text-sm font-semibold text-teal-300 whitespace-nowrap">
              Lvl {save.level} ({multiplier}x)
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="w-28 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-teal-400"
                style={{ width: `${Math.min(100, Math.round((save.xp / nextXp) * 100))}%` }}
              />
            </div>
            <span className="font-mono-num text-[11px] text-slate-400">
              Best {save.highScore.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-slate-950/90 border border-slate-800 rounded-2xl px-3.5 py-2.5 flex items-center gap-2 shadow-xl">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-base font-bold text-amber-300">
              {save.coins.toLocaleString()}
            </span>
          </div>

          <PWAInstallButton />

          <button
            onClick={toggleMusic}
            aria-label={save.settings.musicEnabled ? 'Mute music' : 'Enable music'}
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-slate-950/90 hover:bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-200 shadow-xl cursor-pointer"
          >
            {save.settings.musicEnabled ? <Volume2 className="w-5 h-5 text-teal-400" /> : <VolumeX className="w-5 h-5 text-slate-500" />}
          </button>

          <button
            onClick={() => {
              lagosGame.audio.playClick();
              setModal('settings');
            }}
            aria-label="Open settings"
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-slate-950/90 hover:bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-200 shadow-xl cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>
      )}

      {/* Center remains open so the 3D Lagos street & idling runner character are unobstructed */}

      {/* Bottom Dock: Runner Summary + Play CTA + Navigation */}
      {modal !== 'shop' && (
      <footer className="pointer-events-auto w-full max-w-3xl mx-auto">
        <div className="bg-slate-950/92 border border-slate-800 rounded-3xl p-3.5 sm:p-4 shadow-2xl">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Active Runner & Starting District Info */}
            <div className="flex items-center justify-between sm:justify-start gap-4 px-1">
              <div>
                <div className="text-xs text-slate-400">
                  Runner · {charSpec.specialName}
                </div>
                <div className="font-display text-base sm:text-lg font-bold text-white">
                  {charSpec.name}
                </div>
              </div>

              <button
                onClick={() => {
                  lagosGame.audio.playClick();
                  setModal('districts');
                }}
                className="text-left rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 px-3 py-2 min-h-[44px] flex items-center gap-2 transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
                <div>
                  <div className="text-[11px] text-slate-400 leading-none">Start District</div>
                  <div className="text-xs font-bold text-white mt-0.5 whitespace-nowrap">
                    {startDistrict.name}
                  </div>
                </div>
              </button>
            </div>

            {/* Primary Play CTA */}
            <button
              onClick={() => {
                lagosGame.audio.playClick();
                lagosGame.startRun(startDistrict.id);
              }}
              className="min-h-[54px] px-8 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-display font-bold text-lg flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>PLAY LAGOS RUN</span>
            </button>
          </div>

          {/* Secondary Action Dock */}
          <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-5 gap-1.5 sm:gap-2">
            <button
              onClick={() => {
                lagosGame.audio.playClick();
                setModal('shop');
              }}
              className="min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-teal-400" />
              <span>Runners</span>
            </button>

            <button
              onClick={() => {
                lagosGame.audio.playClick();
                setModal('missions');
              }}
              className="min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 cursor-pointer"
            >
              <Target className="w-4 h-4 text-emerald-400" />
              <span>Missions{unclaimedMissions > 0 ? ` (${unclaimedMissions})` : ''}</span>
            </button>

            <button
              onClick={() => {
                lagosGame.audio.playClick();
                setModal('shop');
              }}
              className="min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span>Shop</span>
            </button>

            <button
              onClick={() => {
                lagosGame.audio.playClick();
                setModal('rewards');
              }}
              className="min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 cursor-pointer"
            >
              <Gift className="w-4 h-4 text-rose-400" />
              <span>{dailyReady ? 'Gift!' : 'Rewards'}</span>
            </button>

            <button
              onClick={() => {
                lagosGame.audio.playClick();
                setModal('leaderboard');
              }}
              className="min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Ranks</span>
            </button>
          </div>
        </div>
      </footer>
      )}

      {/* Modals */}
      {modal === 'shop' && <CharacterShop save={save} onClose={() => setModal('none')} />}
      {modal === 'missions' && <MissionsModal save={save} onClose={() => setModal('none')} />}
      {(modal === 'rewards' || modal === 'leaderboard' || modal === 'districts') && (
        <RewardsLeaderboardModal
          save={save}
          initialTab={modal}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'settings' && <SettingsModal save={save} onClose={() => setModal('none')} />}
    </div>
  );
};
