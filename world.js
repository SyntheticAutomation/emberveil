'use strict';
/* =====================================================================
   EMBERVEIL — the living world
   Autonomous civilizations: provinces, economies, rulers and heirs,
   foreign generals, a utility-driven strategic AI, wars and sieges,
   regional markets and caravans, emergent history, intelligence,
   your national doctrine and delegated authority. Design notes: design/WORLD.md
   ===================================================================== */
const WORLD_V = 1, WG = 100, WCELL = WORLD / WG, WKS = WORLD / 1200, WSTEP = 5, YEAR = DAY * 8;
const SEASON_WORD = ['Thaw', 'High Sun', 'Harvest', 'Deep Frost'];

/* ---------- who each civilization is ---------- */
const CIV = {
  vharr: { culture: 'Vharri', gov: 'Warhost Dominion', title: 'Warlord', house: 'Vharr', fav: 'rider',
    ethos: 'Glory is taken, never given.', law: 'The strongest rider rules. A contested succession is settled in the saddle.',
    pers: { aggr: .8, ambition: .8, caution: .25, greed: .5, honor: .35, trade: .3 },
    given: ['Ardak', 'Temra', 'Yorun', 'Otai', 'Bayan', 'Ilkin', 'Sarnai', 'Kudai', 'Esen', 'Aruzhan', 'Kesh'] },
  sylv: { culture: 'Sylvan', gov: 'Merchant Concord', title: 'Warden', house: 'Fenn', fav: 'archer',
    ethos: 'Every road is a river of coin.', law: 'The guild-houses elect a Warden for life.',
    pers: { aggr: .25, ambition: .5, caution: .55, greed: .7, honor: .55, trade: .95 },
    given: ['Ilyra', 'Cadan', 'Rhiannel', 'Tegwen', 'Bran', 'Eilir', 'Siona', 'Ffion', 'Carys', 'Orla', 'Niall'] },
  dusk: { culture: 'Duskmere', gov: 'Seer Covenant', title: 'High Seer', house: 'Vane', fav: 'siege',
    ethos: 'The stars have already written what we will do.', law: 'Each High Seer names a successor from among the initiates.',
    pers: { aggr: .5, ambition: .65, caution: .5, greed: .45, honor: .2, trade: .5 },
    given: ['Oriel', 'Daryush', 'Kallista', 'Roxane', 'Theon', 'Shirin', 'Nikephor', 'Farah', 'Leontios', 'Parisa', 'Bahram'] },
  iron: { culture: 'Ironhollow', gov: "Thanes' Moot", title: 'Thane', house: 'Ironhand', fav: 'spear',
    ethos: 'Oaths and stone endure.', law: 'The thanes elect the worthiest of the old houses.',
    pers: { aggr: .4, ambition: .4, caution: .8, greed: .4, honor: .9, trade: .55 },
    given: ['Borga', 'Hroth', 'Dagny', 'Ulfar', 'Torvald', 'Brenna', 'Eskil', 'Ailsa', 'Fergus', 'Ragna', 'Calum'] },
};
const CIV_DEF = { culture: 'Free', gov: 'Free Holds', title: 'Lord', house: 'Free', fav: 'spear', ethos: '', law: '', pers: { aggr: .5, ambition: .5, caution: .5, greed: .5, honor: .5, trade: .5 }, given: ['Ash', 'Wren', 'Holt', 'Mara'] };
const civOf = k => CIV[k.fac || k.id] || CIV_DEF;
const LTRAIT = {
  bold: { name: 'Bold', aggr: .15, caution: -.15 }, cautious: { name: 'Cautious', caution: .2, aggr: -.1 },
  greedy: { name: 'Greedy', greed: .25, honor: -.1 }, just: { name: 'Just', honor: .2, stab: 6 },
  zealous: { name: 'Zealous', aggr: .08, legit: 6 }, scholarly: { name: 'Scholarly', dev: .3, aggr: -.05 },
  cruel: { name: 'Cruel', aggr: .1, honor: -.2, stab: -6 }, charismatic: { name: 'Charismatic', legit: 12, trade: .1 },
  ambitious: { name: 'Ambitious', ambition: .25 }, frugal: { name: 'Frugal', greed: -.1, upkeep: .12 },
};
const GTAL = {
  siegebreaker: { name: 'Siegebreaker', d: '+25% against walls and forts', siege: .25 },
  ambusher: { name: 'Ambusher', d: '+12% attack', atk: .12 }, shieldwall: { name: 'Shieldwall', d: '+12% defence', def: .12 },
  quartermaster: { name: 'Quartermaster', d: 'Hosts cost 20% less to keep', upkeep: .2 }, outrider: { name: 'Outrider', d: 'Hosts march 20% faster', speed: .2 },
  veteran: { name: 'Old Campaigner', d: '+6% attack and defence', atk: .06, def: .06 }, inspiring: { name: 'Inspiring', d: '+8% defence, steadier ranks', def: .08 },
  raider: { name: 'Raider', d: '+8% attack, plunders caravans', atk: .08 },
};
const BYNAME = ['the Grey', 'Longspear', 'Redcloak', 'the Patient', 'Ironjaw', 'Swiftbow', 'the Elder', 'Halfmoon', 'Stormborn', 'the Quiet', 'Ashhand', 'Wolfsbane', 'the Unbowed', 'Two-Rivers', 'Blackmantle', 'Saltbeard', 'the Lantern', 'Thornhelm'];
const PTYPE = {
  farmland: { name: 'Farmland', icon: '❦', y: { food: 1.7, wood: .5, stone: .3, gold: .4 } },
  woodland: { name: 'Woodland', icon: '♣', y: { food: .7, wood: 1.7, stone: .4, gold: .3 } },
  hills: { name: 'Hills', icon: '◆', y: { food: .6, wood: .6, stone: 1.6, gold: .5 }, def: .1 },
  highland: { name: 'Highland', icon: '▲', y: { food: .3, wood: .5, stone: 1.1, gold: 1.2 }, def: .2 },
  coast: { name: 'Coast', icon: '⚓', y: { food: 1.1, wood: .6, stone: .4, gold: 1 } },
};
const PRE = ['Ash', 'Cold', 'Red', 'Gold', 'Hollow', 'Thorn', 'Mist', 'Raven', 'Storm', 'Amber', 'Glass', 'Wolf', 'Bright', 'Grey', 'Hart', 'Salt', 'Willow', 'Elder', 'Frost', 'Sun', 'Moon', 'Copper', 'Heron', 'Bram', 'Dun', 'Fallow', 'Lark', 'Rook'];
const SUF = ['moor', 'ford', 'vale', 'reach', 'fell', 'mere', 'wick', 'march', 'crag', 'fen', 'down', 'watch', 'barrow', 'gate', 'field', 'haven', 'wood', 'strand', 'combe', 'stead', 'ness', 'holm'];
const DOCTRINE = {
  isolation: { name: 'Isolationism', icon: '⛰', desc: 'Close the borders. Rivals seldom bother you, but trade, envoys and intelligence dwindle.', threat: .55, trade: .6, intel: -15, respect: 0, tension: -8 },
  neutral: { name: 'Armed Neutrality', icon: '⛨', desc: 'Strong walls, no entanglements. Respected and rarely targeted; your steward never joins other realms\' wars.', threat: .75, trade: 1, intel: 0, respect: 15, tension: 0, def: .08 },
  commerce: { name: 'Commercial Expansion', icon: '⚖', desc: 'Caravans, contracts and open markets. Richer and better informed, but your wealth tempts raiders.', threat: 1, trade: 1.5, intel: 10, respect: 0, tension: 0, fee: .03 },
  collective: { name: 'Collective Security', icon: '✦', desc: 'Stand with your allies. Trust grows faster, coalitions gather around you, and you answer calls to arms.', threat: .9, trade: 1, intel: 5, respect: 5, tension: 0, trust: 1.5 },
  imperial: { name: 'Imperial Expansion', icon: '♛', desc: 'Claim the free lands and press old claims. Cheaper conquests and more respect, but neighbours grow tense.', threat: 1.25, trade: 1, intel: 0, respect: 10, tension: 14 },
};
const NOTIF_CATS = { you: 'Threats to ' + CN() + '', steward: 'Your steward\'s routine envoy business', war: 'Wars between other realms', siege: 'Sieges and conquests', politics: 'Treaties and alliances', succession: 'Rulers and successions', rebellion: 'Rebellions and crises', economy: 'Markets and trade' };
const NOTIF_DEF = { you: 'toast', steward: 'annals', war: 'annals', siege: 'annals', politics: 'annals', succession: 'toast', rebellion: 'annals', economy: 'off' };
const MRES = ['food', 'wood', 'stone'];

/* ---------- seeded randomness: the world replays the same way from the same save ---------- */
function wRand() { const W = G.world; let a = (W.rs = (W.rs + 0x6D2B79F5) | 0), t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const wPick = a => a[Math.floor(wRand() * a.length)];
function seeded(fn) { const mr = Math.random; Math.random = wRand; try { return fn(); } finally { Math.random = mr; } }
// world events are dated by the real calendar (the world's own clock advances with play time)
function wDate(c = G.world.clock) { return fmtWhen(Date.now() - (G.world.clock - c) * 1000); }
const hash01 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return ((h >>> 0) % 10000) / 10000; };

/* ---------- names and lookups ---------- */
const nameOf = id => !id ? 'the free lands' : id === 'you' ? player().name : (kingdomById(id) || {}).name || id;
const shortOf = id => !id ? 'Free' : id === 'you' ? player().name : (kingdomById(id) || {}).short || id;
const colOf = id => !id ? '#9a9486' : ownerColor(id);
const provById = id => G.world.provs.find(p => p.id === id);
const provsOf = id => G.world.provs.filter(p => p.owner === id);
const genById = id => G.world.gens.find(g => g.id === id);
const tkey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
function tieOf(a, b) { const W = G.world; if (!W || !a || !b || a === b) return null; const k = tkey(a, b); return W.ties[k] || (W.ties[k] = { trust: 0, respect: 0, aff: 0, inter: 0, tension: 0, griev: 0, war: null, truce: 0, ally: false, pact: false, trade: false }); }
const youPair = (a, b) => a === 'you' ? kingdomById(b) : b === 'you' ? kingdomById(a) : null;
function atWar(a, b) { if (!a || !b || a === b) return false; const k = youPair(a, b); if (k) return k.stance === 'war'; const t = tieOf(a, b); return !!(t && t.war); }
function allied(a, b) { const k = youPair(a, b); if (k) return k.stance === 'alliance'; const t = tieOf(a, b); return !!(t && t.ally); }
function pacted(a, b) { const k = youPair(a, b); if (k) return k.stance === 'pact' || k.stance === 'alliance'; const t = tieOf(a, b); return !!(t && (t.pact || t.ally)); }
function trading(a, b) { const k = youPair(a, b); if (k) return !!k.trade; const t = tieOf(a, b); return !!(t && t.trade); }
const anyWar = id => G.kingdoms.some(o => o.id !== id && atWar(id, o.id));
function sharedFoes(a, b) { let n = 0; for (const k of G.kingdoms) if (k.id !== a && k.id !== b && atWar(a, k.id) && atWar(b, k.id)) n++; return n; }
function standing(a, b) { const t = tieOf(a, b); if (!t) return 0; return clamp(.35 * t.trust + .2 * t.respect + .25 * t.aff + .35 * t.inter - .45 * t.tension - .6 * t.griev + 12 * sharedFoes(a, b), -100, 100); }
function persona(k) { const P = { ...civOf(k).pers }, r = k.civ && k.civ.ruler; if (r) for (const t of r.traits) for (const key in P) P[key] += LTRAIT[t][key] || 0; for (const key in P) P[key] = clamp(P[key], 0, 1.2); return P; }
const powOf = id => id === 'you' ? troopPower(G.troops) : troopPower((kingdomById(id) || {}).troops || {});
const shareOf = id => provsOf(id).length / Math.max(1, G.world.provs.length);
function overext(id) { const n = provsOf(id).length; return clamp((n - 7) * .07, 0, .6) + (shareOf(id) > .3 ? .25 : 0); }
function provOut(id, r) { let v = 0; for (const p of G.world.provs) if (p.owner === id) v += PTYPE[p.type].y[r] * (.7 + .15 * p.dev) * (1 - p.unrest / 250) * (p.siege ? .3 : 1); return v; }
function econScale(id) { let v = 0; for (const r of RES) v += provOut(id, r) * RES_VALUE[r]; return v; }
function frontier(id) { const W = G.world, s = new Set(); for (const p of W.provs) if (p.owner === id) for (const j of p.adj) if (W.provs[j].owner !== id) s.add(j); return [...s].map(j => W.provs[j]); }
const borders = (a, b) => G.world.provs.some(p => p.owner === a && p.adj.some(j => G.world.provs[j].owner === b));

