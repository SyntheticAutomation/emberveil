/* =====================================================================
   Crafting.
   Every marauder band leaves its own material when you beat it; chests
   and salvaged gear give more. At the Crafting bench you pick a slot and
   put in up to 10 materials:
   - every material raises the odds of a better rarity (Ashen Glass most),
   - three or more of one kind steer the piece toward that kind's set,
   - each craft has a 5% chance to come out a Masterwork (one rarity up).
   The odds update as you add materials, so you always see what you'll get.
   ===================================================================== */
const MATS = {
  pelt: { name: 'Wolf Pelt', icon: '🐺', band: 'wolves', q: 1, set: 'storm', col: '#a9bfd6' },
  scrap: { name: 'Goblin Scrap', icon: '⚙', band: 'goblins', q: 1, set: 'ironworks', col: '#8fd16a' },
  iron: { name: 'Orc Iron', icon: '⛓', band: 'orcs', q: 1, set: 'warden', col: '#c9774a' },
  leather: { name: 'Clan Leather', icon: '🪓', band: 'barbarians', q: 1.5, set: null, col: '#e0b25c' },
  silk: { name: 'Raider Silk', icon: '🧵', band: 'raiders', q: 1, set: 'greenwood', col: '#d0d0d0' },
  glass: { name: 'Ashen Glass', icon: '🔮', band: 'cult', q: 3, set: 'rite', col: '#b88cff' },
};
const CRAFT_MAX = 10, MASTERWORK = .05;
const craftCost = () => ({ gold: 200 + 50 * (G.b.keep || 1) });
const matState = () => (G.mats ||= Object.fromEntries(Object.keys(MATS).map(k => [k, 0])));
function giveMat(k, n) { const M = matState(); M[k] = (M[k] || 0) + n; return n; }
// rarity odds for a bench load (matches gearRarity: a uniform roll plus the bias, against fixed thresholds)
const RAR_T = [.45, .82, 1.12, 1.38];
function craftBias(load, keep = G.b.keep || 1) { return Object.entries(load).reduce((s, [k, n]) => s + MATS[k].q * n, 0) * .03 + Math.min(.15, keep * .004); }
function craftOdds(load, keep) {
  const b = craftBias(load, keep), up = t => clamp(1 - (t - b), 0, 1), p = RAR_T.map(up);
  return [1 - p[0], p[0] - p[1], p[1] - p[2], p[2] - p[3], p[3]];
}
function craftSet(load) {
  const n = Object.values(load).reduce((a, b) => a + b, 0); let best = null;
  for (const [k, c] of Object.entries(load)) if (MATS[k].set && c >= 3 && (!best || c > best.c)) best = { k, c, set: MATS[k].set };
  return best ? { set: best.set, chance: best.c / Math.max(1, n) } : null;
}
function craft(slot, load, line) {
  const n = Object.values(load).reduce((a, b) => a + b, 0), M = matState();
  if (!GSLOT[slot]) return { err: 'Choose a slot.' }; if (!n) return { err: 'Put in at least one material.' }; if (n > CRAFT_MAX) return { err: `At most ${CRAFT_MAX} materials.` };
  for (const k in load) if ((M[k] || 0) < load[k]) return { err: `Not enough ${MATS[k].name}.` };
  const c = craftCost(); if (!afford(c)) return { err: 'Not enough gold.' };
  pay(c); for (const k in load) M[k] -= load[k];
  let rar = gearRarity(craftBias(load)); const master = Math.random() < MASTERWORK; if (master) rar = Math.min(4, rar + 1);
  const it = makeItem(slot, rar, line), st = craftSet(load);
  if (st && rar >= 1 && Math.random() < st.chance) { it.set = st.set; it.name = `${GSETS[st.set].name} ${it.name.split(' ').slice(-1)[0]}`; }
  else if (it.set && !st) { /* a random set from makeItem stays */ }
  if (master) { it.master = true; it.name = 'Masterwork ' + it.name; }
  it.crafted = true; it.recipe = { mats: { ...load }, gold: c.gold }; G.prog.stats.crafted = (G.prog.stats.crafted || 0) + 1;
  return { it, master };
}

