// Season Quarters — game loop and screens. Title -> play -> day-end ->
// next day, four days, then the harvest tally. A staged ?shot= scene
// replaces play for screenshots; ?selftest=1 runs a scripted 10-second
// playthrough and reports to window.__selftest for the test driver.

import { VIEW, CROPS, bedRect } from './config.js';
import {
  createState, plant, water, harvest, endDay, nextDay,
} from './state.js';
import { drawGame, drawTitle } from './render.js';
import { attachInput } from './input.js';
import { sfx } from './audio.js';
import { shotState } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

let state;
let shotOpts = {};
let staged = false;

if (shotName) {
  // Screenshot staging: a fixed scene from the game's own state.
  const stagedShot = shotState(shotName, seed);
  state = stagedShot.state;
  shotOpts = stagedShot.opts;
  staged = true;
} else {
  state = createState();
  // Title screen shows the Day-1 garden behind the card.
  const behind = shotState('cover', seed);
  state.beds = behind.state.beds;
  state.message = '';
}

const input = attachInput(canvas, state, {
  onKey(key) {
    if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
      state.screen = 'play';
      sfx.click();
      return;
    }
    if (state.screen === 'dayend' && key === 'enter') {
      nextDay(state);
      sfx.day();
      return;
    }
    if (state.screen === 'done' && (key === 'enter' || key === 'r')) {
      const fresh = createState();
      fresh.screen = 'play';
      state = fresh;
      return;
    }
    if (state.screen !== 'play') return;
    if (['1', '2', '3', '4'].includes(key)) {
      state.selected = ['tulip', 'tomato', 'pumpkin', 'frostberry'][Number(key) - 1];
      sfx.click();
    } else if (key === 'w') {
      waterNearest();
    } else if (key === 'e') {
      harvestNearest();
    } else if (key === 'enter') {
      endDay(state);
      sfx.day();
    } else if (key === ' ') {
      plantNearest();
    }
  },
  onClick(p, bedIdx) {
    if (state.screen === 'title') { state.screen = 'play'; sfx.click(); return; }
    if (state.screen === 'dayend') { nextDay(state); sfx.day(); return; }
    if (state.screen === 'done') return;
    if (bedIdx < 0) return;
    const bed = state.beds[bedIdx];
    if (!bed.crop) {
      if (plant(state, bedIdx)) sfx.plant(); else sfx.error();
    } else if (bed.stage >= 4 && !bed.withered) {
      if (harvest(state, bedIdx)) sfx.harvest(); else sfx.error();
    } else if (!bed.watered) {
      if (water(state, bedIdx)) sfx.water(); else sfx.error();
    } else {
      state.message = 'This bed is watered — it grows tonight';
      state.messageT = 90;
    }
  },
});

function nearestBed() {
  let best = -1;
  let bestD = Infinity;
  state.beds.forEach((bed, i) => {
    const q = Math.floor(i / 4);
    const row = Math.floor((i % 4) / 2);
    const col = i % 2;
    const r = bedRect(q, col, row);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const d = (state.gardener.x - cx) ** 2 + (state.gardener.y - cy) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  });
  return bestD < 200 * 200 ? best : -1;
}

function plantNearest() {
  const i = nearestBed();
  if (i >= 0 && plant(state, i)) sfx.plant(); else sfx.error();
}
function waterNearest() {
  const i = nearestBed();
  if (i >= 0 && water(state, i)) sfx.water(); else sfx.error();
}
function harvestNearest() {
  const i = nearestBed();
  if (i >= 0 && harvest(state, i)) sfx.harvest(); else sfx.error();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!staged) {
    if (state.screen === 'play') input.step(dt);
    if (state.messageT > 0) state.messageT -= 1;
    if (state.screen === 'title') drawTitle(ctx, state);
    else if (state.screen === 'dayend') {
      drawGame(ctx, state, { seed });
      ctx.fillStyle = 'rgba(30,40,20,0.55)';
      ctx.fillRect(0, 300, VIEW.w, 110);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`DAY ${state.day} COMPLETE`, VIEW.w / 2, 335);
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(
        `Harvested ${state.harvestedToday} · earned ${state.earnedToday} coins` +
        (state.witheredToday ? ` · ${state.witheredToday} crop(s) withered in the wrong season` : '') +
        ' · press ENTER for the next day',
        VIEW.w / 2, 375,
      );
    } else if (state.screen === 'done') {
      drawGame(ctx, state, { seed });
      ctx.fillStyle = 'rgba(30,40,20,0.55)';
      ctx.fillRect(0, 300, VIEW.w, 110);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FOUR SEASONS GATHERED', VIEW.w / 2, 335);
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(
        `Total earned: ${state.totalEarned} coins · ` +
        `Harvest: ${Object.entries(state.harvest).map(([k, v]) => `${CROPS[k].name} x${v}`).join(' · ')} — press R to play again`,
        VIEW.w / 2, 375,
      );
    } else {
      drawGame(ctx, state, { seed });
    }
  } else {
    drawGame(ctx, state, shotOpts);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- self-test: scripted play, reports to window.__selftest ------------
if (params.get('selftest') === '1') {
  window.__selftest = { started: true, steps: [], errors: [] };
  window.addEventListener('error', (e) => window.__selftest.errors.push(String(e.message)));
  setTimeout(() => {
    const log = (s) => window.__selftest.steps.push(s);
    try {
      state.screen = 'play';
      log(`screen=${state.screen} day=${state.day} coins=${state.coins}`);
      // Plant a tulip in Spring (bed 0) and a tomato in Winter (bed 12).
      state.selected = 'tulip';
      log(`plant spring tulip: ${plant(state, 0)} crop=${state.beds[0].crop}`);
      state.selected = 'tomato';
      log(`plant winter tomato: ${plant(state, 12)} crop=${state.beds[12].crop}`);
      log(`water bed0: ${water(state, 0)} water=${state.water}`);
      log(`water bed12: ${water(state, 12)}`);
      endDay(state);
      log(`after day1: bed0 stage=${state.beds[0].stage} bed12 withered=${state.beds[12].withered} screen=${state.screen}`);
      nextDay(state);
      log(`day2 screen=${state.screen} day=${state.day} seeds.tomato=${state.seeds.tomato}`);
      // Force bed 0 to ready and harvest it.
      state.beds[0].stage = 4;
      const before = state.coins;
      log(`harvest bed0: +${harvest(state, 0)} coins ${before}->${state.coins}`);
      // Run to the end.
      endDay(state); nextDay(state);
      endDay(state); nextDay(state);
      endDay(state); nextDay(state);
      log(`final screen=${state.screen} day=${state.day} totalEarned=${state.totalEarned}`);
      window.__selftest.done = true;
    } catch (e) {
      window.__selftest.errors.push(String(e && e.message));
      window.__selftest.done = true;
    }
  }, 500);
}

// Staged shots signal readiness for the screenshot driver.
if (staged) window.__shotReady = true;
