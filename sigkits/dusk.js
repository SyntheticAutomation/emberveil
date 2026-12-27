/* Duskmere Covenant signatures (see sigcore.js for the vocabulary) */
{
// ---- small shared helpers (block-scoped, so other kit files never see them) ----
const dkLn = t => TROOPS[t].line;
const dkSum = o => TT.reduce((s, t) => s + (o[t] || 0), 0);
const dkLine = (o, line) => TT.reduce((s, t) => s + (dkLn(t) === line ? (o[t] || 0) : 0), 0);
const dkFoe = K => K.side === 'A' ? 'D' : 'A';
const dkAb = (list, name) => (list || []).find(a => a.name === name) || null;
const dkBoons = (B, r) => B.buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && b.from <= r && b.until > r);
// boons raised on side B that this kit has not looked at yet
const dkFresh = (K, B, key) => { const seen = K.m[key] || (K.m[key] = new WeakSet()), out = []; for (const b of B.buf) if (!b.hex && (b.k === 'atk' || b.k === 'guard') && b.until > K.r && !seen.has(b)) { seen.add(b); out.push(b); } return out; };
// names of moves smothered on a side in a given round (read from the battle log)
const dkSmothered = (K, side, r) => { const out = []; for (let i = K.ctl.log.length - 1; i >= 0 && out.length < 6; i--) { const e = K.ctl.log[i]; if (e.r < r) break; if (e.r === r && e.side === side && typeof e.name === 'string' && e.name.endsWith(' · smothered')) out.push(e.name.slice(0, -12)); } return out; };
// enemy troop lines present, largest first
const dkLinesBy = o => LINES.map(l => [l, dkLine(o, l)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
// move `share` of the kills aimed at types passing `from` onto types passing `to` (weighted by troops present, converted by toughness)
const dkShift = (kill, troops, from, to, share) => {
  const tgt = TT.filter(t => to(t) && (troops[t] || 0) > 0), tot = tgt.reduce((s, t) => s + troops[t], 0); if (!tot) return 0;
  let hp = 0; for (const t of TT) if (from(t) && kill[t] > 0) { const x = kill[t] * share; kill[t] -= x; hp += x * TROOPS[t].hp; }
  for (const t of tgt) kill[t] = (kill[t] || 0) + hp * troops[t] / tot / TROOPS[t].hp;
  return hp;
};
const dkScale = (kill, f, only) => { for (const t in kill) if (!only || only(t)) kill[t] *= f; };
const dkPl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ================= Commons ================= */
defSig('darius', {
  name: 'Darvazeh', icon: '🚪', tag: 'Gate', tags: ['cap', 'sacrifice', 'anti-burst'],
  short: 'Each round\'s losses are capped at {12}% of his host. Part of the excess is paid the following round by gatekeepers.',
  tiers: {
    1: 'Hold back losses exceeding {12}% of his host in a round. Next round, gatekeepers die to pay part of those losses.',
    3: 'Each round gatekeepers fall, his spears counter-strike.',
    5: 'Once, when his host would rout, sacrifice gatekeepers and prevent the rout.',
    6: 'Once enemy morale falls below 40, release all withheld losses as a strike.',
  },
  hit(K, e) {
    const inc = K.incoming(e), tot = dkSum(inc), cap = K.n * .12; if (tot <= cap || tot <= 0) return;
    dkScale(inc, cap / tot); const over = tot - cap;
    K.m.held = (K.m.held || 0) + over * Math.max(.5, .95 - .3 * K.pw); K.m.total = (K.m.total || 0) + over; K.stats.saved += over;
    if (!K.m.told) { K.m.told = true; K.log('🚪', 'The Gate', 'the gate swings shut on the press'); }
  },
  round(K) {
    if (K.m.held > 0) K.act('Gatekeepers', K2 => {
      const n = K2.m.held, sp = dkLine(K2.mine, 'spear'); K2.m.held = 0; const line = sp > n * 2 ? 'spear' : null;
      const got = K2.sacrifice(Math.min(.5, n / Math.max(1, line ? sp : K2.n)), line); K2.m.dead = (K2.m.dead || 0) + got;
      if (K2.at(3)) K2.strike(.14); return got;
    }, n => `${fmt(n || 0)} gatekeepers die holding the gate shut`, { quiet: K.m.gk++ > 0 });
    if (K.at(6) && !K.m.opened && K.foeMorale < 40 && K.m.total > 0) { K.m.opened = true;
      K.act('The Gate Opens', K2 => K2.hit(Math.min(.15, K2.m.total * .4 / Math.max(1, K2.foeN)), { raw: true }), n => `the gate swings wide: ${fmt(n || 0)} fall in the killing ground`); }
  },
  rout(K) {
    if (!K.at(5) || K.m.saved) return false; K.m.saved = true;
    return !!K.act('Never Lost a Gate', K2 => { K2.sacrifice(.04); K2.cheer(Math.max(0, 30 - K2.morale)); return 1; }, 'the gatekeepers die so the line does not break', { unstoppable: true });
  },
  start(K) { K.m.gk = 0; },
  sum: K => K.m.total ? `Held back ${fmt(Math.round(K.m.total))} losses at the gate${K.m.dead ? `; ${fmt(K.m.dead)} gatekeepers fell` : ''}` : 'The gate was never tested',
});

defSig('eleni', {
  name: 'Lantern Alleys', icon: '🏮', tag: 'Spotter', tags: ['marks', 'enemy-moves', 'city'],
  short: 'Enemy moves and the night watch place marks on the enemy, with extra marks in cities. At 3 marks, Eleni spends them on a volley.',
  tiers: {
    1: 'Each enemy move marks them twice (3 times in a city); the watch marks them every 2nd round. At 3 marks: a lamp volley on their archers.',
    3: 'Each volley exposes the enemy by {.10} for 2 rounds.',
    5: 'The volley targets enemy riders in place of archers.',
    6: 'Enemy summons, raised troops and turncoats entering battle place three marks on the enemy.',
  },
  move(K, e) { if (e.ally !== false) return; K.mark(K.foeS.isCity ? 3 : 2); },
  summon(K, e) { if (K.at(6) && e.ally === false && e.n > 0) { K.mark(3); K.log('🏮', 'In the Light', 'newcomers walk into the lamplight'); } },
  raise(K, e) { if (K.at(6) && e.ally === false && e.n > 0) K.mark(3); },
  turn(K, e) { if (K.at(6) && e.ally === false && e.n > 0) K.mark(3); },
  round(K) {
    if (K.r > 0 && K.r % 2 === 0) K.mark(1);
    if (K.marks >= 3) K.act('Lamp Volley', K2 => { K2.spendMarks(3); K2.m.v = (K2.m.v || 0) + 1; if (K2.at(3)) K2.expose(.1, 2); return K2.hit(.045, { line: K2.at(5) ? 'rider' : 'archer' }); }, n => `looses by lamplight: ${fmt(n || 0)} fall`, { quiet: (K.m.v || 0) > 1 });
  },
  sum: K => K.m.v ? `${dkPl(K.m.v, 'lamp volley')}` : 'The enemy kept to the dark',
});

defSig('farrokh', {
  name: 'Tithe of the Field', icon: '🪙', tag: 'Tax', tags: ['boons', 'thief', 'hexes'],
  short: 'Farrokh takes {.50} of every enemy boon\'s strength for his own side. If the enemy goes several rounds without a boon, they pay in troops.',
  tiers: {
    1: 'Each enemy boon loses {.50} of its strength, which his side gains for its duration. 3 rounds without a boon inflict enemy losses.',
    3: 'Every third tithe raises fallen troops.',
    5: 'Each enemy signature move pays a coin and weakens its effect for a round.',
    6: 'Each tithe marks the enemy.',
  },
  round(K) {
    const fresh = dkFresh(K, K.O, 'seen').filter(b => b.until - K.r > 0).slice(0, 3);
    if (fresh.length) { K.m.quiet = 0; K.act('Tithe', K2 => {
      let n = 0; for (const b of fresh) { const d = b.until - K2.r, t = b.v * .5; if (b.k === 'atk') { K2.weaken(t, d); K2.rally(t, d); } else { K2.expose(t, d); K2.guard(t, d); } n++; if (K2.at(6)) K2.mark(1); }
      K2.m.coins = (K2.m.coins || 0) + n; K2.m.tot = (K2.m.tot || 0) + n; K2.gauge('Tithes', K2.m.tot);
      if (K2.at(3) && K2.m.coins >= 3) { K2.m.coins -= 3; K2.m.hired = (K2.m.hired || 0) + K2.raise(.03); }
      return n;
    }, n => `${dkPl(n || 0, 'boon')} taxed${K.m.hired ? `; found coins have hired back ${fmt(K.m.hired)}` : ''}`, { quiet: (K.m.tot || 0) > 2 }); }
    else if (K.r > 0) { K.m.quiet = (K.m.quiet || 0) + 1;
      if (K.m.quiet >= 3) { K.m.quiet = 0; K.act('Arrears', K2 => K2.hit(.04), n => `the tax is owed: ${fmt(n || 0)} are taken in payment`); } }
  },
  move(K, e) { if (!K.at(5) || e.ally !== false || !e.sig || e.echo) return; K.weaken(.08, 1); K.m.coins = (K.m.coins || 0) + 1; K.m.sigt = (K.m.sigt || 0) + 1; },
  sum: K => K.m.tot ? `Taxed ${dkPl(K.m.tot, 'enemy boon')}` : 'Nothing to tax',
});

defSig('parisa', {
  name: 'Eight Hundred Lamps', icon: '🕯', tag: 'Lamplight', tags: ['opening', 'anti-opener', 'silence', 'refire'],
  short: 'Parisa\'s opening move smothers the enemy\'s first move. Whenever allied opening moves repeat, she smothers another enemy move.',
  openName: 'Eight Hundred Lamps', openText: 'Light the lamps and smother the enemy\'s next move.',
  open(K, echo) { K.silence(1); K.m.lit = (K.m.lit || 0) + 1; if (echo && K.at(6)) dkLightWay(K); return 1; },
  tiers: {
    1: 'Opening move: smother the enemy\'s first move. It fires again whenever allied opening moves repeat.',
    3: 'Each enemy move smothered by any ally places two marks.',
    5: 'Relight the lamps in round 4.',
    6: 'Each relighting repeats her partner\'s opening signature move.',
  },
  round(K) {
    if (K.at(5) && K.r === 3) K.act('The Lamplighter\'s Hour', K2 => { K2.silence(1); K2.m.lit++; if (K2.at(6)) dkLightWay(K2); return 1; }, 'she relights every lamp: the enemy\'s next move is smothered');
    if (K.r > 0 && K.at(3)) for (const nm of dkSmothered(K, dkFoe(K), K.r - 1)) { K.mark(2); K.log('🕯', 'Caught in the Light', `${nm} is seen and marked`); }
  },
  sum: K => `Lit the lamps ${K.m.lit || 0} time${K.m.lit === 1 ? '' : 's'}`,
});

function dkLightWay(K) { if (K.m.lw === K.r) return; K.m.lw = K.r; for (const X of K.ctl.kits) if (X.side === K.side && X !== K && X.kit.open && X.kit !== K.kit) { X.openAct(true); K.log('🕯', 'Lights the Way', `${X.by}\'s opening fires again by lamplight`); } }
defSig('theon', {
  name: 'Hue and Cry', icon: '🔔', tag: 'Watch', tags: ['summon', 'temporary', 'morale'],
  short: 'After a round costing his host {6}% or more, Theon summons watchmen for 3 rounds. Each summons recruits fewer watchmen.',
  tiers: {
    1: 'After a round costing {6}%+, the bell rings: watchmen worth {.11} of his host join for 3 rounds (fewer each ring; rests 2 rounds).',
    3: 'Each summons marks the enemy twice.',
    5: 'While watchmen stand, allied morale cannot waver.',
    6: 'Below half strength, summon watchmen after every heavy round.',
  },
  losses(K) {
    if (K.lost < .06 || (K.m.cd || 0) > K.r || K.n <= 0) return;
    K.m.cd = K.at(6) && K.frac < .5 ? K.r + 1 : K.r + 3;
    K.act('Hue and Cry', K2 => { K2.m.rings = (K2.m.rings || 0) + 1; if (K2.at(3)) K2.mark(2); const n = K2.summon(.11 * Math.pow(.7, K2.m.rings - 1), 3, 'The Watch', { line: 'spear' }); K2.m.men = (K2.m.men || 0) + n; return n; },
      n => `the market bell rings: ${fmt(n || 0)} watchmen come running`);
  },
  round(K) { if (K.at(5) && K.temp > 0 && K.morale < 40) K.cheer(40 - K.morale); },
  sum: K => K.m.rings ? `Rang the bell ${K.m.rings}×; ${fmt(K.m.men || 0)} watchmen came` : 'The bell never rang',
});

defSig('mahin', {
  name: 'Water Skins', icon: '🏺', tag: 'Thirst', tags: ['enemy-moves', 'attrition', 'fallen'],
  short: 'The enemy starts with two water skins. Enemy moves and passing rounds consume them. Once empty, the enemy is weakened and each move costs troops.',
  tiers: {
    1: 'Two skins: each enemy move empties one, and one dries every 4 rounds. When both are empty, their attack falls {.10} and each move costs them {.02}.',
    3: 'While the water skins are empty, enemy morale falls each round.',
    5: 'Consuming the last skin costs the enemy {.04} of its host.',
    6: 'While the skins are empty, each round with an allied move raises fallen troops.',
  },
  start(K) { K.m.skins = 2; K.gauge('Their skins', 2, 2); },
  move(K, e) {
    if (e.ally && K.at(6) && K.m.skins === 0 && K.m.sw !== K.r) { K.m.sw = K.r; K.m.up = (K.m.up || 0) + K.raise(.006); }
    if (e.ally !== false || e.echo) return;
    if (K.m.skins > 0) { this.drink(K); return; }
    K.act('Thirst', K2 => { const n = K2.hit(.02); K2.m.k = (K2.m.k || 0) + n; return n; }, n => `they move with dry throats: ${fmt(n || 0)} drop`, { quiet: (K.m.t = (K.m.t || 0) + 1) > 1 });
  },
  drink(K) { K.m.skins--; K.gauge('Their skins', K.m.skins, 2);
    if (K.m.skins === 0) K.act('The Skins Run Dry', K2 => { K2.weaken(.1, 60); return K2.at(5) ? K2.hit(.04) : 0; }, n => `their last skin is empty${n ? `, and it was poisoned: ${fmt(n)} fall` : ''}`); },
  round(K) { if (K.m.skins > 0) { if (K.r > 0 && K.r % 4 === 0) this.drink(K); return; } if (K.at(3)) K.shake(3); },
  sum: K => K.m.skins > 0 ? `The enemy kept ${dkPl(K.m.skins, 'skin')}` : `The enemy went dry; thirst took ${fmt(K.m.k || 0)}`,
});

defSig('kyros', {
  name: 'The Wheelwright\'s Repairs', icon: '🔧', tag: 'Mender', tags: ['moves', 'refire', 'anti-silence'],
  short: 'Every third round, Kyros repeats the latest allied ordinary move. Smothered allied moves are repaired first.',
  tiers: {
    1: 'Every 3rd round, the last ordinary move on his side fires again. A smothered move of his side is mended and fires next round.',
    3: 'Copy allied moves held captive by the enemy and fire them for his side.',
    5: 'When repairing a move, redirect {.40} of allied damage from other enemy lines onto their largest line.',
    6: 'Copy and fire each enemy move captured by his side once.',
  },
  move(K, e) { if (!e.ally || e.sig || e.echo) return; const ab = dkAb(K.S.abil, e.label); if (ab) K.m.last = ab; },
  hit(K, e) { if (K.m.aim !== K.r) return; const big = dkLinesBy(K.theirs)[0]; if (big) dkShift(K.outgoing(e), K.theirs, t => dkLn(t) !== big[0], t => dkLn(t) === big[0], .4); },
  round(K) {
    if (K.r === 0) return;
    let fix = null; for (const nm of dkSmothered(K, K.side, K.r - 1)) { fix = dkAb(K.S.abil, nm); if (fix) break; }
    if (!fix && K.at(3)) { const seen = K.m.cap || (K.m.cap = new WeakSet()); for (const ab of (K.S.abil || [])) if (K.B.captured.has(ab) && !seen.has(ab)) { seen.add(ab); fix = ab; break; } }
    if (fix) K.act('Mended', K2 => { if (K2.at(5)) K2.m.aim = K2.r; return K2.copyAbility(fix); }, `${fix.name} is patched up with rope and fires again`);
    else {
      if (K.r % 3 === 0 && K.m.last) { const ab = K.m.last; K.act('Hammer and Rope', K2 => { if (K2.at(5)) K2.m.aim = K2.r; return K2.copyAbility(ab); }, `${ab.name} is working again`, { quiet: (K.m.n = (K.m.n || 0) + 1) > 2 }); } }
    if (K.at(6)) { const sv = K.m.sv || (K.m.sv = new WeakSet()); for (const ab of (K.foeS.abil || [])) if (K.O.captured.has(ab) && !sv.has(ab)) { sv.add(ab); K.act('Salvage', K2 => K2.copyAbility({ ...ab, by: K2.by }), `their captured ${ab.name} is rebuilt and fires for his side`); break; } }
  },
  sum: K => `Mended ${K.fired} move${K.fired === 1 ? '' : 's'}`,
});

/* ================= Uncommons ================= */
defSig('roxana', {
  name: 'Silk Veil', icon: '🎏', tag: 'Misdirection', tags: ['redirect', 'riders', 'mixed-army'],
  short: 'While her veil holds, part of the losses aimed at Roxana\'s riders is redirected to her other lines. Her concealed riders strike enemy archers every other round.',
  tiers: {
    1: 'While her other lines are above 45% strength, redirect {.70} of rider losses to them. Each 2nd round, strike enemy archers.',
    3: 'The round after the veil breaks, launch a powerful charge.',
    5: 'Hidden lances target the enemy\'s largest line and mark it twice.',
    6: 'Restore the veil once. It holds until her other lines fall below 25%.',
  },
  start(K) { K.m.other0 = K.n - dkLine(K.mine, 'rider'); K.m.veil = K.m.other0 > 0 && dkLine(K.mine, 'rider') > 0; K.m.lim = .45; },
  hit(K, e) {
    if (!K.m.veil) return; K.m.took = (K.m.took || 0) + dkShift(K.incoming(e), K.mine, t => dkLn(t) === 'rider', t => dkLn(t) !== 'rider', Math.min(.9, .5 + .2 * K.pw)) / 13;
  },
  round(K) {
    if (!K.m.veil) return;
    if (K.n - dkLine(K.mine, 'rider') < K.m.other0 * K.m.lim) {
      if (K.at(6) && !K.m.rewoven) { K.m.rewoven = true; K.m.lim = .25; K.log('🎏', 'Rewoven', 'the silk is hung again'); return; }
      K.m.veil = false; K.act('The Silk Falls', K2 => { if (K2.at(3)) K2.later(1, K3 => K3.strike(.35), 'Revealed Lances', 'the lances charge out of the silk', '🐎'); return 1; }, 'the banners are cut down and her riders stand revealed'); return;
    }
    if (K.r % 2 === 1) K.act('Hidden Lances', K2 => { const big = dkLinesBy(K2.theirs)[0]; const line = K2.at(5) && big ? big[0] : (dkLine(K2.theirs, 'archer') > 0 ? 'archer' : null); if (K2.at(5)) K2.mark(2); return K2.hit(.04, line ? { line } : {}); }, n => `lances fall out of the silk: ${fmt(n || 0)} fall`, { quiet: K.r > 3 });
  },
  sum: K => K.m.took ? `The silk hid her riders (${fmt(Math.round(K.m.took))} blows turned aside)` : 'Nothing to hide behind',
});
defSig('nikephoros', {
  name: 'The Burning Line', icon: '🔥', tag: 'Hazard', tags: ['opening', 'battlefield', 'melee', 'refire'],
  short: 'Liquid fire burns between the hosts for 3 rounds, increasing melee losses on both sides. Enemy melee troops suffer the greater penalty.',
  openName: 'The Burning Line', openText: 'liquid fire runs between the two hosts',
  open(K) { K.m.fire = K.r + 3 + (K.share('siege') > .04 ? 1 : 0); K.m.ext = 0; K.m.lit = (K.m.lit || 0) + 1; return 1; },
  tiers: {
    1: 'At the opening, for 3 rounds (4 with siege), allied melee losses rise {8}% and enemy melee losses rise {.35}. Archers and siege are unaffected.',
    3: 'While his siege line stands, each enemy move extends the fire by a round, up to twice.',
    5: 'Two rounds after the fire ends, embers strike the enemy\'s largest melee line.',
    6: 'Below 30% strength, set the entire battlefield alight, including allied lines.',
  },
  hit(K, e) { if (!(K.r < K.m.fire)) return; const melee = t => dkLn(t) === 'spear' || dkLn(t) === 'rider'; dkScale(K.incoming(e), 1.08, melee); dkScale(K.outgoing(e), 1 + .35 * K.pw, melee); },
  move(K, e) { if (!K.at(3) || e.ally !== false || !(K.r < K.m.fire) || K.m.ext >= 2 || K.share('siege') <= 0) return; K.m.fire++; K.m.ext++; K.log('🔥', 'Fed the Fire', 'their move only feeds the flames'); },
  round(K) {
    if (K.at(5) && K.m.fire && K.r === K.m.fire && K.m.emb !== K.m.fire) { K.m.emb = K.m.fire;
      K.later(2, K2 => { const l = dkLinesBy(K2.theirs).find(x => x[0] === 'spear' || x[0] === 'rider'); K2.hit(.04, l ? { line: l[0] } : {}); }, 'Embers', 'the embers flare under their feet', '🔥'); }
    if (K.at(6) && !K.m.last && K.frac < .3) { K.m.last = true; K.act('The Recipe Dies With Him', K2 => { K2.sacrifice(.03); return K2.hit(.1); }, n => `the whole field burns: ${fmt(n || 0)} of them fall`); }
  },
  sum: K => `Lit the burning line ${K.m.lit || 0}×`,
});

defSig('shirin', {
  name: 'Attar and Rosewater', icon: '🌹', tag: 'Scent', tags: ['boons', 'poison', 'heal', 'marks'],
  short: 'Enemy boons and bursts receive a scent that inflicts losses when they expire. Expiring allied boons raise some of her fallen.',
  tiers: {
    1: 'Each enemy boon or burst is scented. When it ends, the enemy loses troops based on its strength. Expiring allied boons raise a few fallen.',
    3: 'An expired scented guard exposes the enemy for 2 rounds.',
    5: 'Each scent grows stronger with the number of active enemy boons.',
    6: 'Each expired scent marks the enemy twice.',
  },
  move(K, e) { if (e.ally === false && e.fx === 'burst' && !e.echo) { const ab = dkAb(K.foeS.abil, e.label), v = ab ? ab.p * (ab.pw || 1) : .3; K.later(1, K2 => dkScent(K2, v, 'atk'), 'Attar', 'the burst is spent; the attar lingers', '🌹'); } },
  round(K) {
    const r = K.r, seen = K.m.seen || (K.m.seen = new WeakSet());
    for (const b of K.O.buf) if (!b.hex && (b.k === 'atk' || b.k === 'guard') && b.until === r && b.v > .01 && !seen.has(b)) { seen.add(b); dkScent(K, b.v, b.k); }
    let rose = 0; for (const b of K.B.buf) if (!b.hex && (b.k === 'atk' || b.k === 'guard') && b.until === r && b.v > .01 && !seen.has(b)) { seen.add(b); rose += b.v; }
    if (rose > 0 && K.m.rr !== r) { K.m.rr = r; const n = K.raise(Math.min(.03, rose * .04)); K.m.healed = (K.m.healed || 0) + n; if (n) K.log('🌹', 'Rosewater', `a faded boon becomes rosewater: ${fmt(n)} wounded rise`); }
  },
  sum: K => `The attar took ${fmt(K.m.kill || 0)}${K.m.healed ? `; rosewater raised ${fmt(K.m.healed)}` : ''}`,
});
function dkScent(K, v, k) {
  const held = K.at(5) ? dkBoons(K.O, K.r).length : 0, f = Math.min(.07, v * .14 * (1 + .25 * held));
  K.act('The Scent Fades', K2 => { const n = K2.hit(f); K2.m.kill = (K2.m.kill || 0) + n; if (K2.at(3) && k === 'guard') K2.expose(.12, 2); if (K2.at(6)) K2.mark(2); return n; }, n => `their faded strength leaves a sweet sickness: ${fmt(n || 0)} fall`, { quiet: (K.m.sc = (K.m.sc || 0) + 1) > 2 });
}

defSig('bardas', {
  name: 'The Purple Cloak', icon: '🟣', tag: 'Usurper', tags: ['usurper', 'morale', 'rout', 'capture', 'pairing'],
  short: 'Up to four times, an enemy victory restores allied morale and lowers enemy morale. The first allied rout is prevented and its panic transferred to the enemy.',
  tiers: {
    1: 'Four enemy-won rounds restore up to 9 allied morale and drain most of it from theirs. First rout: hold at 40; enemy loses half its morale plus 20.',
    3: 'Transferring a rout also captures the enemy\'s strongest move for 2 rounds.',
    5: 'As second commander, below half strength his power rises to his leader\'s.',
    6: 'After transferring a rout, allied morale stays at or above enemy morale for 3 rounds.',
  },
  round(K) {
    if (K.m.boots >= K.r && K.morale < K.foeMorale) K.cheer(K.foeMorale - K.morale);
    if (K.at(5) && !K.primary && !K.m.coup && K.partner && K.frac < .5) { K.m.coup = true; const P = K.partner;
      K.act('The Second Seat', K2 => { K2.pw = Math.max(K2.pw, P.pw); K2.form('Usurper', `${K2.by} takes command`); return P.by; }, x => `${K.by} takes command from ${x || 'the leader'}`); }
  },
  losses(K) {
    if (K.lost <= K.foeLost * 1.1 || K.lost <= .005 || (K.m.u || 0) >= 4) return; const v = Math.min(9, K.lost * 90);
    K.act('Usurped Victory', K2 => { K2.cheer(v); K2.shake(v * .6 / K2.pw); K2.m.u = (K2.m.u || 0) + 1; return 1; }, 'their round, his glory: the courage changes hands', { quiet: (K.m.u || 0) > 1 });
  },
  rout(K) {
    if (K.m.n) return false;
    return !!K.act('The Purple Cloak', K2 => { K2.cheer(Math.max(0, 40 - K2.morale)); K2.shake((K2.foeMorale / 2 + 20) / K2.pw); if (K2.at(3)) K2.capture('Disorder', 2);
      if (K2.at(6) && !K2.m.boots) K2.m.boots = K2.r + 3; K2.m.n = (K2.m.n || 0) + 1; return 1; }, 'the panic changes sides: his host holds, and theirs reels', { unstoppable: true });
  },
  sum: K => `Usurped ${K.m.u || 0} ${K.m.u === 1 ? 'victory' : 'victories'}${K.m.n ? ' and a rout' : ''}${K.formName ? '; took command' : ''}`,
});

defSig('darya', {
  name: 'Dune Skip', icon: '🐪', tag: 'Vanish', tags: ['withdraw', 'tempo', 'delay', 'riders'],
  short: 'After losing a round, a third of Darya\'s host withdraws for the following round, dealing and taking zero damage. Each withdrawal permanently tires the enemy. Three per battle.',
  tiers: {
    1: 'After losing a round, a third of her host leaves for the next round, dealing and taking no losses. Each withdrawal permanently tires the enemy.',
    3: 'The round after each withdrawal, the returning host delivers a powerful strike.',
    5: 'Each withdrawal delays enemy pending effects by a round.',
    6: 'Allow four withdrawals per battle, each inflicting additional enemy fatigue.',
  },
  losses(K) { if ((K.m.n || 0) < (K.at(6) ? 4 : 3) && K.lost > K.foeLost * 1.1 && K.lost > .03 && K.m.next == null) K.m.next = K.r + 1; },
  round(K) {
    if (K.m.back === K.r && K.at(3)) K.strike(.3);
    if (K.m.next !== K.r) return; K.m.next = null;
    K.act('Into the Dunes', K2 => { const n = K2.withdraw(.35, 1); K2.m.n = (K2.m.n || 0) + 1; K2.weaken(K2.at(6) ? .085 : .08, 60); if (K2.at(5)) K2.delayFoe(1); K2.m.back = K2.r + 1; K2.gauge('Skips', K2.m.n, K2.at(6) ? 4 : 3); return n; },
      n => `${fmt(n || 0)} vanish into the dunes; the enemy chases sand`);
  },
  sum: K => K.m.n ? `Skipped into the dunes ${K.m.n}×` : 'Never needed the dunes',
});

defSig('nikandros', {
  name: 'Unstable Flasks', icon: '⚗', tag: 'Gamble', tags: ['random', 'sacrifice', 'hexes'],
  short: 'Every other round, Nikandros throws liquid fire. A successful flask strikes the enemy, with a chance of extra damage or a misfire into his own host.',
  tiers: {
    1: 'Every 2nd round, a flask burns {.03} of the enemy; one in four burns {.055} and exposes them. About one in six hits his own host.',
    3: 'After a misfire, the next flask deals its greater damage.',
    5: 'Below half strength he throws a flask every round.',
    6: 'A misfired flask also damages the enemy.',
  },
  round(K) {
    if (K.r < 1 || !(K.r % 2 === 1 || (K.at(5) && K.frac < .5))) return;
    K.act('Fireflask', K2 => {
      const roll = K2.m.sure ? .99 : K2.rand(); K2.m.sure = false;
      if (roll < .17) { const n = K2.sacrifice(.02); if (K2.at(3)) K2.m.sure = true; const m = K2.at(6) ? K2.hit(.02) : 0; K2.m.oops = (K2.m.oops || 0) + 1; return { k: 'b', n, m }; }
      if (roll < .75) return { k: 'h', n: K2.hit(.03) };
      K2.expose(.12, 2); K2.m.great = (K2.m.great || 0) + 1; return { k: 'g', n: K2.hit(.055) };
    }, x => !x ? '' : x.k === 'b' ? `the flask bursts in his own lines: ${fmt(x.n)} burned${x.m ? `, ${fmt(x.m)} of theirs too` : ''}` : x.k === 'g' ? `a perfect throw: ${fmt(x.n)} burn and their lines lie open` : `${fmt(x.n)} burn`, { quiet: K.r > 4 });
  },
  sum: K => `${K.fired} flasks: ${K.m.great || 0} perfect, ${K.m.oops || 0} burst at home`,
});

defSig('roxane', {
  name: 'Never Robbed Twice', icon: '🐫', tag: 'Toll', tags: ['toll', 'temporary', 'lines', 'marks'],
  short: 'After heavy allied losses, the enemy\'s strongest line pays troops each round to reinforce Roxane\'s most damaged line. The toll ends when its payer falls to half strength.',
  tiers: {
    1: 'After a round costing {5}%+, transfer {.012} of their strongest line to her worst-hit line each round until the payer is halved. Once per line.',
    3: 'Each toll payment marks the enemy.',
    5: 'When a toll ends, strike the paying line.',
    6: 'At battle start, the enemy\'s strongest line owes a toll to her largest line.',
  },
  start(K) { K.m.tolls = []; K.m.paid = new Set(); if (K.at(6)) { const a = dkStrong(K), b = dkLinesBy(K.mine)[0]; if (a && b) dkToll(K, a, b[0]); } },
  round(K) {
    K.m.prev = {}; for (const l of LINES) K.m.prev[l] = dkLine(K.mine, l);
    for (const t of K.m.tolls) { if (t.done) continue;
      if (dkLine(K.theirs, t.from) <= t.at * .5) { t.done = true; K.act('Toll Settled', K2 => K2.at(5) ? K2.hit(.03, { line: t.from }) : 0, n => `their ${t.from === 'siege' ? 'engines' : t.from + 's'} are beaten to half: the toll is settled${n ? `; arrears: ${fmt(n)} fall` : ''}`); continue; }
      const n = K.hit(.012, { line: t.from }); if (n > 0) { K.summon(n / Math.max(1, K.B.start), 60, 'The Toll', { line: t.to, raw: true }); t.n += n; K.m.got = (K.m.got || 0) + n; if (K.at(3)) K.mark(1); } }
  },
  losses(K) {
    if (K.lost < .05 || !K.m.prev) return; let best = null, bd = 0;
    for (const l of LINES) { const d = (K.m.prev[l] || 0) - dkLine(K.mine, l); if (d > bd) { bd = d; best = l; } }
    const from = dkStrong(K); if (!best || !from || K.m.paid.has(from)) return; dkToll(K, from, best);
  },
  sum: K => K.m.got ? `Tolls collected: ${fmt(K.m.got)}` : 'Never robbed',
});
function dkStrong(K) { let best = null, bv = 0; for (const l of LINES) { const v = TT.reduce((s, t) => s + (dkLn(t) === l ? (K.theirs[t] || 0) * TROOPS[t].atk : 0), 0); if (v > bv) { bv = v; best = l; } } return best; }
function dkToll(K, from, to) { K.m.paid.add(from); K.m.tolls.push({ from, to, n: 0, at: dkLine(K.theirs, from) }); K.act('A Toll Is Owed', K2 => 1, `their ${from === 'siege' ? 'engines' : from + 's'} owe a toll to her ${to === 'siege' ? 'engines' : to + 's'}`); }

defSig('babak', {
  name: 'Three Hundred Bouts', icon: '🦁', tag: 'Streak', tags: ['duel', 'opening', 'morale', 'refire', 'gamble'],
  short: 'Babak duels every round until he loses or retires undefeated. Each victory strikes and shakes the enemy. Three consecutive wins capture their strongest move.',
  openName: 'Arena Challenge', openText: 'He challenges the enemy champion.',
  open(K) { K.m.live = true; K.m.streak = 0; const t = dkBout(K); K.log('🦁', 'The First Bout', t); return t; },
  tiers: {
    1: 'Duel each round until losing or winning five. Each win kills {.022} of the enemy and shakes them. Three straight wins capture their best move.',
    3: 'Each duel win raises allied morale.',
    5: 'The first lost duel is forgiven, preserving the streak.',
    6: 'After five straight wins, hold their strongest move for the rest of the battle.',
  },
  round(K) { if (K.m.live && K.r > 0) K.act('Another Bout', K2 => dkBout(K2), x => x || '', { quiet: true }); },
  sum: K => `Best streak: ${K.m.best || 0} bout${K.m.best === 1 ? '' : 's'}`,
});
function dkBout(K) {
  const s = K.m.streak || 0;
  if (K.duel(1.6 - .15 * s)) {
    K.m.streak = s + 1; K.m.best = Math.max(K.m.best || 0, K.m.streak); const k = K.hit(.022); K.strike(.1); K.shake(7); if (K.at(3)) K.cheer(5);
    if (K.m.streak === 3) { const ab = K.capture('Humbled', 3); if (ab) K.log('🦁', 'Humbled', `their ${ab.name} is held: their champion will not come out`); }
    if (K.m.streak === 5) { K.m.live = false; if (K.at(6)) { K.shake(15); K.capture('Champion of Champions', 60); } K.cheer(10); K.log('🦁', K.at(6) ? 'Champion of Champions' : 'Retires Undefeated', K.at(6) ? 'five straight: their champion never comes out again' : 'five straight, and he leaves the sand a winner'); }
    return `wins bout ${K.m.streak}: ${fmt(k)} fall to the champion\'s men`;
  }
  if (K.at(5) && !K.m.spared) { K.m.spared = true; return 'loses, but the thumb goes up: the streak lives'; }
  K.m.live = false; K.cheer(-8); return `loses bout ${s + 1}: the crowd turns away`;
}
/* ================= Rares ================= */
defSig('theodora', {
  name: 'Intercepted Orders', icon: '✉', tag: 'Intercept', tags: ['predict', 'silence', 'copy', 'marks'],
  short: 'Theodora intercepts due enemy timed moves, smothering them and firing them for her side. She rests for 3 rounds between interceptions.',
  tiers: {
    1: 'From round 2, intercept a due enemy timed move: smother it and fire it for her side. Rest for 3 rounds.',
    3: 'Each intercepted move marks the enemy twice.',
    5: 'Each interception also smothers the enemy\'s next move.',
    6: 'Intercept enemy opening moves as well. Rest for 2 rounds.',
  },
  round(K) {
    if (K.at(6) && K.r === 0) { const ab = (K.foeS.abil || []).filter(a => a.trig && a.trig.at === 0 && !K.O.captured.has(a)).sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1))[0];
      if (ab) { K.act('Opening Orders', K2 => { K2.silence(1); K2.copyAbility({ ...ab, by: K2.by }); return ab.name; }, `their ${ab.name} never reaches the front: it is hers`); K.m.cd = 1; } }
    const nx = K.m.next; K.m.next = null; { const f = K.foeNext(); if (f && f.at === K.r + 1) K.m.next = f; }
    if (K.r < 1 || (K.m.cd || 0) > K.r) return;
    if (!nx || nx.at !== K.r || !nx.ab || K.O.captured.has(nx.ab)) return;
    K.act('A Letter Intercepted', K2 => { K2.silence(K2.at(5) ? 2 : 1); K2.copyAbility({ ...nx.ab, by: K2.by }); if (K2.at(3)) K2.mark(2); K2.m.n = (K2.m.n || 0) + 1; return nx.ab.name; },
      x => `she reads their ${x} before it is sent, and sends it in her own hand`);
    K.m.cd = K.r + (K.at(6) ? 2 : 3);
  },
  sum: K => K.m.n ? `Intercepted ${dkPl(K.m.n, 'letter')}` : 'No letters to read',
});

