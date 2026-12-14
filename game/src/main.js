// Glasslake — steer the glow, hook the deep.
// Loop: aim & charge a cast, swim the glowing lure through four depth
// bands, strike on the bite, fight the run on line strain, then sell the
// creel at the dockside shop and beat the day's quota.
import { W, H, SURFACE, ROD_TIP, BAITS, UPGRADES } from './config.js';
import { newGame, seedLake, updateFish, updateParticles, splash, sparkle,
         rollCatch, recordCatch, creelValue, dayValue, quota, baitOf,
         updateStorm, pingSonar, updateSonar, startHoops, clearHoops,
         updateHoops, comboMult } from './world.js';
import { drawScene } from './render.js';
import { drawHud, shopRows } from './hud.js';
import { makeInput } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';
import { clamp, lerp } from './rng.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const g = newGame();
seedLake(g);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(g, shot);

// Debug/testing handle (also handy for screenshot staging).
window.__glasslake = { g, input };

function toast(msg, dur = 2.4) { g.toast = msg; g.toastT = dur; }

function startCast() {
  if (g.baitStock[g.baitId] <= 0) {
    toast(`Out of ${baitOf(g).name}! Buy more at the shop [B]`);
    sfx.denied();
    return;
  }
  g.baitStock[g.baitId] -= 1;
  g.stats.casts += 1;
  const tip = g.rodTipNow || ROD_TIP;
  // Charge sets how close to the aim ring the lure lands: full charge is
  // dead-on, a weak cast falls short toward the dock.
  const reach = 0.45 + g.charge * 0.55;
  const landX = clamp(tip.x + (g.aimX - tip.x) * reach + g.rng.range(-14, 14), 400, 1240);
  g.castFrom = { x: tip.x, y: tip.y };
  g.castTo = { x: landX, y: SURFACE + 6 };
  g.castT = 0;
  g.mode = 'cast';
  g.charging = false;
  sfx.cast();
}

function landLure() {
  g.lure.x = g.castTo.x; g.lure.y = SURFACE + 10;
  g.lure.vx = 0; g.lure.vy = 26;
  g.lure.inWater = true;
  g.mode = 'lure';
  g.nibble = 0;
  startHoops(g);              // gold rings fan out: thread them for combo
  splash(g, g.lure.x, SURFACE, 22, 0.8);
  sfx.splash();
  // A sloppy splash spooks the shallows.
  for (const f of g.fish) {
    if (Math.abs(f.x - g.lure.x) < 90 && f.y < SURFACE + 110) f.state = 'flee';
  }
}

function triggerBite(fish) {
  g.mode = 'bite';
  g.hooked = fish;
  g.biteTimer = 0.85 + g.gear.rod * 0.12;
  splash(g, fish.x, Math.min(fish.y, SURFACE + 4), 16, 0.7);
  sfx.bite();
}

function strike() {
  const f = g.hooked;
  if (!f) { g.mode = 'lure'; return; }
  const frac = g.biteTimer / (0.85 + g.gear.rod * 0.12);
  g.hookQuality = frac > 0.62 ? 'PERFECT HOOKSET!' : frac > 0.3 ? 'Solid hookset' : 'Barely hooked…';
  if (frac > 0.62) g.stats.perfect += 1;
  g.stats.hookedCount += 1;
  g.mode = 'fight';
  g.fightDist = clamp((f.x - 330) / 9.2, 26, 96);
  g.strain = frac > 0.62 ? 14 : 30;
  g.fishStamina = 1;
  g.surge = 0;
  g.surgeClock = g.rng.range(1.2, 2.4);
  g.breachT = 0;
  toast(g.hookQuality, 1.6);
  splash(g, f.x, SURFACE, 30, 1.1);
  sfx.hook();
}

function loseFish(reason) {
  const f = g.hooked;
  if (f) {
    f.state = 'flee';
    f.dir = f.x > 700 ? 1 : -1;
    f.interest = 0;
  }
  g.hooked = null;
  g.stats.lost += 1;
  clearHoops(g);
  g.mode = 'aim';
  g.lure.inWater = false;
  toast(reason, 2.6);
}

