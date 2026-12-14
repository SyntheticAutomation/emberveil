/* =====================================================================
   The Wayfarer's Road: a board-game journey.
   48 stops in four legs. Each step costs one 🥾 Waystone. Waystones come
   only from building, research, gathering and tasks (not from camps), so
   the Road rewards the side of the realm that fighting doesn't.
   Every fourth stop is a crossroads: the High Road (fights and treasure)
   or the Low Road (shrines, traders, stories). Each leg ends at a
   landmark with rewards found nowhere else: a title and a piece of the
   Wayfarer set. Finish all four legs for a Pilgrim's Crown (a lasting
   production bonus) and a harder pilgrimage begins.
   ===================================================================== */
const JY = { LEG: 12, LEGS: 4, CAP: 40, START: 5 };
const JY_LEGS = [
  { name: 'The Ember Fields', title: 'Wayfarer', slot: 'standard', land: 'The Old Milestone' },
  { name: 'The Fenward Marches', title: 'Roadwarden', slot: 'helm', land: 'The Drowned Chapel' },
  { name: 'The Greyspine Pass', title: 'Pathfinder', slot: 'armor', land: 'The Watcher\'s Stair' },
  { name: 'The Ashen Reaches', title: 'Pilgrim of the Reach', slot: 'weapon', land: 'The Last Lantern' },
];
const JY_STOP = {
  start: { icon: '⚑', name: 'The road begins' }, fork: { icon: '⑂', name: 'Crossroads' }, encounter: { icon: '⚔', name: 'Encounter' }, treasure: { icon: '🎁', name: 'Treasure' },
  shrine: { icon: '⛩', name: 'Shrine' }, merchant: { icon: '⚖', name: 'Trader' }, riddle: { icon: '❓', name: 'Wayside tale' }, landmark: { icon: '★', name: 'Landmark' },
};
const JY_FOES = [['Highwaymen', 'Footpads who never learned to farm.'], ['A Dire Boar', 'Tusks like scythes.'], ['A Bog Wight', 'Cold hands under the reeds.'], ['A Stone Troll', 'It thinks the bridge is its own.'], ['Ash Wraiths', 'What the fire left behind.'], ['A Hill Giant', 'Slow, and very sure of itself.']];
const JY_BLESS = {
  bspeed: { name: 'Mason\'s Blessing', text: 'Construction 15% faster', v: .15 }, rspeed: { name: 'Scholar\'s Blessing', text: 'Research 15% faster', v: .15 },
  gather: { name: 'Harvest Blessing', text: 'Gathering 20% faster', v: .2 }, atk: { name: 'War Blessing', text: 'Attack +8% in every battle', v: .08 },
  cmdxp: { name: 'Teacher\'s Blessing', text: 'Commander XP +25%', v: .25 },
};
const JY_TALES = [
  { t: 'A caravan is stuck in the mud.', a: ['Help them dig it out', { res: 1 }], b: ['Ask what they carry', { gamble: 'sigils' }] },
  { t: 'Lights dance over a dark pool.', a: ['Follow the lights', { gamble: 'glass' }], b: ['Mark the place on your map', { ws: 1 }] },
  { t: 'An old soldier asks for a story of your wars.', a: ['Tell it true', { xp: 1 }], b: ['Tell it grand', { gamble: 'sigils' }] },
  { t: 'A shrine-keeper offers you a choice of two keys.', a: ['The iron key', { mats: 3 }], b: ['The glass key', { gamble: 'glass' }] },
  { t: 'A lost child points the way home.', a: ['Walk them home', { ws: 1 }], b: ['Give them coin for the road', { res: 1 }] },
  { t: 'A peddler swears this map shows a hidden hoard.', a: ['Buy the map', { gamble: 'spd' }], b: ['Laugh and move on', { res: 1 }] },
];
// the Wayfarer set exists only on the Road: hidden from random drops and the bench (not enumerable)
Object.defineProperty(GSETS, 'wayfarer', { enumerable: false, value: { name: 'Wayfarer', two: { xp: .1 }, four: { xp: .15, march: .06 }, text2: 'Commander XP +10%', text4: 'Commander XP +15%, march speed +6%' } });

