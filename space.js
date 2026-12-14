'use strict';
/* =====================================================================
   EMBERVEIL — Beyond the Veil: spaceport, starships, fitting, sector travel
   ===================================================================== */
const LY = 40; // render units per light-year

/* ---------- hull ladder ---------- */
// stats: hull, shield, speed, cargo, fire, jump (ly). slots: weapon, shield, engine, cargo, utility
const HULLS = {
  corvette:      { line: 'war', name: 'Corvette',       tier: 1, port: 1,  cost: { wood: 300, stone: 200, gold: 60 },                    t: 20,  st: [120, 60, 140, 40, 15, 7],        sl: [1, 1, 1, 0, 1], size: .7,  desc: 'Nimble picket ship. Cheap eyes on the lanes.' },
  frigate:       { line: 'war', name: 'Frigate',        tier: 2, port: 2,  cost: { wood: 600, stone: 500, gold: 120 },                   t: 35,  st: [260, 140, 125, 60, 32, 8.5],    sl: [2, 1, 1, 0, 1], size: 1,   desc: 'The workhorse escort. Long legs for its size.' },
  destroyer:     { line: 'war', name: 'Destroyer',      tier: 3, port: 4,  cost: { wood: 1200, stone: 1200, gold: 300, metal: 80 },      t: 60,  st: [520, 260, 110, 80, 70, 9],      sl: [3, 2, 1, 0, 1], size: 1.4, desc: 'A gun line on an engine. Clears hazards for haulers.' },
  cruiser:       { line: 'war', name: 'Cruiser',        tier: 4, port: 6,  cost: { wood: 2500, stone: 2500, gold: 600, metal: 200 },     t: 100, st: [1100, 600, 100, 150, 130, 10],  sl: [3, 2, 2, 1, 2], size: 2,   desc: 'Versatile and self-sufficient on long patrols.' },
  battlecruiser: { line: 'war', name: 'Battlecruiser',  tier: 5, port: 9,  cost: { wood: 4500, stone: 4500, gold: 1100, metal: 450 },    t: 160, st: [2000, 1100, 92, 180, 240, 11],  sl: [4, 3, 2, 1, 2], size: 2.7, desc: 'Battleship guns on a cruiser frame.' },
  battleship:    { line: 'war', name: 'Battleship',     tier: 6, port: 12, cost: { wood: 8000, stone: 8000, gold: 2000, metal: 900 },    t: 260, st: [3800, 2200, 80, 220, 420, 12],  sl: [5, 3, 2, 1, 3], size: 3.6, desc: 'A fortress that moves. Slowly.' },
  carrier:       { line: 'war', name: 'Carrier',        tier: 7, port: 15, cost: { wood: 12000, stone: 12000, gold: 3200, metal: 1600 }, t: 380, st: [5200, 3000, 75, 400, 520, 13], sl: [4, 4, 2, 2, 3], size: 4.4, desc: 'Fights through wings of strike craft.' },
  dreadnought:   { line: 'war', name: 'Dreadnought',    tier: 8, port: 18, cost: { wood: 18000, stone: 20000, gold: 5000, metal: 2600 }, t: 520, st: [8000, 4500, 65, 300, 900, 12], sl: [6, 4, 2, 1, 3], size: 5.2, desc: 'Siege-class capital. Its broadside is weather.' },
  supercarrier:  { line: 'war', name: 'Supercarrier',   tier: 9, port: 22, cost: { wood: 30000, stone: 32000, gold: 9000, metal: 4500 }, t: 800, st: [14000, 8000, 60, 800, 1500, 16], sl: [6, 5, 3, 2, 4], size: 6.6, desc: 'A mobile starport. The crown of any fleet.' },
  shuttle:       { line: 'log', name: 'Shuttle',        tier: 1, port: 1,  cost: { wood: 200, stone: 150, gold: 30 },                    t: 15,  st: [60, 30, 150, 120, 0, 7],        sl: [0, 1, 1, 1, 0], size: .6,  desc: 'Light courier. Good first miner.' },
  hauler:        { line: 'log', name: 'Hauler',         tier: 2, port: 3,  cost: { wood: 700, stone: 600, gold: 120 },                   t: 40,  st: [300, 120, 105, 450, 0, 7.5],    sl: [0, 1, 1, 2, 1], size: 1.2, desc: 'Boxy, honest, and full of ore.' },
  freighter:     { line: 'log', name: 'Freighter',      tier: 3, port: 7,  cost: { wood: 2000, stone: 1800, gold: 400, metal: 150 },     t: 90,  st: [900, 400, 90, 1500, 0, 8],      sl: [0, 2, 1, 3, 1], size: 2.2, desc: 'Bulk cargo between the inner worlds.' },
  jumpfreighter: { line: 'log', name: 'Jump Freighter', tier: 4, port: 11, cost: { wood: 5000, stone: 5000, gold: 1400, metal: 600 },    t: 200, st: [1600, 900, 95, 2500, 0, 18],    sl: [0, 2, 2, 3, 2], size: 2.8, desc: 'Expensive drive, enormous reach.' },
  bulkcarrier:   { line: 'log', name: 'Bulk Carrier',   tier: 5, port: 16, cost: { wood: 14000, stone: 14000, gold: 3500, metal: 1400 }, t: 420, st: [3000, 1600, 70, 7000, 20, 10],  sl: [1, 3, 2, 4, 2], size: 4.6, desc: 'Moves a mountain of starmetal per trip.' },
};
const HIDS = Object.keys(HULLS);
const STAT = ['hull', 'shield', 'speed', 'cargo', 'fire', 'jump'];
const STAT_NAME = { hull: 'Hull', shield: 'Shield', speed: 'Speed', cargo: 'Cargo', fire: 'Firepower', jump: 'Jump', mine: 'Mining' };
const SLOT = ['weapon', 'shield', 'engine', 'cargo', 'utility'];
const SLOT_ICON = { weapon: '✸', shield: '⛨', engine: '➤', cargo: '▣', utility: '⚙' };

