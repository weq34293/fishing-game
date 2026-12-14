// HUD and panels. One glance must answer: how many fish, what is today
// worth, how close is the quota, and what do I press next. Big type only.
import { W, H, BAITS, UPGRADES, SPECIES, RARITY_NAMES, RARITY_COLORS } from './config.js';
import { phaseOf, creelValue, dayValue, quota, comboMult, COMBO_WINDOW } from './world.js';
import { drawFish, speciesById } from './fish.js';
import { roundRect } from './render.js';
import { clamp } from './rng.js';

const INK = '#0a2233';
const PAPER = 'rgba(8,30,46,0.82)';

export function drawHud(ctx, g) {
  drawTopBar(ctx, g);
  // One banner at a time, ever: storm > combo > sonar > nibble hint.
  if (g.storm.active) drawStormBanner(ctx, g);
  else if (g.hoops.combo > 0 && ['lure', 'bite'].includes(g.mode)) drawComboBanner(ctx, g);
  else if (g.sonar.bannerT > 0) drawSonarBanner(ctx, g);
  else if (g.mode === 'lure') drawNibbleMeter(ctx, g);
  // The bait tray folds away while the lure swims — the water is the UI.
  if (g.mode === 'aim' || g.mode === 'cast') drawBaitTray(ctx, g);
  if (g.mode === 'fight') drawFightBar(ctx, g);
  if (g.mode === 'bite') drawBitePrompt(ctx, g);
  drawPrompt(ctx, g);
  if (g.mode === 'catch') drawCatchCard(ctx, g);
  if (g.mode === 'shop') drawShop(ctx, g);
  if (g.mode === 'journal') drawJournal(ctx, g);
  if (g.mode === 'dayend') drawDayEnd(ctx, g);
  if (g.toastT > 0 && !['shop', 'journal'].includes(g.mode)) drawToast(ctx, g);
}

// The combo, in display type: what the next catch is worth, and how
// long the chain has left. This is the lure-swim headline.
function drawComboBanner(ctx, g) {
  const mult = comboMult(g);
  const frac = g.mode === 'lure' ? clamp(g.hoops.timer / COMBO_WINDOW, 0, 1) : 1;
  const pulse = 1 + Math.sin(g.t * 6) * 0.025;
  ctx.save();
  ctx.translate(W / 2, 104);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'rgba(64,38,0,0.88)';
  roundRect(ctx, -196, -40, 392, 80, 40); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3.5;
  roundRect(ctx, -196, -40, 392, 80, 40); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillStyle = '#ffe95e';
  ctx.fillText(`COMBO ×${mult}`, 0, 6);
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(mult >= 4 ? 'MAX COMBO — CATCH VALUE ×4!' : `CATCH VALUE ×${mult} · THREAD ANOTHER RING`, 0, 30);
  if (g.mode === 'lure') {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundRect(ctx, -150, 34, 300, 5, 3); ctx.fill();
    ctx.fillStyle = frac < 0.3 ? '#ff7a5c' : '#ffd75e';
    roundRect(ctx, -150, 34, Math.max(6, 300 * frac), 5, 3); ctx.fill();
  }
  ctx.restore();
}

// One slim strip carries everything: title, catch count, today's value
// against quota, coins, day phase. The sky belongs to the fish, not panels.
function drawTopBar(ctx, g) {
  const phase = phaseOf(g);
  ctx.fillStyle = 'rgba(7,28,44,0.66)';
  roundRect(ctx, 12, 8, W - 24, 42, 21); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5;
  roundRect(ctx, 12, 8, W - 24, 42, 21); ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('GLASSLAKE', 34, 38);

  const stat = (x, label, value, accent) => {
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200,232,248,0.85)';
    ctx.fillText(label, x, 24);
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(value, x, 44);
  };
  stat(268, 'FISH', String(g.catchCount), '#7fe0d4');
  stat(348, "TODAY'S VALUE", '$' + dayValue(g), '#ffd75e');
  stat(512, 'COINS', '$' + g.coins, '#ffb02e');

  // Quota progress with the sun riding the track.
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200,232,248,0.85)';
  ctx.fillText(`DAY ${g.day} · ${phase.name} · QUOTA $${quota(g)}`, 640, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 640, 31, 560, 11, 6); ctx.fill();
  const q = clamp(dayValue(g) / quota(g), 0, 1);
  ctx.fillStyle = q >= 1 ? '#7fe0a8' : '#ffd75e';
  roundRect(ctx, 640, 31, Math.max(12, 560 * q), 11, 6); ctx.fill();
  const sunX = 640 + 560 * g.dayClock;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, 36.5, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(sunX, 36.5, 8, 0, Math.PI * 2); ctx.stroke();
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
}