defSig('kaveh', {
  name: 'The Forge of Embers', icon: '⚒', tag: 'Anvil', tags: ['strikes', 'guard-break', 'smother', 'opening'],
  short: 'Each round, allied move and allied strike adds a hammer stroke. Four strokes forge a blade that cancels the enemy\'s strongest guard or strikes their largest line.',
  openName: 'Kindle the Forge', openText: 'the forge is lit behind the line',
  open(K) { K.m.heat = (K.m.heat || 0) + 1; return 1; },
  tiers: {
    1: 'Gain a stroke each round and per allied move or strike. Four strokes forge a blade, cancelling their strongest guard or striking their largest line.',
    3: 'Convert each smothered allied move into a boon of equivalent strength.',
    5: 'A blade used to strike is also stored, one at a time, to cancel the enemy\'s next guard.',
    6: 'Enemy moves and strikes also add strokes.',
  },
  strike(K, e) { if ((e.ally || (K.at(6) && e.ally === false)) && e.by !== K.id) dkStroke(K); },
  move(K, e) { if (!e.echo && !(e.sig && e.by === K.id) && (e.ally || (K.at(6) && e.ally === false))) dkStroke(K); },
  smother(K, e) { if (!K.at(3) || !e.ally) return; const ab = dkAb(K.S.abil, e.label), v = ab ? ab.p * (ab.pw || 1) : .15; if (ab && ab.fx === 'guard') K.guard(v, 2); else K.rally(v, 2); K.log('⚒', 'Reforged', `${e.label} is forged into steel instead`); },
  round(K) {
    dkStroke(K);
    const kept = K.at(5) ? K.m.kept || 0 : 0;
    if (!(K.m.blades > 0) && !kept) return;
    const g = dkBoons(K.O, K.r).filter(b => b.k === 'guard').sort((a, b) => b.v - a.v)[0];
    if (g) { if (K.m.blades > 0) K.m.blades--; else K.m.kept--; K.act('The Blade Cuts', K2 => { K2.expose(g.v / K2.pw, Math.max(1, g.until - K2.r)); return 1; }, 'a fresh blade cuts through their shields'); return; }
    if (!(K.m.blades > 0)) return; K.m.blades--;
    if (K.at(5) && !K.m.kept) K.m.kept = 1;
    K.act('The Blade Cuts', K2 => { const l = dkLinesBy(K2.theirs)[0]; return K2.hit(.03, l ? { line: l[0] } : {}); }, n => `there are no shields to cut: ${fmt(n || 0)} fall to the new blade`, { quiet: (K.m.c = (K.m.c || 0) + 1) > 2 });
  },
  sum: K => `Forged ${Math.floor((K.m.heat || 0) / 4)} blade${Math.floor((K.m.heat || 0) / 4) === 1 ? '' : 's'}`,
});

