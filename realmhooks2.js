/* Realm Talents, part two: diplomacy, the stars, time away, discovery, titles and the talents you act on. */

/* ================= diplomacy ================= */
{ const _gg = giftGain; giftGain = function (k, res, amt) { const v = _gg(k, res, amt); return rk('d_tongue') ? Math.min(25, v * (1 + RM('gift'))) : v; }; }
{ const _nb = nationRelBase; nationRelBase = function () { return _nb() + 3 * rk('d_welcome') + (rk('d_oathkeeper') ? 10 : 0); }; }
{ const _se = spawnEnvoy; spawnEnvoy = function (onlyFrom) {
  const ids = new Set(G.envoys.map(e => e.id)), out = _se(onlyFrom), r = rk('d_patient');
  if (r) for (const e of G.envoys) if (!ids.has(e.id)) { e.at += 30 * r; if (e.amt && e.type === 'demand') e.amt = Math.round(e.amt * (1 - .1 * r)); }
  return out;
}; }
{ const _du = dipUpdate; dipUpdate = function (dt) {
  const ne = G.nextEnvoy; _du(dt);
  if (rk('d_gilded')) for (const k of ais()) k.gifts = Math.max(0, k.gifts - dt / 120 * .25 * rk('d_gilded'));
  if (rk('d_hall') && G.nextEnvoy > ne) G.nextEnvoy -= (G.nextEnvoy - G.t) * .15 * rk('d_hall');
}; }
{ const _ss = setStance; setStance = function (k, s) {
  const t0 = k.truce || 0; _ss(k, s);
  if (rk('d_scribes') && (k.truce || 0) > t0 && k.truce > G.t) k.truce = G.t + (k.truce - G.t) * (1 + .25 * rk('d_scribes'));
  if (s === 'war' && G.prog && G.prog.rt) rtState().peaceSince = rtNow();
}; }
// honor: gains are scaled; the Hidden Throne caps it
let _rtHonor = null;
function rtHonorTick() {
  if (typeof G.honor !== 'number') return; if (_rtHonor == null) { _rtHonor = G.honor; return; }
  const d = G.honor - _rtHonor;
  if (d > 0) { const f = (1 + .2 * rk('d_word') + (rk('d_oathkeeper') ? .25 : 0)) * (rk('d_web') ? .5 : 1); if (f !== 1) G.honor = clamp(_rtHonor + d * f, -100, 100); }
  if (rk('d_throne')) G.honor = Math.min(20, G.honor);
  _rtHonor = G.honor;
  const R = rtState(); if (G.honor >= 80) { R.honorSince ||= rtNow(); } else R.honorSince = 0;
}
{ const _ob = oathbreak; oathbreak = function (k) { if (G.prog && G.prog.rt) { rtState().oathAt = rtNow(); rtState().honorSince = 0; } return _ob(k); }; }
{ const _ri = resolveEnvoy; resolveEnvoy = function (id, accept) {
  const e = G.envoys.find(x => x.id === id), out = _ri(id, accept);
  if (e && accept && e.type === 'aid' && rk('d_favours')) rtMarker(1, 'aid sent to an ally');
  return out;
}; }
function rtMarker(n, why) { const R = rtState(); const b = R.markers || 0; R.markers = Math.min(5, b + n); if (R.markers > b) { rtLS('d_favours', 'Markers earned', R.markers - b); notify(`A favour is owed to you (${why}). Markers: ${R.markers}.`, 'good'); } }
// refugees: provinces falling between other realms, or rising up, send people to your gates
function rtRefugees(p, mil0, why) {
  if (!rk('d_gates') || !p || (G.world && G.world.offline && Math.random() < .5)) return;
  let n = Math.round(Math.min(40 + 8 * G.b.keep, (mil0 || 0) * .06) * (rk('d_opengates') ? 3 : 1)); if (n < 2) return;
  const tr = TT.filter(t => typeof tierUnlocked !== 'function' || tierUnlocked(t)), sp = tr.filter(t => TROOPS[t].line === 'spear').pop() || TT[0], ar = tr.filter(t => TROOPS[t].line === 'archer').pop() || sp;
  G.troops[sp] = (G.troops[sp] || 0) + Math.round(n * .6); G.troops[ar] = (G.troops[ar] || 0) + Math.round(n * .4);
  G.honor = clamp((G.honor || 0) + 1, -100, 100); const w = rtCnt('refugees'); rtLS('d_gates', 'Refugees taken in', n);
  if (rk('d_favours') && w % 4 === 0) rtMarker(1, 'refugees sheltered');
  if (rk('d_opengates') && w % 5 === 0) { const mine = G.world.provs.filter(q => q.owner === 'you'); if (mine.length) { const q = pick(mine); q.dev = (q.dev || 0) + 1; rtLS('d_opengates', 'Development settled', 1); } }
  if (rk('d_ferryman') && Math.random() < .1 && typeof grantRelic === 'function') { grantRelic(rollRelic(G.b.keep), G.b.keep); rtLS('d_ferryman', 'Relics carried across', 1); }
  if (typeof wlog === 'function') wlog('you', `${fmt(n)} refugees from ${p.name} ${why} reach the gates of ${CN()}.`, '#9be3c0', 1, ['you']);
}
{ const _cp = capture; capture = function (p, who, h) { const old = p.owner, m0 = p.mil; _cp(p, who, h); if (!G.prog || !G.prog.rt) return; if (old && old !== 'you' && who !== 'you') rtRefugees(p, m0, 'fleeing the fighting'); rtDiscordFire(old, who); }; }
{ const _rv = revolt; revolt = function (p) { const m0 = p.mil; _rv(p); if (G.prog && G.prog.rt) rtRefugees(p, m0, 'fleeing the uprising'); }; }
{ const _cw = civilWar; civilWar = function (k) { const out = _cw(k); if (rk('d_opengates')) { const p = provsOf(k.id)[0]; if (p) rtRefugees(p, p.mil, 'fleeing the civil war'); } return out; }; }
function rtDiscordFire(a, b) { const R = rtState(), P = R.plots || {}; if (!a || !b) return; const key = [a, b].sort().join('|'); if (P[key] && rtNow() - P[key] < 864e5 * 2) { rtCnt('discordFires'); delete P[key]; } }
{ const _io2 = intelOf; intelOf = function (k) { const v = _io2(k); return rk('d_web') && k && k.id !== 'you' ? Math.max(50, v) : v; }; }
{ const _sa = summonAllies; summonAllies = function (target) {
  const before = new Set(G.marches), out = _sa(target); if (!rk('d_accord')) return out;
  for (const m of G.marches) if (!before.has(m)) { const a = kingdomById(m.owner); if (!a) continue; for (const t of TT) { const x = Math.floor((a.troops[t] || 0) * .214); a.troops[t] -= x; m.troops[t] = (m.troops[t] || 0) + x; } }
  return out;
}; }
{ const _ps = politicsStep; politicsStep = function () { _ps(); const W = G.world; if (rk('t_last') && W.coal && W.coal.vs === 'you') { W.coal = null; wlog('you', 'The coalition against you cannot hold: no crown will sign against the Last Treaty.', '#9be3c0', 2, ['you']); } }; }