/* ---------- where materials come from ---------- */
on('campWin', ({ lvl, camp }) => {
  const B = camp && camp.band, k = Object.keys(MATS).find(m => MATS[m].band === B); if (!k) return;
  const n = giveMat(k, (1 + Math.floor(lvl / 15) + (Math.random() < .35 ? 1 : 0)) * ((BANDS[B] && BANDS[B].scrap) || 1));   // goblins hoard: double scrap
  if (typeof _spoils !== 'undefined' && _spoils) _spoils.push(`${MATS[k].icon} ${n} ${MATS[k].name}`);
});
// chests carry materials too
{ const _oc = openChest; openChest = function (kind, lvl) {
    const out = _oc(kind, lvl), add = (k, n) => { giveMat(k, n); out.push(`${MATS[k].icon} ${n} ${MATS[k].name}`); }, common = Object.keys(MATS).filter(k => k !== 'glass');
    if (kind === 'iron') add(pick(common), 2);
    if (kind === 'gold') { add(pick(common), 3); add('glass', 1); }
    if (kind === 'ember') add('glass', 3);
    return out;
  };
}
// salvage returns materials as well as resources
{ const _sv = salvage; salvage = function (itemId) {
    const it = itemById(itemId), r = it ? it.rar : 0, err = _sv(itemId); if (err) return err;
    const common = Object.keys(MATS).filter(k => k !== 'glass'); for (let i = 0; i < 1 + r; i++) giveMat(pick(common), 1); if (r >= 3) giveMat('glass', 1);
    return null;
  };
}

/* ---------- uncrafting: a crafted piece goes back into exactly what it cost ---------- */
// pieces crafted before recipes were kept get a full load back: ten of their set's material, or two of each common one
function craftRecipe(it) {
  if (it.recipe) return it.recipe;
  const setMat = it.set && Object.keys(MATS).find(k => MATS[k].set === it.set), mats = {};
  if (setMat) mats[setMat] = CRAFT_MAX; else for (const k of ['pelt', 'scrap', 'iron', 'leather', 'silk']) mats[k] = CRAFT_MAX / 5;
  return { mats, gold: craftCost().gold, est: true };
}
// what reforging it cost, step by step (+0→+1 … )
function reforgeSpent(it) { const out = {}; for (let p = 0; p < (it.plus || 0); p++) for (const [k, v] of Object.entries(reforgeCost({ ...it, plus: p }))) out[k] = (out[k] || 0) + v; return out; }
function uncraftValue(it) { const R = craftRecipe(it), res = { ...reforgeSpent(it) }; res.gold = (res.gold || 0) + R.gold; return { mats: R.mats, res, est: !!R.est }; }
const canUncraft = it => it && it.crafted && !it.by;
function uncraft(itemId) {
  const it = itemById(itemId); if (!it) return 'No such item.'; if (!it.crafted) return 'Only crafted pieces can be uncrafted.'; if (it.by) return 'Unequip it first.';
  const v = uncraftValue(it); for (const k in v.mats) giveMat(k, v.mats[k]); for (const k in v.res) G.res[k] = (G.res[k] || 0) + v.res[k];
  gearState().items.splice(gearState().items.indexOf(it), 1); G.prog.stats.uncrafted = (G.prog.stats.uncrafted || 0) + 1; return null;
}
// every unworn crafted piece (of one slot, or all): returns the totals
function uncraftAll(slot) {
  const list = gearState().items.filter(i => canUncraft(i) && !i.lock && (!slot || i.slot === slot)), mats = {}, res = {}; let est = 0;
  for (const it of list) { const v = uncraftValue(it); for (const k in v.mats) mats[k] = (mats[k] || 0) + v.mats[k]; for (const k in v.res) res[k] = (res[k] || 0) + v.res[k]; if (v.est) est++; }
  const keep = new Set(list); for (const k in mats) giveMat(k, mats[k]); for (const k in res) G.res[k] = (G.res[k] || 0) + res[k];
  const S = gearState(); S.items = S.items.filter(i => !keep.has(i)); G.prog.stats.uncrafted = (G.prog.stats.uncrafted || 0) + list.length;
  return { n: list.length, mats, res, est };
}
const uncraftText = (mats, res) => [...Object.entries(mats).filter(([, n]) => n > 0).map(([k, n]) => `${MATS[k].icon} ${fmt(n)} ${MATS[k].name}`), ...Object.entries(res).filter(([, n]) => n > 0).map(([k, n]) => `${fmt(Math.round(n))} ${k}`)].join(', ');