/* ---------- the chronicle ---------- */
function wlog(cat, msg, col = '#d9cfb8', imp = 1, who = []) {
  const W = G.world; W.chron.unshift({ c: Math.round(W.clock), cat, msg, col, imp, who: who.filter(Boolean) });
  if (W.chron.length > 400) W.chron.length = 400;
  if (imp >= 2) W.lastMajor = W.clock;
  if (W.offline || W.quiet) return;
  const you = who.includes('you') && cat !== 'steward', mode = you ? 'toast' : W.notif[cat] || 'annals';
  if (mode === 'off' || (imp < 2 && !you)) return;
  annal(msg, col);
  if (mode === 'toast') notify(msg, you && /#ff6b5e|#ff9f5e/.test(col) ? 'bad' : 'info');
}

/* ---------- world generation ---------- */
let WGRID = null, WGKEY = '', WPSEGS = [];
function provNameGen(used) { for (let i = 0; i < 80; i++) { const a = wPick(PRE), n = a + wPick(SUF); if (!used.has(n) && (i > 40 || !used.has('#' + a))) { used.add(n); used.add('#' + a); return n; } } return 'Nameless Reach'; }
function buildGrid(force) {
  const W = G.world, key = W.provs.map(p => p.x + ',' + p.y).join(';');
  if (!force && WGRID && WGKEY === key) return; WGKEY = key; WGRID = new Int16Array(WG * WG).fill(-1);
  for (let j = 0; j < WG; j++) for (let i = 0; i < WG; i++) {
    const x = (i + .5) * WCELL, y = (j + .5) * WCELL; if (Terrain.elev(x, y) < 0) continue;
    let best = -1, bd = 1e9;
    for (const p of W.provs) { const d = Math.hypot(x - p.x, y - p.y) + 16 * WKS * Math.sin(x * .021 / WKS + p.i * 1.7) * Math.cos(y * .019 / WKS + p.i * 2.3); if (d < bd) { bd = d; best = p.i; } }
    if (bd < 230 * WKS) WGRID[j * WG + i] = best;
  }
  WPSEGS = []; for (const p of W.provs) { const s = msq(c => WGRID[c] === p.i); for (const v of s) WPSEGS.push(v); }
  W.mapDirty = true;
}
function genWorld() {
  const W = G.world = { v: WORLD_V, rs: (G.seed ^ 0x5bd1e995) | 0 || 7, clock: 0, provs: [], ties: {}, hosts: [], cvs: [], chron: [], dec: [], mk: [], gens: [], nid: 1,
    doctrine: 'neutral', docAt: -1e9, deleg: { envoys: true, contracts: false, decisions: true }, notif: { ...NOTIF_DEF }, seen: 0, look: 0, lens: 'none', spies: {}, sanc: {}, contracts: [],
    recruits: [], acc: 0, lastMajor: 0, coal: null, youAgg: -1e9, stats: { wars: 0, sieges: 0, captures: 0, successions: 0, rebellions: 0, caravans: 0, raids: 0, peace: 0, civil: 0 }, nextC: 120, tradeLog: [] };
  const pts = G.kingdoms.map(k => ({ x: Math.round(k.x), y: Math.round(k.y), seat: k.id }));
  for (let t = 0; t < 12000 && pts.length < 42 + Math.max(0, G.kingdoms.length - 5); t++) {
    const x = 50 + wRand() * (WORLD - 100), y = 50 + wRand() * (WORLD - 100), e = Terrain.elev(x, y);
    if (e < .04 || e > .6 || pts.some(p => Math.hypot(p.x - x, p.y - y) < 100 * WKS)) continue; pts.push({ x: Math.round(x), y: Math.round(y) });
  }
  W.provs = pts.map((p, i) => ({ i, id: 'p' + i, x: p.x, y: p.y, seat: p.seat || null, owner: p.seat || null }));
  buildGrid(true);
  // drop slivers, keep every seat
  const cnt = new Array(W.provs.length).fill(0); for (const v of WGRID) if (v >= 0) cnt[v]++;
  W.provs = W.provs.filter(p => p.seat || cnt[p.i] >= 9); W.provs.forEach((p, i) => { p.i = i; p.id = 'p' + i; });
  buildGrid(true);
  const used = new Set(), el = new Array(W.provs.length).fill(0), n = new Array(W.provs.length).fill(0), coast = new Array(W.provs.length).fill(false), adj = W.provs.map(() => new Set());
  for (let j = 0; j < WG; j++) for (let i = 0; i < WG; i++) {
    const v = WGRID[j * WG + i]; if (v < 0) continue; n[v]++; el[v] += Terrain.elev((i + .5) * WCELL, (j + .5) * WCELL);
    for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= WG || b >= WG) continue; const u = WGRID[b * WG + a]; if (u < 0) { if (Terrain.elev((a + .5) * WCELL, (b + .5) * WCELL) < 0) coast[v] = true; } else if (u !== v) adj[v].add(u); }
  }
  for (const p of W.provs) {
    const e = el[p.i] / Math.max(1, n[p.i]), h = hash01(p.id + G.seed);
    p.cells = n[p.i]; p.coast = coast[p.i]; p.adj = [...adj[p.i]];
    p.type = p.coast && e < .2 ? 'coast' : e < .17 ? (h < .55 ? 'farmland' : 'woodland') : e < .34 ? (h < .4 ? 'woodland' : 'hills') : 'highland';
    p.name = p.seat ? (p.seat === 'you' ? '' + CN() + ' Crownlands' : `${kingdomById(p.seat).short} Heartland`) : provNameGen(used);
    p.dev = p.seat ? 3 : 1 + (h > .8 ? 1 : 0); p.unrest = 0; p.fort = p.seat ? 2 : 0; p.mil = 0; p.siege = null; p.core = p.seat || null; p.mkt = false; p.choke = false;
  }
  // chokepoints: provinces whose loss would cut the land in two (articulation points), or narrow highland passes
  const disc = [], low = [], art = new Set(); let tt = 0;
  const dfs = (u, par) => { disc[u] = low[u] = ++tt; let kids = 0; for (const v of W.provs[u].adj) { if (disc[v] == null) { kids++; dfs(v, u); low[u] = Math.min(low[u], low[v]); if (par >= 0 && low[v] >= disc[u]) art.add(u); } else if (v !== par) low[u] = Math.min(low[u], disc[v]); } if (par < 0 && kids > 1) art.add(u); };
  for (const p of W.provs) if (disc[p.i] == null) dfs(p.i, -1);
  for (const p of W.provs) if (!p.seat && (art.has(p.i) || (p.type === 'highland' && p.adj.length <= 3))) { p.choke = true; p.fort = 1; }
  // first claims: each realm takes the nearest lands around its seat
  for (let round = 0; round < 3; round++) for (const k of G.kingdoms) {
    if (k.id === 'you' && round > 1) continue;
    const fr = frontier(k.id).filter(p => !p.owner).sort((a, b) => dist(a.x, a.y, k.x, k.y) - dist(b.x, b.y, k.x, k.y));
    if (fr[0]) { fr[0].owner = k.id; fr[0].core = k.id; }
  }
  for (const p of W.provs) p.mil = milCap(p) * (.6 + wRand() * .4);
  // three regional markets, far apart, preferring harbours
  const cand = W.provs.filter(p => !p.seat).sort((a, b) => (b.coast - a.coast) || (b.cells - a.cells));
  for (let m = 0; m < 3 && cand.length; m++) {
    const pickP = m === 0 ? cand.find(p => p.coast) || cand[0] : cand.slice().sort((a, b) => Math.min(...W.mk.map(q => dist(b.x, b.y, W.provs[q.prov].x, W.provs[q.prov].y))) - Math.min(...W.mk.map(q => dist(a.x, a.y, W.provs[q.prov].x, W.provs[q.prov].y))))[0];
    pickP.mkt = true; W.mk.push({ prov: pickP.i, name: `${pickP.name} Exchange`, px: { food: 1, wood: 1, stone: 1 }, hist: { food: [], wood: [], stone: [] }, disrupt: 0 });
  }
  return W;
}
function initTies() {
  const W = G.world, list = G.kingdoms;
  for (const a of list) for (const b of list) {
    if (a.id >= b.id) continue; const t = tieOf(a.id, b.id);
    const pa = persona(a), pb = persona(b); let s = 0; for (const key in pa) s += Math.abs(pa[key] - (pb[key] || .5));
    t.aff = Math.round(25 - s * 22); t.tension = borders(a.id, b.id) ? 18 : 4;
    if (a.id !== 'you' && b.id !== 'you') { const r = (a.aiRel || {})[b.id] || 0; if (r <= -50) t.war = { since: 0, att: a.id, def: b.id, why: 'an old feud', sc: { [a.id]: 0, [b.id]: 0 }, last: 0 }; else if (r >= 55) t.ally = true; t.griev = Math.max(0, -r * .4); t.trust = Math.max(0, r * .4); }
  }
  const al = ais(); W.base0 = al.reduce((s, k) => s + econScale(k.id), 0) / Math.max(1, al.length) || 1;
}
function makeRuler(k, heir) {
  const c = civOf(k), prev = k.civ && k.civ.ruler && k.civ.ruler.given;
  let g = wPick(c.given); for (let i = 0; i < 6 && g === prev; i++) g = wPick(c.given);
  const traits = [], keys = Object.keys(LTRAIT);
  while (traits.length < 2) { const t = wPick(keys); if (!traits.includes(t) && !(t === 'bold' && traits.includes('cautious')) && !(t === 'cautious' && traits.includes('bold'))) traits.push(t); }
  return { name: `${g} ${k.house || c.house}`, given: g, age: heir ? 22 + Math.floor(wRand() * 18) : 32 + Math.floor(wRand() * 22), traits, legit: 70, since: G.world.clock };
}
function makeGeneral(k, lvl) {
  const W = G.world, c = civOf(k); let name = '';
  for (let i = 0; i < 25; i++) { const gv = wPick(c.given); name = `${gv} ${wPick(BYNAME)}`; if (!W.gens.some(g => g.name === name || (g.realm === k.id && g.status === 'serving' && g.name.startsWith(gv + ' ')))) break; }
  const tal = [], keys = Object.keys(GTAL); while (tal.length < 2 + (lvl >= 15 ? 1 : 0)) { const t = wPick(keys); if (!tal.includes(t)) tal.push(t); }
  const g = { id: 'g' + W.nid++, name, realm: k.id, lvl, xp: 0, spec: wRand() < .5 ? c.fav : wPick(['spear', 'archer', 'rider', 'siege']), tal, wins: 0, losses: 0, renown: 0, vsYou: 0, beatYou: 0, lostToYou: 0, status: 'serving', busy: null, age: 26 + Math.floor(wRand() * 24) };
  W.gens.push(g); return g;
}
function ensureCiv(k) {
  if (k.id === 'you') return;
  const c = civOf(k);
  if (!k.civ) {
    const nm = (k.warlord || '').startsWith(c.title + ' ') ? k.warlord.slice(c.title.length + 1) : (k.warlord || 'Unknown');
    const r = makeRuler(k); r.name = nm; r.given = nm.split(' ')[0]; r.age = 46;
    k.civ = { ruler: r, heir: null, stab: 65, weary: 0, goal: null, council: 20 + wRand() * 40, famine: false, broke: false, civil: null, overlord: null, collapsed: 0, grow2: 0 };
    k.civ.heir = makeRuler(k, true);
    for (let i = 0; i < 3; i++) makeGeneral(k, clamp(3 + Math.floor(G.t / DAY) + i * 2, 1, 30));
  }
  k.warlord = `${c.title} ${k.civ.ruler.name}`;
}
function ensureWorld() {
  if (!G || !G.kingdoms || typeof Terrain === 'undefined') return;
  const fresh = !G.world || G.world.v !== WORLD_V;
  if (fresh) { G.world = { rs: (G.seed ^ 0x5bd1e995) | 0 || 7 }; seeded(() => { genWorld(); for (const k of G.kingdoms) ensureCiv(k); initTies(); }); wlog('politics', `The chronicle of the Reach begins. ${ais().length} crowns contend for ${G.world.provs.length} provinces.`, '#e8d9a8', 1); }
  const W = G.world; buildGrid();
  seeded(() => { for (const k of G.kingdoms) ensureCiv(k); });
  W.notif = { ...NOTIF_DEF, ...W.notif }; if (!W.notifV) { W.notifV = 2; W.notif.war = 'annals'; W.notif.steward = 'annals'; }   // wars between rivals were too noisy as pop-ups W.deleg = { envoys: true, contracts: false, decisions: true, ...W.deleg };
  for (const o of W.recruits) if (!COMMANDERS.some(d => d.id === o.id) && typeof customDef === 'function') COMMANDERS.push(customDef(o));
  W.mapDirty = true;
}

