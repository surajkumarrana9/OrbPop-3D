export type OrbColorId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type OrbThemeId = 'classic' | 'candy' | 'planet' | 'critter';

export interface OrbItem {
  id: string;
  color: OrbColorId;
  revealed: boolean;
}

export type PodState = OrbItem[];

export interface MoveRecord {
  from: number;
  to: number;
}

export interface GeneratedLevel {
  levelNumber: number;
  colorCount: number;
  emptyPodCount: number;
  capacity: number;
  isMysteryLevel: boolean;
  pods: PodState[];
  suggestedFirstMove: MoveRecord | null;
  parMoves: number;
}

export interface OrbColorDefinition {
  id: OrbColorId;
  name: string;
  hex: string;
  emissiveHex: string;
  accentHex: string;
  symbol: 'heart' | 'star' | 'triangle' | 'square' | 'diamond' | 'hexagon' | 'crescent' | 'flower';
}

export interface OrbThemeDefinition {
  id: OrbThemeId;
  name: string;
  subtitle: string;
  costStars: number;
  previewGradient: string;
}

export interface PlayerProgress {
  currentLevel: number;
  highestUnlockedLevel: number;
  stars: number;
  muted: boolean;
  hapticsEnabled: boolean;
  activeTheme: OrbThemeId;
  unlockedThemes: OrbThemeId[];
  completedLevelsCount: number;
}
