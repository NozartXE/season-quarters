// Season Quarters — game state: beds, water, seeds, harvest, days.
// Pure logic, no drawing. Every bed is one entry in a fixed 16-bed array,
// so the same beds appear in every screenshot and growth is visible
// between them.

import {
  CROPS, DAYS, QUAD_CROP, START_COINS, START_SEEDS, START_WATER,
  WATER_MAX, MAX_STAGE,
} from './config.js';

/** A fresh game. `day` is 1-based; day N plays in season N-1. */
export function createState() {
  const beds = [];
  for (let q = 0; q < 4; q += 1) {
    for (let b = 0; b < 4; b += 1) {
      beds.push({ q, crop: null, stage: 0, watered: false, withered: false });
    }
  }
  return {
    screen: 'title', // title | play | dayend | done
    day: 1,
    coins: START_COINS,
    water: START_WATER,
    seeds: { ...START_SEEDS },
    harvest: { tulip: 0, tomato: 0, pumpkin: 0, frostberry: 0 },
    beds,
    selected: 'tulip',
    message: '',
    messageT: 0,
    earnedToday: 0,
    harvestedToday: 0,
    plantedToday: 0,
    witheredToday: 0,
    totalEarned: 0,
    // The gardener stands on the centre path; x/y are canvas pixels.
    gardener: { x: 640, y: 406, face: 1 },
  };
}

export function seasonOfDay(day) { return Math.min(day, DAYS) - 1; }

/** The season a bed's quadrant belongs to. */
export function bedSeason(bed) { return bed.q; }

/** A crop planted in its own season's quadrant grows; anywhere else it
 *  withers the next morning. That is the wrong-season cost. */
export function cropMatchesBed(cropId, bed) {
  return CROPS[cropId].season === ['spring', 'summer', 'autumn', 'winter'][bed.q];
}

export function plant(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed || bed.crop || state.screen !== 'play') return false;
  const crop = state.selected;
  if ((state.seeds[crop] ?? 0) <= 0) {
    state.message = `No ${CROPS[crop].name} seeds left — buy more at dawn`;
    state.messageT = 120;
    return false;
  }
  state.seeds[crop] -= 1;
  bed.crop = crop;
  bed.stage = 0;
  bed.watered = false;
  bed.withered = false;
  state.plantedToday += 1;
  state.message = cropMatchesBed(crop, bed)
    ? `${CROPS[crop].name} planted in its season — it will thrive`
    : `${CROPS[crop].name} in the wrong quarter — it will wither by dawn`;
  state.messageT = 150;
  return true;
}

export function water(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed || !bed.crop || bed.withered || state.water <= 0 || state.screen !== 'play') return false;
  if (bed.watered) return false;
  state.water -= 1;
  bed.watered = true;
  state.message = 'Watered — growth +1 tonight';
  state.messageT = 90;
  return true;
}

export function harvest(state, bedIdx) {
  const bed = state.beds[bedIdx];
  if (!bed || !bed.crop || bed.withered || bed.stage < MAX_STAGE || state.screen !== 'play') return 0;
  const crop = bed.crop;
  const value = CROPS[crop].sell;
  state.coins += value;
  state.harvest[crop] += 1;
  state.earnedToday += value;
  state.totalEarned += value;
  state.harvestedToday += 1;
  bed.crop = null;
  bed.stage = 0;
  bed.watered = false;
  state.message = `${CROPS[crop].name} harvested +${value} coins`;
  state.messageT = 120;
  return value;
}

/** End the day: watered crops in their own season grow one stage,
 *  wrong-season crops wither, unwatered crops stall. Water refills at
 *  dawn (rain in Spring, snowmelt in Winter) and 2 seeds of the next
 *  season's crop arrive. */
export function endDay(state) {
  if (state.screen !== 'play') return;
  let withered = 0;
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    if (!cropMatchesBed(bed.crop, bed)) {
      bed.withered = true;
      withered += 1;
      continue;
    }
    if (bed.watered && bed.stage < MAX_STAGE) {
      bed.stage += 1;
      bed.watered = false;
    }
  }
  state.witheredToday = withered;
  state.water = WATER_MAX;
  const next = seasonOfDay(Math.min(state.day + 1, DAYS));
  const nextCrop = QUAD_CROP[next];
  state.seeds[nextCrop] = (state.seeds[nextCrop] ?? 0) + 2;
  state.screen = 'dayend';
}

export function nextDay(state) {
  if (state.screen !== 'dayend') return;
  state.day += 1;
  state.earnedToday = 0;
  state.harvestedToday = 0;
  state.plantedToday = 0;
  state.witheredToday = 0;
  state.message = '';
  if (state.day > DAYS) {
    state.screen = 'done';
  } else {
    state.screen = 'play';
  }
}

export function bedAtPoint(x, y, rectOf) {
  for (let i = 0; i < 16; i += 1) {
    const r = rectOf(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}
