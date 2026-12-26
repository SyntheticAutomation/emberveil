/* Starborne Campaign, chapters 1–4 (Aurelion): ships are assigned to a sortie, each chapter is a different
   mission, the Rustwake Corsairs fight in three phases, hull damage stays until repaired, and every chapter
   ends with a choice that lasts. Chapters 5–40 keep the one-step launch, gated by charting. */

const SB_LAST = 4;   // chapters run as missions
const SB = {
  1: { kind: 'escort', name: 'Ore convoy', brief: 'Guard a convoy to the Aurel belt.', need: 'A cargo ship to escort, and warships: firepower and hull both count.', dur: 600,
       pick: [{ id: 'lane', name: 'Open a trade lane', fx: '+15% mining yield' }, { id: 'salvage', name: 'Strip the wrecks', fx: '+600 starmetal' }] },
  2: { kind: 'recon', name: 'Find the Rustwake', brief: 'Trail a Corsair raider to its hideout.', need: 'Speed, and one or two ships: every ship past two is easier to spot.', dur: 480,
       pick: [{ id: 'sabotage', name: 'Sabotage their dock', fx: 'Rustwake Corsairs −20% in every phase' }, { id: 'charts', name: 'Copy their charts', fx: 'Halcyon Drift charted' }] },
  3: { kind: 'rescue', name: 'Stranded miners', brief: 'Lift 400 miners off a shattered rock before the debris storm closes.', need: '400 cargo for the miners, and hull and shields to ride out the storm.', dur: 900,
       pick: [{ id: 'settle', name: 'Settle them on Aurel', fx: '+5% gold production' }, { id: 'crew', name: 'Take them as crew', fx: 'Docked ships repair twice as fast' }] },
  4: { kind: 'boss', name: 'The Rustwake Corsairs', brief: 'Break the Corsair flagship in three phases. Phases won stay won.', need: 'Firepower, then hull and shields, then firepower at speed.', dur: 1200,
       pick: [{ id: 'spare', name: 'Spare their captain', fx: '+5% fleet power' }, { id: 'scuttle', name: 'Scuttle their fleet', fx: '+1,500 starmetal, +60 Ascension Shards' }] },
};
const SB_PHASES = [
  { id: 'wall', name: 'Shield wall', stat: 'Firepower', tactic: 'Focus fire', need: .7 },
  { id: 'swarm', name: 'Boarding swarm', stat: 'Hull and shields', tactic: 'Brace', need: .3 },
  { id: 'run', name: 'Breakout', stat: 'Firepower × speed', tactic: 'Pursue', need: .55 },
];
const SB_STRONG = 1.35, SB_READY = .8;   // the flagship's strong phase needs ×1.35 unless you prepare for it; a prepared phase needs ×0.8

function sbState() {
  const P = G.prog; P.sb ??= {};
  const S = P.sb; S.perks ??= {}; S.boss ??= { phase: 0, tries: 0 }; S.intel ??= false; S.sortie ??= null; S.last ??= null; S.pending ??= null;
  if (S.strong == null) S.strong = ((G.seed || 0) >>> 0) % 3;   // fixed per realm, so recon has something to find
  return S;
}

/* ---------- hull damage: lowers hull and shields until repaired ---------- */
{ const _ss = shipStats; shipStats = function (s, fit) { const o = _ss(s, fit); const d = (s && s.dmg) || 0; if (d > 0) { o.hull *= 1 - d; o.shield *= 1 - d; } return o; }; }
const sbRepairCost = s => Math.ceil((s.dmg || 0) * 100 * HULLS[s.hull].tier);
function sbRepair(id) {
  const s = shipById(id); if (!s || !(s.dmg > 0)) return 'Nothing to repair.';
  if (!(s.status === 'docked' && s.at === 'aurel')) return 'Ships are repaired while docked at Aurel.';
  const c = sbRepairCost(s); if (G.space.metal < c) return `Needs ${fmt(c)} starmetal.`;
  G.space.metal -= c; s.dmg = 0; return null;
}