/* ---------- economies: bounded by land, people and coin ---------- */
function econStep(k, dt) {
  const W = G.world, c = k.civ, ef = clamp(econScale(k.id) / (W.base0 || 1), .12, 3), P = persona(k);
  const partners = G.kingdoms.filter(o => o.id !== k.id && trading(k.id, o.id)).length;
  const mult = (.25 + .75 * ef) * (1 + .05 * partners) * (W.sanc[k.id] ? .88 : 1) * (anyWar(k.id) ? .9 : 1) * (.7 + c.stab / 200);
  for (const r of RES) k.res[r] += dt * (3.5 + G.t / 220) * (r === 'gold' ? .3 : 1) * mult;
  if (c.overlord) { const tb = dt * (3.5 + G.t / 220) * .3 * mult * .15; k.res.gold -= tb; if (c.overlord === 'you') G.res.gold += tb; else { const o = kingdomById(c.overlord); if (o) o.res.gold += tb; } }
  const n = sum(k.troops), qm = W.gens.some(g => g.realm === k.id && g.status === 'serving' && g.tal.includes('quartermaster')) ? .85 : 1, fr = c.ruler.traits.includes('frugal') ? .88 : 1;
  k.res.food -= n * .00045 * dt * qm * fr; k.res.gold -= n * .00007 * dt * qm * fr;
  // famine and bankruptcy shed soldiers and stability
  c.famine = k.res.food < 0; c.broke = k.res.gold < 0;
  if (c.famine || c.broke) { const f = .0015 * dt; for (const t of TT) k.troops[t] = Math.floor(k.troops[t] * (1 - f)); c.stab -= .05 * dt; if (k.res.food < 0) k.res.food = 0; if (k.res.gold < 0) k.res.gold = 0;
    if (W.clock - (c.crisisAt || -1e9) > DAY) { c.crisisAt = W.clock; wlog('rebellion', `${c.famine ? 'Famine' : 'Empty coffers'} in ${k.name}: soldiers desert their banners.`, '#ffb070', 1, [k.id]); } }
  // recruitment: as fast as the realm can feed and pay it, up to its manpower
  const cap = (2200 + 8800 * ef) * (1 + G.t / (DAY * 3));
  if (n < cap && !c.famine && !c.broke) {
    const rally = provsOf(k.id).length <= 2 || W.clock - (c.collapsed || -1e9) < 6 * DAY ? 1.8 : 1;
    c.grow2 += dt * (.9 + G.t / 600) * k.aggr * rally * clamp(.35 + .65 * ef, .3, 1.8) * (.5 + c.stab / 130) * (c.civil ? .5 : 1);
    while (c.grow2 >= 4 && k.res.food > 400 && k.res.gold > 80) { c.grow2 -= 4; k.res.food -= 4; k.res.gold -= .8; const r = wRand(); k.troops[r < .12 ? civOf(k).fav : r < .4 ? rivalKey('spear') : r < .66 ? rivalKey('archer') : r < .9 ? rivalKey('rider') : rivalKey('siege')] += 4; }
    c.grow2 = Math.min(c.grow2, 40);
  }
  // more soldiers than the realm can muster (hosts home from war, merged armies) slowly drift away
  else if (n > cap * 1.2) { const f = .001 * dt; for (const t of TT) k.troops[t] = Math.floor(k.troops[t] * (1 - f)); }
  // storehouses overflow into development
  const capR = (30000 + 25000 * ef) * (1 + G.t / DAY * .6);
  for (const r of RES) if (k.res[r] > capR) { c.surplus = (c.surplus || 0) + (k.res[r] - capR) * RES_VALUE[r]; k.res[r] = capR; }
  // stability and war-weariness
  const mine = provsOf(k.id), avgU = mine.reduce((s, p) => s + p.unrest, 0) / Math.max(1, mine.length);
  const tgt = 58 + c.ruler.legit / 6 + c.ruler.traits.reduce((s, t) => s + (LTRAIT[t].stab || 0), 0) - c.weary / 3 - avgU / 4 - overext(k.id) * 40 - (c.civil ? 25 : 0) - (c.famine ? 15 : 0);
  c.stab = clamp(c.stab + (tgt - c.stab) * .004 * dt, 0, 100);
  c.weary = clamp(c.weary + (anyWar(k.id) ? .05 : -.03) * dt, 0, 100);
}

/* ---------- the strategic council: utility scoring, bounded by real armies and coin ---------- */
const PTRIG = { expand: 'Settle', conquer: 'Conquer', campaign: 'Campaign for', develop: 'Develop', fortify: 'Fortify', trade: 'Open trade with', ally: 'Seek alliance with', peace: 'Seek peace with', pacify: 'Pacify', relieve: 'Relieve', muster: 'Muster the host', rest: 'Tend the realm', civil: 'Crush the pretender' };
function provValue(p) { const y = PTYPE[p.type].y; return (y.food + y.wood + y.stone * 1.5 + y.gold * 4) / 5 * (.7 + .15 * p.dev) + (p.choke ? .4 : 0) + (p.mkt ? .5 : 0); }
function defPower(p) { const k = p.owner && p.owner !== 'you' ? kingdomById(p.owner) : null; return ((p.mil || 0) * 1.3 + (k ? troopPower(k.troops) * (p.seat ? .6 : .18) : 0)) * (1 + p.fort * .15 + (PTYPE[p.type].def || 0)); }
function mayThreatenYou(k) {
  const W = G.world; if (W.offline || newcomerPeace(k) || k.civ.overlord === 'you' || pacted(k.id, 'you') || tieOf(k.id, 'you').truce > W.clock) return false;
  const busy = ais().filter(o => o !== k && (W.hosts.some(h => h.owner === o.id && h.foe === 'you') || G.marches.some(m => m.owner === o.id && m.tId === 'you') || (G.intents[o.id] && G.intents[o.id].tId === 'you'))).length;
  const passive = W.clock - W.youAgg > 2 * DAY;
  return busy < (passive ? 1 : 2);
}
function council(k) {
  const W = G.world, c = k.civ, P = persona(k);
  if (c.civil) { c.goal = { type: 'civil', label: PTRIG.civil }; return; }
  const pow = troopPower(k.troops), opts = [], fr = frontier(k.id), ox = overext(k.id), share = shareOf(k.id);
  const out = W.hosts.filter(h => h.owner === k.id).length;
  // relieve our own besieged lands first
  for (const p of provsOf(k.id)) if (p.siege && p.siege.by !== k.id) opts.push({ type: 'relieve', p, u: 1.2 + P.caution * .4 });
  for (const p of fr) {
    if (p.seat || p.siege) continue;
    if (!p.owner) { if (share < .36 && W.clock >= (c.expandAt || 0) && k.res.gold > settleCost(k)) opts.push({ type: 'expand', p, u: (.35 + P.ambition * .55) * (1 - ox) * provValue(p) * (pow > defPower(p) * 2.2 ? 1 : .25) }); continue; }
    const o = p.owner, t = tieOf(k.id, o); if (pacted(k.id, o) || t.truce > W.clock || (kingdomById(o) && kingdomById(o).civ && kingdomById(o).civ.overlord === k.id) || c.overlord === o) continue;
    if (o === 'you' && !mayThreatenYou(k)) continue;
    const ratio = pow / Math.max(1, defPower(p)), motive = (t.griev + t.tension) / 100 + (p.core === k.id ? .5 : 0) + (p.choke ? .25 : 0) + (atWar(k.id, o) ? .7 : 0);
    let u = P.aggr * clamp(ratio / 2.2, 0, 1.4) * motive * (1 - c.weary / 110) * (1 - ox) * (share > .36 ? 0 : 1) * provValue(p);
    if (o === 'you') u *= DOCTRINE[W.doctrine].threat;
    if (ratio > 1.6) opts.push({ type: atWar(k.id, o) ? 'campaign' : 'conquer', p, o, u });
  }
  const devT = provsOf(k.id).filter(p => p.dev < 5).sort((a, b) => provValue(b) - provValue(a))[0], devCost = devT ? 900 * devT.dev : 0;
  if (devT && k.res.stone > devCost && k.res.wood > devCost && k.res.gold > devCost * .25) opts.push({ type: 'develop', p: devT, u: .25 + P.greed * .25 + (1 - P.aggr) * .2 + ((c.surplus || 0) > 20000 ? .4 : 0) + (LTRAIT.scholarly && c.ruler.traits.includes('scholarly') ? .2 : 0) });
  const fortT = provsOf(k.id).filter(p => p.fort < 3 && (p.choke || p.adj.some(j => W.provs[j].owner && W.provs[j].owner !== k.id && atWar(k.id, W.provs[j].owner))))[0];
  if (fortT && k.res.stone > 2500 * (fortT.fort + 1)) opts.push({ type: 'fortify', p: fortT, u: .2 + P.caution * .5 });
  for (const o of G.kingdoms) {
    if (o.id === k.id) continue; const t = tieOf(k.id, o.id), st = standing(k.id, o.id);
    if (!trading(k.id, o.id) && !atWar(k.id, o.id) && st > -12 && !W.sanc[o.id === 'you' ? k.id : '']) opts.push({ type: 'trade', o: o.id, u: P.trade * .55 * (1 + t.aff / 120) * (o.id === 'you' ? DOCTRINE[W.doctrine].trade * .7 : 1) });
    if (!allied(k.id, o.id) && !atWar(k.id, o.id) && st > 22 && (sharedFoes(k.id, o.id) || W.coal)) opts.push({ type: 'ally', o: o.id, u: .3 + P.caution * .5 });
    if (atWar(k.id, o.id)) { const w = t.war || { sc: {} }, losing = ((w.sc || {})[o.id] || 0) - ((w.sc || {})[k.id] || 0); opts.push({ type: 'peace', o: o.id, u: c.weary / 70 + Math.max(0, losing) * .25 + (1 - P.aggr) * .2 + (W.clock - (w.since || 0) > 3 * DAY ? .5 : 0) }); }
  }
  const restless = provsOf(k.id).filter(p => p.unrest > 50).sort((a, b) => b.unrest - a.unrest)[0];
  if (restless && k.res.gold > 1200) opts.push({ type: 'pacify', p: restless, u: .3 + restless.unrest / 110 });
  if (anyWar(k.id) && pow < powOf(G.kingdoms.find(o => atWar(k.id, o.id)).id) * .8) opts.push({ type: 'muster', u: .45 + P.caution * .3 });
  for (const o of opts) o.u *= .85 + wRand() * .3;
  opts.sort((a, b) => b.u - a.u);
  const g = opts.find(o => !((o.type === 'expand' || o.type === 'conquer' || o.type === 'campaign') && out >= 2));
  if (!g || g.u < .12) { c.goal = { type: 'rest', label: PTRIG.rest }; return; }
  c.goal = { type: g.type, label: `${PTRIG[g.type]}${g.p ? ' ' + g.p.name : g.o ? ' ' + shortOf(g.o) : ''}`, p: g.p ? g.p.id : null, o: g.o || null, at: W.clock };
  act(k, g);
}
const settleCost = k => 800 + 400 * provsOf(k.id).length;
function act(k, g) {
  const W = G.world, c = k.civ;
  switch (g.type) {
    case 'expand': if (launchHost(k, g.p, .3, 'expand')) { k.res.gold -= settleCost(k); c.expandAt = W.clock + DAY * 2 * (1.45 - persona(k).ambition); } break;
    case 'relieve': launchHost(k, g.p, .45, 'relieve'); break;
    case 'conquer': {
      const t = tieOf(k.id, g.o), why = g.p.core === k.id ? `to reclaim ${g.p.name}` : t.griev > 30 ? 'to avenge old wrongs' : g.p.choke ? `for the pass at ${g.p.name}` : `for ${g.p.name}`;
      declareWar(k.id, g.o, why); launchHost(k, g.p, .45, 'conquer'); break;
    }
    case 'campaign': launchHost(k, g.p, .45, 'conquer'); break;
    case 'develop': { const p = g.p, cost = 900 * p.dev; k.res.stone -= cost; k.res.wood -= cost; k.res.gold -= cost * .25; c.surplus = Math.max(0, (c.surplus || 0) - 20000); p.dev++; if (p.dev >= 4) wlog('economy', `${k.name} raises ${p.name} into ${{ farmland: 'rich farmland', woodland: 'thriving timberland', hills: 'busy quarry country', highland: 'prosperous mining country', coast: 'a bustling harbour' }[p.type]} (development ${p.dev}).`, k.color, 1, [k.id]); break; }
    case 'fortify': { const p = g.p; k.res.stone -= 2500 * (p.fort + 1); p.fort++; wlog('siege', `${k.name} fortifies ${p.name}${p.choke ? ', guarding the pass' : ''}.`, k.color, 1, [k.id]); break; }
    case 'trade':
      if (g.o === 'you') { if (!W.sanc[k.id] && typeof spawnEnvoy === 'function' && !W.offline) spawnEnvoy(k.id); }
      else if (standing(g.o, k.id) > -12 && !atWar(g.o, k.id)) { tieOf(k.id, g.o).trade = true; wlog('economy', `${k.name} and ${nameOf(g.o)} open the roads to each other's merchants.`, '#ffd166', 1, [k.id, g.o]); }
      break;
    case 'ally':
      if (g.o === 'you') { if (!W.offline && typeof spawnEnvoy === 'function') spawnEnvoy(k.id); }
      else if (standing(g.o, k.id) > 22) { const t = tieOf(k.id, g.o); t.ally = true; t.pact = true; t.trust = clamp(t.trust + 15, -100, 100); wlog('politics', `${k.name} and ${nameOf(g.o)} swear an alliance${sharedFoes(k.id, g.o) ? ' against their common enemy' : ''}.`, '#72e3a6', 2, [k.id, g.o]); }
      break;
    case 'peace':
      if (g.o === 'you') { if (!W.offline && typeof spawnEnvoy === 'function') spawnEnvoy(k.id); }
      else { const o = kingdomById(g.o); if (o && (o.civ.weary > 35 || g.u > .9 || wRand() < .35)) makePeace(k.id, g.o); }
      break;
    case 'pacify': k.res.gold -= 1200; g.p.unrest = Math.max(0, g.p.unrest - 30); break;
  }
}
function declareWar(a, b, why) {
  const W = G.world; if (atWar(a, b)) return;
  if (b === 'you' && typeof inTruce === 'function' && inTruce(kingdomById(a))) return;   // a fresh treaty holds
  const A = kingdomById(a), t = tieOf(a, b);
  if (b === 'you') { const was = A.stance; setStance(A, 'war'); addRel(A, -20); if (was === 'pact' || was === 'alliance') wlog('you', `${A.name} breaks its oath to you.`, '#ff6b5e', 3, [a, b]); }
  if (a === 'you') { const B = kingdomById(b); if (B.stance !== 'war') DIP.war(b); }
  t.war = { since: W.clock, att: a, def: b, why: why || '', sc: { [a]: 0, [b]: 0 }, last: W.clock }; t.ally = false; t.pact = false; t.trade = false;
  W.stats.wars++;
  if (a !== 'you') wlog(b === 'you' ? 'you' : 'war', `${nameOf(a)} declares war on ${nameOf(b)}${why ? ' ' + why : ''}.`, '#ff6b5e', b === 'you' ? 3 : 2, [a, b]);
  // the defender's allies answer
  for (const o of G.kingdoms) {
    if (o.id === a || o.id === b || !allied(o.id, b) || atWar(o.id, a)) continue;
    if (o.id === 'you') { addDecision('warcall', { ally: b, foe: a }); continue; }
    if (standing(o.id, a) < 25 && tieOf(o.id, a).truce < W.clock) { tieOf(o.id, a).war = { since: W.clock, att: o.id, def: a, why: `honouring its alliance with ${shortOf(b)}`, sc: { [o.id]: 0, [a]: 0 }, last: W.clock }; tieOf(o.id, a).trade = false; wlog('war', `${o.name} honours its alliance and joins the war against ${nameOf(a)}.`, '#ff6b5e', 2, [o.id, a]); }
  }
}
function makePeace(a, b, why) {
  const W = G.world, t = tieOf(a, b); if (!t || !atWar(a, b)) return;
  const sc = (t.war && t.war.sc) || {}, sa = sc[a] || 0, sb = sc[b] || 0, win = sa > sb + 1 ? a : sb > sa + 1 ? b : null, lose = win === a ? b : win === b ? a : null;
  t.war = null; t.truce = W.clock + 3 * DAY; t.griev = clamp(t.griev - 12, 0, 100); W.stats.peace++;
  const k = youPair(a, b); if (k && k.stance === 'war') { setStance(k, 'neutral'); k.rel = Math.max(k.rel, -10); }
  if (lose && lose !== 'you' && win) { const L = kingdomById(lose), g = Math.round(L.res.gold * .15); L.res.gold -= g; if (win === 'you') G.res.gold += g; else kingdomById(win).res.gold += g; }
  const site = W.provs.find(p => (p.owner === a && p.adj.some(j => W.provs[j].owner === b)) || (p.owner === b && p.adj.some(j => W.provs[j].owner === a)));
  wlog(a === 'you' || b === 'you' ? 'you' : 'war', `${nameOf(a)} and ${nameOf(b)} sign the Treaty of ${site ? site.name : 'the Reach'}${why ? ', ' + why : ''}${win ? `. ${shortOf(win)} keeps what it took` : ': a white peace'}.`, '#bdb49e', 2, [a, b]);
  for (const id of [a, b]) { const x = kingdomById(id); if (x && x.civ) x.civ.weary = Math.max(0, x.civ.weary - 25); }
}

