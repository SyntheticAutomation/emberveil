/* Sylvan Concord signatures (see sigcore.js for the vocabulary) */
(() => {
const tot = o => { let s = 0; for (const k in o) s += o[k] || 0; return s; };
const liveB = (K, b) => b.from <= K.r && b.until > K.r;
const ownBoons = K => K.B.buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && liveB(K, b));
const ownHexes = K => K.B.buf.filter(b => b.hex && liveB(K, b)).length;
const foeGuard = K => K.O.buf.filter(b => !b.hex && b.k === 'guard' && liveB(K, b)).reduce((s, b) => s + b.v, 0);
const foeBoon = K => K.O.buf.some(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && liveB(K, b));
const foeExposed = K => K.O.buf.some(b => b.k === 'expose' && liveB(K, b));
const mine = K => K.B.later.filter(x => x.K === K);
const foeBestAb = K => (K.foeS.abil || []).slice().sort((x, y) => (y.p * (y.pw || 1)) - (x.p * (x.pw || 1)))[0] || null;
const lineCount = (o, line) => TT.reduce((s, t) => s + (TROOPS[t].line === line ? o[t] || 0 : 0), 0);
const LNAME = { spear: 'spears', archer: 'archers', rider: 'riders', siege: 'engines' };
const nfmt = n => typeof fmt === 'function' ? fmt(Math.round(n)) : String(Math.round(n));
// raise roughly n of the fallen (raise() takes a share of the gone, power-scaled)
const raiseN = (K, n) => { const gone = TT.reduce((s, t) => s + Math.max(0, (K.B.t0[t] || 0) - (K.mine[t] || 0)), 0); if (gone <= 0 || n <= 0) return 0; return K.raise(Math.min(.6, n / gone) / Math.max(.3, K.pw)); };
// remember the partner's last signature act, for kits that replay it
const notePartner = (K, e) => { if (e.ally && e.sig && !e.echo && K.partner && e.by === K.partner.id) K.m.pAct = K.B.lastAct; };
// deferred losses landing on one's own host (bedwyr)
const wound = (K, bundle, f) => { let n = 0; for (const t in bundle) { const x = Math.min(K.B.me[t] || 0, bundle[t] * f); K.B.me[t] -= x; n += x; } K.B.fallen += n; K.O.slain += n; return n; };

/* ---------------- Commons ---------------- */
defSig('rhian', {
  name: 'Behind the Hedgerow', icon: '🌿', tag: 'Shelter', tags: ['archers', 'opening', 'trap'],
  short: 'Rhian raises a hedge that absorbs losses aimed at her archers. Remaining losses are redirected to her spears until the hedge breaks.',
  tiers: {
    1: 'At the opening, a hedge absorbs losses aimed at her archers until it has taken {.10} of her host. What it cannot hold falls on her spears.',
    3: 'A round after the hedge breaks, its snares strike and weaken the enemy.',
    5: 'The hedge grows back once, three rounds after it is torn.',
    6: 'Mark the enemy each round the hedge absorbs losses.',
  },
  openName: 'Laying the Hedge', openText: 'a hedge rises before the bows',
  open(K) { K.m.cap = K.B.start * .10 * K.pw; K.m.hedge = K.m.cap; K.m.torn = false; K.gauge('Hedge', 100, 100); },
  hit(K, e) {
    if (!(K.m.hedge > 0)) return; const inc = K.incoming(e); let took = 0, spill = 0;
    for (const t of TT) { if (TROOPS[t].line !== 'archer' || !inc[t]) continue; const x = inc[t] * .8, a = Math.min(K.m.hedge - took, x * .7); took += a; spill += x - a; inc[t] -= x; }
    if (spill > 0) { const sp = TT.filter(t => TROOPS[t].line === 'spear' && (K.mine[t] || 0) > 0), s = sp.reduce((q, t) => q + K.mine[t], 0);
      const to = s > 0 ? sp : TT.filter(t => TROOPS[t].line === 'archer' && (K.mine[t] || 0) > 0), ts = to.reduce((q, t) => q + K.mine[t], 0) || 1;
      for (const t of to) inc[t] = (inc[t] || 0) + spill * K.mine[t] / ts; }
    K.m.hedge -= took; K.m.took = took; K.gauge('Hedge', 100 * Math.max(0, K.m.hedge) / Math.max(1, K.m.cap), 100);
  },
  losses(K) {
    if (K.m.took > 0 && K.at(6)) K.mark(1); K.m.took = 0;
    if (K.m.cap && K.m.hedge <= 1 && !K.m.torn) {
      K.m.torn = true;
      K.act('The Hedge Is Torn', K2 => { if (K2.at(3)) K2.later(1, K3 => { K3.hit(.04); K3.weaken(.15, 2); }, 'Hedge Snares', 'the snares in the torn hedge spring', '🪤');
        if (K2.at(5) && K2.once('regrow')) K2.later(3, K3 => { K3.m.hedge = K3.m.cap * .6; K3.m.torn = false; }, 'Regrowth', 'the hedge grows back', '🌿'); }, 'the bows stand in the open');
    }
  },
  sum: K => K.m.torn ? 'The hedge was torn' : 'The hedge held',
});

defSig('cian', {
  name: 'Wager of Spears', icon: '⚡', tag: 'Wager', tags: ['wager', 'capture', 'risk'],
  short: 'In round 2, Cian wagers his side\'s strongest move against the enemy\'s. The side that kills more that round captures the loser\'s move for 3 rounds and fires it.',
  tiers: {
    1: 'Round 2: increase allied attack. Winning captures their best move for 3 rounds and fires it once for him. Losing gives his best move to them.',
    3: 'Retry a lost wager next round with double the capture duration.',
    5: 'Direct losses his side deals during a wager round count toward the race.',
    6: 'A won wager keeps their move captive for the rest of the battle.',
  },
  round(K) {
    if (K.r === 1 && K.m.wr == null) { K.m.wr = 1; K.m.len = 3; }
    if (K.r !== K.m.wr) return; K.m.dh = 0;
    K.act(K.m.len > 3 ? 'Double or Nothing' : 'Wager of Spears', K2 => K2.strike(.3), 'the best moves of both hosts are staked on this round', { icon: '⚔' });
  },
  strike(K, e) { if (K.at(5) && e.ally && K.r === K.m.wr && e.n) K.m.dh = (K.m.dh || 0) + e.n; },
  losses(K) {
    if (K.r !== K.m.wr) return; const len = K.m.len, mineK = (K.O.lostR || 0) + (K.at(5) ? K.m.dh || 0 : 0), theirs = K.B.lostR || 0; K.m.wr = -1;
    if (mineK > theirs) {
      K.m.won = (K.m.won || 0) + 1;
      K.act('Wager Won', K2 => { const ab = K2.capture('Wager of Spears', K2.at(6) ? 60 : len, null, 'the wager is paid'); if (ab) K2.copyAbility(ab); else K2.weaken(.15, len); return ab ? ab.name : null; },
        x => x ? `${x} is his: captured, and it fires for his side` : 'they had nothing to stake: their arms falter', { icon: '⚡' });
      return;
    }
    K.m.lost = (K.m.lost || 0) + 1;
    K.act('Wager Lost', K2 => {
      const own = (K2.S.abil || []).filter(ab => ab.fx !== 'passive' && !K2.B.captured.has(ab)).sort((x, y) => (y.p * (y.pw || 1)) - (x.p * (x.pw || 1)))[0];
      if (!own) { K2.cheer(-10); return null; }
      K2.B.captured.set(own, { until: K2.r + len, K: K2, label: 'Wager Lost', freeText: 'his spear comes home' }); (K2.O.refire = K2.O.refire || []).push(own); return own.name;
    }, x => x ? `${x} goes over to them` : 'he has nothing to pay with but his nerve', { icon: '⚔' });
    if (K.at(3) && K.m.lost === 1) { K.m.wr = K.r + 1; K.m.len = 6; }
  },
  sum: K => `${K.m.won || 0} wager${K.m.won === 1 ? '' : 's'} won, ${K.m.lost || 0} lost`,
});

defSig('bedwyr', {
  name: 'The Winding Hedge', icon: '🌳', tag: 'Deferral', tags: ['delay', 'self-debt', 'anti-haste'],
  short: 'The hedge delays about a third of incoming losses by two rounds. Losses still pending when the battle ends are avoided.',
  tiers: {
    1: 'About a third of each round\'s losses are held back by the hedge and land two rounds later. Losses still pending when the battle ends never land.',
    3: 'When delayed losses arrive, weaken the enemy that round.',
    5: 'Cancel delayed losses that arrive while the enemy is below 40% strength.',
    6: 'Each arrival of delayed losses delays enemy pending effects by a round.',
  },
  hit(K, e) {
    if (K.r === 0 && !K.m.laid) { K.m.laid = true; K.act('The Hedge Is Laid', () => 0, 'the enemy must go round', { quiet: true }); }
    const inc = K.incoming(e), share = Math.min(.45, .33 * Math.max(.6, K.pw)), b = {}; let n = 0;
    for (const t in inc) { if (!inc[t]) continue; b[t] = inc[t] * share; inc[t] -= b[t]; n += b[t]; }
    if (n < 1) return;
    K.later(2, (K2, x) => {
      if (K2.at(5) && K2.foeFrac < .4) { K2.log('🌳', 'Lost in the Hedge', `${nfmt(n)} never find the way round`); return; }
      const got = wound(K2, b, x.amp); K2.cheer(-got / Math.max(1, K2.B.start) * 110);
      if (K2.at(3)) K2.weaken(.1, 1); if (K2.at(6)) K2.delayFoe(1);
    }, 'They Come Round', `${nfmt(n)} who went round the hedge arrive`, '🐄');
  },
  sum: K => { const p = mine(K).length; return p ? `${p} wave${p > 1 ? 's' : ''} still going round` : 'Every wave came round'; },
});

defSig('morwen', {
  name: 'The Mushroom Ring', icon: '🍄', tag: 'Bargain', tags: ['sacrifice', 'turncoats', 'otherworld'],
  short: 'Every third round, Morwen sacrifices troops to the mushroom ring. Four times as many enemies join her temporarily in return.',
  tiers: {
    1: 'Rounds 3, 6, 9...: a few of hers go to the ring; four times as many enemies are led astray and fight for her for 2 rounds before going home.',
    3: 'Recruited enemy troops permanently desert when their service ends.',
    5: 'Every allied sacrifice also triggers the ring\'s recruitment.',
    6: 'Sacrifice allied turncoats before her own troops.',
  },
  pay(K, n, why) {
    if (!(n > 0)) return; K.act('Led Astray', K2 => K2.turn(Math.min(.3, n * 4 / Math.max(1, K2.foeN)), 2, 'Led Astray', { raw: true, desert: K2.at(3) }), t => `${why}; ${nfmt(t)} of theirs follow the fair folk`, { icon: '🍄' });
  },
  round(K) {
    if (K.r % 3 !== 2 || K.frac < .25) return; let n = 0, strays = false;
    if (K.at(6)) { const want = K.n * .02; for (const p of K.B.pools) { if (!p.home || p.gone || n >= want) continue; const x = Math.min(p.n, want - n, K.B.me[p.k] || 0); if (x <= 0) continue; K.B.me[p.k] -= x; p.n -= x; n += x; } if (n > 0) { strays = true; K.O.fallen += n; K.B.slain += n; } }
    if (!n) { K.m.self = true; n = K.sacrifice(.02); K.m.self = false; }
    K.m.rings = (K.m.rings || 0) + 1; this.pay(K, n, `${nfmt(n)} ${strays ? 'strays are' : 'of hers are'} given to the ring`);
  },
  sacrifice(K, e) { if (K.at(5) && e.ally && !K.m.self && e.by !== K.id && e.n > 0) this.pay(K, e.n, 'the ring takes the offering'); },
  sum: K => `${K.m.rings || 0} ring${K.m.rings === 1 ? '' : 's'} walked, ${nfmt(K.stats.turned)} led astray`,
});

defSig('tegid', {
  name: 'The Otter\'s Trail', icon: '🦦', tag: 'Seeker', tags: ['focus', 'lines', 'marks'],
  short: 'Tegid identifies the enemy line that lost the smallest share each round. Allied troops inflict additional losses on that line the following round.',
  tiers: {
    1: 'Each round the enemy line that lost the smallest share is found; next round her side\'s kills on that line are a third larger.',
    3: 'Each identified line marks the enemy.',
    5: 'Also identify the second-least damaged line, applying a smaller bonus.',
    6: 'A line identified three consecutive rounds suffers a direct strike.',
  },
  hit(K, e) {
    const out = K.outgoing(e), f = K.m.found || [];
    f.forEach((l, i) => { const bonus = i === 0 ? 1.33 : 1.15; let room = lineCount(K.theirs, l); for (const t of TT) if (TROOPS[t].line === l && out[t]) { const x = Math.min(out[t] * bonus, K.theirs[t] || 0); out[t] = x; room -= x; } });
    const rate = []; for (const l of LINES) { const n = lineCount(K.theirs, l); if (n < 1) continue; const k = TT.reduce((s, t) => s + (TROOPS[t].line === l ? out[t] || 0 : 0), 0); rate.push([l, k / n]); }
    rate.sort((x, y) => x[1] - y[1]); K.m.nextF = rate.slice(0, K.at(5) ? 2 : 1).map(x => x[0]);
  },
  losses(K) {
    const nf = K.m.nextF || [], first = nf[0]; K.m.found = nf; if (!first) return;
    if (first === K.m.last) K.m.run = (K.m.run || 0) + 1; else K.m.run = 1;
    if (first !== K.m.last) K.act('Found', K2 => { if (K2.at(3)) K2.mark(1); }, `the otter finds their ${LNAME[first]}, hardly scratched`, { quiet: true });
    if (K.at(6) && K.m.run === 3) K.act('Flooded Out', K2 => K2.hit(.04, { line: first }), n => `${nfmt(n)} of their ${LNAME[first]} washed off the bank`);
    K.m.last = first;
  },
  sum: K => `${K.fired} finds`,
});

defSig('eithne', {
  name: 'Brambles Answer', icon: '🥀', tag: 'Echo-hex', tags: ['hexes', 'partner', 'amplify'],
  short: 'Eithne weakens the enemy every other round. Allied hexes also trigger longer hexes of the same kind.',
  tiers: {
    1: 'Every other round, weaken the enemy. An allied hex applies another, longer hex of the same kind, once per round.',
    3: 'Each bramble also marks the enemy.',
    5: 'With 3 or more enemy hexes active, the brambles inflict losses.',
    6: 'Reflect incoming allied hexes onto the enemy.',
  },
  round(K) {
    if (K.r % 2 === 1) K.act('Bramble Curse', K2 => K2.weaken(.12, 2), 'she mutters; the brambles listen');
    if (K.at(6) && ownHexes(K) > 0 && K.r % 2 === 0) K.act('Caught in Brambles', K2 => K2.reflectHexes(), n => `${n} curse${n === 1 ? '' : 's'} thrown back`);
  },
  hex(K, e) { if (e.ally && e.by !== K.id && e.kind !== 'morale') this.bramble(K, e.kind); },
  move(K, e) { if (e.ally && !e.sig && e.fx === 'weaken') this.bramble(K, 'weak'); },
  bramble(K, kind) {
    if (K.m.br === K.r) return; K.m.br = K.r;
    K.act('Brambles Answer', K2 => { if (kind === 'expose') K2.expose(.06, 3); else K2.weaken(.06, 3); if (K2.at(3)) K2.mark(1);
      if (K2.at(5) && K2.hexes() >= 3) K2.hit(.02); return K2.hexes(); }, n => `the brambles add their own (${n} hexes on the enemy)`, { quiet: true });
  },
  sum: K => `${K.stats.hexed} hexes laid`,
});

defSig('cadoc', {
  name: 'The Dead Stay Down', icon: '⚱', tag: 'Warden', tags: ['anti-raise', 'anti-summon', 'morale'],
  short: 'Cadoc strikes down enemy summons and raised troops and wins back turncoats. Once the enemy has lost 15% of its host, every round and every move costs them morale.',
  tiers: {
    1: 'Enemy summons and raised troops are struck down; turncoats are won back. After 15% enemy losses, each round and each enemy move lowers their morale.',
    3: 'Each enemy healing move is countered with losses.',
    5: 'Each countered arrival lowers enemy morale.',
    6: 'Each countered arrival increases allied attack next round.',
  },
  down(K, n, what) {
    if (!(n > 0)) return; K.act('The Dead Stay Down', K2 => { const k = K2.hit(Math.min(.3, n * .8 / Math.max(1, K2.foeN)), { raw: true }); if (K2.at(5)) K2.shake(10); if (K2.at(6)) K2.rally(.15, 2); return k; }, k => `${nfmt(k)} ${what} are laid back in the barrow`);
  },
  summon(K, e) { if (!e.ally) this.down(K, e.n, 'summoned'); },
  raise(K, e) { if (!e.ally) this.down(K, e.n, 'risen'); },
  turn(K, e) { if (!e.ally && e.n > 0) K.act('The Living Stay Out', K2 => K2.turn(Math.min(.3, e.n / Math.max(1, K2.foeN)), 3, 'The Living Stay Out', { raw: true }), n => `${nfmt(n)} won back`); },
  move(K, e) {
    if (e.ally || e.echo) return;
    if (K.at(3) && e.fx === 'mend') this.down(K, K.foeN * .05, 'healed');
    if (K.m.fear && K.m.fr !== K.r) { K.m.fr = K.r; K.shake(5); }
  },
  losses(K) { if (K.m.fear) K.shake(1.5); if (!K.m.fear && K.slain / Math.max(1, K.B.themStart) >= .15) { K.m.fear = true; K.act('Barrow-fear', K2 => K2.shake(8), 'their dead will not rest easy: every move now costs them'); } },
  sum: K => K.m.fear ? 'The barrows weighed on them' : 'The barrows stayed quiet',
});

/* ---------------- Uncommons ---------------- */
defSig('caerwyn', {
  name: 'Sown in Spring', icon: '🌱', tag: 'Harvest', tags: ['fallen', 'delay', 'hexes'],
  short: 'Caerwyn saves a share of her fallen each round. The harvest raises them on round 6, and allied delayed-effect bonuses can hasten or strengthen it.',
  tiers: {
    1: 'Part of every round\'s losses is sown; the harvest on round 6 raises them. Hastening and amplifying her side\'s delays speeds and swells the crop.',
    3: 'Each enemy hex active at harvest increases the number raised.',
    5: 'After the harvest, another crop matures five rounds later.',
    6: 'Departing allied temporary troops also contribute to the harvest.',
  },
  start(K) { K.m.sown = 0; this.plant(K, 5); },
  plant(K, n) { K.m.crop = K.later(n, (K2, x) => this.reap(K2, x.amp), 'Ripening', 'the crop stands ready', '🌾'); },
  reap(K, amp) {
    K.m.crop = null; const hx = K.at(3) ? K.hexes() : 0, want = K.m.sown * (1 + .15 * hx) * (amp || 1); K.m.sown = 0; K.m.reaped = (K.m.reaped || 0) + 1;
    K.act('The Harvest', K2 => raiseN(K2, want), n => `${nfmt(n)} rise from the furrows${hx ? ` (${hx} hexes ripened it)` : ''}`, { icon: '🌾' });
    if (K.at(5) && K.m.reaped === 1) this.plant(K, 5);
  },
  losses(K) { if (K.m.crop) { K.m.sown += (K.B.lostR || 0) * .4; K.gauge('Sown', K.m.sown, null); } },
  round(K) { if (!K.at(6) || !K.m.crop) return; for (const p of K.B.pools) if (!p.home && !p.gone && !p.sown && p.until <= K.r + 1) { p.sown = 1; K.m.sown += p.n * .4; } },
  sum: K => K.m.reaped ? `Reaped ${K.m.reaped} harvest${K.m.reaped > 1 ? 's' : ''}` : 'The crop was never reaped',
});

defSig('aoife', {
  name: 'The Tithe Barn', icon: '🌾', tag: 'Tally', tags: ['strikes', 'sacrifice', 'lines'],
  short: 'Aoife counts allied strikes and won rounds. Every third tally strikes the enemy\'s largest line. During quiet stretches, she sacrifices troops for additional tallies.',
  tiers: {
    1: 'Gain a tally per allied strike, excluding her own, and each won round. Every 3 tallies strike the enemy\'s largest line.',
    3: 'After two rounds without a tally, sacrifice some troops to gain two tallies.',
    5: 'Each tithe lowers enemy morale.',
    6: 'The ninth tally strikes all enemy lines.',
  },
  tally(K, n) {
    K.m.t = (K.m.t || 0) + n; K.m.tot = (K.m.tot || 0) + n; K.m.dry = 0; K.gauge('Tally', K.m.t, 3);
    while (K.m.t >= 3) { K.m.t -= 3; const l = LINES.slice().sort((a, b) => lineCount(K.theirs, b) - lineCount(K.theirs, a))[0];
      K.act('The Tithe', K2 => { if (K2.at(5)) K2.shake(6); return K2.hit(.045, { line: l }); }, n2 => `the barn takes its tenth from their ${LNAME[l]}: ${nfmt(n2)} fall`, { icon: '🌾', quiet: true }); }
    if (K.at(6) && K.m.tot >= 9 && K.once('full')) K.act('Harvest Home', K2 => { let s = 0; for (const l of LINES) if (lineCount(K2.theirs, l) > 1) s += K2.hit(.03, { line: l }); return s; }, n2 => `the barn is full: ${nfmt(n2)} fall across every line`, { icon: '🌾' });
  },
  strike(K, e) { if (e.ally && e.by !== K.id && K.m.sr !== K.r + ':' + e.by) { K.m.sr = K.r + ':' + e.by; this.tally(K, 1); } },
  losses(K) {
    if ((K.O.lostR || 0) > (K.B.lostR || 0)) this.tally(K, 1); else K.m.dry = (K.m.dry || 0) + 1;
    if (K.at(3) && K.m.dry >= 2 && K.frac > .3) { K.m.dry = 0; K.act('Lean Year', K2 => K2.sacrifice(.02), n => `${nfmt(n)} give themselves to the barn`, { icon: '🩸', quiet: true }); this.tally(K, 2); }
  },
  sum: K => `${K.m.tot || 0} tallies`,
});

defSig('bryn', {
  name: 'Storm Over the Proud', icon: '⛈', tag: 'Storm', tags: ['morale', 'risk', 'delay'],
  short: 'Every fourth round, Bryn\'s storm strikes the host with higher morale. The preceding round, she lowers her own morale below the enemy\'s if necessary.',
  tiers: {
    1: 'In rounds 4, 8, 12, strike and shake the host with higher morale. The preceding round, lower her morale below theirs if necessary.',
    3: 'Each round her morale sits below theirs, the coming storm grows.',
    5: 'Restore the morale she gave up after the storm.',
    6: 'If the storm targets her host, redirect it onto the enemy at half strength.',
  },
  start(K) { K.m.next = 3; K.m.amp = 1; },
  round(K) {
    if (K.r === K.m.next - 1 && K.morale >= K.foeMorale) {
      const d = K.morale - K.foeMorale + 6; K.m.gave = d;
      K.act('Ride Ahead', K2 => K2.cheer(-d), 'she gives ground so the storm will pass her by', { icon: '🏇', quiet: true });
    }
    if (K.at(3) && K.morale < K.foeMorale) K.m.amp = Math.min(2, K.m.amp + .25);
    K.gauge('Storm', K.m.next - K.r, 4);
    if (K.r !== K.m.next) return;
    const onThem = K.foeMorale >= K.morale, amp = K.m.amp; K.m.next += 4; K.m.amp = 1; K.m.broke = (K.m.broke || 0) + 1;
    K.act('The Storm Breaks', K2 => {
      if (onThem || K2.at(6)) { const f = onThem ? 1 : .5; K2.shake(10 * f); return { on: 'them', n: K2.hit(.06 * amp * f) }; }
      const b = {}; for (const t of TT) if (K2.mine[t] > 0) b[t] = K2.mine[t] * .04; const n = wound(K2, b, 1); K2.cheer(-6); return { on: 'her', n };
    }, x => x && x.on === 'them' ? `it breaks on the proud: ${nfmt(x.n)} of theirs fall` : `it finds her own host: ${nfmt(x ? x.n : 0)} lost`, { icon: '⛈' });
    if (K.at(5) && K.m.gave) { K.cheer(K.m.gave); K.m.gave = 0; }
    if (onThem) K.m.hits = (K.m.hits || 0) + 1;
  },
  sum: K => `${K.m.hits || 0} of ${K.m.broke || 0} storms broke on them`,
});

defSig('gwenllian', {
  name: 'Days in the Ferns', icon: '🌿', tag: 'Ambush', tags: ['patience', 'answer', 'marks'],
  short: 'Gwenllian hides her archers until the round after an enemy move or until round 6. Her ambush grows stronger with each round spent hidden.',
  tiers: {
    1: 'While hidden, her archers take fewer losses. After an enemy move (or by round 6) she ambushes, stronger for each round hidden.',
    3: 'The ambush places one mark per round spent hidden.',
    5: 'Once after an ambush, hide again until the next enemy move.',
    6: 'Each enemy move observed while hidden marks the enemy.',
  },
  start(K) { K.m.hid = true; K.m.wait = 0; },
  move(K, e) { if (!e.ally && !e.echo && K.m.hid) { K.m.commit = true; if (K.at(6)) K.mark(1); } },
  hit(K, e) { if (!K.m.hid) return; const inc = K.incoming(e); for (const t of TT) if (TROOPS[t].line === 'archer' && inc[t]) inc[t] *= .7; },
  round(K) {
    if (!K.m.hid) return; K.m.wait++; K.gauge('Waiting', K.m.wait, null);
    if (!(K.m.wait >= 2 && (K.m.commit || K.r >= 5))) return;
    const w = K.m.wait; K.m.hid = false; K.m.amb = (K.m.amb || 0) + 1;
    K.act('Out of the Ferns', K2 => { const n = K2.hit(Math.min(.09, .015 + .011 * w)); K2.shake(4 + w); if (K2.at(3)) K2.mark(w); return n; }, n => `after ${w} rounds hidden: ${nfmt(n)} fall`, { icon: '🏹' });
    if (K.at(5) && K.m.amb === 1) { K.m.hid = true; K.m.wait = 0; K.m.commit = false; }
  },
  sum: K => `${K.m.amb || 0} ambush${K.m.amb === 1 ? '' : 'es'}`,
});

defSig('iolo', {
  name: 'Song of Eleven Battles', icon: '🎶', tag: 'Verses', tags: ['moves', 'morale', 'satire'],
  short: 'Every round and allied move adds a verse. Refrains raise allied morale or weaken enemy morale, depending on which host has higher morale.',
  tiers: {
    1: 'Gain a verse per round and allied move. At 4 and 8, cheer if behind in morale or use satire if ahead. At 11, prevent one allied rout.',
    3: 'Satire captures the enemy\'s strongest move for 2 rounds.',
    5: 'Enemy moves also add verses.',
    6: 'After the eleventh verse, trigger a refrain every three verses.',
  },
  verse(K) {
    K.m.v = (K.m.v || 0) + 1; const v = K.m.v; K.gauge('Verses', v, 11);
    if (v === 4 || v === 8 || (K.at(6) && v > 11 && (v - 11) % 3 === 0)) this.refrain(K);
    if (v === 11) K.act('The Eleventh Battle', K2 => { K2.noRout(1); K2.cheer(12); K2.shake(12); }, 'the song of the long fight: his host will not break', { icon: '🎶' });
  },
  refrain(K) {
    const sat = K.morale >= K.foeMorale;
    K.act(sat ? 'Satire' : 'Refrain', K2 => { if (sat) { K2.shake(12); if (K2.at(3)) K2.capture('Satire', 2, null, 'the laughter dies down'); } else K2.cheer(15); }, sat ? 'a mocking verse runs through their ranks' : 'the host takes up the chorus', { icon: sat ? '🃏' : '🎶' });
  },
  round(K) { if (K.r > 0) this.verse(K); },
  move(K, e) { if (e.sig && e.by === K.id) return; if (e.ally || (K.at(5) && !e.echo)) this.verse(K); },
  sum: K => `${K.m.v || 0} verses sung`,
});

defSig('niall', {
  name: 'Over Their Shields', icon: '🦌', tag: 'Shieldbreaker', tags: ['anti-guard', 'opening', 'taboo'],
  short: 'After enemy guard moves, Niall strikes and bypasses their guard the following round. The stag requires the field to be free of allied temporary troops.',
  tiers: {
    1: 'Open with a leap. Each enemy guard move triggers another leap, cancelling guard for a round and striking. Allied temporary troops prevent leaps.',
    3: 'Leap automatically every third round.',
    5: 'Each leap spends enemy marks to inflict extra losses.',
    6: 'While his side has zero temporary troops, allied hexes are removed.',
  },
  openName: 'Stag Leap', openText: 'the white stag clears the front rank',
  open(K) { K.strike(.25); K.expose(foeGuard(K) / Math.max(.3, K.pw) + .06, 1); },
  move(K, e) { if (!e.ally && e.fx === 'guard') K.m.leap = true; },
  round(K) {
    if (K.at(6) && K.temp < 1) K.cleanse(9);
    if (!(K.m.leap || (K.at(3) && K.r % 3 === 2))) return; K.m.leap = false;
    if (K.temp >= 1) { if (K.m.shy !== K.r) { K.m.shy = K.r; K.log('🦌', 'The Stag Shies', 'too many strangers near: it will not leap'); } return; }
    K.act('Over Their Shields', K2 => { const g = foeGuard(K2); K2.expose(g / Math.max(.3, K2.pw) + .06, 1); K2.strike(.2); if (K2.at(5)) { const m = K2.spendMarks(6); if (m) K2.hit(.01 * m); } return g; },
      g => g > 0 ? `their raised shields (${Math.round(g * 100)}%) count for nothing` : 'the stag leaps their line', { icon: '🦌' });
  },
  sum: K => `${K.fired} leap${K.fired === 1 ? '' : 's'}`,
});

defSig('ffion', {
  name: 'Kick the Hive', icon: '🐝', tag: 'Swarm', tags: ['reactive', 'expose', 'heal'],
  short: 'Ffion\'s hive grows each round. Heavy allied losses release a damaging swarm; a full hive raises fallen troops.',
  tiers: {
    1: 'Gain 1 hive per round. Losing {.06}+ in a round strikes and exposes the enemy, scaled by hive size. At 6, raise fallen troops.',
    3: 'Each released swarm marks the enemy.',
    5: 'Honey also clears allied hexes and raises morale.',
    6: 'Each released swarm remains on the field for three rounds.',
  },
  round(K) {
    K.m.h = Math.min(6, (K.m.h || 0) + 1); K.gauge('Hive', K.m.h, 6);
    if (K.m.h >= 6) K.act('Honey Flows', K2 => { K2.m.h = 2; if (K2.at(5)) { K2.cleanse(9); K2.cheer(10); } return K2.raise(.06); }, n => `${nfmt(n)} salved and back in the line`, { icon: '🍯' });
  },
  losses(K) {
    if (K.lost < .06 * Math.max(.6, K.pw) || (K.m.h || 0) < 2) return; const h = K.m.h;
    K.act('The Hive Is Kicked', K2 => { K2.m.h = 0; K2.expose(.04 * h, 2); if (K2.at(3)) K2.mark(Math.ceil(h / 2)); if (K2.at(6)) K2.summon(.05, 3, 'The Swarm', { line: 'archer' }); return K2.hit(.008 * h); },
      n => `${h} hive-loads of bees: ${nfmt(n)} stung down`, { icon: '🐝' });
  },
  sum: K => `${K.fired} hive moments`,
});

defSig('dyfrig', {
  name: 'Timber!', icon: '🪓', tag: 'Felling', tags: ['delay', 'line', 'anti-city'],
  short: 'Each tree takes three rounds to fell and comes down exactly where he wants it: on the enemy\'s largest line. Against walls, it lands on the gate.',
  tiers: {
    1: 'Three trees, each felled over 3 rounds onto the enemy\'s largest line. Against a city the first breaks the gate: they take more for the battle.',
    3: 'The struck line weakens enemy attack for two rounds.',
    5: 'A heavy round brings the tree down immediately.',
    6: 'Each felling also begins a second tree, one round behind.',
  },
  start(K) { this.fell(K); },
  fell(K) {
    const go = d => K.later(d, (K2, x) => this.land(K2, x), 'Notched', 'the tree leans', '🪓');
    K.m.tree = go(3); K.m.started = (K.m.started || 0) + 1; if (K.at(6)) { go(4); K.m.started++; }
  },
  land(K, x) {
    K.m.tree = null; const line = LINES.slice().sort((a, b) => K.foeShare(b) - K.foeShare(a))[0];
    K.act('Timber!', K2 => { const n = K2.hit(.07 * x.amp, { line }); if (K2.foeS.isCity && K2.once('gate')) K2.expose(.1, 60); if (K2.at(3)) K2.weaken(.12, 2); return n; },
      n => `a tree comes down on their ${LNAME[line]}: ${nfmt(n)} under it${K.foeS.isCity && !K.m.gateLogged && (K.m.gateLogged = true) ? '; the gate is broken' : ''}`, { icon: '🌲' });
    K.m.landed = (K.m.landed || 0) + 1; if (!K.m.tree && K.m.started < 3) this.fell(K);
  },
  losses(K) { if (K.at(5) && K.m.tree && K.lost >= .07 && K.m.tree.at > K.r + 1) { K.m.tree.at = K.r + 1; K.log('🪓', 'Shaken Notch', 'the tree drops early'); } },
  sum: K => `${K.m.landed || 0} tree${K.m.landed === 1 ? '' : 's'} felled`,
});

defSig('saoirlaith', {
  name: 'Ford Spears', icon: '🌊', tag: 'Anti-cavalry', tags: ['riders', 'counter', 'long-battle'],
  short: 'Enemy rider damage aimed at her spears is redirected to her other lines. Each redirected charge costs enemy riders, with double losses when she fields only spears.',
  tiers: {
    1: 'Kills enemy riders would land on her spears go to her other lines, and each turned charge costs them riders; with only spears, it costs them double.',
    3: 'Redirected rider attacks weaken the enemy for a round, scaled by their rider share.',
    5: 'Enemy siege damage aimed at her spears is also redirected.',
    6: 'If her host retains 40% strength at round 12, the enemy yields.',
  },
  hit(K, e) {
    const rs = K.foeShare('rider') + (K.at(5) ? K.foeShare('siege') : 0); if (rs <= 0) return; const inc = K.incoming(e); let moved = 0;
    for (const t of TT) if (TROOPS[t].line === 'spear' && inc[t]) { const x = inc[t] * Math.min(.9, rs); inc[t] -= x; moved += x; }
    if (moved < 1) return; const to = TT.filter(t => TROOPS[t].line !== 'spear' && (K.mine[t] || 0) > 0), ts = to.reduce((s, t) => s + K.mine[t], 0);
    if (ts > 0) for (const t of to) inc[t] = (inc[t] || 0) + moved * K.mine[t] / ts;
    const cost = (ts > 0 ? moved * .3 : moved * .6); if (K.at(3) && K.m.tw !== K.r) { K.m.tw = K.r; K.weaken(rs * .3, 2); }
    if (cost >= 1 && lineCount(K.theirs, 'rider') > 1) K.act(ts > 0 ? 'Turned at the Ford' : 'Spearpoints', K2 => K2.hit(Math.min(.04, cost / Math.max(1, K2.foeN)), { line: 'rider', raw: true }), n => `${nfmt(n)} riders break on the spears in the ford`, { quiet: true });
  },
  losses(K) { if (K.at(6) && K.r === 11 && K.frac >= .4) K.act('Dawn at the Ford', K2 => K2.win(), 'a day and a night, and the ford still holds: they give up the crossing', { icon: '🌅' }); },
  sum: K => `${K.fired} charges broken`,
});

/* ---------------- Rares ---------------- */
defSig('saoirse', {
  name: 'Three Crowns Refused', icon: '🏹', tag: 'Refusal', tags: ['boons', 'theft', 'burst'],
  short: 'The first three allied boons become arrows aimed at the enemy\'s largest line. Each arrow deals damage proportional to the refused boon\'s strength.',
  tiers: {
    1: 'Convert the first 3 allied boons from any source into damage based on their strength. Two quiet rounds grant a free arrow.',
    3: 'Each arrow marks the enemy twice where it lands.',
    5: 'After the third refused boon, retain subsequent boons and fire a small arrow for each.',
    6: 'Each refused boon strengthens her partner\'s strikes by half its value for two rounds.',
  },
  arrow(K, worth) { const l = LINES.slice().sort((a, b) => lineCount(K.theirs, b) - lineCount(K.theirs, a))[0]; const n = K.hit(Math.min(.09, .03 + worth * .1), { line: l }); if (K.at(3)) K.mark(2); if (K.at(6)) K.rally(Math.min(.3, worth * .5), 2); return n; },
  round(K) {
    if ((K.m.c || 0) < 3) {
      const b = ownBoons(K).filter(b => b.src !== K.id && !b.refused).sort((x, y) => y.v * (y.until - K.r) - x.v * (x.until - K.r))[0];
      if (b) { K.m.quiet = 0; K.act('Crown Refused', K2 => { const w = b.v * (b.until - K2.r); b.until = K2.r; b.refused = 1; K2.m.c = (K2.m.c || 0) + 1; K2.m.w = w; return this.arrow(K2, w); },
        n => `crown ${K.m.c} of three refused: a free arrow, ${nfmt(n)} fall`, { icon: '👑' }); }
      else if ((K.m.quiet = (K.m.quiet || 0) + 1) >= 2) { K.m.quiet = 0; K.act('Free Arrow', K2 => this.arrow(K2, .1), n => `${nfmt(n)} fall`); }
      K.gauge('Crowns', K.m.c || 0, 3);
    }
    if (K.at(5) && (K.m.c || 0) >= 3) { const nb = ownBoons(K).filter(b => b.src !== K.id && !b.refused && !b.seen); if (nb.length) { for (const b of nb) b.seen = 1; K.act('Kept Bow', K2 => K2.hit(.015), n => `a crown kept, an arrow anyway: ${nfmt(n)} fall`, { quiet: true }); } }
  },
  sum: K => `${K.m.c || 0} crown${K.m.c === 1 ? '' : 's'} refused`,
});

defSig('gwilym', {
  name: 'Thornwall Overnight', icon: '🌹', tag: 'Thorns', tags: ['reflect', 'opening', 'marks'],
  short: 'Gwilym raises a thornwall that gains a layer each round. The wall reflects a share of allied losses onto the enemy. Rider-heavy enemies remove layers.',
  tiers: {
    1: 'The wall grows to 5 layers. Each round, reflect part of allied losses onto the enemy, more per layer. Rider-heavy enemies remove a layer per round.',
    3: 'Each round of reflected losses marks the enemy.',
    5: 'At 5 layers, strike enemy riders and weaken the enemy.',
    6: 'Each enemy move against a full wall inflicts additional enemy losses.',
  },
  openName: 'The Thornwall Rises', openText: 'thorns grow across the field',
  open(K) { K.m.l = Math.max(K.m.l || 0, 1); },
  round(K) { if (K.r > 0 && K.m.l) K.m.l = Math.min(5, K.m.l + 1); K.gauge('Layers', K.m.l || 0, 5);
    if (K.at(5) && K.m.l >= 5 && K.once('close')) K.act('The Wall Closes', K2 => { K2.weaken(.15, 3); return K2.hit(.04, { line: 'rider' }); }, n => `riders caught in the briars: ${nfmt(n)} fall`); },
  losses(K) {
    const L = K.m.l || 0, lost = K.B.lostR || 0; if (!L) return;
    if (lost > 0 && K.foeN > 0) K.act('Thorns', K2 => { const n = K2.hit(Math.min(.07, lost * L * .09 / K2.foeN)); if (K2.at(3)) K2.mark(1); return n; }, n => `${nfmt(n)} tear themselves on ${L} layer${L > 1 ? 's' : ''} of thorn`, { quiet: true });
    if (K.foeShare('rider') > .35) K.m.l = Math.max(0, K.m.l - 1);
  },
  move(K, e) { if (K.at(6) && !e.ally && (K.m.l || 0) >= 5 && K.m.bc !== K.r) { K.m.bc = K.r; K.hit(.012); K.log('🌹', 'Briar Crown', 'their move tears through the full wall, and bleeds'); } },
  sum: K => `The wall stood ${K.m.l || 0} layers deep`,
});

defSig('cadwgan', {
  name: 'Growth Rings', icon: '🪵', tag: 'Slow Oak', tags: ['moves', 'hexes', 'lines'],
  short: 'On odd rounds, Cadwgan\'s host deals and takes reduced damage. On even rounds, he strikes every enemy line. Enemy moves and hexes strengthen these strikes.',
  tiers: {
    1: 'Odd rounds: deal and take 15% less damage. Even rounds: strike each enemy line, stronger per ring. Enemy moves and hexes add rings.',
    3: 'A round costing {.08}+ adds two rings.',
    5: 'Odd rounds retain their protection without reducing allied damage.',
    6: 'At 12 rings, each strike round captures the enemy\'s strongest move for 2 rounds.',
  },
  start(K) { K.m.rg = 0; },
  move(K, e) { if (!e.ally && !e.echo) K.m.rg++; },
  hex(K, e) { if (!e.ally) K.m.rg++; },
  bark(K) { return K.r % 2 === 1; },
  hit(K, e) { if (!this.bark(K)) return; const inc = K.incoming(e), out = K.outgoing(e); for (const t in inc) inc[t] *= .85; if (!K.at(5)) for (const t in out) out[t] *= .85; },
  round(K) {
    if (K.r % 2 === 0 && K.r > 0) K.m.rg++; K.gauge('Rings', K.m.rg, 12);
    if (this.bark(K) || K.r === 0) return; const rg = K.m.rg;
    K.act('The Oak Moves', K2 => { let n = 0; for (const l of LINES) if (lineCount(K2.theirs, l) > 1) n += K2.hit(Math.min(.02, .003 + .0015 * rg), { line: l }); if (K2.at(6) && rg >= 12) K2.capture('Growth Rings', 2, null, 'the oak lifts'); return n; },
      n => `${rg} rings deep: ${nfmt(n)} fall across every line`, { icon: '🌳' });
  },
  losses(K) { if (K.at(3) && K.lost >= .08 * Math.max(.6, K.pw)) K.m.rg += 2; },
  sum: K => `${K.m.rg || 0} rings grown`,
});

defSig('blodwen', {
  name: 'Foxglove', icon: '🌸', tag: 'Poison', tags: ['delay', 'hexes', 'cleanse'],
  short: 'Blodwen prepares poison that grows stronger for each of three rounds before striking. Allied hexes are removed and converted into healing.',
  tiers: {
    1: 'A dose grows for 3 rounds, then lands as losses, and the next is brewed. Hexes on her host are cleansed each round, and each cure raises a few.',
    3: 'Poison deals double damage to an exposed enemy.',
    5: 'Each removed allied hex strengthens the next dose.',
    6: 'While poison is pending, enemy attack falls according to its strength.',
  },
  start(K) { K.m.d = 0; this.brew(K, 2); },
  brew(K, n) { K.m.pot = K.later(n, (K2, x) => this.land(K2, x), 'The Dose Takes', 'their water was never clean', '🌸'); },
  land(K, x) {
    const d = K.m.d, dbl = K.at(3) && foeExposed(K); K.m.d = 0; K.m.pot = null;
    K.act('Foxglove Dose', K2 => K2.hit(Math.min(.1, .016 * d * x.amp * (dbl ? 2 : 1))), n => `a ${d}-measure dose${dbl ? ', doubled on the exposed' : ''}: ${nfmt(n)} fall`, { icon: '🌸' });
    this.brew(K, 3);
  },
  round(K) {
    if (K.m.pot) { K.m.d++; K.gauge('Dose', K.m.d, null); if (K.at(6)) K.weaken(.015 * K.m.d, 1); }
    if (ownHexes(K) > 0) K.act('Remedy', K2 => { const c = K2.cleanse(2); if (K2.at(5)) K2.m.d += c; return raiseN(K2, K2.B.start * .015 * c); }, n => `the curse becomes a cure: ${nfmt(n)} back`, { quiet: true });
  },
  sum: K => `${K.stats.kills ? nfmt(K.stats.kills) : 0} poisoned`,
});

defSig('fionn', {
  name: 'Against the Current', icon: '🐟', tag: 'Comeback', tags: ['comeback', 'smother', 'replicate'],
  short: 'Each round his host loses more troops builds a leap. The first round the enemy loses more triggers a strike powered by the accumulated leaps.',
  tiers: {
    1: 'Gain a leap each round his host loses more troops, up to 5. When the enemy loses more, strike based on stored leaps.',
    3: 'The strike targets the larger of the enemy\'s archer and siege lines.',
    5: 'The first leap repeats the enemy\'s strongest move for his side.',
    6: 'A leap powered by 4 or more stored leaps strikes twice.',
  },
  losses(K) {
    if (K.lost > K.foeLost) { K.m.g = Math.min(5, (K.m.g || 0) + 1); K.gauge('Leaps', K.m.g, 5); return; }
    if (!(K.m.g > 0) || K.foeLost <= K.lost) return; const g = K.m.g; K.m.g = 0; K.gauge('Leaps', 0, 5);
    K.act('Salmon Leap', K2 => { const rear = lineCount(K2.theirs, 'archer') >= lineCount(K2.theirs, 'siege') ? 'archer' : 'siege'; const n = K2.hit(Math.min(.13, .03 * g), K2.at(3) && lineCount(K2.theirs, rear) > 1 ? { line: rear } : {});
      if (K2.at(5) && K2.once('taste')) { const ab = foeBestAb(K2); if (ab) { K2.copyAbility(ab); K2.m.taste = ab.name; } }
      if (K2.at(6) && g >= 4) K2.later(1, K3 => K3.hit(Math.min(.1, .018 * g)), 'Second Leap', 'he leaps the falls again', '🐟'); return n; },
      n => `${g} leaps gathered: ${nfmt(n)} fall${K.m.taste && !K.m.tl && (K.m.tl = true) ? `; he has tasted ${K.m.taste}` : ''}`, { icon: '🐟' });
  },
  sum: K => `${K.fired} leap${K.fired === 1 ? '' : 's'}`,
});

defSig('deirdre', {
  name: 'Grey Confusion', icon: '🌫', tag: 'Mist', tags: ['opening', 'misdirect', 'surprise'],
  short: 'For the first four rounds, Deirdre\'s mist can misdirect enemy moves: bursts deal reduced damage, boons benefit her host and hexes return to the enemy.',
  tiers: {
    1: '4 opening rounds of mist. Enemy moves may misfire: reduced burst damage, boons applied to her host, or hexes to theirs. Strike when it lifts.',
    3: 'Each misdirected move recruits enemy troops for a round.',
    5: 'Allied delayed effects grow stronger when the mist lifts.',
    6: 'The mist returns below 40% allied strength.',
  },
  openName: 'The Mist Comes Down', openText: 'grey mist rolls off the hills',
  open(K) { K.m.until = Math.max(K.m.until || 0, K.r + 4); K.m.lifted = false; },
  mist(K) { return K.r < (K.m.until || 0); },
  move(K, e) {
    if (e.ally || e.echo || !this.mist(K) || K.rand() >= .5) return; let what = null;
    if (e.fx === 'burst') { K.m.fog = K.r; what = 'their blow falls on empty fog'; }
    else {
      const boon = K.O.buf.filter(b => !b.hex && b.from === K.r && !b.astray && (b.k === 'atk' || b.k === 'guard')).pop();
      const hex = K.B.buf.filter(b => b.hex && b.from === K.r && !b.astray).pop();
      if (boon) { K.O.buf.splice(K.O.buf.indexOf(boon), 1); K.B.buf.push({ ...boon, src: K.id, astray: 1 }); what = 'their war-cry rallies the wrong host'; }
      else if (hex) { K.B.buf.splice(K.B.buf.indexOf(hex), 1); K.O.buf.push({ ...hex, src: K.id, astray: 1 }); what = 'their curse settles on their own'; }
    }
    if (!what) return; K.m.stray = (K.m.stray || 0) + 1;
    K.act('Lost in the Grey', K2 => { if (K2.at(3)) K2.turn(.02, 1, 'Voices in the Grey'); }, `${e.label}: ${what}`, { quiet: true, icon: '🌫' });
  },
  round(K) {
    if (!this.mist(K) && K.m.until && !K.m.lifted) { K.m.lifted = true; K.act('The Mist Lifts', K2 => { K2.strike(.3); if (K2.at(5)) K2.amplify(.5); }, 'they were closer than anyone thought', { icon: '🌫' }); }
    if (K.at(6) && K.frac < .4 && K.once('again')) { K.m.until = K.r + 3; K.m.lifted = false; K.log('🌫', 'The Mist Returns', 'it has never failed to come'); }
  },
  hit(K, e) { if (!this.mist(K)) return; const inc = K.incoming(e), f = K.m.fog === K.r ? .7 : .9; for (const t in inc) inc[t] *= f; },
  sum: K => `${K.m.stray || 0} enemy move${K.m.stray === 1 ? '' : 's'} lost in the grey`,
});

defSig('gruffydd', {
  name: 'Down Like Water', icon: '🏔', tag: 'Cascade', tags: ['opening', 'smother', 'lines'],
  short: 'Gruffydd opens with a charge that smothers the enemy\'s next move. His riders then strike each enemy line in succession.',
  tiers: {
    1: 'Opening (needs a quarter of his host mounted): the enemy\'s next move is smothered. Rounds 2-5: the flood strikes each enemy line in turn.',
    3: 'Each struck line marks the enemy.',
    5: 'Repeat the cascade when enemy morale falls below 50.',
    6: 'Strike a line twice if his riders outnumber it.',
  },
  openName: 'Down from the Heights', openText: 'riders pour off the high cantref',
  open(K) { if (K.share('rider') >= .25) K.silence(1); K.m.i = 0; K.m.on = true; },
  round(K) {
    if (K.at(5) && !K.m.on && K.foeMorale < 50 && K.once('again')) { K.m.on = true; K.m.i = 0; }
    if (!K.m.on || K.r === 0) return;
    let line = null; while (K.m.i < LINES.length && !line) { const l = LINES[K.m.i++]; if (lineCount(K.theirs, l) > 1) line = l; }
    if (!line) { K.m.on = false; return; }
    K.act('The Flood', K2 => { let n = K2.hit(.025, { line }); if (K2.at(3)) K2.mark(1); if (K2.at(6) && lineCount(K2.mine, 'rider') > lineCount(K2.theirs, line)) n += K2.hit(.03, { line }); return n; },
      n => `water finds their ${LNAME[line]}: ${nfmt(n)} swept away`, { icon: '🌊' });
    if (K.m.i >= LINES.length) K.m.on = false;
  },
  sum: K => `The flood struck ${K.fired} time${K.fired === 1 ? '' : 's'}`,
});

defSig('seren', {
  name: 'Named by the Stars', icon: '🌠', tag: 'Stars', tags: ['lines', 'spill', 'marks'],
  short: 'Each round, Seren adds a star to the enemy\'s largest unnamed line. At three stars, the named line shares part of its losses with neighbouring lines as extra damage.',
  tiers: {
    1: 'A star a round on their largest unnamed line. At 3 stars it is named: half of the kills it takes spill onto the neighbouring lines as extra losses.',
    3: 'Naming a line immediately strikes it.',
    5: 'Each naming places two marks on the enemy.',
    6: 'Once two lines are named, their losses spill onto every enemy line.',
  },
  round(K) {
    K.m.s = K.m.s || {}; K.m.named = K.m.named || [];
    const l = LINES.filter(x => !K.m.named.includes(x) && lineCount(K.theirs, x) > 1).sort((a, b) => lineCount(K.theirs, b) - lineCount(K.theirs, a))[0]; if (!l) return;
    K.m.s[l] = (K.m.s[l] || 0) + 1; K.gauge('Stars on ' + LNAME[l], K.m.s[l], 3);
    if (K.m.s[l] >= 3) { K.m.named.push(l);
      K.act('Named by the Stars', K2 => { if (K2.at(5)) K2.mark(2); return K2.at(3) ? K2.hit(.03, { line: l }) : 0; }, n => `their ${LNAME[l]} are named${n ? `: ${nfmt(n)} fall at once` : ''}`, { icon: '🌠' }); }
  },
  hit(K, e) {
    const named = K.m.named || []; if (!named.length) return; const out = K.outgoing(e), all = K.at(6) && named.length >= 2;
    for (const l of named) {
      const k = TT.reduce((s, t) => s + (TROOPS[t].line === l ? out[t] || 0 : 0), 0) * .5; if (k < 1) continue; const i = LINES.indexOf(l);
      const nb = LINES.filter((x, j) => x !== l && (all || Math.abs(j - i) === 1) && lineCount(K.theirs, x) > 0), ts = nb.reduce((s, x) => s + lineCount(K.theirs, x), 0); if (!ts) continue;
      for (const t of TT) if (nb.includes(TROOPS[t].line) && K.theirs[t] > 0) out[t] = Math.min(K.theirs[t], (out[t] || 0) + k * K.theirs[t] / ts);
    }
  },
  sum: K => `${(K.m.named || []).length} line${(K.m.named || []).length === 1 ? '' : 's'} named`,
});

defSig('emrhys', {
  name: 'The Well That Never Runs Dry', icon: '⛲', tag: 'Offering', tags: ['heal', 'sacrifice', 'fallen'],
  short: 'Heavy allied losses spend a draw from the sacred well to raise fallen troops. Sacrifices refill an empty well, and allied hexes spoil draws.',
  tiers: {
    1: 'The well holds 3 draws; a round costing {.06}+ spends one to raise fallen. Empty, he sacrifices a few troops to refill it. Allied hexes spoil draws.',
    3: 'Each offering lowers enemy morale.',
    5: 'Every allied sacrifice restores a draw.',
    6: 'Each offering summons twice as many well-wardens as troops sacrificed, for 2 rounds.',
  },
  start(K) { K.m.w = 3; },
  losses(K) {
    if (K.lost >= .06 * Math.max(.6, K.pw) && K.m.w > 0) K.act('Draw from the Well', K2 => { K2.m.w--; return raiseN(K2, (K2.B.lostR || 0) * .25 / (1 + ownHexes(K2))); }, n => `${nfmt(n)} drink and rise`, { icon: '⛲' });
    if (K.m.w === 0 && K.frac > .4 && !(K.r < (K.m.off || -9) + 3)) { K.m.off = K.r;
      K.act('Offering at the Well', K2 => { K2.m.self = true; const n = K2.sacrifice(.03); K2.m.self = false; K2.m.w += 1; if (K2.at(3)) K2.shake(8); if (K2.at(6) && n > 0) K2.summon(n * 2 / Math.max(1, K2.B.start), 2, 'Well-wardens', { raw: true }); return n; }, n => `${nfmt(n)} give themselves to the well; it fills`, { icon: '🩸' }); }
    K.gauge('Well', K.m.w, 3);
  },
  sacrifice(K, e) { if (K.at(5) && e.ally && !K.m.self && e.by !== K.id) K.m.w = Math.min(4, K.m.w + 1); },
  sum: K => `${K.m.w} draws left`,
});

/* ---------------- Epics ---------------- */
defSig('niamh', {
  name: 'Every Oak Answers', icon: '🌳', tag: 'Grove', tags: ['summon', 'opening', 'extend'],
  short: 'Niamh begins with oak-guards. All allied temporary troops receive a one-time extension of two rounds when their service would end.',
  tiers: {
    1: 'At the opening, oak-guards join for 4 rounds. Allied temporary troops, partner\'s included, stay 2 extra rounds once.',
    3: 'Rooted troops strike the enemy when they leave.',
    5: 'Below half strength, summon a large grove of oak-guards.',
    6: 'Each partner summon adds half as many additional troops.',
  },
  openName: 'The Oaks Wake', openText: 'the trees step forward',
  open(K) { K.summon(.11, 4, 'Oak-guard', { line: 'spear' }); },
  round(K) {
    const due = K.B.pools.filter(p => !p.home && !p.gone && p.until <= K.r + 1);
    const root = due.filter(p => !p.rooted), fall = due.filter(p => p.rooted && !p.felled);
    if (root.length) K.act('Rooted', K2 => { for (const p of root) { p.rooted = 1; p.until += 2; } return root.length; }, n => `${n} compan${n > 1 ? 'ies' : 'y'} take root and stay`, { quiet: true });
    if (K.at(3) && fall.length) K.act('Felled Oaks', K2 => { let n = 0; for (const p of fall) { p.felled = 1; n += p.n; } return K2.hit(Math.min(.07, n * .4 / Math.max(1, K2.foeN)), { raw: true }); }, n => `the grove falls on them as it goes: ${nfmt(n)} crushed`, { icon: '🪵' });
    if (K.at(5) && K.frac < .5 && K.once('queen')) K.act('The Thousand Oaks', K2 => K2.summon(.15, 4, 'The Thousand Oaks'), n => `${nfmt(n)} oaks answer the Forest Queen`, { icon: '👑' });
  },
  summon(K, e) { if (K.at(6) && e.ally && e.by !== K.id && K.partner && e.by === K.partner.id && e.n > 0) K.act('The Forest Sends More', K2 => K2.summon(e.n * .5 / Math.max(1, K2.B.start), 3, 'Oak-guard', { raw: true }), n => `${nfmt(n)} oak-guards walk beside them`, { quiet: true }); },
  sum: K => `${nfmt(K.stats.summoned)} oak-guards woken`,
});

defSig('emrys', {
  name: 'Seeds in Their Boons', icon: '🌰', tag: 'Rooting', tags: ['boons', 'delay', 'capture'],
  short: 'Each enemy boon receives a root. When the boon ends or is taken, the root strikes the enemy according to the boon\'s strength. Quiet rounds grow seeds of his own.',
  tiers: {
    1: 'Root each enemy boon. When it expires or is taken, strike the enemy. After 2 rounds without a boon to root, plant a seed.',
    3: 'While 2+ enemy boons are rooted, hold their strongest move captive.',
    5: 'Allied boons also root and strike at half strength when they expire.',
    6: 'A sprout striking an enemy with two hexes plants another seed.',
  },
  round(K) {
    K.m.roots = K.m.roots || []; let fresh = 0;
    for (const b of K.O.buf) if (!b.hex && (b.k === 'atk' || b.k === 'guard') && liveB(K, b) && !b.rooted) { b.rooted = 1; K.m.roots.push({ b, v: b.v, foe: true }); fresh++; }
    if (K.at(5)) for (const b of ownBoons(K)) if (!b.rooted) { b.rooted = 1; K.m.roots.push({ b, v: b.v * .5, foe: false }); }
    if (fresh) { K.m.idle = 0; K.log('🌰', 'Rooted', `${fresh} of their boon${fresh > 1 ? 's take' : ' takes'} root`); } else K.m.idle = (K.m.idle || 0) + 1;
    const done = K.m.roots.filter(x => x.b.until <= K.r || !(x.foe ? K.O.buf : K.B.buf).includes(x.b)); K.m.roots = K.m.roots.filter(x => !done.includes(x));
    if (done.length) { const v = done.reduce((s, x) => s + x.v, 0);
      K.act('Sprout', K2 => { const n = K2.hit(Math.min(.09, .025 * done.length + v * .15)); if (K2.at(6) && K2.hexes() >= 2) this.seed(K2); return n; }, n => `${done.length} root${done.length > 1 ? 's break' : ' breaks'} the ground: ${nfmt(n)} fall`, { icon: '🌱' }); }
    if (K.m.idle >= 2) { K.m.idle = 0; this.seed(K); }
    if (K.at(3)) { const live = K.m.roots.filter(x => x.foe).length;
      if (live >= 2 && !K.m.bound) { K.m.bound = true; K.act('Root and Branch', K2 => { const ab = K2.capture('Root and Branch', 60, () => K2.m.roots.filter(x => x.foe).length < 2, 'the roots let go'); if (!ab) K2.m.bound = false; return ab ? ab.name : null; }, x => x ? `${x} is captured in the roots` : 'the roots find nothing to hold'); }
      else if (live < 2) K.m.bound = false; }
    K.gauge('Roots', K.m.roots.length, null);
  },
  seed(K) { K.later(3, (K2, x) => { K2.act('Grown Engine', K3 => K3.hit(.035 * x.amp), n => `a seed engine uncurls: ${nfmt(n)} fall`, { quiet: true }); }, 'Grown Engine', 'a seed engine uncurls', '🌱'); },
  sum: K => `${K.stats.kills ? nfmt(K.stats.kills) : 0} felled by roots`,
});

defSig('maelona', {
  name: 'The Turning Year', icon: '🍂', tag: 'Seasons', tags: ['long-battle', 'seasons', 'hexes'],
  short: 'Seasons last three rounds each. Spring raises fallen troops, summer strikes, autumn exposes the enemy and winter protects her host while tiring the enemy.',
  tiers: {
    1: 'Spring raises, summer strikes, autumn exposes, winter protects allies and tires enemies. Once, extend summer if ahead or hasten spring if behind.',
    3: 'Each season change reflects allied hexes onto the enemy.',
    5: 'At winter\'s start, part of her host withdraws safely and returns in spring.',
    6: 'Each spring raises more than the one before.',
  },
  S: ['Spring', 'Summer', 'Autumn', 'Winter'],
  round(K) {
    if (K.m.left == null) { K.m.s = 0; K.m.left = 3; K.m.yr = 0; this.turn(K, 'the year begins'); }
    else if (K.m.left <= 0) {
      let nx = (K.m.s + 1) % 4, why = '';
      if (!K.m.leaned && nx === 2 && K.frac > K.foeFrac) { nx = 1; K.m.leaned = true; why = 'the forest leans: summer lingers'; }
      else if (!K.m.leaned && nx === 3 && K.frac < K.foeFrac) { nx = 0; K.m.leaned = true; why = 'the forest leans: spring comes early'; }
      if (nx === 0) K.m.yr++; K.m.s = nx; K.m.left = 3; this.turn(K, why);
    }
    K.m.left--; const s = K.m.s;
    if (s === 0) raiseN(K, K.B.start * .016 * (1 + (K.at(6) ? .5 * K.m.yr : 0)));
    else if (s === 1) K.strike(.22);
    else if (s === 2) K.expose(.1, 1);
    else { K.guard(.12, 1); K.weaken(.08, 1); K.rest(); }
  },
  turn(K, why) {
    const name = this.S[K.m.s];
    K.act(name, K2 => { if (K2.at(3)) K2.reflectHexes(); if (K2.at(5) && K2.m.s === 3) K2.withdraw(.1, 3); }, why || ({ Spring: 'green shoots over the fallen', Summer: 'long days, strong arms', Autumn: 'the leaves fall, and so do their shields', Winter: 'frost on the field' })[name], { icon: ['🌱', '☀', '🍂', '❄'][K.m.s] });
    K.gauge(name, K.m.s + 1, 4);
  },
  sum: K => `Ended in ${['spring', 'summer', 'autumn', 'winter'][K.m.s || 0]}`,
});

defSig('brannoc', {
  name: 'The Wild Hunt', icon: '📯', tag: 'Hunt', tags: ['morale', 'summon', 'pursuit'],
  short: 'Brannoc\'s opening horns lower enemy morale. Whenever enemy morale falls sufficiently, the Hunt rides and inflicts additional losses each round the enemy loses troops.',
  tiers: {
    1: 'Opening horns shake the enemy (camps most). Below 55 enemy morale the Hunt rides for 3 rounds (3 rides at most), running down stragglers.',
    3: 'The Hunt marks the enemy and spends marks on its strikes.',
    5: 'Troops taken by the Hunt join his host for two rounds.',
    6: 'While the Hunt rides, enemy morale continues to fall.',
  },
  openName: 'Horns of the Hunt', openText: 'horns across a stormy sky',
  open(K) { K.shake(K.foeS.cmd ? 5 : 12); },
  riding(K) { return K.r < (K.m.until || 0); },
  round(K) {
    if (!this.riding(K) && K.foeMorale < 55 && (K.m.rides || 0) < 3) {
      K.m.rides = (K.m.rides || 0) + 1; K.m.until = K.r + 3;
      K.act('The Hunt Rides', K2 => { if (K2.at(3)) K2.mark(2); return K2.summon(.06, 3, 'The Wild Hunt', { line: 'rider' }); }, n => `${nfmt(n)} riders out of the storm`, { icon: '🐺' });
    }
    if (K.at(6) && this.riding(K)) K.shake(3);
  },
  losses(K) {
    if (!this.riding(K) || K.foeLost < .03) return;
    K.act('Run Down', K2 => { const m = K2.at(3) ? K2.spendMarks(4) : 0; const n = K2.hit(Math.min(.07, K2.foeLost * .35 + .01 * m)); if (K2.at(5) && n > 0) K2.summon(n / Math.max(1, K2.B.start), 2, 'The Wild Hunt', { raw: true }); return n; },
      n => `${nfmt(n)} stragglers run down`, { quiet: true, icon: '🐺' });
  },
  sum: K => `The Hunt rode ${K.m.rides || 0} time${K.m.rides === 1 ? '' : 's'}`,
});

defSig('aranrhod', {
  name: 'The Silver Wheel Turns', icon: '☸', tag: 'Reversal', tags: ['boons', 'hexes', 'reversal'],
  short: 'When her host falls behind or round 4 arrives, Aranrhod steals enemy boons, reflects allied hexes and weakens the enemy.',
  tiers: {
    1: 'When behind or in round 4, steal up to 3 enemy boons, reflect all allied hexes and weaken the enemy for 3 rounds.',
    3: 'If her morale is lower, each turning also swaps the hosts\' morale.',
    5: 'Turn the wheel again four rounds later. Once, if ahead, postpone that turning by a round.',
    6: 'Each turning captures the strongest enemy move until the next turning.',
  },
  round(K) {
    const behind = K.frac < K.foeFrac - .08;
    if (!K.m.t && (behind || K.r === 3)) return this.spin(K);
    if (K.at(5) && K.m.t === 1 && K.r >= K.m.next) {
      if (K.frac > K.foeFrac && !K.m.held) { K.m.held = true; K.m.next = K.r + 1; K.log('☸', 'The Wheel Is Held', 'she holds the wheel still, for now'); return; }
      this.spin(K);
    }
  },
  spin(K) {
    K.m.t = (K.m.t || 0) + 1; K.m.next = K.r + 4;
    K.act('The Silver Wheel Turns', K2 => {
      let s = 0; while (s < 3 && K2.steal()) s++; const h = K2.reflectHexes(); let sw = false;
      if (K2.at(3) && K2.morale < K2.foeMorale) { const a = K2.morale, b = K2.foeMorale; K2.cheer(b - a); K2.shake((b - a) / Math.max(.3, K2.pw)); sw = true; }
      if (K2.at(6)) K2.capture('The Silver Wheel', 4, null, 'the wheel lets go');
      K2.weaken(.15, 3); K2.strike(.2);
      return { s, h, sw };
    }, x => x ? (x.s || x.h || x.sw ? `${x.s} boon${x.s === 1 ? '' : 's'} taken, ${x.h} curse${x.h === 1 ? '' : 's'} returned${x.sw ? ', hearts swapped' : ''}` : 'their fortune sours') : '', { icon: '☸' });
  },
  sum: K => `The wheel turned ${K.m.t || 0} time${K.m.t === 1 ? '' : 's'}`,
});

defSig('tadhg', {
  name: 'Inside the Ring', icon: '🗿', tag: 'Timeless', tags: ['duration', 'boons', 'delay'],
  short: 'Tadhg raises a standing stone each round. Three stones form a protective ring that preserves boons, prevents fatigue and delays enemy effects. Heavy losses topple a stone.',
  tiers: {
    1: 'At 3 stones: reduced losses, hex immunity, boons last up to 2 extra rounds, fatigue immunity and enemy delays. Losing {.12}+ topples a stone.',
    3: 'A toppling stone absorbs part of the triggering damage.',
    5: 'Allied delayed effects grow each round they wait inside the ring.',
    6: 'His host is untouchable in the round the ring closes.',
  },
  round(K) {
    if (!K.m.closed) { K.m.st = Math.min(3, (K.m.st || 0) + 1); K.gauge('Stones', K.m.st, 3);
      if (K.m.st >= 3) { K.m.closed = true; K.m.rings = (K.m.rings || 0) + 1; K.act('The Ring Closes', K2 => { if (K2.formName !== 'Within the Ring') K2.form('Within the Ring', 'time stops inside the stones'); if (K2.at(6)) K2.untouchable(); }, 'the stones stand; time waits outside', { icon: '🗿' }); } }
    if (!K.m.closed) return;
    let held = 0; for (const b of ownBoons(K)) if ((b.held || 0) < 2) { b.until += 1; b.held = (b.held || 0) + 1; held++; }
    K.rest(); K.delayFoe(1); K.cleanse(9); if (K.at(5)) K.amplify(.15); K.m.held = (K.m.held || 0) + held;
  },
  hit(K, e) {
    if (!K.m.closed) return; const inc = K.incoming(e), n = tot(inc); for (const t in inc) inc[t] *= .8; if (!K.at(3)) return;
    if (n > K.n * .14 && K.m.st > 0) { for (const t in inc) inc[t] *= .7; K.m.shield = K.r; }
  },
  losses(K) {
    if (K.lost < .12 * Math.max(.6, K.pw) && K.m.shield !== K.r) return; if (!(K.m.st > 0)) return;
    K.m.st--; K.gauge('Stones', K.m.st, 3);
    if (K.m.closed) { K.m.closed = false; K.log('🗿', 'A Stone Falls', 'the ring opens; time runs again'); } else K.log('🗿', 'A Stone Falls', 'the half-built ring loses a stone');
  },
  sum: K => `${K.m.rings || 0} ring${K.m.rings === 1 ? '' : 's'} closed, ${K.m.held || 0} boon-rounds held`,
});

defSig('cerys', {
  name: 'The Falcon\'s Stoop', icon: '🦅', tag: 'Focus', tags: ['focus', 'lines', 'marks'],
  short: 'Cerys directs a share of allied damage toward the enemy line nearest destruction. Each destroyed line lowers enemy morale.',
  tiers: {
    1: 'Open with a mark. Each round, shift part of allied damage to the enemy line nearest destruction. Each destroyed line shakes the enemy.',
    3: 'Her falcons also strike the targeted line each round.',
    5: 'Each destroyed line captures the enemy\'s strongest move for 3 rounds.',
    6: 'Destroying a line triggers an immediate falcon strike on the next target.',
  },
  openName: 'Falcons Aloft', openText: 'she sees the field through their eyes',
  open(K) { K.mark(1); },
  target(K) { let best = null, br = 9; for (const l of LINES) { const n = lineCount(K.theirs, l), s = lineCount(K.O.t0, l); if (n < 1 || !s) continue; const r = n / s; if (r < br) { br = r; best = l; } } return best; },
  hit(K, e) {
    const tl = this.target(K); K.m.tl = tl; if (!tl) return; const out = K.outgoing(e); let moved = 0;
    const room = Math.max(0, lineCount(K.theirs, tl) - TT.reduce((s, t) => s + (TROOPS[t].line === tl ? out[t] || 0 : 0), 0));
    for (const t of TT) if (TROOPS[t].line !== tl && out[t]) { const x = out[t] * .6; out[t] -= x; moved += x; }
    const into = Math.min(moved, room), tts = TT.filter(t => TROOPS[t].line === tl && (K.theirs[t] || 0) > 0), ts = tts.reduce((s, t) => s + K.theirs[t], 0) || 1;
    for (const t of tts) out[t] = (out[t] || 0) + into * K.theirs[t] / ts;
    const back = moved - into; if (back > 0) { const o = TT.filter(t => TROOPS[t].line !== tl && (K.theirs[t] || 0) > 0), os = o.reduce((s, t) => s + K.theirs[t], 0) || 1; for (const t of o) out[t] = (out[t] || 0) + back * K.theirs[t] / os; }
  },
  round(K) {
    const tl = this.target(K); if (K.at(3) && tl && K.r > 0) K.act('Stoop', K2 => K2.hit(.015, { line: tl }), n => `falcons on their ${LNAME[tl]}: ${nfmt(n)} fall`, { quiet: true });
  },
  losses(K) {
    const lines = {}; for (const l of LINES) lines[l] = lineCount(K.theirs, l);
    for (const l of LINES) if (K.m.lc && K.m.lc[l] >= 1 && lines[l] < 1) {
      K.m.broken = (K.m.broken || 0) + 1;
      K.act('A Line Breaks', K2 => { K2.shake(10); if (K2.at(5)) K2.capture('Blinded', 3, null, 'their captain sees again'); if (K2.at(6)) { const nx = this.target(K2); if (nx) K2.hit(.03, { line: nx }); } }, `their ${LNAME[l]} are gone from the field`, { icon: '🦅' });
    }
    K.m.lc = lines;
  },
  sum: K => `${K.m.broken || 0} line${K.m.broken === 1 ? '' : 's'} broken`,
});

defSig('oisin', {
  name: 'Never Touch the Ground', icon: '🐎', tag: 'Geas', tags: ['taboo', 'transform', 'long-battle'],
  short: 'While his geas holds, Oisín\'s host ignores fatigue and gains attack over time. A heavy round breaks the geas, permanently weakening the enemy for each round of youth.',
  tiers: {
    1: 'While young, ignore fatigue and gain attack from round 4. Losing {.09}+ breaks the geas and weakens the enemy for the battle, more per round young.',
    3: 'Below 35% strength, break the geas voluntarily.',
    5: 'Breaking the geas captures the enemy\'s strongest move until his youth returns.',
    6: 'Once, regain his youthful form three rounds after losing it.',
  },
  start(K) { K.form('Ever-Young', 'he has not aged a day'); K.m.young = true; K.m.yrs = 0; },
  round(K) {
    if (K.m.young) { K.rest(); K.m.yrs++; K.gauge('Years held', K.m.yrs, null); if (K.r >= 3) K.strike(Math.min(.3, .04 * (K.r - 2))); }
    else { K.cheer(3); if (K.at(6) && K.r >= K.m.back && K.once('return')) { K.m.young = true; K.form('Ever-Young', 'the young land calls him back'); } }
  },
  losses(K) {
    if (!K.m.young) return;
    if (K.lost >= .09 * Math.max(.6, K.pw) || (K.at(3) && K.frac < .35)) {
      K.m.young = false; const y = K.m.yrs; K.m.fell = (K.m.fell || 0) + 1; K.m.back = K.r + 3;
      K.act('Three Hundred Years', K2 => { K2.form('The Old Man', 'he touches the ground'); K2.weaken(Math.min(.3, .045 * y), 60); if (K2.at(5)) K2.capture('Three Hundred Years', 60, () => K2.m.young, 'the years lift'); }, `the years land on them: ${y} round${y === 1 ? '' : 's'} of youth spent at once`, { icon: '⌛' });
    }
  },
  sum: K => K.m.fell ? 'He touched the ground' : 'Ever-young to the end',
});

/* ---------------- Legendaries ---------------- */
defSig('branwen', {
  name: 'The Silver Tree', icon: '🌳', tag: 'Otherworld', tags: ['stand', 'fallen', 'transform'],
  short: 'Winning rounds grows Branwen\'s silver tree, while losing rounds sets it back. Its stages unlock strikes and the return of fallen troops.',
  tiers: {
    1: 'Strong rounds grow the tree; losing rounds set it back. The bough raises stored fallen and strikes. The full tree raises fallen each round.',
    3: 'Each new growth stage triggers an arrow strike.',
    5: 'Reaching the full tree repeats her partner\'s last signature move.',
    6: 'Enemy troops join her host permanently through the Otherworld gate.',
  },
  move(K, e) { notePartner(K, e); },
  losses(K) {
    K.m.st = K.m.st || 0; K.m.kept = K.m.kept || 0; K.m.top = K.m.top || 0;
    if (K.m.top < 3) { if ((K.B.lostR || 0) * 1.15 <= (K.O.lostR || 0)) K.m.st++; else if (K.m.st > 0) { K.m.st = Math.max(0, K.m.st - 1); K.log('🍂', 'Driven Back', 'she is pushed from the tree; it withers'); } }
    const stage = K.m.top >= 3 ? 3 : K.m.st >= 5 ? 3 : K.m.st >= 3 ? 2 : K.m.st >= 1 ? 1 : 0;
    K.m.kept += (K.B.lostR || 0) * .4;
    K.gauge('Silver Tree', Math.min(5, K.m.st), 5);
    while (K.m.top < stage) { K.m.top++; this.grow(K, K.m.top); }
    if (K.m.top >= 3 && K.m.rr !== K.r) { K.m.rr = K.r; raiseN(K, K.B.start * .015); }
  },
  grow(K, s) {
    const nm = ['', 'Silver Sapling', 'The White Bough', 'The Silver Tree'][s];
    K.act(nm, K2 => {
      if (K2.at(3)) K2.hit(.03);
      if (s === 1) { K2.rally(.12, 2); return 'silver light on the line'; }
      if (s === 2) { const n = raiseN(K2, K2.m.kept * .8); K2.m.kept = 0; K2.rally(.18, 2); return `${nfmt(n)} rise under the white bough and loose`; }
      K2.form('The Silver Tree', 'the Otherworld leans close');
      if (K2.at(5) && K2.m.pAct) K2.copy(K2.m.pAct, 1);
      if (K2.at(6)) { const n = K2.turn(.12, 99, 'Under the Silver Tree', { desert: true }); return `${nfmt(n)} enemies sit beneath the boughs and take her side`; }
      return 'the fallen rise beneath it every round';
    }, x => x || '', { icon: s === 3 ? '✧' : '🌿' });
  },
  sum: K => ['No tree took root', 'A sapling', 'The white bough', 'The silver tree stood'][K.m.top || 0],
});

defSig('gwenhwyfar', {
  name: 'Geasa of Sovereignty', icon: '👑', tag: 'Geasa', tags: ['taboo', 'moves', 'crown'],
  short: 'Three geasa grant immunity to smothering, immunity to routing and reflected hexes while their conditions hold. Broken geasa cost morale. If two still hold in round 3, she is crowned.',
  tiers: {
    1: 'Answer enemy moves within a round: counter-strikes and smother immunity. Avoid two bleeding rounds in a row: rout immunity. Stay ahead: reflect hexes.',
    3: 'Consecutive enemy moves breach a geas and lower enemy morale.',
    5: 'A broken geas transfers to the enemy and binds them.',
    6: 'While crowned, each kept geas repeats her partner\'s last signature move.',
  },
  openName: 'The Geasa Are Laid', openText: 'three bonds of sovereignty',
  open(K) { K.m.g = { answer: true, bleed: true, behind: true }; K.m.q = []; K.gauge('Geasa', 3, 3); },
  kept(K) { const g = K.m.g || {}; return (g.answer ? 1 : 0) + (g.bleed ? 1 : 0) + (g.behind ? 1 : 0); },
  brk(K, key, name) {
    if (!K.m.g || !K.m.g[key]) return; K.m.g[key] = false;
    K.act('Geas Broken', K2 => { K2.cheer(-8); if (K2.at(5)) { if (key === 'answer') K2.silence(1); else if (key === 'bleed') K2.shake(12); else K2.weaken(.15, 3); } }, name, { icon: '⛓', unstoppable: true });
    K.gauge('Geasa', this.kept(K), 3);
  },
  move(K, e) {
    notePartner(K, e); if (!K.m.g) return;
    if (!e.ally && !e.echo) { K.m.q.push(K.r); if (K.at(3)) { if (K.m.lfm === K.r - 1 && K.m.br3 !== K.r) { K.m.br3 = K.r; K.shake(8); K.log('👑', 'Their Geas', 'they move again, and break the bond she laid on them'); } K.m.lfm = K.r; } }
    else if (e.ally && !(e.sig && e.by === K.id)) { if (K.m.q.length && K.m.g.answer && K.m.an !== K.r) { K.m.an = K.r; K.rally(.1, 2); } K.m.q = []; }
  },
  round(K) {
    if (!K.m.g) return;
    if (K.m.q.some(q => q <= K.r - 2)) this.brk(K, 'answer', 'a challenge went unanswered');
    if (K.m.g.answer) K.B.silence = 0;
    if (K.m.g.behind && ownHexes(K) > 0) K.reflectHexes();
    if (K.r === 2 && this.kept(K) >= 2 && !K.m.crown) {
      K.m.crown = true;
      K.act('The Green Queen', K2 => { K2.form('The Green Queen', 'the Concord crowns her'); K2.capture('Crown of Oak', 60, null, ''); const n = K2.summon(.14, 5, 'The Concord Answers'); K2.rally(.15, 4);
        if (K2.at(6) && K2.m.pAct) for (let i = 0; i < Math.min(2, this.kept(K2)); i++) K2.copy(K2.m.pAct, .8); return n; },
        n => `crowned: their strongest move bows to her, ${nfmt(n)} of the Concord answer`, { icon: '👑', unstoppable: true });
    }
  },
  losses(K) {
    if (!K.m.g) return; const bled = K.lost >= .08 * Math.max(.6, K.pw);
    if (bled && K.m.bled) this.brk(K, 'bleed', 'the host bled two rounds running'); K.m.bled = bled;
    if (K.frac < K.foeFrac - .15) this.brk(K, 'behind', 'her host fell behind');
  },
  rout(K) { if (K.m.g && K.m.g.bleed) { K.cheer(20); return true; } },
  sum: K => { const n = (K.m.g && Object.values(K.m.g).filter(Boolean).length) || 0; return K.m.crown ? `Crowned, ${n} geasa kept` : `${n} geasa kept`; },
});

defSig('cernach', {
  name: 'Lord of Beasts', icon: '🦌', tag: 'Beasts', tags: ['summon', 'marks', 'transform'],
  short: 'Every other round, Cernach summons a beast suited to the battle: bear when wounded, wolves against marked or wavering enemies, otherwise boar, ravens or stags. Four beasts unlock his antlered form.',
  tiers: {
    1: 'Every 2nd round, summon a beast: bear guards, wolves join and hunt marks, boar strikes and exposes, ravens mark and shake, stags cheer.',
    3: 'After four beasts, become the Horned One and summon a beast every round for three rounds.',
    5: 'Large numbers of allied summons or turncoats call an additional beast.',
    6: 'Once, when his host would rout, summon every beast and prevent the rout.',
  },
  B: {
    bear: ['The Bear', '🐻', K => { K.guard(.25, 2); return 'stands over the wounded'; }],
    wolves: ['The Wolves', '🐺', K => { const n = K.summon(.07, 3, 'Wolf Pack', { line: 'rider' }); const m = K.spendMarks(5); if (m) K.hit(.008 * m); return `${nfmt(n)} wolves run with the host${m ? `, hunting ${m} marked` : ''}`; }],
    boar: ['The Boar', '🐗', K => { K.expose(.12, 2); return `${nfmt(K.hit(.04))} gored`; }],
    ravens: ['The Ravens', '🐦‍⬛', K => { K.mark(3); K.shake(9); return 'ravens circle the enemy'; }],
    stags: ['The Stags', '🦌', K => { K.cheer(12); K.rally(.16, 2); return 'the herd runs beside them'; }],
  },
  pick(K) {
    if (K.lost >= .06) return 'bear';
    if (K.marks >= 3 || K.foeMorale < 50) return 'wolves';
    const opts = ['boar', 'ravens', 'stags'].filter(x => x !== K.m.last); return opts[Math.floor(K.rand() * opts.length)];
  },
  call(K, k) {
    const b = this.B[k]; K.m.last = k; K.m.n = (K.m.n || 0) + 1;
    K.act(b[0], b[2], x => x, { icon: b[1], quiet: K.m.n > 4 });
    if (K.at(3) && K.m.n === 4) { K.form('The Horned One', 'antlers rise from his brow'); K.m.hour = K.r + 4; }
  },
  round(K) {
    if (K.r % 2 === 0 || K.r < (K.m.hour || 0)) this.call(K, this.pick(K));
    if (K.at(5) && K.B.pools.filter(p => p.K !== K && !p.gone).reduce((q, p) => q + p.n, 0) >= K.B.start * .08 && K.r % 3 === 2) this.call(K, this.pick(K));
    K.gauge('Beasts', K.m.n || 0, 4);
  },
  rout(K) {
    if (!K.at(6) || !K.once('stag')) return;
    for (const k of ['bear', 'wolves', 'boar', 'ravens', 'stags']) this.B[k][2](K);
    K.cheer(10); K.log('🦌', 'Born of the Stag', 'every beast of the forest answers at once'); K.moment('Every beast answers'); return true;
  },
  sum: K => `${K.m.n || 0} beasts answered`,
});

defSig('rhiannon', {
  name: 'The Mare No One Catches', icon: '🐴', tag: 'Pursuit', tags: ['evasion', 'weaken', 'counter'],
  short: 'Whenever her host would lose a larger share than the enemy, reduce the difference. Avoided losses build a gap that weakens the enemy while maintained.',
  tiers: {
    1: 'Losses beyond the enemy\'s own share each round are cut by up to {.28}. The distance kept is the gap; while it is open, the enemy\'s attack falls.',
    3: 'When the gap is wide enough, spend it on a charge.',
    5: 'Remove allied hexes each round.',
    6: 'While the gap is open, her host cannot rout or be wiped out.',
  },
  hit(K, e) {
    const inc = K.incoming(e), out = K.outgoing(e), ti = tot(inc), mi = ti / Math.max(1, K.n), fo = tot(out) / Math.max(1, K.foeN);
    if (mi <= fo || ti <= 0) return; const tgt = Math.max(fo, mi * (1 - Math.min(.4, .28 * K.pw))), f = tgt / mi;
    for (const t in inc) inc[t] *= f; K.m.gap = (K.m.gap || 0) + ti * (1 - f);
    if (K.once('first')) K.act('Never Caught', () => 0, 'the white mare walks on; somehow they never close', { quiet: true });
  },
  round(K) {
    const gap = K.m.gap || 0; K.gauge('Gap', Math.round(100 * gap / Math.max(1, K.B.start)), null);
    if (K.at(5)) K.cleanse(9);
    if (gap > 0) { K.weaken(Math.min(.2, gap / Math.max(1, K.B.themStart) * 1.5), 1); if (K.at(6)) K.holdOn(1); }
    if (K.at(3) && gap >= K.B.start * .12) {
      K.m.gap = 0; K.act('The Mare Turns', K2 => K2.hit(Math.min(.12, gap * .5 / Math.max(1, K2.foeN)), { raw: true }), n => `she wheels about: ${nfmt(n)} ridden down`, { icon: '🐴' });
    }
  },
  rout(K) { if (K.at(6) && (K.m.gap || 0) > 0 && K.m.rr !== K.r) { K.m.rr = K.r; K.cheer(15); return true; } },
  sum: K => `Kept ${nfmt(K.m.gap || 0)} out of reach`,
});
})();