/* ---------- who can fly ---------- */
const sbReady = s => s.status === 'docked' && s.at === 'aurel';
function sbMult() { const best = G.cmds.reduce((m, c) => Math.max(m, cmdKeys(c.id).fleet || 0), 0); return 1 + realmMod('fleet') + best + (sbState().perks.spare ? .05 : 0); }
function sbSquad(ids) {
  const ships = ids.map(shipById).filter(Boolean), m = sbMult(); let F = 0, D = 0, cargo = 0, spd = Infinity, log = 0;
  for (const s of ships) { const st = shipStats(s); F += st.fire * 2 * m; D += (st.hull + st.shield) / 15 * m; cargo += st.cargo; spd = Math.min(spd, st.speed); if (HULLS[s.hull].line === 'log') log++; }
  return { ships, n: ships.length, F, D, cargo, spd: ships.length ? spd : 0, log };
}
// chapters 5–40: only ships docked at Aurel fight
fleetPower = function () { let p = 0; if (!G.space) return 0; for (const s of G.space.ships) if (sbReady(s)) { const st = shipStats(s); p += st.fire * 2 + (st.hull + st.shield) / 15; } return p * sbMult(); };

/* ---------- charting gate: a chapter's region must be charted ---------- */
function sbGate(n) {
  const i = Math.floor((n - 1) / 4), known = (G.space && G.space.known) || ['aurel'];
  if (i < SYSTEMS.length) { const sy = SYSTEMS[i]; return known.includes(sy.id) ? null : `Chart ${sy.name} first.`; }
  return known.length >= SYSTEMS.length ? null : `Chart all ${SYSTEMS.length} systems first.`;
}

/* ---------- odds ---------- */
const sbLogit = r => 1 / (1 + Math.exp(-(r - 1) * 5));
const sbPower = n => campaignChapter(n).power;
function sbPhaseNeed(i, tactic) {
  const S = sbState(), P = sbPower(4), ph = SB_PHASES[i];
  let need = ph.need * P * (S.perks.sabotage ? .8 : 1);
  if (tactic === ph.id) need *= SB_READY; else if (i === S.strong) need *= SB_STRONG;
  return need;
}
function sbPhaseScore(i, q) { return i === 0 ? q.F : i === 1 ? q.D : q.F * Math.min(1.3, q.spd / 130); }
function sbOdds(n, ids, tactic) {
  const M = SB[n], q = sbSquad(ids), P = sbPower(n);
  if (!q.n) return { err: 'Assign at least one ship.' };
  if (q.ships.some(s => !sbReady(s))) return { err: 'Every ship must be docked at Aurel.' };
  if (M.kind === 'escort') { if (!q.log) return { err: 'An escort needs a cargo ship to escort.' }; return { p: sbLogit((q.F + q.D) / P), q }; }
  if (M.kind === 'recon') return { p: sbLogit(q.spd / 130 * (q.n <= 2 ? 1 : 2 / q.n)), q };
  if (M.kind === 'rescue') { const r = Math.min(q.cargo / 400, q.D / (P * .25)); return { p: sbLogit(r), q, short: q.cargo < 400 ? 'cargo' : q.D < P * .25 ? 'hull' : null }; }
  const S = sbState(), ph = [];
  for (let i = S.boss.phase; i < 3; i++) ph.push({ i, p: sbLogit(sbPhaseScore(i, q) / sbPhaseNeed(i, tactic)) });
  return { p: ph.reduce((a, b) => a * b.p, 1), phases: ph, q };
}

