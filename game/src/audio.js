/** Synthesized SFX via Web Audio. No samples, no copyrighted material. */
let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.22;
  master.connect(ctx.destination);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(v) {
  muted = !!v;
  if (master) master.gain.value = muted ? 0 : 0.22;
}

function beep({ freq = 440, dur = 0.08, type = 'sine', gain = 0.5, slide = 0, delay = 0 }) {
  const c = ensure();
  if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  flip() { beep({ freq: 180, dur: 0.05, type: 'triangle', gain: 0.35, slide: 120 }); },
  bumper() { beep({ freq: 520, dur: 0.07, type: 'square', gain: 0.28, slide: 180 }); },
  sling() { beep({ freq: 280, dur: 0.06, type: 'sawtooth', gain: 0.22, slide: 90 }); },
  wall() { beep({ freq: 140, dur: 0.04, type: 'triangle', gain: 0.12 }); },
  lane() { beep({ freq: 660, dur: 0.09, type: 'sine', gain: 0.3, slide: 200 }); },
  ramp() {
    beep({ freq: 300, dur: 0.12, type: 'sine', gain: 0.25, slide: 400 });
    beep({ freq: 450, dur: 0.14, type: 'triangle', gain: 0.18, slide: 300, delay: 0.05 });
  },
  score() { beep({ freq: 880, dur: 0.1, type: 'sine', gain: 0.25, slide: 100 }); },
  multi() {
    beep({ freq: 523, dur: 0.08, type: 'square', gain: 0.2 });
    beep({ freq: 659, dur: 0.08, type: 'square', gain: 0.2, delay: 0.07 });
    beep({ freq: 784, dur: 0.12, type: 'square', gain: 0.22, delay: 0.14 });
  },
  drain() { beep({ freq: 220, dur: 0.25, type: 'sawtooth', gain: 0.2, slide: -160 }); },
  launch() { beep({ freq: 90, dur: 0.18, type: 'triangle', gain: 0.35, slide: 280 }); },
  save() {
    beep({ freq: 400, dur: 0.1, type: 'sine', gain: 0.25 });
    beep({ freq: 600, dur: 0.14, type: 'sine', gain: 0.25, delay: 0.08 });
  },
  over() {
    beep({ freq: 392, dur: 0.15, type: 'triangle', gain: 0.22, slide: -80 });
    beep({ freq: 311, dur: 0.2, type: 'triangle', gain: 0.2, delay: 0.12, slide: -60 });
    beep({ freq: 233, dur: 0.28, type: 'triangle', gain: 0.2, delay: 0.28, slide: -40 });
  },
  start() {
    beep({ freq: 392, dur: 0.1, type: 'sine', gain: 0.2 });
    beep({ freq: 523, dur: 0.1, type: 'sine', gain: 0.22, delay: 0.08 });
    beep({ freq: 659, dur: 0.16, type: 'sine', gain: 0.24, delay: 0.16 });
  },
};
