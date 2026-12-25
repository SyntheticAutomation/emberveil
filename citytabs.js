/* Emberveil — the City tab in four sub-tabs, so it stays short:
   Overview  — Aurelholt at a glance: Age, production, nation, peace, builders, speedups
   Buildings — every building, in collapsible groups by class
   Plan      — the construction plan and the royal administrator
   Defense   — raid protection, the Royal Vault and the Healing Halls
   Each piece is still drawn by the module that owns it. Collapsible groups
   (<details data-fold>) keep their open/closed state in UI.cOpen. */

const CITY_SUBS = [
  ['home', '♜ Overview'],
  ['build', '⚒ Buildings'],
  ['plan', '📜 Plan'],
  ['def', '🛡 Defense'],
];
function citySubBadge(k) {
  if (k === 'home') { const idle = builderSlots() - buildQueues().length, C = ensureCity(); return idle > 0 && !C.plan.length && !C.admin.on ? ' <span class="abadge">●</span>' : ''; }
  if (k === 'build') { const n = BIDS.filter(canUpgrade).length; return n ? ` <span class="abadge grn">${n}</span>` : ''; }
  if (k === 'plan') { const n = ensureCity().plan.length; return n ? ` <span class="abadge">${n}</span>` : ''; }
  if (k === 'def') { const V = typeof ensureVault === 'function' ? ensureVault() : null; return V && (V.breached || (G.b.vault && V.integrity < 60)) ? ' <span class="abadge bad">!</span>' : ''; }
  return '';
}
function citySubHTML(k) {
  if (k === 'build') return cityBuildingsHTML();
  if (k === 'plan') return cityPlanHTML() + cityAdminHTML();
  if (k === 'def') return (typeof vaultCardHTML === 'function' ? vaultCardHTML() : '') + `<div class="card small row sp cdefgo"><span>🛡 Garrison report and incoming armies</span><button class="btn ghost xs" data-cdef-army="1">Army ›</button></div>`;
  return cityHeroHTML() + (typeof nationCityLine === 'function' ? nationCityLine() : '') + cityBuildersHTML() + (typeof spdCardHTML === 'function' ? spdCardHTML() : '');
}
TABS.city = function () {
  if (!CITY_SUBS.some(([k]) => k === UI.citysub)) UI.citysub = 'home';
  const nav = `<div class="subnav citynav">${CITY_SUBS.map(([k, n]) => `<button class="${UI.citysub === k ? 'on' : ''}" data-csub="${k}">${n}${citySubBadge(k)}</button>`).join('')}</div>`;
  return nav + citySubHTML(UI.citysub);
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-csub]'); if (b) { UI.citysub = b.dataset.csub; renderPanel(true); $('#tabBody').scrollTop = 0; return; }
  const a = e.target.closest('[data-cdef-army]'); if (a) { UI.asub = 'defend'; setTab('army'); return; }
  // collapsible groups: the state lives in UI.cOpen so re-renders keep it
  const s = e.target.closest('details[data-fold] > summary'); if (!s) return;
  e.preventDefault(); const d = s.parentElement; UI.cOpen ||= {}; UI.cOpen[d.dataset.fold] = !d.open; renderPanel(true);
});

/* Tours: find the sub-tab (and open the folding group) holding an element a tour points at.
   Works on every tab with sub-tabs: the tab, the UI key holding its sub-tab, and the list. */
const SUBTABS = () => ({ city: ['citysub', CITY_SUBS], army: ['asub', ARMY_SUBS], guide: ['gsub', GUIDE_SUBS] });
document.addEventListener('click', e => { const b = e.target.closest('[data-gsub]'); if (!b) return; UI.gsub = b.dataset.gsub; renderPanel(true); $('#tabBody').scrollTop = 0; });
const _subTried = {};
function revealCity(sel) {
  const cur = document.querySelector(sel);
  if (cur) { const d = cur.closest('details[data-fold]:not([open])'); if (d) { UI.cOpen ||= {}; UI.cOpen[d.dataset.fold] = true; renderPanel(true); return document.querySelector(sel); } return cur; }
  const reg = SUBTABS()[UI.tab], tk = UI.tab + '|' + sel;
  if (!reg || (_subTried[tk] && performance.now() - _subTried[tk] < 2000)) return null;
  _subTried[tk] = performance.now();
  const [key, subs] = reg, was = UI[key], t = document.createElement('template');
  for (const [k] of subs) {
    if (k === was) continue;
    UI[key] = k; t.innerHTML = TABS[UI.tab]();
    if (t.content.querySelector(sel.replace(/^#tabBody\s+/, '') || sel)) { renderPanel(true); return revealCity(sel); }   // the template is the panel's inside: drop a #tabBody prefix
  }
  UI[key] = was; return null;
}
