/* =====================================================================
   EMBERVEIL — nations of origin
   Every realm descends from one of fifteen historical nations. A nation gives:
     · strengths and weaknesses drawn from the realm's real levers (production, research, walls, loot, terrain…)
     · a power CURVE: when in the game it is strongest (early, mid, late, or steady)
     · a REPUTATION that colours how rival realms first regard you
     · a founding EPIC commander from that nation's history
   Balance: every effect has a price in a shared value table (NV). A nation's strengths are scaled so that
   strengths minus weaknesses always equal the same budget, and every curve averages the same across the
   four stages of the game. So nations differ in shape and timing, never in total worth.
   ===================================================================== */
const NATION_BUDGET = 40;
// value of +100% of each effect (or of +1 point of relations), in budget points
const NV = { atk: 300, def: 280, hp: 250, prod: 220, prod_food: 60, prod_wood: 60, prod_stone: 60, prod_gold: 80, winter: 55, bcost: 150, bspeed: 160, rspeed: 140, tspeed: 100,
  gather: 60, load: 40, march: 90, spear_atk: 90, archer_atk: 90, rider_atk: 90, siege_atk: 70, spear_def: 80, archer_def: 80, rider_def: 80, siege_def: 50,
  wall: 150, loot: 50, cmdxp: 70, protect: 60, relations: .4, plains: 60, hills: 60, highland: 60, opener: 70, secondwind: 60, morale: 60, outnum: 60, camp: 50, fort: 70 };
const NLABEL = { atk: 'Attack', def: 'Defense', hp: 'Health', prod: 'All production', prod_food: 'Grain production', prod_wood: 'Timber production', prod_stone: 'Stone production', prod_gold: 'Gold production',
  winter: 'Production in winter', bcost: 'Building costs', bspeed: 'Construction speed', rspeed: 'Research speed', tspeed: 'Training speed', gather: 'Gathering speed', load: 'Carry load', march: 'March speed',
  spear_atk: 'Infantry attack', archer_atk: 'Archer attack', rider_atk: 'Cavalry attack', siege_atk: 'Siege attack', spear_def: 'Infantry defense', archer_def: 'Archer defense', rider_def: 'Cavalry defense', siege_def: 'Siege defense',
  wall: 'Wall strength', loot: 'Spoils', cmdxp: 'Commander XP', protect: 'Raid protection', relations: 'Starting relations', plains: 'Fighting on plains', hills: 'Fighting in hills', highland: 'Fighting in highlands',
  opener: 'Attack in the first 3 rounds', secondwind: 'Attack from round 7', morale: 'Morale held', outnum: 'Defense when outnumbered', camp: 'Attack vs marauder camps', fort: 'Attack vs walls' };
// four stages of the game by City Level (1-24, 25-49, 50-74, 75-100); each curve averages 1
const NCURVE = { early: [1.45, 1.1, .8, .65], mid: [.85, 1.3, 1.1, .75], late: [.65, .85, 1.15, 1.35], steady: [1, 1, 1, 1] };
const NCURVE_TXT = { early: 'Strongest early, fading late', mid: 'Peaks in the middle ages of the realm', late: 'Starts modest, strongest late', steady: 'The same strength from start to finish' };
const NREP = { feared: 'Feared: rival realms start colder toward you', trusted: 'Trusted: rival realms start warmer toward you', neutral: 'Neutral reputation' };
const BATTLE_KEYS = new Set(['plains', 'hills', 'highland', 'opener', 'secondwind', 'morale', 'outnum', 'camp', 'fort', 'loot']);

