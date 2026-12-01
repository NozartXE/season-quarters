// Season Quarters — screenshot staging: ?shot=cover|plant|turn|harvest
// (&seed=N). Each scene is built from the game's own state constructors,
// so the frame is what the game really looks like — and the same seed
// always gives the same frame. The 16 beds are identical in every shot;
// only their growth advances, so growth is visible between screenshots.

import { createState } from './state.js';
import { QUAD_CROP } from './config.js';

/** Fill every bed with its own quadrant's crop at the given stage. */
function fillBeds(state, stageByQuad) {
  state.beds.forEach((bed) => {
    bed.crop = QUAD_CROP[bed.q];
    bed.stage = stageByQuad[bed.q];
    bed.watered = false;
    bed.withered = false;
  });
}

/** Plant one wrong-season tomato in the Winter quadrant: the visible
 *  cost of a bad plant, present in every play shot. */
function wrongSeasonTomato(state, stage = 2) {
  const bed = state.beds[12]; // winter quadrant, first bed
  bed.crop = 'tomato';
  bed.stage = stage;
  bed.withered = true;
}

export function shotState(name, seed = 7) {
  const state = createState();
  state.screen = 'play';
  state.message = '';
  switch (name) {
    case 'cover': {
      // Shot 1 — the whole plot, Day 1: beds at mixed early stages,
      // gardener on the centre path with the can, calendar on Day 1.
      state.day = 1;
      fillBeds(state, [1, 2, 1, 0]);
      // A few beds further along so several stages show at once.
      state.beds[1].stage = 2; state.beds[6].stage = 3; state.beds[11].stage = 2;
      state.beds[14].stage = 1;
      state.beds[3].watered = true; state.beds[6].watered = true;
      wrongSeasonTomato(state, 1);
      state.gardener = { x: 640, y: 406, face: 1 };
      state.message = 'Plant each crop in its own season\'s quarter';
      state.messageT = 999;
      return { state, opts: { seed, watering: true, showPayoff: true } };
    }
    case 'plant': {
      // Shot 2 — Day 2, planting in Spring: petals falling, seeds going
      // into a pink bed, the can tipping over it; Summer green behind.
      state.day = 2;
      fillBeds(state, [1, 2, 2, 1]);
      state.beds[0].crop = null; state.beds[0].stage = 0; // bed being planted
      state.beds[1].stage = 2; state.beds[5].stage = 3;
      state.beds[0].watered = false;
      state.seeds.tulip = 5;
      wrongSeasonTomato(state, 2);
      state.selected = 'tulip';
      state.gardener = { x: 640, y: 300, face: -1 };
      state.message = 'Tulip seed in — Spring bed, Spring crop';
      state.messageT = 999;
      return { state, opts: { seed, watering: true, showPayoff: true, tag: 'PLANTING · SPRING QUARTER — TULIP SEED ×5' } };
    }
    case 'turn': {
      // Shot 3 — Day 3, the season turn: calendar on Day 3, autumn
      // leaves falling, crops tall, the withered tomato still there.
      state.day = 3;
      fillBeds(state, [3, 3, 3, 2]);
      state.beds[2].stage = 4; state.beds[7].stage = 4; state.beds[13].stage = 3;
      state.beds[4].watered = true; state.beds[9].watered = true;
      wrongSeasonTomato(state, 2);
      state.coins = 34;
      state.harvest.tomato = 1;
      state.gardener = { x: 640, y: 406, face: -1 };
      state.message = 'Day 3 — the wrong-season tomato withered by dawn';
      state.messageT = 999;
      return { state, opts: { seed, showPayoff: true, tag: 'SEASON TURN · DAY 3 — AUTUMN LEAVES, CROPS NEAR READY' } };
    }
    case 'harvest': {
      // Shot 4 — Day 4, harvest: every quarter ready, baskets full,
      // the day-end banner with the coins earned.
      state.day = 4;
      fillBeds(state, [4, 4, 4, 4]);
      wrongSeasonTomato(state, 2);
      state.coins = 86;
      state.harvest = { tulip: 3, tomato: 4, pumpkin: 2, frostberry: 3 };
      state.seeds = { tulip: 2, tomato: 1, pumpkin: 2, frostberry: 2 };
      state.gardener = { x: 640, y: 560, face: 1 };
      return {
        state,
        opts: {
          seed, showPayoff: true,
          banner: 'DAY 4 COMPLETE',
          sub: '12 crops harvested · +86 coins · all four seasons gathered',
        },
      };
    }
    default:
      return shotState('cover', seed);
  }
}

export const SHOT_NAMES = ['cover', 'plant', 'turn', 'harvest'];