/* ---------- hosts in the field ---------- */
function launchHost(k, p, share, purpose) {
  const W = G.world, tr = {}; let n = 0;
  for (const t of TT) { tr[t] = Math.floor((k.troops[t] || 0) * share); k.troops[t] -= tr[t]; n += tr[t]; }
  if (n < 60) { for (const t of TT) k.troops[t] += tr[t]; return null; }
  const g = W.gens.find(g => g.realm === k.id && g.status === 'serving' && !g.busy);
  const x0 = k.x, y0 = k.y, dx = p.x - x0, dy = p.y - y0, L = Math.max(1, Math.hypot(dx, dy)), bd = (wRand() < .5 ? -1 : 1) * .1 * L;
  const h = { id: W.nid++, owner: k.id, gen: g ? g.id : null, troops: tr, x0, y0, x1: p.x, y1: p.y, cx: (x0 + p.x) / 2 - dy / L * bd, cy: (y0 + p.y) / 2 + dx / L * bd, len: L * 1.03, p: 0, phase: 'march', tp: p.id, purpose, foe: p.owner || null, at: W.clock };
  if (g) g.busy = h.id;
  W.hosts.push(h);
  if (p.owner === 'you') wlog('you', `A ${k.short} host${g ? ` under ${g.name}` : ''} marches on ${p.name}!`, '#ff6b5e', 3, [k.id, 'you']);
  return h;
}
function applyGen(S, g) { if (!g) return S; let a = 1 + g.lvl * .006, d = a; for (const t of g.tal) { const T = GTAL[t]; a += T.atk || 0; d += T.def || 0; if (T.siege) S.siegeBonus *= 1 + T.siege; } S.atk *= a; S.def *= d; return S; }
function genXP(g, xp) { if (!g) return; g.xp += xp; while (g.xp >= 150 * g.lvl && g.lvl < 40) { g.xp -= 150 * g.lvl; g.lvl++; if (g.lvl % 10 === 0 && g.tal.length < 4) { const t = Object.keys(GTAL).find(x => !g.tal.includes(x)); if (t) g.tal.push(t); } } }
function hostSpeed(h) { const g = genById(h.gen); return travelSpeed(h.troops, null, h.owner, h.len || 0) * (g && g.tal.includes('outrider') ? 1.2 : 1); }
function milCap(p) { if (!p.owner) return 500 + G.t * .25 + p.dev * 150 + (p.rebel ? 700 : 0); if (p.owner === 'you') return 500 + p.dev * 350 + p.fort * 400 + G.b.wall * 40; return 300 + p.dev * 200 + p.fort * 250; }
function milTroops(p) { const m = Math.max(0, p.mil || 0); return fullTroops({ spear: Math.round(m * .55), archer: Math.round(m * .35), rider: Math.round(m * .1) }); }
function defenderSide(p) {
  const k = p.owner && p.owner !== 'you' ? kingdomById(p.owner) : null, mil = milTroops(p), gar = {}, tr = {};
  for (const t of TT) gar[t] = k ? Math.floor((k.troops[t] || 0) * (p.seat ? .6 : .18)) : 0;
  for (const t of TT) tr[t] = (mil[t] || 0) + gar[t];
  const S = makeSide(p.owner || 'camp', tr, null); S.isCity = p.fort > 0;
  S.def *= 1 + p.fort * .15 + (PTYPE[p.type].def || 0) + (p.choke ? .1 : 0) + (p.owner === 'you' ? .02 * G.b.wall + (DOCTRINE[G.world.doctrine].def || 0) : 0);
  return { S, mil, gar, tr, k };
}
function defLosses(p, D, res) {
  const t0 = sum(D.tr), t1 = sum(res.d1), f = t0 ? t1 / t0 : 1; p.mil = Math.round((p.mil || 0) * f);
  if (D.k) for (const t of TT) { const s = res.d0[t] ? res.d1[t] / res.d0[t] : 1, lost = Math.round(D.gar[t] * (1 - s)); D.k.troops[t] = Math.max(0, D.k.troops[t] - lost); }
}
const hostPos = h => bez(h, h.p);
function hostArrive(h) {
  const W = G.world, p = provById(h.tp), k = kingdomById(h.owner);
  if (!p || !k) return hostRetreat(h);
  if (p.owner === h.owner) { const sg = p.siege && W.hosts.find(x => x.id === p.siege.host); return sg && sg.owner !== h.owner ? hostClash(h, sg, p) : hostRetreat(h); }
  if (p.seat || (p.owner && !atWar(h.owner, p.owner))) return hostRetreat(h);
  if (p.owner === 'you' && W.offline) { h.phase = 'hold'; return; }
  if (p.siege) { const sg = W.hosts.find(x => x.id === p.siege.host); if (sg && sg.owner === h.owner) { for (const t of TT) sg.troops[t] += h.troops[t]; W.hosts.splice(W.hosts.indexOf(h), 1); freeGen(h); return; } if (sg && atWar(h.owner, sg.owner)) return hostClash(h, sg, p); return hostRetreat(h); }
  const D = defenderSide(p), g = genById(h.gen), A = applyGen(makeSide(h.owner, h.troops, 'ai'), g);
  const res = battle(A, D.S); h.troops = res.a1; defLosses(p, D, res);
  const t = p.owner && tieOf(h.owner, p.owner); if (t && t.war) t.war.last = W.clock;
  if (g) { genXP(g, res.win ? 160 : 60); res.win ? g.wins++ : g.losses++; g.renown += res.win ? 1 : 0; }
  if (p.owner === 'you') youBattle(h, p, res, false);
  if (res.win) {
    h.phase = 'siege'; W.stats.sieges++;
    p.siege = { by: h.owner, host: h.id, start: W.clock, end: W.clock + 45 + p.fort * 40 + (p.choke ? 25 : 0) };
    wlog(p.owner === 'you' ? 'you' : 'siege', `${k.name}${g ? ` under ${g.name}` : ''} lays siege to ${p.name}${p.owner && p.owner !== 'you' ? ` in ${nameOf(p.owner)}` : p.owner ? '' : ', a free province'}.`, p.owner === 'you' ? '#ff6b5e' : k.color, p.owner === 'you' ? 3 : 1, [h.owner, p.owner]);
    if (p.owner === 'you') addDecision('siege', { prov: p.id, host: h.id, by: h.owner });
  } else { hostRetreat(h); if (p.owner === 'you') wlog('you', `${p.name}'s levies throw back the ${k.short} host!`, '#72e3a6', 2, ['you', h.owner]); }
}
// a host meets a host: relief armies, rival besiegers, or your own march
function hostClash(h, foe, p) {
  const W = G.world, gA = genById(h.gen), gD = genById(foe.gen);
  const res = battle(applyGen(makeSide(h.owner, h.troops, 'ai'), gA), applyGen(makeSide(foe.owner, foe.troops, 'ai'), gD));
  h.troops = res.a1; foe.troops = res.d1;
  if (gA) { genXP(gA, 120); res.win ? gA.wins++ : gA.losses++; } if (gD) { genXP(gD, 120); res.win ? gD.losses++ : gD.wins++; }
  if (res.win) { if (p.siege && p.siege.host === foe.id) { p.siege = null; wlog('siege', `${nameOf(h.owner)} breaks the siege of ${p.name}.`, colOf(h.owner), 1, [h.owner, foe.owner]); } hostRetreat(foe); }
  hostRetreat(h);
}
function hostRetreat(h) { const W = G.world; if (sum(h.troops) < 40) { const i = W.hosts.indexOf(h); if (i >= 0) W.hosts.splice(i, 1); freeGen(h); return; } h.phase = 'home'; const p = provById(h.tp); if (p && p.siege && p.siege.host === h.id) p.siege = null; }
function hostHome(h) { const W = G.world, k = kingdomById(h.owner); if (k) for (const t of TT) k.troops[t] += h.troops[t] || 0; W.hosts.splice(W.hosts.indexOf(h), 1); freeGen(h); }
function freeGen(h) { const g = genById(h.gen); if (g && g.busy === h.id) g.busy = null; }
function capture(p, who, h) {
  const W = G.world, old = p.owner; p.owner = who; p.siege = null; p.rebel = null; p.unrest = clamp(p.unrest + (p.core === who ? 10 : 45), 0, 100); p.mil = Math.round((p.mil || 0) * .25); p.fort = Math.max(0, p.fort - 1);
  W.mapDirty = true; W.stats.captures++;
  if (old) { const t = tieOf(old, who); t.griev = clamp(t.griev + (p.core === old ? 30 : 18), 0, 100); if (t.war && t.war.sc) { t.war.sc[who] = (t.war.sc[who] || 0) + (p.choke || p.mkt ? 2 : 1); t.war.last = W.clock; } }
  const g = h && genById(h.gen); if (g) { genXP(g, 300); g.renown += 3; }
  if (h) hostRetreat(h);
  wlog(who === 'you' || old === 'you' ? 'you' : 'siege', `${p.name} falls to ${nameOf(who)}${old ? `, taken from ${nameOf(old)}` : ''}${g ? `. ${g.name}'s name is sung` : ''}.`, old === 'you' ? '#ff6b5e' : colOf(who), old === 'you' || who === 'you' ? 3 : 2, [who, old]);
  if (old && old !== 'you') checkSubmission(old, who);
}
function checkSubmission(loser, winner) {
  const L = kingdomById(loser); if (!L || !L.civ || L.civ.overlord || !atWar(loser, winner)) return;
  if (provsOf(loser).length > 2 || powOf(loser) > powOf(winner) * .35) return;
  if (winner === 'you') return addDecision('vassal', { realm: loser });
  makePeace(loser, winner, 'on bended knee'); L.civ.overlord = winner;
  wlog('politics', `${L.name} bends the knee and becomes a vassal of ${nameOf(winner)}.`, colOf(winner), 2, [loser, winner]);
}
// battles in your lands get a report in your Chronicle
function youBattle(h, p, res, relief) {
  const k = kingdomById(h.owner), g = genById(h.gen);
  if (g) { g.vsYou++; if (res.win) g.beatYou++; else g.lostToYou++; }
  const m = { owner: h.owner, cmd: 'ai', troops: res.a1, _ward: null };
  makeReport(m, { kind: 'prov', name: p.name, color: '#f2c14e', troops: {} }, res, {}, []);
  const rep = G.reports[0]; if (rep) { rep.title = `Defense of ${p.name}`; rep.att.warlord = g ? `${g.name}, general of ${k.short}` : k.warlord; }
}

/* ---------- provinces: militia, unrest, sieges, rebellion ---------- */
function provStep(dt) {
  const W = G.world;
  for (const p of W.provs) {
    const cap = milCap(p); p.mil = Math.min(cap, (p.mil || 0) + cap * .004 * dt);
    if (p.siege) {
      const h = W.hosts.find(x => x.id === p.siege.host);
      if (!h || h.phase !== 'siege') p.siege = null;
      else if (p.owner === 'you' && W.offline) p.siege.end += dt;   // your sieges pause while you are away
      else if (W.clock >= p.siege.end) capture(p, h.owner, h);
    }
    if (!p.owner) { p.unrest = Math.max(0, p.unrest - .05 * dt); continue; }
    const o = p.owner === 'you' ? null : kingdomById(p.owner), c = o && o.civ;
    const seat = G.kingdoms.find(k => k.id === p.owner), far = seat ? clamp((dist(p.x, p.y, seat.x, seat.y) - 220 * WKS) / (25 * WKS), 0, 14) : 0;
    let tgt = 8 + far + (p.core && p.core !== p.owner ? 30 : 0) + overext(p.owner) * 45 - p.dev * 3 - p.fort * 2;
    if (c) tgt += c.weary / 5 + (c.famine ? 20 : 0) + (c.civil ? 15 : 0) - (c.ruler.traits.includes('just') ? 6 : 0) + (c.ruler.traits.includes('cruel') ? 6 : 0);
    else tgt += (G.honor < -10 ? 6 : 0) - (W.doctrine === 'imperial' ? 0 : 3);
    p.unrest = clamp(p.unrest + (tgt - p.unrest) * .003 * dt, 0, 100);
  }
}
function revolt(p) {
  const W = G.world, old = p.owner, core = p.core && p.core !== old && kingdomById(p.core) && p.adj.some(j => W.provs[j].owner === p.core) ? p.core : null;
  W.stats.rebellions++; W.mapDirty = true; p.siege = null;
  if (core) { p.owner = core; p.unrest = 30; tieOf(old, core).griev = clamp(tieOf(old, core).griev + 15, 0, 100); wlog(old === 'you' ? 'you' : 'rebellion', `${p.name} rises against ${nameOf(old)} and returns to ${nameOf(core)}.`, '#ffb070', 2, [old, core]); return; }
  p.owner = null; p.rebel = `Free ${p.name}`; p.mil = milCap(p) * 1.2; p.unrest = 0;
  wlog(old === 'you' ? 'you' : 'rebellion', `Rebels seize ${p.name}; ${nameOf(old)} has lost it.`, '#ffb070', 2, [old]);
  if (old !== 'you' && p.adj.some(j => W.provs[j].owner === 'you')) addDecision('rebels', { prov: p.id });
}

/* ---------- rulers, successions, civil wars, collapse ---------- */
const DEATHS = ['dies in their sleep', 'falls from the saddle on a winter hunt', 'is laid to rest after a long reign', 'abdicates and retires to a hermitage', 'succumbs to a fever'];
function succession(k, cause) {
  const W = G.world, c = k.civ, old = c.ruler, h = c.heir || makeRuler(k, true);
  const legit = clamp(42 + wRand() * 30 + (h.traits.includes('charismatic') ? 12 : 0) + (h.traits.includes('zealous') ? 6 : 0) + (c.stab - 50) / 3, 10, 95);
  c.ruler = { ...h, legit, since: W.clock }; c.heir = makeRuler(k, true); k.warlord = `${civOf(k).title} ${c.ruler.name}`; W.stats.successions++;
  wlog('succession', `${old.name} ${cause}. ${c.ruler.name} (${c.ruler.traits.map(t => LTRAIT[t].name).join(', ')}) now rules ${k.name}.`, '#e8d9a8', 2, [k.id]);
  for (const o of G.kingdoms) if (o.id !== k.id) { const t = tieOf(k.id, o.id); t.trust *= .6; }
  if (!c.civil && wRand() < (1 - legit / 100) * .55 + (c.stab < 40 ? .2 : 0)) civilWar(k);
  if (c.ruler.traits.includes('cruel') || wRand() < .2) exileGeneral(k, 'falls out of favour with the new ruler');
}
function civilWar(k) {
  const W = G.world, c = k.civ, name = `${wPick(civOf(k).given)} ${wPick(['the Claimant', 'of the Old Line', 'the Elder', 'Oathkeeper'])}`, tr = {};
  for (const t of TT) { tr[t] = Math.floor(k.troops[t] * .35); k.troops[t] -= tr[t]; }
  c.civil = { name, troops: tr, p0: troopPower(tr), since: W.clock, back: null }; W.stats.civil++;
  wlog('succession', `Civil war in ${k.name}: ${name} contests ${c.ruler.name}'s right to rule.`, '#ff9f5e', 2, [k.id]);
  if (intelOf(k) >= 20) addDecision('succession', { realm: k.id, claimant: name });
}
function civilStep(k) {
  const W = G.world, c = k.civ, cw = c.civil, lp = troopPower(k.troops) * (cw.back === 'crown' ? 1.25 : 1), pp = troopPower(cw.troops) * (cw.back === 'pretender' ? 1.25 : 1);
  const fl = clamp(pp / Math.max(1, lp + pp) * .12, .01, .2), fp = clamp(lp / Math.max(1, lp + pp) * .12, .01, .2);
  for (const t of TT) { k.troops[t] = Math.floor(k.troops[t] * (1 - fl)); cw.troops[t] = Math.floor(cw.troops[t] * (1 - fp)); }
  const np = troopPower(cw.troops), nl = troopPower(k.troops), you = cw.back;
  if (np < cw.p0 * .15 || (W.clock - cw.since > 1.5 * DAY && nl > np)) {
    c.civil = null; c.ruler.legit = clamp(c.ruler.legit + 15, 0, 100);
    wlog('succession', `${c.ruler.name} crushes the rising of ${cw.name}. ${k.name} is whole again.`, '#e8d9a8', 2, [k.id]);
    if (you) { const t = tieOf(k.id, 'you'); if (you === 'crown') { t.trust = clamp(t.trust + 25, -100, 100); addRel(k, 15); } else { t.griev = clamp(t.griev + 25, 0, 100); addRel(k, -20); } }
  } else if (nl < np * .7 || W.clock - cw.since > 1.5 * DAY) {
    for (const t of TT) k.troops[t] += cw.troops[t];
    const old = c.ruler; c.civil = null; c.ruler = { name: cw.name, given: cw.name.split(' ')[0], age: 30 + Math.floor(wRand() * 20), traits: [wPick(['bold', 'ambitious', 'cruel', 'charismatic']), wPick(['greedy', 'just', 'zealous', 'frugal'])].filter((v, i, a) => a.indexOf(v) === i), legit: 40, since: W.clock };
    k.warlord = `${civOf(k).title} ${c.ruler.name}`;
    wlog('succession', `${cw.name} takes the throne of ${k.name}; ${old.name} flees into exile.`, '#ff9f5e', 2, [k.id]);
    if (you) { const t = tieOf(k.id, 'you'); if (you === 'pretender') { t.trust = clamp(t.trust + 40, -100, 100); addRel(k, 25); } else { t.griev = clamp(t.griev + 25, 0, 100); addRel(k, -20); } }
    exileGeneral(k, 'refuses to serve the usurper');
  }
}
function exileGeneral(k, why) {
  const W = G.world, g = W.gens.find(x => x.realm === k.id && x.status === 'serving' && !x.busy); if (!g) return;
  g.status = 'free'; g.freeAt = W.clock;
  wlog('politics', `${g.name}, general of ${k.short}, ${why} and leaves their service.`, '#e8d9a8', 1, [k.id]);
  if (!W.recruits.some(o => o.gen === g.id)) addDecision('general', { gen: g.id });
  makeGeneral(k, Math.max(1, g.lvl - 4));
}
function collapse(k) {
  const W = G.world, c = k.civ; c.collapsed = W.clock;
  for (const o of G.kingdoms) if (o.id !== k.id && atWar(k.id, o.id)) makePeace(k.id, o.id, 'as the realm falls apart');
  for (const o of G.kingdoms) if (o.id !== k.id) tieOf(k.id, o.id).truce = W.clock + 4 * DAY;
  wlog('rebellion', `${k.name} collapses into its last stronghold. Its neighbours swear to leave the remnant in peace for a time.`, '#ffb070', 3, [k.id]);
  exileGeneral(k, 'abandons the failing realm');
  const r = makeRuler(k); c.ruler = { ...r, legit: 55 }; c.stab = 45; c.weary = 0; k.warlord = `${civOf(k).title} ${c.ruler.name}`;
  for (const t of TT) k.troops[t] = Math.max(k.troops[t], 600);
}

/* ---------- diplomacy between all crowns ---------- */
function politicsStep() {
  const W = G.world, list = G.kingdoms, D = DOCTRINE[W.doctrine];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i].id, b = list[j].id, t = tieOf(a, b), yk = youPair(a, b);
    if (yk) {   // keep the war record in step with the stance you see
      if (yk.stance === 'war' && !t.war) t.war = { since: W.clock, att: yk.provoked ? 'you' : yk.id, def: yk.provoked ? yk.id : 'you', why: '', sc: { you: 0, [yk.id]: 0 }, last: W.clock };
      if (yk.stance !== 'war' && t.war) { t.war = null; t.truce = W.clock + 2 * DAY; }
    }
    const disputed = W.provs.filter(p => (p.owner === a && p.core === b) || (p.owner === b && p.core === a)).length;
    const tgtT = (borders(a, b) ? 16 : 3) + disputed * 12 + (yk ? D.tension : 0) + (W.coal && (W.coal.vs === a || W.coal.vs === b) ? 20 : 0);
    t.tension = clamp(t.tension + (tgtT - t.tension) * .1, 0, 100);
    t.griev = clamp(t.griev - (t.truce > W.clock ? .8 : .35), 0, 100);
    const tr = trading(a, b), mul = yk && W.doctrine === 'collective' ? D.trust : 1;
    t.trust = clamp(t.trust + ((tr ? .5 : 0) + (pacted(a, b) ? .7 * mul : 0) - (atWar(a, b) ? 2 : 0) - .1 * Math.sign(t.trust)), -100, 100);
    t.inter = clamp(t.inter + (tr ? .7 * (yk ? D.trade : 1) : -.3), 0, 100);
    const ra = clamp(20 * Math.log2(Math.max(.05, powOf(b) / Math.max(1, powOf(a)))), -40, 40);
    t.respect = clamp(t.respect + ((yk ? Math.abs(ra) + D.respect : Math.abs(ra) * .5) - t.respect) * .08, -100, 100);
    if (!yk) {
      if (t.ally && standing(a, b) < -10) { t.ally = false; wlog('politics', `The alliance of ${shortOf(a)} and ${shortOf(b)} breaks apart.`, '#bdb49e', 1, [a, b]); }
      if (t.trade && standing(a, b) < -35 && !t.war) { t.trade = false; wlog('economy', `${shortOf(a)} embargoes the merchants of ${shortOf(b)}.`, '#ffb070', 1, [a, b]); }
    }
    if (t.war) {   // no pointless forever-wars
      const age = W.clock - t.war.since, A = kingdomById(a), B = kingdomById(b);
      if (age > 5 * DAY || W.clock - (t.war.last || t.war.since) > 2 * DAY && age > DAY || (A && A.civ && B && B.civ && A.civ.weary > 85 && B.civ.weary > 85)) {
        // with you: an envoy sues for peace; while you are away nobody can answer, so the war simply burns out
        if (yk) { if (W.offline) makePeace(a, b, 'exhausted while ' + CN() + '\'s court was away'); else if (W.clock - (t.war.envoy || 0) > DAY) { t.war.envoy = W.clock; spawnEnvoy(yk.id); } }
        else makePeace(a, b, 'exhausted by the long war');
      }
    }
  }
  // coalitions gather against a hegemon
  const heg = list.find(k => shareOf(k.id) >= .34);
  if (heg && !W.coal) {
    const mem = list.filter(k => k.id !== heg.id && k.id !== 'you' && standing(k.id, heg.id) < 30).map(k => k.id);
    if (mem.length >= 2) {
      W.coal = { vs: heg.id, members: mem, since: W.clock };
      for (const a of mem) for (const b of mem) if (a < b && !atWar(a, b)) { const t = tieOf(a, b); t.trust = clamp(t.trust + 20, -100, 100); t.ally = true; t.pact = true; }
      wlog(heg.id === 'you' ? 'you' : 'politics', `The Reach unites against ${nameOf(heg.id)}: ${mem.map(shortOf).join(', ')} form a coalition.`, '#ffb070', 3, [heg.id, ...mem]);
      if (heg.id !== 'you') { addDecision('coalition', { vs: heg.id }); if (mem.reduce((s, m) => s + powOf(m), 0) > powOf(heg.id) * .9) for (const m of mem) if (!atWar(m, heg.id) && tieOf(m, heg.id).truce < W.clock) declareWar(m, heg.id, 'with the coalition'); }
    }
  } else if (W.coal && shareOf(W.coal.vs) < .27) { wlog('politics', `With ${nameOf(W.coal.vs)} humbled, the coalition disbands.`, '#bdb49e', 2, [W.coal.vs]); W.coal = null; }
}
function historyStep(dt) {
  const W = G.world;
  for (const k of ais()) {
    const c = k.civ;
    c.ruler.age += dt / (365 * 86400); if (c.heir) c.heir.age += dt / (365 * 86400);   // rulers age with the real calendar
    const hz = .18 + Math.max(0, c.ruler.age - 52) * .04 + (c.stab < 25 ? .4 : 0);
    if (wRand() < hz * dt / YEAR) succession(k, c.stab < 25 && wRand() < .6 ? 'is overthrown in a palace coup' : wPick(DEATHS));
    if (c.civil) civilStep(k);
    if (provsOf(k.id).length <= 1 && troopPower(k.troops) < 1500 && W.clock - (c.collapsed || -1e9) > 4 * DAY) collapse(k);
    if (c.overlord && powOf(k.id) > powOf(c.overlord) * .7 && wRand() < .08) { const o = c.overlord; c.overlord = null; declareWar(k.id, o, 'to throw off the yoke'); }
    if (c.overlord && !kingdomById(c.overlord) && c.overlord !== 'you') c.overlord = null;
  }
  for (const p of W.provs) if (p.owner && !p.seat && !p.siege && p.unrest >= 70 && wRand() < .2) revolt(p);
  // crises and fortunes
  if (wRand() < .015) { const k = wPick(ais()); for (const t of TT) k.troops[t] = Math.floor(k.troops[t] * .92); const p = wPick(provsOf(k.id)); if (p) { p.dev = Math.max(1, p.dev - 1); p.unrest = clamp(p.unrest + 15, 0, 100); } wlog('rebellion', `Plague sweeps through ${k.name}${p ? ', emptying the villages of ' + p.name : ''}.`, '#ffb070', 2, [k.id]); }
  if (wRand() < .03 && W.mk.length) { const m = wPick(W.mk); m.disrupt = W.clock + DAY * .75; wlog('economy', `Bandits close the roads around ${m.name}; prices climb.`, '#ffb070', 1, []); }
  if (wRand() < .02) { const p = wPick(W.provs.filter(p => !p.seat)); if (p) { p.dev = Math.min(5, p.dev + 1); for (const j of p.adj) { const o = W.provs[j].owner; if (o && o !== p.owner && p.owner) { const t = tieOf(o, p.owner); t.tension = clamp(t.tension + 8, 0, 100); } } wlog('economy', `A silver seam is struck in ${p.name}${p.owner ? ` (${shortOf(p.owner)})` : ''}; every neighbour covets it.`, '#ffd166', 1, [p.owner]); } }
  // no stagnation: a quiet Reach throws up a border incident
  if (W.clock - (W.lastMajor || 0) > 1.5 * DAY) {
    let best = null, bv = -1; for (const a of ais()) for (const b of ais()) if (a.id < b.id && borders(a.id, b.id)) { const t = tieOf(a.id, b.id); if (t.tension + t.griev > bv) { bv = t.tension + t.griev; best = [a, b]; } }
    if (best) { const t = tieOf(best[0].id, best[1].id); t.tension = clamp(t.tension + 25, 0, 100); t.griev = clamp(t.griev + 15, 0, 100); wlog('politics', `A border incident between ${best[0].short} and ${best[1].short} leaves blood on both banks of the river.`, '#ff9f5e', 2, [best[0].id, best[1].id]); }
  }
  // your spies may be discovered
  for (const id in W.spies) if (W.spies[id] > 0 && wRand() < .006 * W.spies[id]) { W.spies[id]--; const t = tieOf(id, 'you'); t.griev = clamp(t.griev + 10, 0, 100); wlog('you', `Your agents in ${nameOf(id)} are unmasked. They will not forget it.`, '#ff9f5e', 2, [id, 'you']); }
}

