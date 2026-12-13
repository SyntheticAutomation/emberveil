/* Emberveil: nation units. Every nation has a signature unit that takes the place of the tier-1 troop
   of its line (Rome's Legionaries replace your Lancers, the Mongols' Keshig replace your Outriders...).
   Trainable from the start, and it grows with the Barracks: ×1.15 the tier-1 troop at Barracks 1,
   reaching about tier-5 strength at Barracks 100. Its training cost rises more slowly (√ of the
   power), so it stays good value. The power applies to your own troops only (in battle through
   S.unit, read by kills()); rivals and marauders keep the plain troop. Troops you already have
   become the nation unit the moment the nation is chosen and grow with the Barracks too. */
const NATION_UNIT = {
  joseon: { key: 'siege', name: 'Hwacha Batteries', desc: 'Carts that fire a hundred rocket arrows at once.' },
  mongol: { key: 'rider', name: 'Keshig Horse Archers', desc: 'The Khan\'s guard: they shoot at full gallop and never stand still.' },
  byzantium: { key: 'rider', name: 'Cataphracts', desc: 'Horse and rider clad in mail from head to hoof.' },
  mali: { key: 'rider', name: 'Mandinka Horsemen', desc: 'Lancers of the Mali Empire, paid in gold and honour.' },
  song: { key: 'archer', name: 'Divine Arm Crossbows', desc: 'Song crossbows that punch through armour at long range.' },
  kamakura: { key: 'archer', name: 'Samurai Bowmen', desc: 'Warriors of the way of horse and bow.' },
  rome: { key: 'spear', name: 'Legionaries', desc: 'Drilled heavy infantry: shield, javelin and short sword.' },
  england: { key: 'archer', name: 'Yeoman Longbowmen', desc: 'Commoners who trained every Sunday and broke armies of knights.' },
  france: { key: 'rider', name: 'Gendarmes', desc: 'The heavy knights of the French crown.' },
  ethiopia: { key: 'spear', name: 'Shotel Warriors', desc: 'Their sickle swords hook around shields.' },
  aztec: { key: 'spear', name: 'Jaguar Warriors', desc: 'Elite fighters who earned the jaguar skin by taking captives.' },
  ottoman: { key: 'spear', name: 'Janissaries', desc: 'The Sultan\'s standing infantry, the first with firearms.' },
  norse: { key: 'spear', name: 'Huscarls', desc: 'A jarl\'s sworn household warriors with the great axe.' },
  persia: { key: 'archer', name: 'Immortals', desc: 'Ten thousand strong: when one falls, another steps in.' },
  inca: { key: 'archer', name: 'Huaraca Slingers', desc: 'Slings that hurl stones farther than most bows.' },
};
const NU_BASE = {};   // the plain tier-1 troops, kept so the swap can be undone
for (const k of ['spear', 'archer', 'rider', 'siege']) NU_BASE[k] = { name: TROOPS[k].name, desc: TROOPS[k].desc, cost: { ...TROOPS[k].cost }, time: TROOPS[k].time };
const nationUnit = () => { const N = typeof nationOf === 'function' && nationOf(); return N && G.nation ? NATION_UNIT[G.nation] || null : null; };
// power against the plain tier-1 troop, by Barracks level (1 → ×1.15, 100 → ×4.95, about tier 5)
const nationUnitMult = L => 1.15 * (1 + 3.3 * Math.pow(Math.max(0, Math.min(100, L || 1) - 1) / 99, 1.1));
const nuLevel = () => (G && G.b && G.b.barracks) || 1;
function applyNationUnit() {
  for (const k in NU_BASE) { const T = TROOPS[k], b = NU_BASE[k]; T.name = b.name; T.desc = b.desc; T.cost = { ...b.cost }; T.time = b.time; T.baseName = b.name; delete T.nat; }
  const U = nationUnit(); if (!U) return null;
  const T = TROOPS[U.key], m = nationUnitMult(nuLevel()), cm = Math.sqrt(m);
  T.name = U.name; T.desc = U.desc; T.nat = G.nation; T.time = NU_BASE[U.key].time * cm;
  T.cost = {}; for (const r in NU_BASE[U.key].cost) T.cost[r] = Math.round(NU_BASE[U.key].cost[r] * cm);
  return U;
}
// a troop's name as the other side sees it (rivals and marauders field the plain troop)
const plainName = t => TROOPS[t].baseName || TROOPS[t].name;
// shown stats for your own troops
function unitStats(t) { const d = TROOPS[t], U = nationUnit(), m = U && U.key === t ? nationUnitMult(nuLevel()) : 1; return { atk: Math.round(d.atk * m), def: Math.round(d.def * m), hp: Math.round(d.hp * m), m }; }
{ const _ms = makeSide; makeSide = function (owner) { const S = _ms.apply(this, arguments); if (owner === 'you') { const U = nationUnit(); if (U) S.unit = { [U.key]: nationUnitMult(nuLevel()) }; } return S; }; }
{ const _tp = troopPower; troopPower = function (t) { const p = _tp(t), U = nationUnit(); if (!U || !t || !(t[U.key] > 0) || !(t === G.troops || G.marches.some(m => m.owner === 'you' && m.troops === t) || (UI.march && t === UI.march.troops))) return p; const d = TROOPS[U.key]; return p + t[U.key] * (d.atk + d.def + d.hp) / 10 * (nationUnitMult(nuLevel()) - 1); }; }
{ const _cn = chooseNation; chooseNation = function () { const r = _cn.apply(this, arguments); applyNationUnit(); return r; }; }
let nuLast = -1;
setInterval(() => { if (typeof G === 'undefined' || !G || !G.b) return; const k = (G.nation || '') + nuLevel(); if (k !== nuLast) { nuLast = k; applyNationUnit(); } }, 1000);