/* ================= the stars ================= */
const shipStatsRaw = shipStats;
{ const _sst = shipStats; shipStats = function (s, fit = s.fit) {
  const o = _sst(s, fit); if (!G || !G.prog || !G.prog.rt) return o;
  o.speed *= 1 + RM('shipspeed'); o.cargo *= 1 + RM('shipcargo'); o.shield *= Math.max(.2, 1 + RM('shield'));
  o.mine *= 1 + RM('metal') + (rk('a_known') && s.at ? Math.min(10, ((rtState().seams || {})[s.at] || 0)) * .02 : 0);
  o.jump = Math.round((o.jump + RM('jump')) * 10) / 10; return o;
}; }
{ const _sp = spacePower; spacePower = function () {
  if (!G.space || !rk('a_mother')) return _sp();
  const vals = G.space.ships.map(s => { const st = shipStats(s); return st.fire * 2 + (st.hull + st.shield) / 15; }).sort((a, b) => b - a); if (!vals.length) return 0;
  const war = G.space.ships.filter(s => shipStatsRaw(s).fire > 0).length;
  return vals[0] * Math.min(2.4, 1.6 + .08 * Math.max(0, war - 1)) + vals.slice(1).reduce((a, b) => a + b, 0) * .5;
}; }
{ const _ash = arriveShip; arriveShip = function (s) {
  const m0 = G.space.metal, known0 = G.space.known.length, cargo = s.cargo, from = s.mineAt, to = s.trip && s.trip.to, b = to && bodyById(to);
  _ash(s); if (!G.prog || !G.prog.rt) return;
  if (G.space.known.length > known0 && rk('a_bounty')) { const x = Math.round((G.space.metal - m0) * .25 * rk('a_bounty')); G.space.metal += x; rtLS('a_bounty', 'Starmetal in bounties', x); }
  if (to === 'aurel' && cargo > 0 && from && rk('a_known')) { const S = rtState().seams ||= {}; S[from] = Math.min(10, (S[from] || 0) + 1); }
  if (b && (b.danger || 0) >= 400) rtCnt('horizon');
}; }
{ const _ss2 = sendShips; sendShips = function (ids, toBody, mode = 'go') {
  const b = bodyById(toBody), d0 = b ? b.danger : 0, f = 1 + RM('danger') + (rk('a_beacons') ? .05 * G.space.known.length : 0);
  if (b && d0 && f > 1) b.danger = Math.floor(d0 / f);
  let err; try { err = _ss2(ids, toBody, mode); } finally { if (b) b.danger = d0; }
  if (!err && toBody === 'aurel' && rk('a_homeward')) for (const id of ids) { const s = shipById(id); if (s && s.trip) { s.trip.end = s.trip.start + (s.trip.end - s.trip.start) * .6; s.trip.scale *= .6; } }
  return err;
}; }
{ const _pt = planTrip; planTrip = function (fromBody, toBody, speed, jump, size = 1) {
  const p = _pt(fromBody, toBody, speed, jump, size); if (!p || !rk('a_sling') || p.hops < 2) return p;
  const f = Math.max(.65, 1 - .08 * (p.hops - 1)); for (const l of p.legs) l.d *= f; p.total *= f; p.shipHours *= f; return p;
}; }
{ const _sh = sbHurt; sbHurt = function (ships, d) { _sh(ships, d); if (rk('a_salvage') && G.space) { const x = Math.round(ships.reduce((s, sh) => s + 300 * (HULLS[sh.hull] ? HULLS[sh.hull].tier || 1 : 1), 0) * d); G.space.metal += x; rtLS('a_salvage', 'Starmetal salvaged', x); } }; }
function rtFate() { const R = rtState(), F = R.fate ||= { n: rk('a_destiny') ? 1 : 0, at: rtNow() }; const back = Math.floor((rtNow() - F.at) / (2 * HOUR)); if (back > 0) { F.n = Math.min(3, F.n + back); F.at += back * 2 * HOUR; } if (F.n >= 3) F.at = rtNow(); return F.n; }
// the omens: the next weather is rolled ahead of time, so it can be shown
{ const _rw = rollWeather; rollWeather = function (force) {
  const R = G && G.prog && G.prog.rt; if (force || !R || !(rk('a_omens') || rk('e_weather'))) return _rw(force);
  _rw(R.nextW || undefined);
  let type = 'clear', r = Math.random(); for (const [k, p] of WEATHER_ODDS[season()]) if ((r -= p) <= 0) { type = k; break; } R.nextW = type;
}; }

