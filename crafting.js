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
  it.crafted = true; G.prog.stats.crafted = (G.prog.stats.crafted || 0) + 1;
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

/* ---------- the bench ---------- */
const CB2 = { slot: 'armor', load: {}, last: null };
function benchHTML() {
  const M = matState(), load = CB2.load, n = Object.values(load).reduce((a, b) => a + b, 0), odds = craftOdds(load), st = craftSet(load), c = craftCost();
  const pc = v => v >= .995 ? '100%' : v < .005 ? '0%' : Math.round(v * 100) + '%';
  return `<div class="cb2-card"><div class="row sp"><div><div class="h big">⚒ Crafting bench</div><div class="dim small">Turn the spoils of marauder bands into equipment for your commanders.</div></div><button class="btn ghost sm" data-cb2="close">✕</button></div>
    <div class="sect">1 · What to make</div>
    <div class="cb2-slots">${Object.entries(GSLOT).map(([s, S]) => `<button class="cb2-slot ${CB2.slot === s ? 'on' : ''}" data-cb2="slot" data-v="${s}"><span>${S.icon}</span>${S.name}<small>${{ weapon: 'attack', armor: 'defense & health', helm: 'health, morale, abilities', standard: 'march, load, XP' }[s]}</small></button>`).join('')}</div>
    <div class="sect">2 · Materials <span class="dim small">(${n}/${CRAFT_MAX})</span></div>
    <div class="cb2-mats">${Object.entries(MATS).map(([k, m]) => { const have = M[k] || 0, put = load[k] || 0; return `<div class="cb2-mat ${have ? '' : 'none'}" style="--mc:${m.col}">
      <div class="cb2-mi">${m.icon}</div><div class="grow"><b>${m.name}</b><div class="dim small">${have} in store · from ${BANDS[m.band] ? BANDS[m.band].name : m.band}${m.set ? ` · leans ${GSETS[m.set].name}` : ' · pure quality'}</div></div>
      <div class="cb2-ctl"><button class="btn ghost xs" data-cb2="sub" data-v="${k}" ${put ? '' : 'disabled'}>−</button><b>${put}</b><button class="btn ghost xs" data-cb2="add" data-v="${k}" ${put < have && n < CRAFT_MAX ? '' : 'disabled'}>+</button></div></div>`; }).join('')}</div>
    <div class="sect">3 · What you'll get</div>
    <div class="cb2-odds">${GRAR.map((R, i) => `<div style="flex:${Math.max(.0001, odds[i])}" class="r${i}" title="${R.name} ${pc(odds[i])}"></div>`).join('')}</div>
    <div class="cb2-oddl">${GRAR.map((R, i) => `<span class="r${i}t">${R.name} <b>${pc(odds[i])}</b></span>`).join('')}</div>
    <div class="small mt">${st ? `<b>${Math.round(st.chance * 100)}%</b> chance of an <b>${GSETS[st.set].name}</b> set piece (Tempered or better): ${GSETS[st.set].text2}.` : 'Put in 3 or more of one material to steer the piece toward its set.'} · ${Math.round(MASTERWORK * 100)}% chance of a <b>Masterwork</b> (one rarity higher).</div>
    <div class="row sp mt"><span>${costHTML(c)}</span><span class="row" style="gap:6px"><button class="btn ghost sm" data-cb2="best">Fill with my best</button><button class="btn sm" data-cb2="craft" ${n && afford(c) ? '' : 'disabled'}>⚒ Craft ${GSLOT[CB2.slot].name.toLowerCase()}</button></span></div>
    ${CB2.last ? `<div class="cb2-last ${CB2.last.master ? 'master' : ''}">${CB2.last.master ? '✨ <b>Masterwork!</b> ' : ''}You made <b style="color:${['#c8c8c8', '#8fd16a', '#5aa9ff', '#b88cff', '#ffa94d'][CB2.last.it.rar]}">${esc(CB2.last.it.name)}</b> (${GRAR[CB2.last.it.rar].name}). Equip it on a commander in the Heroes tab → Studio → Armory.</div>` : ''}
    <div class="dim small mt">Materials come from beating marauder camps (each band leaves its own), from Iron, Gold and Ember chests, and from salvaging gear you don't need.</div></div>`;
}
function openBench(slot) {
  if (slot) CB2.slot = slot; let el = document.getElementById('craftBench');
  if (!el) { el = document.createElement('div'); el.id = 'craftBench'; document.body.appendChild(el); }
  el.innerHTML = benchHTML(); el.classList.remove('hidden');
}
const closeBench = () => { const el = document.getElementById('craftBench'); if (el) el.classList.add('hidden'); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cb2]'); if (!b) return; const a = b.dataset.cb2, v = b.dataset.v, M = matState(), L = CB2.load, n = Object.values(L).reduce((x, y) => x + y, 0);
  if (a === 'open') return openBench(v);
  if (a === 'close') return closeBench();
  if (a === 'slot') CB2.slot = v;
  if (a === 'add' && (L[v] || 0) < (M[v] || 0) && n < CRAFT_MAX) L[v] = (L[v] || 0) + 1;
  if (a === 'sub' && L[v]) { L[v]--; if (!L[v]) delete L[v]; }
  if (a === 'best') { CB2.load = {}; let left = CRAFT_MAX; for (const k of Object.keys(MATS).sort((x, y) => MATS[y].q - MATS[x].q)) { const t = Math.min(M[k] || 0, left); if (t) { CB2.load[k] = t; left -= t; } } }
  if (a === 'craft') { const r = craft(CB2.slot, CB2.load, null); if (r.err) notify(r.err, 'bad'); else { CB2.last = r; CB2.load = {}; if (window.Sound) Sound.play('build'); notify(`${r.master ? '✨ Masterwork! ' : ''}Crafted ${r.it.name} (${GRAR[r.it.rar].name}).`, r.it.rar >= 3 || r.master ? 'season' : 'good'); } }
  openBench();
});
