// HUD and panels. One glance must answer: how many fish, what is today
// worth, how close is the quota, and what do I press next. Big type only.
import { W, H, BAITS, UPGRADES, SPECIES, RARITY_NAMES, RARITY_COLORS } from './config.js';
import { phaseOf, creelValue, dayValue, quota } from './world.js';
import { drawFish, speciesById } from './fish.js';
import { roundRect } from './render.js';
import { clamp } from './rng.js';

const INK = '#0a2233';
const PAPER = 'rgba(8,30,46,0.82)';

export function drawHud(ctx, g) {
  drawTopBar(ctx, g);
  // One banner at a time: the storm outranks the sonar echo.
  if (g.storm.active) drawStormBanner(ctx, g);
  else if (g.sonar.bannerT > 0) drawSonarBanner(ctx, g);
  if (g.mode === 'aim' || g.mode === 'lure' || g.mode === 'cast') drawBaitTray(ctx, g);
  if (g.mode === 'fight') drawFightBar(ctx, g);
  if (g.mode === 'lure') drawNibbleMeter(ctx, g);
  if (g.mode === 'bite') drawBitePrompt(ctx, g);
  drawPrompt(ctx, g);
  if (g.mode === 'catch') drawCatchCard(ctx, g);
  if (g.mode === 'shop') drawShop(ctx, g);
  if (g.mode === 'journal') drawJournal(ctx, g);
  if (g.mode === 'dayend') drawDayEnd(ctx, g);
  if (g.toastT > 0 && !['shop', 'journal'].includes(g.mode)) drawToast(ctx, g);
}

// One slim strip carries everything: title, catch count, today's value
// against quota, coins, day phase. The sky belongs to the fish, not panels.
function drawTopBar(ctx, g) {
  const phase = phaseOf(g);
  ctx.fillStyle = 'rgba(7,28,44,0.78)';
  roundRect(ctx, 12, 10, W - 24, 46, 23); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5;
  roundRect(ctx, 12, 10, W - 24, 46, 23); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '900 27px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GLASSLAKE', 34, 43);

  const stat = (x, label, value, accent) => {
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200,232,248,0.85)';
    ctx.fillText(label, x, 28);
    ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(value, x, 50);
  };
  stat(268, 'FISH', String(g.catchCount), '#7fe0d4');
  stat(348, "TODAY'S VALUE", '$' + dayValue(g), '#ffd75e');
  stat(512, 'COINS', '$' + g.coins, '#ffb02e');

  // Quota progress with the sun riding the track.
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200,232,248,0.85)';
  ctx.fillText(`DAY ${g.day} · ${phase.name} · QUOTA $${quota(g)}`, 640, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 640, 36, 560, 11, 6); ctx.fill();
  const q = clamp(dayValue(g) / quota(g), 0, 1);
  ctx.fillStyle = q >= 1 ? '#7fe0a8' : '#ffd75e';
  roundRect(ctx, 640, 36, Math.max(12, 560 * q), 11, 6); ctx.fill();
  const sunX = 640 + 560 * g.dayClock;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, 41.5, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(sunX, 41.5, 9, 0, Math.PI * 2); ctx.stroke();
}

// The frenzy announces itself: a pulsing pill with its countdown bar.
function drawStormBanner(ctx, g) {
  const s = g.storm;
  const pulse = 1 + Math.sin(g.t * 7) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 92);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(30,32,86,0.92)';
  roundRect(ctx, -252, -27, 504, 54, 27); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3;
  roundRect(ctx, -252, -27, 504, 54, 27); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillStyle = '#ffe95e';
  ctx.fillText('⚡ STORM FRENZY — CATCHES ×2 ⚡', 0, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, -220, 13, 440, 7, 4); ctx.fill();
  ctx.fillStyle = '#54c8ff';
  roundRect(ctx, -220, 13, Math.max(8, 440 * clamp(s.t / s.dur, 0, 1)), 7, 4); ctx.fill();
  ctx.restore();
}

