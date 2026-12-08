import { W, H, BALL_R } from './config.js';

/** Build the static Lumen table geometry. Portrait playfield with plunger lane. */
export function createTable() {
  const left = 28;
  const right = W - 56; // leave plunger lane
  const top = 36;
  const bottom = H - 36;
  const laneL = W - 48;
  const laneR = W - 16;

  const walls = [];

  // Left wall full height to flipper shelter
  walls.push({ a: { x: left, y: top + 50 }, b: { x: left, y: bottom - 90 }, tag: 'wall' });

  // Right playfield wall (opens near top for plunger entry)
  walls.push({ a: { x: right, y: top + 110 }, b: { x: right, y: bottom - 90 }, tag: 'wall' });

  // Top arch
  walls.push(
    { a: { x: left, y: top + 50 }, b: { x: left + 36, y: top }, tag: 'wall' },
    { a: { x: left + 36, y: top }, b: { x: right - 20, y: top }, tag: 'wall' },
    { a: { x: right - 20, y: top }, b: { x: laneR, y: top + 36 }, tag: 'wall' },
  );

  // Plunger lane outer walls — open at top into playfield (no crossbar)
  walls.push(
    { a: { x: laneL, y: top + 110 }, b: { x: laneL, y: bottom - 20 }, tag: 'wall' },
    { a: { x: laneR, y: top + 36 }, b: { x: laneR, y: bottom - 20 }, tag: 'wall' },
    { a: { x: laneL, y: bottom - 20 }, b: { x: laneR, y: bottom - 20 }, tag: 'wall' },
  );

  // Soft kicker / guide from lane into upper playfield
  walls.push(
    { a: { x: laneL, y: top + 110 }, b: { x: right - 8, y: top + 70 }, tag: 'wall' },
    { a: { x: right - 8, y: top + 70 }, b: { x: right - 40, y: top + 40 }, tag: 'wall' },
  );

  // Flipper shelters / inlanes
  walls.push(
    { a: { x: left, y: bottom - 90 }, b: { x: left + 70, y: bottom - 30 }, tag: 'wall' },
    { a: { x: right, y: bottom - 90 }, b: { x: right - 70, y: bottom - 30 }, tag: 'wall' },
    { a: { x: left + 70, y: bottom - 30 }, b: { x: left + 95, y: bottom - 8 }, tag: 'wall' },
    { a: { x: right - 70, y: bottom - 30 }, b: { x: right - 95, y: bottom - 8 }, tag: 'wall' },
  );

  // Center guide above drain
  walls.push(
    { a: { x: W / 2 - 16, y: bottom - 72 }, b: { x: W / 2, y: bottom - 56 }, tag: 'wall' },
    { a: { x: W / 2 + 16, y: bottom - 72 }, b: { x: W / 2, y: bottom - 56 }, tag: 'wall' },
  );

  // Left upper lane rails
  walls.push(
    { a: { x: left + 8, y: top + 130 }, b: { x: left + 58, y: top + 78 }, tag: 'lane' },
    { a: { x: left + 58, y: top + 78 }, b: { x: left + 105, y: top + 58 }, tag: 'lane' },
  );

  // Ramp
  const ramp = {
    entrance: { x: left + 55, y: H * 0.52, r: 24 },
    path: [
      { x: left + 55, y: H * 0.52 },
      { x: left + 95, y: H * 0.42 },
      { x: left + 150, y: H * 0.32 },
      { x: left + 210, y: H * 0.25 },
      { x: W / 2 + 30, y: H * 0.21 },
    ],
    exit: { x: W / 2 + 50, y: H * 0.28 },
  };
  for (let i = 0; i < ramp.path.length - 1; i++) {
    const p0 = ramp.path[i];
    const p1 = ramp.path[i + 1];
    const dx = p1.x - p0.x, dy = p1.y - p0.y;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L * 10, ny = dx / L * 10;
    walls.push({ a: { x: p0.x + nx, y: p0.y + ny }, b: { x: p1.x + nx, y: p1.y + ny }, tag: 'rampRail' });
  }

  const bumpers = [
    { p: { x: W / 2 - 16, y: top + 155 }, r: 22, score: 100, hue: 0, lit: 0 },
    { p: { x: W / 2 - 78, y: top + 218 }, r: 20, score: 100, hue: 1, lit: 0 },
    { p: { x: W / 2 + 48, y: top + 212 }, r: 20, score: 100, hue: 2, lit: 0 },
  ];

  const slingshots = [
    {
      a: { x: left + 28, y: bottom - 165 },
      b: { x: left + 98, y: bottom - 102 },
      n: { x: 0.75, y: -0.35 },
      score: 25,
    },
    {
      a: { x: right - 28, y: bottom - 165 },
      b: { x: right - 98, y: bottom - 102 },
      n: { x: -0.75, y: -0.35 },
      score: 25,
    },
  ];

  const rollovers = [
    { x: left + 118, y: top + 50, r: 10, id: 'A', on: false },
    { x: left + 158, y: top + 44, r: 10, id: 'B', on: false },
    { x: left + 198, y: top + 44, r: 10, id: 'C', on: false },
    { x: left + 238, y: top + 50, r: 10, id: 'D', on: false },
  ];

  const flippers = {
    left: {
      pivot: { x: left + 100, y: bottom - 40 },
      length: 70,
      thickness: 12,
      rest: -0.42,
      up: -0.98,
      angle: -0.42,
      omega: 0,
      side: 'left',
    },
    right: {
      pivot: { x: right - 100, y: bottom - 40 },
      length: 70,
      thickness: 12,
      rest: Math.PI + 0.42,
      up: Math.PI + 0.98,
      angle: Math.PI + 0.42,
      omega: 0,
      side: 'right',
    },
  };

  const ballSave = { active: false, until: 0, gateY: bottom - 14 };
  const plunger = { x: (laneL + laneR) / 2, yMin: bottom - 40, yMax: bottom - 24, charge: 0 };
  const spawn = { x: (laneL + laneR) / 2, y: bottom - 55 };

  return {
    left, right, top, bottom, laneL, laneR,
    walls, bumpers, slingshots, rollovers, ramp, flippers, ballSave, plunger, spawn,
  };
}

export function launchPosition(table) {
  return { x: table.spawn.x, y: table.spawn.y, r: BALL_R };
}
