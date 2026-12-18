/* =====================================================================
   EMBERVEIL — the wide realm
   Every faction holds several cities, and each city is its own rival:
   its own name, ruler, nation of origin, army, treasury and diplomacy.
   A faction's cities stand together in their own country, well apart from
   one another; cities of one faction start as allies.
   Older saves: game.js scaleWorld moves the map out when loaded; here the
   cities, their provinces and the camps and deposits that are missing join.
   ===================================================================== */
// the two factions that had no rival realm yet, and the Reach's own rival houses
Object.assign(CIV, {
  star: { culture: 'Frontier', gov: 'Frontier Charter', title: 'Navigator', house: 'Hoshikawa', fav: 'archer',
    ethos: 'Past the last map is the next one.', law: 'The charter captains elect a Navigator from among themselves.',
    pers: { aggr: .45, ambition: .75, caution: .45, greed: .55, honor: .5, trade: .7 },
    given: ['Akiko', 'Juma', 'Inti', 'Ravi', 'Haruto', 'Zawadi', 'Killa', 'Anjali', 'Daichi', 'Imani', 'Sumaq', 'Vikram'] },
  wander: { culture: 'Wanderer', gov: 'Free Caravan', title: 'Pathfinder', house: 'Viator', fav: 'rider',
    ethos: 'The road is the only home that never burns.', law: 'Whoever brings the caravan home richest leads it next.',
    pers: { aggr: .35, ambition: .5, caution: .5, greed: .65, honor: .6, trade: .85 },
    given: ['Lucan', 'Adebola', 'Aino', 'Valeria', 'Femi', 'Ilmari', 'Tullia', 'Kayin', 'Lempi', 'Severin', 'Folake', 'Otso'] },
  reach: { culture: 'Reachfolk', gov: 'Ember Houses', title: 'Lord', house: 'Hollowmere', fav: 'spear',
    ethos: 'The ember is kept, whatever the cost.', law: 'The eldest of the house holds the hall, if the house holds them.',
    pers: { aggr: .5, ambition: .6, caution: .55, greed: .5, honor: .6, trade: .5 },
    given: ['Eadwig', 'Hild', 'Osric', 'Sigrun', 'Wulfric', 'Aelfwyn', 'Torstein', 'Godgifu', 'Leofric', 'Ragnhild', 'Brand', 'Edith'] },
});
Object.assign(CIV_SPEC, { star: ['science', 'Observatories and shipyards'], wander: ['commerce', 'Caravanserais'], reach: ['industry', 'Ember forges'] });
const FAC_NAME = { vharr: 'Vharr Dominion', sylv: 'Sylvan Concord', dusk: 'Duskmere Covenant', iron: 'Ironhollow Holds', star: 'Star Frontier', wander: 'The Wanderers', reach: 'The Ashen Reach' };
// [id, faction, realm name, short, house, colour, trait, aggression, nation of origin]; the four old capitals are AI_DEFS
const AI_CITIES = [
  ['vharr2', 'vharr', 'Tengir Horde', 'Tengir', 'Tengir', '#e8743c', 'warlike', 1.1, 'ottoman'],
  ['vharr3', 'vharr', 'Saryk Khaganate', 'Saryk', 'Saryk', '#d6405a', 'cunning', 1.05, 'aztec'],
  ['sylv2', 'sylv', 'Cwm Arian League', 'Cwm Arian', 'Arian', '#4fbf8c', 'mercantile', .85, 'france'],
  ['sylv3', 'sylv', 'Loch Duinn Guilds', 'Loch Duinn', 'Duinn', '#2fa9a0', 'honorable', .8, 'mali'],
  ['dusk2', 'dusk', 'Asterion Seers', 'Asterion', 'Asterios', '#a66cf0', 'cunning', 1, 'persia'],
  ['dusk3', 'dusk', 'Shabgir Covenant', 'Shabgir', 'Shabgir', '#d78ce0', 'warlike', 1.05, 'ottoman'],
  ['iron2', 'iron', 'Grimhallr Holds', 'Grimhallr', 'Grimsson', '#6f94c4', 'honorable', .9, 'norse'],
  ['iron3', 'iron', 'Craigmuir Thanes', 'Craigmuir', 'Muir', '#9cb8d2', 'warlike', .95, 'england'],
  ['star1', 'star', 'Hoshikawa Frontier', 'Hoshikawa', 'Hoshikawa', '#5cc8f0', 'cunning', .95, 'kamakura'],
  ['star2', 'star', 'Nyota Charter', 'Nyota', 'Nyota', '#76e0d6', 'mercantile', .85, 'joseon'],
  ['star3', 'star', 'Inti Qucha', 'Inti Qucha', 'Qucha', '#f0c85c', 'honorable', .9, 'inca'],
  ['wander1', 'wander', 'Via Aurea Caravan', 'Via Aurea', 'Viator', '#d9a866', 'mercantile', .8, 'rome'],
  ['wander2', 'wander', 'Oyelade Fair', 'Oyelade', 'Oyelade', '#e0b84a', 'honorable', .85, 'mali'],
  ['wander3', 'wander', 'Kaukomaa Roamers', 'Kaukomaa', 'Kauko', '#c8a07a', 'cunning', .9, 'ethiopia'],
  ['reach2', 'reach', 'House Hollowmere', 'Hollowmere', 'Hollowmere', '#e6b25a', 'honorable', .9, 'england'],
  ['reach3', 'reach', 'House Wyrmstead', 'Wyrmstead', 'Wyrm', '#c98a4a', 'warlike', 1.05, 'france'],
  ['vharr4', 'vharr', 'Kharzan Riders', 'Kharzan', 'Kharzan', '#c0503a', 'warlike', 1.1, 'mongol'],
  ['sylv4', 'sylv', 'Glenmorrow Wardens', 'Glenmorrow', 'Morrow', '#5fd07a', 'honorable', .8, 'england'],
  ['dusk4', 'dusk', 'Mirashk Lanterns', 'Mirashk', 'Mirash', '#8c5ad8', 'cunning', 1, 'byzantium'],
  ['iron4', 'iron', 'Dvergstad Delvers', 'Dvergstad', 'Dverg', '#7fa6b8', 'honorable', .9, 'norse'],
  ['star4', 'star', 'Tavaka Charterhold', 'Tavaka', 'Tavaka', '#4fb0e0', 'mercantile', .9, 'joseon'],
  ['wander4', 'wander', 'Saffron Road Company', 'Saffron Road', 'Saffra', '#e0a050', 'mercantile', .8, 'persia'],
  ['reach4', 'reach', 'House Cinderfell', 'Cinderfell', 'Cinderfell', '#d4794a', 'cunning', 1, 'rome'],
];
const CAPITAL_NATION = { vharr: 'mongol', sylv: 'england', dusk: 'byzantium', iron: 'norse' };
const CITY_GAP = WORLD * .085;                    // no two cities closer than this, where the land allows
const FAC_SPREAD = [WORLD * .06, WORLD * .19];     // a faction's cities stand this far from its first city
const facOf = k => k && (k.fac || (AI_DEFS.some(d => d.id === k.id) ? k.id : null));
const facCities = fac => G.kingdoms.filter(k => k.id !== 'you' && facOf(k) === fac);
const nationOfCity = k => k && k.nation && typeof NATIONS !== 'undefined' ? NATIONS[k.nation] : null;

