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
  if (!CITY_SUBS.some(([k]) => k === UI.csub)) UI.csub = 'home';
  const nav = `<div class="subnav citynav">${CITY_SUBS.map(([k, n]) => `<button class="${UI.csub === k ? 'on' : ''}" data-csub="${k}">${n}${citySubBadge(k)}</button>`).join('')}</div>`;
  return nav + citySubHTML(UI.csub);
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-csub]'); if (b) { UI.csub = b.dataset.csub; renderPanel(true); $('#tabBody').scrollTop = 0; return; }
  const a = e.target.closest('[data-cdef-army]'); if (a) { UI.asub = 'defend'; setTab('army'); return; }
  // collapsible groups: the state lives in UI.cOpen so re-renders keep it
  const s = e.target.closest('details[data-fold] > summary'); if (!s) return;
  e.preventDefault(); const d = s.parentElement; UI.cOpen ||= {}; UI.cOpen[d.dataset.fold] = !d.open; renderPanel(true);
});

/* Tours: find the sub-tab (and open the group) holding an element a tour points at. */
const _csubTried = {};
function revealCity(sel) {
  const cur = document.querySelector(sel);
  if (cur) { const d = cur.closest('details[data-fold]:not([open])'); if (d) { UI.cOpen ||= {}; UI.cOpen[d.dataset.fold] = true; renderPanel(true); return document.querySelector(sel); } return cur; }
  if (UI.tab !== 'city' || (_csubTried[sel] && performance.now() - _csubTried[sel] < 2000)) return null;
  _csubTried[sel] = performance.now();
  const t = document.createElement('template');
  for (const [k] of CITY_SUBS) {
    if (k === UI.csub) continue;
    t.innerHTML = citySubHTML(k);
    if (t.content.querySelector(sel)) { UI.csub = k; renderPanel(true); return revealCity(sel); }
  }
  return null;
}
