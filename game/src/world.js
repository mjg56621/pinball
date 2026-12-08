import {
  BALLS, BALL_SAVE_MS, BUMPER_BOOST, FLIPPER_POWER, FRICTION, GRAVITY, PLUNGER_MAX, RESTITUTION, STEP,
} from './config.js';
import {
  collideBumper, collideFlipper, collideSegment, mul,
} from './physics.js';
import { createTable, launchPosition } from './table.js';
import { sfx } from './audio.js';

export const EVENT_SCORE = 1;
export const EVENT_DRAIN = 2;
export const EVENT_SAVE = 4;
export const EVENT_MULTI = 8;
export const EVENT_OVER = 16;
export const EVENT_BUMPER = 32;

export function createWorld() {
  const table = createTable();
  const state = {
    score: 0,
    balls: BALLS,
    multiplier: 1,
    combo: 0,
    phase: 'ready', // ready | plunging | live | draining | over
    ball: null,
    flash: {},
    message: '',
    messageUntil: 0,
    rampRiding: false,
    rampT: 0,
    time: 0,
    bumperHits: 0,
  };

  function resetBallInPlunger() {
    const p = launchPosition(table);
    state.ball = { p: { x: p.x, y: p.y }, v: { x: 0, y: 0 }, r: p.r };
    state.phase = 'ready';
    state.rampRiding = false;
    table.plunger.charge = 0;
  }

  function newGame() {
    state.score = 0;
    state.balls = BALLS;
    state.multiplier = 1;
    state.combo = 0;
    state.bumperHits = 0;
    state.phase = 'ready';
    state.message = '';
    for (const r of table.rollovers) r.on = false;
    for (const b of table.bumpers) b.lit = 0;
    resetBallInPlunger();
  }

  function addScore(base, tag) {
    const pts = Math.round(base * state.multiplier);
    state.score += pts;
    state.combo += 1;
    if (state.combo > 0 && state.combo % 8 === 0 && state.multiplier < 5) {
      state.multiplier += 1;
      toast(`${state.multiplier}x MULTIPLIER`);
      sfx.multi();
      return EVENT_SCORE | EVENT_MULTI;
    }
    if (tag) table.flash = table.flash || {};
    return EVENT_SCORE;
  }

  function toast(msg) {
    state.message = msg;
    state.messageUntil = state.time + 1.6;
  }

  function armBallSave() {
    table.ballSave.active = true;
    table.ballSave.until = state.time + BALL_SAVE_MS / 1000;
  }

  function updateFlipper(f, pressed, dt) {
    const target = pressed ? f.up : f.rest;
    const speed = pressed ? 18 : 14;
    const prev = f.angle;
    const delta = target - f.angle;
    const step = Math.sign(delta) * Math.min(Math.abs(delta), speed * dt);
    f.angle += step;
    f.omega = (f.angle - prev) / (dt || 1e-6);
    // Add intentional power feel
    if (pressed && Math.abs(delta) > 0.02) f.omega *= 1.4;
  }

  function drainBall() {
    if (table.ballSave.active && state.time < table.ballSave.until) {
      // Kick back up
      state.ball.p.x = table.left + 80;
      state.ball.p.y = table.bottom - 120;
      state.ball.v.x = 80;
      state.ball.v.y = -520;
      table.ballSave.active = false;
      toast('BALL SAVED');
      sfx.save();
      return EVENT_SAVE;
    }
    state.balls -= 1;
    state.multiplier = 1;
    state.combo = 0;
    sfx.drain();
    if (state.balls <= 0) {
      state.phase = 'over';
      state.ball = null;
      return EVENT_DRAIN | EVENT_OVER;
    }
    state.phase = 'draining';
    state.ball = null;
    return EVENT_DRAIN;
  }

  function launch(charge) {
    if (!state.ball || (state.phase !== 'ready' && state.phase !== 'plunging')) return;
    const power = PLUNGER_MAX * Math.max(0.25, Math.min(1, charge));
    // Shoot up the plunger lane; a slight leftward nudge helps enter the playfield at the top.
    state.ball.p.x = table.spawn.x;
    state.ball.p.y = table.spawn.y;
    state.ball.v.x = -20;
    state.ball.v.y = -power;
    state.phase = 'live';
    armBallSave();
    toast('BALL SAVE');
    sfx.launch();
  }

  function step(dt, input) {
    state.time += dt;
    let events = 0;
    updateFlipper(table.flippers.left, input.left, dt);
    updateFlipper(table.flippers.right, input.right, dt);

    if (table.ballSave.active && state.time >= table.ballSave.until) {
      table.ballSave.active = false;
    }

    if (state.phase === 'ready' || state.phase === 'plunging') {
      if (input.plungerCharge > 0) {
        state.phase = 'plunging';
        table.plunger.charge = input.plungerCharge;
        if (state.ball) {
          state.ball.p.y = table.plunger.yMax + input.plungerCharge * 18;
          state.ball.v.x = 0;
          state.ball.v.y = 0;
        }
      }
      if (input.plungerRelease > 0) {
        launch(input.plungerRelease);
      }
      return events;
    }

    if (state.phase === 'draining') {
      // wait for start to serve next ball — handled by main
      return events;
    }

    if (state.phase !== 'live' || !state.ball) return events;

    const ball = state.ball;

    // Ramp ride override
    if (state.rampRiding) {
      state.rampT += dt * 1.35;
      const path = table.ramp.path;
      const max = path.length - 1;
      if (state.rampT >= max) {
        state.rampRiding = false;
        ball.p.x = table.ramp.exit.x;
        ball.p.y = table.ramp.exit.y;
        ball.v.x = 120;
        ball.v.y = 80;
        events |= addScore(500, 'ramp');
        sfx.ramp();
        toast('RAMP +500');
      } else {
        const i = Math.floor(state.rampT);
        const t = state.rampT - i;
        const a = path[i];
        const b = path[Math.min(i + 1, max)];
        ball.p.x = a.x + (b.x - a.x) * t;
        ball.p.y = a.y + (b.y - a.y) * t;
        ball.v.x = 0;
        ball.v.y = 0;
      }
      return events;
    }

    // Integrate
    ball.v.y += GRAVITY * dt;
    ball.v.x *= Math.pow(FRICTION, dt * 60);
    ball.v.y *= Math.pow(FRICTION, dt * 60);
    // Cap speed
    const sp = Math.hypot(ball.v.x, ball.v.y);
    if (sp > 1400) {
      ball.v.x *= 1400 / sp;
      ball.v.y *= 1400 / sp;
    }
    ball.p.x += ball.v.x * dt;
    ball.p.y += ball.v.y * dt;

    // Walls
    for (const w of table.walls) {
      const rest = w.tag === 'lane' ? 0.55 : RESTITUTION;
      if (collideSegment(ball, w.a, w.b, rest)) {
        if (w.tag === 'lane' && Math.hypot(ball.v.x, ball.v.y) > 200) {
          events |= addScore(50, 'lane');
          sfx.lane();
        } else if (Math.hypot(ball.v.x, ball.v.y) > 120) {
          sfx.wall();
        }
      }
    }

    // Slingshots
    for (const s of table.slingshots) {
      if (collideSegment(ball, s.a, s.b, 0.9, 0.01)) {
        ball.v.x += s.n.x * 380;
        ball.v.y += s.n.y * 380;
        events |= addScore(s.score, 'sling');
        sfx.sling();
      }
    }

    // Bumpers
    for (const b of table.bumpers) {
      if (collideBumper(ball, b.p, b.r, BUMPER_BOOST, 0.95)) {
        b.lit = state.time + 0.12;
        state.bumperHits += 1;
        events |= addScore(b.score, 'bumper') | EVENT_BUMPER;
        sfx.bumper();
        if (state.bumperHits % 10 === 0) {
          events |= addScore(250, 'bumperBonus');
          toast('BUMPER BONUS');
          sfx.score();
        }
      }
    }

    // Flippers
    if (collideFlipper(ball, table.flippers.left, 0.55)) {
      if (input.left) ball.v.y -= FLIPPER_POWER * 0.08;
    }
    if (collideFlipper(ball, table.flippers.right, 0.55)) {
      if (input.right) ball.v.y -= FLIPPER_POWER * 0.08;
    }

    // Rollovers
    for (const r of table.rollovers) {
      const dx = ball.p.x - r.x;
      const dy = ball.p.y - r.y;
      if (dx * dx + dy * dy < (r.r + ball.r) * (r.r + ball.r) && ball.v.y > 0) {
        if (!r.on) {
          r.on = true;
          events |= addScore(75, 'roll');
          sfx.lane();
          if (table.rollovers.every((x) => x.on)) {
            for (const x of table.rollovers) x.on = false;
            events |= addScore(1000, 'rollset') | EVENT_MULTI;
            if (state.multiplier < 5) state.multiplier += 1;
            toast('LANES LIT · MULT UP');
            sfx.multi();
          }
        }
      }
    }

    // Ramp entrance
    {
      const e = table.ramp.entrance;
      const dx = ball.p.x - e.x;
      const dy = ball.p.y - e.y;
      if (dx * dx + dy * dy < e.r * e.r && ball.v.y < -80) {
        state.rampRiding = true;
        state.rampT = 0;
        sfx.ramp();
      }
    }

    // Ball save gate: solid shelf while active
    if (table.ballSave.active) {
      const gy = table.ballSave.gateY;
      const x0 = table.flippers.left.pivot.x - 10;
      const x1 = table.flippers.right.pivot.x + 10;
      if (ball.p.y + ball.r > gy && ball.p.y < gy + 24 && ball.p.x > x0 && ball.p.x < x1) {
        if (ball.v.y > 0) {
          ball.p.y = gy - ball.r - 0.5;
          ball.v.y = -Math.abs(ball.v.y) * 0.72 - 80;
          ball.v.x *= 0.9;
        }
      }
    }

    // Drain — only between the flipper tips, below the apron
    if (
      ball.p.y > table.bottom - 2
      && ball.p.x > table.flippers.left.pivot.x + 20
      && ball.p.x < table.flippers.right.pivot.x - 20
    ) {
      events |= drainBall();
    }

    // Plunger-lane exit: only at the top of the lane, feed into the playfield.
    if (
      ball.p.x >= table.laneL - 1 && ball.p.x <= table.laneR + 1
      && ball.p.y <= table.top + 100
    ) {
      ball.p.x = table.right - 36;
      ball.p.y = table.top + 78;
      const speed = Math.max(420, Math.hypot(ball.v.x, ball.v.y));
      ball.v.x = -speed * 0.55;
      ball.v.y = -speed * 0.15;
    } else if (
      // Block falling back into the lane from the playfield (not during ascent).
      ball.p.x > table.laneL - ball.r && ball.p.y > table.top + 110 && ball.v.y > 0
      && ball.p.x < table.laneR + 4
    ) {
      ball.p.x = table.laneL - ball.r - 1;
      ball.v.x = -Math.abs(ball.v.x) * 0.5 - 40;
    }

    // Out of bounds safety
    if (ball.p.x < 0 || ball.p.x > 500 || ball.p.y < -40) {
      ball.p.x = Math.min(table.right - 40, Math.max(table.left + 40, ball.p.x));
      ball.p.y = Math.max(table.top + 60, ball.p.y);
      ball.v.x *= 0.5;
      ball.v.y = Math.abs(ball.v.y) * 0.5;
    }

    return events;
  }

  function serveNextBall() {
    if (state.phase === 'draining' && state.balls > 0) resetBallInPlunger();
  }

  newGame();

  return {
    table,
    state,
    step,
    newGame,
    serveNextBall,
    resetBallInPlunger,
    toast,
  };
}

export { STEP };
