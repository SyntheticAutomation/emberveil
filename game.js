'use strict';
/* =====================================================================
   EMBERVEIL — game state, economy, combat, marches, rival AI
   ===================================================================== */
// your city's name, as it stands (named for your nation at founding; you rename it at City Level 3)
function CN() { const k = typeof G !== 'undefined' && G && G.kingdoms ? G.kingdoms.find(x => x.id === 'you') : null; return (k && k.name) || 'Aurelholt'; }
const DAY = 360, SEASON_LEN = DAY * 2, FOG = 1200, SAVE_KEY = 'emberveil.save.v1';
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const SEASON_COL = ['#9be37a', '#ffd166', '#ff9a4a', '#bfe3ff'];
const RES = ['food', 'wood', 'stone', 'gold'];
const RES_NAME = { food: 'Grain', wood: 'Timber', stone: 'Stone', gold: 'Gold' };

const TROOPS = {
  spear: { name: 'Lancers', atk: 10, def: 12, hp: 12, load: 10, spd: 1, cost: { food: 20, wood: 20 }, time: .12, desc: 'Steadfast pikes. Break Outrider charges.' },
  archer: { name: 'Longbows', atk: 13, def: 8, hp: 10, load: 8, spd: 1, cost: { food: 15, wood: 30 }, time: .12, desc: 'Volley fire. Shred Lancer lines.' },
  rider: { name: 'Outriders', atk: 12, def: 10, hp: 14, load: 12, spd: 1.3, cost: { food: 30, stone: 15, gold: 2 }, time: .16, desc: 'Swift cavalry. Run down Longbows.' },
  siege: { name: 'Emberthrowers', atk: 18, def: 5, hp: 9, load: 20, spd: .7, cost: { wood: 40, stone: 30, gold: 4 }, time: .25, desc: 'Fire engines. Double damage vs cities.' },
};
// five tiers per line; tier n unlocks with the City Level that opens its Era
const TIER_NAMES = {
  spear: ['Lancers', 'Halberdiers', 'Ember Guard', 'Bastion Knights', 'Ashborn Paladins'],
  archer: ['Longbows', 'Crossbows', 'Starglass Archers', 'Storm Volley', 'Sunpiercers'],
  rider: ['Outriders', 'Lancer Riders', 'Gryphon Riders', 'Emberchargers', 'Skylords'],
  siege: ['Emberthrowers', 'Trebuchets', 'Fire Cannons', 'Rune Mortars', 'Starfall Engines'],
};
const TIER_UNLOCK = [1, 21, 41, 61, 81];
for (const line of ['spear', 'archer', 'rider', 'siege']) {
  const b = TROOPS[line]; b.line = line; b.tier = 1;
  for (let t = 2; t <= 5; t++) {
    const m = Math.pow(1.5, t - 1), cm = Math.pow(1.75, t - 1), cost = {};
    for (const k in b.cost) cost[k] = Math.round(b.cost[k] * cm);
    if (t >= 3) cost.gold = Math.round((b.cost.gold || 2) * cm);
    TROOPS[line + t] = { name: TIER_NAMES[line][t - 1], atk: Math.round(b.atk * m), def: Math.round(b.def * m), hp: Math.round(b.hp * m), load: Math.round(b.load * (1 + .25 * (t - 1))), spd: +(b.spd * (1 + .04 * (t - 1))).toFixed(2), cost, time: +(b.time * (1 + .35 * (t - 1))).toFixed(3), desc: b.desc, line, tier: t };
  }
}
const TT = Object.keys(TROOPS);
const LINES = ['spear', 'archer', 'rider', 'siege'];
const tierLv = t => TIER_UNLOCK[t - 1] - (typeof atlasTierEarly === 'function' ? atlasTierEarly(t) : 0);
const tierUnlocked = type => G.b.keep >= tierLv(TROOPS[type].tier);
const COUNTER = { spear: { rider: 1.35 }, rider: { archer: 1.35 }, archer: { spear: 1.35 } };

const BUILDINGS = {
  keep: { name: 'Ember Keep', icon: '♜', desc: 'Heart of the realm. Caps every other building.', base: { wood: 300, stone: 300 }, t: 20 },
  farm: { name: 'Sunfields', icon: '❦', desc: 'Grows grain.', base: { wood: 120 }, t: 8, prod: 'food', rate: 2.2 },
  mill: { name: 'Timberworks', icon: '♣', desc: 'Fells timber.', base: { food: 120 }, t: 8, prod: 'wood', rate: 1.8 },
  quarry: { name: 'Stonecut', icon: '◆', desc: 'Hews stone.', base: { food: 100, wood: 100 }, t: 10, prod: 'stone', rate: 1.1 },
  mint: { name: 'Gilded Mint', icon: '◎', desc: 'Strikes gold.', base: { wood: 150, stone: 150 }, t: 14, prod: 'gold', rate: .45 },
  barracks: { name: 'War Hall', icon: '⚔', desc: 'Trains troops. Larger batches, faster drills.', base: { food: 150, wood: 200 }, t: 12 },
  academy: { name: 'Starglass Academy', icon: '✦', desc: 'Unlocks and speeds research.', base: { wood: 250, stone: 150 }, t: 15 },
  watchtower: { name: 'Skywatch Spire', icon: '☉', desc: 'Widens your sight and watch range.', base: { wood: 200, stone: 250 }, t: 15 },
  wall: { name: 'Bastion Walls', icon: '▦', desc: '+5% defense per level when your city is attacked.', base: { stone: 250 }, t: 12 },
  infirmary: { name: 'Healing Halls', icon: '⚕', desc: 'Wounded troops recover here.', base: { food: 160, wood: 180 }, t: 12 },
  vault: { name: 'Royal Vault', icon: '⛁', desc: 'Shelters resources from raiders; pays interest on gold.', base: { stone: 260, gold: 120 }, t: 13 },
  spaceport: { name: 'Astral Spaceport', icon: '⟁', desc: 'Builds and berths starships. Higher levels unlock larger hulls.', base: { wood: 400, stone: 600, gold: 150 }, t: 20 },
};
const BIDS = Object.keys(BUILDINGS);
const MAX_LV = 100;
const ERAS = [
  { n: 'I', name: 'Ashen Hold', from: 1, to: 20, look: 'Timber and fieldstone', col: '#c9a27a' },
  { n: 'II', name: 'Kingdom', from: 21, to: 40, look: 'Dressed stone and banners', col: '#d8c08a' },
  { n: 'III', name: 'Dominion', from: 41, to: 60, look: 'Marble and gilt', col: '#f0e0b0' },
  { n: 'IV', name: 'Ember Age', from: 61, to: 80, look: 'Ember-glass towers', col: '#ff9a52' },
  { n: 'V', name: 'Starborne', from: 81, to: 100, look: 'Orbital spires', col: '#9ad0ff' },
];
const eraOf = L => ERAS.find(e => L >= e.from && L <= e.to) || ERAS[0];
// the Keep needs its walls and War Hall close behind it
const KEEP_PREREQ = [['wall', 1], ['barracks', 1], ['farm', 3], ['academy', 6]];
function keepBlocker() { const L = G.b.keep; if (L < 4) return null; for (const [id, lag] of KEEP_PREREQ) if (G.b[id] < L - lag) return `${BUILDINGS[id].name} Lv ${L - lag}`; return null; }
const atlasCap = k => typeof atlasHas === 'function' && atlasHas(k);
const builderSlots = () => 2 + (G.b.keep >= (atlasCap('masons3') ? 26 : 30) ? 1 : 0) + (G.b.keep >= (atlasCap('works4') ? 52 : 60) ? 1 : 0);
const BUILD_Q = ['build', 'build2', 'build3', 'build4'];
const buildQueues = () => BUILD_Q.slice(0, builderSlots()).map(k => G.q[k] ? { ...G.q[k], qk: k } : null).filter(Boolean);
const freeBuilder = () => BUILD_Q.slice(0, builderSlots()).find(k => !G.q[k]);
const isBuilding = id => BUILD_Q.some(k => G.q[k] && G.q[k].id === id);

const TECH = {
  plows: { name: 'Iron Plows', desc: '+12% grain per level', max: 5, base: { food: 400, wood: 300 }, t: 20 },
  saws: { name: 'Ribbon Saws', desc: '+12% timber per level', max: 5, base: { food: 300, wood: 400 }, t: 20 },
  masonry: { name: 'Deep Masonry', desc: '+12% stone per level', max: 5, base: { wood: 400, stone: 300 }, t: 24 },
  ledgers: { name: 'Gilded Ledgers', desc: '+12% gold per level', max: 5, base: { stone: 400, gold: 150 }, t: 28 },
  banners: { name: 'Swift Banners', desc: '+10% march speed per level', max: 5, base: { food: 500, gold: 120 }, t: 26 },
  steel: { name: 'Tempered Steel', desc: '+6% troop attack per level', max: 5, base: { wood: 500, stone: 500, gold: 150 }, t: 32 },
  aegis: { name: 'Aegis Drills', desc: '+6% troop defense per level', max: 5, base: { food: 500, stone: 500, gold: 150 }, t: 32 },
  drill: { name: 'Drill Yards', desc: '+15% training speed per level', max: 5, base: { food: 600, wood: 400 }, t: 24 },
  carto: { name: 'Starmap Cartography', desc: '+15% gathering speed, wider sight', max: 5, base: { wood: 300, gold: 200 }, t: 22 },
};

const COMMANDERS = [
  { id: 'ysolde', name: 'Ysolde Ashveil', title: 'The Ember Warden', spec: 'spear', color: '#ff8a3d', light: '#ffd3a8', glyph: 'flame', bonus: 'Lancers +15% atk/def', lore: 'She walked out of the burning archive carrying its last lantern.' },
  { id: 'corvin', name: 'Corvin Hale', title: 'The Stormrider', spec: 'rider', color: '#5fb8ff', light: '#d2ecff', glyph: 'bolt', bonus: 'Outriders +15% · march +15%', lore: 'His horse has never once been rained on. Nobody knows why.' },
  { id: 'maren', name: 'Maren Thistlewood', title: 'The Greenbow', spec: 'archer', color: '#6fd672', light: '#d7ffd2', glyph: 'leaf', bonus: 'Longbows +15% · gathering +30%', lore: 'Speaks to the old groves, and occasionally they answer.' },
  { id: 'oskar', name: 'Oskar Brann', title: 'The Iron Mason', spec: 'siege', color: '#c39bff', light: '#efe2ff', glyph: 'hammer', bonus: 'Emberthrowers +15% · +25% vs cities', lore: 'Built the Bastion Walls, then built the engines to break them.' },
];

const SEASON_FX = [
  { food: 1.1, wood: 1, stone: 1, gold: 1, march: 1 },
  { food: 1.25, wood: 1.05, stone: 1.05, gold: 1, march: 1.05 },
  { food: 1, wood: 1.2, stone: 1, gold: 1.1, march: 1 },
  { food: .6, wood: .8, stone: .9, gold: 1, march: .8 },
];
const WEATHER = {
  clear: { name: 'Clear Skies', icon: '☀', march: 1 },
  rain: { name: 'Rain', icon: '☂', march: .9, food: 1.15 },
  storm: { name: 'Thunderstorm', icon: 'ϟ', march: .75, prod: .85 },
  snow: { name: 'Snowfall', icon: '❄', march: .7, prod: .9 },
  fog: { name: 'Rolling Mist', icon: '≋', march: .95 },
};
const WEATHER_ODDS = [
  [['clear', .5], ['rain', .32], ['fog', .12], ['storm', .06]],
  [['clear', .6], ['storm', .2], ['rain', .14], ['fog', .06]],
  [['clear', .36], ['rain', .3], ['fog', .24], ['storm', .1]],
  [['snow', .5], ['clear', .3], ['fog', .2]],
];
const AI_DEFS = [
  { id: 'vharr', name: 'Vharr Dominion', short: 'Vharr', color: '#ff5a4f', warlord: 'Warlord Kesh Vharr', aggr: 1.15, trait: 'warlike' },
  { id: 'sylv', name: 'Sylvan Concord', short: 'Sylvan', color: '#35d0ba', warlord: 'Warden Ilyra Fenn', aggr: .9, trait: 'mercantile' },
  { id: 'dusk', name: 'Duskmere Covenant', short: 'Duskmere', color: '#c084fc', warlord: 'High Seer Oriel Vane', aggr: 1, trait: 'cunning' },
  { id: 'iron', name: 'Ironhollow Holds', short: 'Ironhollow', color: '#7fb2e5', warlord: 'Thane Borga Ironhand', aggr: .85, trait: 'honorable' },
];

