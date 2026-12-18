'use strict';
/* =====================================================================
   EMBERVEIL — auto-expeditions: farm marauder camps or gather resources
   on a loop. The player picks the mode, how many marches, a camp level
   range or a resource, and a duration (up to unlimited). On autopilot
   the Oracle chooses each march's commander, troop mix and the smallest
   force that still wins at the chosen odds; every part of that can be
   set by hand instead. Runs while the game is open, and time away (a sleeping
   tab or computer, or the game closed, up to 12 hours) is replayed when you come back.
   ===================================================================== */
const XP_MIX = {   // troop mixes by line (shares); 'oracle' lets the Oracle compare them
  balanced: { name: 'Balanced', w: { spear: 1, archer: 1, rider: 1 } },
  spear: { name: 'Lancer-heavy', w: { spear: 3, archer: 1, rider: 1 } },
  archer: { name: 'Longbow-heavy', w: { spear: 1, archer: 3, rider: 1 } },
  rider: { name: 'Outrider-heavy', w: { spear: 1, archer: 1, rider: 3 } },
  custom: { name: 'Custom shares', w: null },
};
const XP_DUR = [1, 2, 4, 8, 12, 24, 48, 72, 0];   // hours; 0 = unlimited (the last stop)
const xpMaxMarches = () => marchSlots();
// the camp-level slider always spans every camp level, 1 to 100: pick any range and, if the map has no free camp in it,
// one rises near Aurelholt (campOnDemand in campscale.js)
function xpTopLevel() { return CAMP_MAX; }
const xpCamps = () => G.camps.filter(c => !c.wonder && !c.rift);
function xpCampRange() { const L = xpCamps().map(c => c.lvl); return L.length ? { lo: Math.min(...L), hi: Math.max(...L) } : { lo: 0, hi: 0 }; }
function ensureExped() {
  G.exped ||= { on: false, mode: 'camps', marches: 2, dur: 4, until: 0, auto: true, odds: .9, keepHome: .3, res: 'auto', minAmt: 5000, hold: true,
    slots: [], stats: { runs: 0, wins: 0, losses: 0, loot: {}, lost: 0 }, log: [] };
  const X = G.exped; X.slots ||= [];
  // commanders who join after you picked are added to your picks (an older save's pick list is opened up once,
  // since it can't tell who joined later); X.pickSeen remembers every commander the list has already met
  if (G.cmds && (!X.pickSeen || X.pickSeen.length !== G.cmds.length)) {
    if (X.pick && !X.pickSeen) X.pick = null;
    else if (X.pick) { const seen = new Set(X.pickSeen); for (const c of G.cmds) if (!seen.has(c.id) && !X.pick.includes(c.id)) X.pick.push(c.id); if (X.pick.length === G.cmds.length) X.pick = null; }
    X.pickSeen = G.cmds.map(c => c.id);
  } while (X.slots.length < 6) X.slots.push({ cmd: 'auto', mix: 'oracle', size: 'oracle', n: 1000, share: { spear: 34, archer: 33, rider: 33 } });
  for (const s of X.slots) if (s.cmd === 'none') s.cmd = 'auto';   // marches no longer go out without commanders
  return X;
}
const xpMine = () => G.marches.filter(m => m.owner === 'you' && m.auto);
let _xpClock = 0;   // while catching up time away, the wall-clock moment being replayed (0 = now)
const xpNow = () => _xpClock || Date.now();
const xpLog = (msg, col) => { const L = ensureExped().log; L.unshift({ at: xpNow(), msg, col }); if (L.length > 12) L.length = 12; };
const xpThreat = () => G.marches.some(m => m.owner !== 'you' && m.tId === 'you' && m.phase === 'out');
const xpIdle = () => G.cmds.filter(c => !c.busy && !c.drill);
// which commanders Autopilot may send (X.pick: null = all), and who it raises first (X.focus)
const XP_FOCUS = { raise: ['Raise my best', 'highest rarity and stars first, while they are below their level cap'], low: ['Lowest level first', 'evens out the roster'], strong: ['Strongest first', 'biggest leadership, fastest clears'] };
const xpAllowed = c => { const X = ensureExped(); return !X.pick || X.pick.includes(c.id); };
function xpCmdOrder(list) {
  const f = ensureExped().focus || 'raise', room = c => c.level < levelCap(c) ? 1 : 0, rar = c => (cmdDef(c.id) || {}).rarity || 0;
  return list.slice().sort((a, b) => f === 'strong' ? (typeof leadCap === 'function' ? leadCap(b.id) - leadCap(a.id) : 0) || b.level - a.level
    : f === 'low' ? room(b) - room(a) || a.level - b.level || rar(b) - rar(a)
    : room(b) - room(a) || rar(b) - rar(a) || (b.stars || 1) - (a.stars || 1) || (levelCap(b) - b.level) - (levelCap(a) - a.level));
}
// troops free for expeditions: what is home, minus the share kept back to defend Aurelholt
function xpPool() { const X = ensureExped(), p = {}; for (const t of TT) p[t] = Math.floor((G.troops[t] || 0) * (1 - X.keepHome)); return p; }
// a force of n troops shaped by line weights, drawn from the best tiers available
function xpForce(pool, w, n) {
  const out = {}; for (const t of TT) out[t] = 0; if (n <= 0) return out;
  const lines = Object.keys(w).filter(l => w[l] > 0), wt = lines.reduce((s, l) => s + w[l], 0);
  for (const l of lines) {
    let want = Math.round(n * w[l] / wt);
    for (const t of TT.filter(t => TROOPS[t].line === l).sort((a, b) => TROOPS[b].tier - TROOPS[a].tier)) { const take = Math.min(want, pool[t] || 0); out[t] += take; want -= take; if (want <= 0) break; }
  }
  return out;
}
const poolOfLines = (pool, w) => Object.keys(w).filter(l => w[l] > 0).reduce((s, l) => s + TT.filter(t => TROOPS[t].line === l).reduce((a, t) => a + (pool[t] || 0), 0), 0);
// the Oracle's verdict for one army against one camp (quick: 30 battles)
// (while replaying time away it asks half as many: the 80-battle confirmation still guards the edge)
const xpOdds = (tr, cmd, camp, n = 30, cmd2 = null) => oracle(() => marchSide('you', tr, cmd, cmd2, 'camp', terrainAt(camp.x, camp.y)), enemySide(camp), _xpFast && n < 80 ? Math.ceil(n / 2) : n);
// a launch counts only if at least this share of the march comes home (your setting, 60–95%; 85% by default)
const xpSurv = () => { const X = ensureExped(); return X.surv == null ? (X.surv = .85) : X.surv; };
// the smallest force of mix w (with commander cmd) that wins at the target odds; null if even the whole pool cannot
// it must also bring home at least xpSurv() of its soldiers
function xpSmallest(pool, w, cmd, camp, odds, cmd2 = null) {
  const full = Math.min(poolOfLines(pool, w), typeof marchCap === 'function' ? marchCap(cmd, cmd2) : Infinity); if (full <= 0) return null; const ok = o => o.p >= odds && o.surv >= xpSurv();
  const big = xpForce(pool, w, full), r = xpOdds(big, cmd, camp, 30, cmd2); if (!ok(r)) return null;
  let lo = 0, hi = full, best = { tr: big, p: r.p, surv: r.surv };
  for (let i = 0; i < 6; i++) { const mid = Math.round((lo + hi) / 2), tr = xpForce(pool, w, mid), o = xpOdds(tr, cmd, camp, 30, cmd2); if (ok(o)) { hi = mid; best = { tr, p: o.p, surv: o.surv }; } else lo = mid; if (hi - lo < full * .03) break; }
  // the smallest force sits right on the edge, where 30 battles can flatter it: confirm with 80, adding 10% until it holds
  for (let n = sum(best.tr); ; ) { const o = xpOdds(best.tr, cmd, camp, 80, cmd2); if (ok(o)) { best.p = o.p; best.surv = o.surv; return best; } if (n >= full) return null; n = Math.min(full, Math.round(n * 1.1)); best = { tr: xpForce(pool, w, n) }; }
}
// the highest camp level this commander pair can beat with its fullest march: at your odds, with 60%+ coming home
function xpBestLevel(pool, cmd, cmd2, mixes, slot) {
  const X = ensureExped(), me = player(), cap = typeof marchCap === 'function' ? marchCap(cmd, cmd2) : Infinity;
  const forces = mixes.map(mk => { const w = mk === 'custom' ? slot.share : XP_MIX[mk].w; return xpForce(pool, w, Math.min(poolOfLines(pool, w), cap, !X.auto && slot.size === 'fixed' ? slot.n : Infinity)); }).filter(f => sum(f) > 0);
  const wins = L => { const v = { kind: 'camp', id: '_v', lvl: L, troops: campTroops(L), x: me.x, y: me.y }; return forces.some(f => { const o = xpOdds(f, cmd, v, 24, cmd2); return o.p >= X.odds && o.surv >= xpSurv(); }); };
  if (!forces.length) return 0;
  // start from where this pair stood last time (a few steps either way), and search the whole range only if it moved far
  const key = cmd + '+' + cmd2, h = _xpLvHint[key];
  let L = 0;
  if (h) {
    if (wins(h)) { L = h; while (L < CAMP_MAX && L < h + 4 && wins(L + 1)) L++; if (L === h + 4) L = 0; }
    else { for (let l = h - 1; l >= Math.max(1, h - 4); l--) if (wins(l)) { L = l; break; } if (!L && h <= 5) return 0; }
  }
  if (!L) {
    if (!wins(1)) return 0;
    let lo = 1, hi = CAMP_MAX; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (wins(mid)) lo = mid; else hi = mid; }
    L = wins(hi) ? hi : lo;
  }
  _xpLvHint[key] = L; return L;
}
const _xpLvHint = {};   // commander pair -> the camp level it could last beat
// the second commander (every march takes two when it can): under "Raise my best" / "Lowest level first" the next of
// your picks in that order, so both share the XP (the second earns ~65%); under "Strongest first" the most Leadership.
// If none of your picks is free, any idle commander rides along rather than leave the post empty.
function xpSecond(cmd, order) {
  const X = ensureExped(), rest = order.filter(id => id !== cmd && !cmdState(id).busy);
  if (rest.length) return (X.focus || 'raise') === 'strong' ? rest.slice().sort((a, b) => leadCap(b) - leadCap(a))[0] : rest[0];
  const any = xpIdle().filter(c => c.id !== cmd).sort((a, b) => leadCap(b.id) - leadCap(a.id))[0]; return any ? any.id : null;
}
// plan one camp march. No level range: each launch works out the highest camp the chosen commanders can beat
// (Oracle odds at your setting, and at least 60% of the march coming home) and goes for the nearest free one of that level.
const _xpNoWin = {};   // commander pair + settings -> { troops on hand, game time } when it last found no camp it could take
function xpPlanCamp(slot) {
  const X = ensureExped(), pool = xpPool(), taken = new Set(G.marches.filter(m => m.owner === 'you').map(m => m.tId)), me = player();
  const idle = xpIdle(), auto = X.auto || slot.cmd === 'auto';
  // Autopilot goes down your chosen commanders in focus order; the next-strongest of your picks rides along as second commander
  // every march takes two commanders: with fewer than two free, or none of your picks free, the march waits
  if (idle.length < 2) return { why: 'every march needs two free commanders' };
  if (auto && X.pick && !X.pick.length) return { why: 'choose at least one commander below' };
  const order = auto ? xpCmdOrder(idle.filter(xpAllowed)).map(c => c.id) : [slot.cmd].filter(c => idle.some(i => i.id === c));
  // the first four in your focus order; if none of them can win, your strongest free picks get a turn, so a march
  // never sits idle just because the commanders being raised are still too weak
  const strong = auto ? order.slice(4).sort((a, b) => leadCap(b) - leadCap(a)).slice(0, 3) : [];
  const cmds = auto ? [...order.slice(0, 4), ...strong] : order;
  if (auto && !cmds.length) return { why: 'all the commanders you chose are busy' };
  if (!cmds.length) return { why: 'the chosen commander is busy' };
  const mixes = X.auto || slot.mix === 'oracle' ? ['balanced', 'spear', 'archer', 'rider'] : [slot.mix];
  const have = sum(pool);
  for (const cmd of cmds) {
    const cmd2 = xpSecond(cmd, auto ? order : []); if (!cmd2) continue;
    // a pair that just failed is not asked again for five minutes, unless it has 10% more troops or levels up
    const nk = [cmd, cmd2, cmd ? cmdState(cmd).level : 0, cmd2 ? cmdState(cmd2).level : 0, X.odds, xpSurv(), mixes.join()].join('|');
    const nw = _xpNoWin[nk]; if (nw && have <= nw.have * 1.1 && G.t < nw.t + 300) continue;
    const L = xpBestLevel(pool, cmd, cmd2, mixes, slot); if (!L) { _xpNoWin[nk] = { have, t: G.t }; continue; }
    // the nearest free camps at that level, then lower ones (real camps ride with bands that can be tougher than the
    // estimate), raising one on demand where a level has none; at most 12 camps are weighed per pair
    let tried = 0;
    for (let lv = L; lv >= 1 && tried < 12; lv--) {
      let camps = xpCamps().filter(c => c.lvl === lv && !taken.has(c.id)).sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y)).slice(0, lv === L ? 3 : 2);
      if (!camps.length && (L - lv) % 3 === 0 && typeof campOnDemand === 'function') { const c = campOnDemand(lv, lv); if (c) camps = [c]; }
      tried += camps.length;
      for (const camp of camps) {
        let best = null;
        // with Autopilot sizing, only the two mixes whose full march does best here are sized down to the smallest
        const ranked = X.auto || slot.size !== 'fixed' ? mixes.map(mk => { const w = mk === 'custom' ? slot.share : XP_MIX[mk].w, f = xpForce(pool, w, Math.min(poolOfLines(pool, w), typeof marchCap === 'function' ? marchCap(cmd, cmd2) : Infinity)); if (sum(f) <= 0) return null; const o = xpOdds(f, cmd, camp, 30, cmd2); return o.p >= X.odds && o.surv >= xpSurv() ? { mk, v: o.p + o.surv } : null; }).filter(Boolean).sort((a, b) => b.v - a.v).slice(0, 2).map(r => r.mk) : mixes;
        for (const mk of ranked) {
          const w = mk === 'custom' ? slot.share : XP_MIX[mk].w;
          if (!X.auto && slot.size === 'fixed') { const tr = xpForce(pool, w, Math.min(slot.n, poolOfLines(pool, w), typeof marchCap === 'function' ? marchCap(cmd) : Infinity)); if (sum(tr) <= 0) continue; const o = xpOdds(tr, cmd, camp); if (o.p >= X.odds && o.surv >= xpSurv() && (!best || o.p > best.p)) best = { tr, p: o.p, surv: o.surv }; continue; }
          const sm = xpSmallest(pool, w, cmd, camp, X.odds, cmd2); if (sm && (!best || sum(sm.tr) < sum(best.tr))) best = sm;
        }
        if (best) return { camp, cmd, cmd2, top: L, ...best };
      }
    }
    _xpNoWin[nk] = { have, t: G.t };
  }
  return { why: `the commanders you chose can't yet beat even a Lv 1 camp at ${Math.round(X.odds * 100)}% odds with ${Math.round(xpSurv() * 100)}% coming home` };
}
// plan one gathering march. The resource: yours, or "whatever is lowest" (fewest hours of stock first). The Oracle then
// weighs every free deposit you can gather (up to your City Level; a top-level one is found if none is near) against
// your best gathering commanders, each with the biggest march their Leadership allows (best carriers first), and
// sends the pair, march and deposit that bring home the most per second of the whole trip.
const xpResOrder = () => { const X = ensureExped(); return X.res === 'auto' ? RES.slice().sort((a, b) => G.res[a] / Math.max(1, prodRate(a)) - G.res[b] / Math.max(1, prodRate(b))) : [X.res]; };
// the biggest march a commander pair can lead, carriers first (siege engines stay home); `need` stops at what the deposit holds
function xpCarriers(pool, cap, cmd, need = Infinity) {
  const tr = {}; for (const t of TT) tr[t] = 0; let room = cap, left = need;
  for (const t of TT.filter(t => TROOPS[t].line !== 'siege').sort((a, b) => TROOPS[b].load - TROOPS[a].load)) {
    if (room <= 0 || left <= 0) break; const per = Math.max(1, capacity({ [t]: 1 }, cmd)); const n = Math.min(pool[t] || 0, room, Math.ceil(left / per)); tr[t] = n; room -= n; left -= n * per;
  }
  return tr;
}
function xpPlanGather(slot) {
  const X = ensureExped(), pool = xpPool(), taken = new Set(G.marches.filter(m => m.owner === 'you').map(m => m.tId)), me = player(), cap = gatherCap();
  const idle = xpIdle(), auto = X.auto || slot.cmd === 'auto';
  let leads;
  if (idle.length < 2) return { why: 'every march needs two free commanders' };
  if (auto && X.pick && !X.pick.length) return { why: 'choose at least one commander below' };
  if (auto) { const ok = idle.filter(xpAllowed).sort((a, b) => (typeof gatherEdge === 'function' ? gatherEdge(b.id) - gatherEdge(a.id) : 0) || leadCap(b.id) - leadCap(a.id)); if (!ok.length) return { why: 'all the commanders you chose are busy' }; leads = ok.slice(0, 3).map(c => c.id); }
  else { if (!idle.some(c => c.id === slot.cmd)) return { why: 'the chosen commander is busy' }; leads = [slot.cmd]; }
  const allowed = idle.filter(c => !auto || xpAllowed(c)).map(c => c.id);
  for (const type of xpResOrder()) {
    let nodes = G.nodes.filter(n => n.type === type && !n.occupied && !taken.has(n.id) && (n.lvl || 1) <= cap && n.amount >= X.minAmt);
    if (!nodes.some(n => (n.lvl || 1) >= cap - 2) && typeof findNode === 'function') { const r = findNode(type, cap); if (r.node && !nodes.includes(r.node)) nodes.push(r.node); }
    if (!nodes.length) continue;
    let best = null;
    for (const cmd of leads) {
      const cmd2 = xpSecond(cmd, allowed); if (!cmd2) continue; const lim = typeof marchCap === 'function' ? marchCap(cmd, cmd2) : 1e9;
      for (const n of nodes) {
        let tr;
        if (!X.auto && slot.size === 'fixed') { const w = slot.mix === 'custom' ? slot.share : (XP_MIX[slot.mix] || XP_MIX.balanced).w || XP_MIX.balanced.w; tr = xpForce(pool, w, Math.min(slot.n, lim)); }
        else tr = xpCarriers(pool, lim, cmd, n.amount);
        if (sum(tr) <= 0) continue;
        const got = Math.min(capacity(tr, cmd), n.amount), rate = gatherRate(tr, cmd, n.type) * nodeRateMul(n.lvl), d = dist(n.x, n.y, me.x, me.y);
        const trip = 2 * d / Math.max(.1, travelSpeed(tr, cmd, 'you', d)) + got / Math.max(1, rate), score = got / trip;
        if (!best || score > best.score) best = { node: n, tr, cmd, cmd2, score, got, trip };
      }
    }
    if (best) return best;
  }
  return { why: sum(pool) <= 0 ? 'no troops free to gather' : 'no free deposits of that kind you can gather' };
}
function xpLaunch(plan, kind) {
  if (!plan.cmd || !plan.cmd2 || plan.cmd === plan.cmd2) return null;   // never a march without two commanders
  const target = kind === 'gather' ? plan.node : plan.camp;
  if (typeof fitCap === 'function') plan.tr = fitCap(plan.tr, marchCap(plan.cmd));
  for (const t of TT) { plan.tr[t] = Math.min(plan.tr[t] || 0, G.troops[t] || 0); G.troops[t] -= plan.tr[t]; }
  if (plan.cmd) cmdState(plan.cmd).busy = true; if (plan.cmd2) cmdState(plan.cmd2).busy = true;
  const m = createMarch('you', plan.cmd, plan.tr, player(), target, kind === 'gather' ? 'gather' : 'attack'); m.auto = true; if (plan.cmd2) m.cmd2 = plan.cmd2;
  ensureExped().stats.runs++;
  xpLog(kind === 'gather' ? `⛏ ${fmt(sum(plan.tr))} troops to a Lv ${target.lvl || 1} ${NODE_NAME[target.type]} for ~${fmt(plan.got || 0)} ${RES_NAME[target.type].toLowerCase()} (${fmtT(plan.trip || 0)} round trip)${plan.cmd ? ' with ' + cmdDef(plan.cmd).name + (plan.cmd2 ? ' + ' + cmdDef(plan.cmd2).name : '') : ''}` : `⚔ ${fmt(sum(plan.tr))} troops${plan.cmd ? ' under ' + cmdDef(plan.cmd).name + (plan.cmd2 ? ' + ' + cmdDef(plan.cmd2).name : '') : ''} → camp Lv ${target.lvl} (Oracle ${Math.round(plan.p * 100)}%)`, '#bdb49e');
  return m;
}
// planning runs thousands of quick battles, so after a plan finds nothing it waits longer each time (6s, 12s ... 60s)
let _xpT = 0, _xpWhy = '', _xpWait = 3;
function expedTick(dt) {
  _xpT += dt; if (_xpT < _xpWait) return; _xpT = 0;
  const X = ensureExped(); if (!X.on) return;
  if (X.until && xpNow() > X.until) { X.on = false; xpLog('Duration over: expeditions stand down. Marches in the field come home.', '#f2c14e'); notify('Auto-expeditions finished their run', 'good'); return; }
  if (X.hold && xpThreat()) { _xpWhy = 'holding: an enemy army is marching on ' + CN() + ''; return; }
  const n = xpMine().length; if (n >= Math.min(X.marches, xpMaxMarches())) { _xpWhy = ''; return; }
  if (marchesOut() >= marchSlots()) { _xpWhy = `all ${marchSlots()} march slots are in use`; return; }
  const slot = X.slots[n] || X.slots[0], plan = X.mode === 'gather' ? xpPlanGather(slot) : _xpFast ? xpPlanCampFast(slot) : xpPlanCamp(slot);
  if (plan.why) { const w = typeof woundedTotal === 'function' ? woundedTotal() : 0; _xpWhy = 'waiting: ' + plan.why + (w ? ` (${fmt(w)} wounded are healing)` : ''); _xpWait = Math.min(60, _xpWait * 2); return; }
  _xpWhy = ''; _xpWait = 3; xpLaunch(plan, X.mode === 'gather' ? 'gather' : 'camps');
}
{ const _s = step; step = function (dt) { _s(dt); expedTick(dt); }; }
// results: battle reports and homecomings of auto marches
{ const _mr = makeReport; makeReport = function (m, t, res, loot, helpers) { const r = _mr.apply(this, arguments); if (m.auto && m.owner === 'you') { const S = ensureExped().stats; res.win ? S.wins++ : S.losses++; S.lost += sum(res.a0) - sum(res.a1); if (!res.win && _xpFast) delete _xpFast[(m.cmd || '-') + '+' + (m.cmd2 || '-')]; if (!res.win) xpLog(`✗ Lost at camp Lv ${t.lvl || '?'}: the camp was stronger than foreseen`, '#ff9a8a'); } return r; }; }
{ const _hc = homecoming; homecoming = function (m) { if (m.owner === 'you') _xpWait = 3; if (m.auto && m.owner === 'you') { const S = ensureExped().stats; for (const r of RES) if (m.loot[r] > 0) S.loot[r] = (S.loot[r] || 0) + m.loot[r]; const got = RES.filter(r => m.loot[r] > 0).map(r => `${fmt(m.loot[r])} ${RES_NAME[r]}`).join(', '); if (got) xpLog('↩ Home with ' + got, '#8fd6a4'); } return _hc.apply(this, arguments); }; }
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); ensureExped(); }; }