/* ---------- launch and return ---------- */
function sbLaunch(ids, tactic) {
  const S = sbState(), n = G.prog.campaign + 1;
  if (n > SB_LAST) return 'Those chapters are done.';
  if (S.sortie) return 'A sortie is already out.';
  if (S.pending) return 'Choose how chapter ' + S.pending + ' ends first.';
  if (G.b.keep < campaignChapter(n).keep) return `Chapter ${n} opens at City Level ${campaignChapter(n).keep}.`;
  if (SB[n].kind === 'boss' && !SB_PHASES.some(p => p.id === tactic)) return 'Choose a tactic.';
  const o = sbOdds(n, ids, tactic); if (o.err) return o.err;
  const dur = G.dev && G.dev.instant ? 1 : SB[n].dur;
  for (const s of o.q.ships) { s.status = 'sortie'; s.auto = false; s.mineAt = null; }
  S.sortie = { n, ids: o.q.ships.map(s => s.id), tactic: tactic || null, start: G.t, end: G.t + dur };
  return null;
}
function sbHurt(ships, d) { for (const s of ships) s.dmg = Math.min(.6, Math.round(((s.dmg || 0) + d) * 100) / 100); }
function sbResolve() {
  const S = sbState(), so = S.sortie; if (!so) return null;
  const n = so.n, M = SB[n], ships = so.ids.map(shipById).filter(Boolean);
  for (const s of ships) s.status = 'docked';
  S.sortie = null;
  const res = { n, kind: M.kind, t: Date.now() };
  if (M.kind === 'boss') {
    const odds = sbOdds(n, so.ids, so.tactic); res.phases = [];
    S.boss.tries++;
    for (const ph of odds.phases || []) { const won = Math.random() < ph.p; res.phases.push({ i: ph.i, won }); sbHurt(ships, .06); if (!won) { sbHurt(ships, .12); break; } S.boss.phase = ph.i + 1; }
    res.win = S.boss.phase >= 3;
  } else {
    const odds = sbOdds(n, so.ids, so.tactic); res.p = odds.p || 0; res.win = Math.random() < res.p;
    sbHurt(ships, res.win ? .05 : .2);
    if (M.kind === 'recon' && res.win) S.intel = true;
  }
  if (res.win) {
    const ch = campaignChapter(n); G.prog.campaign = n; G.space.metal += ch.power * 3; G.prog.asc.shards += 20 + n * 3;
    giveSigils(n === SB_LAST ? 25 : 8, 'Campaign'); S.pending = n; emit('ship');
  }
  S.last = res;
  notify(res.win ? `Chapter ${n} cleared: ${M.name}` : M.kind === 'boss' ? `The Rustwake held: ${SB_PHASES.filter((_, i) => i < S.boss.phase).length} of 3 phases broken` : `${M.name}: the fleet fell back`, res.win ? 'good' : 'bad');
  return res;
}
function sbChoose(n, id) {
  const S = sbState(); if (S.pending !== n) return 'Nothing to choose.';
  const c = SB[n].pick.find(x => x.id === id); if (!c) return 'Unknown choice.';
  S.perks[id] = true; S.pending = null;
  if (id === 'salvage') G.space.metal += 600;
  if (id === 'scuttle') { G.space.metal += 1500; G.prog.asc.shards += 60; }
  if (id === 'charts' && !G.space.known.includes('tessar')) { G.space.known.push('tessar'); emit('chart', { sys: 'tessar' }); }
  if (typeof annal === 'function') annal(`${CN()}: ${c.name.toLowerCase()} (Starborne, chapter ${n}).`, '#9ad0ff');
  return null;
}

/* ---------- hooks: mining, gold, repairs, returning sorties, old campaign path ---------- */
{ const _su = spaceUpdate; spaceUpdate = function (dt) {
  _su(dt); if (!G.space || !G.prog) return; const S = sbState();
  if (S.sortie && G.t >= S.sortie.end) sbResolve();
  const rate = dt / 3600 * .25 * (S.perks.crew ? 2 : 1);
  for (const s of G.space.ships) if (s.dmg > 0 && sbReady(s)) s.dmg = Math.max(0, s.dmg - rate);
}; }
{ const _st = shipStats; shipStats = function (s, fit) { const o = _st(s, fit); if (o.mine && G.prog && G.prog.sb && G.prog.sb.perks.lane) o.mine *= 1.15; return o; }; }
{ const _pr = prodRate; prodRate = function (r) { const v = _pr(r); return r === 'gold' && G.prog && G.prog.sb && G.prog.sb.perks.settle ? v * 1.05 : v; }; }
{ const _sd = sendShips; sendShips = function (ids, to, mode) { if (ids.map(shipById).some(s => s && s.status === 'sortie')) return 'That ship is on a campaign sortie.'; return _sd(ids, to, mode); }; }
{ const _st2 = statusText; statusText = s => s.status === 'sortie' ? `On a campaign sortie · ${fmtT(Math.max(0, sbState().sortie ? sbState().sortie.end - G.t : 0))}` : _st2(s) + (s.dmg > 0 ? ` · hull damage ${Math.round(s.dmg * 100)}%` : ''); }
{ const _cf = campaignFight; campaignFight = function () {
  const n = G.prog.campaign + 1; if (n <= SB_LAST) return { err: 'Open the mission briefing.' };
  const g = sbGate(n); if (g) return { err: g }; return _cf();
}; }

