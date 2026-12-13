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

function chip(ctx, x, y, w, label, value, accent = '#ffd75e') {
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, 58, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 58, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText(label, x + 14, y + 20);
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(value, x + 14, y + 49);
}

function drawTopBar(ctx, g) {
  // Title block, top-left.
  ctx.textAlign = 'left';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = 'rgba(6,24,38,0.55)';
  ctx.fillText('GLASSLAKE', 23, 47);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GLASSLAKE', 20, 44);
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,240,205,0.95)';
  ctx.fillText('steer the glow · hook the deep', 22, 66);

  chip(ctx, 392, 14, 150, 'FISH CAUGHT', String(g.catchCount), '#7fe0d4');
  chip(ctx, 554, 14, 196, "TODAY'S VALUE", '$' + dayValue(g), '#ffd75e');
  chip(ctx, 762, 14, 150, 'COINS', '$' + g.coins, '#ffb02e');

  // Day clock + quota progress, top-right.
  const phase = phaseOf(g);
  ctx.fillStyle = PAPER;
  roundRect(ctx, 924, 14, 342, 58, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, 924, 14, 342, 58, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText(`DAY ${g.day} · ${phase.name}`, 938, 34);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`QUOTA $${quota(g)}`, 1252, 34);
  // Sun-path track.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 938, 44, 314, 9, 5); ctx.fill();
  const q = clamp(dayValue(g) / quota(g), 0, 1);
  ctx.fillStyle = q >= 1 ? '#7fe0a8' : '#ffd75e';
  roundRect(ctx, 938, 44, Math.max(10, 314 * q), 9, 5); ctx.fill();
  const sunX = 938 + 314 * g.dayClock;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, 48.5, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(sunX, 48.5, 8, 0, Math.PI * 2); ctx.stroke();
}

function drawBaitTray(ctx, g) {
  const x = 14, y = 524, w = 342;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y, w, 84, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 84, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText('BAIT  [1-4]', x + 14, y + 20);
  BAITS.forEach((b, i) => {
    const bx = x + 14 + i * 80;
    const active = g.baitId === b.id;
    ctx.fillStyle = active ? '#ffd75e' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, bx, y + 28, 72, 44, 10); ctx.fill();
    ctx.fillStyle = active ? INK : '#eaf6ff';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.name.split(' ')[0].toUpperCase(), bx + 36, y + 48);
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText('× ' + g.baitStock[b.id], bx + 36, y + 66);
  });
  ctx.textAlign = 'left';
}

function drawFightBar(ctx, g) {
  const x = 330, y = 600, w = 620;
  ctx.fillStyle = PAPER;
  roundRect(ctx, x, y - 6, w, 116, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y - 6, w, 116, 16); ctx.stroke();

  const f = g.hooked;
  ctx.textAlign = 'left';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(f ? f.sp.name.toUpperCase() + ' ON THE LINE!' : 'FISH ON!', x + 20, y + 32);
  ctx.textAlign = 'right';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = g.surge > 0 ? '#ff7a5c' : '#7fe0a8';
  ctx.fillText(g.surge > 0 ? 'IT RUNS — LET GO!' : 'REEL IT IN!', x + w - 20, y + 32);

  // Distance-to-dock bar.
  ctx.textAlign = 'left';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText('DISTANCE', x + 20, y + 54);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 104, y + 43, w - 124, 14, 7); ctx.fill();
  ctx.fillStyle = '#54c8ff';
  roundRect(ctx, x + 104, y + 43, Math.max(8, (w - 124) * (1 - g.fightDist / 100)), 14, 7); ctx.fill();

  // Line strain bar: green -> amber -> red snap zone.
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText('LINE STRAIN', x + 20, y + 82);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x + 104, y + 71, w - 124, 14, 7); ctx.fill();
  const s = clamp(g.strain / 100, 0, 1);
  ctx.fillStyle = s < 0.55 ? '#7fe0a8' : s < 0.8 ? '#ffd75e' : '#ff5c47';
  roundRect(ctx, x + 104, y + 71, Math.max(8, (w - 124) * s), 14, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,92,71,0.5)';
  ctx.fillRect(x + 104 + (w - 124) * 0.86, y + 71, (w - 124) * 0.14, 14);
  // Fish stamina pips: it tires, your reel gains.
  ctx.textAlign = 'right';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText('FISH STAMINA', x + w - 118, y + 98);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = g.fishStamina > i / 5 ? '#ff9d5c' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(x + w - 96 + i * 20, y + 94, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(210,235,248,0.85)';
  ctx.fillText('HOLD to reel · RELEASE on the run · A/D lean', x + 20, y + 98);
}

function drawNibbleMeter(ctx, g) {
  if (!g.interested) return;
  const x = 470, y = 96, w = 340;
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
  lure: 'Steer the glow with MOUSE or WASD · R reel in empty · wait for the bite',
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
  drawFish(ctx, sp, W / 2, y + 176, Math.min(430, 240 + c.kg * 14), 1,
    { t: g.t, wagSpeed: 5, tilt: Math.sin(g.t * 2.4) * 0.05 });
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
  const x = 330, y = 118, w = 620, h = 452;
  panel(ctx, x, y, w, h);
  const met = dayValue(g) >= quota(g);
  ctx.textAlign = 'center';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`DAY ${g.day} — THE LAKE SETTLES`, W / 2, y + 62);
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillStyle = met ? '#7fe0a8' : '#ffb02e';
  ctx.fillText(met ? 'QUOTA MET — the dock cheers!' : 'Quota missed — the lake keeps its secrets', W / 2, y + 106);
  const lines = [
    ['Fish caught today', String(g.dayCatch)],
    ['Sold at the shop', '$' + g.dayEarned],
    ['Still in the creel', '$' + creelValue(g)],
    ['What the day was worth', '$' + dayValue(g)],
    ['Quota', '$' + quota(g)],
    ['Coins in pocket', '$' + g.coins],
    ['Species in journal', Object.keys(g.journal).length + ' / ' + SPECIES.length],
  ];
  lines.forEach(([label, value], i) => {
    const ly = y + 158 + i * 40;
    ctx.textAlign = 'left';
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(220,240,250,0.92)';
    ctx.fillText(label, x + 70, ly);
    ctx.textAlign = 'right';
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillStyle = '#ffd75e';
    ctx.fillText(value, x + w - 70, ly);
  });
  ctx.textAlign = 'center';
}
