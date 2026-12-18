/* =====================================================================
   Deposit levels: every gathering node has a level, 1 to 100, like the
   marauder camps. Higher levels hold far more (about lvl^1.3) and gather
   faster (+3% per level). You can gather a deposit up to your City Level.
   Levels follow the land: richer deposits lie farther from your city.
   ⛏ Find a deposit (under the map lenses) finds or raises one of the
   resource and level you choose in the land you have explored.
   ===================================================================== */
const NODE_MAX = 100, NF_COOLDOWN = 20;
const NODE_BASE = { food: 7000, wood: 7000, stone: 6000, gold: 2500 };
const nodeAmount = (type, L) => Math.round(NODE_BASE[type] * Math.pow(Math.max(1, L), 1.3) / 100) * 100;
const nodeRateMul = L => 1 + .03 * (Math.max(1, L || 1) - 1);
const gatherCap = () => clamp(G.b.keep, 1, NODE_MAX);   // the highest deposit level you can gather
const nodeName = n => `${NODE_NAME[n.type]} · Lv ${n.lvl || 1}`;
// a level for a deposit at this spot: like camps, richer the farther it lies from your city
function nodeLvlAt(x, y) {
  const me = player(); if (!me) return 1; const d = dist(x, y, me.x, me.y), top = Math.max(3, Math.min(NODE_MAX, G.b.keep + 6));
  return clamp(Math.round(1 + d / 210 * (top / 10) + (Math.random() * 2 - 1)), 1, top);
}
// spawnNode(type, at, lvl): every deposit gets a level and an amount to match
{ const _sn = spawnNode; spawnNode = function (type, at, lvl) {
    const n = _sn(type, at); if (!n) return n;
    n.lvl = clamp(Math.round(lvl || nodeLvlAt(n.x, n.y)), 1, NODE_MAX);
    n.max = n.amount = Math.round(nodeAmount(n.type, n.lvl) * (.85 + Math.random() * .3) / 100) * 100; return n;
  }; }
// older saves: deposits without a level get one from where they lie
function ensureNodeLevels() { if (!G || !G.nodes) return; for (const n of G.nodes) if (!n.lvl) { n.lvl = nodeLvlAt(n.x, n.y); const a = nodeAmount(n.type, n.lvl); n.max = Math.max(n.max || 0, a); n.amount = Math.max(n.amount, Math.round(a * .9)); } }
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); ensureNodeLevels(); }; }

// a free deposit of this resource and level in explored land, or a new one; returns { node, made } or { why }
function findNode(type, lvl) {
  lvl = clamp(Math.round(lvl), 1, NODE_MAX); if (!RES.includes(type)) type = 'food';
  if (lvl > gatherCap()) return { why: `You can gather deposits up to your City Level (${gatherCap()}).` };
  const taken = new Set(G.marches.filter(m => m.owner === 'you').map(m => m.tId));
  const have = G.nodes.filter(n => n.type === type && n.lvl === lvl && !n.occupied && !taken.has(n.id) && isExplored(n.x, n.y));
  if (have.length) { const me = player(); return { node: have.sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y))[0], made: false }; }
  if (G.t < (G.nfNext || 0)) return { why: `Your prospectors are out. Try again in ${fmtT(G.nfNext - G.t)}.` };
  if (G.nodes.length >= NODE_N + 40) return { why: 'The land is crowded with deposits already. Gather a few first.' };
  const p = exploredSpot(); if (!p) return { why: 'No open land in the area you have explored. Raise the Skywatch Spire to see further.' };
  const n = spawnNode(type, p, lvl); if (!n) return { why: 'No room for a deposit there.' };
  G.nfNext = G.t + NF_COOLDOWN; return { node: n, made: true };
}
function goToNode(n) { UI.sel = { kind: 'node', id: n.id }; R.cam.tx = n.x; R.cam.ty = n.y; R.cam.tz = Math.max(R.cam.tz || 1, 1.2); renderInspect(); }

// ---------- ⛏ Find a deposit: button and popover under the map lenses ----------
(function () {
  const btn = document.createElement('button'); btn.id = 'nfBtn'; btn.title = 'Find a gathering deposit of the resource and level you choose';
  btn.innerHTML = '<span>⛏</span><em>Find a deposit</em>';
  const pop = document.createElement('div'); pop.id = 'nfPop'; pop.className = 'glass hidden';
  const add = () => { const cf = document.getElementById('cfBtn'); if (!cf || !document.body) return setTimeout(add, 300); cf.insertAdjacentElement('afterend', btn); document.body.appendChild(pop); }; add();
  const st = () => (G.nf ||= { type: 'food', lvl: 0 });
  const lv = () => clamp(st().lvl || gatherCap(), 1, gatherCap());
  const countText = () => { const S = st(), L = lv(), n = G.nodes.filter(x => x.type === S.type && x.lvl === L && !x.occupied && isExplored(x.x, x.y)).length; return `${n ? `${n} free in the land you have explored` : 'None in the land you have explored: one will be found there'} · holds about ${fmt(nodeAmount(S.type, L))}, gathers ×${nodeRateMul(L).toFixed(2)}`; };
  function render() {
    const S = st(), L = lv();
    pop.innerHTML = `<div class="row sp"><b>⛏ Find a deposit</b><button class="btn ghost xs" data-nf="x">✕</button></div>
      <div class="cpol mt">${RES.map(r => `<button class="tchip ${S.type === r ? 'on' : ''}" data-nf="type" data-v="${r}">${ic(r)} ${RES_NAME[r]}</button>`).join('')}</div>
      <div class="row sp mt"><span>Level</span><b id="nfL" style="font-size:18px;color:#f2c14e">${L}</b></div>
      <input type="range" min="1" max="${gatherCap()}" value="${L}" data-nf="lvl" style="width:100%">
      <div class="dim small" id="nfN">${countText()}</div>
      <div class="dim small">You can gather deposits up to your City Level (${gatherCap()}).</div>
      <div class="row end mt"><button class="btn" data-nf="go">Take me there ›</button></div><div class="small mt" id="nfWhy" style="color:#ff9a8a"></div>`;
  }
  btn.addEventListener('click', e => { e.stopPropagation(); if (!G) return; if (window.CampFinder) CampFinder.close(); if (pop.classList.contains('hidden')) { render(); pop.classList.remove('hidden'); } else pop.classList.add('hidden'); });
  pop.addEventListener('input', e => { if (e.target.dataset.nf !== 'lvl') return; st().lvl = +e.target.value; pop.querySelector('#nfL').textContent = lv(); pop.querySelector('#nfN').textContent = countText(); });
  pop.addEventListener('click', e => { const b = e.target.closest('[data-nf]'); if (!b) return; e.stopPropagation(); const a = b.dataset.nf;
    if (a === 'x') return pop.classList.add('hidden');
    if (a === 'type') { st().type = b.dataset.v; return render(); }
    if (a === 'go') { const r = findNode(st().type, lv()); if (r.why) { pop.querySelector('#nfWhy').textContent = r.why; return; } pop.classList.add('hidden'); goToNode(r.node); notify(r.made ? `Prospectors found a Lv ${r.node.lvl} ${NODE_NAME[r.node.type]} in the land you have explored.` : `A Lv ${r.node.lvl} ${NODE_NAME[r.node.type]}.`, 'good'); }
  });
  window.NodeFinder = { open: () => { if (pop.classList.contains('hidden')) btn.click(); }, close: () => pop.classList.add('hidden'), render };
})();