/* ---------- modules ---------- */
const MODULES = {
  pulse:     { slot: 'weapon',  name: 'Pulse Lances',     fx: { fire: .20 },                 desc: 'Reliable, cool-running beam emitters.' },
  rail:      { slot: 'weapon',  name: 'Rail Battery',     fx: { fire: .32, speed: -.05 },    desc: 'Heavy slugs. Heavy mounts.' },
  torpedo:   { slot: 'weapon',  name: 'Torpedo Bay',      fx: { fire: .45, cargo: -.10 },    desc: 'Devastating, but eats hold space.' },
  deflector: { slot: 'shield',  name: 'Deflector Array',  fx: { shield: .25 },               desc: 'Layered field projectors.' },
  plating:   { slot: 'shield',  name: 'Bulwark Plating',  fx: { hull: .25, speed: -.04 },    desc: 'More metal between you and space.' },
  ion:       { slot: 'engine',  name: 'Ion Drive',        fx: { speed: .12 },                desc: 'Faster sublight and warp transit.' },
  coil:      { slot: 'engine',  name: 'Warp Coil',        fx: { jump: .15 },                 desc: 'Stretches each jump further.' },
  hold:      { slot: 'cargo',   name: 'Expanded Hold',    fx: { cargo: .30 },                desc: 'Reclaimed bulkheads, more room.' },
  scoop:     { slot: 'cargo',   name: 'Ore Scoop',        fx: { mine: .35 },                 desc: 'Harvests starmetal faster.' },
  drones:    { slot: 'utility', name: 'Repair Drones',    fx: { hull: .10, shield: .10 },    desc: 'Patch crews that never sleep.' },
  scanner:   { slot: 'utility', name: 'Survey Scanner',   fx: { mine: .15, jump: .05 },      desc: 'Finds richer seams and cleaner routes.' },
};
const MK_PORT = [0, 1, 5, 10];
const MK_NAME = ['', 'Mk I', 'Mk II', 'Mk III'];
const modCost = mk => ({ stone: Math.round(150 * Math.pow(2.4, mk - 1) / 10) * 10, gold: Math.round(60 * Math.pow(2.4, mk - 1) / 10) * 10, ...(mk > 1 ? { metal: mk === 2 ? 30 : 120 } : {}) });

