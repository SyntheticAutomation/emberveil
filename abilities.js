/* =====================================================================
   EMBERVEIL — commander abilities: real moves that fire during battle
   Each commander has up to 5 abilities (one per rarity step). Each ability
   belongs to one of their talent roads: every point walked on that road
   makes it stronger, and talent perks can make abilities fire sooner or
   recharge faster. Battles keep a round-by-round log for the report.
   ===================================================================== */
// effect types
//  burst   : extra damage this round            rally : more attack for a few rounds
//  guard   : less damage taken for a few rounds weaken: enemy attack lowered for a few rounds
//  mend    : some fallen troops get back up      passive: a steady bonus (a plain percentage)
// triggers
//  at:n (round n, once) · every:n from:f (repeats) · below:x (own host under x, once)
//  enemyBelow:x (enemy host under x, once) · hit:x (lost more than x of the host in one round; 3-round cooldown)
const FX_ICON = { burst: '⚡', rally: '⚑', guard: '⛨', weaken: '☁', mend: '✚', passive: '◆', doctrine: '⚭', keystone: '✶', morale: '❤', field: '⚐' };
const FX_NAME = { burst: 'Strike', rally: 'Rally', guard: 'Guard', weaken: 'Disrupt', mend: 'Mend', passive: 'Passive' };
const ABIL = {
  vanguard: [
    { name: 'Shieldwall', fx: 'guard', p: .25, dur: 3, trig: { at: 0 }, say: 'locks shields: the first blows glance off' },
    { name: 'Hold the Line', fx: 'guard', p: .35, dur: 2, trig: { below: .5 }, say: 'roars "Hold!" as the line buckles' },
    { name: 'Iron Phalanx', fx: 'weaken', p: .2, dur: 2, trig: { at: 1 }, say: 'presses the phalanx forward; the enemy falters' },
    { name: 'Unbroken', fx: 'mend', p: .15, trig: { below: .4 }, say: 'drags the fallen back to their feet' },
    { name: 'Bulwark', fx: 'passive', key: 'def', p: .08 }],
  marksman: [
    { name: 'Opening Volley', fx: 'burst', p: .6, trig: { at: 0 }, say: 'looses the opening volley' },
    { name: 'Rain of Arrows', fx: 'burst', p: .35, trig: { every: 3, from: 2 }, say: 'darkens the sky with arrows' },
    { name: 'Piercing Shot', fx: 'burst', p: .6, trig: { enemyBelow: .35 }, say: 'picks off the enemy captains' },
    { name: 'Hawkeye', fx: 'passive', key: 'archer_atk', p: .08 },
    { name: 'Ember Barrage', fx: 'burst', p: 1, trig: { at: 4 }, say: 'calls the ember barrage: the field burns' }],
  cavalry: [
    { name: 'Thundering Charge', fx: 'burst', p: .8, trig: { at: 0 }, say: 'leads a thundering charge' },
    { name: 'Flanking Run', fx: 'weaken', p: .25, dur: 2, trig: { at: 2 }, say: 'swings around the flank' },
    { name: 'Stampede', fx: 'burst', p: .45, trig: { every: 4, from: 3 }, say: 'starts a stampede through their ranks' },
    { name: 'Wind Riders', fx: 'passive', key: 'march', p: .1 },
    { name: 'Lightning Raid', fx: 'burst', p: .8, trig: { enemyBelow: .4 }, say: 'runs down the stragglers' }],
  siegecraft: [
    { name: 'Firestorm', fx: 'burst', p: .45, trig: { every: 3, from: 1 }, say: 'hurls a firestorm' },
    { name: 'Breach', fx: 'weaken', p: .3, dur: 2, trig: { at: 1 }, say: 'opens a breach; the defenders scatter' },
    { name: 'Sapper Tunnels', fx: 'burst', p: .7, trig: { at: 3 }, say: 'collapses the sapper tunnels under them' },
    { name: 'Molten Shot', fx: 'passive', key: 'siege_atk', p: .08 },
    { name: 'Wallbreaker', fx: 'burst', p: .7, trig: { enemyBelow: .4 }, say: 'brings the last wall down' }],
  warlord: [
    { name: 'Battle Cry', fx: 'rally', p: .2, dur: 3, trig: { at: 0 }, say: 'gives the battle cry' },
    { name: 'Rally the Host', fx: 'mend', p: .12, trig: { below: .5 }, say: 'rallies the wavering host' },
    { name: "Warlord's Wrath", fx: 'burst', p: .5, trig: { hit: .1 }, say: 'answers the blow with fury' },
    { name: 'Banner of Dread', fx: 'weaken', p: .25, dur: 3, trig: { at: 0 }, say: 'raises the banner of dread' },
    { name: 'Conqueror', fx: 'passive', key: 'atk', p: .06 }],
  skirmish: [
    { name: 'Ambush', fx: 'burst', p: .9, trig: { at: 0 }, say: 'springs the ambush' },
    { name: 'Hit and Run', fx: 'guard', p: .2, dur: 2, trig: { at: 1 }, say: 'strikes and melts away' },
    { name: 'Harrying Fire', fx: 'burst', p: .3, trig: { every: 2, from: 2 }, say: 'harries them from the trees' },
    { name: 'Ghost Step', fx: 'guard', p: .4, dur: 2, trig: { below: .5 }, say: 'vanishes into the smoke' },
    { name: 'Swift Blades', fx: 'passive', key: 'march', p: .08 }],
  steward: [
    { name: 'Bountiful Hands', fx: 'passive', key: 'gather', p: .12 },
    { name: 'Pack Mules', fx: 'passive', key: 'load', p: .12 },
    { name: 'Swift Harvest', fx: 'rally', p: .15, dur: 2, trig: { at: 2 }, say: 'shares out the rations' },
    { name: 'Provisioner', fx: 'mend', p: .15, trig: { below: .5 }, say: 'tends the wounded from the supply wagons' },
    { name: 'Golden Granary', fx: 'guard', p: .3, dur: 2, trig: { at: 4 }, say: 'circles the wagons' }],
  mystic: [
    { name: 'Ember Ward', fx: 'guard', p: .3, dur: 2, trig: { at: 0 }, say: 'raises an ember ward' },
    { name: 'Starfire', fx: 'burst', p: .55, trig: { every: 3, from: 1 }, say: 'calls down starfire' },
    { name: 'Veil of Ash', fx: 'weaken', p: .3, dur: 2, trig: { below: .5 }, say: 'draws a veil of ash over the field' },
    { name: 'Second Sight', fx: 'burst', p: .6, trig: { hit: .1 }, say: 'foresaw the blow, and the answer' },
    { name: 'Phoenix Rite', fx: 'mend', p: .25, trig: { below: .3 }, say: 'performs the Phoenix Rite: the fallen rise' }],
  starward: [
    { name: 'Warp Strike', fx: 'burst', p: .7, trig: { at: 0 }, say: 'warps in mid-strike' },
    { name: 'Orbital Lance', fx: 'burst', p: .45, trig: { every: 3, from: 2 }, say: 'fires the orbital lance' },
    { name: 'Star Shield', fx: 'guard', p: .35, dur: 2, trig: { below: .5 }, say: 'raises the star shield' },
    { name: 'Nebula Cloak', fx: 'weaken', p: .3, dur: 2, trig: { at: 1 }, say: 'hides the host in a nebula cloak' },
    { name: 'Comet Fall', fx: 'burst', p: .9, trig: { enemyBelow: .35 }, say: 'brings a comet down on them' }],
};
const ULTIMATE = { reach: 'Dawn of Embers', vharr: 'Ten Thousand Hooves', sylvan: 'The Wild Hunt', dusk: 'The Foretold Hour', iron: "Mountain's Wrath", star: 'Supernova', wander: 'Empire Reborn' };