/* City layout (walk-in city) */
const CITY_GRID = 26;   // the founding city; it grows by 4 tiles (2 on each side) every 10 City Levels
const cityGridFor = L => CITY_GRID + 4 * Math.floor(Math.min(MAX_LV, L) / 10);
const cityGrid = () => (typeof G !== 'undefined' && G && G.city && G.city.grid) || CITY_GRID;
function ensureCityGrid() {
  const C = G.city; if (!C) return false; C.grid ||= CITY_GRID; const want = cityGridFor(G.b.keep); if (want <= C.grid) return false;
  const old = C.grid, off = (want - old) / 2, roads = C.items.filter(i => i.kind === 'decor' && i.type === 'road' && i.y === old - 1);
  for (const it of C.items) { it.x += off; it.y += off; }
  for (const r of roads) for (let y = r.y + 1; y < want; y++) C.items.push({ kind: 'decor', type: 'road', x: r.x, y, rot: 0, uid: C.uid++ });   // the high road still reaches the gate
  C.grid = want; return true;
}
const CITY_FOOT = { keep: [4, 4], farm: [4, 3], mill: [3, 3], quarry: [3, 3], mint: [2, 2], barracks: [4, 3], academy: [3, 3], watchtower: [2, 2], spaceport: [5, 5], infirmary: [3, 3], vault: [3, 3] };
const DECOR = {
  road: { name: 'Cobbled Road', icon: '▤', foot: [1, 1], cost: { stone: 20 } },
  tree: { name: 'Oak Tree', icon: '♠', foot: [1, 1], cost: { wood: 30 } },
  lantern: { name: 'Ember Lantern', icon: '✧', foot: [1, 1], cost: { gold: 15 } },
  banner: { name: 'Crown Banner', icon: '⚑', foot: [1, 1], cost: { gold: 20 } },
  statue: { name: 'Hero Statue', icon: '♞', foot: [1, 1], cost: { stone: 120, gold: 40 } },
  garden: { name: 'Rose Garden', icon: '✿', foot: [2, 2], cost: { food: 80, wood: 40 } },
  fountain: { name: 'Starwell Fountain', icon: '❂', foot: [2, 2], cost: { stone: 200, gold: 60 } },
};
function itemFoot(it, rot = it.rot) { const f = it.kind === 'bld' ? CITY_FOOT[it.id] : DECOR[it.type].foot; return rot % 2 ? [f[1], f[0]] : [f[0], f[1]]; }
function cityCanPlace(it, x, y, rot) {
  const [w, d] = itemFoot(it, rot);
  const N = cityGrid(); if (x < 0 || y < 0 || x + w > N || y + d > N) return false;
  for (const o of G.city.items) {
    if (o.uid === it.uid) continue;
    const [ow, od] = itemFoot(o);
    if (x < o.x + ow && x + w > o.x && y < o.y + od && y + d > o.y) return false;
  }
  return true;
}
function ensureCityLayout() {
  if (G.city) return;
  G.city = { uid: 1, items: [] };
  const add = o => { o.uid = G.city.uid++; o.rot = o.rot || 0; G.city.items.push(o); };
  for (const [id, x, y] of [['keep', 11, 11], ['farm', 3, 3], ['mill', 19, 3], ['quarry', 3, 19], ['mint', 20, 20], ['barracks', 18, 12], ['academy', 4, 11], ['watchtower', 12, 4]]) add({ kind: 'bld', id, x, y });
  for (let y = 15; y < CITY_GRID; y++) { add({ kind: 'decor', type: 'road', x: 12, y }); add({ kind: 'decor', type: 'road', x: 13, y }); }
  for (const [type, x, y] of [['tree', 8, 7], ['tree', 16, 7], ['tree', 8, 18], ['tree', 17, 18], ['lantern', 11, 16], ['lantern', 14, 16], ['fountain', 16, 15], ['garden', 8, 15], ['banner', 11, 20], ['banner', 14, 20]]) add({ kind: 'decor', type, x, y });
}
const NODE_NAME = { food: 'Sunwheat Field', wood: 'Old-Growth Grove', stone: 'Granite Outcrop', gold: 'Gold Vein' };

let G = null, fogDirty = true;

