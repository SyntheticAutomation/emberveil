/* Emberveil — new building types that open as the city grows.
   Twelve buildings unlock between City Level 5 and 88. Each is a normal building (levels, Keep cap, milestones,
   specializations, the planner and the 3D city all treat it like the original twelve) with a steady bonus per level
   that flows through the same city modifiers as milestones and specializations. Until its City Level it cannot be
   built; the next two to open are shown as locked cards so the player always sees what is coming. */

// id: [name, icon, unlock City Level, class, description, base cost, build time, per-level bonus, footprint, 3D model]
const DISTRICTS = {
  market:      { name: 'Grand Market', icon: '⚖', at: 5, cls: 'economy', desc: 'Stalls, scales and moneychangers. Raises gold production.', base: { wood: 260, stone: 120 }, t: 12, per: { prod_gold: .005 }, foot: [3, 3], model: 'market' },
  stables:     { name: 'Royal Stables', icon: '♞', at: 12, cls: 'military', desc: 'Breeds and trains warhorses. Stronger cavalry and faster marches.', base: { food: 300, wood: 260 }, t: 14, per: { rider_atk: .004, rider_def: .004, march: .002 }, foot: [4, 3], model: 'stables' },
  range:       { name: 'Archery Range', icon: '➶', at: 16, cls: 'military', desc: 'Butts, targets and drill masters. Stronger archers.', base: { wood: 320, food: 200 }, t: 14, per: { archer_atk: .004, archer_def: .004 }, foot: [4, 3], model: 'range' },
  guild:       { name: "Masons' Guild", icon: '⚒', at: 20, cls: 'civic', desc: 'Master builders and their apprentices. Faster and cheaper construction.', base: { stone: 380, wood: 200 }, t: 16, per: { bspeed: .004, bcost: .0015 }, foot: [3, 3], model: 'guild' },
  tavern:      { name: "Veterans' Tavern", icon: '⚱', at: 24, cls: 'military', desc: 'Old soldiers trade stories with young captains. Commanders gain more experience.', base: { food: 360, wood: 300, gold: 60 }, t: 15, per: { cmdxp: .005 }, foot: [3, 3], model: 'tavern' },
  workshop:    { name: 'Siege Workshop', icon: '⚙', at: 30, cls: 'military', desc: 'Engineers, winches and seasoned timber. Stronger siege engines.', base: { wood: 520, stone: 300 }, t: 18, per: { siege_atk: .005, siege_def: .004 }, foot: [4, 3], model: 'workshop' },
  temple:      { name: 'Temple of the Ember', icon: '♨', at: 36, cls: 'civic', desc: 'The eternal flame of the Reach. Hardier troops and steadier walls.', base: { stone: 640, gold: 120 }, t: 20, per: { hp: .003, def: .001 }, foot: [3, 3], model: 'temple' },
  observatory: { name: 'Star Observatory', icon: '✧', at: 45, cls: 'science', desc: 'Lenses ground in Starglass. Faster research.', base: { stone: 700, gold: 200 }, t: 22, per: { rspeed: .005 }, foot: [3, 3], model: 'observatory' },
  caravan:     { name: 'Caravanserai', icon: '⛺', at: 52, cls: 'economy', desc: 'A walled inn for merchants and their beasts. Armies carry and gather more.', base: { wood: 800, food: 600 }, t: 22, per: { load: .006, gather: .004 }, foot: [4, 4], model: 'caravan' },
  foundry:     { name: 'Ember Foundry', icon: '⚔', at: 62, cls: 'military', desc: 'Blades quenched in ember-oil. Stronger troops, trained faster.', base: { stone: 900, gold: 300 }, t: 24, per: { atk: .003, tspeed: .003 }, foot: [3, 3], model: 'foundry' },
  gardens:     { name: 'Hanging Gardens', icon: '❀', at: 75, cls: 'economy', desc: 'Terraces of fruit and herbs above the streets. Raises all production.', base: { stone: 1100, food: 900, gold: 300 }, t: 26, per: { prod: .003 }, foot: [3, 3], model: 'gardens' },
  colossus:    { name: 'The Colossus', icon: '♛', at: 88, cls: 'civic', desc: 'A bronze sovereign over the harbour. Every soldier stands taller beneath it.', base: { stone: 1600, gold: 600 }, t: 30, per: { atk: .002, def: .002, prod: .002 }, foot: [3, 3], model: 'colossus' },
};
const DIST_IDS = Object.keys(DISTRICTS);