// The ping answers: one cyan pill naming what the echo found.
function drawSonarBanner(ctx, g) {
  const a = clamp(g.sonar.bannerT / 0.4, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = '900 25px system-ui, sans-serif';
  const w = ctx.measureText(g.sonar.bannerText).width + 56;
  ctx.fillStyle = 'rgba(6,44,64,0.92)';
  roundRect(ctx, (W - w) / 2, 66, w, 50, 25); ctx.fill();
  ctx.strokeStyle = '#6eebff'; ctx.lineWidth = 3;
  roundRect(ctx, (W - w) / 2, 66, w, 50, 25); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c8f6ff';
  ctx.fillText(g.sonar.bannerText, W / 2, 99);
  ctx.restore();
}

function drawBaitTray(ctx, g) {
  const x = 14, y = 556, w = 318;
  ctx.fillStyle = 'rgba(7,28,44,0.72)';
  roundRect(ctx, x, y, w, 62, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 62, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText('BAIT [1-4]', x + 12, y + 17);
  BAITS.forEach((b, i) => {
    const bx = x + 12 + i * 75;
    const active = g.baitId === b.id;
    ctx.fillStyle = active ? '#ffd75e' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, bx, y + 22, 68, 32, 9); ctx.fill();
    ctx.fillStyle = active ? INK : '#eaf6ff';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.name.split(' ')[0].toUpperCase() + ' ×' + g.baitStock[b.id], bx + 34, y + 43);
  });
  ctx.textAlign = 'left';
  if (g.mode === 'lure') {
    // Sonar button with its recharge sweep, beside the bait tray.
    const ready = g.sonar.cooldown <= 0;
    const sx = x + w + 12;
    ctx.fillStyle = ready ? 'rgba(10,70,92,0.88)' : 'rgba(7,28,44,0.72)';
    roundRect(ctx, sx, y, 158, 62, 14); ctx.fill();
    ctx.strokeStyle = ready ? '#6eebff' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = ready ? 2.4 : 1.5;
    roundRect(ctx, sx, y, 158, 62, 14); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillStyle = ready ? '#c8f6ff' : 'rgba(200,232,248,0.6)';
    ctx.fillText('◎ SONAR [E]', sx + 79, y + 27);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, sx + 14, y + 38, 130, 9, 5); ctx.fill();
    ctx.fillStyle = '#6eebff';
    const frac = ready ? 1 : 1 - g.sonar.cooldown / 6;
    roundRect(ctx, sx + 14, y + 38, Math.max(8, 130 * frac), 9, 5); ctx.fill();
    ctx.textAlign = 'left';
  }
}

function drawFightBar(ctx, g) {
  // Slim and translucent: the fish is the headline, this is the footnote.
  const x = 400, y = 642, w = 520;
  ctx.fillStyle = 'rgba(7,28,44,0.76)';
  roundRect(ctx, x, y, w, 66, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 66, 15); ctx.stroke();

  const f = g.hooked;
  ctx.textAlign = 'left';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillStyle = f && f.sp.rarity >= 4 ? '#ffd75e' : '#ffffff';
  ctx.fillText(f ? (f.sp.rarity >= 4 ? '👑 ' : '') + f.sp.name.toUpperCase() + ' ON THE LINE!' : 'FISH ON!',
               x + 16, y + 25);
  ctx.textAlign = 'right';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillStyle = g.surge > 0 ? '#ff7a5c' : '#7fe0a8';
  ctx.fillText(g.surge > 0 ? 'IT RUNS — LET GO!' : 'REEL IT IN!', x + w - 16, y + 25);

  // Two slim bars: distance home, line strain to snap point.
  const bar = (by, label, frac, color) => {
    ctx.textAlign = 'left';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(210,235,248,0.9)';
    ctx.fillText(label, x + 16, by + 10);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, x + 100, by, w - 116, 11, 6); ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, x + 100, by, Math.max(8, (w - 116) * clamp(frac, 0, 1)), 11, 6); ctx.fill();
  };
  bar(y + 33, 'DISTANCE', 1 - g.fightDist / 100, '#54c8ff');
  const s = clamp(g.strain / 100, 0, 1);
  bar(y + 49, 'LINE STRAIN', s, s < 0.55 ? '#7fe0a8' : s < 0.8 ? '#ffd75e' : '#ff5c47');
  ctx.fillStyle = 'rgba(255,92,71,0.55)';
  ctx.fillRect(x + 100 + (w - 116) * 0.86, y + 49, (w - 116) * 0.14, 11);
}