/* ---------- sector ---------- */
const SYSTEMS = [
  { id: 'aurel',  name: 'Aurelion',          star: 'Solenne',     col: 0xffd58a, size: 7,  x: 0,   z: 0,   desc: 'Cradle of the Ember Crown. The green world of Aurel turns here.' },
  { id: 'tessar', name: 'Halcyon Drift',         star: 'Vael Azure',          col: 0xaad4ff, size: 8,  x: 5.5, z: -3,  desc: 'A blue-white furnace above drowned and frozen worlds.' },
  { id: 'myrrh',  name: 'Redmarrow',          star: 'Ember Sigil',           col: 0xff8a5a, size: 5,  x: -6,  z: -3.5, desc: 'A dying red sun ringed in rust and dust.' },
  { id: 'oriel',  name: 'The Violet Shroud',     star: 'Oriel',           col: 0xe0a8ff, size: 5,  x: 10,  z: -9,  desc: 'Lightning-veined haze, thick with starmetal.' },
  { id: 'lantern',name: 'Wardlight',        star: "The Warden's Lamp",     col: 0xc8f0ff, size: 3,  x: -12, z: -10, desc: "A dead star's heart sweeping twin beams through the dark.", pulsar: true },
  { id: 'hollow', name: 'The Starless Maw', star: 'Nihil',  col: 0x000000, size: 6,  x: 6,   z: -19, desc: 'A black hole. Light goes in. Nothing comes out.', hole: true },
  { id: 'ashfall',name: 'Elysium Verge',  star: 'Ashfall',         col: 0xffe2b0, size: 7,  x: -7,  z: -19, desc: 'The edge of the charts, and the greenest worlds anyone has found.' },
];
// orbit radius in render units around the star
const BODIES = [
  { id: 'aurel',     sys: 'aurel',   name: 'Aurel',            type: 'planet', biome: 'verdant', r: 5,   orbit: 42, home: true, desc: 'Your homeworld: the Ashen Reach and the city of ' + CN() + '.' },
  { id: 'cinder',    sys: 'aurel',   name: 'Pyrelith',           type: 'planet', biome: 'volcanic', r: 3,  orbit: 22, desc: 'A molten inner world.' },
  { id: 'veyra',     sys: 'aurel',   name: 'Thundercrown',            type: 'planet', biome: 'gas', r: 9,      orbit: 82, ring: true, desc: 'A storm-banded gas giant crowned with bright rings.' },
  { id: 'aurelbelt', sys: 'aurel',   name: 'The Goldwrack',       type: 'belt', r: 60, orbit: 60, mine: 1, desc: 'A sparse belt. Safe, steady starmetal.' },
  { id: 'rime',      sys: 'tessar',  name: 'Frostspire',             type: 'planet', biome: 'ice', r: 4.5,     orbit: 46, desc: 'A world of glacier spires and blue light.' },
  { id: 'thalass',   sys: 'tessar',  name: "Leviathan's Rest",          type: 'planet', biome: 'ocean', r: 6,     orbit: 74, desc: 'One endless ocean under twin moons. Something vast sleeps below.' },
  { id: 'tessarbelt',sys: 'tessar',  name: 'Shatterglass Belt',    type: 'belt', r: 30, orbit: 30, mine: 1.5, danger: 20, desc: 'Ice-rich shards close to the star.' },
  { id: 'sablon',    sys: 'myrrh',   name: 'Duneforge',           type: 'planet', biome: 'desert', r: 5,    orbit: 34, desc: 'Red dunes and glass storms.' },
  { id: 'myrrhbelt', sys: 'myrrh',   name: 'The Rust Wake',       type: 'belt', r: 54, orbit: 54, mine: 1.4, desc: 'A wide, rust-dark belt.' },
  { id: 'orielcloud',sys: 'oriel',   name: 'Amethyst Tempest',      type: 'nebula', r: 40, orbit: 0, mine: 2.4, danger: 60, desc: 'Rich starmetal haze. Static storms hurt small hulls.' },
  { id: 'lanternbeam',sys:'lantern', name: 'The Lancefield',         type: 'anomaly', r: 6, orbit: 30, mine: 2.8, danger: 150, desc: 'Charged debris riding the pulsar beams.' },
  { id: 'horizon',   sys: 'hollow',  name: 'Edge of Ruin',      type: 'anomaly', r: 8, orbit: 46, mine: 4, danger: 400, desc: 'Exotic ore spun off the accretion disk. Deadly without heavy escort.' },
  { id: 'verdance',  sys: 'ashfall', name: 'Verdant Throne',         type: 'planet', biome: 'jungle', r: 6,    orbit: 40, desc: 'A jungle world under amber skies.' },
  { id: 'pelagos',   sys: 'ashfall', name: 'Coralhaven',          type: 'planet', biome: 'ocean', r: 4.5,   orbit: 70, desc: 'Archipelagos and coral cities strung across a warm sea.' },
  { id: 'ashbelt',   sys: 'ashfall', name: 'The Ashen Halo',     type: 'belt', r: 96, orbit: 96, mine: 2, danger: 100, desc: 'A remote belt. Rich, rarely visited.' },
];
const sysById = id => SYSTEMS.find(s => s.id === id);
const bodyById = id => BODIES.find(b => b.id === id);
const sysDist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const TYPE_NAME = { planet: 'Planet', belt: 'Asteroid Belt', nebula: 'Nebula', anomaly: 'Anomaly' };

/* ---------- state ---------- */
function ensureSpace() {
  if (G.b.spaceport == null) G.b.spaceport = 0;
  if (!('ship' in G.q)) G.q.ship = null;
  if (!G.space) G.space = { metal: 0, ships: [], next: 1, known: ['aurel'], names: 0 };
  // place the spaceport in the city layout for older saves
  if (G.city && !G.city.items.some(i => i.kind === 'bld' && i.id === 'spaceport')) {
    const it = { kind: 'bld', id: 'spaceport', x: 0, y: 0, rot: 0, uid: G.city.uid++ };
    const spot = citySpotFor(it, 20, 6);
    if (spot) { it.x = spot.x; it.y = spot.y; G.city.items.push(it); }
  }
}
function citySpotFor(it, px, py) {
  let best = null, bd = Infinity;
  const [w, d] = itemFoot(it);
  for (let y = 0; y <= cityGrid() - d; y++) for (let x = 0; x <= cityGrid() - w; x++) {
    if (!cityCanPlace(it, x, y, it.rot)) continue;
    const dd = Math.hypot(x - px, y - py); if (dd < bd) { bd = dd; best = { x, y }; }
  }
  if (!best) { // clear decor out of the way, buildings are never removed
    const blockers = G.city.items.filter(o => o.kind === 'decor' && o.x >= 18 && o.y >= 4 && o.x < 24 && o.y < 10);
    G.city.items = G.city.items.filter(o => !blockers.includes(o));
    for (let y = 0; y <= cityGrid() - d; y++) for (let x = 0; x <= cityGrid() - w; x++) if (cityCanPlace(it, x, y, it.rot)) return { x, y };
  }
  return best;
}
const SHIP_A = ['Ember', 'Aurel', 'Lantern', 'Ashen', 'Gilded', 'Starglass', 'Thistle', 'Vesper', 'Cinder', 'Halcyon', 'Dawn', 'Bright', 'Quiet', 'Wander'];
const SHIP_B = ['Vow', 'Wake', 'Crown', 'Promise', 'Sparrow', 'Herald', 'Tide', 'Warden', 'Reverie', 'Spire', 'Oath', 'Comet', 'Hearth', 'Lark'];
function shipName() { const n = G.space.names++; return `ECS ${SHIP_A[(n * 5 + 3) % SHIP_A.length]} ${SHIP_B[(n * 7 + 1) % SHIP_B.length]}`; }
const shipById = id => G.space.ships.find(s => s.id === +id);

