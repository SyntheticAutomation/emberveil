/* Emberveil · atlas_ui.js — the Research Atlas (full-screen, pan and zoom) and the Academy panel */

const AT = { zoom: .62, px: 40, py: 30, sel: null, q: '', disc: null, drag: null };
const AT_COL = 560, AT_LANE = 104, AT_NW = 168, AT_NH = 70, AT_X0 = 190, AT_Y0 = 70;
// layout: Ages are columns, disciplines are lanes; projects of one Age and discipline sit side by side
const AT_POS = (() => {
  const pos = {}, cell = {}, lanes = Object.keys(DISC);
  for (const t of TECHS) { const k = t.d + t.age; const i = cell[k] = (cell[k] || 0) + 1; pos[t.id] = { x: AT_X0 + t.age * AT_COL + 20 + (i - 1) * (AT_NW + 14), y: AT_Y0 + lanes.indexOf(t.d) * AT_LANE + 16 }; }
  return pos;
})();
const AT_W = AT_X0 + AGES.length * AT_COL + 40, AT_H = AT_Y0 + Object.keys(DISC).length * AT_LANE + 30;

function atState(t) {
  if (atlasDone(t.id)) return 'done';
  if (researching(t.id)) return 'busy';
  const b = atlasBlock(t.id); if (!b) return 'open';
  return projAge(t) > cityAge() ? 'age' : 'locked';
}
function atEffects(t) {
  const out = [];
  if (t.kind === 'mastery') out.push(TECH[t.id].desc + ' per rank');
  if (t.cap) out.push('<b>' + CAPS[t.cap] + '</b>');
  if (t.rp) out.push(`<b>+${t.rp} Realm Points</b>`);
  const m = modTxt(t.mods); if (m) out.push(m);
  return out;
}
function ancestors(id, s = new Set()) { for (const r of TECH_BY[id].req) if (!s.has(r)) { s.add(r); ancestors(r, s); } return s; }

function openAtlas(focus) {
  ensureAtlas(); if (typeof closeModal === 'function') closeModal();
  let el = document.getElementById('atlas'); if (!el) { el = document.createElement('div'); el.id = 'atlas'; document.body.appendChild(el); bindAtlas(el); }
  if (focus) AT.sel = focus;
  renderAtlas(); if (focus) atCenter(focus); else atFit();
}
function closeAtlas() { const el = document.getElementById('atlas'); if (el) el.remove(); renderPanel(true); }
function atFit() { const v = document.querySelector('#atlas .at-view'); if (!v) return; const a = Math.max(0, cityAge() - .3); AT.zoom = clamp(v.clientHeight / AT_H, .35, .8); AT.px = -(AT_X0 + a * AT_COL) * AT.zoom + 30; AT.py = 10; atApply(); }
function atCenter(id) { const v = document.querySelector('#atlas .at-view'), p = AT_POS[id]; if (!v || !p) return; AT.px = v.clientWidth / 2 - (p.x + AT_NW / 2) * AT.zoom; AT.py = v.clientHeight / 2 - (p.y + AT_NH / 2) * AT.zoom; atApply(); }
function atApply() { const w = document.querySelector('#atlas .at-world'); if (w) { w.style.transform = `translate(${AT.px}px,${AT.py}px) scale(${AT.zoom})`; w.parentElement.classList.toggle('far', AT.zoom < .5); } }