defSig('eirene', {
  name: 'Precedent', icon: '📜', tag: 'Archive', tags: ['enemy-moves', 'counter', 'strikes', 'silence'],
  short: 'Eirene records move types used by either side. Bursts and rallies are recorded from the start. Recorded enemy moves trigger a counter.',
  tiers: {
    1: 'Start with bursts and rallies recorded. Record each new move type. Recorded enemy bursts lose {.60}, recorded boons cancel, and she strikes.',
    3: 'Record enemy signatures individually. Repeated signatures trigger marks and a strike.',
    5: 'After four counters, smother the enemy\'s next move.',
    6: 'Every 6 allied strikes allow a counter against the next unrecorded enemy move.',
  },
  move(K, e) {
    const rec = K.m.rec || (K.m.rec = new Map([['burst', 1], ['rally', 1]])), key = e.sig ? (e.ally === false ? 'sig:' + e.label : null) : e.fx || 'move';
    if (e.ally) { if (key && !rec.has(key)) rec.set(key, 1); return; }
    if (e.ally !== false || (e.sig && !K.at(3))) return;
    const pre = K.m.pre > 0;
    if (!rec.has(key) && !pre) { rec.set(key, 1); K.log('📜', 'Filed', `${e.label} is filed in the archives`); return; }
    if (pre && !rec.has(key)) { K.m.pre--; rec.set(key, 1); }
    const ab = e.sig ? null : dkAb(K.foeS.abil, e.label), v = ab ? ab.p * (ab.pw || 1) : .15, dur = ab && ab.dur || 2;
    K.act('Precedent', K2 => {
      if (e.sig) { K2.mark(2); K2.strike(.1); }
      else if (e.fx === 'burst') K2.m.blunt = K2.r;
      else if (e.fx === 'rally') K2.weaken(v, dur);
      else if (e.fx === 'guard') K2.expose(v, dur);
      else if (e.fx === 'weaken') K2.guard(v, dur);
      else K2.mark(1);
      K2.strike(.08); K2.m.ans = (K2.m.ans || 0) + 1; K2.gauge('Answers', K2.m.ans);
      if (K2.at(5) && K2.m.ans === 4) K2.silence(1);
      return e.label;
    }, x => `the archives know ${x}: it was answered before it began`, { quiet: (K.m.ans || 0) > 2 });
  },
  strike(K, e) { if (!K.at(6) || !e.ally) return; K.m.st = (K.m.st || 0) + 1; if (K.m.st % 6 === 0) { K.m.pre = (K.m.pre || 0) + 1; K.log('📜', 'The Chronicle', 'six blows entered: the next answer is already written'); } },
  hit(K, e) { if (K.m.blunt === K.r) dkScale(K.incoming(e), 1 - Math.min(.75, .6 * K.pw)); },
  sum: K => `Answered ${dkPl(K.m.ans || 0, 'move')} from the archives`,
});