/* ---------- stats ---------- */
function shipStats(s, fit = s.fit) {
  const h = HULLS[s.hull], o = {}, add = { mine: 0 };
  STAT.forEach((k, i) => { o[k] = h.st[i]; add[k] = 0; });
  for (const f of fit) if (f) { const m = MODULES[f.m]; for (const k in m.fx) add[k] += m.fx[k] * f.mk; }
  for (const k of STAT) o[k] = o[k] * Math.max(.2, 1 + add[k]);
  o.mine = o.cargo > 0 ? (.6 + h.tier * .25) * (1 + add.mine) : 0;
  o.jump = Math.round(o.jump * 10) / 10;
  return o;
}
function slotList(hull) { const out = []; HULLS[hull].sl.forEach((n, i) => { for (let j = 0; j < n; j++) out.push(SLOT[i]); }); return out; }
function spacePower() { let p = 0; if (!G.space) return 0; for (const s of G.space.ships) { const st = shipStats(s); p += st.fire * 2 + (st.hull + st.shield) / 15; } return p; }
const affordX = c => { for (const k in c) if ((k === 'metal' ? G.space.metal : G.res[k]) < c[k]) return false; return true; };
const payX = c => { for (const k in c) k === 'metal' ? G.space.metal -= c[k] : G.res[k] -= c[k]; };
const hullTime = id => G.dev.instant ? 0 : HULLS[id].t * (1 - Math.min(.5, G.b.spaceport * .02));

/* ---------- shipyard ---------- */
function startShip(id) {
  const h = HULLS[id];
  if (G.b.spaceport < 1) return 'Build the Astral Spaceport first.';
  if (G.b.spaceport < h.port) return `Requires Spaceport level ${h.port}.`;
  if (G.q.ship) return 'The shipyard is busy.';
  if (!affordX(h.cost)) return 'Not enough resources.';
  payX(h.cost); G.q.ship = { id, start: G.t, end: G.t + hullTime(id) }; return null;
}
function launchShip(hull) {
  const s = { id: G.space.next++, hull, name: shipName(), fit: slotList(hull).map(() => null), at: 'aurel', status: 'docked', cargo: 0, trip: null, auto: false, mineAt: null };
  G.space.ships.push(s); if (G.prog) emit('ship'); return s;
}
function fitModule(shipId, slotIdx, modId, mk) {
  const s = shipById(shipId); if (!s) return 'No such ship.';
  if (!(s.status === 'docked' && s.at === 'aurel')) return 'Ships can only be refit while docked at Aurel.';
  const slot = slotList(s.hull)[slotIdx];
  if (!modId) { s.fit[slotIdx] = null; return null; }
  const m = MODULES[modId]; if (!m || m.slot !== slot) return 'That module does not fit this slot.';
  if (G.b.spaceport < MK_PORT[mk]) return `${MK_NAME[mk]} requires Spaceport level ${MK_PORT[mk]}.`;
  const c = modCost(mk); if (!affordX(c)) return 'Not enough resources.';
  payX(c); s.fit[slotIdx] = { m: modId, mk }; return null;
}

/* ---------- routes & travel ---------- */
function route(fromSys, toSys, jump) {
  if (fromSys === toSys) return [fromSys];
  const dist = {}, prev = {}, todo = new Set(SYSTEMS.map(s => s.id));
  for (const s of SYSTEMS) dist[s.id] = Infinity; dist[fromSys] = 0;
  while (todo.size) {
    let u = null; for (const id of todo) if (u === null || dist[id] < dist[u]) u = id;
    if (dist[u] === Infinity) break; todo.delete(u); if (u === toSys) break;
    for (const v of todo) { const d = sysDist(sysById(u), sysById(v)); if (d <= jump + 1e-6 && dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; } }
  }
  if (dist[toSys] === Infinity) return null;
  const path = [toSys]; while (path[0] !== fromSys) path.unshift(prev[path[0]]); return path;
}
function squadStats(ships) {
  const st = ships.map(s => shipStats(s));
  return { speed: Math.min(...st.map(s => s.speed)), jump: Math.min(...st.map(s => s.jump)), fire: st.reduce((a, s) => a + s.fire, 0), shield: st.reduce((a, s) => a + s.shield, 0), cargo: st.reduce((a, s) => a + s.cargo, 0), size: Math.max(...ships.map(s => HULLS[s.hull].size)) };
}
const guard = sq => Math.round(sq.fire + sq.shield / 10);
/* Travel model: sublight to the system's jump point (distance in AU), charge the drive
   (bigger hulls take longer), accelerate into warp, cruise, decelerate, repeat per hop.
   Real-time is compressed: ~4.5 s per light-year at speed 100, so one jump is ~30-45 s
   and crossing the whole sector takes a few minutes. In-universe ship time is shown too. */
