// Game state and lake ecology: who swims where, when they feed, what a
// catch is worth, and how a day is scored.
import { SPECIES, BAITS, BANDS, PHASES, SURFACE, quotaForDay } from './config.js';
import { makeRng, clamp } from './rng.js';

export function newGame(seed = 20261213) {
  return {
    rng: makeRng(seed),
    t: 0,
    mode: 'aim',            // aim | cast | lure | bite | fight | catch | shop | journal | dayend
    prevMode: 'aim',
    day: 1,
    dayClock: 0,            // 0..1 across the day
    dayLength: 300,         // seconds of fishing per day
    coins: 40,
    baitId: 'worm',
    baitStock: { worm: 12, shrimp: 4, glow: 2, star: 0 },
    gear: { rod: 0, line: 0, reel: 0, lamp: 0 },
    creel: [],              // today's unsold catch {speciesId, kg, value}
    catchCount: 0,          // total fish caught this run
    dayCatch: 0,
    dayEarned: 0,           // coins earned today (sales)
    bestKg: 0,
    journal: {},            // speciesId -> {count, bestKg}
    fish: [],
    particles: [],
    ripples: [],
    bubbles: [],
    // cast / lure
    aimX: 880,
    charge: 0,
    charging: false,
    lure: { x: 356, y: 138, vx: 0, vy: 0, inWater: false },
    castFrom: null, castTo: null, castT: 0,
    nibble: 0,              // 0..1 interest meter of the closest fish
    interested: null,
    biteTimer: 0,
    hookQuality: '',
    // fight
    hooked: null,           // fish object being fought
    fightDist: 0,           // 0..100, 0 = landed
    strain: 0,              // 0..100, 100 = line snaps
    surge: 0,               // >0 while the fish runs
    surgeDir: 1,
    surgeClock: 0,
    fishStamina: 1,
    breachT: 0,             // breach animation clock
    lastCatch: null,
    toast: '', toastT: 0,
    shopCursor: 0,
    paused: false,
    stats: { casts: 0, hookedCount: 0, lost: 0, perfect: 0 },
  };
}

export function phaseOf(g) {
  const c = g.dayClock;
  if (c < 0.22) return PHASES[0];
  if (c < 0.55) return PHASES[1];
  if (c < 0.82) return PHASES[2];
  return PHASES[3];
}

export function creelValue(g) {
  return g.creel.reduce((sum, c) => sum + c.value, 0);
}

export function dayValue(g) {
  // What the day was worth: sold coins plus the creel still on ice.
  return g.dayEarned + creelValue(g);
}

export function quota(g) { return quotaForDay(g.day); }

export function baitOf(g) { return BAITS.find(b => b.id === g.baitId); }

export function glowRadius(g) {
  return baitOf(g).glow + g.gear.lamp * 26;
}

function spawnFish(g, forceSpecies = null) {
  const phase = phaseOf(g).key;
  let pool = SPECIES.filter(s => s.hours.includes(phase));
  if (!pool.length) pool = SPECIES;
  // Weight by rarity: legendaries are a rumour, minnows are weather.
  const weights = pool.map(s => [26, 15, 7, 3.2, 0.7][s.rarity]);
  let sp = forceSpecies;
  if (!sp) {
    let roll = g.rng.next() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) { sp = pool[i]; break; }
    }
    sp = sp || pool[0];
  }
  const band = BANDS.find(b => b.key === sp.band);
  const dir = g.rng.chance(0.5) ? 1 : -1;
  const sizeMul = g.rng.range(0.8, 1.35);
  return {
    sp, x: g.rng.range(430, 1210), y: g.rng.range(band.y0 + 26, band.y1 - 22),
    dir, len: sp.len * sizeMul, sizeMul,
    speed: g.rng.range(14, 34) * (sp.len > 110 ? 0.7 : 1),
    phase: g.rng.range(0, Math.PI * 2),
    homeY: 0, state: 'cruise', interest: 0, nibbleClock: 0,
    kg: 0, value: 0,
  };
}

export function seedLake(g, count = 15) {
  g.fish = [];
  // Guarantee one of each band so the cross-section always reads alive.
  for (const bandKey of ['sunlit', 'kelp', 'twilight', 'abyss']) {
    const inBand = SPECIES.filter(s => s.band === bandKey);
    g.fish.push(spawnFish(g, inBand[g.rng.int(0, inBand.length - 1)]));
  }
  while (g.fish.length < count) g.fish.push(spawnFish(g));
  for (const f of g.fish) f.homeY = f.y;
}

export function rollCatch(g, fish) {
  const sp = fish.sp;
  const kg = Math.round((sp.kg[0] + (sp.kg[1] - sp.kg[0]) *
    Math.pow(g.rng.next(), 1.4) * fish.sizeMul) * 10) / 10;
  const value = Math.max(2, Math.round(kg * sp.price * (1 + sp.rarity * 0.25)));
  return { speciesId: sp.id, kg, value };
}