// the catalogue entries the City tab reads: look by Age, purpose, milestones (10 / 40 / 70) and two specializations
const DIST_CAT = {
  market: { role: 'Trade and markets', look: ['Market stalls', 'Covered market', 'Merchant exchange', 'Grand bazaar', 'Ember exchange'], purpose: 'Where ' + CN() + ' buys and sells. Each level adds 0.5% gold production.', supports: ['Gold production', 'Commerce identity'],
    ms: [[10, 'Weighmasters', 'Honest scales draw honest trade.', { prod_gold: .02 }], [40, 'Letters of credit', 'Gold that travels on paper.', { prod_gold: .03 }], [70, 'Bourse of the Reach', 'Every coin in the Reach passes through here once.', { prod_gold: .04 }]],
    spec: [{ id: 'bazaar', name: 'Grand Bazaar', tag: 'commerce', desc: 'Everything has a price.', mods: { prod_gold: .1 }, cons: 'No military benefit.' }, { id: 'grainex', name: 'Grain Exchange', tag: 'agri', desc: 'Harvests sold forward.', mods: { prod_food: .08, prod_gold: .03 }, cons: 'Less gold than the Bazaar.' }] },
  stables: { role: 'Horses and riders', look: ['Paddock', 'Stone stables', 'Royal stud', 'Cavalry school', 'Ember-mane stud'], purpose: 'Warhorses for your riders. Each level adds 0.4% cavalry attack and defense and 0.2% march speed.', supports: ['Cavalry', 'March speed'],
    ms: [[10, 'Remounts', 'A fresh horse for every rider.', { rider_def: .02 }], [40, 'Destrier lines', 'Bred for the charge.', { rider_atk: .03 }], [70, 'Ember-mane stud', 'Horses that do not tire.', { march: .04, rider_atk: .02 }]],
    spec: [{ id: 'lancers', name: 'Lancer School', tag: 'military', desc: 'Heavy horse, heavier blows.', mods: { rider_atk: .08 }, cons: 'Marches no faster.' }, { id: 'couriers', name: 'Courier Relays', tag: 'explore', desc: 'Fresh horses every ten miles.', mods: { march: .08 }, cons: 'Lighter cavalry (−2% cavalry defense).', neg: { rider_def: -.02 } }] },
  range: { role: 'Archery and drill', look: ['Straw butts', 'Shooting lanes', 'Archery yards', 'Longbow school', 'Starglass range'], purpose: 'Drill for your archers. Each level adds 0.4% archer attack and defense.', supports: ['Archers'],
    ms: [[10, 'Fletchers', 'Straight shafts, true flight.', { archer_atk: .02 }], [40, 'Pavise wall', 'Archers who can stand their ground.', { archer_def: .03 }], [70, 'Masters of the bow', 'Three arrows in the air at once.', { archer_atk: .04 }]],
    spec: [{ id: 'longbow', name: 'Longbow Corps', tag: 'military', desc: 'Range and power.', mods: { archer_atk: .08 }, cons: 'No defensive gain.' }, { id: 'pavise', name: 'Pavise Companies', tag: 'military', desc: 'Shields before shooting.', mods: { archer_def: .08 }, cons: 'No attack gain.' }] },
  guild: { role: 'Builders and engineers', look: ['Builders\' yard', 'Guild hall', 'Masons\' lodge', 'College of works', 'Ember architects'], purpose: 'The guild of master builders. Each level adds 0.4% construction speed and lowers building costs by 0.15%.', supports: ['Construction speed', 'Building costs'],
    ms: [[10, 'Apprentices', 'More hands on every site.', { bspeed: .02 }], [40, 'Standard measures', 'Every stone cut to the same rule.', { bcost: .02 }], [70, 'Grand architects', 'They see the finished city before the first stone.', { bspeed: .04 }]],
    spec: [{ id: 'masters', name: 'Master Builders', tag: 'infra', desc: 'Speed above all.', mods: { bspeed: .1 }, cons: 'No savings on cost.' }, { id: 'thrift', name: 'Thrift Guild', tag: 'infra', desc: 'Nothing wasted.', mods: { bcost: .05 }, cons: 'Builders work no faster.' }] },
  tavern: { role: 'Veterans and captains', look: ['Alehouse', 'Soldiers\' inn', 'Veterans\' hall', 'Hall of captains', 'Ember mess'], purpose: 'Where old soldiers teach young captains. Each level adds 0.5% commander experience.', supports: ['Commander XP'],
    ms: [[10, 'War stories', 'Every scar has a lesson.', { cmdxp: .03 }], [40, 'Captains\' table', 'Commanders share what worked.', { cmdxp: .04 }], [70, 'Hall of legends', 'The names on the wall inspire the living.', { cmdxp: .05, hp: .01 }]],
    spec: [{ id: 'mentors', name: 'Mentors\' Hall', tag: 'military', desc: 'Veterans teach full-time.', mods: { cmdxp: .12 }, cons: 'No other benefit.' }, { id: 'recruiters', name: 'Recruiting Sergeants', tag: 'military', desc: 'Ale for anyone who signs.', mods: { tspeed: .06 }, cons: 'Less commander experience than the Mentors.' }] },
  workshop: { role: 'Siege engines', look: ['Carpenters\' yard', 'Engine shed', 'Siege works', 'Arsenal', 'Ember arsenal'], purpose: 'Engineers for your siege train. Each level adds 0.5% siege attack and 0.4% siege defense.', supports: ['Siege engines'],
    ms: [[10, 'Seasoned timber', 'Engines that do not warp.', { siege_def: .02 }], [40, 'Counterweights', 'Heavier stones, further.', { siege_atk: .03 }], [70, 'Ember-fire pots', 'Walls burn now, too.', { siege_atk: .04 }]],
    spec: [{ id: 'trebuchets', name: 'Trebuchet Works', tag: 'military', desc: 'The biggest engines in the Reach.', mods: { siege_atk: .1 }, cons: 'No defensive gain.' }, { id: 'sappers', name: 'Sappers\' Lodge', tag: 'infra', desc: 'Engineers who also build.', mods: { siege_atk: .04, bspeed: .03 }, cons: 'Weaker engines than the Works.' }] },
  temple: { role: 'Faith and endurance', look: ['Fire shrine', 'Stone temple', 'Ember sanctum', 'Great temple', 'Eternal flame'], purpose: 'Keeps the eternal flame of the Reach. Each level adds 0.3% troop health and 0.1% defense.', supports: ['Troop health', 'Defense'],
    ms: [[10, 'Blessed bandages', 'Wounds close cleaner.', { hp: .02 }], [40, 'Vigil of the flame', 'No one sleeps on the wall alone.', { def: .02 }], [70, 'The eternal flame', 'It has never gone out.', { hp: .03, def: .01 }]],
    spec: [{ id: 'healers', name: 'Order of Healers', tag: 'military', desc: 'Priests on every battlefield.', mods: { hp: .08 }, cons: 'No defensive gain.' }, { id: 'wardens', name: 'Flame Wardens', tag: 'military', desc: 'Priests on every wall.', mods: { def: .05 }, cons: 'Less health than the Healers.' }] },
  observatory: { role: 'Astronomy', look: ['Star tower', 'Observatory', 'Starglass dome', 'Astral college', 'Orrery of the Reach'], purpose: 'Lenses ground in Starglass. Each level adds 0.5% research speed.', supports: ['Research speed', 'Science identity'],
    ms: [[10, 'Star charts', 'The sky, written down.', { rspeed: .02 }], [40, 'Great lens', 'Further than anyone has looked.', { rspeed: .03 }], [70, 'Orrery', 'The heavens in brass.', { rspeed: .05 }]],
    spec: [{ id: 'astronomers', name: 'Astronomers\' College', tag: 'science', desc: 'Pure research.', mods: { rspeed: .1 }, cons: 'No other benefit.' }, { id: 'navigators', name: 'Navigators\' School', tag: 'explore', desc: 'Stars for the road.', mods: { rspeed: .04, march: .04 }, cons: 'Slower research than the College.' }] },
  caravan: { role: 'Caravans and supply', look: ['Waystation', 'Caravan inn', 'Caravanserai', 'Great caravanserai', 'Ember caravanserai'], purpose: 'Merchants and their beasts. Each level adds 0.6% carry load and 0.4% gathering speed.', supports: ['Carry load', 'Gathering', 'Spoils from camps'],
    ms: [[10, 'Pack mules', 'Another sack on every back.', { load: .03 }], [40, 'Caravan masters', 'They know every road.', { gather: .03 }], [70, 'Silk road', 'From one end of the Reach to the other.', { load: .04, gather: .03 }]],
    spec: [{ id: 'haulers', name: 'Haulers\' Company', tag: 'commerce', desc: 'Bigger loads.', mods: { load: .12 }, cons: 'Gathers no faster.' }, { id: 'foragers', name: 'Foragers\' Lodge', tag: 'agri', desc: 'Faster gathering.', mods: { gather: .1 }, cons: 'Carries no more.' }] },
  foundry: { role: 'Arms and armour', look: ['Smithy', 'Forge hall', 'Ember foundry', 'Great foundry', 'Starsteel works'], purpose: 'Blades quenched in ember-oil. Each level adds 0.3% troop attack and 0.3% training speed.', supports: ['Attack', 'Training speed'],
    ms: [[10, 'Tempered steel', 'Edges that hold.', { atk: .02 }], [40, 'Mass production', 'A thousand spearheads a day.', { tspeed: .04 }], [70, 'Starsteel', 'Metal that remembers the stars.', { atk: .04 }]],
    spec: [{ id: 'blades', name: 'Bladesmiths', tag: 'military', desc: 'Quality over quantity.', mods: { atk: .06 }, cons: 'Training no faster.' }, { id: 'armoury', name: 'Royal Armoury', tag: 'industry', desc: 'Quantity over quality.', mods: { tspeed: .08 }, cons: 'Weaker blades than the Bladesmiths.' }] },
  gardens: { role: 'Abundance', look: ['Herb gardens', 'Terraced gardens', 'Hanging gardens', 'Sky gardens', 'Ember gardens'], purpose: 'Terraces of fruit and herbs. Each level adds 0.3% to all production.', supports: ['All production'],
    ms: [[10, 'Irrigated terraces', 'Water lifted by wheel and screw.', { prod_food: .03 }], [40, 'Rare herbs', 'Medicine and spice.', { prod_gold: .03 }], [70, 'Sky gardens', 'The city feeds itself from the air.', { prod: .03 }]],
    spec: [{ id: 'orchards', name: 'Royal Orchards', tag: 'agri', desc: 'Food for the city.', mods: { prod_food: .12 }, cons: 'Only grain benefits.' }, { id: 'pleasure', name: 'Pleasure Gardens', tag: 'commerce', desc: 'Nobles pay to walk here.', mods: { prod_gold: .08 }, cons: 'Only gold benefits.' }] },
  colossus: { role: 'Monument', look: ['Plinth', 'Bronze statue', 'The Colossus', 'Gilded Colossus', 'Ember Colossus'], purpose: 'A bronze sovereign over the city. Each level adds 0.2% attack, defense and all production.', supports: ['Attack', 'Defense', 'All production'],
    ms: [[10, 'Gilded crown', 'Seen from every road.', { def: .01 }], [40, 'Beacon in its hand', 'Ships steer by it.', { prod: .02 }], [70, 'Wonder of the Reach', 'Pilgrims come from every realm.', { atk: .02, def: .02 }]],
    spec: [{ id: 'warlike', name: 'The Conqueror', tag: 'military', desc: 'Sword raised.', mods: { atk: .05 }, cons: 'No economic benefit.' }, { id: 'patron', name: 'The Patron', tag: 'commerce', desc: 'Hand open.', mods: { prod: .04 }, cons: 'No military benefit.' }] },
};