const NATIONS = {
  joseon: { name: 'Joseon', era: 'Korea, 1392–1897', col: '#3a7bd5', icon: '☯', curve: 'mid', rep: 'neutral',
    pitch: 'A scholar-kingdom behind mountain walls and a navy of iron-roofed ships. Hard to crack, patient, and ruinous to anyone who lays siege.',
    plus: { wall: .3, def: .05, protect: .3, prod_food: .1 }, minus: { march: .08, loot: .2 },
    cmd: { id: 'yisunsin', name: 'Yi Sun-sin', title: 'Admiral of the Turtle Ships', spec: 'siege', trees: 'vanguard,starward,siegecraft', glyph: 'wave', color: '#4a8fe0', skin: 3, hair: 'bun', hairCol: '#120d0a', face: 'm', age: 47, mark: 'beard', lore: 'Never lost a battle at sea, and won his greatest with thirteen ships against more than a hundred.' } },
  mongol: { name: 'The Mongol Empire', era: 'Central Asia, 1206–1368', col: '#c0392b', icon: '♞', curve: 'early', rep: 'feared',
    pitch: 'Horse archers who crossed a continent in a generation. Fast, rich in plunder, and strongest before the walls of the world grow tall.',
    plus: { rider_atk: .15, march: .15, loot: .25, plains: .1, camp: .1 }, minus: { bcost: .1, wall: .2 },
    cmd: { id: 'subutai', name: 'Subutai', title: 'The Dog of War', spec: 'rider', trees: 'cavalry,skirmish,warlord', glyph: 'horse', color: '#d9534f', skin: 4, hair: 'tail', hairCol: '#120d0a', face: 'm', age: 52, mark: 'scar', lore: 'Directed more than twenty campaigns across two continents and was never beaten in the field.' } },
  byzantium: { name: 'The Byzantine Empire', era: 'Constantinople, 330–1453', col: '#7d3c98', icon: '☩', curve: 'steady', rep: 'trusted',
    pitch: 'A thousand-year empire held together by triple walls, gold coin and diplomacy. Rarely the strongest army; almost never the one that falls.',
    plus: { wall: .25, prod_gold: .15, relations: 15, def: .04 }, minus: { tspeed: .1 },
    cmd: { id: 'belisarius', name: 'Belisarius', title: 'The Last of the Romans', spec: 'spear', trees: 'warlord,vanguard,siegecraft', glyph: 'crown', color: '#9b59b6', skin: 2, hair: 'short', hairCol: '#2a1a12', face: 'm', age: 45, mark: 'beard', lore: 'Won back Africa and Italy for the empire with armies smaller than the cities he took.' } },
  mali: { name: 'The Mali Empire', era: 'West Africa, 1235–1670', col: '#e6a817', icon: '☀', curve: 'mid', rep: 'trusted',
    pitch: 'The richest realm of its age, built on gold fields and the caravan trade. Wealth first, war when it must.',
    plus: { prod_gold: .3, gather: .15, load: .2 }, minus: { prod_stone: .1, atk: .03 },
    cmd: { id: 'sundiata', name: 'Sundiata Keita', title: 'The Lion of Mali', spec: 'rider', trees: 'steward,warlord,cavalry', glyph: 'sun', color: '#f0b429', skin: 8, hair: 'short', hairCol: '#120d0a', face: 'm', age: 40, mark: '', lore: 'Rose from exile to unite the Mande peoples and found an empire of gold.' } },
  song: { name: 'The Song Dynasty', era: 'China, 960–1279', col: '#c0392b', icon: '✒', curve: 'late', rep: 'neutral',
    pitch: 'Printers, engineers and the first gunpowder weapons. Slow to start; by the late ages its scholars and walls outpace everyone.',
    plus: { rspeed: .2, bspeed: .08, spear_def: .1, fort: .1 }, minus: { rider_atk: .1, march: .05 },
    cmd: { id: 'yuefei', name: 'Yue Fei', title: 'The Loyal General', spec: 'spear', trees: 'vanguard,marksman,warlord', glyph: 'shield', color: '#e74c3c', skin: 3, hair: 'bun', hairCol: '#120d0a', face: 'm', age: 38, mark: 'beard', lore: 'His army was said to be easier to move a mountain than to shake.' } },
  kamakura: { name: 'Kamakura Japan', era: 'Japan, 1185–1333', col: '#e84393', icon: '⛩', curve: 'early', rep: 'neutral',
    pitch: 'Mounted archers bound by honour, who learn fast and strike first. Lean harvests; fierce opening blows.',
    plus: { archer_atk: .12, morale: .2, opener: .1, cmdxp: .2 }, minus: { prod_food: .08, gather: .1 },
    cmd: { id: 'tomoe', name: 'Tomoe Gozen', title: 'Rider of the Genpei War', spec: 'archer', trees: 'cavalry,marksman,skirmish', glyph: 'bow', color: '#ff6b9d', skin: 1, hair: 'long', hairCol: '#120d0a', face: 'f', age: 27, mark: '', lore: 'An archer of rare strength and a rider no horse could throw; a warrior worth a thousand.' } },
  rome: { name: 'The Roman Republic', era: 'Italy, 509–27 BC', col: '#b03a2e', icon: '🦅', curve: 'mid', rep: 'feared',
    pitch: 'Legions, roads and engineers. Drills its soldiers fast, builds fast, and marches on straight roads. Never rich in gold.',
    plus: { spear_atk: .12, march: .08, bspeed: .08, tspeed: .1 }, minus: { prod_gold: .1 },
    cmd: { id: 'scipio', name: 'Scipio Africanus', title: 'Victor of Zama', spec: 'spear', trees: 'warlord,siegecraft,vanguard', glyph: 'crown', color: '#c0392b', skin: 2, hair: 'short', hairCol: '#3a2414', face: 'm', age: 33, mark: '', lore: 'Beat Hannibal at his own game and ended a war that had nearly ended Rome.' } },
  england: { name: 'The Kingdom of England', era: 'England, 1066–1485', col: '#c0392b', icon: '⚔', curve: 'mid', rep: 'neutral',
    pitch: 'Yeoman longbowmen and timbered shires. Deadly behind a line of stakes, at its best when outnumbered.',
    plus: { archer_atk: .15, outnum: .12, prod_wood: .1 }, minus: { prod_food: .06, rider_def: .08 },
    cmd: { id: 'henryv', name: 'Henry V', title: 'The Victor of Agincourt', spec: 'archer', trees: 'marksman,warlord,vanguard', glyph: 'bow', color: '#c0392b', skin: 0, hair: 'short', hairCol: '#4a2d1a', face: 'm', age: 28, mark: '', lore: 'Led a sick, outnumbered army through the mud of Agincourt and won.' } },
  france: { name: 'The Kingdom of France', era: 'France, 987–1792', col: '#2e5bba', icon: '⚜', curve: 'late', rep: 'neutral',
    pitch: 'Knights, cathedrals and a nation that rallies hardest when all seems lost. Grows stronger the longer the war goes on.',
    plus: { morale: .25, hp: .05, cmdxp: .15, rider_def: .1 }, minus: { bcost: .06 },
    cmd: { id: 'joan', name: 'Joan of Arc', title: 'The Maid of Orléans', spec: 'rider', trees: 'warlord,mystic,cavalry', glyph: 'flame', color: '#3f6fd8', skin: 0, hair: 'short', hairCol: '#5a3a22', face: 'f', age: 19, mark: '', lore: 'A farmer\'s daughter who lifted the siege of Orléans and crowned a king.' } },
  ethiopia: { name: 'The Ethiopian Empire', era: 'Ethiopia, 1270–1974', col: '#27ae60', icon: '✝', curve: 'steady', rep: 'trusted',
    pitch: 'A highland empire no invader could hold. Strong on its mountains and behind its stores; slow to travel and slow to change.',
    plus: { highland: .15, hills: .1, def: .05, protect: .2 }, minus: { march: .06, rspeed: .06 },
    cmd: { id: 'amdaseyon', name: 'Amda Seyon', title: 'Pillar of Zion', spec: 'spear', trees: 'vanguard,mystic,steward', glyph: 'mountain', color: '#2ecc71', skin: 7, hair: 'short', hairCol: '#120d0a', face: 'm', age: 41, mark: 'beard', lore: 'Doubled the size of his empire and turned back every army that crossed his mountains.' } },
  aztec: { name: 'The Aztec Empire', era: 'Mexico, 1428–1521', col: '#16a085', icon: '☼', curve: 'early', rep: 'feared',
    pitch: 'Eagle and jaguar warriors raised in constant war. Rich harvests, fast-learning captains, and no horses at all.',
    plus: { atk: .05, cmdxp: .3, prod_food: .15, camp: .12 }, minus: { rider_atk: .15, rider_def: .15 },
    cmd: { id: 'moctezuma', name: 'Moctezuma I', title: 'He Who Shoots Arrows at the Sky', spec: 'spear', trees: 'warlord,skirmish,mystic', glyph: 'sun', color: '#1abc9c', skin: 5, hair: 'long', hairCol: '#120d0a', face: 'm', age: 50, mark: '', lore: 'Built the Triple Alliance into an empire and Tenochtitlan into a wonder.' } },
  ottoman: { name: 'The Ottoman Empire', era: 'Anatolia, 1299–1922', col: '#c0392b', icon: '☾', curve: 'late', rep: 'feared',
    pitch: 'Great bombards, the janissary corps and an empire that broke the strongest walls in the world. Rivals do not forget it.',
    plus: { siege_atk: .2, fort: .15, tspeed: .1, prod: .04 }, minus: { relations: 15 },
    cmd: { id: 'mehmed', name: 'Mehmed II', title: 'The Conqueror', spec: 'siege', trees: 'siegecraft,warlord,marksman', glyph: 'moon', color: '#e74c3c', skin: 2, hair: 'short', hairCol: '#2a1a12', face: 'm', age: 21, mark: 'beard', lore: 'Took Constantinople at twenty-one, with guns cast for the purpose.' } },
  norse: { name: 'The Norse Kingdoms', era: 'Scandinavia, 793–1066', col: '#5d6d7e', icon: 'ᚱ', curve: 'early', rep: 'feared',
    pitch: 'Raiders, traders and settlers who sailed everywhere. Thrive in winter, carry home every coin, and care little for books.',
    plus: { loot: .3, march: .1, atk: .04, winter: .2 }, minus: { rspeed: .12 },
    cmd: { id: 'hardrada', name: 'Harald Hardrada', title: 'The Last Viking King', spec: 'spear', trees: 'skirmish,vanguard,warlord', glyph: 'mountain', color: '#85929e', skin: 0, hair: 'long', hairCol: '#c89a5a', face: 'm', age: 50, mark: 'beard', lore: 'Guarded an emperor in Constantinople before taking a crown of his own.' } },
  persia: { name: 'Achaemenid Persia', era: 'Iran, 550–330 BC', col: '#d4ac0d', icon: '❂', curve: 'mid', rep: 'trusted',
    pitch: 'The first great empire of many peoples, held by roads, tolerance and a royal guard. Broad strength rather than a single edge.',
    plus: { prod: .06, relations: 20, load: .1, archer_def: .1 }, minus: { atk: .02 },
    cmd: { id: 'cyrus', name: 'Cyrus the Great', title: 'King of the Four Corners', spec: 'archer', trees: 'warlord,steward,cavalry', glyph: 'crown', color: '#f1c40f', skin: 3, hair: 'short', hairCol: '#1a120c', face: 'm', age: 50, mark: 'beard', lore: 'Founded an empire from the Aegean to the Indus and let its peoples keep their gods.' } },
  inca: { name: 'The Inca Empire', era: 'The Andes, 1438–1533', col: '#e67e22', icon: '⛰', curve: 'late', rep: 'neutral',
    pitch: 'Mountain terraces, storehouses and thousands of miles of road. Builds in stone better than anyone; slow to drill an army.',
    plus: { march: .12, prod_food: .1, prod_stone: .2, highland: .1, bspeed: .05 }, minus: { loot: .15, tspeed: .06 },
    cmd: { id: 'pachacuti', name: 'Pachacuti', title: 'He Who Remakes the World', spec: 'spear', trees: 'steward,vanguard,warlord', glyph: 'sun', color: '#f39c12', skin: 5, hair: 'short', hairCol: '#120d0a', face: 'm', age: 45, mark: '', lore: 'Turned a small kingdom around Cusco into the largest empire of the Americas.' } },
};

