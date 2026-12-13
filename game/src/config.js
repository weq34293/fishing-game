// Glasslake — species, baits, upgrades and depth bands.
// The lake is a glass cross-section: four depth bands, each with its own
// ecology. What bites depends on depth, bait, and the hour of the day.

export const W = 1280;
export const H = 720;
export const SURFACE = 302;          // y of the water line
export const DOCK_X = 268;           // where the angler stands
export const ROD_TIP = { x: 432, y: 108 };

export const BANDS = [
  { key: 'sunlit',   name: 'SUNLIT SHALLOWS', y0: 302, y1: 408, tint: 'rgba(64,196,205,0.20)' },
  { key: 'kelp',     name: 'KELP FOREST',     y0: 408, y1: 516, tint: 'rgba(28,150,120,0.20)' },
  { key: 'twilight', name: 'TWILIGHT DEEP',   y0: 516, y1: 622, tint: 'rgba(38,80,160,0.24)' },
  { key: 'abyss',    name: 'THE ABYSS',       y0: 622, y1: 720, tint: 'rgba(10,16,54,0.34)' },
];

export function bandAt(y) {
  for (const b of BANDS) if (y >= b.y0 && y < b.y1) return b;
  return BANDS[BANDS.length - 1];
}

// pattern: stripes | spots | scales | glow | plain | crown
// hours: which day phases the species feeds in (dawn/noon/dusk/night)
export const SPECIES = [
  { id:'minnow',   name:'Sun Minnow',      band:'sunlit',   len:34,  kg:[0.1,0.5],  price:6,   strength:0.25, bait:'worm',   pattern:'plain',   body:'#ffd75e', belly:'#fff3c4', fin:'#f2a541', hours:['dawn','noon','dusk'], rarity:0 },
  { id:'perch',    name:'Reed Perch',      band:'sunlit',   len:52,  kg:[0.4,1.4],  price:11,  strength:0.45, bait:'worm',   pattern:'stripes', body:'#7fc24a', belly:'#e8f5b0', fin:'#3e7d32', hours:['dawn','noon','dusk'], rarity:0 },
  { id:'koi',      name:'Copper Koi',      band:'sunlit',   len:74,  kg:[1.2,3.6],  price:26,  strength:0.8,  bait:'shrimp', pattern:'spots',   body:'#f6f0e2', belly:'#ffffff', fin:'#e4572e', hours:['noon','dusk'],        rarity:1 },
  { id:'suncarp',  name:'Sun Carp',        band:'sunlit',   len:118, kg:[3.0,8.5],  price:44,  strength:1.35, bait:'shrimp', pattern:'scales',  body:'#ffb02e', belly:'#ffe9a8', fin:'#e4572e', hours:['dawn','dusk'],        rarity:2 },
  { id:'pike',     name:'Kelp Pike',       band:'kelp',     len:96,  kg:[1.6,5.0],  price:30,  strength:1.15, bait:'shrimp', pattern:'stripes', body:'#2e8b6e', belly:'#cfe8a8', fin:'#175c46', hours:['dawn','noon','dusk'], rarity:1 },
  { id:'trout',    name:'Mirror Trout',    band:'kelp',     len:70,  kg:[0.9,2.8],  price:24,  strength:0.85, bait:'worm',   pattern:'spots',   body:'#9fd8e8', belly:'#f4fbff', fin:'#e87fa0', hours:['dawn','dusk','night'],rarity:1 },
  { id:'eel',      name:'Lantern Eel',     band:'kelp',     len:110, kg:[1.0,3.2],  price:38,  strength:1.0,  bait:'glow',   pattern:'glow',    body:'#3a4a8c', belly:'#8fb7ff', fin:'#ffd75e', hours:['dusk','night'],       rarity:2 },
  { id:'catfish',  name:'Twilight Catfish',band:'twilight', len:128, kg:[3.5,10],   price:52,  strength:1.6,  bait:'shrimp', pattern:'plain',   body:'#5b5f97', belly:'#c9cbe8', fin:'#34365e', hours:['dusk','night'],       rarity:2 },
  { id:'sturgeon', name:'Crystal Sturgeon',band:'twilight', len:142, kg:[4.0,12],   price:78,  strength:1.9,  bait:'glow',   pattern:'scales',  body:'#b8e6f0', belly:'#ffffff', fin:'#5e8fd6', hours:['noon','night'],       rarity:3 },
  { id:'mooncarp', name:'Moon Carp',       band:'twilight', len:104, kg:[2.5,7.0],  price:96,  strength:1.5,  bait:'star',   pattern:'glow',    body:'#e8ecff', belly:'#ffffff', fin:'#9a7fe0', hours:['night'],              rarity:3 },
  { id:'angler',   name:'Abyss Angler',    band:'abyss',    len:96,  kg:[2.0,6.5],  price:88,  strength:1.8,  bait:'glow',   pattern:'glow',    body:'#2b2350', belly:'#5a4a8c', fin:'#ffd75e', hours:['dusk','night'],       rarity:3 },
  { id:'glassback',name:'Old Glassback',   band:'abyss',    len:196, kg:[12,26],    price:240, strength:2.7,  bait:'star',   pattern:'crown',   body:'#4fd8c8', belly:'#eafffb', fin:'#128a7c', hours:['night'],              rarity:4 },
];

export const BAITS = [
  { id:'worm',   name:'Garden Worm',  price:2,  glow:46,  blurb:'Shallows staple' },
  { id:'shrimp', name:'River Shrimp', price:6,  glow:58,  blurb:'Big mouths notice' },
  { id:'glow',   name:'Glow Lure',    price:14, glow:96,  blurb:'Lights the deep' },
  { id:'star',   name:'Star Bait',    price:32, glow:120, blurb:'For legends only' },
];

export const UPGRADES = [
  { id:'rod',   name:'Rod',   levels:['Bamboo','Carbon','Titan','Moonwood'], prices:[0,90,240,520],
    blurb:'Stronger hooksets, calmer line' },
  { id:'line',  name:'Line',  levels:['Twine','Braided','Steel','Starwire'], prices:[0,80,210,460],
    blurb:'Strain limit before it snaps' },
  { id:'reel',  name:'Reel',  levels:['Hand','Smooth','Turbo','Whirlwind'], prices:[0,70,190,420],
    blurb:'Reel speed against a run' },
  { id:'lamp',  name:'Lamp',  levels:['Candle','Lantern','Beacon','Mini Sun'], prices:[0,60,170,380],
    blurb:'Wider glow, sooner spotted' },
];

export const PHASES = [
  { key:'dawn',  name:'DAWN',  sky:['#2b3a6b','#e88ca0','#ffd9a0'], sun:0.12 },
  { key:'noon',  name:'NOON',  sky:['#2e7fc2','#7fd0e8','#dff7ff'], sun:0.5 },
  { key:'dusk',  name:'DUSK',  sky:['#3b2a63','#e4572e','#ffb02e'], sun:0.88 },
  { key:'night', name:'NIGHT', sky:['#060d24','#14264d','#2b4a73'], sun:-1 },
];

export const RARITY_NAMES = ['COMMON', 'FINE', 'RARE', 'EPIC', 'LEGENDARY'];
export const RARITY_COLORS = ['#cfe8d8', '#7fe0a8', '#54c8ff', '#c792ff', '#ffb02e'];

export function quotaForDay(day) { return 90 + (day - 1) * 70; }
