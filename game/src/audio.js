// Season Quarters — sound: tiny WebAudio blips, synthesised at play
// time. No audio files, no network. Silent until the first user gesture.

let ctx = null;

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function blip(freq, dur, type = 'sine', vol = 0.08) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

export const sfx = {
  plant() { blip(520, 0.12, 'sine'); setTimeout(() => blip(660, 0.1, 'sine'), 70); },
  water() { blip(300, 0.2, 'triangle', 0.06); setTimeout(() => blip(240, 0.2, 'triangle', 0.05), 90); },
  harvest() { blip(660, 0.1, 'sine'); setTimeout(() => blip(880, 0.14, 'sine'), 80); },
  wither() { blip(180, 0.3, 'sawtooth', 0.04); },
  day() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'sine'), i * 110)); },
  error() { blip(140, 0.15, 'square', 0.04); },
  click() { blip(440, 0.06, 'sine', 0.05); },
};
