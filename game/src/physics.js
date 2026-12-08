/** Lightweight 2D physics helpers for pinball. */

export function v(x, y) { return { x, y }; }
export function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
export function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
export function mul(a, s) { return { x: a.x * s, y: a.y * s }; }
export function dot(a, b) { return a.x * b.x + a.y * b.y; }
export function len(a) { return Math.hypot(a.x, a.y); }
export function norm(a) {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l };
}

/** Closest point on segment AB to point P. */
export function closestOnSegment(p, a, b) {
  const ab = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / (dot(ab, ab) || 1)));
  return { x: a.x + ab.x * t, y: a.y + ab.y * t, t };
}

/**
 * Resolve circle vs static segment. Returns impulse side-effect via ball mutation,
 * and an optional tag for scoring.
 */
export function collideSegment(ball, a, b, restitution, friction = 0.02) {
  const hit = closestOnSegment(ball.p, a, b);
  const d = sub(ball.p, hit);
  const dist = len(d);
  if (dist >= ball.r || dist < 1e-8) return false;
  const n = norm(d);
  // Push out
  const penetrate = ball.r - dist;
  ball.p.x += n.x * penetrate;
  ball.p.y += n.y * penetrate;
  const vn = dot(ball.v, n);
  if (vn < 0) {
    // Reflect
    ball.v.x -= (1 + restitution) * vn * n.x;
    ball.v.y -= (1 + restitution) * vn * n.y;
    // Tangential friction
    const tx = -n.y, ty = n.x;
    const vt = ball.v.x * tx + ball.v.y * ty;
    ball.v.x -= vt * friction * tx;
    ball.v.y -= vt * friction * ty;
  }
  return true;
}

/** Circle vs circle bumper with outward boost. */
export function collideBumper(ball, c, r, boost, restitution) {
  const d = sub(ball.p, c);
  const dist = len(d);
  const min = ball.r + r;
  if (dist >= min || dist < 1e-8) return false;
  const n = norm(d);
  const penetrate = min - dist;
  ball.p.x += n.x * penetrate;
  ball.p.y += n.y * penetrate;
  const vn = dot(ball.v, n);
  if (vn < 0) {
    ball.v.x -= (1 + restitution) * vn * n.x;
    ball.v.y -= (1 + restitution) * vn * n.y;
  }
  ball.v.x += n.x * boost;
  ball.v.y += n.y * boost;
  return true;
}

/** Flipper as a rotating rod from pivot with angle, length, thickness approx as segment. */
export function flipperEndpoints(f) {
  const a = f.angle;
  const tip = { x: f.pivot.x + Math.cos(a) * f.length, y: f.pivot.y + Math.sin(a) * f.length };
  return { a: { ...f.pivot }, b: tip };
}

export function collideFlipper(ball, f, restitution) {
  const { a, b } = flipperEndpoints(f);
  const hit = closestOnSegment(ball.p, a, b);
  const d = sub(ball.p, hit);
  const dist = len(d);
  // Effective radius: ball + half thickness
  const min = ball.r + f.thickness * 0.5;
  if (dist >= min || dist < 1e-8) return false;
  const n = norm(d);
  // Prefer outward normal relative to flipper face (upward-ish)
  let nx = n.x, ny = n.y;
  // If normal points into table floor direction oddly, keep as is
  const penetrate = min - dist;
  ball.p.x += nx * penetrate;
  ball.p.y += ny * penetrate;

  // Surface velocity at contact from angular velocity
  const rx = hit.x - f.pivot.x;
  const ry = hit.y - f.pivot.y;
  const surface = { x: -f.omega * ry, y: f.omega * rx };
  const rel = { x: ball.v.x - surface.x, y: ball.v.y - surface.y };
  const vn = rel.x * nx + rel.y * ny;
  if (vn < 0) {
    const j = -(1 + restitution) * vn;
    ball.v.x += j * nx;
    ball.v.y += j * ny;
    // Extra kick when flipping up
    if (f.omega !== 0) {
      const kick = Math.abs(f.omega) * f.length * 0.55;
      ball.v.x += nx * kick * 0.15;
      ball.v.y += ny * kick;
    }
  }
  return true;
}
