/* Emberveil — Speedups: items that cut time off construction and research.
   Sizes run from 1 minute to 7 days. General speedups work on both; Building and Research speedups only on their
   own, but drop more often. They drop from marauder camps (bigger camps, bigger speedups),
   daily and weekly tasks, chapters, event milestones and City Level-ups. Every queue card has a Speed up button. */

const SPD_SIZES = [60, 300, 600, 1800, 3600, 7200, 14400, 28800, 43200, 86400, 259200, 604800];
const SPD_KIND = {
  any: { name: 'General', icon: '⏩', col: '#f2c14e' },
  build: { name: 'Building', icon: '🔨', col: '#ffb070' },
  research: { name: 'Research', icon: '📜', col: '#9ac8ff' },
};
const spdLabel = s => s >= 86400 ? `${s / 86400}d` : s >= 3600 ? `${s / 3600}h` : `${s / 60}m`;
const spdLong = s => s >= 86400 ? `${s / 86400}-day` : s >= 3600 ? `${s / 3600}-hour` : `${s / 60}-minute`;
const spdName = (kind, s) => `${spdLong(s)} ${SPD_KIND[kind].name} speedup`;
// which speedups a queue takes: its own kind, then General
function spdKindOf(qk) { return BUILD_Q.includes(qk) ? 'build' : RQ.includes(qk) ? 'research' : null; }
const spdAllowed = qk => !!spdKindOf(qk);
function spdQueueName(qk) { const q = G.q[qk]; if (!q) return ''; if (BUILD_Q.includes(qk)) return `${BUILDINGS[q.id].name} → Lv ${G.b[q.id] + 1}`; if (qk === 'train') return `${q.promote ? 'Promoting' : 'Training'} ${fmt(q.n)} ${TROOPS[q.type].name}`; if (RQ.includes(qk)) return (typeof TECH_BY !== 'undefined' && TECH_BY[q.id] ? TECH_BY[q.id].name : TECH[q.id] ? TECH[q.id].name : q.id); if (qk === 'ship') return typeof HULLS !== 'undefined' && HULLS[q.id] ? HULLS[q.id].name : 'Ship'; return qk; }

