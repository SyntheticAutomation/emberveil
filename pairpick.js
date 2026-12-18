/* =====================================================================
   EMBERVEIL — choosing the best commander pair by simulated battle
   A pair's real strength is mostly in its abilities, signatures and doctrine, which
   plain stats can't see (two commanders with the same stats can win every fight or
   lose every fight). So the pair is chosen by the Oracle's own battles, in three
   stages to stay quick:
     1. every free commander leads a few test battles alone: the 6 best leaders
     2. the best leader tries every partner: the 8 best partners
     3. those 6 x 8 pairs fight it out over 24 battles each
   Score: win chance first (anything from 97% counts the same), then troops brought home, then how much more
   of your march than of theirs is left standing.
   Used by ★ Best on camp marches and by Auto-expeditions under "Strongest first".
   ===================================================================== */
// edge: how much more of your march is left than of theirs (it still tells pairs apart when every one of them loses)
const pairScore = o => Math.min(o.p, .97) * 2 + o.surv + (o.edge || 0) * .5;
function pairOdds(tr, a, b, camp, n) {
  const ter = terrainAt(camp.x, camp.y), mkD = enemySide(camp); let w = 0, s = 0, e = 0;
  for (let i = 0; i < n; i++) {
    const r = battle(marchSide('you', tr, a, b, 'camp', ter), mkD()), sa = sum(r.a1) / Math.max(1, sum(r.a0));
    if (r.win) w++; s += sa; e += sa - (r.d0 ? sum(r.d1) / Math.max(1, sum(r.d0)) : 0);
  }
  return { p: w / n, surv: s / n, edge: e / n };
}
// best pair from ids against camp with troops tr; lead: fix the leader (only partners are weighed)
function simBestPair(tr, camp, ids, lead = null) {
  ids = ids.filter(id => cmdState(id)); if (!camp || !sum(tr) || ids.length < 2) return null;
  const rank = (list, f, n, keep) => list.map(x => ({ x, v: pairScore(f(x, n)) })).sort((p, q) => q.v - p.v).slice(0, keep).map(p => p.x);
  const leads = lead ? [lead] : rank(ids, (a, n) => pairOdds(tr, a, null, camp, n), 8, 6);
  const seconds = rank(ids.filter(b => b !== leads[0]), (b, n) => pairOdds(tr, leads[0], b, camp, n), 8, 8);
  let best = null;
  for (const a of leads) for (const b of seconds) if (b !== a) {
    const o = pairOdds(tr, a, b, camp, 24), v = pairScore(o);
    if (!best || v > best.v) best = { cmd: a, cmd2: b, p: o.p, surv: o.surv, v };
  }
  return best;
}

/* ---------- ★ Best on the march screen ---------- */
const bestTroopsFor = M => sum(M.troops || {}) > 0 ? M.troops : Object.fromEntries(TT.map(t => [t, Math.floor((G.troops[t] || 0) * .5)]));
function bestPicksSim(M) {
  const camp = M.tKind === 'camp' ? findTarget('camp', M.tId) : null; if (!camp) return null;
  const free = G.cmds.filter(c => !c.busy).map(c => c.id);
  return simBestPair(bestTroopsFor(M), camp.ref || camp, free);
}
// the ★ Best button weighs by battle; opening the march screen fills in a quick pick at once, then the
// battle-weighed pair a moment later (unless you have already changed it)
{ const _ab = applyBest; applyBest = function (M) {
  _ab(M);
  if (M.kind === 'gather' || M.tKind !== 'camp') return;
  const b = bestPicksSim(M); if (b) { M.cmd = b.cmd; M.cmd2 = b.cmd2; M.best = { cmd: b.cmd, cmd2: b.cmd2, sim: true }; }
}; }
{ const _om = openMarch; openMarch = function (kind) {
  const keep = applyBest; applyBest = function (M) { _applyQuick(M); };
  try { _om(kind); } finally { applyBest = keep; }
  const M = UI.march; if (!M || M.kind === 'gather' || M.tKind !== 'camp') return;
  setTimeout(() => {
    if (UI.march !== M || !M.best || M.cmd !== M.best.cmd || M.cmd2 !== M.best.cmd2) return;
    const b = bestPicksSim(M); if (!b) return;
    M.cmd = b.cmd; M.cmd2 = b.cmd2; M.best = { cmd: b.cmd, cmd2: b.cmd2, sim: true }; renderMarch();
  }, 30);
}; }
// the original quick pick (stats only), used for the first instant fill-in
const _applyQuick = M => { const b = bestPicks(M); M.cmd = b.cmd; M.cmd2 = b.cmd2; if (M.kind === 'gather') { const e = findTarget(M.tKind, M.tId); if (e) { M.troops = bestGatherTroops(M, e); const b2 = bestPicks(M); M.cmd = b2.cmd; M.cmd2 = b2.cmd2; } } M.best = { cmd: M.cmd, cmd2: M.cmd2 }; };

/* ---------- Auto-expeditions, "Strongest first" ---------- */
// strength is measured against a camp at the level your army comfortably beats, with your expedition pool;
// remembered for five minutes of game time (or until troops change by 10%)
let _xpStrong = null;
function xpStrongCamp() { const me = player(), L = Math.max(1, typeof fairCampLvl === 'function' ? fairCampLvl() : 5); return { kind: 'camp', id: '_s', lvl: L, troops: campTroops(L), x: me.x, y: me.y }; }
function xpStrength(ids) {
  const pool = xpPool(), have = sum(pool), key = ids.slice().sort().join();
  if (_xpStrong && _xpStrong.key === key && G.t < _xpStrong.t + 300 && Math.abs(have - _xpStrong.have) <= _xpStrong.have * .1) return _xpStrong;
  const camp = xpStrongCamp(), tr = xpForce(pool, XP_MIX.balanced.w, Math.min(poolOfLines(pool, XP_MIX.balanced.w), 20000));
  const solo = {}; if (sum(tr)) for (const a of ids) solo[a] = pairScore(pairOdds(tr, a, null, camp, 6));
  return (_xpStrong = { key, t: G.t, have, camp, tr, solo, partner: {} });
}
// leaders: strongest by battle, not by Leadership
{ const _xo = xpCmdOrder; xpCmdOrder = function (list) {
  if ((ensureExped().focus || 'raise') !== 'strong' || list.length < 2) return _xo(list);
  const S = xpStrength(list.map(c => c.id)); return list.slice().sort((a, b) => (S.solo[b.id] || 0) - (S.solo[a.id] || 0));
}; }
// partner: the one this leader does best with, by battle
{ const _xs = xpSecond; xpSecond = function (cmd, order) {
  const X = ensureExped(); if ((X.focus || 'raise') !== 'strong') return _xs(cmd, order);
  const rest = order.filter(id => id !== cmd && !cmdState(id).busy); if (!rest.length) return _xs(cmd, order);
  const S = xpStrength(order); if (!sum(S.tr)) return _xs(cmd, order);
  const k = cmd + '|' + rest.slice().sort().join(); if (S.partner[k]) return S.partner[k];
  const b = simBestPair(S.tr, S.camp, [cmd, ...rest], cmd);
  return (S.partner[k] = b ? b.cmd2 : _xs(cmd, order));
}; }
