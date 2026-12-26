/* What Realm Talents do. Every hook checks rk(id) (ranks learned), so nothing changes for talents not held.
   Battle effects are pure (they only shape the sides, so the Oracle previews them); lasting effects happen
   after the fight, in the arrive wrapper. Live effects (weather, stacks, sky windows) sit outside realmMod's cache. */

const RTH = { inArrive: 0, oracle: 0, last: null, wound: null, woundAdj: 0 };
const rtNow = () => Date.now();
const rtLS = (id, label, n) => { const R = rtState(); const o = R.ls[id] ||= {}; o[label] = (o[label] || 0) + n; };
const rtCnt = (k, n = 1) => { const R = rtState(); R.cnt[k] = (R.cnt[k] || 0) + n; return R.cnt[k]; };
const rtArmy = () => { let n = sum(G.troops); for (const m of G.marches) if (m.owner === 'you') n += sum(m.troops); return n; };
const rtDayN = () => G.t / DAY;   // world days (6 minutes each)
const HOUR = 3600e3;

/* ================= the sky clock (Celestial Alignment) ================= */
const SKY = [
  { id: 'moon', name: 'Moon of Aurel', cyc: 8, len: 2, fx: { gather: .08, load: .08 } },
  { id: 'comet', name: 'Ember Comet', cyc: 20, len: 3, fx: { bspeed: .1, tspeed: .1 } },
  { id: 'pulse', name: "Warden's Pulse", cyc: 5, len: 1, fx: { shipspeed: .12, metal: .15 } },
];
const SKY_CONJ = { 'moon+comet': { name: 'Emberfall', fx: { atk: .08 }, b: { loot: .12 } }, 'comet+pulse': { name: 'Starforge', fx: { hullt: .25, metal: .2 } }, 'moon+pulse': { name: 'Tidelock', fx: { rspeed: .15 } } };
function skyOpen(id, d = rtDayN()) { const s = SKY.find(x => x.id === id), off = id === 'comet' ? (rtState().cometOff || 0) : 0; return ((d + off) % s.cyc + s.cyc) % s.cyc < s.len; }
function skyNow(d = rtDayN()) { const open = SKY.filter(s => skyOpen(s.id, d)).map(s => s.id); const conj = []; for (const k in SKY_CONJ) { const [a, b] = k.split('+'); if (open.includes(a) && open.includes(b)) conj.push(k); } return { open, conj, triple: open.length === 3 }; }
// the next 24 world days: when each window opens and closes
function skyForecast(days = 24, step = .05) {
  const d0 = rtDayN(), out = [];
  for (const s of SKY) { let inW = skyOpen(s.id, d0), from = inW ? d0 : null; for (let d = d0; d < d0 + days; d += step) { const o = skyOpen(s.id, d); if (o && !inW) from = d; if (!o && inW) { out.push({ id: s.id, from, to: d }); from = null; } inW = o; } if (inW) out.push({ id: s.id, from, to: d0 + days }); }
  return out;
}
// average strength of each window over a span, for time away
const skyAvg = id => { const s = SKY.find(x => x.id === id); return s.len / s.cyc; };
function skyMods() {
  if (!rk('a_align')) return {};
  const R = rtState(), o = {}, add = (fx, f) => { for (const k in fx) o[k] = (o[k] || 0) + fx[k] * f; };
  const mult = (1 + .08 * rk('a_comet')) * (rk('a_astromancer') ? 1.5 : 1), cm = mult * (1 + (rk('a_veil') ? .1 : 0));
  if (R._off) { for (const s of SKY) add(s.fx, skyAvg(s.id) * mult); return o; }
  const n = skyNow(); for (const id of n.open) add(SKY.find(s => s.id === id).fx, mult);
  for (const c of n.conj) add(SKY_CONJ[c].fx, cm);
  if (rk('a_astromancer') && !n.open.length) o.prod = (o.prod || 0) - .04;
  return o;
}

/* ================= live modifiers: added on top of realmMod ================= */
function rtLiveMods() {
  const now = rtNow(), key = Math.floor(G.t) + ':' + Math.floor(now / 5000);
  if (_rtLive && _rtLive.key === key) return _rtLive.o;
  const R = rtState(), o = {}, add = (k, v) => { if (v) o[k] = (o[k] || 0) + v; };
  const w = G.weather ? G.weather.type : 'clear', storm = w === 'storm' || w === 'snow';
  if (rk('e_furrows') && w === 'rain') add('prod_food', .02 * rk('e_furrows'));
  if (rk('e_weather')) { if (w === 'rain') add('prod_food', .1); if (w === 'clear') add('prod_stone', .06); if (w === 'fog') add('prod_gold', .1); if (w === 'storm') add('prod_wood', .15); if (w === 'snow') add('gather', .15); }
  if (rk('e_stormfor') && storm) add('gather', .25);
  if (rk('e_golden') && R.golden > now && !R._off) add('prod', .3);
  if (rk('e_fallow') && R.fallow) { for (const r of RES) add('prod_' + r, r === R.fallow.res ? -.6 : .15); if (R.fallow.bloom && R.fallow.bloom.until > now) add('prod_' + R.fallow.bloom.res, .03 * R.fallow.bloom.rest); }
  if (rk('e_prince')) add('prod_gold', .02 * G.kingdoms.filter(k => k.trade).length);
  if (rk('c_corner')) { let n = 0; for (const id in BCAT) for (const [lv] of BCAT[id].ms || []) if ((G.b[id] || 0) >= lv) n++; add('bspeed', Math.min(.15, .005 * n)); add('prod', Math.min(.075, .0025 * n)); }
  if (rk('c_emergency') && R.emerg > now && !R._off) add('prod', -.3);
  if (rk('c_hammers') && BUILD_Q.slice(0, builderSlots()).every(k => G.q[k])) add('bspeed', .06);
  if (rk('c_monument')) { add('prod', .0004 * (R.grandeur || 0)); add('def', .0003 * (R.grandeur || 0)); }
  if (rk('c_fortress')) { add('wall', .01 * (R.fortVet || 0)); add('def', .004 * (R.fortVet || 0)); }
  if (rk('c_unbroken')) add('wall', .02 * (R.unbroken || []).filter(t => t > now).length);
  if (R.debt && R.debt.left > 0) { add('bspeed', -.26); add('rspeed', -.26); }
  if (rk('d_charter')) { const ps = G.kingdoms.filter(k => k.trade).map(k => k.id); let links = 0; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (typeof trading === 'function' && trading(ps[i], ps[j])) links++; add('prod', Math.min(.12, .02 * links)); }
  const pacts = G.kingdoms.filter(k => k.stance === 'pact' || k.stance === 'alliance').length, al = G.kingdoms.filter(k => k.stance === 'alliance').length;
  if (rk('d_embassy')) { add('prod', .015 * Math.min(6, pacts)); add('intel', 2 * Math.min(6, pacts)); }
  if (rk('d_pax') && !G.kingdoms.some(k => k.stance === 'war')) add('prod', Math.min(.15, .01 * Math.floor((now - (R.peaceSince || now)) / 864e5)));
  if (rk('d_accord')) { const n = Math.min(5, al); add('atk', .03 * n); add('def', .03 * n); add('prod', .03 * n); }
  const foot = (R.footing || []).filter(t => t > now).length;
  if (rk('x_wareco') && foot) { add('tspeed', .08 * foot); add('prod', .02 * foot); add('bspeed', -.04 * foot); }
  if (rk('x_quarter')) { add('bspeed', .02 * Math.min(5, pacts)); add('rspeed', .01 * Math.min(5, pacts)); add('wall', .03 * Math.min(5, G.kingdoms.filter(k => k.stance === 'war').length)); }
  if (rk('x_entropy')) { const c = rtCharge(); add('atk', .08 * c); add('fleet', .1 * c); }
  if (rk('x_bastion')) add('hp', Math.min(.16, .004 * (G.b.wall || 0)));
  if (rk('x_sword') && G.world) add('atk', Math.min(.15, .03 * G.world.provs.filter(p => p.owner === 'you' && p.core && p.core !== 'you').length));
  if (rk('x_embassy') && G.space) add('intel', Math.min(15, G.space.ships.length));
  if (R.temper) for (const l in R.temper) { add(l + '_atk', .02 * R.temper[l]); add(l + '_def', .02 * R.temper[l]); }
  if (rk('t_silk')) add('prod', Math.min(.12, .01 * (G.kingdoms.filter(k => k.trade).length + rtVassals())));
  if (rk('t_helio')) add('rspeed', .02 * al);
  if (rk('a_harmonics') && G.space) add('fleet', Math.min(.12, .015 * G.space.known.length));
  if (rk('a_swarm') && G.space) add('fleet', Math.min(.4, .025 * G.space.ships.filter(s => HULLS[s.hull] && shipStatsRaw(s).fire > 0).length));
  if (rk('a_patient') && !R._off) add('prod', -.05);
  if (rk('m_forced') && R.forced) add('march', .35);
  if (rk('m_citadel')) add('march', -.1);
  if (rk('m_honors')) for (const l of LINES) { const p = rtHonorPct(l); if (p) { add(l + '_atk', p); add(l + '_def', p); } }
  for (const k in skyMods()) add(k, skyMods()[k]);
  _rtLive = { key, o }; return o;
}
const rtVassals = () => G.kingdoms.filter(k => k.civ && k.civ.overlord === 'you').length;
{ const _rmL = realmMod; realmMod = function (key) { const v = _rmL(key); if (!G || !G.prog || !G.prog.rt) return v; const l = rtLiveMods()[key]; return l ? v + l : v; }; }

