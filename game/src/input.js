// Season Quarters — input: keyboard movement and seed selection, mouse
// clicks on beds. Clicks are resolved against the bed grid in state.js,
// never against pixels the renderer owns.

import { bedAtPoint } from './state.js';
import { bedRect } from './config.js';

export function attachInput(canvas, state, hooks) {
  const keys = new Set();
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
    hooks.onKey(e.key.toLowerCase(), keys);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('click', (e) => {
    const p = toCanvas(e);
    const bed = bedAtPoint(p.x, p.y, (i) => {
      const q = Math.floor(i / 4);
      const row = Math.floor((i % 4) / 2);
      const col = i % 2;
      return bedRect(q, col, row);
    });
    hooks.onClick(p, bed);
  });

  return {
    keys,
    /** Move the gardener; called once per frame from the loop. */
    step(dt) {
      const g = state.gardener;
      const speed = 260 * dt;
      let dx = 0, dy = 0;
      if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
      if (keys.has('d') || keys.has('arrowright')) dx += 1;
      if (keys.has('w') || keys.has('arrowup')) dy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) dy += 1;
      if (dx !== 0 || dy !== 0) {
        g.face = dx !== 0 ? dx : g.face;
        g.x = Math.max(70, Math.min(1210, g.x + dx * speed));
        g.y = Math.max(120, Math.min(690, g.y + dy * speed));
      }
      return dx !== 0 || dy !== 0;
    },
  };
}