const WARP_C = 14;                         // warp multiple of c per point of speed (speed 100 = 1,400c)
const AU_PER_UNIT = .05;                   // orbit units to AU (Aurel's orbit 42 = 2.1 AU)
function planTrip(fromBody, toBody, speed, jump, size = 1) {
  const a = bodyById(fromBody), b = bodyById(toBody); if (!a || !b) return null;
  const path = route(a.sys, b.sys, jump); if (!path) return null;
  const k = 100 / speed, legs = [], c = Math.round(speed * WARP_C);
  const local = bd => ({ d: (5 + bd.orbit * .12) * k, au: Math.max(.3, bd.orbit * AU_PER_UNIT + 1.5) });
  const spool = 3 + size * 1.5;
  if (path.length === 1) { const au = Math.max(.2, Math.abs(a.orbit - b.orbit) * AU_PER_UNIT); legs.push({ from: { b: a.id }, to: { b: b.id }, d: Math.max(6, (5 + Math.abs(a.orbit - b.orbit) * .2) * k), warp: false, au }); }
  else {
    const l0 = local(a); legs.push({ from: { b: a.id }, to: { s: path[0] }, d: l0.d, warp: false, au: l0.au });
    for (let i = 1; i < path.length; i++) {
      const ly = sysDist(sysById(path[i - 1]), sysById(path[i]));
      legs.push({ from: { s: path[i - 1] }, to: { s: path[i - 1] }, d: spool, warp: false, spool: true });
      legs.push({ from: { s: path[i - 1] }, to: { s: path[i] }, d: 4 + ly * 4.5 * k, warp: true, ly, c });
    }
    const l1 = local(b); legs.push({ from: { s: path[path.length - 1] }, to: { b: b.id }, d: l1.d, warp: false, au: l1.au });
  }
  const total = legs.reduce((s, l) => s + l.d, 0);
  const lyTot = legs.reduce((s, l) => s + (l.ly || 0), 0);
  // ship time: warp at c-multiple, sublight at ~0.1c, plus drive charge of ~2 h per hop
  const shipHours = lyTot / c * 8766 + legs.reduce((s, l) => s + (l.au ? l.au * 8.3 / 60 / .1 : 0) + (l.spool ? 2 : 0), 0);
  return { legs, total, hops: path.length - 1, path, ly: lyTot, c, shipHours };
}
const fmtShip = h => h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${h.toFixed(h < 10 ? 1 : 0)} h` : `${(h / 24).toFixed(1)} days`;
function sendShips(ids, toBody, mode = 'go') {
  const ships = ids.map(shipById).filter(Boolean);
  if (!ships.length) return 'Pick at least one ship.';
  if (ships.some(s => s.status === 'travel')) return 'One of those ships is already under way.';
  const from = ships[0].at; if (ships.some(s => s.at !== from)) return 'Ships must start from the same place to fly together.';
  if (from === toBody) return 'Already there.';
  const sq = squadStats(ships), b = bodyById(toBody);
  if ((b.danger || 0) > guard(sq)) return `Too dangerous: ${b.name} needs escort strength ${b.danger} (yours: ${guard(sq)}).`;
  const plan = planTrip(from, toBody, sq.speed, sq.jump, sq.size || 1);
  if (!plan) return `Out of range: no route within ${sq.jump} ly jumps. Fit a Warp Coil or fly a longer-legged hull.`;
  const dur = G.dev.instant ? 1 : plan.total;
  for (const s of ships) {
    s.status = 'travel'; s.trip = { from, to: toBody, start: G.t, end: G.t + dur, legs: plan.legs, scale: dur / plan.total };
    s.auto = mode === 'mine'; s.mineAt = mode === 'mine' ? toBody : null; s.squad = ids.join(',');
  }
  return null;
}
function recallShips(ids) {
  const err = sendShips(ids.filter(id => { const s = shipById(id); return s && s.at !== 'aurel'; }), 'aurel'); if (err) return err;
  for (const id of ids) { const s = shipById(id); if (s) { s.auto = false; s.mineAt = null; } } return null;
}
function arriveShip(s) {
  const to = s.trip.to, b = bodyById(to); s.at = to; s.trip = null;
  if (!G.space.known.includes(b.sys)) {
    G.space.known.push(b.sys); emit('chart', { sys: b.sys }); const bonus = Math.round(40 + sysDist(sysById('aurel'), sysById(b.sys)) * 12);
    G.space.metal += bonus; notify(`Charted ${sysById(b.sys).name}: +${bonus} starmetal discovery bounty`, 'good');
  }
  if (to === 'aurel') {
    s.status = 'docked';
    if (s.cargo > 0) { const c = Math.floor(s.cargo); G.space.metal += c; s.cargo = 0; notify(`${s.name} unloaded ${fmt(c)} starmetal`, 'good'); }
    if (s.auto && s.mineAt) { const err = sendShips([s.id], s.mineAt, 'mine'); if (err) { s.auto = false; notify(`${s.name}: mining run stopped (${err})`, 'bad'); } }
    return;
  }
  if (s.mineAt === to && b.mine && shipStats(s).cargo > 0) s.status = 'mining';
  else s.status = 'orbit';
}
function spaceUpdate(dt) {
  if (!G.space) return;
  const q = G.q.ship;
  if (q && G.t >= q.end) { G.q.ship = null; const s = launchShip(q.id); notify(`${s.name} (${HULLS[q.id].name}) has launched from the Spaceport`, 'good'); }
  for (const s of G.space.ships) {
    if (s.status === 'travel' && G.t >= s.trip.end) arriveShip(s);
    else if (s.status === 'mining') {
      const st = shipStats(s), b = bodyById(s.at);
      s.cargo = Math.min(st.cargo, s.cargo + st.mine * b.mine * dt);
      if (s.cargo >= st.cargo - .01) {
        if (s.auto) { const err = sendShips([s.id], 'aurel'); s.auto = true; s.mineAt = b.id; if (err) { s.status = 'orbit'; s.auto = false; } }
        else { s.status = 'orbit'; notify(`${s.name}'s hold is full at ${b.name}`); }
      }
    }
  }
}
// where is a traveling ship along its legs (0..1 progress within a leg)
function tripLeg(s) {
  const tr = s.trip; if (!tr) return null;
  let t = (G.t - tr.start) / tr.scale;
  for (let i = 0; i < tr.legs.length; i++) { const l = tr.legs[i]; if (t <= l.d || i === tr.legs.length - 1) return { leg: l, i, f: clamp(t / l.d, 0, 1) }; t -= l.d; }
  return null;
}
const statusText = s => s.status === 'docked' ? 'Docked at Aurel' : s.status === 'orbit' ? `Orbiting ${bodyById(s.at).name}` : s.status === 'mining' ? `Mining at ${bodyById(s.at).name}` : `En route to ${bodyById(s.trip.to).name} · ${fmtT(s.trip.end - G.t)}`;

