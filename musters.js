/* =====================================================================
   EMBERVEIL — the Muster (auto-training) and the garrison report
   Auto-training keeps the War Hall busy: it trains the best tier you have
   unlocked, in the troop mix you choose, never spending below your reserve.
   With "answer threats" on, an army marching on Aurelholt shifts training
   toward the troops that counter it.
   The garrison report shows what the troops at home are good and bad
   against, and asks the Oracle how the walls would hold against any
   army marching on you.
   ===================================================================== */
const LINE_BEATS = { spear: 'rider', rider: 'archer', archer: 'spear' };            // spear beats riders, riders beat archers, archers beat spears
const LINE_LOSES = { spear: 'archer', rider: 'spear', archer: 'rider' };
const LINE_LABEL = { spear: 'infantry', archer: 'archers', rider: 'cavalry', siege: 'siege engines' };
function ensureMuster() {
  G.muster ||= { on: false, mix: { spear: 34, archer: 33, rider: 33, siege: 0 }, reserve: .25, batch: 1, threats: true, trained: 0, log: [] };
  return G.muster;
}
const linePower = tr => { const o = { spear: 0, archer: 0, rider: 0, siege: 0 }; for (const t of TT) if (tr[t]) o[TROOPS[t].line] += tr[t] * (TROOPS[t].atk + TROOPS[t].def + TROOPS[t].hp) / 10; return o; };
const shares = o => { const s = Object.values(o).reduce((a, b) => a + b, 0) || 1; const r = {}; for (const k in o) r[k] = o[k] / s; return r; };
const incomingArmies = () => G.marches.filter(m => m.owner !== 'you' && m.tId === 'you' && m.phase === 'out');
// what to aim for: the chosen mix, pulled toward the counters of anything marching on us
function musterTarget() {
  const M = ensureMuster(), want = shares({ ...M.mix }), inc = incomingArmies();
  if (M.threats && inc.length) {
    const foe = shares(linePower(inc.reduce((o, m) => { for (const t of TT) o[t] = (o[t] || 0) + (m.troops[t] || 0); return o; }, {})));
    const counter = { spear: 0, archer: 0, rider: 0, siege: 0 }; for (const l in LINE_BEATS) counter[l] = foe[LINE_BEATS[l]] || 0;
    const cs = shares(counter); for (const l in want) want[l] = want[l] * .4 + (cs[l] || 0) * .6;
  }
  return want;
}
// the reserve counts the Muster's own recent spending back in, so batch after batch cannot whittle it away;
// that spending fades over half an hour of game time, and what you spend yourself lowers the floor as it should
const MUSTER_FADE = 1800;
function musterSpent(k) { const M = ensureMuster(), s = (M.spent || {})[k]; return s ? s.amt * Math.pow(.5, (G.t - s.at) / MUSTER_FADE) : 0; }
function musterSpend(cost) { const M = ensureMuster(); M.spent ||= {}; for (const k in cost) M.spent[k] = { amt: musterSpent(k) + cost[k], at: G.t }; }
function musterFloor(k) { return (G.res[k] + musterSpent(k)) * ensureMuster().reserve; }
// the next batch the Muster would train: the line furthest below its target share, at its best unlocked tier
function musterPlan() {
  const M = ensureMuster(), want = musterTarget(), have = shares(linePower(G.troops));
  const order = LINES.filter(l => want[l] > .001).sort((a, b) => (want[b] - (have[b] || 0)) - (want[a] - (have[a] || 0)));
  for (const line of order) {
    const type = TT.filter(t => TROOPS[t].line === line && tierUnlocked(t)).pop(); if (!type) continue;
    let n = Math.floor(batchMax() * M.batch);
    for (const k in TROOPS[type].cost) n = Math.min(n, Math.floor(Math.max(0, G.res[k] - musterFloor(k)) / TROOPS[type].cost[k]));
    if (n >= Math.max(10, batchMax() * M.batch * .1)) return { type, n, line };
  }
  return { why: 'Not enough resources above your reserve for a worthwhile batch.' };
}
let _msT = 0;
// auto-promote: the line with the most older troops moves them up to its best open tier, above the reserve
function promotePlan() {
  const M = ensureMuster(), per = Math.floor(batchMax() * M.batch);
  const lines = LINES.map(l => ({ l, ...promotable(l) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
  for (const x of lines) {
    const from = x.from[0], one = promoteCost(from, x.top, 1); let n = Math.min(G.troops[from], per);
    for (const k in one) n = Math.min(n, Math.floor(Math.max(0, G.res[k] - musterFloor(k)) / one[k]));
    if (n >= Math.min(G.troops[from], Math.max(10, per * .1))) return { from, to: x.top, n };
  }
  return lines.length ? { why: 'Not enough resources above your reserve to promote.' } : null;
}
function musterTick(dt) {
  _msT += dt; if (_msT < 2) return; _msT = 0;
  const M = ensureMuster(); if ((!M.on && !M.promote) || G.q.train) return;
  if (M.promote) { const pp = promotePlan(); if (pp && !pp.why) { const c = promoteCost(pp.from, pp.to, pp.n); if (!startPromote(pp.from, pp.to, pp.n)) { musterSpend(c); M.promoted = (M.promoted || 0) + pp.n; M.log.unshift({ at: Date.now(), msg: `Promoting ${fmt(pp.n)} ${TROOPS[pp.from].name} to ${TROOPS[pp.to].name}` }); M.log.length = Math.min(M.log.length, 12); return; } } }
  if (!M.on) return;
  const p = musterPlan(); M.why = p.why || ''; if (p.why) return;
  const cost = {}; for (const k in TROOPS[p.type].cost) cost[k] = TROOPS[p.type].cost[k] * p.n;
  if (!startTrain(p.type, p.n)) { musterSpend(cost); M.trained += p.n; M.log.unshift({ at: Date.now(), msg: `Training ${fmt(p.n)} ${TROOPS[p.type].name}` }); M.log.length = Math.min(M.log.length, 12); }
}
{ const _s = step; step = function (dt) { _s(dt); if (G && G.prog) musterTick(dt); }; }
{ const _e = ensureProgression; ensureProgression = function () { _e(); ensureMuster(); }; }

// offline: when the War Hall frees up while you are away, auto-training and auto-promote start the next
// batch from that moment (backdated, as the builders do), batch after batch, until the absence runs out
{ const _off = offlineCatchUp; offlineCatchUp = function () {
  const last = G.prog && G.prog.lastReal, away = last ? Math.min(12 * 3600, (Date.now() - last) / 1000) : 0;
  let free = G.q.train ? Math.max(0, G.q.train.end - G.t) : 0;   // seconds into the absence when the War Hall frees
  const o = _off(); const M = ensureMuster();
  if (!o || away < 120 || (!M.on && !M.promote)) return o;
  const quiet = window.notify; window.notify = () => { }; const got = {};
  try {
    for (let guard = 0; guard < 400 && free < away && !G.q.train; guard++) {
      _msT = 2; musterTick(0); const q = G.q.train; if (!q) break;
      const dur = q.end - q.start; q.start = G.t - (away - free); q.end = q.start + dur;
      if (q.end > G.t) break;
      const type = q.type, n = q.n; processQueues(); got[type] = (got[type] || 0) + n; free += dur;
    }
  } finally { window.notify = quiet; }
  const done = Object.entries(got).map(([t, n]) => `${fmt(n)} ${TROOPS[t].name}`);
  if (done.length) { o.ups = [...(o.ups || []), ...done]; M.log.unshift({ at: Date.now(), msg: `While you were away: ${done.join(', ')}` }); M.log.length = Math.min(M.log.length, 12); }
  return o;
}; }

/* ---------- garrison report ---------- */
function citySide() {
  // as in a real defence: your garrison plus a quarter of every ally's host
  const tr = { ...G.troops }; for (const a of (typeof allies === 'function' ? allies() : [])) for (const k of TT) tr[k] += Math.floor((a.troops[k] || 0) * .25);
  const W = G.world, was = W && W._defYou; if (W) W._defYou = true;   // the realm's doctrine defends the city, as in battle
  let ward, D; try { ward = wardCommander(); D = makeSide('you', tr, ward); } finally { if (W) W._defYou = was; } D.isCity = true;
  if (ward && D.ward) D.def *= 1 + D.ward; D.def *= wallMult(); return D;
}
// the Oracle's view of one army attacking Aurelholt: our chance to hold
const _hold = new Map();   // per march, for 5 s: the panel redraws twice a second
function holdOdds(m, n = 40) {
  const c = _hold.get(m.id); if (c && performance.now() - c.at < 5000) return c.p;
  const p = player(), est = () => oracle(() => marchSide(m.owner, { ...m.troops }, m.cmd, m.cmd2, 'city', terrainAt(p.x, p.y)), citySide, n);
  const r = typeof withGen === 'function' ? withGen(m.gen, est) : est();   // the general leading it counts, as in the real battle
  const hold = 1 - r.p; _hold.set(m.id, { p: hold, at: performance.now() }); if (_hold.size > 50) _hold.clear(); return hold;
}
function garrisonReport() {
  const lp = linePower(G.troops), sh = shares(lp), total = troopPower(G.troops), good = [], bad = [];
  for (const foe of ['spear', 'archer', 'rider']) {
    const mine = sh[LINE_LOSES[foe]] || 0, prey = sh[LINE_BEATS[foe]] || 0;    // LINE_LOSES[foe] is the line that beats foe
    if (mine >= .3) good.push(`${LINE_LABEL[foe]}-heavy armies (your ${LINE_LABEL[LINE_LOSES[foe]]} are ${Math.round(mine * 100)}% of your strength)`);
    if (prey >= .45 && mine < .2) bad.push(`${LINE_LABEL[foe]}-heavy armies (${Math.round(prey * 100)}% of your strength is ${LINE_LABEL[LINE_BEATS[foe]]}, which they beat, and you have few ${LINE_LABEL[LINE_LOSES[foe]]})`);
  }
  if (!total) bad.push('everything: ' + CN() + ' has no garrison');
  if ((sh.siege || 0) > .25) bad.push(`defense in general: siege engines are ${Math.round(sh.siege * 100)}% of your strength and are fragile when defending`);
  const tiers = {}; for (const t of TT) if (G.troops[t]) tiers[TROOPS[t].tier] = (tiers[TROOPS[t].tier] || 0) + G.troops[t];
  return { lp, sh, total, defense: total * wallMult(), good, bad, tiers };
}
function garrisonHTML() {
  const R = garrisonReport(), ward = wardCommander(), inc = incomingArmies(), known = G.b.watchtower >= 1 || G.dev.reveal;
  const bar = (l) => `<div class="gline"><span>${LINE_NAME[l] || LINE_LABEL[l]}</span><span class="gbar"><i style="width:${Math.round(R.sh[l] * 100)}%"></i></span><b>${Math.round(R.sh[l] * 100)}%</b><span class="dim small">${fmt(R.lp[l])} power${LINE_BEATS[l] ? ` · beats ${LINE_LABEL[LINE_BEATS[l]]}` : ' · double damage to walls'}</span></div>`;
  const threats = inc.map(m => { const k = kingdomById(m.owner), p = holdOdds(m), col = p >= .7 ? '#8fd6a4' : p >= .4 ? '#ffd166' : '#ff8f7a';
    const comp = known ? Object.entries(shares(linePower(m.troops))).filter(([, v]) => v > .05).map(([l, v]) => `${Math.round(v * 100)}% ${LINE_LABEL[l]}`).join(', ') : 'composition unknown (build a Skywatch Spire)';
    return `<div class="gthreat"><div class="row sp"><b>${k ? k.name : 'A host'}</b><span class="time">⧗ ${fmtT(marchETA(m))}</span></div>
      <div class="small">${known ? fmt(troopPower(m.troops)) + ' power' : '??? power'} · ${comp}</div>
      <div class="small">Oracle: ${CN()} holds <b style="color:${col}">${Math.round(p * 100)}%</b> of the time${p < .5 && R.total ? ` · train ${LINE_LABEL[Object.entries(shares(linePower(m.troops))).sort((a, b) => b[1] - a[1]).map(([l]) => LINE_LOSES[l]).find(Boolean) || 'spear']} to answer it` : ''}</div></div>`; }).join('');
  return `<div class="sect">Garrison report</div><div class="card cgarrison">
    <div class="kv"><div><small>At home</small><b>${fmt(sum(G.troops))}</b></div><div><small>Power</small><b>${fmt(R.total)}</b></div><div><small>Defense (walls +${G.b.wall * 5}%)</small><b>${fmt(R.defense)}</b></div></div>
    ${typeof youShielded === 'function' && youShielded() ? `<div class="shieldline">🛡 <b>Shield up</b> · no realm will attack ${CN()} for <b>${fmtT(G.youShield - G.t)}</b></div>` : typeof youUnderAttack === 'function' && youUnderAttack() ? `<div class="shieldline warn">⚔ <b>Under attack</b> · no other realm will march on you meanwhile, and a 3-day shield goes up as soon as this battle is over</div>` : ''}
    ${typeof wallCmdBonus === 'function' ? `<div class="small dim">⛨ Wall commanders: <b style="color:#8fd6a4">+${Math.round(wallCmdBonus() * 100)}%</b> defense${wallCmdBonus() ? '' : ' · appoint two at the Bastion Walls'}</div>` : ''}
    ${['spear', 'archer', 'rider', 'siege'].map(bar).join('')}
    <div class="small mt">Tiers at home: ${Object.entries(R.tiers).map(([t, n]) => `T${t} ${fmt(n)}`).join(' · ') || 'none'} · defense led by ${ward ? `<b>${cmdDef(ward).name}</b>` : '<span style="color:#ff8f7a">no idle commander</span>'} · ${fmt(Math.max(0, woundCap() - woundedTotal()))} free beds</div>
    ${R.good.length ? `<div class="small mt" style="color:#8fd6a4">✔ Strong against ${R.good.join('; ')}.</div>` : ''}
    ${R.bad.length ? `<div class="small" style="color:#ff9a86">✘ Weak against ${R.bad.join('; ')}.</div>` : ''}
    <div class="sect" style="margin-top:8px">Marching on ${CN()}</div>${threats || `<div class="dim small">No army is marching on you.${typeof peaceActive === 'function' && peaceActive() ? ' Newcomer\'s Peace still protects you.' : ''}</div>`}
  </div>`;
}

/* ---------- the Muster card ---------- */
// the target mix is always shown and stored as percentages of new troops that add up to 100
const MUSTER_PRESETS = {
  balanced: ['Balanced', { spear: 34, archer: 33, rider: 33, siege: 0 }, 'Equal infantry, archers and cavalry: no line to exploit.'],
  wall: ['Shield wall', { spear: 60, archer: 30, rider: 10, siege: 0 }, 'Mostly infantry: best at holding ' + CN() + ' and beating cavalry.'],
  volley: ['Archer line', { spear: 30, archer: 60, rider: 10, siege: 0 }, 'Mostly archers behind a screen of spears: best against infantry.'],
  riders: ['Riders', { spear: 15, archer: 15, rider: 70, siege: 0 }, 'Mostly cavalry: fast raids and camps, best against archers.'],
  siege: ['Siege train', { spear: 35, archer: 25, rider: 10, siege: 30 }, 'Engines with an escort: for taking rival cities.'],
};
function musterNormalize(mix, keep) {
  const others = LINES.filter(l => l !== keep), rest = 100 - (keep ? mix[keep] : 0), sumO = others.reduce((a, l) => a + mix[l], 0);
  for (const l of others) mix[l] = sumO > 0 ? mix[l] / sumO * rest : rest / others.length;
  let r = LINES.map(l => Math.round(mix[l])), d = 100 - r.reduce((a, b) => a + b, 0); const i = LINES.indexOf(keep), j = r.indexOf(Math.max(...r.filter((_, k) => k !== i)));
  r[j >= 0 && j !== i ? j : 0] += d; LINES.forEach((l, k) => mix[l] = r[k]); return mix;
}
function musterHTML() {
  const M = ensureMuster(); if (LINES.reduce((a, l) => a + M.mix[l], 0) !== 100) musterNormalize(M.mix);
  const p = musterPlan(), want = musterTarget(), have = shares(linePower(G.troops)), inc = incomingArmies().length, shifted = inc && M.threats;
  const preset = Object.keys(MUSTER_PRESETS).find(k => LINES.every(l => MUSTER_PRESETS[k][1][l] === M.mix[l]));
  const per = Math.floor(batchMax() * M.batch);
  return `<div class="sect">Auto-training</div><div class="card cmuster">
    <label class="toggle" data-msx="on"><span class="sw ${M.on ? 'on' : ''}"></span><span><b>${M.on ? 'Auto-training is on' : 'Train automatically'}</b> <span class="dim small">· whenever the War Hall is free, it starts the next batch for you</span></span></label>
    <label class="toggle mt" data-msx="promote"><span class="sw ${M.promote ? 'on' : ''}"></span><span><b>${M.promote ? 'Auto-promote is on' : 'Promote automatically'}</b> <span class="dim small">· older troops move up to the best open tier before new ones train</span></span></label>
    <details class="cfold" data-fold="muster" ${(UI.cOpen && 'muster' in UI.cOpen ? UI.cOpen.muster : M.on) ? 'open' : ''}><summary>Settings: the army you want and how much to spend</summary>
    <div class="msub">1 · The army you want <span class="dim">(share of your army's power, always 100% in total)</span></div>
    <div class="mpresets">${Object.entries(MUSTER_PRESETS).map(([k, [n, , d]]) => `<button class="chip ${preset === k ? 'on' : ''}" data-msp="${k}" title="${d}">${n}</button>`).join('')}<span class="dim small">${preset ? MUSTER_PRESETS[preset][2] : 'Custom mix'}</span></div>
    ${LINES.map(l => `<div class="mrow"><span class="mname">${LINE_NAME[l]}</span>
      <input type="range" min="0" max="100" step="5" value="${M.mix[l]}" data-ms="mix_${l}"><b class="mpct">${M.mix[l]}%</b>
      <span class="mnow"><span class="gbar"><i style="width:${Math.round((have[l] || 0) * 100)}%"></i><u style="left:${Math.round(want[l] * 100)}%"></u></span><span class="dim small">now ${Math.round((have[l] || 0) * 100)}%${shifted ? ` · aiming ${Math.round(want[l] * 100)}%` : ''}</span></span></div>`).join('')}
    <div class="dim small">The bar shows your army today; the mark shows the target. Each batch goes to whichever line is furthest below its target.${shifted ? ' <span style="color:#ffd166">An army is marching on you, so the targets are shifted toward its counters.</span>' : ''}</div>
    <div class="msub">2 · How much to spend</div>
    <div class="mrow"><span class="mname">Troops per batch</span><input type="range" min="10" max="100" step="10" value="${Math.round(M.batch * 100)}" data-ms="batch"><b class="mpct">${fmt(per)}</b><span class="dim small">of ${fmt(batchMax())} the War Hall allows</span></div>
    <div class="mrow"><span class="mname">Always keep</span><input type="range" min="0" max="90" step="5" value="${Math.round(M.reserve * 100)}" data-ms="reserve"><b class="mpct">${Math.round(M.reserve * 100)}%</b><span class="dim small">of each resource untouched for buildings and research</span></div>
    <label class="toggle mt" data-msx="threats"><span class="sw ${M.threats ? 'on' : ''}"></span><span><b>Answer threats</b> <span class="dim small">· when an army marches on ${CN()}, train the troops that beat it</span></span></label>
    </details>
    ${M.promote ? (() => { const pp = promotePlan(); return `<div class="small mt">${!pp ? 'No older troops to promote.' : pp.why ? pp.why : `Next promotion: <b>${fmt(pp.n)} ${TROOPS[pp.from].name} → ${TROOPS[pp.to].name}</b>`}${M.promoted ? ` · ${fmt(M.promoted)} promoted so far` : ''}</div>`; })() : ''}
    <div class="small mt">${G.q.train ? '⧗ The War Hall is busy; the next batch starts when it frees.' : p.why ? p.why : `Next batch: <b>${fmt(p.n)} ${TROOPS[p.type].name}</b> (${LINE_NAME[p.line]}, the line furthest below its target)`}${M.trained ? ` · ${fmt(M.trained)} trained so far` : ''}</div>
  </div>`;
}
{ const _at = TABS.army; TABS.army = function () { return musterHTML() + garrisonHTML() + _at(); }; }
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.ms; if (!k) return; const M = ensureMuster(), v = +e.target.value;
  if (k.startsWith('mix_')) { const l = k.slice(4); M.mix[l] = v; musterNormalize(M.mix, l); document.querySelectorAll('[data-ms^="mix_"]').forEach(x => { const ll = x.dataset.ms.slice(4); x.value = M.mix[ll]; x.parentElement.querySelector('.mpct').textContent = M.mix[ll] + '%'; }); return; }
  if (k === 'reserve') { M.reserve = v / 100; e.target.parentElement.querySelector('.mpct').textContent = v + '%'; }
  if (k === 'batch') { M.batch = v / 100; e.target.parentElement.querySelector('.mpct').textContent = fmt(Math.floor(batchMax() * M.batch)); } });
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.ms) renderPanel(true); });
document.addEventListener('click', e => { const b = e.target.closest('[data-msp]'); if (!b) return; ensureMuster().mix = { ...MUSTER_PRESETS[b.dataset.msp][1] }; renderPanel(true); });
document.addEventListener('click', e => { const b = e.target.closest('[data-msx]'); if (!b) return; e.preventDefault(); const M = ensureMuster();
  if (b.dataset.msx === 'on') { M.on = !M.on; if (M.on) M.spent = {}; notify(M.on ? 'The Muster will keep the War Hall busy.' : 'Auto-training stopped.', M.on ? 'good' : ''); }
  if (b.dataset.msx === 'promote') { M.promote = !M.promote; if (M.promote) M.spent = M.spent || {}; notify(M.promote ? 'Older troops will be promoted when the War Hall is free.' : 'Auto-promote stopped.', M.promote ? 'good' : ''); }
  if (b.dataset.msx === 'threats') M.threats = !M.threats; renderPanel(true); });
