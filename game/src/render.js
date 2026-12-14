// Scene painter: dusk-to-night sky, glass cross-section lake, dock and
// angler, taut line, glowing lure. Drawn back to front every frame.
import { W, H, SURFACE, BANDS, ROD_TIP } from './config.js';
import { drawFish } from './fish.js';
import { phaseOf, glowRadius } from './world.js';
import { clamp, lerp } from './rng.js';

export function drawScene(ctx, g) {
  drawSky(ctx, g);
  drawMountains(ctx, g);
  drawWater(ctx, g);
  drawBackdropFish(ctx, g);
  drawKelpAndFloor(ctx, g);
  drawTreasures(ctx, g);
  drawSchools(ctx, g);
  drawSonarRings(ctx, g);
  drawHoops(ctx, g);
  for (const f of g.fish) {
    if (f === g.hooked) continue;
    const depthShade = f.y > 620 ? 0.75 : 1;
    drawFish(ctx, f.sp, f.x, f.y, f.len, f.dir,
      { t: g.t, phase: f.phase, alpha: depthShade });
    if (f.sonarMarkT > 0) {
      // A fish the ping woke: cyan echo ring, it knows something is here.
      ctx.strokeStyle = `rgba(110,235,255,${Math.min(0.8, f.sonarMarkT / 3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.len * 0.60, f.len * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  drawJumpers(ctx, g);
  drawDock(ctx, g);
  drawAngler(ctx, g);
  drawLineAndLure(ctx, g);
  if (g.hooked && (g.mode === 'fight' || g.mode === 'bite')) drawHooked(ctx, g);
  drawSurface(ctx, g);
  drawParticles(ctx, g);
  drawForeground(ctx, g);
  if (g.storm.active) drawStorm(ctx, g);
}

// Far giants drifting behind the glass: two huge, faint silhouettes give
// the mid-water depth, so the bands never read as empty flat colour.
function drawBackdropFish(ctx, g) {
  const giants = [
    { y: 452, len: 330, sp: 11, off: 240, dir: 1 },
    { y: 588, len: 430, sp: -8, off: 760, dir: -1 },
  ];
  for (const s of giants) {
    const x = 400 + (((s.off + g.t * s.sp) % 900) + 900) % 900;
    drawFish(ctx, { body: '#0a2c44', belly: '#0a2c44', fin: '#0a2c44',
                    pattern: 'plain', id: 'backdrop' },
             x, s.y + Math.sin(g.t * 0.5 + s.off) * 8, s.len, s.dir,
             { t: g.t, phase: s.off, silhouette: true, wagSpeed: 2.2, alpha: 0.05 });
  }
}

// Sunken caches. Hidden: a sand mound and a rare glint. Revealed by a
// sonar ping: a column of gold light, the cache itself, coins spilling —
// the reward is legible from across the room.
function drawTreasures(ctx, g) {
  for (const t of g.treasures) {
    if (t.taken) continue;
    const revealed = t.revealedT > 0;
    // Sand mound the cache sleeps under.
    ctx.fillStyle = 'rgba(96,74,46,0.85)';
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 16, 46, 13, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    if (!revealed) {
      const glint = Math.max(0, Math.sin(g.t * 0.9 + t.phase * 3)) ** 8;
      if (glint > 0.04) {
        ctx.fillStyle = `rgba(255,226,140,${0.75 * glint})`;
        ctx.beginPath(); ctx.arc(t.x + 14, t.y + 4, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      continue;
    }
    const pulse = 0.75 + 0.25 * Math.sin(g.t * 5 + t.phase);
    const fade = Math.min(1, t.revealedT / 2);
    ctx.save();
    ctx.globalAlpha = fade;
    // Light column rising off the gold.
    const col = ctx.createLinearGradient(0, t.y - 190, 0, t.y);
    col.addColorStop(0, 'rgba(255,220,120,0)');
    col.addColorStop(1, `rgba(255,214,100,${0.34 * pulse})`);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(t.x - 16, t.y); ctx.lineTo(t.x - 44, t.y - 190);
    ctx.lineTo(t.x + 44, t.y - 190); ctx.lineTo(t.x + 16, t.y);
    ctx.closePath(); ctx.fill();
    const halo = ctx.createRadialGradient(t.x, t.y, 0, t.x, t.y, 96);
    halo.addColorStop(0, `rgba(255,226,140,${0.55 * pulse})`);
    halo.addColorStop(1, 'rgba(255,214,100,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(t.x, t.y, 96, 0, Math.PI * 2); ctx.fill();
    // Pulsing target ring: swim the glow here.
    ctx.strokeStyle = `rgba(255,215,94,${0.85 * pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 8, 58 + Math.sin(g.t * 4) * 5, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (t.kind === 'chest') drawChest(ctx, t);
    else if (t.kind === 'pearl') drawPearl(ctx, t, g);
    else drawRelic(ctx, t, g);
    // Value tag.
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = `${t.name}  $${t.value}`;
    const wpx = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(46,32,4,0.85)';
    roundRect(ctx, t.x - wpx / 2, t.y - 74, wpx, 28, 14); ctx.fill();
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2;
    roundRect(ctx, t.x - wpx / 2, t.y - 74, wpx, 28, 14); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, t.x, t.y - 54);
    ctx.restore();
  }
}

function drawChest(ctx, t) {
  const x = t.x, y = t.y;
  ctx.fillStyle = '#6e4a2c';
  roundRect(ctx, x - 34, y - 18, 68, 34, 5); ctx.fill();
  ctx.fillStyle = '#8a5f38';
  ctx.beginPath();
  ctx.moveTo(x - 34, y - 16);
  ctx.quadraticCurveTo(x, y - 46, x + 34, y - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.fillRect(x - 34, y - 19, 68, 5);
  ctx.fillRect(x - 5, y - 38, 10, 54);
  ctx.fillStyle = '#ffb02e';
  roundRect(ctx, x - 9, y - 22, 18, 20, 4); ctx.fill();
  ctx.fillStyle = '#7a4a00';
  ctx.beginPath(); ctx.arc(x, y - 14, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 1.6, y - 14, 3.2, 7);
  for (const [cx, cy, r] of [[-44, 12, 7], [-32, 16, 6], [40, 13, 7], [30, 17, 5], [48, 17, 5]]) {
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(x + cx, y + cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98a1b'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x + cx, y + cy, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPearl(ctx, t, g) {
  const x = t.x, y = t.y;
  ctx.fillStyle = '#9a7fe0';
  ctx.beginPath();
  ctx.moveTo(x - 38, y + 14);
  ctx.quadraticCurveTo(x - 40, y - 26, x, y - 30);
  ctx.quadraticCurveTo(x + 40, y - 26, x + 38, y + 14);
  ctx.quadraticCurveTo(x, y + 2, x - 38, y + 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,140,0.8)'; ctx.lineWidth = 2.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 6, y + 10);
    ctx.quadraticCurveTo(x + i * 15, y - 8, x + i * 17, y - 24 + Math.abs(i) * 4);
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(x, y - 8, 0, x, y - 8, 40);
  glow.addColorStop(0, 'rgba(255,250,235,0.95)');
  glow.addColorStop(1, 'rgba(255,240,210,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y - 8, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8ec';
  ctx.beginPath(); ctx.arc(x, y - 8 + Math.sin(g.t * 2.4 + t.phase) * 2, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(x - 5, y - 14, 4.5, 0, Math.PI * 2); ctx.fill();
}

function drawRelic(ctx, t, g) {
  const x = t.x, y = t.y;
  ctx.fillStyle = '#2e8b8b';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 40);
  ctx.lineTo(x + 10, y - 40);
  ctx.quadraticCurveTo(x + 30, y - 18, x + 26, y + 4);
  ctx.quadraticCurveTo(x + 20, y + 16, x, y + 16);
  ctx.quadraticCurveTo(x - 20, y + 16, x - 26, y + 4);
  ctx.quadraticCurveTo(x - 30, y - 18, x - 10, y - 40);
  ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 12, y - 40); ctx.lineTo(x + 12, y - 40); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 6);
  ctx.quadraticCurveTo(x, y + 4, x + 26, y - 6);
  ctx.stroke();
  const pulse = 0.7 + 0.3 * Math.sin(g.t * 3.4 + t.phase);
  ctx.fillStyle = `rgba(140,255,235,${pulse})`;
  ctx.beginPath(); ctx.arc(x, y - 16, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,80,80,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x - 24, y - 24, 11, Math.PI * 0.4, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 24, y - 24, 11, Math.PI * 1.5, Math.PI * 0.6, true);
  ctx.stroke();
}

// Expanding sonar rings from the lure: three cyan echoes rolling out
// through the glass water, fading as they widen.
function drawSonarRings(ctx, g) {
  for (const r of g.sonar.rings) {
    if (r.age < 0) continue;
    const k = r.age / 1.5;
    const radius = 18 + k * r.maxR;
    ctx.strokeStyle = `rgba(110,235,255,${0.85 * (1 - k)})`;
    ctx.lineWidth = 4.5 - k * 2.6;
    ctx.beginPath(); ctx.arc(r.x, r.y, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(200,250,255,${0.5 * (1 - k)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(r.x, r.y, radius * 0.93, 0, Math.PI * 2); ctx.stroke();
  }
}

// Bait-ball schools drifting through the bands: the lake reads stocked
// and alive even where no catchable fish happens to be.
function drawSchools(ctx, g) {
  const schools = [
    { y: 366, n: 9, sp: 26, off: 520, c: 'rgba(210,245,255,0.32)' },
    { y: 468, n: 7, sp: -19, off: 860, c: 'rgba(170,230,210,0.26)' },
    { y: 566, n: 6, sp: 15, off: 300, c: 'rgba(190,210,255,0.22)' },
  ];
  for (const s of schools) {
    const baseX = 380 + (((s.off + g.t * s.sp) % 820) + 820) % 820;
    ctx.fillStyle = s.c;
    for (let i = 0; i < s.n; i++) {
      const fx = baseX + (i % 3) * 30 + ((i * 37) % 13) + Math.sin(g.t * 2 + i * 1.7) * 7;
      const fy = s.y + Math.floor(i / 3) * 17 + ((i * 23) % 9) + Math.sin(g.t * 3 + i) * 4;
      const dir = s.sp > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 11, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - dir * 10, fy);
      ctx.lineTo(fx - dir * 18, fy - 6);
      ctx.lineTo(fx - dir * 18, fy + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
}


// LURE COMBO HOOPS: three gold rings hanging in the water. The next ring
// pulses; a threaded ring bursts into sparkles. One glance reads the
// objective — swim the glow through the gold.
function drawHoops(ctx, g) {
  if (!g.hoops.rings.length) return;
  if (!['lure', 'bite'].includes(g.mode)) return;
  const live = g.hoops.rings.filter(r => r.burst <= 0);
  let next = null, nextD = 1e9;
  for (const r of live) {
    const d = Math.hypot(r.x - g.lure.x, r.y - g.lure.y);
    if (d < nextD) { nextD = d; next = r; }
  }
  for (const r of g.hoops.rings) {
    const bobY = r.y + Math.sin(g.t * 1.8 + r.phase) * 6;
    if (r.burst > 0) {
      // Threaded: expanding gold shockwave.
      const k = 1 - r.burst;
      ctx.strokeStyle = `rgba(255,215,94,${0.9 * r.burst})`;
      ctx.lineWidth = 6 - k * 3;
      ctx.beginPath(); ctx.arc(r.x, bobY, r.r + k * 46, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = `rgba(255,246,205,${0.8 * r.burst})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(r.x, bobY, r.r * 0.8 + k * 60, 0, Math.PI * 2); ctx.stroke();
      continue;
    }
    const isNext = r === next;
    const pulse = isNext ? 1 + Math.sin(g.t * 5) * 0.07 : 1;
    const R = r.r * pulse;
    const halo = ctx.createRadialGradient(r.x, bobY, R * 0.4, r.x, bobY, R * 1.9);
    halo.addColorStop(0, 'rgba(255,215,94,0)');
    halo.addColorStop(0.72, `rgba(255,205,80,${isNext ? 0.34 : 0.18})`);
    halo.addColorStop(1, 'rgba(255,205,80,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(r.x, bobY, R * 1.9, 0, Math.PI * 2); ctx.fill();
    // The ring itself: thick gold band, bright core line, rotating ticks.
    ctx.strokeStyle = isNext ? '#ffb02e' : 'rgba(255,176,46,0.78)';
    ctx.lineWidth = isNext ? 11 : 8;
    ctx.beginPath(); ctx.arc(r.x, bobY, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,220,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x, bobY, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,94,0.9)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = g.t * 1.4 + r.phase + i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(r.x + Math.cos(a) * (R + 10), bobY + Math.sin(a) * (R + 10));
      ctx.lineTo(r.x + Math.cos(a) * (R + 20), bobY + Math.sin(a) * (R + 20));
      ctx.stroke();
    }
  }
}

// Frenzy jumpers: whole fish thrown clear of the surface, arcing over.
function drawJumpers(ctx, g) {
  for (const j of g.jumpers) {
    const tilt = clamp(j.vy / 620, -0.9, 0.9) * j.dir;
    drawFish(ctx, j.sp, j.x, j.y, j.len, j.dir,
      { t: g.t, phase: j.phase, wagSpeed: 16, tilt });
  }
}

// Dark foreground kelp silhouettes at the frame edges + a soft vignette:
// depth cueing that pushes the eye to the lit centre.
function drawForeground(ctx, g) {
  ctx.fillStyle = 'rgba(6,36,44,0.34)';
  for (const [fx, fh, lean] of [[356, 170, 1], [388, 120, 1], [1248, 185, -1], [1216, 130, -1]]) {
    const sway = Math.sin(g.t * 0.8 + fx) * 14 * lean;
    ctx.beginPath();
    ctx.moveTo(fx - 13, H);
    ctx.quadraticCurveTo(fx + sway * 0.4, H - fh * 0.6, fx + sway, H - fh);
    ctx.quadraticCurveTo(fx + sway * 0.4 + 16, H - fh * 0.6, fx + 13, H);
    ctx.closePath();
    ctx.fill();
  }
  // Reed beds framing the shot: dark stalks with seed heads rising out of
  // the water at both edges — foreground depth the flat scene lacked.
  ctx.strokeStyle = 'rgba(10,44,50,0.52)';
  ctx.lineCap = 'round';
  const reeds = [
    [342, 592, -8], [360, 626, 6], [378, 572, 12],
    [1222, 584, -12], [1244, 628, -5], [1264, 600, 7],
  ];
  for (const [rx, top, lean] of reeds) {
    const sway = Math.sin(g.t * 0.9 + rx * 0.05) * 7;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(rx, H);
    ctx.quadraticCurveTo(rx + lean * 0.4 + sway * 0.4, (H + top) / 2,
                         rx + lean + sway, top);
    ctx.stroke();
    ctx.fillStyle = 'rgba(58,42,24,0.72)';
    ctx.beginPath();
    ctx.ellipse(rx + lean + sway, top - 12, 4.5, 15, lean * 0.012, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,44,50,0.40)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(rx, H - 60);
    ctx.quadraticCurveTo(rx - 26, H - 120, rx - 40, H - 185);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(6,30,36,0.82)';
  }
  const vig = ctx.createRadialGradient(W / 2, H * 0.44, H * 0.42, W / 2, H * 0.5, H * 0.98);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,10,22,0.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

// The squall itself: bruised sky, slanted rain, wind streaks, lightning.
function drawStorm(ctx, g) {
  const s = g.storm;
  ctx.fillStyle = 'rgba(16,26,52,0.30)';
  ctx.fillRect(0, 0, W, SURFACE + 6);
  // Storm clouds shouldering across the top.
  ctx.fillStyle = 'rgba(28,38,66,0.88)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.t * 74) % (W + 420)) - 210;
    cloud(ctx, cx, 44 + (i % 2) * 30, 74 + (i % 3) * 22);
  }
  ctx.fillStyle = 'rgba(52,66,102,0.75)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 + 140 + g.t * 96) % (W + 420)) - 210;
    cloud(ctx, cx, 78 + (i % 2) * 26, 56 + (i % 3) * 16);
  }
  // Rain: fast slanted streaks, deterministic per index + time.
  ctx.strokeStyle = 'rgba(205,232,255,0.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const rx = ((i * 173 + g.t * 620) % (W + 160)) - 80;
    const ry = ((i * 271 + g.t * 980) % (SURFACE + 120)) - 30;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 9, ry + 26);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(205,232,255,0.30)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const rx = ((i * 211 + 60 + g.t * 520) % (W + 160)) - 80;
    const ry = ((i * 317 + g.t * 860) % (SURFACE + 160)) - 30;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7, ry + 20);
  }
  ctx.stroke();
  // Lightning: flash wash + a jagged bolt to the water.
  if (s.flash > 0.05) {
    ctx.fillStyle = `rgba(235,242,255,${0.17 * s.flash})`;
    ctx.fillRect(0, 0, W, H);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let bx = s.boltX, by = 44;
    ctx.moveTo(bx, by);
    for (let i = 0; i < 11; i++) {
      bx += (i % 2 ? -1 : 1) * (16 + ((i * 29 + Math.floor(s.boltX)) % 24))
          + Math.sin(i * 12.9898 + s.boltX) * 12;
      by += (SURFACE - 40) / 11;
      ctx.lineTo(bx, by);
    }
    ctx.strokeStyle = `rgba(170,200,255,${0.38 * s.flash})`;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,240,${0.95 * s.flash})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawSky(ctx, g) {
  const phase = phaseOf(g);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE);
  grad.addColorStop(0, phase.sky[0]);
  grad.addColorStop(0.62, phase.sky[1]);
  grad.addColorStop(1, phase.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE);

  if (phase.key === 'night' || phase.key === 'dusk') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 210;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(g.t * 1.4 + i));
      ctx.globalAlpha = (phase.key === 'night' ? 0.9 : 0.35) * tw;
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun travelling its arc, or the moon at night.
  if (phase.sun >= 0) {
    const sx = lerp(180, 1120, phase.sun);
    const sy = SURFACE - 36 - Math.sin(phase.sun * Math.PI) * 190;
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 150);
    glow.addColorStop(0, 'rgba(255,236,170,0.95)');
    glow.addColorStop(0.25, 'rgba(255,190,90,0.55)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 150, sy - 150, 300, 300);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  } else {
    const mx = 1050, my = 84;
    const glow = ctx.createRadialGradient(mx, my, 0, mx, my, 130);
    glow.addColorStop(0, 'rgba(210,228,255,0.8)');
    glow.addColorStop(1, 'rgba(210,228,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#f2f6ff';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,198,228,0.7)';
    ctx.beginPath(); ctx.arc(mx - 10, my - 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 9, my + 11, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // Drifting clouds, warm-lit from below.
  ctx.fillStyle = phase.key === 'night' ? 'rgba(30,48,84,0.55)' : 'rgba(255,244,230,0.55)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 331 + g.t * (5 + i * 2)) % (W + 320)) - 160;
    const cy = 40 + (i % 3) * 34;
    cloud(ctx, cx, cy, 40 + (i % 3) * 15);
  }
  // Birds at dawn and dusk.
  if (phase.key === 'dawn' || phase.key === 'dusk') {
    ctx.strokeStyle = 'rgba(24,32,54,0.8)';
    ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 211 + g.t * 26) % (W + 120)) - 60;
      const by = 70 + (i % 3) * 26 + Math.sin(g.t * 2 + i) * 5;
      const flap = Math.sin(g.t * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function cloud(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x - r * 0.55, y + r * 0.10, r * 0.42, 0, Math.PI * 2);
  ctx.arc(x - r * 0.12, y - r * 0.16, r * 0.55, 0, Math.PI * 2);
  ctx.arc(x + r * 0.38, y - r * 0.05, r * 0.48, 0, Math.PI * 2);
  ctx.arc(x + r * 0.72, y + r * 0.12, r * 0.34, 0, Math.PI * 2);
  ctx.ellipse(x, y + r * 0.16, r * 0.95, r * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMountains(ctx, g) {
  const phase = phaseOf(g);
  const far = phase.key === 'night' ? '#16283f' : phase.key === 'noon' ? '#7d94c4' : '#5a6fa8';
  const near = phase.key === 'night' ? '#0d1c2e' : phase.key === 'noon' ? '#4a6396' : '#33456e';
  ridge(ctx, far, 238, 66, 0);
  ridge(ctx, near, 272, 44, 140);
  // Pine silhouettes on the near shore.
  ctx.fillStyle = phase.key === 'night' ? '#081626' : phase.key === 'noon' ? '#2c4a6e' : '#1e3350';
  for (let i = 0; i < 26; i++) {
    const px = 330 + i * 38 + ((i * 53) % 17);
    const ph = 26 + ((i * 37) % 22);
    pine(ctx, px, SURFACE + 2, ph);
  }
}

function ridge(ctx, color, baseY, amp, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 40) {
    const y = baseY - Math.abs(Math.sin((x + seed) * 0.006)) * amp
                  - Math.sin((x + seed) * 0.021) * amp * 0.22;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, SURFACE);
  ctx.closePath(); ctx.fill();
}

function pine(ctx, x, y, h) {
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x - h * 0.30, y - h * 0.34);
  ctx.lineTo(x - h * 0.13, y - h * 0.34);
  ctx.lineTo(x - h * 0.36, y);
  ctx.lineTo(x + h * 0.36, y);
  ctx.lineTo(x + h * 0.13, y - h * 0.34);
  ctx.lineTo(x + h * 0.30, y - h * 0.34);
  ctx.closePath(); ctx.fill();
}

function drawWater(ctx, g) {
  const phase = phaseOf(g);
  const grad = ctx.createLinearGradient(0, SURFACE, 0, H);
  if (phase.key === 'night') {
    grad.addColorStop(0, '#256a96'); grad.addColorStop(0.45, '#17497a');
    grad.addColorStop(1, '#0c2a52');
  } else if (phase.key === 'dusk' || phase.key === 'dawn') {
    grad.addColorStop(0, '#3cb8c9'); grad.addColorStop(0.4, '#2392b4');
    grad.addColorStop(1, '#14507e');
  } else {
    grad.addColorStop(0, '#54d2e2'); grad.addColorStop(0.42, '#2ea9c9');
    grad.addColorStop(1, '#17608f');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  for (const band of BANDS) {
    ctx.fillStyle = band.tint;
    ctx.fillRect(0, band.y0, W, band.y1 - band.y0);
  }
  // Band seams only, barely-there: the ecology reads from the fish
  // themselves; text labels on the water are thumbnail noise.
  for (const band of BANDS) {
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.setLineDash([3, 12]);
    ctx.beginPath(); ctx.moveTo(400, band.y1); ctx.lineTo(W, band.y1); ctx.stroke();
    ctx.setLineDash([]);
  }

  // God rays slanting from the surface — wide and bright, the glass lake
  // is lit like an aquarium.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const rx = 400 + i * 138 + Math.sin(g.t * 0.3 + i * 1.9) * 24;
    const ray = ctx.createLinearGradient(rx, SURFACE, rx + 120, 660);
    ray.addColorStop(0, phase.key === 'night' ? 'rgba(170,212,255,0.16)' : 'rgba(255,242,195,0.26)');
    ray.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE); ctx.lineTo(rx + 72, SURFACE);
    ctx.lineTo(rx + 220, 660); ctx.lineTo(rx + 104, 660);
    ctx.closePath(); ctx.fill();
  }
  // Caustic shimmer just under the surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.11)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const cx = 400 + ((i * 149 + g.t * 44) % 860);
    const cy = SURFACE + 22 + (i % 4) * 17;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 30 + (i % 3) * 14, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Plankton sparkle in the deep.
  ctx.fillStyle = 'rgba(190,235,255,0.7)';
  for (let i = 0; i < 46; i++) {
    const px = (i * 197) % W;
    const py = SURFACE + 30 + ((i * 131) % 380);
    ctx.globalAlpha = 0.18 + 0.3 * Math.abs(Math.sin(g.t * 1.2 + i * 2.1));
    ctx.beginPath(); ctx.arc(px, py, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.65)';
  ctx.lineWidth = 1.4;
  for (const b of g.bubbles) {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawKelpAndFloor(ctx, g) {
  // Sandy floor with rocks and shells.
  ctx.fillStyle = '#8a6f4d';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, 700 - Math.sin(x * 0.01) * 8);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(60,44,30,0.55)';
  for (let i = 0; i < 9; i++) {
    const rx = 420 + i * 96 + ((i * 41) % 30);
    ctx.beginPath();
    ctx.ellipse(rx, 706, 26 + (i % 3) * 9, 11, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Kelp strands swaying in the kelp band.
  for (let i = 0; i < 10; i++) {
    const kx = 420 + i * 88 + ((i * 29) % 24);
    const kh = 105 + ((i * 47) % 85);
    const sway = Math.sin(g.t * 0.9 + i * 1.3) * 16;
    ctx.strokeStyle = i % 2 ? 'rgba(36,160,102,0.55)' : 'rgba(26,132,88,0.60)';
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, 706);
    ctx.quadraticCurveTo(kx + sway * 0.4, 706 - kh * 0.55, kx + sway, 706 - kh);
    ctx.stroke();
    ctx.fillStyle = 'rgba(74,200,130,0.55)';
    for (let j = 1; j <= 3; j++) {
      const ly = 706 - kh * j * 0.26;
      const lx = kx + sway * j * 0.24;
      ctx.beginPath();
      ctx.ellipse(lx + (j % 2 ? 11 : -11), ly, 13, 5, j % 2 ? -0.6 : 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Coral fans in the twilight.
  for (let i = 0; i < 6; i++) {
    const cx = 520 + i * 140;
    ctx.strokeStyle = i % 2 ? 'rgba(232,127,160,0.45)' : 'rgba(255,150,90,0.45)';
    ctx.lineWidth = 4;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.moveTo(cx, 706);
      ctx.quadraticCurveTo(cx + b * 12, 672, cx + b * 22, 646 - Math.abs(b) * -6);
      ctx.stroke();
    }
  }
}

function drawDock(ctx, g) {
  // Planks, posts, a lantern, a creel basket and the shop sign.
  ctx.fillStyle = '#5d4128';
  ctx.fillRect(0, SURFACE - 8, 330, 16);
  ctx.fillStyle = '#7a5836';
  for (let i = 0; i < 8; i++) ctx.fillRect(4 + i * 41, SURFACE - 8, 36, 16);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(52, SURFACE + 6, 18, 150);
  ctx.fillRect(268, SURFACE + 6, 18, 190);
  ctx.fillRect(150, SURFACE + 6, 14, 110);
  // Shop hut at the back of the dock.
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(8, 168, 128, 126);
  ctx.fillStyle = '#8a5f38';
  for (let i = 0; i < 5; i++) ctx.fillRect(8, 182 + i * 24, 128, 4);
  ctx.fillStyle = '#a63d2a';
  ctx.beginPath();
  ctx.moveTo(-6, 172); ctx.lineTo(72, 116); ctx.lineTo(150, 172);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(26, 196, 40, 44);
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 4;
  ctx.strokeRect(26, 196, 40, 44);
  ctx.beginPath(); ctx.moveTo(46, 196); ctx.lineTo(46, 240); ctx.stroke();
  // Sign: fish + coins, readable without words.
  ctx.fillStyle = '#3d2a18';
  roundRect(ctx, 76, 192, 52, 52, 7); ctx.fill();
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.ellipse(100, 212, 17, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(84, 212); ctx.lineTo(74, 203); ctx.lineTo(74, 221); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(108, 232, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a63d2a';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', 108, 237);
  // Lantern on a post at the dock end.
  ctx.fillStyle = '#3d2a18';
  ctx.fillRect(230, 196, 7, 100);
  const flicker = 0.85 + 0.15 * Math.sin(g.t * 9);
  const lampGlow = ctx.createRadialGradient(234, 188, 0, 234, 188, 74);
  lampGlow.addColorStop(0, `rgba(255,205,110,${0.75 * flicker})`);
  lampGlow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(160, 114, 148, 148);
  ctx.fillStyle = '#2c1e10';
  roundRect(ctx, 222, 172, 24, 32, 5); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  roundRect(ctx, 226, 177, 16, 22, 4); ctx.fill();
  // Creel basket with today's catch peeking out.
  ctx.fillStyle = '#9a743f';
  ctx.beginPath();
  ctx.moveTo(150, SURFACE - 8); ctx.lineTo(160, SURFACE - 46);
  ctx.lineTo(212, SURFACE - 46); ctx.lineTo(222, SURFACE - 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,22,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(154 + i * 3, SURFACE - 20 - i * 10);
    ctx.lineTo(218 - i * 3, SURFACE - 20 - i * 10);
    ctx.stroke();
  }
  if (g.creel.length) {
    const top = g.creel[g.creel.length - 1];
    const sp = { body: '#ffb02e', belly: '#ffe9a8', fin: '#e4572e', pattern: 'scales', id: 'x' };
    drawFish(ctx, sp, 186, SURFACE - 50, 54, -1, { t: g.t, tilt: -0.28, wagSpeed: 3 });
    void top;
  }
}

function drawAngler(ctx, g) {
  const x = 262, feet = SURFACE - 8;
  const fighting = g.mode === 'fight' || g.mode === 'bite';
  const lean = fighting ? -0.20 - g.strain * 0.0018 : (g.charging ? -0.10 : 0.03);
  const bob = Math.sin(g.t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, feet + bob);
  ctx.rotate(lean);
  ctx.scale(1.14, 1.14);
  // Legs + boots.
  ctx.strokeStyle = '#274156'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(-14, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(20, -4); ctx.stroke();
  ctx.fillStyle = '#17303f';
  roundRect(ctx, -30, -10, 28, 10, 4); ctx.fill();
  roundRect(ctx, 8, -10, 28, 10, 4); ctx.fill();
  // Coat.
  const coat = ctx.createLinearGradient(0, -150, 0, -55);
  coat.addColorStop(0, '#e4572e'); coat.addColorStop(1, '#c2431f');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-24, -56);
  ctx.quadraticCurveTo(-30, -118, -12, -142);
  ctx.quadraticCurveTo(8, -152, 22, -140);
  ctx.quadraticCurveTo(30, -104, 26, -56);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  ctx.fillRect(-3, -140, 7, 82);
  // Head + hat.
  ctx.fillStyle = '#f2b98a';
  ctx.beginPath(); ctx.arc(4, -162, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.ellipse(4, -176, 30, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -176);
  ctx.quadraticCurveTo(-12, -200, 6, -201);
  ctx.quadraticCurveTo(24, -200, 24, -176);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17303f';
  ctx.beginPath(); ctx.arc(14, -162, 2.6, 0, Math.PI * 2); ctx.fill();
  // Beard + grin.
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.arc(6, -150, 14, 0.15 * Math.PI, 0.95 * Math.PI);
  ctx.quadraticCurveTo(2, -132, -6, -148);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#17303f'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(13, -154, 5, 0.2, 1.9); ctx.stroke();
  // Scarf.
  ctx.fillStyle = '#2e8b6e';
  roundRect(ctx, -14, -148, 38, 13, 6); ctx.fill();
  ctx.fillRect(14, -138, 10, 26);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#d64f26'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(14, -128); ctx.quadraticCurveTo(48, -116, 66, -96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -112); ctx.quadraticCurveTo(40, -100, 52, -84); ctx.stroke();
  ctx.fillStyle = '#f2b98a';
  ctx.beginPath(); ctx.arc(66, -96, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(52, -84, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: bends with strain / charge. Tip is the line anchor. The grip is
  // the lead hand's world position (local 66,-96, scaled and leaned), so
  // the hands never float off the rod.
  const bendAmt = fighting ? clamp(g.strain / 100, 0, 1) * 54
    : g.charging ? g.charge * 40 : 8 + Math.sin(g.t * 1.8) * 3;
  const hx = 66 * 1.14, hy = -96 * 1.14;
  const grip = {
    x: x + hx * Math.cos(lean) - hy * Math.sin(lean),
    y: feet + bob + hx * Math.sin(lean) + hy * Math.cos(lean),
  };
  const tip = { x: ROD_TIP.x + bendAmt * 0.55, y: ROD_TIP.y + bendAmt };
  g.rodTipNow = tip;
  ctx.strokeStyle = '#3d2a18'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo(grip.x + 66, grip.y - 66, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a5f38'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo(grip.x + 66, grip.y - 66, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8d4de';
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a6b7a';
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 12, 4.5, 0, Math.PI * 2); ctx.fill();
}

function lineTarget(g) {
  if ((g.mode === 'fight' || g.mode === 'bite') && g.hooked) {
    const breach = g.hooked.y < SURFACE - 6;
    return { x: g.hooked.x + g.hooked.dir * g.hooked.len * 0.50,
             y: g.hooked.y + g.hooked.len * (breach ? 0.20 : 0.04) };
  }
  return { x: g.lure.x, y: g.lure.y };
}

function drawLineAndLure(ctx, g) {
  const tip = g.rodTipNow || ROD_TIP;
  const target = lineTarget(g);
  const taut = g.mode === 'fight' || g.mode === 'bite';
  ctx.strokeStyle = taut ? 'rgba(255,255,255,0.95)' : 'rgba(235,248,255,0.75)';
  ctx.lineWidth = taut ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (taut) {
    // A singing straight line, vibrating under load.
    const mx = (tip.x + target.x) / 2, my = (tip.y + target.y) / 2;
    const vib = Math.sin(g.t * 46) * clamp(g.strain / 26, 0, 3.4);
    ctx.quadraticCurveTo(mx, my + vib, target.x, target.y);
  } else if (g.mode === 'aim') {
    ctx.quadraticCurveTo(tip.x + 26, tip.y + 66, tip.x + 14, tip.y + 96);
  } else {
    const sag = clamp(Math.abs(target.x - tip.x) * 0.10, 14, 74);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 40,
                         target.x, target.y);
  }
  ctx.stroke();

  if (g.mode === 'aim') {
    // Aim marker: a bobbing ring where the cast will land. While charging,
    // the ring swells and a power arc fills around the angler.
    const ax = g.aimX, ay = SURFACE + Math.sin(g.t * 2.6) * 3;
    const swell = g.charging ? 1 + g.charge * 0.55 : 1;
    ctx.strokeStyle = g.charge >= 1 ? '#7fe0a8' : 'rgba(255,215,94,0.95)';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(ax, ay, 30 * swell, 9 * swell, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(ax, ay, 15 * swell, 4.5 * swell, 0, 0, Math.PI * 2); ctx.stroke();
    if (g.charging) {
      const cx = 262, cy = 196, r = 86;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
      ctx.strokeStyle = g.charge >= 1 ? '#7fe0a8' : '#ffd75e';
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * g.charge));
      ctx.stroke();
      ctx.font = '900 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = g.charge >= 1 ? '#7fe0a8' : '#ffe9a8';
      ctx.fillText(g.charge >= 1 ? 'FULL POWER!' : 'CAST POWER', cx, cy - r - 14);
    }
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath(); ctx.arc(ax, ay, 3.6, 0, Math.PI * 2); ctx.fill();
    // Dotted preview arc.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([2, 10]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + ax) / 2, Math.min(tip.y, ay) - 130, ax, ay);
    ctx.stroke();
    ctx.setLineDash([]);
    drawLure(ctx, g, tip.x + 14, tip.y + 96);
  } else if (g.mode === 'cast' || g.mode === 'lure') {
    drawLure(ctx, g, g.lure.x, g.lure.y);
  }
}

function drawLure(ctx, g, x, y) {
  const inWater = y > SURFACE;
  if (inWater && g.lureTrail.length > 1) {
    // The glow's wake: a tapering ribbon of light along the swim path.
    for (let i = 0; i < g.lureTrail.length; i++) {
      const p = g.lureTrail[i];
      const a = Math.max(0, 1 - p.age / 0.9);
      ctx.fillStyle = `rgba(255,214,110,${0.34 * a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + 9 * a * (i / g.lureTrail.length), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (inWater) {
    const r = glowRadius(g);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, 'rgba(255,226,140,0.55)');
    glow.addColorStop(0.5, 'rgba(255,200,90,0.20)');
    glow.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Tiny lantern lure: glass bead, brass cap, hook.
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath(); ctx.arc(x, y, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff0b8';
  ctx.beginPath(); ctx.arc(x - 3, y - 3, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(x - 4, y - 14, 8, 6);
  ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.quadraticCurveTo(x + 2, y + 18, x + 9, y + 16);
  ctx.stroke();
}

function drawHooked(ctx, g) {
  const f = g.hooked;
  const breaching = f.y < SURFACE - 6;
  if (breaching) {
    // Halo behind the breach: the fish is backlit against the sky so the
    // silhouette pops at any size — this is the cover frame's focal point.
    // Clipped to the sky so it never reads as a shape under the water.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, SURFACE);
    ctx.clip();
    const halo = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.len * 0.92);
    halo.addColorStop(0, 'rgba(255,246,205,0.80)');
    halo.addColorStop(0.45, 'rgba(255,205,110,0.34)');
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y, f.len * 0.92, f.len * 0.50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // The breach mirrored in the lake: a wobbling teal ghost under the
    // surface ties sky and water together and kills the flat cut-out look.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, SURFACE, W, 190);
    ctx.clip();
    ctx.translate(0, SURFACE * 2 + 14);
    ctx.scale(1, -0.52);
    drawFish(ctx, f.sp, f.x + Math.sin(g.t * 7) * 5, f.y, f.len * 1.12, f.dir, {
      t: g.t, phase: f.phase, silhouette: true, alpha: 0.20,
      tilt: -0.17 * f.dir, wagSpeed: 13,
    });
    ctx.restore();
    // Sheet of water peeling off the body.
    ctx.strokeStyle = 'rgba(235,250,255,0.38)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const sx = f.x - f.dir * f.len * (0.05 + i * 0.07);
      ctx.beginPath();
      ctx.moveTo(sx, f.y + f.len * 0.10);
      ctx.quadraticCurveTo(sx - f.dir * 16, f.y + f.len * 0.30,
                           sx - f.dir * 30, SURFACE - 6 - (i % 3) * 14);
      ctx.stroke();
    }
  }
  drawFish(ctx, f.sp, f.x, f.y, f.len * 1.12, f.dir, {
    t: g.t, phase: f.phase, hooked: true,
    bend: Math.sin(g.t * 9) * 0.8, wagSpeed: 13,
    tilt: breaching ? -0.17 * f.dir : Math.sin(g.t * 5) * 0.12,
  });
  if (breaching) {
    // Splash crown under the breach: two droplet arcs + foam.
    ctx.fillStyle = 'rgba(240,252,255,0.95)';
    for (let i = 0; i < 26; i++) {
      const a = (i / 25 - 0.5) * 2.1;
      const sx = f.x + Math.sin(a) * f.len * 0.52;
      const sy = SURFACE + 2 - Math.cos(a) * f.len * 0.20 * (0.7 + 0.3 * Math.sin(i * 2.7));
      ctx.beginPath(); ctx.arc(sx, sy, 3.5 + (i % 4) * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(f.x, SURFACE + 4, f.len * 0.46, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSurface(ctx, g) {
  // Bright waterline with moving wavelets — the seam of the glass lake.
  // In the frenzy the surface heaves and whitecaps break along it.
  const amp = g.storm.active ? 8.5 : 2.6;
  const speed = g.storm.active ? 5.2 : 2.2;
  ctx.strokeStyle = 'rgba(235,252,255,0.95)';
  ctx.lineWidth = g.storm.active ? 4.4 : 3;
  ctx.beginPath();
  for (let x = 330; x <= W; x += 14) {
    const y = SURFACE + Math.sin(x * 0.045 + g.t * speed) * amp
                      + Math.sin(x * 0.013 - g.t * speed * 0.6) * amp * 0.7;
    if (x === 330) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (g.storm.active) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 18; i++) {
      const wx = 380 + ((i * 173 + g.t * 190) % 880);
      const wy = SURFACE - 4 + Math.sin(wx * 0.045 + g.t * speed) * amp;
      ctx.beginPath();
      ctx.ellipse(wx, wy, 15 + (i % 3) * 7, 4.6, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 22; i++) {
    const wx = 360 + ((i * 167 + g.t * 30) % 900);
    ctx.beginPath();
    ctx.ellipse(wx, SURFACE + 7 + (i % 3) * 5, 16 + (i % 4) * 7, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(240,252,255,${0.75 * (1 - r.age / 1.5)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    const a = 1 - p.age / p.life;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(235,250,255,${0.9 * a})`;
    } else {
      ctx.fillStyle = p.color || '#ffd75e';
      ctx.globalAlpha = a;
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