/* ---------- helpers ---------- */
const sum = o => { let s = 0; for (const k in o) s += o[k] || 0; return s; };
function fmt(n) { n = Math.floor(n); const a = Math.abs(n); if (a >= 1e9) return (n / 1e9).toFixed(2) + 'B'; if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M'; if (a >= 1e4) return (n / 1e3).toFixed(1) + 'K'; return n.toLocaleString('en-US'); }
function fmtT(s) { if (!Number.isFinite(s)) return '∞'; s = Math.max(0, Math.ceil(s)); if (s >= 172800) { const d = s / 86400 | 0, hh = (s % 86400) / 3600 | 0; return `${d}d ${hh}h`; } const h = s / 3600 | 0, m = (s % 3600) / 60 | 0, x = s % 60; return h ? `${h}h ${m}m` : m ? `${m}m ${x}s` : `${x}s`; }
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const pick = a => a[(Math.random() * a.length) | 0];
// the realm keeps the real calendar: local time of day, and the season of the real month (northern hemisphere)
const REAL_SEASON = m => m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3;
const season = () => (typeof G !== 'undefined' && G && G.dev && G.dev.season != null) ? G.dev.season : REAL_SEASON(new Date().getMonth());
const hour = () => { if (typeof G !== 'undefined' && G && G.dev && G.dev.hour != null) return G.dev.hour; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
// wall-clock time of a moment on the game clock (G.t runs in real seconds at 1× speed)
const wallAt = t => Date.now() - (G.t - t) * 1000;
function fmtWhen(ms) {
  const d = new Date(ms), now = new Date(), tm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return 'Today ' + tm;
  const y = new Date(now); y.setDate(y.getDate() - 1); if (d.toDateString() === y.toDateString()) return 'Yesterday ' + tm;
  return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }) + ' ' + tm;
}
const dayNum = () => Math.floor(G.t / DAY) + 1;
const tech = id => G.tech[id] || 0;
const cmdDef = id => COMMANDERS.find(c => c.id === id);
const cmdState = id => G.cmds.find(c => c.id === id);
const kingdomById = id => G.kingdoms.find(k => k.id === id);
const player = () => G.kingdoms[0];
const ownerColor = id => id === 'you' ? '#f2c14e' : (kingdomById(id) || {}).color || '#ff5a4f';
const ownerName = id => id === 'you' ? player().name : id === 'camp' ? 'Marauders' : (kingdomById(id) || {}).name;
function afford(c) { for (const k in c) if (G.res[k] < c[k]) return false; return true; }
function pay(c) { for (const k in c) G.res[k] -= c[k]; }
function scaleCost(base, mul, L) { const o = {}; for (const k in base) o[k] = Math.round(base[k] * Math.pow(mul, L) / 10) * 10; return o; }
// City 1-100 curves: costs grow ~L^2.45, times ~L^1.9 (a late Keep level is about a day and a half)
const RM = k => (typeof realmMod === 'function' ? realmMod(k) : 0);
// early Keep levels are cheaper (40% off at City Level 1, fading out by Level 9) so the opening moves quickly
const earlyKeep = (id, L) => id === 'keep' && L < 9 ? .55 + .05 * L : 1;
function bCost(id, L) { const o = {}, raw = cityCostRaw(id, L), f = 1 - RM('bcost'); for (const k in raw) o[k] = Math.round(raw[k] * f / 10) * 10; return o; }
// the late game slows on purpose: City Level 100 is a long road (about 460 days of Keep construction)
const bTime = (id, L) => cityBuildTime(id, L) / (1 + RM('bspeed'));   // pacing lives in city.js (Ages)
const tCost = (id, L) => scaleCost(TECH[id].base, 1.8, L);
const tTime = (id, L) => TECH[id].t * Math.pow(1.55, L) / (1 + .1 * G.b.academy) / (1 + RM('rspeed'));
const xpNeed = L => Math.round(100 * Math.pow(L * LV_K, 1.5) * LV_K);   // the climb to Lv 60 costs what the old climb to 100 did
function troopPower(t) { let p = 0; for (const k in t) { const d = TROOPS[k]; if (d) p += (t[k] || 0) * (d.atk + d.def + d.hp) / 10; } return p; }
// where Realm Power comes from, for the top bar's breakdown (adds up to realmPower())
function realmPowerParts() {
  const march = G.marches.filter(m => m.owner === 'you').reduce((p, m) => p + troopPower(m.troops), 0);
  const blds = BIDS.map(id => [BUILDINGS[id].name + ' ' + G.b[id], G.b[id] * G.b[id] * 25]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const cmds = G.cmds.map(c => [cmdDef(c.id).name + ' Lv ' + c.level, c.level * LV_K * 40]).sort((a, b) => b[1] - a[1]);
  return [
    { name: 'Troops at home', v: troopPower(G.troops), sub: TT.filter(t => G.troops[t] > 0).map(t => [TROOPS[t].name + ' ×' + fmt(G.troops[t]), troopPower({ [t]: G.troops[t] })]).sort((a, b) => b[1] - a[1]) },
    { name: 'Troops marching', v: march, sub: [] },
    { name: 'Buildings', v: blds.reduce((s, x) => s + x[1], 0), sub: blds, note: 'level² × 25 each' },
    { name: 'Commanders', v: cmds.reduce((s, x) => s + x[1], 0), sub: cmds, note: 'level × ' + (LV_K * 40) + ' each' },
    { name: 'Fleet', v: spacePower(), sub: [] },
  ];
}
function realmPower() { let p = troopPower(G.troops); for (const m of G.marches) if (m.owner === 'you') p += troopPower(m.troops); for (const id of BIDS) p += G.b[id] * G.b[id] * 25; for (const c of G.cmds) p += c.level * LV_K * 40; return p + spacePower(); }
function findTarget(kind, id) { return kind === 'camp' ? G.camps.find(c => c.id === id) : kind === 'node' ? G.nodes.find(n => n.id === id) : kind === 'city' ? kingdomById(id) : null; }

function prodRate(r) {
  const bid = { food: 'farm', wood: 'mill', stone: 'quarry', gold: 'mint' }[r], tid = { food: 'plows', wood: 'saws', stone: 'masonry', gold: 'ledgers' }[r];
  const L = G.b[bid], w = WEATHER[G.weather.type];
  let v = BUILDINGS[bid].rate * Math.pow(L, 1.25) + (r === 'gold' ? .2 : 1);
  v *= (1 + .12 * tech(tid)) * SEASON_FX[season()][r] * (w.prod || 1) * (w[r] || 1);
  v *= 1 + .06 * G.kingdoms.filter(k => k.trade).length;
  v *= 1 + RM('prod') + RM('prod_' + r) + (typeof eventProdBonus === 'function' ? eventProdBonus(r) : 0);
  return v;
}
const batchMax = () => 200 + G.b.barracks * 150;
const trainTime = (type, n) => n * TROOPS[type].time / (1 + .1 * G.b.barracks) / (1 + .15 * tech('drill')) / (1 + RM('tspeed'));
// promote lower-tier troops in place: pay the difference plus 10%, takes 60% of the training time
function promoteCost(from, to, n) { const a = TROOPS[from].cost, b = TROOPS[to].cost, c = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const v = Math.max(0, (b[k] || 0) - (a[k] || 0)) * 1.1 * n; if (v > 0) c[k] = Math.ceil(v); } return c; }
// what a line can promote: its best open tier, and the older troops below it
function promotable(line) {
  const types = TT.filter(t => TROOPS[t].line === line), top = types.filter(tierUnlocked).pop();
  const from = top ? types.filter(t => TROOPS[t].tier < TROOPS[top].tier && (G.troops[t] || 0) > 0) : [];
  return { top, from, n: from.reduce((a, t) => a + G.troops[t], 0) };
}
// one promoted troop against one newly trained troop of the same tier
function promoteVsTrain(from, to) {
  const tot = c => Object.values(c).reduce((a, b) => a + b, 0), tt = trainTime(to, 1);
  return { pCost: tot(promoteCost(from, to, 1)), tCost: tot(TROOPS[to].cost), pTime: tt * .6, tTime: tt };
}
function startPromote(from, to, n) {
  n = Math.floor(n); if (n <= 0) return 'Choose an amount.'; if (G.q.train) return 'The War Hall is busy.';
  if (TROOPS[from].line !== TROOPS[to].line || TROOPS[to].tier <= TROOPS[from].tier) return 'Pick a higher tier of the same line.';
  if (!tierUnlocked(to)) return `${TROOPS[to].name} unlock at City Level ${TIER_UNLOCK[TROOPS[to].tier - 1]}.`;
  if ((G.troops[from] || 0) < n) return 'Not enough troops to promote.';
  const c = promoteCost(from, to, n); if (!afford(c)) return 'Not enough resources.';
  pay(c); G.troops[from] -= n; const d = G.dev.instant ? 0 : trainTime(to, n) * .6;
  G.q.train = { type: to, n, start: G.t, end: G.t + d, promote: from }; return null;
}
const MARCH_BASE = 11;   // map units per second for speed-1 troops
// long roads are travelled faster (better roads, fresh horses at waystations): past 600 map units the pace grows
// with the square root of the distance, so a march across the realm takes minutes, not an hour
const roadMul = L => L > 600 ? Math.sqrt(L / 600) : 1;
const travelSpeed = (troops, cmd, owner, L) => marchSpeed(troops, cmd, owner) * roadMul(L);
function marchSpeed(troops, cmd, owner) {
  let s = Infinity; for (const k in troops) if (troops[k] > 0) s = Math.min(s, TROOPS[k].spd);
  if (!isFinite(s)) s = 1;
  let v = MARCH_BASE * s * SEASON_FX[season()].march * WEATHER[G.weather.type].march;
  if (owner === 'you') v *= (1 + .1 * tech('banners')) * (1 + RM('march') + (typeof cmdMarchBonus === 'function' && cmd && cmd !== 'ai' ? cmdMarchBonus(cmd) : 0));
  if (cmd === 'corvin') v *= 1.15;
  return v;
}
// every multiplier on carry load (commander, research, realm talents): shown per unit on the gathering screen
function loadMult(cmd) { return (cmd === 'maren' ? 1.3 : 1) * (1 + RM('load') + (typeof cmdLoadBonus === 'function' && cmd && cmd !== 'ai' ? cmdLoadBonus(cmd) : 0)); }
/* ---------- Healing Halls: wounded troops recover instead of dying ---------- */
const WOUND_SHARE = { defend: 1, attack: .75 };   // share of the fallen who are only wounded (defenders: all of them, while beds last)
const woundCap = (L = G.b.infirmary || 0) => L <= 0 ? 0 : Math.round((900 + 700 * L + 55 * L * L) * (1 + RM('beds')));
const healRate = (L = G.b.infirmary || 0) => L <= 0 ? 0 : (.8 + .45 * L) * Math.max(.2, 1 + RM('tspeed') + RM('heal'));   // troops per second
const woundedTotal = () => { let n = 0; for (const k in G.wounded || {}) n += G.wounded[k] || 0; return n; };
// lost: { type: count }. Returns { wounded, died } after filling free beds; the rest of the fallen die
function woundTroops(lost, share) {
  G.wounded ||= {}; const free = Math.max(0, woundCap() - woundedTotal()); let want = 0;
  for (const k in lost) want += Math.floor((lost[k] || 0) * share);
  const f = want > free ? free / Math.max(1, want) : 1; let wounded = 0, died = 0;
  for (const k in lost) { const n = lost[k] || 0; if (n <= 0) continue; const w = Math.floor(n * share * f); G.wounded[k] = (G.wounded[k] || 0) + w; wounded += w; died += n - w; }
  return { wounded, died, overflow: want > free };
}
function healTick(dt) {
  const tot = woundedTotal(); if (!tot) return;
  G.healAcc = (G.healAcc || 0) + healRate() * dt; let n = Math.floor(G.healAcc); if (n <= 0) return; G.healAcc -= n;
  for (const k of TT) { if (n <= 0) break; const h = Math.min(n, G.wounded[k] || 0); if (h > 0) { G.wounded[k] -= h; G.troops[k] = (G.troops[k] || 0) + h; n -= h; } }
  if (!woundedTotal()) { G.healAcc = 0; notify('The Healing Halls are empty: every wounded soldier is back in the ranks.', 'good'); }
}
// pay to heal everyone right now: 30% of what training them would cost
function healCost() { const c = {}; for (const k of TT) { const n = (G.wounded || {})[k] || 0; if (!n) continue; for (const r in TROOPS[k].cost) c[r] = (c[r] || 0) + Math.ceil(TROOPS[k].cost[r] * n * .3); } return c; }
function healNow() { if (!woundedTotal()) return 'No one is wounded.'; const c = healCost(); if (!afford(c)) return 'Not enough resources.'; pay(c); for (const k of TT) { G.troops[k] = (G.troops[k] || 0) + (G.wounded[k] || 0); G.wounded[k] = 0; } G.healAcc = 0; return null; }
function capacity(troops, cmd) { let c = 0; for (const k in troops) c += (troops[k] || 0) * (TROOPS[k] ? TROOPS[k].load : 0); return c * (cmd === 'maren' ? 1.3 : 1) * (1 + RM('load') + (typeof cmdLoadBonus === 'function' && cmd && cmd !== 'ai' ? cmdLoadBonus(cmd) : 0)); }
// how hard each resource is to gather: grain is easiest, gold the slowest
const GATHER_RES = { food: 1.3, wood: 1, stone: .75, gold: .5 };
function gatherRate(troops, cmd, res) { return (GATHER_RES[res] || 1) * (30 + capacity(troops, cmd) / 40) * (1 + .15 * tech('carto')) * (cmd === 'maren' ? 1.3 : 1) * (1 + RM('gather') + (typeof cmdGatherBonus === 'function' ? cmdGatherBonus(cmd) : 0)); }

/* ---------- world setup ---------- */
function findLand(test, opts = {}) {
  const { emin = .03, emax = .42, cx, cy, rad, tries = 3000 } = opts;
  for (let i = 0; i < tries; i++) {
    let x, y;
    if (cx != null) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * rad; x = cx + Math.cos(a) * d; y = cy + Math.sin(a) * d; }
    else { x = 50 + Math.random() * (WORLD - 100); y = 50 + Math.random() * (WORLD - 100); }
    if (x < 30 || y < 30 || x > WORLD - 30 || y > WORLD - 30) continue;
    const e = Terrain.elev(x, y);
    if (e < emin || e > emax) continue;
    if (Terrain.elev(x + 10, y) < .01 || Terrain.elev(x - 10, y) < .01 || Terrain.elev(x, y + 10) < .01) continue;
    if (test && !test(x, y)) continue;
    return { x, y };
  }
  return null;
}
// where a new camp or deposit rises: mostly in the lands around a city (yours most of all), a few in the deep wilds,
// so the realm has busy country around each city and quiet country between
function wildSpot() {
  const r = Math.random(), me = player(), ai = G.kingdoms.filter(k => k.id !== 'you' && !k.fallen);
  const near = r < .12 && me ? { cx: me.x, cy: me.y, rad: 1600 } : r < .75 && ai.length ? (k => ({ cx: k.x, cy: k.y, rad: 1150 }))(pick(ai)) : {};
  const ok = (x, y) => clearOf(x, y) && crowdAt(x, y) < CROWD_MAX;
  return findLand(ok, { ...near, tries: 600 }) || findLand(ok, { tries: 1500 }) || findLand((x, y) => clearOf(x, y));
}
// how many camps and deposits stand within 260 map units: no patch of land gets more than about the first realm had
const CROWD_MAX = 6;
function crowdAt(x, y) { let n = 0; for (const c of G.camps) if (Math.abs(c.x - x) < 260 && Math.abs(c.y - y) < 260 && dist(x, y, c.x, c.y) < 260) n++; for (const c of G.nodes) if (Math.abs(c.x - x) < 260 && Math.abs(c.y - y) < 260 && dist(x, y, c.x, c.y) < 260) n++; return n; }
function clearOf(x, y, d1 = 46, d2 = 90) {
  for (const c of G.camps) if (dist(x, y, c.x, c.y) < d1) return false;
  for (const n of G.nodes) if (dist(x, y, n.x, n.y) < d1) return false;
  for (const k of G.kingdoms) if (dist(x, y, k.x, k.y) < d2) return false;
  return true;
}
// camps field their lines at a tier that grows with camp level (T1 up to Lv 6, then T2, ...)
const fullTroops = (o = {}) => { for (const k of TT) o[k] = o[k] || 0; return o; };
// spoils for each resource from a camp of this level (gold is 30% of it). Camp strength grows about lvl^1.6, and spoils
// grow a little faster (lvl^1.75), so a stronger camp is always worth more for the troops it costs: Lv 1 120, Lv 10 ~6.7k, Lv 33 ~55k
const CAMP_LOOT_BASE = 120, CAMP_LOOT_EXP = 1.75;
function campLoot(lvl) { return CAMP_LOOT_BASE * Math.pow(Math.max(1, lvl), CAMP_LOOT_EXP); }
function campTroops(lvl) {
  const n = Math.round(70 * Math.pow(lvl, 1.55)), w = LINES.map(() => .3 + Math.random()), ws = w.reduce((a, b) => a + b);
  const tier = Math.min(5, 1 + Math.floor(Math.max(0, lvl - 6) / 6)), t = fullTroops();   // past Lv 30 camps are all T5 and grow in numbers and in their warlord's skill
  LINES.forEach((l, i) => { const k = tier === 1 ? l : l + tier; t[k] = Math.round(n * w[i] / ws / Math.pow(1.5, tier - 1)); }); return t;
}
// camps go up to Lv 100; past Lv 15 a marauder warlord leads them, and grows with the camp
const CAMP_MAX = 100;
// Bastion Walls: 5% defence a level, made stronger by wall-strength bonuses (nations)
const wallMult = () => (1 + .05 * G.b.wall * Math.max(0, 1 + (typeof RM === 'function' ? RM('wall') : 0))) * (1 + (typeof wallCmdBonus === 'function' ? wallCmdBonus() : 0));
const campWarlord = lvl => lvl > 15 ? 1 + .012 * (lvl - 15) : 1;
// always leave a few camps near home that your army can actually beat (about half your power or less)
function fairCampLvl() { const pw = troopPower(G.troops) * .5; let L = 1; for (let l = 2; l <= CAMP_MAX; l++) { if (troopPower(campTroops(l)) > pw) break; L = l; } return L; }
const CAMP_RESPAWN = 120, NEAR_CAMP_EVERY = 240;
const CAMP_N = 700, NODE_N = 780;   // camps and deposits on the whole map (most of them around the cities)
function keepNearCamps() {
  const me = player(); if (!me) return; const L = fairCampLvl(), pw = troopPower(G.troops);
  const near = G.camps.filter(c => dist(c.x, c.y, me.x, me.y) < 260 && troopPower(c.troops) < pw * .75 && !c.wonder);
  if (near.length >= 2) return false;
  const p = findLand((x, y) => clearOf(x, y, 40, 60), { cx: me.x, cy: me.y, rad: 230 }); if (p) return !!spawnCamp(Math.max(1, L - (Math.random() < .5 ? 1 : 0)), p);
  return false;
}
function spawnCamp(lvl, at) {
  const p = at || wildSpot(); if (!p) return null;
  const me = player(), d = dist(p.x, p.y, me.x, me.y);
  const top = Math.min(CAMP_MAX, 10 + Math.floor(G.b.keep * .3) + (typeof topCmdLevel === 'function' ? Math.floor(Math.max(0, topCmdLevel() - 40) / 4) : 0)); lvl = lvl || clamp(Math.round(1 + d / 85 * (top / 10) + (Math.random() * 2 - 1)), 1, top);
  const c = { kind: 'camp', id: G.nextId++, x: p.x, y: p.y, lvl, troops: campTroops(lvl) };
  G.camps.push(c); return c;
}
function spawnNode(type, at) {
  const p = at || wildSpot(); if (!p) return null;
  type = type || (Math.random() < .14 ? 'gold' : pick(['food', 'wood', 'stone']));
  const max = Math.round((type === 'gold' ? 9000 : 24000) * (.8 + Math.random() * .8) / 100) * 100;
  const n = { kind: 'node', id: G.nextId++, x: p.x, y: p.y, type, amount: max, max, occupied: null };
  G.nodes.push(n); return n;
}

