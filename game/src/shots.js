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
    // The peak moment: Old Glassback, the crowned legendary, breaches
    // clear of the lake on a singing line at dusk — teal and gold against
    // the orange sky, splash crown under it, the whole lake watching.
    g.dayClock = 0.72;                  // dusk
    g.t = 12.4;
    g.mode = 'fight';
    g.fish = [];
    placeFish(g, 'koi', 540, 360, 1, 1.0);
    placeFish(g, 'perch', 1030, 372, -1, 1.05);
    placeFish(g, 'pike', 680, 472, 1, 1.1);
    placeFish(g, 'trout', 1050, 466, -1, 1.0);
    placeFish(g, 'eel', 560, 566, 1, 1.05);
    placeFish(g, 'angler', 1100, 656, -1, 1.1);
    const king = placeFish(g, 'glassback', 842, 182, -1, 1.92);
    g.hooked = king;
    g.fightDist = 56;
    g.strain = 76;
    g.surge = 1.2;
    g.breachT = 0.42;
    splash(g, 838, SURFACE, 70, 1.9);
    splash(g, 720, SURFACE, 26, 1.1);
    splash(g, 960, SURFACE, 22, 1.0);
    for (const p of g.particles) { p.age = p.life * 0.32; p.y += p.vy * 0.17; p.x += p.vx * 0.17; }
    g.ripples.push({ x: 838, y: SURFACE + 3, r: 110, age: 0.55 });
    g.ripples.push({ x: 838, y: SURFACE + 3, r: 58, age: 0.22 });
  } else if (name === 'storm' || name === 'deep') {
    // STORM FRENZY mid-squall: rain, a lightning strike, fish leaping
    // clear of the heaving surface while the glow lure draws a crowd.
    g.dayClock = 0.68;                  // dusk under the squall
    g.t = 30.2;
    g.mode = 'lure';
    g.baitId = 'glow';
    g.storm.active = true;
    g.storm.t = 17;
    g.storm.flash = 0.62;
    g.storm.boltX = 1086;
    g.fish = [];
    placeFish(g, 'koi', 560, 362, 1, 1.05);
    placeFish(g, 'suncarp', 1080, 366, -1, 1.1);
    placeFish(g, 'pike', 600, 470, 1, 1.1);
    placeFish(g, 'trout', 1120, 462, -1, 1.05);
    const eel = placeFish(g, 'eel', 790, 548, 1, 1.3);
    placeFish(g, 'catfish', 1060, 578, -1, 1.2);
    placeFish(g, 'sturgeon', 580, 596, 1, 1.1);
    placeFish(g, 'angler', 1052, 658, -1, 1.0);
    g.lure.x = 900; g.lure.y = 548; g.lure.inWater = true;
    g.interested = eel;
    eel.interest = 0.9;
    g.nibble = 0.9;
    const jumper = (id, x, y, dir, vy, mul) => {
      const sp = speciesById(id);
      g.jumpers.push({ sp, dir, len: sp.len * mul, x, y, vx: dir * 110, vy, phase: x * 0.01 });
      splash(g, x - dir * 60, SURFACE, 18, 1.0);
    };
    jumper('suncarp', 548, 238, 1, -300, 1.3);
    jumper('koi', 852, 252, -1, 140, 1.2);
    jumper('pike', 1164, 232, -1, -200, 1.15);
    for (const p of g.particles) { p.age = p.life * 0.3; p.y += p.vy * 0.14; p.x += p.vx * 0.14; }
  } else if (name === 'deep-old') {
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
    g.lastCatch = { speciesId: 'mooncarp', kg: 6.4, value: 296, stormBonus: 2 };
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
