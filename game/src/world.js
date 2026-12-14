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
    // STORM FRENZY: a squall rolls over the lake, the whole food chain
    // goes wild — fish commit to the glow far faster, leap clear of the
    // surface, and anything landed mid-storm is worth double.
    storm: { active: false, t: 0, dur: 26, next: 34, flash: 0, boltX: 900, jumpClock: 0 },
    jumpers: [],            // ambient fish leaping during the frenzy
    stormEvent: '',         // 'start' | 'end' | '' — main.js toasts + sfx
    // SONAR ECHO: the lure pings the lake. The pulse rings out through
    // the glass water and wakes what the eye cannot see — sunken caches
    // on the floor glow gold for a few seconds, and fish caught in the
    // ring turn curious. Swim the glow onto a revealed cache to claim it.
    sonar: { cooldown: 0, rings: [], bannerT: 0, bannerText: '', pings: 0 },
    treasures: [],          // hidden caches {x,y,kind,value,revealedT,taken,phase}
    treasuresFound: 0,
    lureTrail: [],          // fading glow trail: the swim path reads at a glance
    // LURE COMBO HOOPS: gold rings hang in the water while the lure swims.
    // Thread the glow through a ring to build the combo — each ring raises
    // the catch-value multiplier (x2, x3, x4) and makes fish commit faster.
    // Let the combo clock run out and the chain breaks back to x1.
    hoops: { combo: 0, timer: 0, rings: [], best: 0, threaded: 0 },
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
  seedTreasures(g);
}

export function comboMult(g) {
  return Math.min(1 + g.hoops.combo, 4);
}

export function rollCatch(g, fish) {
  const sp = fish.sp;
  const kg = Math.round((sp.kg[0] + (sp.kg[1] - sp.kg[0]) *
    Math.pow(g.rng.next(), 1.4) * fish.sizeMul) * 10) / 10;
  const stormBonus = g.storm.active ? 2 : 1;
  const mult = comboMult(g);
  // Combo and storm stack toward the same x4 ceiling, never past it:
  // a frenzy catch at combo x2 already pays the maximum.
  const totalMult = Math.min(4, mult * stormBonus);
  const value = Math.max(2, Math.round(
    kg * sp.price * (1 + sp.rarity * 0.25) * totalMult));
  return { speciesId: sp.id, kg, value, stormBonus, comboMult: mult, totalMult };
}

// --- LURE COMBO HOOPS --------------------------------------------------
// Three gold rings hang in the water whenever the lure swims. Threading
// the glow through a ring's centre banks combo: the multiplier climbs
// x2 -> x3 -> x4, fish notice the lure faster, and the combo clock
// refills. Miss the clock and the chain snaps back to x1.
export const COMBO_WINDOW = 6;      // seconds to reach the next ring

function spawnRing(g, near = null) {
  let x = 640, y = 460;
  for (let tries = 0; tries < 12; tries++) {
    // Rings favour a reachable arc around the lure, never on top of it.
    const ang = g.rng.range(-0.9, 0.9) + (g.rng.chance(0.5) ? 0 : Math.PI);
    const dist = g.rng.range(190, 360);
    x = clamp((near ? near.x : g.lure.x) + Math.cos(ang) * dist, 470, 1190);
    y = clamp((near ? near.y : g.lure.y) + Math.sin(ang) * dist * 0.62,
              SURFACE + 56, 648);
    if (g.hoops.rings.every(r => Math.hypot(r.x - x, r.y - y) > 170) &&
        Math.hypot(g.lure.x - x, g.lure.y - y) > 150) break;
  }
  const ring = { x, y, r: 40, phase: g.rng.range(0, Math.PI * 2), burst: 0 };
  g.hoops.rings.push(ring);
  return ring;
}

export function startHoops(g) {
  g.hoops.combo = 0;
  g.hoops.timer = 0;
  g.hoops.rings = [];
  // First three rings fan out ahead of the splash point so the objective
  // reads instantly: swim the glow through the gold.
  const spots = [
    { x: g.lure.x + 150, y: SURFACE + 120 },
    { x: g.lure.x + 300, y: SURFACE + 220 },
    { x: g.lure.x - 170, y: SURFACE + 250 },
  ];
  for (const s of spots) {
    g.hoops.rings.push({
      x: clamp(s.x, 470, 1190), y: clamp(s.y, SURFACE + 56, 648),
      r: 40, phase: g.rng.range(0, Math.PI * 2), burst: 0,
    });
  }
}