function newGame(seed) {
  G = {
    v: 1, seed, t: DAY * .3, speed: 1, founded: Date.now(), paused: false, nextId: 1,
    res: { food: 6000, wood: 6000, stone: 3500, gold: 1200 },
    b: { keep: 1, farm: 1, mill: 1, quarry: 1, mint: 1, barracks: 1, academy: 0, watchtower: 0, wall: 1, spaceport: 0, infirmary: 1, vault: 0 },
    tech: {}, q: { build: null, train: null, research: null, ship: null },
    troops: fullTroops({ spear: 600, archer: 400, rider: 250, siege: 0 }),
    cmds: COMMANDERS.filter(c => c.starter).map(c => ({ id: c.id, level: 1, xp: 0, busy: false, stars: 1 })),
    kingdoms: [], camps: [], nodes: [], marches: [], reports: [], intents: {},
    weather: { type: 'clear', until: 160 }, dev: { instant: false, god: false, reveal: false, aiPaused: false },
    explored: new Uint8Array(FOG * FOG), nextCamp: 0, nextNode: 0,
  };
  const home = findLand(null, { cx: WORLD / 2, cy: WORLD / 2, rad: WORLD * .18, emin: .06, emax: .3 }) || findLand(null, { emin: .05, emax: .35 });
  G.kingdoms.push({ kind: 'city', id: 'you', name: 'Aurelholt', short: 'You', color: '#f2c14e', x: home.x, y: home.y }); G.ws = WS;
  for (const d of AI_DEFS) addKingdom(d);
  for (let i = 0; i < 26; i++) spawnCamp();
  for (let i = 0; i < 30; i++) spawnNode();
  // guarantee a few easy camps nearby
  G.camps = G.camps.filter(c => dist(c.x, c.y, home.x, home.y) > 110);
  for (let i = 0; i < 2; i++) { const p = findLand((x, y) => clearOf(x, y, 50, 80), { cx: home.x, cy: home.y, rad: 190 }); if (p) spawnCamp(1 + i, p); }
  revealHome();
  ensureDiplomacy(); ensureCityLayout(); ensureSpace(); ensureProgression();
}
function addKingdom(d) {
  let p = null;
  for (const [f, a, b] of [[.27, .05, .32], [.22, .04, .38], [.16, .03, .42], [.1, .03, .45], [.05, .03, .45]]) {   // capitals stand far apart, each in a country of its own
    p = findLand((x, y) => G.kingdoms.every(k => dist(x, y, k.x, k.y) > f * WORLD), { emin: a, emax: b }); if (p) break;
  }
  if (!p) return;
  G.kingdoms.push({ kind: 'city', id: d.id, name: d.name, short: d.short, color: d.color, warlord: d.warlord, aggr: d.aggr, trait: d.trait, x: p.x, y: p.y, lvl: 2,
    troops: fullTroops({ spear: 700, archer: 550, rider: 300, siege: 60 }), res: { food: 8000, wood: 8000, stone: 5000, gold: 2000 }, grow: 0, think: 60 });
  G.camps = G.camps.filter(c => dist(c.x, c.y, p.x, p.y) > 70);
  G.nodes = G.nodes.filter(n => n.occupied || dist(n.x, n.y, p.x, p.y) > 60);
}
// march slots: how many of your armies can be out at once (by hand or on Auto-expeditions), one more with each Age
const MARCH_SLOT_AT = [1, 1, 11, 26, 41, 56];   // the City Level that opens the 1st … 6th march
const marchSlots = (keep = G.b.keep) => MARCH_SLOT_AT.filter(l => keep >= l).length;
const nextMarchSlotAt = () => MARCH_SLOT_AT.find(l => G.b.keep < l) || null;
const marchesOut = () => G.marches.filter(m => m.owner === 'you').length;
// the Skywatch Spire: sight around your city, and a watch range (2.5x sight) inside which it shows rival intent
// and spots every rival city; both grow with the realm's size
const sightRadius = () => 260 + (G.b.watchtower || 0) * 300 + tech('carto') * 120;
const watchRange = () => (G.b.watchtower || 0) >= 1 ? sightRadius() * 2.5 : 0;
function revealHome() { const p = player(); reveal(p.x, p.y, sightRadius()); const wr = watchRange(); if (wr) for (const k of G.kingdoms) if (k.id !== 'you' && dist(k.x, k.y, p.x, p.y) <= wr) reveal(k.x, k.y, 300); }
function reveal(x, y, r) {
  const cs = WORLD / FOG, cx = x / cs, cy = y / cs, cr = r / cs;
  for (let j = Math.max(0, Math.floor(cy - cr)); j <= Math.min(FOG - 1, Math.ceil(cy + cr)); j++)
    for (let i = Math.max(0, Math.floor(cx - cr)); i <= Math.min(FOG - 1, Math.ceil(cx + cr)); i++) {
      const k = j * FOG + i;
      if (!G.explored[k] && (i + .5 - cx) ** 2 + (j + .5 - cy) ** 2 <= cr * cr) { G.explored[k] = 1; fogDirty = true; }
    }
}

/* ---------- queues ---------- */
function startBuild(id) {
  const L = G.b[id], slot = freeBuilder();
  if (isBuilding(id)) return 'Already under construction.';
  if (!slot) return builderSlots() < 4 ? 'All builders are busy. More builders join at City Level 30 and 60.' : 'All builders are busy.';
  if (id !== 'keep' && L >= G.b.keep) return 'Upgrade the Ember Keep first.';
  if (L >= MAX_LV) return 'Already at max level.';
  if (id === 'keep') { const b = keepBlocker(); if (b) return `The Keep needs ${b} first.`; }
  const c = bCost(id, L); if (!afford(c)) return 'Not enough resources.';
  pay(c); const d = G.dev.instant ? 0 : bTime(id, L);
  G.q[slot] = { id, start: G.t, end: G.t + d }; return null;
}
function startTrain(type, n) {
  n = Math.floor(n); if (n <= 0) return 'Choose an amount.';
  if (G.q.train) return 'The War Hall is busy.';
  if (!tierUnlocked(type)) return `${TROOPS[type].name} unlock at City Level ${TIER_UNLOCK[TROOPS[type].tier - 1]}.`;
  const c = {}; for (const k in TROOPS[type].cost) c[k] = TROOPS[type].cost[k] * n;
  if (!afford(c)) return 'Not enough resources.';
  pay(c); const d = G.dev.instant ? 0 : trainTime(type, n);
  G.q.train = { type, n, start: G.t, end: G.t + d }; return null;
}
function startResearch(id) {
  if (G.b.academy < 1) return 'Build the Starglass Academy first.';
  if (G.q.research) return 'Scholars are busy.';
  const L = tech(id); if (L >= TECH[id].max) return 'Fully researched.';
  const c = tCost(id, L); if (!afford(c)) return 'Not enough resources.';
  pay(c); const d = G.dev.instant ? 0 : tTime(id, L);
  G.q.research = { id, start: G.t, end: G.t + d }; return null;
}
function processQueues() {
  const q = G.q;
  for (const k of BUILD_Q) if (q[k] && G.t >= q[k].end) { const id = q[k].id; G.b[id]++; q[k] = null; notify(`${BUILDINGS[id].name} reached level ${G.b[id]}`, 'good'); if (id === 'watchtower') revealHome(); emit('build', { id, level: G.b[id] }); }
  if (q.train && G.t >= q.train.end) { G.troops[q.train.type] = (G.troops[q.train.type] || 0) + q.train.n; notify(`${fmt(q.train.n)} ${TROOPS[q.train.type].name} have joined your ranks`, 'good'); emit(q.train.promote ? 'promote' : 'train', { type: q.train.type, n: q.train.n }); q.train = null; }
  if (q.research && G.t >= q.research.end) { const id = q.research.id; G.tech[id] = tech(id) + 1; q.research = null; emit('research', { id }); notify(`${TECH[id].name} mastered (Lv ${tech(id)})`, 'good'); if (id === 'carto') revealHome(); }
}

