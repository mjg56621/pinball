import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Stage deterministic scenes for dossier screenshots (?shot=start|play|end). */
export function stageShot(name, world) {
  world.newGame();
  const t = world.table;
  const s = world.state;

  if (name === 'start') {
    return { screen: SCREEN_TITLE, best: 12500 };
  }

  if (name === 'play') {
    s.phase = 'live';
    s.score = 8750;
    s.balls = 2;
    s.multiplier = 3;
    s.time = 12;
    s.message = 'RAMP +500';
    s.messageUntil = 100;
    t.rollovers[0].on = true;
    t.rollovers[1].on = true;
    t.bumpers[0].lit = 100;
    t.ballSave.active = true;
    t.ballSave.until = 100;
    s.ball = {
      p: { x: t.left + 160, y: t.top + 280 },
      v: { x: 120, y: -200 },
      r: 9.2,
    };
    t.flippers.left.angle = t.flippers.left.up;
    t.flippers.right.angle = t.flippers.right.rest;
    return { screen: SCREEN_PLAY, best: 15200 };
  }

  if (name === 'action') {
    s.phase = 'live';
    s.score = 21400;
    s.balls = 1;
    s.multiplier = 4;
    s.time = 40;
    s.rampRiding = true;
    s.rampT = 1.6;
    t.rollovers.forEach((r) => { r.on = true; });
    s.ball = {
      p: { ...t.ramp.path[1] },
      v: { x: 0, y: 0 },
      r: 9.2,
    };
    return { screen: SCREEN_PLAY, best: 22000 };
  }

  // end
  s.phase = 'over';
  s.score = 28640;
  s.balls = 0;
  s.multiplier = 5;
  s.ball = null;
  return { screen: SCREEN_OVER, best: 28640 };
}