/* ---------- the Legacy card ---------- */
function sbSuggest(n) {
  const ready = G.space.ships.filter(sbReady), war = ready.filter(s => HULLS[s.hull].line === 'war'), log = ready.filter(s => HULLS[s.hull].line === 'log');
  const k = SB[n].kind, bySpd = (a, b) => shipStats(b).speed - shipStats(a).speed;
  const pick = k === 'recon' ? ready.slice().sort(bySpd).slice(0, 2) : k === 'escort' ? [...war, ...log.slice(0, 1)] : k === 'rescue' ? [...war, ...log] : war;
  return pick.map(s => s.id);
}
const sbPct = p => Math.round(p * 100) + '%';
function starborneHTML() {
  const P = G.prog, S = sbState(), L = G.b.keep, n = P.campaign + 1;
  let h = `<div class="sect">Starborne Campaign · ${P.campaign} / 40</div>`;
  if (n > SB_LAST && !S.pending) {
    if (P.campaign >= 40) return h + '<div class="card"><div class="h">The campaign is complete.</div></div>';
    const ch = campaignChapter(n), g = sbGate(n), fp = fleetPower();
    return h + `<div class="card sbcard"><div class="row sp"><span class="h">Chapter ${ch.n}: ${ch.region}</span><span class="dim small">City Lv ${ch.keep}</span></div><div class="mute small">${ch.boss ? `Boss: ${ch.boss}` : 'Clear the sector of hostiles.'}</div>
      ${g ? `<div class="warn">${g}</div>` : ''}<div class="row sp mt"><span class="small">Docked fleet <b>${fmt(fp)}</b> vs <b>${fmt(ch.power)}</b></span><button class="btn sm" data-pa="campaign" ${L >= ch.keep && !g ? '' : 'disabled'}>Launch</button></div></div>`;
  }
  // pending choice
  if (S.pending) {
    const M = SB[S.pending];
    return h + `<div class="card sbcard sbchoice"><div class="h">Chapter ${S.pending} cleared: ${M.name}</div><div class="mute small">Choose one. It lasts.</div>
      ${M.pick.map(c => `<div class="row sp mt"><span class="small"><b>${c.name}</b> · ${c.fx}</span><button class="btn sm" data-sb="choose" data-id="${S.pending}:${c.id}">Choose</button></div>`).join('')}</div>`;
  }
  const M = SB[n], ch = campaignChapter(n), lock = L < ch.keep;
  h += `<div class="card sbcard"><div class="row sp"><span class="h">Chapter ${n}: ${M.name}</span><span class="dim small">${ch.region} · City Lv ${ch.keep}</span></div>
    <div class="mute small">${M.brief}</div><div class="small mt"><span class="dim">Needs:</span> ${M.need}</div>`;
  if (S.last && S.last.n === n && !S.last.win) h += `<div class="small mt bad">Last sortie fell back${S.last.phases ? ` in the ${SB_PHASES[S.last.phases[S.last.phases.length - 1].i].name}` : ''}.</div>`;
  if (M.kind === 'boss') {
    h += `<div class="sbphases mt">${SB_PHASES.map((p, i) => `<span class="sbph ${i < S.boss.phase ? 'won' : ''}">${i < S.boss.phase ? '✓ ' : ''}${p.name}<small>${p.stat}</small></span>`).join('')}</div>`;
    h += `<div class="small mt">${S.intel ? `<b>Intel:</b> the flagship is strongest in the <b>${SB_PHASES[S.strong].name}</b>.` : '<span class="dim">No intel: one phase is stronger than it looks.</span>'}</div>`;
  }
  if (lock) return h + `<div class="warn">Opens at City Level ${ch.keep}</div></div>`;
  if (!G.space || !G.space.ships.length) return h + '<div class="warn">You need starships. Build the Astral Spaceport.</div></div>';
  if (S.sortie) return h + `<div class="row sp mt"><span class="small">${plural(S.sortie.ids.length, 'ship')} on the sortie</span><span class="time">⧗ ${fmtT(Math.max(0, S.sortie.end - G.t))}</span></div></div>`;
  UI.sbPick ||= {}; if (!UI.sbPick[n]) UI.sbPick[n] = sbSuggest(n);
  const sel = UI.sbPick[n] = UI.sbPick[n].filter(id => { const s = shipById(id); return s && sbReady(s); });
  h += `<div class="sbships mt">${G.space.ships.map(s => { const st = shipStats(s), ok = sbReady(s), on = sel.includes(s.id);
    return `<label class="sbship ${ok ? '' : 'off'}"><input type="checkbox" data-sbship="${s.id}" ${on ? 'checked' : ''} ${ok ? '' : 'disabled'}><span class="grow"><b>${s.name}</b> <span class="dim">${HULLS[s.hull].name}</span><small>${ok ? `✸ ${fmt(st.fire)} · ⛨ ${fmt(st.hull + st.shield)} · ➤ ${fmt(st.speed)}${st.cargo ? ` · ▣ ${fmt(st.cargo)}` : ''}` : statusText(s)}</small></span>${s.dmg > 0 ? `<span class="sbdmg" title="Hull damage">−${Math.round(s.dmg * 100)}%</span>` : ''}</label>`; }).join('')}</div>`;
  if (M.kind === 'boss') { UI.sbTactic ||= null; h += `<div class="row mt sbtac" style="gap:6px;flex-wrap:wrap"><span class="small dim">Tactic</span>${SB_PHASES.map(p => `<button class="btn ghost sm ${UI.sbTactic === p.id ? 'on' : ''}" data-sb="tactic" data-id="${p.id}" title="Prepare for the ${p.name}">${p.tactic}</button>`).join('')}</div>`; }
  const o = sbOdds(n, sel, UI.sbTactic);
  const odds = o.err ? `<span class="bad small">${o.err}</span>` : o.phases ? `<span class="small">${o.phases.map(x => `${SB_PHASES[x.i].name} <b>${sbPct(x.p)}</b>`).join(' · ')}</span>` : `<span class="small">Success <b>${sbPct(o.p)}</b>${o.short ? ` <span class="dim">· short on ${o.short}</span>` : ''}</span>`;
  const hurt = sel.map(shipById).filter(s => s && s.dmg > 0);
  h += `<div class="row sp mt">${odds}<span class="row" style="gap:6px"><span class="time">⧗ ${fmtT(SB[n].dur)}</span><button class="btn sm" data-sb="launch" ${o.err || (M.kind === 'boss' && !UI.sbTactic) ? 'disabled' : ''}>Launch</button></span></div>`;
  if (hurt.length) h += `<div class="row sp mt"><span class="small dim">${plural(hurt.length, 'ship')} damaged · repairs while docked</span><button class="btn ghost sm" data-sb="repair">Repair now ◈ ${fmt(hurt.reduce((a, s) => a + sbRepairCost(s), 0))}</button></div>`;
  return h + '</div>';
}
document.addEventListener('change', e => {
  const c = e.target.closest('[data-sbship]'); if (!c) return; const n = G.prog.campaign + 1, id = +c.dataset.sbship, L = UI.sbPick[n] || [];
  UI.sbPick[n] = c.checked ? [...new Set([...L, id])] : L.filter(x => x !== id); renderPanel(true);
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sb]'); if (!b) return; const a = b.dataset.sb, n = G.prog.campaign + 1; let err = null;
  if (a === 'tactic') UI.sbTactic = b.dataset.id;
  if (a === 'launch') { err = sbLaunch(UI.sbPick[n] || [], UI.sbTactic); if (!err) notify(`${SB[n].name}: the fleet is away`, 'good'); }
  if (a === 'repair') { for (const id of UI.sbPick[n] || []) { const s = shipById(id); if (s && s.dmg > 0) { const r = sbRepair(id); if (r) { err = r; break; } } } }
  if (a === 'choose') { const [k, id] = b.dataset.id.split(':'); err = sbChoose(+k, id); }
  if (err) notify(err, 'bad'); renderPanel(true);
});