/* ---------- markets, caravans, contracts ---------- */
function nearestMarket(x, y) { const W = G.world; let b = null, bd = 1e9; for (const m of W.mk) { const p = W.provs[m.prov], d = dist(x, y, p.x, p.y); if (d < bd) { bd = d; b = m; } } return b; }
function marketStep() {
  const W = G.world, s = season();
  for (const m of W.mk) {
    const near = G.kingdoms.filter(k => nearestMarket(k.x, k.y) === m);
    for (const r of MRES) {
      let d = 0;
      for (const k of near) { if (anyWar(k.id)) d += r === 'food' ? .03 : r === 'wood' ? .02 : .012; if (k.civ && k.civ.famine && r === 'food') d += .05; }
      if (r === 'food') d += s === 2 ? -.03 : s === 3 ? .03 : 0;
      if (m.disrupt > W.clock) d += .02;
      m.px[r] = clamp(m.px[r] + d * .5 + (1 - m.px[r]) * .05 + (wRand() - .5) * .03, .5, 2.6);
    }
    if (Math.floor(W.clock / 60) !== Math.floor((W.clock - 15) / 60)) for (const r of MRES) { m.hist[r].push(+m.px[r].toFixed(3)); if (m.hist[r].length > 24) m.hist[r].shift(); }
  }
}
function spawnCaravan(owner, from, to, kind, extra = {}) {
  const W = G.world, dx = to.x - from.x, dy = to.y - from.y, L = Math.max(1, Math.hypot(dx, dy)), bd = (wRand() - .5) * .16 * L;
  W.cvs.push({ id: W.nid++, owner, kind, x0: from.x, y0: from.y, x1: to.x, y1: to.y, cx: (from.x + to.x) / 2 - dy / L * bd, cy: (from.y + to.y) / 2 + dx / L * bd, len: L * 1.03, p: 0, ...extra });
}
function caravanStep() {
  const W = G.world;
  if (W.cvs.length < 26) for (const a of G.kingdoms) for (const b of G.kingdoms) {
    if (a.id >= b.id || !trading(a.id, b.id)) continue;
    const you = a.id === 'you' || b.id === 'you', mult = you ? DOCTRINE[W.doctrine].trade : 1;
    if (wRand() < .09 * mult) { const [f, t] = wRand() < .5 ? [a, b] : [b, a]; spawnCaravan(f.id, f, t, 'trade', { to: t.id, val: Math.round(40 + G.t * .02) }); }
  }
  // merchants carry goods from cheap exchanges to dear ones
  if (W.mk.length > 1 && wRand() < .5) {
    let best = null, gap = .12;
    for (const a of W.mk) for (const b of W.mk) if (a !== b) for (const r of MRES) if (b.px[r] - a.px[r] > gap) { gap = b.px[r] - a.px[r]; best = [a, b, r]; }
    if (best) { const [a, b, r] = best, pa = W.provs[a.prov], pb = W.provs[b.prov]; spawnCaravan(pa.owner || 'free', pa, pb, 'merchant', { res: r, from: W.mk.indexOf(a), dest: W.mk.indexOf(b) }); }
  }
}
function moveCaravans(dt) {
  const W = G.world;
  for (const c of W.cvs.slice()) {
    c.p += 14 * roadMul(c.len) / c.len * dt;
    if (!c.chk || c.p - c.chk > .2) {   // raiders and bandits watch the roads
      c.chk = c.p; const [x, y] = bez(c, c.p);
      const raider = W.hosts.find(h => h.phase !== 'siege' && c.owner !== 'free' && atWar(h.owner, c.owner) && dist(...hostPos(h), x, y) < 70 * WKS);
      const m = nearestMarket(x, y), bandits = m && m.disrupt > W.clock && dist(x, y, W.provs[m.prov].x, W.provs[m.prov].y) < 160 * WKS && wRand() < .25;
      if (raider || bandits) {
        W.cvs.splice(W.cvs.indexOf(c), 1); W.stats.raids++;
        if (raider) { const k = kingdomById(raider.owner); if (k) k.res.gold += c.val || 200; }
        if (c.owner === 'you' || c.to === 'you') wlog('you', `${raider ? nameOf(raider.owner) + ' raiders' : 'Bandits'} seize a caravan bound for ${nameOf(c.to || 'you')}.`, '#ff9f5e', 1, ['you']);
        for (const mm of W.mk) for (const r of MRES) mm.px[r] = clamp(mm.px[r] + .01, .5, 2.6);
        continue;
      }
    }
    if (c.p >= 1) {
      W.cvs.splice(W.cvs.indexOf(c), 1); W.stats.caravans++;
      if (c.kind === 'trade') {
        const v = c.val || 100;
        if (c.to === 'you') { const g = Math.round(v * DOCTRINE[W.doctrine].trade); G.res.gold += g; W.tradeLog.unshift({ c: W.clock, from: c.owner, g }); if (W.tradeLog.length > 8) W.tradeLog.pop(); }
        else { const k = kingdomById(c.to); if (k) k.res.gold += v; }
        const t = tieOf(c.owner, c.to); if (t) t.inter = clamp(t.inter + 1, 0, 100);
      } else if (c.kind === 'merchant') { const a = W.mk[c.from], b = W.mk[c.dest]; if (a && b) { b.px[c.res] = clamp(b.px[c.res] - .05, .5, 2.6); a.px[c.res] = clamp(a.px[c.res] + .025, .5, 2.6); } }
    }
  }
}
const marketFee = m => Math.max(0, (.06 - (DOCTRINE[G.world.doctrine].fee || 0) - (G.world.provs[m.prov].owner === 'you' ? .02 : 0)) * (1 - Math.min(.6, realmMod('mfee'))));
function marketClosed(m) { const o = G.world.provs[m.prov].owner; return G.world.provs[m.prov].siege ? 'under siege' : o && o !== 'you' && atWar(o, 'you') ? `held by ${shortOf(o)}, your enemy` : null; }
const unitPrice = (m, r, buy) => RES_VALUE[r] / 4 * m.px[r] * (buy ? 1 + marketFee(m) : 1 - marketFee(m));
function marketTrade(mi, r, amt, buy) {
  const W = G.world, m = W.mk[mi]; if (!m) return 'No such exchange.';
  const why = marketClosed(m); if (why) return `${m.name} is ${why}.`;
  const g = Math.round(unitPrice(m, r, buy) * amt);
  if (buy) { if (G.res.gold < g) return `You need ${fmt(g)} Gold.`; G.res.gold -= g; G.res[r] += amt; }
  else { if (G.res[r] < amt) return `Not enough ${RES_NAME[r]}.`; G.res[r] -= amt; G.res.gold += g; }
  m.px[r] = clamp(m.px[r] + (buy ? 1 : -1) * amt / 250000, .5, 2.6);
  notify(`${buy ? 'Bought' : 'Sold'} ${fmt(amt)} ${RES_NAME[r]} for ${fmt(g)} Gold at ${m.name}`, 'good'); return null;
}
function contractStep() {
  const W = G.world; W.contracts = W.contracts.filter(c => c.until > W.clock);
  if (W.clock < W.nextC || W.contracts.length >= 3) return; W.nextC = W.clock + 150 + wRand() * 150;
  const k = wPick(ais().filter(k => !atWar(k.id, 'you') && !W.sanc[k.id])); if (!k) return;
  const r = MRES.slice().sort((a, b) => k.res[a] - k.res[b])[0], amt = Math.round((2000 + G.t * 1.2) / 500) * 500, m = nearestMarket(k.x, k.y);
  W.contracts.push({ id: W.nid++, from: k.id, res: r, amt, pay: Math.round(amt * RES_VALUE[r] / 4 * (m ? m.px[r] : 1) * 1.4), until: W.clock + DAY });
}
function fulfil(id, steward) {
  const W = G.world, c = W.contracts.find(x => x.id === id); if (!c) return 'That contract has lapsed.';
  if (G.res[c.res] < c.amt) return `You need ${fmt(c.amt)} ${RES_NAME[c.res]}.`;
  const k = kingdomById(c.from); G.res[c.res] -= c.amt; G.res.gold += c.pay; if (k) k.res[c.res] += c.amt;
  const t = tieOf(c.from, 'you'); t.trust = clamp(t.trust + 5, -100, 100); t.inter = clamp(t.inter + 6, 0, 100); if (k) addRel(k, 3);
  W.contracts.splice(W.contracts.indexOf(c), 1);
  wlog('economy', `${steward ? 'Your steward delivers' : 'You deliver'} ${fmt(c.amt)} ${RES_NAME[c.res]} to ${nameOf(c.from)} for ${fmt(c.pay)} Gold.`, '#ffd166', 1, ['you', c.from]); return null;
}