// a site for a city of this faction: near its first city if it has one, in open country of its own if not
function citySite(fac) {
  const kin = facCities(fac), apart = (x, y, d) => G.kingdoms.every(k => dist(x, y, k.x, k.y) > d);
  if (kin.length) {
    const c = kin[0];
    for (const gap of [CITY_GAP, CITY_GAP * .8, CITY_GAP * .6]) {
      const p = findLand((x, y) => apart(x, y, gap) && dist(x, y, c.x, c.y) > FAC_SPREAD[0], { cx: c.x, cy: c.y, rad: FAC_SPREAD[1], emin: .04, emax: .4, tries: 4000 });
      if (p) return p;
    }
  }
  for (const gap of [.25, .2, .15, .11, .075].map(f => f * WORLD)) { const p = findLand((x, y) => apart(x, y, gap), { emin: .04, emax: .4, tries: 4000 }); if (p) return p; }
  return null;
}
function addAICity(row) {
  const [id, fac, name, short, house, color, trait, aggr, nation] = row;
  if (kingdomById(id)) return null;
  const p = citySite(fac); if (!p) return null;
  const cap = facCities(fac)[0], c = CIV[fac], given = c.given[(id.length * 7 + name.length) % c.given.length];
  // a younger city: a little smaller than its faction's first city (or a fresh start in a new game)
  const lvl = cap ? Math.max(2, Math.round((cap.lvl || 2) * (.6 + Math.random() * .25))) : 2, f = cap ? .55 + Math.random() * .25 : 1;
  const tr = cap ? fullTroops(Object.fromEntries(TT.map(t => [t, Math.round((cap.troops[t] || 0) * f)]))) : fullTroops({ spear: 700, archer: 550, rider: 300, siege: 60 });
  const res = cap ? Object.fromEntries(RES.map(r => [r, Math.round((cap.res[r] || 0) * f)])) : { food: 8000, wood: 8000, stone: 5000, gold: 2000 };
  const k = { kind: 'city', id, fac, house, nation, name, short, color, warlord: `${c.title} ${given} ${house}`, aggr, trait, x: p.x, y: p.y, lvl, troops: tr, res, grow: 0, think: 60 + Math.random() * 60 };
  G.kingdoms.push(k);
  G.camps = G.camps.filter(m => m.wonder || m.rift || m.lantern || dist(m.x, m.y, p.x, p.y) > 70);
  G.nodes = G.nodes.filter(n => n.occupied || dist(n.x, n.y, p.x, p.y) > 60);
  return k;
}
// a new city's province in the world chronicle (older saves): its seat, then every province's shape and neighbours again
function addSeatProvince(k) {
  const W = G.world; if (!W || !W.provs || W.provs.some(p => p.seat === k.id)) return;
  const i = W.provs.length, e = Terrain.elev(k.x, k.y);
  W.provs.push({ i, id: 'p' + i, x: Math.round(k.x), y: Math.round(k.y), seat: k.id, owner: k.id, core: k.id, name: `${k.short} Heartland`, dev: 3, unrest: 0, fort: 2, mil: 0, siege: null, mkt: false, choke: false,
    type: e < .17 ? 'farmland' : e < .34 ? 'hills' : 'highland', cells: 0, coast: false, adj: [] });
}
function regeoProvinces() {
  const W = G.world; buildGrid(true);
  const n = new Array(W.provs.length).fill(0), coast = new Array(W.provs.length).fill(false), adj = W.provs.map(() => new Set());
  for (let j = 0; j < WG; j++) for (let i = 0; i < WG; i++) {
    const v = WGRID[j * WG + i]; if (v < 0) continue; n[v]++;
    for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= WG || b >= WG) continue; const u = WGRID[b * WG + a]; if (u < 0) { if (Terrain.elev((a + .5) * WCELL, (b + .5) * WCELL) < 0) coast[v] = true; } else if (u !== v) adj[v].add(u); }
  }
  for (const p of W.provs) { p.cells = n[p.i]; p.coast = coast[p.i]; p.adj = [...adj[p.i]]; if (p.seat && !p.mil && typeof milCap === 'function') p.mil = milCap(p) * .8; }
  W.mapDirty = true;
}
// relations: a faction's cities are allies; a city's nation colours how it first regards you
function seatRelations(k) {
  k.trait ??= 'cunning'; k.stance ??= 'neutral'; k.aiRel ??= {}; k.gifts ??= 0; k.armsCd ??= 0; k.trade ??= false;
  const N = nationOfCity(k); k.rel ??= TRAITS[k.trait].base + (N ? (N.rep === 'trusted' ? 8 : N.rep === 'feared' ? -8 : 0) : 0);
  for (const o of ais()) { if (o === k) continue; o.aiRel ??= {}; if (k.aiRel[o.id] == null) setAiRel(k.id, o.id, facOf(o) === facOf(k) ? 60 + Math.round(Math.random() * 20) : Math.round(Math.random() * 60 - 30)); }
}
// after a save moves out: a city the new coastline puts in the water steps to the nearest dry land (its seat
// province with it), and camps or deposits left in the water or on top of each other are cleared to rise again
function landFix() {
  const wet = (x, y) => Terrain.elev(x, y) < .02;
  for (const k of G.kingdoms) {
    if (!wet(k.x, k.y)) continue;
    let p = null; for (const rad of [300, 800, 2000, 5000]) { p = findLand(null, { cx: k.x, cy: k.y, rad, emin: .04, emax: .4, tries: 1500 }); if (p) break; }
    if (!p) continue; const seat = G.world && (G.world.provs || []).find(q => q.seat === k.id);
    if (seat) { seat.x = Math.round(p.x); seat.y = Math.round(p.y); }
    k.x = p.x; k.y = p.y;
  }
  const keep = e => e.wonder || e.rift || e.lantern || e.occupied || G.marches.some(m => m.tId === e.id);
  const tidy = arr => { const out = []; for (const e of arr) { if (keep(e) || (!wet(e.x, e.y) && !out.some(o => dist(o.x, o.y, e.x, e.y) < 40) && !G.kingdoms.some(k => dist(k.x, k.y, e.x, e.y) < 60))) out.push(e); } return out; };
  G.camps = tidy(G.camps); G.nodes = tidy(G.nodes);
  if (G.world && G.world.provs && typeof regeoProvinces === 'function') regeoProvinces();
  if (typeof revealHome === 'function') revealHome();
}
let _bigBusy = false;
function ensureBigWorld() {
  if (_bigBusy || !G || !G.kingdoms || typeof Terrain === 'undefined' || !Terrain.H) return; _bigBusy = true;
  try {
    G.ws = WS;
    for (const d of AI_DEFS) { const k = kingdomById(d.id); if (k) { k.fac ??= d.id; k.nation ??= CAPITAL_NATION[d.id]; k.house ??= (CIV[d.id] || {}).house; } }
    const added = [];
    for (const row of AI_CITIES) { const k = addAICity(row); if (k) added.push(k); }
    for (const k of added) seatRelations(k);
    if (added.length && G.world && G.world.provs) {
      for (const k of added) addSeatProvince(k); regeoProvinces();
      if (typeof ensureCiv === 'function') seeded(() => { for (const k of added) ensureCiv(k); });
      if (typeof tieOf === 'function') for (const k of added) for (const o of G.kingdoms) { if (o === k || facOf(o) !== k.fac) continue; const t = tieOf(k.id, o.id); if (t) { t.ally = true; t.aff = Math.max(t.aff || 0, 30); } }
    }
    // fill the wide lands: camps and deposits up to their counts, most around the cities
    let n = 0; while (G.camps.length < CAMP_N && n++ < CAMP_N * 2) spawnCamp();
    n = 0; while (G.nodes.length < NODE_N && n++ < NODE_N * 2) spawnNode();
    if (G.wsFrom) { landFix(); G.wsFrom = 0; }
    if (added.length && typeof revealHome === 'function') revealHome();
  } finally { _bigBusy = false; }
}
// new games and loaded saves both pass through ensureDiplomacy before the world chronicle is built
{ const _ed = ensureDiplomacy; ensureDiplomacy = function () { const r = _ed.apply(this, arguments); ensureBigWorld(); return r; }; }