function drawNibbleMeter(ctx, g) {
  // During the frenzy the storm banner is the only voice — no pill under it.
  if (!g.interested || g.storm.active) return;
  const x = 470, y = 84, w = 340;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, 46, 23); ctx.fill();
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = g.nibble > 0.8 ? '#ffd75e' : '#bfe8f5';
  ctx.fillText(g.nibble > 0.8 ? 'SOMETHING IS CIRCLING…' : 'A FISH NOTICES THE GLOW…', x + w / 2, y + 30);
}

function drawBitePrompt(ctx, g) {
  const pulse = 1 + Math.sin(g.t * 18) * 0.06;
  ctx.save();
  ctx.translate(W / 2, 150);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5c47';
  roundRect(ctx, -190, -40, 380, 80, 20); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  roundRect(ctx, -190, -40, 380, 80, 20); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BITE!  STRIKE!', 0, 16);
  ctx.restore();
}

const PROMPTS = {
  aim: 'MOUSE aim · HOLD SPACE / CLICK to charge · release to cast · B shop · J journal',
  cast: '…',
  lure: 'Steer the glow · E / CLICK sonar echo finds treasure · R reel in',
  bite: 'SPACE / CLICK — NOW!',
  fight: '',
  catch: 'SPACE / CLICK to keep fishing',
  shop: '↑↓ choose · ENTER buy / sell · B or ESC back to the dock',
  journal: 'J or ESC back to the dock',
  dayend: 'ENTER — start the next day',
};

function drawPrompt(ctx, g) {
  const text = PROMPTS[g.mode];
  if (!text || text === '…') return;
  ctx.font = '800 17px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  const x = (W - w) / 2, y = g.mode === 'fight' ? 556 : H - 44;
  ctx.fillStyle = 'rgba(6,26,42,0.78)';
  roundRect(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, y + 23);
}

function drawToast(ctx, g) {
  ctx.font = '900 24px system-ui, sans-serif';
  const w = ctx.measureText(g.toast).width + 52;
  const a = clamp(g.toastT / 0.5, 0, 1);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,26,42,0.88)';
  roundRect(ctx, (W - w) / 2, 196, w, 48, 24); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2;
  roundRect(ctx, (W - w) / 2, 196, w, 48, 24); ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(g.toast, W / 2, 228);
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,28,44,0.93)';
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,94,0.55)'; ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, 20); ctx.stroke();
}

function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  const x = 330, y = 128, w = 620, h = 420;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.fillText('★ ' + RARITY_NAMES[sp.rarity] + ' CATCH ★', W / 2, y + 44);
  if (g.lastCatchNew || g.lastCatchBest) {
    ctx.font = '900 17px system-ui, sans-serif';
    const badge = g.lastCatchNew ? 'NEW SPECIES FOR THE JOURNAL!' : 'NEW PERSONAL BEST!';
    const bw = ctx.measureText(badge).width + 36;
    ctx.fillStyle = '#ffd75e';
    roundRect(ctx, W / 2 - bw / 2, y + 56, bw, 30, 15); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(badge, W / 2, y + 77);
  }
  // The fish, big, in a sunburst.
  ctx.save();
  ctx.translate(W / 2, y + 176);
  ctx.fillStyle = 'rgba(255,215,94,0.16)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(268, -26); ctx.lineTo(268, 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, sp, W / 2, y + 176, Math.min(470, 270 + c.kg * 15), 1,
    { t: g.t, wagSpeed: 5, tilt: Math.sin(g.t * 2.4) * 0.05 });
  if (c.stormBonus > 1) {
    ctx.font = '900 19px system-ui, sans-serif';
    const badge = '⚡ LANDED IN THE STORM FRENZY — VALUE ×2 ⚡';
    const bw = ctx.measureText(badge).width + 40;
    ctx.fillStyle = '#2b2f6e';
    roundRect(ctx, W / 2 - bw / 2, y + 238, bw, 34, 17); ctx.fill();
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2;
    roundRect(ctx, W / 2 - bw / 2, y + 238, bw, 34, 17); ctx.stroke();
    ctx.fillStyle = '#ffe95e';
    ctx.fillText(badge, W / 2, y + 261);
  }
  ctx.font = '900 46px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(sp.name, W / 2, y + 308);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8f5';
  ctx.fillText(`${c.kg.toFixed(1)} kg`, W / 2 - 120, y + 352);
  ctx.fillStyle = '#ffd75e';
  ctx.fillText(`worth $${c.value}`, W / 2 + 110, y + 352);
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(220,240,250,0.9)';
  ctx.fillText(`Creel: ${g.creel.length} fish · $${creelValue(g)} on ice · today $${dayValue(g)} / $${quota(g)}`,
    W / 2, y + 390);
}