/* ---------- balance: price every effect, scale strengths to the budget ---------- */
const nValue = fx => Object.entries(fx).reduce((s, [k, v]) => s + (NV[k] || 0) * v, 0);
for (const id in NATIONS) {
  const N = NATIONS[id], cost = nValue(N.minus), raw = nValue(N.plus), k = (NATION_BUDGET + cost) / raw;
  N.fx = {}; for (const key in N.plus) N.fx[key] = +(N.plus[key] * k).toFixed(key === 'relations' ? 0 : 3);
  for (const key in N.minus) N.fx[key] = -N.minus[key];
  N.net = +(nValue(N.fx)).toFixed(1);
}
/* ---------- founding commanders (epic, exclusive to their nation) ---------- */
const NATION_DRESS = { joseon: 'star', mongol: 'vharr', byzantium: 'dusk', mali: 'wander', song: 'star', kamakura: 'star', rome: 'wander', england: 'reach', france: 'reach', ethiopia: 'wander', aztec: 'wander', ottoman: 'dusk', norse: 'iron', persia: 'dusk', inca: 'wander' };
if (typeof FACTION_DRESS !== 'undefined') for (const id in NATION_DRESS) { FACTION_DRESS[id] = FACTION_DRESS[NATION_DRESS[id]]; FACTION_EYES[id] = id === 'joseon' || id === 'mongol' || id === 'song' || id === 'kamakura' ? ['monolid', 'almond', 'hooded'] : FACTION_EYES[NATION_DRESS[id]]; }
for (const id in NATIONS) {
  const c = NATIONS[id].cmd;
  FACTIONS[id] = { name: NATIONS[id].name, lang: 'history: a real person of ' + NATIONS[id].era.split(',')[0], col: NATIONS[id].col };
  COMMANDERS.push({ id: c.id, name: c.name, title: c.title, faction: id, rarity: 3, spec: c.spec, trees: c.trees.split(','), glyph: c.glyph, color: c.color, light: lightenHex(c.color, .55),
    look: { skin: c.skin, hair: c.hair, hairCol: c.hairCol, face: c.face, age: c.age, mark: c.mark }, lore: c.lore, unlock: 'nation:' + id, starter: false, historical: true,
    bonus: `${{ spear: 'Infantry', archer: 'Archers', rider: 'Cavalry', siege: 'Siege' }[c.spec]} +19% atk/def` });
}
{ const _ap = altarPool; altarPool = r => _ap(r).filter(d => !(d.unlock || '').startsWith('nation:')); }

