/* =====================================================================
   EMBERVEIL — the War Ledger
   A compact record of every fight against marauder camps (up to 250, far more than the 40 full reports),
   read back as: one line per fight, up to three plain notes on what decided it, each with the talent,
   keystone or army change that would help, and a short trends card over your recent fights.
   ===================================================================== */
const WL_MAX = 250, WL_TREND = 30;
const WL_LN = { spear: 'infantry', archer: 'archers', rider: 'cavalry', siege: 'siege engines' };
function ensureWarlog() { G.warlog ||= []; return G.warlog; }

/* ---------- where a talent lives, so every note can point somewhere real ---------- */
const _roadFor = {};
// the road built around each effect, where one clearly is; otherwise the road with the most of it
const WL_HOME = { morale: 'warlord', spear_def: 'vanguard', archer_def: 'marksman', rider_def: 'cavalry', siege_def: 'siegecraft', spear_atk: 'vanguard', archer_atk: 'marksman', rider_atk: 'cavalry' };
function roadFor(key) {
  if (key in _roadFor) return _roadFor[key];
  if (WL_HOME[key] && JOURNEY[WL_HOME[key]]) return (_roadFor[key] = JOURNEY[WL_HOME[key]].title);
  let best = null, bn = 0;
  for (const a in JOURNEY) { let n = 0; for (const st of JOURNEY[a].steps || []) for (const o of (Array.isArray(st) ? st : st.options || [st])) if (o && o.fx && key in o.fx) n++; if (n > bn) { bn = n; best = a; } }
  return (_roadFor[key] = best ? JOURNEY[best].title : null);
}
function ksWhere(ks) {
  for (const a in ROADS) for (const [name, key] of ROADS[a].ks || []) if (key === ks) return `the keystone <b>${name}</b> (${ROADS[a].title}, end of Act II)`;
  return 'a keystone';
}
const roadTxt = key => { const r = roadFor(key); return r ? `talents on <b>${r}</b>` : 'talents'; };

/* ---------- recording: grab both sides of the last battle, then summarise the camp fight ---------- */
let _lastSides = null;
{ const _b = battle; battle = function (A, D) { const r = _b(A, D); _lastSides = [A, D]; return r; }; }
{ const _mr = makeReport; makeReport = function (m, t, res, loot, helpers) {
  _mr(m, t, res, loot, helpers);
  if (m.owner === 'you' && t.kind === 'camp') try { recordCampFight(m, t, res, _lastSides ? _lastSides[0] : {}, G.reports[0]); } catch (e) { console.warn('war ledger', e); }
}; }
const wlByLine = (t0, t1) => { const o = {}; for (const k of TT) { const n0 = t0[k] || 0; if (!n0) continue; const l = TROOPS[k].line; o[l] ||= [0, 0]; o[l][0] += n0; o[l][1] += n0 - (t1[k] || 0); } return o; };
function recordCampFight(m, t, res, A, rep) {
  const L = ensureWarlog(), a0 = sum(res.a0), d0 = sum(res.d0);
  const mine = wlByLine(res.a0, res.a1), foe = wlByLine(res.d0, res.d1);
  const moves = side => res.log.filter(e => !e.round && e.side === side && !['The host', 'Reinforcements', 'Keystone', 'Doctrine'].includes(e.by)).map(e => e.name);
  const noFat = !!(A.ks_longwar || A.ks_supply || (A.doctrine && A.doctrine.supply));
  const e = {
    id: G.nextId++, at: Date.now(), lvl: t.lvl, win: !!res.win, auto: !!m.auto, cmd: m.cmd && m.cmd !== 'ai' ? m.cmd : null, cmd2: m.cmd2 || null,
    lv: m.cmd && cmdState(m.cmd) ? cmdState(m.cmd).level : 0, terr: res.terrain || null, rounds: res.rounds + 1,
    routed: res.routed === 'A' ? 'you' : res.routed === 'D' ? 'them' : null, mine, foe,
    lossF: (a0 - sum(res.a1)) / Math.max(1, a0), killF: (d0 - sum(res.d1)) / Math.max(1, d0),
    pow: Object.values(linePower(res.a0)).reduce((x, y) => x + y, 0) / Math.max(1, Object.values(linePower(res.d0)).reduce((x, y) => x + y, 0) * (t.kind === 'camp' ? campWarlord(t.lvl) : 1)),   // the camp warlord hardens high camps
    my: moves('A').slice(0, 8), their: moves('D').slice(0, 8), fat: res.rounds >= 10 && !noFat,
    waver: res.log.some(x => x.side === 'A' && x.name === 'Morale wavers'), ks: ksOf(A).map(k => k),
    terrBonus: res.terrain ? A[res.terrain] || 0 : 0, rep: rep ? rep.id : null,
  };
  e.notes = fightNotes(e);
  L.unshift(e); if (L.length > WL_MAX) L.length = WL_MAX;
  return e;
}

