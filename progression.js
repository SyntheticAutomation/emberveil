/* Emberveil: the long game. Commander recruitment (the Ember Altar), stars and
   talents, realm talent trees, tasks and chapters, the Steward's advice,
   festivals and weekly events, the Eternal Ladder, and the endgame (Ascension,
   Rift Sieges, Wonders, the Starborne Campaign, the Hall of Legends).
   No real money exists anywhere in this game: every currency is earned by playing. */

/* ================= event bus ================= */
const _subs = {};
function on(evt, fn) { (_subs[evt] ||= []).push(fn); }
function emit(evt, data = {}) {
  if (typeof G === 'undefined' || !G || !G.prog) return;
  const S = G.prog.stats;
  const inc = (k, v = 1) => S[k] = (S[k] || 0) + v;
  switch (evt) {
    case 'build': inc('built'); if (data.id === 'keep') onKeepLevel(data.level); break;
    case 'train': inc('trained', data.n); break;
    case 'promote': inc('promoted', data.n); break;
    case 'research': inc('research'); break;
    case 'campWin': inc('campWins'); break;
    case 'cityAttack': if (data.win) inc('cityWins'); break;
    case 'defend': if (data.win) inc('defends'); break;
    case 'gather': inc('gathered', data.amt); break;
    case 'envoy': inc('envoys'); break;
    case 'chart': inc('charted'); break;
    case 'ship': inc('ships'); break;
    case 'pull': inc('pulls', data.n); break;
  }
  eventPoints(evt, data);
  for (const f of _subs[evt] || []) try { f(data); } catch (e) { console.warn(e); }
  invalidateGuide();
}

/* ================= state ================= */
// daily things reset at local midnight, weekly things on Monday at local midnight
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayKey = () => ymd(new Date());
const weekStart = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const weekKey = () => 'w' + ymd(weekStart());
const nextWeekAt = () => { const x = weekStart(); x.setDate(x.getDate() + 7); return x.getTime(); };
const weekIndex = () => Math.round(weekStart().getTime() / 6048e5);
function migrateWeekKeys() {
  const P = G.prog, wk = weekKey(), old = k => typeof k === 'string' && !k.includes('-');
  if (P.ladder && old(P.ladder.week)) P.ladder.week = wk;
  if (P.weekly && old(P.weekly.week)) P.weekly.week = wk;
  if (P.events && P.events.week && old(P.events.week.key)) P.events.week.key = wk;
}
function ensureProgression() {
  const P = G.prog ||= {};
  // Healing Halls arrive already built (Lv 1) in every save, placed in the city layout
  if (G.b.infirmary == null) G.b.infirmary = 1; G.wounded ||= {};
  if (G.city && !G.city.items.some(i => i.kind === 'bld' && i.id === 'infirmary') && typeof citySpotFor === 'function') { const it = { kind: 'bld', id: 'infirmary', x: 0, y: 0, rot: 0, uid: G.city.uid++ }; const s = citySpotFor(it, 6, 6); if (s) { it.x = s.x; it.y = s.y; G.city.items.push(it); } }
  P.v ??= 1; P.created ??= Date.now(); P.stats ??= {}; P.esig ??= 30; P.csig ??= {}; P.pity ??= { epic: 0, leg: 0 }; P.met ??= {};
  P.realm ??= {}; P.rpSpent ??= 0; P.rpBonus ??= 0; P.chapters ??= {}; P.tasks ??= null; P.weekly ??= null; P.focus ??= 'balanced';
  P.tutSeen ??= {}; P.events ??= {}; P.tokens ??= 0; P.festDone ??= {}; P.outfits ??= []; P.asc ??= { shards: 0, lines: { spear: 0, archer: 0, rider: 0, siege: 0 } };
  P.wonders ??= {}; P.campaign ??= 0; P.ladder ??= { week: weekKey(), start: 0, paid: {} }; P.legends ??= {}; P.quests ??= {}; P.seasons ??= 0; P.lastSeason ??= season();
  P.history ??= []; P.titles ??= [];
  G.founded ??= P.created; migrateWeekKeys();
  if (G.b.vault == null) G.b.vault = 0;
  if (G.city && !G.city.items.some(i => i.kind === 'bld' && i.id === 'vault') && typeof citySpotFor === 'function') { const it = { kind: 'bld', id: 'vault', x: 0, y: 0, rot: 0, uid: G.city.uid++ }; const s = citySpotFor(it, 8, 20); if (s) { it.x = s.x; it.y = s.y; G.city.items.push(it); } }
  // every save gets the full troop table and its commanders get star/talent fields
  fullTroops(G.troops); for (const k of G.kingdoms) if (k.troops) fullTroops(k.troops); for (const c of G.camps) if (c.troops) fullTroops(c.troops);
  for (const m of G.marches) if (m.troops) fullTroops(m.troops);
  for (const c of G.cmds) { c.stars ??= 1; c.tal ??= {}; c.builds ??= [null, null, null]; c.asc ??= 0; P.met[c.id] = true; }
  { const n = typeof trimTalents === 'function' ? trimTalents() : 0; if (n) setTimeout(() => notify(`Talent points were rebalanced: every commander now earns exactly one full road by their top level. ${n} commander${n > 1 ? 's' : ''} had points above that; the extra came off the top of their road.`, 'good'), 1800); }
  { const n = migrateTalents(); if (n) setTimeout(() => notify(`Commander talents were redesigned as Journeys. Every talent point was returned: open a commander to choose their road.`, 'good'), 1500); }
  for (const k of ['build2', 'build3', 'build4']) G.q[k] ??= null;
  if (P.keepSeen === undefined) P.keepSeen = G.b.keep;
  ensureTasks(); _rm = null;
}