export function shopRows(g) {
  const rows = [];
  rows.push({ kind: 'sell', label: `Sell the creel (${g.creel.length} fish)`,
              price: -creelValue(g), note: creelValue(g) ? `+$${creelValue(g)}` : 'empty' });
  for (const b of BAITS) {
    rows.push({ kind: 'bait', id: b.id, label: `${b.name} ×5`,
                price: b.price * 5, note: `have ${g.baitStock[b.id]} · ${b.blurb}` });
  }
  for (const u of UPGRADES) {
    const lvl = g.gear[u.id];
    const maxed = lvl >= 3;
    rows.push({ kind: 'gear', id: u.id,
                label: `${u.name}: ${u.levels[lvl]}${maxed ? '' : ' → ' + u.levels[lvl + 1]}`,
                price: maxed ? null : u.prices[lvl + 1], note: u.blurb });
  }
  rows.push({ kind: 'sleep', label: 'Sleep — end the day', price: 0,
              note: `quota $${quota(g)} · today $${dayValue(g)}` });
  return rows;
}

function drawShop(ctx, g) {
  const rows = shopRows(g);
  const x = 268, y = 92, w = 744, h = 556;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('DOCKSIDE SHOP & LOG', x + 34, y + 52);
  ctx.textAlign = 'right';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('$' + g.coins, x + w - 34, y + 52);
  ctx.textAlign = 'left';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8f5';
  ctx.fillText(`Day ${g.day} log — caught ${g.dayCatch} · sold $${g.dayEarned} · creel $${creelValue(g)} · day worth $${dayValue(g)} of $${quota(g)} quota`,
    x + 34, y + 84);

  rows.forEach((row, i) => {
    const ry = y + 104 + i * 44;
    const active = g.shopCursor === i;
    if (active) {
      ctx.fillStyle = 'rgba(255,215,94,0.20)';
      roundRect(ctx, x + 20, ry - 6, w - 40, 40, 10); ctx.fill();
      ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2;
      roundRect(ctx, x + 20, ry - 6, w - 40, 40, 10); ctx.stroke();
    }
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillStyle = active ? '#ffffff' : 'rgba(234,246,255,0.88)';
    ctx.fillText((active ? '▸ ' : '  ') + row.label, x + 36, ry + 20);
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(180,220,238,0.8)';
    ctx.fillText(row.note, x + 420, ry + 20);
    ctx.textAlign = 'right';
    ctx.font = '900 19px system-ui, sans-serif';
    if (row.price == null) { ctx.fillStyle = '#7fe0a8'; ctx.fillText('MAX', x + w - 36, ry + 20); }
    else if (row.price < 0) { ctx.fillStyle = '#7fe0a8'; ctx.fillText('+$' + (-row.price), x + w - 36, ry + 20); }
    else if (row.price > 0) {
      ctx.fillStyle = g.coins >= row.price ? '#ffd75e' : '#ff8a75';
      ctx.fillText('$' + row.price, x + w - 36, ry + 20);
    }
    ctx.textAlign = 'left';
  });
}

function drawJournal(ctx, g) {
  const x = 188, y = 92, w = 904, h = 556;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('LAKE JOURNAL', x + 34, y + 52);
  const found = Object.keys(g.journal).length;
  ctx.textAlign = 'right';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillStyle = '#7fe0d4';
  ctx.fillText(`${found} / ${SPECIES.length} species`, x + w - 34, y + 52);
  SPECIES.forEach((sp, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cx = x + 34 + col * 292, cy = y + 86 + row * 114;
    const j = g.journal[sp.id];
    ctx.fillStyle = j ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, cx, cy, 272, 100, 12); ctx.fill();
    drawFish(ctx, sp, cx + 78, cy + 42, Math.min(128, sp.len), 1,
      { t: g.t, phase: i, silhouette: !j, alpha: j ? 1 : 0.55 });
    ctx.textAlign = 'left';
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillStyle = j ? '#ffffff' : 'rgba(200,225,240,0.55)';
    ctx.fillText(j ? sp.name : '???', cx + 16, cy + 82);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = RARITY_COLORS[sp.rarity];
    ctx.textAlign = 'right';
    ctx.fillText(j ? `${RARITY_NAMES[sp.rarity]} · ×${j.count} · ${j.bestKg.toFixed(1)}kg`
                   : sp.band.toUpperCase(), cx + 256, cy + 82);
    ctx.textAlign = 'left';
  });
}

