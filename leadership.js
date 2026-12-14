/* Emberveil — Leadership: how many troops a commander can lead into the field.
   It grows with the commander's level, stars, rarity, ascension and the rarity of their equipped gear, plus realm
   bonuses ('lead'). A second commander adds half of their own leadership. Without a commander a march is a
   leaderless band of at most NO_LEAD troops. Rival realms and marauders are not limited. */

const NO_LEAD = 500;
const LEAD_RAR = [1, 1.12, 1.28, 1.48, 1.75];   // Common, Uncommon, Rare, Epic, Legendary
function leadParts(id) {
  const c = cmdState(id), d = cmdDef(id); if (!c || !d) return null;
  const base = 400 + 90 * (c.level || 1), rar = LEAD_RAR[d.rarity] || 1, star = 1 + .12 * ((c.stars || 1) - 1), asc = 1 + .05 * (c.asc || 0);
  let gear = 0; if (c.eq && typeof itemById === 'function') for (const s in c.eq) { const it = itemById(c.eq[s]); if (it) gear += .02 * (1 + (it.rar || 0)); }
  const realm = Math.max(0, 1 + RM('lead'));
  return { base, rar, star, asc, gear: 1 + gear, realm, total: Math.round(base * rar * star * asc * (1 + gear) * realm / 10) * 10 };
}
const leadCap = id => { const p = id && leadParts(id); return p ? p.total : NO_LEAD; };
function marchCap(cmd, cmd2) { if (!cmd) return NO_LEAD; return leadCap(cmd) + (cmd2 && cmd2 !== cmd ? Math.round(leadCap(cmd2) * .5) : 0); }
const marchCapOf = M => marchCap(M.cmd, M.cmd2);   // gathering marches take two commanders too
// scale a troop set down to fit a cap, keeping its mix
function fitCap(tr, cap) {
  const n = sum(tr); if (n <= cap) return tr; const f = cap / n; let left = cap; const out = {};
  for (const t in tr) { out[t] = Math.floor((tr[t] || 0) * f); left -= out[t]; }
  for (const t in tr) { if (left <= 0) break; if ((tr[t] || 0) > out[t]) { out[t]++; left--; } }
  return out;
}

/* ---------- the dispatch screen ---------- */
{ const _ums = updateMarchSummary; updateMarchSummary = function () {
  const M = UI.march; if (!M) return _ums();
  const cap = marchCapOf(M); for (const t of TT) M.troops[t] = Math.min(M.troops[t] || 0, G.troops[t] || 0);
  if (sum(M.troops) > cap) { Object.assign(M.troops, fitCap(M.troops, cap)); for (const t of TT) { const s = document.querySelector(`#modalCard [data-mt="${t}"]`); if (s) s.value = M.troops[t]; } }
  _ums();
  const box = document.getElementById('msum'); if (!box) return;
  const n = sum(M.troops), full = n >= cap;
  box.insertAdjacentHTML('afterbegin', `<div class="leadbar" style="grid-column:1/-1"><span>⚑ Leadership</span><span class="leadtrack"><i style="width:${Math.min(100, n / cap * 100)}%;background:${full ? '#f2c14e' : '#8fd6a4'}"></i></span><b>${fmt(n)} / ${fmt(cap)}</b><span class="dim small">${M.cmd ? `${cmdDef(M.cmd).name.split(' ')[0]} ${fmt(leadCap(M.cmd))}${M.cmd2 && M.kind !== 'gather' ? ` + ${cmdDef(M.cmd2).name.split(' ')[0]} ${fmt(Math.round(leadCap(M.cmd2) * .5))}` : ''}` : 'no commander: a band of at most ' + NO_LEAD}</span></div>`);
}; }
{ const _d = dispatch; dispatch = function () { const M = UI.march; if (M) Object.assign(M.troops, fitCap(M.troops, marchCapOf(M))); return _d(); }; }

/* ---------- commander screens ---------- */
function leadHTML(id) {
  const p = leadParts(id); if (!p) return '';
  const pc = v => `×${v.toFixed(2)}`;
  return `<div class="card small leadcard"><div class="row sp"><b>⚑ Leadership ${fmt(p.total)}</b><span class="dim">troops this commander can lead</span></div>
    <div class="dim small">Level ${fmt(p.base)} · rarity ${pc(p.rar)} · stars ${pc(p.star)}${p.asc > 1 ? ` · ascension ${pc(p.asc)}` : ''}${p.gear > 1 ? ` · gear ${pc(p.gear)}` : ''}${p.realm !== 1 ? ` · realm ${pc(p.realm)}` : ''}</div></div>`;
}

/* ---------- the strongest march you could send now ----------
   Your two idle commanders with the most Leadership, filled with your strongest troops at home.
   The map's easy / risky / too strong and the camp card use this, not your whole army, so they agree with the Oracle. */
let _bmp = { t: -1, v: 0 };
function bestMarchPower() {
  if (_bmp.t === G.t && _bmp.at > performance.now() - 1000) return _bmp.v;
  const idle = G.cmds.filter(c => !c.busy).map(c => leadCap(c.id)).sort((a, b) => b - a);
  let cap = idle.length ? idle[0] + (idle[1] ? Math.round(idle[1] * .5) : 0) : NO_LEAD, pw = 0;
  const units = TT.filter(t => G.troops[t] > 0).map(t => [t, troopPower({ [t]: 1 })]).sort((a, b) => b[1] - a[1]);
  for (const [t, p] of units) { const n = Math.min(cap, G.troops[t]); pw += n * p; cap -= n; if (cap <= 0) break; }
  _bmp = { t: G.t, at: performance.now(), v: pw }; return pw;
}