/* ================= commanders: altar, stars, levels ================= */
const STAR_COST = [0, 10, 20, 40, 80, 120];               // sigils to reach 2★ … 6★
// Rarity sets how high a commander can ever climb; stars unlock that height step by step.
const RARITY_MAX = [20, 30, 60, 80, 100];                  // Common, Uncommon, Rare, Epic, Legendary at 6★
const STAR_FRAC = [.4, .55, .7, .8, .9, 1];               // share of that maximum open at 1★ … 6★ (never below 20)
const LEVEL_CAP = [20, 30, 60, 80, 100];                   // kept for older code: the 6★ caps
const MAX_CMD_LEVEL = 100;
const EXCHANGE_RATE = [3, 6, 12, 25, 60];                  // Ember Sigils per commander sigil, by rarity
const ALTAR_ODDS = [44, 30, 18, 6.5, 1.5];
const PULL_COST = 10, PITY_EPIC = 30, PITY_LEG = 90;
// a call grants fragments (this commander's sigils), not the commander: 10 recruit them, then they raise stars.
// A guaranteed (pity) Epic or Legendary you don't own yet joins outright.
const FRAG_CALL = [5, 4, 3, 3, 3], FRAG_RECRUIT = 10;
// calls left until the guarantee; the next call when it is already due
const pityLeft = (cap, n) => Math.max(1, cap - n) === 1 ? 'next call' : cap - n;
const owned = id => !!cmdState(id);
// commanders who were already past their new cap when rarity caps arrived keep the level they earned (c.held)
const levelCap = c => { const s = Math.min(6, c.stars || 1), d = cmdDef(c.id), top = RARITY_MAX[d ? d.rarity : 0]; return Math.max(Math.min(20, top), Math.round(top * STAR_FRAC[s - 1]), c.held || 0); };
const rarityCapText = r => `${RARITY[r].name} commanders reach level ${RARITY_MAX[r]} at 6★ (${STAR_FRAC.map(f => Math.max(Math.min(20, RARITY_MAX[r]), Math.round(RARITY_MAX[r] * f))).join(' / ')} from 1★ to 6★).`;
// the strongest commander you field: marauders and rivals grow to meet it
const topCmdLevel = () => G.cmds.reduce((m, c) => Math.max(m, c.level), 1);
function festivalCmdAvailable(d) { if (!d.unlock.startsWith('festival:')) return true; return currentFestival() && currentFestival().id === d.unlock.split(':')[1]; }
function altarPool(r) { return COMMANDERS.filter(d => d.rarity === r && festivalCmdAvailable(d)); }
function rollRarity() {
  const P = G.prog;
  if (P.pity.leg + 1 >= PITY_LEG) return 4;
  if (P.pity.epic + 1 >= PITY_EPIC) return Math.random() < 1.5 / 8 ? 4 : 3;
  let r = Math.random() * 100; for (let i = 0; i < 5; i++) { if ((r -= ALTAR_ODDS[i]) <= 0) return i; } return 0;
}
function grantCommander(id, sigils = 0, why = '') {
  const P = G.prog, d = cmdDef(id); P.met[id] = true;
  if (owned(id)) { P.csig[id] = (P.csig[id] || 0) + (sigils || 10); return { id, dup: true, sigils: sigils || 10 }; }
  G.cmds.push({ id, level: 1, xp: 0, busy: false, stars: 1, tal: {}, builds: [], asc: 0, talV: TALENT_V });
  if (sigils) P.csig[id] = (P.csig[id] || 0) + sigils;
  annal(`${d.name}, ${d.title}, joins the Crown${why ? ' (' + why + ')' : ''}.`, RARITY[d.rarity].col);
  if (d.rarity >= 3) stewardTip('firstEpic', `${RARITY[d.rarity].name} commander!`, `${d.name} has joined you. Commanders gain stars from their own fragments (Altar calls and the Exchange), and each star raises their level cap and skill strength.`);
  return { id, dup: false };
}
function altarPull(n = 1) {
  const P = G.prog, cost = n === 10 ? PULL_COST * 9 : PULL_COST * n;
  if (P.esig < cost) return { err: `You need ${cost} Ember Sigils.` };
  P.esig -= cost; const out = [];
  for (let i = 0; i < n; i++) {
    const pityHit = (P.pity.leg + 1 >= PITY_LEG) || (P.pity.epic + 1 >= PITY_EPIC);
    const r = rollRarity(); P.pity.epic++; P.pity.leg++;
    if (r >= 3) P.pity.epic = 0; if (r === 4) P.pity.leg = 0;
    const pool = altarPool(r), fresh = pityHit ? pool.filter(x => !owned(x.id)) : [];
    const d = pick(fresh.length ? fresh : pool.length ? pool : altarPool(0));
    // an Epic or Legendary you don't have yet joins outright (guaranteed or not); lower rarities come as fragments
    if (d.rarity >= 3 && !owned(d.id)) { out.push({ ...grantCommander(d.id, 0, 'the Ember Altar'), rarity: d.rarity, pity: pityHit, joined: true }); continue; }
    const n = FRAG_CALL[d.rarity] || 3; P.met[d.id] = true; P.csig[d.id] = (P.csig[d.id] || 0) + n;
    let joined = false; if (!owned(d.id) && P.csig[d.id] >= FRAG_RECRUIT) { P.csig[d.id] -= FRAG_RECRUIT; grantCommander(d.id, 0, 'the Ember Altar'); joined = true; }
    out.push({ id: d.id, rarity: d.rarity, frag: n, joined, dup: owned(d.id) && !joined, have: P.csig[d.id] || 0 });
  }
  emit('pull', { n }); return { out };
}
function exchangeCost(id, n = 1) { return EXCHANGE_RATE[cmdDef(id).rarity] * n; }
function exchangeBuy(id, n) {
  const P = G.prog, c = exchangeCost(id, n); if (!P.met[id]) return 'You have not met this commander yet.';
  if (P.esig < c) return `You need ${c} Ember Sigils.`;
  P.esig -= c; P.csig[id] = (P.csig[id] || 0) + n;
  if (!owned(id) && P.csig[id] >= 10) { P.csig[id] -= 10; grantCommander(id, 0, 'the Sigil Exchange'); }
  return null;
}
function starUp(id) {
  const c = cmdState(id); if (!c) return 'Not recruited yet.'; if (c.stars >= 6) return 'Already 6 stars.';
  const need = STAR_COST[c.stars], have = G.prog.csig[id] || 0; if (have < need) return `Needs ${need} fragments (you have ${have}).`;
  G.prog.csig[id] = have - need; c.stars++; notify(`${cmdDef(id).name} reached ${c.stars}★`, 'good'); emit('star', { id, stars: c.stars });
  if (c.stars === 6) stewardTip('sixStar', 'Six stars!', `${cmdDef(id).name} is fully awakened: their ultimate is stronger and they can now take the Hall of Legends trial.`);
  return null;
}

/* ================= commander skills ================= */
const ARCH = {
  vanguard: { name: 'Vanguard', keys: ['spear_def', 'spear_atk', 'hp'], ks: ['def', 'hp', 'spear_def', 'def'], cap: 'hp', skills: ['Shieldwall', 'Hold the Line', 'Iron Phalanx', 'Unbroken', 'Bulwark'] },
  marksman: { name: 'Marksman', keys: ['archer_atk', 'archer_def', 'atk'], ks: ['archer_atk', 'atk', 'archer_atk', 'atk'], cap: 'archer_atk', skills: ['Opening Volley', 'Rain of Arrows', 'Piercing Shot', 'Hawkeye', 'Ember Barrage'] },
  cavalry: { name: 'Cavalry', keys: ['rider_atk', 'rider_def', 'march'], ks: ['rider_atk', 'march', 'rider_def', 'atk'], cap: 'rider_atk', skills: ['Thundering Charge', 'Flanking Run', 'Stampede', 'Wind Riders', 'Lightning Raid'] },
  siegecraft: { name: 'Siegecraft', keys: ['siege_atk', 'city', 'siege_def'], ks: ['city', 'siege_atk', 'city', 'atk'], cap: 'city', skills: ['Firestorm', 'Breach', 'Sapper Tunnels', 'Molten Shot', 'Wallbreaker'] },
  warlord: { name: 'Warlord', keys: ['atk', 'def', 'hp'], ks: ['atk', 'def', 'hp', 'atk'], cap: 'atk', skills: ['Battle Cry', 'Rally the Host', 'Warlord\'s Wrath', 'Banner of Dread', 'Conqueror'] },
  skirmish: { name: 'Skirmish', keys: ['atk', 'march', 'def'], ks: ['atk', 'march', 'atk', 'def'], cap: 'atk', skills: ['Hit and Run', 'Ambush', 'Harrying Fire', 'Ghost Step', 'Swift Blades'] },
  steward: { name: 'Steward', keys: ['gather', 'load', 'def'], ks: ['gather', 'load', 'gather', 'def'], cap: 'gather', skills: ['Bountiful Hands', 'Pack Mules', 'Swift Harvest', 'Provisioner', 'Golden Granary'] },
  mystic: { name: 'Mystic', keys: ['skill', 'atk', 'hp'], ks: ['skill', 'hp', 'skill', 'atk'], cap: 'skill', skills: ['Ember Ward', 'Starfire', 'Veil of Ash', 'Second Sight', 'Phoenix Rite'] },
  starward: { name: 'Starward', keys: ['fleet', 'march', 'atk'], ks: ['fleet', 'march', 'fleet', 'atk'], cap: 'fleet', skills: ['Warp Strike', 'Orbital Lance', 'Star Shield', 'Nebula Cloak', 'Comet Fall'] },
};
const KEY_NAME = { atk: 'Attack', def: 'Defense', hp: 'Health', march: 'March speed', gather: 'Gathering', load: 'Carry load', city: 'Damage vs cities', skill: 'Ability power', fleet: 'Fleet power',
  spear_atk: 'Infantry attack', spear_def: 'Infantry defense', archer_atk: 'Archer attack', archer_def: 'Archer defense', rider_atk: 'Cavalry attack', rider_def: 'Cavalry defense', siege_atk: 'Siege attack', siege_def: 'Siege defense' };


/* talent journeys live in talents.js */

