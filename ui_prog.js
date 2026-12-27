/* Emberveil: interface for the long game. City 1-100, troop tiers, the commander
   roster with faces, the Ember Altar, talents, realm trees, the Steward's guide,
   events and the Legacy (endgame). Loaded after ui.js and replaces some tabs. */
Object.assign(UI, { csub: 'roster', rsub: 'academy', tierSel: {}, cdet: null, prom: null });
for (const t of TT) UI.trainAmt[t] ??= 100;

/* ---------- commander portraits (portrait2d.js) ---------- */
// hand-picked looks; everything else is derived from faction, rarity and a per-commander seed
const CMD_LOOK = {
  eadric: { skin: 7, hair: 'crop' }, wynn: { skin: 1 }, batu: { skin: 3, hair: 'lowtail' }, ayla: { skin: 4, head: 'hijab', headCol: '#3a6a8a' }, rhian: { skin: 0 }, cian: { skin: 6, hair: 'twists' },
  darius: { skin: 6 }, eleni: { skin: 2 }, thrainn: { skin: 0, hair: 'bald', facial: 'braided' }, ailsa: { skin: 0, hairCol: '#b0401e' }, haru: { skin: 3, eyes: 'monolid', hair: 'undercut' }, cassia: { skin: 8, hair: 'cornrows' },
  godric: { skin: 9, hair: 'buzz' }, hild: { skin: 2 }, altan: { skin: 5, hair: 'topknot', eyes: 'monolid' }, borte: { skin: 4, eyes: 'monolid', hair: 'braids' }, caerwyn: { skin: 7, marks: ['vitiligo'], hair: 'locs' },
  aoife: { skin: 0, hair: 'curls' }, bryn: { skin: 5, hair: 'fade' }, roxana: { skin: 11, head: 'headwrap', headCol: '#7a4aa0' }, nikephoros: { skin: 11 }, hallveig: { skin: 6, hair: 'braid' },
  duncan: { skin: 1, hairCol: '#b0401e' }, ragna: { skin: 0, hair: 'undercut' }, zawadi: { skin: 9, hair: 'locs', acc: ['hoops'] }, adebayo: { skin: 9, hair: 'fade', facial: 'full' },
  ysolde: { skin: 6, hair: 'long' }, corvin: { skin: 2, hair: 'sidesweep' }, maren: { skin: 5, hair: 'braid' }, oskar: { skin: 3 }, arslan: { skin: 5, facial: 'short' }, saran: { skin: 3, eyes: 'monolid' },
  saoirse: { skin: 1 }, gwilym: { skin: 8, hair: 'coils', facial: 'short' }, theodora: { skin: 8, hair: 'bun' }, kaveh: { skin: 5 }, eirikur: { skin: 7, hair: 'braids', facial: 'braided' },
  akari: { skin: 2, eyes: 'monolid', hair: 'bob' }, arjun: { skin: 6, head: 'turban', headCol: '#d4a020', facial: 'full' }, tiberius: { skin: 4 },
  sigrun: { skin: 1, hair: 'braids', hairCol: '#ecd9a8' }, khulan: { skin: 4, eyes: 'monolid', hair: 'braids' }, oktay: { skin: 5, hair: 'buzz' }, niamh: { skin: 1, hair: 'wavy', hairCol: '#b0401e' },
  emrys: { skin: 9, hair: 'locs' }, anahita: { skin: 11, hair: 'wavy', makeup: 'kohl' }, basil: { skin: 4 }, grimur: { skin: 3, hair: 'bald', facial: 'braided' }, isla: { skin: 5, hair: 'longcurls' },
  zuberi: { skin: 9, hair: 'twists' }, kenji: { skin: 3, eyes: 'monolid', hair: 'topknot' }, lumi: { skin: 0, hair: 'long', hairCol: '#ecd9a8' },
  leofric: { skin: 4 }, temurek: { skin: 5, eyes: 'monolid', hair: 'braids', marks: ['warpaint'] }, branwen: { skin: 9, hair: 'long', hairCol: '#e8e8ea' }, kassandra: { skin: 8, hair: 'longcurls' },
  asdis: { skin: 2, hair: 'braids' }, inti: { skin: 5, hair: 'long', head: 'circlet' }, meera: { skin: 6, hair: 'braid', marks: ['bindi'], acc: ['earrings', 'necklace'] }, octavia: { skin: 7, hair: 'bun', head: 'circlet' },
};
const FACTION_EYES = { reach: ['almond', 'round', 'hooded', 'downturned'], vharr: ['monolid', 'almond', 'hooded', 'upturned'], sylvan: ['round', 'almond', 'downturned', 'upturned'], dusk: ['almond', 'hooded', 'upturned'], iron: ['hooded', 'almond', 'round', 'downturned'], star: ['almond', 'round', 'upturned'], wander: ['almond', 'round', 'hooded', 'downturned', 'upturned'] };
const FACTION_DRESS = {
  reach: { tops: ['uniform', 'regal', 'armor'], outers: ['cape', 'none'], pri: '#1c2440', sec: '#12182c', trim: '#d8b04a' },
  vharr: { tops: ['tunic', 'armor', 'vest'], outers: ['bomber', 'cape'], pri: '#6a2a1e', sec: '#3a1a12', trim: '#c8843a' },
  sylvan: { tops: ['tunic', 'blouse', 'vest'], outers: ['shawl', 'none', 'cape'], pri: '#2e5a3a', sec: '#1e3a26', trim: '#d0c070' },
  dusk: { tops: ['regal', 'blouse', 'tunic'], outers: ['cape', 'shawl', 'none'], pri: '#3a2458', sec: '#22163a', trim: '#e0c070' },
  iron: { tops: ['armor', 'sweater', 'vest'], outers: ['bomber', 'none', 'cape'], pri: '#4a5662', sec: '#2a323a', trim: '#b8c4d0' },
  star: { tops: ['flight', 'uniform', 'tee'], outers: ['none', 'longcoat'], pri: '#1c3a5a', sec: '#0e1e30', trim: '#7ad0ff' },
  wander: { tops: ['vest', 'tunic', 'blouse'], outers: ['longcoat', 'shawl', 'none'], pri: '#6a5232', sec: '#3a2e1e', trim: '#d6b98c' },
};
const _cmdLook = new Map(), _faceURL = new Map();
function cmdLook(d) {
  let p = _cmdLook.get(d.id); if (p) return p;
  const PT = Portrait, r = PT.rng(PT.hashStr(d.id)), pk = a => a[(r() * a.length) | 0], L = d.look, ov = CMD_LOOK[d.id] || {}, fem = L.face === 'f';
  const skinI = ov.skin ?? Math.min(9, L.skin), dark = skinI >= 7 && skinI <= 9;
  let hair = { short: fem ? pk(['pixie', 'bob']) : dark ? pk(['fade', 'crop', 'twists']) : pk(['crop', 'buzz']), long: dark ? pk(['boxbraids', 'locs', 'long']) : fem ? pk(['long', 'wavy']) : 'lowtail', braid: 'braid', tail: fem ? 'ponytail' : 'lowtail', bun: 'bun', curls: dark ? pk(['afro', 'coils']) : 'curls' }[L.hair] || 'crop';
  const Dr = FACTION_DRESS[d.faction], spec = d.spec;
  const top = spec === 'spear' && r() < .5 ? 'armor' : pk(Dr.tops), outer = d.rarity >= 3 ? pk(['cape', ...Dr.outers]) : pk(Dr.outers);
  const head = ov.head || (d.rarity === 4 ? pk(['crown', 'circlet']) : d.rarity === 3 && r() < .35 ? 'circlet' : spec === 'siege' && r() < .3 ? 'goggles' : d.faction === 'star' && r() < .3 ? 'headset' : 'none');
  const marks = ov.marks ? [...ov.marks] : []; if (L.mark === 'scar' || L.mark === 'freckles') marks.push(L.mark);
  if (!ov.marks && d.faction === 'vharr' && r() < .25) marks.push('warpaint'); if (!ov.marks && d.faction === 'star' && r() < .2) marks.push('tattoo'); if (fem && r() < .12) marks.push('beauty');
  const facial = ov.facial || (L.mark === 'beard' ? (d.faction === 'iron' && r() < .4 ? 'braided' : pk(['full', 'short', 'short'])) : fem ? 'none' : pk(['none', 'stubble', 'none', 'mustache', 'goatee']));
  const exprs = d.trees.includes('warlord') ? ['determined', 'fierce', 'smirk'] : d.trees.includes('steward') || d.trees.includes('mystic') ? ['soft', 'serene', 'smile'] : ['soft', 'determined', 'smirk', 'neutral', 'smile'];
  p = {
    skin: PT.SKIN[skinI], face: ov.face || pk(Object.keys(PT.FACES)), soft: fem ? .75 + r() * .25 : r() * .3, eyes: ov.eyes || pk(FACTION_EYES[d.faction]),
    eyeCol: skinI >= 5 ? pk(PT.EYE_COL.slice(0, 4).concat(PT.EYE_COL[11])) : pk(PT.EYE_COL), brows: pk(fem ? ['soft', 'arched', 'angled', 'straight'] : ['straight', 'bold', 'angled', 'soft']),
    nose: dark ? pk(['broad', 'wide', 'button', 'straight']) : pk(['straight', 'aquiline', 'narrow', 'button', 'straight']), lips: dark ? pk(['full', 'wide', 'medium', 'bow']) : pk(['medium', 'thin', 'bow', 'full', 'wide']),
    hair: ov.hair || hair, hairCol: ov.hairCol || L.hairCol, facial, marks, makeup: ov.makeup || (fem && r() < .3 ? pk(['liner', 'kohl', 'blush']) : 'none'), expr: pk(exprs), age: L.age,
    top, outer, head, headCol: ov.headCol || (head === 'circlet' || head === 'crown' ? null : d.color), acc: ov.acc || [d.rarity >= 2 ? 'insignia' : '', fem && r() < .5 ? 'earrings' : '', d.rarity >= 3 && r() < .5 ? 'necklace' : ''].filter(Boolean),
    c: { pri: Portrait.mix(Dr.pri, d.color, .25), sec: Dr.sec, trim: Dr.trim, out: Portrait.shade(d.color, .55) },
  };
  _cmdLook.set(d.id, p); return p;
}
function face(id, size = 46, opt = {}) {
  const d = cmdDef(id); if (!d) return '';
  const crop = size >= 90 ? 'square' : 'head', rc = RARITY[d.rarity].col;
  // each portrait is drawn once and kept as an image URL, so long lists stay light
  const key = `${id}|${crop}`; let url = _faceURL.get(key);
  if (!url) { url = URL.createObjectURL(new Blob([Portrait.svg(cmdLook(d), { size: 180, crop, bgCol: rc, frame: rc })], { type: 'image/svg+xml' })); _faceURL.set(key, url); }
  return `<img class="face ${opt.cls || ''}" src="${url}" width="${size}" height="${size}" alt="${d.name}" draggable="false">`;
}
sigil = (id, size = 46) => face(id, size); // every commander picture in the game becomes their face