const jState = () => G.journey ||= { pos: 0, loop: 0, ws: JY.START, route: {}, done: {}, active: null, bless: null, titles: [], crowns: 0, log: [] };
// a tiny seeded random so the road is the same every time you look at it (per pilgrimage)
function jRand(i, salt = 0) { let x = (i + 1) * 374761393 + (jState().loop + 1) * 668265263 + salt * 2147483647; x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }
const jPick = (i, salt, pool) => { const tot = pool.reduce((a, [, w]) => a + w, 0); let x = jRand(i, salt) * tot; for (const [k, w] of pool) if ((x -= w) <= 0) return k; return pool[0][0]; };
const JY_HIGH = [['encounter', 45], ['treasure', 30], ['riddle', 25]], JY_LOW = [['shrine', 35], ['merchant', 30], ['riddle', 20], ['treasure', 15]];
function jType(i) {
  if (i === 0) return 'start'; if (i % JY.LEG === JY.LEG - 1) return 'landmark';
  const s = (i - 1) % 4; if (s === 0) return 'fork';   // crossroads at stops 1, 5, 9, 13 …
  const r = jState().route[i - s]; return r ? jPick(i, 1, r === 'high' ? JY_HIGH : JY_LOW) : null;   // unknown until you choose at the crossroads
}
const jLeg = i => Math.floor(i / JY.LEG);
const jTier = i => 1 + jLeg(i) + 2 * jState().loop;   // how hard / rich a stop is

/* ---------- Waystones: from building, research, gathering and tasks ---------- */
function giveWs(n, why) { const J = jState(), before = J.ws; J.ws = Math.min(JY.CAP, J.ws + n); if (J.ws > before) jRender(); return J.ws - before; }
on('build', () => giveWs(1));
on('research', () => giveWs(1));
on('gather', () => giveWs(1));
{ const _ct = claimTask; claimTask = function (w, i) { const r = _ct(w, i); if (!r) giveWs(w === 'weekly' ? 5 : 2); return r; }; }
if (typeof claimChapter === 'function') { const _cc = claimChapter; claimChapter = function (id) { const r = _cc(id); if (!r) giveWs(3); return r; }; }

// shrine blessings feed the realm's modifiers while they last
{ const _rm = realmMod; realmMod = function (key) { const v = _rm(key), b = G && G.journey && G.journey.bless; return b && b.until > G.t && b.key === key ? v + JY_BLESS[key].v : v; }; }
// Pilgrim's Crowns: +1% production each, up to 5
{ const _rm = realmMod; realmMod = function (key) { const v = _rm(key); return key === 'prod' && G && G.journey ? v + Math.min(5, G.journey.crowns || 0) * .01 : v; }; }

