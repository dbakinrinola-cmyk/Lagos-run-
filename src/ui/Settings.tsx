import React from 'react';
import { Monitor, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { GraphicsQuality } from '../game/GameState';
import { SaveData } from '../game/SaveManager';
import { lagosGame } from '../main';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsProps {
  save: SaveData;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsProps> = ({ save, onClose }) => {
  const s = save.settings;
  const [confirmReset, setConfirmReset] = React.useState(false);

  const updateSetting = <K extends keyof SaveData['settings']>(
    key: K,
    value: SaveData['settings'][K],
  ) => {
    lagosGame.saveManager.update((d) => {
      d.settings[key] = value;
    });
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Settings</h2>
          <button
            onClick={() => {
              lagosGame.audio.playClick();
              onClose();
            }}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audio Controls */}
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-100">Lagos Afrobeat Music</span>
              <button
                onClick={() => {
                  lagosGame.audio.playClick();
                  updateSetting('musicEnabled', !s.musicEnabled);
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  s.musicEnabled ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {s.musicEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{s.musicEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.musicVolume}
              onChange={(e) => updateSetting('musicVolume', parseFloat(e.target.value))}
              aria-label="Music volume"
              className="w-full mt-3 accent-teal-500"
            />
          </div>

          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-100">Sound Effects</span>
              <button
                onClick={() => {
                  updateSetting('sfxEnabled', !s.sfxEnabled);
                }}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  s.sfxEnabled ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {s.sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{s.sfxEnabled ? 'On' : 'Off'}</span>
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.sfxVolume}
              onChange={(e) => updateSetting('sfxVolume', parseFloat(e.target.value))}
              aria-label="SFX volume"
              className="w-full mt-3 accent-teal-500"
            />
          </div>

          {/* Graphics Quality */}
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100 mb-3">
              <Monitor className="w-4 h-4 text-amber-400" />
              <span>Graphics Quality</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    lagosGame.audio.playClick();
                    updateSetting('graphicsQuality', q);
                  }}
                  className={`min-h-[44px] rounded-xl text-xs font-bold capitalize transition-colors cursor-pointer ${
                    s.graphicsQuality === q
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Choose Low for older Android devices to maximize smooth 30–60 FPS performance.
            </p>
          </div>

          {/* Control Hints Toggle */}
          <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-100">In-Game Control Hints</span>
            <button
              onClick={() => updateSetting('showControlHints', !s.showControlHints)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
                s.showControlHints ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {s.showControlHints ? 'Shown' : 'Hidden'}
            </button>
          </div>

          {/* PWA Install & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <PWAInstallButton />
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 rounded-xl border border-rose-800/70 text-rose-300 hover:bg-rose-950/60 text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Progress</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    lagosGame.saveManager.resetProgress();
                    setConfirmReset(false);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
