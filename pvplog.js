/* =====================================================================
   EMBERVEIL — Realm battles (the PvP ledger)
   Every battle with another realm, kept long after the 40 full reports roll off (up to 500):
   attacks on Aurelholt and on your provinces, your sieges of rival cities and provinces, and
   field battles against their hosts. Each entry knows who the opponent was and whether that realm
   is run by the game (AI) or by another player, so player realms slot straight in when they arrive.
   Read back as: your record attacking and defending, plunder taken and lost, troops felled and
   fallen, a record against each realm, and one line per battle with the full report a tap away.
   ===================================================================== */
const RL_MAX = 500;
function ensureRealmLog() {
  if (G.pvplog) return G.pvplog;
  G.pvplog = [];
  // first run: recover what the kept reports still hold
  for (const rep of (G.reports || []).slice().reverse()) if (rep && !/^Marauder Camp/.test(rep.title || '')) try { G.pvplog.unshift(rlFromReport(rep, null, null)); } catch (e) { }
  return G.pvplog;
}
// AI today; a realm whose id marks it as a player (p:…) or that carries player:true is a player realm
const rlVs = id => { const k = id && typeof kingdomById === 'function' ? kingdomById(id) : null; return (k && k.player) || /^p:/.test(id || '') ? 'player' : 'ai'; };
const rlRealmBy = (name, color) => (G.kingdoms || []).find(k => k.id !== 'you' && (k.name === name || k.short === name || (color && k.color === color) || (name && name.indexOf(k.short) === 0)));
const rlLines = (t0 = {}, t1 = {}) => { const o = {}; for (const k in t0) { const n0 = t0[k] || 0; if (!n0 || !TROOPS[k]) continue; const l = TROOPS[k].line; o[l] ||= [0, 0]; o[l][0] += n0; o[l][1] += n0 - (t1[k] || 0); } return o; };
const rlSum = o => Object.values(o || {}).reduce((s, v) => s + (+v || 0), 0);

function rlFromReport(rep, m, t) {
  const atk = !!rep.youAtk;
  const place = t && t.kind === 'city' ? 'city' : /host/.test(rep.title || '') || (rep.def && /host/.test(rep.def.name || '')) ? 'host' : t && t.kind === 'prov' ? 'prov' : (rep.home || /Aurelholt/.test(rep.title || '') || rep.title === 'Defense of ' + CN()) || (t && t.id === 'you') ? 'city' : rep.title && /^Defense of/.test(rep.title) ? 'prov' : 'city';
  let foeId = null;
  if (!atk && m) foeId = m.owner;
  else if (atk && t && t.kind === 'city') foeId = t.id;
  const fk = foeId ? kingdomById(foeId) : rlRealmBy(atk ? rep.def.name : rep.att.name, atk ? rep.def.color : rep.att.color);
  if (fk) foeId = fk.id;
  const mine = atk ? rep.att : rep.def, theirs = atk ? rep.def : rep.att;
  const sent = rlSum(mine.t0), lost = sent - rlSum(mine.t1);
  return {
    id: rep.id, rep: rep.id, at: rep.at || Date.now(), t: rep.t, dir: atk ? 'attack' : 'defense', place,
    where: atk ? (rep.title || '').replace(/^Defense of /, '') : (rep.title || 'Defense of ' + CN() + '').replace(/^Defense of /, ''),
    foe: { id: foeId, name: fk ? fk.name : (atk ? rep.def.name : rep.att.name) || 'A rival realm', short: fk ? fk.short : null, color: fk ? fk.color : (atk ? rep.def.color : rep.att.color) || '#ccc', vs: rlVs(foeId), leader: atk ? (fk && fk.warlord) || null : rep.att.warlord || null },
    cmd: mine.cmd || null, cmd2: atk && m && m.cmd2 ? m.cmd2 : null, win: !!rep.win, rounds: rep.rounds || 0,
    mine: rlLines(mine.t0, mine.t1), theirs: rlLines(theirs.t0, theirs.t1),
    lost, sent, felled: rlSum(theirs.t0) - rlSum(theirs.t1), lossF: sent ? lost / sent : 0,
    loot: { ...(rep.loot || {}) }, wound: rep.wound ? { wounded: rep.wound.wounded || 0, died: rep.wound.died || 0 } : null,
  };
}
{ const _mr = makeReport; makeReport = function (m, t, res, loot, helpers) {
  _mr(m, t, res, loot, helpers);
  if (t && t.kind === 'camp') return;
  const rep = G.reports[0]; if (!rep) return;
  // wait for the caller to finish the report (some rename it right after), then record it
  queueMicrotask(() => { try { const L = ensureRealmLog(); if (L.some(e => e.rep === rep.id)) return; L.unshift(rlFromReport(rep, m, t)); if (L.length > RL_MAX) L.length = RL_MAX; if (UI.tab === 'reports' && UI.wl && UI.wl.view === 'realm') renderPanel(true); } catch (e) { console.warn('realm battles', e); } });
}; }
{ const _e = ensureProgression; ensureProgression = function () { _e(); ensureRealmLog(); }; }