/* ---------- time away: your marches and the expedition loop keep going ----------
   When the page sleeps (a hidden tab, a sleeping computer) or the game was closed, the catch-up used to settle
   production and queues only: marches froze where they stood and the loop sent nothing. Now your own marches
   (and, if it is on, the auto-expedition loop) are replayed over the time away, up to the same 12 hours.
   Rival armies stay where they were: nobody attacks you while you're away. Replaying is quick because a
   commander pair that won keeps its plan (camp level and army) until it loses or its troops run short. */
let _xpFast = null;   // pair -> last winning camp plan, used only while replaying
function xpPlanCampFast(slot) {
  const X = ensureExped(), pool = xpPool(), taken = new Set(G.marches.filter(m => m.owner === 'you').map(m => m.tId)), me = player();
  for (const k in _xpFast) {
    const c = _xpFast[k]; if ((c.cmd && cmdState(c.cmd).busy) || (c.cmd2 && cmdState(c.cmd2).busy)) continue;
    if (c.cmd && !xpAllowed({ id: c.cmd })) continue;
    // fewer troops than last time: the same shape scaled down (no further than 60% of it)
    const f = Math.min(1, ...TT.filter(t => c.tr[t] > 0).map(t => (pool[t] || 0) / c.tr[t])); if (f < .6) continue;
    const tr = {}; for (const t of TT) tr[t] = Math.floor((c.tr[t] || 0) * f);
    // the same camp level, or one below when the army had to shrink; every camp rides with its own band, so the
    // Oracle still checks the army against that camp (80 battles), adding a fifth and then two fifths more (as far
    // as troops and Leadership allow) if the band is tougher
    const cap = typeof marchCap === 'function' ? marchCap(c.cmd, c.cmd2) : Infinity;
    let won = null;
    for (const lv of f < 1 && c.top > 1 ? [c.top, c.top - 1] : [c.top]) {
      let camp = xpCamps().filter(x => x.lvl === lv && !taken.has(x.id)).sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y))[0];
      if (!camp && typeof campOnDemand === 'function') camp = campOnDemand(lv, lv);
      if (!camp) continue;
      for (const g of [1, 1.2, 1.4]) {
        const t2 = {}; for (const t of TT) t2[t] = Math.min(pool[t] || 0, Math.floor((tr[t] || 0) * g));
        if (g > 1 && sum(t2) > cap) break;
        const o = xpOdds(t2, c.cmd, camp, 80, c.cmd2); if (o.p >= X.odds && o.surv >= xpSurv()) { won = { ...c, top: lv, tr: t2, camp, p: o.p, surv: o.surv }; break; }
      }
      if (won) break;
    }
    if (won) { _xpFast[k] = { ...c, top: won.top, tr: { ...won.tr } }; return won; }
    delete _xpFast[k];
  }
  const p = xpPlanCamp(slot); if (!p.why) _xpFast[(p.cmd || '-') + '+' + (p.cmd2 || '-')] = { cmd: p.cmd, cmd2: p.cmd2, top: p.camp.lvl, tr: { ...p.tr }, p: p.p, surv: p.surv };
  return p;
}
// The replay runs in slices of ~40 ms so the page stays responsive; the realm holds still until it is done.
// Slices are chained through a message channel, which background tabs don't slow down the way they slow timers.
let _xpRep = null;
const _xpCh = typeof MessageChannel === 'function' ? new MessageChannel() : null;
if (_xpCh) _xpCh.port1.onmessage = () => xpReplaySlice();
const xpNext = () => _xpCh ? _xpCh.port2.postMessage(0) : setTimeout(xpReplaySlice, 0);
function xpReplayStart(fromMs, away, real) {
  const X = ensureExped(), mine = G.marches.filter(m => m.owner === 'you');
  if (!mine.length && !X.on) return false;
  const S = X.stats;
  _xpRep = { fromMs, away, real: Math.max(away, real || 0), done: 0, t0: G.t, others: G.marches.filter(m => m.owner !== 'you'), before: { runs: S.runs, wins: S.wins, losses: S.losses, loot: { ...S.loot } } };
  G.marches = mine; _xpFast = {};
  xpCatchShow();
  xpNext();
  return true;
}
// While the replay runs, a quiet screen covers the realm: no map, no battle sounds, no panels redrawn per battle.
function xpCatchShow() {
  const R = _xpRep; if (!R) return;
  let el = document.getElementById('xpCatch');
  if (!el) { el = document.createElement('div'); el.id = 'xpCatch'; document.body.appendChild(el); }
  el.innerHTML = `<div class="xcc glass"><div class="xct">☾ The Reach catches up</div>
    <div class="dim small xcs">You were away ${fmtT(R.real)}${R.real > R.away + 60 ? `. The realm keeps up to ${fmtT(R.away)} of it` : ''}: your marches and Auto-expeditions are being played out.</div>
    <div class="xcbar"><i></i></div><div class="row sp small xcn"><span class="xcp">0%</span><span class="xcc2"></span></div></div>`;
  el.classList.remove('out'); xpCatchTick();
}
function xpCatchTick() {
  const R = _xpRep, el = document.getElementById('xpCatch'); if (!R || !el) return;
  const S = ensureExped().stats, pc = Math.min(100, Math.round(R.done / Math.max(1, R.away) * 100));
  el.querySelector('.xcbar i').style.width = pc + '%'; el.querySelector('.xcp').textContent = pc + '%';
  el.querySelector('.xcc2').textContent = `${S.runs - R.before.runs} marches sent · ${S.wins - R.before.wins} won · ${S.losses - R.before.losses} lost`;
}
function xpCatchHide() {
  const el = document.getElementById('xpCatch'); if (!el) return;
  el.classList.add('out'); setTimeout(() => { if (!_xpRep) el.remove(); }, 450);
}
function xpReplaySlice() {
  const R = _xpRep; if (!R) return;
  const X = ensureExped(), quiet = window.notify, onRep = UI.onReport, t = performance.now(); window.notify = () => { }; UI.onReport = null;
  try {
    while (R.done < R.away && performance.now() - t < 60) {
      const s = Math.min(2, R.away - R.done); R.done += s; G.t += s; _xpClock = R.fromMs + R.done * 1000;
      updateMarches(s); healTick(s); expedTick(s);
      if (!X.on && !G.marches.length) R.done = R.away;
    }
  } catch (e) { console.error(e); R.done = R.away; }
  finally { window.notify = quiet; UI.onReport = onRep; _xpClock = 0; }
  xpCatchTick();
  if (R.done < R.away) { _xpWhy = `catching up the time away: ${Math.round(R.done / R.away * 100)}%`; xpNext(); return; }
  xpReplayEnd();
}
function xpReplayEnd() {
  const R = _xpRep; if (!R) return; _xpRep = null; _xpFast = null; _xpWhy = ''; xpCatchHide();
  for (const k in _xpNoWin) delete _xpNoWin[k];   // its times were in the replayed hours
  const dT = G.t - R.t0; G.t = R.t0;
  for (const m of G.marches) { if (m.gEnd != null) m.gEnd -= dT; if (m.gStart != null) m.gStart -= dT; }
  G.marches = G.marches.concat(R.others); _xpT = 0; _xpWait = 3;
  const S = ensureExped().stats, runs = S.runs - R.before.runs, won = S.wins - R.before.wins, lost = S.losses - R.before.losses;
  const got = RES.filter(r => (S.loot[r] || 0) > (R.before.loot[r] || 0)).map(r => `${fmt((S.loot[r] || 0) - (R.before.loot[r] || 0))} ${RES_NAME[r]}`).join(', ');
  if (runs || won || lost) {
    xpLog(`☾ While you were away (${fmtT(R.away)}): ${runs} marches sent${won + lost ? `, ${won} won, ${lost} lost` : ''}${got ? ' · brought home ' + got : ''}`, '#9fc3ff');
    notify(`Auto-expeditions kept going while you were away: ${runs} marches${got ? ', ' + got : ''}`, 'good');
  }
  window.__xpReplayed = { runs, won, lost, away: R.away };
}
// nothing else moves, and the map isn't drawn, while the replay runs
{ const _u = update; update = function () { if (_xpRep) return; return _u.apply(this, arguments); }; }
{ const _r = render; render = function () { if (_xpRep) return; return _r.apply(this, arguments); }; }
{ const _oc = offlineCatchUp; offlineCatchUp = function () {
  if (_xpRep) return null;
  const last = G.prog && G.prog.lastReal, real = last ? (Date.now() - last) / 1000 : 0, away = Math.min(12 * 3600, real);
  const gathering = away >= 120 ? G.marches.filter(m => m.owner === 'you' && m.phase === 'gather') : [];
  const o = _oc.apply(this, arguments); if (!o) return o;
  for (const m of gathering) m.gEnd += o.away;   // the replay moves gathering marches on itself
  o.exped = xpReplayStart(Date.now() - o.away * 1000, o.away, real);
  return o;
}; }
// for tests: run a replay to the end right now
function xpReplayNow() { while (_xpRep) { const R = _xpRep; const t = R.done; xpReplaySlice(); if (_xpRep && _xpRep.done === t) break; } }