/* ---------- Fleet tab ---------- */
const statPill = (k, v) => `<div><small>${STAT_NAME[k]}</small><b>${k === 'jump' ? v.toFixed(1) + ' ly' : fmt(v)}</b></div>`;
function costX(c) { return `<div class="cost">${Object.entries(c).map(([k, v]) => k === 'metal' ? `<span class="${G.space.metal >= v ? '' : 'no'}"><span class="metal">◈</span> ${fmt(v)}</span>` : `<span class="${G.res[k] >= v ? '' : 'no'}">${ic(k)} ${fmt(v)}</span>`).join('')}</div>`; }
function fleetTab() {
  const P = G.b.spaceport, q = G.q.ship, sp = G.space;
  let h = `<div class="card hero"><div class="row"><div class="bicon" style="width:48px;height:48px;font-size:24px">⟁</div><div class="grow"><div class="h big">Astral Spaceport</div><div class="mute small">${P ? `Level ${P} · ${sp.ships.length} ship${sp.ships.length === 1 ? '' : 's'}` : 'Not yet built'}</div></div><button class="btn sm" data-act="openStars" id="starBtn">Star Map ⟶</button></div>
    <div class="prodgrid" style="grid-template-columns:repeat(3,1fr)"><div><span class="metal">◈</span><b>${fmt(sp.metal)}</b><small>starmetal</small></div><div>✦<b>${sp.known.length}/${SYSTEMS.length}</b><small>systems charted</small></div><div>⚔<b>${fmt(spacePower())}</b><small>fleet power</small></div></div></div>
    <div class="card row capcard"><div class="capimg" id="capImg" data-keep>✦</div><div class="grow"><div class="h">${G.captain ? G.captain.name : 'Your Captain'}</div><div class="mute small">${G.captain ? 'Look, wardrobe, poses and scene outfits' : 'Create the captain who commands your fleet'}</div></div><button class="btn sm" data-act="wardrobe">${G.captain ? 'Wardrobe' : 'Create'}</button></div>`;
  if (!P && typeof bldOpen === 'function' && !bldOpen('spaceport')) {
    return h + `<div class="card"><div class="h">The stars are out of reach</div><div class="mute small mt">Flying beyond the Veil needs the charts and instruments of <b>the Age of Discovery</b>. The Astral Spaceport opens at <b>City Level ${SPACEPORT_AT}</b> (${CN()} is at ${G.b.keep}).</div><div class="mt" style="height:6px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden"><div style="height:100%;width:${Math.round(100 * G.b.keep / SPACEPORT_AT)}%;background:#9ad0ff"></div></div></div>`;
  }
  if (!P) {
    const c = bCost('spaceport', 0), can = !!freeBuilder() && !isBuilding('spaceport') && afford(c);
    h += `<div class="card"><div class="h">Reach for the stars</div><div class="mute small mt">Build the Astral Spaceport to launch starships. Higher Spaceport levels unlock bigger hulls and better modules.</div><div class="row sp mt">${costHTML(c)}<button class="btn sm" data-act="build" data-id="spaceport" ${can ? '' : 'disabled'}>Build Spaceport</button></div></div>`;
  }
  h += `<div class="sect">Shipyard</div>`;
  h += q ? `<div class="card"><img class="hullimg building" src="ships/${q.id}.svg" alt=""><div class="row sp"><span class="h">${HULLS[q.id].name}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q)}${helpBtn('ship')}</div>` : `<div class="card idle">${P ? 'The slipways stand empty.' : 'No shipyard yet.'}</div>`;
  if (sp.ships.length) {
    h += `<div class="sect">Your Fleet</div>`;
    for (const s of sp.ships) {
      const st = shipStats(s), hd = HULLS[s.hull], full = s.fit.filter(Boolean).length;
      h += `<div class="card ship"><div class="row"><img class="shipthumb" src="ships/${s.hull}.svg" alt="" data-act="fit" data-id="${s.id}" title="Open fitting"><div class="grow"><div class="row sp"><span class="h">${s.name}</span><span class="lvl">${hd.name}</span></div>
        <div class="mute small">${statusText(s)}${s.auto ? ' · <span style="color:#8fd6a4">auto-mining</span>' : ''}</div></div></div>
        ${st.cargo > 0 && s.cargo > 0 ? `<div class="row mt small"><span class="mute">Hold</span><div class="prog grow"><i style="width:${s.cargo / st.cargo * 100}%"></i></div><span class="mono">${fmt(s.cargo)}/${fmt(st.cargo)}</span></div>` : ''}
        <div class="row sp mt"><span class="mute small">Modules ${full}/${s.fit.length}</span><span class="row" style="gap:6px"><button class="btn ghost sm" data-act="fit" data-id="${s.id}">⚙ Fit</button><button class="btn ghost sm" data-act="shipLocate" data-id="${s.id}">⌖</button>${s.at !== 'aurel' && s.status !== 'travel' ? `<button class="btn ghost sm" data-act="shipHome" data-id="${s.id}">↩ Home</button>` : ''}</span></div></div>`;
    }
  }
  for (const [line, title] of [['war', 'Warships'], ['log', 'Logistics']]) {
    const ids = HIDS.filter(i => HULLS[i].line === line), open = UI.cOpen && UI.cOpen['hull_' + line];
    const shown = ids.filter((id, i) => P >= HULLS[id].port || i === ids.findIndex(x => P < HULLS[x].port));   // open hulls, plus the next to unlock
    const ready = shown.filter(id => P >= HULLS[id].port && !q && affordX(HULLS[id].cost)).length;
    h += `<details class="cgrp" data-fold="hull_${line}" ${open ? 'open' : ''} style="--cc:#9ac8ff"><summary><span class="cgname">Hulls · ${title}</span><span class="dim small">${shown.filter(id => P >= HULLS[id].port).length} / ${ids.length}</span>${ready ? `<span class="abadge grn" title="Ready to build">${ready}</span>` : ''}</summary>`;
    for (const id of shown) {
      const hd = HULLS[id], lock = P < hd.port, st = shipStats({ hull: id, fit: [] }), can = !lock && !q && affordX(hd.cost);
      h += `<div class="card hull ${lock ? 'locked' : ''}" title="${hd.desc}"><div class="row" style="gap:10px"><img class="hullimg sm" src="ships/${id}.svg" alt="${hd.name}" loading="lazy"><div class="grow"><div class="row sp"><span class="h">${hd.name}</span><span class="lvl">T${hd.tier}</span></div>
        <div class="slots">${SLOT.map((k, i) => hd.sl[i] ? `<span title="${k}">${SLOT_ICON[k]}×${hd.sl[i]}</span>` : '').join('')}</div></div></div>
        <div class="statgrid sm">${['hull', 'shield', 'speed', 'cargo', 'fire', 'jump'].map(k => statPill(k, st[k])).join('')}</div>
        ${lock ? `<div class="warn">🔒 Spaceport Lv ${hd.port}</div>` : `<div class="row sp mt">${costX(hd.cost)}<span class="time">⧗ ${fmtT(hullTime(id))}</span><button class="btn sm" data-act="buildShip" data-id="${id}" ${can ? '' : 'disabled'}>Build</button></div>`}</div>`;
    }
    h += '</details>';
  }
  return h;
}