export function recordCatch(g, caught) {
  g.creel.push(caught);
  g.catchCount += 1;
  g.dayCatch += 1;
  g.bestKg = Math.max(g.bestKg, caught.kg);
  const j = g.journal[caught.speciesId] || { count: 0, bestKg: 0 };
  g.lastCatchNew = j.count === 0;
  g.lastCatchBest = caught.kg > j.bestKg && j.count > 0;
  j.count += 1; j.bestKg = Math.max(j.bestKg, caught.kg);
  g.journal[caught.speciesId] = j;
  g.lastCatch = caught;
}

// Ambient fish motion + interest in the lure. Returns events via g flags.
export function updateFish(g, dt) {
  const lureActive = g.mode === 'lure' || g.mode === 'bite';
  const glow = glowRadius(g);
  let best = null, bestScore = 0;

  for (const f of g.fish) {
    if (f === g.hooked) continue;
    const band = BANDS.find(b => b.key === f.sp.band);
    if (lureActive && f.state !== 'flee') {
      const d = Math.hypot(f.x - g.lure.x, f.y - g.lure.y);
      const sameBand = g.lure.y >= band.y0 - 30 && g.lure.y < band.y1 + 30;
      const baitMatch = f.sp.bait === g.baitId;
      const appetite = (baitMatch ? 1.6 : 0.55) * (sameBand ? 1 : 0.25);
      if (d < glow * 2.6) {
        f.interest = clamp(f.interest + dt * appetite * (1.4 - d / (glow * 2.6)), 0, 1.2);
      } else {
        f.interest = clamp(f.interest - dt * 0.25, 0, 1.2);
      }
      if (f.interest > 0.35 && d > 46) {
        // Steer toward a point just short of the lure, circling in.
        const ang = Math.atan2(g.lure.y - f.y, g.lure.x - f.x);
        const sp = f.speed * (1.6 + f.interest);
        f.x += Math.cos(ang) * sp * dt;
        f.y += Math.sin(ang) * sp * dt * 0.8;
        f.dir = Math.cos(ang) >= 0 ? 1 : -1;
        f.state = 'approach';
      } else if (f.interest > 0.35) {
        f.state = 'nibble';
        f.dir = g.lure.x >= f.x ? 1 : -1;
        f.y += Math.sin(g.t * 7 + f.phase) * 14 * dt;
      } else {
        f.state = 'cruise';
      }
      const score = f.interest * (d < 90 ? 1.5 : 1);
      if (f.state !== 'cruise' && score > bestScore) { bestScore = score; best = f; }
    } else {
      f.interest = clamp(f.interest - dt * 0.4, 0, 1.2);
      if (f.state !== 'flee') f.state = 'cruise';
    }

    if (f.state === 'cruise' || f.state === 'flee') {
      const sp = f.speed * (f.state === 'flee' ? 4.2 : 1);
      f.x += f.dir * sp * dt;
      f.y += Math.sin(g.t * 0.9 + f.phase) * 9 * dt + (f.homeY - f.y) * 0.25 * dt;
      if (f.x > 1245) f.dir = -1;
      if (f.x < 395) f.dir = 1;
      if (f.state === 'flee' && Math.abs(f.x - g.lure.x) > 320) f.state = 'cruise';
    }
    f.y = clamp(f.y, SURFACE + 24, 700);
  }

  g.interested = best;
  g.nibble = best ? clamp(best.interest, 0, 1) : Math.max(0, g.nibble - dt * 0.6);

  // Keep the lake stocked as fish are caught or flee.
  while (g.fish.length < 15) {
    const f = spawnFish(g);
    f.homeY = f.y;
    f.x = f.dir > 0 ? 400 : 1240;
    g.fish.push(f);
  }
}

export function splash(g, x, y, n = 26, power = 1) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: g.rng.range(-130, 130) * power, vy: g.rng.range(-330, -90) * power,
      r: g.rng.range(1.6, 4.6), life: g.rng.range(0.4, 0.95), age: 0, kind: 'drop',
    });
  }
  g.ripples.push({ x, y: SURFACE + 3, r: 6, age: 0 });
}

export function sparkle(g, x, y, n = 18, color = '#ffd75e') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: g.rng.range(-90, 90), vy: g.rng.range(-130, 30),
      r: g.rng.range(1.5, 3.6), life: g.rng.range(0.5, 1.1), age: 0,
      kind: 'spark', color,
    });
  }
}

export function updateParticles(g, dt) {
  for (const p of g.particles) {
    p.age += dt;
    if (p.kind === 'drop') p.vy += 780 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  g.particles = g.particles.filter(p => p.age < p.life);
  for (const r of g.ripples) { r.age += dt; r.r += 95 * dt; }
  g.ripples = g.ripples.filter(r => r.age < 1.5);
  if (g.rng.chance(dt * 6)) {
    g.bubbles.push({ x: g.rng.range(380, 1240), y: 712, r: g.rng.range(1.5, 4), v: g.rng.range(16, 40) });
  }
  for (const b of g.bubbles) { b.y -= b.v * dt; b.x += Math.sin(g.t * 2 + b.y * 0.05) * 8 * dt; }
  g.bubbles = g.bubbles.filter(b => b.y > SURFACE + 8);
}
