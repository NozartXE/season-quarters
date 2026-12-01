// Season Quarters — canvas renderer. One plot, four season pockets, one
// continuous dirt path and one fence frame, so the four palettes read as
// rooms in one garden. All drawing is canvas primitives; no assets, no
// network. Deterministic: decor positions come from a seeded generator,
// so the same shot always renders the same frame.

import { VIEW, PLOT, PATH, SEASONS, CROPS, QUAD_CROP, MAX_STAGE, bedRect } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, colour, weight = 'bold', align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, "DejaVu Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---- the plot -----------------------------------------------------------

function quadrantRect(q) {
  const x0 = q % 2 === 0 ? PLOT.x : PLOT.x + 630;
  const y0 = q < 2 ? PLOT.y : PLOT.y + 340;
  return { x: x0, y: y0, w: 570, h: q < 2 ? 280 : 260 };
}

function drawFence(ctx) {
  // One shared wooden fence frame around the whole plot.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.strokeRect(PLOT.x - 14, PLOT.y - 14, PLOT.w + 28, PLOT.h + 28);
  ctx.strokeStyle = '#a9743c';
  ctx.lineWidth = 5;
  ctx.strokeRect(PLOT.x - 14, PLOT.y - 14, PLOT.w + 28, PLOT.h + 28);
  // Posts at corners and midpoints.
  const posts = [
    [PLOT.x - 14, PLOT.y - 14], [PLOT.x + PLOT.w + 14, PLOT.y - 14],
    [PLOT.x - 14, PLOT.y + PLOT.h / 2], [PLOT.x + PLOT.w + 14, PLOT.y + PLOT.h / 2],
    [PLOT.x - 14, PLOT.y + PLOT.h + 14], [PLOT.x + PLOT.w + 14, PLOT.y + PLOT.h + 14],
  ];
  for (const [px, py] of posts) {
    ctx.fillStyle = '#7a4c22';
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath();
    ctx.arc(px - 3, py - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'SEASON QUARTERS', PLOT.x + PLOT.w / 2, PLOT.y - 34, 22, '#5b3a1e', 'bold', 'center');
}

function drawPath(ctx) {
  // One continuous dirt path: a cross through the middle of the plot,
  // the same soil texture in every quadrant it joins.
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(PATH.v.x, PLOT.y, PATH.v.w, PLOT.h);
  ctx.fillRect(PLOT.x, PATH.h.y, PLOT.w, PATH.h.h);
  // Edge stones along the path.
  ctx.fillStyle = '#a8814e';
  for (let y = PLOT.y + 8; y < PLOT.y + PLOT.h; y += 34) {
    ctx.beginPath(); ctx.arc(PATH.v.x - 4, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(PATH.v.x + PATH.v.w + 4, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  for (let x = PLOT.x + 8; x < PLOT.x + PLOT.w; x += 34) {
    ctx.beginPath(); ctx.arc(x, PATH.h.y - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, PATH.h.y + PATH.h.h + 4, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Pebbles in the dirt, seeded so they never move between frames.
  const rng = mulberry32(41);
  ctx.fillStyle = '#b98f5c';
  for (let i = 0; i < 90; i += 1) {
    const onV = rng() < 0.5;
    const px = onV ? PATH.v.x + 6 + rng() * (PATH.v.w - 12) : PLOT.x + rng() * PLOT.w;
    const py = onV ? PLOT.y + rng() * PLOT.h : PATH.h.y + 6 + rng() * (PATH.h.h - 12);
    ctx.beginPath();
    ctx.ellipse(px, py, 3 + rng() * 3, 2 + rng() * 2, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre circle where the paths meet — the gardener's roundabout.
  ctx.fillStyle = '#b98f5c';
  ctx.beginPath(); ctx.arc(640, 406, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8814e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 406, 34, 0, Math.PI * 2); ctx.stroke();
}

// ---- plants: one shape set, four palette/stage variants -----------------

function drawPlant(ctx, x, y, cropId, stage, withered) {
  const crop = CROPS[cropId];
  const s = SEASONS[['spring', 'summer', 'autumn', 'winter'].indexOf(crop.season)];
  if (withered) {
    // Grey, drooped, unmistakable: the wrong-season cost.
    ctx.strokeStyle = '#8a8a7a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 8, y - 12, x - 14, y - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6, y - 10, x + 10, y - 4); ctx.stroke();
    ctx.fillStyle = '#9a9a8a';
    ctx.beginPath(); ctx.ellipse(x - 14, y - 8, 7, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 10, y - 4, 6, 3, 0.6, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (stage === 0) {
    // Seed dots: light on Winter's dark soil, dark everywhere else.
    ctx.fillStyle = cropId === 'frostberry' ? '#d8e4ef' : '#3a2a18';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.arc(x + dx, y - 2, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // Stem.
  const h = stage === 1 ? 12 : stage === 2 ? 22 : stage === 3 ? 30 : 34;
  ctx.strokeStyle = s.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  // Leaves.
  ctx.fillStyle = s.leaf;
  const leaf = (lx, ly, ang, len) => {
    ctx.beginPath();
    ctx.ellipse(lx, ly, len, len * 0.45, ang, 0, Math.PI * 2);
    ctx.fill();
  };
  if (stage === 1) { leaf(x - 7, y - 8, -0.7, 7); leaf(x + 7, y - 8, 0.7, 7); return; }
  leaf(x - 9, y - 12, -0.7, 9); leaf(x + 9, y - 12, 0.7, 9);
  if (stage === 2) { leaf(x - 8, y - 22, -0.9, 8); leaf(x + 8, y - 22, 0.9, 8); return; }
  leaf(x - 8, y - 24, -0.9, 8); leaf(x + 8, y - 24, 0.9, 8);
  const topY = y - h;
  if (stage === 3) {
    // Bud / flower.
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.arc(x, topY - 4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 3, topY - 6, 2.5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Stage 4: the fruit / bloom, big and crop-coloured.
  if (cropId === 'tulip') {
    ctx.fillStyle = crop.fruit;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, topY - 8, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(x, topY - 12, 3, 0, Math.PI * 2); ctx.fill();
  } else if (cropId === 'tomato') {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-10, -4], [8, -8], [0, -14]]) {
      ctx.beginPath(); ctx.arc(x + dx, topY + dy, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2f7d2a';
    ctx.beginPath(); ctx.arc(x, topY - 14, 3, 0, Math.PI * 2); ctx.fill();
  } else if (cropId === 'pumpkin') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(x, topY - 6, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c85a00';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 6, topY - 16); ctx.lineTo(x - 6, topY + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 6, topY - 16); ctx.lineTo(x + 6, topY + 4); ctx.stroke();
  } else {
    // Frostberry: icy blue clusters.
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-9, -2], [9, -2], [0, -10], [-4, -12], [5, -12]]) {
      ctx.beginPath(); ctx.arc(x + dx, topY + dy, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 9, topY - 4, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBed(ctx, bed, rect, season, opts = {}) {
  // Soil.
  ctx.fillStyle = season.soil;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (const fy of [rect.y + 36, rect.y + 72]) {
    ctx.beginPath(); ctx.moveTo(rect.x + 10, fy); ctx.lineTo(rect.x + rect.w - 10, fy); ctx.stroke();
  }
  // Plants: three in a row, same spots in every shot.
  const pxs = [rect.x + 52, rect.x + rect.w / 2, rect.x + rect.w - 52];
  for (const px of pxs) {
    drawPlant(ctx, px, rect.y + rect.h - 16, bed.crop ?? QUAD_CROP[bed.q], bed.stage, bed.withered);
  }
  if (bed.withered) {
    ctx.fillStyle = '#5a3a3a';
    rr(ctx, rect.x + rect.w - 108, rect.y + 6, 102, 22, 6);
    ctx.fill();
    text(ctx, 'WITHERED', rect.x + rect.w - 57, rect.y + 18, 12, '#ffd9d9', 'bold', 'center');
  } else if (bed.crop && bed.stage === MAX_STAGE && opts.showPayoff) {
    const crop = CROPS[bed.crop];
    const label = `${crop.name.toUpperCase()} +${crop.sell}c`;
    ctx.font = 'bold 12px system-ui, "DejaVu Sans", sans-serif';
    const w = Math.ceil(ctx.measureText(label).width) + 18;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    rr(ctx, rect.x + 8, rect.y + 6, w, 22, 6);
    ctx.fill();
    text(ctx, label, rect.x + 8 + w / 2, rect.y + 18, 12, '#2c5a1e', 'bold', 'center');
  }
  if (bed.watered) {
    // Damp soil sheen.
    ctx.fillStyle = 'rgba(40,90,160,0.18)';
    rr(ctx, rect.x + 4, rect.y + rect.h - 14, rect.w - 8, 10, 5);
    ctx.fill();
  }
}

// ---- season dressing -----------------------------------------------------

function drawSeasonDressing(ctx, q, seed) {
  const season = SEASONS[q];
  const r = quadrantRect(q);
  const rng = mulberry32(seed * 100 + q * 17 + 5);
  ctx.fillStyle = season.accent;
  if (q === 0) {
    // Spring petals drifting.
    for (let i = 0; i < 10; i += 1) {
      const px = r.x + 20 + rng() * (r.w - 40);
      const py = r.y + 10 + rng() * (r.h - 20);
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.ellipse(px, py, 6, 4, rng() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (q === 1) {
    // Summer sun + butterfly.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(r.x + r.w - 34, r.y + 30, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f0b90b';
    ctx.lineWidth = 3;
    for (let a = 0; a < 8; a += 1) {
      const an = (a / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(r.x + r.w - 34 + Math.cos(an) * 20, r.y + 30 + Math.sin(an) * 20);
      ctx.lineTo(r.x + r.w - 34 + Math.cos(an) * 27, r.y + 30 + Math.sin(an) * 27);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff9ecf';
    const bx = r.x + 90 + rng() * 60, by = r.y + 40 + rng() * 30;
    ctx.beginPath(); ctx.ellipse(bx - 5, by, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx + 5, by, 6, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (q === 2) {
    // Autumn leaves falling.
    ctx.fillStyle = season.accentDark;
    for (let i = 0; i < 10; i += 1) {
      const px = r.x + 20 + rng() * (r.w - 40);
      const py = r.y + 10 + rng() * (r.h - 20);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rng() * 3);
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }
  } else {
    // Winter snowflakes.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 12; i += 1) {
      const px = r.x + 20 + rng() * (r.w - 40);
      const py = r.y + 10 + rng() * (r.h - 20);
      ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Season label tab on each quadrant.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  rr(ctx, r.x + 10, r.y + 8, 92, 24, 7);
  ctx.fill();
  text(ctx, season.name, r.x + 56, r.y + 21, 13, '#3a2a18', 'bold', 'center');
}

// ---- the gardener ---------------------------------------------------------

function drawGardener(ctx, x, y, face, watering) {
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(x, y - 46, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 48, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c9a13a';
  ctx.fillRect(x - 11, y - 50, 22, 4);
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(x, y - 34, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.arc(x + face * 4, y - 35, 1.8, 0, Math.PI * 2); ctx.fill();
  // Body: green overalls.
  ctx.fillStyle = '#3f7d3a';
  rr(ctx, x - 13, y - 24, 26, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#f2e6c8';
  ctx.fillRect(x - 13, y - 24, 26, 8);
  // Legs.
  ctx.fillStyle = '#5b4632';
  ctx.fillRect(x - 11, y + 6, 9, 12);
  ctx.fillRect(x + 2, y + 6, 9, 12);
  // Arm + watering can in hand.
  const cx = x + face * 16;
  ctx.strokeStyle = '#3f7d3a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + face * 10, y - 14); ctx.lineTo(cx, y - 6); ctx.stroke();
  ctx.fillStyle = '#7fa3a8';
  rr(ctx, cx - 2, y - 16, 22, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#5d7f84';
  ctx.fillRect(cx + 18, y - 14, 12, 5);
  ctx.fillStyle = '#5d7f84';
  ctx.beginPath(); ctx.arc(cx - 4, y - 12, 4, 0, Math.PI * 2); ctx.fill();
  // Spout + water drops when watering — they follow the facing.
  ctx.strokeStyle = '#7fa3a8';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx + face * 18, y - 12); ctx.lineTo(cx + face * 30, y - 2); ctx.stroke();
  if (watering) {
    ctx.fillStyle = '#6fb7ff';
    for (const [dx, dy] of [[32, 4], [38, 12], [30, 16], [42, 20]]) {
      ctx.beginPath(); ctx.arc(cx + face * dx, y + dy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---- HUD ------------------------------------------------------------------

function drawCalendar(ctx, day) {
  const x = 1000, y = 14, w = 266, h = 66;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
  text(ctx, 'SEASON CALENDAR', x + 12, y + 14, 11, '#8a6a3a', 'bold');
  const cw = 58;
  for (let i = 0; i < 4; i += 1) {
    const s = SEASONS[i];
    const cx = x + 10 + i * (cw + 5);
    const cy = y + 26;
    ctx.fillStyle = s.accent;
    rr(ctx, cx, cy, cw, 34, 6);
    ctx.fill();
    if (i === day - 1) {
      ctx.strokeStyle = '#2c5a1e';
      ctx.lineWidth = 3;
      rr(ctx, cx - 2, cy - 2, cw + 4, 38, 7);
      ctx.stroke();
    }
    text(ctx, s.short, cx + cw / 2, cy + 11, 11, '#fff', 'bold', 'center');
    text(ctx, `DAY ${i + 1}`, cx + cw / 2, cy + 25, 9, '#fff', 'bold', 'center');
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#f7efdc';
  ctx.fillRect(0, 0, VIEW.w, 88);
  ctx.fillStyle = '#e8d9b8';
  ctx.fillRect(0, 86, VIEW.w, 2);
  text(ctx, `DAY ${state.day} / 4`, 24, 30, 24, '#3a2a18');
  // Coin.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(24, 58, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a13a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(24, 58, 11, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', 24, 59, 12, '#8a6a1e', 'bold', 'center');
  text(ctx, `${state.coins} coins`, 42, 58, 18, '#3a2a18');
  // Water gauge.
  text(ctx, 'WATER', 190, 58, 14, '#3a5a7a');
  ctx.fillStyle = '#cfe4ef';
  rr(ctx, 250, 48, 110, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#4a90d9';
  rr(ctx, 250, 48, Math.round(110 * (state.water / 10)), 16, 8);
  ctx.fill();
  text(ctx, `${state.water}/10`, 372, 58, 13, '#3a5a7a');
  drawCalendar(ctx, state.day);
  // Message line under the bar.
  if (state.message) {
    text(ctx, state.message, VIEW.w / 2, 84, 13, '#5b3a1e', 'bold', 'center');
  }
}

function drawInventory(ctx, state) {
  const y = 712, h = 76;
  ctx.fillStyle = '#f7efdc';
  ctx.fillRect(0, y, VIEW.w, h);
  ctx.fillStyle = '#e8d9b8';
  ctx.fillRect(0, y, VIEW.w, 2);
  text(ctx, 'SEEDS', 24, y + 16, 12, '#8a6a3a', 'bold');
  const crops = ['tulip', 'tomato', 'pumpkin', 'frostberry'];
  crops.forEach((c, i) => {
    const x = 24 + i * 150;
    const crop = CROPS[c];
    const sel = state.selected === c;
    ctx.fillStyle = sel ? '#fff3c4' : '#fff';
    rr(ctx, x, y + 26, 138, 40, 8);
    ctx.fill();
    ctx.strokeStyle = sel ? '#c9a13a' : '#d9c9a8';
    ctx.lineWidth = sel ? 3 : 1.5;
    rr(ctx, x, y + 26, 138, 40, 8);
    ctx.stroke();
    ctx.fillStyle = crop.colour;
    ctx.beginPath(); ctx.arc(x + 18, y + 46, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} x${state.seeds[c]}`, x + 32, y + 40, 13, '#3a2a18');
    text(ctx, `${crop.seedPrice}c seed`, x + 32, y + 56, 10, '#8a6a3a');
  });
  text(ctx, 'HARVEST', 660, y + 16, 12, '#8a6a3a', 'bold');
  crops.forEach((c, i) => {
    const x = 660 + i * 150;
    const crop = CROPS[c];
    ctx.fillStyle = '#fff';
    rr(ctx, x, y + 26, 138, 40, 8);
    ctx.fill();
    ctx.strokeStyle = '#d9c9a8';
    ctx.lineWidth = 1.5;
    rr(ctx, x, y + 26, 138, 40, 8);
    ctx.stroke();
    // Basket.
    ctx.fillStyle = '#a9743c';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 40); ctx.lineTo(x + 28, y + 40);
    ctx.lineTo(x + 25, y + 58); ctx.lineTo(x + 11, y + 58);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 14, y + 38, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 22, y + 38, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} x${state.harvest[c]}`, x + 34, y + 46, 13, '#3a2a18');
  });
  text(ctx, '1-4 seed · click bed to plant · W water · E harvest · ENTER end day', 1256, y + 16, 12, '#8a6a3a', 'bold', 'right');
}

// ---- full frames -----------------------------------------------------------

export function drawGame(ctx, state, opts = {}) {
  const seed = opts.seed ?? 7;
  // Lawn backdrop.
  ctx.fillStyle = '#dcecc8';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Quadrant grass.
  for (let q = 0; q < 4; q += 1) {
    const r = quadrantRect(q);
    ctx.fillStyle = SEASONS[q].grass;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    // Mow stripes.
    ctx.fillStyle = SEASONS[q].grassDark;
    for (let i = 0; i < 4; i += 1) {
      if (i % 2 === 0) ctx.fillRect(r.x, r.y + i * 70, r.w, 35);
    }
    drawSeasonDressing(ctx, q, seed);
  }
  drawPath(ctx);
  drawFence(ctx);
  // Beds, identical positions in every shot.
  for (let q = 0; q < 4; q += 1) {
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 2; col += 1) {
        const idx = q * 4 + row * 2 + col;
        drawBed(ctx, state.beds[idx], bedRect(q, col, row), SEASONS[q], opts);
      }
    }
  }
  // Gardener.
  const g = state.gardener;
  drawGardener(ctx, g.x, g.y, g.face, opts.watering ?? false);
  drawTopBar(ctx, state);
  drawInventory(ctx, state);
  if (opts.banner) {
    ctx.fillStyle = 'rgba(40,30,10,0.55)';
    ctx.fillRect(0, 300, VIEW.w, 110);
    text(ctx, opts.banner, VIEW.w / 2, 335, 34, '#fff', 'bold', 'center');
    if (opts.sub) text(ctx, opts.sub, VIEW.w / 2, 375, 18, '#ffe9a8', 'bold', 'center');
  }
  if (opts.tag) {
    ctx.font = 'bold 15px system-ui, "DejaVu Sans", sans-serif';
    const w = Math.ceil(ctx.measureText(opts.tag).width) + 36;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    rr(ctx, VIEW.w / 2 - w / 2, 130, w, 30, 8);
    ctx.fill();
    text(ctx, opts.tag, VIEW.w / 2, 146, 15, '#5b3a1e', 'bold', 'center');
  }
}

export function drawTitle(ctx, state) {
  drawGame(ctx, state, { seed: 7 });
  ctx.fillStyle = 'rgba(30,40,20,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#fff8e6';
  rr(ctx, 290, 180, 700, 380, 18);
  ctx.fill();
  ctx.strokeStyle = '#c9a13a';
  ctx.lineWidth = 4;
  rr(ctx, 290, 180, 700, 380, 18);
  ctx.stroke();
  text(ctx, 'SEASON QUARTERS', 640, 250, 46, '#3a5a1e', 'bold', 'center');
  text(ctx, 'One garden. Four seasons. All at once.', 640, 300, 20, '#5b3a1e', 'bold', 'center');
  text(ctx, 'Spring, Summer, Autumn and Winter share one plot.', 640, 340, 16, '#6a5a42');
  text(ctx, 'Plant each crop in its own season\'s quarter —', 640, 368, 16, '#6a5a42');
  text(ctx, 'a tomato in Winter withers by dawn.', 640, 392, 16, '#6a5a42');
  text(ctx, 'WASD move · 1-4 seeds · click plant · W water · E harvest', 640, 440, 15, '#3a5a1e', 'bold', 'center');
  text(ctx, 'ENTER end day · 4 days, 4 seasons, 1 harvest', 640, 470, 15, '#3a5a1e', 'bold', 'center');
  text(ctx, 'CLICK or press ENTER to start', 640, 520, 18, '#c96a1e', 'bold', 'center');
}