function drawDayEnd(ctx, g) {
  // The closing frame is a celebration, not a ledger: quota smashed in
  // display type, the day's species parading across, coin piles, and
  // only three numbers that matter. (Peak-end: end on the win.)
  const met = dayValue(g) >= quota(g);
  const x = 218, y = 96, w = 844, h = 512;
  ctx.fillStyle = 'rgba(7,28,44,0.90)';
  roundRect(ctx, x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = met ? '#ffd75e' : 'rgba(255,215,94,0.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 24); ctx.stroke();
  if (met) {
    // Confetti rain, deterministic per index so the frame is stable.
    const colors = ['#ffd75e', '#7fe0a8', '#54c8ff', '#ff8ab0', '#c792ff'];
    for (let i = 0; i < 64; i++) {
      const cx = x + 24 + ((i * 173 + Math.floor(g.t * 30)) % (w - 48));
      const cy = y + 18 + ((i * 211 + Math.floor(g.t * 46)) % (h - 60));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(i * 1.7 + g.t * 2);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillStyle = '#7fe0d4';
  ctx.fillText(`★ DAY ${g.day} COMPLETE ★`, W / 2, y + 48);
  ctx.font = '900 58px Georgia, serif';
  ctx.fillStyle = met ? '#ffd75e' : '#ffffff';
  ctx.fillText(met ? 'QUOTA SMASHED!' : 'THE LAKE SETTLES', W / 2, y + 110);
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(met
    ? `The dock cheers — $${dayValue(g)} against a $${quota(g)} quota`
    : `$${dayValue(g)} of $${quota(g)} — the lake keeps its secrets`, W / 2, y + 146);

  // The parade: every species in the journal swims the banner row,
  // rarest last, biggest in the middle.
  const found = SPECIES.filter(sp => g.journal[sp.id]);
  const parade = found.length ? found : SPECIES.slice(0, 4);
  const perRow = Math.ceil(parade.length / 2);
  parade.forEach((sp, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, parade.length - row * perRow);
    const col = i - row * perRow;
    const px = W / 2 + (col - (inRow - 1) / 2) * 152;
    const bobY = y + 206 + row * 62 + Math.sin(g.t * 2.2 + i * 1.4) * 7;
    const len = Math.min(132, 78 + sp.rarity * 16);
    drawFish(ctx, sp, px, bobY, len, 1, { t: g.t, phase: i * 1.3, wagSpeed: 7 });
  });
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,235,248,0.9)';
  ctx.fillText(`LAKE JOURNAL — ${found.length} / ${SPECIES.length} SPECIES`, W / 2, y + 314);

  // Three big numbers with coin piles: worth, fish, treasure.
  const stats = [
    ['$' + dayValue(g), 'DAY WORTH'],
    [String(g.dayCatch), 'FISH LANDED'],
    ['$' + g.coins, 'COINS IN POCKET'],
  ];
  stats.forEach(([value, label], i) => {
    const cx = x + 170 + i * 252;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, cx - 112, y + 330, 224, 104, 16); ctx.fill();
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = '#ffd75e';
    ctx.fillText(value, cx, y + 386);
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(210,235,248,0.9)';
    ctx.fillText(label, cx, y + 414);
  });
  for (const px of [x + 66, x + w - 66]) {
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = '#ffd75e';
      ctx.beginPath();
      ctx.arc(px + ((i * 29) % 37) - 18, y + 428 - Math.floor(i / 3) * 13, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c98a1b'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + ((i * 29) % 37) - 18, y + 428 - Math.floor(i / 3) * 13, 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = '#bfe8f5';
  const extra = g.treasuresFound > 0
    ? `◎ Sonar treasure claimed: ${g.treasuresFound}  ·  `
    : '';
  ctx.fillText(extra + `Creel $${creelValue(g)} sells at half price at dawn`, W / 2, y + 472);
  ctx.textAlign = 'center';
}
