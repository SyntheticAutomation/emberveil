/* Emberveil: how signatures look — the identity card (Studio, commander sheet, previews),
   the report's signature card, portrait forms, and markers on the battle replay. */
const SIG_TIER_NAME = { 1: '1★', 2: '2★', 3: '3★', 4: '4★', 5: '5★', 6: '6★' };
function sigPowerOf(id, primary = true) { const c = cmdState(id); return c ? abilityPower(id, { road: 'sig' }, primary) : 1; }
// the identity card: icon, name, what it does, and what each star tier adds
function sigCardHTML(id, o = {}) {
  const k = sigKit(id); if (!k) return '';
  const c = cmdState(id), stars = o.stars || (c ? c.stars || 1 : 1), D = sigDescribe(id, stars, o.pw || sigPowerOf(id));
  const tiers = D.tiers.filter(t => t.at > 1);
  return `<div class="abil sig kitcard ${o.big ? 'big' : ''}"><div class="ai kiticon">${D.icon}</div><div class="grow">
    <div class="row sp" style="gap:6px;flex-wrap:wrap"><b class="kitname">${D.name}</b><span class="row" style="gap:4px">${D.tag ? `<span class="kittag">${D.tag}</span>` : ''}<span class="sigtag small">✦ Signature</span></span></div>
    <div class="small kitshort">${D.short}</div>
    ${tiers.length ? `<div class="kittiers">${tiers.map(t => `<div class="kt ${t.open ? 'on' : ''}" title="${t.open ? 'Unlocked' : 'Unlocks at ' + SIG_TIER_NAME[t.at]}"><span class="ktn">${SIG_TIER_NAME[t.at]}</span><span>${t.text}</span></div>`).join('')}</div>` : ''}
    ${o.details === false ? '' : `<details class="kitmore"><summary class="dim small">How it works</summary><div class="small">${D.tiers.find(t => t.at === 1) ? D.tiers.find(t => t.at === 1).text : ''}</div><div class="dim small mt">Works from the second commander too, at lower power. Numbers grow with stars and Ability power.${D.tags.length ? ` <span class="kitwords">${D.tags.map(t => `<i>${t}</i>`).join('')}</span>` : ''}</div></details>`}
  </div></div>`;
}
// commander sheet: the signature card leads the ability list
{ const _ac = abilityCards; abilityCards = function (id) { return (sigKit(id) ? sigCardHTML(id) : '') + _ac(id); }; }

