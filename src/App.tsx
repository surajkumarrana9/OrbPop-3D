import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameScene } from './components/GameScene';
import { HUD } from './components/HUD';
import { LevelJumpModal, LevelWinModal, ThemeModal } from './components/Modals';
import { soundEngine } from './engine/audio';
import { POD_CAPACITY } from './engine/constants';
import {
  applyOrbMove,
  canMoveOrb,
  clonePods,
  countCompletedPods,
  isBoardSolved,
  isPodCompleted,
} from './engine/gameLogic';
import { hapticsEngine } from './engine/haptics';
import { generateLevel } from './engine/levelGenerator';
import { loadPlayerProgress, savePlayerProgress } from './engine/storage';
import type { GeneratedLevel, MoveRecord, OrbThemeId, PlayerProgress, PodState } from './types/game';

interface UndoSnapshot {
  pods: PodState[];
  completedCount: number;
}

export const App: React.FC = () => {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadPlayerProgress();
    soundEngine.setMuted(loaded.muted);
    hapticsEngine.setEnabled(loaded.hapticsEnabled);
    return loaded;
  });

  const [levelData, setLevelData] = useState<GeneratedLevel>(() =>
    generateLevel(loadPlayerProgress().currentLevel)
  );
  const [pods, setPods] = useState<PodState[]>(() => clonePods(levelData.pods));
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [selectedPodIndex, setSelectedPodIndex] = useState<number | null>(null);
  const [extraPodUsed, setExtraPodUsed] = useState(false);
  const [moveSequence, setMoveSequence] = useState(0);
  const [lastMove, setLastMove] = useState<MoveRecord | null>(null);
  const [movesCount, setMovesCount] = useState(0);
  const [showWinModal, setShowWinModal] = useState(false);
  const [winStarsAwarded, setWinStarsAwarded] = useState(3);
  const [showLevelJump, setShowLevelJump] = useState(false);
  const [showThemes, setShowThemes] = useState(false);

  const winTimerRef = useRef<number | null>(null);

  const persistProgress = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      savePlayerProgress(next);
      return next;
    });
  }, []);

  const loadLevel = useCallback(
    (targetLevel: number) => {
      if (winTimerRef.current !== null) {
        window.clearTimeout(winTimerRef.current);
        winTimerRef.current = null;
      }
      const nextLvl = generateLevel(targetLevel);
      setLevelData(nextLvl);
      setPods(clonePods(nextLvl.pods));
      setUndoStack([]);
      setSelectedPodIndex(null);
      setExtraPodUsed(false);
      setMoveSequence(0);
      setLastMove(null);
      setMovesCount(0);
      setShowWinModal(false);

      persistProgress((prev) => ({
        ...prev,
        currentLevel: targetLevel,
        highestUnlockedLevel: Math.max(prev.highestUnlockedLevel, targetLevel),
      }));
    },
    [persistProgress]
  );

  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) {
        window.clearTimeout(winTimerRef.current);
      }
    };
  }, []);

  // Compute valid targets for the currently selected pod
  const validTargetPods = useMemo(() => {
    const targets = new Set<number>();
    if (selectedPodIndex === null) return targets;
    for (let i = 0; i < pods.length; i++) {
      if (canMoveOrb(pods, selectedPodIndex, i, POD_CAPACITY)) {
        targets.add(i);
      }
    }
    return targets;
  }, [pods, selectedPodIndex]);

  // Show visual hand-tap guide only on Level 1 before the player finishes their first move
  const tutorialGuideMove = useMemo(() => {
    if (levelData.levelNumber !== 1) return null;
    if (movesCount > 0) return null;
    return levelData.suggestedFirstMove;
  }, [levelData, movesCount]);

  const handleDeselect = useCallback(() => {
    if (selectedPodIndex !== null) {
      soundEngine.playDeselect();
      setSelectedPodIndex(null);
    }
  }, [selectedPodIndex]);

  const handlePodTap = useCallback(
    (podIndex: number) => {
      if (showWinModal || showLevelJump || showThemes) return;
      if (podIndex < 0 || podIndex >= pods.length) return;

      // Tap same pod -> deselect smoothly
      if (selectedPodIndex === podIndex) {
        soundEngine.playDeselect();
        setSelectedPodIndex(null);
        return;
      }

      // No pod selected yet -> pick up top orb if pod is non-empty and not already sealed
      if (selectedPodIndex === null) {
        const tappedPod = pods[podIndex];
        if (tappedPod.length === 0 || isPodCompleted(tappedPod, POD_CAPACITY)) {
          soundEngine.playInvalid();
          return;
        }
        soundEngine.playSelect();
        hapticsEngine.triggerLight();
        setSelectedPodIndex(podIndex);
        return;
      }

      // Attempt to move selected orb onto tapped pod
      const result = applyOrbMove(pods, selectedPodIndex, podIndex, POD_CAPACITY);
      if (result) {
        const prevCompleted = countCompletedPods(pods, POD_CAPACITY);
        setUndoStack((prev) => [...prev, { pods: clonePods(pods), completedCount: prevCompleted }]);
        setPods(result.nextPods);
        setSelectedPodIndex(null);
        setLastMove({ from: selectedPodIndex, to: podIndex });
        setMoveSequence((s) => s + 1);
        setMovesCount((m) => m + 1);

        const targetLen = result.nextPods[podIndex].length;
        soundEngine.playPopLand(targetLen);
        hapticsEngine.triggerLight();

        if (result.completedTarget) {
          const newCompleted = countCompletedPods(result.nextPods, POD_CAPACITY);
          window.setTimeout(() => {
            soundEngine.playPodComplete(Math.max(0, newCompleted - 1));
            hapticsEngine.triggerMedium();
          }, 180);
        }

        if (isBoardSolved(result.nextPods, POD_CAPACITY)) {
          const isFirstClear = levelData.levelNumber >= progress.highestUnlockedLevel;
          const starsEarned = isFirstClear ? 3 : 1;
          setWinStarsAwarded(starsEarned);

          winTimerRef.current = window.setTimeout(() => {
            soundEngine.playLevelWin();
            hapticsEngine.triggerSuccess();
            setShowWinModal(true);
            persistProgress((prev) => ({
              ...prev,
              stars: prev.stars + starsEarned,
              highestUnlockedLevel: Math.max(prev.highestUnlockedLevel, levelData.levelNumber + 1),
              completedLevelsCount: prev.completedLevelsCount + 1,
            }));
          }, 620);
        }
        return;
      }

      // Kid-friendly convenience: if tapping another non-empty, unsealed pod that isn't a valid drop target,
      // smoothly switch selection to that pod instead of forcing an extra deselect tap
      const tappedPod = pods[podIndex];
      if (tappedPod.length > 0 && !isPodCompleted(tappedPod, POD_CAPACITY)) {
        soundEngine.playSelect();
        hapticsEngine.triggerLight();
        setSelectedPodIndex(podIndex);
      } else {
        soundEngine.playInvalid();
      }
    },
    [
      levelData.levelNumber,
      persistProgress,
      pods,
      progress.highestUnlockedLevel,
      selectedPodIndex,
      showLevelJump,
      showThemes,
      showWinModal,
    ]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0 || showWinModal) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    soundEngine.playUiTap();
    hapticsEngine.triggerLight();
    setUndoStack((prev) => prev.slice(0, -1));
    setPods(prevSnapshot.pods);
    setSelectedPodIndex(null);
    setMoveSequence((s) => s + 1);
  }, [showWinModal, undoStack]);

  const handleRestart = useCallback(() => {
    soundEngine.playUiTap();
    hapticsEngine.triggerLight();
    setPods(clonePods(levelData.pods));
    setUndoStack([]);
    setSelectedPodIndex(null);
    setExtraPodUsed(false);
    setMoveSequence(0);
    setLastMove(null);
    setMovesCount(0);
    setShowWinModal(false);
  }, [levelData]);

  const handleAddExtraPod = useCallback(() => {
    if (extraPodUsed || showWinModal) return;
    soundEngine.playPodComplete(2);
    hapticsEngine.triggerMedium();
    setPods((prev) => [...prev, []]);
    setExtraPodUsed(true);
  }, [extraPodUsed, showWinModal]);

  const handleToggleMute = useCallback(() => {
    persistProgress((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) soundEngine.playUiTap();
      return { ...prev, muted: nextMuted };
    });
  }, [persistProgress]);

  const handleToggleHaptics = useCallback(() => {
    soundEngine.playUiTap();
    persistProgress((prev) => {
      const nextHaptics = !prev.hapticsEnabled;
      hapticsEngine.setEnabled(nextHaptics);
      if (nextHaptics) hapticsEngine.triggerLight();
      return { ...prev, hapticsEnabled: nextHaptics };
    });
  }, [persistProgress]);

  const handleSelectTheme = useCallback(
    (themeId: OrbThemeId) => {
      soundEngine.playUiTap();
      hapticsEngine.triggerLight();
      persistProgress((prev) => ({ ...prev, activeTheme: themeId }));
    },
    [persistProgress]
  );

  const handleUnlockTheme = useCallback(
    (themeId: OrbThemeId, cost: number) => {
      if (progress.stars < cost || progress.unlockedThemes.includes(themeId)) return;
      soundEngine.playLevelWin();
      hapticsEngine.triggerSuccess();
      persistProgress((prev) => ({
        ...prev,
        stars: prev.stars - cost,
        unlockedThemes: [...prev.unlockedThemes, themeId],
        activeTheme: themeId,
      }));
    },
    [persistProgress, progress.stars, progress.unlockedThemes]
  );

  return (
    <div className="flex h-dvh w-screen items-center justify-center bg-gradient-to-b from-sky-200 via-sky-100 to-amber-50 sm:p-4">
      {/* Mobile-first 9:16 portrait stage centered cleanly on desktop */}
      <main className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#bae6fd] via-[#e0f2fe] to-[#fef3c7] sm:aspect-[9/16] sm:h-auto sm:max-h-[94dvh] sm:max-w-[440px] sm:rounded-[2.2rem] sm:border-4 sm:border-white/85 sm:shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
        <GameScene
          pods={pods}
          selectedPodIndex={selectedPodIndex}
          validTargetPods={validTargetPods}
          theme={progress.activeTheme}
          lastMove={lastMove}
          moveSequence={moveSequence}
          levelNumber={levelData.levelNumber}
          tutorialGuideMove={tutorialGuideMove}
          onPodTap={handlePodTap}
          onDeselect={handleDeselect}
        />

        <HUD
          levelNumber={levelData.levelNumber}
          isMysteryLevel={levelData.isMysteryLevel}
          stars={progress.stars}
          muted={progress.muted}
          canUndo={undoStack.length > 0}
          extraPodUsed={extraPodUsed}
          onOpenLevelJump={() => {
            soundEngine.playUiTap();
            setShowLevelJump(true);
          }}
          onOpenThemes={() => {
            soundEngine.playUiTap();
            setShowThemes(true);
          }}
          onToggleMute={handleToggleMute}
          onUndo={handleUndo}
          onRestart={handleRestart}
          onAddExtraPod={handleAddExtraPod}
        />

        {showWinModal && (
          <LevelWinModal
            levelNumber={levelData.levelNumber}
            earnedStars={winStarsAwarded}
            movesCount={movesCount}
            onNextLevel={() => {
              soundEngine.playUiTap();
              loadLevel(levelData.levelNumber + 1);
            }}
          />
        )}

        {showLevelJump && (
          <LevelJumpModal
            currentLevel={levelData.levelNumber}
            highestUnlockedLevel={progress.highestUnlockedLevel}
            onJumpToLevel={(lvl) => {
              soundEngine.playUiTap();
              setShowLevelJump(false);
              loadLevel(lvl);
            }}
            onClose={() => {
              soundEngine.playUiTap();
              setShowLevelJump(false);
            }}
          />
        )}

        {showThemes && (
          <ThemeModal
            stars={progress.stars}
            activeTheme={progress.activeTheme}
            unlockedThemes={progress.unlockedThemes}
            hapticsEnabled={progress.hapticsEnabled}
            onSelectTheme={handleSelectTheme}
            onUnlockTheme={handleUnlockTheme}
            onToggleHaptics={handleToggleHaptics}
            onClose={() => {
              soundEngine.playUiTap();
              setShowThemes(false);
            }}
          />
        )}
      </main>
    </div>
  );
};

export default App;
