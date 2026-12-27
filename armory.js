/* ============================================================
   The Armory: every piece of gear in one place (top bar ⛨), with
   filters, bulk salvage / uncraft, locks, and auto-salvage rules for
   new camp spoils and Forge pieces.
   ============================================================ */
const AR = { slot: 'all', rar: -1, worn: 'all', sort: 'rar', show: 60 };
const arRules = () => { const S = gearState(); S.auto ||= { rar: [false, false, false, false, false], sets: false, ups: false }; return S.auto; };
const arOn = () => arRules().rar.some(Boolean);

// would this piece be an upgrade for anyone you have (over what they wear in that slot)?
function arUpgrade(it) {
  return G.cmds.some(c => { const cur = (c.eq || {})[it.slot], w = cur && itemById(cur); return itemValue(c.id, it) > (w ? itemValue(c.id, w) : 0) + 1e-9; });
}
// the auto-salvage rules, for a piece that is not worn
function arMatches(it) {
  const R = arRules();
  if (!R.rar[it.rar] || it.by || it.lock || it.crafted || it.road) return false;
  if (R.sets && it.set) return false;
  if (R.ups && arUpgrade(it)) return false;
  return true;
}
// salvage a list of pieces; returns what came back (resources and materials)
function arSalvage(list) {
  const r0 = { ...G.res }, m0 = { ...matState() }; let n = 0;
  for (const it of list) if (!salvage(it.id)) n++;
  const res = {}, mats = {};
  for (const k in G.res) { const d = Math.round(G.res[k] - (r0[k] || 0)); if (d > 0) res[k] = d; }
  for (const k in matState()) { const d = matState()[k] - (m0[k] || 0); if (d > 0) mats[k] = d; }
  return { n, res, mats };
}
// a new camp or Forge piece: salvaged on the spot when the rules say so
function autoSalvageDrop(it, from) {
  if (!it || !arOn() || !arMatches(it)) return false;
  const r = arSalvage([it]); if (!r.n) return false;
  G.prog.stats.autoSalvaged = (G.prog.stats.autoSalvaged || 0) + 1;
  notify(`Auto-salvaged ${it.name} (${RARITY[it.rar].name}${from === 'forge' ? ', Forge' : ''}): ${uncraftText(r.mats, r.res)}.`, 'info');
  return true;
}
{ const _f = forge; forge = function (slot, line) { const r = _f(slot, line); if (!r.err && autoSalvageDrop(r.it, 'forge')) r.salvaged = true; return r; }; }