/* ---------- intelligence ---------- */
function intelOf(k) {
  if (!k || k.id === 'you' || G.dev.reveal) return 100; const W = G.world;
  return clamp(12 + Math.min(45, G.b.watchtower * 6) + (k.stance === 'alliance' ? 40 : k.stance === 'pact' ? 15 : 0) + (k.trade ? 12 : 0) + (W.spies[k.id] || 0) * 15 + (DOCTRINE[W.doctrine].intel || 0) + (k.civ && k.civ.overlord === 'you' ? 30 : 0), 0, 100);
}
function est(v, I, salt) {
  if (I >= 70) return `<b>${fmt(v)}</b><i class="wcf" title="Confirmed by your agents">✓</i>`;
  if (I >= 35) { const f = 1 + (hash01(salt + Math.floor(G.world.clock / 120)) - .5) * .3; return `<b>~${fmt(Math.round(v * f / 100) * 100)}</b><i class="wes" title="Estimated">est.</i>`; }
  if (I >= 15) return `<b>${fmt(Math.round(v * .6 / 100) * 100)}–${fmt(Math.round(v * 1.5 / 100) * 100)}</b><i class="wes" title="A rough guess">?</i>`;
  return '<b>unknown</b>';
}

/* ---------- Crown Decisions: only the exceptional reaches you ---------- */
const DEC = {
  siege: { title: d => `The siege of ${provById(d.prov).name}`, text: d => `${nameOf(d.by)} besieges ${provById(d.prov).name}. Unless relieved, it falls in ${fmtT(Math.max(0, (provById(d.prov).siege || { end: 0 }).end - G.world.clock))}.`,
    opts: d => [['relief', 'Send a relief force'], ['ransom', `Pay them to withdraw · ${fmt(ransomOf(d))} Gold`], ['hold', 'Trust the walls']], def: () => 'hold', safe: 'hold' },
  warcall: { title: d => `${nameOf(d.ally)} calls on you`, text: d => `Your ally ${nameOf(d.ally)} has been attacked by ${nameOf(d.foe)} and asks you to honour the alliance.`,
    opts: () => [['join', 'Join the war'], ['decline', 'Stay out of it']], def: () => G.world.doctrine === 'collective' ? 'join' : 'decline', safe: 'decline' },
  coalition: { title: d => `A coalition against ${nameOf(d.vs)}`, text: d => `${nameOf(d.vs)} holds over a third of the Reach. The other crowns invite you to stand with them.`,
    opts: () => [['join', 'Join the coalition'], ['decline', 'Stay out']], def: () => G.world.doctrine === 'collective' ? 'join' : 'decline', safe: 'decline' },
  vassal: { title: d => `${nameOf(d.realm)} offers fealty`, text: d => `Broken in war, ${nameOf(d.realm)} offers to become your vassal: peace, a share of its gold, and its sword at your side.`,
    opts: () => [['accept', 'Accept their fealty'], ['decline', 'Refuse']], def: () => 'accept', safe: 'accept' },
  rebels: { title: d => `${provById(d.prov).name} asks for your protection`, text: d => `The rebels of ${provById(d.prov).name} want to join ${CN()}. Accepting angers the crown they threw off.`,
    opts: () => [['annex', 'Annex the province'], ['decline', 'Leave them be']], def: () => G.world.doctrine === 'imperial' ? 'annex' : 'decline', safe: 'decline' },
  general: { title: d => `${genById(d.gen).name} seeks service`, text: d => { const g = genById(d.gen); return `A level ${g.lvl} general, once of ${nameOf(g.realm)} (${g.wins} victories, ${g.losses} defeats), offers their sword.`; },
    opts: d => [['hire', `Hire them · ${fmt(hireCost(genById(d.gen)))} Gold`], ['decline', 'Let them go']], def: () => 'decline', safe: 'decline' },
  succession: { title: d => `Civil war in ${nameOf(d.realm)}`, text: d => `${d.claimant} contests ${kingdomById(d.realm).civ.ruler.name}'s crown. Backing the winner earns a friend.`,
    opts: () => [['crown', 'Back the crown · 1,200 Gold'], ['pretender', 'Back the claimant · 1,200 Gold'], ['stay', 'Stay out']], def: () => 'stay', safe: 'stay' },
};
const ransomOf = d => Math.round((1500 + G.t * .3) / 50) * 50;
const hireCost = g => 1500 + g.lvl * 250;
function addDecision(kind, data) {
  const W = G.world, key = kind + ':' + JSON.stringify(data); if (W.dec.some(d => d.key === key)) return;
  W.dec.push({ id: W.nid++, kind, data, key, at: W.clock, until: W.clock + DAY * .75 });
  if (!W.offline && !W.quiet) notify(`Crown Decision: ${DEC[kind].title(data)}`, kind === 'siege' ? 'bad' : 'info');
}
function decide(id, choice, auto) {
  const W = G.world, d = W.dec.find(x => x.id === id); if (!d) return 'That matter has passed.';
  const D = d.data, by = auto ? 'Your steward' : 'You';
  switch (d.kind + ':' + choice) {
    case 'siege:relief': { const p = provById(D.prov); W.dec.splice(W.dec.indexOf(d), 1); UI.sel = { kind: 'prov', id: p.id }; openMarch('attack'); return null; }
    case 'siege:ransom': { const c = ransomOf(D); if (G.res.gold < c) return `You need ${fmt(c)} Gold.`; const h = W.hosts.find(x => x.id === D.host); G.res.gold -= c; const k = kingdomById(D.by); if (k) k.res.gold += c; if (h) hostRetreat(h); wlog('you', `${by} pay${auto ? 's' : ''} ${fmt(c)} Gold; the ${shortOf(D.by)} host lifts the siege of ${provById(D.prov).name}.`, '#bdb49e', 2, ['you', D.by]); break; }
    case 'warcall:join': declareWar('you', D.foe, ''); tieOf('you', D.ally).trust += 15; wlog('you', `${by} honour${auto ? 's' : ''} the alliance and declare${auto ? 's' : ''} war on ${nameOf(D.foe)}.`, '#ff6b5e', 2, ['you', D.foe]); break;
    case 'warcall:decline': { const t = tieOf('you', D.ally); t.trust = clamp(t.trust - (W.offline ? 0 : 12), -100, 100); break; }
    case 'coalition:join': if (W.coal) { W.coal.members.push('you'); for (const m of W.coal.members) if (m !== 'you') { const k = kingdomById(m); if (k) addRel(k, 12); tieOf('you', m).trust += 15; } tieOf('you', W.coal.vs).griev += 20; wlog('you', `${CN()} joins the coalition against ${nameOf(W.coal.vs)}.`, '#72e3a6', 2, ['you', W.coal.vs]); } break;
    case 'vassal:accept': { const k = kingdomById(D.realm); makePeace('you', D.realm, 'on bended knee'); k.civ.overlord = 'you'; if (k.stance === 'neutral') setStance(k, 'pact'); wlog('you', `${k.name} becomes the vassal of ${CN()}.`, '#f2c14e', 3, ['you', k.id]); break; }
    case 'rebels:annex': { const p = provById(D.prov); if (p.owner) break; const old = p.core; capture(p, 'you'); p.unrest = 20; if (old && old !== 'you') tieOf(old, 'you').griev += 15; break; }
    case 'general:hire': { const g = genById(D.gen), c = hireCost(g); if (G.res.gold < c) return `You need ${fmt(c)} Gold.`; G.res.gold -= c; recruitGeneral(g); break; }
    case 'succession:crown': case 'succession:pretender': { const k = kingdomById(D.realm); if (!k.civ.civil) break; if (G.res.gold < 1200) return 'You need 1,200 Gold.'; G.res.gold -= 1200; k.civ.civil.back = choice; wlog('you', `${CN()} quietly backs the ${choice === 'crown' ? 'crown' : 'claimant'} in ${k.name}'s civil war.`, '#e8d9a8', 1, ['you', k.id]); break; }
  }
  const i = W.dec.indexOf(d); if (i >= 0) W.dec.splice(i, 1); return null;
}
function decisionStep() {
  const W = G.world;
  for (const d of W.dec.slice()) {
    const valid = d.kind === 'siege' ? !!(provById(d.data.prov) || {}).siege : d.kind === 'succession' ? !!kingdomById(d.data.realm).civ.civil : d.kind === 'general' ? genById(d.data.gen).status === 'free' : d.kind === 'rebels' ? !provById(d.data.prov).owner : d.kind === 'coalition' ? !!W.coal : true;
    if (!valid) { W.dec.splice(W.dec.indexOf(d), 1); continue; }
    if (W.clock < d.until) continue;
    let ch = W.deleg.decisions ? DEC[d.kind].def(d.data) : DEC[d.kind].safe;
    if (W.offline && ['join', 'hire', 'crown', 'pretender', 'ransom', 'annex'].includes(ch)) ch = DEC[d.kind].safe;   // never spend or start wars while you are away
    const label = (DEC[d.kind].opts(d.data).find(o => o[0] === ch) || [, ch])[1];
    if (decide(d.id, ch, true)) { W.dec.splice(W.dec.indexOf(d), 1); continue; }
    wlog('steward', `Your steward settles “${DEC[d.kind].title(d.data)}”: ${label.split(' · ')[0].toLowerCase()}.`, '#d9cfb8', 1, ['you']);
  }
}
function recruitGeneral(g) {
  const W = G.world, roads = { spear: ['vanguard', 'warlord'], archer: ['marksman', 'skirmish'], rider: ['cavalry', 'skirmish'], siege: ['siegecraft', 'warlord'] }[g.spec] || ['warlord', 'vanguard'];
  const fac = { vharr: 'vharr', sylv: 'sylvan', dusk: 'dusk', iron: 'iron' }[g.realm] || 'wander', h = hash01(g.id + g.name);
  const o = { id: 'fg_' + g.id, gen: g.id, name: g.name, title: `Once of ${shortOf(g.realm)}`, faction: fac, rarity: g.lvl >= 20 ? 3 : g.lvl >= 10 ? 2 : 1, spec: g.spec, trees: roads, glyph: { spear: 'shield', archer: 'bow', rider: 'horse', siege: 'hammer' }[g.spec] || 'star',
    color: colOf(g.realm), skin: Math.floor(h * 9), hair: ['short', 'long', 'braid', 'tail', 'bun'][Math.floor(h * 5)], hairCol: ['#120d0a', '#4a2d1a', '#2a1a12', '#c89a5a', '#9a9aa2'][Math.floor(h * 97) % 5], face: h < .5 ? 'm' : 'f', mark: '', persona: null,
    lore: `${g.name} served ${nameOf(g.realm)} for years: ${g.wins} victories, ${g.losses} defeats${g.vsYou ? `, and ${g.vsYou} battles against ${CN()} itself` : ''}. Now they ride under your banner.` };
  W.recruits.push(o); g.status = 'yours';
  if (!COMMANDERS.some(d => d.id === o.id)) COMMANDERS.push(customDef(o));
  G.cmds.push({ id: o.id, level: Math.min(36, Math.round(g.lvl * 1.2)), xp: 0, busy: false, stars: 1, tal: {}, builds: [], asc: 0, talV: typeof TALENT_V !== 'undefined' ? TALENT_V : 1 });
  if (typeof ensureProgression === 'function') ensureProgression();
  wlog('you', `${g.name} swears service to ${CN()}.`, '#f2c14e', 2, ['you', g.realm]);
}