// gather all stat keys a commander contributes
function cmdKeys(id, primary = true) {
  const c = cmdState(id), d = cmdDef(id), o = {}; if (!c || !d) return o;
  const add = (k, v) => o[k] = (o[k] || 0) + v, k = primary ? 1 : .6, star = 1 + .1 * ((c.stars || 1) - 1);
  add('atk', c.level * .008 * (1 + .08 * d.rarity) * k); add('def', c.level * .006 * (1 + .08 * d.rarity) * k);
  add(d.spec + '_atk', (.10 + .03 * d.rarity) * k * star); add(d.spec + '_def', (.10 + .03 * d.rarity) * k * star);
  const tk = talentKeysOf(c.tal, id); for (const key in tk) if (primary || !key.startsWith('ks_')) add(key, tk[key] * k);
  for (const ab of abilitiesFor(id)) if (ab.fx === 'passive') add(ab.key, ab.p * abilityPower(id, ab, primary));
    else if (ab.fx === 'harvest') { const pw = abilityPower(id, ab, primary); add(ab.key, ab.p * pw); if (ab.extra) add(ab.extra.key, ab.extra.p * pw); }   // gatherers' signatures (harvest.js)
  add('skill', evoFallback(id) * k);
  if (c.asc) for (const key of ['atk', 'def', 'hp']) add(key, c.asc * .01 * k);
  if (G.prog.legends[id]) add('atk', .05 * k);
  return o;
}
function applyKeys(S, o) {
  for (const k in o) {
    const v = o[k];
    if (k === 'atk') S.atk *= 1 + v; else if (k === 'def') S.def *= 1 + v; else if (k === 'hp') S.hp = (S.hp || 1) * (1 + v);
    else if (k === 'city') S.siegeBonus *= 1 + v;
    else if (TKEY[k]) S[k] = (S[k] || 0) + v;   // conditional effects, read during battle
    else if (k.endsWith('_atk')) { const l = k.slice(0, -4); S.typeAtk[l] = (S.typeAtk[l] || 1) * (1 + v); }
    else if (k.endsWith('_def')) { const l = k.slice(0, -4); S.typeDef[l] = (S.typeDef[l] || 1) * (1 + v); }
  }
}
function applyCommander(S, id, primary) { applyKeys(S, cmdKeys(id, primary)); }
const cmdGatherBonus = id => id ? (cmdKeys(id).gather || 0) : 0;
const cmdMarchBonus = id => id ? (cmdKeys(id).march || 0) : 0;
const cmdLoadBonus = id => id ? (cmdKeys(id).load || 0) : 0;

/* ================= realm trees ================= */
// 5 trees x 12 tiers x (4 minor nodes x 2 ranks + 1 major) = 60 nodes and 108 points per tree
const REALM_DEF = {
  economy: { name: 'Economy', icon: '◎', col: '#ffd166', minor: ['prod_food', 'prod_wood', 'prod_stone', 'prod_gold', 'gather', 'load'], major: ['prod', 'gather', 'prod'] },
  military: { name: 'Military', icon: '⚔', col: '#ff6b5e', minor: ['spear_atk', 'archer_atk', 'rider_atk', 'siege_atk', 'spear_def', 'archer_def', 'rider_def', 'siege_def', 'tspeed'], major: ['atk', 'def', 'hp'] },
  construction: { name: 'Construction', icon: '▦', col: '#c9a27a', minor: ['bspeed', 'bcost', 'rspeed', 'tspeed'], major: ['bspeed', 'rspeed', 'bcost'] },
  diplomacy: { name: 'Diplomacy', icon: '✉', col: '#7cc4ff', minor: ['gift', 'trade', 'esig', 'march'], major: ['gift', 'esig', 'trade'] },
  astral: { name: 'Astral', icon: '✦', col: '#b48cff', minor: ['shipspeed', 'shipcargo', 'fleet', 'metal'], major: ['fleet', 'shipspeed', 'metal'] },
};
const RKEY = { ...KEY_NAME, prod: 'All production', prod_food: 'Grain production', prod_wood: 'Timber production', prod_stone: 'Stone production', prod_gold: 'Gold production', tspeed: 'Training speed', bspeed: 'Build speed', bcost: 'Build cost reduction', rspeed: 'Research speed', gift: 'Gift effect', trade: 'Trade income', esig: 'Ember Sigil gains', shipspeed: 'Ship speed', shipcargo: 'Ship cargo', metal: 'Starmetal yield' };
const RVAL = { prod: .03, prod_food: .015, prod_wood: .015, prod_stone: .015, prod_gold: .015, gather: .015, load: .015, atk: .015, def: .015, hp: .015, tspeed: .015, bspeed: .015, bcost: .006, rspeed: .015, gift: .03, trade: .01, esig: .02, march: .01, shipspeed: .015, shipcargo: .02, fleet: .015, metal: .02 };
const REALM_TREES = Object.fromEntries(Object.entries(REALM_DEF).map(([id, D]) => {
  const nodes = [];
  for (let t = 0; t < 12; t++) {
    for (let i = 0; i < 4; i++) { const key = D.minor[(i + t * 2) % D.minor.length]; nodes.push({ id: `${id}${t}_${i}`, tier: t, key, max: 2, val: (RVAL[key] || .01) * (key.endsWith('_atk') || key.endsWith('_def') ? 1 : 1) }); }
    const key = D.major[t % D.major.length]; nodes.push({ id: `${id}${t}_M`, tier: t, key, max: 1, val: (RVAL[key] || .01) * 2.5, major: true });
  }
  return [id, nodes];
}));
const REALM_GATE = 6;
const realmEarned = () => Math.max(0, G.b.keep - 1) * 3 + (G.prog.rpBonus || 0);
const realmSpentIn = tree => REALM_TREES[tree].reduce((s, n) => s + ((G.prog.realm[tree] || {})[n.id] || 0), 0);
const realmSpent = () => Object.keys(REALM_TREES).reduce((s, t) => s + realmSpentIn(t), 0);
let _rm = null;
function realmMod(key) {
  if (typeof G === 'undefined' || !G || !G.prog) return 0;
  if (!_rm) { _rm = {}; for (const t in REALM_TREES) for (const n of REALM_TREES[t]) { const r = (G.prog.realm[t] || {})[n.id] || 0; if (r) _rm[n.key] = (_rm[n.key] || 0) + n.val * r; } _rm.bcost = Math.min(.5, _rm.bcost || 0); if (wonderActive('sunspire')) _rm.prod = (_rm.prod || 0) + .1; if (wonderActive('starwell')) _rm.rspeed = (_rm.rspeed || 0) + .2; if (wonderActive('ironcrown')) _rm.def = (_rm.def || 0) + .08; if (wonderActive('emberheart')) _rm.tspeed = (_rm.tspeed || 0) + .15; if (wonderActive('veilgate')) _rm.march = (_rm.march || 0) + .15; }
  return _rm[key] || 0;
}
function realmAdd(tree, nodeId) {
  const n = REALM_TREES[tree].find(x => x.id === nodeId), cur = (G.prog.realm[tree] || {})[nodeId] || 0;
  if (cur >= n.max) return 'Maxed.'; if (realmSpent() >= realmEarned()) return 'No Realm Points left. You earn 3 per City Level, plus chapters, events and Ascension.';
  if (realmSpentIn(tree) < n.tier * REALM_GATE) return `Spend ${n.tier * REALM_GATE} points in ${REALM_DEF[tree].name} to open tier ${n.tier + 1}.`;
  (G.prog.realm[tree] ||= {})[nodeId] = cur + 1; _rm = null; return null;
}
function realmRespec() { if (G.prog.realmRespec === todayKey()) return 'Free realm respec already used today.'; G.prog.realm = {}; G.prog.realmRespec = todayKey(); _rm = null; return null; }

