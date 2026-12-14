/* Emberveil · city_ui.js — the City tab, building inspector, development roadmap and treasury */

const modName = k => (typeof RKEY !== 'undefined' && RKEY[k]) || ({ intel: 'Intelligence', trade: 'Trade income', gift: 'Gift effect', march: 'March speed', fleet: 'Fleet strength', metal: 'Astral metal', shipspeed: 'Ship speed', shipcargo: 'Ship cargo' })[k] || k;
const modTxt = mods => Object.entries(mods).map(([k, v]) => `${v >= 0 ? '+' : '−'}${k === 'intel' ? Math.abs(v) + ' pts' : Math.round(Math.abs(v) * 100) + '%'} ${modName(k).toLowerCase()}`).join(', ');
const perH = v => fmt(v) + '/h';
const pctUp = (a, b) => a > 0 ? ((b - a) / a * 100) : 0;
const fmtDays = d => d < 1 ? fmtT(d * REAL_DAY) : d < 1.5 ? 'the end of day 1' : d < 60 ? `${Math.round(d)} days` : d < 730 ? `${(d / 30.4).toFixed(1)} months` : `${(d / 365).toFixed(1)} years`;
// renders are keyed by architectural tier, so a tile only changes when the building's look does
const SNAP_URL = {};
const snapKey = (id, L, big) => `${id}:${Math.min(100, Math.max(1, L))}:${big ? 'b' : 's'}`;
function bTile(id, L, big) {
  const a = ageOf(Math.max(1, L)), cls = CLS[BCAT[id].cls], k = snapKey(id, L, big), u = SNAP_URL[k];
  return `<div class="cbt ${big ? 'big' : ''} ${u ? 'done' : ''}" data-snap="${k}" style="--ac:${a.col};--cc:${cls.col}${u ? `;background-image:url(${u})` : ''}">${u ? '' : `<span>${BUILDINGS[id].icon}</span>`}</div>`;
}
function toBlobURL(d) { const b = atob(d.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: 'image/png' })); }
// fill [data-snap] tiles with real renders of the 3D models (lazily, a few per frame)
function fillSnaps(root = document) {
  if (!window.City3D || !City3D.snapshot) return;
  const els = [...root.querySelectorAll('[data-snap]:not(.done)')]; let i = 0;
  const go = () => { for (let n = 0; n < 2 && i < els.length; n++, i++) { const el = els[i], [id, L] = el.dataset.snap.split(':'), big = el.classList.contains('big'); const k = el.dataset.snap; let u = SNAP_URL[k]; if (!u) { const d = City3D.snapshot(id, Math.max(1, +L), big ? 520 : 168, big ? 300 : 112); if (d) u = SNAP_URL[k] = toBlobURL(d); } if (u) { el.style.backgroundImage = `url(${u})`; el.classList.add('done'); el.innerHTML = ''; } } if (i < els.length) requestAnimationFrame(go); };
  requestAnimationFrame(go);
}

/* ================= the City tab =================
   Drawn in sections; citytabs.js arranges them into sub-tabs. */
