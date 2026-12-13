// Scene painter: dusk-to-night sky, glass cross-section lake, dock and
// angler, taut line, glowing lure. Drawn back to front every frame.
import { W, H, SURFACE, BANDS, ROD_TIP, bandAt } from './config.js';
import { drawFish } from './fish.js';
import { phaseOf, glowRadius } from './world.js';
import { clamp, lerp } from './rng.js';

export function drawScene(ctx, g) {
  drawSky(ctx, g);
  drawMountains(ctx, g);
  drawWater(ctx, g);
  drawKelpAndFloor(ctx, g);
  for (const f of g.fish) {
    if (f === g.hooked) continue;
    const depthShade = f.y > 620 ? 0.75 : 1;
    drawFish(ctx, f.sp, f.x, f.y, f.len, f.dir,
      { t: g.t, phase: f.phase, alpha: depthShade });
    if (f === g.interested && (g.mode === 'lure')) {
      ctx.strokeStyle = 'rgba(255,215,94,0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, f.len * 0.62, f.len * 0.30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  drawDock(ctx, g);
  drawAngler(ctx, g);
  drawLineAndLure(ctx, g);
  if (g.hooked && (g.mode === 'fight' || g.mode === 'bite')) drawHooked(ctx, g);
  drawSurface(ctx, g);
  drawParticles(ctx, g);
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
  const far = phase.key === 'night' ? '#16283f' : '#5a6fa8';
  const near = phase.key === 'night' ? '#0d1c2e' : '#33456e';
  ridge(ctx, far, 238, 66, 0);
  ridge(ctx, near, 272, 44, 140);
  // Pine silhouettes on the near shore.
  ctx.fillStyle = phase.key === 'night' ? '#081626' : '#1e3350';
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
    grad.addColorStop(0, '#14405e'); grad.addColorStop(0.45, '#0d2c4e');
    grad.addColorStop(1, '#050f28');
  } else if (phase.key === 'dusk' || phase.key === 'dawn') {
    grad.addColorStop(0, '#1d7f96'); grad.addColorStop(0.4, '#14607f');
    grad.addColorStop(1, '#0a2c52');
  } else {
    grad.addColorStop(0, '#27a8bd'); grad.addColorStop(0.42, '#17779c');
    grad.addColorStop(1, '#0b3560');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  for (const band of BANDS) {
    ctx.fillStyle = band.tint;
    ctx.fillRect(0, band.y0, W, band.y1 - band.y0);
  }
  // Band seams + labels on the right edge: the ecology is legible at a glance.
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const band of BANDS) {
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.setLineDash([3, 9]);
    ctx.beginPath(); ctx.moveTo(360, band.y1); ctx.lineTo(W, band.y1); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(235,250,255,0.55)';
    ctx.fillText(band.name, 358, band.y0 + 25);
  }

  // God rays slanting from the surface.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const rx = 430 + i * 150 + Math.sin(g.t * 0.3 + i * 1.9) * 22;
    const ray = ctx.createLinearGradient(rx, SURFACE, rx + 120, 640);
    ray.addColorStop(0, phase.key === 'night' ? 'rgba(160,200,255,0.10)' : 'rgba(255,240,190,0.16)');
    ray.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE); ctx.lineTo(rx + 54, SURFACE);
    ctx.lineTo(rx + 190, 650); ctx.lineTo(rx + 90, 650);
    ctx.closePath(); ctx.fill();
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
  for (let i = 0; i < 15; i++) {
    const kx = 400 + i * 60 + ((i * 29) % 24);
    const kh = 150 + ((i * 47) % 110);
    const sway = Math.sin(g.t * 0.9 + i * 1.3) * 16;
    ctx.strokeStyle = i % 2 ? 'rgba(30,150,95,0.85)' : 'rgba(22,120,80,0.9)';
    ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, 706);
    ctx.quadraticCurveTo(kx + sway * 0.4, 706 - kh * 0.55, kx + sway, 706 - kh);
    ctx.stroke();
    ctx.fillStyle = 'rgba(64,190,120,0.8)';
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
    ctx.strokeStyle = i % 2 ? 'rgba(232,127,160,0.75)' : 'rgba(255,150,90,0.75)';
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
  const lean = fighting ? -0.16 - g.strain * 0.0016 : (g.charging ? -0.10 : 0.03);
  const bob = Math.sin(g.t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, feet + bob);
  ctx.rotate(lean);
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

  // Rod: bends with strain / charge. Tip is the line anchor.
  const bendAmt = fighting ? clamp(g.strain / 100, 0, 1) * 54
    : g.charging ? g.charge * 40 : 8 + Math.sin(g.t * 1.8) * 3;
  const grip = { x: x + 58, y: feet - 92 + bob };
  const tip = { x: ROD_TIP.x + bendAmt * 0.55, y: ROD_TIP.y + bendAmt };
  g.rodTipNow = tip;
  ctx.strokeStyle = '#3d2a18'; ctx.lineWidth = 6; ctx.lineCap = 'round';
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
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff0b8';
  ctx.beginPath(); ctx.arc(x - 2.5, y - 2.5, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(x - 4, y - 14, 8, 6);
  ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.quadraticCurveTo(x + 2, y + 18, x + 9, y + 16);
  ctx.stroke();
  if (g.mode === 'lure') {
    // Depth readout beside the lure: which band you are fishing.
    const band = bandAt(y);
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const label = Math.max(1, Math.round((y - SURFACE) / 9)) + ' m · ' + band.name;
    const wpx = ctx.measureText(label).width + 18;
    ctx.fillStyle = 'rgba(6,26,42,0.72)';
    roundRect(ctx, x + 18, y - 14, wpx, 26, 13); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, x + 27, y + 4);
  }
}

function drawHooked(ctx, g) {
  const f = g.hooked;
  const breaching = f.y < SURFACE - 6;
  drawFish(ctx, f.sp, f.x, f.y, f.len * 1.12, f.dir, {
    t: g.t, phase: f.phase, hooked: true,
    bend: Math.sin(g.t * 9) * 0.8, wagSpeed: 13,
    tilt: breaching ? -0.42 * f.dir : Math.sin(g.t * 5) * 0.12,
  });
  if (breaching) {
    // Splash crown under the breach.
    ctx.fillStyle = 'rgba(240,252,255,0.9)';
    for (let i = 0; i < 14; i++) {
      const sx = f.x + Math.sin(i * 2.4 + g.t * 3) * f.len * 0.34;
      const sy = SURFACE + 2 - Math.abs(Math.sin(i * 1.7)) * 26;
      ctx.beginPath(); ctx.arc(sx, sy, 4 + (i % 4) * 2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawSurface(ctx, g) {
  // Bright waterline with moving wavelets — the seam of the glass lake.
  ctx.strokeStyle = 'rgba(235,252,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 330; x <= W; x += 16) {
    const y = SURFACE + Math.sin(x * 0.045 + g.t * 2.2) * 2.6;
    if (x === 330) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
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