function renderAtlas() {
  const el = document.getElementById('atlas'); if (!el) return;
  const A = ensureAtlas(), sel = AT.sel && TECH_BY[AT.sel], anc = sel ? ancestors(sel.id) : null, path = sel ? new Set(atlasPath(sel.id)) : null;
  const q = AT.q.trim().toLowerCase(), match = t => !q || (t.name + ' ' + t.desc + ' ' + DISC[t.d].name + ' ' + atEffects(t).join(' ')).toLowerCase().includes(q);
  const done = TECHS.filter(t => t.kind === 'tech' && atlasDone(t.id)).length, total = TECHS.filter(t => t.kind === 'tech').length;
  // world: age columns, lanes, edges, nodes
  let w = AGES.map((a, i) => `<div class="at-age ${i === cityAge() ? 'now' : i > cityAge() ? 'future' : ''}" style="left:${AT_X0 + i * AT_COL}px;width:${AT_COL}px;height:${AT_H}px;--ac:${a.col}"><div class="at-agehd"><b>${a.name}</b><span>City ${a.from}–${a.to}</span></div></div>`).join('');
  w += Object.entries(DISC).map(([k, d], i) => `<div class="at-lane ${AT.disc && AT.disc !== k ? 'dim' : ''}" style="top:${AT_Y0 + i * AT_LANE}px;width:${AT_W}px;height:${AT_LANE}px;--dc:${d.col}"><div class="at-lanehd"><span>${d.icon}</span>${d.name}</div></div>`).join('');
  let svg = '';
  for (const t of TECHS) for (const r of t.req) {
    const a = AT_POS[r], b = AT_POS[t.id]; if (!a || !b) continue;
    const x1 = a.x + AT_NW, y1 = a.y + AT_NH / 2, x2 = b.x, y2 = b.y + AT_NH / 2, mx = (x1 + x2) / 2;
    const hot = sel && (t.id === sel.id || anc.has(t.id)) && (anc.has(r)), cls = hot ? 'hot' : atlasDone(r) ? 'lit' : '';
    svg += `<path class="${cls}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}"/>`;
  }
  w += `<svg class="at-edges" width="${AT_W}" height="${AT_H}">${svg}</svg>`;
  for (const t of TECHS) {
    const p = AT_POS[t.id], s = atState(t), qi = A.q.indexOf(t.id), d = DISC[t.d];
    const fade = (AT.disc && AT.disc !== t.d) || !match(t) || (sel && !(t.id === sel.id || anc.has(t.id)) && AT.focusPath);
    const busy = RQ.map(k => G.q[k]).find(x => x && x.id === t.id), pr = busy ? clamp((G.t - busy.start) / Math.max(1, busy.end - busy.start), 0, 1) : 0;
    w += `<div class="at-node ${s} ${t.key ? 'key' : ''} ${t.kind} ${sel && sel.id === t.id ? 'sel' : ''} ${path && path.has(t.id) ? 'onpath' : ''} ${fade ? 'fade' : ''}" data-at="sel" data-id="${t.id}" style="left:${p.x}px;top:${p.y}px;--dc:${d.col}">
      <div class="at-ic">${d.icon}</div><div class="at-tx"><div class="at-nm">${t.name}</div><div class="at-sub">${t.kind === 'mastery' ? `Mastery ${tech(t.id)}/${t.max}` : s === 'done' ? 'Discovered' : s === 'age' ? '🔒 ' + AGES[projAge(t)].name.replace('The ', '') : t.cap ? '✦ ' + (CAPS[t.cap].split(':')[0]).slice(0, 34) : atEffects(t)[0] ? atEffects(t)[0].replace(/<[^>]+>/g, '').slice(0, 36) : ''}</div></div>
      ${qi >= 0 ? `<span class="at-qn">${qi + 1}</span>` : ''}${busy ? `<div class="at-pg"><i style="width:${pr * 100}%"></i></div>` : ''}</div>`;
  }
  // side panels
  const slots = scholarSlots(), active = RQ.slice(0, slots).map(k => G.q[k]);
  const fc = atlasForecast();
  let left = `<div class="at-brand"><div class="h">The Research Atlas</div><div class="dim small">${done} / ${total} discoveries · Academy Lv ${G.b.academy} · speed ×${scholarSpeed().toFixed(2)}</div></div>
    <input class="at-search" placeholder="Search technologies, effects…" value="${AT.q.replace(/"/g, '&quot;')}" data-at-in="q">
    <div class="at-discs"><button class="${!AT.disc ? 'on' : ''}" data-at="disc" data-v="">All</button>${Object.entries(DISC).map(([k, d]) => `<button class="${AT.disc === k ? 'on' : ''}" data-at="disc" data-v="${k}" title="${d.name}" style="--dc:${d.col}">${d.icon}</button>`).join('')}</div>
    <div class="at-sect">Scholars · ${active.filter(Boolean).length} / ${slots}</div>`;
  active.forEach((x, i) => { left += x ? `<div class="at-slot" data-at="sel" data-id="${x.id}"><b>${TECH_BY[x.id].name}</b><span class="dim small"> ⧗ ${fmtT(x.end - G.t)}</span><div class="prog"><i style="width:${clamp((G.t - x.start) / Math.max(1, x.end - x.start) * 100, 0, 100)}%"></i></div></div>` : `<div class="at-slot idle">Scholar ${i + 1} is idle</div>`; });
  if (slots < 3) left += `<div class="dim small">${slots === 1 ? 'Collegium of Scholars' : 'University Charter'} adds a scholar.</div>`;
  left += `<div class="at-sect">Research plan · ${A.q.length}</div>`;
  if (!A.q.length) left += `<div class="dim small">Select any technology and press <b>Plan path</b>: its prerequisites are queued first and scholars work through them, even while you're away.</div>`;
  A.q.forEach((id, i) => { const f = fc[i]; left += `<div class="at-qi" data-at="sel" data-id="${id}"><span class="grow">${i + 1}. ${TECH_BY[id].name}<span class="dim small"> ${f ? f.ageLocked ? '· waits for its Age' : '· ~' + fmtT(f.end) : ''}</span></span><button class="btn ghost xs" data-at="up" data-i="${i}" ${i ? '' : 'disabled'}>↑</button><button class="btn ghost xs" data-at="del" data-i="${i}">✕</button></div>`; });
  if (A.q.length) left += `<button class="btn ghost sm mt" data-at="clear">Clear plan</button>`;
  left += `<div class="at-sect">When the plan is empty</div><div class="at-pols">${Object.entries(R_POLICY).map(([k, p]) => `<button class="tchip ${A.policy === k ? 'on' : ''}" data-at="policy" data-v="${k}" title="${p.desc}">${p.name}</button>`).join('')}</div><div class="dim small">${R_POLICY[A.policy].desc}</div>`;
  left += `<div class="at-sect">Recent discoveries</div>${A.hist.slice(0, 6).map(h => `<div class="small" data-at="sel" data-id="${h.id}" style="cursor:pointer">${DISC[TECH_BY[h.id].d].icon} ${TECH_BY[h.id].name}${h.rank ? ' ' + h.rank : ''}</div>`).join('') || '<div class="dim small">None yet.</div>'}`;
  let right = '';
  if (sel) {
    const s = atState(sel), d = DISC[sel.d], c = atlasCost(sel.id), blk = atlasBlock(sel.id), pth = atlasPath(sel.id), pf = atlasForecast(pth), tot = {}; for (const id of pth) for (const [r, v] of Object.entries(atlasCost(id))) tot[r] = (tot[r] || 0) + v;
    const unlocks = TECHS.filter(t => t.req.includes(sel.id));
    right = `<div class="at-card" style="--dc:${d.col}"><div class="at-art"><span>${d.icon}</span><div class="at-artage">${AGES[sel.age].name}</div></div>
      <div class="small" style="color:${d.col};letter-spacing:.1em;text-transform:uppercase">${d.name}${sel.key ? ' · Breakthrough' : ''}${sel.kind === 'mastery' ? ' · Mastery' : ''}</div>
      <div class="h big" style="font-size:22px">${sel.name}</div><div class="mute small"><i>${sel.desc}</i></div>
      <div class="at-sect">Grants</div>${atEffects(sel).map(x => `<div class="small">✦ ${x}</div>`).join('')}
      ${sel.kind === 'mastery' ? `<div class="dim small mt">Rank ${tech(sel.id)} / ${sel.max}. Ranks open in ${Array.from({ length: sel.max }, (_, r) => AGES[masteryAge(sel, r)].name.replace('The ', '')).join(' → ')}.</div>` : ''}
      <div class="at-sect">Requires</div>${sel.req.length ? sel.req.map(r => `<div class="small" data-at="sel" data-id="${r}" style="cursor:pointer">${atlasDone(r) || (TECH_BY[r].kind === 'mastery' && tech(r) > 0) ? '✓' : '○'} ${TECH_BY[r].name} <span class="dim">(${DISC[TECH_BY[r].d].name})</span></div>`).join('') : '<div class="dim small">Nothing: a foundation.</div>'}
      <div class="small ${projAge(sel) > cityAge() ? '' : 'dim'}">${projAge(sel) > cityAge() ? '○' : '✓'} ${AGES[projAge(sel)].name} (City Level ${AGES[projAge(sel)].from})</div>
      ${unlocks.length ? `<div class="at-sect">Leads to</div>${unlocks.map(t => `<div class="small" data-at="sel" data-id="${t.id}" style="cursor:pointer">→ ${t.name}</div>`).join('')}` : ''}
      ${s !== 'done' ? `<div class="at-sect">Cost and time</div>${costHTML(c)}<div class="small">⧗ ${fmtT(G.dev.instant ? 0 : atlasTime(sel.id))} with your scholars</div>
      ${pth.length > 1 ? `<div class="small mt">Full path: <b>${pth.length} projects</b>, ${pf.some(f => f.ageLocked) ? 'some waiting for their Age' : `about ${fmtT(pf[pf.length - 1].end)} with ${slots} scholar${slots > 1 ? 's' : ''}`}</div>${costHTML(tot)}` : ''}
      ${blk && s !== 'busy' ? `<div class="warn">${blk}</div>` : ''}
      <div class="row mt" style="gap:6px;flex-wrap:wrap"><button class="btn" data-at="start" data-id="${sel.id}" ${!blk && freeScholar() && afford(c) ? '' : 'disabled'}>Research now</button><button class="btn ghost" data-at="plan" data-id="${sel.id}">${pth.length > 1 ? `Plan path (${pth.length})` : 'Add to plan'}</button></div>` : '<div class="at-sect" style="color:#8fd6a4">Discovered</div>'}
      <label class="small mt" style="display:block"><input type="checkbox" data-at-in="focus" ${AT.focusPath ? 'checked' : ''}> Fade everything off this path</label></div>`;
  } else right = `<div class="at-card"><div class="h">How the Atlas works</div><div class="small mt">Columns are Ages, rows disciplines, lines prerequisites.</div><div class="small mt">✦ Gold frames are breakthroughs: scholars, builders, earlier tiers, Realm Points.</div><div class="small mt">Drag to pan, scroll to zoom, click any technology for details.</div><div class="at-legend"><span class="open">Ready</span><span class="busy">Researching</span><span class="done">Discovered</span><span class="locked">Needs prerequisites</span><span class="age">Future Age</span></div></div>`;
  el.dataset.mv = AT.mview || 'map'; el.dataset.sel = sel ? '1' : '0';
  const mseg = `<div class="at-mtop"><div class="cs-mseg">${[['map', 'Atlas'], ['plan', `Plan${A.q.length ? ' · ' + A.q.length : ''}`]].map(([k, t]) => `<button class="${(AT.mview || 'map') === k ? 'on' : ''}" data-at="mview" data-v="${k}">${t}</button>`).join('')}</div><button class="btn ghost sm" data-at="close">✕</button></div>`;
  el.innerHTML = `${mseg}<div class="at-left">${left}</div><div class="at-view"><div class="at-world" style="width:${AT_W}px;height:${AT_H}px">${w}</div>
    <div class="at-tools"><button class="btn ghost sm" data-at="zoom" data-v="1.2">＋</button><button class="btn ghost sm" data-at="zoom" data-v=".83">－</button><button class="btn ghost sm" data-at="fit">Now</button><button class="btn ghost sm" data-at="tour" title="Tour of the Atlas">?</button><button class="btn sm" data-at="close">✕ Close</button></div></div><div class="at-right">${right}</div>`;
  atApply();
}
function bindAtlas(el) {
  el.addEventListener('pointerdown', e => { const v = e.target.closest('.at-view'); if (!v || e.target.closest('.at-node,.at-tools,button')) return; AT.drag = { x: e.clientX, y: e.clientY, px: AT.px, py: AT.py, moved: false }; v.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!AT.drag) return; const dx = e.clientX - AT.drag.x, dy = e.clientY - AT.drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) AT.drag.moved = true; AT.px = AT.drag.px + dx; AT.py = AT.drag.py + dy; atApply(); });
  el.addEventListener('pointerup', () => { AT.drag = null; }); el.addEventListener('pointercancel', () => { AT.drag = null; });
  // two-finger pinch on phones (mobile.js)
  el.__pinchArea = '.at-view'; el.__pinch = (f, x, y) => { const v = el.querySelector('.at-view'); if (!v) return; const r = v.getBoundingClientRect(), mx = x - r.left, my = y - r.top, z0 = AT.zoom, z = clamp(z0 * f, .25, 1.4); AT.px = mx - (mx - AT.px) * z / z0; AT.py = my - (my - AT.py) * z / z0; AT.zoom = z; atApply(); };
  el.addEventListener('wheel', e => { const v = e.target.closest('.at-view'); if (!v) return; e.preventDefault(); const r = v.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, z0 = AT.zoom, z = clamp(z0 * Math.pow(1.0015, -e.deltaY), .25, 1.4); AT.px = mx - (mx - AT.px) * z / z0; AT.py = my - (my - AT.py) * z / z0; AT.zoom = z; atApply(); }, { passive: false });
  el.addEventListener('input', e => { const i = e.target.closest('[data-at-in]'); if (!i) return; if (i.dataset.atIn === 'q') { AT.q = i.value; renderAtlas(); const n = document.querySelector('#atlas .at-search'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); const hit = TECHS.find(t => AT.q && t.name.toLowerCase().includes(AT.q.toLowerCase())); if (hit) atCenter(hit.id); } });
  el.addEventListener('change', e => { const i = e.target.closest('[data-at-in="focus"]'); if (i) { AT.focusPath = i.checked; renderAtlas(); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-at]'); if (!b || b.disabled) return; const a = b.dataset.at, id = b.dataset.id, v = b.dataset.v, i = +b.dataset.i, A = G.atlas; let err = null;
    switch (a) {
      case 'mview': AT.mview = v; break;
      case 'sel': if (AT.mview === 'plan') AT.mview = 'map'; AT.sel = AT.sel === id && b.classList.contains('at-node') ? null : id; break;
      case 'disc': AT.disc = v || null; break;
      case 'start': err = atlasStart(id); break;
      case 'plan': { const p = atlasQueue(id); notify(p.length ? `Planned ${p.length} project${p.length > 1 ? 's' : ''} toward ${TECH_BY[id].name}` : 'Already planned.', 'good'); atlasTick(3); break; }
      case 'up': if (i > 0) [A.q[i - 1], A.q[i]] = [A.q[i], A.q[i - 1]]; break;
      case 'del': A.q.splice(i, 1); break;
      case 'clear': A.q.length = 0; break;
      case 'policy': A.policy = v; atlasTick(3); break;
      case 'zoom': { const vw = el.querySelector('.at-view'), cx = vw.clientWidth / 2, cy = vw.clientHeight / 2, z0 = AT.zoom, z = clamp(z0 * +v, .25, 1.4); AT.px = cx - (cx - AT.px) * z / z0; AT.py = cy - (cy - AT.py) * z / z0; AT.zoom = z; atApply(); return; }
      case 'fit': atFit(); return;
      case 'close': closeAtlas(); return;
      case 'tour': Tut.startTour('atlas'); return;
    }
    if (err) notify(err, 'bad');
    renderAtlas();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('atlas') && !(typeof Tut !== 'undefined' && Tut.step >= 0)) closeAtlas(); });
}
setInterval(() => { if (document.getElementById('atlas') && !document.hidden && !AT.drag && document.activeElement?.dataset?.atIn !== 'q') { const sl = document.querySelector('#atlas .at-left'), st = sl ? sl.scrollTop : 0, sr = document.querySelector('#atlas .at-right'), rt = sr ? sr.scrollTop : 0; renderAtlas(); const a = document.querySelector('#atlas .at-left'), b = document.querySelector('#atlas .at-right'); if (a) a.scrollTop = st; if (b) b.scrollTop = rt; } }, 1000);

