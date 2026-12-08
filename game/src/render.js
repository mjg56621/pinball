import { H, SUBTITLE, TITLE, W } from './config.js';
import { flipperEndpoints } from './physics.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const C = {
  bg0: '#070a12',
  bg1: '#0d1524',
  play: '#101a2c',
  rail: '#7ec8e3',
  railDim: '#2a4a5e',
  amber: '#f0a45d',
  coral: '#e5736a',
  mint: '#6dcfb4',
  text: '#e8eef7',
  muted: '#8b9bb4',
  bumper: ['#5ec8ff', '#ffb454', '#ff7a90'],
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1;
  let cssW = 0;
  let cssH = 0;
  let scale = 1;
  let ox = 0;
  let oy = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = window.innerWidth;
    cssH = window.innerHeight;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    scale = Math.min(cssW / W, cssH / H) * 0.96;
    ox = (cssW - W * scale) / 2;
    oy = (cssH - H * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function frame() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // backdrop
    const g = ctx.createLinearGradient(0, 0, 0, cssH);
    g.addColorStop(0, C.bg0);
    g.addColorStop(1, C.bg1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
  }

  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawTable(table, time) {
    // Cabinet
    roundRect(8, 8, W - 16, H - 16, 28);
    ctx.fillStyle = '#0a1220';
    ctx.fill();
    ctx.strokeStyle = 'rgba(126,200,227,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Playfield
    roundRect(table.left - 6, table.top - 6, table.right - table.left + 12, table.bottom - table.top + 18, 18);
    const pg = ctx.createLinearGradient(0, table.top, 0, table.bottom);
    pg.addColorStop(0, '#152238');
    pg.addColorStop(1, '#0c1524');
    ctx.fillStyle = pg;
    ctx.fill();

    // Soft vignette grid
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = C.rail;
    ctx.lineWidth = 1;
    for (let y = table.top + 20; y < table.bottom; y += 28) {
      ctx.beginPath();
      ctx.moveTo(table.left + 8, y);
      ctx.lineTo(table.right - 8, y);
      ctx.stroke();
    }
    ctx.restore();

    // Plunger lane fill
    ctx.fillStyle = '#0a1422';
    ctx.fillRect(table.laneL, table.top + 80, table.laneR - table.laneL, table.bottom - 20 - (table.top + 80));

    // Walls
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const w of table.walls) {
      ctx.beginPath();
      ctx.moveTo(w.a.x, w.a.y);
      ctx.lineTo(w.b.x, w.b.y);
      if (w.tag === 'lane') {
        ctx.strokeStyle = C.mint;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.85;
      } else if (w.tag === 'rampRail') {
        ctx.strokeStyle = C.amber;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.55;
      } else {
        ctx.strokeStyle = C.rail;
        ctx.lineWidth = 5;
        ctx.globalAlpha = 0.9;
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Ramp path glow
    ctx.beginPath();
    table.ramp.path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = 'rgba(240,164,93,0.35)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 3;
    ctx.stroke();
    // entrance
    ctx.beginPath();
    ctx.arc(table.ramp.entrance.x, table.ramp.entrance.y, table.ramp.entrance.r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(240,164,93,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Slingshots
    for (const s of table.slingshots) {
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y);
      ctx.lineTo(s.b.x, s.b.y);
      ctx.strokeStyle = C.coral;
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    // Bumpers
    for (const b of table.bumpers) {
      const lit = b.lit && b.lit > time;
      const col = C.bumper[b.hue % 3];
      ctx.beginPath();
      ctx.arc(b.p.x, b.p.y, b.r + 4, 0, Math.PI * 2);
      ctx.fillStyle = lit ? col : 'rgba(126,200,227,0.12)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(b.p.x, b.p.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = '#152033';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = lit ? 4 : 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.p.x, b.p.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }

    // Rollovers
    for (const r of table.rollovers) {
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.fillStyle = r.on ? C.mint : 'rgba(109,207,180,0.15)';
      ctx.fill();
      ctx.strokeStyle = C.mint;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = r.on ? '#062018' : C.muted;
      ctx.font = '700 10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.id, r.x, r.y + 0.5);
    }

    // Ball save gate
    if (table.ballSave.active) {
      ctx.fillStyle = 'rgba(109,207,180,0.55)';
      ctx.fillRect(table.left + 95, table.ballSave.gateY - 3, table.right - table.left - 190, 6);
      ctx.fillStyle = C.mint;
      ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BALL SAVE', W / 2 - 10, table.ballSave.gateY - 10);
    }

    // Flippers
    for (const f of [table.flippers.left, table.flippers.right]) {
      const { a, b } = flipperEndpoints(f);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = '#d7e6f7';
      ctx.lineWidth = f.thickness;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(a.x, a.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = C.amber;
      ctx.fill();
    }

    // Plunger spring visual
    const pc = table.plunger.charge || 0;
    const px = table.plunger.x;
    const py = table.plunger.yMax + pc * 18;
    ctx.strokeStyle = C.muted;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, table.bottom - 22);
    ctx.lineTo(px, py + 10);
    ctx.stroke();
    ctx.fillStyle = C.amber;
    roundRect(px - 10, py, 20, 14, 4);
    ctx.fill();

    // Brand mark top
    ctx.fillStyle = 'rgba(232,238,247,0.9)';
    ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(TITLE, table.left + 10, table.top + 22);
    ctx.fillStyle = C.muted;
    ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(SUBTITLE, table.left + 10, table.top + 36);
  }

  function drawBall(ball) {
    if (!ball) return;
    const grd = ctx.createRadialGradient(ball.p.x - 3, ball.p.y - 3, 2, ball.p.x, ball.p.y, ball.r);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.45, '#d7e7ff');
    grd.addColorStop(1, '#7ea0c8');
    ctx.beginPath();
    ctx.arc(ball.p.x, ball.p.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawHud(state, best) {
    // Score panel
    roundRect(W - 150, 22, 126, 72, 12);
    ctx.fillStyle = 'rgba(7,10,18,0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(126,200,227,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillStyle = C.muted;
    ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('SCORE', W - 36, 40);
    ctx.fillStyle = C.text;
    ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(String(state.score), W - 36, 64);
    ctx.fillStyle = C.amber;
    ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(`${state.multiplier}x`, W - 36, 82);

    // Balls
    ctx.textAlign = 'left';
    ctx.fillStyle = C.muted;
    ctx.font = '600 11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(`BALLS  ${Math.max(0, state.balls)}`, 40, H - 48);
    ctx.fillText(`BEST  ${best}`, 40, H - 32);

    if (state.message && state.time < state.messageUntil) {
      ctx.textAlign = 'center';
      ctx.fillStyle = C.mint;
      ctx.font = '700 16px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(state.message, W / 2 - 10, H * 0.58);
    }
  }

  function drawOverlay(screen, state, best) {
    if (screen === SCREEN_PLAY) return;
    ctx.fillStyle = 'rgba(7,10,18,0.55)';
    roundRect(36, H * 0.28, W - 100, 220, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(126,200,227,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = C.text;
    ctx.font = '800 34px ui-sans-serif, system-ui, sans-serif';
    if (screen === SCREEN_TITLE) {
      ctx.fillText(TITLE, W / 2 - 10, H * 0.38);
      ctx.fillStyle = C.rail;
      ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(SUBTITLE, W / 2 - 10, H * 0.38 + 28);
      ctx.fillStyle = C.muted;
      ctx.font = '500 13px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('← → flip   ↓ hold plunger   Space start', W / 2 - 10, H * 0.38 + 64);
      ctx.fillText('Touch: left / right / bottom charge', W / 2 - 10, H * 0.38 + 86);
      ctx.fillStyle = C.amber;
      ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('Press Space or tap to begin', W / 2 - 10, H * 0.38 + 122);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillText('PAUSED', W / 2 - 10, H * 0.42);
      ctx.fillStyle = C.muted;
      ctx.font = '500 14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('Press P or Space to resume', W / 2 - 10, H * 0.42 + 36);
    } else if (screen === SCREEN_OVER) {
      ctx.fillText('GAME OVER', W / 2 - 10, H * 0.38);
      ctx.fillStyle = C.amber;
      ctx.font = '700 20px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(`Score ${state.score}`, W / 2 - 10, H * 0.38 + 40);
      ctx.fillStyle = C.muted;
      ctx.font = '500 14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(`Best ${best}`, W / 2 - 10, H * 0.38 + 68);
      ctx.fillStyle = C.rail;
      ctx.font = '700 14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText('Space / tap to play again', W / 2 - 10, H * 0.38 + 108);
    }
  }

  function draw(world, screen, best) {
    frame();
    drawTable(world.table, world.state.time);
    drawBall(world.state.ball);
    drawHud(world.state, best);
    drawOverlay(screen, world.state, best);
    ctx.restore();
  }

  return { draw, resize };
}
