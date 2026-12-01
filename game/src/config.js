// Season Quarters — configuration: the four season pockets, their crops,
// palettes and the one bed grid every screenshot shares.
// All numbers are in canvas pixels; the canvas is 1280 x 800.

export const VIEW = { w: 1280, h: 800 };

// The garden plot: one fenced plot, four quadrants, one continuous dirt
// path cross through the middle. The path and the fence are the same in
// every shot, so the four palettes read as rooms in one plot, not four
// pictures.
export const PLOT = { x: 40, y: 96, w: 1200, h: 600 };
export const PATH = { v: { x: 610, w: 60 }, h: { y: 376, h: 60 } };

export const SEASONS = [
  {
    id: 'spring', name: 'SPRING', short: 'SPR',
    crop: 'tulip', cropName: 'Tulip',
    grass: '#7ec850', grassDark: '#68ad42', soil: '#6b4a2f',
    accent: '#f7a8c4', accentDark: '#e87ba6', sky: '#ffe9f2',
    leaf: '#3f9e4d', petal: '#ffb7d5',
  },
  {
    id: 'summer', name: 'SUMMER', short: 'SUM',
    crop: 'tomato', cropName: 'Tomato',
    grass: '#4da63a', grassDark: '#3d8a2e', soil: '#5d3d24',
    accent: '#ff5a4e', accentDark: '#d63d33', sky: '#e8ffd2',
    leaf: '#2f7d2a', petal: '#ffd94d',
  },
  {
    id: 'autumn', name: 'AUTUMN', short: 'AUT',
    crop: 'pumpkin', cropName: 'Pumpkin',
    grass: '#c98a3d', grassDark: '#a96f2c', soil: '#4e3a26',
    accent: '#ff8c1a', accentDark: '#e06f00', sky: '#ffe6bf',
    leaf: '#b3541e', petal: '#ffc46b',
  },
  {
    id: 'winter', name: 'WINTER', short: 'WIN',
    crop: 'frostberry', cropName: 'Frostberry',
    grass: '#cfe4ef', grassDark: '#a9c8dc', soil: '#4a5a70',
    accent: '#7fc4ff', accentDark: '#4a90d9', sky: '#e8f4ff',
    leaf: '#5b8fb0', petal: '#ffffff',
  },
];

// One plant shape set, four palette/stage variants. A crop's payoff depends
// on its quarter matching its season: plant a tomato in Winter and it
// withers instead of growing.
export const CROPS = {
  tulip: { name: 'Tulip', season: 'spring', seedPrice: 2, sell: 6, days: 2, colour: '#ff7fb0', fruit: '#ff5c9e' },
  tomato: { name: 'Tomato', season: 'summer', seedPrice: 3, sell: 9, days: 3, colour: '#ff5a4e', fruit: '#e83a30' },
  pumpkin: { name: 'Pumpkin', season: 'autumn', seedPrice: 4, sell: 14, days: 3, colour: '#ff8c1a', fruit: '#f07a00' },
  frostberry: { name: 'Frostberry', season: 'winter', seedPrice: 3, sell: 10, days: 2, colour: '#7fc4ff', fruit: '#4a90d9' },
};

// Growth stages: 0 empty (seed dots) 1 sprout 2 growing 3 bud/flower
// 4 ready to harvest. Stage 4 is the only harvestable one.
export const STAGES = 5;
export const MAX_STAGE = 4;

// Identical beds in every shot: 4 quadrants x 4 beds (2 cols x 2 rows).
// A bed is { q, col, row } — its pixel rect is derived, never restaged.
export function bedRect(q, col, row) {
  const quads = [
    { x: PLOT.x, y: PLOT.y }, // spring, top-left
    { x: PLOT.x + 630, y: PLOT.y }, // summer, top-right
    { x: PLOT.x, y: PLOT.y + 340 }, // autumn, bottom-left
    { x: PLOT.x + 630, y: PLOT.y + 340 }, // winter, bottom-right
  ];
  const o = quads[q];
  // Top quadrants are 280 tall, bottom ones 260 (the path cross takes
  // 60 px between them); rows sit clear of the season label tabs.
  const rowY = q < 2 ? 34 + row * 116 : 28 + row * 112;
  return {
    x: o.x + 22 + col * 272,
    y: o.y + rowY,
    w: 248,
    h: 104,
  };
}

// Bed order is fixed: bed index = q*4 + row*2 + col.
export function bedIndex(q, row, col) { return q * 4 + row * 2 + col; }

export const DAYS = 4; // one day per season; the game ends after Day 4.
export const START_COINS = 20;
export const START_SEEDS = { tulip: 6, tomato: 6, pumpkin: 6, frostberry: 6 };
export const START_WATER = 10;
export const WATER_MAX = 10;

// Which crop belongs to which quadrant (the season pocket rule).
export const QUAD_CROP = ['tulip', 'tomato', 'pumpkin', 'frostberry'];