export function clearHoops(g) {
  g.hoops.combo = 0;
  g.hoops.timer = 0;
  g.hoops.rings = [];
}

// Per-frame hoop bookkeeping while the lure swims.
// Returns 'ring' | 'lost' | '' for sound + feedback in main.js.
export function updateHoops(g, dt) {
  const h = g.hoops;
  let event = '';
  for (const r of h.rings) if (r.burst > 0) r.burst -= dt * 1.6;
  h.rings = h.rings.filter(r => r.burst > -0.6);
  if (h.combo > 0) {
    h.timer -= dt;
    if (h.timer <= 0) {
      h.combo = 0;
      h.timer = 0;
      event = 'lost';
    }
  }
  for (const r of h.rings) {
    if (r.burst > 0) continue;
    if (Math.hypot(r.x - g.lure.x, r.y - g.lure.y) < r.r - 8) {
      r.burst = 1;
      h.combo += 1;
      h.threaded += 1;
      h.best = Math.max(h.best, h.combo);
      h.timer = COMBO_WINDOW;
      sparkle(g, r.x, r.y, 30, '#ffd75e');
      spawnRing(g, r);
      event = 'ring';
      break;
    }
  }
  while (h.rings.filter(r => r.burst <= 0).length < 3) spawnRing(g);
  return event;
}

// The squall clock. First storm is guaranteed early so every player meets
// it; after that it returns on a loose rhythm. While it rages, ambient
// fish leap clear of the water and lightning strobes the lake.
export function updateStorm(g, dt) {
  const s = g.storm;
  g.stormEvent = '';
  if (s.flash > 0) s.flash -= dt * 3.2;
  if (!s.active) {
    s.next -= dt;
    if (s.next <= 0) {
      s.active = true;
      s.t = s.dur;
      s.flash = 1;
      s.boltX = g.rng.range(520, 1180);
      g.stormEvent = 'start';
    }
  } else {
    s.t -= dt;
    if (g.rng.chance(dt * 0.22)) {          // lightning strike
      s.flash = 1;
      s.boltX = g.rng.range(460, 1220);
      g.stormEvent = 'bolt';
    }
    s.jumpClock -= dt;
    if (s.jumpClock <= 0) {                 // a fish throws itself skyward
      s.jumpClock = g.rng.range(0.45, 1.0);
      const pool = SPECIES.filter(sp => sp.len >= 52 && sp.len <= 150);
      const sp = pool[g.rng.int(0, pool.length - 1)];
      const dir = g.rng.chance(0.5) ? 1 : -1;
      g.jumpers.push({
        sp, dir, len: sp.len * g.rng.range(0.95, 1.45),
        x: g.rng.range(470, 1200), y: SURFACE - 4,
        vx: dir * g.rng.range(60, 170), vy: -g.rng.range(330, 520),
        phase: g.rng.range(0, 6),
      });
      splash(g, g.jumpers[g.jumpers.length - 1].x, SURFACE, 12, 0.8);
    }
    if (s.t <= 0) {
      s.active = false;
      s.next = g.rng.range(55, 95);
      g.stormEvent = 'end';
    }
  }
  for (const j of g.jumpers) {
    j.vy += 900 * dt;
    j.x += j.vx * dt;
    j.y += j.vy * dt;
    if (j.y > SURFACE + 6 && j.vy > 0 && !j.landed) {
      j.landed = true;
      splash(g, j.x, SURFACE, 16, 1.0);
    }
  }
  g.jumpers = g.jumpers.filter(j => !j.landed);
}

// --- SONAR ECHO -------------------------------------------------------
// Three caches rest on the lake floor at all times, invisible but for an
// occasional glint. A sonar ping from the lure reveals every cache inside
// its radius for 14 seconds and stirs nearby fish; touching a revealed
// cache with the glow claims its coins (and counts toward the day quota).
export const TREASURE_KINDS = [
  { kind: 'chest', name: 'Sunken Chest', base: 55 },
  { kind: 'pearl', name: 'Moon Pearl', base: 40 },
  { kind: 'relic', name: 'Glass Relic', base: 75 },
];

