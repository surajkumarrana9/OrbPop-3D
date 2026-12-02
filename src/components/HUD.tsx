import React from 'react';
import {
  Palette,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Star,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface HUDProps {
  levelNumber: number;
  isMysteryLevel: boolean;
  stars: number;
  muted: boolean;
  canUndo: boolean;
  extraPodUsed: boolean;
  onOpenLevelJump: () => void;
  onOpenThemes: () => void;
  onToggleMute: () => void;
  onUndo: () => void;
  onRestart: () => void;
  onAddExtraPod: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  levelNumber,
  isMysteryLevel,
  stars,
  muted,
  canUndo,
  extraPodUsed,
  onOpenLevelJump,
  onOpenThemes,
  onToggleMute,
  onUndo,
  onRestart,
  onAddExtraPod,
}) => {
  return (
    <>
      {/* Top Bar */}
      <header className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex items-center justify-between gap-2 px-4 safe-pt">
        {/* Level Pill (opens Level Jump) */}
        <button
          type="button"
          onClick={onOpenLevelJump}
          aria-label="Select level"
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-4 py-2 shadow-md backdrop-blur-md transition active:scale-95"
        >
          <span className="text-xs font-extrabold tracking-wider text-sky-600 uppercase">Lvl</span>
          <span className="text-lg font-black leading-none text-slate-800">{levelNumber}</span>
          {isMysteryLevel && (
            <span className="flex items-center gap-0.5 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-700">
              <Sparkles className="h-3 w-3" />?
            </span>
          )}
        </button>

        {/* Stars + Theme + Sound */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div
            aria-label={`Stars: ${stars}`}
            className="flex items-center gap-1.5 rounded-full border border-amber-200/90 bg-white/85 px-3 py-2 shadow-md backdrop-blur-md"
          >
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
            <span className="text-sm font-black text-slate-800">{stars}</span>
          </div>

          <button
            type="button"
            onClick={onOpenThemes}
            aria-label="Orb themes"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/85 text-indigo-600 shadow-md backdrop-blur-md transition active:scale-90"
          >
            <Palette className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/85 text-slate-700 shadow-md backdrop-blur-md transition active:scale-90"
          >
            {muted ? <VolumeX className="h-5 w-5 text-rose-500" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Bottom Controls */}
      <footer className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 flex items-center justify-center gap-4 px-4 pb-3 safe-pb">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo move"
          className="pointer-events-auto flex flex-col items-center gap-1 rounded-2xl border border-white/85 bg-white/88 px-5 py-2.5 text-slate-700 shadow-lg backdrop-blur-md transition active:scale-92 disabled:opacity-40 disabled:active:scale-100"
        >
          <Undo2 className="h-6 w-6 text-sky-600" />
          <span className="text-[11px] font-extrabold tracking-wide text-slate-600">Undo</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          aria-label="Restart level"
          className="pointer-events-auto flex flex-col items-center gap-1 rounded-2xl border border-white/85 bg-white/88 px-5 py-2.5 text-slate-700 shadow-lg backdrop-blur-md transition active:scale-92"
        >
          <RotateCcw className="h-6 w-6 text-amber-500" />
          <span className="text-[11px] font-extrabold tracking-wide text-slate-600">Restart</span>
        </button>

        <button
          type="button"
          onClick={onAddExtraPod}
          disabled={extraPodUsed}
          aria-label="Add extra pod"
          className="pointer-events-auto flex flex-col items-center gap-1 rounded-2xl border border-white/85 bg-white/88 px-5 py-2.5 text-slate-700 shadow-lg backdrop-blur-md transition active:scale-92 disabled:opacity-45 disabled:active:scale-100"
        >
          <PlusCircle className="h-6 w-6 text-emerald-500" />
          <span className="text-[11px] font-extrabold tracking-wide text-slate-600">
            {extraPodUsed ? 'Added' : '+1 Pod'}
          </span>
        </button>
      </footer>
    </>
  );
};
