'use strict';
/* Lumen Vale — the valley itself, as data.
   One hand-laid open world crossed on foot, horseback or by boat.
   Landmarks, roads, villagers, solids and scattered decor live
   here; the terrain is painted once onto an offscreen canvas. */
const LV = window.LV = {};

LV.W = 3600;                 // valley width, pixels
LV.H = 2600;                 // valley height, pixels
LV.SEA_Y = 2240;             // shoreline; open sea below this line
LV.ISLAND = { x: 2960, y: 2400, r: 150 };   // Tideglass Isle

/* Small seeded PRNG so every visitor walks the same valley. */
function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6D2B79F5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
LV.rng = seededRandom(20261224);
LV.clamp = (value, low, high) => (value < low ? low : value > high ? high : value);
LV.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* Named places: map labels, compass landmarks, quest destinations. */
LV.PLACES = [
  { name: 'Emberbrook Village',    id: 'village',    x: 1500, y: 1300, icon: '⌂' },
  { name: 'Windmill Hill',         id: 'windmill',   x: 760,  y: 620,  icon: '✦' },
  { name: 'Whisperwood',           id: 'forest',     x: 420,  y: 1300, icon: '♣' },
  { name: 'Gullspire Lighthouse',  id: 'lighthouse', x: 3050, y: 1980, icon: '▲' },
  { name: 'Saltwind Harbor',       id: 'harbor',     x: 2050, y: 2100, icon: '⚓' },
  { name: 'Temple of the Third Dawn', id: 'temple',  x: 2900, y: 520,  icon: '☀' },
  { name: 'Sunken Ruins',          id: 'ruins',      x: 2350, y: 1150, icon: '♜' },
  { name: 'Frostcap Peak',         id: 'peak',       x: 1750, y: 330,  icon: '△' },
  { name: 'Tideglass Isle',        id: 'island',     x: 2960, y: 2400, icon: '◆' },
  { name: 'Emberbrook Stables',    id: 'stable',     x: 1760, y: 1420, icon: '♞' },
];
LV.place = (id) => LV.PLACES.find((place) => place.id === id);

/* The three beacons chapter III asks Wren to light. */
LV.BEACONS = [
  { name: 'Windmill Beacon',  id: 'windmill',   x: 760,  y: 540 },
  { name: 'Gullspire Beacon', id: 'lighthouse', x: 3050, y: 1900 },
  { name: 'Dawn Beacon',      id: 'temple',     x: 2900, y: 440 },
];

/* Villagers worth stopping for; the elder carries the story. */
LV.NPCS = [
  { name: 'Elder Mara',   id: 'mara', role: 'Village elder',            x: 1500, y: 1230, hue: '#8e4a9e', hat: '#5e2a72' },
  { name: 'Pip',          id: 'pip',  role: 'Berry picker',             x: 1360, y: 1400, hue: '#e07840', hat: '#a04a20' },
  { name: 'Sana',         id: 'sana', role: 'Shopkeeper · potion 10c (B)', x: 1640, y: 1210, hue: '#2a8a9e', hat: '#14505e' },
  { name: 'Bram',         id: 'bram', role: 'Stablehand',               x: 1760, y: 1360, hue: '#7a5a34', hat: '#4e3818' },
  { name: 'Keeper Cove',  id: 'cove', role: 'Lighthouse keeper',        x: 2980, y: 2060, hue: '#d8b13a', hat: '#8a6a14' },
  { name: 'Captain Nils', id: 'nils', role: 'Harbor master',            x: 2050, y: 2020, hue: '#3a5a9e', hat: '#1e3260' },
  { name: 'Yuna',         id: 'yuna', role: 'Wandering cartographer',   x: 2350, y: 1080, hue: '#4a9e5e', hat: '#265e34' },
];

/* Glowing sunberry bushes for the opening gather quest. */
LV.BERRIES = [
  { x: 1150, y: 1050 }, { x: 900, y: 1500 }, { x: 1850, y: 1050 },
  { x: 620, y: 1050 }, { x: 2050, y: 1600 }, { x: 1250, y: 1750 },
  { x: 2550, y: 1550 }, { x: 480, y: 800 },
];

/* Dirt roads as quadratic curves: start, control point, end. */
LV.ROADS = [
  [[1500, 1300], [1200, 950], [760, 620]],     // village to windmill
  [[1500, 1300], [900, 1250], [420, 1300]],    // village to Whisperwood
  [[1500, 1300], [1800, 1750], [2050, 2100]],  // village to harbor
  [[2050, 2100], [2600, 2180], [3050, 1980]],  // harbor to lighthouse
  [[1500, 1300], [2000, 1200], [2350, 1150]],  // village to ruins
  [[2350, 1150], [2700, 850], [2900, 520]],    // ruins to temple
  [[1500, 1300], [1650, 800], [1750, 330]],    // village to Frostcap
  [[1500, 1300], [1760, 1420], [1760, 1420]],  // village to stables
];