function ensureSpd() {
  if (!G.spd) { G.spd = { inv: {}, got: [] }; if (G.t > 0 || G.b.keep > 1) { giveSpd('any', 300, 3, null, true); giveSpd('any', 3600, 1, null, true); giveSpd('build', 1800, 2, null, true); } }
  return G.spd;
}
const spdKey = (kind, s) => kind + ':' + s;
const spdCount = (kind, s) => (G.spd && G.spd.inv[spdKey(kind, s)]) || 0;
const spdTotal = () => G.spd ? Object.values(G.spd.inv).reduce((a, b) => a + b, 0) : 0;
function giveSpd(kind, s, n = 1, why, quiet) {
  const S = G.spd || (G.spd = { inv: {}, got: [] }), k = spdKey(kind, s);
  S.inv[k] = (S.inv[k] || 0) + n;
  S.got.unshift({ kind, s, n, why: why || '', at: Date.now() }); S.got.length = Math.min(S.got.length, 30);
  // small finds from camps stay quiet (auto-expeditions win a lot of fights); anything an hour or bigger is announced
  if (!quiet && (s >= 3600 || why !== 'a marauder camp')) notify(`${SPD_KIND[kind].icon} ${n > 1 ? n + ' × ' : ''}${spdName(kind, s)}${why ? ' from ' + why : ''}.`, 'good');
}
// what a queue can use, own kind first, largest first
function spdUsable(qk) {
  const own = spdKindOf(qk), S = ensureSpd(), out = []; if (!own) return out;
  for (const kind of [own, 'any']) if (kind) for (const s of SPD_SIZES) { const n = S.inv[spdKey(kind, s)] || 0; if (n) out.push({ kind, s, n }); }
  return out;
}
function useSpd(qk, kind, s, n = 1) {
  const q = G.q[qk]; if (!q) return 'Nothing is in that queue.'; if (!spdAllowed(qk)) return 'Speedups only work on construction and research.';
  if (kind !== 'any' && kind !== spdKindOf(qk)) return `A ${SPD_KIND[kind].name} speedup can't be used here.`;
  const S = ensureSpd(), k = spdKey(kind, s); n = Math.min(n, S.inv[k] || 0); if (!n) return 'You have none of those.';
  // never spend more than the queue needs
  const left = q.end - G.t; n = Math.min(n, Math.ceil(left / s)); if (n < 1) return null;
  S.inv[k] -= n; if (!S.inv[k]) delete S.inv[k];
  q.end -= s * n; S.used = (S.used || 0) + s * n;
  if (q.end <= G.t) { q.end = G.t; processQueues(); }
  return null;
}
// the fewest speedups that finish the queue with the least waste: own kind before General, big before small,
// and one small overshoot rather than many tiny pieces
function spdPlan(qk) {
  const q = G.q[qk]; if (!q) return []; let left = q.end - G.t; const avail = spdUsable(qk).map(x => ({ ...x })), plan = [];
  avail.sort((a, b) => b.s - a.s || (a.kind === 'any') - (b.kind === 'any'));
  for (const a of avail) { if (left <= 0) break; const take = Math.min(a.n, Math.floor(left / a.s)); if (take > 0) { plan.push({ kind: a.kind, s: a.s, n: take }); a.n -= take; left -= take * a.s; } }
  if (left > 0) { const over = avail.filter(a => a.n > 0 && a.s >= left).sort((a, b) => a.s - b.s || (a.kind === 'any') - (b.kind === 'any'))[0]; if (over) { plan.push({ kind: over.kind, s: over.s, n: 1 }); left = 0; } }
  if (left > 0) for (const a of avail.filter(a => a.n > 0).sort((a, b) => a.s - b.s)) { if (left <= 0) break; const take = Math.min(a.n, Math.ceil(left / a.s)); const p = plan.find(x => x.kind === a.kind && x.s === a.s); p ? p.n += take : plan.push({ kind: a.kind, s: a.s, n: take }); left -= take * a.s; }
  // then drop any piece the plan doesn't need (biggest first), so nothing is wasted that doesn't have to be
  const need = q.end - G.t; let tot = plan.reduce((a, x) => a + x.s * x.n, 0);
  if (tot >= need) for (const p of plan.slice().sort((a, b) => b.s - a.s)) while (p.n > 0 && tot - p.s >= need) { p.n--; tot -= p.s; }
  return plan.filter(p => p.n > 0);
}
const spdPlanTime = p => p.reduce((a, x) => a + x.s * x.n, 0);

