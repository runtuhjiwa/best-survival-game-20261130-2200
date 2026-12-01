// EMBERFALL tuning: one place for every number the game balances on.
// The island is 2400x1800; the camera shows a 960x600 window of it.
export const VIEW = { width: 960, height: 600 };
export const WORLD = { width: 2400, height: 1800 };

export const DAY_LENGTH = 75; // seconds of daylight in each cycle
export const NIGHT_LENGTH = 45; // seconds of night in each cycle
export const CYCLE = DAY_LENGTH + NIGHT_LENGTH;

export const PLAYER = {
  radius: 14,
  speed: 178,
  reach: 78, // how far a click can chop, mine, pick or swing
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 0.32, // per second; slower near a campfire at night
  hungerDrainByFire: 0.2,
  starveDamage: 2.2, // health per second while hunger is empty
  swingTime: 0.28, // seconds an axe swing lasts
  swingCooldown: 0.45,
};

export const COST = {
  campfire: { wood: 3, stone: 2 },
  torch: { wood: 2 },
};
export const BERRY_FOOD = 26;
export const MAX_FIRES = 3;

export const TREE = { hits: 3, woodPerHit: 1 };
export const ROCK = { hits: 4, stonePerHit: 1 };
export const BUSH = { berries: 3, regrow: 60 };

export const WOLF = {
  radius: 13,
  speed: 142, // fast enough to close on a player who stands still to chop
  health: 3,
  bite: 12,
  biteCooldown: 1.2,
  spawnPerNight: 3, // plus one more each night after the first
  fireKeepOut: 150, // wolves will not enter a campfire's glow
  torchKeepOut: 110,
};

export const SCORE = {
  perSecond: 1,
  perWood: 1,
  perStone: 1,
  perBerry: 2,
  perWolf: 25,
  perFire: 30,
};

export const COUNTS = { trees: 90, rocks: 46, bushes: 30, flowers: 130, tufts: 220 };

// Palette: one warm dusk palette shared by world and HUD.
export const PALETTE = {
  grass: '#5d8a4a',
  grassDark: '#4c7440',
  grassLight: '#6f9c57',
  dirt: '#8a6b48',
  dirtDark: '#75593c',
  pond: '#3f7d8c',
  pondDeep: '#2f6470',
  sand: '#c9b078',
  pine: '#2e5d3a',
  pineDark: '#234a2e',
  oak: '#4d7a35',
  oakTrunk: '#6b4a2f',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c94f6d',
  berryBush: '#3f6b34',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  night: 'rgba(8, 12, 34, 0.82)',
  dusk: 'rgba(38, 20, 52, 0.42)',
  hudPanel: 'rgba(20, 24, 20, 0.78)',
  hudText: '#f2ead8',
  hudAccent: '#ffd23c',
  danger: '#e5484d',
};