/* ---------- registering them as buildings ---------- */
for (const id of DIST_IDS) {
  const D = DISTRICTS[id];
  BUILDINGS[id] = { name: D.name, icon: D.icon, desc: D.desc, base: D.base, t: D.t, district: true, at: D.at };
  if (!BIDS.includes(id)) BIDS.push(id);
  CITY_FOOT[id] = D.foot;
  BCAT[id] = { cls: D.cls, ...DIST_CAT[id] };
}
// in-game Ages list what they open: name each new building in the Age it unlocks in
for (const id of DIST_IDS) { const D = DISTRICTS[id], A = ageOf(D.at); if (A && !A.opens.some(o => o.includes(D.name))) A.opens.push(`New building: ${D.name} (City Level ${D.at})`); }

// space flight needs the instruments of the Age of Discovery: the Astral Spaceport opens at City Level 41
const SPACEPORT_AT = 41;
const bldOpensAt = id => id === 'spaceport' ? SPACEPORT_AT : DISTRICTS[id] ? DISTRICTS[id].at : 1;
const bldOpenAt = (id, keep) => id === 'spaceport' ? keep >= SPACEPORT_AT : !DISTRICTS[id] || keep >= DISTRICTS[id].at;
const bldOpen = id => bldOpenAt(id, G.b.keep);
// the next locked buildings, soonest first
const nextDistricts = (n = 2) => DIST_IDS.filter(id => !bldOpen(id)).sort((a, b) => DISTRICTS[a].at - DISTRICTS[b].at).slice(0, n);