function dkStroke(K) { K.m.heat = (K.m.heat || 0) + 1; K.gauge('Strokes', K.m.heat % 4, 4); if (K.m.heat % 4 === 0) K.m.blades = (K.m.blades || 0) + 1; }
defSig('kourosh', {
  name: 'The Line Never Shortens', icon: '🛡', tag: 'Immortals', tags: ['reserve', 'counter', 'sacrifice', 'temporary'],
  short: 'Kourosh holds a reserve of {.16} of his host. The Immortals replace fallen troops as the troop type that counters the enemy\'s strongest line.',
  tiers: {
    1: 'Each round the Immortals fill {60}% of the round\'s gaps, as the troop type that counters their strongest line, until the reserve is spent.',
    3: 'When the reserve runs out, his host takes zero losses next round.',
    5: 'Allied sacrifices replenish the reserve by half the number sacrificed.',
    6: 'Allied temporary arrivals replenish the reserve by half their number.',
  },
  start(K) { K.m.res = K.B.start * .16 * K.pw; },
  round(K) { if (K.m.unt === K.r && K.untouchable()) K.log('🛡', 'The Last Immortals', 'the last of the reserve stand in every gap: nothing gets through'); },
  losses(K) {
    if (!(K.m.res > 0) || !(K.B.lostR > 0) || K.n <= 0) return;
    const want = Math.min(K.m.res, K.B.lostR * .6), foe = dkStrong(K), line = foe === 'spear' ? 'archer' : foe === 'archer' ? 'rider' : 'spear';
    K.m.res -= want; K.m.filled = (K.m.filled || 0) + want; K.m.k = { spear: 'spears', archer: 'archers', rider: 'riders' }[line];
    K.summon(want / Math.max(1, K.B.start), 60, 'The Immortals', { line, raw: true }); K.gauge('Immortals', K.m.res);
    if (K.m.res <= 1) { K.m.res = 0; K.act('The Line Shortens', K2 => { if (K2.at(3)) K2.m.unt = K2.r + 1; return 1; }, 'the last Immortal steps forward; there is no one behind him'); }
    else if (!K.m.told) { K.m.told = true; K.act('The Immortals', K2 => 1, `the gaps fill with ${K.m.k}`); }
  },
  sacrifice(K, e) { if (K.at(5) && e.ally && e.n > 0) K.m.res = (K.m.res || 0) + e.n * .5; },
  summon(K, e) { if (K.at(6) && e.ally && e.n > 0 && e.by !== K.id) K.m.res = (K.m.res || 0) + e.n * .5; },
  sum: K => `The Immortals filled ${fmt(Math.round(K.m.filled || 0))} gaps${K.m.res > 0 ? '' : '; the reserve ran out'}`,
});

