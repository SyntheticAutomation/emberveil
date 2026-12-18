/* =====================================================================
   ⛺ Find a camp: a button on the map. Pick a level with the slider and
   the camera flies to a camp of that level inside the land you have
   explored. If none is there, one rises at a random explored spot.
   ===================================================================== */
const CF_COOLDOWN = 20;   // seconds of play between camps raised this way

// a random explored, open spot (the fog map: G.explored, FOG x FOG cells over the world)
function exploredSpot() {
  const cs = WORLD / FOG, cells = [];
  for (let k = 0; k < G.explored.length; k++) if (G.explored[k]) cells.push(k);
  if (!cells.length) return null;
  for (let tries = 0; tries < 60; tries++) {
    const k = cells[(Math.random() * cells.length) | 0], x = (k % FOG + Math.random()) * cs, y = (Math.floor(k / FOG) + Math.random()) * cs;
    const p = findLand((xx, yy) => clearOf(xx, yy, 40, 60) && G.explored[Math.floor(yy / cs) * FOG + Math.floor(xx / cs)], { cx: x, cy: y, rad: 40 });
    if (p) return p;
  }
  return null;
}
const isExplored = (x, y) => { const cs = WORLD / FOG; return !!G.explored[Math.floor(y / cs) * FOG + Math.floor(x / cs)]; };

// a free camp of this level in explored land, or a new one; returns { camp, made } or { why }
function findCamp(lvl) {
  lvl = clamp(Math.round(lvl), 1, CAMP_MAX);
  const taken = new Set(G.marches.filter(m => m.owner === 'you').map(m => m.tId));
  const have = G.camps.filter(c => c.lvl === lvl && !c.wonder && !c.rift && !taken.has(c.id) && isExplored(c.x, c.y));
  if (have.length) return { camp: have[(Math.random() * have.length) | 0], made: false };
  if (G.t < (G.cfNext || 0)) return { why: `The marauders are regrouping. Try again in ${fmtT(G.cfNext - G.t)}.` };
  if (G.camps.length >= CAMP_N + 40) return { why: 'The wilds are full of camps already. Clear a few first.' };
  const p = exploredSpot(); if (!p) return { why: 'No open land in the area you have explored. Raise the Skywatch Spire to see further.' };
  const c = spawnCamp(lvl, p); if (!c) return { why: 'No room for a camp there.' };
  G.cfNext = G.t + CF_COOLDOWN; return { camp: c, made: true };
}
function goToCamp(c) {
  UI.sel = { kind: 'camp', id: c.id }; R.cam.tx = c.x; R.cam.ty = c.y; R.cam.tz = Math.max(R.cam.tz || 1, 1.2); renderInspect();
}

// the button under the map lenses, and its small popover
(function () {
  const btn = document.createElement('button'); btn.id = 'cfBtn'; btn.title = 'Find a marauder camp of the level you choose';
  btn.innerHTML = '<span>⛺</span><em>Find a camp</em>';
  const pop = document.createElement('div'); pop.id = 'cfPop'; pop.className = 'glass hidden';
  const add = () => { const bar = document.getElementById('lensbar'); if (!bar || !document.body) return setTimeout(add, 200); bar.appendChild(btn); document.body.appendChild(pop); }; add();
  const lv = () => { const s = G.cfLvl || (typeof fairCampLvl === 'function' ? fairCampLvl() : 1); return clamp(s, 1, CAMP_MAX); };
  function render() {
    const L = lv(), fair = typeof fairCampLvl === 'function' ? fairCampLvl() : 0, n = G.camps.filter(c => c.lvl === L && isExplored(c.x, c.y)).length;
    pop.innerHTML = `<div class="row sp"><b>⛺ Find a camp</b><button class="btn ghost xs" data-cf="x">✕</button></div>
      <div class="row sp mt"><span>Level</span><b id="cfL" style="font-size:18px;color:#f2c14e">${L}</b></div>
      <input type="range" min="1" max="${CAMP_MAX}" value="${L}" data-cf="lvl" style="width:100%">
      <div class="dim small" id="cfN">${n ? `${n} in the land you have explored` : 'None in the land you have explored: one will rise there'}${fair ? ` · your army comfortably beats up to Lv ${fair}` : ''}</div>
      <div class="row end mt"><button class="btn" data-cf="go">Take me there ›</button></div><div class="small mt" id="cfWhy" style="color:#ff9a8a"></div>`;
  }
  btn.addEventListener('click', e => { e.stopPropagation(); if (!G) return; if (pop.classList.contains('hidden')) { render(); pop.classList.remove('hidden'); } else pop.classList.add('hidden'); });
  pop.addEventListener('input', e => { if (e.target.dataset.cf !== 'lvl') return; G.cfLvl = +e.target.value; const L = G.cfLvl, n = G.camps.filter(c => c.lvl === L && isExplored(c.x, c.y)).length;
    pop.querySelector('#cfL').textContent = L; pop.querySelector('#cfN').textContent = (n ? `${n} in the land you have explored` : 'None in the land you have explored: one will rise there') + (typeof fairCampLvl === 'function' ? ` · your army comfortably beats up to Lv ${fairCampLvl()}` : ''); });
  pop.addEventListener('click', e => { const b = e.target.closest('[data-cf]'); if (!b) return; e.stopPropagation();
    if (b.dataset.cf === 'x') return pop.classList.add('hidden');
    if (b.dataset.cf === 'go') { const r = findCamp(lv()); if (r.why) { pop.querySelector('#cfWhy').textContent = r.why; return; } pop.classList.add('hidden'); goToCamp(r.camp); notify(r.made ? `A Lv ${r.camp.lvl} marauder camp rises in the land you have explored.` : `A Lv ${r.camp.lvl} marauder camp, found.`, 'good'); }
  });
  window.CampFinder = { open: () => { if (pop.classList.contains('hidden')) btn.click(); }, close: () => pop.classList.add('hidden'), render };
})();