// the report: what each signature did
function sigReportHTML(r) {
  if (!r.sig || !r.sig.length) return '';
  const col = s => s === 'A' ? r.att.color : r.def.color;
  return `<div class="sect">Signatures</div><div class="sigrep">${r.sig.map(s => `<div class="card sigline" style="--sc:${col(s.side)}">
    <div class="row sp"><span><span class="kiticon sm">${s.icon}</span> <b style="color:${col(s.side)}">${s.by}</b> <i>${s.name}</i>${s.form ? ` <span class="kitform">♛ ${s.form}</span>` : ''}${s.asc ? ` <span class="kitform" title="Ascended">✧ ${s.asc}</span>` : ''}</span><span class="dim small">${s.fired ? `${s.fired}×` : 'idle'}</span></div>
    ${s.sum ? `<div class="small">${s.sum}</div>` : ''}${s.meter ? `<div class="dim small">${s.meter.label}: <b>${fmt(s.meter.n)}</b>${s.meter.max ? ` / ${fmt(s.meter.max)}` : ''}</div>` : ''}
    ${sigStatLine(s.stats)}${s.moments && s.moments.length ? `<div class="dim small">${s.moments.slice(0, 3).join(' · ')}</div>` : ''}</div>`).join('')}</div>`;
}
function sigStatLine(st) {
  if (!st) return ''; const p = [];
  if (st.kills > 0) p.push(`${fmt(Math.round(st.kills))} slain outright`); if (st.raised > 0) p.push(`${fmt(Math.round(st.raised))} raised`);
  if (st.summoned > 0) p.push(`${fmt(Math.round(st.summoned))} called to the field`); if (st.turned > 0) p.push(`${fmt(Math.round(st.turned))} turned`);
  if (st.sacrificed > 0) p.push(`${fmt(Math.round(st.sacrificed))} given`); if (st.stolen) p.push(`${st.stolen} boon${st.stolen > 1 ? 's' : ''} stolen`);
  if (st.copied) p.push(`${st.copied} move${st.copied > 1 ? 's' : ''} copied`); if (st.marks) p.push(`${st.marks} mark${st.marks > 1 ? 's' : ''}`);
  return p.length ? `<div class="small kitstats">${p.join(' · ')}</div>` : '';
}
{ const _or = openReport; openReport = function (id) {
  _or(id); const r = UI.report; if (!r || !r.sig || !r.sig.length) return;
  const card = $('#modalCard'), logSect = [...card.querySelectorAll('.sect')].find(e => /Battle Log|Battle Replay/.test(e.textContent));
  if (logSect) logSect.insertAdjacentHTML('beforebegin', sigReportHTML(r));
  // portraits wear their forms
  for (const s of r.sig) if (s.form) { const side = s.side === 'A' ? r.att : r.def; if (side.cmd !== s.id) continue; const box = [...card.querySelectorAll('.sides .card')][s.side === 'A' ? 0 : 1]; const h = box && box.querySelector('.row.mt'); if (h && !h.querySelector('.kitcrown')) { h.classList.add('crowned'); h.insertAdjacentHTML('beforeend', `<span class="kitcrown" title="${s.form}">♛ ${s.form}</span>`); } }
}; }
// markers on the replay: the rounds where signatures acted
{ const _dt = drawTimeline; drawTimeline = function () {
  _dt(); const r = UI.report, cv = $('#tl'); if (!r || !cv || !r.log) return;
  const ev = r.log.filter(e => e.sigId || e.fx === 'sig'); if (!ev.length) return;
  const x = cv.getContext('2d'), W = cv.clientWidth, n = r.tl.length, pad = 16, X = i => pad + (W - pad * 2) * (n > 1 ? i / (n - 1) : 0);
  const seen = new Set(); x.save(); x.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0); x.font = '11px system-ui'; x.textAlign = 'center';
  for (const e of ev) { const key = e.r + e.side; if (seen.has(key)) continue; seen.add(key); const xx = X(Math.min(n - 1, e.r + 1)); x.fillStyle = e.side === 'A' ? r.att.color : r.def.color; x.fillText(e.icon || '✦', xx, e.side === 'A' ? 12 : 24); }
  x.restore();
}; }

(() => {
  const css = `
.kitcard{border-color:#ffd16655!important;background:linear-gradient(180deg,rgba(255,209,102,.08),rgba(0,0,0,.2))!important}
.kitcard .kiticon{font-size:20px;color:#ffd166;text-shadow:0 0 10px rgba(255,209,102,.45)}
.kitcard.big .kitname{font-size:15px}.kitname{color:#ffe7a8}
.kittag{font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:1px 6px;border-radius:8px;border:1px solid #ffd16666;color:#ffd166}
.kitshort{margin:3px 0 4px}
.kittiers{display:grid;gap:3px;margin:4px 0}
.kt{display:flex;gap:6px;font-size:11.5px;opacity:.5}.kt.on{opacity:1}.kt .ktn{flex:0 0 26px;color:#ffd166;font-weight:700}
.kt:not(.on) .ktn::after{content:'🔒';font-size:9px;margin-left:1px}
.kitmore summary{cursor:pointer;list-style:none}.kitmore summary::before{content:'▸ '}.kitmore[open] summary::before{content:'▾ '}
.kitwords i{font-style:normal;font-size:10px;border:1px solid rgba(255,255,255,.15);border-radius:6px;padding:0 5px;margin-right:3px;white-space:nowrap}
.sigrep{display:grid;gap:6px}.sigline{border-left:3px solid var(--sc);padding:7px 9px;animation:sigIn .35s ease both}
.sigrep .sigline:nth-child(2){animation-delay:.08s}.sigrep .sigline:nth-child(3){animation-delay:.16s}.sigrep .sigline:nth-child(4){animation-delay:.24s}
.kiticon.sm{color:#ffd166}.kitform,.kitcrown{font-size:11px;color:#ffd166;border:1px solid #ffd16688;border-radius:8px;padding:0 6px;margin-left:4px;white-space:nowrap}
.row.mt.crowned .face{box-shadow:0 0 0 2px #ffd166,0 0 14px rgba(255,209,102,.6)}
.kitstats{color:#cfe3c0}
.bl.sigl{background:rgba(255,209,102,.06);border-radius:6px}.bl.sigl .bi{color:#ffd166}.bl.clock .bi{color:#8fd3ff}
@keyframes sigIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.sigline{animation:none}}`;
  const st = document.createElement('style'); st.id = 'sigui-css'; st.textContent = css; document.head.appendChild(st);
})();