defSig('zoe', {
  name: 'A Single Night', icon: '⛵', tag: 'Fire Ships', tags: ['temporary', 'sacrifice', 'opening', 'short-battle'],
  short: 'Whenever allied temporary troops would leave, Zoe turns them into a final strike against the enemy. She begins the battle with her own fire ships.',
  openName: 'Fire Ships', openText: 'fire ships are made ready',
  open(K) { return K.summon(.06, 2, 'Fire Ships', { line: 'siege' }); },
  tiers: {
    1: 'Summon fire ships worth {.06} of her host for 2 rounds. Departing allied temporary troops strike the enemy.',
    3: 'Each departing company exposes the enemy by {.12} for 2 rounds.',
    5: 'Enemy temporary troops burn as they arrive.',
    6: 'Below 70% strength, send every remaining fire ship into the enemy.',
  },
  round(K) {
    const done = K.m.done || (K.m.done = new WeakSet()); let n = 0;
    for (const p of K.B.pools) if (!p.gone && p.until === K.r + 1 && !done.has(p)) { done.add(p); n += Math.min(p.n, K.mine[p.k] || 0); }
    if (n > 1) K.act('Fireships Loosed', K2 => { if (K2.at(3)) K2.expose(.12, 2); const k = K2.hit(Math.min(.2, n * 1.1 / Math.max(1, K2.foeN)), { raw: true }); K2.m.k = (K2.m.k || 0) + k; return k; }, k => `${fmt(Math.round(n))} men set their boats alight and drive them in: ${fmt(k || 0)} burn`);
    if (K.at(6) && !K.m.fleet && K.frac < .7) { K.m.fleet = true; K.act('The Whole Fleet', K2 => K2.summon(.1, 2, 'The Whole Fleet', { line: 'siege' }), n2 => `${fmt(n2 || 0)} more hulls are crewed for one last run`); }
  },
  summon(K, e) { if (!K.at(5) || e.ally !== false || !(e.n > 0)) return; K.act('Burning Water', K2 => K2.hit(Math.min(.15, e.n * .6 / Math.max(1, K2.foeN)), { raw: true }), k => `their fresh troops land in burning water: ${fmt(k || 0)} burn`); },
  sum: K => `Fire ships burned ${fmt(K.m.k || 0)}`,
});

defSig('arash', {
  name: 'The Border Arrow', icon: '🏹', tag: 'One Arrow', tags: ['delay', 'opening', 'amplify', 'border'],
  short: 'Arash fires an arrow that lands after 4 rounds and grows stronger in flight. For the following 3 rounds, his host\'s losses are capped at the enemy\'s losses.',
  openName: 'Draws the Bow', openText: 'draws the great bow with all his strength',
  open(K) { K.m.arrow = K.later(4, dkArrow, 'The Border Arrow', 'the arrow comes down', '🏹'); K.m.flown = 0; return 1; },
  tiers: {
    1: 'Open with an arrow that lands after 4 rounds, stronger each round in flight. For the next 3 rounds, his losses each round are capped at theirs.',
    3: 'Each enemy move while the arrow is in flight increases its damage.',
    5: 'If his host is below half strength on arrival, the arrow strikes twice.',
    6: 'When the border expires, fire another arrow.',
  },
  round(K) { const a = K.m.arrow; if (a && K.B.later.includes(a)) { a.amp += .3; K.m.flown++; } },
  move(K, e) { const a = K.m.arrow; if (K.at(3) && e.ally === false && a && K.B.later.includes(a)) a.amp += .15; },
  hit(K, e) { if (!(K.r < K.m.border)) return; const inc = K.incoming(e), ti = dkSum(inc), to = dkSum(K.outgoing(e)); if (ti > to && ti > 0) { dkScale(inc, Math.max(.4, to / ti)); K.m.held = (K.m.held || 0) + ti - Math.max(.4 * ti, to); } },
  sum: K => K.m.landed ? `${dkPl(K.m.landed, 'arrow')} landed${K.m.held > 1 ? `; the border saved ${fmt(Math.round(K.m.held))}` : ''}` : 'The arrow was still in the air',
});
function dkArrow(K, x) {
  K.act('The Border', K2 => { let n = K2.hit(.08 * x.amp); if (K2.at(5) && K2.frac < .5) n += K2.hit(.08 * x.amp); K2.m.border = K2.r + 3; K2.m.landed = (K2.m.landed || 0) + 1; K2.m.arrow = null;
    if (K2.at(6) && K2.m.landed === 1) K2.later(4, K3 => { K3.m.arrow = K3.later(4, dkArrow, 'The Border Arrow', 'the second arrow comes down', '🏹'); K3.log('🏹', 'Draws Again', 'he nocks a second arrow'); }, 'The Bow', 'the border fades', '🏹');
    return n; }, n => `${fmt(n || 0)} fall where it lands; here is the border`);
}

defSig('theodosia', {
  name: 'Terms of Ransom', icon: '⚖', tag: "King's Ransom", tags: ['capture', 'turncoat', 'morale', 'win'],
  short: 'In round 2, capture the enemy\'s strongest move for 4 rounds and drain their morale. When the capture ends, enemy troops permanently join her, unless her host falls too low first.',
  tiers: {
    1: 'In round 2, hold their strongest move for 4 rounds while their morale falls. Then {.06} of them join her, unless her host falls below 45% first.',
    3: 'Below 40 enemy morale, collect the ransom immediately at double size.',
    5: 'Capture their two strongest moves.',
    6: 'If the ransom is paid below 30 enemy morale, the enemy yields.',
  },
  round(K) {
    if (K.r === 1) K.act('Taken for Ransom', K2 => {
      const free = B2 => { if (dkSum(B2.me) / Math.max(1, B2.start) < .45) { K2.m.freed = true; return true; } return false; };
      const a = K2.capture('Hostage', 4, free, 'the hostage goes home'), b = K2.at(5) ? K2.capture('Hostage', 4, free, 'the hostage goes home') : null;
      if (!a) return null; K2.m.held = true; K2.later(4, K3 => dkRansom(K3, 1), 'The Ransom', 'the envoy names the price', '⚖');
      return [a, b].filter(Boolean).map(x => x.name).join(' and ') + (b ? ' are' : ' is');
    }, x => x ? `their ${x} taken hostage` : 'there is no one worth holding');
    if (K.m.held && !K.m.paid && !K.m.freed) { K.shake(4); if (K.at(3) && K.foeMorale < 40) dkRansom(K, 2); }
  },
  sum: K => K.m.paid ? `Ransom paid: ${fmt(K.m.paid)} came over${K.m.won ? '; they yielded' : ''}` : K.m.freed ? 'The hostage was rescued' : 'No ransom',
});
function dkRansom(K, mult) {
  if (K.m.paid || K.m.freed || !K.m.held) return;
  K.act('The Ransom Is Paid', K2 => { const n = K2.turn(.06 * mult, 60, 'Ransom', { desert: true }); K2.m.paid = n || 1; K2.cheer(10);
    if (K2.at(6) && K2.foeMorale < 30) { K2.m.won = true; K2.win(); } return n; }, n => `${fmt(n || 0)} of theirs are handed over as the price${K.m.won ? ': they yield the field' : ''}`);
}

defSig('mitra', {
  name: 'Ordeal by Fire', icon: '🔆', tag: 'Ordeal', tags: ['capture', 'smother', 'burn', 'morale'],
  short: 'Mitra captures the enemy\'s strongest move in round 2, inflicting losses while it is held. Every enemy move smothered or captured by her side also inflicts losses.',
  tiers: {
    1: 'In round 2, hold their strongest move for 3 rounds, costing them {.015} each round. Each enemy move her side smothers or holds costs them {.025}.',
    3: 'When the captured move is released, strike the enemy again at double strength.',
    5: 'Each instance of burning raises allied morale.',
    6: 'A second ordeal in round 6.',
  },
  round(K) {
    if (K.r === 1 || (K.at(6) && K.r === 5)) K.act('The Ordeal', K2 => { const ab = K2.capture('The Ordeal', 3); if (!ab) return null; K2.m.ord = { ab, until: K2.r + 3 }; return ab.name; }, x => x ? `their ${x} is put to the ordeal` : 'nothing of theirs is worth the ordeal');
    const o = K.m.ord; if (!o) return;
    if (K.r < o.until) { K.m.k = (K.m.k || 0) + K.hit(.015); if (K.at(5)) K.cheer(3); }
    else { K.m.ord = null; if (K.at(3)) K.act('The Ordeal Ends', K2 => K2.hit(.03), n => `the ordeal ends in flame: ${fmt(n || 0)} burn`); }
  },
  smother(K, e) { if (e.ally !== false) return; dkBurn(K, e.label); },
  hex(K, e) { if (e.ally && e.kind === 'capture' && e.by !== K.id) dkBurn(K, 'their held move'); },
  sum: K => `The ordeal burned ${fmt(K.m.k || 0)}`,
});
function dkBurn(K, what) { if (K.m.br === K.r) return; K.m.br = K.r; K.act('Burned', K2 => { const n = K2.hit(.025); K2.m.k = (K2.m.k || 0) + n; if (K2.at(5)) K2.cheer(5); return n; }, n => `${what} burns its owners: ${fmt(n || 0)} fall`, { quiet: (K.m.bn = (K.m.bn || 0) + 1) > 2 }); }