/* ---------- the Expeditions panel ---------- */
function expedStatus() {
  const X = ensureExped(), n = xpMine().length;
  if (!X.on) return '<span class="dim">Standing down</span>';
  return `<b style="color:#8fd6a4">Running</b> · ${n} / ${Math.min(X.marches, xpMaxMarches())} marches out · ${X.until ? 'until ' + fmtWhen(X.until) : 'no time limit'}${_xpWhy ? `<div class="dim small">${_xpWhy}</div>` : ''}`;
}
function expedCardHTML() {
  const X = ensureExped();
  return `<div class="sect">Auto-expeditions</div><div class="card cexped"><div class="row sp"><span>${X.mode === 'gather' ? '⛏ Gathering' : '⚔ Marauder camps'} · ${expedStatus()}</span><button class="btn sm ${X.on ? '' : 'grn'}" data-xp="open">⚙ Set up</button></div></div>`;
}
function openExped() {
  const X = ensureExped(), top = xpTopLevel(), maxM = xpMaxMarches(), di = XP_DUR.indexOf(X.dur), S = X.stats;
  const chip = (k, v, label, on) => `<button class="tchip ${on ? 'on' : ''}" data-xp="${k}" data-v="${v}">${label}</button>`;
  const slider = (k, min, max, v, step = 1) => `<input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-xps="${k}">`;
  const cmdOpts = sel => `<option value="auto" ${sel === 'auto' ? 'selected' : ''}>Oracle picks</option>${G.cmds.map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${cmdDef(c.id).name} (Lv ${c.level})</option>`).join('')}`;
  const mixOpts = sel => `<option value="oracle" ${sel === 'oracle' ? 'selected' : ''}>Oracle's best mix</option>${Object.entries(XP_MIX).map(([k, m]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${m.name}</option>`).join('')}`;
  let h = `<div class="row sp"><div><div class="h big" style="font-size:22px">Auto-expeditions</div><div class="mute small">Marches go out on their own, again and again. If the page sleeps or the game is closed, the time away (up to 12 hours) is played out when you return. ${expedStatus()}</div></div><button class="btn ghost sm" data-xp="close">✕</button></div>
    <div class="sect">What to do</div><div class="cpol">${chip('mode', 'camps', '⚔ Farm marauder camps', X.mode === 'camps')}${chip('mode', 'gather', '⛏ Gather resources', X.mode === 'gather')}</div>
    <div class="xpgrid">
      <label>Marches at once <b>${X.marches}</b> <span class="dim small">(${maxM} march slots${nextMarchSlotAt() ? `; another at City Level ${nextMarchSlotAt()}` : ', the most there are'})</span>${slider('marches', 1, maxM, Math.min(X.marches, maxM))}</label>
      <label>Duration <b>${!X.dur ? 'Unlimited' : X.dur + ' h'}</b>${slider('dur', 0, XP_DUR.length - 1, di < 0 ? 2 : di)}</label>
      <label>Keep at home to defend <b>${Math.round(X.keepHome * 100)}%</b>${slider('keepHome', 0, 80, Math.round(X.keepHome * 100), 5)}</label>
      ${X.mode === 'gather' ? `<div class="small xprule">⛏ <b>Each launch sends the most rewarding gathering trip</b>: for your resource (or whatever is lowest), the Oracle weighs every free deposit up to your City Level (Lv ${gatherCap()}; it finds a top-level one if none is near) against your best gathering commanders, each with the biggest march they can lead, and sends the pair, march and deposit that bring home the most per second of the trip.</div>` : ''}
      ${X.mode === 'camps' ? `<div class="small xprule">⚔ <b>Each launch goes for the highest camp your commanders can beat</b>: the Oracle tries every level and picks the top one it wins at your odds with at least ${Math.round(xpSurv() * 100)}% of the march coming home, then sends the smallest force that does it.</div>
      <label>Only attack when the Oracle foresees at least <b>${Math.round(X.odds * 100)}%</b> victory${slider('odds', 60, 99, Math.round(X.odds * 100))}</label>
      <label>Bring home at least <b>${Math.round(xpSurv() * 100)}%</b> of each march${slider('surv', 60, 95, Math.round(xpSurv() * 100))}<span class="dim small">Higher: fewer wounded, slightly lower camps.</span></label>`
      : `<label>Resource</label><div class="cpol">${chip('res', 'auto', 'Whatever is lowest', X.res === 'auto')}${RES.map(r => chip('res', r, RES_NAME[r], X.res === r)).join('')}</div>
      <label>Smallest deposit worth the trip <b>${fmt(X.minAmt)}</b>${slider('minAmt', 0, 20000, X.minAmt, 1000)}</label>`}
    </div>
    <label class="toggle" data-xp="hold"><span class="sw ${X.hold ? 'on' : ''}"></span><span>Hold new marches while an enemy army marches on ${CN()}</span></label>
    <label class="toggle" data-xp="auto"><span class="sw ${X.auto ? 'on' : ''}"></span><span><b>Autopilot</b> <span class="dim small">· the Oracle picks each march's commander, troop mix and the smallest force that wins at your odds${X.mode === 'gather' ? ' (for gathering: the best gatherers, the biggest march and the richest deposit for the trip)' : ''}</span></span></label>
    ${X.auto && X.mode === 'camps' ? `<div class="sect">Commanders</div><div class="xpcmds">
      <div class="cpol">${Object.entries(XP_FOCUS).map(([k, [n, d]]) => `<button class="tchip ${(X.focus || 'raise') === k ? 'on' : ''}" data-xp="focus" data-v="${k}" title="${d}">${n}</button>`).join('')}</div>
      <div class="dim small">${XP_FOCUS[X.focus || 'raise'][1]}. The Oracle sends the first of your picks, in this order, that can win at your odds.</div>
      <div class="xppick">${xpCmdOrder(G.cmds).map(c => { const d = cmdDef(c.id), on = xpAllowed(c); return `<button class="xpc ${on ? 'on' : ''}" data-xp="pick" data-v="${c.id}" title="${d.name} · Lv ${c.level}/${levelCap(c)}${c.busy ? ' · away' : ''}">${typeof face === 'function' ? face(c.id, 30) : ''}<span><b style="color:${RARITY[d.rarity].col || '#ddd'}">${d.name.split(' ')[0]}</b><small>Lv ${c.level}/${levelCap(c)}</small></span></button>`; }).join('')}</div>
      <div class="row" style="gap:6px"><button class="btn ghost xs" data-xp="pickall">Use all</button><button class="btn ghost xs" data-xp="picknone">Clear</button><span class="dim small">${X.pick ? (X.pick.length ? `${X.pick.length} of ${G.cmds.length} chosen` : 'none chosen: marches wait until you choose at least one') : `all ${G.cmds.length} commanders`} · new commanders are added as they join</span></div></div>` : ''}
    ${X.auto ? '' : `<div class="sect">Each march</div><div class="xpslots">${X.slots.slice(0, X.marches).map((s, i) => `<div class="xpslot"><b>March ${i + 1}</b>
      <select class="winput" data-xpc="cmd" data-i="${i}">${cmdOpts(s.cmd)}</select>
      <select class="winput" data-xpc="mix" data-i="${i}">${mixOpts(s.mix)}</select>
      <select class="winput" data-xpc="size" data-i="${i}"><option value="oracle" ${s.size === 'oracle' ? 'selected' : ''}>${X.mode === 'gather' ? 'Just enough to empty it' : 'Smallest force that wins'}</option><option value="fixed" ${s.size === 'fixed' ? 'selected' : ''}>Fixed size</option></select>
      ${s.size === 'fixed' ? `<input class="winput" type="number" min="1" value="${s.n}" data-xpc="n" data-i="${i}" title="Troops in this march">` : ''}
      ${s.mix === 'custom' ? `<span class="small">${['spear', 'archer', 'rider'].map(l => `${TROOPS[l].name} <input class="winput xpshare" type="number" min="0" max="100" value="${s.share[l]}" data-xpc="share" data-l="${l}" data-i="${i}">%`).join(' ')}</span>` : ''}</div>`).join('')}</div>`}
    <div class="row mt" style="gap:8px"><button class="btn ${X.on ? 'red' : 'grn'}" data-xp="toggle">${X.on ? '■ Stop' : '▶ Start'}</button>${X.mode === 'camps' ? '<button class="btn ghost" data-xp="preview">✧ Ask the Oracle now</button>' : ''}<span id="xpPreview" class="small"></span></div>
    <div class="sect">So far</div><div class="small">${S.runs} marches · ${S.wins} won · ${S.losses} lost · ${fmt(S.lost)} troops fallen (most were wounded, not killed) · brought home ${RES.filter(r => S.loot[r]).map(r => `${ic(r)} ${fmt(S.loot[r])}`).join(' ') || 'nothing yet'} <button class="btn ghost xs" data-xp="reset">reset</button></div>
    ${X.log.length ? `<div class="clog">${X.log.slice(0, 8).map(l => `<div style="color:${l.col}"><span class="dim">${fmtWhen(l.at)}</span> ${l.msg}</div>`).join('')}</div>` : ''}`;
  openModal(h); $('#modalCard').classList.add('wide'); UI.exped = true;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-xp]'); if (!b || !G) return; const X = ensureExped(), a = b.dataset.xp, v = b.dataset.v;
  if (a === 'open') return openExped();
  if (a === 'close') { UI.exped = false; return closeModal(); }
  if (a === 'mode') X.mode = v; if (a === 'res') X.res = v; if (a === 'hold') X.hold = !X.hold; if (a === 'auto') X.auto = !X.auto;
  if (a === 'focus') X.focus = v;
  if (a === 'pick') { const cur = X.pick || G.cmds.map(c => c.id); X.pick = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]; if (X.pick.length === G.cmds.length) X.pick = null; }
  if (a === 'pickall') X.pick = null; if (a === 'picknone') X.pick = [];
  if (a === 'reset') { X.stats = { runs: 0, wins: 0, losses: 0, loot: {}, lost: 0 }; X.log = []; }
  if (a === 'toggle') { X.on = !X.on; if (X.on) { X.until = !X.dur ? 0 : Date.now() + X.dur * 3600e3; _xpWait = 3; _xpT = 3; xpLog(`Expeditions begin: ${X.mode === 'gather' ? 'gathering' : 'the highest camps your commanders can beat'}, ${X.marches} march${X.marches > 1 ? 'es' : ''}, ${!X.dur ? 'no time limit' : X.dur + ' h'}`, '#f2c14e'); } else xpLog('Expeditions stopped. Marches in the field come home on their own.', '#f2c14e'); }
  if (a === 'preview') { const p = xpPlanCamp(X.slots[0]); const el = $('#xpPreview'); if (el) el.innerHTML = p.why ? `<span style="color:#ff9a8a">${p.why}</span>` : `Next: camp Lv ${p.camp.lvl} (the highest these commanders can take: Lv ${p.top}) with ${fmt(sum(p.tr))} troops${p.cmd ? ' under ' + cmdDef(p.cmd).name : ''}${p.cmd2 ? ' and ' + cmdDef(p.cmd2).name : ''} · ${Math.round(p.p * 100)}% victory, ~${Math.round(p.surv * 100)}% survive`; return; }
  if (['mode', 'res', 'hold', 'spare', 'auto', 'reset', 'toggle', 'focus', 'pick', 'pickall', 'picknone'].includes(a)) { openExped(); renderPanel(true); }
});
document.addEventListener('input', e => {
  const s = e.target.closest('[data-xps]'); if (!s || !G) return; const X = ensureExped(), k = s.dataset.xps, v = +s.value;
  if (k === 'marches') X.marches = v; if (k === 'dur') { X.dur = XP_DUR[v]; if (X.on) X.until = !X.dur ? 0 : Date.now() + X.dur * 3600e3; }
  if (k === 'keepHome') X.keepHome = v / 100; if (k === 'odds') X.odds = v / 100; if (k === 'surv') X.surv = v / 100; if (k === 'minAmt') X.minAmt = v;
  const lab = s.closest('label'); if (lab) { const bEl = lab.querySelector('b'); if (bEl) bEl.textContent = k === 'dur' ? (!X.dur ? 'Unlimited' : X.dur + ' h') : k === 'keepHome' || k === 'odds' ? Math.round(v) + '%' : k === 'minAmt' ? fmt(v) : v; }
});
document.addEventListener('change', e => {
  const c = e.target.closest('[data-xpc]'); if (c && G) { const X = ensureExped(), s = X.slots[+c.dataset.i], k = c.dataset.xpc; if (k === 'share') s.share[c.dataset.l] = clamp(+c.value || 0, 0, 100); else if (k === 'n') s.n = Math.max(1, +c.value || 1); else s[k] = c.value; if (k === 'mix' || k === 'size') openExped(); return; }
  if (e.target.closest('[data-xps="marches"]') && !ensureExped().auto) openExped();
});
// the card lives in the Army tab
{ const _at = TABS.army; TABS.army = function () { return expedCardHTML() + _at(); }; }