function drawFightBar(ctx, g) {
  // Slim and translucent: the fish is the headline, this is the footnote.
  const x = 420, y = 652, w = 480;
  ctx.fillStyle = 'rgba(7,28,44,0.58)';
  roundRect(ctx, x, y, w, 56, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 56, 14); ctx.stroke();

  const f = g.hooked;
  ctx.textAlign = 'left';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillStyle = f && f.sp.rarity >= 4 ? '#ffd75e' : '#ffffff';
  ctx.fillText(f ? (f.sp.rarity >= 4 ? '👑 ' : '') + f.sp.name.toUpperCase() + ' ON THE LINE!' : 'FISH ON!',
               x + 16, y + 22);
  ctx.textAlign = 'right';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillStyle = g.surge > 0 ? '#ff7a5c' : '#7fe0a8';
  ctx.fillText(g.surge > 0 ? 'IT RUNS — LET GO!' : 'REEL IT IN!', x + w - 16, y + 22);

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
  bar(y + 29, 'DISTANCE', 1 - g.fightDist / 100, '#54c8ff');
  const s = clamp(g.strain / 100, 0, 1);
  bar(y + 43, 'LINE STRAIN', s, s < 0.55 ? '#7fe0a8' : s < 0.8 ? '#ffd75e' : '#ff5c47');
  ctx.fillStyle = 'rgba(255,92,71,0.55)';
  ctx.fillRect(x + 100 + (w - 116) * 0.86, y + 43, (w - 116) * 0.14, 11);
}