/* ---------- the bench ---------- */
const CB2 = { slot: 'armor', load: {}, last: null };
const loadSize = L => Object.values(L).reduce((a, b) => a + b, 0);
// the strongest load the store allows: the highest-quality materials first, up to 10
function bestLoad(M = matState()) { const L = {}; let left = CRAFT_MAX; for (const k of Object.keys(MATS).sort((x, y) => MATS[y].q - MATS[x].q)) { const t = Math.min(M[k] || 0, left); if (t) { L[k] = t; left -= t; } } return L; }
// "Any slot": the slot your armory holds the fewest pieces for
function neediestSlot() { const n = {}; for (const s in GSLOT) n[s] = 0; for (const it of gearState().items) n[it.slot]++; return Object.keys(GSLOT).sort((a, b) => n[a] - n[b])[0]; }
// what Craft all would do: full loads of the best materials (or one smaller load if a full one isn't possible), while the gold lasts
function craftAllCount(M = matState()) {
  const left = { ...M }, c = craftCost(); let gold = G.res.gold || 0, n = 0;
  for (let g = 0; g < 500; g++) { const L = bestLoad(left), k = loadSize(L); if (!k || (k < CRAFT_MAX && n) || gold < c.gold) break; for (const m in L) left[m] -= L[m]; gold -= c.gold; n++; if (k < CRAFT_MAX) break; }
  return n;
}
function craftAll(slot = CB2.slot) {
  const made = [];
  for (let g = 0; g < 500; g++) {
    const L = bestLoad(), k = loadSize(L); if (!k || (k < CRAFT_MAX && made.length)) break;
    const r = craft(slot === 'any' ? neediestSlot() : slot, L, null); if (r.err) break; made.push(r); if (k < CRAFT_MAX) break;
  }
  return made;
}
const RCOL = ['#c8c8c8', '#8fd16a', '#5aa9ff', '#b88cff', '#ffa94d'];
function benchHTML() {
  const M = matState(), load = CB2.load, n = loadSize(load), odds = craftOdds(load), st = craftSet(load), c = craftCost(), all = craftAllCount();
  const pc = v => v >= .995 ? '100%' : v < .005 ? '0%' : Math.round(v * 100) + '%', slot = CB2.slot, one = slot === 'any' ? neediestSlot() : slot;
  const L = CB2.last;
  const last = !L ? '' : L.many ? `<div class="cb2-last">Made <b>${L.many.length}</b>: ${GRAR.map((R, i) => [R, i, L.many.filter(r => r.it.rar === i).length]).filter(x => x[2]).reverse().map(([R, i, k]) => `<b style="color:${RCOL[i]}">${k} ${R.name}</b>`).join(' · ')}${L.many.some(r => r.master) ? ` · ✨ ${L.many.filter(r => r.master).length} Masterwork` : ''}.</div>`
    : `<div class="cb2-last ${L.master ? 'master' : ''}">${L.master ? '✨ <b>Masterwork!</b> ' : ''}Made <b style="color:${RCOL[L.it.rar]}">${esc(L.it.name)}</b> (${GRAR[L.it.rar].name}).</div>`;
  return `<div class="cb2-card"><div class="cb2-head"><b class="h">⚒ Crafting</b><span class="dim small" title="Materials come from marauder camps (each band its own), Iron, Gold and Ember chests, and salvaged gear.">${costHTML(c)} each</span><button class="btn ghost sm" data-cb2="close">✕</button></div>
    <div class="cb2-slots">${Object.entries(GSLOT).map(([s, S]) => `<button class="cb2-slot ${slot === s ? 'on' : ''}" data-cb2="slot" data-v="${s}" title="${{ weapon: 'Attack', armor: 'Defense and health', helm: 'Health, morale, abilities', standard: 'March, load, XP' }[s]}"><span>${S.icon}</span>${S.name}</button>`).join('')}<button class="cb2-slot ${slot === 'any' ? 'on' : ''}" data-cb2="slot" data-v="any" title="The slot your armory has the fewest pieces for"><span>✦</span>Any</button></div>
    <div class="cb2-mats">${Object.entries(MATS).map(([k, m]) => { const have = M[k] || 0, put = load[k] || 0; return `<div class="cb2-mat ${have ? '' : 'none'} ${put ? 'in' : ''}" style="--mc:${m.col}" title="${m.name}: from ${BANDS[m.band] ? BANDS[m.band].name : m.band}${m.set ? ', leans ' + GSETS[m.set].name : ', pure quality'}">
      <span class="cb2-mi">${m.icon}</span><span class="cb2-mn">${m.name}<small>${have}</small></span><span class="cb2-ctl"><button class="btn ghost xs" data-cb2="sub" data-v="${k}" ${put ? '' : 'disabled'}>−</button><b>${put}</b><button class="btn ghost xs" data-cb2="add" data-v="${k}" ${put < have && n < CRAFT_MAX ? '' : 'disabled'}>+</button></span></div>`; }).join('')}</div>
    <div class="cb2-odds">${GRAR.map((R, i) => `<div style="flex:${Math.max(.0001, odds[i])}" class="r${i}" title="${R.name} ${pc(odds[i])}"></div>`).join('')}</div>
    <div class="cb2-oddl">${GRAR.map((R, i) => `<span class="r${i}t">${R.name} <b>${pc(odds[i])}</b></span>`).join('')}</div>
    <div class="dim small cb2-note">${n}/${CRAFT_MAX} materials${st ? ` · <b>${Math.round(st.chance * 100)}%</b> ${GSETS[st.set].name} set` : ' · 3+ of one kind steers its set'} · ${Math.round(MASTERWORK * 100)}% Masterwork</div>
    ${last}
    <div class="cb2-foot"><button class="btn ghost sm" data-cb2="best">Best load</button><button class="btn sm" data-cb2="craft" ${n && afford(c) ? '' : 'disabled'}>⚒ Craft ${slot === 'any' ? GSLOT[one].name.toLowerCase() : 'one'}</button><button class="btn grn sm" data-cb2="all" ${all ? '' : 'disabled'} title="Crafts with the best materials first, ten at a time, until the materials or gold run out">⚡ Craft all${all ? ` · ${fmt(all)} ${slot === 'any' ? 'mixed' : GSLOT[slot].name.toLowerCase()}` : ''}</button></div></div>`;
}
function openBench(slot) {
  if (slot) CB2.slot = slot; let el = document.getElementById('craftBench');
  if (!el) { el = document.createElement('div'); el.id = 'craftBench'; document.body.appendChild(el); }
  const old = el.querySelector('.cb2-card'), top = old ? old.scrollTop : 0;   // redraws keep your place
  el.innerHTML = benchHTML(); el.classList.remove('hidden'); const cd = el.querySelector('.cb2-card'); if (cd) cd.scrollTop = top;
}
const closeBench = () => { const el = document.getElementById('craftBench'); if (el) el.classList.add('hidden'); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cb2]'); if (!b) return; const a = b.dataset.cb2, v = b.dataset.v, M = matState(), L = CB2.load, n = Object.values(L).reduce((x, y) => x + y, 0);
  if (a === 'open') return openBench(v);
  if (a === 'close') return closeBench();
  if (a === 'slot') CB2.slot = v;
  if (a === 'add' && (L[v] || 0) < (M[v] || 0) && n < CRAFT_MAX) L[v] = (L[v] || 0) + 1;
  if (a === 'sub' && L[v]) { L[v]--; if (!L[v]) delete L[v]; }
  if (a === 'best') CB2.load = bestLoad(M);
  if (a === 'all') { const made = craftAll(); if (!made.length) notify('Not enough materials or gold.', 'bad'); else { CB2.last = { many: made }; CB2.load = {}; if (window.Sound) Sound.play('build'); const top = Math.max(...made.map(r => r.it.rar)); notify(`Crafted ${made.length} piece${made.length > 1 ? 's' : ''}, best ${GRAR[top].name}.`, top >= 3 ? 'season' : 'good'); } }
  if (a === 'craft') { const r = craft(CB2.slot === 'any' ? neediestSlot() : CB2.slot, CB2.load, null); if (r.err) notify(r.err, 'bad'); else { CB2.last = r; CB2.load = {}; if (window.Sound) Sound.play('build'); notify(`${r.master ? '✨ Masterwork! ' : ''}Crafted ${r.it.name} (${GRAR[r.it.rar].name}).`, r.it.rar >= 3 || r.master ? 'season' : 'good'); } }
  openBench();
});