export function spawnTreasure(g, kindIdx = null) {
  const def = TREASURE_KINDS[kindIdx == null
    ? g.rng.int(0, TREASURE_KINDS.length - 1) : kindIdx % TREASURE_KINDS.length];
  let x = g.rng.range(500, 1180);
  for (let tries = 0; tries < 8; tries++) {
    if (g.treasures.every(t => Math.abs(t.x - x) > 190)) break;
    x = g.rng.range(500, 1180);
  }
  const t = {
    x, y: g.rng.range(664, 688), kind: def.kind, name: def.name,
    value: Math.round(def.base * g.rng.range(0.8, 1.5)) + (g.day - 1) * 12,
    revealedT: 0, taken: false, phase: g.rng.range(0, Math.PI * 2),
  };
  g.treasures.push(t);
  return t;
}

export function seedTreasures(g) {
  g.treasures = [];
  for (let i = 0; i < 3; i++) spawnTreasure(g, i);
}

// Fire one ping from the lure. Returns how many caches it revealed.
export function pingSonar(g) {
  const s = g.sonar;
  if (s.cooldown > 0) return -1;
  s.cooldown = 6;
  s.pings += 1;
  for (let i = 0; i < 3; i++) {
    s.rings.push({ x: g.lure.x, y: g.lure.y, age: -i * 0.22, maxR: 360 });
  }
  let revealed = 0;
  for (const t of g.treasures) {
    if (!t.taken && Math.hypot(t.x - g.lure.x, t.y - g.lure.y) < 380) {
      t.revealedT = 14;
      revealed += 1;
    }
  }
  for (const f of g.fish) {
    if (Math.hypot(f.x - g.lure.x, f.y - g.lure.y) < 330) {
      f.interest = clamp(f.interest + 0.30, 0, 1.2);
      f.sonarMarkT = 6;
    }
  }
  s.bannerText = revealed > 0
    ? `◎ SONAR ECHO — ${revealed} TREASURE${revealed > 1 ? 'S' : ''} REVEALED!`
    : '◎ SONAR ECHO — the deep keeps quiet…';
  s.bannerT = 2.6;
  return revealed;
}

// Per-frame sonar bookkeeping. Returns a claimed treasure or null.
export function updateSonar(g, dt) {
  const s = g.sonar;
  if (s.cooldown > 0) s.cooldown -= dt;
  if (s.bannerT > 0) s.bannerT -= dt;
  for (const r of s.rings) r.age += dt;
  s.rings = s.rings.filter(r => r.age < 1.5);
  let claimed = null;
  for (const t of g.treasures) {
    if (t.revealedT > 0) t.revealedT -= dt;
    if (!t.taken && t.revealedT > 0 && g.mode === 'lure' &&
        Math.hypot(t.x - g.lure.x, t.y - g.lure.y) < 48) {
      t.taken = true;
      claimed = t;
    }
  }
  if (claimed) {
    g.treasures = g.treasures.filter(t => t !== claimed);
    g.treasuresFound += 1;
    g.coins += claimed.value;
    g.dayEarned += claimed.value;
    spawnTreasure(g);           // the lake always hides another
  }
  return claimed;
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
    if (f.sonarMarkT > 0) f.sonarMarkT -= dt;
    if (f === g.hooked) continue;
    const band = BANDS.find(b => b.key === f.sp.band);
    if (lureActive && f.state !== 'flee') {
      const d = Math.hypot(f.x - g.lure.x, f.y - g.lure.y);
      const sameBand = g.lure.y >= band.y0 - 30 && g.lure.y < band.y1 + 30;
      const baitMatch = f.sp.bait === g.baitId;
      // Storm frenzy: hunger overrides caution — interest builds ~3x and
      // even the wrong bait in the wrong band gets investigated.
      const frenzy = g.storm.active ? 2.9 : 1;
      // A threaded combo makes the glow irresistible: each ring in the
      // chain pulls bites in faster.
      const comboPull = 1 + g.hoops.combo * 0.55;
      const appetite = (baitMatch ? 1.6 : 0.55) *
        (sameBand || g.storm.active ? 1 : 0.25) * frenzy * comboPull;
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
      const sp = f.speed * (f.state === 'flee' ? 4.2 : g.storm.active ? 1.9 : 1);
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