/* ---------- what decided it: up to three notes, most important first ---------- */
function fightNotes(e) {
  const out = [], push = (w, key, icon, text, fix, gen) => out.push({ w, key, icon, text, fix, gen: gen || text.replace(/<\/?b>/g, '') });
  const tot0 = Object.values(e.mine).reduce((s, v) => s + v[0], 0), totL = Object.values(e.mine).reduce((s, v) => s + v[1], 0);
  const foe0 = Object.values(e.foe).reduce((s, v) => s + v[0], 0);
  const foeTop = Object.entries(e.foe).sort((a, b) => b[1][0] - a[1][0])[0];
  // 1. one of your lines bled far more than its share
  if (totL > tot0 * .04) for (const [l, [n0, lost]] of Object.entries(e.mine)) {
    const shareH = n0 / tot0, shareL = lost / totL;
    if (shareL - shareH > .15 && shareL > .4) {
      const enemy = LINE_LOSES[l], enemyShare = enemy && e.foe[enemy] ? e.foe[enemy][0] / foe0 : 0;
      const answer = enemy ? LINES.find(x => LINE_BEATS[x] === enemy) : null;
      push(3, 'line_' + l, '⚖', `Your <b>${WL_LN[l]}</b> took ${Math.round(shareL * 100)}% of your losses while making up ${Math.round(shareH * 100)}% of the host${enemyShare > .25 ? `: the camp fielded ${Math.round(enemyShare * 100)}% ${WL_LN[enemy]}, which beat ${WL_LN[l]}` : ''}.`,
        answer ? `Bring more <b>${WL_LN[answer]}</b> (they beat ${WL_LN[enemy]}), or take ${roadTxt(l + '_def')} to harden your ${WL_LN[l]}.` : `Take ${roadTxt(l + '_def')} to harden your ${WL_LN[l]}.`, `your ${WL_LN[l]} took far more than their share of the losses`);
      break;
    }
  }
  // 2. morale
  if (e.routed === 'you') push(5, 'rout', '⚑', `Your host <b>routed</b> in round ${e.rounds}: morale hit zero before the troops did.`, `Morale talents on ${roadTxt('morale')}, or ${ksWhere('ks_unbroken')}, which refuses one rout per battle.`, 'your host routed: morale broke before the troops ran out');
  else if (e.waver && !e.win) push(2, 'waver', '⚑', 'Your ranks <b>wavered</b> (attack −10%, damage taken +8%) as casualties mounted.', `Morale talents on ${roadTxt('morale')} keep the line steady longer.`, 'your ranks wavered as casualties mounted');
  if (e.routed === 'them') push(1, 'theyrouted', '✔', `The marauders <b>broke and fled</b> in round ${e.rounds}, ending it early.`, 'Hard-hitting openers end fights sooner: fewer rounds, fewer losses.');
  // 3. a long fight and fatigue
  if (e.fat && e.rounds >= 12) push(e.win ? 2 : 4, 'fatigue', '⧗', `The fight dragged to round ${e.rounds}; <b>fatigue</b> cut your attack by up to ${Math.min(20, Math.round((e.rounds - 10) * 1.2))}%.`, `${ksWhere('ks_longwar')} or ${ksWhere('ks_supply')} removes fatigue; a bigger host finishes sooner.`, 'fights dragged past round 12 and fatigue cut your attack');
  // 4. battle moves
  if (!e.cmd) push(4, 'nocmd', '✧', 'No commander led this march, so your side had <b>no battle moves</b>.', 'Any commander adds stats and moves; two commanders add a second set.', 'no commander led the march');
  else if (e.their.length > e.my.length + 1) push(3, 'moves', '✧', `The marauders used <b>${e.their.length} battle moves</b> to your ${e.my.length}.`, `${e.cmd2 ? '' : 'A second commander adds more moves. '}The <b>${ROADS.mystic.title}</b> makes abilities stronger and faster; ${ksWhere('ks_tempo')} fires them sooner.`, 'the marauders used more battle moves than you');
  else if (e.win && e.my.length) push(1, 'mymoves', '✔', `Your moves landed: <b>${[...new Set(e.my)].slice(0, 3).join(', ')}</b>.`, '');
  // 5. strength going in
  if (e.pow < .85) push(e.win ? 1 : e.pow < .5 ? 6 : 5, 'weak', '⚔', `You marched with about <b>${Math.round(e.pow * 100)}%</b> of the camp's strength.`, 'Check the Oracle odds before sending, bring more troops, or pick a lower camp.', 'you marched in well short of the camp\'s strength');
  else if (!e.win && e.pow > 1.3) push(4, 'outplayed', '⚔', `You had <b>${Math.round(e.pow * 100)}%</b> of the camp's raw strength and still lost: the matchup and moves decided it.`, 'Compare the notes above; the Commander Studio\'s simulator tests changes before you march.');
  // 6. terrain
  if (e.terr && e.terrBonus > 0) push(1, 'terr', '⛰', `Fighting on <b>${TERRAIN_NAME[e.terr]}</b> gave your host +${Math.round(e.terrBonus * 100)}% attack and defense.`, '');
  else if (e.terr && e.terr !== 'plains' && !e.win) push(1, 'noterr', '⛰', `Fought on <b>${TERRAIN_NAME[e.terr]}</b> with no terrain talents.`, `${roadTxt(e.terr)} add attack and defense there.`);
  // 7. a costly win
  if (e.win && e.lossF > .35 && !out.some(o => o.w >= 3)) push(3, 'costly', '✚', `A <b>costly win</b>: ${Math.round(e.lossF * 100)}% of the host fell or was wounded.`, 'A camp a level or two lower, or more troops, wins as surely for far fewer losses.', 'wins cost over a third of the host');
  if (e.pow < .5) { const i = out.findIndex(o => o.key === 'rout'); if (i >= 0) out.splice(i, 1); }
  return out.sort((a, b) => b.w - a.w).slice(0, 3);
}

