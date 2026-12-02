import type { OrbColorDefinition, OrbThemeDefinition } from '../types/game';

export const POD_CAPACITY = 4;

export const ORB_COLORS: readonly OrbColorDefinition[] = [
  {
    id: 0,
    name: 'Ruby',
    hex: '#ef233c',
    emissiveHex: '#7f1d1d',
    accentHex: '#ffe4e6',
    symbol: 'heart',
  },
  {
    id: 1,
    name: 'Cobalt',
    hex: '#1d63ff',
    emissiveHex: '#1e3a8a',
    accentHex: '#dbeafe',
    symbol: 'star',
  },
  {
    id: 2,
    name: 'Amber',
    hex: '#f59e0b',
    emissiveHex: '#92400e',
    accentHex: '#fef08a',
    symbol: 'triangle',
  },
  {
    id: 3,
    name: 'Emerald',
    hex: '#05b368',
    emissiveHex: '#064e3b',
    accentHex: '#d1fae5',
    symbol: 'square',
  },
  {
    id: 4,
    name: 'Violet',
    hex: '#7c3aed',
    emissiveHex: '#4c1d95',
    accentHex: '#ede9fe',
    symbol: 'diamond',
  },
  {
    id: 5,
    name: 'Tangerine',
    hex: '#ea580c',
    emissiveHex: '#7c2d12',
    accentHex: '#ffedd5',
    symbol: 'hexagon',
  },
  {
    id: 6,
    name: 'Turquoise',
    hex: '#0891b2',
    emissiveHex: '#164e63',
    accentHex: '#cffafe',
    symbol: 'crescent',
  },
  {
    id: 7,
    name: 'Berry',
    hex: '#c026d3',
    emissiveHex: '#701a75',
    accentHex: '#fae8ff',
    symbol: 'flower',
  },
] as const;

export const ORB_THEMES: readonly OrbThemeDefinition[] = [
  {
    id: 'classic',
    name: 'Classic Gloss',
    subtitle: 'Crystal jelly orbs with glowing icons',
    costStars: 0,
    previewGradient: 'linear-gradient(135deg, #ef233c 0%, #1d63ff 50%, #05b368 100%)',
  },
  {
    id: 'candy',
    name: 'Candy Gems',
    subtitle: 'Swirled sugar glaze & sparkly stripes',
    costStars: 6,
    previewGradient: 'linear-gradient(135deg, #ef233c 0%, #f59e0b 50%, #c026d3 100%)',
  },
  {
    id: 'planet',
    name: 'Planet Orbs',
    subtitle: 'Mini cosmic worlds & starry rings',
    costStars: 15,
    previewGradient: 'linear-gradient(135deg, #0891b2 0%, #1d63ff 50%, #7c3aed 100%)',
  },
  {
    id: 'critter',
    name: 'Cute Critter Faces',
    subtitle: 'Friendly blushing jelly buddies',
    costStars: 25,
    previewGradient: 'linear-gradient(135deg, #05b368 0%, #f59e0b 50%, #ef233c 100%)',
  },
] as const;