/* ---------- combat ---------- */
function makeSide(owner, troops, cmd, cmd2) {
  const S = { owner, troops, cmd, cmd2: cmd2 && cmd2 !== cmd ? cmd2 : null, atk: 1, def: 1, hp: 1, typeAtk: {}, typeDef: {}, siegeBonus: 1, god: false, isCity: false };
  if (owner === 'you') {
    S.atk += .06 * tech('steel') + RM('atk'); S.def += .06 * tech('aegis') + RM('def'); S.hp += RM('hp'); S.god = G.dev.god;
    for (const l of LINES) { S.typeAtk[l] = 1 + RM(l + '_atk'); S.typeDef[l] = 1 + RM(l + '_def'); }
    if (typeof ascendBonus === 'function') ascendBonus(S);
  }
  else if (owner !== 'camp') { const a = 1 + Math.min(G.t / 3000, .4) + (typeof aiSeasonBoost === 'function' ? aiSeasonBoost() : 0) + (typeof topCmdLevel === 'function' ? Math.max(0, topCmdLevel() - 30) * .004 : 0);   /* rival generals keep pace with yours */ S.atk *= a; S.def *= a; }
  if (cmd && cmd !== 'ai') {
    if (typeof applyCommander === 'function') { applyCommander(S, cmd, true); if (cmd2 && cmd2 !== cmd) applyCommander(S, cmd2, false); }
    else { const c = cmdState(cmd), d = cmdDef(cmd); S.atk *= 1 + c.level * LV_K * .01; S.def *= 1 + c.level * LV_K * .008; S.typeAtk[d.spec] = (S.typeAtk[d.spec] || 1) * 1.15; S.typeDef[d.spec] = (S.typeDef[d.spec] || 1) * 1.15; }
    if (cmd === 'oskar') S.siegeBonus = 1.25;
    if (S.cmd2 && typeof doctrineOf === 'function') {
      if (S.pair) { const k2 = cmdKeys(S.cmd2, false), f = S.pair / .6; const extra = {}; for (const k in k2) if (!k.startsWith('ks_') && k !== 'cd' && k !== 'early') extra[k] = k2[k] * f; applyKeys(S, extra); }
      const D = doctrineOf(cmd, S.cmd2); S.doctrine = D; if (D.stat) applyKeys(S, D.stat); if (D.city) S.siegeBonus *= 1 + D.city;
      const cb = comradeBonus(cmd, S.cmd2); if (cb) { S.atk *= 1 + cb; S.def *= 1 + cb; S.comrades = cb; }
    }
    S.abil = sideAbilities(cmd, cmd2);
  } else if (cmd === 'ai') { S.atk *= 1.08; const k = kingdomById(owner); S.abil = warlordAbilities(k ? k.warlord || k.short : 'The warlord', k ? k.lvl : 3); }
  return S;
}
function kills(src, dst, S, T) {
  const k = {}, td = sum(dst); if (td <= 0) return k;
  for (const i of TT) {
    const n = src[i]; if (!(n > 0)) continue; const ti = TROOPS[i];
    for (const j of TT) {
      const m = dst[j]; if (!(m > 0)) continue; const tj = TROOPS[j];
      let dmg = n * ti.atk * (S.unit && S.unit[i] || 1) * S.atk * (S.typeAtk[ti.line] || 1) * ((COUNTER[ti.line] && COUNTER[ti.line][tj.line]) || 1) * (m / td) * .12 * (.92 + BRNG() * .16);
      if (ti.line === 'siege' && T.isCity) dmg *= 2 * S.siegeBonus;
      const um = T.unit && T.unit[j] || 1; k[j] = (k[j] || 0) + dmg / (tj.hp * um * (T.hp || 1) * (1 + tj.def * um * T.def * (T.typeDef[tj.line] || 1) / 25));
    }
  }
  return k;
}
// talent effects that change round by round: opening strike, second wind, last stand, outnumbered
function roundMods(S, r, mine, theirs, start) {
  const n = sum(mine), atk = 1 + (r < 3 ? S.opener || 0 : 0) + (r >= 6 ? S.secondwind || 0 : 0), def = 1 + (n < start * .5 ? S.laststand || 0 : 0) + (sum(theirs) > n ? S.outnum || 0 : 0);
  return [atk, def];
}
// a march's side, with the effects that depend on the target and the troop mix
function marchSide(owner, troops, cmd, cmd2, tKind, terrain) {
  const S = makeSide(owner, troops, cmd, cmd2); S.terrain = terrain || null;
  if (S.mixed) { const lines = LINES.filter(l => TT.some(t => TROOPS[t].line === l && troops[t] > 0)).length; S.atk *= 1 + S.mixed * Math.max(0, lines - 1); }
  if (S.camp && tKind === 'camp') S.atk *= 1 + S.camp;
  return S;
}
// your best idle commander leads the defense of Aurelholt
function wardCommander() {
  let best = null, bv = -1;
  for (const c of G.cmds) if (!c.busy) { const k = cmdKeys(c.id), v = (k.def || 0) + (k.hp || 0) + (k.atk || 0) * .5 + (k.ward || 0) * 1.5; if (v > bv) { bv = v; best = c.id; } }
  return best;
}
/* ---------- the battlefield: terrain, morale, fatigue, keystones ---------- */
const TERRAIN_NAME = { plains: 'open plains', hills: 'rolling hills', highland: 'the highlands' };
function terrainAt(x, y) { if (typeof Terrain === 'undefined' || x == null) return 'plains'; const e = Terrain.elev(x, y); return e < .22 ? 'plains' : e < .5 ? 'hills' : 'highland'; }
const linesOf = tr => LINES.filter(l => TT.some(t => TROOPS[t].line === l && (tr[t] || 0) > 0)).length;
const ksOf = S => Object.keys(S).filter(k => k.startsWith('ks_') && S[k]);
// effects that hold for the whole battle
function fieldMods(S, O, siege, attacker, terrain) {
  let atk = 1, def = 1;
  if (terrain && S[terrain]) { atk += S[terrain]; def += S[terrain]; }
  if (siege && S.fort) { if (attacker) atk += S.fort; else def += S.fort; }
  if (S.flank && linesOf(S.troops) > linesOf(O.troops)) atk += S.flank;
  if (S.solo && S.cmd && !S.cmd2) { atk += S.solo; def += S.solo; }
  if (S.ks_siege && siege && attacker) atk += .3;
  for (const k of ksOf(S)) { const d = KEYSTONE_DRAWBACK[k] || {}; atk += d.atk || 0; def += d.def || 0; if (d.field && !siege) atk += d.field; }
  return [Math.max(.3, atk), Math.max(.3, def)];
}
// effects that change round by round
function stateRound(S, B, r, me, them, start, log, side) {
  let atk = 1, guard = 0; const n = sum(me), frac = n / Math.max(1, start), outnum = sum(them) > n;
  const noFatigue = S.ks_longwar || S.ks_supply || (S.doctrine && S.doctrine.supply) || B.fatigueOff;
  if (r >= 10 && !noFatigue) { atk -= Math.min(.2, (r - 9) * .012); if (r === 10 && !S.god) log.push({ r, side, by: 'The host', name: 'Fatigue', fx: 'field', text: 'arms grow heavy: attack falls a little every round' }); }
  if (B.morale < 40) { atk -= .1; guard -= .08; }
  if (S.vengeance) atk += S.vengeance * Math.min(4, Math.floor((1 - frac) * 10));
  if (S.ks_vengeful) atk += Math.min(.4, .05 * Math.floor((1 - frac) * 10));
  if (S.ks_fortress && r < 3) { guard += .35; if (r === 0) log.push({ r, side, by: 'Keystone', name: 'Immovable Fortress', fx: 'keystone', text: 'the first blows break on the shields (damage taken −35% for 3 rounds)' }); }
  if (S.ks_longwar && r >= 4) atk += Math.min(.3, .025 * (r - 3));
  if (S.ks_hammer && r === 0) { atk += 1; log.push({ r, side, by: 'Keystone', name: 'Hammerfall', fx: 'keystone', text: 'the opening blow lands with double force' }); }
  if (S.doctrine && S.doctrine.first1 && r === 0) atk += S.doctrine.first1;
  if (S.ks_ghost && outnum) guard += .25;
  if (S.ks_laststand && frac < .25) { atk += .6; guard += .3; if (!B.lsLog) { B.lsLog = true; log.push({ r, side, by: 'Keystone', name: 'The Last Stand', fx: 'keystone', text: 'at the brink, the host burns brightest (attack +60%, damage taken −30%)' }); } }
  for (const k of ksOf(S)) { const d = KEYSTONE_DRAWBACK[k] || {}; if (d.earlyAtk && r < 3) atk += d.earlyAtk; if (d.bigAtk && n > sum(them)) atk += d.bigAtk; if (d.healthyAtk && frac > .5) atk += d.healthyAtk; }
  if (B.unbrokenUntil > r) guard += .3;
  if (S.formation && frac > .6) guard += Math.min(.25, S.formation);
  if (S.counter && B.counterAt === r) { atk += S.counter; if (!B.counterLog) { B.counterLog = true; log.push({ r, side, by: 'The host', name: 'Counterattack', fx: 'field', text: `answers the enemy's move (attack +${Math.round(S.counter * 100)}% this round)` }); } }
  return { atk: Math.max(.2, atk), guard };
}
// morale: falls with casualties, recovers a little each round; at zero the host routs
function moraleStep(S, B, lostFrac, enemyLostFrac, outnum, log, side, r) {
  if (S.god) return false;
  let loss = lostFrac * 135 * (1 - Math.min(.6, S.morale || 0)); if (S.ks_ghost && outnum) loss *= .5;
  B.morale = Math.min(100, B.morale + 1 + (enemyLostFrac > lostFrac ? 1.5 : 0) - loss);
  if (!B.waver && B.morale < 40) { B.waver = true; log.push({ r, side, by: 'The host', name: 'Morale wavers', fx: 'morale', text: 'the ranks waver (attack −10%, damage taken +8%)' }); }
  if (B.morale <= 0) {
    if (S.ks_unbroken && !B.unbroken) { B.unbroken = true; B.morale = 50; B.waver = false; B.unbrokenUntil = r + 3; log.push({ r, side, by: 'Keystone', name: 'The Unbroken', fx: 'keystone', text: 'the line should break, and does not (morale back to 50, damage taken −30% for 2 rounds)' }); return false; }
    if (B.sgRout && B.sgRout(r)) return false;
    log.push({ r, side, by: 'The host', name: 'Rout', fx: 'morale', text: 'breaks and flees the field' }); return true;
  }
  return false;
}
function battle(A, D) {
  const a = {}, d = {}; for (const k of TT) { a[k] = A.troops[k] || 0; d[k] = D.troops[k] || 0; }
  const a0 = { ...a }, d0 = { ...d }, A0 = sum(a), D0 = sum(d), tl = [[A0, D0]], log = [], mtl = [[100, 100]];
  const mkB = t0 => ({ used: new Set(), cool: new Map(), buf: [], echo: [], t0, morale: 100 });
  const BA = mkB(a0), BD = mkB(d0); BA.other = BD; BD.other = BA;
  const terrain = A.terrain || D.terrain || null, siege = !!D.isCity;
  const sa = fieldMods(A, D, siege, true, terrain), sd = fieldMods(D, A, siege, false, terrain);
  let lostA = 0, lostD = 0, r = 0, routed = null, fought = 0;
  const rng0 = BRNG; if (A.seed != null) BRNG = mulberry32(A.seed);
  const SG = typeof sigBattle === 'function' ? sigBattle(A, D, BA, BD, a, d, A0, D0, log) : null; if (SG) SG.begin();
  if (D0 > 0 && A0 > 0) for (; r < 60; r++) {
    if (SG) SG.round(r);
    const ma = roundMods(A, r, a, d, A0), md = roundMods(D, r, d, a, D0);
    const l0 = log.length, xa = abilityRound(A, BA, r, a, d, A0, D0, lostA, log, 'A'), xd = abilityRound(D, BD, r, d, a, D0, A0, lostD, log, 'D');
    for (let j = l0; j < log.length; j++) { const e = log[j]; if (e.fx === 'burst' || e.fx === 'weaken' || e.fx === 'rally') (e.side === 'A' ? BD : BA).counterAt = r + 1; }
    const ya = stateRound(A, BA, r, a, d, A0, log, 'A'), yd = stateRound(D, BD, r, d, a, D0, log, 'D');
    ma[0] *= xa.atk * ya.atk * sa[0]; ma[1] *= sa[1]; md[0] *= xd.atk * yd.atk * sd[0]; md[1] *= sd[1];
    const ga = Math.max(-.5, Math.min(.8, xa.guard + ya.guard)), gd = Math.max(-.5, Math.min(.8, xd.guard + yd.guard));
    A.atk *= ma[0]; A.def *= ma[1]; D.atk *= md[0]; D.def *= md[1];
    const kd = kills(a, d, A, D), ka = kills(d, a, D, A);
    A.atk /= ma[0]; A.def /= ma[1]; D.atk /= md[0]; D.def /= md[1];
    if (SG) SG.hit(kd, ka);
    const pa = sum(a), pd = sum(d), preA = SG ? { ...a } : null, preD = SG ? { ...d } : null;
    for (const k of TT) { if (!D.god) d[k] = Math.max(0, d[k] - (kd[k] || 0) * (1 - gd)); if (!A.god) a[k] = Math.max(0, a[k] - (ka[k] || 0) * (1 - ga)); }
    // reinforcements and supply lines
    for (const [S, me, B, side] of [[A, a, BA, 'A'], [D, d, BD, 'D']]) {
      if (S.reinforce && r === 4) { let n = 0; for (const k of TT) { const b = Math.floor(((B.t0[k] || 0) - me[k] - (B.awayT && B.awayT[k] || 0)) * Math.min(.5, S.reinforce)); if (b > 0) { me[k] += b; n += b; } } if (n) log.push({ r, side, by: 'Reinforcements', name: 'Fresh companies', fx: 'field', text: `${fmt(n)} stragglers and reserves rejoin the line` }); }
      // Legion of Echoes: the fallen of earlier battles join at a set round (they are taken back out of the survivors below)
      if (S.echo && r === (S.echoR || 0)) { let n = 0; B.echoIn = {}; for (const k of TT) { const e = Math.floor((S.echo[k] || 0) * (S.echoF || .6)); if (e > 0) { me[k] += e; B.echoIn[k] = e; n += e; } } if (n) log.push({ r, side, by: 'Realm talent', name: 'Legion of Echoes', fx: 'field', text: `${fmt(n)} echoes of the fallen join the line` }); }
      const sup = (S.ks_supply ? .015 : 0) + (S.doctrine && S.doctrine.supply || 0) + (S.wagon && r < 6 ? S.wagon : 0);
      if (sup) for (const k of TT) me[k] += Math.max(0, ((B.t0[k] || 0) - me[k] - (B.awayT && B.awayT[k] || 0)) * sup);
    }
    if (SG) SG.after(preA, preD);
    const ta = sum(a), td = sum(d); tl.push([ta, td]); lostA = Math.max(0, pa - ta - (SG ? Math.max(0, SG.gone.A) : 0)); lostD = Math.max(0, pd - td - (SG ? Math.max(0, SG.gone.D) : 0)); log.push({ r, round: true, la: Math.round(lostA), ld: Math.round(lostD) });
    const fa = lostA / Math.max(1, A0), fd = lostD / Math.max(1, D0);
    const rA = moraleStep(A, BA, fa, fd, td > ta, log, 'A', r), rD = moraleStep(D, BD, fd, fa, ta > td, log, 'D', r);
    mtl.push([Math.max(0, BA.morale), Math.max(0, BD.morale)]);
    const fw = SG && SG.forced();
    if (fw) { routed = fw === 'A' ? 'D' : 'A'; log.push({ r, side: fw, by: 'The field', name: 'The day is decided', fx: 'sig', icon: '⚑', text: 'the enemy yields the field' }); fought = r + 1; break; }
    if (rA || rD) {
      routed = rA && rD ? (ta / A0 < td / D0 ? 'A' : 'D') : rA ? 'A' : 'D';
      const loser = routed === 'A' ? a : d; for (const k of TT) loser[k] *= .92;   // the pursuit ends this same round
      fought = r + 1; break;
    }
    if ((ta <= A0 * .06 && !(SG && SG.holds('A'))) || (td <= D0 * .06 && !(SG && SG.holds('D'))) || ta <= 0 || td <= 0) { fought = r + 1; break; }
  }
  if (!fought) fought = r;
  const sigSum = SG ? SG.end() : null; BRNG = rng0;
  const win = routed ? routed === 'D' : D0 <= 0 || (A0 > 0 && sum(a) / A0 > sum(d) / D0);
  for (const k of TT) { a[k] = Math.round(a[k]); d[k] = Math.round(d[k]); }
  // echoes never count as real survivors: their share of the survivors leaves with them
  let echoBack = null; if (BA.echoIn) { echoBack = {}; for (const k of TT) { const e = BA.echoIn[k] || 0; if (!e) continue; const back = Math.min(a[k], Math.round(a[k] * e / Math.max(1, (a0[k] || 0) + e))); a[k] -= back; echoBack[k] = back; } }
  // one timeline point per round fought, the last one exactly the survivors in the report
  tl.length = fought + 1; mtl.length = Math.min(mtl.length, fought + 1); tl[fought] = [sum(a), sum(d)];
  return { win, a0, d0, a1: a, d1: d, tl, mtl, rounds: fought, rv: 2, log, routed, terrain, echoIn: BA.echoIn || null, echoBack, doctrine: [A.doctrine && A.doctrine.name, D.doctrine && D.doctrine.name], sig: sigSum };
}
function oracle(mkA, mkD, n = 120) {
  let w = 0, surv = 0, mend = 0; const loss = [];
  for (let i = 0; i < n; i++) { const A = mkA(), D = mkD(), r = battle(A, D); if (r.win) w++; surv += sum(r.a1) / Math.max(1, sum(r.a0)); loss.push(sum(r.a0) - sum(r.a1)); mend = A.mend || 0; }
  loss.sort((a, b) => a - b); const q = f => loss[Math.min(n - 1, Math.floor(f * n))] || 0;
  return { p: w / n, surv: surv / n, loss: loss.reduce((a, b) => a + b, 0) / n, lossLo: q(.1), lossHi: q(.9), mend };
}
// expected wounded and dead for an attacking march: the Healing Halls take a share of the fallen while beds last
function oracleCasualties(r) {
  const share = Math.min(.95, WOUND_SHARE.attack + (r.mend || 0)), free = Math.max(0, woundCap() - woundedTotal());
  const wounded = Math.min(Math.floor(r.loss * share), free);
  return { wounded, died: Math.max(0, Math.round(r.loss - wounded)), full: Math.floor(r.loss * share) > free };
}
// mentoring: whenever a commander earns XP, everyone else on the roster learns 15% of it
const CMD_XP_RATE = .5;   // commanders learn at half the original pace, so talent points come slower
function gainXP(id, xp, mentor = true) {
  const c = cmdState(id); if (!c) return; xp *= CMD_XP_RATE * (1 + (typeof cmdKeys === 'function' ? cmdKeys(id).xp || 0 : 0) + (mentor ? RM('cmdxp') : 0)) * (typeof RARITY_EDGE !== 'undefined' && cmdDef(id) ? RARITY_EDGE[cmdDef(id).rarity].xp : 1); c.xp += xp;
  if (mentor) for (const o of G.cmds) if (o.id !== id) gainXP(o.id, xp * .15 / CMD_XP_RATE, false);
  const capL = typeof levelCap === 'function' ? levelCap(c) : 60;
  while (c.level < capL && c.xp >= xpNeed(c.level)) { c.xp -= xpNeed(c.level); c.level++; if (mentor) notify(`${cmdDef(id).name} rose to level ${c.level}`, 'good'); emit('cmdLevel', { id, level: c.level }); }
  if (c.level >= capL) c.xp = Math.min(c.xp, xpNeed(c.level));
}