defSig('leon', {
  name: 'Paid by the Round', icon: '🪓', tag: 'Mercenary', tags: ['morale', 'sacrifice', 'expose'],
  short: 'Each round his host has higher morale, Leon strikes the enemy\'s largest and smallest lines. Otherwise, he spends allied morale to attack.',
  tiers: {
    1: 'With higher allied morale, strike their largest and smallest lines ({.015} each). Otherwise, spend 6 morale to strike, with a minimum of 20 morale.',
    3: 'Each swing exposes the enemy by {.08} for 2 rounds.',
    5: 'If morale is insufficient, sacrifice allied troops and swing anyway.',
    6: 'When enemy morale is below half of allied morale, swing twice.',
  },
  round(K) {
    if (K.r === 0) return; let paid = '';
    if (K.morale <= K.foeMorale) { if (K.morale >= 26) { K.cheer(-6); paid = 'morale'; } else if (K.at(5)) { K.sacrifice(.01); paid = 'blood'; } else return; }
    const twice = K.at(6) && K.foeMorale < K.morale / 2;
    K.act('Twin Axes', K2 => { const ls = dkLinesBy(K2.theirs); if (!ls.length) return 0; let n = 0;
      for (let i = 0; i < (twice ? 2 : 1); i++) n += K2.hit(.015, { line: ls[0][0] }) + K2.hit(.015, { line: ls[ls.length - 1][0] });
      if (K2.at(3)) K2.expose(.08, 2); K2.m.k = (K2.m.k || 0) + n; if (paid) K2.m.pay = (K2.m.pay || 0) + 1; return n; },
    n => `${paid ? `paid in ${paid}, ` : ''}both axes swing: ${fmt(n || 0)} fall`, { quiet: K.fired > 2 });
  },
  sum: K => `The axes took ${fmt(K.m.k || 0)}${K.m.pay ? `; paid ${K.m.pay}×` : ''}`,
});
/* ================= Epics ================= */
defSig('anahita', {
  name: 'Dew of Dawn', icon: '💧', tag: 'Condense', tags: ['delay', 'amplify', 'hasten', 'heal'],
  short: 'Anahita delays a share of all allied kills until round 4, when they land together at increased strength. Pending kills are lost if the battle ends first.',
  tiers: {
    1: 'Hold {35}% of allied kills until round 4, then release them at nearly double strength. Allied effects can hasten or amplify the dew.',
    3: 'Releasing the dew also raises allied fallen.',
    5: 'After the first release, gather dew for 3 more rounds.',
    6: 'Each release smothers the enemy\'s next two moves.',
  },
  start(K) { dkNight(K, 3); },
  hit(K, e) { const x = K.m.dew; if (!x || !K.B.later.includes(x)) return; const out = K.outgoing(e); for (const t in out) { const h = out[t] * .35; out[t] -= h; x.dew += h; } K.gauge('Dew', x.dew); },
  sum: K => K.m.falls ? `The dew fell ${K.m.falls}×: ${fmt(K.m.k || 0)}` : 'Dawn never came',
});
function dkNight(K, n) { const x = K.later(n, dkDawn, 'Dawn', 'the night\'s dew gathers to fall', '💧'); x.dew = 0; K.m.dew = x; }
function dkDawn(K, x) {
  const amt = x.dew * x.amp * (1.7 + .2 * K.pw);
  K.act('Dew of Dawn', K2 => { const k = K2.hit(Math.min(.35, amt / Math.max(1, K2.foeN)), { raw: true }); K2.m.k = (K2.m.k || 0) + k; K2.m.falls = (K2.m.falls || 0) + 1;
    if (K2.at(3)) K2.raise(.05); if (K2.at(6)) K2.silence(2); if (K2.at(5) && K2.m.falls < 3) dkNight(K2, 3); else K2.m.dew = null; return k; },
  k => `the dew falls everywhere at once: ${fmt(k || 0)} fall`);
}

defSig('basil', {
  name: 'The Purple Wall', icon: '🟪', tag: 'Rebound', tags: ['anti-burst', 'copy', 'strikes'],
  short: 'Enemy bursts reduce allied losses and are stored by Basil\'s shield wall. Once enough are stored, the wall returns those blows to the enemy.',
  tiers: {
    1: 'Enemy bursts reduce allied losses by {.30} that round and are stored. 3 quiet rounds store another burst. At 2 stored, return them to the enemy.',
    3: 'Enemy signature strikes are also absorbed and stored.',
    5: 'Returning stored blows exposes the enemy by {.12} for 2 rounds.',
    6: 'Above half strength, return each blow immediately when absorbed.',
  },
  move(K, e) { if (e.ally === false && e.fx === 'burst') { K.m.br = K.r; const ab = dkAb(K.foeS.abil, e.label); if (ab && K.m.last !== K.r) { K.m.last = K.r; (K.m.st = K.m.st || []).push(ab); } } },
  strike(K, e) { if (K.at(3) && e.ally === false && !e.direct) { K.m.br = K.r; if (K.m.sl !== K.r) { K.m.sl = K.r; (K.m.st = K.m.st || []).push(null); } } },
  hit(K, e) {
    if (K.m.br !== K.r || K.m.done === K.r) return; K.m.done = K.r; dkScale(K.incoming(e), 1 - Math.min(.5, .3 * K.pw));
    K.m.caught = (K.m.caught || 0) + 1; K.log('🟪', 'Caught', 'the blow breaks on the purple shields and the wall keeps it');
  },
  round(K) {
    if (K.r > 0 && K.r - (K.m.br ?? 0) >= 3 && K.r - (K.m.qs ?? 0) >= 3) { K.m.qs = K.r; (K.m.st = K.m.st || []).push(null); }
    const st = K.m.st || []; if (!st.length) return;
    if (st.length >= 2 || (K.at(6) && K.frac > .5)) { const throwN = st.splice(0, st.length);
      K.act('The Wall Advances', K2 => { let n = 0; for (const ab of throwN) { if (ab) K2.copyAbility({ ...ab, by: K2.by }); else K2.strike(.15); n++; } if (K2.at(5)) K2.expose(.12, 2); K2.m.thrown = (K2.m.thrown || 0) + n; return n; },
        n => `the shields crash forward and throw back ${dkPl(n || 0, 'caught blow')}`); }
  },
  sum: K => `Caught ${dkPl(K.m.caught || 0, 'great blow')}, threw back ${K.m.thrown || 0}`,
});

const DK_LABOURS = [
  ['The Lion', K => K.m.lion],
  ['The Waterless Desert', K => K.lost >= .07],
  ['The Dragon', K => K.m.dragon],
  ['The Witch', K => K.foeMorale < 60],
  ['The Captive Prince', K => K.foeFrac < .75],
  ['Arzhang the Div', K => K.foeLost >= .08],
];
defSig('rostam', {
  name: 'The Seven Labours', icon: '🐉', tag: 'Labours', tags: ['quest', 'duel', 'opening', 'spectacle'],
  short: 'Rostam completes six labours during battle: a duel, a bitter round, an enemy burst, shaken enemy morale, a quarter of the enemy fallen and a bloody round. Each grants a reward.',
  openName: 'Rakhsh and the Lion', openText: 'he rides out on Rakhsh to meet their champion',
  open(K) { if (!K.m.lion && K.duel(1.2)) K.m.lion = true; return 1; },
  tiers: {
    1: 'Complete six labours for individual rewards. Finishing all six triggers the White Div: a heavy strike, broken enemy morale and permanent move capture.',
    3: 'Rakhsh completes the lion labour before battle begins.',
    5: 'Twice per battle, a partner signature move completes the next labour.',
    6: 'After the seventh labour, each enemy move triggers a counter-strike.',
  },
  start(K) { K.m.done = new Set(); if (K.at(3)) K.m.lion = true; },
  move(K, e) {
    if (e.ally === false && e.fx === 'burst') K.m.dragon = true;
    if (K.m.legend && K.at(6) && e.ally === false && K.m.ans !== K.r) { K.m.ans = K.r; K.hit(.02); K.log('🐉', 'The Legend', 'Rostam answers their move'); }
    if (K.at(5) && e.ally && e.sig && K.partner && e.by === K.partner.id && (K.m.help || 0) < 2) { const i = DK_LABOURS.findIndex((l, j) => !K.m.done.has(j)); if (i >= 0) { K.m.help = (K.m.help || 0) + 1; K.m.force = i; } }
  },
  round(K) {
    if (K.m.legend) return;
    if (!K.m.lion && K.r > 0 && K.r % 2 === 0 && K.duel(1.2)) K.m.lion = true;
    for (let i = 0; i < DK_LABOURS.length; i++) { if (K.m.done.has(i)) continue; if (!(K.m.force === i || DK_LABOURS[i][1](K))) continue; K.m.force = null;
      K.act(`Labour ${K.m.done.size + 1}: ${DK_LABOURS[i][0]}`, K2 => { K2.m.done.add(i); dkGift(K2, i); K2.gauge('Labours', K2.m.done.size, 7); return 1; }, ['the lion lies dead', 'he crosses the desert without water', 'the dragon is slain', 'the witch is cut down', 'the prince is freed', 'the div is slain'][i], { icon: '🐉' }); break; }
    if (K.m.done.size >= 6) { K.m.legend = true; K.act('Labour 7: The White Div', K2 => { K2.form('Legend', 'Rostam of the Seven Labours'); K2.shake(25); K2.capture('The Seven Labours', 60); return K2.hit(.1); }, n => `the White Div falls: ${fmt(n || 0)} fall with it`); }
  },
  sum: K => K.m.legend ? 'All seven labours done' : `${K.m.done ? K.m.done.size : 0} of 7 labours`,
});
function dkGift(K, i) { [() => K.strike(.3), () => K.guard(.2, 2), () => { K.reflectHexes(); K.strike(.15); }, () => K.shake(10), () => K.raise(.03), () => K.hit(.04)][i](); }

defSig('sophia', {
  name: 'The Great Dome', icon: '🕌', tag: 'Dome', tags: ['absorb', 'lines', 'opening', 'refire'],
  short: 'Sophia raises a protective dome that absorbs a share of allied losses until depleted. Each troop line increases the dome\'s strength.',
  openName: 'The Dome Rises', openText: 'a dome of shields rises over the host',
  open(K, echo) { const add = K.B.start * .02 * Math.max(1, K.lines()) * K.pw * (echo ? .5 : 1); K.m.pool = (K.m.pool || 0) + add; K.m.max = Math.max(K.m.max || 0, K.m.pool); K.m.up = true; return 1; },
  tiers: {
    1: 'Open with a dome worth {2}% of her host per troop line. It absorbs {50}% of each round\'s losses until spent.',
    3: 'During enemy burst rounds, the dome loses half as much durability.',
    5: 'With siege in her host, rebuild the first destroyed dome at half strength.',
    6: 'When the dome first breaks, inflict half the losses it absorbed onto the enemy.',
  },
  move(K, e) { if (e.ally === false && e.fx === 'burst') K.m.br = K.r; },
  hit(K, e) {
    if (!(K.m.pool > 0)) return; const inc = K.incoming(e), tot = dkSum(inc); if (tot <= 0) return;
    const wear = K.at(3) && K.m.br === K.r ? .5 : 1, take = Math.min(tot * .5, K.m.pool / wear);
    dkScale(inc, 1 - take / tot); K.m.pool -= take * wear; K.m.abs = (K.m.abs || 0) + take; K.gauge('Dome', K.m.pool);
    if (K.m.pool <= 1) { K.m.pool = 0; K.act('The Dome Cracks', K2 => {
      let n = 0; if (K2.at(6) && !K2.m.key) { K2.m.key = true; n = K2.hit(Math.min(.2, K2.m.abs * .5 / Math.max(1, K2.foeN)), { raw: true }); }
      if (K2.at(5) && !K2.m.rebuilt && K2.share('siege') > 0) { K2.m.rebuilt = true; K2.later(1, K3 => { K3.m.pool = K3.m.max * .5; }, 'Rebuilt', 'the engineers raise the dome again', '🕌'); }
      return n; }, n => n ? `the keystone falls: ${fmt(n)} are buried` : 'the dome cracks and falls'); }
  },
  sum: K => `The dome held ${fmt(Math.round(K.m.abs || 0))} losses`,
});