/* ================= production ================= */
{ const _pr = prodRate; prodRate = function (r) {
  let v = _pr(r); if (!G.prog || !G.prog.rt) return v;
  const fx = SEASON_FX[season()][r], w = WEATHER[G.weather.type];
  if (rk('e_winter') && season() === 3 && fx < 1) v *= (fx + (1 - fx) * .25 * rk('e_winter')) / fx;
  if (rk('e_cellars') && (G.weather.type === 'storm' || G.weather.type === 'snow') && w.prod) v /= w.prod;
  const n = G.kingdoms.filter(k => k.trade).length;
  if (n) { const tm = 1 + RM('trade') + (rk('d_republic') ? 1 : 0); if (tm !== 1) v *= (1 + .06 * n * tm) / (1 + .06 * n); }
  return v;
}; }

/* ================= battle ================= */
{ const _ms = makeSide; makeSide = function (owner, troops, cmd, cmd2) {
  const S = _ms(owner, troops, cmd, cmd2);
  if (owner === 'you' && G.prog && G.prog.rt) {
    applyKeys(S, rtBattleKeys());
    if (rk('m_shieldwall')) S.rtWall = 1; if (rk('m_glory')) { S.rtGlory = 1; S.loot = (S.loot || 0) + .2; }
    if (rk('m_pyrrhic')) S.rtPyrrhic = 1; if (rk('m_dread')) S.rtDread = 1;
    const sk = skyMods(); if (sk.loot) S.loot = (S.loot || 0) + sk.loot;
    for (const c of skyNow().conj) if (rk('a_align') && SKY_CONJ[c].b) S.loot = (S.loot || 0) + SKY_CONJ[c].b.loot;
  }
  return S;
}; }
{ const _mS = marchSide; marchSide = function (owner, troops, cmd, cmd2, tKind, terrain) {
  const S = _mS(owner, troops, cmd, cmd2, tKind, terrain); if (owner !== 'you' || !G.prog || !G.prog.rt) return S;
  if (rk('e_wagons')) S.wagon = .01;
  if (rk('m_citadel')) S.atk *= .9;
  if (rk('m_forced') && rtState().forced) { S.rtForced = 1; S.atk *= .96; }
  const ep = rtState().echo; if (rk('m_echoes') && ep && sum(ep) > 0) { S.echo = { ...ep }; S.echoR = rk('x_moon') ? 0 : 3; S.echoF = rk('m_reaper') ? .8 : .6; }
  if (rk('x_walking') && (troops.siege || 0) + TT.filter(t => TROOPS[t].line === 'siege').reduce((a, t) => a + (troops[t] || 0), 0) >= sum(troops) * .1) { S.rtWalk = 1; S.fort = (S.fort || 0) + .1; }
  const es = rtState().endless; if (es && es.m === RTH.march) S.atk *= 1 + .05 * es.n;
  return S;
}; }
// grudges know their foe: camps carry their band, cities their realm
{ const _be = bandEdge; bandEdge = function (D, c) { _be(D, c); D._foe = 'band:' + (c.band || 'camp'); }; }
{ const _st = stateRound; stateRound = function (S, B, r, me, them, start, log, side) {
  const o = _st(S, B, r, me, them, start, log, side); const n = sum(me), frac = n / Math.max(1, start);
  if (S.rtWall && sum(them) > n) { o.guard += Math.min(.18, .08 + Math.max(0, r - 2) * .02); if (!B.rtWallLog) { B.rtWallLog = 1; log.push({ r, side, by: 'Realm talent', name: 'Shieldwall', fx: 'field', text: 'outnumbered, the shields lock together' }); } }
  if (S.rtPyrrhic && frac < .4) { o.atk += .2; o.guard += .1; }
  if (S.rtForced && r >= 6 && r < 10) o.atk -= (r - 5) * .012;
  if (S.rtWalk && r < 4) o.guard += .12;
  if (B.gloryBroken) o.guard -= .15;
  return o;
}; }
{ const _mo = moraleStep; moraleStep = function (S, B, lostFrac, enemyLostFrac, outnum, log, side, r) {
  const out = _mo(S, B, lostFrac, enemyLostFrac, outnum, log, side, r);
  if (out && S.rtGlory) { B.morale = 1; if (!B.gloryBroken) { B.gloryBroken = true; log.push({ r, side, by: 'Realm talent', name: 'Glory or Death', fx: 'keystone', text: 'the host should break, and fights on' }); } return false; }
  return out;
}; }
{ const _or = oracle; oracle = function (...a) { RTH.oracle++; try { return _or(...a); } finally { RTH.oracle--; } }; }
{ const _bt = battle; battle = function (A, D) {
  if (G.prog && G.prog.rt) {
    if (A.owner === 'you') {
      const foe = D._foe || (D.owner === 'camp' ? 'band:camp' : D.owner), g = (rtState().grudge || {})[foe] || 0;
      if (rk('m_grudge') && g) A.atk *= 1 + .06 * g; A._foe = foe;
      if (rk('d_drops') && D.owner !== 'camp') { const k = kingdomById(D.owner); if (k && intelOf(k) >= 70) A.atk *= 1.08; }
      if (rk('d_republic') && D.owner !== 'camp' && kingdomById(D.owner)) A.atk *= .85;
      if (A.rtDread) D.morale = (D.morale || 0) - .15;
    }
    if (D.owner === 'you' && D.isCity) {
      if (rk('c_barbican')) D.def *= 1 + .03 * rk('c_barbican');
      if (rk('m_citadel')) D.morale = (D.morale || 0) + .3;
      if (rk('c_sappers')) A.siegeBonus *= .8;
      if (rk('c_killing') && RTH.inArrive && !RTH.oracle) {
        const f = Math.min(.25, .004 * (G.b.wall || 0) * (rk('c_fortress') && (rtState().fortVet || 0) >= 10 ? 1.5 : 1)), tr = {}; let n = 0;
        for (const k of TT) { const c = A.troops[k] || 0, kill = Math.floor(c * f * (TROOPS[k].line === 'siege' ? .5 : 1)); tr[k] = c - kill; n += kill; }
        A = { ...A, troops: tr }; RTH.volley = n; if (n) rtLS('c_killing', 'Attackers felled by the walls', n);
      }
    }
  }
  const res = _bt(A, D);
  if (RTH.inArrive && !RTH.oracle) RTH.last = { A, D, res };
  return res;
}; }
// share of the fallen who live: Glory or Death loses more on defeat; deaths feed the Echo pool
{ const _wt = woundTroops; woundTroops = function (lost, share) {
  if (RTH.woundAdj) { share = Math.max(0, share + RTH.woundAdj); RTH.woundAdj = 0; }
  const before = { ...(G.wounded || {}) }, out = _wt(lost, share);
  if (RTH.inArrive) { const per = {}, died = {}; for (const k in lost) { per[k] = (G.wounded[k] || 0) - (before[k] || 0); died[k] = (lost[k] || 0) - per[k]; } RTH.wound = { per, died }; }
  return out;
}; }