/* ---------- marches ---------- */
function bez(m, p) { const u = 1 - p; return [u * u * m.x0 + 2 * u * p * m.cx + p * p * m.x1, u * u * m.y0 + 2 * u * p * m.cy + p * p * m.y1]; }
function createMarch(owner, cmd, troops, from, target, kind) {
  const x0 = from.x, y0 = from.y, x1 = target.x, y1 = target.y, dx = x1 - x0, dy = y1 - y0, L = Math.max(1, Math.hypot(dx, dy));
  const bend = (Math.random() < .5 ? -1 : 1) * .12 * L;
  const m = { id: G.nextId++, owner, cmd, troops, kind, tKind: target.kind, tId: target.id, x0, y0, x1, y1,
    cx: (x0 + x1) / 2 - dy / L * bend, cy: (y0 + y1) / 2 + dx / L * bend, len: L * 1.03, p: 0, phase: 'out', loot: {} };
  G.marches.push(m); return m;
}
function marchETA(m) {
  const v = travelSpeed(m.troops, m.cmd, m.owner, m.len) / m.len;
  if (m.phase === 'out') return (1 - m.p) / v;
  if (m.phase === 'back') return m.p / v;
  return m.gEnd - G.t;
}
function recall(m) {
  if (m.owner !== 'you') return;
  if (m.phase === 'out') m.phase = 'back';
  else if (m.phase === 'gather') {
    const n = findTarget('node', m.tId), got = Math.floor((G.t - m.gStart) * m.gRate);
    if (n) { n.amount -= got; n.occupied = null; m.loot[n.type] = got; }
    m.phase = 'back';
  }
}
function updateMarches(dt) {
  for (const m of G.marches.slice()) {
    const v = travelSpeed(m.troops, m.cmd, m.owner, m.len) / m.len;
    if (m.phase === 'out') { m.p += v * dt; if (m.p >= 1) { m.p = 1; arrive(m); } }
    else if (m.phase === 'gather') { if (G.t >= m.gEnd) finishGather(m); }
    else if (m.phase === 'back') { m.p -= v * dt; if (m.p <= 0) homecoming(m); }
    if (m.owner === 'you') { const [x, y] = bez(m, m.p); reveal(x, y, 110); }
  }
}
function arrive(m) {
  const t = findTarget(m.tKind, m.tId);
  if (t && !m.tName) m.tName = t.kind === 'camp' ? `Camp Lv ${t.lvl}` : t.kind === 'node' ? nodeName(t) : t.name;
  if (!t) { m.phase = 'back'; if (m.owner === 'you') notify('Target vanished — your army turns home.'); return; }
  if (m.kind === 'gather') {
    if (t.occupied && t.occupied !== m.id) { m.phase = 'back'; if (m.owner === 'you') notify(`${NODE_NAME[t.type]} is already occupied.`, 'bad'); return; }
    m.gRate = gatherRate(m.troops, m.cmd, t.type) * (typeof nodeRateMul === 'function' ? nodeRateMul(t.lvl) : 1);
    const amt = Math.min(capacity(m.troops, m.cmd), t.amount);
    m.gStart = G.t; m.gEnd = G.t + amt / m.gRate; m.gAmt = amt; t.occupied = m.id; m.phase = 'gather'; return;
  }
  const A = marchSide(m.owner, m.troops, m.cmd, m.cmd2, t.kind, terrainAt(t.x, t.y));
  let D;
  const isYou = t.kind === 'city' && t.id === 'you', helpers = [];
  if (t.kind === 'camp') { D = makeSide('camp', t.troops, null); D.abil = campAbilities(t.lvl); const wl = campWarlord(t.lvl); D.atk *= wl; D.def *= wl; if (typeof bandEdge === 'function') bandEdge(D, t); }
  else {
    let dt = t.troops;
    if (isYou) {
      dt = { ...G.troops };
      for (const a of allies()) { const c = {}; for (const k of TT) { c[k] = Math.floor(a.troops[k] * .25); dt[k] += c[k]; } helpers.push([a, c]); }
      const atk = kingdomById(m.owner);
      if (atk && atk.stance !== 'war') { setStance(atk, 'war'); addRel(atk, -30); annal(`${atk.name} attacked ${CN()}. War is declared.`, '#ff6b5e'); }
    }
    const ward = isYou ? wardCommander() : null; m._ward = ward;
    D = makeSide(t.id, dt, ward); D.isCity = true; if (!isYou) D.abil = cityAbilities(t.lvl); if (ward && D.ward) D.def *= 1 + D.ward;
    D.def *= isYou ? wallMult() : 1 + .06 * t.lvl;
  }
  const res = battle(A, D);
  if (isYou && m.owner !== 'you') raiseShield();   // the 3-day shield starts when the attack is over
  else if (t.kind === 'city' && m.owner === 'you') shieldCity(t);
  if (typeof recordBattle === 'function') { if (m.owner === 'you' && m.cmd && m.cmd !== 'ai') { recordBattle(m.cmd, m.cmd2, res, { side: 'A', kind: t.kind }); if (m.cmd2) recordBattle(m.cmd2, m.cmd, res, { side: 'A', kind: t.kind }); } if (isYou && m._ward) recordBattle(m._ward, null, res, { side: 'D', kind: 'defend' }); }
  m.troops = res.a1;
  if (m.owner === 'you') { const lost = {}; for (const k of TT) lost[k] = (res.a0[k] || 0) - (res.a1[k] || 0); m._wound = woundTroops(lost, Math.min(.95, WOUND_SHARE.attack + (A.mend || 0))); }
  if (isYou) {
    const surv = {}; for (const k of TT) surv[k] = res.d0[k] > 0 ? res.d1[k] / res.d0[k] : 1;
    const lost = {}; for (const k of TT) { const left = Math.round(G.troops[k] * surv[k]); lost[k] = G.troops[k] - left; G.troops[k] = left; }
    m._wound = woundTroops(lost, Math.min(1, WOUND_SHARE.defend + (D.mend || 0)));
    if (m._ward) gainXP(m._ward, res.win ? 120 : 400);
    for (const [a, c] of helpers) for (const k of TT) a.troops[k] = Math.max(0, a.troops[k] - (c[k] - Math.round(c[k] * surv[k])));
    if (helpers.length) notify(`${helpers.map(h => h[0].short).join(' & ')} rode to ${CN()}'s defense!`, 'good');
  } else if (t.kind === 'city' && m.owner !== 'you') {
    const atk = kingdomById(m.owner);
    if (atk && atk.aiRel) setAiRel(atk.id, t.id, aiRelOf(atk.id, t.id) - 10);
    if (res.win && atk) annal(`${atk.name} sacked the outskirts of ${t.name}.`, atk.color);
  }
  const loot = {};
  if (t.kind === 'camp') {
    t.troops = res.d1;
    if (res.win) {
      G.camps.splice(G.camps.indexOf(t), 1); if (typeof campReplaced === 'function') campReplaced(t);   // another rises in the same lands
      for (const r of RES) loot[r] = Math.round(campLoot(t.lvl) * (.6 + Math.random() * .8) * (r === 'gold' ? .3 : 1) * (1 + (A.loot || 0)));
      const xm = m.owner === 'you' && typeof campXPMult === 'function' ? campXPMult(m, t) : 1;   // more XP leading by hand than on Autopilot
      if (m.cmd && m.cmd !== 'ai') { gainXP(m.cmd, Math.round(70 * t.lvl * xm)); if (m.cmd2) gainXP(m.cmd2, Math.round(45 * t.lvl * xm)); }
      if (m.owner === 'you') { if (typeof spoilsBegin === 'function') spoilsBegin(); emit('campWin', { lvl: t.lvl, camp: t }); if (typeof campSpoils === 'function') campSpoils(m, t, loot); }
    } else if (m.cmd && m.cmd !== 'ai') gainXP(m.cmd, Math.round(15 * t.lvl * (m.owner === 'you' && typeof campXPMult === 'function' ? campXPMult(m, t) : 1)));
    if (m.owner === 'you' && typeof onCampHit === 'function') onCampHit(t, res, m);
  } else {
    if (!isYou) t.troops = res.d1;
    if (res.win) {
      if (isYou && typeof vaultSiege === 'function') m._vault = vaultSiege(m, res);
      const pool = isYou ? G.res : t.res, cap = capacity(m.troops, m.cmd), want = {}; let tot = 0;
      const prot = r => typeof protectedRes === 'function' ? (isYou ? protectedRes(r).total : protectedAI(t, r)) : 0;
      for (const r of RES) { want[r] = Math.max(0, pool[r] - prot(r)) * .2; tot += want[r]; }
      const f = tot > cap ? cap / tot : 1;
      for (const r of RES) { loot[r] = Math.min(pool[r], Math.floor(want[r] * f * (1 + (A.loot || 0)))); pool[r] -= loot[r]; }
    }
    if (m.cmd && m.cmd !== 'ai') { gainXP(m.cmd, res.win ? 900 : 250); if (m.cmd2) gainXP(m.cmd2, res.win ? 600 : 150); }
    if (m.owner === 'you') emit('cityAttack', { win: res.win, id: t.id });
    if (isYou) emit('defend', { win: !res.win, by: m.owner });
  }
  m.loot = loot;
  if (m.owner === 'you' || isYou) makeReport(m, t, res, loot, helpers);
  if (isYou) {
    notify(res.win ? `${ownerName(m.owner)} breached ${CN()} and seized supplies!` : `${CN()} repelled the ${kingdomById(m.owner).short} assault!`, res.win ? 'bad' : 'good');
    if (m._wound && (m._wound.wounded || m._wound.died)) notify(`${fmt(m._wound.wounded)} wounded are recovering in the Healing Halls${m._wound.died ? `, ${fmt(m._wound.died)} fell` : ''}${m._wound.overflow ? ' (the Halls are full: build more beds)' : ''}.`, m._wound.overflow ? 'bad' : '');
    R.flash = res.win ? .6 : 0;
  }
  m.phase = sum(m.troops) > 0 ? 'back' : 'dead';
  if (m.phase === 'dead') { G.marches.splice(G.marches.indexOf(m), 1); if (m.owner === 'you') { if (m.cmd) cmdState(m.cmd).busy = false; if (m.cmd2 && cmdState(m.cmd2)) cmdState(m.cmd2).busy = false; } }
}
function finishGather(m) {
  const n = findTarget('node', m.tId);
  if (n) { n.amount -= m.gAmt; n.occupied = null; m.loot[n.type] = Math.floor(m.gAmt); if (n.amount < 200) G.nodes.splice(G.nodes.indexOf(n), 1); }
  if (m.owner === 'you' && m.cmd) gainXP(m.cmd, 60);
  if (m.owner === 'you' && n) emit('gather', { type: n.type, amt: Math.floor(m.gAmt) });
  m.phase = 'back';
}
function homecoming(m) {
  G.marches.splice(G.marches.indexOf(m), 1);
  if (m.owner === 'you') {
    for (const k of TT) G.troops[k] += m.troops[k] || 0;
    for (const r of RES) G.res[r] += m.loot[r] || 0;
    if (m.cmd) cmdState(m.cmd).busy = false; if (m.cmd2 && cmdState(m.cmd2)) cmdState(m.cmd2).busy = false;
    const got = RES.filter(r => m.loot[r] > 0).map(r => `${fmt(m.loot[r])} ${RES_NAME[r]}`).join(', ');
    notify(`Army returned${got ? ' with ' + got : ''}`, 'good');
  } else {
    const k = kingdomById(m.owner); if (!k) return;
    for (const t of TT) k.troops[t] += m.troops[t] || 0;
    for (const r of RES) k.res[r] += m.loot[r] || 0;
  }
}
function makeReport(m, t, res, loot, helpers = []) {
  const youAtk = m.owner === 'you';
  const rep = {
    id: G.nextId++, t: G.t, at: Date.now(), win: youAtk ? res.win : !res.win, youAtk, home: !youAtk && t.kind === 'city' && t.id === 'you', spoils: m._spoils || null, band: t.kind === 'camp' ? t.band || null : null,
    title: youAtk ? `${t.kind === 'camp' ? `Marauder Camp Lv ${t.lvl}` : t.name}` : `Defense of ${CN()}`,
    att: { name: ownerName(m.owner), color: ownerColor(m.owner), cmd: m.cmd && m.cmd !== 'ai' ? m.cmd : null, warlord: m.cmd === 'ai' ? kingdomById(m.owner).warlord : null, t0: res.a0, t1: res.a1 },
    def: { cmd: m._ward || null, name: t.kind === 'camp' ? `Marauders (Lv ${t.lvl})` : t.name + (helpers.length ? ' + ' + helpers.map(h => h[0].short).join(', ') : ''), color: t.kind === 'camp' ? '#ff7a6b' : t.color, t0: res.d0, t1: res.d1 },
    loot, tl: res.tl, rounds: res.rounds, rv: res.rv || 0, wound: m._wound || null, log: res.log, sig: res.sig || null, mtl: res.mtl || null, routed: res.routed || null, terrain: res.terrain || null, doctrine: res.doctrine || null,
  };
  G.reports.unshift(rep); if (G.reports.length > 40) G.reports.pop();
  if (UI.onReport) UI.onReport(rep);
}