function landFish() {
  const f = g.hooked;
  const caught = rollCatch(g, f);
  recordCatch(g, caught);
  g.fish = g.fish.filter(x => x !== f);
  g.hooked = null;
  g.hoops.rings = [];
  g.mode = 'catch';
  g.lure.inWater = false;
  splash(g, 360, SURFACE, 36, 1.2);
  sparkle(g, W / 2, 300, 26, '#ffd75e');
  sfx.splash();
  sfx.fanfare(f.sp.rarity);
}

function updateFight(dt) {
  const f = g.hooked;
  if (!f) { g.mode = 'aim'; return; }
  const strength = f.sp.strength * f.sizeMul;
  const reelPower = (7.5 + g.gear.reel * 2.6) * (1.25 - g.fishStamina * 0.45);
  const strainLimit = 1 + g.gear.line * 0.22 + g.gear.rod * 0.10;

  g.surgeClock -= dt;
  if (g.surge <= 0 && g.surgeClock <= 0) {
    g.surge = g.rng.range(0.9, 1.9) * (0.7 + strength * 0.35);
    g.surgeDir = g.rng.chance(0.5) ? -1 : 1;
    g.surgeClock = g.rng.range(1.6, 3.2) / (0.6 + g.fishStamina);
    if (f.y < SURFACE + 130 && g.rng.chance(0.55)) {
      g.breachT = 0.85;             // it leaps!
      sfx.breach();
      splash(g, f.x, SURFACE, 34, 1.3);
    }
  }
  if (g.surge > 0) g.surge -= dt;

  const reeling = input.actionDown;
  const lean = (input.held('a', 'arrowleft') ? -1 : 0) +
               (input.held('d', 'arrowright') ? 1 : 0);
  const leanBonus = lean !== 0 && lean === -g.surgeDir ? 0.55 : lean !== 0 ? 1.25 : 1;

  if (reeling) {
    g.fightDist -= reelPower * dt * (g.surge > 0 ? 0.25 : 1);
    g.fishStamina = clamp(g.fishStamina - dt * 0.045 / strength, 0.15, 1);
    if (g.rng.chance(dt * 14)) sfx.reel();
  }
  if (g.surge > 0) {
    g.fightDist += strength * 5.2 * g.fishStamina * dt;
    if (reeling) {
      g.strain += (26 + strength * 13) * leanBonus / strainLimit * dt;
      if (g.strain > 72 && g.rng.chance(dt * 3)) sfx.strain();
    } else {
      g.strain -= 20 * dt;
    }
  } else {
    g.strain -= (reeling ? 7 : 26) * dt;
    if (reeling) g.strain += strength * 3.2 / strainLimit * dt;
  }
  g.strain = clamp(g.strain, 0, 104);
  g.fightDist = clamp(g.fightDist, 0, 108);

  // Fish position follows distance; it thrashes across the surface zone.
  const targetX = 340 + g.fightDist * 9.2;
  f.x = lerp(f.x, targetX + Math.sin(g.t * 1.7) * 34, dt * 2.4);
  f.dir = g.surge > 0 ? 1 : -1;
  if (g.breachT > 0) {
    g.breachT -= dt;
    const k = 1 - Math.abs(g.breachT / 0.85 - 0.5) * 2;
    f.y = SURFACE - 26 - k * (120 + f.len * 0.35);
  } else {
    f.y = lerp(f.y, SURFACE + 44 + Math.sin(g.t * 2.6) * 20, dt * 2.2);
  }

  if (g.strain >= 100) { sfx.snap(); loseFish('THE LINE SNAPPED! Upgrade line at the shop [B]'); return; }
  if (g.fightDist >= 107) { loseFish('It spooled you and vanished into the deep…'); return; }
  if (g.fightDist <= 0.5) landFish();
}

