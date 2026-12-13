// Fish bodies: one parametric painter, twelve species. Every fish is drawn
// from beziers — body, forked tail, dorsal and pectoral fins, gill, eye —
// with a pattern layer (stripes, spots, scales, glow dots, crown spines).
import { SPECIES } from './config.js';

export function speciesById(id) { return SPECIES.find(s => s.id === id); }

// Draw a fish centred at (x, y), head pointing +x when dir=1.
// len is nose-to-tail length in px; bend curls the spine while fighting.
export function drawFish(ctx, sp, x, y, len, dir = 1, opts = {}) {
  const t = opts.t || 0;
  const bend = opts.bend || 0;
  const alpha = opts.alpha == null ? 1 : opts.alpha;
  const dark = opts.silhouette || false;
  const L = len, Hh = len * 0.34;
  const wag = Math.sin(t * (opts.wagSpeed || 6) + (opts.phase || 0)) * 0.10 + bend * 0.35;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(opts.tilt || 0);
  ctx.globalAlpha = alpha;

  const body = dark ? 'rgba(8,24,40,0.85)' : sp.body;
  const belly = dark ? 'rgba(8,24,40,0.85)' : sp.belly;
  const fin = dark ? 'rgba(8,24,40,0.85)' : sp.fin;

  // Tail fin (forked), wagging around the peduncle.
  ctx.save();
  ctx.translate(-L * 0.36, 0);
  ctx.rotate(wag);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.20, -Hh * 0.62, -L * 0.27, -Hh * 0.78);
  ctx.quadraticCurveTo(-L * 0.16, -Hh * 0.10, -L * 0.15, 0);
  ctx.quadraticCurveTo(-L * 0.16, Hh * 0.10, -L * 0.27, Hh * 0.78);
  ctx.quadraticCurveTo(-L * 0.20, Hh * 0.62, 0, 0);
  ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -Hh * 0.34);
  ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.86, L * 0.16, -Hh * 0.40);
  ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.30, -L * 0.22, -Hh * 0.34);
  ctx.fill();
  if (sp.pattern === 'crown' && !dark) {
    ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = Math.max(2, L * 0.02); ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const sx = -L * 0.16 + i * L * 0.09;
      ctx.beginPath(); ctx.moveTo(sx, -Hh * 0.42);
      ctx.lineTo(sx - L * 0.03, -Hh * (0.78 + 0.1 * Math.sin(i))); ctx.stroke();
    }
  }

  // Body: teardrop with a curved spine.
  const grad = ctx.createLinearGradient(0, -Hh * 0.55, 0, Hh * 0.55);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.50, 0);                                            // nose
  ctx.quadraticCurveTo(L * 0.30, -Hh * 0.52, -L * 0.05, -Hh * 0.46);  // back
  ctx.quadraticCurveTo(-L * 0.34, -Hh * 0.34, -L * 0.42, 0);          // to tail base
  ctx.quadraticCurveTo(-L * 0.34, Hh * 0.34, -L * 0.05, Hh * 0.46);   // belly rear
  ctx.quadraticCurveTo(L * 0.30, Hh * 0.52, L * 0.50, 0);             // belly to nose
  ctx.fill();

  if (!dark) drawPattern(ctx, sp, L, Hh, t);

  // Pectoral fin, flapping.
  ctx.save();
  ctx.translate(L * 0.14, Hh * 0.16);
  ctx.rotate(0.5 + Math.sin(t * 8 + (opts.phase || 0)) * 0.25);
  ctx.fillStyle = fin;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.16, Hh * 0.30, -L * 0.20, Hh * 0.52);
  ctx.quadraticCurveTo(-L * 0.04, Hh * 0.34, L * 0.03, Hh * 0.08);
  ctx.fill();
  ctx.restore();

  if (dark) { ctx.restore(); return; }
  // Gill curve + mouth.
  ctx.strokeStyle = 'rgba(20,40,60,0.35)';
  ctx.lineWidth = Math.max(1.5, L * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.24, 0, Hh * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(L * 0.47, Hh * 0.06, L * 0.045, 0.4, 2.4);
  ctx.stroke();

  // Eye: white, pupil, glint. Hooked fish get a wide eye.
  const ex = L * 0.36, ey = -Hh * 0.14, er = Math.min(11, Math.max(2.5, L * 0.045));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(ex + er * 0.25, ey, er * (opts.hooked ? 0.42 : 0.58), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex + er * 0.45, ey - er * 0.35, er * 0.22, 0, Math.PI * 2); ctx.fill();

  // Abyss angler's lure light.
  if (sp.id === 'angler' && !dark) {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -Hh * 0.34);
    ctx.quadraticCurveTo(L * 0.55, -Hh * 0.85, L * 0.66, -Hh * 0.55);
    ctx.stroke();
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    const g = ctx.createRadialGradient(L * 0.66, -Hh * 0.52, 0, L * 0.66, -Hh * 0.52, L * 0.22);
    g.addColorStop(0, `rgba(255,225,140,${0.95 * pulse})`);
    g.addColorStop(1, 'rgba(255,225,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(L * 0.66, -Hh * 0.52, L * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, sp, L, Hh, t) {
  ctx.save();
  // Clip to the body silhouette so patterns never spill.
  ctx.beginPath();
  ctx.moveTo(L * 0.50, 0);
  ctx.quadraticCurveTo(L * 0.30, -Hh * 0.52, -L * 0.05, -Hh * 0.46);
  ctx.quadraticCurveTo(-L * 0.34, -Hh * 0.34, -L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.34, Hh * 0.34, -L * 0.05, Hh * 0.46);
  ctx.quadraticCurveTo(L * 0.30, Hh * 0.52, L * 0.50, 0);
  ctx.clip();

  if (sp.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(18,60,40,0.45)';
    for (let i = 0; i < 4; i++) {
      const sx = L * 0.18 - i * L * 0.16;
      ctx.beginPath();
      ctx.moveTo(sx, -Hh * 0.55);
      ctx.quadraticCurveTo(sx - L * 0.05, 0, sx, Hh * 0.55);
      ctx.lineTo(sx - L * 0.07, Hh * 0.55);
      ctx.quadraticCurveTo(sx - L * 0.12, 0, sx - L * 0.07, -Hh * 0.55);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.fin;
    const spots = [[0.22,-0.18,0.10],[0.02,0.08,0.13],[-0.18,-0.14,0.09],[-0.30,0.10,0.07],[0.10,-0.30,0.06]];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.ellipse(sx * L, sy * Hh, sr * L, sr * L * 0.72, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = Math.max(1.2, L * 0.012);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        const sx = L * 0.26 - i * L * 0.11 - (row % 2) * L * 0.05;
        const sy = -Hh * 0.24 + row * Hh * 0.24;
        ctx.beginPath(); ctx.arc(sx, sy, L * 0.055, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(-L * 0.42, -Hh * 0.52, L * 0.92, Hh * 0.22);
  } else if (sp.pattern === 'glow') {
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.2);
    ctx.fillStyle = `rgba(255,231,150,${pulse})`;
    for (let i = 0; i < 7; i++) {
      const sx = L * 0.30 - i * L * 0.11;
      const sy = Math.sin(i * 1.3) * Hh * 0.16;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, L * 0.028), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = `rgba(170,220,255,${0.55 * pulse})`;
    ctx.lineWidth = Math.max(1.5, L * 0.018);
    ctx.beginPath();
    ctx.moveTo(L * 0.44, Hh * 0.10);
    ctx.quadraticCurveTo(0, Hh * 0.30, -L * 0.40, Hh * 0.05);
    ctx.stroke();
  } else if (sp.pattern === 'crown') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.5, L * 0.014);
    for (let i = 0; i < 5; i++) {
      const sx = L * 0.28 - i * L * 0.15;
      ctx.beginPath();
      ctx.moveTo(sx, -Hh * 0.44);
      ctx.quadraticCurveTo(sx - L * 0.04, 0, sx, Hh * 0.44);
      ctx.stroke();
    }
    const pulse = 0.6 + 0.4 * Math.sin(t * 2.4);
    ctx.fillStyle = `rgba(255,214,110,${pulse})`;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(L * 0.32 - i * L * 0.13, -Hh * 0.05 + Math.sin(i * 2) * Hh * 0.14,
              Math.max(2.5, L * 0.03), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