/* ================= sigil income, catch-up, keep levels ================= */
function catchup() { const days = (Date.now() - G.prog.created) / 864e5, expect = Math.min(100, 100 * Math.sqrt(days / 730)); return clamp((expect - G.b.keep) / 20, 0, 1); }
function giveSigils(n, why) { n = Math.round(n * (1 + realmMod('esig'))); G.prog.esig += n; if (why) G.prog.history.unshift({ t: Date.now(), n, why }); if (G.prog.history.length > 30) G.prog.history.length = 30; return n; }
function giveRP(n) { G.prog.rpBonus += Math.round(n * (1 + catchup())); }
function onKeepLevel(L) {
  const P = G.prog; giveSigils(5, `City Level ${L}`);
  const prevEra = eraOf(P.keepSeen || 1); P.keepSeen = L;
  const era = eraOf(L);
  if (era !== prevEra) { annal(`${CN()} enters Era ${era.n}: the ${era.name}.`, era.col); stewardTip('era' + era.n, `Era ${era.n}: ${era.name}`, `Your city takes on a new look (${era.look.toLowerCase()}). Tier ${ERAS.indexOf(era) + 1} troops are now available in the War Hall, and older troops can be promoted.`); }
  if (L === 30 || L === 60) stewardTip('builder' + L, 'A new builder joins', `You now have ${builderSlots()} builders. Keep them all busy: idle builders are the most common way to fall behind.`);
  if (L === 60) stewardTip('endgame', 'The Legacy opens', 'Rift Sieges, Wonders and the Starborne Campaign are open in the Legacy tab. They pay Ascension Shards for the endgame.');
  if (L === MAX_LV) stewardTip('ascend', 'City Level 100', '' + CN() + ' is complete. Ascension is open: spend Ascension Shards to push troop lines and commanders past their limits, and earn the Realm Points to finish every tree.');
}

/* ================= daily / weekly tasks ================= */
const TASK_POOL = [
  ['built', 'Complete {n} building upgrades', [2, 3, 4]], ['trained', 'Train {n} troops', [200, 500, 1000]], ['campWins', 'Win {n} battles against camps', [1, 2, 3]],
  ['gathered', 'Gather {n} resources', [20000, 50000, 100000]], ['research', 'Complete {n} research', [1, 2]], ['envoys', 'Answer {n} envoys', [1, 2]], ['pulls', 'Recruit at the Ember Altar {n} times', [1, 3]],
];
function makeTasks(weekly) {
  const k = weekly ? 4 : 5, pool = TASK_POOL.slice().sort(() => Math.random() - .5).slice(0, k), scale = 1 + G.b.keep / 25;
  return pool.map(([stat, text, ns]) => { let n = pick(ns) * (weekly ? 6 : 1); if (['trained', 'gathered'].includes(stat)) n = Math.round(n * scale / 100) * 100; return { stat, text: text.replace('{n}', fmt(n)), n, base: G.prog.stats[stat] || 0, claimed: false }; });
}
function ensureTasks() {
  const P = G.prog;
  if (!P.tasks || P.tasks.day !== todayKey()) P.tasks = { day: todayKey(), list: makeTasks(false), bonus: false };
  if (!P.weekly || P.weekly.week !== weekKey()) P.weekly = { week: weekKey(), list: makeTasks(true), bonus: false };
}
const taskProg = t => Math.min(t.n, (G.prog.stats[t.stat] || 0) - t.base);
function claimTask(which, i) {
  const set = which === 'weekly' ? G.prog.weekly : G.prog.tasks, t = set.list[i];
  if (!t || t.claimed || taskProg(t) < t.n) return 'Not complete yet.';
  t.claimed = true; const s = giveSigils(which === 'weekly' ? 30 : 8, which === 'weekly' ? 'Weekly task' : 'Daily task'); for (const r of RES) G.res[r] += Math.round(500 * (1 + G.b.keep) * (which === 'weekly' ? 4 : 1) * (r === 'gold' ? .3 : 1));
  if (which === 'weekly') giveRP(2);
  if (!set.bonus && set.list.every(x => x.claimed)) { set.bonus = true; giveSigils(which === 'weekly' ? 60 : 12, 'All tasks done'); giveRP(1); }
  notify(`Task complete: +${s} Ember Sigils`, 'good'); return null;
}

/* ================= chapters (the recommended path, 150 milestones) ================= */
const CHAPTERS = (() => {
  const L = [];
  for (let k = 2; k <= 100; k++) L.push({ id: 'keep' + k, group: eraOf(k).name, text: `Raise the Ember Keep to City Level ${k}`, test: () => G.b.keep >= k, sig: 3 + Math.floor(k / 10), rp: k % 10 === 0 ? 2 : 0 });
  const add = (id, group, text, test, sig, rp = 1) => L.push({ id, group, text, test, sig, rp });
  [2, 3, 4, 5].forEach(t => add('tier' + t, 'Armies', `Train your first Tier ${t} troops`, () => TT.some(k => TROOPS[k].tier === t && G.troops[k] > 0), 10 * t));
  [5, 10, 20, 30, 40, 50, 60].forEach(n => add('own' + n, 'Commanders', `Recruit ${n} commanders`, () => G.cmds.length >= n, n));
  add('firstEpic', 'Commanders', 'Recruit an Epic commander', () => G.cmds.some(c => cmdDef(c.id).rarity >= 3), 20);
  add('firstLeg', 'Commanders', 'Recruit a Legendary commander', () => G.cmds.some(c => cmdDef(c.id).rarity === 4), 40, 2);
  [10, 20, 30, 40, 45].forEach(n => add('res' + n, 'Scholarship', `Complete ${n} research levels`, () => Object.values(G.tech).reduce((a, b) => a + b, 0) >= n, n));
  [10, 25, 50, 100, 250, 500].forEach(n => add('camp' + n, 'Conquest', `Win ${n} camp battles`, () => (G.prog.stats.campWins || 0) >= n, Math.round(n / 4) + 5));
  [1e5, 1e6, 3e6, 6e6, 1e7].forEach(n => add('gat' + n, 'Prosperity', `Gather ${fmt(n)} resources`, () => (G.prog.stats.gathered || 0) >= n, 10 + Math.round(Math.log10(n) * 3)));
  [5, 15, 30].forEach(n => add('env' + n, 'Diplomacy', `Answer ${n} envoys`, () => (G.prog.stats.envoys || 0) >= n, n));
  [1, 3, 5, 10].forEach(n => add('ship' + n, 'Stars', `Command ${n} starships`, () => G.space && G.space.ships.length >= n, 5 + n * 2));
  [2, 4, 7].forEach(n => add('chart' + n, 'Stars', `Chart ${n} star systems`, () => G.space && G.space.known.length >= n, 8 * n));
  [25, 100, 200, 300].forEach(n => add('rp' + n, 'Realm', `Spend ${n} Realm Points`, () => realmSpent() >= n, Math.round(n / 5)));
  [1, 5].forEach(n => add('six' + n, 'Commanders', `Raise ${n} commander${n > 1 ? 's' : ''} to 6 stars`, () => G.cmds.filter(c => c.stars >= 6).length >= n, 50 * n, 3));
  [1, 4].forEach(n => add('fest' + n, 'Festivals', `Complete ${n} festival${n > 1 ? 's' : ''}`, () => Object.keys(G.prog.festDone).length >= n, 30 * n, 2));
  [1, 10].forEach(n => add('rift' + n, 'Legacy', `Defeat ${n} Rift Siege boss${n > 1 ? 'es' : ''}`, () => (G.prog.stats.rifts || 0) >= n, 40 * n, 3));
  [1, 3].forEach(n => add('won' + n, 'Legacy', `Claim ${n} Wonder${n > 1 ? 's' : ''}`, () => (G.prog.stats.wonders || 0) >= n, 40 * n, 3));
  [5, 10, 20, 40].forEach(n => add('camp_' + n, 'Legacy', `Clear chapter ${n} of the Starborne Campaign`, () => G.prog.campaign >= n, 10 * n, 2));
  return L;
})();
function claimChapter(id) {
  const c = CHAPTERS.find(x => x.id === id); if (!c || G.prog.chapters[id] || !c.test()) return 'Not complete yet.';
  G.prog.chapters[id] = Date.now(); giveSigils(c.sig, 'Chapter'); if (c.rp) giveRP(c.rp); notify(`Chapter complete: +${c.sig} Ember Sigils${c.rp ? `, +${c.rp} Realm Points` : ''}`, 'good'); return null;
}

