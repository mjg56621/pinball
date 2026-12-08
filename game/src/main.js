import { BEST_KEY, STEP } from './config.js';
import { unlockAudio, setMuted, sfx } from './audio.js';
import { ACTION_MUTE, ACTION_PAUSE, ACTION_START, createInput } from './input.js';
import { createWorld } from './world.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const touch = document.getElementById('touch');
const world = createWorld();
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private mode */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, touch);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let muted = false;
  let accumulator = 0;
  let last = performance.now();
  let frames = 0;
  let fpsT = performance.now();
  window.__lumenStats = { fps: 60, errors: [] };
  window.__lumenDebug = () => ({ score: world.state.score, phase: world.state.phase, balls: world.state.balls, ball: world.state.ball && { x: world.state.ball.p.x, y: world.state.ball.p.y, vx: world.state.ball.v.x, vy: world.state.ball.v.y } });

  function announce(msg) { status.textContent = msg; }

  function startOrServe() {
    unlockAudio();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      world.newGame();
      screen = SCREEN_PLAY;
      sfx.start();
      announce('Hold ↓ to charge plunger, release to launch. Flippers ← →');
      return;
    }
    if (world.state.phase === 'draining') {
      world.serveNextBall();
      announce(`Ball ${4 - world.state.balls} ready. Charge plunger.`);
    }
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    sfx.over();
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = !muted;
      setMuted(muted);
      announce(muted ? 'Muted' : 'Sound on');
    }
    if (actions & ACTION_START) startOrServe();
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused');
    } else if (actions & (ACTION_PAUSE | ACTION_START) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    frames += 1;
    if (now - fpsT >= 1000) {
      window.__lumenStats.fps = frames;
      frames = 0;
      fpsT = now;
    }
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    const sample = input.sample();
    // Flip sound edges
    if (!frame._l && sample.left) sfx.flip();
    if (!frame._r && sample.right) sfx.flip();
    frame._l = sample.left;
    frame._r = sample.right;

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const ev = world.step(STEP, sample);
        if (ev & 16) endGame(); // EVENT_OVER
        else if ((ev & 2) && world.state.phase === 'draining') {
          announce('Ball drained. Tap or Space for next ball.');
        }
        accumulator -= STEP;
        // only apply plunger release once
        sample.plungerRelease = 0;
      }
    } else {
      accumulator = 0;
      // Idle ambient motion on title: nudge flippers visually
      if (screen === SCREEN_TITLE) {
        world.table.flippers.left.angle = world.table.flippers.left.rest + Math.sin(now / 700) * 0.05;
        world.table.flippers.right.angle = world.table.flippers.right.rest - Math.sin(now / 700) * 0.05;
      }
    }
    renderer.draw(world, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused');
    }
  });
  window.addEventListener('error', (e) => {
    window.__lumenStats.errors.push(String(e.message || e.error || e));
  });
  window.addEventListener('unhandledrejection', (e) => {
    window.__lumenStats.errors.push(String(e.reason || e));
  });

  announce('Lumen Pinball. Press Space or tap to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