/* ---------- AI rivals ---------- */
// rivals recruit the same troop tier your City Level has opened, so they keep pace instead of staying Tier 1
const rivalTier = () => { let t = 1; for (let i = 1; i < TIER_UNLOCK.length; i++) if (G.b.keep >= TIER_UNLOCK[i]) t = i + 1; return t; };
const rivalKey = base => { const t = rivalTier(), k = t > 1 ? base + t : base; return TROOPS[k] ? k : base; };
function aiUpdate(dt) {
  for (const k of G.kingdoms) {
    if (k.id === 'you') continue;
    k.lvl = clamp(2 + Math.floor(G.t / 700), 2, 12);
    k.grow += dt * (.9 + G.t / 600) * k.aggr;
    while (k.grow >= 4) { k.grow -= 4; const r = Math.random(); k.troops[rivalKey(r < .35 ? 'spear' : r < .65 ? 'archer' : r < .9 ? 'rider' : 'siege')] += 4; }
    for (const r of RES) k.res[r] += dt * (4 + G.t / 200) * (r === 'gold' ? .3 : 1);
    if (G.dev.aiPaused) continue;
    const it = G.intents[k.id], out = G.marches.some(m => m.owner === k.id);
    if (!it && !out && G.t >= k.think) { k.think = G.t + 45 + Math.random() * 45; planAI(k); }
    if (it && G.t >= it.at) { delete G.intents[k.id]; launchAI(k, it); }
  }
}
// Newcomer's Peace: rivals leave Aurelholt alone until City Level 5, unless you declared war on them yourself
// Newcomer's Peace: no rival marches on Aurelholt through the whole Founding Era (until City Level 11)
// and for at least two real days after founding, so a new realm can build, research and train first.
// Attacking a realm provokes it; lifting the peace early is the player's choice.
const PEACE_KEEP = 11, PEACE_DAYS = 2;
const peaceEndsAt = () => (G.founded || (G.prog && G.prog.created) || 0) + PEACE_DAYS * 864e5;
const peaceActive = () => !G.peaceLifted && (G.b.keep < PEACE_KEEP || Date.now() < peaceEndsAt());
const newcomerPeace = k => peaceActive() && !(k && k.provoked);
function peaceText() {
  if (!peaceActive()) return '';
  const lvl = G.b.keep < PEACE_KEEP, time = Date.now() < peaceEndsAt();
  const why = lvl && time ? `until City Level ${PEACE_KEEP} and at least ${fmtWhen(peaceEndsAt())}` : lvl ? `until City Level ${PEACE_KEEP}` : `until ${fmtWhen(peaceEndsAt())}`;
  return `🛡 Newcomer's Peace: rival kingdoms won't attack ${why} (unless you attack them first).`;
}
function planAI(k, force) {
  const pow = troopPower(k.troops) * .6, me = player();
  const pDef = troopPower(G.troops) * wallMult();
  let tKind = null, tId = null;
  const st = k.stance, canYou = !youShielded() && !youUnderAttack() && !newcomerPeace(k) && !(typeof inTruce === 'function' && inTruce(k)) && (st === 'war' || (st === 'neutral' && k.rel < 15));
  const enemies = G.kingdoms.filter(o => o.id !== 'you' && o.id !== k.id && aiStance(k.id, o.id) === 'war');
  if (force === 'you' || (canYou && G.t > DAY * .9 && G.t >= (k.youCd || 0) && Math.random() < (st === 'war' ? .35 : .12) && pow > pDef * (st === 'war' ? .8 : 1.05))) { tKind = 'city'; tId = 'you'; k.youCd = G.t + (st === 'war' ? 1800 : 3600); }   // at most one attack per rival every 30 min at war, an hour otherwise
  else if (enemies.length && G.t >= (k.warCd || 0) && Math.random() < .12) { tKind = 'city'; tId = pick(enemies).id; k.warCd = G.t + 900; }
  else {
    const c = G.camps.filter(c => troopPower(c.troops) < pow * .6).sort((a, b) => dist(a.x, a.y, k.x, k.y) - dist(b.x, b.y, k.x, k.y)).slice(0, 3);
    if (c.length) { tKind = 'camp'; tId = pick(c).id; }
  }
  if (!tKind) return;
  G.intents[k.id] = { tKind, tId, at: G.t + (force ? 8 : 18 + Math.random() * 25), force: !!force };
  if (tId === 'you' && G.b.watchtower >= 1) notify(`Skywatch: ${k.name} is massing troops against ${CN()}!`, 'bad');
}
// an attack on Aurelholt is sized to your defence (garrison, walls and warden), not to the rival's whole host, so it
// is a real fight at every stage. The Oracle picks the share of their host that gives them these odds of winning:
// a neutral raid 25-40% (you usually hold, at a cost), an attack at war 45-65%. Never more than 60% of their host.
const ATTACK_VS_YOU = { neutral: [.25, .4], war: [.45, .65] };
function attackShare(k, it) {
  const [lo, hi] = ATTACK_VS_YOU[k.stance === 'war' || it.force ? 'war' : 'neutral'], want = lo + Math.random() * (hi - lo);
  if (typeof citySide !== 'function' || troopPower(G.troops) < 1) return Math.min(.6, 300 * (1 + G.b.keep) / Math.max(1, troopPower(k.troops)));
  const p = player(), gen = typeof genFor === 'function' ? genFor(k) : null, run = fn => typeof withGen === 'function' ? withGen(gen, fn) : fn();
  const odds = f => { const tr = {}; for (const t of TT) tr[t] = Math.floor((k.troops[t] || 0) * f); return sum(tr) ? run(() => oracle(() => marchSide(k.id, tr, 'ai', null, 'city', terrainAt(p.x, p.y)), citySide, 24).p) : 0; };
  if (odds(.6) <= want) return .6;
  // search on a log scale: rival hosts can be 100x your garrison, and the odds swing fast with the size
  let a = Math.log(1e-5), b = Math.log(.6); for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (odds(Math.exp(m)) < want) a = m; else b = m; }
  return Math.exp(b);
}
// after any realm marches on Aurelholt, a 3-day shield goes up: no realm plans or launches another attack until it ends
// One attack at a time, then a rest: while a realm's army is on its way to Aurelholt no other realm launches
// at you, and when that battle is over a 3-day shield goes up (every other army still on its way turns back).
const YOU_GRACE = 3 * 86400;   // seconds of play
const youShielded = () => !!(G.youShield && G.t < G.youShield);
const youUnderAttack = () => G.marches.some(m => m.owner !== 'you' && m.tId === 'you' && m.phase === 'out');
// a rival city gets the same 3-day shield once a siege of yours on it is over; no march can be sent at a shielded city
const cityShielded = k => !!(k && k.kind === 'city' && (k.id === 'you' ? youShielded() : k.shield && G.t < k.shield));
function shieldCity(k) {
  k.shield = G.t + YOU_GRACE;
  for (const m of G.marches) if (m.tKind === 'city' && m.tId === k.id && m.phase === 'out' && m.kind !== 'gather') { m.phase = 'back'; if (m.owner === 'you') notify(`${k.name} is under a shield: your army turns home.`, 'bad'); }
}
// when Aurelholt last fought off (or lost to) a realm's attack, from the ledger and the reports
function lastCityDefenseT() {
  let t = -Infinity;
  for (const r of G.reports || []) if (r && !r.youAtk && (r.home || /Aurelholt/.test(r.title || '')) && r.t > t) t = r.t;
  for (const e of G.pvplog || []) if (e && e.dir === 'defense' && e.place === 'city' && e.t > t) t = e.t;
  return t;
}
// the shield always runs 3 days from the last attack on Aurelholt, and while it is up no army can still be on its way
function enforceShield() {
  const last = lastCityDefenseT();
  if (last > -Infinity && last + YOU_GRACE > (G.youShield || 0) && last + YOU_GRACE > G.t) G.youShield = last + YOU_GRACE;
  if (!youShielded()) return;
  for (const m of G.marches) if (m.owner !== 'you' && m.tId === 'you' && m.phase === 'out') {
    m.phase = 'back'; const k = kingdomById(m.owner); notify(`🛡 ${k ? k.name : 'A rival'}'s army turns back: ${CN()} is under a shield for ${fmtT(G.youShield - G.t)}.`, 'good');
  }
  for (const id in G.intents) if (G.intents[id] && G.intents[id].tId === 'you' && !G.intents[id].force) delete G.intents[id];
}
function raiseShield() {
  G.youShield = G.t + YOU_GRACE;
  for (const id in G.intents) if (G.intents[id] && G.intents[id].tId === 'you' && !G.intents[id].force) delete G.intents[id];
  for (const m of G.marches) if (m.owner !== 'you' && m.tId === 'you' && m.phase === 'out') m.phase = 'back';
}
function launchAI(k, it) {
  const tg = findTarget(it.tKind, it.tId); if (!tg) return;
  if (it.tId !== 'you' && cityShielded(tg)) return;
  if (it.tId === 'you' && !it.force && (youShielded() || youUnderAttack() || newcomerPeace(k) || (typeof inTruce === 'function' && inTruce(k)))) return;
  const troops = {}, f = it.tId === 'you' ? attackShare(k, it) : .6; for (const t of TT) { troops[t] = Math.floor(k.troops[t] * f); k.troops[t] -= troops[t]; }
  if (sum(troops) <= 0) return;
  const m = createMarch(k.id, 'ai', troops, k, tg, 'attack');
  if (it.tId === 'you') for (const id in G.intents) if (id !== k.id && G.intents[id] && G.intents[id].tId === 'you' && !G.intents[id].force) delete G.intents[id];   // one attack at a time
  if (it.tId === 'you') notify(`${k.name} marches on ${CN()}! ETA ${fmtT(marchETA(m))}. 🛡 Once this battle is over, no realm attacks you for 3 days.`, 'bad');
}