/* ================= legendary quests and epic deeds ================= */
function questStepDone(step) {
  const [k, n] = step, S = G.prog.stats;
  if (k === 'keep') return G.b.keep >= n;
  if (k === 'tier') return TT.some(t => TROOPS[t].line === 'rider' && TROOPS[t].tier >= n && G.troops[t] > 0);
  if (k === 'festival') return !!G.prog.festDone[n] || (currentFestival() && currentFestival().id === n && (G.prog.events.fest || {}).points > 0);
  if (k === 'campaign') return G.prog.campaign >= n;
  if (k === 'ships') return G.space && G.space.ships.length >= n;
  if (k === 'charted') return G.space && G.space.known.length >= n;
  if (k === 'owned') return G.cmds.length >= n;
  if (k === 'wonders') return (S.wonders || 0) >= n;
  return (S[k] || 0) >= n;
}
function deedDone(d) { const [, k, n] = d.unlock.split(':'); return k === 'keep' ? G.b.keep >= +n : k === 'charted' ? G.space && G.space.known.length >= +n : (G.prog.stats[k] || 0) >= +n; }
function checkUnlocks() {
  for (const d of COMMANDERS) {
    if (owned(d.id)) continue;
    if (d.unlock === 'quest') { const steps = LEGEND_QUESTS[d.id], done = steps.filter(questStepDone).length; G.prog.quests[d.id] = done; if (done >= 1) G.prog.met[d.id] = true; if (done === steps.length) { grantCommander(d.id, 0, 'legend questline'); notify(`Legend answered: ${d.name} joins you!`, 'season'); } }
    else if (d.unlock.startsWith('deed:') && deedDone(d)) { grantCommander(d.id, 0, 'great deed'); notify(`${d.name} joins you for your great deeds!`, 'season'); }
  }
}

/* ================= festivals (real-world seasons) and weekly events ================= */
const FESTIVALS = {
  spring: { id: 'spring', name: 'Bloomtide', months: [2, 3, 4], col: '#8fe08a', icon: '❀', how: 'Gather resources and grow your farms. Every 1,000 gathered and every Sunfields upgrade earn points.', cmd: 'caerwyn', outfit: 'bloomtide' },
  summer: { id: 'summer', name: 'The Sunspear Games', months: [5, 6, 7], col: '#ffd166', icon: '☀', how: 'Fight the tournament: eight champions, each stronger than the last. Three attempts per day.', cmd: 'kenji', outfit: 'sunspear' },
  autumn: { id: 'autumn', name: 'Ember Harvest', months: [8, 9, 10], col: '#ff9a3d', icon: '🏮', how: 'Lantern camps appear across the Reach. Defeat them to collect lanterns. The festival also opens Kassandra\'s legend.', cmd: 'kassandra', outfit: 'lantern' },
  winter: { id: 'winter', name: 'Frostfire Vigil', months: [11, 0, 1], col: '#9ad0ff', icon: '❄', how: 'The Long Night sends raider waves against ' + CN() + '. Every wave you repel earns points.', cmd: 'lumi', outfit: 'frostfire' },
};
const FEST_MILESTONES = [50, 150, 300, 500, 800, 1200];
const currentFestival = () => { const m = new Date().getMonth(); return Object.values(FESTIVALS).find(f => f.months.includes(m)); };
const WEEKLY = [
  { id: 'hunt', name: 'Hunt the Warbands', how: 'Points for every camp battle you win (more for higher levels).', evt: 'campWin', pts: d => 5 + d.lvl * 2 },
  { id: 'gilded', name: 'Gilded Week', how: 'Points for gathering gold and upgrading the Gilded Mint.', evt: 'gather', pts: d => d.type === 'gold' ? Math.floor(d.amt / 200) : 0 },
  { id: 'charting', name: 'Star Charting Rush', how: 'Points for charting systems, launching ships and finishing voyages.', evt: 'ship', pts: () => 20 },
  { id: 'envoy', name: "Envoy's Gambit", how: 'Points for every envoy you answer and every treaty you sign.', evt: 'envoy', pts: () => 25 },
  { id: 'siege', name: 'Siege Week', how: 'Points for battles against rival cities, win or lose.', evt: 'cityAttack', pts: d => d.win ? 40 : 15 },
];
const WEEK_MILESTONES = [40, 120, 250, 400, 600];
const currentWeekly = () => WEEKLY[((weekIndex() % WEEKLY.length) + WEEKLY.length) % WEEKLY.length];
function eventState() {
  const P = G.prog, f = currentFestival(), w = currentWeekly(), yr = new Date().getFullYear();
  const fk = f.id + yr; if (!P.events.fest || P.events.fest.key !== fk) P.events.fest = { key: fk, id: f.id, points: 0, claimed: [], attempts: {}, round: 0, nextWave: G.t + 240 };
  const wk = weekKey(); if (!P.events.week || P.events.week.key !== wk) P.events.week = { key: wk, id: w.id, points: 0, claimed: [] };
  return P.events;
}
function eventPoints(evt, d) {
  if (!G.prog.events) return; const E = eventState(), f = currentFestival(), w = currentWeekly();
  if (w.evt === evt) E.week.points += w.pts(d) || 0;
  if (evt === 'build' && d.id === 'mint' && w.id === 'gilded') E.week.points += 20;
  if (f.id === 'spring') { if (evt === 'gather') E.fest.points += Math.floor(d.amt / 1000); if (evt === 'build' && d.id === 'farm') E.fest.points += 25; }
  if (f.id === 'autumn' && evt === 'campWin' && d.camp && d.camp.lantern) { E.fest.points += 30; G.prog.tokens += 3; }
}
function claimEvent(kind, i) {
  const E = eventState(), s = kind === 'fest' ? E.fest : E.week, ms = kind === 'fest' ? FEST_MILESTONES : WEEK_MILESTONES;
  if (s.claimed.includes(i) || s.points < ms[i]) return 'Not reached yet.';
  s.claimed.push(i); const sig = kind === 'fest' ? 15 + i * 10 : 10 + i * 6; giveSigils(sig, kind === 'fest' ? 'Festival milestone' : 'Weekly event'); G.prog.tokens += kind === 'fest' ? 10 + i * 5 : 5;
  if (kind === 'fest' && i === ms.length - 1) { G.prog.festDone[s.id] = (G.prog.festDone[s.id] || 0) + 1; giveRP(3); }
  if (kind === 'fest' && i === 2) { const o = FESTIVALS[s.id].outfit; if (!G.prog.outfits.includes(o)) { G.prog.outfits.push(o); notify('Festival outfit unlocked in the Wardrobe!', 'season'); } }
  notify(`Milestone reward: +${sig} Ember Sigils and tokens`, 'good'); return null;
}
const FEST_SHOP = [
  { id: 'cmd', text: f => `${cmdDef(f.cmd).name}'s fragments ×5`, cost: 40, buy: f => { G.prog.met[f.cmd] = true; G.prog.csig[f.cmd] = (G.prog.csig[f.cmd] || 0) + 5; if (!owned(f.cmd) && G.prog.csig[f.cmd] >= 10) { G.prog.csig[f.cmd] -= 10; grantCommander(f.cmd, 0, 'festival'); } } },
  { id: 'esig', text: () => 'Ember Sigils ×20', cost: 25, buy: () => giveSigils(20, 'Festival shop') },
  { id: 'rp', text: () => 'Realm Point ×1', cost: 60, buy: () => { G.prog.rpBonus += 1; } },
  { id: 'res', text: () => 'Supply cache (resources)', cost: 15, buy: () => { for (const r of RES) G.res[r] += Math.round(3000 * (1 + G.b.keep) * (r === 'gold' ? .3 : 1)); } },
  { id: 'speed', text: () => 'Builders\' blessing: finish 2 hours of construction', cost: 30, buy: () => { for (const k of BUILD_Q) if (G.q[k]) G.q[k].end -= 7200; } },
];
function festShopBuy(id) { const it = FEST_SHOP.find(x => x.id === id), f = currentFestival(); if (G.prog.tokens < it.cost) return `Needs ${it.cost} tokens.`; G.prog.tokens -= it.cost; it.buy(f); return null; }
const eventProdBonus = () => 0;
// festival mechanics
const CHAMPIONS = ['Varo the Unbowed', 'Selene Quickspear', 'Brakka Ironhide', 'Odile of the Dunes', 'Hakon Stormcall', 'Ithra Sunveil', 'Morrow the Grey', 'The Sunspear Herself'];
function tournamentFight(cmdId) {
  const E = eventState().fest; if (currentFestival().id !== 'summer') return { err: 'The Games are held in summer.' };
  const day = todayKey(); E.attempts[day] = E.attempts[day] || 0; if (E.attempts[day] >= 3) return { err: 'No attempts left today. Come back tomorrow.' };
  if (E.round >= CHAMPIONS.length) return { err: 'You have already won the Games this year!' };
  E.attempts[day]++;
  const mine = {}; for (const k of TT) mine[k] = Math.floor((G.troops[k] || 0) * .5);
  const pw = Math.max(2000, troopPower(G.troops) * .45) * Math.pow(1.35, E.round), foe = {}; const tier = Math.min(5, 1 + Math.floor(G.b.keep / 20));
  for (const l of LINES) { const k = tier === 1 ? l : l + tier; foe[k] = Math.round(pw / 4 / ((TROOPS[k].atk + TROOPS[k].def + TROOPS[k].hp) / 10)); }
  const res = battle(makeSide('you', mine, cmdId), makeSide('camp', fullTroops(foe), null));
  if (res.win) { E.points += 60 + E.round * 20; G.prog.tokens += 5; E.round++; }
  return { win: res.win, champ: CHAMPIONS[Math.min(E.round, CHAMPIONS.length - 1)] };
}
function festivalTick(dt) {
  const f = currentFestival(), E = eventState().fest;
  if (f.id === 'autumn' && G.camps.filter(c => c.lantern).length < 4 && Math.random() < dt / 60) { const c = spawnCamp(Math.max(1, Math.floor(G.b.keep / 4))); if (c) { c.lantern = true; c.label = 'Lantern Camp'; } }
  if (f.id === 'winter' && G.t >= E.nextWave) {
    E.nextWave = G.t + 240 + Math.random() * 120;
    if (peaceActive()) return; // no raider waves during Newcomer's Peace
    const pw = Math.max(1500, troopPower(G.troops) * (.18 + .02 * Math.min(10, E.round))), foe = {}; const tier = Math.min(5, 1 + Math.floor(G.b.keep / 20));
    for (const l of LINES) { const k = tier === 1 ? l : l + tier; foe[k] = Math.round(pw / 4 / ((TROOPS[k].atk + TROOPS[k].def + TROOPS[k].hp) / 10)); }
    const D = makeSide('you', G.troops, null); D.isCity = true; D.def *= wallMult();
    const res = battle(makeSide('camp', fullTroops(foe), null), D);
    for (const k of TT) if (res.d0[k] > 0) G.troops[k] = Math.round(G.troops[k] - (res.d0[k] - res.d1[k]) * .3); // the Vigil's healers save most of the fallen
    if (!res.win) { E.points += 50 + E.round * 10; E.round++; G.prog.tokens += 4; notify('A Long Night wave broke against ' + CN() + '\'s walls!', 'good'); }
    else notify('A Long Night wave slipped past the walls. Shore up your defenses.', 'bad');
  }
}