function cityHeroHTML() {
  const L = G.b.keep, A = ageOf(L), ai = AGES.indexOf(A), next = AGES[ai + 1], pctAge = (L - A.from + 1) / (A.to - A.from + 1) * 100;
  const idn = cityIdentity(), bn = bottleneck(), gate = next && next.gate.length ? next.gate : [];
  return `<div class="card hero cityhero" style="--ac:${A.col}">
    <div class="row">${bTile('keep', L)}<div class="grow"><div class="h big cnlink" data-cn="open" title="Rename your city">${CN()} <span class="cnpen">✎</span></div>
      <div class="mute small">City Level <b style="color:var(--gold2)">${L}</b> · <b style="color:${A.col}" title="${A.motto}">${A.name}</b></div></div>
      <div class="cicons"><button class="btn ghost sm" data-ci="roadmap" title="Roadmap: every Age and what it opens">🗺</button><button class="btn ghost sm" data-ci="treasury" title="Treasury: income, spending and bottlenecks">⚖</button></div></div>
    <div class="prog era" title="${Math.round(pctAge)}% through ${A.name}"><i style="width:${pctAge}%;background:${A.col}"></i></div>
    <div class="row sp small"><span class="dim">${next ? `Next: ${next.name} · City Level ${next.from}` : 'The final Age'}</span>${idn ? `<span class="cid" title="${idn.desc} (${modTxt(idn.mods)})">★ ${idn.name}</span>` : ''}</div>
    ${gate.length ? `<div class="cgate" title="The Keep needs these to enter ${next.name}">${gate.map(([id, lv]) => `<span class="${G.b[id] >= lv ? 'ok' : ''}" title="${BUILDINGS[id].name} is level ${G.b[id]}; it must reach level ${lv}">${G.b[id] >= lv ? '✓' : '○'} ${BUILDINGS[id].name} ${Math.min(G.b[id], lv)}/${lv}</span>`).join('')}${typeof deedsHTML === 'function' ? deedsHTML(next.from - 1) : ''}</div>` : ''}
    <div class="prodgrid">${RES.map(r => `<div title="${RES_NAME[r]} per hour">${ic(r)}<b>${fmt(prodRate(r) * 3600)}</b><small>/h</small></div>`).join('')}</div>
    ${peaceActive() ? `<div class="cpeace small row sp" title="${peaceText().replace(/^\S+ /, '')}"><span>🛡 Peace ${peaceText().replace(/^.*?until /, 'until ').replace(/ \(unless.*$/, '').replace(/\.$/, '')}</span><button class="btn ghost xs" data-peace="lift" title="End the peace now: rivals may attack, and raider waves begin">Lift early</button></div>` : ''}
    ${bn ? `<div class="cwarn" title="${advice(bn.r)}">⚠ Short on <b>${RES_NAME[bn.r]}</b> · next works wait ${fmtT(bn.t)}</div>` : ''}</div>`;
}
function cityBuildersHTML() {
  const C = ensureCity(), qs = buildQueues(), slots = builderSlots();
  let h = `<div class="sect">Builders ${qs.length} / ${slots}${slots < 4 ? ` <span class="dim" title="Another builder at City Level ${slots === 2 ? 30 : 60}">+1 at ${slots === 2 ? 30 : 60}</span>` : ''}</div>`;
  for (const q of qs) h += `<div class="card cq" data-ci="inspect" data-id="${q.id}"><div class="row sp"><span class="h">${BUILDINGS[q.id].name} → Lv ${G.b[q.id] + 1}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q)}${helpBtn(q.qk)}</div>`;
  if (qs.length < slots) h += `<div class="card idle row sp small"><span>${slots - qs.length} idle${C.paused ? ' · <span style="color:#ff9a8a">the plan and administrator are paused</span>' : C.admin.on && C.saving && BUILDINGS[C.saving.id] ? ` · administrator saving for ${BUILDINGS[C.saving.id].name}${C.saving.w < Infinity ? ` (~${fmtT(C.saving.w)})` : ''}${(C.admin.reserve || 0) > 0 ? ', keeping its reserve' : ''}` : C.plan.length || C.admin.on ? ' · waiting for resources' : ''}</span>${C.plan.length || C.admin.on ? '' : `<button class="btn ghost xs" data-csub="build">Build ›</button>`}</div>`;
  return h;
}
function cityPlanHTML() {
  const C = ensureCity(), fc = planForecast();
  let h = `<div class="sect">Construction plan${C.paused ? ' · <span style="color:#ff9a8a">paused</span>' : ''}</div><div class="card">`;
  if (!C.plan.length) h += `<div class="dim small" title="Prerequisites are added for you, and builders keep working while you're away">No goals yet. Press <b>＋Plan</b> on any building, or plan the next Age.</div>`;
  C.plan.forEach((p, i) => {
    h += `<div class="cplan"><span class="grow"><b>${BUILDINGS[p.id].name}</b> → Lv ${p.to} <span class="dim small">· ${p.to - G.b[p.id]} lv${p.eta ? ` · ~${fmtT(p.eta)}` : ''}</span></span>
      <button class="btn ghost xs" data-ci="up" data-i="${i}" ${i ? '' : 'disabled'}>↑</button><button class="btn ghost xs" data-ci="down" data-i="${i}" ${i < C.plan.length - 1 ? '' : 'disabled'}>↓</button><button class="btn ghost xs" data-ci="del" data-i="${i}">✕</button></div>`; });
  if (fc.length) { const w = fc.filter(s => s.wait > 60), pre = [...new Set(fc.map(s => s.id))].filter(id => !C.plan.some(p => p.id === id)).map(id => BUILDINGS[id].name); h += `<div class="dim small mt" title="${pre.length ? 'Prerequisites included: ' + pre.join(', ') : 'No prerequisites needed'}">${fc.length} steps${w.length ? ` · ${w.length} waiting on resources` : ''}</div>`; }
  h += `<div class="row mt" style="gap:6px;flex-wrap:wrap"><button class="btn ghost sm" data-ci="pause">${C.paused ? '▶ Resume' : '⏸ Pause'}</button>${C.plan.length ? '<button class="btn ghost sm" data-ci="clear">Clear</button>' : ''}<button class="btn ghost sm" data-ci="nextage">Plan the next Age</button></div></div>`;
  return h;
}
function cityAdminHTML() {
  const C = ensureCity(), P = POLICIES[C.admin.policy], open = UI.cOpen && UI.cOpen.adminopt;
  return `<div class="sect">Royal administrator</div><div class="card"><div class="row sp"><span><b>${C.admin.on ? 'At work' : 'Resting'}</b> <span class="dim small">· ${C.admin.on ? 'fills idle builders' : 'follows your plan only'}</span></span><button class="btn sm ${C.admin.on ? '' : 'grn'}" data-ci="admin">${C.admin.on ? 'Dismiss' : 'Appoint'}</button></div>
    <div class="cpol">${Object.entries(POLICIES).map(([k, p]) => `<button class="tchip ${k === C.admin.policy ? 'on' : ''}" data-ci="policy" data-v="${k}" title="${p.desc}">${p.name}</button>`).join('')}</div>
    <details class="cfold" data-fold="adminopt" ${open ? 'open' : ''}><summary>Options</summary>
    <div class="row sp mt small"><span title="Kept back for troops and research">Reserve</span><span>${[0, .2, .5, 1].map(v => `<button class="tchip ${C.admin.reserve === v ? 'on' : ''}" data-ci="reserve" data-v="${v}">${v ? Math.round(v * 4) + 'h' : 'none'}</button>`).join('')}</span></div>
    <label class="small mt ckeeplock" style="display:block" title="Applies to every policy, the plan's prerequisites and offline building"><input type="checkbox" data-ci="keeplock" ${C.admin.keepLock || P.noKeep ? 'checked' : ''} ${P.noKeep ? 'disabled' : ''}> 🔒 Never upgrade the Keep</label>
    ${C.admin.keepLock || P.noKeep ? '' : `<label class="small" style="display:block"><input type="checkbox" data-ci="keepfirst" ${C.admin.keepFirst ? 'checked' : ''}> Keep first when possible</label>`}
    ${C.log.length ? `<div class="clog">${C.log.slice(0, 4).map(l => `<div style="color:${l.col || '#bdb49e'}">${l.text}</div>`).join('')}</div>` : ''}</details></div>`;
}
const CLS_OPEN = { economy: 1 };   // groups open by default
function cityBuildingsHTML() {
  // the Keep caps every other building, so it is pinned on top instead of hiding in a folded group
  let h = `<div class="cgrp ckeep" style="--cc:${CLS[BCAT.keep.cls].col}"><div class="small dim" style="margin:2px 0 6px">The Keep caps every other building's level</div>${bCard('keep')}</div>`;
  for (const cls of Object.keys(CLS)) {
    const ids = BIDS.filter(id => BCAT[id].cls === cls && id !== 'keep'); if (!ids.length) continue;
    const k = 'cls_' + cls, open = UI.cOpen && k in UI.cOpen ? UI.cOpen[k] : CLS_OPEN[cls], ready = ids.filter(canUpgrade).length;
    h += `<details class="cgrp" data-fold="${k}" ${open ? 'open' : ''} style="--cc:${CLS[cls].col}"><summary><span class="cgname">${CLS[cls].name}</span><span class="dim small">${ids.filter(id => bldOpenC(id)).length}</span>${ready ? `<span class="abadge grn" title="Ready to upgrade">${ready}</span>` : ''}</summary>${ids.map(bCard).join('')}</details>`;
  }
  return h;
}
const bldOpenC = id => typeof bldOpen !== 'function' || bldOpen(id);
function canUpgrade(id) {
  const L = G.b[id]; if (!bldOpenC(id) || L >= MAX_LV || isBuilding(id) || (id !== 'keep' && L >= G.b.keep) || (id === 'keep' && keepBlocker())) return false;
  return !!freeBuilder() && afford(bCost(id, L));
}
function cityTabC() { return cityHeroHTML() + cityBuildersHTML() + cityPlanHTML() + cityAdminHTML() + cityBuildingsHTML(); }
function advice(r) {
  const id = { food: 'farm', wood: 'mill', stone: 'quarry', gold: 'mint' }[r];
  return `Raise the ${BUILDINGS[id].name}${G.b[id] >= SPEC_LV && !G.city.spec[id] ? ', choose its specialization' : ''}, or buy it at an exchange.`;
}
function nextMs(id) { const L = G.b[id]; const m = BCAT[id].ms.find(x => x[0] > L); const s = L < SPEC_LV ? [SPEC_LV, 'Specialization'] : null; return [m, s].filter(Boolean).sort((a, b) => a[0] - b[0])[0]; }
function bCard(id) {
  const L = G.b[id], b = BUILDINGS[id], c = bCost(id, L), capped = id !== 'keep' && L >= G.b.keep, max = L >= MAX_LV, busy = isBuilding(id), kb = id === 'keep' && keepBlocker();
  const can = !!freeBuilder() && !busy && !capped && !max && !kb && afford(c), sp = (BCAT[id].spec || []).find(x => x.id === G.city.spec[id]), nm = nextMs(id), E = effectsOf(id, L)[0], planned = G.city.plan.find(p => p.id === id);
  const specReady = L >= SPEC_LV && !sp;
  return `<div class="card cbcard" data-ci="inspect" data-id="${id}"><div class="row">${bTile(id, L)}<div class="grow">
      <div class="row sp"><span class="h">${b.name}</span><span class="lvl">Lv ${L}</span></div>
      <div class="mute small" title="${BCAT[id].role} · Tier ${TIERS[devTier(Math.max(1, L))]}${nm ? ` · next at Lv ${nm[0]}: ${nm[1]}` : ''}">${E ? `${E.k} <b>${E.f(E.v)}</b>` : ''}${sp ? ` · <b style="color:${CLS[BCAT[id].cls].col}">${sp.name}</b>` : ''}</div></div></div>
    ${specReady ? `<div class="cspec">✦ Choose a specialization</div>` : ''}
    <div class="row sp mt">${max ? '<span class="mute">Maximum level</span>' : costHTML(c) + `<span class="time">⧗ ${fmtT(G.dev.instant ? 0 : bTime(id, L))}</span>`}
      <span class="row" style="gap:4px"><button class="btn ghost sm" data-ci="plan1" data-id="${id}" title="Add the next level to the plan" ${max ? 'disabled' : ''}>${planned ? '＋' + (planned.to - L) : '＋Plan'}</button><button class="btn sm" data-act="build" data-id="${id}" ${can ? '' : 'disabled'}>${busy ? 'Building…' : L ? 'Upgrade' : 'Build'}</button></span></div>
    ${capped && !max ? `<div class="warn">Needs Keep Lv ${L + 1} · <a class="klink" data-ci="inspect" data-id="keep">raise the Keep ›</a></div>` : ''}${kb ? `<div class="warn">Keep needs ${kb}</div>` : ''}</div>`;
}

/* ================= building inspector ================= */
function inspectBuilding(id) {
  UI.cinsp = id; const C = ensureCity(), B = BCAT[id], b = BUILDINGS[id], L = G.b[id], max = L >= MAX_LV, c = max ? {} : bCost(id, L), T = max ? 0 : bTime(id, L);
  const cur = effectsOf(id, L), nxt = effectsOf(id, L + 1), sp = (B.spec || []).find(x => x.id === C.spec[id]), A = ageOf(Math.max(1, L)), tier = devTier(Math.max(1, L)), tierN = devTier(L + 1);
  const capped = id !== 'keep' && L >= G.b.keep, kb = id === 'keep' && keepBlocker(), ttf = timeToAfford(c), pb = payback(id);
  const msNow = B.ms.filter(m => m[0] === L + 1), specNow = L + 1 === SPEC_LV;
  let h = `<div class="cinsp"><div class="cihead">${bTile(id, Math.max(1, L), true)}<div class="cititle">
      <div class="small" style="color:${CLS[B.cls].col};letter-spacing:.12em;text-transform:uppercase">${CLS[B.cls].name} infrastructure</div>
      <div class="h big" style="font-size:26px">${b.name}</div><div class="mute">${B.role}</div>
      <div class="row" style="gap:6px;margin-top:6px"><span class="lvl">Level ${L}</span><span class="tchip on">Tier ${TIERS[tier]} · ${B.look[tier]}</span>${sp ? `<span class="tchip on" style="border-color:#f2c14e">${sp.name}</span>` : ''}</div>
      <div class="small mt">${B.purpose}</div></div></div>`;
  if (!max) {
    h += `<div class="cisec"><div class="h">Level ${L + 1}: what the upgrade does</div>`;
    nxt.forEach((e, i) => { const a = cur[i] ? cur[i].v : 0, v = e.v, p = pctUp(a, v), w = v > 0 ? clamp(a / v * 100, 0, 100) : 0;
      h += `<div class="cicmp"><div class="row sp small"><span>${e.k}</span><span><span class="dim">${cur[i] ? e.f(a) : '—'}</span> → <b style="color:#8fd6a4">${e.f(v)}</b> ${a > 0 ? `<span class="pos">+${p.toFixed(1)}%</span>` : ''}</span></div>
        <div class="cibar"><i style="width:${w}%"></i><b style="width:${100 - w}%"></b></div></div>`;
      if (e.prod) { const g = v - a; h += `<div class="row sp small dim"><span>Extra ${RES_NAME[e.prod].toLowerCase()}</span><span>+${fmt(g)} per hour · +${fmt(g * 24)} per day</span></div>`; }
    });
    if (pb) h += `<div class="row sp small"><span>Pays for itself in</span><b>${pb < 1 ? Math.max(1, Math.round(pb * 60)) + ' minutes' : pb < 48 ? pb.toFixed(1) + ' hours' : fmtDays(pb / 24)}</b></div>`;
    const extras = [];
    for (const m of msNow) extras.push(`✦ Unlocks <b>${m[1]}</b>: ${modTxt(m[3])}`);
    if (specNow) extras.push('✦ Opens the choice of specialization');
    if (tierN > tier) extras.push(`✦ New architecture: <b>${B.look[tierN]}</b>`);
    if (id === 'keep') { const na = AGES.find(a => a.from === L + 1); if (na) extras.push(`✦ Enters <b>${na.name}</b>: ${na.opens[0]}`); if (L + 1 === 30 || L + 1 === 60) extras.push('✦ A new builder joins'); extras.push('✦ +3 Realm Points and 5 Ember Sigils'); if (TIER_UNLOCK.includes(L + 1)) extras.push(`✦ Tier ${TIER_UNLOCK.indexOf(L + 1) + 1} troops`); }
    if (extras.length) h += `<div class="ciextra">${extras.map(x => `<div>${x}</div>`).join('')}</div>`;
    const nm = nextMs(id); if (nm && nm[0] > L + 1) h += `<div class="dim small mt">Next milestone: <b>${nm[1]}</b> at level ${nm[0]} (${nm[0] - L} levels away)</div>`;
    h += `<div class="row sp mt"><div><div class="dim small">Cost</div>${costHTML(c)}${ttf > 1 ? `<div class="small" style="color:#ffb36a">Affordable in ${fmtT(ttf)}</div>` : ''}</div><div style="text-align:right"><div class="dim small">Construction time</div><b>${fmtT(G.dev.instant ? 0 : T)}</b></div></div>
      ${capped ? '<div class="warn">The Ember Keep must be higher first (it caps every building).</div>' : ''}${kb ? `<div class="warn">To advance, the Keep needs ${kb}. ${AGES.find(a => a.from === L + 1) ? 'This is the gate into the next Age.' : 'The Keep may not run far ahead of its War Hall and Walls.'}</div>` : ''}
      <div class="row mt" style="gap:6px;flex-wrap:wrap"><button class="btn" data-act="build" data-id="${id}" ${!!freeBuilder() && !isBuilding(id) && !capped && !kb && afford(c) ? '' : 'disabled'}>Upgrade to Level ${L + 1}</button>
      <button class="btn ghost" data-ci="plan1" data-id="${id}">＋ Plan Lv ${L + 1}</button>${nm ? `<button class="btn ghost" data-ci="planto" data-id="${id}" data-v="${nm[0]}">Plan to ${nm[0]} (${nm[1]})</button>` : ''}<button class="btn ghost" data-ci="planto" data-id="${id}" data-v="${Math.min(MAX_LV, L + 10)}">Plan +10</button></div></div>`;
  }
  // dependencies
  const uses = Object.keys(b.base), makes = PROD_OF[id];
  h += `<div class="cisec"><div class="h">Place in the economy</div><div class="small">${makes ? `Makes <b>${RES_NAME[makes]}</b>. ` : ''}Built with ${uses.map(r => ic(r) + ' ' + RES_NAME[r]).join(', ')}.</div>
    <div class="small mt">Supports: ${B.supports.join(' · ')}</div>
    ${id !== 'keep' ? `<div class="small dim">Capped by the Ember Keep (Lv ${G.b.keep}).</div>` : ''}
    ${AGES.filter(a => a.gate.some(g => g[0] === id)).map(a => { const lv = a.gate.find(g => g[0] === id)[1]; return `<div class="small ${L >= lv ? 'dim' : ''}">${L >= lv ? '✓' : '○'} Needed at level ${lv} to enter ${a.name}</div>`; }).join('')}</div>`;
  if (makes) h += `<div class="cisec"><div class="h">What shapes its output</div><table class="citab">${prodBreakdown(makes).map(([k, v, abs]) => `<tr><td>${k}</td><td class="${abs ? '' : v > 0 ? 'pos' : v < 0 ? 'neg' : 'dim'}">${abs ? perH(v * 3600) : (v >= 0 ? '+' : '') + Math.round(v * 100) + '%'}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${perH(prodRate(makes) * 3600)}</b></td></tr></table></div>`;
  // milestones
  h += `<div class="cisec"><div class="h">Milestones</div>${[...B.ms.map(m => ({ lv: m[0], n: m[1], t: m[2], e: modTxt(m[3]) })), { lv: SPEC_LV, n: 'Specialization', t: 'Choose what this building becomes.', e: '' }].sort((a, b) => a.lv - b.lv).map(m => `<div class="cims ${L >= m.lv ? 'on' : ''}"><span class="lv">${m.lv}</span><span class="grow"><b>${m.n}</b> <span class="dim small">${m.t}</span>${m.e ? `<div class="small" style="color:#8fd6a4">${m.e}</div>` : ''}</span>${L >= m.lv ? '✓' : ''}</div>`).join('')}
    <div class="dim small mt">Architecture: ${B.look.map((l, i) => `<span style="${i === tier ? 'color:var(--gold2)' : ''}">${TIERS[i]} ${l}</span>`).join(' → ')}</div></div>`;
  // specialization
  if (B.spec) {
    h += `<div class="cisec"><div class="h">Specialization ${L < SPEC_LV ? `<span class="dim small">· opens at level ${SPEC_LV}</span>` : sp ? `<span class="dim small">· retooling costs ${costStr(specCost(id))}, once a day</span>` : ''}</div><div class="cispecs">`;
    for (const s of B.spec) h += `<div class="cisp ${sp && sp.id === s.id ? 'on' : ''}"><div class="h" style="font-size:14px">${s.name}</div><div class="dim small">${s.desc}</div><div class="small" style="color:#8fd6a4;margin:4px 0">${modTxt(s.mods)}</div><div class="small" style="color:#ff9a8a">${s.cons}</div><div class="small dim">Leans: ${IDENTITY[s.tag].name}</div>
      <button class="btn sm mt" data-ci="spec" data-id="${id}" data-v="${s.id}" ${L < SPEC_LV || (sp && sp.id === s.id) ? 'disabled' : ''}>${sp && sp.id === s.id ? 'Chosen' : sp ? 'Retool' : 'Choose'}</button></div>`;
    h += `</div></div>`;
  }
  h += `</div>`;
  openModal(h); $('#modalCard').classList.add('wide'); fillSnaps($('#modalCard'));
}

/* ================= roadmap: the Ages ================= */
function roadmap() {
  const L = G.b.keep; let cum = 0;
  let h = `<div class="h big" style="font-size:24px">The road to the Age of Legacy</div><div class="dim small">Each Age opens new systems. Setting an Age as your objective queues the Keep levels and every gate building it needs; builders work on it even while you're away.</div><div class="croad">`;
  for (const a of AGES) {
    const here = L >= a.from && L <= a.to, done = L > a.to;
    h += `<div class="cage ${here ? 'here' : done ? 'done' : ''}" style="--ac:${a.col}"><div class="row sp"><span class="h">${a.name}</span><span class="dim small">City ${a.from}–${a.to}</span></div>
      <div class="dim small"><i>${a.motto}</i></div>
      ${a.gate.length ? `<div class="cgate">${a.gate.map(([id, lv]) => `<span class="${G.b[id] >= lv ? 'ok' : ''}">${G.b[id] >= lv ? '✓' : '○'} ${BUILDINGS[id].name} ${lv}</span>`).join('')}</div>` : ''}
      <ul class="small">${a.opens.map(o => `<li>${o}</li>`).join('')}</ul>
      ${!done && !here ? `<button class="btn ghost sm" data-ci="objective" data-v="${a.from}">Make this my objective</button>` : here && a.to < 100 ? `<button class="btn ghost sm" data-ci="objective" data-v="${a.to + 1}">Plan through this Age</button>` : ''}</div>`;
  }
  h += `</div><div class="row mt" style="gap:6px"><span class="small">Reach City Level</span><input type="number" min="${L + 1}" max="100" value="${Math.min(100, L + 5)}" id="ciObj" style="width:70px"><button class="btn sm" data-ci="objective" data-v="input">Plan it</button></div>`;
  openModal(h); $('#modalCard').classList.add('wide');
}

/* ================= treasury: economic intelligence ================= */
function treasury() {
  const C = ensureCity(), fc = planForecast(), day = 86400;
  const draw = {}; for (const s of fc) if (s.start < day) { const c = bCost(s.id, s.L); for (const r in c) draw[r] = (draw[r] || 0) + c[r]; }
  let h = `<div class="h big" style="font-size:24px">The Treasury of ${CN()}</div><div class="dim small">Production now, what the next day of planned construction will draw, and what limits growth.</div><table class="citab wide"><tr><th></th><th>Per hour</th><th>Per day</th><th>Stock</th><th>Plan, next 24h</th><th>Balance in 24h</th><th>Trend</th></tr>`;
  for (const r of RES) { const p = prodRate(r), bal = G.res[r] + p * day - (draw[r] || 0), hist = C.hist.map(x => x.p[RES.indexOf(r)]);
    h += `<tr><td>${ic(r)} ${RES_NAME[r]}</td><td>${fmt(p * 3600)}</td><td>${fmt(p * day)}</td><td>${fmt(G.res[r])}</td><td>${draw[r] ? '−' + fmt(draw[r]) : '—'}</td><td class="${bal < 0 ? 'neg' : ''}">${fmt(bal)}</td><td>${cspark(hist)}</td></tr>`; }
  h += `</table>`;
  const bn = bottleneck(); h += `<div class="cisec">${bn ? `<b>Bottleneck: ${RES_NAME[bn.r]}</b>. The next planned works wait about ${fmtT(bn.t)} for it. ${advice(bn.r)}` : 'No bottleneck: your income covers the planned works.'}</div>`;
  h += `<div class="cisec"><div class="h">Best returns</div><table class="citab"><tr><th>Producer</th><th>Next level</th><th>Extra per hour</th><th>Pays back in</th></tr>${['farm', 'mill', 'quarry', 'mint'].map(id => ({ id, pb: payback(id), g: prodAt(id, G.b[id] + 1) - prodAt(id, G.b[id]) })).sort((a, b) => (a.pb || 1e9) - (b.pb || 1e9)).map(x => `<tr><td>${BUILDINGS[x.id].name}</td><td>${G.b[x.id] + 1}</td><td>+${fmt(x.g * 3600)}</td><td>${x.pb ? (x.pb < 48 ? x.pb.toFixed(1) + ' h' : fmtDays(x.pb / 24)) : '—'}</td></tr>`).join('')}</table><div class="dim small mt">Payback compares the upgrade's cost with the value of its extra output (stone ×1.6, gold ×5 the value of grain).</div></div>`;
  if (G.world) { const ex = G.world.mk.map((m, i) => ({ m, i })).filter(x => !marketClosed(x.m)); if (ex.length) h += `<div class="cisec"><div class="h">Regional prices</div><table class="citab"><tr><th>Exchange</th>${MRES.map(r => `<th>${RES_NAME[r]}</th>`).join('')}</tr>${ex.map(({ m, i }) => `<tr><td>${m.name}</td>${MRES.map(r => `<td>${fmt(unitPrice(m, r, true) * 1000)}</td>`).join('')}</tr>`).join('')}</table><div class="dim small">Gold per 1,000 bought. The Markets tab in Realms trades.</div></div>`; }
  openModal(h); $('#modalCard').classList.add('wide');
}
function cspark(v) { if (v.length < 2) return '<span class="dim">—</span>'; const mx = Math.max(...v), mn = Math.min(...v), w = 90, hh = 22; const pts = v.map((x, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(hh - (mx > mn ? (x - mn) / (mx - mn) : .5) * hh).toFixed(1)}`).join(' '); return `<svg width="${w}" height="${hh}" class="wspark"><polyline points="${pts}" fill="none" stroke="#8fd6a4" stroke-width="1.5"/></svg>`; }

/* ================= actions ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-ci]'); if (!el || el.disabled || !G || !G.city) return;
  if ((el.classList.contains('cbcard') || el.classList.contains('cq')) && e.target.closest('button,input,select')) return;   // a button inside a card
  if (el.tagName === 'INPUT' && el.type === 'checkbox') { if (el.dataset.ci === 'keeplock') { G.city.admin.keepLock = el.checked; cityLog(el.checked ? 'Keep locked: builders will never raise it on their own' : 'Keep unlocked for the administrator', '#9ac8ff'); renderPanel(true); } else G.city.admin.keepFirst = el.checked; return; }
  const C = G.city, a = el.dataset.ci, id = el.dataset.id, v = el.dataset.v, i = +el.dataset.i; let err = null, reopen = false;
  switch (a) {
    case 'inspect': inspectBuilding(id); return;
    case 'roadmap': roadmap(); return;
    case 'treasury': treasury(); return;
    case 'plan1': err = planAdd(id, (C.plan.find(p => p.id === id) || { to: G.b[id] }).to + 1); reopen = UI.cinsp === id && !$('#modal').classList.contains('hidden'); if (!err) notify(`Planned: ${BUILDINGS[id].name} → Lv ${C.plan.find(p => p.id === id).to}`, 'good'); break;
    case 'planto': err = planAdd(id, +v); reopen = true; if (!err) notify(`Planned: ${BUILDINGS[id].name} → Lv ${v}`, 'good'); break;
    case 'up': if (i > 0) [C.plan[i - 1], C.plan[i]] = [C.plan[i], C.plan[i - 1]]; break;
    case 'down': if (i < C.plan.length - 1) [C.plan[i + 1], C.plan[i]] = [C.plan[i], C.plan[i + 1]]; break;
    case 'del': C.plan.splice(i, 1); break;
    case 'clear': C.plan.length = 0; break;
    case 'pause': C.paused = !C.paused; break;
    case 'admin': C.admin.on = !C.admin.on; cityLog(C.admin.on ? `Administrator appointed (${POLICIES[C.admin.policy].name})` : 'Administrator dismissed', '#9ac8ff'); break;
    case 'policy': C.admin.policy = v; break;
    case 'reserve': C.admin.reserve = +v; break;
    case 'nextage': { const L = G.b.keep, n = AGES.find(x => x.from > L); if (n) { planAdd('keep', n.from); notify(`Planned: the Keep to ${n.from} and every gate of ${n.name}`, 'good'); } break; }
    case 'objective': { const to = v === 'input' ? clamp(+($('#ciObj') || {}).value || 0, G.b.keep + 1, 100) : +v; planAdd('keep', to); notify(`Objective set: City Level ${to}. ${planSteps('keep', to).length} construction steps planned.`, 'good'); closeModal(); break; }
    case 'spec': err = chooseSpec(id, v); reopen = true; break;
  }
  if (err) notify(err, 'bad');
  if (!G.city.paused) cityTick(2);
  renderPanel(true); if (reopen && !err) inspectBuilding(id);
});
// the Upgrade button inside the inspector refreshes it
document.addEventListener('click', e => { const b = e.target.closest('#modalCard [data-act="build"]'); if (b && UI.cinsp) setTimeout(() => { if (!$('#modal').classList.contains('hidden')) inspectBuilding(UI.cinsp); }, 30); }, true);

TABS.city = cityTabC;
const _renderPanelC = renderPanel;
renderPanel = function (force) { const r = _renderPanelC(force); if (UI.tab === 'city') fillSnaps($('#tabBody') || document); return r; };
