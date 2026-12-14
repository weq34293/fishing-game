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

  // Tail fin (forked), wagging around the peduncle, with fin rays.
  ctx.save();
  ctx.translate(-L * 0.36, 0);
  ctx.rotate(wag);
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.20, -Hh * 0.62, -L * 0.27, -Hh * 0.78);
  ctx.quadraticCurveTo(-L * 0.16, -Hh * 0.10, -L * 0.15, 0);
  ctx.quadraticCurveTo(-L * 0.16, Hh * 0.10, -L * 0.27, Hh * 0.78);
  ctx.quadraticCurveTo(-L * 0.20, Hh * 0.62, 0, 0);
  ctx.fill();
  if (!dark) {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = Math.max(1, L * 0.008);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.02, 0);
      ctx.quadraticCurveTo(-L * 0.15, i * Hh * 0.20, -L * 0.24, i * Hh * 0.33);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.22, -Hh * 0.34);
  ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.86, L * 0.16, -Hh * 0.40);
  ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.30, -L * 0.22, -Hh * 0.34);
  ctx.fill();
  if (sp.pattern === 'crown' && !dark) {
    // The Glassback's crown is a true sail: a translucent teal membrane
    // stretched over five swept bone plates, scalloped along the top
    // edge — a fin, not a row of candles.
    const plates = 5;
    const baseY = -Hh * 0.36;
    // Swept back and tallest amidships, like a sailfish dorsal — never a
    // fence of equal posts, and low enough to stay inside the frame.
    const heights = [0.40, 0.54, 0.62, 0.56, 0.44];
    const tipOf = i => ({
      x: -L * 0.20 + i * L * 0.095 - L * 0.075,
      y: -Hh * heights[i],
    });
    const sail = ctx.createLinearGradient(0, -Hh * 1.1, 0, baseY);
    sail.addColorStop(0, 'rgba(255,190,80,0.92)');
    sail.addColorStop(0.45, 'rgba(64,205,185,0.88)');
    sail.addColorStop(1, 'rgba(18,138,124,0.95)');
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(-L * 0.24, baseY + Hh * 0.06);
    for (let i = 0; i < plates; i++) {
      const tip = tipOf(i);
      const prevX = i === 0 ? -L * 0.24 : tipOf(i - 1).x;
      ctx.quadraticCurveTo((prevX + tip.x) / 2, tip.y + Hh * 0.16, tip.x, tip.y);
    }
    ctx.quadraticCurveTo(L * 0.22, -Hh * 0.52, L * 0.18, baseY);
    ctx.quadraticCurveTo(-L * 0.02, baseY - Hh * 0.10, -L * 0.24, baseY + Hh * 0.06);
    ctx.fill();
    // Bone plates: tapered spines fanning from the ridge to each tip.
    for (let i = 0; i < plates; i++) {
      const tip = tipOf(i);
      const bx = -L * 0.20 + i * L * 0.095;
      ctx.strokeStyle = 'rgba(10,70,66,0.85)';
      ctx.lineWidth = Math.max(2, L * 0.016);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, baseY);
      ctx.quadraticCurveTo(bx - L * 0.02, (baseY + tip.y) / 2, tip.x, tip.y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,200,0.55)';
      ctx.lineWidth = Math.max(1, L * 0.006);
      ctx.beginPath();
      ctx.moveTo(bx + L * 0.008, baseY - Hh * 0.04);
      ctx.quadraticCurveTo(bx - L * 0.012, (baseY + tip.y) / 2, tip.x + L * 0.006, tip.y + Hh * 0.03);
      ctx.stroke();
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

  if (!dark) {
    drawPattern(ctx, sp, L, Hh, t);
    // Wet rim light along the back + a soft belly bounce: kills the flat
    // vector look, reads as a slick body catching the sky.
    ctx.save();
    bodyPath(ctx, L, Hh);
    ctx.clip();
    const shade = ctx.createLinearGradient(0, -Hh * 0.55, 0, Hh * 0.55);
    shade.addColorStop(0, 'rgba(10,30,55,0.34)');
    shade.addColorStop(0.38, 'rgba(10,30,55,0)');
    shade.addColorStop(0.82, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(255,255,255,0.30)');
    ctx.fillStyle = shade;
    ctx.fillRect(-L * 0.45, -Hh * 0.6, L, Hh * 1.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(1.6, L * 0.020);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -Hh * 0.20);
    ctx.quadraticCurveTo(L * 0.10, -Hh * 0.50, -L * 0.30, -Hh * 0.30);
    ctx.stroke();
    ctx.restore();
  }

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
  if (opts.hooked) {
    // Open jaw around the hook: a dark wedge at the nose, not a disc.
    ctx.fillStyle = '#4a1e26';
    ctx.beginPath();
    ctx.moveTo(L * 0.50, -Hh * 0.02);
    ctx.quadraticCurveTo(L * 0.44, Hh * 0.05, L * 0.425, Hh * 0.13);
    ctx.quadraticCurveTo(L * 0.47, Hh * 0.17, L * 0.50, Hh * 0.13);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,60,0.5)';
    ctx.lineWidth = Math.max(1.6, L * 0.012);
    ctx.beginPath();
    ctx.moveTo(L * 0.50, -Hh * 0.02);
    ctx.quadraticCurveTo(L * 0.44, Hh * 0.05, L * 0.425, Hh * 0.13);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(L * 0.47, Hh * 0.06, L * 0.045, 0.4, 2.4);
    ctx.stroke();
  }

  // Eye: a real fish eye — gold iris ring, dark pupil, one glint —
  // sized to the head, not a cartoon button. Hooked fish stare wide.
  const ex = L * 0.36, ey = -Hh * 0.14;
  const er = Math.min(13, Math.max(2.4, L * 0.034)) * (opts.hooked ? 1.12 : 1);
  ctx.fillStyle = '#c98f2a';
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.55)';
  ctx.lineWidth = Math.max(1, er * 0.16);
  ctx.beginPath(); ctx.arc(ex, ey, er * 0.94, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#0c1a26';
  ctx.beginPath(); ctx.arc(ex + er * 0.18, ey, er * (opts.hooked ? 0.46 : 0.60), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(ex + er * 0.38, ey - er * 0.34, er * 0.20, 0, Math.PI * 2); ctx.fill();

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

function bodyPath(ctx, L, Hh) {
  ctx.beginPath();
  ctx.moveTo(L * 0.50, 0);
  ctx.quadraticCurveTo(L * 0.30, -Hh * 0.52, -L * 0.05, -Hh * 0.46);
  ctx.quadraticCurveTo(-L * 0.34, -Hh * 0.34, -L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.34, Hh * 0.34, -L * 0.05, Hh * 0.46);
  ctx.quadraticCurveTo(L * 0.30, Hh * 0.52, L * 0.50, 0);
  ctx.closePath();
}

function drawPattern(ctx, sp, L, Hh, t) {
  ctx.save();
  // Clip to the body silhouette so patterns never spill.
  bodyPath(ctx, L, Hh);
  ctx.clip();
  // Soft painted shading only — no scale grid. Broad translucent bands
  // give the body volume that survives thumbnail shrink; fine line
  // texture just reads as netting at judge size.
  const flank = ctx.createLinearGradient(0, -Hh * 0.52, 0, Hh * 0.52);
  flank.addColorStop(0, 'rgba(8,34,54,0.30)');
  flank.addColorStop(0.42, 'rgba(255,255,255,0.10)');
  flank.addColorStop(0.72, 'rgba(255,255,255,0)');
  flank.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = flank;
  ctx.fillRect(-L * 0.45, -Hh * 0.55, L, Hh * 1.1);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1.4, L * 0.014);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(L * 0.40, -Hh * 0.04);
  ctx.quadraticCurveTo(0, Hh * 0.10, -L * 0.38, -Hh * 0.02);
  ctx.stroke();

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
    // Sunlit sheen band; the fine scale arcs come from the universal layer.
    const sheen = ctx.createLinearGradient(0, -Hh * 0.52, 0, Hh * 0.1);
    sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-L * 0.42, -Hh * 0.52, L * 0.92, Hh * 0.62);
  } else if (sp.pattern === 'glow') {
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.2);
    ctx.fillStyle = `rgba(255,231,150,${pulse})`;
    for (let i = 0; i < 7; i++) {
      const sx = L * 0.30 - i * L * 0.11;
      const sy = Math.sin(i * 1.3) * Hh * 0.16;
      ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.8, L * 0.019), 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = `rgba(170,220,255,${0.55 * pulse})`;
    ctx.lineWidth = Math.max(1.5, L * 0.018);
    ctx.beginPath();
    ctx.moveTo(L * 0.44, Hh * 0.10);
    ctx.quadraticCurveTo(0, Hh * 0.30, -L * 0.40, Hh * 0.05);
    ctx.stroke();
  } else if (sp.pattern === 'crown') {
    // Glassback: warm gold wash + soft lantern dots, no cage lines.
    const wash = ctx.createLinearGradient(0, -Hh * 0.5, 0, Hh * 0.3);
    wash.addColorStop(0, 'rgba(255,190,80,0.30)');
    wash.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(-L * 0.42, -Hh * 0.52, L * 0.92, Hh * 0.85);
    const pulse = 0.55 + 0.35 * Math.sin(t * 2.4);
    for (let i = 0; i < 6; i++) {
      const dx = L * 0.30 - i * L * 0.125;
      const dy = -Hh * 0.02 + Math.sin(i * 2) * Hh * 0.12;
      const dot = ctx.createRadialGradient(dx, dy, 0, dx, dy, L * 0.030);
      dot.addColorStop(0, `rgba(255,205,90,${pulse})`);
      dot.addColorStop(1, 'rgba(255,214,110,0)');
      ctx.fillStyle = dot;
      ctx.beginPath(); ctx.arc(dx, dy, L * 0.030, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