/* ================= Eternal Ladder ================= */
const aiSeasonBoost = () => Math.min(1, (G.prog ? G.prog.seasons : 0) * .02);
function ladderRows() { const rows = [{ id: 'you', name: '' + CN() + ' (you)', p: realmPower(), col: '#f2c14e' }]; for (const k of G.kingdoms) if (k.id !== 'you') rows.push({ id: k.id, name: k.name, p: kingdomPower(k), col: k.color }); return rows.sort((a, b) => b.p - a.p); }
function ladderTick() {
  const L = G.prog.ladder, wk = weekKey();
  if (L.week !== wk) {
    // a realm founded less than two days before the week closed is not ranked for it
    const founded = G.founded || G.prog.created || 0;
    if (founded && weekStart().getTime() - founded < 2 * 864e5) { if (founded < weekStart().getTime()) notify('Your first full Eternal Ladder week begins: rankings close on Monday at midnight.', 'season'); }
    else { const rank = ladderRows().findIndex(r => r.id === 'you') + 1, reward = [0, 80, 50, 35, 25, 15][rank] || 10; giveSigils(reward, `Eternal Ladder rank ${rank}`); if (rank === 1) giveRP(2); notify(`The Eternal Ladder week closed: rank ${rank}, +${reward} Ember Sigils`, 'season'); }
    L.week = wk;
  }
}