/* ---------------- the screen ---------------- */
function arList() {
  let L = gearState().items.filter(it => (AR.slot === 'all' || it.slot === AR.slot) && (AR.rar < 0 || it.rar === AR.rar) && (AR.worn === 'all' || (AR.worn === 'worn' ? !!it.by : !it.by)));
  const by = { rar: (a, b) => b.rar - a.rar || (b.plus || 0) - (a.plus || 0) || b.id - a.id, new: (a, b) => b.id - a.id, plus: (a, b) => (b.plus || 0) - (a.plus || 0) || b.rar - a.rar };
  return L.sort(by[AR.sort] || by.rar);
}
function arTile(it) {
  const col = RARITY[it.rar].col, sc = it.set ? GSETS[it.set] : null, who = it.by && cmdDef(it.by);
  const acts = it.by ? `<button class="btn ghost xs" data-ar="studio" data-id="${it.by}" title="Open ${who ? who.name : ''}'s Studio">${who ? who.name.split(' ')[0] : 'Worn'} ›</button>`
    : `${canUncraft(it) ? `<button class="btn ghost xs" data-ar="uncraft" data-id="${it.id}" title="Back into ${uncraftText(uncraftValue(it).mats, uncraftValue(it).res)}">⟲ Uncraft</button>` : ''}${it.lock ? '' : `<button class="btn ghost xs" data-ar="salvage" data-id="${it.id}">Salvage</button>`}`;
  return `<div class="ar-it${it.by ? ' worn' : ''}${arOn() && arMatches(it) ? ' doomed' : ''}" style="--gc:${col}">
    <div class="ar-top"><span class="ar-ic">${GSLOT[it.slot].icon}</span><b class="ar-nm" title="${it.name}">${it.name}${it.plus ? ` <span class="ar-pl">+${it.plus}</span>` : ''}</b>
      <button class="ar-lk${it.lock ? ' on' : ''}" data-ar="lock" data-id="${it.id}" title="${it.lock ? 'Locked: never salvaged or uncrafted in bulk. Tap to unlock.' : 'Lock it so bulk and auto-salvage leave it alone'}">${it.lock ? '🔒' : '🔓'}</button></div>
    <div class="ar-sub"><span style="color:${col}">${RARITY[it.rar].name}</span>${sc ? ` · <span class="ar-set">${sc.name}</span>` : ''}${it.crafted ? ' · crafted' : ''}${it.road ? ' · Road' : ''}</div>
    <div class="ar-st">${statLine(itemStats(it))}</div>
    <div class="ar-act">${acts}</div></div>`;
}
function armoryHTML() {
  const all = gearState().items, R = arRules(), list = arList(), shown = list.slice(0, AR.show);
  const inSlot = all.filter(it => AR.slot === 'all' || it.slot === AR.slot);
  const cnt = r => inSlot.filter(it => it.rar === r).length;
  const free = list.filter(it => !it.by && !it.lock), nUn = free.filter(canUncraft).length, nSv = free.filter(it => !it.crafted).length;
  const nRule = all.filter(arMatches).length, worn = all.filter(it => it.by).length;
  const slots = [['all', '✦', 'All'], ...Object.entries(GSLOT).map(([k, s]) => [k, s.icon, s.name])];
  const bar = [0, 1, 2, 3, 4].map(r => { const n = cnt(r); return n ? `<button class="ar-seg${AR.rar === r ? ' on' : ''}" style="flex:${n};--gc:${RARITY[r].col}" data-ar="rar" data-id="${AR.rar === r ? -1 : r}" title="${RARITY[r].name}: ${fmt(n)}"></button>` : ''; }).join('');
  const rules = R.rar.map((on, r) => `<label class="ar-chk" style="--gc:${RARITY[r].col}"><input type="checkbox" data-ar="rule" data-id="${r}" ${on ? 'checked' : ''}>${RARITY[r].name}</label>`).join('');
  return `<div class="ar-card">
  <div class="ar-head"><b class="h">⛨ Armory</b><span class="dim small">${fmt(all.length)} pieces · ${fmt(worn)} worn</span><button class="btn ghost sm" data-ar="bench">⚒ Craft</button><button class="btn ghost sm" data-ar="close">✕</button></div>
  <div class="ar-slots">${slots.map(([k, ic, n]) => `<button class="ar-slot${AR.slot === k ? ' on' : ''}" data-ar="slot" data-id="${k}"><span>${ic}</span>${n}<small>${fmt(k === 'all' ? all.length : all.filter(i => i.slot === k).length)}</small></button>`).join('')}</div>
  ${inSlot.length ? `<div class="ar-bar">${bar}</div><div class="ar-key">${[0, 1, 2, 3, 4].map(r => `<button class="ar-kc${AR.rar === r ? ' on' : ''}" data-ar="rar" data-id="${AR.rar === r ? -1 : r}" style="--gc:${RARITY[r].col}"><i></i>${RARITY[r].name} ${fmt(cnt(r))}</button>`).join('')}</div>` : ''}
  <div class="ar-tools">
    <select data-ar="worn"><option value="all" ${AR.worn === 'all' ? 'selected' : ''}>Worn and spare</option><option value="free" ${AR.worn === 'free' ? 'selected' : ''}>Spare only</option><option value="worn" ${AR.worn === 'worn' ? 'selected' : ''}>Worn only</option></select>
    <select data-ar="sort"><option value="rar" ${AR.sort === 'rar' ? 'selected' : ''}>Best first</option><option value="new" ${AR.sort === 'new' ? 'selected' : ''}>Newest first</option><option value="plus" ${AR.sort === 'plus' ? 'selected' : ''}>Most reforged</option></select>
    <span class="ar-gap"></span>
    <button class="btn sm" data-ar="equipall" title="Every commander at home picks their best gear, Legendary commanders first">⛨ Auto-equip all</button>
    ${nUn ? `<button class="btn ghost sm" data-ar="uncraftall" title="Every crafted piece shown that is spare and unlocked goes back into its materials and gold">⟲ Uncraft ${fmt(nUn)}</button>` : ''}
    ${nSv ? `<button class="btn ghost sm" data-ar="salvageall" title="Every piece shown that is spare, unlocked and not crafted">Salvage ${fmt(nSv)}</button>` : ''}
  </div>
  <details class="ar-auto" ${AR.openRules ? 'open' : ''}><summary><b>Auto-salvage</b> <span class="dim small">${arOn() ? `new camp and Forge pieces: ${R.rar.map((on, r) => on ? RARITY[r].name : '').filter(Boolean).join(', ')}` : 'off'}</span></summary>
    <div class="ar-rules">${rules}</div>
    <div class="ar-rules"><label class="ar-chk"><input type="checkbox" data-ar="keepsets" ${R.sets ? 'checked' : ''}>Keep set pieces</label><label class="ar-chk"><input type="checkbox" data-ar="keepups" ${R.ups ? 'checked' : ''}>Keep upgrades for any commander</label></div>
    <div class="dim small">Locked, worn, crafted and Road pieces are never auto-salvaged.</div>
    ${nRule ? `<button class="btn ghost sm" data-ar="applyrules" style="margin-top:6px">Salvage the ${fmt(nRule)} spare piece${nRule === 1 ? '' : 's'} that match now</button>` : ''}
  </details>
  <div class="ar-grid">${shown.length ? shown.map(arTile).join('') : `<div class="dim small ar-empty">${all.length ? 'Nothing matches.' : 'No gear yet. Camps drop it; the Forge and the Crafting bench make it.'}</div>`}</div>
  ${list.length > shown.length ? `<button class="btn ghost sm ar-more" data-ar="more">Show ${Math.min(60, list.length - shown.length)} more (${fmt(list.length - shown.length)} left)</button>` : ''}
</div>`;
}
function openArmory(slot) {
  if (slot) AR.slot = slot;
  let el = document.getElementById('armory');
  if (!el) { el = document.createElement('div'); el.id = 'armory'; document.body.appendChild(el); }
  const old = el.querySelector('.ar-card'), top = old ? old.scrollTop : 0;
  el.innerHTML = armoryHTML(); el.classList.remove('hidden'); const cd = el.querySelector('.ar-card'); if (cd) cd.scrollTop = top;
}
const closeArmory = () => { const el = document.getElementById('armory'); if (el) el.classList.add('hidden'); };
const armoryOpen = () => { const el = document.getElementById('armory'); return !!el && !el.classList.contains('hidden'); };
function arTotals(list) { const v = { mats: {}, res: {} }; for (const it of list) { const s = salvageValue(it); for (const k in s) v.res[k] = (v.res[k] || 0) + Math.round(s[k]); } return v; }

