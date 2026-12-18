/* =====================================================================
   Scouting rival cities.
   With a Skywatch Spire you can send scouts to any rival city. They ride
   out and back (time grows with distance) and bring a report: Citadel
   level, garrison and power, troops by line (and their weakest line),
   stores of each resource, shield and how your best march compares.
   The newest report per city is kept and shown on its card; it ages,
   because the city keeps changing after your scouts leave.
   ===================================================================== */
const SCOUT_COST = k => ({ gold: 150 + 40 * (k.lvl || 1) });
function scoutTime(k) { const me = G.kingdoms.find(x => x.id === 'you'); const d = me ? dist(me.x, me.y, k.x, k.y) : 300; return Math.round(clamp(d / 30 / roadMul(d), 12, 300)); }
const scoutState = () => (G.scout ||= { out: [], rep: {} });
const scouting = id => scoutState().out.find(s => s.id === id);
function sendScout(id) {
  const k = G.kingdoms.find(x => x.id === id); if (!k || k.id === 'you' || k.kind !== 'city') return 'No city there.';
  if ((G.b.watchtower || 0) < 1) return 'Build a Skywatch Spire to train scouts.';
  if (scouting(id)) return 'Scouts are already on their way.';
  if (scoutState().out.length >= 1 + Math.floor((G.b.watchtower || 0) / 10)) return 'All your scouts are out. A higher Skywatch Spire trains more.';
  const c = SCOUT_COST(k); if (!afford(c)) return 'Not enough gold.';
  pay(c); const t = scoutTime(k); scoutState().out.push({ id, start: G.t, back: G.t + t * 2, look: G.t + t }); return null;
}
function takeReport(k) {
  const lines = {}; for (const [u, n] of Object.entries(k.troops || {})) if (n > 0 && TROOPS[u]) lines[TROOPS[u].line] = (lines[TROOPS[u].line] || 0) + n;
  const tot = Object.values(lines).reduce((a, b) => a + b, 0), weak = Object.keys(lines).length ? Object.entries(lines).sort((a, b) => a[1] - b[1])[0][0] : null;
  return { t: G.t, name: k.name, lvl: k.lvl, warlord: k.warlord, troops: tot, power: Math.round(troopPower(k.troops || {})), lines, weak, res: { ...(k.res || {}) }, shield: typeof cityShielded === 'function' && cityShielded(k) ? k.shield : 0 };
}
function scoutTick() {
  if (!G.scout) return; const S = G.scout;
  for (const s of S.out) if (!s.seen && G.t >= s.look) { const k = G.kingdoms.find(x => x.id === s.id); if (k) s.rep = takeReport(k); s.seen = true; }
  for (const s of S.out.filter(s => G.t >= s.back)) {
    S.out.splice(S.out.indexOf(s), 1); if (!s.rep) continue; S.rep[s.id] = s.rep;
    notify(`🔭 Scouts are back from ${esc(s.rep.name)}: ${fmt(s.rep.troops)} troops, ${fmt(s.rep.power)} power. Tap the city to read the report.`, 'good');
    if (UI.sel && UI.sel.kind === 'city' && UI.sel.id === s.id) renderInspect();
  }
}
setInterval(() => { if (typeof G !== 'undefined' && G) scoutTick(); }, 1000);
const LINE_WORD = { spear: 'Infantry', archer: 'Archers', rider: 'Cavalry', siege: 'Siege' };
function scoutHTML(k) {
  const S = scoutState(), out = scouting(k.id), r = S.rep[k.id], c = SCOUT_COST(k), canSee = (G.b.watchtower || 0) >= 1;
  let h = '<div class="scoutbox">';
  if (r) {
    const age = G.t - r.t, best = typeof bestMarchPower === 'function' ? bestMarchPower() : 0;
    h += `<div class="row sp small"><b>🔭 Scout report</b><span class="dim">${age < 60 ? 'just now' : fmtT(age) + ' ago'}${age > 1800 ? ' · out of date' : ''}</span></div>
      <div class="small mt">${Object.entries(r.lines).sort((a, b) => b[1] - a[1]).map(([l, n]) => `${LINE_WORD[l]} <b>${fmt(n)}</b>`).join(' · ') || 'No troops seen'}</div>
      ${r.weak ? `<div class="small">Thinnest line: <b style="color:#9be37a">${LINE_WORD[r.weak]}</b></div>` : ''}
      <div class="small">Stores: ${RES.map(x => `${ic(x)} ${fmt(r.res[x] || 0)}`).join(' ')}</div>
      ${best ? `<div class="small">Your best march: <b style="color:${best > r.power ? 'var(--green)' : 'var(--red)'}">${fmt(best)}</b> vs their garrison ${fmt(r.power)}</div>` : ''}`;
  }
  if (out) h += `<div class="small mt">🔭 Scouts ${G.t < out.look ? 'riding out' : 'riding home'} · back in <b>${fmtT(out.back - G.t)}</b></div>`;
  else if (canSee) h += `<div class="row end mt"><button class="btn ghost sm" data-scout="${k.id}" ${afford(c) ? '' : 'disabled'}>🔭 ${r ? 'Scout again' : 'Scout'} · ${ic('gold')} ${fmt(c.gold)} · ${fmtT(scoutTime(k) * 2)}</button></div>`;
  return h + '</div>';
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-scout]'); if (!b) return;
  const err = sendScout(b.dataset.scout); if (err) notify(err, 'bad'); else { notify('🔭 Scouts ride out.', 'good'); renderInspect(); }
});
