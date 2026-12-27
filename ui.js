'use strict';
/* =====================================================================
   EMBERVEIL — interface, dev console, input, boot
   ===================================================================== */
const $ = s => document.querySelector(s);
const UI = { tab: 'city', sel: null, march: null, trainAmt: { spear: 100, archer: 100, rider: 100, siege: 50 }, hold: false, reportIdx: 0 };

const ICON = {
  food: `<svg viewBox="0 0 24 24"><defs><linearGradient id="gF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset="1" stop-color="#d7962a"/></linearGradient></defs><path d="M12 22V6" stroke="#c48a2a" stroke-width="1.6"/><g fill="url(#gF)" stroke="#7a4f12" stroke-width=".5"><ellipse cx="9.2" cy="9.5" rx="2" ry="3.3" transform="rotate(-28 9.2 9.5)"/><ellipse cx="14.8" cy="9.5" rx="2" ry="3.3" transform="rotate(28 14.8 9.5)"/><ellipse cx="9.2" cy="14.5" rx="2" ry="3.3" transform="rotate(-28 9.2 14.5)"/><ellipse cx="14.8" cy="14.5" rx="2" ry="3.3" transform="rotate(28 14.8 14.5)"/><ellipse cx="12" cy="5" rx="1.9" ry="3.2"/></g></svg>`,
  wood: `<svg viewBox="0 0 24 24"><defs><linearGradient id="gW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0925a"/><stop offset="1" stop-color="#6a3c1b"/></linearGradient></defs><rect x="2.5" y="8" width="16" height="9" rx="2" fill="url(#gW)"/><path d="M5 11h9M6 14h7" stroke="#55300f" stroke-width=".8"/><ellipse cx="18.5" cy="12.5" rx="3.2" ry="4.6" fill="#ecc690" stroke="#6a3c1b"/><ellipse cx="18.5" cy="12.5" rx="1.5" ry="2.3" fill="none" stroke="#a8713d"/></svg>`,
  stone: `<svg viewBox="0 0 24 24"><defs><linearGradient id="gS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef0f4"/><stop offset="1" stop-color="#76808e"/></linearGradient></defs><path d="M3.5 17l3-8.5 6.5-3.5 6.5 4.5 1 7-6.5 3.5z" fill="url(#gS)" stroke="#474e58" stroke-width=".7"/><path d="M6.5 8.5l6 3.5 7.5-2.5M12.5 12l1.5 8.5" stroke="#59616c" stroke-width=".7" fill="none"/></svg>`,
  gold: `<svg viewBox="0 0 24 24"><defs><radialGradient id="gG" cx=".35" cy=".3"><stop offset="0" stop-color="#fff8d2"/><stop offset=".6" stop-color="#f2c14e"/><stop offset="1" stop-color="#a06510"/></radialGradient></defs><circle cx="12" cy="12" r="8.6" fill="url(#gG)" stroke="#83510b"/><circle cx="12" cy="12" r="5.8" fill="none" stroke="#b47a18"/><path d="M12 8.4l1.1 2.4 2.5.2-1.9 1.7.6 2.5-2.3-1.4-2.3 1.4.6-2.5-1.9-1.7 2.5-.2z" fill="#a06510"/></svg>`,
};
const ic = (r, big) => `<i class="ic${big ? ' big' : ''}">${ICON[r]}</i>`;
const GLYPHS = {
  flame: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-5 3-6.5 0 2.2 1 3.5 2.5 3.5C11 8 10 5 12 2z"/>',
  bolt: '<path d="M13.5 1L4 13.5h6.5L9 23l10-13.5h-6.5z"/>',
  leaf: '<path fill-rule="evenodd" d="M4 20C4 10 10 3.5 21 3c0 11-6.5 17-17 17zm2.2-2.3C9 13.5 12 10 17 7c-5 1.5-8.6 5.5-10.8 10.7z"/>',
  hammer: '<path d="M2 8l6-5 3.5 3.5-1.2 1.2L20 17.5 17.5 20 7.8 10.3 6.5 11.5z"/>',
};
function sigil(id, size = 46) {
  const d = cmdDef(id);
  return `<svg class="sg" width="${size}" height="${size}" viewBox="0 0 48 48"><defs><linearGradient id="sg_${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${d.light}"/><stop offset="1" stop-color="${d.color}"/></linearGradient><radialGradient id="sb_${id}" cx=".5" cy=".3"><stop offset="0" stop-color="${d.color}" stop-opacity=".35"/><stop offset="1" stop-color="#0d1220" stop-opacity="1"/></radialGradient></defs><path d="M24 3l18 8v12c0 11-8 19-18 22C14 42 6 34 6 23V11z" fill="url(#sb_${id})" stroke="url(#sg_${id})" stroke-width="2"/><g transform="translate(12 11)" fill="url(#sg_${id})">${GLYPHS[d.glyph]}</g></svg>`;
}
function costHTML(c) { return `<div class="cost">${Object.entries(c).map(([k, v]) => `<span class="${G.res[k] >= v ? '' : 'no'}">${ic(k)} ${fmt(v)}</span>`).join('')}</div>`; }
const prog = (q, cls = '') => `<div class="prog ${cls}"><i style="width:${q.end <= q.start ? 100 : clamp((G.t - q.start) / (q.end - q.start) * 100, 0, 100)}%"></i></div>`;

/* ---------- toasts ---------- */
function notify(msg, kind = 'info') {
  const box = $('#toasts'); if (!box) return;
  // toasts are plain text: any markup that slips in (an icon, a <b>) is dropped rather than shown as code
  const txt = String(msg).replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s{2,}/g, ' ').trim();
  // the same message again while it is still showing: one toast with a count, and its timer restarts
  const same = [...box.children].find(x => x.dataset.txt === txt && !x.classList.contains('out'));
  if (same) { const n = (+same.dataset.n || 1) + 1; same.dataset.n = n; same.textContent = `${txt} ×${n}`; clearTimeout(same._t); same._t = setTimeout(() => { same.classList.add('out'); setTimeout(() => same.remove(), 500); }, 4200); return; }
  const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = txt; d.dataset.txt = txt; box.appendChild(d);
  while (box.children.length > 4) box.firstChild.remove();
  d._t = setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); }, kind === 'season' ? 5200 : 4200);
}

/* ---------- top bar ---------- */
// hide the least important chips, one at a time, until nothing in the bar overlaps
function fitTopbar() {
  const bar = $('#topbar'); if (!bar || document.body.classList.contains('mobile')) return;
  const order = ['#weatherChip', '#seasonChip', '#powerChip', '#topbar .brand'].map(s => document.querySelector(s)).filter(Boolean);
  order.forEach(e => e.classList.remove('fitoff'));
  const over = () => bar.scrollWidth > bar.clientWidth + 1 || [...bar.children].some(c => c.scrollWidth > c.clientWidth + 1);
  for (const e of order) { if (!over()) break; e.classList.add('fitoff'); }
}
UI.toast = notify;   // the toast itself, for tests (other code wraps notify)
addEventListener('resize', () => requestAnimationFrame(fitTopbar));
setInterval(fitTopbar, 2000);