/* ---------- trends over your recent fights ---------- */
function warTrends(n = WL_TREND) {
  const L = ensureWarlog().slice(0, n); if (!L.length) return null;
  const wins = L.filter(e => e.win).length, loss = L.reduce((s, e) => s + e.lossF, 0) / L.length, rounds = L.reduce((s, e) => s + e.rounds, 0) / L.length;
  const issues = {}; for (const e of L) for (const o of e.notes || []) if (o.w >= 2 && o.fix) { issues[o.key] ||= { n: 0, o }; issues[o.key].n++; }
  const top = Object.values(issues).filter(x => x.n >= Math.max(2, L.length * .15)).sort((a, b) => b.n - a.n).slice(0, 2);
  const pairs = {}; for (const e of L) { const k = (e.cmd || '') + '+' + (e.cmd2 || ''); pairs[k] ||= { cmd: e.cmd, cmd2: e.cmd2, n: 0, w: 0, loss: 0 }; const p = pairs[k]; p.n++; if (e.win) p.w++; p.loss += e.lossF; }
  return { n: L.length, wins, loss, rounds, top, pairs: Object.values(pairs).sort((a, b) => b.n - a.n).slice(0, 4) };
}

/* ---------- the UI ---------- */
UI.wl = UI.wl || { view: 'ledger', open: null, filter: 'all' };
const wlPct = f => Math.round(f * 100) + '%';
const wlName = id => id && cmdDef(id) ? cmdDef(id).name.split(' ')[0] : 'No commander';
function wlBars(o, col) {
  const max = Math.max(1, ...Object.values(o).map(v => v[0]));
  return LINES.filter(l => o[l]).map(l => { const [n0, lost] = o[l]; return `<div class="wlb"><span class="wln">${LINE_NAME[l]}</span><span class="wlbar"><i style="width:${n0 / max * 100}%;background:${col}33"></i><i style="width:${lost / max * 100}%;background:${col}"></i></span><span class="small">${fmt(n0)} <span class="dim">−${fmt(lost)}</span></span></div>`; }).join('');
}
function fightRowHTML(e) {
  const top = (e.notes || [])[0], open = UI.wl.open === e.id;
  return `<div class="card wlrow ${open ? 'open' : ''}" data-wl="${e.id}">
    <div class="row" style="gap:8px"><div class="badge ${e.win ? 'win' : 'loss'}">${e.win ? 'V' : 'D'}</div>
      <div class="grow"><div><b>Camp Lv ${e.lvl}</b> <span class="dim small">· ${e.cmd ? face(e.cmd, 18) : ''}${wlName(e.cmd)}${e.cmd2 ? ' + ' + wlName(e.cmd2) : ''}${e.auto ? ' · auto' : ''}</span></div>
        <div class="small">${e.rounds} round${e.rounds === 1 ? '' : 's'} · lost <b style="color:${e.lossF > .3 ? '#ff9a86' : e.lossF > .12 ? '#ffd166' : '#8fd6a4'}">${wlPct(e.lossF)}</b> · ${fmtWhen(e.at)}</div>
        ${e.relic && typeof RELIC !== 'undefined' && RELIC[e.relic] ? `<div class="small wlrelic" style="color:${RELIC_RAR[RELIC[e.relic].r].col}">${RELIC[e.relic].icon} Found: <b>${RELIC[e.relic].name}</b> (${RELIC_RAR[RELIC[e.relic].r].name})</div>` : e.cache ? `<div class="small wlrelic" style="color:#f2c14e">✦ Found a cache of ${e.cache} Ember Sigils</div>` : ''}${top && !open ? `<div class="small wltop">${top.icon} ${top.text}</div>` : ''}</div><span class="dim">${open ? '▾' : '›'}</span></div>
    ${open ? fightDetailHTML(e) : ''}</div>`;
}
function fightDetailHTML(e) {
  const rep = e.rep && G.reports.find(r => r.id === e.rep);
  return `<div class="wldet">
    <div class="wlsub">What decided it</div>
    ${(e.notes || []).length ? e.notes.map(o => `<div class="wlnote"><span class="wli">${o.icon}</span><div>${o.text}${o.fix ? `<div class="wlfix">→ ${o.fix}</div>` : ''}</div></div>`).join('') : '<div class="dim small">A clean, even fight: nothing stood out.</div>'}
    <div class="wlsub">Troops by line <span class="dim">(pale: sent · solid: lost)</span></div>
    <div class="wlcols"><div><div class="dim small">Your host</div>${wlBars(e.mine, '#7fb8ff')}</div><div><div class="dim small">Marauders</div>${wlBars(e.foe, '#ff7a6b')}</div></div>
    <div class="wlsub">Battle moves</div>
    <div class="small"><span style="color:#7fb8ff">You (${e.my.length}):</span> ${e.my.length ? [...new Set(e.my)].join(', ') : '<span class="dim">none</span>'}</div>
    <div class="small"><span style="color:#ff7a6b">Marauders (${e.their.length}):</span> ${e.their.length ? [...new Set(e.their)].join(', ') : '<span class="dim">none</span>'}</div>
    ${e.ks && e.ks.length ? `<div class="small dim mt">Keystones in play: ${e.ks.map(k => (TKEY[k] || k).replace('Keystone: ', '')).join('; ')}</div>` : ''}
    <div class="row mt" style="gap:6px">${rep ? `<button class="btn sm" data-act="report" data-id="${rep.id}">Full report and replay</button>` : '<span class="dim small">The full report has rolled off the 40 kept in All reports.</span>'}${e.cmd ? `<button class="btn ghost sm" data-wlstudio="${e.cmd}">Open ${wlName(e.cmd)} in the Studio</button>` : ''}</div>
  </div>`;
}
function trendsHTML() {
  const T = warTrends(); if (!T) return '';
  return `<div class="card wltrend"><div class="row sp"><b>${T.n === 1 ? 'Your first camp fight' : `Your last ${T.n} camp fights`}</b><span class="small"><b style="color:#8fd6a4">${T.wins}</b> won · <b style="color:#ff9a86">${T.n - T.wins}</b> lost</span></div>
    <div class="wlstats"><span>Average losses <b>${wlPct(T.loss)}</b></span><span>Average length <b>${+T.rounds.toFixed(1)} round${T.rounds === 1 ? '' : 's'}</b></span></div>
    ${T.top.length ? `<div class="wlsub">Keeps happening</div>${T.top.map(x => `<div class="wlnote"><span class="wli">${x.o.icon}</span><div><b>${x.n} of ${T.n} fights:</b> ${x.o.gen}<div class="wlfix">→ ${x.o.fix}</div></div></div>`).join('')}` : `<div class="small dim mt">No problem keeps repeating. 👍</div>`}
    <div class="wlsub">By commanders</div>
    <table class="tt wlpairs"><tr><th>Led by</th><th>Fights</th><th>Won</th><th>Avg losses</th></tr>${T.pairs.map(p => `<tr><td>${p.cmd ? face(p.cmd, 16) : ''} ${wlName(p.cmd)}${p.cmd2 ? ' + ' + wlName(p.cmd2) : ''}</td><td>${p.n}</td><td>${wlPct(p.w / p.n)}</td><td>${wlPct(p.loss / p.n)}</td></tr>`).join('')}</table></div>`;
}
function warLedgerHTML() {
  const L = ensureWarlog(), f = UI.wl.filter;
  const list = L.filter(e => f === 'all' || (f === 'loss' ? !e.win : f === 'costly' ? e.win && e.lossF > .3 : true)).slice(0, 60);
  return `${trendsHTML()}
    <div class="row sp mt"><div class="sect" style="margin:0">Every fight</div><div class="row" style="gap:4px">${[['all', 'All'], ['loss', 'Defeats'], ['costly', 'Costly wins']].map(([k, n]) => `<button class="chip ${f === k ? 'on' : ''}" data-wlf="${k}">${n}</button>`).join('')}</div></div>
    ${list.length ? list.map(fightRowHTML).join('') : `<div class="card idle">${L.length ? 'No fights match this filter.' : 'No marauder fights yet. Every camp battle, by hand or on autopilot, will be logged here with what decided it.'}</div>`}
    ${L.length > 60 ? `<div class="dim small mt">Showing the newest 60 of ${L.length} fights kept.</div>` : ''}`;
}
{ const _rt = TABS.reports; TABS.reports = function () {
  const v = UI.wl.view;
  const tabs = `<div class="row" style="gap:4px;margin-top:6px">${[['ledger', '⚔ War Ledger · marauder fights'], ['realm', '⚑ Realm battles'], ...(typeof relicTabLabel === 'function' ? [['relics', relicTabLabel()]] : []), ['all', 'All reports']].map(([k, n]) => `<button class="chip ${v === k ? 'on' : ''}" data-wlv="${k}">${n}</button>`).join('')}</div>`;
  return tabs + (v === 'realm' && typeof realmLedgerHTML === 'function' ? realmLedgerHTML() : v === 'relics' && typeof relicsHTML === 'function' ? relicsHTML() : v === 'ledger' ? `<div class="dim small mt">Every fight against a marauder camp, with what decided it and what would help. Tap a fight for details.</div>${warLedgerHTML()}` : _rt());
}; }
// a one-line pointer from the Army tab
// the one-line ledger summary shown with the field armies
function wlPeekHTML() { const T = warTrends(10);
  return (T ? `<div class="card small wlpeek" data-wlgo="1">⚔ <b>War Ledger:</b> last ${T.n} camp fight${T.n === 1 ? '' : 's'} ${T.wins}–${T.n - T.wins}, average losses ${wlPct(T.loss)}${T.top.length ? ` · <span style="color:#ffd166">${T.top[0].n}× ${T.top[0].o.key === 'fatigue' ? 'fatigue' : T.top[0].o.key === 'rout' ? 'routs' : T.top[0].o.key === 'moves' ? 'out-moved' : T.top[0].o.key.startsWith('line_') ? WL_LN[T.top[0].o.key.slice(5)] + ' bleeding' : 'recurring issue'}</span>` : ''} <span class="dim">· open ›</span></div>` : ''); }
{ const _at = TABS.army; TABS.army = function () { return wlPeekHTML() + _at(); }; }
document.addEventListener('click', e => {
  const v = e.target.closest('[data-wlv]'); if (v) { UI.wl.view = v.dataset.wlv; renderPanel(true); return; }
  const f = e.target.closest('[data-wlf]'); if (f) { UI.wl.filter = f.dataset.wlf; renderPanel(true); return; }
  const s = e.target.closest('[data-wlstudio]'); if (s) { if (typeof openStudio === 'function') openStudio(s.dataset.wlstudio); return; }
  if (e.target.closest('[data-wlgo]')) { UI.wl.view = 'ledger'; setTab('reports'); return; }
  if (e.target.closest('button,[data-act]')) return;
  const r = e.target.closest('[data-wl]'); if (r) { const id = +r.dataset.wl; UI.wl.open = UI.wl.open === id ? null : id; renderPanel(true); }
});
{ const _e = ensureProgression; ensureProgression = function () { _e(); ensureWarlog(); }; }
// the victory/defeat toast now points at the ledger for camp fights
{ const _or = UI.onReport; UI.onReport = rep => { if (rep.youAtk && /^Marauder Camp/.test(rep.title)) { notify(`${rep.win ? 'Victory' : 'Defeat'} at ${rep.title} — see the War Ledger in Annals`, rep.win ? 'good' : 'bad'); if (UI.tab === 'reports') renderPanel(true); } else _or(rep); }; }