function updateLure(dt) {
  const lure = g.lure;
  // Steer: pointer pulls the glow, WASD/arrows swim it directly.
  const dx = input.mouse.x - lure.x, dy = input.mouse.y - lure.y;
  const d = Math.hypot(dx, dy);
  if (d > 12) {
    const pull = clamp(d * 2.6, 0, 300);
    lure.vx += (dx / d) * pull * dt * 3.2;
    lure.vy += (dy / d) * pull * dt * 3.2;
  }
  const kx = (input.held('d', 'arrowright') ? 1 : 0) - (input.held('a', 'arrowleft') ? 1 : 0);
  const ky = (input.held('s', 'arrowdown') ? 1 : 0) - (input.held('w', 'arrowup') ? 1 : 0);
  lure.vx += kx * 620 * dt;
  lure.vy += ky * 620 * dt;
  lure.vy += 34 * dt;                    // slow sink
  lure.vx *= Math.pow(0.12, dt);
  lure.vy *= Math.pow(0.12, dt);
  lure.x = clamp(lure.x + lure.vx * dt, 372, 1252);
  lure.y = clamp(lure.y + lure.vy * dt, SURFACE + 16, 694);
  // Glow trail: the swim path stays written on the water for a second,
  // so steering the lure is a visible act, not a teleporting dot.
  g.lureTrail.push({ x: lure.x, y: lure.y, age: 0 });
  for (const p of g.lureTrail) p.age += dt;
  g.lureTrail = g.lureTrail.filter(p => p.age < 0.9).slice(-42);
  // LURE COMBO HOOPS: threading a gold ring banks the multiplier.
  const hoopEvent = updateHoops(g, dt);
  if (hoopEvent === 'ring') sfx.ring(comboMult(g));
  else if (hoopEvent === 'lost') { sfx.comboLost(); toast('Combo lost — thread the rings again', 1.6); }
  // SONAR ECHO: E or a click pings the lake from the lure.
  if (input.hit('e') || input.actionPressed) {
    if (pingSonar(g) >= 0) sfx.sonar();
  }
  if (g.rng.chance(dt * 5)) {
    g.bubbles.push({ x: lure.x + g.rng.range(-8, 8), y: lure.y, r: g.rng.range(1.4, 3), v: 34 });
  }
  // The interested fish commits when its interest peaks near the lure.
  const f = g.interested;
  if (f && f.interest >= 1 && Math.hypot(f.x - lure.x, f.y - lure.y) < 74) {
    triggerBite(f);
  }
  if (input.hit('r')) {
    clearHoops(g);
    g.mode = 'aim';
    lure.inWater = false;
    toast('Reeled in empty — cast again');
  }
}

function shopAction() {
  const rows = shopRows(g);
  const row = rows[g.shopCursor];
  if (!row) return;
  if (row.kind === 'sell') {
    const v = creelValue(g);
    if (!v) { toast('The creel is empty'); sfx.denied(); return; }
    g.coins += v;
    g.dayEarned += v;
    g.creel = [];
    toast(`Sold for $${v} — day worth $${dayValue(g)}`);
    sfx.coin();
  } else if (row.kind === 'bait') {
    if (g.coins < row.price) { toast('Not enough coins'); sfx.denied(); return; }
    g.coins -= row.price;
    g.baitStock[row.id] += 5;
    toast('+5 ' + BAITS.find(b => b.id === row.id).name);
    sfx.buy();
  } else if (row.kind === 'gear') {
    if (row.price == null) { toast('Already the finest on the lake'); return; }
    if (g.coins < row.price) { toast('Not enough coins — sell some fish!'); sfx.denied(); return; }
    g.coins -= row.price;
    g.gear[row.id] += 1;
    const up = UPGRADES.find(u => u.id === row.id);
    toast(`${up.name} upgraded: ${up.levels[g.gear[row.id]]}`);
    sfx.buy();
  } else if (row.kind === 'sleep') {
    endDay();
  }
}

function endDay() {
  g.mode = 'dayend';
  sfx.dayEnd();
}

function nextDay() {
  // Unsold creel is sold at dawn market for half price — plan your sales!
  const v = Math.floor(creelValue(g) / 2);
  if (v) { g.coins += v; }
  g.creel = [];
  g.day += 1;
  g.dayClock = 0;
  g.dayCatch = 0;
  g.dayEarned = 0;
  g.mode = 'aim';
  clearHoops(g);
  seedLake(g);
  toast(`Day ${g.day} — quota $${quota(g)}. The lake wakes…`, 3);
}