/* ================= time away ================= */
{ const _oc = offlineCatchUp; offlineCatchUp = function () {
  const last = G.prog && G.prog.lastReal, R = G.prog && G.prog.rt; if (!R || !last) return _oc();
  const real = (Date.now() - last) / 1000, cap = 12 * 3600 + 3600 * rk('a_quiet') + ((rk('e_ages') || rk('a_patient')) ? 8 * 3600 : 0);
  R._off = true; _rtLive = null; const res0 = { ...G.res }; let o;
  try {
    if (rk('c_nightshift') && real >= 120) for (const k of BUILD_Q) { const q = G.q[k]; if (q) { const left = q.end - G.t; q.end -= Math.min(left, Math.min(real, 12 * 3600) * .15); } }
    o = _oc(); if (!o) return o;
    const extra = Math.max(0, Math.min(cap, real) - 12 * 3600);
    if (extra > 0) { for (const r of RES) G.res[r] += prodRate(r) * extra; for (const k in G.q) if (G.q[k]) { G.q[k].start -= extra; G.q[k].end -= extra; } processQueues(); o.away += extra; }
    if (rk('e_ages') || rk('a_patient')) for (const r of RES) G.res[r] += (G.res[r] - res0[r]) * .1;
    if (rk('a_still') && G.space) { let got = 0; const t = Math.min(cap, real); for (const s of G.space.ships) if (s.status === 'mining' || (s.auto && s.mineAt)) { const b = bodyById(s.mineAt || s.at), st = shipStats(s); if (b && b.mine) got += st.mine * b.mine * t * .6 * .5; } got = Math.floor(got); if (got) { G.space.metal += got; rtLS('a_still', 'Starmetal mined while away', got); } }
    o.gained = RES.map(r => `${fmt(G.res[r] - res0[r])} ${RES_NAME[r]}`).join(', ');
  } finally { R._off = false; _rtLive = null; }
  return o;
}; }

/* ================= the tick ================= */
let _rtTk = 0;
{ const _pg = progTick; progTick = function (dt) {
  _pg(dt); if (!G.prog) return; _rtTk += dt; if (_rtTk < 2) return; _rtTk = 0;
  const R = rtState(); R.peaceSince ||= rtNow(); if (G.kingdoms.some(k => k.stance === 'war')) R.peaceSince = rtNow();
  rtHonorTick(); rtLaneTick(); rtFate();
  if (R.echo && rtNow() - (R.echoAt || 0) > HOUR) { for (const k in R.echo) R.echo[k] = Math.floor(R.echo[k] * .95); R.echoAt = rtNow(); }
  if (R.futures) for (const r in R.futures) { const f = R.futures[r]; if (f && rtNow() >= f.at) { G.res[r] += f.back; rtLS('e_futures', 'Returned from futures', f.back); notify(`Ember Futures: ${fmt(f.back)} ${RES_NAME[r]} delivered.`, 'good'); delete R.futures[r]; } }
  if (R.merchant && R.merchant.until < rtNow()) R.merchant = null;
  if (R.fallow) R.fallow.rest = Math.min(24, (rtNow() - R.fallow.since) / HOUR);
  if (rk('a_align') && skyNow().triple) rtCnt('veil');
  rtDiscover(); rtTitleTick();
}; }