function arAct(a, id, el) {
  const redraw = () => { openArmory(); if (typeof renderPanel === 'function') try { renderPanel(); } catch (e) { } };
  switch (a) {
    case 'close': closeArmory(); return;
    case 'bench': closeArmory(); openBench(AR.slot !== 'all' ? AR.slot : undefined); return;
    case 'slot': AR.slot = id; AR.show = 60; break;
    case 'rar': AR.rar = +id; AR.show = 60; break;
    case 'more': AR.show += 60; break;
    case 'lock': { const it = itemById(+id); if (it) it.lock = !it.lock; break; }
    case 'studio': closeArmory(); openStudio(id); if (typeof CS !== 'undefined') { CS.pane = 'gear'; renderStudio(); } return;
    case 'uncraft': { const it = itemById(+id), v = it && uncraftValue(it); if (!uncraft(+id)) notify(`Uncrafted into ${uncraftText(v.mats, v.res)}.`, 'good'); break; }
    case 'salvage': { const it = itemById(+id); if (!it || (it.rar >= 3 && !confirm(`Salvage ${it.name}? It cannot be undone.`))) break; const r = arSalvage([it]); if (r.n) notify(`Salvaged: ${uncraftText(r.mats, r.res)}.`, 'good'); break; }
    case 'equipall': { const r = autoEquipAll(); notify(`${r.heroes} commander${r.heroes === 1 ? '' : 's'} equipped${r.away ? ` · ${r.away} away, not changed` : ''}.`, 'good'); break; }
    case 'uncraftall': { const list = arList().filter(it => canUncraft(it) && !it.lock); if (!list.length) break;
      if (!confirm(`Uncraft ${fmt(list.length)} crafted piece${list.length === 1 ? '' : 's'}? Each goes back into the materials and gold it cost.`)) break;
      const mats = {}, res = {}; for (const it of list) { const v = uncraftValue(it); for (const k in v.mats) mats[k] = (mats[k] || 0) + v.mats[k]; for (const k in v.res) res[k] = (res[k] || 0) + v.res[k]; uncraft(it.id); }
      notify(`${fmt(list.length)} uncrafted: ${uncraftText(mats, res)}.`, 'good'); break; }
    case 'salvageall': case 'applyrules': {
      const list = a === 'applyrules' ? gearState().items.filter(arMatches) : arList().filter(it => !it.by && !it.lock && !it.crafted); if (!list.length) break;
      const t = arTotals(list), top = Math.max(...list.map(i => i.rar));
      if (!confirm(`Salvage ${fmt(list.length)} piece${list.length === 1 ? '' : 's'}${top >= 3 ? `, ${RARITY[top].name} included` : ''}? Returns about ${uncraftText({}, t.res)} plus materials. It cannot be undone.`)) break;
      const r = arSalvage(list); notify(`${fmt(r.n)} salvaged: ${uncraftText(r.mats, r.res)}.`, 'good'); break; }
    default: return;
  }
  if (window.Sound && /uncraft|salvage|applyrules/.test(a)) Sound.play('build');
  redraw();
}
document.addEventListener('click', e => {
  const host = document.getElementById('armory'); if (!host || host.classList.contains('hidden')) return;
  if (e.target === host) { closeArmory(); return; }
  const b = e.target.closest('[data-ar]'); if (!b || !host.contains(b) || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
  e.preventDefault(); arAct(b.dataset.ar, b.dataset.id, b);
});
document.addEventListener('change', e => {
  const b = e.target.closest && e.target.closest('#armory [data-ar]'); if (!b) return; const R = arRules();
  if (b.dataset.ar === 'worn') AR.worn = b.value; else if (b.dataset.ar === 'sort') AR.sort = b.value;
  else if (b.dataset.ar === 'rule') R.rar[+b.dataset.id] = b.checked; else if (b.dataset.ar === 'keepsets') R.sets = b.checked; else if (b.dataset.ar === 'keepups') R.ups = b.checked;
  else return;
  AR.openRules = /rule|keep/.test(b.dataset.ar) || AR.openRules; AR.show = 60; openArmory();
});
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('ar-auto')) AR.openRules = e.target.open; }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && armoryOpen()) { closeArmory(); e.stopPropagation(); } }, true);