function drawNibbleMeter(ctx, g) {
  const circling = g.interested && g.nibble > 0.35;
  const text = circling
    ? (g.nibble > 0.8 ? 'SOMETHING IS CIRCLING…' : 'A FISH NOTICES THE GLOW…')
    : 'THREAD THE GOLD RINGS — BUILD THE COMBO!';
  ctx.font = '900 19px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 52;
  ctx.fillStyle = 'rgba(64,38,0,0.82)';
  roundRect(ctx, (W - w) / 2, 64, w, 44, 22); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2.5;
  roundRect(ctx, (W - w) / 2, 64, w, 44, 22); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(text, W / 2, 93);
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
  aim: 'HOLD to charge · release to cast · B shop · J journal',
  cast: '…',
  lure: 'Steer through the rings · E sonar · R reel in',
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
  // The peak frame: one huge fish, rarity in display type, weight and
  // value as the two numbers that matter. Bright teal card so the pale
  // epic fish pops; no small print.
  const c = g.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  const x = 300, y = 84, w = 680, h = 492;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#1d7f96');
  grad.addColorStop(1, '#0f4a6e');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 26); ctx.fill();
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 26); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.fillText('★ ' + RARITY_NAMES[sp.rarity] + ' CATCH ★', W / 2, y + 56);
  // Sunburst behind the fish.
  ctx.save();
  ctx.beginPath(); roundRect(ctx, x, y, w, h, 26); ctx.clip();
  ctx.translate(W / 2, y + 196);
  ctx.fillStyle = 'rgba(255,215,94,0.20)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(330, -34); ctx.lineTo(330, 34);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, sp, W / 2, y + 196, Math.min(520, 300 + c.kg * 26), 1,
    { t: g.t, wagSpeed: 5, tilt: Math.sin(g.t * 2.4) * 0.05 });
  if (g.lastCatchNew || g.lastCatchBest) {
    // Journal stamp, tilted like it was thumped onto the card.
    ctx.save();
    ctx.translate(x + w - 128, y + 118);
    ctx.rotate(0.16);
    ctx.strokeStyle = '#ffe95e'; ctx.lineWidth = 3.5;
    roundRect(ctx, -104, -26, 208, 52, 10); ctx.stroke();
    ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillStyle = '#ffe95e';
    ctx.fillText(g.lastCatchNew ? 'NEW SPECIES!' : 'PERSONAL BEST!', 0, 8);
    ctx.restore();
  }
  const badges = [];
  if (c.comboMult > 1) badges.push(`◎ COMBO ×${c.comboMult}`);
  if (c.stormBonus > 1) badges.push('⚡ STORM FRENZY');
  if (badges.length) badges.push(`VALUE ×${c.totalMult || c.comboMult || 1}`);
  if (badges.length) {
    ctx.font = '900 21px system-ui, sans-serif';
    const text = badges.join('   ');
    const bw = ctx.measureText(text).width + 44;
    ctx.fillStyle = '#5a3400';
    roundRect(ctx, W / 2 - bw / 2, y + 282, bw, 40, 20); ctx.fill();
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2.5;
    roundRect(ctx, W / 2 - bw / 2, y + 282, bw, 40, 20); ctx.stroke();
    ctx.fillStyle = '#ffe95e';
    ctx.fillText(text, W / 2, y + 309);
  }
  ctx.font = '900 54px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(sp.name, W / 2, y + 382);
  // Two big numbers: weight and worth.
  const stat = (cx, value, label, color) => {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, cx - 128, y + 402, 256, 72, 16); ctx.fill();
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, cx, y + 442);
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(230,248,255,0.92)';
    ctx.fillText(label, cx, y + 464);
  };
  stat(W / 2 - 142, c.kg.toFixed(1) + ' kg', 'WEIGHT', '#ffffff');
  stat(W / 2 + 142, '$' + c.value, 'VALUE', '#ffd75e');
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
  // The closing frame is a dawn celebration on a bright card: quota
  // smashed in display type, the journal parading, three big numbers.
  // No ledger small print. (Peak-end: end on the win, in daylight.)
  const met = dayValue(g) >= quota(g);
  const x = 218, y = 84, w = 844, h = 516;
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#fff6dd');
  grad.addColorStop(1, '#ffe3ae');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 26); ctx.fill();
  ctx.strokeStyle = '#e8a33c'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 26); ctx.stroke();
  if (met) {
    const colors = ['#e4572e', '#2e8b6e', '#2e7fc2', '#e87fa0', '#9a7fe0'];
    for (let i = 0; i < 56; i++) {
      const cx = x + 24 + ((i * 173 + Math.floor(g.t * 30)) % (w - 48));
      const cy = y + 18 + ((i * 211 + Math.floor(g.t * 46)) % (h - 60));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(i * 1.7 + g.t * 2);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.5;
      ctx.fillRect(-4, -2, 9, 4.5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillStyle = '#1a7d9c';
  ctx.fillText(`★ DAY ${g.day} COMPLETE ★`, W / 2, y + 50);
  ctx.font = '900 64px Georgia, serif';
  ctx.fillStyle = met ? '#c2431f' : '#33546e';
  ctx.fillText(met ? 'QUOTA SMASHED!' : 'THE LAKE SETTLES', W / 2, y + 118);
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillStyle = '#33546e';
  ctx.fillText(met
    ? `The dock cheers — $${dayValue(g)} against a $${quota(g)} quota`
    : `$${dayValue(g)} of $${quota(g)} — the lake keeps its secrets`, W / 2, y + 158);

  // The parade: every journal species swims the banner rows.
  const found = SPECIES.filter(sp => g.journal[sp.id]);
  const parade = found.length ? found : SPECIES.slice(0, 4);
  const perRow = Math.ceil(parade.length / 2);
  parade.forEach((sp, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, parade.length - row * perRow);
    const col = i - row * perRow;
    const px = W / 2 + (col - (inRow - 1) / 2) * 156;
    const bobY = y + 214 + row * 62 + Math.sin(g.t * 2.2 + i * 1.4) * 6;
    const len = Math.min(138, 82 + sp.rarity * 16);
    drawFish(ctx, sp, px, bobY, len, 1, { t: g.t, phase: i * 1.3, wagSpeed: 7 });
  });
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillStyle = '#1a7d9c';
  ctx.fillText(`LAKE JOURNAL — ${found.length} / ${SPECIES.length} SPECIES`, W / 2, y + 342);

  const stats = [
    ['$' + dayValue(g), 'DAY WORTH'],
    [String(g.dayCatch), 'FISH LANDED'],
    ['$' + g.coins, 'COINS IN POCKET'],
  ];
  stats.forEach(([value, label], i) => {
    const cx = x + 170 + i * 252;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    roundRect(ctx, cx - 112, y + 358, 224, 108, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(232,163,60,0.65)'; ctx.lineWidth = 2;
    roundRect(ctx, cx - 112, y + 358, 224, 108, 16); ctx.stroke();
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.fillStyle = '#c2431f';
    ctx.fillText(value, cx, y + 418);
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillStyle = '#7a5a34';
    ctx.fillText(label, cx, y + 446);
  });
  for (const px of [x + 62, x + w - 62]) {
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = '#ffd75e';
      ctx.beginPath();
      ctx.arc(px + ((i * 29) % 37) - 18, y + 456 - Math.floor(i / 3) * 13, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c98a1b'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + ((i * 29) % 37) - 18, y + 456 - Math.floor(i / 3) * 13, 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.textAlign = 'center';
}