/* ---------------- hidden talents: what finds them, and how close you are (0..1) ---------------- */
const RT_SEEK = {
  e_panic: () => (rtState().cnt.panicSold || 0) / 50000,
  e_brimming: () => (rtState().cnt.fullRet || 0) / 20,
  e_stormfor: () => (rtState().cnt.stormGather || 0) / 250000,
  m_pyrrhic: () => (rtState().cnt.pyrrhic || 0) / 3,
  m_ashen: () => rtState().cnt.ashen ? 1 : 0,
  m_dread: () => (rtState().cnt.dread || 0) / 5,
  c_hammers: () => rtState().cnt.hammers ? 1 : 0,
  c_unbroken: () => Math.max(rtState().unbrStreak || 0, rtState().cnt.unbroken || 0) / 8,
  c_patient: () => rtState().cnt.patient ? 1 : 0,
  d_unseen: () => (rtState().cnt.discordFires || 0) / 3,
  d_oathkeeper: () => { const s = rtState().honorSince; return s ? (rtNow() - s) / (3 * 864e5) : 0; },
  d_ferryman: () => (rtState().cnt.refugees || 0) / 20,
  a_horizon: () => rtState().cnt.horizon ? 1 : 0,
  a_orrery: () => G.space ? G.space.known.length / SYSTEMS.length : 0,
  a_veil: () => rtState().cnt.veil ? 1 : 0,
  t_silk: () => Math.min(rtVassals(), G.kingdoms.filter(k => k.trade).length / 3, ['economy', 'military', 'diplomacy'].every(d => rtSpentIn(d) >= 10) ? 1 : .3),
  t_helio: () => Math.min(Object.values(G.prog.wonders || {}).filter(w => w && w.until > G.t).length / 2, allies().length ? 1 : 0, G.space ? G.space.known.length / 6 : 0),
  t_last: () => (rtState().cnt.lastwar || 0) / 1,
};
const RT_CLUE = {
  e_panic: 'Sell 50,000 of a resource at an exchange priced 2.0 or higher.', e_brimming: 'Bring 20 armies home with every sack full.', e_stormfor: 'Gather 250,000 during storms and snow.',
  m_pyrrhic: 'Win 3 battles that cost 60% of the host.', m_ashen: 'Beat a level 10+ camp with siege engines alone.', m_dread: 'Rout 5 foes before the fourth round.',
  c_hammers: 'Have three builders finish within two minutes.', c_unbroken: 'Repel 8 real attacks in a row.', c_patient: 'Finish a build of 3+ days with no speedup.',
  d_unseen: 'Sow discord, and see three of those pairs come to blows.', d_oathkeeper: 'Hold honor at 80 or more for 3 days.', d_ferryman: 'Shelter 20 refugee waves.',
  a_horizon: 'Send a ship to the deepest dark.', a_orrery: 'Chart every system.', a_veil: 'Be watching when all three lamps of the sky burn together.',
  t_silk: 'Hold a vassal and 3 trade partners, with 10+ points in Economy, Military and Diplomacy.', t_helio: 'Two wonders, an ally, and six charted systems at once.', t_last: 'Win a city battle while at war with three realms.',
};
function rtSeek(id) { try { return clamp(RT_SEEK[id] ? RT_SEEK[id]() : 0, 0, 1); } catch (e) { return 0; } }
function rtJournal() { try { return JSON.parse(localStorage.getItem('emberveil.journal') || '{}'); } catch (e) { return {}; } }
function rtDiscover() {
  if (G.dev && G.dev.reveal) return; if (window.__noNationPrompt) return;  // QA runs never discover
  const R = rtState();
  for (const id in RT_SEEK) if (!R.found[id] && rtSeek(id) >= 1) rtFind(id);
}
function rtFind(id) {
  const R = rtState(); if (R.found[id]) return;
  R.found[id] = { at: Date.now(), nation: G.nation || null };
  const J = rtJournal(); J[id] ||= Date.now(); try { localStorage.setItem('emberveil.journal', JSON.stringify(J)); } catch (e) { }
  const n = RT[id]; notify(`Discovered: ${n.name}.`, 'season'); if (typeof annal === 'function') annal(`${CN()} uncovered a hidden talent: ${n.name}.`, '#e8c8ff');
  emit('realmFound', { id });
}
// hint tiers: 0 silhouette, 1 whisper (a third of the way, or found in another save), 2 found
const rtTier = id => rtState().found[id] ? 2 : (rtSeek(id) >= .34 || rtJournal()[id]) ? 1 : 0;