// the commander's abilities: one per rarity step, drawn from their roads in turn
function abilitiesOf(d) {
  const n = RARITY[d.rarity].skills, roads = d.trees.slice(0, Math.max(1, RARITY[d.rarity].trees)), out = [], used = new Set();
  for (let i = 0; i < n; i++) {
    if (d.rarity === 4 && i === 4) { out.push({ name: 'Ultimate: ' + ULTIMATE[d.faction], fx: 'burst', p: 1.2, trig: { at: 5 }, say: 'unleashes their ultimate', road: roads[0], ult: true, rally: .2 }); continue; }
    const road = roads[i % roads.length], list = ABIL[road]; let j = (i + d.name.length) % list.length;
    while (used.has(road + j)) j = (j + 1) % list.length; used.add(road + j);
    out.push({ ...list[j], road });
  }
  return out;
}
const skillsOf = abilitiesOf;   // older callers
const skillLevel = c => Math.min(5, c.stars || 1);
// evolutions: the chosen Evolution stop on a road transforms the first active ability of that road
function evolveAbility(ab, node) {
  const m = node.mod, a = { ...ab, trig: { ...(ab.trig || {}) }, evo: node.name, baseName: ab.name };
  if (m.pMul) a.p = ab.p * m.pMul;
  if (m.dur) { if (a.dur) a.dur += m.dur; else if (a.fx !== 'passive') a.again = a.again || 2; }
  const t = a.trig;
  if (m.later) { if (t.below) t.below *= .7; if (t.enemyBelow) t.enemyBelow *= .7; if (t.at != null) t.at += 1; if (t.every) t.every += 1; }
  if (m.sooner) { if (t.below) t.below = Math.min(.9, t.below * 1.2); if (t.enemyBelow) t.enemyBelow = Math.min(.9, t.enemyBelow * 1.2); if (t.at) t.at -= 1; if (t.every > 1) t.every -= 1; }
  if (m.again) a.again = m.again;
  if (m.extra) a.extra = m.extra;
  if (m.morale) a.morale = m.morale;
  if (a.fx === 'passive' && !m.pMul) a.p = ab.p * 1.25;
  a.name = node.name;
  return a;
}
function evoChoice(tal, road) { return CMD_TREES[road] ? CMD_TREES[road].find(n => n.evo && ((tal[road] || {})[n.id] || 0) > 0) : null; }
function abilitiesFor(id, tal) {
  const c = cmdState(id), d = cmdDef(id); if (!d) return []; tal = tal || (c && c.tal) || {};
  const list = abilitiesOf(d), done = new Set();
  return list.map(ab => { const ev = evoChoice(tal, ab.road); if (ev && !done.has(ab.road) && ab.fx !== 'passive') { done.add(ab.road); return evolveAbility(ab, ev); } return ab; })
    .map((ab, i, arr) => { const ev = evoChoice(tal, ab.road); if (ev && !done.has(ab.road) && ab.fx === 'passive' && !arr.some(x => x.road === ab.road && x.fx !== 'passive')) { done.add(ab.road); return evolveAbility(ab, ev); } return ab; });
}
// an Evolution chosen on a road where this commander has no ability turns into raw Ability power
function evoFallback(id, tal) {
  const c = cmdState(id), d = cmdDef(id); if (!c || !d) return 0; tal = tal || c.tal || {}; let v = 0;
  for (const road in tal) if (evoChoice(tal, road) && !abilitiesOf(d).some(ab => ab.road === road)) v += .06;
  return v;
}
// ability strength: stars, points walked on the ability's road, Ability power, rarity focus
function abilityPower(id, ab, primary = true, tal) {
  const c = cmdState(id), d = cmdDef(id); if (!c) return 0; tal = tal || c.tal || {};
  const road = treeSpent(tal, ab.road) * .01, tk = talentKeysOf(tal, id), focus = RARITY_EDGE[d.rarity].focus;
  return (.6 + .1 * skillLevel(c)) * (1 + road + (tk.skill || 0) + evoFallback(id, tal) + focus) * (primary ? 1 : .6 + (tk.pairBoost || 0)) * (ab.ult && c.stars >= 6 ? 1.5 : 1);
}
const cmdTalentKeys = id => { const c = cmdState(id); return c ? talentKeysOf(c.tal, id) : {}; };
function trigText(t) {
  if (!t) return 'Always on';
  if (t.at != null) return t.at === 0 ? 'Opens the battle' : `Round ${t.at + 1}`;
  if (t.every) return `Every ${t.every} rounds from round ${t.from + 1}`;
  if (t.below) return `When your host falls below ${Math.round(t.below * 100)}%`;
  if (t.enemyBelow) return `When the enemy falls below ${Math.round(t.enemyBelow * 100)}%`;
  if (t.hit) return `After losing ${Math.round(t.hit * 100)}%+ in one round`;
  return '';
}
function abilityText(ab, pw = 1) {
  const v = Math.round(ab.p * pw * 100);
  const what = { burst: `+${v}% damage that round`, rally: `+${v}% attack for ${ab.dur} rounds`, guard: `−${v}% damage taken for ${ab.dur} rounds`, weaken: `enemy attack −${v}% for ${ab.dur} rounds`, mend: `${v}% of the fallen get back up`, passive: `${KEY_NAME[ab.key]} +${v}%` }[ab.fx];
  return ab.ult ? `${what}, then +${Math.round(ab.rally * pw * 100)}% attack for 3 rounds` : what;
}
// abilities a side brings to battle (secondary commander: their first two, at 60% plus the leader's Pair talents)
function sideAbilities(cmd, cmd2) {
  const out = [], pairK = cmd ? (cmdTalentKeys(cmd).pair || 0) : 0;
  const take = (id, primary) => {
    const d = cmdDef(id), c = cmdState(id); if (!d || !c) return; const tk = cmdTalentKeys(id);
    const early = (tk.early || 0) + (tk.ks_tempo ? 1 : 0), cd = (tk.cd || 0) + (tk.ks_tempo ? 1 : 0);
    abilitiesFor(id).slice(0, primary ? 6 : 3).forEach(ab => { if (ab.fx !== 'passive') out.push({ ...ab, by: d.name.split(' ')[0], byId: id, primary, pw: abilityPower(id, ab, primary) * (primary ? 1 : (.6 + pairK) / .6), cd, early }); });
  };
  if (cmd && cmd !== 'ai') take(cmd, true); if (cmd2 && cmd2 !== cmd) take(cmd2, false);
  return out;
}
/* ---------- doctrines: what two commanders do together ---------- */
// roles come from each commander's first road; order does not matter
const DOCTRINES = [
  { roles: ['vanguard', 'cavalry'], name: 'Hammer and Anvil', text: "When the infantry commander's guard holds, the cavalry strikes the next round (+35% damage).", on: 'guard', then: { k: 'atk', v: .35, delay: 1, dur: 1 } },
  { roles: ['vanguard', 'marksman'], name: 'Shield and Bow', text: 'Defense +3%. When a guard goes up, the archers loose freely: +20% attack for 2 rounds.', stat: { def: .03 }, on: 'guard', then: { k: 'atk', v: .2, delay: 0, dur: 2 } },
  { roles: ['cavalry', 'marksman'], name: 'Arrowstorm Ride', text: 'Every strike is followed by harrying fire: enemy attack −15% for 2 rounds.', on: 'burst', then: { k: 'weak', v: .15, delay: 0, dur: 2 } },
  { roles: ['skirmish', 'cavalry'], name: 'Wolf Pack', text: 'An opening strike is followed by a second wave (+25% damage next round).', on: 'burst', first: true, then: { k: 'atk', v: .25, delay: 1, dur: 1 } },
  { roles: ['siegecraft', 'vanguard'], name: 'Siege Train', text: 'Attack +10% against cities, and the engines are shielded: defense +4%.', stat: { def: .04 }, city: .1 },
  { roles: ['siegecraft', 'marksman'], name: 'Fire and Arrow', text: 'Every strike sets the field alight: +15% attack the next round.', on: 'burst', then: { k: 'atk', v: .15, delay: 1, dur: 1 } },
  { roles: ['warlord', '*'], name: 'Iron Command', text: 'Attack +4%. Every rally also restores 15 morale.', stat: { atk: .04 }, on: 'rally', morale: 15 },
  { roles: ['steward', '*'], name: 'Well Supplied', text: 'No fatigue, and 1% of the fallen rejoin each round.', supply: .01 },
  { roles: ['mystic', '*'], name: 'Ember Rite', text: 'Every ability of both commanders is 10% stronger.', power: .1 },
  { roles: ['starward', '*'], name: 'Combined Fleet', text: 'March speed +6% and the first timed ability fires a round sooner.', stat: { march: .06 }, early: 1 },
  { roles: ['skirmish', 'marksman'], name: 'Ambush Line', text: 'Opening strikes +20%.', stat: { opener: .2 } },
  { roles: ['vanguard', 'vanguard'], name: 'Twin Shields', text: 'Morale losses −25% and defense +3%.', stat: { def: .03, morale: .25 } },
  { roles: ['cavalry', 'cavalry'], name: 'Thunder of Hooves', text: 'Round 1 strikes +30% harder.', stat: { opener: .1 }, on: null, first1: .3 },
];
function doctrineOf(cmd, cmd2) {
  if (!cmd || !cmd2 || cmd === 'ai') return null;
  const a = cmdDef(cmd).trees[0], b = cmdDef(cmd2).trees[0];
  const hit = D => (D.roles[0] === a && (D.roles[1] === b || D.roles[1] === '*')) || (D.roles[0] === b && (D.roles[1] === a || D.roles[1] === '*'));
  return DOCTRINES.find(D => D.roles[1] !== '*' && hit(D)) || DOCTRINES.find(hit) || { name: 'Shared Banner', text: 'Attack and defense +2%.', stat: { atk: .02, def: .02 } };
}
// old comrades: battles fought together make a pair stronger (up to +5%)
function comradeBonus(cmd, cmd2) { const c = cmdState(cmd); if (!c || !cmd2 || !c.rec || !c.rec.pairs) return 0; return Math.min(.05, Math.floor((c.rec.pairs[cmd2] || 0) / 5) * .01); }
// enemy captains get moves too
function warlordAbilities(name, lvl = 3) {
  const p = Math.min(1.4, .6 + lvl * .05);
  return [{ name: 'War Horn', fx: 'rally', p: .15, dur: 3, trig: { at: 1 }, say: 'sounds the war horn', by: name, pw: p },
    { name: 'Desperate Stand', fx: 'guard', p: .25, dur: 2, trig: { below: .45 }, say: 'makes a desperate stand', by: name, pw: p }];
}
function campAbilities(lvl) {
  const out = [{ name: 'Marauder Frenzy', fx: 'rally', p: .2, dur: 2, trig: { below: .5 }, say: 'whip themselves into a frenzy', by: 'The marauders', pw: Math.min(2.4, .5 + lvl * .06) }];
  if (lvl >= 8) out.push({ name: 'Ambush Pits', fx: 'burst', p: .4, trig: { at: 0 }, say: 'spring hidden pits', by: 'The marauders', pw: Math.min(2.4, .5 + lvl * .05) });
  if (lvl >= 20) out.push({ name: 'Warlord\'s Roar', fx: 'rally', p: .15, dur: 3, trig: { at: 2 }, say: 'answer their warlord\'s roar', by: 'The marauders', pw: Math.min(2.4, lvl * .04) });
  if (lvl >= 35) out.push({ name: 'Iron Horde', fx: 'guard', p: .2, dur: 2, trig: { below: .7 }, say: 'lock into an iron horde', by: 'The marauders', pw: Math.min(2.4, lvl * .035) });
  return out;
}
function cityAbilities(lvl) { return [{ name: 'Wall Archers', fx: 'burst', p: .3, trig: { every: 3, from: 0 }, say: 'loose from the walls', by: 'The garrison', pw: Math.min(1.5, .6 + lvl * .04) }]; }

