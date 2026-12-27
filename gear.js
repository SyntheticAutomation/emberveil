/* =====================================================================
   EMBERVEIL — commander equipment and the Training Grounds
   Equipment: four slots (weapon, armor, helm, standard), five rarities, random secondary stats,
   five sets with 2- and 4-piece bonuses, reforging (+1 … +5), salvage. Items drop from marauder
   camps and are made at the Forge.
   Training: commanders who are not marching can be sent on drills that take game time.
   ===================================================================== */
const GSLOT = {
  weapon: { name: 'Weapon', icon: '⚔', main: ['atk', 'line_atk'] },
  armor: { name: 'Armor', icon: '⛨', main: ['def', 'hp'] },
  helm: { name: 'Helm', icon: '⛑', main: ['hp', 'morale', 'skill'] },
  standard: { name: 'Standard', icon: '⚑', main: ['march', 'load', 'gather', 'pair', 'xp'] },
};
const GRAR = [
  { name: 'Worn', mul: 1, subs: 0 }, { name: 'Tempered', mul: 1.4, subs: 1 }, { name: 'Runed', mul: 1.9, subs: 1 },
  { name: 'Emberforged', mul: 2.5, subs: 2 }, { name: 'Crownforged', mul: 3.2, subs: 3 },
];
const GBASE = { atk: .02, def: .02, hp: .02, line_atk: .03, morale: .05, skill: .025, march: .03, load: .04, gather: .04, pair: .03, xp: .06,
  opener: .03, secondwind: .03, laststand: .04, outnum: .03, plains: .025, hills: .025, highland: .025, fort: .03, flank: .025, camp: .04, loot: .06, mend: .03 };
const GSUBS = ['atk', 'def', 'hp', 'opener', 'secondwind', 'laststand', 'outnum', 'plains', 'hills', 'highland', 'fort', 'flank', 'camp', 'loot', 'mend', 'march', 'skill', 'morale'];
const GNAMES = {
  weapon: { spear: 'Warspear', archer: 'Longbow', rider: 'Lance', siege: 'Siege Maul', any: 'Blade' },
  armor: ['Hauberk', 'Brigandine', 'Scale Coat', 'Plate Harness'], helm: ['Helm', 'Barbute', 'Crested Helm', 'Circlet'], standard: ['Banner', 'Pennant', 'War Standard', 'Reliquary'],
};
const GSETS = {
  warden: { name: 'Ashen Warden', two: { def: .04 }, four: { morale: .25, laststand: .08 }, text2: 'Defense +4%', text4: 'Morale losses −25%, last stand +8%' },
  storm: { name: 'Stormrider', two: { march: .08 }, four: { opener: .15, flank: .06 }, text2: 'March speed +8%', text4: 'Opening strike +15%, flanking +6%' },
  greenwood: { name: 'Greenwood Hunter', two: { archer_atk: .06 }, four: { secondwind: .1, hills: .06 }, text2: 'Archer attack +6%', text4: 'Second wind +10%, hills +6%' },
  ironworks: { name: 'Ironhollow Siegeworks', two: { city: .08 }, four: { fort: .12, siege_atk: .06 }, text2: 'Damage vs cities +8%', text4: 'Walls +12%, siege attack +6%' },
  rite: { name: 'Ember Rite', two: { skill: .06 }, four: { cd: 1, mend: .06 }, text2: 'Ability power +6%', text4: 'Repeating abilities a round faster, mend +6%' },
};
const LINE_KEYS = ['spear', 'archer', 'rider', 'siege'];