/* ---------- rewards ---------- */
function jLog(msg) { const J = jState(); J.log.unshift(msg); J.log.length = Math.min(J.log.length, 8); }
function jRes(i, mul = 1) { const n = Math.round(campLoot(5 + 8 * jTier(i)) * .5 * mul), out = []; for (const r of RES) { const v = Math.round(n * (r === 'gold' ? .3 : 1)); G.res[r] += v; out.push(`${ic(r)} ${fmt(v)}`); } return out.join(' '); }
const JY_SPD = [3600, 7200, 14400, 28800];
function jSpd(i, kind = 'any') { const s = JY_SPD[Math.min(3, jTier(i) - 1)]; giveSpd(kind, s, 1, 'the Wayfarer\'s Road', true); return `⏱ ${spdLong(s)} ${SPD_KIND[kind].name.toLowerCase()} speedup`; }
function jSig(i, n) { return `✦ ${giveSigils(n || 4 + 2 * jTier(i), 'the Wayfarer\'s Road')} Ember Sigils`; }
function jMats(n) { const ks = Object.keys(MATS).filter(k => k !== 'glass'), got = {}; for (let j = 0; j < n; j++) { const k = pick(ks); giveMat(k, 1); got[k] = (got[k] || 0) + 1; } return Object.entries(got).map(([k, v]) => `${MATS[k].icon} ${v}`).join(' '); }
function jTreasure(i) { const r = Math.random(); return r < .35 ? jSpd(i) : r < .65 ? jSig(i) : r < .85 ? jRes(i, 1.5) : jMats(3 + jTier(i)); }
function jTale(i, opt) {
  if (opt.res) return jRes(i); if (opt.ws) return `🥾 +${giveWs(opt.ws)} Waystone`; if (opt.mats) return jMats(opt.mats);
  if (opt.xp) { const c = G.cmds.slice().sort((a, b) => a.level - b.level)[0]; if (c) { gainXP(c.id, 300 * jTier(i)); return `${cmdDef(c.id).name.split(' ')[0]} learns from the telling (+${fmt(300 * jTier(i))} XP)`; } return 'A good story, well told.'; }
  if (opt.gamble) { if (Math.random() < .5) return 'Nothing came of it.'; return opt.gamble === 'glass' ? `🔮 ${giveMat('glass', 1 + Math.floor(jTier(i) / 3))} Ashen Glass` : opt.gamble === 'spd' ? jSpd(i) : jSig(i, 8 + 3 * jTier(i)); }
  return '';
}
function jLandmark(i) {
  const J = jState(), L = JY_LEGS[jLeg(i)], rar = Math.min(4, 2 + J.loop), it = makeItem(L.slot, rar);
  it.set = 'wayfarer'; it.name = `Wayfarer ${it.name.split(' ').slice(-1)[0]}`; it.road = true;
  if (!J.titles.includes(L.title)) J.titles.push(L.title);
  return `★ ${it.name} (${GRAR[rar].name}) · title "${L.title}"`;
}
// a road encounter: your commander against a foe; the odds are shown before you roll
const jFoe = i => JY_FOES[Math.floor(jRand(i, 7) * JY_FOES.length)];
function jCmdScore(c) { const d = cmdDef(c.id); return c.level * (1 + .2 * d.rarity) * (1 + .12 * ((c.stars || 1) - 1)); }
function jOdds(i, cid) { const c = cmdState(cid); if (!c) return 0; const S = 8 + 9 * jTier(i); return clamp(.5 + (jCmdScore(c) - S) / (2 * S), .1, .95); }

/* ---------- moving and resolving ---------- */
function jTravel() {
  const J = jState(); if (J.active) return 'Finish what is in front of you first.'; if (J.ws < 1) return 'No Waystones. Build, research, gather and finish tasks to earn more.';
  J.ws--; J.pos++;
  if (J.pos >= JY.LEG * JY.LEGS) { J.crowns = (J.crowns || 0) + 1; J.loop++; J.pos = 0; J.route = {}; J.done = {}; jLog(`👑 A pilgrimage complete: Pilgrim's Crown ${J.crowns} (+${Math.min(5, J.crowns)}% production). The road begins again, harder and richer.`); notify(`👑 Pilgrim's Crown! The road begins again.`, 'season'); jRender(); return null; }
  J.active = { i: J.pos, type: jType(J.pos) }; return null;
}
function jAct(a, v) {
  const J = jState(), A = J.active; if (!A) return 'Nothing to do here.'; const i = A.i, done = msg => { J.done[i] = msg; J.active = null; jLog(`${JY_STOP[A.type].icon} ${msg}`); return null; };
  if (A.type === 'fork') { if (v !== 'high' && v !== 'low') return 'Choose a road.'; J.route[i] = v; return done(v === 'high' ? 'Took the High Road.' : 'Took the Low Road.'); }
  if (A.type === 'treasure') return done(jTreasure(i));
  if (A.type === 'landmark') return done(jLandmark(i));
  if (A.type === 'riddle') { const T = JY_TALES[Math.floor(jRand(i, 3) * JY_TALES.length)], o = v === 'b' ? T.b : T.a; return done(`${o[0]}: ${jTale(i, o[1]) || 'done.'}`); }
  if (A.type === 'shrine') { if (a === 'leave') return done('Passed the shrine by.'); if (!JY_BLESS[v]) return 'Choose a blessing.'; J.bless = { key: v, until: G.t + 3600 }; return done(`${JY_BLESS[v].name}: ${JY_BLESS[v].text} for an hour.`); }
  if (A.type === 'merchant') {
    if (a === 'leave') return done('Left the trader.');
    const ks = Object.keys(MATS).filter(k => k !== 'glass'), M = matState();
    if (v === 'glass') { const k = ks.filter(k => (M[k] || 0) >= 5).sort((x, y) => M[y] - M[x])[0]; if (!k) return 'You need 5 of one common material.'; M[k] -= 5; giveMat('glass', 1); return done(`Traded 5 ${MATS[k].name} for an Ashen Glass.`); }
    if (v === 'spd') { if (G.prog.esig < 12) return 'You need 12 Ember Sigils.'; G.prog.esig -= 12; return done(`Traded 12 sigils for a ${jSpd(i, 'build').replace('⏱ ', '')}.`); }
    if (v === 'ws') { const c = { gold: 1500 * jTier(i) }; if (!afford(c)) return 'Not enough gold.'; pay(c); return done(`Bought 2 Waystones (+${giveWs(2)}).`); }
    return 'Choose a trade.';
  }
  if (A.type === 'encounter') {
    if (a === 'leave') return done('Went around them.');
    const c = cmdState(v); if (!c || c.busy) return 'Choose a commander who is at home.';
    if (A.lost) { if (J.ws < 1) return 'No Waystones for another try.'; J.ws--; }
    const p = jOdds(i, v), roll = Math.random(), [foe] = jFoe(i); A.roll = { p, r: roll, cid: v };
    if (roll < p) { gainXP(v, 250 * jTier(i)); return done(`${cmdDef(v).name.split(' ')[0]} beat ${foe}: ${jRes(i, 1.2)}, +${fmt(250 * jTier(i))} XP${Math.random() < .3 ? ' · ' + jTreasure(i) : ''}.`); }
    gainXP(v, 60 * jTier(i)); A.lost = (A.lost || 0) + 1; jLog(`⚔ ${cmdDef(v).name.split(' ')[0]} was driven off by ${foe}.`); return 'lost';
  }
  return 'Unknown stop.';
}

