// Staged screenshot scenes (?shot=cover|hoops|catch|finale; sonar/storm kept). Each one puts the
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
    // The peak moment: Old Glassback breaches at dusk, the whole fish
    // inside the frame — sail clear of the HUD, tail clear of the edge —
    // spanning most of the width on a singing line. Sparse lake behind.
    g.dayClock = 0.72;                  // dusk
    g.t = 12.4;
    g.mode = 'fight';
    g.fish = [];
    placeFish(g, 'koi', 560, 368, 1, 0.95);
    placeFish(g, 'pike', 1010, 478, -1, 1.0);
    placeFish(g, 'eel', 600, 572, 1, 1.0);
    const king = placeFish(g, 'glassback', 802, 198, -1, 2.84);
    g.hooked = king;
    g.fightDist = 56;
    g.strain = 76;
    g.surge = 1.2;
    g.breachT = 0.42;
    g.hoops.combo = 3;                 // threaded x4 on the way in
    g.hoops.timer = 5;
    splash(g, 802, SURFACE, 54, 1.7);
    splash(g, 640, SURFACE, 26, 1.1);
    splash(g, 1040, SURFACE, 22, 1.0);
    for (const p of g.particles) { p.age = p.life * 0.32; p.y += p.vy * 0.17; p.x += p.vx * 0.17; }
    g.ripples.push({ x: 802, y: SURFACE + 3, r: 150, age: 0.55 });
    g.ripples.push({ x: 802, y: SURFACE + 3, r: 82, age: 0.22 });
  } else if (name === 'hoops') {
    // LURE COMBO HOOPS at noon: the glow threads a diagonal of gold
    // rings, COMBO x4 banked, a big Sun Carp chasing the light. Bright,
    // one objective, nothing else competing.
    g.dayClock = 0.38;                  // noon
    g.t = 24.6;
    g.mode = 'lure';
    g.baitId = 'glow';
    g.fish = [];
    const chaser = placeFish(g, 'suncarp', 498, 602, 1, 1.55);
    chaser.interest = 0.92;
    chaser.state = 'approach';
    placeFish(g, 'koi', 1138, 402, -1, 0.95);
    placeFish(g, 'trout', 520, 402, 1, 0.9);
    g.interested = chaser;
    g.nibble = 0.92;
    g.lure.x = 760; g.lure.y = 490; g.lure.inWater = true;
    g.hoops.combo = 3;
    g.hoops.timer = 4.6;
    g.hoops.rings = [
      { x: 642, y: 548, r: 40, phase: 0.6, burst: 0.72 },
      { x: 760, y: 490, r: 40, phase: 2.1, burst: 0 },
      { x: 940, y: 402, r: 40, phase: 4.0, burst: 0 },
      { x: 1120, y: 350, r: 40, phase: 1.2, burst: 0 },
    ];
    g.lureTrail = [];
    for (let i = 0; i < 30; i++) {
      const k = i / 29;
      g.lureTrail.push({
        x: 760 - k * 300 + Math.sin(k * 3.4) * 22,
        y: 490 + k * 140 + Math.sin(k * 5) * 12,
        age: k * 0.85,
      });
    }
    g.lureTrail.reverse();
    sparkle(g, 642, 548, 20, '#ffd75e');
    for (const p of g.particles) p.age = p.life * 0.35;
  } else if (name === 'sonar') {
    // SONAR ECHO at night: the ping rings out from the glow lure, a
    // sunken chest and a moon pearl blaze gold on the floor, and the
    // fish the echo woke turn toward the light.
    g.dayClock = 0.90;                  // night
    g.t = 36.4;
    g.mode = 'lure';
    g.baitId = 'glow';
    g.treasuresFound = 2;
    g.fish = [];
    placeFish(g, 'koi', 540, 366, 1, 1.0);
    placeFish(g, 'trout', 1120, 452, -1, 1.05);
    const eel = placeFish(g, 'eel', 646, 532, 1, 1.3);
    eel.sonarMarkT = 5;
    const cat = placeFish(g, 'catfish', 1086, 540, -1, 1.2);
    cat.sonarMarkT = 5;
    placeFish(g, 'angler', 470, 656, 1, 1.05);
    g.lure.x = 812; g.lure.y = 556; g.lure.inWater = true;
    g.lureTrail = [];
    for (let i = 0; i < 26; i++) {
      const k = i / 25;
      g.lureTrail.push({
        x: 812 - Math.sin(k * 2.6) * 130 - k * 60,
        y: 556 - k * 118 + Math.sin(k * 5) * 16,
        age: k * 0.85,
      });
    }
    g.lureTrail.reverse();
    g.sonar.cooldown = 4.2;
    g.sonar.pings = 3;
    g.sonar.rings = [
      { x: 812, y: 556, age: 0.34, maxR: 360 },
      { x: 812, y: 556, age: 0.62, maxR: 360 },
      { x: 812, y: 556, age: 0.92, maxR: 360 },
    ];
    g.sonar.bannerText = '◎ SONAR ECHO — 2 TREASURES REVEALED!';
    g.sonar.bannerT = 2.4;
    g.treasures = [
      { x: 1124, y: 672, kind: 'chest', name: 'Sunken Chest', value: 128,
        revealedT: 12, taken: false, phase: 1.2 },
      { x: 936, y: 676, kind: 'pearl', name: 'Moon Pearl', value: 84,
        revealedT: 12, taken: false, phase: 3.4 },
      { x: 1210, y: 672, kind: 'relic', name: 'Glass Relic', value: 142,
        revealedT: 0, taken: false, phase: 5.1 },
    ];
    sparkle(g, 1124, 636, 22, '#ffd75e');
    sparkle(g, 936, 642, 16, '#fff3d8');
    for (const p of g.particles) p.age = p.life * 0.35;
  } else if (name === 'finale') {
    // The closing celebration: quota smashed, the journal parading,
    // coins piled — the day ends on the win, not the ledger.
    g.dayClock = 0.10;                  // dawn
    g.t = 61.7;
    g.mode = 'dayend';
    g.coins = 612;
    g.catchCount = 21;
    g.dayCatch = 9;
    g.dayEarned = 386;
    g.treasuresFound = 3;
    g.creel = [{ speciesId: 'mooncarp', kg: 5.6, value: 148 }];
    g.journal = {
      minnow: { count: 4, bestKg: 0.4 }, perch: { count: 3, bestKg: 1.1 },
      koi: { count: 2, bestKg: 2.8 }, suncarp: { count: 2, bestKg: 6.2 },
      pike: { count: 2, bestKg: 3.4 }, trout: { count: 2, bestKg: 1.9 },
      eel: { count: 2, bestKg: 2.2 }, catfish: { count: 1, bestKg: 7.4 },
      mooncarp: { count: 1, bestKg: 5.6 },
    };
    g.fish = [];
    placeFish(g, 'koi', 1140, 392, -1, 0.95);
    sparkle(g, 640, 150, 30, '#ffd75e');
    for (const p of g.particles) p.age = p.life * 0.4;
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
    g.lureTrail = [];
    for (let i = 0; i < 22; i++) {
      const k = i / 21;
      g.lureTrail.push({
        x: 900 - k * 150 + Math.sin(k * 4.2) * 26,
        y: 548 - k * 96,
        age: k * 0.8,
      });
    }
    g.lureTrail.reverse();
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
    // The reward beat: an EPIC Moon Carp on the bright card, combo x4
    // banked into its value, journal stamp thumped on.
    g.dayClock = 0.70;                  // dusk
    g.t = 44.8;
    g.mode = 'catch';
    g.lastCatch = { speciesId: 'mooncarp', kg: 6.4, value: 384, stormBonus: 1, comboMult: 4, totalMult: 4 };
    g.lastCatchNew = true;
    g.creel.push(g.lastCatch);
    g.catchCount = 15; g.dayCatch = 8;
    g.journal.mooncarp = { count: 1, bestKg: 6.4 };
    g.fish = [];
    placeFish(g, 'koi', 1140, 386, -1, 0.95);
    placeFish(g, 'pike', 520, 560, 1, 0.95);
    sparkle(g, 640, 250, 30, '#ffd75e');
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