/* ---------- weather / main update ---------- */
function rollWeather(force) {
  let type = 'clear';
  if (force) type = force;
  else { let r = Math.random(); for (const [k, p] of WEATHER_ODDS[season()]) if ((r -= p) <= 0) { type = k; break; } }
  G.weather = { type, until: G.t + 70 + Math.random() * 110 };
}
function step(dt) {
  const ps = season();
  G.t += dt;
  if (season() !== ps) { Terrain.paint(season()); notify(`${SEASONS[season()]} settles over the Reach`, 'season'); if (G.weather.type === 'snow' && season() !== 3) rollWeather(); if (season() === 3) rollWeather('snow'); }
  if (G.t >= G.weather.until) rollWeather();
  for (const r of RES) G.res[r] += prodRate(r) * dt;
  processQueues();
  updateMarches(dt);
  aiUpdate(dt);
  dipUpdate(dt);
  spaceUpdate(dt);
  progTick(dt); healTick(dt); if (typeof trainTick === 'function') trainTick();
  // camps return slowly: one every two minutes, and a fresh easy camp near home at most every four
  if (G.camps.length < CAMP_N && G.t >= G.nextCamp) { spawnCamp(); G.nextCamp = G.t + CAMP_RESPAWN; }
  if (G.t >= (G.nextNearCamp || 0)) G.nextNearCamp = G.t + (keepNearCamps() ? NEAR_CAMP_EVERY : 20);
  if (G.nodes.length < NODE_N && G.t >= G.nextNode) { spawnNode(); G.nextNode = G.t + 30; }
  if (typeof campTick === 'function') campTick();   // fledgling camps, bolder camps
}
function update(dt) {
  if (G.paused) return;
  let left = dt * G.speed;
  while (left > 0) { const s = Math.min(left, .5); step(s); left -= s; }
}

/* ---------- persistence ---------- */
function saveGame(reason) { return Saves.save(reason); }
// the fog map is saved run-length encoded ('r' then runs in base 36); older saves hold one digit a cell
function encodeFog(a) { const out = []; let v = a[0] ? 1 : 0, n = 0; for (let i = 0; i < a.length; i++) { const b = a[i] ? 1 : 0; if (b === v) n++; else { out.push(n.toString(36)); v = b; n = 1; } } out.push(n.toString(36)); return 'r' + (a[0] ? 1 : 0) + ':' + out.join(','); }
function decodeFog(s) {
  const a = new Uint8Array(FOG * FOG); if (typeof s !== 'string') return a;
  if (s[0] === 'r') { let v = +s[1], i = 0; for (const t of s.slice(3).split(',')) { const n = parseInt(t, 36) || 0; if (v) a.fill(1, i, Math.min(a.length, i + n)); i += n; v ^= 1; } return a; }
  const side = Math.round(Math.sqrt(s.length)); if (side === FOG) { for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i) === 49 ? 1 : 0; return a; }
  for (let j = 0; j < FOG; j++) for (let i = 0; i < FOG; i++) a[j * FOG + i] = s.charCodeAt(Math.floor(j * side / FOG) * side + Math.floor(i * side / FOG)) === 49 ? 1 : 0;   // an older, coarser fog map
  return a;
}
// a save from a smaller realm: cities, provinces and hosts move out with the map; camps and deposits keep their place
// around their nearest city (scaled only as far as the country around a city grew), so each city's lands stay as busy
function scaleWorld(o, f) {
  const from = WS / f, fl = Math.min(f, Math.max(1, 10 / from));   // how far the country around each city grows
  const K = (o.kingdoms || []).filter(k => typeof k.x === 'number').map(k => ({ x: k.x, y: k.y })), reach = 2600 / 10 * from;
  const T = (x, y) => { let b = null, bd = Infinity; for (const k of K) { const d = Math.hypot(x - k.x, y - k.y); if (d < bd) { bd = d; b = k; } } return b && bd < reach ? [b.x * f + (x - b.x) * fl, b.y * f + (y - b.y) * fl] : [x * f, y * f]; };
  const loc = e => { if (e && typeof e.x === 'number') [e.x, e.y] = T(e.x, e.y); };
  const xy = e => { if (e && typeof e.x === 'number') { e.x *= f; e.y *= f; } };
  const path = (m, at) => { for (const [a, b] of [['x0', 'y0'], ['x1', 'y1'], ['cx', 'cy']]) if (typeof m[a] === 'number') [m[a], m[b]] = at(m[a], m[b]); if (m.len) m.len = typeof m.x0 === 'number' && typeof m.x1 === 'number' ? Math.max(1, Math.hypot(m.x1 - m.x0, m.y1 - m.y0)) * 1.03 : m.len * f; };
  (o.camps || []).forEach(loc); (o.nodes || []).forEach(loc); (o.marches || []).forEach(m => path(m, T));
  (o.kingdoms || []).forEach(xy);
  if (o.world) { (o.world.provs || []).forEach(xy); (o.world.hosts || []).forEach(m => path(m, (x, y) => [x * f, y * f])); (o.world.cvs || []).forEach(m => path(m, (x, y) => [x * f, y * f])); o.world.scaled = (o.world.scaled || 1) * f; }
  o.ws = WS; o.wsFrom = f;
}
function loadGame(o) {
  o.explored = decodeFog(o.explored);
  if ((o.ws || 1) !== WS) scaleWorld(o, WS / (o.ws || 1));
  G = o; fogDirty = true;
  ensureDiplomacy(); ensureCityLayout(); ensureSpace(); ensureProgression(); window.__offline = offlineCatchUp();
}