function gearState() { return G.gear ||= { items: [], next: 1, forged: 0 }; }
const itemById = id => gearState().items.find(i => i.id === id);
function gearRarity(bias) { const r = Math.random() + bias; return r > 1.38 ? 4 : r > 1.12 ? 3 : r > .82 ? 2 : r > .45 ? 1 : 0; }
// make an item: slot, rarity, optional troop line for weapons
function makeItem(slot, rar, line) {
  const S = GSLOT[slot], G0 = GRAR[rar]; let main = pick(S.main);
  line ||= pick(LINE_KEYS);
  const stats = {};
  const mk = main === 'line_atk' ? line + '_atk' : main; stats[mk] = +(GBASE[main] * G0.mul).toFixed(4);
  const pool = GSUBS.filter(k => k !== main); for (let i = 0; i < G0.subs; i++) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; stats[k] = +((stats[k] || 0) + GBASE[k] * G0.mul * .5).toFixed(4); }
  const set = rar >= 3 && Math.random() < .5 ? pick(Object.keys(GSETS)) : rar === 2 && Math.random() < .15 ? pick(Object.keys(GSETS)) : null;
  const base = slot === 'weapon' ? (main === 'line_atk' ? GNAMES.weapon[line] : GNAMES.weapon.any) : pick(GNAMES[slot]);
  const name = set ? `${GSETS[set].name} ${base}` : `${G0.name} ${base}`;
  const it = { id: gearState().next++, slot, rar, name, stats, set, plus: 0, by: null };
  gearState().items.push(it); return it;
}
const itemStats = it => { const o = {}, k = 1 + .1 * (it.plus || 0); for (const s in it.stats) o[s] = it.stats[s] * k; return o; };
// what a commander's equipment adds (sets count pieces)
function gearKeys(id) {
  const c = cmdState(id), o = {}; if (!c || !c.eq) return o;
  const sets = {};
  for (const slot in c.eq) { const it = itemById(c.eq[slot]); if (!it) continue; const st = itemStats(it); for (const k in st) o[k] = (o[k] || 0) + st[k]; if (it.set) sets[it.set] = (sets[it.set] || 0) + 1; }
  for (const s in sets) { const S = GSETS[s]; if (sets[s] >= 2) for (const k in S.two) o[k] = (o[k] || 0) + S.two[k]; if (sets[s] >= 4) for (const k in S.four) o[k] = (o[k] || 0) + S.four[k]; }
  return o;
}
function setCounts(id) { const c = cmdState(id), sets = {}; if (c && c.eq) for (const s in c.eq) { const it = itemById(c.eq[s]); if (it && it.set) sets[it.set] = (sets[it.set] || 0) + 1; } return sets; }
{
  const _ck = cmdKeys;
  cmdKeys = function (id, primary = true) { const o = _ck(id, primary), g = gearKeys(id), k = primary ? 1 : .6; for (const key in g) { if (!primary && key === 'cd') continue; o[key] = (o[key] || 0) + g[key] * (key === 'cd' ? 1 : k); } return o; };
}
function equip(cid, itemId) {
  const c = cmdState(cid), it = itemById(itemId); if (!c || !it) return 'No such item.';
  if (c.busy) return `${cmdDef(cid).name.split(' ')[0]} is away. Change equipment when they return.`;
  // a piece another commander wears stays theirs: unequip it from them first
  if (it.by && it.by !== cid && cmdState(it.by)) return `${cmdDef(it.by) ? cmdDef(it.by).name.split(' ')[0] : 'Another commander'} is wearing it. Unequip it from them first.`;
  if (it.by && it.by !== cid) it.by = null;
  c.eq ||= {}; const old = itemById(c.eq[it.slot]); if (old) old.by = null;
  c.eq[it.slot] = it.id; it.by = cid; return null;
}
function unequip(cid, slot) { const c = cmdState(cid); if (!c || !c.eq || !c.eq[slot]) return null; if (c.busy) return 'They are away.'; const it = itemById(c.eq[slot]); if (it) it.by = null; delete c.eq[slot]; return null; }
/* ---------- auto-equip ---------- */
// what a stat is worth to this commander, in "base rolls" (a Worn main stat = 1): their own troop line counts most,
// other lines little; gathering stats only matter to gatherers, and the city/fort stats a little to everyone
function gearWeight(cid, k) {
  const d = cmdDef(cid), gath = d && typeof isGatherer === 'function' && isGatherer(cid);
  if (/_atk$/.test(k) && k !== 'atk') return k === d.spec + '_atk' ? 1.4 : .35;
  if (k === 'gather' || k === 'load') return gath ? 1.5 : .3;
  if (k === 'loot' || k === 'xp' || k === 'pair' || k === 'march') return .7;
  return 1;
}
const gearBase = k => GBASE[k] || (/_atk$/.test(k) ? GBASE.line_atk : k === 'city' || k === 'fort' ? .03 : k === 'cd' ? .02 : .03);
const keysValue = (cid, o) => Object.entries(o).reduce((s, [k, v]) => s + gearWeight(cid, k) * v / gearBase(k), 0);
const itemValue = (cid, it) => keysValue(cid, itemStats(it));
const SET_PREF = 1.5;   // set bonuses count half again: a set beats loose pieces of about the same strength
function setValue(cid, set, n) { const S = GSETS[set]; return SET_PREF * ((n >= 2 ? keysValue(cid, S.two) : 0) + (n >= 4 ? keysValue(cid, S.four) : 0)); }
// the best loadout for a commander from a pool: the best piece per slot, or the best set loadout (each set tried
// with as many of its pieces as the pool has, the other slots filled with the best piece left), whichever scores higher
function bestLoadout(cid, pool) {
  // one pass per slot: the best piece, and the best piece of each set (values computed once per piece)
  const W = {}, w = k => (k in W ? W[k] : (W[k] = gearWeight(cid, k) / gearBase(k)));
  const val = it => { const k = 1 + .1 * (it.plus || 0); let v = 0; for (const st in it.stats) v += w(st) * it.stats[st] * k; return v; };
  const top = {}, topSet = {};
  for (const it of pool) { const v = val(it), s = it.slot;
    if (!top[s] || v > top[s].v) top[s] = { it, v };
    if (it.set) { const T = (topSet[it.set] ||= {}); if (!T[s] || v > T[s].v) T[s] = { it, v }; } }
  const SV = {}, sv = (set, n) => { const key = set + n; return key in SV ? SV[key] : (SV[key] = setValue(cid, set, n)); };
  const score = L => { let v = 0; const sets = {}; for (const s in L) { v += L[s].v; if (L[s].it.set) sets[L[s].it.set] = (sets[L[s].it.set] || 0) + 1; } for (const k in sets) v += sv(k, sets[k]); return v; };
  const out = L => { const o = {}; for (const s in L) o[s] = L[s].it; return o; };
  let best = top, bv = score(top);
  for (const set in GSETS) {
    const T = topSet[set]; if (!T) continue;
    const L = {}; for (const s in top) L[s] = T[s] || top[s];
    const v = score(L); if (v > bv + 1e-9) { best = L; bv = v; }
  }
  return out(best);
}
const canGear = c => c && !c.busy;
function unequipAll(cid) { const c = cmdState(cid); if (!c) return 'Not recruited.'; if (!canGear(c)) return `${cmdDef(cid).name.split(' ')[0]} is away. Change equipment when they return.`; for (const s in (c.eq || {})) unequip(cid, s); return null; }
// one commander: the best of what nobody else wears, plus what they wear now
function autoEquip(cid) {
  const c = cmdState(cid); if (!c) return 'Not recruited.'; if (!canGear(c)) return `${cmdDef(cid).name.split(' ')[0]} is away. Change equipment when they return.`;
  const L = bestLoadout(cid, gearState().items.filter(i => !i.by || i.by === cid || !cmdState(i.by)));
  let n = 0; for (const s in L) if ((c.eq || {})[s] !== L[s].id) { equip(cid, L[s].id); n++; } return { n };
}
// everyone at home: gear is pooled, and commanders choose in order (Legendary first, then by level)
function autoEquipAll() {
  const home = G.cmds.filter(canGear); for (const c of home) for (const s in (c.eq || {})) unequip(c.id, s);
  const order = home.slice().sort((a, b) => cmdDef(b.id).rarity - cmdDef(a.id).rarity || b.level - a.level || b.stars - a.stars);
  let n = 0;
  for (const c of order) { const L = bestLoadout(c.id, gearState().items.filter(i => !i.by)); for (const s in L) { equip(c.id, L[s].id); n++; } }
  return { n, heroes: order.length, away: G.cmds.length - home.length };
}
function unequipEveryone() { let n = 0; for (const c of G.cmds) if (canGear(c)) for (const s in (c.eq || {})) { unequip(c.id, s); n++; } return n; }
const salvageValue = it => ({ wood: 150 * (it.rar + 1) * (1 + it.plus * .5), stone: 150 * (it.rar + 1) * (1 + it.plus * .5), gold: 40 * (it.rar + 1) });
function salvage(itemId) {
  const it = itemById(itemId); if (!it) return 'No such item.'; if (it.by) return 'Unequip it first.';
  const v = salvageValue(it); for (const k in v) G.res[k] += Math.round(v[k]);
  gearState().items.splice(gearState().items.indexOf(it), 1); return null;
}
const forgeCost = () => { const L = G.b.keep || 1; return { wood: 1200 + 260 * L, stone: 1200 + 260 * L, gold: 300 + 70 * L }; };
function forge(slot, line) {
  const c = forgeCost(); if (!afford(c)) return { err: 'Not enough resources for the Forge.' }; pay(c);
  gearState().forged++;
  const it = makeItem(slot, gearRarity(Math.min(.45, (G.b.keep || 1) * .012) + (gearState().forged % 10 === 0 ? .5 : 0)), line); return { it };
}
const reforgeCost = it => ({ stone: Math.round(600 * (it.rar + 1) * (it.plus + 1)), gold: Math.round(200 * (it.rar + 1) * (it.plus + 1)) });
function reforge(itemId) { const it = itemById(itemId); if (!it) return 'No such item.'; if (it.plus >= 5) return 'Already at +5.'; const c = reforgeCost(it); if (!afford(c)) return 'Not enough stone and gold.'; pay(c); it.plus++; return null; }
// camp victories drop equipment
on('campWin', ({ lvl }) => {
  if (Math.random() > .18 + .025 * lvl) return;
  const it = makeItem(pick(Object.keys(GSLOT)), gearRarity(lvl * .06 - .1));
  if (typeof autoSalvageDrop === 'function' && autoSalvageDrop(it, 'camp')) return;
  notify(`Spoils of war: ${it.name} (${GRAR[it.rar].name}). Equip it in a commander's Studio.`, 'good');
});