defSig('bahram', {
  name: 'The King\'s Hunt', icon: '🏇', tag: 'Chase', tags: ['pin', 'riders', 'marks', 'opening'],
  short: 'Bahram pursues enemy riders or their hardest-hitting line. The hunted line deals reduced damage. Once it is nearly depleted, he takes it down and pursues another line.',
  openName: 'The King\'s Hunt', openText: 'the horns sound and the chase begins',
  open(K) { dkChase(K); return 1; },
  tiers: {
    1: 'Open by hunting their riders (or hardest-hitting line), cutting that line\'s attack by {.50}. Below 15% it is destroyed and the hunt moves on.',
    3: 'Each round, spend a mark to strike the hunted line.',
    5: 'When a hunted line is run down, recruit a share of its survivors.',
    6: 'A third of damage dealt to the hunted line also strikes the next quarry.',
  },
  hit(K, e) {
    const q = K.m.q; if (!q || dkLine(K.theirs, q) <= 0) return;
    const tot = TT.reduce((s, t) => s + (K.theirs[t] || 0) * TROOPS[t].atk, 0), mine = TT.reduce((s, t) => s + (dkLn(t) === q ? (K.theirs[t] || 0) * TROOPS[t].atk : 0), 0);
    if (tot > 0) dkScale(K.incoming(e), 1 - Math.min(.7, .5 * K.pw) * mine / tot);
    if (K.at(6) && K.m.nx) { const out = K.outgoing(e), tg = TT.filter(t => dkLn(t) === K.m.nx && (K.theirs[t] || 0) > 0); let x = 0; for (const t of TT) if (dkLn(t) === q) x += (out[t] || 0) * TROOPS[t].hp / 3; const ts = tg.reduce((s, t) => s + K.theirs[t], 0); for (const t of tg) out[t] = (out[t] || 0) + x * K.theirs[t] / ts / TROOPS[t].hp; }
  },
  round(K) {
    const q = K.m.q; if (!q) return;
    if (K.at(3) && K.marks > 0 && dkLine(K.theirs, q) > 0) { K.spendMarks(1); K.hit(.015, { line: q }); }
    if (dkLine(K.theirs, q) >= K.m.q0 * .15) return;
    K.act('Run Down', K2 => { K2.shake(10); K2.m.kills = (K2.m.kills || 0) + 1; if (K2.at(5)) K2.turn(.1, 60, 'The Scattered Herd', { desert: true }); dkChase(K2); return q; },
      x => `their ${x === 'siege' ? 'engines are' : (x || '') + 's are'} run down${K.m.q ? `; the chase turns to their ${K.m.q === 'siege' ? 'engines' : K.m.q + 's'}` : ''}`);
  },
  sum: K => `Ran down ${K.m.kills || 0} line${K.m.kills === 1 ? '' : 's'}`,
});
function dkChase(K) {
  const atk = l => TT.reduce((s, t) => s + (dkLn(t) === l ? (K.theirs[t] || 0) * TROOPS[t].atk : 0), 0);
  const live = LINES.filter(l => dkLine(K.theirs, l) > 0 && !(K.m.done || []).includes(l)).sort((a, b) => (b === 'rider') - (a === 'rider') || atk(b) - atk(a));
  if (K.m.q) (K.m.done = K.m.done || []).push(K.m.q); K.m.q = live[0] || null; K.m.q0 = K.m.q ? dkLine(K.theirs, K.m.q) : 0; K.m.nx = live[1] || null;
}

defSig('irene', {
  name: 'A Lamp in Every Camp', icon: '🪔', tag: 'Sleepers', tags: ['turncoat', 'delay', 'random', 'silence', 'temporary'],
  short: 'Irene plants two sleeper cells in the enemy camp. Each activates on a hidden round, recruiting enemy troops for 3 rounds.',
  tiers: {
    1: 'Two sleeper cells activate on hidden rounds (2 to 5), each recruiting {.08} of the enemy for 3 rounds. Allied effects can hasten or amplify them.',
    3: 'Each activation smothers the enemy\'s next move.',
    5: 'Recruited troops remain on her side until battle ends.',
    6: 'Plant a third sleeper. Each enemy move hastens the activations by a round.',
  },
  start(K) { for (let i = 0; i < (K.at(6) ? 3 : 2); i++) K.later(2 + Math.floor(K.rand() * 4), dkLamp, 'A Lamp Is Lit', 'a lamp burns in their camp', '🪔'); },
  move(K, e) { if (K.at(6) && e.ally === false && K.m.h !== K.r) { K.m.h = K.r; K.hasten(1); } },
  sum: K => K.m.n ? `${dkPl(K.m.lit || 0, 'lamp')} lit: ${fmt(K.m.n)} turned` : 'No lamp was lit',
});
function dkLamp(K, x) { K.act('Sleepers Wake', K2 => { const n = K2.turn(.08 * x.amp, 3, 'Sleepers', { desert: K2.at(5) }); if (K2.at(3)) K2.silence(1); K2.m.n = (K2.m.n || 0) + n; K2.m.lit = (K2.m.lit || 0) + 1; return n; }, n => `${fmt(n || 0)} of theirs turn their spears on their own camp`); }

defSig('manuchehr', {
  name: 'The Scorched March', icon: '🏴', tag: 'Fall Back', tags: ['boon-denial', 'hexes', 'delay', 'hold'],
  short: 'At each loss threshold, Manuchehr falls back and counters every active enemy boon with a hex of equal strength.',
  tiers: {
    1: 'At 85%, 70%, 55% and 40% strength: the enemy\'s live boons are cancelled by hexes of the same size for 2 rounds (a small hex if they have none).',
    3: 'Each fallback prepares a flank strike that lands two rounds later.',
    5: 'After the third fallback, his host cannot rout or be wiped out for 4 rounds.',
    6: 'Each fallback reflects all allied hexes onto the enemy.',
  },
  round(K) {
    const st = [.85, .7, .55, .4], i = K.m.i || 0; if (i >= st.length || K.frac >= st[i]) return; K.m.i = i + 1;
    K.act('The March Burns', K2 => {
      let a = 0, g = 0; for (const b of dkBoons(K2.O, K2.r)) { if (b.k === 'atk') a += b.v; else g += b.v; }
      K2.weaken(Math.max(.08, a / K2.pw), 2); if (g > 0) K2.expose(g / K2.pw, 2);
      if (K2.at(3)) K2.later(2, K3 => K3.strike(.2), 'March Fort', 'the fort they passed strikes at their flank', '🏰');
      if (K2.at(5) && i === 2) { K2.holdOn(4); K2.noRout(1); }
      const back = K2.at(6) ? K2.reflectHexes() : 0; K2.m.burned = (K2.m.burned || 0) + a + g; return { a, g, back };
    }, x => `he falls back and the march burns: ${x && (x.a + x.g) > 0 ? `their boons (${Math.round((x.a + x.g) * 100)}%) wither` : 'there is nothing left to forage'}${x && x.back ? `; ${x.back} hexes thrown back` : ''}`);
  },
  sum: K => `Fell back ${K.m.i || 0} time${K.m.i === 1 ? '' : 's'}`,
});
/* ================= Legendaries ================= */
const DK_PROPH = {
  courage: { say: 'their courage fails', ok: K => K.foeMorale < 45, near: K => K.foeMorale < 58, push: K => K.shake(5) },
  half: { say: 'half of them lie in the field', ok: K => K.foeFrac < .55, near: K => K.foeFrac < .66, push: K => K.strike(.08) },
  banner: { say: 'their banner falls in a single bloody round', ok: K => K.foeLost >= .09, near: K => K.foeLost >= .06, push: K => K.expose(.08, 1) },
};
defSig('kassandra', {
  name: 'Foretold', icon: '👁', tag: 'Prophecy', tags: ['prophecy', 'opening', 'refire', 'silence', 'win'],
  short: 'Kassandra makes a prophecy and influences its outcome over several rounds. A fulfilled prophecy smothers, exposes and shakes the enemy, then begins another prophecy.',
  openName: 'The Prophecy', openText: 'she speaks of what is to come',
  open(K) { if (!K.m.p) dkProphesy(K); return 1; },
  tiers: {
    1: 'Make a prophecy due in 4 rounds, influencing it each round. Fulfilment smothers, exposes and shakes the enemy, then starts another prophecy.',
    3: 'A failed prophecy inflicts a strike two rounds later.',
    5: 'On the final round, fulfil a prophecy if its conditions are nearly met.',
    6: 'When her third prophecy is fulfilled, the enemy yields.',
  },
  round(K) {
    const p = K.m.p; if (!p) { if (K.m.again === K.r) dkProphesy(K); return; }
    const P = DK_PROPH[p.k];
    if (P.ok(K) || (K.at(5) && K.r >= p.by - 1 && P.near(K) && !p.arr && (p.arr = true))) {
      K.m.p = null; K.m.again = K.r + 1;
      K.act('It Is Fulfilled', K2 => { K2.m.won = (K2.m.won || 0) + 1; K2.gauge('Fulfilled', K2.m.won, 3); K2.silence(1); K2.expose(.15, 3); K2.shake(10); if (K2.at(6) && K2.m.won >= 3) { K2.form('The Seer', 'three cities, as she said'); K2.win(); } return K2.m.won; },
        n => `${P.say}, as she said${p.arr ? ' (she saw to it)' : ''}${n >= 3 && K.at(6) ? ': the third city falls' : ''}`); return;
    }
    if (K.r >= p.by) { K.m.p = null; K.m.again = K.r + 1;
      K.act('No One Believed Her', K2 => { K2.cheer(-8); if (K2.at(3)) K2.later(2, K3 => K3.hit(.045), 'Late, Not Wrong', 'what she foretold arrives late', '👁'); K2.m.lost = (K2.m.lost || 0) + 1; return 1; }, `${P.say}: not yet, and her own ranks doubt her`); return; }
    P.push(K);
  },
  sum: K => `${K.m.won || 0} prophec${K.m.won === 1 ? 'y' : 'ies'} fulfilled, ${K.m.lost || 0} doubted${K.formName ? '; the enemy yielded' : ''}`,
});
function dkProphesy(K) {
  const ks = Object.keys(DK_PROPH), k = ks[Math.floor(K.rand() * ks.length)]; K.m.p = { k, by: K.r + 4 };
  K.log('👁', 'Foretold', `"${DK_PROPH[k].say} before round ${K.r + 5}"`); K.moment(`foretold: ${DK_PROPH[k].say}`);
}

