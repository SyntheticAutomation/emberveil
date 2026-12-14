/* Emberveil — the Army tab in three sub-tabs, so it stays short:
   Train  — troops at home, the training queue and training cards, auto-training (the Muster)
   Healing — the Healing Halls: wounded troops, beds and healing
   Defend — the garrison report: strengths, weaknesses and armies marching on Aurelholt
   Field  — armies in the field, auto-expeditions and the War Ledger summary
   It replaces the stacked Army tab; each piece is still drawn by the module that owns it. */

const ARMY_SUBS = [
  ['train', '⚒ Train'],
  ['heal', '✚ Healing'],
  ['defend', '🛡 Defend'],
  ['field', '⚔ Field'],
];
// the base Army tab draws the garrison and training first, then "Field Armies": split it there
function armyParts() {
  const h = armyTabP(), at = h.indexOf('<div class="sect">Field Armies');
  return at < 0 ? { home: h, field: '' } : { home: h.slice(0, at), field: h.slice(at) };
}
function armyBadge(k) {
  if (k === 'defend') { const n = incomingArmies().length; return n ? ` <span class="abadge bad">${n}</span>` : ''; }
  if (k === 'field') { const n = G.marches.filter(m => m.owner === 'you').length; return n ? ` <span class="abadge">${n}</span>` : ''; }
  if (k === 'train') return G.q.train ? ' <span class="abadge">●</span>' : '';
  if (k === 'heal') { const w = typeof woundedTotal === 'function' ? woundedTotal() : 0; return w ? ` <span class="abadge">${fmt(w)}</span>` : ''; }
  return '';
}
TABS.army = function () {
  if (!ARMY_SUBS.some(([k]) => k === UI.asub)) UI.asub = 'train';
  const nav = `<div class="subnav armynav">${ARMY_SUBS.map(([k, n]) => `<button class="${UI.asub === k ? 'on' : ''}" data-asub="${k}">${n}${armyBadge(k)}</button>`).join('')}</div>`;
  const P = armyParts();
  if (UI.asub === 'heal') return nav + infirmaryCard();
  if (UI.asub === 'defend') return nav + garrisonHTML();
  if (UI.asub === 'field') return nav + wlPeekHTML() + expedCardHTML() + P.field;
  return nav + musterHTML() + P.home;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-asub]'); if (!b) return; UI.asub = b.dataset.asub; renderPanel(true); });