/* ---------------- build titles ---------------- */
const RT_TITLES = [
  { id: 'merchant', name: 'The Merchant Emperor', why: 'Economy and Diplomacy over half your points, 4+ trade partners', test: s => s.eco + s.dip >= .55 && s.partners >= 4 },
  { id: 'pacifist', name: 'The Pacifist Trading Empire', why: '7 days without war, 3+ trade partners, little Military', test: s => s.peaceDays >= 7 && s.partners >= 3 && s.mil <= .1 },
  { id: 'reaper', name: 'The Necromantic Warlord', why: 'Legion of Echoes, with Military a third of your points', test: s => rk('m_echoes') && s.mil >= .3 },
  { id: 'legion', name: 'The Immortal Legion', why: 'Mercy Road or Field Surgeons carrying a Military build', test: s => s.mil >= .3 && (rk('e_mercy') || rk('m_surgeons') >= 2) },
  { id: 'siege', name: 'The Siege Engineer', why: 'Construction and Military half your points, a quarter of your army engines', test: s => s.con + s.mil >= .5 && s.siegeShare >= .25 },
  { id: 'shadow', name: 'The Shadow Diplomat', why: 'Diplomacy a third of your points, discord sown 3 times', test: s => s.dip >= .3 && (s.R.cnt.discord || 0) >= 3 },
  { id: 'astral', name: 'The Astral Tyrant', why: 'Astral over a third of your points, 4+ ships', test: s => s.ast >= .35 && s.ships >= 4 },
  { id: 'kingmaker', name: 'The Kingmaker', why: 'Three wars begun from the Hidden Throne', test: s => rk('d_throne') && ((s.R.ls.d_throne || {})['Wars begun'] || 0) >= 3 },
  { id: 'vassal', name: 'The Vassal-Lord', why: 'Three vassals', test: s => rtVassals() >= 3 },
  { id: 'ferry', name: "The Ferryman's Realm", why: '30 refugee waves sheltered', test: s => (s.R.cnt.refugees || 0) >= 30 },
  { id: 'oath', name: 'The Oathkeeper', why: 'Honor 55+, three allies', test: s => (G.honor || 0) >= 55 && allies().length >= 3 },
  { id: 'nomad', name: 'The Nomadic Conqueror', why: 'March speed +20%, Military a quarter, 200 camps beaten', test: s => RM('march') >= .2 && s.mil >= .25 && (G.prog.stats.campWins || 0) >= 200 },
  { id: 'chrono', name: 'The Chronomancer', why: 'Build, research and training speed together +90%', test: s => RM('bspeed') + RM('rspeed') + RM('tspeed') >= .9 && s.con >= .3 },
  { id: 'industry', name: 'The Industrial Superpower', why: 'Economy and Construction over 60% of your points', test: s => s.eco + s.con >= .6 },
  { id: 'balanced', name: 'The Balanced Sovereign', why: '90+ points, every discipline between 14% and 26%', test: s => s.total >= 90 && ['eco', 'mil', 'con', 'dip', 'ast'].every(k => s[k] >= .14 && s[k] <= .26) },
  { id: 'warhost', name: 'The Warhost', why: 'Military the largest discipline', test: s => s.mil >= .4 },
  { id: 'steward', name: 'The Steward', why: 'Economy the largest discipline', test: s => s.eco >= .4 },
  { id: 'architect', name: 'The Architect', why: 'Construction the largest discipline', test: s => s.con >= .4 },
  { id: 'envoy', name: 'The Envoy', why: 'Diplomacy the largest discipline', test: s => s.dip >= .4 },
  { id: 'stargazer', name: 'The Stargazer', why: 'Astral the largest discipline', test: s => s.ast >= .4 },
];
function rtShares() {
  const R = rtState(), tot = Math.max(1, rtSpent()), sh = d => rtSpentIn(d) / tot;
  const siege = TT.filter(t => TROOPS[t].line === 'siege').reduce((a, t) => a + (G.troops[t] || 0), 0);
  return { R, total: rtSpent(), eco: sh('economy'), mil: sh('military'), con: sh('construction'), dip: sh('diplomacy'), ast: sh('astral'), partners: G.kingdoms.filter(k => k.trade).length,
    peaceDays: (rtNow() - (R.peaceSince || rtNow())) / 864e5, siegeShare: siege / Math.max(1, sum(G.troops)), ships: G.space ? G.space.ships.length : 0 };
}
function rtTitleNow() { if (rtSpent() < 10) return null; const s = rtShares(); return RT_TITLES.find(t => { try { return t.test(s); } catch (e) { return false; } }) || null; }
let _rtTT = 0;
function rtTitleTick(force) {
  if (!force && rtNow() - _rtTT < 60e3) return; _rtTT = rtNow();
  const R = rtState(), t = rtTitleNow(); if (!t) return;
  if (!R.titles[t.id]) { R.titles[t.id] = Date.now(); if (R.title && R.title !== t.id) notify(`The Reach now calls you ${t.name}.`, 'season'); }
  if (!R.pinTitle) R.title = t.id;
}
const rtTitle = () => { const R = rtState(); const t = RT_TITLES.find(x => x.id === R.title); return t ? t.name : null; };