const rarTag = r => `<span class="rtag" style="color:${RARITY[r].col};border-color:${RARITY[r].col}55">${RARITY[r].name}</span>`;
const starStr = n => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(6 - n)}</i></span>`;
const pct = v => (v * 100).toFixed(v < .1 ? 1 : 0) + '%';
const LINE_NAME = { spear: 'Infantry', archer: 'Archers', rider: 'Cavalry', siege: 'Siege' };

/* ---------- City ---------- */
function cityTabP() {
  const L = G.b.keep, era = eraOf(L), eraPct = (L - era.from) / (era.to - era.from + 1) * 100, slots = builderSlots(), qs = buildQueues(), blk = keepBlocker();
  let h = `<div class="card hero"><div class="row"><div class="bicon" style="width:48px;height:48px;font-size:24px">♜</div><div class="grow"><div class="h big">${CN()}</div><div class="mute small">City Level <b style="color:var(--gold2)">${L}</b> / ${MAX_LV} · <span style="color:${era.col}">Era ${era.n}: ${era.name}</span></div></div><button class="btn sm" data-act="enterCity">Walk In ⟶</button></div>
  <div class="prog era"><i style="width:${eraPct}%;background:${era.col}"></i></div><div class="dim small">${era.look} · next Era at City Level ${Math.min(MAX_LV, era.to + 1)}</div>
  ${peaceActive() ? `<div class="small mt" style="color:#8fd6a4">${peaceText()}</div>` : ''}
  <div class="prodgrid">${RES.map(r => `<div>${ic(r)}<b>${fmt(prodRate(r) * 60)}</b><small>per min</small></div>`).join('')}</div></div>`;
  h += `<div class="sect">Builders · ${qs.length} / ${slots} busy${slots < 4 ? ` <span class="dim small">(+1 at City Level ${slots === 2 ? 30 : 60})</span>` : ''}</div>`;
  for (const q of qs) h += `<div class="card"><div class="row sp"><span class="h">${BUILDINGS[q.id].name} → Lv ${G.b[q.id] + 1}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q)}${helpBtn(q.qk)}</div>`;
  if (qs.length < slots) h += `<div class="card idle">${slots - qs.length} builder${slots - qs.length > 1 ? 's await' : ' awaits'} your command.</div>`;
  h += `<div class="sect">Buildings</div>`;
  const free = !!freeBuilder();
  for (const id of BIDS) {
    if (!(typeof bldOpen !== 'function' || bldOpen(id))) continue;
    const L2 = G.b[id], b = BUILDINGS[id], c = bCost(id, L2), capped = id !== 'keep' && L2 >= G.b.keep, max = L2 >= MAX_LV, busy = isBuilding(id), kb = id === 'keep' && blk;
    const can = free && !busy && !capped && !max && !kb && afford(c);
    h += `<div class="card"><div class="row"><div class="bicon">${b.icon}</div><div class="grow"><div class="row sp"><span class="h">${b.name}</span><span class="lvl">Lv ${L2}</span></div>
      <div class="mute small">${b.desc}${b.prod ? ` <span style="color:#8fd6a4">+${fmt(prodRate(b.prod) * 60)}/min</span>` : ''}</div></div></div>
      <div class="row sp mt">${max ? '<span class="mute">Maximum level</span>' : costHTML(c) + `<span class="time">⧗ ${fmtT(G.dev.instant ? 0 : bTime(id, L2))}</span>`}
      <button class="btn sm" data-act="build" data-id="${id}" ${can ? '' : 'disabled'}>${busy ? 'Building…' : L2 ? 'Upgrade' : 'Build'}</button></div>
      ${capped && !max ? '<div class="warn">Requires a higher Ember Keep</div>' : ''}${kb ? `<div class="warn">The Keep needs ${blk} first</div>` : ''}</div>`;
  }
  return h;
}

/* ---------- Army ---------- */
function infirmaryCard() {
  const L = G.b.infirmary || 0, w = woundedTotal(), cap = woundCap(), rate = healRate();
  const rows = TT.filter(t => (G.wounded[t] || 0) > 0).map(t => `<span>${TROOPS[t].name} <b>${fmt(G.wounded[t])}</b></span>`).join(' · ');
  const c = healCost(), ok = w > 0 && afford(c);
  return `<div class="sect">Healing Halls · Lv ${L}</div><div class="card">
    <div class="row sp"><span>Wounded <b>${fmt(w)}</b> <span class="dim">/ ${fmt(cap)} beds</span></span><span class="dim small">${w ? `all back in ~${fmtT(w / Math.max(.01, rate))}` : 'no one wounded'}</span></div>
    <div class="prog"><i style="width:${cap ? Math.min(100, w / cap * 100) : 0}%;background:${w >= cap && cap ? '#e0604a' : '#8fd6a4'}"></i></div>
    ${rows ? `<div class="small mt">${rows}</div>` : ''}
    <div class="dim small mt">While beds last, ${Math.round(WOUND_SHARE.defend * 100)}% of fallen defenders and ${Math.round(WOUND_SHARE.attack * 100)}% of fallen attackers are wounded, not killed. They heal free (${fmt(rate * 60)}/min).</div>
    ${w ? `<div class="row sp mt">${costHTML(c)}<button class="btn sm grn" data-pa="healNow" ${ok ? '' : 'disabled'}>Heal all now</button></div>` : ''}</div>`;
}
function armyTabP() {
  const have = TT.filter(t => G.troops[t] > 0);
  let h = `<div class="sect">Garrison · ${fmt(troopPower(G.troops))} power</div><div class="troopgrid">`;
  for (const t of have.length ? have : LINES) { const d = { ...TROOPS[t], ...(typeof unitStats === 'function' ? unitStats(t) : {}) }; h += `<div class="troop"><div class="mute small">${d.name} <span class="tier t${d.tier}">T${d.tier}</span></div><b>${fmt(G.troops[t])}</b><div class="stats">⚔ ${d.atk} · ⛨ ${d.def} · ♥ ${d.hp} · ⇢ ${d.spd} · ⛏ ${d.load}</div></div>`; }
  h += `</div><div class="dim small" style="margin:4px 0 6px">No upkeep, no garrison limit. Batch size: ${fmt(batchMax())}.</div><div class="sect">War Hall · Lv ${G.b.barracks}</div>`;
  const q = G.q.train;
  if (q) h += `<div class="card"><div class="row sp"><span class="h">${q.promote ? 'Promoting to' : 'Training'} ${fmt(q.n)} ${TROOPS[q.type].name}</span><span class="time">⧗ ${fmtT(q.end - G.t)}</span></div>${prog(q)}${helpBtn('train')}</div>`;
  for (const line of LINES) {
    const types = TT.filter(t => TROOPS[t].line === line), top = types.filter(tierUnlocked).pop();
    const t = UI.tierSel[line] && tierUnlocked(UI.tierSel[line]) ? UI.tierSel[line] : top, d = TROOPS[t], mx = maxTrain(t), v = Math.min(UI.trainAmt[t] ?? 100, mx);
    const c = {}; for (const k in d.cost) c[k] = d.cost[k] * v;
    const pr = promotable(line), canPromote = pr.n > 0;
    h += `<div class="card"><div class="row sp"><span class="h">${LINE_NAME[line]}</span><span class="tierchips">${types.map(x => { const u = tierUnlocked(x); return `<button class="tchip ${x === t ? 'on' : ''} ${u ? '' : 'lock'}" data-pa="tier" data-id="${line}:${x}" title="${TROOPS[x].name}${u ? '' : ' · City Level ' + TIER_UNLOCK[TROOPS[x].tier - 1]}">T${TROOPS[x].tier}</button>`; }).join('')}</span></div>
      ${(() => { const st = typeof unitStats === 'function' ? unitStats(t) : { atk: d.atk, def: d.def, hp: d.hp, m: 1 }; return `<div class="row sp"><span class="h" style="font-size:13px">${d.name}${d.nat ? ` <span class="natunit" title="${esc(d.desc || '')}">${NATIONS[d.nat].icon || '⚑'} Nation unit · ×${st.m.toFixed(2)}</span>` : ''}</span><span class="dim small">⚔ ${st.atk} ⛨ ${st.def} ♥ ${st.hp}</span></div>${d.nat ? `<div class="dim small">Replaces ${NU_BASE[t].name}. Grows with the Barracks: ×${st.m.toFixed(2)} at Lv ${nuLevel()}, about ×4.95 at Lv 100.</div>` : ''}`; })()}
      <input type="range" min="0" max="${mx}" value="${v}" data-train="${t}">
      <div class="row sp"><span id="tc_${t}">${costHTML(c)}</span><span class="time" id="tt_${t}">${fmt(v)} · ⧗ ${fmtT(G.dev.instant ? 0 : trainTime(t, v))}</span>
      <button class="btn sm" data-act="train" data-id="${t}" ${q || !v ? 'disabled' : ''}>Train</button></div>
      ${canPromote ? `<div class="row sp mt promrow"><span class="small">⇧ ${fmt(pr.n)} older troops can become <b>${TROOPS[pr.top].name}</b></span><button class="btn sm" data-pa="promote" data-id="${line}" ${q ? 'disabled' : ''}>Promote</button></div>` : ''}</div>`;
  }
  const mine = G.marches.filter(m => m.owner === 'you');
  h += `<div class="sect">Field Armies · ${mine.length}</div>`;
  if (!mine.length) h += `<div class="card idle">No armies in the field.</div>`;
  for (const m of mine) {
    const tg = findTarget(m.tKind, m.tId), tn = tg ? (tg.kind === 'camp' ? `${tg.label || 'Camp'} Lv ${tg.lvl}` : tg.kind === 'node' ? nodeName(tg) : tg.name) : 'Unknown';
    const ph = { out: m.kind === 'gather' ? 'Marching to gather' : 'Marching to attack', gather: 'Gathering', back: 'Returning home' }[m.phase];
    h += `<div class="card"><div class="row sp"><span class="h">${m.cmd ? cmdDef(m.cmd).name : 'Unled host'}${m.cmd2 ? ` <span class="dim small">+ ${cmdDef(m.cmd2).name.split(' ')[0]}</span>` : ''}</span><span class="time">⧗ ${fmtT(marchETA(m))}</span></div>
      <div class="mute small">${ph} · ${tn} · ${fmt(sum(m.troops))} troops</div>
      <div class="row sp mt"><button class="btn ghost sm" data-act="focusMarch" data-id="${m.id}">Locate</button>${m.phase !== 'back' ? `<button class="btn ghost sm" data-act="recall" data-id="${m.id}">Recall</button>` : ''}</div></div>`;
  }
  return h;
}
function openPromote(line) {
  const types = TT.filter(t => TROOPS[t].line === line), top = types.filter(tierUnlocked).pop(), from = types.find(t => G.troops[t] > 0 && TROOPS[t].tier < TROOPS[top].tier);
  if (!from) return notify('No older troops of this line to promote.', 'bad');
  UI.prom = { line, from, to: top, n: Math.min(G.troops[from] || 0, 500) }; renderPromote();
}
function renderPromote() {
  const P = UI.prom, types = TT.filter(t => TROOPS[t].line === P.line), max = G.troops[P.from] || 0; P.n = Math.min(P.n, max);
  const c = promoteCost(P.from, P.to, P.n);
  openModal(`<div class="row sp"><div class="h big" style="font-size:22px">Promote ${LINE_NAME[P.line]}</div><button class="btn ghost sm" data-act="close">✕</button></div>
    ${(() => { const v = promoteVsTrain(P.from, P.to), pc = Math.round((1 - v.pCost / v.tCost) * 100); return `<div class="promcmp small"><div class="row sp"><span>Promote 100</span><span>${fmt(v.pCost * 100)} resources · ${fmtT(v.pTime * 100)}</span></div><div class="row sp dim"><span>Train 100 new</span><span>${fmt(v.tCost * 100)} resources · ${fmtT(v.tTime * 100)}</span></div><div class="mt">Promoting is ${pc}% cheaper and 40% faster than training new ${TROOPS[P.to].name}. Your army keeps its size; training adds troops.</div></div>`; })()}
    <div class="sect">From</div><div class="tierchips">${types.filter(t => G.troops[t] > 0 && TROOPS[t].tier < TROOPS[P.to].tier).map(t => `<button class="tchip ${t === P.from ? 'on' : ''}" data-pa="pfrom" data-id="${t}">${TROOPS[t].name} (${fmt(G.troops[t])})</button>`).join('')}</div>
    <div class="sect">To</div><div class="tierchips">${types.filter(t => tierUnlocked(t) && TROOPS[t].tier > TROOPS[P.from].tier).map(t => `<button class="tchip ${t === P.to ? 'on' : ''}" data-pa="pto" data-id="${t}">${TROOPS[t].name}</button>`).join('')}</div>
    <div class="slrow mt"><span>Amount</span><input type="range" min="0" max="${max}" value="${P.n}" data-prom="1"><span class="v">${fmt(P.n)}</span></div>
    <div class="row sp mt">${costHTML(c)}<span class="row" style="gap:8px"><span class="time">⧗ ${fmtT(trainTime(P.to, P.n) * .6)}</span><button class="btn ghost sm" data-pa="pmax">Max</button></span></div>
    <div class="row end mt"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" data-pa="doPromote" ${P.n && afford(c) ? '' : 'disabled'}>Promote ⇧</button></div>`);
}