/* ---------- your steward: answers routine envoys and contracts per your doctrine ---------- */
function stewardTick() {
  const W = G.world; if (!W.deleg.envoys && !W.deleg.contracts) return;
  if (W.deleg.envoys) for (const e of G.envoys.slice()) {
    const k = kingdomById(e.from); if (!k) continue;
    const exceptional = e.type === 'demand' || e.type === 'arms', ripe = exceptional ? G.t > e.at - 8 : G.t > e.at - 60;
    if (!ripe) continue;
    const yes = stewardSays(e); resolveEnvoy(e.id, yes);
    wlog(e.type === 'demand' || e.type === 'arms' ? 'you' : 'steward', `Your steward ${yes ? 'accepts' : 'declines'} ${k.short}'s envoy: ${envoyText(e).replace(/<[^>]+>/g, '').slice(0, 90)}`, '#d9cfb8', 1, ['you', k.id]);
  }
  if (W.deleg.contracts) for (const c of W.contracts.slice()) if (G.res[c.res] >= c.amt * 4) fulfil(c.id, true);
}
function stewardSays(e) {
  const d = G.world.doctrine, can = (r, a) => G.res[r] >= a * 3;
  switch (e.type) {
    case 'offerPact': return d !== 'imperial';
    case 'offerAlliance': return d === 'collective' || (d === 'commerce' && kingdomById(e.from).trade);
    case 'offerTrade': return d !== 'isolation';
    case 'demand': return can(e.res, e.amt) && (d === 'isolation' || d === 'commerce' || G.res[e.res] * .15 >= e.amt);
    case 'deal': return d === 'commerce' && can(e.giveRes, e.give);
    case 'peace': return true;
    case 'aid': return (d === 'collective' || d === 'commerce') && can(e.res, e.amt);
    case 'arms': return d === 'collective';
  }
  return false;
}