/* ---------------- learning and unlearning ---------------- */
function rtOnLearn(id) {
  const R = rtState();
  if (id === 'd_pax') R.peaceSince = rtNow();
  if (id === 'a_destiny') R.fate = { n: 1, at: rtNow() };
}
function rtOnUnlearn(id) {
  const R = rtState();
  if (id === 'e_fallow') R.fallow = null; if (id === 'e_golden') R.golden = 0; if (id === 'c_emergency') R.emerg = 0;
  if (id === 'm_forced') R.forced = false; if (id === 'c_crunch') R.crunch = null; if (id === 'a_destiny') R.fate = { n: 0, at: rtNow() };
  if (id === 'e_futures' && R.futures) for (const r in R.futures) { G.res[r] += Math.round(R.futures[r].put * .9); delete R.futures[r]; }
}

/* ================= talents you act on (buttons in the detail panel) ================= */
const RT_ACT = {
  e_golden: { label: () => rtState().golden > rtNow() ? `Ringing · ${fmtT((rtState().golden - rtNow()) / 1000)}` : 'Ring the bells', can: () => rtState().goldenDay !== rtDayKey() ? null : 'The bells rang today.',
    run: () => { const R = rtState(); R.golden = rtNow() + HOUR; R.goldenDay = rtDayKey(); rtLS('e_golden', 'Golden Hours rung', 1); } },
  e_futures: { pick: () => RES, label: r => rtState().futures && rtState().futures[r] ? `${RES_NAME[r]}: back in ${fmtT((rtState().futures[r].at - rtNow()) / 1000)}` : `Escrow 2 h of ${RES_NAME[r]}`,
    can: r => { const F = rtState().futures || {}; if (F[r]) return 'Already in escrow.'; return G.res[r] >= prodRate(r) * 7200 ? null : 'Not enough in store.'; },
    run: r => { const R = rtState(), F = R.futures ||= {}, put = Math.floor(prodRate(r) * 7200); G.res[r] -= put; F[r] = { put, back: Math.round(put * 1.15), at: rtNow() + 8 * HOUR }; } },
  e_fallow: { pick: () => RES, label: r => rtState().fallow && rtState().fallow.res === r ? `${RES_NAME[r]} lies fallow · rest ${Math.floor(rtState().fallow.rest || 0)}` : `Let ${RES_NAME[r]} lie fallow`,
    can: r => { const F = rtState().fallow; if (F && F.res === r) return 'Already fallow.'; if (F && rtNow() - F.since < 6 * HOUR) return 'The decree can change every 6 hours.'; return null; },
    run: r => { const R = rtState(), F = R.fallow; const bloom = F ? { res: F.res, rest: Math.floor(F.rest || 0), until: rtNow() + 12 * HOUR } : null; R.fallow = { res: r, since: rtNow(), rest: 0, bloom }; } },
  e_night: { pick: () => (rtState().merchant && rtState().merchant.until > rtNow() ? rtState().merchant.offers : []).map(o => o.id), label: id => { const o = rtState().merchant.offers.find(x => x.id === id); return `${o.name}${o.cost.gold ? ' · ' + fmt(o.cost.gold) + ' Gold' : ''}`; }, can: () => null, run: id => { const e = rtNightBuy(id); if (e) notify(e, 'bad'); } },
  c_emergency: { label: () => rtState().emerg > rtNow() ? 'Stand down the works' : 'Order Emergency Works', can: () => null, run: () => { const R = rtState(); R.emerg = R.emerg > rtNow() ? 0 : rtNow() + 4 * HOUR; } },
  c_crunch: { pick: () => BIDS.filter(id => G.b[id] > 0), label: id => (rtState().crunch === id ? '★ ' : '') + BUILDINGS[id].name, can: id => { const R = rtState(); if (R.crunch === id) return 'Already the priority.'; return R.crunchAt && rtNow() - R.crunchAt < 12 * HOUR ? 'The priority can change every 12 hours.' : null; }, run: id => { const R = rtState(); R.crunch = id; R.crunchAt = rtNow(); } },
  c_temporal: { label: () => rtState().debt ? `In debt · ${fmtT(rtState().debt.left)}` : 'Finish the longest build now', can: () => { const R = rtState(); if (R.debt) return 'Repay the current debt first.'; if (R.tempDay === rtDayKey()) return 'Once a day.'; return BUILD_Q.some(k => G.q[k]) ? null : 'Nothing is being built.'; },
    run: () => { const R = rtState(), k = BUILD_Q.filter(k => G.q[k]).sort((a, b) => G.q[b].end - G.q[a].end)[0], q = G.q[k], left = Math.min(8 * 3600, q.end - G.t); q.end -= left; processQueues(); R.debt = { left }; R.tempDay = rtDayKey(); rtLS('c_temporal', 'Hours borrowed', Math.round(left / 360) / 10); } },
  m_forced: { label: () => rtState().forced ? 'Rest the columns' : 'Order the Forced March', can: () => null, run: () => { const R = rtState(); R.forced = !R.forced; } },
  d_discord: { pick: () => rtPairs(), label: k => `${shortOf(k[0])} ⟷ ${shortOf(k[1])} · ${fmt(rtDiscordCost())} Gold`, can: k => rtDiscordWhy(k), run: k => rtDiscord(k) },
  d_throne: { pick: () => rtThronePicks(), label: k => `${shortOf(k[0])} against ${shortOf(k[1])}`, can: k => { const R = rtState(); if ((R.markers || 0) < 2) return 'Needs 2 Markers.'; if (rtNow() - (R.throneAt || 0) < 2 * 864e5) return 'Every 2 days.'; return null; },
    run: k => { const R = rtState(); R.markers -= 2; R.throneAt = rtNow(); G.honor = clamp((G.honor || 0) - 6, -100, 100); declareWar(k[0], k[1], 'at the urging of a trusted friend'); rtLS('d_throne', 'Wars begun', 1); } },
  d_favours: { label: () => `Spend a Marker: send demanding envoys home (${rtState().markers || 0} held)`, can: () => (rtState().markers || 0) < 1 ? 'No Markers.' : G.envoys.some(e => e.type === 'demand') ? null : 'No envoy is demanding anything.',
    run: () => { const R = rtState(); R.markers--; G.envoys = G.envoys.filter(e => e.type !== 'demand'); rtLS('d_favours', 'Demands turned away', 1); } },
  d_congress: { label: () => 'Call the Congress of Ash', can: () => rtState().congress === weekKey() ? 'Once a week.' : rtAiWars().length ? null : 'No wars to end.',
    run: () => { const R = rtState(), wars = rtAiWars(); for (const [a, b] of wars) makePeace(a, b, 'at the Congress of Ash'); R.congress = weekKey(); rtLS('d_congress', 'Wars ended at the table', wars.length); } },
  a_weather: { label: () => 'Ask the clouds again', can: () => rtState().wxDay === rtDayKey() ? 'Once a day.' : null, run: () => { const R = rtState(); R.wxDay = rtDayKey(); R.nextW = null; rollWeather(); rtLS('a_weather', 'Skies rerolled', 1); } },
  a_secondsky: { label: () => 'Call the Ember Comet', can: () => rtState().skyWeek === weekKey() ? 'Once a week.' : skyOpen('comet') ? 'The comet is already overhead.' : null,
    run: () => { const R = rtState(), d = rtDayN(); R.cometOff = ((20 - (d % 20)) % 20 + 20) % 20; R.skyWeek = weekKey(); rtLS('a_secondsky', 'Comets called', 1); } },
  x_alchemy: { pick: () => ['food', 'wood', 'stone', 'gold', 'buy'], label: r => r === 'buy' ? 'Buy 10 metal for 1,500 Grain' : `Sell 10 metal for ${fmt(10 * ({ food: 60, wood: 60, stone: 40, gold: 8 })[r])} ${RES_NAME[r]}`,
    can: r => { const R = rtState(), dk = rtDayKey(), A = R.alch && R.alch.d === dk ? R.alch : { d: dk, s: 0, b: 0 }; if (r === 'buy') return A.b >= 2000 ? 'Daily limit.' : G.res.food < 1500 ? 'Not enough Grain.' : null; return A.s >= 2000 ? 'Daily limit.' : (G.space ? G.space.metal : 0) < 10 ? 'Not enough starmetal.' : null; },
    run: r => { const R = rtState(), dk = rtDayKey(); R.alch = R.alch && R.alch.d === dk ? R.alch : { d: dk, s: 0, b: 0 }; if (r === 'buy') { G.res.food -= 1500; G.space.metal += 10; R.alch.b += 10; } else { G.space.metal -= 10; G.res[r] += 10 * ({ food: 60, wood: 60, stone: 40, gold: 8 })[r]; R.alch.s += 10; } rtLS('x_alchemy', 'Metal exchanged', 10); } },
  x_starsteel: { pick: () => LINES, label: l => `Temper ${LINE_NAME[l] || l} (Lv ${(rtState().temper || {})[l] || 0}) · ${fmt(rtTemperCost(l))} metal`, can: l => ((rtState().temper || {})[l] || 0) >= 10 ? 'Fully tempered.' : (G.space ? G.space.metal : 0) < rtTemperCost(l) ? 'Not enough starmetal.' : null,
    run: l => { const R = rtState(), T = R.temper ||= {}; G.space.metal -= rtTemperCost(l); T[l] = (T[l] || 0) + 1; } },
  x_starfall: { pick: () => G.camps.filter(c => !c.wonder && (typeof isExplored !== 'function' || isExplored(c.x, c.y))).sort((a, b) => b.lvl - a.lvl).slice(0, 4), label: c => `Strike a level ${c.lvl} camp`, can: () => rtNow() - (rtState().fallAt || 0) < 3 * 864e5 ? 'Every 3 days.' : null,
    run: c => { const R = rtState(), fire = G.space ? G.space.ships.reduce((s, sh) => s + shipStats(sh).fire, 0) : 0, f = c.rift ? .1 : Math.min(.3, .1 + fire / (c.lvl * 400)); let n = 0; for (const k in c.troops) { const x = Math.floor(c.troops[k] * f); c.troops[k] -= x; n += x; } if (!c.rift && G.space) G.space.metal += 40 * c.lvl; R.fallAt = rtNow(); rtLS('x_starfall', 'Marauders struck from orbit', n); notify(`Starfall: ${fmt(n)} marauders burn.`, 'season'); } },
  x_omen: { label: () => 'Declare an omen of peace', can: () => rtState().omen === weekKey() ? 'Once a week.' : null,
    run: () => { const R = rtState(); let n = 0; for (const k of ais()) if (k.civ && G.kingdoms.some(o => o !== k && atWar(k.id, o.id))) { k.civ.weary = Math.min(100, (k.civ.weary || 0) + 20); n++; } R.omen = weekKey(); rtLS('x_omen', 'Realms made weary', n); } },
};
const rtTemperCost = l => Math.round(150 * Math.pow(1.55, (rtState().temper || {})[l] || 0));
const rtAiWars = () => { const out = [], ks = ais(); for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (atWar(ks[i].id, ks[j].id)) out.push([ks[i].id, ks[j].id]); return out; };
function rtPairs() { const ks = ais(), out = []; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (!atWar(ks[i].id, ks[j].id)) out.push([ks[i].id, ks[j].id]); return out.slice(0, 12); }
const rtDiscordCost = () => Math.round((900 + G.t * .2) * (rk('d_web') ? .5 : 1) * (rk('d_unseen') ? .5 : 1));
function rtDiscordWhy(k) { const R = rtState(), key = k.slice().sort().join('|'), cd = 864e5 * (rk('d_unseen') ? .5 : 1); if (R.plots && R.plots[key] && rtNow() - R.plots[key] < cd) return 'Already sown; once a day per pair.'; if (Math.max(intelOf(kingdomById(k[0])), intelOf(kingdomById(k[1]))) < 40) return 'Needs 40 intel on one of them.'; return G.res.gold < rtDiscordCost() ? `Needs ${fmt(rtDiscordCost())} Gold.` : null; }
function rtDiscord(k) { const R = rtState(), t = tieOf(k[0], k[1]); G.res.gold -= rtDiscordCost(); t.griev = clamp(t.griev + 18, 0, 100); t.tension = clamp((t.tension || 0) + 12, 0, 100); t.trust = clamp(t.trust - 10, -100, 100); (R.plots ||= {})[k.slice().sort().join('|')] = rtNow(); rtCnt('discord'); rtLS('d_discord', 'Discord sown', 1); }
function rtThronePicks() { const ks = ais().filter(k => { const t = tieOf(k.id, 'you'); return t && t.trust >= 60; }), out = []; for (const a of ks) for (const b of ais()) if (a !== b && !atWar(a.id, b.id)) out.push([a.id, b.id]); return out.slice(0, 10); }
function rtAct(id, arg) {
  const A = RT_ACT[id]; if (!A || !rk(id)) return 'Not learned.';
  const why = A.can(arg); if (why) return why; A.run(arg); _rtLive = null; return null;
}
// the Entropy Engine's charge: how much of the hoard lies outside every shelter
function rtCharge() { let E = 0; for (const r of RES) E += Math.max(0, G.res[r] - protectedRes(r).total) * RES_VALUE[r]; return Math.min(1, E / (50000 * Math.pow(Math.max(1, G.b.keep), 1.2))); }