/* Cottages and harbour houses; each also becomes a round solid. */
LV.HOUSES = [
  { x: 1380, y: 1180, w: 120, h: 92,  roof: '#b5502e', wall: '#f2e2c4' },
  { x: 1620, y: 1180, w: 120, h: 92,  roof: '#2e7a8a', wall: '#f6ecd8' },
  { x: 1380, y: 1420, w: 110, h: 86,  roof: '#8a5a2e', wall: '#efe0c0' },
  { x: 1620, y: 1420, w: 110, h: 86,  roof: '#a03a4e', wall: '#f2e2c4' },
  { x: 1500, y: 1080, w: 150, h: 104, roof: '#6e3a8a', wall: '#f8efdc' },
  { x: 1960, y: 2040, w: 110, h: 84,  roof: '#2e5a8a', wall: '#f2e2c4' },
  { x: 2160, y: 2040, w: 100, h: 80,  roof: '#b5502e', wall: '#efe0c0' },
  { x: 1760, y: 1480, w: 150, h: 84,  roof: '#7a4a22', wall: '#e8d4ae' },
];

LV.solids = LV.HOUSES.map((house) => ({
  x: house.x,
  y: house.y,
  r: Math.max(house.w, house.h) * 0.44,
}));
LV.solids.push({ x: 3050, y: 1980, r: 52 });   // lighthouse tower
LV.solids.push({ x: 760, y: 620, r: 46 });     // windmill body
LV.solids.push({ x: 2900, y: 520, r: 86 });    // temple platform
for (const beacon of LV.BEACONS) {
  LV.solids.push({ x: beacon.x, y: beacon.y, r: 26 });
}

/* Seeded decor scatter: trees, rocks, flowers, grass tufts. */
LV.trees = [];
LV.rocks = [];
LV.flowers = [];
LV.grassTufts = [];
(function scatterDecor() {
  const rand = LV.rng;
  const awayFromPlaces = (x, y) =>
    LV.PLACES.every((place) => Math.hypot(x - place.x, y - place.y) > 210) &&
    LV.HOUSES.every((house) => Math.hypot(x - house.x, y - house.y) > 130);

  for (let i = 0; i < 520; i++) {
    const western = rand() < 0.55;   // Whisperwood grows denser
    const x = western ? 120 + rand() * 950 : 120 + rand() * (LV.W - 240);
    const y = 140 + rand() * (LV.SEA_Y - 320);
    if (!awayFromPlaces(x, y)) continue;
    LV.trees.push({
      x, y,
      s: 0.8 + rand() * 0.7,
      pine: y < 700 || x < 700,
      tone: rand(),
    });
    if (LV.trees.length % 3 === 0) LV.solids.push({ x, y: y + 8, r: 13 });
  }
  for (let i = 0; i < 130; i++) {
    const x = 100 + rand() * (LV.W - 200);
    const y = 120 + rand() * (LV.SEA_Y - 260);
    if (awayFromPlaces(x, y)) LV.rocks.push({ x, y, s: 0.6 + rand() * 1.3, tone: rand() });
  }
  const petalColours = ['#ffd75e', '#ff8ab0', '#ffffff', '#b48ae0'];
  for (let i = 0; i < 700; i++) {
    LV.flowers.push({
      x: 60 + rand() * (LV.W - 120),
      y: 80 + rand() * (LV.SEA_Y - 160),
      c: petalColours[i % 4],
    });
  }
  for (let i = 0; i < 900; i++) {
    LV.grassTufts.push({
      x: 40 + rand() * (LV.W - 80),
      y: 60 + rand() * (LV.SEA_Y - 120),
      s: 0.7 + rand(),
    });
  }
})();

LV.isWater = (x, y) =>
  y > LV.SEA_Y + 26 && Math.hypot(x - LV.ISLAND.x, y - LV.ISLAND.y) > LV.ISLAND.r;

/* Collision test shared by hero, horse, boat and every enemy. */
LV.blocked = function blocked(x, y, inBoat) {
  if (x < 46 || y < 46 || x > LV.W - 46 || y > LV.H - 40) return true;
  if (inBoat) return !LV.isWater(x, y) && y < LV.SEA_Y - 6;
  if (LV.isWater(x, y)) return true;
  return LV.solids.some((solid) => Math.hypot(x - solid.x, y - solid.y) < solid.r);
};

/* Paint the whole valley once at half scale: biome washes, the
   Frostcap massif, beach and sea, roads, plaza and pier. The
   renderer blits the visible slice each frame and the maps draw
   this same canvas small, so map and world always agree. */