/* ---------------- Training Grounds ---------------- */
const DRILLS = {
  drill: { name: 'Field Drill', icon: '⚔', desc: 'Hard practice with the troops: a large amount of commander XP.', hours: [1, 4, 8], cost: h => ({ food: 600 * h, gold: 120 * h }) },
  spar: { name: 'Sparring Partners', icon: '⚭', desc: 'Train with a partner: both earn XP and fight as old comrades (counts as 2 battles together per hour).', hours: [1, 4], cost: h => ({ food: 500 * h, gold: 100 * h }), partner: true },
  games: { name: 'War Games', icon: '✠', desc: 'Mock battles that build veterancy (counts as 1 battle per hour, up to 4 per day).', hours: [2, 4], cost: h => ({ food: 800 * h, wood: 400 * h, gold: 150 * h }) },
};
const trainSlots = () => 1 + (G.b.keep >= 8 ? 1 : 0) + (G.b.keep >= 18 ? 1 : 0);
const training = () => G.cmds.filter(c => c.drill);
const drillXP = (c, h) => Math.round((400 + 150 * c.level) * h);
const GAME_HOUR = 600;   // one drill "hour" is ten minutes of play
function startDrill(cid, kind, hours, partner) {
  const c = cmdState(cid), D = DRILLS[kind]; if (!c || !D) return 'Unknown drill.';
  if (c.busy) return 'That commander is busy.'; if (training().length >= trainSlots()) return `All ${trainSlots()} training grounds are in use${G.b.keep < 18 ? ' (more open at City Level 8 and 18)' : ''}.`;
  if (D.partner) { const p = cmdState(partner); if (!p || partner === cid) return 'Pick a sparring partner.'; if (p.busy) return 'The partner is busy.'; }
  const cost = D.cost(hours); if (!afford(cost)) return 'Not enough resources.'; pay(cost);
  c.drill = { kind, hours, partner: D.partner ? partner : null, start: G.t, end: G.t + hours * GAME_HOUR }; c.busy = true;
  if (D.partner) { const p = cmdState(partner); p.busy = true; p.drill = { kind: 'with', of: cid, start: G.t, end: c.drill.end }; }
  return null;
}
function finishDrill(c, early) {
  const d = c.drill; if (!d || d.kind === 'with') return;
  const f = early ? Math.max(0, Math.min(1, (G.t - d.start) / (d.end - d.start))) : 1, name = cmdDef(c.id).name.split(' ')[0];
  if (d.kind === 'drill') gainXP(c.id, drillXP(c, d.hours) * f, false);
  if (d.kind === 'spar') { const p = cmdState(d.partner); gainXP(c.id, drillXP(c, d.hours) * .6 * f, false); if (p) { gainXP(p.id, drillXP(p, d.hours) * .6 * f, false); p.drill = null; p.busy = false; } for (const [a, b] of [[c.id, d.partner], [d.partner, c.id]]) { const r = recOf(a); if (r) r.pairs[b] = (r.pairs[b] || 0) + Math.floor(2 * d.hours * f); } }
  if (d.kind === 'games') { const r = recOf(c.id), day = todayKey(); r.gamesDay ||= {}; const used = r.gamesDay[day] || 0, n = Math.min(4 - used, Math.floor(d.hours * f)); if (n > 0) { r.battles += n; r.gamesDay = { [day]: used + n }; } gainXP(c.id, drillXP(c, d.hours) * .4 * f, false); }
  c.drill = null; c.busy = false;
  if (!early) notify(`${name} finished ${DRILLS[d.kind].name}.`, 'good');
}
function cancelDrill(cid) { const c = cmdState(cid); if (!c || !c.drill) return 'Not training.'; const host = c.drill.kind === 'with' ? cmdState(c.drill.of) : c; finishDrill(host, true); return null; }
function trainTick() { for (const c of G.cmds) if (c.drill && c.drill.kind !== 'with' && G.t >= c.drill.end) finishDrill(c, false); }
function trainShift(away) { for (const c of G.cmds) if (c.drill) c.drill.end -= away; }
const fmtDur = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`; };