/* the arrive wrapper: everything that happens after a fight */
{ const _ar = arrive; arrive = function (m) {
  if (!G.prog || !G.prog.rt) return _ar(m);
  const R = rtState(), t0 = findTarget(m.tKind, m.tId), snap = m.owner === 'you' ? { ...m.troops } : null, camp0 = t0 && t0.kind === 'camp' ? { ...t0.troops } : null;
  RTH.inArrive++; RTH.last = null; RTH.wound = null; RTH.volley = 0; RTH.march = m.id;
  const wasMarches = G.marches.slice();
  try { _ar(m); } finally { RTH.inArrive--; }
  const L = RTH.last; if (!L || m.kind === 'gather') { if (m.kind === 'gather') rtAfterGatherStart(m, t0); return; }
  const res = L.res, t = t0, mine = m.owner === 'you', isYou = t && t.kind === 'city' && t.id === 'you';
  R.lastFight = G.t;
  if (mine) rtAfterAttack(m, t, res, snap, camp0, wasMarches);
  if (isYou) rtAfterDefense(m, t, res);
}; }

function rtLostOf(res, side = 'a') { const o = {}; for (const k of TT) o[k] = Math.max(0, (res[side + '0'][k] || 0) - (res[side + '1'][k] || 0)); return o; }
function rtAfterAttack(m, t, res, snap, camp0, wasMarches) {
  const R = rtState(), lost = rtLostOf(res), died = (RTH.wound && RTH.wound.died) || lost, nLost = sum(lost), nSent = sum(res.a0), fx = m._rtFx = [];
  const foe = (RTH.last.A && RTH.last.A._foe) || (t.kind === 'camp' ? 'band:camp' : t.id);
  // Parallel Destiny: a lost camp battle is fought again from the original host; half the first toll stands
  if (!res.win && t.kind === 'camp' && rk('a_destiny') && !t.rift && !t.wonder && rtFate() >= 1) {
    R.fate.n -= 1; const per = (RTH.wound && RTH.wound.per) || {};
    for (const k of TT) { G.wounded[k] = Math.max(0, (G.wounded[k] || 0) - (per[k] || 0)); m.troops[k] = Math.max(0, (snap[k] || 0) - Math.round(lost[k] / 2)); }
    const live = G.camps.find(c => c.id === t.id) || t; if (camp0) live.troops = { ...camp0 };
    if (!G.marches.includes(m)) { G.marches.push(m); if (m.cmd && cmdState(m.cmd)) cmdState(m.cmd).busy = true; if (m.cmd2 && cmdState(m.cmd2)) cmdState(m.cmd2).busy = true; }
    m.phase = 'out'; m.p = 1; rtLS('a_destiny', 'Battles fought again', 1); notify('Parallel Destiny: in another sky, the battle is fought again.', 'season');
    arrive(m); return;
  }
  // grudges
  if (rk('m_grudge')) { const g = R.grudge ||= {}; if (!res.win) g[foe] = Math.min(3, (g[foe] || 0) + 1); else if (g[foe]) { const n = g[foe]; delete g[foe]; if (m.cmd && m.cmd !== 'ai') gainXP(m.cmd, Math.round(200 * n * (t.lvl || 5))); rtLS('m_grudge', 'Grudges repaid', n); fx.push(`Grudge Ledger: ${n} debt${n > 1 ? 's' : ''} paid`); } }
  // honor
  if (rk('m_honors')) rtHonorAfter(res, lost);
  // echoes: drain what fought, return half the survivors, feed the dead
  if (rk('m_echoes')) {
    const ep = R.echo ||= {};
    if (res.echoIn) for (const k in res.echoIn) ep[k] = Math.max(0, (ep[k] || 0) - Math.ceil(res.echoIn[k] / (rk('m_reaper') ? .8 : .6)) + Math.floor(((res.echoBack || {})[k] || 0) * (rk('x_moon') && skyOpen('moon') ? 1 : .5) / (rk('m_reaper') ? .8 : .6)));
    rtFeedEchoes(died);
    if (res.echoIn) { const n = sum(res.echoIn); fx.push(`Legion of Echoes: ${fmt(n)} echoes fought`); rtLS('m_echoes', 'Echoes fielded', n); }
  }
  if (rk('m_glory') && !res.win) fx.push('Glory or Death: the host fought on');
  if (res.win) {
    if (t.kind === 'camp') {
      if (rk('m_harvest')) { const kl = rtLostOf(res, 'd'), cap = campLoot(t.lvl) * .4; let got = 0; for (const r of RES) { let v = 0; for (const k of TT) v += (kl[k] || 0) * ((TROOPS[k].cost || {})[r] || 0) * .15; v = Math.round(Math.min(v, cap * (r === 'gold' ? .3 : 1))); if (v > 0) { m.loot[r] = (m.loot[r] || 0) + v; got += v; } } if (got) { rtLS('m_harvest', 'Resources harvested', got); fx.push(`Blood Harvest: +${fmt(got)} resources`); } }
      if (rk('m_turncoats') && t.lvl >= fairCampLvl() - 2) { const dk = rtDayKey(), cap = Math.round(rtArmy() * .05) - ((R.turn && R.turn.d === dk) ? R.turn.n : 0); let n = 0; for (const k of TT) { const v = Math.min(Math.floor((res.d1[k] || 0) * .04), Math.max(0, cap - n)); if (v > 0) { m.troops[k] = (m.troops[k] || 0) + v; n += v; } } if (n) { R.turn = { d: dk, n: ((R.turn && R.turn.d === dk) ? R.turn.n : 0) + n }; rtLS('m_turncoats', 'Turncoats recruited', n); fx.push(`Turncoats: ${fmt(n)} join`); } }
      if (rk('x_bounty')) { const g = Math.round(RES.reduce((s, r) => s + (m.loot[r] || 0), 0) * .06); if (g) { m.loot.gold = (m.loot.gold || 0) + g; rtLS('x_bounty', 'Gold in bounties', g); } }
      if (rk('x_wareco') && t.lvl >= fairCampLvl() * .6) rtFooting();
      if (nLost >= nSent * .6) rtCnt('pyrrhic');
      if (t.lvl >= 10 && TT.every(k => !(res.a0[k] > 0) || TROOPS[k].line === 'siege')) rtCnt('ashen');
      if (res.routed === 'D' && res.rounds < 4) rtCnt('dread');
      if (rk('m_endless') && !t.rift && !t.wonder && !m.auto) rtEndless(m, t, snap);
    } else if (t.kind === 'city') { if (rk('x_wareco')) rtFooting(); if (G.kingdoms.filter(k => k.stance === 'war').length >= 3) rtCnt('lastwar'); }
  }
  if (rk('c_salvage')) rtSalvage(res, t.kind === 'camp' ? t.lvl : G.b.keep, m);
  // Mercy Road: free cargo carries the dying home
  if (rk('e_mercy') && m.phase === 'back') {
    const cap = capacity(m.troops, m.cmd), used = RES.reduce((s, r) => s + (m.loot[r] || 0), 0), free = Math.max(0, cap - used), share = rk('e_litter') ? .8 : .4, res2 = {};
    let room = free, n = 0; for (const k of TT) { const want = Math.floor((died[k] || 0) * share), load = TROOPS[k].load * 2 || 2, can = Math.min(want, Math.floor(room / load)); if (can > 0) { res2[k] = can; room -= can * load; n += can; } }
    if (n) { m.rescued = res2; rtLS('e_mercy', 'Soldiers carried home', n); fx.push(`Mercy Road: ${fmt(n)} carried home`); }
  }
  if (RTH.volley) fx.push(`Killing Ground: ${fmt(RTH.volley)} felled by the walls`);
  rtTagReport(fx);
}
function rtAfterDefense(m, t, res) {
  const R = rtState(), fx = [];
  if (!res.win) {   // the city held
    if (rk('m_sally')) { let n = 0; for (const k of TT) { const c = Math.floor((m.troops[k] || 0) * .25); m.troops[k] -= c; n += c; } if (n) { rtLS('m_sally', 'Attackers cut down in pursuit', n); fx.push(`Sally Forth: ${fmt(n)} cut down`); } }
    const ap = troopPower(res.a0), gp = troopPower(res.d0);
    if (ap >= gp * .25) { if (rk('c_fortress')) R.fortVet = Math.min(40, (R.fortVet || 0) + 1); R.unbrStreak = (R.unbrStreak || 0) + 1; rtCnt('defWins'); }
    if (rk('c_unbroken')) { const V = ensureVault(); V.integrity = Math.min(100, V.integrity + 15); R.unbroken = [...(R.unbroken || []).filter(x => x > rtNow()), rtNow() + 12 * HOUR].slice(-3); }
    if (R.unbrStreak >= 8) R.cnt.unbroken = Math.max(R.cnt.unbroken || 0, R.unbrStreak);
  } else {
    R.unbrStreak = 0;
    if (rk('x_entropy')) { const c = rtCharge(); if (c > .3) { let n = 0; for (const k of TT) { const x = Math.floor((m.troops[k] || 0) * .25 * c); m.troops[k] -= x; n += x; } if (n) { rtLS('x_entropy', 'Raiders caught in the blast', n); fx.push(`Entropy Engine: ${fmt(n)} raiders caught in the blast`); } } }
  }
  if (rk('m_echoes') && RTH.wound) rtFeedEchoes(RTH.wound.died);
  if (rk('c_salvage')) rtSalvage(res, G.b.keep, null);
  if (RTH.volley) fx.push(`Killing Ground: ${fmt(RTH.volley)} felled before the gates`);
  rtTagReport(fx);
}
function rtTagReport(fx) { if (!fx.length || !G.reports || !G.reports[0]) return; G.reports[0].rt = (G.reports[0].rt || []).concat(fx); }
const rtDayKey = () => typeof todayKey === 'function' ? todayKey() : new Date().toDateString();
function rtFeedEchoes(died) {
  const R = rtState(), ep = R.echo ||= {}, cap = rtArmy() * (rk('m_reaper') ? .15 : .1), f = rk('m_reaper') ? .5 : .25;
  for (const k in died) ep[k] = (ep[k] || 0) + Math.floor((died[k] || 0) * f);
  let tot = sum(ep); if (tot > cap) for (const k in ep) ep[k] = Math.floor(ep[k] * cap / tot);
}
function rtSalvage(res, lvl, m) {
  let v = 0; for (const side of ['a', 'd']) { const l = rtLostOf(res, side); for (const k of TT) { const c = TROOPS[k].cost || {}; v += (l[k] || 0) * ((c.food || 0) + (c.wood || 0) + (c.stone || 0) * 1.5 + (c.gold || 0) * 4) * .06; } }
  v = Math.round(Math.min(v, campLoot(lvl))); if (v < 2) return;
  const wood = Math.round(v * .55), stone = v - wood;
  if (m) { m.loot.wood = (m.loot.wood || 0) + wood; m.loot.stone = (m.loot.stone || 0) + stone; } else { G.res.wood += wood; G.res.stone += stone; }
  rtLS('c_salvage', 'Timber and Stone salvaged', v);
}
function rtFooting() { const R = rtState(), now = rtNow(); R.footing = [...(R.footing || []).filter(x => x > now), now + 20 * 60e3].slice(-3); _rtLive = null; }
function rtEndless(m, t, snap) {
  const R = rtState(); if (sum(m.troops) < sum(snap) * .6) { R.endless = null; return; }
  const es = R.endless && R.endless.m === m.id ? R.endless : { m: m.id, n: 0 };
  if (es.n >= 3) { R.endless = null; return; }
  const [x, y] = [t.x, t.y]; let best = null, bd = 1e9;
  for (const c of G.camps) { if (c.rift || c.wonder || c.lvl > t.lvl || (typeof isExplored === 'function' && !isExplored(c.x, c.y))) continue; const d = Math.hypot(c.x - x, c.y - y); if (d < 900 && d < bd) { bd = d; best = c; } }
  if (!best) { R.endless = null; return; }
  es.n++; R.endless = es;
  const dx = best.x - x, dy = best.y - y, Lx = Math.max(1, Math.hypot(dx, dy));
  Object.assign(m, { tKind: 'camp', tId: best.id, tName: null, x0: x, y0: y, x1: best.x, y1: best.y, cx: (x + best.x) / 2, cy: (y + best.y) / 2, len: Lx * 1.03, p: 0, phase: 'out' });
  rtLS('m_endless', 'Camps taken on the march', 1); notify(`The Endless Campaign: your host marches on to a level ${best.lvl} camp.`, 'season');
}

