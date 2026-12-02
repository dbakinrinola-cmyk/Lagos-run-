import React, { useEffect, useState } from 'react';
import { Check, Coins, Eye, Lock, Sparkles, X } from 'lucide-react';
import { CHARACTERS, CharacterId, CharacterSpec } from '../game/GameState';
import { SaveData } from '../game/SaveManager';
import { lagosGame } from '../main';

interface CharacterShopProps {
  save: SaveData;
  onClose: () => void;
}

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export const CharacterShop: React.FC<CharacterShopProps> = ({ save, onClose }) => {
  const [previewId, setPreviewId] = useState<CharacterId>(save.selectedCharacter);

  useEffect(() => {
    lagosGame.setMenuCameraMode('shop');
    lagosGame.setPreviewCharacter(previewId);
    return () => {
      lagosGame.setPreviewCharacter(null);
      lagosGame.setMenuCameraMode('menu');
    };
  }, []);

  const handlePreview = (id: CharacterId) => {
    lagosGame.audio.playClick();
    setPreviewId(id);
    lagosGame.setPreviewCharacter(id);
  };

  const handleAction = (e: React.MouseEvent, spec: CharacterSpec) => {
    e.stopPropagation();
    lagosGame.audio.playClick();
    setPreviewId(spec.id);
    lagosGame.setPreviewCharacter(spec.id);

    const unlocked = lagosGame.characters.isUnlocked(spec.id);
    if (unlocked) {
      lagosGame.characters.select(spec.id);
    } else {
      const bought = lagosGame.characters.purchase(spec.id);
      if (bought) {
        lagosGame.audio.playPowerUp();
      }
    }
  };

  const previewSpec = CHARACTERS.find((c) => c.id === previewId) || CHARACTERS[0];

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar leaving center 3D rotating character unobstructed */}
      <div className="pointer-events-auto flex items-center justify-between gap-3">
        <div className="bg-slate-950/90 border border-slate-800 rounded-2xl px-4 py-2.5 shadow-xl">
          <div className="text-xs text-teal-300 font-semibold">Live 3D Preview</div>
          <div className="font-display text-lg sm:text-xl font-bold text-white">
            {previewSpec.name} · <span className="text-amber-400">{previewSpec.neighbourhood}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-800 rounded-2xl px-3.5 py-2.5 shadow-xl">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-sm font-bold text-amber-300">
              {save.coins.toLocaleString()}
            </span>
          </div>

          <button
            onClick={() => {
              lagosGame.audio.playClick();
              onClose();
            }}
            aria-label="Close character shop"
            className="min-w-[46px] min-h-[46px] rounded-2xl bg-slate-950/90 hover:bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-100 shadow-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bottom Dock Drawer with horizontal scrollable character cards */}
      <div className="pointer-events-auto w-full max-w-5xl mx-auto rounded-3xl bg-slate-950/94 border border-slate-800 p-3.5 sm:p-4 shadow-2xl">
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Lagos Runners Crew</h2>
            <p className="text-xs text-slate-400">
              Tap any card to preview in 3D · Unlock with coins, missions, or distance
            </p>
          </div>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1">
          {CHARACTERS.map((char) => {
            const unlocked = lagosGame.characters.isUnlocked(char.id);
            const selected = save.selectedCharacter === char.id;
            const isPreviewing = previewId === char.id;
            const canAfford = save.coins >= char.price;

            return (
              <div
                key={char.id}
                onClick={() => handlePreview(char.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePreview(char.id);
                  }
                }}
                className={`w-64 shrink-0 rounded-2xl border p-3.5 flex flex-col justify-between transition-colors cursor-pointer ${
                  isPreviewing
                    ? 'bg-slate-900 border-amber-400'
                    : selected
                      ? 'bg-slate-900/90 border-teal-500'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${hexToCss(char.outfitPrimary)}, ${hexToCss(char.outfitSecondary)})`,
                        }}
                      >
                        <div
                          className="w-5 h-5 rounded-md border border-white/80"
                          style={{ backgroundColor: hexToCss(char.skinColor) }}
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-white truncate">
                          {char.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 truncate">{char.title}</p>
                      </div>
                    </div>

                    {isPreviewing && <Eye className="w-4 h-4 text-amber-400 shrink-0" />}
                  </div>

                  <div className="mt-2.5 pt-2.5 border-t border-slate-800/80">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>{char.specialName}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {char.specialDescription}
                    </p>
                    {!unlocked && (char.unlockMissionRequirement || char.unlockDistanceRequirement) && (
                      <p className="mt-1 text-[11px] text-teal-300">
                        {char.unlockMissionRequirement
                          ? `Or complete ${char.unlockMissionRequirement} missions`
                          : `Or run ${char.unlockDistanceRequirement?.toLocaleString()}m total`}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={(e) => handleAction(e, char)}
                  disabled={!unlocked && !canAfford}
                  className={`mt-3 w-full min-h-[42px] rounded-xl font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    selected
                      ? 'bg-teal-600 text-white cursor-default'
                      : unlocked
                        ? 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer'
                        : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {selected ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Selected</span>
                    </>
                  ) : unlocked ? (
                    <span>Select Runner</span>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span className="font-mono-num">Unlock · {char.price.toLocaleString()}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