/* ---------- the resource bar: every resource, with a hover card (sources, income per hour, uses, protection) ---------- */
ICON.metal = `<svg viewBox="0 0 24 24"><defs><linearGradient id="gM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f4ff"/><stop offset="1" stop-color="#5a7cae"/></linearGradient></defs><path d="M12 2.5l7.5 4.5v9L12 21.5 4.5 16V7z" fill="url(#gM)" stroke="#2c3e5e" stroke-width=".8"/><path d="M12 2.5v19M4.5 7l15 9M19.5 7l-15 9" stroke="#ffffff" stroke-opacity=".35" stroke-width=".6"/></svg>`;
ICON.esig = `<svg viewBox="0 0 24 24"><defs><radialGradient id="gE"><stop offset="0" stop-color="#fff3c4"/><stop offset=".6" stop-color="#ff9a3d"/><stop offset="1" stop-color="#a8381c"/></radialGradient></defs><circle cx="12" cy="12" r="9" fill="url(#gE)" stroke="#6b2410" stroke-width=".8"/><path d="M12 6.5c1.6 2.2 3 3.4 3 5.6a3 3 0 0 1-6 0c0-1.2.6-2 1.2-2.6.1 1 .6 1.6 1.2 1.8-.4-1.8.2-3.4.6-4.8z" fill="#fff6d8"/></svg>`;
const XRES = [
  { id: 'food', name: 'Grain', get: () => G.res.food, rate: () => prodRate('food') * 3600, src: 'Sunfields, plus gathering, camp spoils, raids, trade and events.', use: 'Training troops, healing the wounded, drills, Timberworks and Stonecut upgrades.' },
  { id: 'wood', name: 'Timber', get: () => G.res.wood, rate: () => prodRate('wood') * 3600, src: 'Timberworks, plus gathering, camp spoils, raids and trade.', use: 'Most building upgrades, troops, siege engines and ship hulls.' },
  { id: 'stone', name: 'Stone', get: () => G.res.stone, rate: () => prodRate('stone') * 3600, src: 'Stonecut, plus gathering, camp spoils, raids and trade.', use: 'Walls, the Keep, the Royal Vault, ship hulls and city decor.' },
  { id: 'gold', name: 'Gold', get: () => G.res.gold, rate: () => prodRate('gold') * 3600 + (typeof vaultInterestPerHour === 'function' ? vaultInterestPerHour() : 0), src: 'Gilded Mint, Royal Vault interest, gathering gold veins, raids and trade.', use: 'Research, elite troops, drills, gifts and treaties, ship modules.' },
  { id: 'metal', name: 'Starmetal', get: () => (G.space && G.space.metal) || 0, src: 'Mining runs in the star map, discovery bounties for charting systems, and the Starborne Campaign.', use: 'Larger starship hulls and higher-mark ship modules.' },
  { id: 'esig', name: 'Ember Sigils', get: () => (G.prog && G.prog.esig) || 0, src: 'City Levels, chapters, daily and weekly tasks, events, the Eternal Ladder and campaigns.', use: 'Recruiting commanders at the Ember Altar and buying commander sigils (stars).' },
];
function resTipHTML(id) {
  const X = XRES.find(x => x.id === id), base = RES.includes(id);
  let h = `<div class="h">${ic(id, true)} ${X.name}</div><div class="rtrow"><span>In store</span><b>${fmt(X.get())}</b></div>`;
  if (base) {
    h += `<div class="rtrow"><span>Income</span><b style="color:#8fd6a4">+${fmt(X.rate())} / hour</b></div>`;
    if (typeof prodBreakdown === 'function') { const rows = prodBreakdown(id); h += `<div class="rtsub">${rows.map(([n, v, abs]) => abs ? `<div class="rtrow"><span>${n}</span><b>${fmt(v * 3600)}/h</b></div>` : Math.abs(v) > .001 ? `<div class="rtrow"><span>${n}</span><b style="color:${v < 0 ? '#ff9a8a' : '#8fd6a4'}">${v > 0 ? '+' : ''}${Math.round(v * 100)}%</b></div>` : '').join('')}</div>`; }
    if (id === 'gold' && typeof vaultInterestPerHour === 'function' && vaultInterestPerHour() > 0) h += `<div class="rtrow"><span>Vault interest</span><b>+${fmt(vaultInterestPerHour())}/h</b></div>`;
    if (typeof protectedRes === 'function') { const p = protectedRes(id); h += `<div class="rtrow"><span>Safe from raids</span><b>${fmt(p.total)}${p.breached ? ' <span style="color:#ff7a6a">(Vault breached)</span>' : ''}</b></div>`; }
  } else h += `<div class="dim small">Not produced over time: it arrives in batches from the sources below.</div>`;
  return h + `<div class="rtsec">Comes from</div><div class="small">${X.src}</div><div class="rtsec">Used for</div><div class="small">${X.use}</div>`;
}
function initTopbar() {
  $('#resbar').innerHTML = XRES.map(x => `<div class="rchip" data-res="${x.id}">${ic(x.id, true)}<div><b id="r_${x.id}">0</b><small id="rr_${x.id}"></small></div></div>`).join('');
  let tip = $('#resTip'); if (!tip) { tip = document.createElement('div'); tip.id = 'resTip'; tip.className = 'glass hidden'; document.body.appendChild(tip); }
  let cur = null;
  const show = el => { cur = el.dataset.res; tip.innerHTML = resTipHTML(cur); const r = el.getBoundingClientRect(); tip.style.left = Math.min(innerWidth - 300, Math.max(8, r.left)) + 'px'; tip.style.top = (r.bottom + 8) + 'px'; tip.classList.remove('hidden'); };
  $('#resbar').addEventListener('mouseover', e => { const el = e.target.closest('[data-res]'); if (el && el.dataset.res !== cur) show(el); });
  $('#resbar').addEventListener('mouseleave', () => { cur = null; tip.classList.add('hidden'); });
  setInterval(() => { if (cur) tip.innerHTML = resTipHTML(cur); }, 1000);
  if (G.resLog) delete G.resLog;   // the old batch-income sampler is gone
  $('#speedChip').onclick = () => { const s = [1, 2, 5, 20]; G.speed = s[(s.indexOf(G.speed) + 1) % s.length] || 1; G.paused = false; };
  $('#devBtn').onclick = () => Con.toggle();
  // developer tools stay out of sight in ordinary play: ?dev (or ?qa) in the address, or opening the console once, shows them
  if (/[?&](dev|qa)\b/.test(location.search) || localStorage.getItem('emberveil.dev')) document.body.classList.add('dev');
}
function updateTopbar() {
  for (const x of XRES) { $('#r_' + x.id).textContent = fmt(x.get()); const e = x.rate ? x.rate() : null; $('#rr_' + x.id).textContent = e == null ? '' : `+${fmt(e)}/h`; /* only resources produced on a timer show an income */ }
  const h = hour(), isDay = h >= 6 && h < 19.5, now = new Date();
  $('#clockChip').innerHTML = `<span style="color:${isDay ? '#ffd166' : '#9fb4ff'}">${isDay ? '☀' : '☾'}</span> ${now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} · ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  $('#clockChip').title = `Local time (${Intl.DateTimeFormat().resolvedOptions().timeZone}). Daily tasks reset at midnight; weekly ones on Monday.`;
  const s = season(); $('#seasonChip').innerHTML = `<span class="dot" style="color:${SEASON_COL[s]}"></span>${SEASONS[s]}`;
  const w = WEATHER[G.weather.type]; $('#weatherChip').innerHTML = `${w.icon} ${w.name}`; $('#weatherChip').title = `March speed ×${w.march}`;
  $('#powerChip').innerHTML = `<span style="color:var(--gold)">⚜</span> ${fmt(realmPower())}`;
  if (!UI._pwT || Date.now() - UI._pwT > 3000) { UI._pwT = Date.now(); const P = realmPowerParts(), tot = P.reduce((s, x) => s + x.v, 0) || 1; $('#powerChip').title = `Realm Power ${fmt(realmPower())}\n` + P.filter(x => x.v > 0).map(x => `${x.name}: ${fmt(x.v)} (${Math.round(x.v / tot * 100)}%)`).join('\n') + '\nClick for details'; }
  $('#speedChip').textContent = G.paused ? '❚❚ Paused' : `▶ ${G.speed}×`;
}

/* ---------- panel tabs ---------- */
function cityTab() {
  const q = G.q.build;
  let h = `<div class="card hero"><div class="row"><div class="bicon" style="width:48px;height:48px;font-size:24px">♜</div><div class="grow"><div class="h big">${CN()}</div><div class="mute small">Seat of the Ember Crown · Keep Lv ${G.b.keep}</div></div><button class="btn sm" data-act="enterCity">Walk In ⟶</button></div>
  <div class="prodgrid">${RES.map(r => `<div>${ic(r)}<b>${fmt(prodRate(r) * 60)}</b><small>per min</small></div>`).join('')}</div></div>`;
  h += `<div class="sect">Construction</div>`;
  h += q ? `<div class="card"><div class="row sp"><span class="h">${BUILDINGS[q.id].name} → Lv ${G.b[q.id] + 1}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q)}${helpBtn('build')}</div>` : `<div class="card idle">The builders await your command.</div>`;
  h += `<div class="sect">Buildings</div>`;
  for (const id of BIDS) {
    if (!(typeof bldOpen !== 'function' || bldOpen(id))) continue;
    const L = G.b[id], b = BUILDINGS[id], c = bCost(id, L), capped = id !== 'keep' && L >= G.b.keep, max = L >= 25;
    const can = !q && !capped && !max && afford(c);
    h += `<div class="card"><div class="row"><div class="bicon">${b.icon}</div><div class="grow"><div class="row sp"><span class="h">${b.name}</span><span class="lvl">Lv ${L}</span></div>
      <div class="mute small">${b.desc}${b.prod ? ` <span style="color:#8fd6a4">+${fmt(prodRate(b.prod) * 60)}/min</span>` : ''}</div></div></div>
      <div class="row sp mt">${max ? '<span class="mute">Maximum level</span>' : costHTML(c) + `<span class="time">⧗ ${fmtT(G.dev.instant ? 0 : bTime(id, L))}</span>`}
      <button class="btn sm" data-act="build" data-id="${id}" ${can ? '' : 'disabled'}>${L ? 'Upgrade' : 'Build'}</button></div>
      ${capped && !max ? '<div class="warn">Requires a higher Ember Keep</div>' : ''}</div>`;
  }
  return h;
}
function maxTrain(type) { let n = batchMax(); for (const k in TROOPS[type].cost) n = Math.min(n, Math.floor(G.res[k] / TROOPS[type].cost[k])); return Math.max(0, n); }
function armyTab() {
  let h = `<div class="sect">Garrison · ${fmt(troopPower(G.troops))} power</div><div class="troopgrid">`;
  for (const t of TT) { const d = { ...TROOPS[t], ...(typeof unitStats === 'function' ? unitStats(t) : {}) }; h += `<div class="troop"><div class="mute small">${d.name}</div><b>${fmt(G.troops[t])}</b><div class="stats">⚔ ${d.atk} · ⛨ ${d.def} · ♥ ${d.hp} · ⇢ ${d.spd}</div></div>`; }
  h += `</div><div class="sect">War Hall · Lv ${G.b.barracks}</div>`;
  const q = G.q.train;
  if (q) h += `<div class="card"><div class="row sp"><span class="h">Training ${fmt(q.n)} ${TROOPS[q.type].name}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q)}${helpBtn('train')}</div>`;
  for (const t of TT) {
    const d = TROOPS[t], mx = maxTrain(t), v = Math.min(UI.trainAmt[t], mx);
    const c = {}; for (const k in d.cost) c[k] = d.cost[k] * v;
    h += `<div class="card"><div class="row sp"><span class="h">${d.name}</span><span class="mute small">${d.desc}</span></div>
      <input type="range" min="0" max="${mx}" value="${v}" data-train="${t}">
      <div class="row sp"><span id="tc_${t}">${costHTML(c)}</span><span class="time" id="tt_${t}">${fmt(v)} · ⧗ ${fmtT(G.dev.instant ? 0 : trainTime(t, v))}</span>
      <button class="btn sm" data-act="train" data-id="${t}" ${q || !v ? 'disabled' : ''}>Train</button></div></div>`;
  }
  const mine = G.marches.filter(m => m.owner === 'you');
  h += `<div class="sect">Field Armies · ${mine.length} / ${marchSlots()}${nextMarchSlotAt() ? ` <span class="dim small" style="text-transform:none;letter-spacing:0">· march slot ${marchSlots() + 1} at City Level ${nextMarchSlotAt()}</span>` : ''}</div>`;
  if (!mine.length) h += `<div class="card idle">No armies in the field.</div>`;
  for (const m of mine) {
    const tg = findTarget(m.tKind, m.tId), tn = tg ? (tg.kind === 'camp' ? `Camp Lv ${tg.lvl}` : tg.kind === 'node' ? nodeName(tg) : tg.name) : 'Unknown';
    const ph = { out: m.kind === 'gather' ? 'Marching to gather' : 'Marching to attack', gather: 'Gathering', back: 'Returning home' }[m.phase];
    h += `<div class="card"><div class="row sp"><span class="h">${m.cmd ? cmdDef(m.cmd).name : 'Unled host'}</span><span class="time">⧗ ${fmtT(marchETA(m))}</span></div>
      <div class="mute small">${ph} · ${tn} · ${fmt(sum(m.troops))} troops</div>
      <div class="row sp mt"><button class="btn ghost sm" data-act="focusMarch" data-id="${m.id}">Locate</button>${m.phase !== 'back' ? `<button class="btn ghost sm" data-act="recall" data-id="${m.id}">Recall</button>` : ''}</div></div>`;
  }
  return h;
}
function cmdTab() {
  let h = `<div class="sect">Heroes of the Crown</div>`;
  for (const d of COMMANDERS) {
    const c = cmdState(d.id), need = xpNeed(c.level);
    h += `<div class="card cmdcard">${sigil(d.id, 58)}<div class="grow"><div class="row sp"><span class="h">${d.name}</span><span class="lvl">Lv ${c.level}</span></div>
      <div class="mute small" style="color:${d.color}">${d.title}</div>
      <div class="small mt">${d.bonus}</div>
      <div class="prog xp"><i style="width:${c.level >= 60 ? 100 : c.xp / need * 100}%"></i></div>
      <div class="row sp"><span class="tag ${c.busy ? 'busy' : 'idle'}">${c.busy ? 'In the field' : 'Ready'}</span><span class="dim small">${c.level >= 60 ? 'MAX' : `${fmt(c.xp)} / ${fmt(need)} xp`}</span></div>
      <div class="lore">“${d.lore}”</div></div></div>`;
  }
  return h;
}
function researchTab() {
  if (G.b.academy < 1) return `<div class="card idle" style="margin-top:10px">Raise the Starglass Academy to unlock research.</div>`;
  const q = G.q.research;
  let h = `<div class="sect">Starglass Academy · Lv ${G.b.academy}</div>`;
  h += q ? `<div class="card"><div class="row sp"><span class="h">${TECH[q.id].name} → Lv ${tech(q.id) + 1}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q, 'xp')}${helpBtn('research')}</div>` : `<div class="card idle">The scholars are idle.</div>`;
  for (const id in TECH) {
    const d = TECH[id], L = tech(id), mx = L >= d.max, c = tCost(id, L);
    h += `<div class="card"><div class="row sp"><span class="h">${d.name}</span><span class="lvl">${L} / ${d.max}</span></div><div class="mute small">${d.desc}</div>
      <div class="row sp mt">${mx ? '<span class="mute">Mastered</span>' : costHTML(c) + `<span class="time">⧗ ${fmtT(G.dev.instant ? 0 : tTime(id, L))}</span>`}
      ${mx ? '' : `<button class="btn sm" data-act="research" data-id="${id}" ${q || !afford(c) ? 'disabled' : ''}>Study</button>`}</div></div>`;
  }
  return h;
}
function reportsTab() {
  if (!G.reports.length) return `<div class="card idle" style="margin-top:10px">No battles recorded yet. Strike a Marauder camp to begin your chronicle.</div>`;
  return `<div class="sect">Battle Chronicle</div>` + G.reports.map(r => `<div class="card rep" data-act="report" data-id="${r.id}"><div class="badge ${r.win ? 'win' : 'loss'}">${r.win ? 'V' : 'D'}</div>
    <div class="grow"><div class="h">${r.title}</div><div class="mute small">${r.youAtk ? 'Assault' : 'Defense'} · ${fmtWhen(r.at || wallAt(r.t))} · ${plural(roundsOf(r), 'round')}</div></div><span class="dim">›</span></div>`).join('');
}
function dipBtn(k, act, label, score, need, cls = 'ghost') {
  const ok = score == null || score >= need;
  const conf = UI.confirm && UI.confirm.key === act + ':' + k.id && performance.now() < UI.confirm.until;
  return `<button class="btn sm ${ok ? cls : 'ghost'}" data-act="dip" data-a="${act}" data-id="${k.id}" ${ok ? '' : 'disabled'} title="${score == null ? '' : `Accord ${score} / needs ${need}`}">${conf ? 'Confirm?' : label}${score == null ? '' : ` <span class="sc ${ok ? 'y' : 'n'}">${score}/${need}</span>`}</button>`;
}
function realmsTab() {
  const al = allies(), tp = tradePartners(), hc = G.honor >= 20 ? 'var(--green)' : G.honor <= -10 ? 'var(--red)' : 'var(--ink)';
  let h = `<div class="card hero"><div class="row"><div class="bicon" style="width:48px;height:48px;font-size:22px;color:#72e3a6;border-color:rgba(114,227,166,.4)">✦</div>
    <div class="grow"><div class="row sp"><span class="h big">${G.alliance ? G.alliance.name : 'No Alliance'}</span>${G.alliance ? '<button class="btn ghost sm" data-act="renameAlliance" title="Rename">✎</button>' : ''}</div>
    <div class="mute small">${al.length ? `${al.length} sworn realm${al.length > 1 ? 's' : ''} · founded ${fmtWhen(wallAt(G.alliance.founded))}` : 'Swear a pact, then an alliance, to found your coalition.'}</div></div></div>
    <div class="kv"><div><small>Honor</small><b style="color:${hc}">${Math.round(G.honor)} · ${honorTitle(G.honor)}</b></div><div><small>Trade</small><b>${tp} route${tp === 1 ? '' : 's'} · +${tp * 6}%</b></div><div><small>Allies</small><b>${al.length}</b></div></div>
    ${al.length ? `<div class="mute small">Perks: shared sight · 25% of allied garrisons defend ${CN()} · Alliance Help on queues · Call to Arms on marches</div>` : ''}</div>`;
  h += `<div class="sect">The Web of Crowns</div><canvas id="politics" width="704" height="330"></canvas>
    <div class="legend">${Object.values(STANCE).map(s => `<span><i style="background:${s.col}"></i>${s.name}</span>`).join('')}</div>`;
  if (G.envoys.length) {
    h += `<div class="sect">Envoys Awaiting · ${G.envoys.length}</div>`;
    for (const e of G.envoys) {
      const k = kingdomById(e.from);
      const fresh = !(UI.seenEnv ||= new Set()).has(e.id); UI.seenEnv.add(e.id);
      h += `<div class="card envoy${fresh ? ' fresh' : ''}" style="border-color:${k.color}66;box-shadow:0 0 24px ${k.color}22"><div class="row sp"><span class="h" style="color:${k.color}">✉ ${k.name}</span><span class="time">⧗ ${fmtT(e.at - G.t)}</span></div>
        <div class="small mt">${envoyText(e)}</div><div class="row end mt"><button class="btn ghost sm" data-act="envoy" data-id="${e.id}" data-v="0">Decline</button><button class="btn grn sm" data-act="envoy" data-id="${e.id}" data-v="1">Accept</button></div></div>`;
    }
  }
  h += `<div class="sect">Realms of the Reach</div>`;
  for (const k of ais()) {
    const S = STANCE[k.stance], T = TRAITS[k.trait], rel = Math.round(k.rel), pt = Math.round(powerTerm(k));
    const bar = rel >= 0 ? `left:50%;width:${rel / 2}%;background:linear-gradient(90deg,#2a925f,#72e3a6)` : `left:${50 + rel / 2}%;width:${-rel / 2}%;background:linear-gradient(90deg,#ff6b5e,#b72f36)`;
    let b = `<button class="btn ghost sm" data-act="gift" data-id="${k.id}">❖ Gift</button>`;
    if (!k.trade && k.stance !== 'war') b += dipBtn(k, 'trade', '⇄ Trade', dipScore(k, 'trade'), DIP_NEED.trade, 'grn');
    if (k.stance === 'neutral') b += dipBtn(k, 'pact', '⛨ Pact', dipScore(k, 'pact'), DIP_NEED.pact, 'grn');
    if (k.stance === 'pact') b += dipBtn(k, 'alliance', '✦ Alliance', dipScore(k, 'alliance'), DIP_NEED.alliance, 'grn') + dipBtn(k, 'breakPact', 'Break Pact');
    if (k.stance === 'alliance') b += dipBtn(k, 'leave', 'Release');
    if (k.stance === 'war') { const free = dipScore(k, 'peace') >= DIP_NEED.peace; b += `<button class="btn sm grn" data-act="dip" data-a="peace" data-id="${k.id}">☮ Peace${free ? '' : ` · ${fmt(reparations(k))} Gold`}</button>`; }
    if (k.stance === 'neutral' || k.stance === 'war') b += dipBtn(k, 'tribute', '⚖ Demand Tribute', dipScore(k, 'tribute'), tributeNeed(k));
    if (k.stance !== 'war') b += dipBtn(k, 'war', '⚔ War', null, 0, 'red');
    b += `<button class="btn ghost sm" data-act="locate" data-id="${k.id}">⌖</button>`;
    h += `<div class="card realm" style="border-left:3px solid ${k.color}">
      <div class="row sp"><span class="h" style="color:${k.color}">${k.name}</span><span class="stance" style="color:${S.col};border-color:${S.col}55">${S.icon} ${S.name}</span></div>
      <div class="mute small">${k.warlord}${typeof facOf === 'function' && facOf(k) ? ` · ${FAC_NAME[facOf(k)]}` : ''}${nationOfCity(k) ? ` · ${nationOfCity(k).icon} ${nationOfCity(k).name}` : ''} · <span class="trait" title="${T.desc}">${T.name}</span>${k.trade ? ' · <span style="color:#ffd166">⇄ trading</span>' : ''}</div>
      <div class="relbar"><i style="${bar}"></i><span class="mid"></span></div>
      <div class="row sp small"><span class="mute">Relations <b style="color:${rel >= 0 ? 'var(--green)' : 'var(--red)'}">${rel > 0 ? '+' : ''}${rel}</b></span><span class="mute">Power ${fmt(kingdomPower(k))} · balance <b style="color:${pt >= 0 ? 'var(--green)' : 'var(--red)'}">${pt > 0 ? '+' : ''}${pt}</b></span></div>
      <div class="dipbtns">${b}</div></div>`;
  }
  if (G.annals.length) h += `<div class="sect">World Annals</div><div class="card annals">${G.annals.slice(0, 8).map(a => `<div><span class="dim">${fmtWhen(a.at || wallAt(a.t))}</span> <span style="color:${a.col}">${a.msg}</span></div>`).join('')}</div>`;
  return h;
}
function drawPolitics() {
  const cv = $('#politics'); if (!cv) return;
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, list = ais(), cx = W / 2, cy = H / 2 + 6, R0 = Math.min(W * .4, H * .38);
  x.clearRect(0, 0, W, H);
  const pos = { you: [cx, cy] };
  list.forEach((k, i) => { const a = -Math.PI / 2 + i / list.length * TAU + Math.PI / list.length; pos[k.id] = [cx + Math.cos(a) * R0 * 1.55, cy + Math.sin(a) * R0]; });
  const link = (a, b, st, w) => {
    const [x1, y1] = pos[a], [x2, y2] = pos[b], c = STANCE[st].col;
    x.save(); x.strokeStyle = c; x.globalAlpha = st === 'neutral' ? .22 : .85; x.lineWidth = w;
    if (st === 'war') x.setLineDash([10, 8]); if (st !== 'neutral') { x.shadowColor = c; x.shadowBlur = 14; }
    x.beginPath(); x.moveTo(x1, y1); x.quadraticCurveTo((x1 + x2) / 2 + (cy - (y1 + y2) / 2) * .15, (y1 + y2) / 2 + ((x1 + x2) / 2 - cx) * .15, x2, y2); x.stroke(); x.restore();
  };
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const st = aiStance(list[i].id, list[j].id); if (list.length <= 8 || st !== 'neutral') link(list[i].id, list[j].id, st, list.length > 8 ? 1.2 : 2); }
  for (const k of list) link('you', k.id, k.stance, k.stance === 'alliance' ? 5 : 3.5);
  const node = (id, col, label, r) => {
    const [px, py] = pos[id], c = hexRgb(col);
    const g = x.createRadialGradient(px - r * .3, py - r * .3, 1, px, py, r); g.addColorStop(0, rgbf(c, 1.5)); g.addColorStop(1, rgbf(c, .55));
    x.save(); x.shadowColor = col; x.shadowBlur = 24; x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); x.restore();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.5; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke();
    x.fillStyle = '#fff'; x.font = `700 ${r * .9}px Cinzel,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label[0], px, py + 2);
    const fs = r > 20 ? 21 : 12, ly = py + r + (r > 20 ? 22 : 12); x.font = `700 ${fs}px Cinzel,serif`; x.lineWidth = r > 20 ? 5 : 3.5; x.strokeStyle = 'rgba(6,9,16,.9)'; x.strokeText(label, px, ly); x.fillStyle = col; x.fillText(label, px, ly);
  };
  for (const k of list) node(k.id, k.color, k.short, list.length > 8 ? 12 : 24);
  node('you', '#f2c14e', '' + CN() + '', 32);
}
const TABS = { city: cityTab, army: armyTab, cmd: cmdTab, research: researchTab, realms: realmsTab, fleet: fleetTab, reports: reportsTab };
function renderPanel(force) {
  if (!force && UI.hold) return;
  const el = $('#tabBody'), h = TABS[UI.tab]();
  if (el._h === h && el._tab === UI.tab) return;
  let rebuilt; if (el._tab !== UI.tab) { el.innerHTML = h; el.scrollTop = 0; rebuilt = true; } else rebuilt = !morph(el, h);
  el._h = h; el._tab = UI.tab;
  if (rebuilt) {
    if (UI.tab === 'realms') drawPolitics();
    if (UI.tab === 'fleet' && G.captain && window.Avatar && !Avatar.active) { const ci = $('#capImg'); if (ci) { ci.innerHTML = '<img alt="">'; Avatar.portrait('mirror', ci.firstChild); } }
  }
}
/* Patch the panel in place when only text or attributes changed, so timers tick
   without replaying entry animations, losing hover/focus, or re-laying out the page.
   Returns false (after a full rewrite) when the structure changed. */
const _tpl = document.createElement('template');
function morph(el, html) {
  _tpl.innerHTML = html;
  const a = el, b = _tpl.content;
  const same = (x, y) => {
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) return false;
    if (x.nodeType === 1 && x.hasAttribute('data-keep')) return true;
    if (x.childNodes.length !== y.childNodes.length) return false;
    for (let i = 0; i < x.childNodes.length; i++) if (!same(x.childNodes[i], y.childNodes[i])) return false;
    return true;
  };
  if (!a.firstChild || a.childNodes.length !== b.childNodes.length || ![...a.childNodes].every((n, i) => same(n, b.childNodes[i]))) { el.innerHTML = html; return false; }
  const patch = (x, y) => {
    if (x.nodeType === 3 || x.nodeType === 8) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    if (x.nodeType !== 1 || x.hasAttribute('data-keep')) return;
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of y.attributes) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if ((x.tagName === 'INPUT' || x.tagName === 'SELECT') && document.activeElement !== x && 'value' in y && x.value !== y.value && y.hasAttribute('value')) x.value = y.getAttribute('value');
    for (let i = 0; i < x.childNodes.length; i++) patch(x.childNodes[i], y.childNodes[i]);
  };
  for (let i = 0; i < a.childNodes.length; i++) patch(a.childNodes[i], b.childNodes[i]);
  return true;
}
const helpBtn = qk => { const a = allies().length && G.q[qk] && !G.q[qk].helped ? `<button class="btn ghost sm" data-act="help" data-id="${qk}">✦ Request Alliance Help</button>` : '', b = typeof spdBtn === 'function' ? spdBtn(qk) : ''; return a || b ? `<div class="row qbtns" style="gap:6px;margin-top:8px">${b}${a}</div>` : ''; };

/* ---------- gift modal ---------- */
function openGift(id) { UI.gift = { id, res: 'gold', amt: Math.min(500, Math.floor(G.res.gold)) }; renderGift(); }
function renderGift() {
  const g = UI.gift, k = kingdomById(g.id), mx = Math.floor(Math.min(G.res[g.res], 20000));
  g.amt = Math.min(g.amt, mx);
  openModal(`<div class="row sp"><div><div class="h big" style="font-size:22px">Send a Gift</div><div class="mute">to <span style="color:${k.color}">${k.warlord}</span> of ${k.name} · ${TRAITS[k.trait].name}: ${TRAITS[k.trait].desc}</div></div><button class="btn ghost sm" data-act="close">✕</button></div>
    <div class="sect">Offering</div><div class="row">${RES.map(r => `<button class="cpick ${g.res === r ? 'on' : ''}" style="flex:1" data-act="giftRes" data-id="${r}">${ic(r, true)}<div class="nm">${RES_NAME[r]}</div><div class="dim small">${fmt(G.res[r])}</div></button>`).join('')}</div>
    <div class="slrow mt"><span>Amount</span><input type="range" id="giftAmt" min="0" max="${mx}" step="10" value="${g.amt}"><span class="v" id="giftV"></span></div>
    <div class="summary"><div><small>Relations now</small><b>${Math.round(k.rel)}</b></div><div><small>Gain</small><b id="giftGain" style="color:var(--green)"></b></div><div><small>Recent gifts</small><b>${k.gifts.toFixed(1)}</b></div><div><small>Value</small><b>${RES_VALUE[g.res]}× per unit</b></div></div>
    <div class="mute small">Gifts grow less effective when sent in quick succession.</div>
    <div class="row end mt"><button class="btn ghost" data-act="close">Cancel</button><button class="btn grn" data-act="sendGift">Send Gift ❖</button></div>`);
  updateGift();
}
function updateGift() { const g = UI.gift, k = kingdomById(g.id); $('#giftV').textContent = fmt(g.amt); $('#giftGain').textContent = '+' + giftGain(k, g.res, g.amt).toFixed(1); }
function setTab(t) { UI.tab = t; document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); renderPanel(true); }

/* ---------- inspect card ---------- */
function entityOf(sel) { return sel.kind === 'march' ? G.marches.find(m => m.id === sel.id) : findTarget(sel.kind, sel.id); }
// everything about a march: who leads it, what it carries, and its troops line by line
function marchDetailHTML(m, mine) {
  const known = mine || G.b.watchtower >= 1 || G.dev.reveal, out = [];
  const lead = (id, role) => { if (!id || id === 'ai') return ''; const c = cmdState(id), d = cmdDef(id); if (!d) return '';
    return `<div class="mlead">${face(id, 34)}<div class="grow"><b>${d.name}</b> <span class="dim small">${role}</span><div class="dim small">Lv ${c ? c.level : '?'}${c ? ' · ' + '★'.repeat(c.stars || 1) : ''} · ${d.title}</div></div></div>`; };
  if (mine) { const L = lead(m.cmd, 'leads') + lead(m.cmd2, 'second'); out.push(L || '<div class="dim small">No commander: troops fight without a leader.</div>'); }
  else if (m.owner !== 'camp') { const k = kingdomById(m.owner); if (k) out.push(`<div class="dim small">Led by ${k.warlord}${known ? '' : ' · build a Skywatch Spire to see their numbers'}</div>`); }
  if (known) { const rows = TT.filter(t => m.troops[t] > 0).sort((a, b) => m.troops[b] - m.troops[a]);
    out.push(`<div class="mtroops">${rows.map(t => `<span title="${TROOPS[t].desc || ''}">${TROOPS[t].name} <b>${fmt(m.troops[t])}</b></span>`).join('')}</div>`); }
  const loot = m.loot && RES.filter(r => m.loot[r] > 0);
  if (loot && loot.length) out.push(`<div class="small">Carrying ${loot.map(r => `${ic(r)} ${fmt(m.loot[r])}`).join(' ')}</div>`);
  if (mine && m.phase === 'gather') out.push(`<div class="small">Gathering ${fmt(m.gAmt || 0)} at ${fmt(Math.round((m.gRate || 0) * 3600))} an hour</div>`);
  if (mine) out.push(`<div class="dim small">${m.auto ? '⚙ Sent by Auto-expeditions · ' : ''}${{ attack: 'Attack', gather: 'Gathering', reinforce: 'Reinforcement', scout: 'Scouting' }[m.kind] || m.kind} march</div>`);
  return `<div class="mdetail">${out.join('')}</div>`;
}
function renderInspect() {
  const box = $('#inspect');
  if (!UI.sel) { box.classList.add('hidden'); return; }
  const e = entityOf(UI.sel);
  if (!e) { UI.sel = null; box.classList.add('hidden'); return; }
  let h = '';
  const head = (glyph, col, title, sub) => `<div class="ins-head"><div class="ins-glyph" style="background:radial-gradient(circle at 30% 25%,${col}55,${col}11);color:${col};border-color:${col}66">${glyph}</div><div class="grow"><div class="h big">${title}</div><div class="mute small">${sub}</div></div><button class="btn ghost sm" data-act="deselect">✕</button></div>`;
  if (UI.sel.kind === 'camp') {
    const p = troopPower(e.troops);
    const B = typeof bandOf === 'function' ? bandOf(e) : null;
    h = head(B ? B.icon : '⛺', B ? B.col : '#ff7a6b', typeof campTitle === 'function' ? campTitle(e) : e.label || 'Marauder Camp', `Level ${e.lvl} · ${B ? B.who.toLowerCase() : 'raiders of the wilds'}`) +
      `<div class="kv"><div><small>Raiders</small><b>${fmt(sum(e.troops))}</b></div><div><small>Power</small><b>${fmt(p)}</b></div><div><small>Best march</small><b style="color:${campThreat(e)[0]}" title="Your two idle commanders with the most Leadership, filled with your strongest troops">${fmt(typeof bestMarchPower === 'function' ? bestMarchPower() : troopPower(G.troops))}</b></div></div>
      ${typeof bandCardHTML === 'function' ? bandCardHTML(e) : ''}
      <div class="small campspoil">Spoils if you win: about <b>${fmt(campLoot(e.lvl))}</b> of each resource and <b>${fmt(campLoot(e.lvl) * .3)}</b> gold${typeof relicChance === 'function' ? ` · <span style="color:#b88cff">${(relicChance(e.lvl) * 100).toFixed(1)}% relic chance</span>` : ''}</div>
      <div class="row end"><button class="btn red" data-act="attack">⚔ Attack</button></div>`;
  } else if (UI.sel.kind === 'node') {
    const occ = e.occupied && G.marches.find(m => m.id === e.occupied);
    h = head(ic(e.type), '#f2c14e', NODE_NAME[e.type], `Lv ${e.lvl || 1} ${RES_NAME[e.type]} deposit`) +
      `<div class="kv"><div><small>Level</small><b>${e.lvl || 1}${(e.lvl || 1) > gatherCap() ? ` <span style="color:#ff9a8a">(needs City Level ${e.lvl})</span>` : ''}</b></div><div><small>Remaining</small><b>${fmt(e.amount)}</b></div><div><small>Richness</small><b>gathers ×${nodeRateMul(e.lvl).toFixed(2)}</b></div><div><small>Yield</small><b>${RES_NAME[e.type]}</b></div><div><small>Gathering</small><b>${{ food: 'Fast', wood: 'Normal', stone: 'Slow', gold: 'Slowest' }[e.type] || 'Normal'} ×${GATHER_RES[e.type] || 1}</b></div><div><small>Status</small><b>${occ ? 'Occupied' : 'Free'}</b></div></div>
      <div class="row end"><button class="btn grn" data-act="gather" ${occ || (e.lvl || 1) > gatherCap() ? 'disabled' : ''}>⛏ Gather</button></div>`;
  } else if (UI.sel.kind === 'city') {
    if (e.id === 'you') {
      h = head('♜', '#f2c14e', '' + CN() + '', `Your seat · Keep Lv ${G.b.keep} · Walls Lv ${G.b.wall}`) +
        `<div class="kv"><div><small>Garrison</small><b>${fmt(sum(G.troops))}</b></div><div><small>Defense</small><b>${fmt(troopPower(G.troops) * wallMult())}</b></div><div><small>Realm Power</small><b>${fmt(realmPower())}</b></div></div>
        <div class="row end"><button class="btn ghost" data-act="tab" data-id="city">Manage</button><button class="btn" data-act="enterCity">Walk Into the City ⟶</button></div>`;
    } else {
      const known = G.b.watchtower >= 1 || G.dev.reveal || e.stance === 'alliance', S = STANCE[e.stance];
      h = head('♛', e.color, e.name, `${e.warlord} · Citadel Lv ${e.lvl} · <span style="color:${S.col}">${S.icon} ${S.name}</span> · relations ${Math.round(e.rel)}`) +
        `<div class="kv"><div><small>Garrison</small><b>${known ? fmt(sum(e.troops)) : '???'}</b></div><div><small>Power</small><b>${known ? fmt(troopPower(e.troops)) : '???'}</b></div><div><small>Stores</small><b>${known ? fmt(sum(e.res)) : '???'}</b></div></div>
        ${known ? '' : '<div class="mute small" style="margin-bottom:8px">Build a Skywatch Spire to scout rival kingdoms.</div>'}
        ${typeof scoutHTML === 'function' ? scoutHTML(e) : ''}
        ${cityShielded(e) ? `<div class="shieldline">🛡 <b>Shield up</b> · no army can march on ${esc(e.name)} for <b>${fmtT(e.shield - G.t)}</b></div>` : ''}
        <div class="row end"><button class="btn ghost" data-act="tab" data-id="realms">Diplomacy</button>${e.stance === 'alliance' ? '' : cityShielded(e) ? '<button class="btn red" disabled title="Shield up">🛡 Shielded</button>' : '<button class="btn red" data-act="attack">⚔ Lay Siege</button>'}</div>`;
    }
  } else {
    const m = e, tg = findTarget(m.tKind, m.tId);
    const tn = tg ? (m.tName = tg.kind === 'camp' ? `Camp Lv ${tg.lvl}` : tg.kind === 'node' ? nodeName(tg) : tg.name) : m.tName || 'the field';   // a cleared camp is gone, so remember its name
    const mine = m.owner === 'you';
    h = head(mine ? '⚑' : '☠', ownerColor(m.owner), mine ? (m.cmd ? cmdDef(m.cmd).name : 'Your Army') : `${ownerName(m.owner)} Host`, `${{ out: 'En route to', gather: 'Gathering at', back: 'Returning from' }[m.phase]} ${tn}`) +
      `<div class="kv"><div><small>Troops</small><b>${fmt(sum(m.troops))}</b></div><div><small>Power</small><b>${fmt(troopPower(m.troops))}</b></div><div><small>${m.phase === 'gather' ? 'Done in' : 'ETA'}</small><b>${fmtT(Math.max(0, m.phase === 'gather' ? m.gEnd - G.t : marchETA(m)))}</b></div></div>
      ${marchDetailHTML(m, mine)}
      ${mine && m.phase !== 'back' ? '<div class="row end"><button class="btn ghost" data-act="recall" data-id="' + m.id + '">↩ Recall</button></div>' : ''}`;
  }
  if (box._h !== h) { box.innerHTML = h; box._h = h; }
  box.classList.remove('hidden');
}

/* ---------- march modal ---------- */
function openModal(html) { $('#modalCard').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modalCard').classList.remove('wide'); UI.march = null; UI.report = null; UI.gift = null; UI.fit = null; }
function openMarch(kind) {
  const e = entityOf(UI.sel); if (!e) return;
  const idle = G.cmds.find(c => !c.busy);
  const troops = {};
  for (const t of TT) troops[t] = kind === 'gather' ? Math.floor(G.troops[t] * .3) : Math.floor(G.troops[t] * .7);
  if (kind === 'gather') troops.siege = 0;
  UI.march = { kind, tKind: e.kind, tId: e.id, cmd: idle ? idle.id : null, troops, summon: false };
  renderMarch();
}
function marchTargetName(e) { return e.kind === 'camp' ? `${typeof campTitle === 'function' ? campTitle(e) : e.label || 'Marauder Camp'} · Lv ${e.lvl}` : e.kind === 'node' ? nodeName(e) : e.name; }
function renderMarch() {
  const M = UI.march, e = findTarget(M.tKind, M.tId); if (!e) return closeModal();
  const h = `<div class="row sp"><div><div class="h big" style="font-size:22px">${M.kind === 'gather' ? 'Gathering Expedition' : 'Dispatch the Host'}</div><div class="mute">⟶ ${marchTargetName(e)}</div></div><button class="btn ghost sm" data-act="close">✕</button></div>
  <div class="sect">Commander</div>
  <div class="cmdpick">${G.cmds.map(c => { const d = cmdDef(c.id); return `<div class="cpick ${M.cmd === d.id ? 'on' : ''} ${c.busy ? 'off' : ''}" data-act="mcmd" data-id="${d.id}">${sigil(d.id, 40)}<div class="nm">${d.name.split(' ')[0]}</div><div class="dim small">Lv ${c.level}${typeof leadCap === 'function' ? ` · ⚑${fmt(leadCap(d.id))}` : ''}</div></div>`; }).join('')}
    <div class="cpick ${!M.cmd ? 'on' : ''}" data-act="mcmd" data-id=""><div style="height:40px;display:grid;place-items:center;font-size:22px;color:#777">∅</div><div class="nm">None</div><div class="dim small">—</div></div></div>
  <div class="sect">Troops</div>
  ${M.kind === 'gather' ? '<div class="dim small">⛏ = how much each unit carries home. A deposit fills your march up to its total load.</div>' : ''}
  ${TT.map(t => `<div class="slrow"><span>${TROOPS[t].name}${M.kind === 'gather' ? `<small class="ld">⛏ ${fmt(TROOPS[t].load * loadMult(M.cmd))} each</small>` : ''}</span><input type="range" min="0" max="${G.troops[t]}" value="${Math.min(M.troops[t], G.troops[t])}" data-mt="${t}"><span class="v" id="mv_${t}"></span></div>`).join('')}
  <div class="row mt"><button class="btn ghost sm" data-act="mp" data-id="1">All</button><button class="btn ghost sm" data-act="mp" data-id=".5">Half</button><button class="btn ghost sm" data-act="mp" data-id=".25">Quarter</button><button class="btn ghost sm" data-act="mp" data-id="0">Clear</button></div>
  <div class="summary" id="msum"></div>
  ${M.kind === 'attack' && allies().length ? `<label class="toggle" data-act="msummon"><span class="sw ${M.summon ? 'on' : ''}"></span><span><b>Call to Arms</b> <span class="mute small">— ${allies().filter(a => G.t >= a.armsCd).map(a => a.short).join(', ') || 'allies are resting'} send 30% of their host (−4 relations each)</span></span></label>` : ''}
  ${e.kind === 'city' && e.stance !== 'war' ? `<div class="warnbox">${e.stance === 'neutral' ? `Attacking ${e.name} is an act of war.` : `You are sworn to ${e.name}. Attacking breaks your oath: −25 Honor, and every realm will trust you less.`}</div>` : ''}
  <div class="row end"><button class="btn ghost" data-act="close">Cancel</button><button class="btn ${M.kind === 'gather' ? 'grn' : 'red'}" data-act="dispatch">${M.kind === 'gather' ? 'Begin Gathering ⟶' : 'March to War ⟶'}</button></div>`;
  openModal(h); updateMarchSummary();
}
let oracleTimer = 0;
function enemySide(e) {
  if (e.kind === 'camp') return () => { const D = makeSide('camp', e.troops, null); D.abil = campAbilities(e.lvl); if (typeof campWarlord === 'function') { const wl = campWarlord(e.lvl); D.atk *= wl; D.def *= wl; } if (typeof bandEdge === 'function') bandEdge(D, e); return D; };
  return () => { const D = makeSide(e.id, e.troops, null); D.isCity = true; D.def *= 1 + .06 * e.lvl; D.abil = cityAbilities(e.lvl); return D; };
}
function updateMarchSummary() {
  const M = UI.march; if (!M) return; const e = findTarget(M.tKind, M.tId); if (!e) return;
  for (const t of TT) { M.troops[t] = Math.min(M.troops[t], G.troops[t]); const el = $('#mv_' + t); if (el) el.textContent = `${fmt(M.troops[t])} / ${fmt(G.troops[t])}`; }
  const p = player(), L = dist(p.x, p.y, e.x, e.y) * 1.03, eta = L / travelSpeed(M.troops, M.cmd, 'you', L);
  let h = `<div><small>Troops</small><b>${fmt(sum(M.troops))}</b></div><div><small>Power</small><b>${fmt(troopPower(M.troops))}</b></div><div><small>Travel</small><b>${fmtT(eta)}</b></div>`;
  if (M.kind === 'gather') {
    const full = capacity(M.troops, M.cmd), cap = Math.min(full, e.amount);
    h += `<div><small>Carry load</small><b>${fmt(full)}</b></div><div><small>Haul</small><b>${fmt(cap)}</b></div>`;
    const by = TT.filter(t => M.troops[t] > 0).map(t => `${TROOPS[t].name} ${fmt(M.troops[t] * TROOPS[t].load * loadMult(M.cmd))}`).join(' · ');
    h += `<div class="oracle" style="grid-column:1/-1"><span class="mute">Load</span><span class="small">${by || 'no troops yet'}</span><span class="dim small">${full >= e.amount ? `· enough to empty the deposit (${fmt(e.amount)} left)` : `· deposit has ${fmt(e.amount)} left: send more load to take it all`}</span></div>`;
    h += `<div class="oracle"><span class="mute">Gathering time</span><b>${fmtT(cap / gatherRate(M.troops, M.cmd, e.type))}</b><span class="dim small">· rate ${fmt(gatherRate(M.troops, M.cmd, e.type) * 60)}/min · ${RES_NAME[e.type]} gathers at ×${GATHER_RES[e.type]}</span></div>`;
    $('#msum').innerHTML = h; return;
  }
  const known = e.kind === 'camp' || G.b.watchtower >= 1 || G.dev.reveal;
  h += `<div><small>Enemy Power</small><b>${known ? fmt(troopPower(e.troops)) : '???'}</b></div>
    <div class="oracle"><span class="h" style="font-size:12px">✧ Oracle</span><div class="obar"><i id="oraBar" style="width:50%"></i></div><b id="oraTxt">…</b></div>`;
  $('#msum').innerHTML = h;
  clearTimeout(oracleTimer);
  oracleTimer = setTimeout(() => {
    if (!UI.march || sum(M.troops) <= 0) { const t = $('#oraTxt'); if (t) t.textContent = '—'; return; }
    const tr = { ...M.troops };
    const r = oracle(() => marchSide('you', tr, M.cmd, M.cmd2, e.kind, terrainAt(e.x, e.y)), enemySide(e), 150);
    const bar = $('#oraBar'), txt = $('#oraTxt'); if (!bar) return;
    bar.style.width = (r.p * 100) + '%';
    txt.innerHTML = known ? `${Math.round(r.p * 100)}% victory <span class="dim small">· ~${Math.round(r.surv * 100)}% survive</span>` : '<span class="dim">clouded — needs Skywatch</span>';
    if (!known) bar.style.width = '50%';
    const ora = bar.closest('.oracle'); ora.querySelector('.oraloss')?.remove();
    if (known && M.kind !== 'gather') ora.insertAdjacentHTML('beforeend', oracleLossHTML(r, sum(tr)));
  }, 120);
}
function oracleLossHTML(r, sent) {
  const c = oracleCasualties(r), costly = r.p >= .8 && r.loss >= .35 * sent;
  const range = r.lossHi > r.lossLo ? ` <span class="dim">(${fmt(r.lossLo)}–${fmt(r.lossHi)})</span>` : '';
  return `<div class="oraloss small">${costly ? '<span class="warnchip">Costly victory</span> ' : ''}Losses ~${fmt(Math.round(r.loss))}${range}: ~${fmt(c.wounded)} wounded, ~${fmt(c.died)} dead${c.full ? ' <span class="bad">· Healing Halls full</span>' : ''}</div>`;
}
function dispatch() {
  const M = UI.march, e = findTarget(M.tKind, M.tId);
  if (!e) return closeModal();
  if (M.kind !== 'gather' && cityShielded(e)) return notify(`${e.name} is under a shield for ${fmtT(e.shield - G.t)}. No army can march on it until then.`, 'bad');
  if (sum(M.troops) <= 0) return notify('Assign some troops first.', 'bad');
  if (M.kind === 'gather' && e.occupied) return notify('That deposit is occupied.', 'bad');
  if (M.kind === 'gather' && (e.lvl || 1) > gatherCap()) return notify(`A Lv ${e.lvl} deposit needs City Level ${e.lvl}.`, 'bad');
  if (!M.cmd || !M.cmd2 || M.cmd2 === M.cmd) return notify('Every march needs two commanders: choose a commander and a second.', 'bad');
  if (cmdState(M.cmd).busy || cmdState(M.cmd2).busy) return notify('That commander is already in the field.', 'bad');
  if (marchesOut() >= marchSlots()) return notify(`All ${marchSlots()} march slots are in use.${nextMarchSlotAt() ? ` Another opens at City Level ${nextMarchSlotAt()}.` : ''} Recall a march or wait for one to return.`, 'bad');
  if (e.kind === 'city' && e.stance !== 'war') DIP.war(e.id);
  const tr = {}; for (const t of TT) { tr[t] = Math.min(M.troops[t], G.troops[t]); G.troops[t] -= tr[t]; }
  cmdState(M.cmd).busy = true; cmdState(M.cmd2).busy = true;
  const m = createMarch('you', M.cmd, tr, player(), e, M.kind); m.cmd2 = M.cmd2;
  notify(`${M.cmd ? cmdDef(M.cmd).name : 'Your host'} sets out · ETA ${fmtT(marchETA(m))}`, 'good');
  if (M.summon) { const s = summonAllies(e); if (s.length) notify(`${s.join(' & ')} answer the Call to Arms!`, 'good'); }
  closeModal(); UI.sel = { kind: 'march', id: m.id }; renderInspect(); renderPanel(true);
}

/* ---------- battle report + replay ---------- */
function openReport(id) {
  const r = G.reports.find(x => x.id === id); if (!r) return;
  UI.report = r; UI.reportIdx = r.tl.length - 1;
  const side = (s, isAtk) => {
    const mine = !!isAtk === !!r.youAtk, nm = t => mine || typeof plainName !== 'function' ? TROOPS[t].name : plainName(t);
    const rows = TT.filter(t => (s.t0[t] || 0) > 0).map(t => `<tr><td>${nm(t)}</td><td>${fmt(s.t0[t])}</td><td class="l">−${fmt(s.t0[t] - s.t1[t])}</td><td>${fmt(s.t1[t])}</td></tr>`).join('');
    const lead = s.cmd ? `${sigil(s.cmd, 34)}<div><div class="h">${cmdDef(s.cmd).name}</div><div class="dim small">Lv ${cmdState(s.cmd).level}</div></div>` : `<div class="ins-glyph" style="width:34px;height:34px;font-size:16px;color:${s.color};border-color:${s.color}66">${isAtk ? '⚔' : '⛨'}</div><div><div class="h">${s.warlord || (isAtk ? 'Unled host' : 'Garrison')}</div></div>`;
    return `<div class="card"><div class="mute small" style="color:${s.color};letter-spacing:.15em;text-transform:uppercase">${isAtk ? 'Attacker' : 'Defender'} · ${s.name}</div><div class="row mt">${lead}</div>
      <table class="tt"><tr><th>Unit</th><th>Start</th><th>Lost</th><th>Left</th></tr>${rows || '<tr><td colspan=4 class="dim">No troops</td></tr>'}</table></div>`;
  };
  const loot = RES.filter(k => r.loot[k] > 0);
  openModal(`<div class="row sp"><span class="mute small">${r.youAtk ? 'Assault' : 'Defense'} · ${fmtWhen(r.at || wallAt(r.t))}</span><button class="btn ghost sm" data-act="close">✕</button></div>
    <div class="banner ${r.win ? 'win' : 'loss'}">${r.win ? 'VICTORY' : 'DEFEAT'}</div>
    <div class="h" style="text-align:center;font-size:15px">${r.title}</div>
    <div class="sides">${side(r.att, true)}${side(r.def, false)}</div>
    ${r.spoils && typeof spoilsHTML === 'function' ? spoilsHTML(r.spoils) : ''}${loot.length ? `<div class="card row" style="justify-content:center;gap:18px"><span class="mute small">${r.youAtk ? 'SPOILS' : 'PLUNDERED'}</span>${loot.map(k => `<span>${ic(k)} <b>${fmt(r.loot[k])}</b></span>`).join('')}</div>` : ''}
    ${r.wound && (r.wound.wounded || r.wound.died) ? `<div class="card row" style="justify-content:center;gap:18px"><span class="mute small">YOUR FALLEN</span><span>⚕ <b>${fmt(r.wound.wounded)}</b> wounded, healing</span><span>✝ <b>${fmt(r.wound.died)}</b> lost</span></div>` : ''}
    ${r.terrain || r.routed || (r.doctrine && (r.doctrine[0] || r.doctrine[1])) ? `<div class="card rfield small">${r.terrain ? `<span>⛰ Fought on <b>${TERRAIN_NAME[r.terrain]}</b></span>` : ''}${r.routed ? `<span style="color:${r.routed === 'A' ? r.att.color : r.def.color}">⚑ <b>${r.routed === 'A' ? r.att.name : r.def.name}</b> routed in round ${r.rounds + 1}</span>` : ''}${r.doctrine && r.doctrine[0] ? `<span>⚭ ${r.att.name}: <b>${r.doctrine[0]}</b></span>` : ''}${r.doctrine && r.doctrine[1] ? `<span>⚭ ${r.def.name}: <b>${r.doctrine[1]}</b></span>` : ''}</div>` : ''}
    ${r.log && r.log.length ? battleLogHTML(r) : ''}
    <div class="sect">Battle Replay</div>
    <canvas id="tl"></canvas>
    <div class="row mt"><button class="btn ghost sm" data-act="replay">▶ Replay</button><input type="range" id="tlr" min="0" max="${r.tl.length - 1}" value="${r.tl.length - 1}" style="flex:1"><span id="tlt" class="mono small" style="min-width:190px;text-align:right"></span></div>`);
  drawTimeline();
}
function battleLogHTML(r) {
  const an = r.att.name, dn = r.def.name, ac = r.att.color, dc = r.def.color, all = UI.logAll;
  const lines = r.log.filter(e => all || !e.round).map(e => e.round
    ? `<div class="bl round"><span class="br">R${e.r + 1}</span><span class="dim">${an} lost ${fmt(e.la)} · ${dn} lost ${fmt(e.ld)}</span></div>`
    : `<div class="bl ${e.fx === 'sig' ? 'sigl' : e.fx === 'clock' ? 'sigl clock' : ''}"><span class="br">R${e.r + 1}</span><span class="bi">${e.icon || FX_ICON[e.fx] || '✧'}</span><span><b style="color:${e.side === 'A' ? ac : dc}">${e.by}</b> <i>${e.name}</i>: ${e.text}</span></div>`).join('');
  const n = r.log.filter(e => !e.round).length;
  return `<div class="sect">Battle Log <span class="dim small">· ${n} ability${n === 1 ? '' : ' moves'} over ${plural(roundsOf(r), 'round')}</span> <button class="btn ghost sm" data-act="logall" style="float:right">${all ? 'Moves only' : 'Show every round'}</button></div>
    <div class="blog">${lines || '<div class="dim small">No abilities fired: neither side had a commander with battle moves.</div>'}</div>`;
}
function drawTimeline() {
  const r = UI.report, cv = $('#tl'); if (!r || !cv) return;
  const dpr = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const n = r.tl.length, mx = Math.max(r.tl[0][0], r.tl[0][1], 1), pad = 16;
  const X = i => pad + (W - pad * 2) * (n > 1 ? i / (n - 1) : 0), Y = v => H - pad - (H - pad * 2) * v / mx;
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const yy = pad + (H - pad * 2) * i / 4; x.beginPath(); x.moveTo(pad, yy); x.lineTo(W - pad, yy); x.stroke(); }
  const series = (k, col) => {
    const c = hexRgb(col);
    x.beginPath(); r.tl.forEach((p, i) => i ? x.lineTo(X(i), Y(p[k])) : x.moveTo(X(i), Y(p[k])));
    const g = x.createLinearGradient(0, pad, 0, H); g.addColorStop(0, rgba(c, .35)); g.addColorStop(1, rgba(c, 0));
    x.save(); x.lineTo(X(n - 1), H - pad); x.lineTo(X(0), H - pad); x.closePath(); x.fillStyle = g; x.fill(); x.restore();
    x.beginPath(); r.tl.forEach((p, i) => i ? x.lineTo(X(i), Y(p[k])) : x.moveTo(X(i), Y(p[k])));
    x.strokeStyle = col; x.lineWidth = 2.2; x.shadowColor = col; x.shadowBlur = 8; x.stroke(); x.shadowBlur = 0;
  };
  series(0, r.att.color); series(1, r.def.color);
  // morale: dashed lines on a 0-100 scale
  if (r.mtl && r.mtl.length > 1) {
    const MY = v => H - pad - (H - pad * 2) * v / 100, mn = r.mtl.length;
    for (const [k, col] of [[0, r.att.color], [1, r.def.color]]) { x.beginPath(); r.mtl.forEach((p, j) => { const xx = X(Math.min(n - 1, j * (n - 1) / Math.max(1, mn - 1))); j ? x.lineTo(xx, MY(p[k])) : x.moveTo(xx, MY(p[k])); }); x.strokeStyle = col; x.globalAlpha = .55; x.lineWidth = 1.4; x.setLineDash([3, 4]); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
    x.fillStyle = 'rgba(255,255,255,.4)'; x.font = '10px sans-serif'; x.fillText('dashed: morale', W - pad - 78, pad + 10);
  }
  const i = UI.reportIdx, px = X(i);
  x.strokeStyle = 'rgba(255,240,200,.7)'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(px, pad); x.lineTo(px, H - pad); x.stroke(); x.setLineDash([]);
  for (const [k, col] of [[0, r.att.color], [1, r.def.color]]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(px, Y(r.tl[i][k]), 4.5, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(px, Y(r.tl[i][k]), 3, 0, TAU); x.fill(); }
  const t = $('#tlt'); if (t) t.innerHTML = `${i ? 'Round ' + i : 'Start'} · <span style="color:${r.att.color}">${fmt(r.tl[i][0])}</span> vs <span style="color:${r.def.color}">${fmt(r.tl[i][1])}</span>`;
}
function playReplay() {
  if (!UI.report) return; UI.reportIdx = 0; const n = UI.report.tl.length;
  const tick = () => { if (!UI.report) return; drawTimeline(); const s = $('#tlr'); if (s) s.value = UI.reportIdx; if (UI.reportIdx < n - 1) { UI.reportIdx++; setTimeout(tick, 1600 / n); } };
  tick();
}
UI.onReport = rep => { if (rep.youAtk) notify(`${rep.win ? 'Victory' : 'Defeat'} at ${rep.title} — see the Chronicle`, rep.win ? 'good' : 'bad'); if (UI.tab === 'reports') renderPanel(true); };

/* ---------- minimap ---------- */
function drawMinimap() {
  const cv = $('#minimap'), x = cv.getContext('2d'), S = 400, k = S / WORLD;
  x.drawImage(Terrain.mini, 0, 0);
  if (!G.dev.reveal) { if (fogDirty) buildFog(); x.drawImage(R.fogCv, 0, 0, S, S); }
  const dot = (wx, wy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(wx * k, wy * k, r, 0, TAU); x.fill(); };
  for (const n of G.nodes) if (visibleAt(n.x, n.y)) dot(n.x, n.y, 1.4, '#f2d27a');
  for (const c of G.camps) if (visibleAt(c.x, c.y)) dot(c.x, c.y, 1.8, '#ff6b5e');
  for (const m of G.marches) { const [mx, my] = bez(m, m.p); if (m.owner === 'you' || visibleAt(mx, my)) dot(mx, my, 3, ownerColor(m.owner)); }
  for (const kd of G.kingdoms) if (visibleAt(kd.x, kd.y)) { x.shadowColor = kd.color; x.shadowBlur = 10; dot(kd.x, kd.y, kd.id === 'you' ? 6 : 4.5, kd.color); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); }
  const c = R.cam, w = R.W / c.z * k, h = R.H / c.z * k;
  x.strokeStyle = 'rgba(255,236,180,.95)'; x.lineWidth = 2.5; x.strokeRect(c.x * k - w / 2, c.y * k - h / 2, w, h);
}

/* ---------- dev console ---------- */
const Con = {
  hist: [], hi: 0,
  toggle(force) {
    const el = $('#console'), show = force ?? el.classList.contains('hidden');
    el.classList.toggle('hidden', !show);
    if (show) { $('#conInput').focus(); if (!this.greeted) { this.greeted = 1; this.print('Emberveil master console — you have the keys to the realm.', 'gold'); this.print("Type 'help' for commands.", 'dim'); } }
  },
  print(s, cls = '') { const d = document.createElement('div'); d.className = cls; d.textContent = s; $('#conOut').appendChild(d); $('#conOut').scrollTop = 1e9; },
  run(line) {
    line = line.trim(); if (!line) return;
    this.hist.push(line); this.hi = this.hist.length; this.print('› ' + line, 'cmd');
    const [cmd, ...a] = line.split(/\s+/), f = DEV[cmd.toLowerCase()];
    if (!f) return this.print(`Unknown command '${cmd}'. Try 'help'.`, 'err');
    try { const out = f(a); if (out) this.print(out, 'ok'); renderPanel(true); renderInspect(); } catch (e) { this.print('Error: ' + e.message, 'err'); }
  },
};
const onoff = (v, cur) => v === 'on' ? true : v === 'off' ? false : !cur;
const camCenter = () => ({ x: R.cam.x, y: R.cam.y });
const DEV = {
  help: () => [
    'RESOURCES  give <food|wood|stone|gold|all> <n>      troops <lancers|bows|riders|siege|all> <n>',
    'TIME       speed <x>  pause  resume  time <hour>  season <spring..winter>  weather <clear|rain|storm|snow|fog>',
    'CHEATS     instant [on|off]  god [on|off]  reveal [on|off]  maxall',
    'CITY       build <id|all> <lvl>  tech <id|all> <lvl>  herolvl <hero|all> <lvl>',
    'WORLD      spawn camp <lvl>   spawn node <food|wood|stone|gold>   (spawns at camera center)',
    '           clearcamps   ai pause|resume   ai raid <vharr|sylv>   ai boost <vharr|sylv> <n>',
    'CAMERA     tp home | tp <vharr|sylv> | tp <x> <y>    zoom <0.5-4>',
    'ANALYSIS   sim <n> <lancers> <bows> <riders> <siege> camp <lvl> [hero]   — balance simulator',
    '           stats',
    'DIPLOMACY  rel <realm> <n>   stance <realm> <war|neutral|pact|alliance>   envoy [realm]   honor <n>   politics',
    '           alliance name <text>      realms: vharr sylv dusk iron',
    'CITY 3D    city   (enter the walk-in city)',
    'SPACE      stars (open star map)   port <lvl>   metal <n>   ship <hull> [n]   chart   arrive (finish all trips)',
    `           hulls: ${HIDS.join(' ')}`,
    'TUTORIAL   tutorial   (replay the guided intro)',
    'SAVE       save  load  reset  clear',
    `IDs        buildings: ${BIDS.join(' ')}`,
    `           tech: ${Object.keys(TECH).join(' ')}   heroes: ${COMMANDERS.map(c => c.id).join(' ')}`,
  ].join('\n'),
  give([r, n]) { n = Number(n) || 100000; const list = r === 'all' || !r ? RES : [r]; for (const k of list) { if (!RES.includes(k)) throw Error('unknown resource ' + k); G.res[k] += n; } return `+${fmt(n)} ${list.join(', ')}`; },
  troops([t, n]) { const map = { lancers: 'spear', spear: 'spear', bows: 'archer', archer: 'archer', longbows: 'archer', riders: 'rider', rider: 'rider', outriders: 'rider', siege: 'siege', emberthrowers: 'siege' }; n = Number(n) || 1000; const list = t === 'all' || !t ? TT : [map[t]]; if (!list[0]) throw Error('unknown troop ' + t); for (const k of list) G.troops[k] += n; return `+${fmt(n)} ${list.map(k => TROOPS[k].name).join(', ')}`; },
  speed([x]) { G.speed = clamp(Number(x) || 1, .25, 200); G.paused = false; return `Time flows at ${G.speed}×`; },
  pause() { G.paused = true; return 'Time stands still.'; },
  resume() { G.paused = false; return 'Time resumes.'; },
  time([h]) { if (h === 'real' || h == null) { G.dev.hour = null; return 'Back to real local time'; } h = clamp(Number(h) || 0, 0, 23.99); G.dev.hour = h; return `It is now ${h}:00 (time real: back to the real clock)`; },
  season([s]) { if (s === 'real') { G.dev.season = null; Terrain.paint(season()); return 'Back to the real season'; } const i = SEASONS.findIndex(x => x.toLowerCase() === (s || '').toLowerCase()); if (i < 0) throw Error('spring|summer|autumn|winter|real'); G.dev.season = i; Terrain.paint(i); if (i === 3) rollWeather('snow'); else if (G.weather.type === 'snow') rollWeather('clear'); return `${SEASONS[i]} arrives at your command.`; },
  weather([w]) { if (!WEATHER[w]) throw Error(Object.keys(WEATHER).join('|')); rollWeather(w); G.weather.until = G.t + 240; return `The sky obeys: ${WEATHER[w].name}`; },
  instant([v]) { G.dev.instant = onoff(v, G.dev.instant); if (G.dev.instant) for (const k in G.q) if (G.q[k]) G.q[k].end = G.t; return `Instant build/train/research: ${G.dev.instant ? 'ON' : 'OFF'}`; },
  god([v]) { G.dev.god = onoff(v, G.dev.god); return `God mode (your troops never fall): ${G.dev.god ? 'ON' : 'OFF'}`; },
  reveal([v]) { G.dev.reveal = onoff(v, G.dev.reveal); return `Fog of war ${G.dev.reveal ? 'lifted' : 'restored'}; rival intel ${G.dev.reveal ? 'visible' : 'hidden'}.`; },
  maxall() { for (const id of BIDS) G.b[id] = 25; for (const id in TECH) G.tech[id] = TECH[id].max; for (const c of G.cmds) c.level = 60; revealHome(); return 'Every building, lore and hero raised to their peak.'; },
  build([id, l]) { l = clamp(Number(l) || 1, 0, MAX_LV); const list = id === 'all' ? BIDS : [id]; for (const k of list) { if (!(k in G.b)) throw Error('unknown building ' + k); G.b[k] = l; } revealHome(); return `${list.join(', ')} → Lv ${l}`; },
  tech([id, l]) { const list = id === 'all' ? Object.keys(TECH) : [id]; for (const k of list) { if (!TECH[k]) throw Error('unknown tech ' + k); G.tech[k] = clamp(Number(l) || 1, 0, TECH[k].max); } return `${list.join(', ')} updated`; },
  herolvl([id, l]) { l = clamp(Number(l) || 1, 1, 60); const list = id === 'all' ? G.cmds : [cmdState(id)]; if (!list[0]) throw Error('unknown hero ' + id); for (const c of list) { c.level = l; c.xp = 0; } return `Heroes → Lv ${l}`; },
  spawn([what, arg]) {
    const c = camCenter();
    if (what === 'camp') { const e = spawnCamp(clamp(Number(arg) || 3, 1, CAMP_MAX), c); reveal(c.x, c.y, 40); return `Marauder camp Lv ${e.lvl} rises at ${c.x | 0},${c.y | 0}`; }
    if (what === 'node') { if (arg && !RES.includes(arg)) throw Error('food|wood|stone|gold'); const e = spawnNode(arg, c); reveal(c.x, c.y, 40); return `${NODE_NAME[e.type]} (${fmt(e.amount)}) appears`; }
    throw Error('spawn camp <lvl> | spawn node <type>');
  },
  clearcamps() { const n = G.camps.length; G.camps = []; G.nextCamp = G.t + 60; return `${n} camps scattered to the winds.`; },
  ai([sub, id, n]) {
    if (sub === 'pause') { G.dev.aiPaused = true; return 'Rivals frozen in indecision.'; }
    if (sub === 'resume') { G.dev.aiPaused = false; return 'Rivals stir once more.'; }
    const k = kingdomById(id); if (!k || k.id === 'you') throw Error('ai raid|boost <vharr|sylv>');
    if (sub === 'raid') { delete G.intents[k.id]; planAI(k, 'you'); return `${k.name} turns its gaze on ${CN()}…`; }
    if (sub === 'boost') { n = Number(n) || 2000; for (const t of TT) k.troops[t] += Math.round(n / 4); return `${k.name} +${fmt(n)} troops`; }
    throw Error('ai pause|resume|raid|boost');
  },
  tp([a, b]) {
    let p; if (a === 'home' || !a) p = player(); else if (kingdomById(a)) p = kingdomById(a); else p = { x: Number(a), y: Number(b) };
    if (isNaN(p.x) || isNaN(p.y)) throw Error('tp home | tp <ai> | tp x y'); R.cam.tx = p.x; R.cam.ty = p.y; return `Camera → ${p.x | 0}, ${p.y | 0}`;
  },
  zoom([z]) { R.cam.tz = clamp(Number(z) || 1, ZMIN, ZMAX); return `Zoom ${R.cam.tz}`; },
  sim([n, s, a, r, g, kw, lvl, hero]) {
    n = clamp(Number(n) || 200, 1, 5000); const tr = { spear: +s || 0, archer: +a || 0, rider: +r || 0, siege: +g || 0 };
    if (kw !== 'camp') throw Error('sim <n> <lancers> <bows> <riders> <siege> camp <lvl> [hero]');
    lvl = clamp(Number(lvl) || 1, 1, 10); if (hero && !cmdDef(hero)) throw Error('unknown hero ' + hero);
    let wins = 0, rounds = 0; const hist = new Array(10).fill(0); const t0 = performance.now();
    for (let i = 0; i < n; i++) {
      const A = makeSide('you', tr, hero || null); A.god = false;
      const res = battle(A, makeSide('camp', campTroops(lvl), null));
      if (res.win) wins++; rounds += res.rounds;
      const loss = 1 - sum(res.a1) / Math.max(1, sum(res.a0)); hist[Math.min(9, loss * 10 | 0)]++;
    }
    const mxh = Math.max(...hist), lines = hist.map((h, i) => `  ${String(i * 10).padStart(3)}–${String(i * 10 + 10).padEnd(3)}% lost │${'█'.repeat(Math.round(h / mxh * 30))} ${h}`);
    return `Simulated ${n} battles vs Camp Lv ${lvl} in ${(performance.now() - t0).toFixed(0)}ms\n  Win rate: ${(wins / n * 100).toFixed(1)}%   avg rounds: ${(rounds / n).toFixed(1)}\n  Casualty distribution:\n${lines.join('\n')}`;
  },
  stats() { return `${new Date().toLocaleString()} · ${SEASONS[season()]} · ${WEATHER[G.weather.type].name}\nPower ${fmt(realmPower())} · Troops ${fmt(sum(G.troops))} home\nCamps ${G.camps.length} · Nodes ${G.nodes.length} · Marches ${G.marches.length}\n` + G.kingdoms.filter(k => k.id !== 'you').map(k => `${k.name}: ${fmt(sum(k.troops))} troops, power ${fmt(troopPower(k.troops))}${G.intents[k.id] ? ' — planning ' + G.intents[k.id].tKind : ''}`).join('\n'); },
  rel([id, n]) { const k = kingdomById(id); if (!k || k.id === 'you') throw Error('rel <vharr|sylv|dusk|iron> <-100..100>'); k.rel = clamp(Number(n) || 0, -100, 100); return `${k.name} relations → ${k.rel}`; },
  stance([id, s]) { const k = kingdomById(id); if (!k || k.id === 'you' || !STANCE[s]) throw Error('stance <realm> <war|neutral|pact|alliance>'); if (s === 'alliance') joinAlliance(k); else setStance(k, s); return `${k.name} → ${STANCE[s].name}`; },
  envoy([id]) { const e = spawnEnvoy(id); return e ? `Envoy from ${kingdomById(e.from).name}: ${envoyText(e)}` : 'No realm has anything to say right now.'; },
  qa([g]) { QA.run(g).then(r => { Con.print(`QA: ${r.pass} passed, ${r.fail} failed`, r.fail ? 'err' : 'ok'); for (const x of r.results) Con.print(`${x.ok ? '✓' : '✗'} [${x.group}] ${x.name}${x.note ? ' — ' + x.note : ''}`, x.ok ? '' : 'err'); Con.print('Reload the page to return to your real save.', 'gold'); }); return 'Running the QA suite (saving is off until you reload)…'; },
  honor([n]) { G.honor = clamp(Number(n) || 0, -100, 100); return `Honor → ${G.honor} (${honorTitle(G.honor)})`; },
  politics() { const l = ais(); return l.map(a => `${a.short.padEnd(11)} you:${STANCE[a.stance].name.padEnd(8)} rel ${String(Math.round(a.rel)).padStart(4)}  ` + l.filter(b => b !== a).map(b => `${b.short}:${aiRelOf(a.id, b.id)}`).join(' ')).join('\n'); },
  alliance([sub, ...rest]) { if (sub === 'name') { if (!G.alliance) G.alliance = { name: 'The Ember Accord', founded: G.t }; G.alliance.name = rest.join(' ') || G.alliance.name; return `Alliance renamed: ${G.alliance.name}`; } throw Error('alliance name <text>'); },
  city() { if (window.City3D) { City3D.enter(); return 'Entering ' + CN() + '…'; } throw Error('3D city not loaded'); },
  save() { saveGame(); return 'Realm saved.'; },
  load() { const id = Saves.current(); if (!id) throw Error('no save'); Saves.load(id); return 'Reloading…'; },
  reset() { Saves.newGame('Fresh Realm'); return 'A new world is being forged…'; },
  clear() { $('#conOut').innerHTML = ''; },
  tutorial() { Tut.start(true); return 'Tutorial restarted.'; },
  ...SPACE_DEV,
};

/* ---------- input ---------- */
function initInput() {
  const cv = R.cv; let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) { drag.moved = true; cv.classList.add('drag'); }
      if (drag.moved) { R.cam.x -= dx / R.cam.z; R.cam.y -= dy / R.cam.z; R.cam.tx = R.cam.x; R.cam.ty = R.cam.y; }
    } else cv.classList.toggle('hover', !!hitTest(e.clientX, e.clientY));
  });
  cv.addEventListener('pointerup', e => {
    cv.classList.remove('drag');
    if (drag && !drag.moved) { const h = hitTest(e.clientX, e.clientY); UI.sel = h ? { kind: h.kind, id: h.id } : null; renderInspect(); }
    drag = null;
  });
  cv.addEventListener('pointercancel', () => { cv.classList.remove('drag'); drag = null; });
  cv.addEventListener('dblclick', e => { const h = hitTest(e.clientX, e.clientY); if (h && h.kind === 'city' && h.id === 'you' && window.City3D) City3D.enter(); });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const [wx, wy] = s2w(e.clientX, e.clientY), nz = clamp(R.cam.tz * Math.pow(1.0015, -e.deltaY), ZMIN, ZMAX);
    R.cam.tz = nz; R.cam.tx = wx - (e.clientX - R.W / 2) / nz; R.cam.ty = wy - (e.clientY - R.H / 2) / nz;
    R.cam.x = wx - (e.clientX - R.W / 2) / R.cam.z; R.cam.y = wy - (e.clientY - R.H / 2) / R.cam.z;
  }, { passive: false });
  const mm = $('#minimap'); let mmd = false;
  const mmGo = e => { const r = mm.getBoundingClientRect(); R.cam.tx = (e.clientX - r.left) / r.width * WORLD; R.cam.ty = (e.clientY - r.top) / r.height * WORLD; };
  mm.addEventListener('pointerdown', e => { mmd = true; mmGo(e); mm.setPointerCapture(e.pointerId); });
  mm.addEventListener('pointermove', e => mmd && mmGo(e));
  mm.addEventListener('pointerup', () => mmd = false);

  const keys = {};
  addEventListener('keydown', e => {
    if (e.key === '`' || e.key === '~') { e.preventDefault(); document.body.classList.add('dev'); try { localStorage.setItem('emberveil.dev', '1'); } catch (_) { } Con.toggle(); return; }
    if (e.key === 'Escape') { if (!$('#console').classList.contains('hidden')) Con.toggle(false); else if (!$('#modal').classList.contains('hidden')) closeModal(); else { UI.sel = null; renderInspect(); } return; }
    if (e.target.tagName === 'INPUT') return;
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'p' || e.key === 'P') G.paused = !G.paused;
    if (e.key === 'h' || e.key === 'H') { R.cam.tx = player().x; R.cam.ty = player().y; }
    if (e.key === '+' || e.key === '=') R.cam.tz = clamp(R.cam.tz * 1.25, ZMIN, ZMAX);
    if (e.key === '-') R.cam.tz = clamp(R.cam.tz / 1.25, ZMIN, ZMAX);
  });
  addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
  UI.keys = keys;

  const ci = $('#conInput');
  ci.addEventListener('keydown', e => {
    if (e.key === 'Enter') { Con.run(ci.value); ci.value = ''; }
    else if (e.key === 'ArrowUp') { Con.hi = Math.max(0, Con.hi - 1); ci.value = Con.hist[Con.hi] || ''; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { Con.hi = Math.min(Con.hist.length, Con.hi + 1); ci.value = Con.hist[Con.hi] || ''; e.preventDefault(); }
    else if (e.key === 'Tab') { e.preventDefault(); const m = Object.keys(DEV).filter(k => k.startsWith(ci.value)); if (m.length === 1) ci.value = m[0] + ' '; else if (m.length) Con.print(m.join('  '), 'dim'); }
  });

  document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => setTab(b.dataset.tab));
  const panel = $('#panel');
  panel.addEventListener('pointerdown', () => UI.hold = true);
  addEventListener('pointerup', () => setTimeout(() => UI.hold = false, 0));
  $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') closeModal(); });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.train) { const k = t.dataset.train, v = +t.value; UI.trainAmt[k] = v; const c = {}; for (const r in TROOPS[k].cost) c[r] = TROOPS[k].cost[r] * v; $('#tc_' + k).innerHTML = costHTML(c); $('#tt_' + k).textContent = `${fmt(v)} · ⧗ ${fmtT(G.dev.instant ? 0 : trainTime(k, v))}`; }
    if (t.dataset.mt && UI.march) { const k = t.dataset.mt, M = UI.march; let v = +t.value; if (typeof marchCapOf === 'function') { const room = Math.max(0, marchCapOf(M) - (sum(M.troops) - (M.troops[k] || 0))); if (v > room) { v = room; t.value = v; } } M.troops[k] = v; updateMarchSummary(); }
    if (t.id === 'tlr') { UI.reportIdx = +t.value; drawTimeline(); }
    if (t.id === 'giftAmt' && UI.gift) { UI.gift.amt = +t.value; updateGift(); }
  });
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
    const id = el.dataset.id;
    let err = null;
    switch (el.dataset.act) {
      case 'build': err = startBuild(id); break;
      case 'train': err = startTrain(id, Math.min(UI.trainAmt[id], maxTrain(id))); break;
      case 'research': err = startResearch(id); break;
      case 'attack': openMarch('attack'); break;
      case 'gather': openMarch('gather'); break;
      case 'deselect': UI.sel = null; break;
      case 'tab': setTab(id); break;
      case 'recall': { const m = G.marches.find(x => x.id === +id); if (m) { recall(m); notify('Your army turns for home.'); } break; }
      case 'focusMarch': { const m = G.marches.find(x => x.id === +id); if (m) { const [x, y] = bez(m, m.p); R.cam.tx = x; R.cam.ty = y; UI.sel = { kind: 'march', id: m.id }; } break; }
      case 'report': openReport(+id); break;
      case 'close': closeModal(); break;
      case 'skiptrack': if (window.Sound) { Sound.skip(); notify('Next track…'); } break;
      case 'logall': UI.logAll = !UI.logAll; if (UI.report) openReport(UI.report.id); break;
      case 'mcmd': UI.march.cmd = id || null; if (typeof bestPartner === 'function' && UI.march.kind !== 'gather') UI.march.cmd2 = bestPartner(UI.march); renderMarch(); break;
      case 'mp': for (const t of TT) UI.march.troops[t] = Math.floor(G.troops[t] * +id); if (UI.march.kind === 'gather' && +id > 0) UI.march.troops.siege = 0; renderMarch(); break;
      case 'dispatch': dispatch(); break;
      case 'replay': playReplay(); break;
      case 'msummon': UI.march.summon = !UI.march.summon; renderMarch(); break;
      case 'help': err = requestHelp(id); break;
      case 'gift': openGift(id); break;
      case 'giftRes': UI.gift.res = id; UI.gift.amt = Math.min(UI.gift.amt, Math.floor(G.res[id])); renderGift(); break;
      case 'sendGift': err = DIP.gift(UI.gift.id, UI.gift.res, UI.gift.amt); if (!err) closeModal(); break;
      case 'envoy': resolveEnvoy(+id, el.dataset.v === '1'); break;
      case 'locate': { const k = kingdomById(id); R.cam.tx = k.x; R.cam.ty = k.y; UI.sel = { kind: 'city', id }; if (UI.inCity && window.City3D) City3D.exit(); break; }
      case 'renameAlliance': { const n = prompt('Name your alliance:', G.alliance.name); if (n && n.trim()) G.alliance.name = n.trim().slice(0, 40); break; }
      case 'wardrobe': if (window.Avatar) Avatar.open(); else notify('The wardrobe is still loading…'); break;
      case 'openStars': if (window.Starmap) Starmap.enter(); else notify('The star map is still loading…'); break;
      case 'buildShip': err = startShip(id); if (!err) notify(`Keel laid: ${HULLS[id].name}`, 'good'); break;
      case 'fit': openFit(id); break;
      case 'fslot': UI.fit.slot = +id; renderFit(); break;
      case 'fmk': UI.fit.mk = +id; renderFit(); break;
      case 'install': err = fitModule(UI.fit.id, UI.fit.slot, id, UI.fit.mk); if (!err) { notify(`${MODULES[id].name} ${MK_NAME[UI.fit.mk]} installed`, 'good'); } renderFit(); break;
      case 'uninstall': err = fitModule(UI.fit.id, UI.fit.slot, null); renderFit(); break;
      case 'renameShip': { const s = shipById(UI.fit.id), n = prompt('Rename ship:', s.name); if (n && n.trim()) s.name = n.trim().slice(0, 32); renderFit(); break; }
      case 'shipLocate': if (window.Starmap) Starmap.enter({ kind: 'ship', id: +id }); break;
      case 'shipHome': err = recallShips([+id]); if (!err) notify('Heading home to Aurel.'); break;
      case 'enterCity': if (window.City3D) City3D.enter(); else notify('The city is still loading…'); break;
      case 'dip': {
        const a = el.dataset.a, key = a + ':' + id;
        if (['war', 'breakPact', 'leave'].includes(a) && !(UI.confirm && UI.confirm.key === key && performance.now() < UI.confirm.until)) { UI.confirm = { key, until: performance.now() + 4000 }; break; }
        UI.confirm = null; err = DIP[a](id); break;
      }
    }
    if (err) notify(err, 'bad');
    if (['build', 'train', 'research', 'recall', 'dip', 'envoy', 'help', 'sendGift', 'renameAlliance', 'buildShip', 'install', 'uninstall', 'shipHome'].includes(el.dataset.act)) renderPanel(true);
    renderInspect();
  });
}
function hitTest(x, y) {
  let best = null, bd = Infinity;
  for (const h of R.hits) { const d = Math.hypot(x - h.x, y - h.y) - (h.pri ? 6 : 0); if (d < h.r && d < bd) { bd = d; best = h; } }
  return best;
}