/* ---------- drops ---------- */
// a camp: 45% chance at Lv 1 rising to 70%; the biggest size it can drop grows with camp level
function spdCampDrop(lvl, rnd = Math.random) {
  if (rnd() > Math.min(.7, .45 + lvl * .006)) return null;
  const top = Math.min(9, 1 + Math.floor(lvl / 4)), w = SPD_SIZES.slice(0, top + 1).map((_, i) => Math.pow(.55, i));
  let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0; for (; i < w.length - 1; i++) if ((x -= w[i]) <= 0) break;
  const r = rnd(), kind = r < .3 ? 'any' : r < .65 ? 'build' : 'research';
  return { kind, s: SPD_SIZES[i] };
}
on('campWin', ({ lvl }) => { ensureSpd(); const d = spdCampDrop(lvl); if (d) giveSpd(d.kind, d.s, 1, 'a marauder camp'); });
on('build', ({ id, level }) => { if (id !== 'keep' || !G.spd) return; const s = level >= 60 ? 86400 : level >= 40 ? 28800 : level >= 20 ? 14400 : level >= 10 ? 7200 : 3600; giveSpd('any', s, 1, `City Level ${level}`); if (level % 5 === 0) giveSpd('build', s, 2, `City Level ${level}`, true); });
{ const _ct = claimTask; claimTask = function (w, i) { const r = _ct(w, i); if (!r) { ensureSpd(); if (w === 'weekly') { giveSpd('any', 14400, 1, 'a weekly task'); giveSpd(['build', 'research'][i % 2], 3600, 2, 'a weekly task', true); } else giveSpd(['any', 'build', 'research'][i % 3], [300, 600, 1800][i % 3], 1, 'a daily task', true); } return r; }; }
{ const _cc = claimChapter; claimChapter = function (id) { const r = _cc(id); if (!r) { ensureSpd(); const c = CHAPTERS.find(x => x.id === id), s = c.sig >= 60 ? 28800 : c.sig >= 30 ? 7200 : 3600; giveSpd('any', s, 1, 'a chapter'); } return r; }; }
{ const _ce = claimEvent; claimEvent = function (kind, i) { const r = _ce(kind, i); if (!r) { ensureSpd(); const s = SPD_SIZES[Math.min(10, (kind === 'fest' ? 5 : 3) + i)]; giveSpd('any', s, kind === 'fest' ? 2 : 1, kind === 'fest' ? 'a festival milestone' : 'a weekly event'); } return r; }; }
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); ensureSpd(); }; }