function update(dt) {
  if (g.paused) return;
  g.t += dt;
  if (g.toastT > 0) g.toastT -= dt;

  if (g.rng.chance(dt * 0.16)) sfx.pluck();
  const fishing = ['aim', 'cast', 'lure', 'bite', 'fight'].includes(g.mode);
  if (fishing) {
    g.dayClock += dt / g.dayLength;
    if (g.dayClock >= 1) { g.dayClock = 1; endDay(); }
  }

  // Bait switching.
  if (['aim', 'lure'].includes(g.mode)) {
    BAITS.forEach((b, i) => {
      if (input.hit(String(i + 1))) { g.baitId = b.id; toast(b.name + ' tied on'); }
    });
  }
  if (input.hit('b', 'tab') && ['aim', 'lure'].includes(g.mode)) {
    g.prevMode = 'aim'; g.mode = 'shop'; g.lure.inWater = false; clearHoops(g);
  } else if (input.hit('b', 'escape') && g.mode === 'shop') {
    g.mode = 'aim';
  }
  if (input.hit('j') && ['aim', 'lure'].includes(g.mode)) {
    g.mode = 'journal'; g.lure.inWater = false; clearHoops(g);
  } else if ((input.hit('j') || input.hit('escape')) && g.mode === 'journal') {
    g.mode = 'aim';
  }

  switch (g.mode) {
    case 'aim': {
      g.aimX = clamp(input.mouse.x, 420, 1240);
      if (input.held('a', 'arrowleft')) g.aimX = clamp(g.aimX - 420 * dt, 420, 1240);
      if (input.held('d', 'arrowright')) g.aimX = clamp(g.aimX + 420 * dt, 420, 1240);
      if (input.actionPressed) { g.charging = true; g.charge = 0; }
      if (g.charging && input.actionDown) {
        g.charge = clamp(g.charge + dt * 1.15, 0, 1);
      }
      if (g.charging && input.actionReleased) startCast();
      break;
    }
    case 'cast': {
      g.castT += dt / 0.85;
      const k = clamp(g.castT, 0, 1);
      g.lure.x = lerp(g.castFrom.x, g.castTo.x, k);
      g.lure.y = lerp(g.castFrom.y, g.castTo.y, k) - Math.sin(k * Math.PI) * 190;
      if (g.castT >= 1) landLure();
      break;
    }
    case 'lure': updateLure(dt); break;
    case 'bite': {
      g.biteTimer -= dt;
      const f = g.hooked;
      if (f) { f.x = lerp(f.x, g.lure.x, dt * 6); f.y = lerp(f.y, g.lure.y, dt * 6); }
      if (input.actionPressed) strike();
      else if (g.biteTimer <= 0) {
        if (f) { f.state = 'flee'; f.interest = 0; }
        g.hooked = null;
        g.mode = 'lure';
        toast('Too slow — it spat the hook!');
        sfx.denied();
      }
      break;
    }
    case 'fight': updateFight(dt); break;
    case 'catch':
      if (input.actionPressed || input.hit('enter')) g.mode = 'aim';
      break;
    case 'shop': {
      const rows = shopRows(g);
      if (input.hit('arrowup', 'w')) g.shopCursor = (g.shopCursor + rows.length - 1) % rows.length;
      if (input.hit('arrowdown', 's')) g.shopCursor = (g.shopCursor + 1) % rows.length;
      if (input.hit('enter') || input.mouse.clicked) shopAction();
      break;
    }
    case 'dayend':
      if (input.hit('enter') || input.actionPressed) nextDay();
      break;
    default: break;
  }

  // The squall runs on fishing time: it can break over a cast, a lure
  // swim or a fight, and landing a fish inside it pays double.
  if (fishing) {
    updateStorm(g, dt);
    if (g.stormEvent === 'start') {
      toast('⚡ STORM FRENZY! The lake goes wild — catches worth ×2!', 3.2);
      sfx.thunder();
    } else if (g.stormEvent === 'bolt') {
      sfx.thunder();
    } else if (g.stormEvent === 'end') {
      toast('The storm passes… the lake settles', 2.4);
    }
  }
  const claimed = updateSonar(g, dt);
  if (claimed) {
    toast(`💰 ${claimed.name} claimed — +$${claimed.value}! (${g.treasuresFound} found)`, 3);
    sparkle(g, claimed.x, claimed.y - 16, 34, '#ffd75e');
    sfx.treasure();
  }
  if (g.mode !== 'lure' && g.mode !== 'bite' && g.lureTrail.length) {
    for (const p of g.lureTrail) p.age += dt * 2;
    g.lureTrail = g.lureTrail.filter(p => p.age < 0.9);
  }
  updateFish(g, dt);
  updateParticles(g, dt);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  input.beginFrame();
  update(dt);
  input.endFrame();
  ctx.clearRect(0, 0, W, H);
  drawScene(ctx, g);
  drawHud(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