/* ---------------- honor of the troop lines ---------------- */
function rtHonorPct(l) {
  const R = rtState(), h = ((R.honor || {})[l] || 0) + ((R.banner || {})[l] || 0), cap = rk('m_horde') ? 299 : 1e9, v = Math.min(h, cap);
  return v >= 600 ? .1 : v >= 300 ? .06 : v >= 100 ? .03 : 0;
}
const rtHonorRank = h => h >= 600 ? 'Storied' : h >= 300 ? 'Hardened' : h >= 100 ? 'Blooded' : 'Untested';
function rtHonorAfter(res, lost) {
  const R = rtState(), H = R.honor ||= {}, B = R.banner ||= {}, ratio = clamp(troopPower(res.d0) / Math.max(1, troopPower(res.a0)), .3, 1.5);
  const gainF = (rk('m_few') ? 2 : 1) * (rk('m_legend') ? 1.5 : 1);
  for (const l of LINES) {
    const sent = TT.filter(k => TROOPS[k].line === l).reduce((s, k) => s + (res.a0[k] || 0), 0); if (!sent) continue;
    const dead = TT.filter(k => TROOPS[k].line === l).reduce((s, k) => s + (lost[k] || 0), 0), surv = 1 - dead / sent;
    let h = H[l] || 0; const loss = h * (dead / sent) * .5;
    if (rk('m_banners')) B[l] = Math.min(400, (B[l] || 0) + loss * .3);
    h -= loss; if (res.win) h += 20 * surv * ratio * gainF;
    if (rk('m_legend') && R.named === l) h = Math.max(300, h);
    H[l] = Math.min(1000, Math.max(0, h));
  }
  if (rk('m_legend')) R.named = LINES.slice().sort((a, b) => (H[b] || 0) - (H[a] || 0))[0];
  _rtLive = null;
}
// recruits dilute a line's Honor
on('train', e => { if (!G.prog || !G.prog.rt || !rk('m_honors')) return; const R = rtState(), l = TROOPS[e.type] && TROOPS[e.type].line; if (!l || !R.honor || !R.honor[l]) return; const c = TT.filter(k => TROOPS[k].line === l).reduce((s, k) => s + (G.troops[k] || 0), 0) - e.n; R.honor[l] *= Math.max(1, c) / (Math.max(1, c) + e.n * (rk('m_few') ? .25 : .5)); if (rk('m_legend') && R.named === l) R.honor[l] = Math.max(300, R.honor[l]); });