/* ---------- reading it back ---------- */
function realmStats(L) {
  const s = { atk: [0, 0], def: [0, 0], took: 0, lostRes: 0, felled: 0, fallen: 0, by: {} };
  for (const e of L) {
    const side = e.dir === 'attack' ? s.atk : s.def; side[e.win ? 0 : 1]++;
    const r = rlSum(e.loot); if (e.dir === 'attack') s.took += r; else s.lostRes += r;
    s.felled += e.felled || 0; s.fallen += e.lost || 0;
    const k = e.foe.id || e.foe.name; const b = s.by[k] ||= { key: k, name: e.foe.name, color: e.foe.color, vs: e.foe.vs, n: 0, w: 0, took: 0, lost: 0 };
    b.n++; if (e.win) b.w++; if (e.dir === 'attack') b.took += r; else b.lost += r;
  }
  return s;
}
UI.wl = UI.wl || { view: 'ledger', open: null, filter: 'all' };
UI.wl.rf ||= 'all';
const rlTag = vs => vs === 'player' ? '<span class="tag rlpl">Player</span>' : '<span class="tag">AI realm</span>';
const rlRes = o => RES.filter(r => (o || {})[r] > 0).map(r => `${fmt(o[r])} ${RES_NAME[r]}`).join(', ');
function rlRowHTML(e) {
  const open = UI.wl.ropen === e.id, atk = e.dir === 'attack', r = rlSum(e.loot);
  const what = atk ? `${e.place === 'host' ? '⚔ You fought the' : '⚔ You attacked'} <b style="color:${e.foe.color}">${esc(e.place === 'city' ? e.foe.name : e.where)}</b>`
    : `🛡 <b style="color:${e.foe.color}">${esc(e.foe.short || e.foe.name)}</b> attacked <b>${esc(e.place === 'city' ? '' + CN() + '' : e.where)}</b>`;
  const spoils = r ? (atk ? `<span style="color:#8fd6a4">+${fmt(r)} plundered</span>` : `<span style="color:#ff9a86">−${fmt(r)} plundered from you</span>`) : '';
  return `<div class="card wlrow rlrow ${open ? 'open' : ''}" data-rl="${e.id}">
    <div class="row" style="gap:8px"><div class="badge ${e.win ? 'win' : 'loss'}">${e.win ? 'V' : 'D'}</div>
      <div class="grow"><div>${what} ${rlTag(e.foe.vs)}</div>
        <div class="small">${e.cmd ? face(e.cmd, 16) + ' ' + wlName(e.cmd) + (e.cmd2 ? ' + ' + wlName(e.cmd2) : '') + ' · ' : ''}lost <b style="color:${e.lossF > .3 ? '#ff9a86' : e.lossF > .12 ? '#ffd166' : '#8fd6a4'}">${fmt(e.lost)}</b> · felled <b>${fmt(e.felled)}</b>${spoils ? ' · ' + spoils : ''} · ${fmtWhen(e.at)}</div></div><span class="dim">${open ? '▾' : '›'}</span></div>
    ${open ? rlDetailHTML(e) : ''}</div>`;
}
function rlDetailHTML(e) {
  const rep = G.reports.find(r => r.id === e.rep), atk = e.dir === 'attack';
  return `<div class="wldet">
    <div class="small">${atk ? 'Their defenders' : 'Their army'} were ${e.foe.leader ? 'led by <b>' + esc(e.foe.leader) + '</b> of ' : 'from '}<b style="color:${e.foe.color}">${esc(e.foe.name)}</b> (${e.foe.vs === 'player' ? 'another player' : 'run by the game'}). ${e.rounds} round${e.rounds === 1 ? '' : 's'}.</div>
    <div class="wlsub">Troops by line <span class="dim">(pale: in the fight · solid: lost)</span></div>
    <div class="wlcols"><div><div class="dim small">Yours</div>${wlBars(e.mine, '#7fb8ff')}</div><div><div class="dim small">${esc(e.foe.short || e.foe.name)}</div>${wlBars(e.theirs, e.foe.color)}</div></div>
    ${rlSum(e.loot) ? `<div class="wlsub">${atk ? 'Plunder brought home' : 'Plundered from ' + CN() + ''}</div><div class="small">${rlRes(e.loot)}</div>` : ''}
    ${e.wound && (e.wound.wounded || e.wound.died) ? `<div class="small mt">${fmt(e.wound.wounded)} wounded went to the Healing Halls${e.wound.died ? `, ${fmt(e.wound.died)} fell` : ''}.</div>` : ''}
    <div class="row mt" style="gap:6px">${rep ? `<button class="btn sm" data-act="report" data-id="${rep.id}">Full report and replay</button>` : '<span class="dim small">The full report has rolled off the 40 kept in All reports.</span>'}<button class="btn ghost sm" data-rlk="${esc(e.foe.id || e.foe.name)}">Every battle with ${esc(e.foe.short || e.foe.name)}</button></div></div>`;
}
function realmLedgerHTML() {
  const all = ensureRealmLog(), f = UI.wl.rf, k = UI.wl.rk;
  const intro = `<div class="dim small mt">Attacks on you, your sieges and field battles, against AI realms and players.</div>`;
  if (!all.length) return intro + `<div class="card idle mt">No battles with other realms yet. When a rival attacks ${CN()} or you march on one of their cities, it is logged here.</div>`;
  const S = realmStats(all), pct = (w, l) => w + l ? Math.round(w / (w + l) * 100) + '%' : '—';
  const tot = `<div class="card wltrend rltot"><div class="row sp"><b>Your record against other realms</b><span class="small">${all.length} battle${all.length === 1 ? '' : 's'}</span></div>
    <div class="rlgrid"><div><div class="dim small">Attacking</div><b style="color:#8fd6a4">${S.atk[0]}</b> won · <b style="color:#ff9a86">${S.atk[1]}</b> lost <span class="dim small">(${pct(...S.atk)})</span></div>
      <div><div class="dim small">Defending</div><b style="color:#8fd6a4">${S.def[0]}</b> held · <b style="color:#ff9a86">${S.def[1]}</b> breached <span class="dim small">(${pct(...S.def)})</span></div>
      <div><div class="dim small">Plunder</div><b style="color:#8fd6a4">+${fmt(S.took)}</b> taken · <b style="color:#ff9a86">−${fmt(S.lostRes)}</b> lost</div>
      <div><div class="dim small">Troops</div><b>${fmt(S.felled)}</b> felled · <b>${fmt(S.fallen)}</b> of yours lost</div></div></div>`;
  const realms = Object.values(S.by).sort((a, b) => b.n - a.n);
  const tbl = `<div class="sect">By realm</div><table class="tt rlrealms"><tr><th>Realm</th><th>Battles</th><th>Won</th><th>Plundered</th><th>Lost to them</th></tr>${realms.map(b => `<tr class="${k === b.key ? 'on' : ''}" data-rlk="${esc(b.key)}" style="cursor:pointer"><td><span class="rldot" style="background:${b.color}"></span>${esc(b.name)} ${b.vs === 'player' ? '<span class="tag rlpl">Player</span>' : ''}</td><td>${b.n}</td><td>${b.w}–${b.n - b.w}</td><td>${fmt(b.took)}</td><td>${fmt(b.lost)}</td></tr>`).join('')}</table>`;
  const list = all.filter(e => (!k || (e.foe.id || e.foe.name) === k) && (f === 'all' || (f === 'attack' ? e.dir === 'attack' : f === 'defense' ? e.dir === 'defense' : !e.win)));
  const kn = k ? (realms.find(b => b.key === k) || {}).name : null;
  const chips = `<div class="row mt" style="gap:4px;flex-wrap:wrap">${kn ? '<button class="chip on" data-rlk="">✕ ' + esc(kn) + '</button>' : ''}${[['all', 'All'], ['attack', 'Attacks'], ['defense', 'Defenses'], ['loss', 'Defeats']].map(([x, n]) => `<button class="chip ${f === x ? 'on' : ''}" data-rlf="${x}">${n}</button>`).join('')}</div>`;
  return intro + tot + tbl + chips + (list.length ? list.slice(0, 60).map(rlRowHTML).join('') : '<div class="card idle">No battles match this filter.</div>') + (list.length > 60 ? `<div class="dim small mt">Showing the newest 60 of ${list.length}.</div>` : '');
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-rlf]'); if (f) { UI.wl.rf = f.dataset.rlf; renderPanel(true); return; }
  const k = e.target.closest('[data-rlk]'); if (k) { UI.wl.rk = k.dataset.rlk || null; UI.wl.view = 'realm'; if (UI.tab !== 'reports') setTab('reports'); else renderPanel(true); return; }
  if (e.target.closest('button,[data-act]')) return;
  const r = e.target.closest('[data-rl]'); if (r) { const id = +r.dataset.rl; UI.wl.ropen = UI.wl.ropen === id ? null : id; renderPanel(true); }
});
// the attack and siege toasts point at the new ledger
{ const _or = UI.onReport; UI.onReport = rep => { _or(rep); if (!/^Marauder Camp/.test(rep.title || '') && UI.tab === 'reports') renderPanel(true); }; }
