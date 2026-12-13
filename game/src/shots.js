// Staged screenshot scenes (?shot=cover|deep|catch|shop). Each one puts the
// real game into a genuine mid-play state — same state the player reaches —
// then freezes the clock so the render is deterministic.
import { SURFACE } from './config.js';
import { seedLake, splash, sparkle } from './world.js';
import { speciesById } from './fish.js';

function richDay(g) {
  g.day = 3;
  g.coins = 268;
  g.catchCount = 14;
  g.dayCatch = 7;
  g.dayEarned = 96;
  g.creel = [
    { speciesId: 'koi', kg: 2.8, value: 38 },
    { speciesId: 'pike', kg: 3.4, value: 44 },
    { speciesId: 'trout', kg: 1.9, value: 27 },
  ];                                    // creel $109 + sold $96 = $205 today
  g.baitStock = { worm: 9, shrimp: 7, glow: 5, star: 2 };
  g.gear = { rod: 1, line: 1, reel: 1, lamp: 1 };
  g.journal = {
    minnow: { count: 4, bestKg: 0.4 }, perch: { count: 3, bestKg: 1.1 },
    koi: { count: 2, bestKg: 2.8 }, suncarp: { count: 1, bestKg: 6.2 },
    pike: { count: 2, bestKg: 3.4 }, trout: { count: 1, bestKg: 1.9 },
    eel: { count: 1, bestKg: 2.2 },
  };
}

function placeFish(g, id, x, y, dir, sizeMul = 1.15) {
  const sp = speciesById(id);
  const f = { sp, x, y, dir, len: sp.len * sizeMul, sizeMul, speed: 22,
              phase: x * 0.01, homeY: y, state: 'cruise', interest: 0,
              nibbleClock: 0, kg: 0, value: 0 };
  g.fish.push(f);
  return f;
}

export function stageShot(g, name) {
  seedLake(g);
  richDay(g);
  g.paused = true;

  if (name === 'cover') {
    // The peak moment: a giant Sun Carp breaches on a singing line at dusk.
    g.dayClock = 0.70;                  // dusk
    g.t = 12.4;
    g.mode = 'fight';
    g.fish = [];
    placeFish(g, 'koi', 560, 356, 1, 0.95);
    placeFish(g, 'perch', 1010, 368, -1, 1.0);
    placeFish(g, 'pike', 700, 468, 1, 1.05);
    placeFish(g, 'eel', 1080, 560, -1, 1.0);
    placeFish(g, 'angler', 1124, 658, -1, 1.05);
    const carp = placeFish(g, 'suncarp', 852, 188, -1, 1.72);
    g.hooked = carp;
    g.fightDist = 54;
    g.strain = 68;
    g.surge = 1.2;
    g.breachT = 0.42;
    splash(g, 852, SURFACE, 46, 1.55);
    splash(g, 760, SURFACE, 18, 0.9);
    for (const p of g.particles) { p.age = p.life * 0.35; p.y += p.vy * 0.16; p.x += p.vx * 0.16; }
    g.ripples.push({ x: 852, y: SURFACE + 3, r: 82, age: 0.5 });
    g.ripples.push({ x: 852, y: SURFACE + 3, r: 44, age: 0.2 });
  } else if (name === 'deep') {
    // Steering the glow through the twilight: ecology on show.
    g.dayClock = 0.90;                  // night
    g.t = 30.2;
    g.mode = 'lure';
    g.baitId = 'glow';
    g.fish = [];
    placeFish(g, 'minnow', 620, 348, 1, 1.1);
    placeFish(g, 'koi', 1040, 362, -1, 1.05);
    placeFish(g, 'pike', 560, 462, 1, 1.1);
    placeFish(g, 'trout', 1120, 452, -1, 1.0);
    const eel = placeFish(g, 'eel', 806, 548, 1, 1.25);
    placeFish(g, 'catfish', 1060, 578, -1, 1.15);
    placeFish(g, 'sturgeon', 590, 592, 1, 1.05);
    placeFish(g, 'angler', 1052, 654, -1, 0.98);
    placeFish(g, 'glassback', 566, 650, 1, 0.74);
    g.lure.x = 902; g.lure.y = 548; g.lure.inWater = true;
    g.interested = eel;
    eel.interest = 0.86;
    g.nibble = 0.86;
  } else if (name === 'catch') {
    // The reward beat: an epic Moon Carp at night, journal filling in.
    g.dayClock = 0.93;
    g.t = 44.8;
    g.mode = 'catch';
    g.lastCatch = { speciesId: 'mooncarp', kg: 5.6, value: 148 };
    g.lastCatchNew = true;
    g.creel.push(g.lastCatch);
    g.catchCount = 15; g.dayCatch = 8;
    g.journal.mooncarp = { count: 1, bestKg: 5.6 };
    g.fish = [];
    placeFish(g, 'koi', 1064, 360, -1, 1.0);
    placeFish(g, 'pike', 1046, 466, -1, 1.0);
    placeFish(g, 'eel', 520, 520, 1, 1.0);
    placeFish(g, 'angler', 1080, 664, -1, 1.05);
    sparkle(g, 640, 300, 30, '#ffd75e');
    for (const p of g.particles) p.age = p.life * 0.4;
  } else if (name === 'shop') {
    // The day's worth, itemised: sell, bait, gear, quota.
    g.dayClock = 0.76;                  // late dusk
    g.t = 58.1;
    g.mode = 'shop';
    g.shopCursor = 0;
    g.fish = [];
    placeFish(g, 'suncarp', 1080, 356, -1, 1.1);
    placeFish(g, 'catfish', 560, 580, 1, 1.1);
  }
}