/* ---------- the speed-up dialog ---------- */
function spdBtn(qk) { const q = G.q[qk]; if (!q || !spdAllowed(qk) || q.end - G.t < 1) return ''; const n = spdUsable(qk).reduce((a, x) => a + x.n, 0); return `<button class="btn ghost sm spdbtn" data-spd-open="${qk}" ${n ? '' : 'title="No speedups for this queue yet"'}>⏩ Speed up${n ? ` <span class="dim">(${n})</span>` : ''}</button>`; }
function spdModalHTML(qk) {
  const q = G.q[qk]; if (!q) return `<h2>Speed up</h2><div class="card idle">That's already done.</div><div class="row end"><button class="btn" data-spd-close="1">Close</button></div>`;
  const left = q.end - G.t, use = spdUsable(qk), own = spdKindOf(qk), plan = spdPlan(qk), pt = spdPlanTime(plan);
  let h = `<h2>⏩ Speed up</h2><div class="card"><div class="row sp"><b>${spdQueueName(qk)}</b><span class="time">⧗ ${fmtT(left)}</span></div>${prog(q)}
    <div class="dim small mt">Takes ${own ? `<b style="color:${SPD_KIND[own].col}">${SPD_KIND[own].name}</b> and ` : ''}<b style="color:${SPD_KIND.any.col}">General</b> speedups.</div></div>`;
  if (!use.length) return h + `<div class="card idle">You have no speedups this queue can use. Win camp battles, claim tasks and chapters, and raise your City Level to earn them.</div><div class="row end"><button class="btn" data-spd-close="1">Close</button></div>`;
  if (plan.length) h += `<div class="card spdfit"><div class="row sp"><div><b>Finish it</b><div class="small dim">${plan.map(p => `${p.n} × ${SPD_KIND[p.kind].icon} ${spdLabel(p.s)}`).join(' + ')}${pt >= left ? (pt - left > 60 ? ` · ${fmtT(pt - left)} unused` : '') : ` · leaves ${fmtT(left - pt)}`}</div></div><button class="btn grn" data-spd-fit="${qk}">${pt >= left ? 'Finish now' : 'Use them'}</button></div></div>`;
  h += `<div class="spdlist">${use.map(x => { const over = x.s > left * 1.5 && x.s > 600; return `<div class="spdrow" style="--sc:${SPD_KIND[x.kind].col}"><span class="spdic">${SPD_KIND[x.kind].icon}</span><div class="grow"><b>${spdLabel(x.s)}</b> <span class="small dim">${SPD_KIND[x.kind].name} · ×${x.n}</span>${over ? `<div class="small" style="color:#ffb070">More than it needs</div>` : ''}</div><button class="btn sm" data-spd-use="${qk}" data-k="${x.kind}" data-s="${x.s}">Use 1</button>${x.n > 1 && x.s * 2 <= left + x.s ? `<button class="btn ghost sm" data-spd-use="${qk}" data-k="${x.kind}" data-s="${x.s}" data-n="99">Use up to ${Math.min(x.n, Math.ceil(left / x.s))}</button>` : ''}</div>`; }).join('')}</div>`;
  return h + `<div class="row end mt"><button class="btn ghost" data-spd-close="1">Close</button></div>`;
}
function openSpd(qk) { UI.spdQ = qk; openModal(spdModalHTML(qk)); }
function spdInvHTML() {
  const S = ensureSpd(), tot = spdTotal();
  let h = `<h2>⏩ Speedups</h2><div class="dim small">Speedups cut time off <b>construction</b> and <b>research</b>. <b>General</b> speedups work on both; Building and Research speedups only on their own. Use them from the <b>Speed up</b> button on a queue.</div>`;
  if (!tot) h += `<div class="card idle mt">None yet. Camps, tasks, chapters, events and City Level-ups give them.</div>`;
  for (const kind in SPD_KIND) { const row = SPD_SIZES.filter(s => spdCount(kind, s)); if (!row.length) continue; h += `<div class="sect" style="color:${SPD_KIND[kind].col}">${SPD_KIND[kind].icon} ${SPD_KIND[kind].name} · ${fmtT(row.reduce((a, s) => a + s * spdCount(kind, s), 0))}</div><div class="spdchips">${row.map(s => `<span class="spdchip" style="--sc:${SPD_KIND[kind].col}"><b>${spdLabel(s)}</b> ×${spdCount(kind, s)}</span>`).join('')}</div>`; }
  if (S.got.length) h += `<div class="sect">Recent</div>${S.got.slice(0, 6).map(g => `<div class="small dim">${SPD_KIND[g.kind].icon} ${g.n > 1 ? g.n + ' × ' : ''}${spdName(g.kind, g.s)}${g.why ? ' · ' + g.why : ''}</div>`).join('')}`;
  return h + `<div class="row end mt"><button class="btn ghost" data-spd-close="1">Close</button></div>`;
}
function spdCardHTML() {
  const S = ensureSpd(), tot = spdTotal(), time = Object.entries(S.inv).reduce((a, [k, n]) => a + +k.split(':')[1] * n, 0);
  return `<div class="card small spdcard" data-spd-inv="1"><div class="row sp"><span>⏩ <b>Speedups</b> · ${tot ? `${tot} worth ${fmtT(time)}` : 'none yet'}</span><span class="dim">open ›</span></div></div>`;
}
{ const _ct = TABS.city; TABS.city = function () { const h = _ct(), at = h.indexOf('<div class="sect">Builders'); return at > 0 ? h.slice(0, at) + spdCardHTML() + h.slice(at) : h + spdCardHTML(); }; }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-spd-open],[data-spd-use],[data-spd-fit],[data-spd-inv],[data-spd-close]'); if (!t) return;
  e.stopPropagation();
  if (t.dataset.spdClose) return closeModal();
  if (t.dataset.spdInv) return openModal(spdInvHTML());
  if (t.dataset.spdOpen) return openSpd(t.dataset.spdOpen);
  const qk = t.dataset.spdUse || t.dataset.spdFit;
  if (t.dataset.spdFit) { for (const p of spdPlan(qk)) useSpd(qk, p.kind, p.s, p.n); }
  else { const err = useSpd(qk, t.dataset.k, +t.dataset.s, +(t.dataset.n || 1)); if (err) notify(err, 'bad'); }
  if (window.Sound) Sound.play('good');
  if (!G.q[qk] || G.q[qk].end <= G.t) { closeModal(); notify('Done!', 'good'); } else openSpd(qk);
  if (typeof invalidateGuide === 'function') invalidateGuide(); renderPanel(true);
}, true);