function ensureDistricts() {
  for (const id of DIST_IDS) G.b[id] ??= 0;
  G.dist ||= { seen: {} };
  // a save that is already past some unlock levels gets them quietly; only new unlocks announce themselves
  if (!G.dist.init) { G.dist.init = 1; for (const id of DIST_IDS) if (bldOpen(id)) G.dist.seen[id] = 1; }
  placeDistricts();
}
// each open building gets a lot in the city (an empty plot with scaffolding until its first level)
function placeDistricts() {
  if (!G.city || !G.city.items || typeof citySpotFor !== 'function') return;
  for (const id of DIST_IDS) {
    if (!bldOpen(id) || G.city.items.some(i => i.kind === 'bld' && i.id === id)) continue;
    const it = { kind: 'bld', id, x: 0, y: 0, rot: 0, uid: G.city.uid++ }, s = citySpotFor(it, 12, 12);
    if (s) { it.x = s.x; it.y = s.y; G.city.items.push(it); }
  }
}
function checkUnlocks() {
  const fresh = DIST_IDS.filter(id => bldOpen(id) && !G.dist.seen[id]); if (!fresh.length) return;
  for (const id of fresh) { G.dist.seen[id] = 1; if (typeof annal === 'function') annal(`City Level ${G.b.keep} opens a new building: the ${BUILDINGS[id].name}.`, '#f2c14e'); }
  notify(`New building unlocked: ${fresh.map(id => BUILDINGS[id].icon + ' ' + BUILDINGS[id].name).join(', ')}. Find it in the City tab.`, 'good');
  placeDistricts();
}
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); ensureDistricts(); }; }
{ let acc = 0; const _s = step; step = function (dt) { _s(dt); if (!G || !G.dist) return; acc += dt; if (acc >= 1) { acc = 0; checkUnlocks(); if (DIST_IDS.some(id => bldOpen(id) && !G.city.items.some(i => i.kind === 'bld' && i.id === id))) placeDistricts(); } }; }