/* ---------- effects ---------- */
const nationOf = () => G && G.nation && NATIONS[G.nation] ? NATIONS[G.nation] : null;
const nationStage = () => G.b.keep < 25 ? 0 : G.b.keep < 50 ? 1 : G.b.keep < 75 ? 2 : 3;
const nationMult = () => { const N = nationOf(); return N ? NCURVE[N.curve][nationStage()] : 0; };
// strengths follow the curve; weaknesses stay fixed, so timing is the trade
function NM(key) { const N = nationOf(); if (!N || !(key in N.fx)) return 0; const v = N.fx[key]; return v > 0 ? v * nationMult() : v; }
{ const _rm = realmMod; realmMod = function (k) {
  let v = _rm(k) + (k === 'bcost' ? NM('bcost') : NM(k));
  if (k === 'prod' && season() === 3) v += NM('winter');
  return v; }; }
function nationBattle() { const o = {}; for (const k of BATTLE_KEYS) { const v = NM(k); if (v) o[k] = v; } return o; }
{ const _ms = makeSide; makeSide = function (owner, troops, cmd, cmd2) { const S = _ms(owner, troops, cmd, cmd2); if (owner === 'you' && nationOf()) applyKeys(S, nationBattle()); return S; }; }

// a nation's standing with rivals lasts: relations drift back toward this, not toward zero
function nationRelBase() { const N = nationOf(); return N ? (N.fx.relations || 0) + (N.rep === 'feared' ? -8 : N.rep === 'trusted' ? 6 : 0) : 0; }
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); if (!G.capsHeld) { G.capsHeld = 1; for (const c of G.cmds) { const cap = levelCap(c); if (c.level > cap) c.held = c.level; } } }; }
/* ---------- choosing ---------- */
function chooseNation(id) {
  const N = NATIONS[id]; if (!N || G.nation) return 'Your nation is already chosen.';
  G.nation = id; G.nationAt = Date.now();
  const rel = N.fx.relations || 0, rep = N.rep === 'feared' ? -8 : N.rep === 'trusted' ? 6 : 0;
  for (const k of G.kingdoms) if (k.id !== 'you') k.rel = clamp((k.rel || 0) + rel + rep, -100, 100);
  if (!owned(N.cmd.id)) grantCommander(N.cmd.id, 0, 'nation');
  if (typeof annal === 'function') annal(`Aurelholt's people trace their line to ${N.name}. ${N.cmd.name} answers the call.`, N.col);
  if (typeof _rmReset === 'function') _rmReset();
  return null;
}
function nationFxRows(N, mult = 1) {
  const row = (k, v) => { const pos = v > 0, shown = pos ? v * mult : v; return `<span class="${pos ? 'nplus' : 'nminus'}">${k === 'relations' ? (shown > 0 ? '+' : '') + Math.round(shown) : ((shown > 0) !== (k === 'bcost') ? '+' : '−') + (Math.abs(shown) * 100).toFixed(Math.abs(shown) < .1 ? 1 : 0) + '%'} ${NLABEL[k]}</span>`; };
  return Object.entries(N.fx).sort((a, b) => b[1] - a[1]).map(([k, v]) => row(k, v)).join('');
}
function nationCardHTML(id, sel) {
  const N = NATIONS[id], c = cmdDef(N.cmd.id);
  return `<button class="ncard ${sel ? 'on' : ''}" data-nat="${id}" style="--nc:${N.col}">
    <div class="row" style="gap:8px"><span class="nicon">${N.icon}</span><div class="grow"><b>${N.name}</b><div class="dim small">${N.era}</div></div></div>
    <div class="small" style="margin:5px 0">${N.pitch}</div>
    <div class="nfx">${nationFxRows(N)}</div>
    ${typeof NATION_UNIT !== 'undefined' && NATION_UNIT[id] ? `<div class="small mt nunit">⚔ <b>${NATION_UNIT[id].name}</b> <span class="dim">replace your ${NU_BASE[NATION_UNIT[id].key].name}, grow with the Barracks</span></div>` : ''}
    <div class="dim small mt">⏱ ${NCURVE_TXT[N.curve]} · ${NREP[N.rep].split(':')[0]}</div>
    <div class="ncmd">${face(N.cmd.id, 30)}<span><b style="color:#cf8cff">${N.cmd.name}</b> <span class="dim small">Epic · ${N.cmd.title}</span></span></div></button>`;
}
let _natSel = null;
function openNationPicker() {
  if (G.nation || document.getElementById('nationPick')) return;
  const el = document.createElement('div'); el.id = 'nationPick'; document.body.appendChild(el); renderNationPicker();
}
function renderNationPicker() {
  const el = document.getElementById('nationPick'); if (!el) return; const sy = el.querySelector('.ngrid')?.scrollTop || 0; const sel = _natSel && NATIONS[_natSel];
  el.innerHTML = `<div class="npick"><div class="row sp"><div><div class="h big">Choose your nation</div><div class="dim small">Aurelholt's people came to the Ashen Reach from one of fifteen nations. Your nation sets your strengths, your weaknesses, when you are strongest, and how rivals first see you, and its greatest captain joins you as an <b style="color:#cf8cff">Epic</b> commander. Every nation is worth the same in total; they differ in shape and timing. This choice is permanent.</div></div></div>
    <div class="ngrid">${Object.keys(NATIONS).map(id => nationCardHTML(id, id === _natSel)).join('')}</div>
    <div class="row sp mt"><span class="small">${sel ? `<b>${sel.name}</b> with ${sel.cmd.name}: ${sel.cmd.lore}` : 'Select a nation to read more.'}</span>
      <button class="btn grn" data-natgo ${sel ? '' : 'disabled'}>${sel ? `Found Aurelholt as ${sel.name}` : 'Choose a nation'}</button></div></div>`;
  el.querySelector('.ngrid').scrollTop = sy;
}
function nationCityLine() {
  const N = nationOf(); if (!N) return `<div class="small mt"><button class="btn sm" data-natopen title="Your realm has no nation of origin yet">⚑ Choose your nation</button></div>`;
  const m = nationMult();
  return `<div class="nline small mt" style="--nc:${N.col}"><b>${N.icon} ${N.name}</b> <span class="dim">· ${NCURVE_TXT[N.curve]}: strengths at <b style="color:${m >= 1 ? '#8fd6a4' : '#ffd166'}">${Math.round(m * 100)}%</b> in this stage</span><div class="nfx">${nationFxRows(N, m)}</div>${typeof nationUnit === 'function' && nationUnit() ? `<div class="dim small">⚔ Nation unit: <b>${nationUnit().name}</b> (×${nationUnitMult(nuLevel()).toFixed(2)} at Barracks ${nuLevel()})</div>` : ''}</div>`;
}
/* the City tab places this card itself (citytabs.js) */
document.addEventListener('click', e => {
  const c = e.target.closest('[data-nat]'); if (c && document.getElementById('nationPick')) { _natSel = c.dataset.nat; renderNationPicker(); return; }
  if (e.target.closest('[data-natgo]')) { const err = chooseNation(_natSel); if (err) return notify(err, 'bad'); document.getElementById('nationPick').remove(); notify(`${NATIONS[G.nation].name}: ${NATIONS[G.nation].cmd.name} joins you`, 'good'); renderPanel(true); saveGame('nation'); return; }
  if (e.target.closest('[data-natopen]')) openNationPicker();
});
// a new realm (or an old one without a nation) is asked once
{ const _e = ensureProgression; ensureProgression = function () { _e(); if (G.nation === undefined) G.nation = null; }; }
setInterval(() => { if (typeof G !== 'undefined' && G && G.prog && !G.nation && !window.__noNationPrompt && document.getElementById('loading') && document.getElementById('loading').classList.contains('gone') && !document.getElementById('recovery') && !document.getElementById('welcome')) openNationPicker(); }, 1500);