defSig('simorgh', {
  name: 'Three Feathers', icon: '🪶', tag: 'Undo', tags: ['undo', 'raise', 'morale', 'rout-stop', 'spectacle'],
  short: 'Three feathers allow Simurgh to restore much of a heavy round\'s losses. Burning the final feather can summon the great bird.',
  tiers: {
    1: 'After a round costing {9}%+ of her host, burn a feather: {.45} of that round\'s fallen rise again. Three feathers; at most one every other round.',
    3: 'Each burned feather lowers enemy morale.',
    5: 'Burning the final feather makes her host untouchable for a round and inflicts enemy losses.',
    6: 'If her host would rout, burn every remaining feather, raise fallen and prevent the rout.',
  },
  start(K) { K.m.f = 3; K.gauge('Feathers', 3, 3); },
  losses(K) {
    if (!(K.m.f > 0) || K.lost < .09 || K.n <= 0 || (K.m.cd || 0) > K.r) return; K.m.cd = K.r + 2;
    K.act('A Feather Burns', K2 => dkFeather(K2, Math.min(.7, .45 * K2.pw)), n => `a feather burns: ${fmt(n || 0)} of the round\'s fallen stand again`);
  },
  round(K) { if (K.m.bird === K.r) { K.m.bird = -1; K.act('The Simurgh Descends', K2 => { K2.untouchable(); K2.shake(8); return K2.hit(.04); }, n => `the great bird comes down out of the sky: nothing touches the host, ${fmt(n || 0)} of theirs are carried off`); } },
  rout(K) {
    if (!K.at(6) || !(K.m.f > 0)) return false; const f = K.m.f;
    return !!K.act('Rebirth', K2 => { let n = 0; for (let i = 0; i < f; i++) n += dkFeather(K2, .2); K2.cheer(Math.max(0, 45 - K2.morale)); return n || 1; }, n => `every feather burns at once: ${fmt(n || 0)} rise, and the host stands`, { unstoppable: true });
  },
  sum: K => `${3 - (K.m.f || 0)} feather${3 - K.m.f === 1 ? '' : 's'} burned: ${fmt(K.m.up || 0)} rose`,
});
function dkFeather(K, share) {
  K.m.f--; K.gauge('Feathers', K.m.f, 3); const lost = K.B.lostR || 0, gone = TT.reduce((s, t) => s + Math.max(0, (K.B.t0[t] || 0) - (K.mine[t] || 0)), 0);
  const n = gone > 0 ? K.raise(Math.min(.6, lost * share / gone) / K.pw) : 0; K.m.up = (K.m.up || 0) + n;
  if (K.at(3)) K.shake(4); if (K.at(5) && K.m.f === 0) K.m.bird = K.r + 1; return n;
}

const DK_PLANS = {
  arrows: { name: 'Through the Arrows', say: 'the riders go straight through their archers', go: K => { K.guard(.12, 2); K.m.arr = 2; } },
  anvil: { name: 'Anvil and Hammer', say: 'the line holds while the hammer swings wide', go: K => { K.guard(.15, 3); K.later(3, K2 => { K2.shake(15); K2.hit(.06); }, 'The Hammer', 'the hammer falls on their flank', '🔨'); } },
  head: { name: 'Strike the Head', say: 'every blade goes for their command', go: K => { const ab = K.capture('Strike the Head', 2); if (K.duel(1.2)) K.strike(.15); K.m.head = ab && ab.name; } },
  walls: { name: 'Siege Lines', say: 'mines are dug under the walls', go: K => { K.guard(.1, 3); K.later(3, K2 => K2.hit(.08), 'The Mines', 'the mines go up under the walls', '💥'); } },
  reserve: { name: 'The Reserve', say: 'a reserve is held back, ready to go where it is needed', go: K => { K.m.res = true; } },
};
defSig('alexios', {
  name: 'Strategikon', icon: '🗺', tag: 'Battle Plan', tags: ['adaptive', 'opening', 'capture', 'delay', 'summon'],
  short: 'Alexios selects one of five battle plans based on the enemy\'s composition and moves: counter archers, counter a horde, disrupt timed boons, breach a city or deploy reserves.',
  openName: 'The Plan', openText: 'the strategos studies the field',
  open(K) { if (!K.m.plan) dkPlan(K, dkChoose(K)); return 1; },
  tiers: {
    1: 'Open with a plan for the enemy: archers, a horde, timed boons, a city, or a reserve that lands where the first heavy round falls.',
    3: 'If heavily outnumbered at the start, reduce the enemy\'s damage in the first round.',
    5: 'If his host has lost more troops by round 4, switch to the reserve plan.',
    6: 'Once, when his host would rout, summon the final reserve and prevent the rout.',
  },
  start(K) { if (K.at(3) && K.foeN > K.n * 1.5) K.m.wait = true; },
  round(K) {
    if (K.m.wait && K.r === 0) { K.m.wait = false; K.guard(.2, 1); K.log('🗺', 'He Chooses Carefully', 'he gives ground in the first round: the first blows fall short'); }
    if (K.m.arr > 0) { K.m.arr--; K.hit(.03, { line: 'archer' }); }
    if (K.at(5) && K.r === 4 && !K.m.b && K.m.plan !== 'reserve' && K.frac < K.foeFrac) { K.m.b = true; dkPlan(K, 'reserve', 'Plan B'); }
  },
  losses(K) {
    if (!K.m.res || K.lost < .05) return; K.m.res = false; let best = null, bd = -1;
    for (const l of LINES) { const d = dkLine(K.mine, l); if (d > bd) { bd = d; best = l; } }
    K.act('The Reserve Goes In', K2 => K2.summon(.07, 3, 'The Reserve', { line: best }), n => `${fmt(n || 0)} of the reserve arrive exactly where the blow fell`);
  },
  rout(K) { if (!K.at(6) || K.m.last) return false; K.m.last = true; return !!K.act('The Last Reserve', K2 => { K2.summon(.08, 3, 'The Last Reserve'); K2.cheer(Math.max(0, 35 - K2.morale)); return 1; }, 'the last reserve arrives and the line holds', { unstoppable: true }); },
  sum: K => K.m.plan ? `Fought to plan: ${DK_PLANS[K.m.plan].name}${K.m.b ? ', then Plan B' : ''}` : 'No plan',
});
function dkChoose(K) {
  if (K.foeS.isCity) return 'walls';
  if (K.foeShare('archer') >= .45) return 'arrows';
  if (K.foeN >= K.n * 1.3) return 'anvil';
  if ((K.foeS.abil || []).some(a => a.trig && a.trig.at != null && (a.fx === 'rally' || a.fx === 'guard'))) return 'head';
  return 'reserve';
}
function dkPlan(K, k, label) { K.m.plan = k; const P = DK_PLANS[k]; K.act(label || P.name, K2 => { P.go(K2); return 1; }, P.say); }

const DK_SUN = r => r < 2 ? 'dawn' : r < 5 ? 'noon' : r === 5 ? 'sunset' : 'night';
defSig('roshanak', {
  name: 'The Sun Throne', icon: '☀', tag: 'Day and Night', tags: ['marks', 'phases', 'cleanse', 'steal', 'partner'],
  short: 'Roshanak\'s battle cycle marks the enemy and clears allied hexes at dawn, spends marks on stronger attacks at noon, then releases a strike at sunset.',
  openName: 'First Light', openText: 'the sun throne rises over her host',
  open(K) { K.cleanse(9); return 1; },
  tiers: {
    1: 'Dawn (1-2): mark enemy moves and clear allied hexes. Noon (3-5): strengthen strikes and spend marks. Sunset (6): a heavy strike and enemy delays.',
    3: 'Allied moves at dawn also mark the enemy.',
    5: 'Each allied strike at noon strengthens the sunset strike.',
    6: 'Every 2 rounds after sunset, mark the enemy and smother their next move.',
  },
  move(K, e) {
    const ph = DK_SUN(K.r);
    if (ph === 'dawn' && (e.ally === false || (K.at(3) && e.ally && !(e.sig && e.by === K.id)))) K.mark(e.ally === false ? 2 : 1);
  },
  strike(K, e) { if (K.at(5) && e.ally && DK_SUN(K.r) === 'noon') K.m.spots = (K.m.spots || 0) + 1; },
  round(K) {
    const ph = DK_SUN(K.r);
    if (ph === 'dawn') { K.cleanse(9); return; }
    if (ph === 'noon') { const n = K.spendMarks(8); K.expose(.12, 1); K.strike(.08);
      K.act(K.r === 2 ? 'Shadowless Noon' : 'Noon', K2 => { const k = n ? K2.hit(.015 * n) : 0; K2.m.noon = (K2.m.noon || 0) + n; return k; }, k => k ? `no shade anywhere: ${fmt(k)} fall` : 'no shade anywhere', { quiet: K.r > 2 }); return; }
    if (ph === 'sunset') { K.act('Sunset in Their Eyes', K2 => { K2.strike(.25 + .02 * Math.min(16, K2.m.noon || 0) + .02 * Math.min(12, K2.m.spots || 0)); return K2.delayFoe(1); }, x => `the setting sun blinds them: her host strikes hard, and ${x ? dkPl(x, 'enemy plan') + ' wait a round' : 'they falter'}`); return; }
    if (K.at(6) && (K.r - 6) % 2 === 0) K.act('Brightstar', K2 => { K2.silence(1); K2.mark(2); if (!K2.formName) K2.form('Brightstar', 'she shines on through the night'); return 1; }, 'a star burns over her host: nothing moves unseen', { quiet: K.r > 6 });
  },
  sum: K => `Spent ${K.m.noon || 0} marks at noon`,
});
}

defSig('anastasia', {
  name: 'Born in the Purple', icon: '♛', tag: 'Coronation', tags: ['opening', 'below-half', 'refire'],
  short: 'Begins as Empress in Waiting. The first time her host falls below half, she is crowned and every opening move on her side fires again.',
  tiers: {
    1: 'Below half strength, she is crowned: every allied opening move, partner\'s included, fires again.',
    3: 'The coronation reflects all allied hexes onto the enemy.',
    5: 'Each repeated opening move raises allied morale and lowers enemy morale.',
    6: 'If outnumbered at the start, crown her immediately.',
  },
  start(K) { if (K.at(6) && K.foeN > K.n) K.m.early = true; },
  round(K) {
    if (K.m.crowned) return;
    if (!(K.m.early && K.r === 1) && K.frac >= .5) return;
    K.m.crowned = true;
    K.act('Coronation', K2 => {
      K2.form('Empress', `${K2.by} is crowned Empress`);
      const n = K2.refireOpeners(), back = K2.at(3) ? K2.reflectHexes() : 0, acc = K2.at(5) && n > 0; if (acc) { K2.cheer(Math.min(24, 8 * n)); K2.shake(Math.min(18, 6 * n)); }
      return { n, back, acc };
    }, x => `every opening move fires again (${x ? x.n : 0})${x && x.back ? `, ${x.back} hex${x.back > 1 ? 'es' : ''} thrown back` : ''}${x && x.acc ? ', and the host acclaims her' : ''}`);
  },
  sum: K => K.formName ? 'Crowned Empress' : 'Never crowned',
});