/* ---------- Heroes: roster, altar, exchange, legends ---------- */
// Roster sort: every option falls back to rarity, stars, level, then name
const ROSTER_SORT = {
  rarity: ['Rarity', x => -x.d.rarity],
  level: ['Level', x => -x.c.level],
  stars: ['Stars', x => -x.c.stars],
  lead: ['Leadership', x => -leadCap(x.c.id)],
  talent: ['Talent points to spend', x => -(talentPoints(x.c) - talentSpent(x.c))],
  ready: ['Ready first', x => (x.c.drill || x.c.busy ? 1 : 0)],
  name: ['Name (A–Z)', x => x.d.name],
  recent: ['Newest first', x => -x.i],
};
function rosterSortKey() { const k = UI.rsort || localStorage.getItem('ev_rsort'); return ROSTER_SORT[k] ? k : 'rarity'; }
function rosterSorted(arr) {
  const f = ROSTER_SORT[rosterSortKey()][1], cmp = (a, b) => typeof a === 'string' ? a.localeCompare(b) : a - b;
  return arr.sort((a, b) => cmp(f(a), f(b)) || b.d.rarity - a.d.rarity || b.c.stars - a.c.stars || b.c.level - a.c.level || a.d.name.localeCompare(b.d.name));
}
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.rsort) { UI.rsort = t.value; try { localStorage.setItem('ev_rsort', t.value); } catch (_) {} renderPanel(true); } });
function cmdTabP() {
  const subs = [['roster', `Roster (${G.cmds.length})`], ['altar', 'Ember Altar'], ['exchange', 'Exchange'], ['legends', 'Legends']];
  let h = `<div class="subnav">${subs.map(([k, n]) => `<button class="${UI.csub === k ? 'on' : ''}" data-pa="csub" data-id="${k}">${n}</button>`).join('')}</div>
    <div class="sigbar"><span>✦ <b>${fmt(G.prog.esig)}</b> Ember Sigils</span>${typeof openBench === 'function' ? `<button class="btn ghost xs" onclick="openArmory()" title="Every piece of gear: filter, lock, salvage, uncraft, auto-salvage">⛨ Armory · ${fmt(gearState().items.length)}</button><button class="btn ghost xs cb2open" data-cb2="open" title="Craft equipment from marauder materials">⚒ Craft gear · ${Object.values(matState()).reduce((a, b) => a + b, 0)} materials</button>${gearState().items.length ? `<button class="btn ghost xs gearall" data-pa="gearAll" title="Every commander at home picks their best gear from the whole armory, Legendary first; full sets are preferred">⛨ Auto-equip all</button><button class="btn ghost xs" data-pa="gearNone" title="Takes the gear off every commander at home">Unequip all</button>` : ''}` : ''}<span class="dim small" title="Commanders still to find">${G.cmds.length} / ${COMMANDERS.length}</span></div>`;
  if (UI.csub === 'altar') return h + altarHTML();
  if (UI.csub === 'exchange') return h + exchangeHTML();
  if (UI.csub === 'legends') return h + legendsHTML();
  const all = rosterSorted(G.cmds.map((c, i) => ({ c, d: cmdDef(c.id), i })));
  const F = UI.rfilt || 'all', list = F === 'all' ? all : all.filter(x => x.d.spec === F), SK = rosterSortKey();
  h += `<div class="rfrow"><div class="tierchips rfilt">${[['all', 'All'], ...Object.entries(LINE_NAME)].map(([k, n]) => `<button class="tchip ${k === F ? 'on' : ''}" data-pa="rfilt" data-id="${k}">${n}</button>`).join('')}</div><label class="rsort small dim">Sort <select data-rsort="1" title="Sort the roster">${Object.entries(ROSTER_SORT).map(([k, v]) => `<option value="${k}"${k === SK ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label></div><div class="cmdgrid">`;
  for (const { c, d } of list) {
    const need = xpNeed(c.level), cap = levelCap(c), tp = talentPoints(c) - talentSpent(c), su = c.stars < 6 && (G.prog.csig[c.id] || 0) >= STAR_COST[c.stars];
    const st = c.drill ? 'Training' : c.busy ? 'In the field' : 'Ready';
    h += `<div class="cmdtile click" data-pa="cmdOpen" data-id="${c.id}" style="--rc:${RARITY[d.rarity].col}" title="${d.name}, ${d.title} · ${RARITY[d.rarity].name} ${LINE_NAME[d.spec]} · ${DUTIES[dutyOf(d)].name} · ${st}${tp > 0 ? ` · ${tp} talent point${tp > 1 ? 's' : ''}` : ''}${su ? ' · a star is ready' : ''}">
      <div class="ctface">${face(c.id, 56)}${tp > 0 ? `<i class="ctdot">${tp}</i>` : ''}${su ? '<i class="ctstar">★</i>' : ''}${c.busy || c.drill ? '<i class="ctbusy">⚔</i>' : ''}</div>
      <div class="ctname">${d.name.split(' ')[0]}</div><div class="ctlv">Lv ${c.level}</div>${starStr(c.stars)}
      <div class="prog xp"><i style="width:${c.level >= cap ? 100 : c.xp / need * 100}%"></i></div></div>`;
  }
  h += '</div>';
  return h + lockedHTML(F);
}
/* commanders not yet recruited: greyed tiles, tap for a preview and how to get them */
function lockHow(d) {
  const u = d.unlock || 'altar', P = G.prog;
  if (u === 'quest') { const st = LEGEND_QUESTS[d.id] || [], n = st.filter(questStepDone).length; return { tag: 'Quest', text: `Legendary questline: ${n} / ${st.length} steps.`, sub: 'legends', steps: st }; }
  if (u.startsWith('deed:')) { const [, k, n] = u.split(':'), cur = k === 'keep' ? G.b.keep : k === 'charted' ? (G.space ? G.space.known.length : 0) : (P.stats[k] || 0); return { tag: 'Deed', text: `${{ keep: 'Reach City Level', campWins: 'Win camp battles', gathered: 'Gather resources', cityWins: 'Win battles against cities', defends: 'Repel attacks on ' + CN(), charted: 'Chart star systems' }[k]}: ${fmt(Math.min(cur, +n))} / ${fmt(+n)}.`, sub: 'legends' }; }
  if (u.startsWith('festival:')) { const f = FESTIVALS[u.split(':')[1]]; return { tag: 'Festival', text: `Called at the Ember Altar during ${f.name}, or bought with its tokens.`, sub: 'altar' }; }
  const fr = P.csig[d.id] || 0, outright = d.rarity >= 3;
  return { tag: outright ? 'Altar' : `${fr}/${FRAG_RECRUIT}`, text: outright ? 'Joins outright the first time the Ember Altar calls them.' : `Ember Altar or Exchange: ${fr} / ${FRAG_RECRUIT} fragments.`, sub: P.met[d.id] && !outright ? 'exchange' : 'altar' };
}
function lockedHTML(F) {
  const show = UI.rlock ?? (() => { try { return localStorage.getItem('ev_rlock') !== '0'; } catch (_) { return true; } })();
  const all = COMMANDERS.filter(d => !owned(d.id) && (F === 'all' || d.spec === F)).sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  if (!all.length) return '';
  let h = `<div class="sect row sp lkhead"><span>Not yet recruited <span class="dim small">${all.length}</span></span><button class="btn ghost xs" data-pa="rlock" data-id="${show ? 0 : 1}">${show ? 'Hide' : 'Show'}</button></div>`;
  if (!show) return h;
  h += '<div class="cmdgrid lkgrid">';
  for (const d of all) { const w = lockHow(d); h += `<div class="cmdtile lktile click" data-pa="lockOpen" data-id="${d.id}" style="--rc:${RARITY[d.rarity].col}" title="${d.name}, ${d.title} · ${RARITY[d.rarity].name} ${LINE_NAME[d.spec]}"><div class="ctface">${face(d.id, 56)}<i class="lkicon">🔒</i></div><div class="ctname">${d.name.split(' ')[0]}</div><div class="ctlv">${w.tag}</div></div>`; }
  return h + '</div>';
}
function openLocked(id) {
  const d = cmdDef(id); if (!d) return; const w = lockHow(d), sg = typeof signatureOf === 'function' ? signatureOf(d) : null, fa = FACTIONS[d.faction];
  openModal(`<div class="lkprev"><div class="row" style="gap:12px">${face(d.id, 96)}<div class="grow"><div class="h big" style="color:${RARITY[d.rarity].col}">${d.name}</div><div class="mute small">${d.title}</div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">${rarTag(d.rarity)}<span class="small">${LINE_NAME[d.spec]}</span>${fa ? `<span class="small" style="color:${fa.col}">${fa.name}</span>` : ''}</div></div></div>
    ${d.lore ? `<div class="lore mt">“${d.lore}”</div>` : ''}
    <div class="card mt small"><div>${d.bonus || ''}</div>${typeof dutyText === 'function' ? `<div>${dutyText(d)}</div>` : ''}</div>
    ${typeof sigKit === 'function' && sigKit(d.id) ? sigCardHTML(d.id, { stars: 1, pw: 1 }) : sg ? `<div class="cs-sig"><div class="row sp"><b>${FX_ICON[sg.fx]} ${sg.name}</b><span class="sigtag small">✦ Signature</span></div><div class="small">${abilityText(sg, 1)}${sg.fx === 'harvest' ? ' and ' : ', then '}${abilityText({ ...sg.extra, dur: sg.extra.dur || 1 }, 1)}</div><div class="dim small">${trigText(sg.trig)}</div></div>` : ''}
    <div class="sect">How to recruit</div><div class="card small">${w.text}${w.steps ? w.steps.map(s => `<div class="qstep ${questStepDone(s) ? 'done' : ''}">${questStepDone(s) ? '✔' : '○'} ${s[2]}</div>`).join('') : ''}</div>
    <div class="row mt" style="justify-content:flex-end;gap:6px"><button class="btn ghost" data-pa="lockGo" data-id="${w.sub}">${{ altar: 'Ember Altar', exchange: 'Exchange', legends: 'Legends' }[w.sub]}</button><button class="btn ghost" onclick="closeModal()">Close</button></div></div>`);
}
function altarHTML() {
  const P = G.prog, f = currentFestival(), fc = cmdDef(f.cmd);
  let h = `<div class="card altar"><div class="h big" style="text-align:center">The Ember Altar</div><div class="mute small" style="text-align:center">Call commanders with Ember Sigils earned through play. Nothing here costs real money.</div>
    <div class="row" style="justify-content:center;gap:10px;margin-top:12px"><button class="btn" data-pa="pull" data-id="1" ${P.esig >= PULL_COST ? '' : 'disabled'}>Call ×1 · ✦${PULL_COST}</button><button class="btn" data-pa="pull" data-id="10" ${P.esig >= PULL_COST * 9 ? '' : 'disabled'}>Call ×10 · ✦${PULL_COST * 9}</button></div>
    <div class="pity"><div><small>Epic guaranteed in</small><b>${pityLeft(PITY_EPIC, P.pity.epic)}</b></div><div><small>Legendary guaranteed in</small><b>${pityLeft(PITY_LEG, P.pity.leg)}</b></div></div>
    <div class="dim small" style="text-align:center">Pity carries over forever. A ten-call costs nine.</div></div>
    <div class="sect">Odds</div><div class="card"><div class="odds">${RARITY.map((r, i) => `<div><span style="color:${r.col}">${r.name}</span><b>${ALTAR_ODDS[i]}%</b><small>${altarPool(i).length} commanders</small></div>`).join('')}</div>
    <div class="dim small mt">Each call brings fragments of one commander (Common 5, Uncommon 4, Rare, Epic and Legendary 3). <b>10 fragments recruit them</b>; after that fragments raise stars. <b>An Epic or Legendary you don't have yet joins outright</b>; after that their calls bring fragments for stars. Legendaries also join through their own questlines.</div></div>
    <div class="sect">Festival guest</div><div class="card row">${face(fc.id, 46)}<div class="grow"><b style="color:${RARITY[fc.rarity].col}">${fc.name}</b><div class="mute small">Can be called at the Altar during ${f.name}, and bought with festival tokens.</div></div></div>
    <div class="sect">Recent Ember Sigils</div><div class="card small">${P.history.slice(0, 8).map(x => `<div class="row sp"><span class="mute">${x.why}</span><b style="color:var(--gold2)">+${x.n}</b></div>`).join('') || '<span class="dim">Sigils come from City Levels, tasks, chapters, events and the Ladder.</span>'}</div>`;
  return h;
}
function exchangeHTML() {
  const P = G.prog, met = COMMANDERS.filter(d => P.met[d.id]).sort((a, b) => b.rarity - a.rarity);
  let h = `<div class="card dim small">Buy fragments of a commander you have met. Ten recruit them; more raise stars.</div>`;
  for (const d of met) {
    const c = cmdState(d.id), have = P.csig[d.id] || 0, need = c ? (c.stars < 6 ? STAR_COST[c.stars] : 0) : 10, rate = EXCHANGE_RATE[d.rarity];
    h += `<div class="card row">${face(d.id, 42)}<div class="grow"><div class="row sp"><b style="color:${RARITY[d.rarity].col}">${d.name}</b>${c ? starStr(c.stars) : '<span class="dim small">not recruited</span>'}</div>
      <div class="row sp"><span class="small">Fragments <b>${have}</b>${need ? ` / ${need}` : ''}</span><span class="row" style="gap:4px"><button class="btn ghost sm" data-pa="exch" data-id="${d.id}:1" ${P.esig >= rate ? '' : 'disabled'}>+1 · ✦${rate}</button><button class="btn ghost sm" data-pa="exch" data-id="${d.id}:5" ${P.esig >= rate * 5 ? '' : 'disabled'}>+5</button></span></div></div></div>`;
  }
  return h;
}
function legendsHTML() {
  let h = `<div class="sect">Legendary questlines</div>`;
  for (const id in LEGEND_QUESTS) {
    const d = cmdDef(id), steps = LEGEND_QUESTS[id], got = owned(id);
    h += `<div class="card"><div class="row">${face(id, 46)}<div class="grow"><b style="color:${RARITY[4].col}">${d.name}</b><div class="mute small">${d.title}</div></div>${got ? '<span class="tag idle">Joined</span>' : ''}</div>
      ${steps.map(s => `<div class="qstep ${got || questStepDone(s) ? 'done' : ''}">${got || questStepDone(s) ? '✔' : '○'} ${s[2]}</div>`).join('')}</div>`;
  }
  h += `<div class="sect">Great deeds</div>`;
  for (const d of COMMANDERS.filter(x => x.unlock.startsWith('deed:'))) {
    const [, k, n] = d.unlock.split(':'), cur = k === 'keep' ? G.b.keep : k === 'charted' ? (G.space ? G.space.known.length : 0) : (G.prog.stats[k] || 0);
    h += `<div class="card row">${face(d.id, 40)}<div class="grow"><b style="color:${RARITY[d.rarity].col}">${d.name}</b><div class="small mute">${{ keep: 'Reach City Level', campWins: 'Win camp battles', gathered: 'Gather resources', cityWins: 'Win battles against cities', defends: 'Repel attacks on ' + CN() + '', charted: 'Chart star systems' }[k]}: ${fmt(Math.min(cur, +n))} / ${fmt(+n)}</div></div>${owned(d.id) ? '<span class="tag idle">Joined</span>' : ''}</div>`;
  }
  h += `<div class="sect">Festival commanders</div>`;
  for (const d of COMMANDERS.filter(x => x.unlock.startsWith('festival:'))) { const f = FESTIVALS[d.unlock.split(':')[1]]; h += `<div class="card row">${face(d.id, 40)}<div class="grow"><b style="color:${RARITY[d.rarity].col}">${d.name}</b><div class="small mute">Returns every ${f.name}</div></div>${owned(d.id) ? '<span class="tag idle">Joined</span>' : ''}</div>`; }
  return h;
}

/* commander sheet */
function openCmd(id) { const d = cmdDef(id); UI.cdet = { id, tree: d.trees[0] }; renderCmd(); }
function renderCmd() {
  const { id } = UI.cdet, c = cmdState(id), d = cmdDef(id); if (!c) return closeModal();
  const trees = d.trees.slice(0, RARITY[d.rarity].trees), tree = trees.includes(UI.cdet.tree) ? UI.cdet.tree : trees[0], have = G.prog.csig[id] || 0, need = STAR_COST[c.stars] || 0;
  const tp = talentPoints(c), ts = talentSpent(c), keys = cmdKeys(id), sp = treeSpent(c.tal, tree);
  const h = `<div class="row" style="gap:14px">${face(id, 110, { cls: 'big' })}<div class="grow"><div class="row sp"><div class="h big" style="font-size:22px;color:${RARITY[d.rarity].col}">${d.name}</div>${UI.cdet.back === 'march' && UI.march ? '<button class="btn sm" data-pa="mback">⟵ Back to march</button>' : `<span class="row" style="gap:4px"><button class="btn sm" data-csopen="${id}">${tp - ts > 0 ? `✦ Talents · ${tp - ts}` : "✦ Talents &amp; gear"}</button><button class="btn ghost sm" data-act="close">✕</button></span>`}</div>
      <div class="mute">${d.title} · ${FACTIONS[d.faction].name}</div><div class="row" style="gap:8px;margin:4px 0">${rarTag(d.rarity)}${starStr(c.stars)}<span class="lvl" title="${rarityCapText(d.rarity)}">Lv ${c.level} / ${levelCap(c)}</span>${c.asc ? `<span class="dim small">Ascended ${c.asc}</span>` : ''}</div>
      <div class="lore">“${d.lore}”</div><div class="small cduty" title="${DUTIES[dutyOf(d)].use}"><b>Duty · ${dutyText(d)}</b> <span class="dim">· ${DUTIES[dutyOf(d)].use}</span></div><div class="dim small">Name from ${FACTIONS[d.faction].lang}.</div>
      <div class="row sp mt"><span class="small">Fragments <b>${have}</b>${c.stars < 6 ? ` / ${need} for ${c.stars + 1}★` : ' · fully starred'}</span>${c.stars < 6 ? `<button class="btn sm" data-pa="star" ${have >= need ? '' : 'disabled'}>Raise to ${c.stars + 1}★</button>` : ''}</div></div></div>
    ${typeof leadHTML === 'function' ? leadHTML(id) : ''}<div class="sect">Abilities <span class="dim small">· ${abilitiesFor(id).length} with the signature · grow with stars, with points on their road, and with Ability power</span></div>
    <div class="abils">${abilityCards(id)}</div>
    <div class="sect">Total bonuses</div><div class="bonuses small">${Object.entries(keys).filter(([, v]) => v > .0005).map(([k, v]) => `<span>${TKEY[k] || KEY_NAME[k] || k} <b>+${pct(v)}</b></span>`).join('')}</div>
    ${journeyHTML(c, d, trees, tree)}`;
  const prev = $('#modalCard .journey'), keep = prev && UI.cdet.keepScroll ? prev.scrollTop : null;
  openModal(h); $('#modalCard').classList.add('wide');
  const J = $('#modalCard .journey'); if (J) { const go = () => { if (keep != null) { J.scrollTo({ top: keep, behavior: 'instant' }); const s = J.querySelector('.jn.sel'); if (s && (s.offsetTop < J.scrollTop + 40 || s.offsetTop > J.scrollTop + J.clientHeight - 40)) J.scrollTo({ top: s.offsetTop - J.clientHeight / 2, behavior: 'smooth' }); } else { const n = J.querySelector('.jn.sel') || J.querySelector('.jn.open'); if (n) J.scrollTo({ top: n.offsetTop - J.clientHeight / 2, behavior: 'instant' }); } }; go(); requestAnimationFrame(go); setTimeout(go, 60); }
  UI.cdet.keepScroll = false;
}

/* ---------- talent journeys: a road from the foot of the mountain to the summit ---------- */
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
function abilityCards(id) {
  const d = cmdDef(id);
  return abilitiesFor(id).map(ab => { const pw = abilityPower(id, ab);
    return `<div class="abil fx-${ab.fx} ${ab.ult ? 'ult' : ''} ${ab.sig ? 'sig' : ''}"><div class="ai">${FX_ICON[ab.fx]}</div><div class="grow"><div class="row sp"><b>${ab.name}</b>${ab.evo ? ` <span class="dim small">(evolved from ${ab.baseName})</span>` : ''}<span class="dim small">${ab.sig ? '<span class="sigtag">✦ Signature</span> · grows with stars' : `${FX_NAME[ab.fx]} · ${ROLE[ab.road] ? ROLE[ab.road][0] : ''} ${JOURNEY[ab.road].title}`}</span></div>
      <div class="small">${abilityText(ab, pw)}${ab.extra ? `${ab.fx === 'harvest' ? ' and ' : ', then '}${abilityText({ ...ab.extra, dur: ab.extra.dur || 1 }, pw)}` : ''}</div><div class="dim small">${ab.fx === 'passive' ? 'Always on' : trigText(ab.trig)}${ab.say ? ` · “${d.name.split(' ')[0]} ${ab.say}”` : ''}</div></div></div>`; }).join('');
}
function journeyHTML(c, d, trees, tree) {
  const J = journeyOf(c.id, tree), nodes = treeOf(c.id, tree), tp = talentPoints(c), free = tp - talentSpent(c), tal = c.tal[tree] || {};
  const nA = actsOfR(d.rarity), SUMS = nA * ACT_LEN, MAS = SUMS + 1, ROW = 78, STEPS = MAS + 1, H = STEPS * ROW + 70;
  const cx = i => 50 + 22 * Math.sin(i * .8 + .4), y = i => H - 52 - i * ROW;
  const xs = n => { if (!n.fork) return cx(n.step); const k = 'abc'.indexOf(n.id.slice(-1)), cnt = nodes.filter(x => x.step === n.step).length; return Math.max(11, Math.min(89, cx(n.step) + (k - (cnt - 1) / 2) * (cnt > 2 ? 24 : 32))); };
  const st = n => nodeState(c, tree, n);
  // pick the selected node: the player's choice, else the next step on the road
  let sel = nodes.find(n => n.id === UI.cdet.sel);
  if (!sel) sel = nodes.find(n => { const s2 = st(n); return s2.open && !s2.closed && s2.r < n.max; }) || nodes[0];
  UI.cdet.sel = sel.id;
  // road segments: from every anchor of one step to every anchor of the next (a chosen fork narrows to its road)
  const anchors = i => { const ns = nodes.filter(n => n.step === i); const taken = ns.filter(n => tal[n.id]); return (taken.length ? taken : ns).map(n => ({ x: xs(n), y: y(i), on: !!tal[n.id] })); };
  let roads = '';
  for (let i = 1; i < STEPS; i++) for (const A of anchors(i - 1)) for (const B of anchors(i)) {
    const dpath = `M${A.x} ${A.y} C${A.x} ${A.y - ROW * .55} ${B.x} ${B.y + ROW * .55} ${B.x} ${B.y}`;
    roads += `<path d="${dpath}" class="${A.on && B.on ? 'walked' : A.on ? 'next' : ''}"/>`;
  }
  const actLabel = (i, txt, sub) => { const left = cx(i) > 50; return `<div class="jact ${left ? 'l' : 'r'}" style="top:${y(i) - 6}px"><small>${sub}</small><b>${txt}</b></div>`; };
  const acts = J.acts.slice(0, nA).map((t, k) => actLabel(k * ACT_LEN, t, `Act ${ROMAN[k]} · ${J.focus[k]}${k === 4 ? ' · Ascendant' : k === 5 ? ' · Mythic' : ''}`)).join('') + actLabel(SUMS, J.summitName, 'The Summit') + actLabel(MAS, 'Beyond the Summit', 'Mastery');
  const nodeHTML = n => {
    const s2 = st(n), cls = ['jn', n.fork ? 'fork' : '', n.summit ? 'summit' : '', n.mastery ? 'mastery' : '', s2.closed ? 'closed' : !s2.open ? 'lock' : s2.r >= n.max ? 'max' : s2.r ? 'has' : 'open', n.id === sel.id ? 'sel' : ''].join(' ');
    const key = Object.keys(n.fx)[0], pips = n.max > 1 && n.max < 10 ? `<i class="pips">${Array.from({ length: n.max }, (_, k) => `<u class="${k < s2.r ? 'on' : ''}"></u>`).join('')}</i>` : n.mastery ? `<i class="pips">${s2.r}</i>` : '';
    return `<button class="${cls}" style="left:${xs(n)}%;top:${y(n.step)}px" data-pa="jsel" data-id="${n.id}" title="${n.name}"><span class="med">${n.summit ? '▲' : TICON[key] || '✧'}</span>${pips}<span class="jl">${n.name}${n.evo || n.asc || n.cls === 'keystone' || n.mastery ? '' : `<em>${fxShort(n.fx)}</em>`}</span></button>`;
  };
  const forks = [...new Set(nodes.filter(n => n.fork).map(n => n.step))].map(i => { const a = nodes.find(n => n.step === i); return `<div class="jor" style="left:${cx(i)}%;top:${y(i)}px">or</div>`; }).join('');
  // detail card for the selected stop
  const s3 = st(sel), nextR = Math.min(sel.max, s3.r + 1);
  const why = s3.closed ? 'You took the other road at this crossroads. A free respec (once a day) lets you choose again.' : !s3.open ? 'Max out the stop below first: every rank of it, before the road goes on.' : s3.r >= sel.max ? (sel.mastery ? '' : 'Mastered.') : free <= 0 ? 'No free points. Commanders earn one talent point per level.' : '';
  const can = s3.open && !s3.closed && s3.r < sel.max && free > 0;
  const detail = `<div class="jdetail">
    <div class="jmed ${sel.summit ? 'summit' : ''}">${sel.summit ? '▲' : TICON[Object.keys(sel.fx)[0]] || '✧'}</div>
    <div class="grow"><div class="row sp"><b class="h" style="font-size:15px">${sel.name}</b><span class="dim small">${sel.cap ? sel.cap + ' · ' : ''}${sel.fork ? '⑂ Crossroads: choose one' : sel.summit ? 'Summit' : sel.mastery ? 'Endless' : `Waypoint · ${s3.r}/${sel.max}`} · stop ${sel.step + 1}</span></div>
      ${sel.flavor ? `<div class="lore" style="margin:2px 0 6px">“${sel.flavor}”</div>` : ''}${sel.cls === 'keystone' ? `<div class="small" style="color:#ffd166">✶ ${KEYSTONE_TEXT[sel.ks]} <span style="color:#ff8f7a">Drawback: ${KEYSTONE_DRAWBACK[sel.ks].text}</span></div>` : ''}${sel.evo ? `<div class="small">Transforms this road's ability. Open the Commander Studio to compare before and after.</div>` : ''}${sel.asc ? `<div class="small" style="color:#cf8cff">✦ Ascension: transforms ${d.name.split(' ')[0]}'s signature, <b>${(signatureOf(d) || {}).name || 'their signature'}</b>.</div>` : ''}${sel.myth && Object.keys(sel.fx).some(k => k.startsWith('myth_')) ? `<div class="small" style="color:#ffbb4a">✦ ${Object.keys(sel.fx).filter(k => k.startsWith('myth_')).map(k => TKEY[k]).join(' ')}</div>` : ''}
      <div class="small">${s3.r ? `Now: <b style="color:#8fd6a4">${talentText(sel.fx, s3.r)}</b>` : ''}${s3.r < sel.max ? `${s3.r ? ' · ' : ''}${s3.r ? 'Next' : 'Grants'}: <b>${talentText(sel.fx, nextR)}</b>` : ''}</div>
      ${fxWhen(sel.fx) ? `<div class="small" style="margin-top:3px">✔ Helps most in: ${fxWhen(sel.fx)}.</div>` : ''}
      ${sel.fork ? `<div class="dim small" style="margin-top:3px">Other choices here: ${nodes.filter(x => x.step === sel.step && x.id !== sel.id).map(x => `<b>${x.name}</b> (${x.evo || x.asc ? x.flavor : x.cls === 'keystone' ? KEYSTONE_TEXT[x.ks] : x.myth ? Object.keys(x.fx).filter(k => k.startsWith('myth_')).map(k => TKEY[k].replace('Mythic: ', '')).join(' ') : fxShort(x.fx)})`).join(' · ')}</div>` : ''}
      ${why ? `<div class="dim small" style="margin-top:4px">${why}</div>` : ''}</div>
    <div style="display:flex;flex-direction:column;gap:6px"><button class="btn ${can ? 'grn' : 'ghost'}" data-pa="tal" data-id="${sel.id}" ${can ? '' : 'disabled'}>${sel.fork && !s3.r ? 'Take this road' : 'Learn'} · 1 pt</button>${free > 0 && typeof quickRoad === 'function' && quickRoad(c.id) ? `<button class="btn sm" data-pa="qspend" title="Spends every free point up ${journeyOf(c.id, quickRoad(c.id)).title}, the road you last learned on, taking the best option at each crossroads">⚡ Quick spend</button>` : ''}</div></div>`;
  if (UI.cdet.scrolled !== sel.id) { UI.cdet.scrolled = sel.id; setTimeout(() => { const b = document.getElementById('jscroll'); if (b) b.scrollTop = Math.max(0, y(sel.step) - 280); }, 0); }
  const powers = abilitiesFor(c.id).filter(ab => ab.road === tree);
  return `<div class="sect">Talent Journey · <b style="color:#8fd6a4">${free}</b> of ${tp} points free</div>
    <div class="subnav">${trees.map(t => `<button class="${t === tree ? 'on' : ''}" data-pa="tree" data-id="${t}">${ROLE[t] ? ROLE[t][0] + ' ' : ''}${journeyOf(c.id, t).title} (${treeSpent(c.tal, t)})</button>`).join('')}</div>
    ${powers.length ? `<div class="small" style="margin-top:6px">This road powers ${powers.map(ab => `<b>${FX_ICON[ab.fx]} ${ab.name}</b>`).join(', ')}: <span style="color:#8fd6a4">+${treeSpent(c.tal, tree)}%</span> from ${treeSpent(c.tal, tree)} points walked, plus every summit's Ability power.</div>` : ''}
    ${roadGuideHTML(tree, c.tal, 'jguide', c.id)}
    ${detail}
    <div class="journey j-${tree}" id="jscroll" style="--jc:${d.color || '#f2c14e'};max-height:560px;overflow-y:auto"><div class="jmap" style="height:${H}px">
      <div class="jsky"></div>
      <svg class="jroads" viewBox="0 0 100 ${H}" preserveAspectRatio="none" style="height:${H}px">${roads}</svg>
      ${acts}${forks}${nodes.map(nodeHTML).join('')}
    </div></div>
    <div class="dim small" style="margin-top:6px">Points: ${RARITY_EDGE[d.rarity].start} at Lv 1, then about ${talentPerLevel(d.rarity).toFixed(1)} a level, reaching ${talentTotal(d.rarity)} at Lv ${RARITY_MAX[d.rarity]}: their whole ${nA}-Act road to the Summit (${roadCost(d.rarity)} points)${RARITY[d.rarity].trees > 1 ? `, plus the first Act of another road (${actCost})` : ''}. ${RARITY[d.rarity].name} roads run ${nA} Acts${d.rarity >= 3 ? ` (Act V ends in an Ascension that transforms their signature${d.rarity >= 4 ? '; Act VI ends in a Mythic mechanic' : ''})` : ''}. Each stop needs the one below maxed. At a ⑂ crossroads, one option. Benched commanders learn 15% of others' XP.</div>
    <div class="row sp mt"><span class="row" style="gap:4px">${[0, 1, 2].map(i => `<button class="btn ghost sm" data-pa="bload" data-id="${i}" ${c.builds[i] ? '' : 'disabled'} title="${c.builds[i] ? c.builds[i].name : 'empty'}">Load ${i + 1}</button><button class="btn ghost sm" data-pa="bsave" data-id="${i}">Save ${i + 1}</button>`).join('')}</span>
      <button class="btn ghost sm" data-pa="respec" ${c.respec === todayKey() ? 'disabled' : ''}>Free respec${c.respec === todayKey() ? ' (used today)' : ''}</button></div>`;
}

/* cinematic reveal for Altar calls */
function showReveal(out) {
  const best = Math.max(...out.map(o => o.rarity)), bestJoin = Math.max(-1, ...out.filter(o => o.joined || (!o.frag && !o.dup)).map(o => o.rarity));
  const cards = out.map((o, i) => { const d = cmdDef(o.id); return `<div class="rcard r${d.rarity}" style="animation-delay:${.25 + i * .18}s;--rc:${RARITY[d.rarity].col}"><div class="rin">${face(d.id, 84)}<b>${d.name}</b><small>${RARITY[d.rarity].name} · ${o.frag ? (o.joined ? `+${o.frag} fragments · <b>JOINS!</b>` : `+${o.frag} fragments · ${cmdState(o.id) ? 'toward stars' : `${o.have}/${FRAG_RECRUIT} to recruit`}`) : o.dup ? '+10 fragments' : '<b>JOINS!</b>'}</small></div></div>`; }).join('');
  openModal(`<div class="reveal r${best}"><div class="rbeam"></div><div class="h big" style="text-align:center;font-size:24px">${bestJoin === 4 ? 'A Legend answers!' : bestJoin === 3 ? 'An Epic joins!' : 'The Altar answers'}</div><div class="rgrid n${out.length}">${cards}</div><div class="row" style="justify-content:center;margin-top:14px"><button class="btn" data-act="close">Continue</button></div></div>`);
  $('#modalCard').classList.add('wide');
  if (window.Sound) { Sound.play('chime'); setTimeout(() => Sound.play(best >= 3 ? 'levelup' : 'good'), 400 + out.length * 180); }
}

/* ---------- Lore: Academy + Realm talents ---------- */
const researchTabBase = researchTab;
function researchTabP() {
  const free = realmEarned() - realmSpent();
  let h = `<div class="subnav"><button class="${UI.rsub === 'academy' ? 'on' : ''}" data-pa="rsub" data-id="academy">Academy</button><button class="${UI.rsub === 'realm' ? 'on' : ''}" data-pa="rsub" data-id="realm">Realm Talents${free ? ` (${free})` : ''}</button></div>`;
  if (UI.rsub !== 'realm') return h + researchTabBase();
  return h + (typeof rtLoreHTML === 'function' ? rtLoreHTML() : '');
}

/* ---------- Claim all: every finished task or chapter, one summary toast ---------- */
const claimableTasks = () => ['daily', 'weekly'].flatMap(w => (w === 'weekly' ? G.prog.weekly : G.prog.tasks).list.map((t, i) => !t.claimed && taskProg(t) >= t.n ? [w, i] : null)).filter(Boolean);
const claimableChapters = () => CHAPTERS.filter(c => !G.prog.chapters[c.id] && c.test());
function claimAll(kind) {
  const s0 = G.prog.esig, r0 = G.prog.rpBonus || 0, quiet = window.notify; let n = 0;
  window.notify = () => { };
  try {
    if (kind === 'tasks') for (const [w, i] of claimableTasks()) { if (!claimTask(w, i)) n++; }
    else for (const c of claimableChapters()) { if (!claimChapter(c.id)) n++; }
  } finally { window.notify = quiet; }
  invalidateGuide();
  if (!n) { notify('Nothing to claim right now.'); return 0; }
  const ds = G.prog.esig - s0, dr = (G.prog.rpBonus || 0) - r0;
  notify(`Claimed ${plural(n, kind === 'tasks' ? 'task' : 'chapter')}: +${fmt(ds)} Ember Sigils${dr ? `, +${dr} Realm Points` : ''}`, 'good');
  return n;
}

/* ---------- Guide ---------- */
function goRec(act) {
  if (!act) return;
  // claim recommendations collect everything that is ready, right here
  if (act.claim === 'tasks' || act.claim === 'chapters') { claimAll(act.claim); return true; }
  if (act.asub) UI.asub = act.asub; if (act.sub === 'altar') UI.csub = 'altar'; if (act.sub === 'realm') UI.rsub = 'realm';
  if (act.id && act.tab === 'cmd') { openCmd(act.id); return false; }   // the commander's window opens over the Guide
  if (act.tab) setTab(act.tab);
  if (act.map) {
    const me = player(), pool = act.map === 'node' ? G.nodes.filter(n => !n.occupied) : act.map === 'rift' ? G.camps.filter(c => c.rift) : G.camps.filter(c => !c.rift && !c.wonder && troopPower(c.troops) < troopPower(G.troops) * .8);
    const e = pool.sort((a, b) => dist(a.x, a.y, me.x, me.y) - dist(b.x, b.y, me.x, me.y))[0];
    if (e) { if (UI.inCity && window.City3D) City3D.exit(); UI.sel = { kind: e.kind, id: e.id }; R.cam.tx = e.x; R.cam.ty = e.y; renderInspect(); } else notify('Nothing suitable nearby right now.');
  }
}
const GUIDE_SUBS = [['now', '❦ Now'], ['tasks', '✓ Tasks'], ['chap', '📖 Chapters'], ['tours', '✦ Tours']];
function guideBadge(k) {
  const P = G.prog;
  if (k === 'tasks') { const n = [P.tasks, P.weekly].reduce((a, set) => a + set.list.filter(t => !t.claimed && taskProg(t) >= t.n).length, 0); return n ? ` <span class="abadge grn">${n}</span>` : ''; }
  if (k === 'chap') { const n = CHAPTERS.filter(c => !P.chapters[c.id] && c.test()).length; return n ? ` <span class="abadge grn">${n}</span>` : ''; }
  return '';
}
function guideTab() {
  if (!GUIDE_SUBS.some(([k]) => k === UI.gsub)) UI.gsub = 'now';
  const P = G.prog, nav = `<div class="subnav guidenav">${GUIDE_SUBS.map(([k, n]) => `<button class="${UI.gsub === k ? 'on' : ''}" data-gsub="${k}">${n}${guideBadge(k)}</button>`).join('')}</div>`;
  if (UI.gsub === 'tours') return nav + (typeof Tut !== 'undefined' ? Tut.menuHTML() : '');
  if (UI.gsub === 'tasks') return nav + guideTasksHTML();
  if (UI.gsub === 'chap') return nav + guideChaptersHTML();
  const recs = recommendations();
  let h = nav + `<div class="card steward"><div class="row"><div class="stw">❦</div><div class="grow"><div class="h" title="Advice tuned to your focus. It updates as your realm changes.">The Steward</div></div></div>
    <div class="focus">${Object.entries(FOCUS).map(([k, f]) => `<button class="${P.focus === k ? 'on' : ''}" data-pa="focus" data-id="${k}">${f.icon} ${f.name}</button>`).join('')}</div></div>`;
  h += `<div class="sect">Recommended now</div>`;
  h += recs.length ? recs.map((r, i) => `<div class="card rec c_${r.cat}"><div class="row sp"><span class="h" style="font-size:13.5px">${i + 1}. ${r.text}</span><button class="btn sm" data-pa="go" data-id="${i}">Go</button></div><div class="mute small">${r.why}</div></div>`).join('') : `<div class="card idle">Everything is running smoothly.</div>`;
  return h;
}
function guideTasksHTML() {
  const P = G.prog; let h = '';
  const taskCard = (set, which, title, reset) => `<div class="sect">${title} <span class="dim small">· resets ${reset}</span></div>` + set.list.map((t, i) => { const p = taskProg(t); return `<div class="card task ${t.claimed ? 'done' : ''}"><div class="row sp"><span class="small">${t.text}</span>${t.claimed ? '<span class="dim small">✔ claimed</span>' : `<button class="btn sm ${p >= t.n ? '' : 'ghost'}" data-pa="claimTask" data-id="${which}:${i}" ${p >= t.n ? '' : 'disabled'}>✦ ${which === 'weekly' ? 30 : 8}</button>`}</div><div class="prog"><i style="width:${p / t.n * 100}%"></i></div><div class="dim small">${fmt(p)} / ${fmt(t.n)}</div></div>`; }).join('') + `<div class="dim small" style="margin:2px 4px 6px">All done: ✦${which === 'weekly' ? 60 : 12} + 1 Realm Point${set.bonus ? ' ✔' : ''}</div>`;
  const nc = claimableTasks().length; if (nc) h += `<div class="row sp claimall"><span class="small">${plural(nc, 'task')} ready</span><button class="btn sm grn" data-pa="claimAll" data-id="tasks">Claim all</button></div>`;
  h += taskCard(P.tasks, 'daily', 'Daily tasks', 'at midnight') + taskCard(P.weekly, 'weekly', 'Weekly tasks', 'on Monday');
  return h;
}
function guideChaptersHTML() {
  const P = G.prog; let h = '';
  const done = CHAPTERS.filter(c => P.chapters[c.id]).length, ready = CHAPTERS.filter(c => !P.chapters[c.id] && c.test()), next = CHAPTERS.filter(c => !P.chapters[c.id] && !c.test()).slice(0, 6);
  h += `<div class="sect">Chapters · ${done} / ${CHAPTERS.length}</div>`;
  if (ready.length) h += `<div class="row sp claimall"><span class="small">${plural(ready.length, 'chapter')} ready</span><button class="btn sm grn" data-pa="claimAll" data-id="chapters">Claim all</button></div>`;
  for (const c of [...ready, ...next]) h += `<div class="card task"><div class="row sp"><span class="small"><span class="dim">${c.group} ·</span> ${c.text}</span>${c.test() ? `<button class="btn sm" data-pa="claimCh" data-id="${c.id}">✦ ${c.sig}${c.rp ? ` +${c.rp}RP` : ''}</button>` : `<span class="dim small">✦ ${c.sig}</span>`}</div></div>`;
  return h;
}

/* ---------- Events ---------- */
function msTrack(points, ms, claimed, kind) { return `<div class="mstrack">${ms.map((m, i) => `<button class="ms ${claimed.includes(i) ? 'got' : points >= m ? 'ready' : ''}" data-pa="claimEv" data-id="${kind}:${i}" ${points >= m && !claimed.includes(i) ? '' : 'disabled'}><b>${m}</b><small>${claimed.includes(i) ? '✔' : '✦'}</small></button>`).join('')}</div>`; }
function eventsTab() {
  const E = eventState(), f = currentFestival(), w = currentWeekly(), P = G.prog;
  let h = `<div class="card fest" style="--fc:${f.col}"><div class="row sp"><div class="h big" style="color:${f.col}">${f.icon} ${f.name}</div><span class="dim small">festival · this season</span></div><div class="mute small">${f.how}</div>
    <div class="row sp mt"><span>Festival points <b>${fmt(E.fest.points)}</b></span><span>Tokens <b style="color:${f.col}">${P.tokens}</b></span></div>${msTrack(E.fest.points, FEST_MILESTONES, E.fest.claimed, 'fest')}
    <div class="dim small">The third milestone unlocks a festival outfit for your captain; the last one completes the festival.</div>`;
  if (f.id === 'summer') { const day = E.fest.attempts[todayKey()] || 0; h += `<div class="row sp mt"><span class="small">Next: <b>${CHAMPIONS[Math.min(E.fest.round, 7)]}</b> (round ${Math.min(E.fest.round + 1, 8)} of 8) · ${3 - day} attempts today</span><button class="btn sm" data-pa="tourney" ${day >= 3 || E.fest.round >= 8 ? 'disabled' : ''}>Fight</button></div>`; }
  if (f.id === 'winter') h += `<div class="small mt">Next Long Night wave in <b>${fmtT(Math.max(0, E.fest.nextWave - G.t))}</b> · ${E.fest.round} waves repelled</div>`;
  if (f.id === 'autumn') h += `<div class="small mt">Lantern camps on the map: <b>${G.camps.filter(c => c.lantern).length}</b> <button class="btn ghost sm" data-pa="locate" data-id="lantern">Find one</button></div>`;
  h += `</div><div class="sect">Festival shop · tokens only</div>` + FEST_SHOP.map(it => `<div class="card row sp"><span class="small">${it.text(f)}</span><button class="btn ghost sm" data-pa="shop" data-id="${it.id}" ${P.tokens >= it.cost ? '' : 'disabled'}>${it.cost} tokens</button></div>`).join('');
  h += `<div class="sect">Weekly event</div><div class="card"><div class="row sp"><span class="h">${w.name}</span><span class="dim small">ends Monday</span></div><div class="mute small">${w.how}</div><div class="small mt">Points <b>${fmt(E.week.points)}</b></div>${msTrack(E.week.points, WEEK_MILESTONES, E.week.claimed, 'week')}</div>`;
  const rows = ladderRows(), me = rows.findIndex(r => r.id === 'you');
  h += `<div class="sect">Eternal Ladder <span class="dim small">· weekly rewards by rank</span></div><div class="card ladder">${rows.slice(0, 8).map((r, i) => `<div class="row sp ${r.id === 'you' ? 'me' : ''}"><span><b>${i + 1}.</b> <span style="color:${r.col}">${r.name}</span></span><b>${fmt(r.p)}</b></div>`).join('')}${me >= 8 ? `<div class="row sp me"><span><b>${me + 1}.</b> ${CN()} (you)</span><b>${fmt(rows[me].p)}</b></div>` : ''}
    <div class="dim small mt">Rank 1 earns ✦80 and 2 Realm Points; 2nd ✦50, 3rd ✦35. Rival realms grow a little stronger each season.</div></div>`;
  return h;
}

/* ---------- Legacy (endgame) ---------- */
function legacyTab() {
  const P = G.prog, L = G.b.keep, A = P.asc;
  let h = `<div class="card hero"><div class="h big">The Legacy</div><div class="mute small">The long road after the Keep: open from City Level 60, with Ascension at 100.</div><div class="row sp mt"><span>Ascension Shards <b style="color:#9ad0ff">${fmt(A.shards)}</b></span><span>Titles <b>${P.titles.length}</b></span></div></div>`;
  const lock = n => L < n ? `<div class="warn">Opens at City Level ${n}</div>` : '';
  const rift = G.camps.find(c => c.rift);
  h += `<div class="sect">Rift Sieges</div><div class="card"><div class="mute small">A boss camp twelve times a normal army. Its losses stay between attacks; every hit pays shards.</div>${lock(60)}${rift ? `<div class="row sp mt"><span class="small">Rift Lv ${rift.lvl} · ${fmt(sum(rift.troops))} / ${fmt(rift.max)} remain</span><button class="btn sm" data-pa="locate" data-id="rift">Locate</button></div><div class="prog"><i style="width:${sum(rift.troops) / rift.max * 100}%;background:#b48cff"></i></div>` : L >= 60 ? `<div class="dim small mt">The next Rift opens in ${fmtT(Math.max(0, (P.nextRift || 0) - G.t))}.</div>` : ''}<div class="dim small">Sealed: ${P.stats.rifts || 0}</div></div>`;
  h += `<div class="sect">Wonders</div><div class="card"><div class="mute small">Five great sites on the realm map. Take one to hold its bonus for three days, unless a rival seizes it first.</div>${lock(61)}${WONDERS.map(W => `<div class="row sp mt"><span class="small"><b>${W.name}</b> · ${W.buff}</span>${wonderActive(W.id) ? `<span class="tag idle">Held ${fmtT(P.wonders[W.id].until - G.t)}</span>` : L >= 61 ? `<button class="btn ghost sm" data-pa="locate" data-id="w:${W.id}">Locate</button>` : ''}</div>`).join('')}</div>`;
  h += starborneHTML();
  const six = G.cmds.filter(c => c.stars >= 6);
  h += `<div class="sect">Hall of Legends</div><div class="card"><div class="mute small">A 6★ commander's solo trial. Pass it for a permanent +5% attack and a title.</div>${six.length ? six.map(c => `<div class="row sp mt"><span class="row" style="gap:6px">${face(c.id, 30)}<span class="small">${cmdDef(c.id).name}</span></span>${P.legends[c.id] ? '<span class="tag idle">Mastered</span>' : `<button class="btn ghost sm" data-pa="trial" data-id="${c.id}">Enter the trial</button>`}</div>`).join('') : '<div class="dim small mt">No 6★ commanders yet.</div>'}</div>`;
  h += `<div class="sect">Ascension</div><div class="card"><div class="mute small">Push troop lines and capped commanders past their limits. Each ascension grants a Realm Point.</div>${lock(MAX_LV)}${LINES.map(l => `<div class="row sp mt"><span class="small">${LINE_NAME[l]} · Ascension ${A.lines[l]} / 50 <span class="dim">(+${A.lines[l]}% atk/def)</span></span><button class="btn ghost sm" data-pa="ascLine" data-id="${l}" ${L >= MAX_LV && A.shards >= ascCost(A.lines[l]) ? '' : 'disabled'}>◆ ${ascCost(A.lines[l])}</button></div>`).join('')}
    ${G.cmds.filter(c => c.stars >= 6 && c.level >= levelCap(c)).map(c => `<div class="row sp mt"><span class="small">${cmdDef(c.id).name} · Ascension ${c.asc}</span><button class="btn ghost sm" data-pa="ascCmd" data-id="${c.id}" ${L >= MAX_LV && A.shards >= ascCost(c.asc) ? '' : 'disabled'}>◆ ${ascCost(c.asc)}</button></div>`).join('')}</div>`;
  const byF = Object.keys(FACTIONS).map(f => { const all = COMMANDERS.filter(d => d.faction === f); return `<div class="row sp small"><span style="color:${FACTIONS[f].col}">${FACTIONS[f].name}</span><b>${all.filter(d => owned(d.id)).length} / ${all.length}</b></div>`; }).join('');
  h += `<div class="sect">Collections</div><div class="card">${byF}<div class="row sp small mt"><span>Festival outfits</span><b>${P.outfits.length} / 4</b></div><div class="row sp small"><span>Festivals completed</span><b>${Object.keys(P.festDone).length}</b></div>${P.titles.length ? `<div class="dim small mt">${P.titles.join(' · ')}</div>` : ''}</div>`;
  return h;
}

Object.assign(TABS, { city: cityTabP, army: armyTabP, cmd: cmdTabP, research: researchTabP, guide: guideTab, events: eventsTab, legacy: legacyTab });

/* ---------- actions ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-pa]'); if (!el || el.disabled) return;
  const a = el.dataset.pa, id = el.dataset.id; let err = null, panel = true;
  switch (a) {
    case 'csub': UI.csub = id; break;
    case 'rfilt': UI.rfilt = id; break;
    case 'rlock': UI.rlock = id === '1'; try { localStorage.setItem('ev_rlock', id); } catch (_) {} break;
    case 'lockOpen': openLocked(id); panel = false; break;
    case 'lockGo': closeModal(); UI.csub = id; break;
    case 'rsub': UI.rsub = id; break;
    case 'cmdOpen': if (typeof openStudio === 'function') openStudio(id); else openCmd(id); panel = false; break;
    case 'star': err = starUp(UI.cdet.id); renderCmd(); break;
    case 'tree': UI.cdet.tree = id; UI.cdet.sel = null; renderCmd(); break;
    case 'jsel': UI.cdet.sel = id; UI.cdet.keepScroll = true; renderCmd(); break;
    case 'tal': { err = talentAdd(UI.cdet.id, UI.cdet.tree, id); const c = cmdState(UI.cdet.id);
      if (!err) { c.lastTal = UI.cdet.tree; if (window.Sound) Sound.play('good'); const n = treeOf(c.id, UI.cdet.tree).find(x => x.id === id); if (n && nodeState(c, UI.cdet.tree, n).r >= n.max) UI.cdet.sel = null; }
      UI.cdet.keepScroll = true; renderCmd(); break; }
    case 'qspend': { const c = cmdState(UI.cdet.id), road = quickRoad(c.id); if (!road) break; UI.cdet.tree = road;
      const got = quickSpend(c.id, road, c.tal, talentPoints(c), nid => talentAdd(c.id, road, nid));
      if (!got.length) err = 'Nothing left to learn on this road.'; else { if (window.Sound) Sound.play('good'); notify(`${got.length} point${got.length > 1 ? 's' : ''} on ${journeyOf(c.id, road).title}: ${[...new Set(got)].slice(0, 4).join(', ')}${new Set(got).size > 4 ? '…' : ''}`, 'good'); }
      UI.cdet.sel = null; UI.cdet.keepScroll = true; renderCmd(); break; }
    case 'respec': err = talentRespec(UI.cdet.id); renderCmd(); break;
    case 'bsave': talentSave(UI.cdet.id, +id); notify(`Build ${+id + 1} saved`, 'good'); renderCmd(); break;
    case 'bload': err = talentLoad(UI.cdet.id, +id); renderCmd(); break;
    case 'pull': { const r = altarPull(+id); if (r.err) err = r.err; else showReveal(r.out); break; }
    case 'exch': { const [cid, n] = id.split(':'); err = exchangeBuy(cid, +n); break; }
    case 'focus': G.prog.focus = id; invalidateGuide(); break;
    case 'go': if (!goRec(recommendations()[+id].act)) panel = false; break;
    case 'claimTask': { const [w, i] = id.split(':'); err = claimTask(w, +i); break; }
    case 'claimCh': err = claimChapter(id); break;
    case 'claimAll': claimAll(id); break;
    case 'gearAll': { const r = autoEquipAll(); notify(`${r.heroes} commander${r.heroes === 1 ? '' : 's'} equipped${r.away ? ` · ${r.away} away, not changed` : ''}.`, 'good'); if (window.Sound) Sound.play('good'); break; }
    case 'gearNone': if (confirm('Take the gear off every commander at home?')) notify(`${unequipEveryone()} pieces back in the armory.`); break;
    case 'claimEv': { const [k, i] = id.split(':'); err = claimEvent(k, +i); break; }
    case 'shop': err = festShopBuy(id); break;
    case 'tourney': { const best = G.cmds.filter(c => !c.busy).sort((x, y) => (y.level * (1 + y.stars)) - (x.level * (1 + x.stars)))[0], r = tournamentFight(best && best.id); if (r.err) err = r.err; else notify(r.win ? 'Victory in the arena! On to the next champion.' : `${r.champ} wins this bout. Try again.`, r.win ? 'good' : 'bad'); break; }
    case 'campaign': { const r = campaignFight(); if (r.err) err = r.err; else notify(r.win ? `Chapter ${r.ch.n} cleared!` : `Your fleet withdrew from chapter ${r.ch.n} (${Math.round(r.p * 100)}% odds). Build more ships or train a Starward commander.`, r.win ? 'good' : 'bad'); break; }
    case 'trial': { const r = legendTrial(id); if (r.err) err = r.err; else if (!r.win) notify('The trial was too much this time. Grow your army and return.', 'bad'); break; }
    case 'ascLine': err = ascendLine(id); break;
    case 'ascCmd': err = ascendCmd(id); break;
    case 'locate': { const pool = id === 'rift' ? G.camps.filter(c => c.rift) : id === 'lantern' ? G.camps.filter(c => c.lantern) : G.camps.filter(c => c.wonder === id.slice(2)); const c = pool[0]; if (!c) err = 'Not on the map right now.'; else { if (UI.inCity && window.City3D) City3D.exit(); UI.sel = { kind: 'camp', id: c.id }; R.cam.tx = c.x; R.cam.ty = c.y; renderInspect(); } panel = false; break; }
    case 'tier': { const [l, t] = id.split(':'); if (tierUnlocked(t)) UI.tierSel[l] = t; else err = `${TROOPS[t].name} unlock at City Level ${TIER_UNLOCK[TROOPS[t].tier - 1]}.`; break; }
    case 'promote': openPromote(id); panel = false; break;
    case 'pfrom': UI.prom.from = id; renderPromote(); panel = false; break;
    case 'pmax': { const P = UI.prom, one = promoteCost(P.from, P.to, 1); let n = G.troops[P.from] || 0; for (const k in one) n = Math.min(n, Math.floor(G.res[k] / one[k])); P.n = Math.max(0, n); renderPromote(); panel = false; break; }
    case 'pto': UI.prom.to = id; renderPromote(); panel = false; break;
    case 'doPromote': err = startPromote(UI.prom.from, UI.prom.to, UI.prom.n); if (!err) { notify(`Promoting ${fmt(UI.prom.n)} to ${TROOPS[UI.prom.to].name}`, 'good'); closeModal(); } break;
    case 'mcmd2': UI.march.cmd2 = id || null; renderMarch(); panel = false; break;
    case 'healNow': err = healNow(); if (!err) notify('Every wounded soldier is back on their feet.', 'good'); break;
    case 'mbest': if (UI.march) { applyBest(UI.march); renderMarch(); } panel = false; break;
    case 'mdetail': openCmd(id); UI.cdet.back = 'march'; renderCmd(); panel = false; break;
    case 'mback': if (UI.march) renderMarch(); panel = false; break;
    case 'tipOk': G.prog.tipQueue.shift(); window.__tipAt = window.__promptAt = Date.now(); showTip(); panel = false; break;
  }
  if (err) { notify(err, 'bad'); if (window.Sound) Sound.play('error'); }
  if (panel) renderPanel(true);
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset.prom && UI.prom) { UI.prom.n = +t.value; renderPromote(); const s = $('#modalCard [data-prom]'); if (s) s.focus(); } });

/* ---------- Steward tips ---------- */
function showTip() {
  let box = $('#stewardTip'); const q = G.prog && G.prog.tipQueue;
  const showing = box && !box.classList.contains('hidden');
  // one prompt at a time: not next to a tour offer, and 20 s between tips
  const busy = !$('#modal').classList.contains('hidden') || UI.inCity || UI.inSpace || !!document.querySelector('#atlas,.cstudio,#craftBench:not(.hidden),#journey:not(.hidden),#wardrobe:not(.hidden)') || !!(window.Mobile && Mobile.open) || (typeof Tut !== 'undefined' && Tut.step >= 0) || (!showing && (document.getElementById('tutOffer') || Date.now() - (window.__tipAt || 0) < 20000));
  if (!q || !q.length || busy) { if (box) box.classList.add('hidden'); return; }
  if (!box) { box = document.createElement('div'); box.id = 'stewardTip'; document.body.appendChild(box); }
  const t = q[0]; box.innerHTML = `<div class="row"><div class="stw">❦</div><div class="grow"><div class="h">${t.title}</div><div class="small">${t.text}</div></div></div><div class="row end mt"><button class="btn sm" data-pa="tipOk">Got it</button></div>`;
  box.classList.remove('hidden');
  // sit above the selection card instead of under it
  const ins = $('#inspect'), up = ins && !ins.classList.contains('hidden') && ins.offsetHeight; box.style.bottom = up ? (window.innerHeight - ins.getBoundingClientRect().top + 12) + 'px' : '';
}
setInterval(() => { if (G && G.prog) showTip(); }, 1500);

/* ---------- welcome back ---------- */
setTimeout(function welcome() {
  if (!G || !G.prog || !$('#modal').classList.contains('hidden') || UI.inCity || UI.inSpace || (window.Avatar && Avatar.active)) return setTimeout(welcome, 1000);
  const o = window.__offline; if (!o) return; window.__offline = null;
  openModal(`<div class="h big" style="font-size:22px">Welcome back</div><div class="mute">You were away for ${fmtT(o.away)}. ${CN()} kept working.</div>
    <div class="sect">Gathered</div><div class="small">${o.gained}</div>${o.ups.length ? `<div class="sect">Finished</div><div class="small">${o.ups.join(', ')}</div>` : ''}${o.world || ''}
    <div class="dim small mt">Up to 12 hours of production, construction and training carry over while you are away.</div><div class="row end mt"><button class="btn" data-act="close">To work</button></div>`);
}, 2500);

/* ---------- march: two commanders ---------- */
// what each commander is good at, from their talent trees
const ROLE = { vanguard: ['🛡', 'Infantry'], marksman: ['➶', 'Archers'], cavalry: ['♞', 'Cavalry'], siegecraft: ['🔥', 'Siege'], warlord: ['⚔', 'Warlord'], skirmish: ['↯', 'Raider'], steward: ['⛏', 'Gatherer'], mystic: ['✧', 'Mystic'], starward: ['✦', 'Starfleet'] };
const cmdTrees = d => d.trees.slice(0, RARITY[d.rarity].trees);
const roleChips = d => cmdTrees(d).map(t => `<span class="role ${t === 'steward' ? 'gath' : ''}" title="${ARCH[t].name} talents: ${ARCH[t].keys.map(k => KEY_NAME[k]).join(', ')}">${ROLE[t][0]} ${ROLE[t][1]}</span>`).join('');
// total gathering edge: speed x load, as one percentage
function gatherEdge(id) { const k = cmdKeys(id), m = id === 'maren' ? 1.3 : 1; return (1 + (k.gather || 0)) * (1 + (k.load || 0)) * m * m - 1; }
const isGatherer = id => cmdTrees(cmdDef(id)).includes('steward');
// ---- best picks: the commander pair (and gathering troops) that get the most out of this march ----
function combatScore(k, troops, tKind) {
  const n = Math.max(1, sum(troops)); let v = (k.atk || 0) + (k.def || 0) + (k.hp || 0) * .8;
  for (const l of LINES) { const sh = TT.filter(t => TROOPS[t].line === l).reduce((s, t) => s + (troops[t] || 0), 0) / n; v += sh * ((k[l + '_atk'] || 0) + (k[l + '_def'] || 0)); }
  if (tKind === 'city') v += (k.city || 0) * .7;
  return v + (k.march || 0) * .05;
}
function bestPicks(M) {
  const free = G.cmds.filter(c => !c.busy).map(c => c.id); if (!free.length) return { cmd: null, cmd2: null };
  // every march takes two commanders: only pairs are weighed (a lone commander only if no one else is free)
  if (M.kind === 'gather') { free.sort((a, b) => gatherEdge(b) - gatherEdge(a)); return { cmd: free[0], cmd2: free[1] || null }; }
  let best = { cmd: free[0], cmd2: free[1] || null, v: -Infinity };
  for (const a of free) {
    const v1 = combatScore(cmdKeys(a, true), M.troops, M.tKind);
    for (const b of free) if (b !== a) { const v = v1 + combatScore(cmdKeys(b, false), M.troops, M.tKind); if (v > best.v) best = { cmd: a, cmd2: b, v }; }
  }
  return best;
}
// gathering troops: enough load to empty the deposit, best haulers first (load x speed), never more than 60% of any unit at home
function bestGatherTroops(M, e) {
  const t = {}; for (const k of TT) t[k] = 0;
  const lm = loadMult(M.cmd); let need = e.amount;
  for (const k of TT.slice().sort((a, b) => TROOPS[b].load * TROOPS[b].spd - TROOPS[a].load * TROOPS[a].spd)) {
    if (need <= 0) break; const per = TROOPS[k].load * lm, n = Math.min(Math.floor((G.troops[k] || 0) * .6), Math.ceil(need / per));
    if (n > 0) { t[k] = n; need -= n * per; }
  }
  return t;
}
// the best second commander for whoever leads this march
function bestPartner(M) {
  if (!M.cmd) return null; let best = null, bv = 0;
  for (const c of G.cmds) if (!c.busy && c.id !== M.cmd) { const v = combatScore(cmdKeys(c.id, false), M.troops, M.tKind); if (v > bv) { bv = v; best = c.id; } }
  return best;
}
function applyBest(M) {
  const e = findTarget(M.tKind, M.tId);
  const b = bestPicks(M); M.cmd = b.cmd; M.cmd2 = b.cmd2;
  if (M.kind === 'gather' && e) { M.troops = bestGatherTroops(M, e); const b2 = bestPicks(M); M.cmd = b2.cmd; M.cmd2 = b2.cmd2; }
  M.best = { cmd: M.cmd, cmd2: M.cmd2 };
}
const _openMarch = openMarch;
openMarch = function (kind) { _openMarch(kind); if (UI.march) { applyBest(UI.march); renderMarch(); } };
const _renderMarch = renderMarch;
renderMarch = function () {
  _renderMarch();
  const M = UI.march; if (!M) return;
  const pick = $('#modalCard .cmdpick'); if (!pick) return;
  const gath = M.kind === 'gather', order = gath ? G.cmds.slice().sort((a, b) => gatherEdge(b.id) - gatherEdge(a.id)) : G.cmds;
  pick.innerHTML = order.map(c => { const d = cmdDef(c.id), ge = gath ? gatherEdge(c.id) : 0; return `<div class="cpick ${M.cmd === c.id ? 'on' : ''} ${c.busy ? 'off' : ''}" data-act="mcmd" data-id="${c.id}">${M.best && M.best.cmd === c.id ? '<span class="bestb">★ best</span>' : ''}${face(c.id, 40)}<div class="nm" style="color:${RARITY[d.rarity].col}">${d.name.split(' ')[0]}</div><div class="dim small">${gath ? (ge > .0005 ? `<b style="color:#8fd6a4">⛏ +${Math.round(ge * 100)}%</b>` : (isGatherer(c.id) ? '⛏ talents' : 'no ⛏')) : `Lv ${c.level}`}</div></div>`; }).join('') +
    `<div class="cpick ${!M.cmd ? 'on' : ''}" data-act="mcmd" data-id=""><div style="height:40px;display:grid;place-items:center;font-size:22px;color:#777">∅</div><div class="nm">None</div><div class="dim small">—</div></div>`;
  if (M.cmd2 === M.cmd || (M.cmd2 && cmdState(M.cmd2).busy)) M.cmd2 = null;
  const isBest = M.best && M.cmd === M.best.cmd && (gath || M.cmd2 === M.best.cmd2);
  pick.insertAdjacentHTML('beforebegin', `<div class="row sp" style="margin:-4px 0 4px"><span class="dim small">${isBest ? '★ The best combination for this march is selected.' : 'You changed the picks.'}</span><button class="btn ghost sm" data-pa="mbest" ${isBest ? 'disabled' : ''}>★ Best picks</button></div>`);
  if (gath) {
    const mine = G.cmds.filter(c => isGatherer(c.id)), missing = COMMANDERS.filter(d => cmdTrees(d).includes('steward') && !G.cmds.some(c => c.id === d.id));
    pick.insertAdjacentHTML('afterend', `<div class="dim small ghint" style="margin-top:6px">⛏ = how much faster and heavier-laden this commander gathers. Gatherers have the <b>Steward</b> talent tree: spend their talent points there (Heroes tab) to raise it.${mine.length ? ` Your gatherers: ${mine.map(c => cmdDef(c.id).name.split(' ')[0]).join(', ')}.` : ''}${missing.length ? ` Still to find at the Altar: ${missing.slice(0, 4).map(d => d.name.split(' ')[0]).join(', ')}${missing.length > 4 ? ` and ${missing.length - 4} more` : ''}.` : ''}</div>`);
    M.cmd2 = null;
  }
  if (M.cmd && !gath) pick.insertAdjacentHTML('afterend', `<div class="sect">Second commander <span class="dim small">(60% of their bonuses · ★ pair = best partner for ${cmdDef(M.cmd).name.split(' ')[0]}, picked for you)</span></div><div class="cmdpick">${G.cmds.filter(c => c.id !== M.cmd && !c.busy).map(c => `<div class="cpick ${M.cmd2 === c.id ? 'on' : ''}" data-pa="mcmd2" data-id="${c.id}">${face(c.id, 34)}${bestPartner(M) === c.id ? '<span class="bestb">★ pair</span>' : ''}<div class="nm">${cmdDef(c.id).name.split(' ')[0]}</div></div>`).join('')}<div class="cpick ${!M.cmd2 ? 'on' : ''}" data-pa="mcmd2" data-id=""><div style="height:34px;display:grid;place-items:center;color:#777">∅</div><div class="nm">None</div></div></div>`);
  for (const t of TT) { const s = $(`#modalCard [data-mt="${t}"]`); if (s && !(G.troops[t] > 0)) s.closest('.slrow').remove(); }
  const picks = document.querySelectorAll('#modalCard .cmdpick'), gh = $('#modalCard .ghint'); if (picks.length) (gh || picks[picks.length - 1]).insertAdjacentHTML('afterend', marchEffects(M));
};
// what the chosen commanders actually change on this march, in plain words
const pctS = v => `+${(v * 100).toFixed(v < .1 ? 1 : 0)}%`;
const COMBAT_KEYS = ['atk', 'def', 'hp', 'city', 'spear_atk', 'spear_def', 'archer_atk', 'archer_def', 'rider_atk', 'rider_def', 'siege_atk', 'siege_def'];
const TRAVEL_KEYS = ['march', 'gather', 'load'];
function marchEffects(M) {
  if (!M.cmd) return `<div class="card mfx"><div class="h">No commander</div><div class="mute small">No commander, no bonuses. Pick one above.</div></div>`;
  const d = cmdDef(M.cmd), c = cmdState(M.cmd), k1 = cmdKeys(M.cmd, true), k2 = M.cmd2 ? cmdKeys(M.cmd2, false) : {}, gather = M.kind === 'gather';
  const n1 = d.name.split(' ')[0], n2 = M.cmd2 ? cmdDef(M.cmd2).name.split(' ')[0] : '';
  const sent = l => TT.filter(t => TROOPS[t].line === l).reduce((s, t) => s + (M.troops[t] || 0), 0);
  const row = (k, v1, v2, note) => `<div class="fxrow"><span>${TKEY[k] || KEY_NAME[k] || k}${note ? ` <span class="dim small">${note}</span>` : ''}</span><b>${pctS(v1 + v2)}</b>${v2 ? `<span class="dim small">${[v1 >= .0005 ? `${n1} ${pctS(v1)}` : '', `${n2} ${pctS(v2)}`].filter(Boolean).join(' · ')}</span>` : '<span></span>'}</div>`;
  const keys = gather ? [...TRAVEL_KEYS, ...COMBAT_KEYS, ...Object.keys(TKEY)] : [...COMBAT_KEYS, ...Object.keys(TKEY), ...TRAVEL_KEYS];
  const rows = keys.map(k => {
    const travel = TRAVEL_KEYS.includes(k), v1 = k1[k] || 0, v2 = travel ? 0 : (k2[k] || 0); if (v1 + v2 < .0005) return '';
    const line = k.includes('_') ? k.split('_')[0] : null, n = line ? sent(line) : 0;
    const note = line ? (n ? `· ${fmt(n)} ${LINE_NAME[line]} in this march` : `· <span style="color:#e0a060">no ${LINE_NAME[line]} sent, no effect</span>`) : k === 'city' ? (M.tKind === 'city' ? '· applies here' : '· only against cities') : k === 'camp' ? (M.tKind === 'camp' ? '· applies here' : '· only against camps') : k === 'ward' ? '· only when defending home' : '';
    return row(k, v1, v2, note);
  }).join('');
  const sk = [M.cmd, M.cmd2].filter(Boolean).map((cid, i) => abilitiesFor(cid).slice(0, i ? 3 : 6).filter(x => i === 0 || x.fx !== 'passive').map(x => `<span class="fxchip" title="${trigText(x.trig)}: ${abilityText(x, abilityPower(cid, x, !i))}">${FX_ICON[x.fx]} ${x.name}${i ? ` <small>(${cmdDef(cid).name.split(' ')[0]})</small>` : ''}</span>`).join('')).join('');
  const maren = M.cmd === 'maren' ? `<div class="small" style="color:#8fd6a4">${d.name.split(' ')[0]}'s gift: +30% carry load and gathering speed.</div>` : '';
  return `<div class="card mfx"><div class="row sp"><div class="h">In effect on this march</div><button class="btn ghost sm" data-pa="mdetail" data-id="${M.cmd}">${d.name.split(' ')[0]}'s details ⟶</button></div>
    <div class="dim small">${LINE_NAME[d.spec]} specialist${M.cmd2 ? ` · with ${cmdDef(M.cmd2).name.split(' ')[0]} at 60% (combat bonuses only)` : ''}. These stack on top of your research and realm talents.</div>
    <div class="fxlist">${rows}</div>${maren}
    ${M.cmd2 && typeof doctrineOf === 'function' ? (() => { const D = doctrineOf(M.cmd, M.cmd2), cb = comradeBonus(M.cmd, M.cmd2); return `<div class="mdoc"><b>⚭ Doctrine: ${D.name}</b> <span class="small">${D.text}</span>${cb ? ` <span class="small" style="color:#8fd6a4">· Old comrades +${Math.round(cb * 100)}%</span>` : ''}</div>`; })() : M.cmd ? '<div class="dim small mt">Add a second commander to form a doctrine.</div>' : ''}
    <div class="dim small mt">Abilities in this battle (hover for when they fire; the second commander brings their first two at 60%):</div><div class="fxchips">${sk}</div>
    <div class="dim small mt">Bonuses grow with level, stars and talents.</div></div>`;
}