/* ================= endgame ================= */
const ascCost = L => Math.round(20 * Math.pow(L + 1, 1.35));
function ascendBonus(S) { const A = G.prog.asc.lines; for (const l of LINES) { const v = (A[l] || 0) * .01; S.typeAtk[l] = (S.typeAtk[l] || 1) * (1 + v); S.typeDef[l] = (S.typeDef[l] || 1) * (1 + v); } }
function ascendLine(l) { if (G.b.keep < MAX_LV) return 'Ascension opens at City Level 100.'; const A = G.prog.asc; if (A.lines[l] >= 50) return 'Fully ascended.'; const c = ascCost(A.lines[l]); if (A.shards < c) return `Needs ${c} Ascension Shards.`; A.shards -= c; A.lines[l]++; G.prog.rpBonus += 1; return null; }
function ascendCmd(id) { if (G.b.keep < MAX_LV) return 'Ascension opens at City Level 100.'; const c = cmdState(id); if (c.stars < 6 || c.level < levelCap(c)) return `Needs 6★ and level ${levelCap(c)}.`; if (c.asc >= 50) return 'Fully ascended.'; const cost = ascCost(c.asc); if (G.prog.asc.shards < cost) return `Needs ${cost} Ascension Shards.`; G.prog.asc.shards -= cost; c.asc++; G.prog.rpBonus += 1; return null; }
// Rift Sieges: a boss camp whose losses persist between attacks
function riftTick() {
  if (G.b.keep < 60 || G.camps.some(c => c.rift)) return;
  if (G.t < (G.prog.nextRift || 0)) return; G.prog.nextRift = G.t + DAY * 2;
  const lvl = 30 + Math.floor((G.b.keep - 60) / 2) + Math.floor(topCmdLevel() / 10), c = spawnCamp(Math.min(CAMP_MAX, lvl)); if (!c) return;
  c.rift = true; c.label = 'Rift Siege'; c.lvl = lvl; const t = campTroops(lvl); for (const k in t) t[k] *= 12; c.troops = t; c.max = sum(t);
  notify('A Rift has torn open on the realm map. Rally your armies!', 'season'); stewardTip('rift', 'Rift Siege', 'Rift bosses are too strong for one army. Their losses stay between attacks, so send several waves. Every hit earns Ascension Shards; the final blow earns far more.');
}
function onCampHit(t, res, m) {
  if (t.rift) { const dealt = sum(res.d0) - sum(res.d1), sh = Math.round(dealt / Math.max(1, t.max) * 400); G.prog.asc.shards += sh; if (res.win) { G.prog.stats.rifts = (G.prog.stats.rifts || 0) + 1; G.prog.asc.shards += 300; giveSigils(40, 'Rift Siege'); notify(`Rift sealed! +${300 + sh} Ascension Shards`, 'season'); } else if (sh) notify(`The Rift weakens: +${sh} Ascension Shards`, 'good'); }
  if (t.wonder && res.win) { const W = WONDERS.find(w => w.id === t.wonder); G.prog.wonders[W.id] = { until: G.t + DAY * 3 }; G.prog.stats.wonders = (G.prog.stats.wonders || 0) + 1; G.prog.asc.shards += 150; _rm = null; annal(`${CN()} claims the ${W.name}.`, '#ffd166'); notify(`${W.name} claimed: ${W.buff}`, 'season'); }
}
const WONDERS = [
  { id: 'sunspire', name: 'Sunspire', buff: '+10% all production', lvl: 32 },
  { id: 'starwell', name: 'The Starwell', buff: '+20% research speed', lvl: 34 },
  { id: 'ironcrown', name: 'Iron Crown Fortress', buff: '+8% troop defense', lvl: 36 },
  { id: 'emberheart', name: 'Emberheart Forge', buff: '+15% training speed', lvl: 38 },
  { id: 'veilgate', name: 'The Veilgate', buff: '+15% march speed', lvl: 40 },
];
const wonderActive = id => { const w = G.prog && G.prog.wonders[id]; return !!(w && w.until > G.t); };
function wonderTick() {
  if (G.b.keep < 61) return;
  for (const W of WONDERS) {
    const held = wonderActive(W.id), site = G.camps.find(c => c.wonder === W.id);
    if (!held && !site) { const c = spawnCamp(W.lvl); if (c) { c.wonder = W.id; c.label = W.name; const t = campTroops(W.lvl); for (const k in t) t[k] *= 6; c.troops = t; } }
    if (held && Math.random() < .5 / (DAY / 2) * 1) { const rival = pick(G.kingdoms.filter(k => k.id !== 'you')); G.prog.wonders[W.id].until = G.t; _rm = null; notify(`${rival.name} has seized the ${W.name}!`, 'bad'); annal(`${rival.name} seizes the ${W.name} from ${CN()}.`, rival.color); }
  }
}
// Starborne Campaign: 40 chapters across the known systems and three beyond them
const CAMPAIGN_REGIONS = ['Aurelion', 'Halcyon Drift', 'Redmarrow', 'The Violet Shroud', 'Wardlight', 'The Starless Maw', 'Elysium Verge', 'Veil of Kaeru', 'The Lumen Deep', 'Orrery of Ashes'];
const CAMPAIGN_BOSSES = ['the Rustwake Corsairs', 'a Shroud leviathan', 'the Maw\'s hunger-fleet', 'the Orrery Warden', 'the Ashen Armada'];
const campaignChapter = n => ({ n, region: CAMPAIGN_REGIONS[Math.min(9, Math.floor((n - 1) / 4))], boss: n % 4 === 0 ? CAMPAIGN_BOSSES[Math.floor(n / 8) % 5] : null, power: Math.round(120 * Math.pow(1.16, n - 1)), keep: Math.min(100, 40 + n) });
function fleetPower() { let p = typeof spacePower === 'function' ? spacePower() : 0; const best = G.cmds.reduce((m, c) => Math.max(m, cmdKeys(c.id).fleet || 0), 0); return p * (1 + realmMod('fleet') + best); }
function campaignFight() {
  const ch = campaignChapter(G.prog.campaign + 1); if (ch.n > 40) return { err: 'The campaign is complete.' };
  if (G.b.keep < ch.keep) return { err: `Chapter ${ch.n} opens at City Level ${ch.keep}.` };
  if (!G.space || !G.space.ships.length) return { err: 'You need starships. Build the Astral Spaceport.' };
  const fp = fleetPower(), p = 1 / (1 + Math.exp(-(fp / ch.power - 1) * 5)), win = Math.random() < p;
  if (win) { G.prog.campaign++; G.space.metal += ch.power * 3; G.prog.asc.shards += 20 + ch.n * 3; giveSigils(ch.boss ? 25 : 8, 'Campaign'); emit('ship'); }
  return { win, p, ch };
}
// Hall of Legends: a 6-star commander's mastery trial
function legendTrial(id) {
  const c = cmdState(id); if (!c || c.stars < 6) return { err: 'Only 6★ commanders may enter the Hall of Legends.' };
  if (G.prog.legends[id]) return { err: 'Already mastered.' };
  const d = cmdDef(id), tier = Math.min(5, 1 + Math.floor(G.b.keep / 20)), pw = Math.max(5000, troopPower(G.troops) * .55), foe = {};
  for (const l of LINES) { const k = tier === 1 ? l : l + tier; foe[k] = Math.round(pw / 4 / ((TROOPS[k].atk + TROOPS[k].def + TROOPS[k].hp) / 10)); }
  const mine = {}; for (const k of TT) mine[k] = Math.floor((G.troops[k] || 0) * .5);
  const res = battle(makeSide('you', mine, id), makeSide('camp', fullTroops(foe), null));
  if (res.win) { G.prog.legends[id] = Date.now(); G.prog.titles.push(`${d.name}, Master of the Hall`); G.prog.asc.shards += 100; notify(`${d.name} mastered the Hall of Legends! +5% attack forever.`, 'season'); }
  return { win: res.win };
}

