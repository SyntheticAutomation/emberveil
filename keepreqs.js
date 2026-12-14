/* =====================================================================
   Keep prerequisites beyond buildings.
   To enter each new Age the Keep also needs deeds: an army of a certain
   size, research finished, and marauder camps beaten. Shown beside the
   building gates on the City overview and in the Keep's card.
   ===================================================================== */
const AGE_DEEDS = {
  settlement: { troops: 1500, research: 4, camps: 10 },
  kingdoms: { troops: 10000, research: 15, camps: 50 },
  discovery: { troops: 40000, research: 35, camps: 150 },
  empires: { troops: 100000, research: 60, camps: 400 },
  ascendancy: { troops: 250000, research: 90, camps: 800 },
  legacy: { troops: 500000, research: 120, camps: 1500 },
};
const DEED_INFO = {
  troops: { icon: '⚔', name: 'Army', what: n => `${fmt(n)} troops (at home and marching)` },
  research: { icon: '📜', name: 'Research', what: n => `${n} research done (Atlas discoveries and tech levels)` },
  camps: { icon: '⛺', name: 'Camps beaten', what: n => `${fmt(n)} marauder camps beaten` },
};
function deedHave(k) {
  if (k === 'troops') return sum(G.troops) + G.marches.filter(m => m.owner === 'you').reduce((a, m) => a + sum(m.troops || {}), 0);
  if (k === 'research') return Object.keys((G.atlas && G.atlas.done) || {}).length + Object.values(G.tech || {}).reduce((a, b) => a + b, 0);
  if (k === 'camps') return (G.prog && G.prog.stats && G.prog.stats.campWins) || 0;
  return 0;
}
// the deeds the Keep needs to leave level L (empty inside an Age)
function deedsFor(L) { const nxt = AGES.find(a => a.from === L + 1); return nxt && AGE_DEEDS[nxt.id] ? Object.entries(AGE_DEEDS[nxt.id]) : []; }
{ const _kb = keepBlocker; keepBlocker = function () {
    const b = _kb(); if (b) return b;
    for (const [k, n] of deedsFor(G.b.keep)) if (deedHave(k) < n) return DEED_INFO[k].what(n);
    return null;
  };
}
const deedsHTML = L => deedsFor(L).map(([k, n]) => { const h = deedHave(k), ok = h >= n; return `<span class="${ok ? 'ok' : ''}" title="${DEED_INFO[k].what(n)}">${ok ? '✓' : '○'} ${DEED_INFO[k].icon} ${DEED_INFO[k].name} ${fmt(Math.min(h, n))}/${fmt(n)}</span>`; }).join('');