/* ================= marches, gathering, homecoming ================= */
{ const _um = updateMarches; updateMarches = function (dt) {
  _um(dt); if (!rk('e_lanterns')) return;
  for (const m of G.marches) if (m.owner === 'you' && m.phase === 'back') { const v = travelSpeed(m.troops, m.cmd, m.owner, m.len) / m.len; m.p -= v * dt * .08 * rk('e_lanterns'); if (m.p <= 0) { m.p = 0; } }
}; }
{ const _msp = marchSpeed; marchSpeed = function (troops, cmd, owner) {
  let v = _msp(troops, cmd, owner);
  if (owner === 'you' && rk('e_stormfor') && G.weather && (G.weather.type === 'storm' || G.weather.type === 'snow')) { const w = WEATHER[G.weather.type].march; v *= (w + (1 - w) / 2) / w; }
  return v;
}; }
// False Floors: gold deposits fill twice the carry load
function rtAfterGatherStart(m, t) {
  if (!t || m.phase !== 'gather' || m.owner !== 'you') return;
  if (rk('e_floors') && t.type === 'gold') { const amt = Math.min(capacity(m.troops, m.cmd) * 2, t.amount); m.gAmt = amt; m.gEnd = m.gStart + amt / m.gRate; m.floors = true; }
}
{ const _fg = finishGather; finishGather = function (m) {
  const n = findTarget('node', m.tId), type = n && n.type, x = n && n.x, y = n && n.y, lvl = n && n.lvl;
  _fg(m); if (m.owner !== 'you' || !type) return;
  const got = m.loot[type] || 0, storm = G.weather && (G.weather.type === 'storm' || G.weather.type === 'snow');
  if (storm) rtCnt('stormGather', got);
  if (rk('e_sacks') && Math.random() < .03 * rk('e_sacks')) { const ex = Math.floor(got * .5); m.loot[type] = got + ex; rtLS('e_sacks', 'Extra sacks found', ex); }
  if (rk('e_seed') && !G.nodes.some(q => q.id === m.tId)) { const p = typeof wildSpot === 'function' ? rtNear(x, y) : null; const nn = spawnNode(type, p); if (nn) { nn.max = nn.amount = Math.round(nn.amount * 1.3); if (lvl) nn.lvl = Math.min(lvl + 1, 10); rtLS('e_seed', 'Deposits sprouted', 1); } }
}; }
function rtNear(x, y) { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, d = 80 + Math.random() * 220, p = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }; if (typeof Terrain === 'undefined' || (Terrain.elev(p.x, p.y) > .03 && Terrain.elev(p.x, p.y) < .42)) return p; } return null; }
{ const _hc = homecoming; homecoming = function (m) {
  if (m.owner !== 'you' || !G.prog || !G.prog.rt) return _hc(m);
  const R = rtState(), cap = capacity(m.troops, m.cmd), used = RES.reduce((s, r) => s + (m.loot[r] || 0), 0), full = cap > 0 && used >= cap * .9;
  if (cap > 0 && used >= cap * .99) { rtCnt('fullRet'); if (rk('e_brimming')) { const main = RES.slice().sort((a, b) => (m.loot[b] || 0) - (m.loot[a] || 0))[0]; const ex = Math.floor((m.loot[main] || 0) * .05); m.loot[main] = (m.loot[main] || 0) + ex; rtLS('e_brimming', 'Extra cargo settled', ex); } }
  if (m.rescued) { for (const k in m.rescued) { if (rk('e_litter')) G.troops[k] = (G.troops[k] || 0) + m.rescued[k]; else G.wounded[k] = (G.wounded[k] || 0) + m.rescued[k]; } }
  _hc(m);
  if (full && rk('e_night') && rtNow() > (R.nightCd || 0) && Math.random() < (rk('e_brimming') ? .3 : .15)) rtNightMarket();
  if (rk('e_road') && m.kind === 'gather' && full && m.gRate) { const lanes = R.lanes ||= []; const slots = typeof marchSlots === 'function' ? marchSlots() : 3; const n = G.nodes.find(q => q.id === m.tId); if (n && lanes.filter(l => l.until > rtNow()).length < slots && !lanes.some(l => l.node === n.id && l.until > rtNow())) { lanes.push({ node: n.id, type: n.type, rate: m.gRate * .25, until: rtNow() + 2 * HOUR, last: rtNow() }); notify(`The Golden Road: a trade lane opens to the ${NODE_NAME[n.type]}.`, 'good'); } }
}; }
function rtLaneTick() {
  const R = rtState(); if (!R.lanes || !R.lanes.length) return; const now = rtNow();
  for (const l of R.lanes) { if (now - l.last < 600e3 && now < l.until) continue; const n = G.nodes.find(q => q.id === l.node); const span = (Math.min(now, l.until) - l.last) / 1000; l.last = now; if (!n || span <= 0) { l.until = 0; continue; }
    const got = Math.min(n.amount, Math.floor(l.rate * span)); n.amount -= got; G.res[l.type] += got; rtLS('e_road', 'Delivered by trade lanes', got);
    if (n.amount < 200) { G.nodes.splice(G.nodes.indexOf(n), 1); l.until = 0; if (rk('e_seed')) { const nn = spawnNode(l.type, rtNear(n.x, n.y)); if (nn) nn.max = nn.amount = Math.round(nn.amount * 1.3); } } }
  R.lanes = R.lanes.filter(l => l.until > now);
}
function rtNightMarket() {
  const R = rtState(), CL = G.b.keep || 1; R.nightCd = rtNow() + 3 * HOUR;
  const offers = [{ id: 'mats', name: 'Three crafting materials', cost: { gold: 300 * CL } }, { id: 'frag', name: 'Five commander fragments', cost: { gold: 900 * CL } }, { id: 'swap', name: 'One hour of Gold output as Grain, Timber or Stone, fee-free', cost: {} }];
  if (Math.random() < .1 && R.nightSpd !== rtDayKey()) offers.push({ id: 'spd', name: 'One hour of construction', cost: { gold: 1500 * CL } });
  R.merchant = { until: rtNow() + 30 * 60e3, offers };
  notify('Night Market: a travelling merchant waits in Realm Talents for half an hour.', 'season');
}
function rtNightBuy(id, res) {
  const R = rtState(), M = R.merchant; if (!M || M.until < rtNow()) return 'The merchant has gone.';
  const o = M.offers.find(x => x.id === id); if (!o) return 'Sold out.'; if (!afford(o.cost)) return 'Not enough Gold.'; pay(o.cost);
  if (id === 'mats' && typeof giveMat === 'function' && typeof MATS !== 'undefined') { const ks = Object.keys(MATS); for (let i = 0; i < 3; i++) giveMat(pick(ks), 1); }
  else if (id === 'frag' && typeof fragDrop === 'function') fragDrop(1, 3, 5);
  else if (id === 'swap') { const r = res || 'food', g = prodRate('gold') * 3600; if (G.res.gold < g) return 'Not enough Gold.'; G.res.gold -= g; G.res[r] += g * 4 / RES_VALUE[r]; }
  else if (id === 'spd' && typeof giveSpd === 'function') { giveSpd('build', 3600, 1); R.nightSpd = rtDayKey(); }
  M.offers = M.offers.filter(x => x !== o); rtLS('e_night', 'Bargains struck', 1); return null;
}