/* ---------- the clock ---------- */
function moveEntities(dt) {
  const W = G.world;
  for (const h of W.hosts.slice()) {
    if (h.phase === 'hold') { if (!W.offline) hostArrive(h); continue; }
    if (h.phase !== 'march' && h.phase !== 'home') continue;
    const v = hostSpeed(h) / h.len;
    if (h.phase === 'march') { h.p += v * dt; if (h.p >= 1) { h.p = 1; hostArrive(h); } }
    else { h.p -= v * dt; if (h.p <= 0) hostHome(h); }
  }
  moveCaravans(dt);
}
function simStep(dt) {
  const W = G.world; W.clock += dt;
  for (const k of ais()) econStep(k, dt);
  provStep(dt);
  if (!G.dev.aiPaused) for (const k of ais()) if (W.clock >= k.civ.council) { k.civ.council = W.clock + 35 + wRand() * 40; council(k); }
  const tick = n => Math.floor(W.clock / n) !== Math.floor((W.clock - dt) / n);
  if (tick(15)) { marketStep(); caravanStep(); contractStep(); }
  if (tick(30)) { politicsStep(); historyStep(30); decisionStep(); }
}
function worldTick(dt) {
  const W = G.world; if (!W || !W.provs) return;
  seeded(() => { moveEntities(dt); W.acc += dt; while (W.acc >= WSTEP) { W.acc -= WSTEP; simStep(WSTEP); } });
  if (!document.hidden) W.seen = W.clock;
  stewardTick();
}
// deterministic catch-up: the same save and the same absence always produce the same history
function worldCatchUp(away) {
  const W = G.world; if (!W || !W.provs) return null;
  const secs = Math.min(away, 8 * 3600), c0 = W.seen || W.clock, quiet = window.notify; W.offline = true; window.notify = () => { };
  try { seeded(() => { for (let t = 0; t < secs; t += WSTEP) { moveEntities(WSTEP); simStep(WSTEP); } }); }
  finally { W.offline = false; window.notify = quiet; }
  return { secs, fresh: W.chron.filter(e => e.c > c0) };
}

/* ---------- hooks into the rest of the game ---------- */
(function hook() {
  const _ep = ensureProgression; ensureProgression = function () { const r = _ep.apply(this, arguments); ensureWorld(); return r; };
  const _step = step; step = function (dt) { _step(dt); worldTick(dt); };
  // rivals grow from their economies now, not from the clock
  aiUpdate = function (dt) {
    for (const k of G.kingdoms) {
      if (k.id === 'you') continue;
      k.lvl = clamp(2 + Math.floor(G.t / 700), 2, 12);
      if (!G.world) { k.grow += dt * (.9 + G.t / 600) * k.aggr; while (k.grow >= 4) { k.grow -= 4; k.troops.spear += 4; } }
      if (G.dev.aiPaused) continue;
      const it = G.intents[k.id], out = G.marches.some(m => m.owner === k.id);
      if (!it && !out && G.t >= k.think) { k.think = G.t + 45 + Math.random() * 45; planAI(k); }
      if (it && G.t >= it.at) { delete G.intents[k.id]; launchAI(k, it); }
    }
  };
  const _plan = planAI; planAI = function (k, force) {
    if (force || !G.world || !k.civ) return _plan(k, force);
    if (!mayThreatenYou(k) || Math.random() > DOCTRINE[G.world.doctrine].threat) { const cd = k.youCd; k.youCd = Infinity; _plan(k); k.youCd = cd; return; }
    return _plan(k);
  };
  const _launch = launchAI; launchAI = function (k, it) {
    const n = G.marches.length; _launch(k, it); const m = G.marches[G.marches.length - 1];
    if (G.world && G.marches.length > n && m.owner === k.id) { const g = G.world.gens.find(g => g.realm === k.id && g.status === 'serving' && !g.busy); if (g) m.gen = g.id; if (it.tId === 'you' && g && g.vsYou >= 2) notify(`Your old rival ${g.name} leads the ${k.short} host.`, 'bad'); }
  };
  // aiStance and friends now read the living web of ties
  const _st = aiStance, _ro = aiRelOf, _sr = setAiRel;
  aiStance = (a, b) => !G.world || !G.world.ties ? _st(a, b) : atWar(a, b) ? 'war' : allied(a, b) ? 'alliance' : 'neutral';
  aiRelOf = (a, b) => !G.world || !G.world.ties ? _ro(a, b) : Math.round(standing(a, b));
  setAiRel = function (a, b, v) { if (!G.world || !G.world.ties) return _sr(a, b, v); const t = tieOf(a, b); if (!t) return; const d = v - standing(a, b); if (d < 0) t.griev = clamp(t.griev - d * .6, 0, 100); else t.trust = clamp(t.trust + d * .5, -100, 100); };
  worldPolitics = function () { };
  const _dip = dipUpdate; dipUpdate = function (dt) {
    _dip(dt); if (!G.world || !G.world.ties) return;
    for (const k of ais()) { const s = clamp(standing(k.id, 'you'), -40, 40); k.rel = clamp(k.rel + s * Math.min(1, dt * .0025), -100, 100); }
  };
  const _env = spawnEnvoy; spawnEnvoy = function (only) { if (G.world && G.world.doctrine === 'isolation' && Math.random() < .5) return null; if (G.world && only && G.world.sanc[only]) return null; return _env(only); };
  const _prod = prodRate; prodRate = function (r) { return _prod(r) * (1 + provBonus(r)); };
  const _ft = findTarget; findTarget = function (kind, id) {
    if (kind === 'prov') { const p = G.world && provById(id); return p ? provView(p) : null; }
    if (kind === 'host') { const h = G.world && G.world.hosts.find(x => x.id === id); if (!h) return null; const [x, y] = hostPos(h); return { kind: 'host', id: h.id, x, y, name: `${shortOf(h.owner)} host`, troops: h.troops, lvl: 3, ref: h }; }
    return _ft(kind, id);
  };
  let genCtx = null;
  // estimates (the Oracle) must see the same general a real battle would: run fn as if general id led the march
  window.withGen = (id, fn) => { const o = genCtx; genCtx = id && G.world ? genById(id) : null; try { return fn(); } finally { genCtx = o; } };
  window.genFor = k => { const g = G.world && G.world.gens.find(g => g.realm === k.id && g.status === 'serving' && !g.busy); return g ? g.id : null; };
  const _arr = arrive; arrive = function (m) {
    if (m.tKind === 'prov' || m.tKind === 'host') return arriveWorld(m);
    genCtx = m.gen ? genById(m.gen) : null; const defYou = m.tKind === 'city' && m.tId === 'you';
    if (defYou) G.world._defYou = true;
    try { return _arr(m); } finally { genCtx = null; if (G.world) G.world._defYou = false; }
  };
  const _ms = marchSide; marchSide = function (owner, troops, cmd, cmd2, tKind, terrain) { const S = _ms(owner, troops, cmd, cmd2, tKind, terrain); if (genCtx && owner !== 'you') applyGen(S, genCtx); return S; };
  const _mk = makeSide; makeSide = function (owner, troops, cmd, cmd2) { const S = _mk(owner, troops, cmd, cmd2); if (owner === 'you' && G.world && G.world._defYou && DOCTRINE[G.world.doctrine].def) S.def *= 1 + DOCTRINE[G.world.doctrine].def; return S; };
  const _rep = makeReport; makeReport = function (m, t, res, loot, helpers) {
    _rep(m, t, res, loot, helpers);
    const g = m.gen && G.world && genById(m.gen), rep = G.reports[0];
    if (g && rep) { rep.att.warlord = `${g.name}, general of ${shortOf(m.owner)}`; if (m.owner !== 'you' && t.id === 'you') { g.vsYou++; if (res.win) g.beatYou++; else g.lostToYou++; } genXP(g, 150); }
    if (m.owner === 'you' && t.kind === 'city' && t.id !== 'you' && G.world) G.world.youAgg = G.world.clock;
  };
  const _disp = dispatch; dispatch = function () {
    const M = UI.march, e = M && findTarget(M.tKind, M.tId);
    if (e && e.kind === 'prov' && e.ref.owner && e.ref.owner !== 'you' && kingdomById(e.ref.owner).stance !== 'war') DIP.war(e.ref.owner);
    if (e && e.kind === 'host' && kingdomById(e.ref.owner).stance !== 'war') DIP.war(e.ref.owner);
    return _disp();
  };
  const _off = offlineCatchUp; offlineCatchUp = function () {
    const last = G.prog && G.prog.lastReal, o = _off();
    if (last && G.world) { const away = Math.min(12 * 3600, (Date.now() - last) / 1000); if (away >= 120) { const w = worldCatchUp(away); if (w && o) o.world = sinceHTML(w.fresh, w.secs); else if (w && w.fresh.length) G.world.pendingSince = true; } }
    return o;
  };
})();
function provBonus(r) { if (!G.world || !G.world.provs) return 0; let v = 0; for (const p of G.world.provs) if (p.owner === 'you' && !p.seat && !p.siege) v += PTYPE[p.type].y[r] * (.5 + .25 * p.dev) * (1 - p.unrest / 200) * .03; return v; }
function provView(p) { return { kind: 'prov', id: p.id, x: p.x, y: p.y, name: p.name, troops: defenderSide(p).tr, lvl: 2 + p.fort * 2, color: colOf(p.owner), stance: p.owner && p.owner !== 'you' ? kingdomById(p.owner).stance : 'war', ref: p }; }
// your armies arriving at a province or at a host in the field
function arriveWorld(m) {
  const W = G.world, isHost = m.tKind === 'host', h0 = isHost ? W.hosts.find(x => x.id === m.tId) : null, p = isHost ? null : provById(m.tId);
  const back = msg => { m.phase = 'back'; if (msg) notify(msg); };
  if (isHost && (!h0 || dist(...hostPos(h0), m.x1, m.y1) > 90 * WKS)) return back('The host has moved on; your army turns home.');
  if (!isHost && !p) return back();
  const sg = p && p.siege && W.hosts.find(x => x.id === p.siege.host), foeHost = isHost ? h0 : sg && sg.owner !== 'you' ? sg : null;
  if (!foeHost && p.owner === 'you') return back(`${p.name} is already yours.`);
  if (!foeHost && p.seat) return back(`${p.name} is a capital. Lay siege to the city itself.`);
  const where = foeHost ? hostPos(foeHost) : [p.x, p.y], A = marchSide('you', m.troops, m.cmd, m.cmd2, foeHost ? 'camp' : 'city', terrainAt(...where));
  let D, foe;
  if (foeHost) { D = applyGen(makeSide(foeHost.owner, foeHost.troops, 'ai'), genById(foeHost.gen)); foe = foeHost.owner; }
  else { D = defenderSide(p); foe = p.owner; }
  const res = battle(A, foeHost ? D : D.S);
  if (typeof recordBattle === 'function' && m.cmd) { recordBattle(m.cmd, m.cmd2, res, { side: 'A', kind: 'city' }); if (m.cmd2) recordBattle(m.cmd2, m.cmd, res, { side: 'A', kind: 'city' }); }
  m.troops = res.a1; const lost = {}; for (const k of TT) lost[k] = (res.a0[k] || 0) - (res.a1[k] || 0); m._wound = woundTroops(lost, Math.min(.95, WOUND_SHARE.attack + (A.mend || 0)));
  if (m.cmd) { gainXP(m.cmd, res.win ? 600 : 180); if (m.cmd2) gainXP(m.cmd2, res.win ? 400 : 120); }
  if (foe) { W.youAgg = W.clock; const t = tieOf('you', foe); if (t && t.war) { t.war.last = W.clock; if (res.win) t.war.sc.you = (t.war.sc.you || 0) + (foeHost ? 1 : 0); } }
  if (foeHost) {
    foeHost.troops = res.d1; const g = genById(foeHost.gen); if (g) { g.vsYou++; if (res.win) { g.lostToYou++; g.losses++; } else { g.beatYou++; g.wins++; } }
    if (res.win) { if (p && p.siege) { p.siege = null; wlog('you', `Your army breaks the siege of ${p.name}!`, '#72e3a6', 2, ['you', foe]); } else wlog('you', `Your army scatters the ${shortOf(foe)} host in the field.`, '#72e3a6', 2, ['you', foe]); hostRetreat(foeHost); }
  } else {
    defLosses(p, D, res);
    if (res.win) capture(p, 'you');
  }
  makeReport(m, { kind: 'prov', name: foeHost ? `${shortOf(foe)} host${p ? ' at ' + p.name : ''}` : p.name, color: colOf(foe), troops: {} }, res, {}, []);
  m.loot = {}; m.phase = sum(m.troops) > 0 ? 'back' : 'dead';
  if (m.phase === 'dead') { G.marches.splice(G.marches.indexOf(m), 1); if (m.cmd) cmdState(m.cmd).busy = false; if (m.cmd2 && cmdState(m.cmd2)) cmdState(m.cmd2).busy = false; }
}
