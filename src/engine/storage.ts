import type { OrbThemeId, PlayerProgress } from '../types/game';

const STORAGE_KEY = 'orbpop3d_progress_v1';

const DEFAULT_PROGRESS: PlayerProgress = {
  currentLevel: 1,
  highestUnlockedLevel: 1,
  stars: 0,
  muted: false,
  hapticsEnabled: true,
  activeTheme: 'classic',
  unlockedThemes: ['classic'],
  completedLevelsCount: 0,
};

const VALID_THEMES: ReadonlySet<OrbThemeId> = new Set(['classic', 'candy', 'planet', 'critter']);

export function loadPlayerProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };

    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const unlockedThemes: OrbThemeId[] = Array.isArray(parsed.unlockedThemes)
      ? parsed.unlockedThemes.filter((t): t is OrbThemeId => VALID_THEMES.has(t as OrbThemeId))
      : ['classic'];

    if (!unlockedThemes.includes('classic')) {
      unlockedThemes.unshift('classic');
    }

    const activeTheme: OrbThemeId =
      parsed.activeTheme && unlockedThemes.includes(parsed.activeTheme)
        ? parsed.activeTheme
        : 'classic';

    const currentLevel =
      typeof parsed.currentLevel === 'number' && parsed.currentLevel >= 1
        ? Math.floor(parsed.currentLevel)
        : 1;

    const highestUnlockedLevel =
      typeof parsed.highestUnlockedLevel === 'number' && parsed.highestUnlockedLevel >= currentLevel
        ? Math.floor(parsed.highestUnlockedLevel)
        : currentLevel;

    return {
      currentLevel,
      highestUnlockedLevel,
      stars: typeof parsed.stars === 'number' && parsed.stars >= 0 ? Math.floor(parsed.stars) : 0,
      muted: Boolean(parsed.muted),
      hapticsEnabled: parsed.hapticsEnabled !== undefined ? Boolean(parsed.hapticsEnabled) : true,
      activeTheme,
      unlockedThemes,
      completedLevelsCount:
        typeof parsed.completedLevelsCount === 'number' && parsed.completedLevelsCount >= 0
          ? Math.floor(parsed.completedLevelsCount)
          : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function savePlayerProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}