/* ---------- the window ---------- */
const JW = { cid: null };
function jRoadSVG() {
  const J = jState(), leg = jLeg(J.pos), from = leg * JY.LEG, W = 640, H = 150, X = k => 40 + k * (W - 80) / (JY.LEG - 1), Y = k => 75 + Math.sin(k * .9) * 38;
  let d = ''; for (let k = 0; k < JY.LEG; k++) d += `${k ? 'L' : 'M'}${X(k).toFixed(1)},${Y(k).toFixed(1)}`;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="jroad"><path d="${d}" class="jpath"/><path d="${d}" class="jpath2" style="stroke-dasharray:${(J.pos - from) / (JY.LEG - 1) * 1000} 1000" pathLength="1000"/>`;
  for (let k = 0; k < JY.LEG; k++) {
    const i = from + k, t = jType(i), here = i === J.pos, past = i < J.pos || (here && J.done[i]);
    s += `<g class="jstop ${here ? 'here' : past ? 'past' : ''} ${t || 'unknown'}" transform="translate(${X(k)},${Y(k)})"><circle r="${t === 'landmark' ? 17 : 13}"/><text y="5">${t ? JY_STOP[t].icon : '?'}</text>${here ? '<text class="jme" y="-24">🥾</text>' : ''}</g>`;
  }
  return s + '</svg>';
}
function jEventHTML() {
  const J = jState(), A = J.active; if (!A) return '';
  const i = A.i, tier = jTier(i), head = (t, sub) => `<div class="jev-h">${JY_STOP[A.type].icon} <b>${t}</b>${sub ? `<div class="dim small">${sub}</div>` : ''}</div>`;
  if (A.type === 'fork') { const pv = road => Array.from({ length: 3 }, (_, k) => JY_STOP[jPick(i + k + 1, 1, road === 'high' ? JY_HIGH : JY_LOW)].icon).join(' ');
    return head('Crossroads', 'Choose the next three stops.') + `<div class="jforks"><button class="jfork" data-jy="act" data-v="high"><b>⛰ The High Road</b><span>${pv('high')}</span><small>Fights and treasure</small></button><button class="jfork" data-jy="act" data-v="low"><b>🌾 The Low Road</b><span>${pv('low')}</span><small>Shrines, traders and tales</small></button></div>`; }
  if (A.type === 'treasure') return head('Treasure', 'Something glints by the road.') + '<button class="btn" data-jy="act">🎁 Open it</button>';
  if (A.type === 'landmark') { const L = JY_LEGS[jLeg(i)]; return head(L.land, `The end of ${L.name}.`) + `<div class="small">Claim the <b>Wayfarer ${GSLOT[L.slot].name.toLowerCase()}</b> (${GRAR[Math.min(4, 2 + J.loop)].name}, Wayfarer set: ${GSETS.wayfarer.text2}; 4 pieces: ${GSETS.wayfarer.text4}) and the title <b>“${L.title}”</b>.</div><button class="btn mt" data-jy="act">★ Claim</button>`; }
  if (A.type === 'riddle') { const T = JY_TALES[Math.floor(jRand(i, 3) * JY_TALES.length)]; return head('Wayside tale', T.t) + `<div class="row" style="gap:8px"><button class="btn ghost" data-jy="act" data-v="a">${T.a[0]}</button><button class="btn ghost" data-jy="act" data-v="b">${T.b[0]}</button></div>`; }
  if (A.type === 'shrine') { const opts = Object.keys(JY_BLESS).sort((a, b) => jRand(i, a.length) - jRand(i, b.length)).slice(0, 3);
    return head('Shrine', 'Choose one blessing. It lasts an hour of play.') + `<div class="jforks">${opts.map(k => `<button class="jfork" data-jy="act" data-v="${k}"><b>${JY_BLESS[k].name}</b><small>${JY_BLESS[k].text}</small></button>`).join('')}</div><button class="btn ghost sm mt" data-jy="leave">Walk on</button>`; }
  if (A.type === 'merchant') return head('Trader', 'One trade, then the road.') + `<div class="jforks">
      <button class="jfork" data-jy="act" data-v="glass"><b>5 common materials → 🔮 1 Ashen Glass</b><small>Uses your most plentiful one</small></button>
      <button class="jfork" data-jy="act" data-v="spd"><b>12 ✦ Ember Sigils → ⏱ ${spdLong(JY_SPD[Math.min(3, tier - 1)])}</b><small>Build speedup</small></button>
      <button class="jfork" data-jy="act" data-v="ws"><b>${fmt(1500 * tier)} ◎ gold → 🥾 2 Waystones</b><small>Up to ${JY.CAP}</small></button></div><button class="btn ghost sm mt" data-jy="leave">Leave</button>`;
  if (A.type === 'encounter') {
    const [foe, desc] = jFoe(i), idle = G.cmds.filter(c => !c.busy).sort((a, b) => jCmdScore(b) - jCmdScore(a)); if (!JW.cid || !idle.some(c => c.id === JW.cid)) JW.cid = idle[0] && idle[0].id;
    const p = JW.cid ? jOdds(i, JW.cid) : 0;
    return head(foe, desc) + (A.roll ? `<div class="jroll ${A.roll.r < A.roll.p ? 'win' : 'lose'}">🎲 Rolled ${Math.round(A.roll.r * 100)} · needed under ${Math.round(A.roll.p * 100)}</div>` : '') +
      `<div class="row" style="gap:8px;align-items:center"><select class="winput" data-jy="cmd">${idle.map(c => `<option value="${c.id}" ${c.id === JW.cid ? 'selected' : ''}>${cmdDef(c.id).name} · Lv ${c.level}</option>`).join('')}</select>
      <span class="small">Chance <b style="color:${p >= .6 ? 'var(--green)' : p >= .4 ? '#ffd166' : 'var(--red)'}">${Math.round(p * 100)}%</b></span></div>
      <div class="row mt" style="gap:8px"><button class="btn red" data-jy="act" data-v="${JW.cid || ''}" ${JW.cid && (!A.lost || J.ws >= 1) ? '' : 'disabled'}>⚔ ${A.lost ? 'Fight again (1 🥾)' : 'Fight'}</button><button class="btn ghost" data-jy="leave">Go around</button></div>
      <div class="dim small mt">Win: resources and ${fmt(250 * tier)} commander XP (sometimes treasure). Lose: a little XP, and another try costs a Waystone. Stronger, rarer, starred commanders have better odds.</div>`;
  }
  return '';
}
function journeyHTML() {
  const J = jState(), leg = jLeg(J.pos), L = JY_LEGS[leg], b = J.bless && J.bless.until > G.t ? J.bless : null;
  return `<div class="jy-card"><div class="row sp"><div><div class="h big">🥾 The Wayfarer's Road</div><div class="dim small">${J.loop ? `Pilgrimage ${J.loop + 1} · ` : ''}Leg ${leg + 1} of 4: <b>${L.name}</b> · stop ${J.pos % JY.LEG + 1} of ${JY.LEG}</div></div><button class="btn ghost sm" data-jy="close">✕</button></div>
    ${jRoadSVG()}
    <div class="row sp"><span><b style="font-size:18px">🥾 ${J.ws}</b> <span class="dim small">Waystones (up to ${JY.CAP})</span></span>${b ? `<span class="small jbless">⛩ ${JY_BLESS[b.key].name} · ${fmtT(b.until - G.t)}</span>` : ''}<button class="btn" data-jy="travel" ${J.active || J.ws < 1 ? 'disabled' : ''}>Walk on →</button></div>
    ${J.active ? `<div class="jev">${jEventHTML()}</div>` : J.done[J.pos] ? `<div class="jev dim small">${J.done[J.pos]}</div>` : `<div class="jev dim small">The road waits. Each step costs one Waystone.</div>`}
    ${J.log.length ? `<div class="jlog">${J.log.slice(0, 4).map(l => `<div>${l}</div>`).join('')}</div>` : ''}
    <details class="jwhere"><summary class="small">Where rewards come from</summary><div class="small">
      <div>🥾 <b>Waystones</b>: +1 per building finished, research finished and gathering trip; +2 per daily task, +5 per weekly task, +3 per chapter.</div>
      <div>⚔ <b>Marauder camps</b>: resources, crafting materials, gear, relics, chests (rare sigils and fragments).</div>
      <div>⏱ <b>Speedups</b>: City Level milestones, tasks, chapters, festivals and this road.</div>
      <div>★ <b>Only on this road</b>: the Wayfarer gear set, road titles and Pilgrim's Crowns (+1% production each, up to 5).</div>
      ${J.titles.length ? `<div class="mt">Titles: ${J.titles.map(t => `<span class="pill">${t}</span>`).join(' ')} · Crowns: ${J.crowns || 0}</div>` : ''}</div></details></div>`;
}
function jRender() { const el = document.getElementById('journey'); if (el && !el.classList.contains('hidden')) el.innerHTML = journeyHTML(); jBadge(); }
function openJourney() { let el = document.getElementById('journey'); if (!el) { el = document.createElement('div'); el.id = 'journey'; document.body.appendChild(el); } el.classList.remove('hidden'); el.innerHTML = journeyHTML(); }
const closeJourney = () => { const el = document.getElementById('journey'); if (el) el.classList.add('hidden'); };
function jBadge() { const b = document.getElementById('jyBtn'); if (b && G && G.journey !== undefined) b.querySelector('i').textContent = jState().ws; }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-jy]'); if (!b || b.tagName === 'SELECT') return; const a = b.dataset.jy;
  if (a === 'open') return openJourney(); if (a === 'close') return closeJourney();
  let r = null;
  if (a === 'travel') r = jTravel();
  if (a === 'act' || a === 'leave') { r = jAct(a, b.dataset.v); if (r === 'lost') r = null; }
  if (r) notify(r, 'bad'); else if (window.Sound) Sound.play('click');
  jRender();
});
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.jy === 'cmd') { JW.cid = e.target.value; jRender(); } });
// a button on the map's left bar, with your Waystones
(function addBtn() {
  const cf = document.getElementById('cfBtn'); if (!cf) return setTimeout(addBtn, 500); if (document.getElementById('jyBtn')) return;
  cf.insertAdjacentHTML('afterend', '<button id="jyBtn" data-jy="open" title="The Wayfarer\'s Road: walk it with Waystones for rewards found nowhere else"><span>🥾</span><em>The Road · <i>0</i></em></button>');
  setTimeout(jBadge, 1000);
})();
setInterval(() => { jBadge(); const J = G && G.journey; if (J && J.bless && J.bless.until <= G.t) { notify(`⛩ ${JY_BLESS[J.bless.key].name} has faded.`, 'info'); J.bless = null; jRender(); } }, 2000);