// called by battle() at the start of every round for one side; returns this round's multipliers
function abilityRound(S, B, r, me, them, start, themStart, lostLast, log, sideKey) {
  const out = { atk: 1, guard: 0 };
  const fireOne = (ab, echo) => {
    const v = ab.p * ab.pw * (1 + (S.doctrine && S.doctrine.power || 0));
    const apply = (fx, val, dur) => {
      if (fx === 'burst') out.atk += val;
      else if (fx === 'rally') B.buf.push({ k: 'atk', v: val, from: r, until: r + dur });
      else if (fx === 'guard') B.buf.push({ k: 'guard', v: val, from: r, until: r + dur });
      else if (fx === 'weaken') B.other.buf.push({ k: 'weak', v: val, from: r, until: r + dur });
      else if (fx === 'mend') { let n = 0; for (const k in me) { const back = Math.floor(((B.t0[k] || 0) - me[k] - (B.awayT && B.awayT[k] || 0)) * val); if (back > 0) { me[k] += back; n += back; } } return n; }
      return 0;
    };
    const n = apply(ab.fx, v, ab.dur || 1);
    if (ab.ult) B.buf.push({ k: 'atk', v: ab.rally * ab.pw, from: r, until: r + 3 });
    if (ab.extra) apply(ab.extra.fx, ab.extra.p * ab.pw, ab.extra.dur || 1);
    if (ab.morale) B.morale = Math.min(100, B.morale + ab.morale);
    if (ab.again && !echo) B.echo.push({ at: r + ab.again, ab: { ...ab, p: ab.p * .5, again: 0, extra: null } });
    const tail = ab.fx === 'mend' ? ` (${fmt(n)} back in the fight)` : ` (${abilityText(ab, ab.pw)})`;
    log.push({ r, side: sideKey, by: ab.by, name: ab.name + (echo ? ' · echo' : ''), fx: ab.fx, evo: !!ab.evo, text: `${ab.say || 'acts'}${tail}${ab.extra ? ` and ${abilityText({ ...ab.extra, dur: ab.extra.dur || 1 }, ab.pw)}` : ''}` });
    // doctrine: the partner answers the leader's move
    const D = S.doctrine;
    if (D && D.on === ab.fx && !echo && (!D.first || !B.docUsed)) {
      B.docUsed = true;
      if (D.then) (D.then.k === 'weak' ? B.other.buf : B.buf).push({ k: D.then.k, v: D.then.v, from: r + D.then.delay, until: r + D.then.delay + D.then.dur });
      if (D.morale) B.morale = Math.min(100, B.morale + D.morale);
      log.push({ r, side: sideKey, by: 'Doctrine', name: D.name, fx: 'doctrine', text: D.text });
    }
  };
  if (S.abil && S.abil.length) for (const ab of S.abil) {
    const t = ab.trig || {}, st = B.used; let fire = false;
    if (t.at != null) fire = r === Math.max(0, t.at - (ab.early || 0) - (S.doctrine && S.doctrine.early && !B.docEarly ? 1 : 0)) && !st.has(ab);
    else if (t.every) fire = r >= t.from && (r - t.from) % Math.max(1, t.every - (ab.cd || 0)) === 0;
    else if (t.below) fire = !st.has(ab) && sum(me) < start * t.below;
    else if (t.enemyBelow) fire = !st.has(ab) && sum(them) < themStart * t.enemyBelow;
    else if (t.hit) fire = lostLast > start * t.hit && !(B.cool.get(ab) > r);
    if (!fire) continue;
    if (B.captured && B.captured.has(ab)) continue;   // held captive by an enemy signature
    st.add(ab); if (t.hit) B.cool.set(ab, r + 3); if (t.at != null) B.docEarly = true;
    if (B.silence > 0) { B.silence--; log.push({ r, side: sideKey, by: ab.by, name: ab.name + ' · smothered', fx: 'sig', icon: '🤐', text: 'the move is smothered before it lands' }); if (B.sgSmother) B.sgSmother(ab); continue; }
    fireOne(ab, false); if (B.sgMove) B.sgMove(ab, false);
  }
  // moves fired again by signatures (openers re-fired, copies), a few per round at most
  for (let i = 0; B.refire && B.refire.length && i < 6; i++) { const ab = B.refire.shift(); fireOne(ab, true); if (B.sgMove) B.sgMove(ab, true); }
  if (B.refire) B.refire.length = 0;
  for (const e of B.echo.filter(e => e.at === r)) fireOne(e.ab, true);
  for (const b of B.buf) if (b.from <= r && b.until > r) { if (b.k === 'atk') out.atk += b.v; else if (b.k === 'guard') out.guard += b.v; else if (b.k === 'weak') out.atk -= b.v; else if (b.k === 'expose') out.guard -= b.v; }
  out.atk = Math.max(.2, out.atk); out.guard = Math.max(-.5, Math.min(.75, out.guard)); B.abDone = r;
  return out;
}