/* ================= the Steward (guide) ================= */
const FOCUS = {
  power: { name: 'Power', icon: '⚔', w: { mil: 1.6, eco: .7, exp: .6, hero: 1.4 } },
  wealth: { name: 'Wealth', icon: '💰', w: { mil: .6, eco: 1.7, exp: .8, hero: .9 } },
  balanced: { name: 'Balanced', icon: '⚖', w: { mil: 1, eco: 1, exp: 1, hero: 1 } },
  explorer: { name: 'Explorer', icon: '🚀', w: { mil: .7, eco: .9, exp: 1.8, hero: 1 } },
};
const BUILD_ROLE = { keep: 'core', farm: 'eco', mill: 'eco', quarry: 'eco', mint: 'eco', barracks: 'mil', academy: 'core', watchtower: 'mil', wall: 'mil', spaceport: 'exp' };
let _guide = null; function invalidateGuide() { _guide = null; }
function recommendations() {
  if (_guide && G.t - _guide.t < 2) return _guide.list;
  const W = FOCUS[G.prog.focus].w, out = [], add = (score, cat, text, why, act) => out.push({ score: score * (W[cat] || 1), cat, text, why, act });
  const free = BUILD_Q.slice(0, builderSlots()).filter(k => !G.q[k]).length;
  if (free) {
    const blk = keepBlocker();
    const cands = BIDS.filter(id => (typeof bldOpen !== 'function' || bldOpen(id)) && !isBuilding(id) && G.b[id] < MAX_LV && (id === 'keep' || G.b[id] < G.b.keep) && !(id === 'keep' && blk));
    const rank = id => (id === 'keep' ? 3 : 0) + (W[BUILD_ROLE[id]] || 1.2) * 2 - G.b[id] / Math.max(1, G.b.keep) + (blk && blk.startsWith(BUILDINGS[id].name) ? 4 : 0);
    const best = cands.sort((a, b) => rank(b) - rank(a))[0];
    if (best) add(95, BUILD_ROLE[best] === 'core' ? 'eco' : BUILD_ROLE[best], `Upgrade ${BUILDINGS[best].name} to Lv ${G.b[best] + 1}`, `${free} builder${free > 1 ? 's are' : ' is'} idle.${best === 'keep' ? ' The Keep raises every cap and unlocks the next Era.' : blk && blk.startsWith(BUILDINGS[best].name) ? ' The Keep is waiting on this.' : ''}`, { tab: 'city', id: best });
  }
  if (!G.q.train) { const t = TT.filter(k => tierUnlocked(k)).sort((a, b) => TROOPS[b].tier - TROOPS[a].tier)[0]; add(70, 'mil', `Train ${TROOPS[t].name}`, 'The War Hall is idle. A bigger, higher-tier army wins more and gathers more.', { tab: 'army', asub: 'train' }); }
  const low = TT.find(k => TROOPS[k].tier < 5 && G.troops[k] > 500 && TT.some(h => TROOPS[h].line === TROOPS[k].line && TROOPS[h].tier > TROOPS[k].tier && tierUnlocked(h)));
  if (low && !G.q.train) add(55, 'mil', `Promote ${TROOPS[low].name}`, 'Promotion turns old troops into higher tiers for the difference in cost.', { tab: 'army', asub: 'train' });
  if (G.b.academy > 0 && !G.q.research) add(65, 'eco', 'Start a research project', 'The Academy is idle.', { tab: 'research' });
  if (realmSpent() < realmEarned()) add(80, 'hero', `Spend ${realmEarned() - realmSpent()} Realm Points`, 'Realm talents are permanent, account-wide power.', { tab: 'research', sub: 'realm' });
  const tp = G.cmds.filter(c => talentSpent(c) < talentPoints(c)); if (tp.length) add(60, 'hero', `Spend talent points on ${tp.length} commander${tp.length > 1 ? 's' : ''}`, 'Commanders earn talent points as they level: one full road by their top level.', { tab: 'cmd' });
  if (G.prog.esig >= PULL_COST) add(50, 'hero', `Recruit at the Ember Altar (${G.prog.esig} sigils)`, `Epic guaranteed: ${pityLeft(PITY_EPIC, G.prog.pity.epic)}; Legendary: ${pityLeft(PITY_LEG, G.prog.pity.leg)}.`, { tab: 'cmd', sub: 'altar' });
  const su = G.cmds.find(c => c.stars < 6 && (G.prog.csig[c.id] || 0) >= STAR_COST[c.stars]); if (su) add(75, 'hero', `Raise ${cmdDef(su.id).name} to ${su.stars + 1}★`, 'You have the fragments. Stars raise the level cap and skills.', { tab: 'cmd', id: su.id });
  const dt = [...G.prog.tasks.list, ...G.prog.weekly.list].filter(t => !t.claimed && taskProg(t) >= t.n).length; if (dt) add(90, 'eco', `Claim ${dt} finished task${dt > 1 ? 's' : ''}`, 'Tasks pay Ember Sigils and Realm Points.', { tab: 'guide', claim: 'tasks' });
  const ch = CHAPTERS.filter(c => !G.prog.chapters[c.id] && c.test()).length; if (ch) add(88, 'eco', `Claim ${ch} completed chapter${ch > 1 ? 's' : ''}`, 'Chapters reward Ember Sigils along the recommended path.', { tab: 'guide', claim: 'chapters' });
  if (G.envoys && G.envoys.length) add(85, 'eco', 'An envoy is waiting', 'Envoys leave if you ignore them, and the offer goes with them.', { tab: 'realms' });
  if (!G.marches.some(m => m.owner === 'you' && m.kind === 'gather')) add(58, 'eco', 'Send a gathering expedition', 'Idle troops can harvest resource nodes on the map.', { map: 'node' });
  if (!G.marches.some(m => m.owner === 'you' && m.kind !== 'gather')) add(52, 'mil', 'Attack a marauder camp', 'Camps drop resources and commander XP, and count toward events.', { map: 'camp' });
  if (G.b.spaceport > 0 && G.space && G.space.ships.some(s => s.status === 'docked' && !s.auto)) add(48, 'exp', 'Send an idle ship out', 'Mining runs bring starmetal; new systems pay charting bounties.', { tab: 'fleet' });
  if (G.b.spaceport === 0 && G.b.keep >= 8) add(40, 'exp', 'Build the Astral Spaceport', 'Space opens starmetal, ships and later the Starborne Campaign.', { tab: 'fleet' });
  const E = eventState(); if (FEST_MILESTONES.some((m, i) => E.fest.points >= m && !E.fest.claimed.includes(i)) || WEEK_MILESTONES.some((m, i) => E.week.points >= m && !E.week.claimed.includes(i))) add(87, 'eco', 'Claim event rewards', 'You reached an event milestone.', { tab: 'events' });
  if (G.b.keep >= 60 && G.camps.some(c => c.rift)) add(62, 'mil', 'Strike the Rift Siege', 'Every hit earns Ascension Shards.', { map: 'rift' });
  _guide = { t: G.t, list: out.sort((a, b) => b.score - a.score).slice(0, 8) };
  return _guide.list;
}
// one-time explanations the first time a system opens
function stewardTip(id, title, text) {
  if (!G.prog || G.prog.tutSeen[id]) return; G.prog.tutSeen[id] = Date.now();
  (G.prog.tipQueue ||= []).push({ title, text });
}
function checkFirstUnlocks() {
  if (G.prog.esig >= PULL_COST) stewardTip('altar', 'The Ember Altar', 'You have Ember Sigils. Spend them at the Altar in the Heroes tab: each call brings fragments of one commander, and 10 fragments recruit them. Odds are always shown, an Epic is guaranteed within 30 pulls and a Legendary within 90. Fragments of a commander you already have raise their stars.');
  if (realmEarned() > 0) stewardTip('realm', 'Realm talents', 'You earn 3 Realm Points per City Level. Spend them in the Lore tab under Realm Talents: five trees of permanent bonuses.');
  if (G.cmds.some(c => talentSpent(c) < talentPoints(c) && c.level >= 3)) stewardTip('talents', 'Commander talents', 'Each commander earns talent points as they level, enough for one full road by their top level. Open a commander in the Heroes tab to spend them; you can save up to three builds and respec free once a day.');
  stewardTip('festival', `${currentFestival().name} is on`, `${currentFestival().how} Rewards are in the Events tab.`);
}

/* ================= offline progress ================= */
// while the game is closed: production keeps flowing and every queue keeps counting down (up to 12 hours)
function offlineCatchUp() {
  const last = G.prog.lastReal; G.prog.lastReal = Date.now(); if (!last) return null;
  const away = Math.min(12 * 3600, (Date.now() - last) / 1000); if (away < 120) return null;
  const before = { ...G.res }, b0 = { ...G.b }, quiet = window.notify; window.notify = () => { };
  try {
    for (const r of RES) G.res[r] += prodRate(r) * away;
    healTick(away); if (typeof trainShift === 'function') trainShift(away);
    for (const k in G.q) if (G.q[k]) { G.q[k].start -= away; G.q[k].end -= away; }
    for (const m of G.marches) if (m.owner === 'you' && m.phase === 'gather') m.gEnd -= away;
    processQueues();
  } finally { window.notify = quiet; }
  const gained = RES.map(r => `${fmt(G.res[r] - before[r])} ${RES_NAME[r]}`).join(', '), ups = BIDS.filter(id => G.b[id] > b0[id]).map(id => `${BUILDINGS[id].name} Lv ${G.b[id]}`);
  return { away, gained, ups };
}

/* ================= tick ================= */
let _pt = 0;
function progTick(dt) {
  if (!G.prog) return; _pt += dt; if (_pt < 1) return; const d = _pt; _pt = 0;
  ensureTasks(); checkUnlocks(); festivalTick(d); riftTick(); wonderTick(); ladderTick();
  if (season() !== G.prog.lastSeason) { G.prog.lastSeason = season(); G.prog.seasons++; }
  if (Math.random() < d / 30) checkFirstUnlocks();
  G.prog.lastReal = Date.now();
}

// Epic and Legendary calls used to bring only fragments of a commander you didn't own (10 needed to recruit).
// Under the rule that they join outright, a save recruits, once, every Epic or Legendary it already holds
// a call's worth of fragments for (3), keeping the rest as fragments toward stars.
{ const _ep = ensureProgression; ensureProgression = function () {
  _ep(); const P = G.prog; if (!P || P.altarJoin1 || !P.csig) return; P.altarJoin1 = true;
  const joined = [];
  for (const d of COMMANDERS) if (d.rarity >= 3 && !owned(d.id) && (P.csig[d.id] || 0) >= 3) { P.csig[d.id] -= 3; grantCommander(d.id, 0, 'the Ember Altar'); joined.push(d.name); }
  if (joined.length) setTimeout(() => notify(`From your earlier Altar calls, ${joined.length} commander${joined.length > 1 ? 's join' : ' joins'} you: ${joined.join(', ')}`, 'season'), 1500);
}; }