/* ---------- effects: a steady bonus per level, alongside the milestones and specializations ---------- */
function districtMods() { const m = {}; for (const id of DIST_IDS) { const L = G.b[id] || 0; if (L) for (const k in DISTRICTS[id].per) m[k] = (m[k] || 0) + DISTRICTS[id].per[k] * L; } return m; }
{ const _cm = cityMods; cityMods = function () { const base = _cm(); if (!G || !G.b) return base; const d = districtMods(), m = { ...base }; for (const k in d) m[k] = (m[k] || 0) + d[k]; return m; }; }
const DIST_KEY = { prod_gold: 'Gold production', rider_atk: 'Cavalry attack', rider_def: 'Cavalry defense', march: 'March speed', archer_atk: 'Archer attack', archer_def: 'Archer defense', bspeed: 'Construction speed', bcost: 'Building costs', cmdxp: 'Commander XP', siege_atk: 'Siege attack', siege_def: 'Siege defense', hp: 'Troop health', def: 'Defense', rspeed: 'Research speed', load: 'Carry load', gather: 'Gathering speed', atk: 'Attack', tspeed: 'Training speed', prod: 'All production' };
{ const _ef = effectsOf; effectsOf = function (id, L) { if (!DISTRICTS[id]) return _ef(id, L); return Object.entries(DISTRICTS[id].per).map(([k, v]) => ({ k: DIST_KEY[k] || k, v: v * L, f: x => (k === 'bcost' ? '−' : '+') + (x * 100).toFixed(1) + '%' })); }; }

/* ---------- locked until their City Level ---------- */
{ const _sb = startBuild; startBuild = function (id) { if (!bldOpen(id)) return `The ${BUILDINGS[id].name} opens at City Level ${bldOpensAt(id)}.`; return _sb(id); }; }
{ const _bc = bCard; bCard = function (id) {
  if (bldOpen(id)) return _bc(id);
  if (id === 'spaceport') return `<div class="card bcard dlocked" data-dlock="${id}"><div class="row"><div class="bicon">${BUILDINGS[id].icon}</div><div class="grow"><div class="row sp"><span class="h">${BUILDINGS[id].name}</span><span class="lvl">🔒 City Level ${SPACEPORT_AT}</span></div><div class="mute small">Space flight needs the Age of Discovery.</div></div></div></div>`;
  if (!nextDistricts().includes(id)) return '';   // only the next two to open are shown; the rest stay a surprise in the Roadmap
  const D = DISTRICTS[id];
  return `<div class="card bcard dlocked" data-dlock="${id}"><div class="row"><div class="bicon">${D.icon}</div><div class="grow"><div class="row sp"><span class="h">${D.name}</span><span class="lvl">🔒 City Level ${D.at}</span></div>
    <div class="mute small">${D.desc}</div><div class="dim small">Opens in ${D.at - G.b.keep} more City Level${D.at - G.b.keep === 1 ? '' : 's'}.</div></div></div></div>`; }; }