/* ---------- saves menu ---------- */
// reports saved before rounds counted from one stored the last round's index
const roundsOf = r => r.rv ? r.rounds : (r.rounds || 0) + 1;
const plural = (n, w, ws) => `${fmt(n)} ${n === 1 ? w : ws || w + 's'}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function ago(ms) { const s = (Date.now() - ms) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : new Date(ms).toLocaleDateString(); }
function openSaves(mode) {
  UI.saves = mode || null;
  const list = Saves.list(), cur = Saves.current(), full = list.length >= Saves.MAX;
  let h = `<div class="row sp"><div><div class="h big" style="font-size:22px">Saved Games</div><div class="mute small">${list.length}/${Saves.MAX} slots · this game autosaves every 30 seconds and at each dawn</div></div><button class="btn ghost sm" data-sv="close">✕</button></div>
    <div class="row mt"><button class="btn grn" data-sv="savenow">Save now</button><button class="btn" data-sv="saveas" ${full ? 'disabled title="All 10 slots are used"' : ''}>Save as new…</button><button class="btn ghost" data-sv="new">New game…</button></div>`;
  if (UI.saves === 'new' || UI.saves === 'saveas') {
    h += `<div class="card mt"><div class="h">${UI.saves === 'new' ? 'Start a new game' : 'Save a copy of this game'}</div>
      <input class="winput mt" id="svTitle" maxlength="40" placeholder="Title, e.g. Iron Winter Campaign" value="${UI.saves === 'saveas' ? esc((Saves.currentMeta() || {}).title || '') + ' (copy)' : ''}">
      ${UI.saves === 'new' && full ? `<div class="small mt" style="color:var(--gold)">All ${Saves.MAX} slots are used. Pick a game to replace:</div><select id="svReplace" class="winput mt">${list.filter(s => s.id !== cur).map(s => `<option value="${s.id}">${esc(s.title)} · Day ${s.day}</option>`).join('')}</select>` : ''}
      <div class="row end mt"><button class="btn ghost sm" data-sv="cancel">Cancel</button><button class="btn grn sm" data-sv="${UI.saves === 'new' ? 'confirmnew' : 'confirmsaveas'}">${UI.saves === 'new' ? 'Forge the new realm' : 'Save copy'}</button></div></div>`;
  }
  h += `<div class="sect">Your games</div><div class="slots">${list.map(s => `<div class="card slot ${s.id === cur ? 'cur' : ''}">
      <div class="row sp"><div class="grow">${UI.saves === 'rename:' + s.id ? `<input class="winput" id="svRename" maxlength="40" value="${esc(s.title)}">` : `<div class="h">${esc(s.title)}${s.id === cur ? ' <span class="tag">playing</span>' : ''}</div>`}
        <div class="mute small">${s.keep ? 'City Level ' + s.keep : 'New realm'}${s.power ? ' · ⚜ ' + fmt(s.power) : ''}${s.captain ? ' · ' + esc(s.captain) : ''} · ${s.auto ? 'autosaved' : 'saved'} ${ago(s.savedAt)}</div></div>
      <div class="row">${UI.saves === 'rename:' + s.id ? `<button class="btn grn sm" data-sv="dorename" data-id="${s.id}">OK</button>` : `<button class="btn ghost sm" data-sv="rename" data-id="${s.id}" title="Rename">✎</button>`}
        ${s.id !== cur ? `<button class="btn sm" data-sv="load" data-id="${s.id}">Load</button><button class="btn ghost sm" data-sv="del" data-id="${s.id}" title="Delete">🗑</button>` : ''}</div></div></div>`).join('') || '<div class="mute small">No saved games yet.</div>'}</div>`;
  const D = Saves.Disk;
  h += `<div class="sect">Protection</div><div class="card svprot"><div class="small">✓ Every save is checksummed and written to a second copy before the first is replaced. <span id="svBkInfo" class="mute">Counting backups…</span></div>
    <div class="small mt svdisk">${D.ok ? `<label><input type="checkbox" data-set="disk" ${D.enabled() ? 'checked' : ''}> Also keep copies on this computer's disk</label><div class="mute">${esc(D.dir)}${D.last ? ' · last copy ' + ago(D.last) : ''}${D.err ? ' · <span style="color:var(--bad,#e66)">' + esc(D.err) + '</span>' : ''}</div>` : (D.local ? '<span class="mute">Disk copies: available when the game runs from its own server (serve.py).</span>' : '<span class="mute">Saves live in this browser. Use Cloud saves or Export to move them.</span>')}</div>
    <div class="row mt" style="flex-wrap:wrap;gap:6px"><button class="btn sm" data-sv="export">⇩ Export this game</button><button class="btn sm" data-sv="import">⇧ Import a save file…</button><button class="btn sm" data-sv="backups">⟲ Backups…</button></div></div>`;
  const A = window.Sound ? Sound.settings : null, vol = (k, n) => `<label class="vrow"><span>${n}</span><input type="range" min="0" max="1" step="0.05" value="${A[k]}" data-set="vol" data-k="${k}"></label>`;
  h += `<div class="sect">Settings</div><div class="card"><div class="row sp"><span class="h">Graphics</span><select class="winput" style="width:auto" data-set="quality">${Object.entries(Perf.PRESETS).map(([k, p]) => `<option value="${k}" ${Perf.mode === k ? 'selected' : ''}>${p.name}</option>`).join('')}</select></div>
    <div class="mute small mt">Auto adjusts resolution to keep the frame rate up.</div>
    <label class="vrow mt"><span>Show FPS</span><input type="checkbox" data-set="fps" ${localStorage.getItem('emberveil.fps') ? 'checked' : ''}></label></div>
    ${A ? `<div class="card mt"><div class="row sp"><span class="h">Sound</span><label class="small"><input type="checkbox" data-set="mute" ${A.mute ? 'checked' : ''}> Mute all</label></div>${vol('master', 'Master')}${vol('music', 'Music')}${vol('sfx', 'Effects')}${vol('amb', 'Ambience')}<div class="row sp mt"><span class="small">♪ Now playing: <b>${window.Sound && Sound.track ? Sound.track.name : '(click anywhere to start the music)'}</b> <span class="dim">${window.Sound && Sound.track ? '· ' + Sound.moodName(Sound.track.mood) : ''}</span></span><button class="btn ghost sm" data-act="skiptrack">Next track ⟶</button></div><div class="dim small">${window.Sound ? Sound.tracks().length : 0} original tracks, chosen by where you are: the realm, war, the city, night, the stars, your quarters, the Hall of Heroes and battle.</div></div>` : ''}`;
  openModal(h); $('#modalCard').classList.add('wide');
  const t = $('#svTitle') || $('#svRename'); if (t) { t.focus(); t.select(); }
  const cur0 = Saves.current();
  if (cur0) Saves.Backups.count(cur0).then(c => { const e = $('#svBkInfo'); if (e) e.textContent = c.n ? `${c.n} backups of this game are kept in this browser (newest ${ago(c.last)}): every 5 minutes, hourly and daily.` : 'Backups start with the next save.'; }).catch(() => { const e = $('#svBkInfo'); if (e) e.textContent = 'Backups are not available in this browser.'; });
}
// every backup this browser holds (and the disk copies), with restore and download
async function openBackups() {
  UI.saves = 'backups';
  const cur = Saves.current(), B = Saves.Backups, slots = Saves.list(), title = id => (slots.find(s => s.id === id) || {}).title;
  let all = []; try { all = await B.list(); } catch (e) { }
  const mine = all.filter(r => r.slot === cur), others = all.filter(r => r.slot !== cur);
  const row = r => `<div class="rcrow"><div class="grow"><b>${B.LABEL[r.kind] || r.kind}</b> · ${new Date(r.at).toLocaleString()}<div class="small mute">City Level ${r.keep || '?'}${r.why ? ' · ' + esc(r.why) : ''} · build ${esc(r.build || '?')}</div></div>
    <button class="btn ghost sm" data-sv="bkdown" data-k="${esc(r.k)}" title="Download as a save file">⇩</button>${r.kind === 'damaged' ? '' : `<button class="btn sm" data-sv="bkrestore" data-k="${esc(r.k)}">Restore</button>`}</div>`;
  const groups = {}; for (const r of others) (groups[r.slot] ||= []).push(r);
  let disk = []; if (cur && Saves.Disk.ok) disk = await Saves.Disk.list(cur);
  let h = `<div class="row sp"><div><div class="h big" style="font-size:22px">Backups</div><div class="mute small">Kept in this browser: every 5 minutes (last ${B.KEEP.roll}), hourly (${B.KEEP.hour}), daily (${B.KEEP.day}), manual saves (${B.KEEP.manual}) and safety copies. Restoring backs up your current game first.</div></div><button class="btn ghost sm" data-sv="back">↩</button></div>
    <div class="sect">This game</div><div class="rclist">${mine.map(row).join('') || '<div class="small mute">No backups yet. The first one is made at the next save.</div>'}</div>`;
  if (disk.length) h += `<div class="sect">On disk</div><div class="small mute">${esc(Saves.Disk.dir)}</div><div class="rclist">${disk.map(f => `<div class="rcrow"><div class="grow"><b>${esc(f.name)}</b> · ${new Date(f.mtime * 1000).toLocaleString()}<div class="small mute">${Math.round(f.size / 1024)} KB</div></div><button class="btn sm" data-sv="diskrestore" data-n="${esc(f.name)}">Restore</button></div>`).join('')}</div>`;
  for (const [id, rs] of Object.entries(groups)) h += `<div class="sect">${esc(title(id) || rs[0].title || 'Deleted game')}${title(id) ? '' : ' <span class="tag">deleted</span>'}</div><div class="rclist">${rs.map(row).join('')}</div>`;
  openModal(h); $('#modalCard').classList.add('wide');
}
async function restoreFrom(fn, what) {
  if (!confirm(`Restore ${what}? The game you are playing is backed up first, then the page reloads.`)) return;
  try { const r = await fn(); if (r.newSlot) { notify('Restored as a new game in your save list', 'good'); return openSaves(); } window.__noSave = true; location.reload(); }
  catch (e) { notify('Restore failed: ' + e.message, 'bad'); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sv]'); if (!b) return;
  const a = b.dataset.sv, id = b.dataset.id, title = () => ($('#svTitle') && $('#svTitle').value.trim()) || '';
  if (a === 'close') return closeModal();
  if (a === 'savenow') { if (saveGame('manual')) notify('Game saved', 'good'); return openSaves(); }
  if (a === 'saveas' || a === 'new') return openSaves(a);
  if (a === 'cancel') return openSaves();
  if (a === 'confirmsaveas') { if (Saves.saveAs(title() || 'Untitled realm')) notify('Saved as a new game', 'good'); return openSaves(); }
  if (a === 'confirmnew') { const r = $('#svReplace'); if (r && !confirm('Replace “' + r.selectedOptions[0].text + '” with the new game? That save will be deleted.')) return; Saves.newGame(title(), r ? r.value : null); return; }
  if (a === 'rename') return openSaves('rename:' + id);
  if (a === 'dorename') { Saves.rename(id, $('#svRename').value.trim() || 'Untitled realm'); return openSaves(); }
  if (a === 'load') { if (confirm('Load this game? Your current game is saved first.')) Saves.load(id); return; }
  if (a === 'export') { const n = Saves.exportCurrent(); notify('Exported ' + n, 'good'); return; }
  if (a === 'import') return Saves.pickImport(r => { if (r.err) return notify('That file cannot be used: ' + r.err, 'bad'); notify(`Imported “${r.title}” (Day ${r.day}, City Level ${r.keep}) as a new game`, 'good'); openSaves(); });
  if (a === 'backups') return openBackups();
  if (a === 'back') return openSaves();
  if (a === 'bkdown') { Saves.exportBackup(b.dataset.k).then(n => notify('Downloaded ' + n, 'good')).catch(e => notify(e.message, 'bad')); return; }
  if (a === 'bkrestore') return restoreFrom(() => Saves.restore(b.dataset.k), 'this backup');
  if (a === 'diskrestore') return restoreFrom(async () => { const cur = Saves.current(), raw = await Saves.Disk.get(cur, b.dataset.n); const k = await Saves.Backups.put(cur, 'safety', raw, { title: (Saves.currentMeta() || {}).title, why: 'copied from disk' }); return Saves.restore(k); }, b.dataset.n);
  if (a === 'del') { const s = Saves.list().find(x => x.id === id); if (s && confirm(`Delete “${s.title}” (City Level ${s.keep || 1})? This cannot be undone.`)) { Saves.remove(id); openSaves(); } return; }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'svTitle' || e.target.id === 'svRename')) { const b = document.querySelector('[data-sv^=confirm],[data-sv=dorename]'); if (b) b.click(); } });

document.addEventListener('input', e => { const d = e.target.dataset; if (!d.set) return;
  if (d.set === 'vol') Sound.set(d.k, +e.target.value);
  if (d.set === 'mute') Sound.set('mute', e.target.checked);
  if (d.set === 'quality') Perf.set(e.target.value);
  if (d.set === 'disk') { Saves.Disk.setEnabled(e.target.checked); notify(e.target.checked ? 'Disk copies on' : 'Disk copies off: saves stay in this browser only'); }
  if (d.set === 'fps') { e.target.checked ? localStorage.setItem('emberveil.fps', '1') : localStorage.removeItem('emberveil.fps'); }
});
setInterval(() => { let el = document.getElementById('fpsMeter'); const on = localStorage.getItem('emberveil.fps'); if (!on) { if (el) el.remove(); return; } if (!el) { el = document.createElement('div'); el.id = 'fpsMeter'; document.body.appendChild(el); } el.textContent = `${Perf.fps} fps · ${Math.round(Perf.ratio() * 100) / 100}×`; }, 500);

/* ---------- boot ---------- */
function setLoad(p, msg) { $('#loadbar').style.width = (p * 100) + '%'; if (msg) $('#loadtext').textContent = msg; }
function initEmbers() {
  const box = $('#embers');
  for (let i = 0; i < 46; i++) {
    const s = document.createElement('span'); s.className = 'ember';
    s.style.left = Math.random() * 100 + '%'; s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
    s.style.animationDuration = 6 + Math.random() * 8 + 's'; s.style.animationDelay = -Math.random() * 12 + 's';
    const z = .5 + Math.random() * 1.4; s.style.width = s.style.height = 2.5 * z + 'px';
    box.appendChild(s);
  }
}
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  const k = UI.keys, ps = 520 / R.cam.z * dt;
  if (k['w'] || k['arrowup']) R.cam.ty -= ps; if (k['s'] || k['arrowdown']) R.cam.ty += ps;
  if (k['a'] || k['arrowleft']) R.cam.tx -= ps; if (k['d'] || k['arrowright']) R.cam.tx += ps;
  update(dt);
  if (!UI.inCity && !UI.inSpace && !(window.Avatar && Avatar.active)) { render(dt); Perf.frame(); }
  requestAnimationFrame(loop);
}
// Keep the realm running in background tabs. Browsers stop animation frames there (and slow page timers),
// so a Web Worker heartbeat advances the game by the real time that passed. Long gaps (a sleeping computer,
// a frozen tab) are settled the same way as time away from the game.
function bgBeat() {
  const now = performance.now(), gap = (now - lastT) / 1000;
  if (gap < .5 || !G || !G.prog) return 0;   // animation frames are running: the normal loop has it
  lastT = now; if (G.paused) return 0;
  if (gap * G.speed <= 90) update(gap);
  else if (gap < 120) { const sp = G.speed; G.speed = 1; try { update(gap); } finally { G.speed = sp; } }
  else { const o = offlineCatchUp(); if (o) { notify(`Caught up ${fmtT(o.away)} while this tab was asleep`, 'good'); if (o.world) G.world.pendingSince = true; } }
  return gap;
}
function startHeartbeat() {
  let w = null; try { w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000)'], { type: 'text/javascript' }))); w.onmessage = bgBeat; } catch (e) { w = null; }
  if (!w) setInterval(bgBeat, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) bgBeat(); });
}
async function boot() {
  initEmbers(); initRender(); initWeatherParts();
  const saved = await Saves.boot();   // a damaged save opens the recovery screen instead of returning
  const seed = saved ? saved.seed : (Math.random() * 1e9) | 0;
  await Terrain.generate(seed, setLoad);
  setLoad(.9, 'Seeding forests…'); await nextFrame();
  if (saved) { try { loadGame(saved); } catch (e) { console.error(e); await Saves.recover(Saves.current(), ['the save opened, but the game could not start from it (' + e.message + ')']); } } else newGame(seed);
  Terrain.paint(season());
  setLoad(1, 'The realm awakens…');
  initTopbar(); initInput(); setTab('city'); updateTopbar();
  const p = player(); R.cam.x = R.cam.tx = p.x; R.cam.y = p.y + 120; R.cam.ty = p.y; R.cam.z = .55; R.cam.tz = 1.25;
  requestAnimationFrame(t => { lastT = t; loop(t); });
  startHeartbeat();
  setTimeout(() => { $('#loading').classList.add('gone'); notify(saved ? 'Welcome back to the Ashen Reach' : 'Your banner rises over the Ashen Reach', 'season'); }, 500);
  let slow = 0;
  setInterval(() => {
    updateTopbar(); if (!UI.inCity && !UI.inSpace) drawMinimap(); renderInspect();
    $('.tabs [data-tab=realms]').classList.toggle('ping', G.envoys.length > 0);
    if (++slow % 2 === 0) renderPanel();
    if (UI.march && slow % 4 === 0) for (const t of TT) { const el = $('#mv_' + t); if (el) el.textContent = `${fmt(UI.march.troops[t])} / ${fmt(G.troops[t])}`; }
  }, 250);
  if (!saved) Saves.save('auto'); // register the new game's slot right away
  setInterval(() => saveGame('auto'), 30000);
  let lastDay = Math.floor(G.t / DAY);
  setInterval(() => { const d = Math.floor(G.t / DAY); if (d !== lastDay) { lastDay = d; saveGame('auto'); } }, 2000);
  addEventListener('beforeunload', () => saveGame('auto'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame('auto'); });
  $('#saveChip').onclick = () => openSaves();
  $('#armoryChip').onclick = () => openArmory();
  window.G_ = () => G;
  $('#tutBtn').onclick = () => Tut.menu();
  setTimeout(() => Tut.boot(), 1600);
}
boot();

// Realm Power, source by source
function openPowerBreakdown() {
  const P = realmPowerParts(), tot = P.reduce((s, x) => s + x.v, 0) || 1;
  openModal(`<div class="h big" style="font-size:20px">⚜ Realm Power ${fmt(realmPower())}</div>
    ${P.map(x => `<details class="pwrow" ${x.v / tot > .3 ? 'open' : ''}><summary class="row sp"><span>${x.name}${x.note ? ` <span class="dim small">· ${x.note}</span>` : ''}</span><span><b>${fmt(x.v)}</b> <span class="dim small">${Math.round(x.v / tot * 100)}%</span></span></summary>
      <div class="pwbar"><i style="width:${x.v / tot * 100}%"></i></div>${x.sub.length ? `<div class="small">${x.sub.slice(0, 12).map(([n, v]) => `<div class="row sp"><span class="mute">${esc(n)}</span><span>${fmt(v)}</span></div>`).join('')}${x.sub.length > 12 ? `<div class="dim">+${x.sub.length - 12} more</div>` : ''}</div>` : ''}</details>`).join('')}
    <div class="row end mt"><button class="btn" data-act="close">Close</button></div>`);
}
document.addEventListener('click', e => { if (e.target.closest('#powerChip')) openPowerBreakdown(); });