/* ---------- the Academy panel (Lore tab) ---------- */
function academyPanel() {
  if (G.b.academy < 1) return `<div class="card idle" style="margin-top:10px">Raise the Starglass Academy to unlock research.</div>`;
  const A = ensureAtlas(), slots = scholarSlots(), done = TECHS.filter(t => t.kind === 'tech' && atlasDone(t.id)).length;
  const open = TECHS.filter(t => !atlasBlock(t.id)), bk = open.filter(t => t.key);
  let h = `<div class="card hero"><div class="row sp"><div><div class="h big">Starglass Academy</div><div class="mute small">Level ${G.b.academy} · ${done} discoveries · ${slots} scholar${slots > 1 ? 's' : ''} · speed ×${scholarSpeed().toFixed(2)}</div></div><button class="btn grn" data-at2="open">🗺 Open the Research Atlas</button></div></div>`;
  h += `<div class="sect">Scholars</div>`;
  RQ.slice(0, slots).forEach((k, i) => { const q = G.q[k]; h += q ? `<div class="card" data-at2="focus" data-id="${q.id}" style="cursor:pointer"><div class="row sp"><span class="h">${TECH_BY[q.id] ? TECH_BY[q.id].name : TECH[q.id].name}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q, 'xp')}${helpBtn(k)}</div>` : `<div class="card idle">Scholar ${i + 1} is idle${A.q.length || A.policy !== 'off' ? ', waiting for resources or an open project.' : '. Plan research in the Atlas.'}</div>`; });
  h += `<div class="sect">Research plan · ${A.q.length}${A.policy !== 'off' ? ` <span class="dim small">· then ${R_POLICY[A.policy].name.toLowerCase()}</span>` : ''}</div>`;
  h += A.q.length ? `<div class="card">${A.q.slice(0, 6).map((id, i) => `<div class="small">${i + 1}. ${TECH_BY[id].name} <span class="dim">(${DISC[TECH_BY[id].d].name})</span></div>`).join('')}${A.q.length > 6 ? `<div class="dim small">and ${A.q.length - 6} more</div>` : ''}</div>` : `<div class="card idle">Nothing planned.</div>`;
  h += `<div class="sect">Open now · ${open.length}</div>`;
  for (const t of [...bk, ...open.filter(t => !t.key)].slice(0, 6)) { const c = atlasCost(t.id); h += `<div class="card"><div class="row sp"><span class="h" style="color:${DISC[t.d].col}">${DISC[t.d].icon} ${t.name}${t.key ? ' ✦' : ''}</span><span class="dim small">${t.kind === 'mastery' ? 'Rank ' + (tech(t.id) + 1) : AGES[t.age].name.replace('The ', '')}</span></div><div class="mute small">${atEffects(t).join(' · ')}</div><div class="row sp mt">${costHTML(c)}<span class="time">⧗ ${fmtT(G.dev.instant ? 0 : atlasTime(t.id))}</span><span class="row" style="gap:4px"><button class="btn ghost sm" data-at2="focus" data-id="${t.id}">Atlas</button><button class="btn sm" data-at2="start" data-id="${t.id}" ${freeScholar() && afford(c) ? '' : 'disabled'}>Research</button></span></div></div>`; }
  return h;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-at2]'); if (!b || b.disabled) return; const a = b.dataset.at2, id = b.dataset.id; if (a === 'open') openAtlas(); else if (a === 'focus') openAtlas(id); else if (a === 'start') { const err = atlasStart(id); if (err) notify(err, 'bad'); renderPanel(true); } });
{ const _rt = TABS.research; TABS.research = function () { const sv = G.q.research; let h, base; G.q.research = null; try { h = _rt(); base = researchTabBase(); } finally { G.q.research = sv; } if (UI.rsub === 'realm') return h; return h.endsWith(base) ? h.slice(0, h.length - base.length) + academyPanel() : h + academyPanel(); }; }
