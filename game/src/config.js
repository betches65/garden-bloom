// GARDEN BLOOM — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of play in one day, and days in one season. */
export const DAY_SECONDS = 60;
export const SEASON_DAYS = 5;

/** The bed grid: 4 rows x 6 cols of soil plots, with walkable paths between them. */
export const GRID = {
  rows: 4,
  cols: 6,
  bedWidth: 140,
  bedHeight: 100,
  gap: 40,
  originX: 120,
  originY: 84,
};

export const PLAYER = {
  width: 36,
  height: 46,
  speed: 260,
};

/** Coins and seeds the gardener starts with. */
export const START = { coins: 50, radish: 6, carrot: 4, pumpkin: 2 };

/**
 * The three crops. grow is the seconds of full-rate growth to ripen;
 * sell is the coins a ripe harvest pays. Each crop has its own palette so
 * it reads at every growth stage.
 */
export const CROPS = {
  radish: {
    key: 'radish',
    name: 'Radish',
    cost: 5,
    grow: 20,
    sell: 12,
    blurb: 'Fast & cheap',
    root: '#d94f3d',
    rootDark: '#a8372a',
    leaf: '#4f9d4d',
    leafDark: '#357a36',
  },
  carrot: {
    key: 'carrot',
    name: 'Carrot',
    cost: 10,
    grow: 35,
    sell: 25,
    blurb: 'Steady earner',
    root: '#e07b2e',
    rootDark: '#b25c1d',
    leaf: '#5aa843',
    leafDark: '#3f7f31',
  },
  pumpkin: {
    key: 'pumpkin',
    name: 'Pumpkin',
    cost: 20,
    grow: 55,
    sell: 55,
    blurb: 'Slow & rich',
    root: '#e08a2e',
    rootDark: '#b26a1c',
    leaf: '#4f7d3a',
    leafDark: '#3a5c2b',
  },
};
export const CROP_KEYS = ['radish', 'carrot', 'pumpkin'];

/**
 * The seasons. Each one makes one crop grow fast and one grow slow; the
 * third grows at its normal rate. That is the choice the game asks: plant
 * what the season rewards, or plant what pays best and wait it out.
 */
export const SEASONS = [
  { name: 'Spring', short: 'SPR', boost: 'radish', weaken: 'pumpkin', colour: '#7fb069', sky: '#bfe3a8' },
  { name: 'Summer', short: 'SUM', boost: 'pumpkin', weaken: 'radish', colour: '#e0a458', sky: '#ffe1a0' },
  { name: 'Autumn', short: 'AUT', boost: 'carrot', weaken: 'pumpkin', colour: '#c67b4e', sky: '#f2c184' },
  { name: 'Winter', short: 'WIN', boost: 'carrot', weaken: 'radish', colour: '#7fa3c7', sky: '#cfe0ee' },
];
export const SEASON_FAST = 1.5;
export const SEASON_SLOW = 0.5;

/** Growth-stage boundaries on progress (0..1): seed, sprout, growing, mature, ready. */
export const STAGES = [0, 0.2, 0.4, 0.65, 0.9];
export const READY_STAGE = 4;

/** Seconds for a watered bed to dry out completely. Moisture carries between days. */
export const MOISTURE_SECONDS = 45;

/** Warm, flat garden palette: beds are the hero, the interface stays quiet. */
export const PALETTE = {
  grass: '#8fbf6a',
  grassDark: '#7da95c',
  grassLight: '#a2cc7d',
  path: '#d9c08a',
  pathDark: '#c9ae72',
  soil: '#8b5e3c',
  soilDark: '#6f4527',
  soilWet: '#5d3a20',
  soilLight: '#a3744e',
  furrow: '#6f4527',
  panel: '#fff8e7',
  panelDark: '#f0e2c0',
  ink: '#4a3220',
  muted: '#8a6f52',
  accent: '#e07840',
  leaf: '#4f9d4d',
  gold: '#f2c94c',
  water: '#5aa8d8',
  sparkle: '#ffe066',
  topbar: '#fff3d6',
  bottombar: '#fff3d6',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'garden-bloom.best-harvest';