/* ================= markets, contracts, caravans ================= */
{ const _mt = marketTrade; marketTrade = function (mi, r, amt, buy) {
  const m = G.world && G.world.mk[mi], px = m ? m.px[r] : 1, g0 = G.res.gold;
  const err = _mt(mi, r, amt, buy); if (err || buy || !m) return err;
  const got = G.res.gold - g0; let f = 0;
  if (rk('e_bourse') && px >= 1.6) f += .1;
  if (rk('e_panic') && px >= 1.8) { f += .1; m.px[r] = clamp(m.px[r] + amt / 250000 / 2, .5, 2.6); }
  const R = rtState(); if (rk('d_profiteer') && px >= 1.6) { const dk = rtDayKey(); if (R.prof && R.prof.d === dk ? R.prof.n < 20 : true) { R.prof = { d: dk, n: (R.prof && R.prof.d === dk ? R.prof.n : 0) + 1 }; f += .2; } }
  if (rk('e_hoard')) f -= .2;
  if (f) { const ex = Math.round(got * f); G.res.gold += ex; if (ex > 0) rtLS(rk('d_profiteer') ? 'd_profiteer' : rk('e_bourse') ? 'e_bourse' : 'e_panic', 'Extra Gold from sales', ex); }
  if (px >= 2) rtCnt('panicSold', amt);
  return null;
}; }
{ const _cs = contractStep; contractStep = function () {
  const W = G.world, ids = new Set(W.contracts.map(c => c.id)); _cs();
  const f = .08 * rk('e_scribes') + .08 * rk('d_brokers'); if (!f) return;
  for (const c of W.contracts) if (!ids.has(c.id)) c.pay = Math.round(c.pay * (1 + f));
}; }
{ const _fu = fulfil; fulfil = function (id, steward) {
  const err = _fu(id, steward); if (err) return err;
  if (rk('d_favours') && rtCnt('contracts') % 3 === 0) rtMarker(1, 'a contract fulfilled');
  return null;
}; }
{ const _sc = spawnCaravan; spawnCaravan = function (owner, from, to, kind, extra = {}) {
  const c = _sc(owner, from, to, kind, extra); if (!c || !G.prog || !G.prog.rt) return c;
  if (kind === 'trade' && c.to === 'you') {
    let f = 1 + RM('trade') + (rk('d_republic') ? .5 : 0) + (rk('x_sworn') ? .25 : 0); if (f !== 1) c.val = Math.round((c.val || 100) * f);
    if (rk('x_sworn')) { const R = rtState(), w = R.sworn ||= {}, k = kingdomById(owner); if (k && rtNow() - (w[owner] || 0) > HOUR) { w[owner] = rtNow(); addRel(k, 1); } }
  }
  if (kind === 'trade' && rk('d_tolls') && owner !== 'you' && c.to !== 'you' && G.world) {
    const a = from, b = typeof to === 'object' ? to : (kingdomById(c.to) || {}); const near = G.world.provs.some(p => p.owner === 'you' && rtSegDist(p.x, p.y, a.x, a.y, b.x, b.y) < 160 * (typeof WKS !== 'undefined' ? WKS : 1));
    if (near) c.toll = 1;
  }
  return c;
}; }
function rtSegDist(px, py, ax, ay, bx, by) { if (bx == null) return 1e9; const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
{ const _mc = moveCaravans; moveCaravans = function (dt) {
  const tolled = G.world.cvs.filter(c => c.toll && c.p >= .9);
  _mc(dt); if (!rk('d_tolls')) return; const R = rtState(), now = rtNow();
  R.tolls = (R.tolls || []).filter(x => x > now - HOUR);
  for (const c of tolled) if (!G.world.cvs.includes(c) && R.tolls.length < 6) { const g = Math.round((c.val || 100) * .08); G.res.gold += g; R.tolls.push(now); rtLS('d_tolls', 'Gold in tolls', g); }
}; }

/* ================= construction ================= */
const RT_WARB = ['barracks', 'wall', 'infirmary'], RT_SCHOL = ['academy', 'watchtower', 'spaceport'], RT_PROD = ['farm', 'mill', 'quarry', 'mint'];
{ const _sb = startBuild; startBuild = function (id) {
  if (!G.prog || !G.prog.rt) return _sb(id);
  const R = rtState(), L = G.b[id];
  if (rk('c_overlap') && isBuilding(id)) return rtChainBuild(id);
  // Midas: gold covers missing materials at 2.5x their value
  let midas = 0, mneed = null;
  if (rk('x_midas') && !isBuilding(id) && freeBuilder() && L < MAX_LV) { const c = bCost(id, L); let g = 0; const need = {}; for (const r of ['food', 'wood', 'stone']) { const miss = Math.max(0, (c[r] || 0) - G.res[r]); if (miss) { need[r] = miss; g += miss * RES_VALUE[r] / 4 * 2.5; } } g = Math.ceil(g); if (g && G.res.gold - g >= (c.gold || 0)) { G.res.gold -= g; for (const r in need) G.res[r] += need[r]; midas = g; mneed = need; } }
  let extra = null; if (rk('c_monument')) { const c = bCost(id, L); extra = {}; for (const r in c) extra[r] = Math.round(c[r] * .2); if (!afford({ ...Object.fromEntries(Object.keys(c).map(r => [r, c[r] + extra[r]])) })) { if (midas) { G.res.gold += midas; for (const r in mneed) G.res[r] -= mneed[r]; } return 'Not enough resources (Monumental Style adds 20%).'; } }
  const slot = freeBuilder(), err = _sb(id);
  if (err) { if (midas) { G.res.gold += midas; for (const r in mneed) G.res[r] -= mneed[r]; } return err; }
  if (midas) rtLS('x_midas', 'Gold poured into the mortar', midas);
  const q = G.q[slot]; if (!q) return null;
  let f = 1; const dur = q.end - q.start;
  if (rk('c_bell') && G.t - (R.lastFinish || -1e9) < 60) f *= 1 - .04 * rk('c_bell');
  if (rk('c_keepw') && id === 'keep') f *= 1 - .05 * rk('c_keepw');
  if (rk('c_warsc') && RT_WARB.includes(id)) f *= 1 - .06 * rk('c_warsc');
  if (rk('c_scholar') && RT_SCHOL.includes(id)) f *= 1 - .06 * rk('c_scholar');
  if (rk('c_crunch') && R.crunch) f *= R.crunch === id ? .65 : 1.15;
  if (rk('c_monument')) { pay(extra); f *= 1.1; }
  if (rk('c_austerity')) f *= 1.15;
  if (rk('c_patient') && dur > 86400) f *= .92;
  q.end = q.start + dur * f;
  const c = bCost(id, L), refund = (frac, ids) => { if (!frac) return; let n = 0; for (const r in c) { const v = Math.round(c[r] * frac); G.res[r] += v; n += v; } return n; };
  if (rk('c_yard') && RT_PROD.includes(id)) rtLS('c_yard', 'Resources saved', refund(.04 * rk('c_yard')));
  if (R.heraldN > 0) { R.heraldN--; rtLS('c_herald', 'Resources saved', refund(.1)); }
  if (rk('x_calendar') && rk('a_align') && skyNow().open.length) rtLS('x_calendar', 'Resources saved', refund(.12));
  return null;
}; }
// the next level of a building already rising: its own builder, starting when the first finishes
function rtChainBuild(id) {
  const L = G.b[id] + 1, slot = freeBuilder(), first = BUILD_Q.map(k => G.q[k]).find(q => q && q.id === id);
  if (!slot) return 'All builders are busy.'; if (BUILD_Q.some(k => G.q[k] && G.q[k].id === id && G.q[k].chain)) return 'The next level is already queued.';
  if (id !== 'keep' && L >= G.b.keep) return 'Upgrade the Ember Keep first.'; if (L >= MAX_LV) return 'Already at max level.';
  if (id === 'keep') return 'The Keep rises one level at a time.';
  const c = bCost(id, L); for (const r in c) c[r] = Math.round(c[r] * .9); if (!afford(c)) return 'Not enough resources.';
  pay(c); const d = G.dev.instant ? 0 : bTime(id, L); G.q[slot] = { id, start: first.end, end: first.end + d, chain: true }; rtLS('c_overlap', 'Levels queued ahead', 1); return null;
}
{ const _pq = processQueues; processQueues = function () {
  // a chained level waits for the one below it
  for (const k of BUILD_Q) { const q = G.q[k]; if (q && q.chain && BUILD_Q.some(j => j !== k && G.q[j] && G.q[j].id === q.id && !G.q[j].chain)) { if (G.t >= q.end) q.end = G.t + .5; } else if (q && q.chain) q.chain = false; }
  _pq();
}; }
on('build', e => {
  if (!G.prog || !G.prog.rt) return; const R = rtState(), id = e.id, L = e.level;
  const fin = R.finishes = [...(R.finishes || []).filter(t => G.t - t < 120), G.t]; R.lastFinish = G.t;
  if (fin.length >= 3 && builderSlots() >= 3) rtCnt('hammers');
  if (rk('c_reclaim')) { const c = cityCostRaw(id, L - 1); const w = Math.round((c.wood || 0) * .03 * rk('c_reclaim')), s = Math.round((c.stone || 0) * .03 * rk('c_reclaim')); G.res.wood += w; G.res.stone += s; rtLS('c_reclaim', 'Timber and Stone returned', w + s); }
  if (rk('x_firsth') && RT_PROD.includes(id)) { const g = Math.round(BUILDINGS[id].rate * Math.pow(L, 1.25) * 1800), r = { farm: 'food', mill: 'wood', quarry: 'stone', mint: 'gold' }[id]; G.res[r] += g; rtLS('x_firsth', 'First-harvest feasts', g); }
  if (rk('c_monument')) R.grandeur = Math.min(400, (R.grandeur || 0) + (id === 'keep' ? 3 : 1));
  if (id === 'keep' && rk('c_herald') && ageOf(L).id !== ageOf(L - 1).id) { for (const k of BUILD_Q) { const q = G.q[k]; if (q) q.end -= Math.max(0, q.end - G.t) * .25; } R.heraldN = 3; rtLS('c_herald', 'New Ages heralded', 1); notify('Herald of Ages: every scaffold leaps ahead.', 'season'); }
});
{ const _us = useSpd; useSpd = function (qk, kind, s, n = 1) {
  const q = G.q[qk], before = q ? q.end : 0, err = _us(qk, kind, s, n); if (err || !q) return err;
  q.sped = true; const cut = before - q.end; if (cut <= 0 || !BUILD_Q.includes(qk)) return null;
  let f = .05 * rk('c_apprent') - (rk('c_austerity') ? .5 : 0); if (!f) return null;
  if (G.q[qk] === q) { q.end = Math.max(G.t, q.end - cut * f); if (q.end <= G.t) processQueues(); }
  return null;
}; }
// patient builds: track long builds finished without a speedup
{ const _pq2 = processQueues; processQueues = function () { const pending = BUILD_Q.map(k => G.q[k]).filter(q => q && G.t >= q.end && !q.sped && q.end - q.start >= 259200); _pq2(); if (pending.length) rtCnt('patient', pending.length); }; }
{ const _ch = chooseSpec; chooseSpec = function (id, sid) {
  const C = ensureCity(), had = C.spec[id], r = rk('c_retool');
  if (r && had && G.t - (C.specAt[id] || 0) >= REAL_DAY) { const c = specCost(id); const back = {}; for (const k in c) back[k] = Math.round(c[k] * .35 * r); const err = _ch(id, sid); if (!err) { for (const k in back) G.res[k] += back[k]; rtLS('c_retool', 'Resources saved', Object.values(back).reduce((a, b) => a + b, 0)); } return err; }
  return _ch(id, sid);
}; }
{ const _ci = cityIdentity; cityIdentity = function (spec = (G.city || {}).spec || {}) {
  const v = _ci(spec); if (!rk('c_charters')) return v;
  if (v) return { ...v, mods: Object.fromEntries(Object.entries(v.mods || {}).map(([k, x]) => [k, x * 1.5])) };
  const tags = {}; let n = 0; for (const id in spec) { const s = (BCAT[id].spec || []).find(x => x.id === spec[id]); if (s) { tags[s.tag] = (tags[s.tag] || 0) + 1; n++; } }
  const top = Object.entries(tags).sort((a, b) => b[1] - a[1])[0]; if (!top || top[1] < 2 || top[1] / n < .4) return null;
  return { id: top[0], ...IDENTITY[top[0]], mods: Object.fromEntries(Object.entries(IDENTITY[top[0]].mods || {}).map(([k, x]) => [k, x * 1.5])), n: top[1], of: n };
}; }
{ const _vs = vaultSiege; vaultSiege = function (m, res) {
  const V = ensureVault(), i0 = V.integrity, out = _vs(m, res); if (!out) return out;
  const red = Math.min(.8, .12 * rk('c_vaultm') + (rk('c_sappers') ? .3 : 0) + (rk('c_fortress') && (rtState().fortVet || 0) >= 25 ? .25 : 0));
  if (red && !out.breached) { const back = (i0 - V.integrity) * red; V.integrity = Math.min(100, V.integrity + back); out.dmg = Math.round(out.dmg - back); rtLS(rk('c_vaultm') ? 'c_vaultm' : 'c_sappers', 'Vault integrity saved', Math.round(back)); }
  return out;
}; }
{ const _sv = salvage; salvage = function (itemId) {
  const it = itemById(itemId), v = it ? salvageValue(it) : null, err = _sv(itemId); if (err || !rk('c_eye') || !v) return err;
  let n = 0; for (const k in v) { const x = Math.round(v[k] * .15 * rk('c_eye')); G.res[k] += x; n += x; } rtLS('c_eye', 'Extra salvage', n); return null;
}; }
{ const _rh = requestHelp; requestHelp = function (qk) {
  const q = G.q[qk], left = q ? q.end - G.t : 0, err = _rh(qk); if (err && !(rk('x_masons') && err === 'You have no allies yet.')) return err;
  if (!q) return err; const al = allies().length, pc = G.kingdoms.filter(k => k.stance === 'pact').length;
  let f = .02 * rk('d_hands') * al + (rk('x_masons') ? .04 * al + .04 * pc : 0); if (!f) return err;
  if (err && !pc) return err; q.helped = true; const cut = left * Math.min(.5, f); q.end -= cut; rtLS(rk('x_masons') ? 'x_masons' : 'd_hands', 'Time saved by friends (s)', Math.round(cut)); return null;
}; }
// Emergency Works: builds in progress move 60% faster while ordered
{ const _stp = step; step = function (dt) {
  _stp(dt); if (!G.prog || !G.prog.rt) return; const R = rtState(), now = rtNow();
  if (rk('c_emergency') && R.emerg > now) for (const k of BUILD_Q) { const q = G.q[k]; if (q && !q.chain) q.end -= .6 * dt; }
  if (R.debt && R.debt.left > 0) { R.debt.left = Math.max(0, R.debt.left - dt); if (!R.debt.left) { R.debt = null; _rtLive = null; } }
  rtWonderWatch();
}; }
{ const _oh = onCampHit; onCampHit = function (t, res, m) {
  const s0 = G.prog.asc.shards; _oh(t, res, m); const ds = G.prog.asc.shards - s0;
  if (ds > 0 && rk('a_shard')) { const x = Math.round(ds * .05 * rk('a_shard')); G.prog.asc.shards += x; rtLS('a_shard', 'Extra shards', x); }
}; }
// wonders raised last longer (Monument Patrons, Heliocentric Court)
function rtWonderWatch() {
  const R = rtState(), W = G.prog.wonders || {}, seen = R.wseen ||= {};
  for (const id in W) { const w = W[id]; if (!w || !w.until || seen[id] === w.until) continue; const f = .15 * rk('c_patrons') + (rk('t_helio') ? .5 : 0); if (f && w.until > G.t) { w.until = G.t + (w.until - G.t) * (1 + f); rtLS(rk('t_helio') ? 't_helio' : 'c_patrons', 'Wonder days added', Math.round((w.until - G.t) * f / (1 + f) / DAY)); } seen[id] = w.until; }
}
