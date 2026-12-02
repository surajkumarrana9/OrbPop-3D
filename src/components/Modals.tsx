import React, { useState } from 'react';
import { ArrowRight, Check, Lock, Sparkles, Star, Vibrate, X } from 'lucide-react';
import { ORB_THEMES } from '../engine/constants';
import type { OrbThemeId } from '../types/game';

interface LevelWinModalProps {
  levelNumber: number;
  earnedStars: number;
  movesCount: number;
  onNextLevel: () => void;
}

export const LevelWinModal: React.FC<LevelWinModalProps> = ({
  levelNumber,
  earnedStars,
  movesCount,
  onNextLevel,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm">
      <div className="animate-pop-in w-full max-w-xs rounded-3xl border-4 border-white bg-gradient-to-b from-sky-50 to-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 shadow-inner">
          <Sparkles className="h-9 w-9 text-amber-500" />
        </div>

        <h2 className="text-2xl font-black text-slate-800">Level {levelNumber} Clear!</h2>
        <p className="mt-1 text-sm font-bold text-slate-500">Sorted in {movesCount} moves</p>

        <div className="my-5 flex items-center justify-center gap-2 rounded-2xl bg-amber-50 py-3 border border-amber-200">
          <Star className="h-7 w-7 fill-amber-400 text-amber-500" />
          <span className="text-xl font-black text-amber-700">+{earnedStars} Stars</span>
        </div>

        <button
          type="button"
          onClick={onNextLevel}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3.5 text-lg font-black text-white shadow-lg shadow-emerald-500/30 transition active:scale-95"
        >
          <span>Next Level</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

interface LevelJumpModalProps {
  currentLevel: number;
  highestUnlockedLevel: number;
  onJumpToLevel: (level: number) => void;
  onClose: () => void;
}

const PRESET_LEVELS = [1, 5, 25, 50, 70, 200, 500, 1000, 2000] as const;

export const LevelJumpModal: React.FC<LevelJumpModalProps> = ({
  currentLevel,
  highestUnlockedLevel,
  onJumpToLevel,
  onClose,
}) => {
  const [inputVal, setInputVal] = useState(String(currentLevel));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(inputVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      onJumpToLevel(Math.min(99999, parsed));
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl border-4 border-white bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-800">Jump to Level</h2>
            <p className="text-xs font-bold text-slate-400">
              Best reached: Level {highestUnlockedLevel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selector"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2">
          {PRESET_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => onJumpToLevel(lvl)}
              className={`rounded-xl py-2.5 text-sm font-black transition active:scale-95 ${
                lvl === currentLevel
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/30'
                  : 'bg-sky-50 text-sky-700 hover:bg-sky-100'
              }`}
            >
              Lvl {lvl}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="number"
            min={1}
            max={99999}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Any level (1 - 2000+)"
            className="w-full rounded-xl border-2 border-slate-200 px-3 py-2.5 text-base font-bold text-slate-800 outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-black text-white shadow-md transition active:scale-95"
          >
            Go
          </button>
        </form>
      </div>
    </div>
  );
};

interface ThemeModalProps {
  stars: number;
  activeTheme: OrbThemeId;
  unlockedThemes: OrbThemeId[];
  hapticsEnabled: boolean;
  onSelectTheme: (themeId: OrbThemeId) => void;
  onUnlockTheme: (themeId: OrbThemeId, cost: number) => void;
  onToggleHaptics: () => void;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({
  stars,
  activeTheme,
  unlockedThemes,
  hapticsEnabled,
  onSelectTheme,
  onUnlockTheme,
  onToggleHaptics,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl border-4 border-white bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-800">Orb Themes</h2>
            <p className="text-xs font-bold text-amber-600 flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {stars} Stars available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close themes"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition active:scale-90"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {ORB_THEMES.map((theme) => {
            const unlocked = unlockedThemes.includes(theme.id);
            const equipped = activeTheme === theme.id;
            const canAfford = stars >= theme.costStars;

            return (
              <div
                key={theme.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3 transition ${
                  equipped ? 'border-sky-400 bg-sky-50/70' : 'border-slate-100 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="h-11 w-11 shrink-0 rounded-full border-2 border-white shadow-md"
                    style={{ background: theme.previewGradient }}
                  />
                  <div>
                    <div className="text-sm font-black text-slate-800">{theme.name}</div>
                    <div className="text-[11px] font-semibold text-slate-500">{theme.subtitle}</div>
                  </div>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-black transition active:scale-95 ${
                      equipped
                        ? 'bg-sky-500 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {equipped ? (
                      <span className="flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Active
                      </span>
                    ) : (
                      'Equip'
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUnlockTheme(theme.id, theme.costStars)}
                    className={`shrink-0 flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black transition active:scale-95 ${
                      canAfford
                        ? 'bg-amber-400 text-amber-950 shadow-sm'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    <span>{theme.costStars}</span>
                    <Star className="h-3 w-3 fill-current" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 border border-slate-100">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-600">
            <Vibrate className="h-4 w-4 text-sky-500" />
            <span>Haptic Feedback</span>
          </div>
          <button
            type="button"
            onClick={onToggleHaptics}
            className={`rounded-full px-3.5 py-1 text-xs font-black transition ${
              hapticsEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
            }`}
          >
            {hapticsEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
};