/* ---------- fitting modal ---------- */
function openFit(id) { UI.fit = { id: +id, slot: 0, mk: 1 }; renderFit(); }
// ship artwork: ships/<hull>.svg (drawn by ships/draw_ships.py); a simple silhouette stands in if a file is missing
function shipArt(s, F) {
  const H = HULLS[s.hull], slots = slotList(s.hull), n = slots.length, war = H.line === 'war', w = 30 + H.size * 9;
  const sil = `<svg viewBox="0 0 160 90" class="shipsil"><defs><linearGradient id="ssg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8e0cc"/><stop offset="1" stop-color="#8a8070"/></linearGradient></defs>
    <path d="M${80 - w} 45 L${80 - w * .55} ${45 - w * .22} L${80 + w * .7} ${45 - w * .2} L${80 + w} ${45 - w * .1} L${80 + w} ${45 + w * .1} L${80 + w * .7} ${45 + w * .2} L${80 - w * .55} ${45 + w * .22}Z" fill="url(#ssg)" stroke="#c9a24a" stroke-width=".8"/>
    <rect x="${80 - w * .2}" y="${45 - w * .32}" width="${w * .35}" height="${w * .14}" rx="2" fill="${war ? '#1c2440' : '#8a5a2a'}"/><circle cx="${80 - w * .7}" cy="45" r="2.2" fill="#9ad8ff"/>
    ${[-1, 0, 1].map(k => `<circle cx="${80 + w + 2}" cy="${45 + k * w * .08}" r="${2 + H.size * .3}" fill="#ff9a3d"/><circle cx="${80 + w + 4}" cy="${45 + k * w * .08}" r="${4 + H.size * .5}" fill="#ff9a3d" opacity=".25"/>`).join('')}</svg>`;
  const spots = slots.map((k, i) => { const x = 12 + (i + .5) / n * 58, y = i % 2 ? 68 : 32, f = s.fit[i]; return `<button class="shotspot ${F && i === F.slot ? 'on' : ''} ${f ? 'full' : ''}" style="left:${x}%;top:${y}%" data-act="fslot" data-id="${i}" title="${k}${f ? ': ' + MODULES[f.m].name : ' (empty)'}">${SLOT_ICON[k]}</button>`; }).join('');
  return `<div class="shipart"><img alt="${H.name}" src="ships/${s.hull}.svg" onerror="this.parentElement.classList.add('noart');this.remove()">${sil}<div class="shiplabel">${H.name} · Tier ${H.tier}<small>${H.desc}</small></div>${spots}</div>`;
}
function renderFit() {
  const F = UI.fit, s = shipById(F.id); if (!s) return closeModal();
  const slots = slotList(s.hull), canFit = s.status === 'docked' && s.at === 'aurel', cur = shipStats(s), slot = slots[F.slot];
  const statRow = (st, prev) => ['hull', 'shield', 'speed', 'cargo', 'fire', 'jump', 'mine'].map(k => {
    const v = st[k], p = prev ? prev[k] : v, d = v - p, f = k === 'jump' || k === 'mine' ? x => x.toFixed(k === 'mine' ? 2 : 1) : fmt;
    return `<div class="fs"><span class="mute">${STAT_NAME[k]}</span><b>${f(v)}${d ? ` <span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${f(d)}</span>` : ''}</b></div>`;
  }).join('');
  const mods = Object.entries(MODULES).filter(([, m]) => m.slot === slot);
  const fx = m => Object.entries(m.fx).map(([k, v]) => `${v > 0 ? '+' : ''}${Math.round(v * F.mk * 100)}% ${STAT_NAME[k]}`).join(' · ');
  openModal(`<div class="row sp"><div><div class="h big" style="font-size:22px">${s.name}</div><div class="mute">${HULLS[s.hull].name} · ${statusText(s)}</div></div><button class="btn ghost sm" data-act="close">✕</button></div>
    ${shipArt(s, F)}
    ${canFit ? '' : '<div class="warnbox mt">Refitting is only possible while docked at Aurel. Bring this ship home first.</div>'}
    <div class="fitwrap"><div><div class="sect">Slots</div><div class="fitslots">${slots.map((k, i) => { const f = s.fit[i]; return `<button class="fslot ${i === F.slot ? 'on' : ''} ${f ? 'full' : ''}" data-act="fslot" data-id="${i}"><span class="si">${SLOT_ICON[k]}</span><span class="grow"><b>${f ? MODULES[f.m].name : 'Empty'}</b><small>${f ? MK_NAME[f.mk] : k}</small></span></button>`; }).join('')}</div>
      <div class="sect">Ship Stats</div><div class="fitstats">${statRow(cur)}</div></div>
      <div><div class="sect">${slot[0].toUpperCase() + slot.slice(1)} Modules</div>
      <div class="row" style="gap:6px;margin-bottom:8px">${[1, 2, 3].map(mk => `<button class="btn sm ${F.mk === mk ? '' : 'ghost'}" data-act="fmk" data-id="${mk}" ${G.b.spaceport < MK_PORT[mk] ? 'disabled title="Requires Spaceport Lv ' + MK_PORT[mk] + '"' : ''}>${MK_NAME[mk]}</button>`).join('')}</div>
      ${mods.map(([mid, m]) => { const nf = s.fit.slice(); nf[F.slot] = { m: mid, mk: F.mk }; const pv = shipStats(s, nf), c = modCost(F.mk), ok = canFit && G.b.spaceport >= MK_PORT[F.mk] && affordX(c);
        return `<div class="card mod"><div class="row sp"><span class="h">${m.name} <span class="mute small">${MK_NAME[F.mk]}</span></span></div><div class="mute small">${m.desc}</div><div class="small mt" style="color:#8fd6a4">${fx(m)}</div>
        <div class="fitstats mini">${statRow(pv, cur)}</div><div class="row sp mt">${costX(c)}<button class="btn sm grn" data-act="install" data-id="${mid}" ${ok ? '' : 'disabled'}>Install</button></div></div>`; }).join('')}
      ${s.fit[F.slot] ? `<button class="btn ghost sm" data-act="uninstall" ${canFit ? '' : 'disabled'}>Remove module (no refund)</button>` : ''}
      <div class="row mt"><button class="btn ghost sm" data-act="renameShip">✎ Rename ship</button></div></div></div>`);
  $('#modalCard').classList.add('wide');
}

/* ---------- console ---------- */
const SPACE_DEV = {
  captain() { if (!window.Avatar) return 'Wardrobe still loading.'; Avatar.open(); return 'Wardrobe opened.'; },
  metal([n]) { G.space.metal += +n || 1000; return `Starmetal: ${fmt(G.space.metal)}`; },
  ship([id, n]) { if (!HULLS[id]) throw Error('ship <' + HIDS.join('|') + '> [count]'); for (let i = 0; i < (+n || 1); i++) launchShip(id); return `${+n || 1} × ${HULLS[id].name} launched.`; },
  port([n]) { G.b.spaceport = clamp(+n || 1, 0, 25); return `Spaceport level ${G.b.spaceport}`; },
  chart() { G.space.known = SYSTEMS.map(s => s.id); return 'Every system charted.'; },
  stars() { if (window.Starmap) { Starmap.enter(); return 'Opening the star map…'; } throw Error('Star map not loaded'); },
  arrive() { let n = 0; for (const s of G.space.ships) if (s.status === 'travel') { s.trip.end = G.t; s.trip.start = G.t - s.trip.legs.reduce((a, l) => a + l.d, 0) * s.trip.scale; n++; } return `${n} ship(s) arriving.`; },
};