LV.paintTerrain = function paintTerrain() {
  const SCALE = 0.5;
  const canvas = document.createElement('canvas');
  canvas.width = LV.W * SCALE;
  canvas.height = LV.H * SCALE;
  const paint = canvas.getContext('2d');
  paint.scale(SCALE, SCALE);
  const rand = seededRandom(777);

  paint.fillStyle = '#79b06a';                 // meadow base
  paint.fillRect(0, 0, LV.W, LV.H);

  // Soft biome tints: frost north, deep wood west, dry east.
  const tint = (x, y, radius, colour) => {
    const gradient = paint.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, colour);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    paint.fillStyle = gradient;
    paint.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  tint(1750, 240, 900, 'rgba(226,238,244,0.95)');
  tint(420, 1250, 950, 'rgba(46,104,58,0.55)');
  tint(3050, 900, 1050, 'rgba(214,178,110,0.50)');
  tint(1500, 1350, 850, 'rgba(146,198,104,0.55)');
  tint(2350, 1150, 620, 'rgba(150,150,138,0.45)');

  // Mottled ground speckle so the grass never looks flat.
  for (let i = 0; i < 5200; i++) {
    const x = rand() * LV.W;
    const y = rand() * LV.SEA_Y;
    paint.fillStyle = rand() < 0.5 ? 'rgba(255,255,230,0.06)' : 'rgba(30,80,40,0.07)';
    paint.beginPath();
    paint.ellipse(x, y, 14 + rand() * 46, 8 + rand() * 26, rand() * 3, 0, 7);
    paint.fill();
  }

  // Frostcap Peak: overlapping snow-capped triangles.
  for (let i = 0; i < 26; i++) {
    const x = 1150 + rand() * 1250;
    const y = 60 + rand() * 380;
    const size = 90 + rand() * 170;
    paint.fillStyle = i % 2 ? '#9db4c2' : '#87a2b4';
    paint.beginPath();
    paint.moveTo(x - size, y + size * 0.7);
    paint.lineTo(x, y - size);
    paint.lineTo(x + size, y + size * 0.7);
    paint.closePath();
    paint.fill();
    paint.fillStyle = '#f4fafc';
    paint.beginPath();
    paint.moveTo(x - size * 0.34, y - size * 0.36);
    paint.lineTo(x, y - size);
    paint.lineTo(x + size * 0.34, y - size * 0.36);
    paint.lineTo(x + size * 0.12, y - size * 0.2);
    paint.lineTo(x - size * 0.1, y - size * 0.3);
    paint.closePath();
    paint.fill();
  }

  // Sand, then the sea with a foam line along the shore.
  paint.fillStyle = '#eed9a0';
  paint.fillRect(0, LV.SEA_Y - 46, LV.W, 92);
  const seaGradient = paint.createLinearGradient(0, LV.SEA_Y, 0, LV.H);
  seaGradient.addColorStop(0, '#3fa8c8');
  seaGradient.addColorStop(1, '#1c5e8e');
  paint.fillStyle = seaGradient;
  paint.fillRect(0, LV.SEA_Y + 22, LV.W, LV.H - LV.SEA_Y);
  paint.strokeStyle = 'rgba(255,255,255,0.75)';
  paint.lineWidth = 5;
  paint.beginPath();
  for (let x = 0; x <= LV.W; x += 60) {
    paint.lineTo(x, LV.SEA_Y + 24 + Math.sin(x / 130) * 7);
  }
  paint.stroke();

  // Tideglass Isle: sand ring around a grassy disc.
  paint.fillStyle = '#eed9a0';
  paint.beginPath();
  paint.arc(LV.ISLAND.x, LV.ISLAND.y, LV.ISLAND.r + 22, 0, 7);
  paint.fill();
  paint.fillStyle = '#7ab86a';
  paint.beginPath();
  paint.arc(LV.ISLAND.x, LV.ISLAND.y, LV.ISLAND.r, 0, 7);
  paint.fill();

  // Still lake inside Whisperwood.
  paint.fillStyle = '#4aa8c4';
  paint.beginPath();
  paint.ellipse(560, 1720, 210, 120, 0.3, 0, 7);
  paint.fill();
  paint.strokeStyle = 'rgba(255,255,255,0.6)';
  paint.lineWidth = 4;
  paint.stroke();

  // Roads in two passes: pale edge first, packed dirt on top, so
  // the route network reads from any distance.
  for (const [width, colour] of [[46, '#cbb27e'], [34, '#e0c896']]) {
    paint.strokeStyle = colour;
    paint.lineWidth = width;
    paint.lineCap = 'round';
    for (const road of LV.ROADS) {
      paint.beginPath();
      paint.moveTo(road[0][0], road[0][1]);
      paint.quadraticCurveTo(road[1][0], road[1][1], road[2][0], road[2][1]);
      paint.stroke();
    }
  }

  // Emberbrook plaza and the Saltwind pier.
  paint.fillStyle = '#d9c08a';
  paint.beginPath();
  paint.arc(1500, 1300, 190, 0, 7);
  paint.fill();
  paint.strokeStyle = '#b89a5e';
  paint.lineWidth = 6;
  paint.stroke();
  paint.fillStyle = '#9a6e3e';
  paint.fillRect(2018, LV.SEA_Y - 30, 64, 210);
  paint.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = LV.SEA_Y - 20; y < LV.SEA_Y + 175; y += 26) {
    paint.fillRect(2018, y, 64, 5);
  }

  LV.terrain = canvas;
  LV.terrainScale = SCALE;
  return canvas;
};
