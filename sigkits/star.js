/* Star Frontier signatures (see sigcore.js for the vocabulary) */
(() => {
// ---------- shared helpers for this faction ----------
const lineN = (obj, l) => TT.reduce((s, t) => s + (TROOPS[t].line === l ? obj[t] || 0 : 0), 0);
const bigLine = K => LINES.map(l => [l, K.foeShare(l)]).sort((a, b) => b[1] - a[1])[0][0];
const backLine = K => ['archer', 'siege'].find(l => K.foeShare(l) > .03) || null;
const partnerId = K => K.primary ? K.S.cmd2 : K.S.cmd;
const byPartner = (K, e) => e.ally && !e.echo && e.by && e.by !== K.id && e.by === partnerId(K);
const allyMove = (K, e) => e.ally && !e.echo && !(e.sig && e.by === K.id);
const clone = (K, ab, name) => ({ ...ab, by: K.by, byId: K.id, name: name || ab.name, again: 0, extra: ab.extra || null });
// enemy timed moves due this round
const due = K => {
  const out = [];
  for (const ab of (K.foeS.abil || [])) {
    const t = ab.trig || {}; if (K.O.captured.has(ab)) continue;
    if (t.at != null) { if (K.r === Math.max(0, t.at - (ab.early || 0)) && !K.O.used.has(ab)) out.push(ab); }
    else if (t.every) { const e = Math.max(1, t.every - (ab.cd || 0)), f = t.from || 0; if (K.r >= f && (K.r - f) % e === 0) out.push(ab); }
  }
  return out;
};
// enemy moves that can still fire this battle, strongest first
const live = K => (K.foeS.abil || []).filter(ab => { const t = ab.trig || {}; if (K.O.captured.has(ab)) return false; if (t.at != null) return !K.O.used.has(ab) && t.at > K.r; if (t.every) return true; return !K.O.used.has(ab); }).sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1));
// hold one specific enemy move captive (the engine's capture always takes the strongest, spent or not)
const captureAb = (K, ab, label, rounds, free, freeText) => {
  if (!ab || K.O.captured.has(ab)) return null;
  K.O.captured.set(ab, { until: K.r + rounds, free, freeText, K, label }); K.stats.hexed++;
  K.ctl.emit('hex', { side: K.side, by: K.id, kind: 'capture' }); return ab;
};
// would a held-captive move have fired this round?
const wouldFire = (K, ab) => {
  const t = ab.trig || {};
  if (t.at != null) return K.r === Math.max(0, t.at - (ab.early || 0));
  if (t.every) { const e = Math.max(1, t.every - (ab.cd || 0)), f = t.from || 0; return K.r >= f && (K.r - f) % e === 0; }
  if (t.below) return K.foeFrac < t.below;
  if (t.enemyBelow) return K.frac < t.enemyBelow;
  return false;
};
const gone = K => TT.reduce((s, t) => s + Math.max(0, (K.B.t0[t] || 0) - (K.mine[t] || 0)), 0);
// bring about n of the fallen back (through raise, so the battle cap holds)
const raiseN = (K, n) => { const g = gone(K); if (!(n > 0) || g <= 0) return 0; return K.raise(Math.min(.6, n / g) / Math.max(.05, K.pw)); };
// spread a number of losses over my troop types
const lose = (K, n) => { const tot = K.n; if (tot <= 0 || n <= 0) return 0; const f = Math.min(.5, n / tot); let x = 0; for (const t of TT) { const k = (K.mine[t] || 0) * f; K.mine[t] -= k; x += k; } return x; };
const enemyGuard = K => Math.min(.75, K.O.buf.filter(b => b.k === 'guard' && b.from <= K.r && b.until > K.r).reduce((s, b) => s + b.v, 0));
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const F = n => typeof fmt === 'function' ? fmt(Math.round(n)) : String(Math.round(n));

/* ============ COMMON ============ */
defSig('haru', {
  name: 'Harbour Blockade', icon: '⛵', tag: 'Boon denial', tags: ['opening', 'sacrifice', 'boons'],
  short: 'At the start he scuttles a few of his own skiffs across their harbour mouth. For 5 rounds every boon they raise is sunk before it lands, and the wreckage marks them.',
  tiers: {
    1: 'Opening: a few riders are scuttled (a sacrifice). For 5 rounds every enemy attack or guard boon is sunk, and each wreck marks them.',
    3: 'Nothing sails in: enemy troops summoned, raised or turned while the blockade holds are run down.',
    5: 'Each boon sunk keeps the blockade up a round longer (up to 3 more). If nothing is sunk, the skiffs are refloated.',
    6: 'The harbour is closed to their couriers too: while it holds, the enemy\'s delayed effects wait a round each round.',
  },
  openName: 'Harbour Blockade', openText: x => `${F(x || 0)} skiffs go down across the harbour mouth`,
  open(K, echo) {
    const n = K.sacrifice(.025 * Math.min(1.3, K.pw), K.share('rider') > .02 ? 'rider' : undefined);
    K.m.until = Math.max(K.m.until || 0, K.r + (echo ? 2 : 5)); K.m.ext = K.m.ext || 0; K.m.cost = (K.m.cost || 0) + n; return n;
  },
  round(K) {
    if (K.r < K.m.until) { if (K.at(6)) K.delayFoe(1); K.mark(1); K.hit(.01); }
    else if (K.r === K.m.until && !K.m.sunk && K.m.cost > 0 && K.once('refloat')) K.act('Refloated', K2 => raiseN(K2, K2.m.cost), 'nothing came to the harbour; the skiffs are refloated and their crews return');
    K.gauge('Blockade', Math.max(0, (K.m.until || 0) - K.r), 7);
  },
  move(K, e) {
    if (e.ally || K.r >= (K.m.until || 0)) return;
    const sunk = K.O.buf.filter(b => !b.hex && !b.stolen && (b.k === 'atk' || b.k === 'guard') && b.from >= K.r && b.until > K.r);
    if (!sunk.length) return;
    for (const b of sunk) b.until = b.from;
    K.m.sunk = (K.m.sunk || 0) + sunk.length;
    K.act('Sunk in the Harbour', K2 => { K2.mark(sunk.length); K2.hit(.025 * Math.min(3, sunk.length)); if (K2.at(5) && K2.m.ext < 3) { K2.m.ext++; K2.m.until++; } }, `${e.label} is sunk before it lands`);
  },
  summon(K, e) { if (K.at(3) && !e.ally && K.r < K.m.until) K.act('Run Down', K2 => K2.hit(.03), 'newcomers are run down at the harbour mouth'); },
  raise(K, e) { if (K.at(3) && !e.ally && e.n > 0 && K.r < K.m.until) K.act('Run Down', K2 => K2.hit(.03), 'the risen are run down at the harbour mouth'); },
  turn(K, e) { if (K.at(3) && !e.ally && e.n > 0 && K.r < K.m.until) K.act('Run Down', K2 => K2.hit(.03), 'turncoats are run down at the harbour mouth'); },
  sum: K => K.m.sunk ? `Sank ${pl(K.m.sunk, 'boon')} in the harbour` : 'The blockade sank nothing',
});
defSig('hoshi', {
  name: 'Tsumikae Reload', icon: '📦', tag: 'Reload', tags: ['boons', 'duration', 'moves'],
  short: 'When a boon on her side runs out, she loads it back on at 70% strength for its full length. Each boon rides once.',
  tiers: {
    1: 'Expired attack and guard boons on her side return at 70% for their full length, once each. After 3 idle rounds she opens a spare crate (a rally).',
    3: 'She loads the enemy\'s burdens back on too: expired weakenings and exposures on them return at half.',
    5: 'Cargo swap: an expired guard is loaded back on as attack, and an expired attack boon as guard.',
    6: 'Each reload also brings her side\'s delayed effects a round sooner.',
  },
  start(K) { K.m.quiet = 0; },
  round(K) {
    const seen = K.m.seen || (K.m.seen = new Map()), max = 1, list = [];
    for (const b of K.B.buf) if (!b.hex && (b.k === 'atk' || b.k === 'guard') && b.until === K.r && b.v > .02 && (seen.get(b) || 0) < max) list.push(b);
    const hx = []; if (K.at(3)) for (const b of K.O.buf) if ((b.k === 'weak' || b.k === 'expose') && b.until === K.r && b.v > .02 && (seen.get(b) || 0) < max) hx.push(b);
    if (!list.length && !hx.length) { if (++K.m.quiet >= 3) { K.m.quiet = 0; K.act('Spare Crate', K2 => K2.rally(.12, 2), 'a spare crate comes off the train', { quiet: true }); } return; }
    K.m.quiet = 0;
    K.act('Reload', K2 => {
      let n = 0;
      for (const b of list.slice(0, 3)) { const d = Math.max(1, b.until - b.from), c = seen.get(b) || 0; if ((b.k === 'atk') !== K2.at(5)) K2.rally(b.v * .7 / K2.pw, d); else K2.guard(b.v * .7 / K2.pw, d); seen.set(K2.B.buf[K2.B.buf.length - 1], c + 1); n++; }
      for (const b of hx.slice(0, 2)) { const d = Math.max(1, b.until - b.from), c = seen.get(b) || 0; if (b.k === 'weak') K2.weaken(b.v * .5 / K2.pw, d); else K2.expose(b.v * .5 / K2.pw, d); seen.set(K2.O.buf[K2.O.buf.length - 1], c + 1); n++; }
      if (K2.at(6)) K2.hasten(1); K2.m.loads = (K2.m.loads || 0) + n; return n;
    }, n => `${pl(n || 0, 'load')} back on the line`, { quiet: true });
  },
  sum: K => K.m.loads ? `Reloaded ${pl(K.m.loads, 'boon')}` : 'Nothing to reload',
});

defSig('amara', {
  name: 'Relay Line', icon: '📡', tag: 'Relay', tags: ['moves', 'delay', 'copy'],
  short: 'When an ally move fires, a runner carries it down the line and it fires again 2 rounds later. A round costing her host {.10} or more catches a runner and the message is lost.',
  tiers: {
    1: 'Ally moves, signatures included, are relayed: they fire again 2 rounds later and the line surges. Two runners at a time; a heavy round catches one.',
    3: 'Crossed lines: the enemy\'s first move is carried into their own camp and fires there as a weakening on them.',
    5: 'Forged orders: every third enemy move is carried off and turned on them the same way.',
    6: 'A caught runner lights a signal fire: the relay fires at once and the enemy is marked.',
  },
  move(K, e) {
    if (!e.ally && !e.sig && !e.echo) { K.m.fm = (K.m.fm || 0) + 1; const ab = K.O.lastAb; if (ab && ((K.at(3) && K.m.fm === 1) || (K.at(5) && K.m.fm % 3 === 0))) K.later(1, K2 => K2.act('Crossed Lines', K3 => K3.copyAbility({ ...clone(K3, ab, 'Sabotage · ' + ab.name), fx: 'weaken', dur: 2, extra: null, p: ab.p * .6, ult: 0, rally: 0, morale: 0 }), `${ab.name} is carried into their own camp`), 'Crossed Lines', `a runner carries off ${ab.name}`, '🏃'); return; }
    if (!allyMove(K, e) || e.by === K.id) return;
    const runs = K.m.runs || (K.m.runs = []); if (runs.length >= 2) return;
    let fire;
    if (!e.sig) { const ab = K.B.lastAb; if (!ab) return; fire = K2 => K2.copyAbility(ab); }
    else { const act = K.B.lastAct; if (!act || act.K === K) return; fire = K2 => K2.copy(act, 1); }
    const x = K.later(2, (K2, x2) => { K2.m.runs = K2.m.runs.filter(y => y !== x2); if (x2.caught) return; K2.act('Relay · ' + e.label, K3 => { fire(K3); K3.strike(.35); K3.hit(.01); }, 'the runner arrives and the move fires again'); }, 'Relay Line', `a runner sets off with ${e.label}`, '🏃');
    x.fire = fire; x.label2 = e.label; runs.push(x); K.m.sent = (K.m.sent || 0) + 1;
  },
  losses(K) {
    if (!(K.lost >= .1 * Math.max(.6, K.pw)) || !(K.m.runs && K.m.runs.length)) return;
    const x = K.m.runs.pop(); x.caught = true; K.m.caught = (K.m.caught || 0) + 1;
    if (K.at(6)) K.act('Signal Fire', K2 => { x.fire(K2); K2.mark(2); }, `the runner is caught; the signal fire carries ${x.label2} anyway`);
    else K.log('📡', 'Relay Line · caught', `the runner carrying ${x.label2} is caught`);
  },
  sum: K => K.m.sent ? `Sent ${pl(K.m.sent, 'runner')}${K.m.caught ? `, ${K.m.caught} caught` : ''}` : 'No messages to carry',
});

defSig('killa', {
  name: 'Terrace Weather', icon: '🌦', tag: 'Weather', tags: ['lines', 'rotation', 'sacrifice'],
  short: 'Each of her troop lines works its own terrace, and the weather turns every round: sun on one line strikes, rain on another heals, frost on a third guards it. Line order decides who gets what.',
  tiers: {
    1: 'Each round one line gets sun (a strike), one rain (its fallen rise), one frost (it takes {.22} less). The weather turns every round.',
    3: 'Reading the sky: frost settles on the line hit hardest last round.',
    5: 'Hailstorm: when frost falls on the line that the enemy\'s largest line beats, the hail strikes back at them.',
    6: 'Plough under: on round 4 she sacrifices {.03} of her host to the terraces, and every weather doubles for 3 rounds.',
  },
  start(K) { K.m.ls = LINES.filter(l => K.share(l) > 0); K.m.hurt = null; },
  round(K) {
    const ls = K.m.ls; if (!ls.length) return; const n = ls.length, W = ['sun', 'rain', 'frost'];
    const w = {}; ls.forEach((l, i) => { const k = (i + K.r) % Math.max(3, n); if (k < 3) w[W[k]] = l; });
    if (K.at(3) && K.m.hurt && ls.includes(K.m.hurt) && w.frost !== K.m.hurt) { const was = w.frost; for (const k in w) if (w[k] === K.m.hurt) w[k] = was; w.frost = K.m.hurt; }
    if (K.at(6) && K.r === 3 && K.once('plough')) K.act('Plough Under', K2 => { K2.m.dbl = K2.r + 3; return K2.sacrifice(.03); }, n2 => `${F(n2 || 0)} are ploughed under; the terraces answer`);
    const x = K.m.dbl > K.r ? 2 : 1; K.m.w = w;
    if (w.sun) K.strike(.4 * x * Math.max(.15, K.share(w.sun)));
    if (w.rain) { const g = TT.reduce((s, t) => s + (TROOPS[t].line === w.rain ? Math.max(0, (K.B.t0[t] || 0) - (K.mine[t] || 0)) : 0), 0); if (g > 0) K.m.healed = (K.m.healed || 0) + raiseN(K, g * .07 * x * K.pw); }
    if (K.at(5) && w.frost) { const big = bigLine(K); if (COUNTER[big] && COUNTER[big][w.frost]) K.hit(.012 * x, { line: big }); }
    if (K.r % 3 === 0) K.act('The Weather Turns', () => w, `sun on the ${w.sun || 'empty terrace'}, rain on the ${w.rain || 'empty terrace'}, frost on the ${w.frost || 'empty terrace'}`, { quiet: true });
  },
  hit(K, e) {
    const inc = K.incoming(e), by = {}, f = .22 * Math.min(1.4, K.pw) * (K.m.dbl > K.r ? 1.6 : 1), fr = K.m.w && K.m.w.frost;
    for (const t in inc) { const l = TROOPS[t].line; by[l] = (by[l] || 0) + inc[t]; if (l === fr) inc[t] *= 1 - Math.min(.8, f); }
    K.m.hurt = Object.keys(by).sort((a, b) => by[b] - by[a])[0] || null;
  },
  sum: K => `The weather turned ${K.r + 1} times, ${F(K.m.healed || 0)} healed by rain`,
});
defSig('ravi', {
  name: 'Torch Seam', icon: '🔥', tag: 'Hex cutter', tags: ['hexes', 'city', 'breaker'],
  short: 'Every weakness on the enemy is a seam. While any hex lies on them, his torch cuts through each round, harder for every hex. Gates count as a seam; with none, he scores one himself.',
  tiers: {
    1: 'Cuts every round the enemy carries a hex, deeper for each. Against cities the gate is a seam. Idle 2 rounds, he scores a seam (expose).',
    3: 'Each cut leaves slag: the enemy is exposed for 2 rounds.',
    5: 'A cut through 4 or more seams splits the hull: enemy morale is shaken.',
    6: 'Through the hull: against cities and guarded hosts, every cut goes twice as deep.',
  },
  start(K) { K.m.idle = 0; },
  round(K) {
    const guarded = enemyGuard(K) > 0, h = K.hexes() + (K.foeS.isCity ? 1 : 0), need = 1, deep = K.at(6) && (K.foeS.isCity || guarded) ? 2 : 1;
    if (h >= need) {
      K.m.idle = 0;
      K.act('Torch Seam', K2 => { const k = K2.hit(.012 * Math.min(6, h) * deep); if (K2.at(3)) K2.expose(.08, 2); if (K2.at(5) && h >= 4) K2.shake(8); K2.m.cuts = (K2.m.cuts || 0) + 1; return k; }, k => `cuts through ${pl(h, 'seam')} (${F(k || 0)} fall)`, { quiet: K.m.cuts > 0 });
    } else if (++K.m.idle >= 2) { K.m.idle = 0; K.act('Score the Seam', K2 => K2.expose(.08, 2), 'heats a thin spot in their line'); }
  },
  sum: K => K.m.cuts ? `Cut ${pl(K.m.cuts, 'seam')}` : 'Never found a seam',
});

defSig('sora', {
  name: 'Endless Drizzle', icon: '🌧', tag: 'Marks', tags: ['marks', 'unstoppable', 'archers'],
  short: 'The rain never lets her stop: every round she marks the enemy, and nothing can smother it. While 4 or more marks lie on them, their bowstrings are soaked and their attack falls.',
  tiers: {
    1: 'A mark on the enemy every round, never smothered. At 4+ marks the enemy\'s attack falls by {.10}.',
    3: 'From round 6 the rain doubles: 2 marks a round.',
    5: 'When an ally spends marks, the rain puts back half of them.',
    6: 'At 10 marks the cloudburst comes down: every mark is spent in one volley.',
  },
  round(K) {
    const spent = Math.max(0, (K.m.last || 0) - K.marks);
    K.act('Drizzle', K2 => { let n = K2.at(3) && K2.r >= 5 ? 2 : 1; if (K2.at(5) && spent) n += Math.ceil(spent / 2); K2.mark(n);
      if (K2.marks >= 4) K2.weaken(.1, 1);
      if (K2.at(6) && K2.marks >= 10) { const m = K2.spendMarks(); K2.m.burst = K2.hit(.006 * m); }
      return n; }, n => `${pl(n || 1, 'mark')} on the enemy (${K.marks} in all)${K.m.burst ? `, the cloudburst drops ${F(K.m.burst)}` : ''}`, { unstoppable: true, quiet: true });
    K.m.burst = 0; K.m.last = K.marks; K.gauge('Marks', K.marks);
  },
  sum: K => `Marked the enemy ${K.stats.marks} times`,
});

/* ============ UNCOMMON ============ */
defSig('zawadi', {
  name: 'Wardlight Beam', icon: '🗼', tag: 'Foresight', tags: ['foresight', 'counter', 'guard'],
  short: 'She sees the enemy\'s timed moves coming. The round one lands, the beam warns her host and it braces: damage taken falls by {.20} that round.',
  tiers: {
    1: 'Every round an enemy timed move is due, her host braces: damage taken −{.20} that round.',
    3: 'The first foreseen move of the battle is smothered by the beam.',
    5: 'With nothing foreseen, the beam sweeps the field and marks the enemy.',
    6: 'Wardlight answers: the round after enduring a foreseen move, her side fires a copy of it.',
  },
  round(K) {
    if (K.m.answer) { const ab = K.m.answer; K.m.answer = null; K.act('Wardlight Answer', K2 => K2.copyAbility(clone(K2, ab, 'Wardlight · ' + ab.name)), `the beam throws ${ab.name} back`); }
    const d = due(K);
    if (d.length) {
      const ab = d[0];
      K.act('Wardlight', K2 => { K2.guard(.2, 1); if (K2.at(3) && K2.once('blind')) { K2.silence(1); return 'blind'; } if (K2.at(6)) K2.m.answer = ab; K2.m.seen = (K2.m.seen || 0) + 1; return 'warn'; },
        x => x === 'blind' ? `the beam blinds ${ab.by || 'the enemy'}: ${ab.name} is smothered` : `the host braces for ${ab.name}`);
    } else if (K.at(5)) K.mark(1);
  },
  sum: K => K.m.seen ? `Saw ${pl(K.m.seen, 'move')} coming` : 'Nothing on the horizon',
});

defSig('juma', {
  name: 'Bait Line', icon: '🎯', tag: 'Trap', tags: ['sacrifice', 'line', 'trap'],
  short: 'He stakes out his smallest troop line as bait, giving a few up each round. When the bait breaks (or on round 5), the enemy line that preys on it falls in the pit: it takes {.30} more and their next move is held.',
  tiers: {
    1: 'Each round {.015} of the bait line is staked out (a sacrifice). When it breaks, the predator line falls in: +{.30} damage, and their next move is held.',
    3: 'The pit is staked: the predator line loses a slice of itself as it falls in.',
    5: 'Re-baited: after the pit springs, his next-smallest line becomes bait for a second pit.',
    6: 'Nothing gets through: while a pit holds, enemy troops summoned, raised or turned fall into it.',
  },
  start(K) { K.m.pits = []; K.m.used = []; bait(K); },
  round(K) {
    if (!K.m.bait) return; const now = lineN(K.mine, K.m.bait);
    if (now < K.m.b0 * .5 || K.r >= 4 + K.m.used.length * 4) { spring(K); return; }
    K.sacrifice(.015, K.m.bait);
  },
  hit(K, e) { if (!K.m.pits.length) return; const out = K.outgoing(e); for (const t in out) if (K.m.pits.includes(TROOPS[t].line)) out[t] *= 1 + .3 * K.pw; },
  summon(K, e) { if (K.at(6) && !e.ally && K.m.pits.length) K.act('Into the Pit', K2 => K2.hit(.03), 'the newcomers fall into the pit'); },
  raise(K, e) { if (K.at(6) && !e.ally && e.n > 0 && K.m.pits.length) K.act('Into the Pit', K2 => K2.hit(.03), 'the risen fall into the pit'); },
  turn(K, e) { if (K.at(6) && !e.ally && e.n > 0 && K.m.pits.length) K.act('Into the Pit', K2 => K2.hit(.03), 'turncoats fall into the pit'); },
  sum: K => K.m.pits.length ? `The ${K.m.pits.join(' and ')} fell into the pit` : 'The bait was never taken',
});
function bait(K) {
  const ls = LINES.filter(l => lineN(K.mine, l) > 0 && !K.m.used.includes(l)).sort((a, b) => lineN(K.mine, a) - lineN(K.mine, b));
  K.m.bait = ls[0] || null; K.m.b0 = K.m.bait ? lineN(K.mine, K.m.bait) : 0;
}
function spring(K) {
  const b = K.m.bait, pred = LINES.find(l => COUNTER[l] && COUNTER[l][b] && lineN(K.theirs, l) > 0) || bigLine(K);
  K.m.used.push(b); K.m.bait = null;
  K.act('The Pit', K2 => { K2.m.pits.push(pred); K2.capture('The Pit', 2); const k = K2.at(3) ? K2.hit(.04, { line: pred }) : 0; if (K2.at(5) && K2.m.used.length < 2) bait(K2); return k; },
    k => `the ${pred} line follows the ${b} bait into the pit${k ? ` (${F(k)} impaled)` : ''}`);
}
defSig('yuki', {
  name: 'Kōri Mirror', icon: '❄', tag: 'Reflect', tags: ['opening', 'reflect', 'siege'],
  short: 'Her ice walls are polished to a mirror: {.15} of the losses that strike each of her troop types are thrown back onto the same type in the enemy host. A round costing her {.10}+ cracks it for 2 rounds.',
  tiers: {
    1: 'Losses on each of her troop types are mirrored onto that type in the enemy host ({.15}). Enemy engines see their shots doubled. Heavy rounds crack it.',
    3: 'A cracking mirror sprays shards: the enemy is exposed for 3 rounds.',
    5: 'Quiet rounds (under 3% lost) refreeze a crack at once.',
    6: 'Nothing thaws: while the mirror is whole, the enemy\'s delayed effects wait a round each round.',
  },
  openName: 'Kōri Mirror', openText: 'the ice walls rise, polished to a mirror',
  open(K) { K.m.crack = -1; },
  round(K) { if (K.at(6) && !(K.m.crack >= K.r)) K.delayFoe(1); },
  hit(K, e) {
    if (K.m.crack >= K.r) return; const inc = K.incoming(e), out = K.outgoing(e), sieg = 1 + K.foeShare('siege') * 4;
    const big = TT.filter(t => (K.theirs[t] || 0) > 0).sort((a, b) => K.theirs[b] - K.theirs[a])[0]; let n = 0;
    for (const t in inc) { const r = inc[t] * .15 * K.pw * Math.min(1.6, sieg); const to = (K.theirs[t] || 0) > 0 ? t : big; if (!to || !(r > 0)) continue; out[to] = (out[to] || 0) + r; n += r; }
    K.m.ref = (K.m.ref || 0) + n;
  },
  losses(K) {
    if (K.at(5) && K.m.crack >= K.r && K.lost < .03) { K.m.crack = -1; K.log('❄', 'Mirror Refreezes', 'the ice knits together'); }
    if (!(K.m.crack >= K.r) && K.lost >= .1 * Math.max(.6, K.pw)) { K.m.crack = K.r + 2; K.act('The Mirror Cracks', K2 => { if (K2.at(3)) K2.expose(.12, 3); }, K.at(3) ? 'shards of ice fly into the enemy ranks' : 'the mirror cracks'); }
  },
  sum: K => `The mirror threw back ${F(K.m.ref || 0)}`,
});
defSig('tupaq', {
  name: 'Quipu Knots', icon: '🧶', tag: 'Knotting', tags: ['delay', 'merge', 'raise'],
  short: 'Every second round he ties a knot: a message that lands 3 rounds later. When two delayed effects on his side would land apart, he ties them together: the early one waits for the late one, and both land stronger.',
  tiers: {
    1: 'Every 2nd round a knot (a delayed strike with medicine). Two pending effects on his side are tied into one round, each {.35} stronger.',
    3: 'A knot in their cord: an enemy delayed effect due before his next knot waits for it.',
    5: 'Cut the cord: when his host falls below 40%, every knot on his side lands at once.',
    6: 'Three-strand cord: each tie binds three effects into one round.',
  },
  start(K) { K.m.kn = 0; },
  round(K) {
    if (K.r >= 1 && K.r % 2 === 1) {
      K.later(3, (K2, x) => K2.act('Quipu Knot', K3 => { K3.strike(.2 * x.amp); return raiseN(K3, K3.B.start * .008 * x.amp); }, n => `the knot is untied: the message lands${x.amp > 1 ? ' with the others' : ''} (${F(n || 0)} patched up)`, { quiet: K2.m.kn++ > 0 }), 'Quipu Knot', 'the knot is untied', '🧶');
      if (K.at(3)) { const mine = K.r + 3; if (K.O.later.some(x => x.at < mine)) K.delayFoe(1); }
    }
    const list = K.B.later.filter(x => x.at > K.r && !x.knot).sort((a, b) => a.at - b.at);
    if (list.length < 2) return; const late = list[list.length - 1], early = list.filter(x => x.at < late.at && late.at - x.at <= 3).slice(0, K.at(6) ? 2 : 1);
    if (!early.length) return;
    K.act('Tie the Knot', K2 => { for (const x of early) { x.at = late.at; x.amp += .35; x.knot = true; } late.amp += .35; late.knot = true; K2.m.ties = (K2.m.ties || 0) + 1; return early.length + 1; }, n => `${n} messages tied into one cord, landing together on round ${late.at + 1}`, { quiet: K.m.ties > 0 });
  },
  losses(K) { if (K.at(5) && K.frac < .4 && K.once('cut')) K.act('Cut the Cord', K2 => K2.hasten(9), 'every knot is cut loose at once'); },
  sum: K => `Tied ${pl(K.m.ties || 0, 'knot')}`,
});
defSig('priya', {
  name: 'Triage', icon: '⚕', tag: 'Loss shifting', tags: ['lines', 'counter', 'sacrifice'],
  short: 'She decides who is treated first. The troop line that beats the enemy\'s largest line is spared: {.60} of the losses meant for it are carried by her largest other line, and a third of those are saved outright.',
  tiers: {
    1: 'The line that counters their largest line passes {.60} of its losses to her largest other line, which takes only 65% of them.',
    3: 'Recovery tent: every third round, a few of the spared line\'s fallen return to it.',
    5: 'Two patients: her partner\'s own troop line is spared as well, though fewer of the shifted losses are saved.',
    6: 'Hard choice: once, when the spared line falls below a quarter, she sacrifices part of her largest line and more of the spared line get back up.',
  },
  start(K) { K.m.tri = 0; },
  round(K) {
    const big = bigLine(K), mine = LINES.filter(l => K.share(l) > 0);
    const p = LINES.find(l => COUNTER[l] && COUNTER[l][big] && mine.includes(l)) || mine.slice().sort((a, b) => K.share(b) - K.share(a))[0]; if (!p) return;
    const ps = [p]; if (K.at(5)) { const pd = cmdDef(partnerId(K)); if (pd && pd.spec && mine.includes(pd.spec) && pd.spec !== p) ps.push(pd.spec); }
    if (ps.join() !== (K.m.p || []).join()) { K.m.p = ps; K.act('Triage', () => ps, `the ${ps.join(' and ')} are treated first`, { quiet: K.m.tri++ > 0 }); }
    if (K.at(3) && K.r % 3 === 2) { const g = TT.reduce((s, t) => s + (ps.includes(TROOPS[t].line) ? Math.max(0, (K.B.t0[t] || 0) - K.mine[t]) : 0), 0); if (g > 0) K.m.back = (K.m.back || 0) + raiseN(K, g * .08); }
    if (K.at(6) && !K.m.cut) { const l0 = TT.reduce((s, t) => s + (TROOPS[t].line === p ? K.B.t0[t] || 0 : 0), 0); if (l0 > 0 && lineN(K.mine, p) < l0 * .25) { K.m.cut = true; const donor = LINES.filter(l => l !== p && K.share(l) > 0).sort((a, b) => K.share(b) - K.share(a))[0]; if (donor) K.act('Hard Choice', K2 => { const s = K2.sacrifice(.06, donor); return raiseN(K2, s * 1.3); }, n => `the ${donor} give way so ${F(n || 0)} of the ${p} can be saved`); } }
  },
  hit(K, e) {
    if (!K.m.p) return; const inc = K.incoming(e), f = Math.min(.66, .6 * K.pw), two = K.m.p.length > 1;
    const dest = TT.filter(t => (K.mine[t] || 0) > 0 && !K.m.p.includes(TROOPS[t].line)).sort((a, b) => K.mine[b] - K.mine[a])[0]; if (!dest) return;
    let moved = 0; for (const t in inc) if (K.m.p.includes(TROOPS[t].line)) { const m = inc[t] * f; inc[t] -= m; moved += m; }
    const keep = two ? .78 : .65; inc[dest] = (inc[dest] || 0) + moved * keep; K.stats.saved += moved * (1 - keep);
  },
  sum: K => `Spared the ${(K.m.p || ['host']).join(' and ')}; ${F(K.stats.saved)} saved outright`,
});
defSig('kofi', {
  name: 'Ngoma Cadence', icon: '🥁', tag: 'Rhythm', tags: ['rhythm', 'moves', 'copy'],
  short: 'His drums beat a bar of four. On the downbeat the host strikes in step, and every ally move that lands on it fires twice. A round costing {.10}+ breaks the rhythm and the bar starts over.',
  tiers: {
    1: 'Every 4th beat: a strike, and ally moves that land that round fire again. Heavy losses reset the bar.',
    3: 'Outnumbered, the bar shortens to 3 beats.',
    5: 'Enemy moves due on the downbeat are drowned out (smothered).',
    6: 'The host never tires; after 3 unbroken bars every beat is a downbeat for one bar.',
  },
  start(K) { K.m.beat = 1; K.m.bars = 0; if (K.at(6)) K.rest(); },
  round(K) {
    const bar = K.at(3) && K.foeN > K.n ? 3 : 4; K.m.beat++;
    const song = K.m.song > 0; if (song) K.m.song--;
    K.gauge('Beat', K.m.beat, bar);
    if (K.m.beat >= bar || song) {
      if (K.m.beat >= bar) { K.m.beat = 0; K.m.bars++; if (K.at(6) && K.m.bars % 3 === 0) K.m.song = bar; }
      K.m.down = K.r; K.m.dbl = 0;
      K.act('Downbeat', K2 => { K2.strike(.6); if (K2.at(5) && due(K2).length) K2.silence(1); }, song ? 'the war-song carries every beat' : 'the host strikes in step', { quiet: K.m.bars > 1 });
    }
  },
  move(K, e) {
    if (K.m.down !== K.r || !allyMove(K, e) || K.m.dbl >= 2) return;
    if (!e.sig && K.B.lastAb) { K.m.dbl++; K.m.combos = (K.m.combos || 0) + 1; K.copyAbility(K.B.lastAb); K.log('🥁', 'On the Beat', `${e.label} lands on the downbeat and fires again`); }
    else if (e.sig && K.B.lastAct && K.B.lastAct.K !== K) { K.m.dbl++; K.m.combos = (K.m.combos || 0) + 1; K.copy(K.B.lastAct, .6); }
  },
  losses(K) { if (K.r > 0 && K.lost >= .1 * Math.max(.6, K.pw) && K.m.beat > 0) { K.m.beat = 0; K.m.song = 0; K.log('🥁', 'Rhythm Broken', 'the drums falter; the bar starts over'); } },
  sum: K => `${pl(K.m.bars || 0, 'bar')} drummed, ${K.m.combos || 0} moves on the beat`,
});

defSig('haruki', {
  name: 'Thermal Drop', icon: '🪂', tag: 'Ally dive', tags: ['partner', 'back-line', 'meter'],
  short: 'His gliders climb a little every round. When an ally move fires, he drops out of the sky onto the enemy\'s archers and engines; the higher he climbed, the harder he lands.',
  tiers: {
    1: 'Altitude +1 each round (max 6). When an ally move fires, he dives on the enemy back line, harder for each level.',
    3: 'A dive from 5 or higher scatters the enemy: three marks on them, and their attack falls for 2 rounds.',
    5: 'He catches a thermal after landing and keeps half his height.',
    6: 'Landing on a host mid-move: if the enemy acted this round, the dive hits twice as hard.',
  },
  start(K) { K.m.alt = 0; },
  round(K) { K.m.alt = Math.min(6, K.m.alt + 1); K.m.foeMv = false; K.gauge('Altitude', K.m.alt, 6); },
  move(K, e) {
    if (!e.ally && !e.echo) { K.m.foeMv = true; return; }
    if (!allyMove(K, e) || K.m.alt < 2) return;
    const alt = K.m.alt, line = backLine(K) || undefined, x2 = K.at(6) && K.m.foeMv ? 2 : 1;
    K.act('Glider Drop', K2 => { const k = K2.hit(.028 * alt * x2, { line }); if (K2.at(3) && alt >= 5) { K2.mark(3); K2.weaken(.1, 3); } K2.m.alt = K2.at(5) ? Math.floor(alt / 2) : 0; K2.m.drops = (K2.m.drops || 0) + 1; return k; },
      k => `drops from height ${alt} onto the ${line ? line + 's' : 'enemy'} (${F(k || 0)} fall)`);
  },
  sum: K => K.m.drops ? `Dropped ${pl(K.m.drops, 'time')}` : 'Never found the moment to drop',
});

/* ============ RARE ============ */
defSig('akari', {
  name: 'Tsuki Reckoning', icon: '🌙', tag: 'Moon cycle', tags: ['cycle', 'marks', 'moves'],
  short: 'Her volleys follow the moon. Waxing, she marks; full, she looses a volley that grows with every mark; waning, the enemy weakens; new, her host hides. Every ally move turns the moon faster.',
  tiers: {
    1: 'An 8-phase moon, +1 phase a round and +1 for each ally move (up to +2 more). Full moon looses a volley that grows with marks.',
    3: 'Eclipse: a full moon in a round an enemy move is due smothers it.',
    5: 'Moon and tide: each full moon brings her side\'s delayed effects 2 rounds sooner.',
    6: 'Harvest moon: the full moon spends every mark on the enemy, and the volley kills more for each one.',
  },
  start(K) { K.m.p = 7; K.m.mv = 0; },
  move(K, e) { if (allyMove(K, e)) K.m.mv++; },
  round(K) {
    const old = K.m.p, adv = 1 + Math.min(2, K.m.mv); K.m.mv = 0; const now = old + adv; K.m.p = now % 8;
    const crossed = ph => { for (let i = old + 1; i <= now; i++) if (i % 8 === ph) return true; return false; };
    K.gauge('Phase', K.m.p, 8);
    if (crossed(4)) {
      K.act('Full Moon Volley', K2 => { const sp = K2.at(6) ? K2.spendMarks() : 0, k = K2.hit(.02 + .004 * Math.min(10, K2.marks) + .007 * Math.min(12, sp)); K2.strike(.15); if (K2.at(3) && due(K2).length) K2.silence(1); if (K2.at(5)) K2.hasten(2); K2.m.full = (K2.m.full || 0) + 1; return k; },
        k => `the full moon looses (${F(k || 0)} fall)${K.at(3) && due(K).length ? ', eclipsing their move' : ''}`);
    } else if (crossed(0)) {
      K.act('New Moon', K2 => { K2.guard(.2, 1); }, 'the host vanishes into the dark', { quiet: true });
    } else if (K.m.p >= 1 && K.m.p <= 3) K.mark(1);
    else if (K.m.p >= 5) K.weaken(.06, 1);
  },
  sum: K => `${pl(K.m.full || 0, 'full moon')}`,
});

defSig('arjun', {
  name: 'Same Anvil', icon: '⚒', tag: 'Engine', tags: ['summon', 'temp', 'city'],
  short: 'Every round his host holds its own, he forges a piece of a siege engine; a crushing round cools the forge and costs a piece. With three pieces, the Star Engine rolls out and fights to the end.',
  tiers: {
    1: 'A piece for each even round, one lost on a crushing round. Three pieces build the Star Engine: siege crews for the rest of the battle.',
    3: 'The engine fires as it rolls out; twice as hard against cities.',
    5: 'If the engine is wrecked, its pieces are salvaged: the forge restarts from one.',
    6: 'Each round the engine stands, it fires again.',
  },
  start(K) { K.m.pc = 0; },
  round(K) {
    if (!K.m.built) return; const mine = K.B.pools.filter(p => p.K === K && !p.home && !p.gone), n = mine.reduce((s, p) => s + p.n, 0);
    if (n < K.m.size * .12) { K.m.built = false; if (K.at(5)) { K.m.pc = 1; K.log('⚒', 'Engine Wrecked', 'the pieces are salvaged; the forge relights'); } else K.m.pc = -99; return; }
    if (K.at(6)) K.hit(.006 * (K.foeS.isCity ? 2 : 1));
  },
  losses(K) {
    if (K.m.built || K.m.pc < 0) return;
    if (K.lost <= Math.max(.06, K.foeLost * 1.25)) K.m.pc++; else if (K.lost > .1) K.m.pc = Math.max(0, K.m.pc - 1);
    K.gauge('Pieces', K.m.pc, 3);
    if (K.m.pc >= 3) {
      K.m.built = true; K.m.pc = 0;
      K.act('Star Engine', K2 => { K2.m.size = K2.summon(.14, 99, 'Star Engine', { line: 'siege' }); K2.m.made = (K2.m.made || 0) + 1; if (K2.at(3)) K2.hit(.03 * (K2.foeS.isCity ? 2 : 1)); return K2.m.size; }, n => `the Star Engine rolls off the anvil (${F(n || 0)} crew)`);
    }
  },
  sum: K => K.m.made ? `Built ${pl(K.m.made, 'Star Engine')}` : `Forged ${Math.max(0, K.m.pc)} of 3 pieces`,
});

defSig('neema', {
  name: 'Never Short', icon: '📋', tag: 'Stockpile', tags: ['quiet', 'morale', 'resupply'],
  short: 'Every round her side makes no move, she stocks a crate (up to 4). Crates open by themselves when something runs short: morale under 45, a troop type under a quarter, or an ally move smothered.',
  tiers: {
    1: 'Quiet rounds stock crates. A crate covers a shortfall: morale +20, a troop type under 25% refilled by {.15}, or a smothered ally move resent.',
    3: 'A quiet round with light losses stocks two crates.',
    5: 'Full stores slow the enemy: with 4 crates, their delayed effects wait a round each round.',
    6: 'The last crate is the station\'s reserve: with a crate left, the host\'s first rout is refused and the crate is spent.',
  },
  start(K) { K.m.c = 1; K.m.mv = 0; },
  move(K, e) { if (e.ally && !e.echo) K.m.mv++; },
  smother(K, e) { if (!e.ally || !(K.m.c > 0)) return; const ab = (K.S.abil || []).find(a => a.name === e.label); if (!ab) return; K.m.c--; K.m.used = (K.m.used || 0) + 1; K.act('Spare Orders', K2 => K2.copyAbility(ab), `a spare for ${ab.name} goes out`); },
  round(K) {
    if (K.r > 0 && K.m.mv === 0) { const n = K.at(3) && K.lost < .04 ? 2 : 1; K.m.c = Math.min(4, K.m.c + n); }
    K.m.mv = 0; if (K.at(5) && K.m.c >= 4) K.delayFoe(1);
    if (K.m.c > 0 && K.morale < 45) { K.m.c--; K.m.used = (K.m.used || 0) + 1; K.act('Rations', K2 => K2.cheer(20), 'a crate of rations steadies the host'); }
    if (K.m.c > 0) for (const t of TT) { const t0 = K.B.t0[t] || 0; if (t0 > 0 && (K.mine[t] || 0) < t0 * .25 && (K.mine[t] || 0) > 0) { const add = Math.min(t0 * .15 * Math.min(1.3, K.pw), K.B.start * .5 - K.B.raised); if (add < 1) break; K.m.c--; K.m.used = (K.m.used || 0) + 1; K.act('Requisition', K2 => { K2.mine[t] += add; K2.B.raised += add; K2.stats.raised += add; return add; }, `${F(add)} ${TROOPS[t].name || t} come off the supply train`); break; } }
    K.gauge('Crates', K.m.c, 4);
  },
  rout(K) { if (K.at(6) && K.m.c > 0 && K.once('reserve')) { K.m.c--; K.B.morale = Math.max(K.B.morale, 25); K.log('📋', 'Station Reserve', 'the last crate is opened; the host holds'); return true; } },
  sum: K => K.m.used ? `Opened ${pl(K.m.used, 'crate')}` : `${pl(K.m.c, 'crate')} still in store`,
});
defSig('arjan', {
  name: 'Orbital Lance Queue', icon: '🛰', tag: 'Delays', tags: ['delay', 'marks', 'pipeline'],
  short: 'From the edge of space he fires every round at the enemy\'s largest line; each shot lands 2 rounds later. If the target line has melted away by then, the shot misses. A mark on the enemy guides a shot home.',
  tiers: {
    1: 'One shot a round at the largest enemy line, landing 2 rounds later. A spent mark makes it land harder; a vanished target is a miss.',
    3: 'A guided shot (spending a mark) never misses and strikes every line.',
    5: 'The long shot: on round 1 he also fires a lance that lands on round 6, growing with every enemy move.',
    6: 'A missed lance cratters the largest line left: it is struck, and fresh enemy troops sent into it for 3 rounds are cut down.',
  },
  start(K) { K.m.f = 0; K.m.hit = 0; K.m.miss = 0; },
  round(K) {
    if (K.at(5) && K.r === 0) { K.m.long = K.later(5, (K2, x) => K2.act('The Long Shot', K3 => K3.hit(.05 * x.amp), k => `the lance falls from orbit (${F(k || 0)} fall)`), 'The Long Shot', '', '🛰'); }
    shot(K, bigLine(K));
    K.gauge('In flight', K.B.later.filter(x => x.orb).length);
  },
  move(K, e) { if (!e.ally && !e.echo && K.m.long && K.m.long.at > K.r) K.m.long.amp += .25; },
  summon(K, e) { if (!e.ally && K.m.crater && K.m.crater.until > K.r) K.act('Into the Crater', K2 => K2.hit(.03, { line: K2.m.crater.l }), 'fresh troops are cut down in the crater'); },
  raise(K, e) { if (!e.ally && e.n > 0 && K.m.crater && K.m.crater.until > K.r) K.act('Into the Crater', K2 => K2.hit(.03, { line: K2.m.crater.l }), 'the risen are cut down in the crater'); },
  sum: K => `${K.m.hit} shots landed, ${K.m.miss} missed${K.m.long ? '' : ''}`,
});
function shot(K, line, again) {
  const n0 = lineN(K.theirs, line); if (n0 <= 0) return; K.m.f++;
  const x = K.later(2, (K2, x2) => {
    const guided = K2.marks > 0 && K2.spendMarks(1) > 0, now = lineN(K2.theirs, line);
    if (!guided || !K2.at(3)) { if (now < n0 * .25) { K2.m.miss++; K2.log('🛰', 'Orbital Lance · miss', `the ${line} line is gone from the target`); if (K2.at(6)) { const c = bigLine(K2); K2.m.crater = { l: c, until: K2.r + 3 }; K2.act('Crater', K3 => K3.hit(.02, { line: c }), `the lance cratters the ${c} line`, { quiet: true }); } return; } }
    K2.m.hit++;
    K2.act('Orbital Lance', K3 => K3.hit((guided ? .032 : .02) * x2.amp, guided && K3.at(3) ? {} : { line }), k => `${guided ? 'a guided lance' : 'the lance'} strikes the ${guided && K.at(3) ? 'whole host' : line + 's'} (${F(k || 0)} fall)`, { quiet: K2.m.hit > 1 });
  }, 'Orbital Lance', `the lance comes down on the ${line}s`, '🛰');
  x.orb = true;
}

defSig('chiyo', {
  name: 'Iaido Draw', icon: '🌸', tag: 'Pre-emption', tags: ['foresight', 'duel', 'risk'],
  short: 'When an enemy timed move is due, she draws in the instant before it. A clean draw cuts them and the move fizzles; a late draw leaves her host open that round. Each round she waits sharpens the next draw.',
  tiers: {
    1: 'Before each due enemy move, a draw: clean, a cut lands and the move fizzles; late, her host takes {.15} more. Waiting and partner moves sharpen her.',
    3: 'Fallen petals: after three fizzled moves, the enemy\'s strongest live move is held for the battle.',
    5: 'Riposte: every enemy signature move is answered with a cut.',
    6: 'No sheath: after a clean draw she cuts again the next round, without waiting for a move.',
  },
  start(K) { K.m.st = 0; K.m.pet = 0; },
  move(K, e) {
    if (byPartner(K, e)) K.m.edge = K.r;
    if (K.at(5) && !e.ally && e.sig && !e.echo) K.act('Riposte', K2 => K2.hit(.015), 'she answers their move with a cut', { quiet: true });
  },
  round(K) {
    if (K.m.free === K.r) K.act('Second Cut', K2 => K2.hit(.025), 'the blade never returns to the sheath', { quiet: true });
    const d = due(K); if (!d.length) { K.m.st = Math.min(4, K.m.st + 1); return; }
    const ab = d[0], edge = 1.15 + .12 * K.m.st + (K.m.edge >= K.r - 1 ? .3 : 0), won = K.duel(edge); K.m.st = 0;
    K.act('Iaido Draw', K2 => {
      if (won) { K2.hit(.03); K2.silence(1); K2.m.pet++; K2.m.clean = (K2.m.clean || 0) + 1; if (K2.at(6)) K2.m.free = K2.r + 1; if (K2.at(3) && K2.m.pet === 3) { const a = K2.capture('Fallen Petals', 99); if (a) K2.log('🌸', 'Fallen Petals', `${a.name} is held for the battle`); } }
      else { K2.hit(.008); K2.guard(-.15, 1); }
    }, won ? `she cuts first; ${ab.name} fizzles` : `the draw is late; ${ab.name} lands on an open guard`);
  },
  sum: K => `${pl(K.m.clean || 0, 'clean draw')}`,
});
defSig('mosi', {
  name: 'Iron Beetle Hold', icon: '🪲', tag: 'Carrier', tags: ['position', 'withdraw', 'lines'],
  short: 'The Iron Beetle carries part of one troop line in its hull, the line the enemy\'s largest line beats. Those inside cannot be hurt. Every second round they burst out at the line they beat, and a fresh group climbs in.',
  tiers: {
    1: 'Every 2nd round {.08} of his most threatened line rides inside, then bursts out at the line it beats. The hull blunts blows ({.10} less damage).',
    3: 'Ram: a burst aimed at the enemy\'s largest line hits twice as hard.',
    5: 'Repairs on the move: troops riding inside patch up a few of their fallen.',
    6: 'Double hull: the Beetle carries two lines at once.',
  },
  start(K) { K.m.outs = 0; },
  round(K) {
    K.guard(.1, 1); if (K.r % 2 !== 0) return;
    for (const l of (K.m.in || [])) { const tgt = COUNTER[l] && Object.keys(COUNTER[l])[0], ok = tgt && K.foeShare(tgt) > 0, x = K.at(3) && ok && bigLine(K) === tgt ? 2 : 1;
      K.act('Out of the Beetle', K2 => K2.hit(.025 * x, ok ? { line: tgt } : {}), k => `the ${l} burst out of the hull${ok ? ' at their ' + tgt + 's' : ''} (${F(k || 0)} fall)`, { quiet: K.m.outs++ > 0 }); }
    const big = bigLine(K), mine = LINES.filter(l => lineN(K.mine, l) > 0);
    const threat = mine.filter(l => COUNTER[big] && COUNTER[big][l]).concat(mine.slice().sort((a, b) => lineN(K.mine, a) - lineN(K.mine, b)));
    const pick = [...new Set(threat)].slice(0, K.at(6) ? 2 : 1); K.m.in = pick; let n = 0;
    for (const l of pick) { const ln = lineN(K.mine, l); if (ln > 0) n += K.withdraw(Math.min(.6, K.B.start * .08 / pick.length / ln), 2, l); if (K.at(5)) { const g = TT.reduce((s, t) => s + (TROOPS[t].line === l ? Math.max(0, (K.B.t0[t] || 0) - K.mine[t]) : 0), 0); if (g > 0) raiseN(K, g * .03); } }
    if (n > 0) K.log('🪲', 'Into the Beetle', `${F(n)} of the ${pick.join(' and ')} climb inside`);
  },
  sum: K => `The Beetle burst open ${pl(K.m.outs, 'time')}`,
});
defSig('inkasisa', {
  name: 'Condor Takes the Soul', icon: '🦅', tag: 'Soul carrier', tags: ['smother', 'capture', 'morale'],
  short: 'Every third round the condors\' shadow passes over the enemy and smothers their next move. Any enemy move smothered or held by anyone is carried off by the condors for good, and each soul taken costs them blood.',
  tiers: {
    1: 'Rounds 2, 5, 8…: the shadow smothers their next move. Enemy moves smothered or held by any kit are held for the battle; each one strikes them.',
    3: 'They respect her: every soul taken shakes enemy morale.',
    5: 'Each soul taken brings the next shadow a round sooner.',
    6: 'The condor king: at three souls the whole flock dives on the enemy\'s largest line.',
  },
  start(K) { K.m.next = 1; K.m.souls = 0; },
  round(K) {
    if (K.r >= K.m.next) { K.m.next = K.r + 3; K.act('Condor Shadow', K2 => { K2.silence(1); K2.hit(.012); }, 'a shadow passes over the enemy, talons first', { quiet: K.m.souls > 0 }); }
    for (const [ab, c] of K.O.captured) if (c.K !== K && c.until < 900) { c.until = 999; c.free = null; take(K, ab); }
  },
  smother(K, e) { if (e.ally || e.sig) return; const ab = (K.foeS.abil || []).find(a => a.name === e.label); if (!ab || K.O.captured.has(ab)) return; K.O.captured.set(ab, { until: 999, K, label: 'Carried Off' }); take(K, ab); },
  sum: K => K.m.souls ? `The condors carried off ${pl(K.m.souls, 'move')}` : 'No soul was taken',
});
function take(K, ab) {
  K.m.souls++;
  K.act('Soul Taken', K2 => { K2.hit(.035); if (K2.at(3)) K2.shake(8); if (K2.at(5)) K2.m.next = Math.max(K2.r + 1, K2.m.next - 1); if (K2.at(6) && K2.m.souls === 3) K2.hit(.08, { line: bigLine(K2) }); }, `the condors carry ${ab.name} away for good`);
}
defSig('lakshmi', {
  name: 'Belt Ledger', icon: '💎', tag: 'Shop', tags: ['currency', 'summon', 'raise'],
  short: 'Every 4% of the enemy host that falls is a gem in her ledger. She spends them on whatever the moment needs: buying back her fallen, hiring mercenaries, or paying off a move that is about to land.',
  tiers: {
    1: 'Gems from enemy fallen. Below 60%: 2 buy back fallen. With an enemy move due: 3 pay it off (smothered). Otherwise 4 hire mercenaries for 3 rounds.',
    3: 'Resale: when her side\'s temporary troops leave, she sells their kit for a gem.',
    5: 'Interest: every second round, unspent gems earn one more for every three held, up to 8.',
    6: 'Half the belt: with 6+ gems, a purchase is made twice.',
  },
  start(K) { K.m.g = 0; K.m.got = 0; K.m.pools = new Set(); },
  losses(K) {
    const have = Math.floor(K.slain / Math.max(1, K.B.themStart) / .04); if (have > K.m.got) { K.m.g += have - K.m.got; K.m.got = have; }
    if (K.at(3)) for (const p of K.B.pools) if (!K.m.pools.has(p) && p.until <= K.r + 1) { K.m.pools.add(p); K.m.g++; K.m.sold = (K.m.sold || 0) + 1; }
    if (K.at(5) && K.r % 2 === 1) K.m.g = Math.min(8, K.m.g + Math.floor(K.m.g / 3));
    K.gauge('Gems', K.m.g, 8);
  },
  round(K) {
    const twice = K.at(6) && K.m.g >= 6 ? 2 : 1; let what = null, cost = 0;
    if (K.frac < .6 && K.m.g >= 2) { what = 'buy'; cost = 2; } else if (due(K).length && K.m.g >= 3) { what = 'pay'; cost = 3; } else if (K.m.g >= 4) { what = 'hire'; cost = 4; }
    if (!what) return; K.m.g -= cost; K.m.buys = (K.m.buys || 0) + 1;
    K.act({ buy: 'Buy Back', pay: 'Pay Off', hire: 'Mercenaries' }[what], K2 => { let n = 0; for (let i = 0; i < twice; i++) { if (what === 'buy') n += raiseN(K2, K2.B.start * .035); else if (what === 'pay') K2.silence(1); else n += K2.summon(.06, 3, 'Belt Mercenaries'); } return n; },
      n => what === 'buy' ? `${F(n || 0)} of her fallen are bought back` : what === 'pay' ? 'their next move is paid off' : `${F(n || 0)} mercenaries sign on`);
  },
  sum: K => K.m.buys ? `${pl(K.m.buys, 'purchase')}, ${pl(K.m.g, 'gem')} left` : `${pl(K.m.g, 'gem')} unspent`,
});
defSig('takeshi', {
  name: 'Airlock Purge', icon: '🚪', tag: 'Purge', tags: ['boons', 'temp', 'cycle'],
  short: 'Nothing comes in without asking. Every third round the airlock cycles and vents: every boon the enemy raised and every temporary company they gained since the last cycle is blown out.',
  tiers: {
    1: 'Rounds 3, 6, 9…: enemy boons since the last cycle end and their new summons and turncoats leave; each one vented exposes them.',
    3: 'Vacuum: each vent also pulls some of the enemy host out with it.',
    5: 'Pressure door: each thing vented braces his host ({.06} less damage for 2 rounds).',
    6: 'Emergency cycle: whenever the enemy raises two boons in one round, the airlock vents at once.',
  },
  start(K) { K.m.last = -1; K.m.seen = new Set(); K.m.v = 0; },
  move(K, e) { if (!K.at(6) || e.ally) return; const n = K.O.buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && b.from === K.r && b.until > K.r).length; if (n >= 2 && K.m.last < K.r) vent(K, true); },
  losses(K) { if (K.r % 3 === 2) vent(K); },
  sum: K => K.m.v ? `Vented ${pl(K.m.v, 'arrival')}` : 'Nothing came in',
});
function vent(K, emer) {
  const since = K.m.last; K.m.last = K.r;
  const boons = K.O.buf.filter(b => !b.hex && !b.stolen && (b.k === 'atk' || b.k === 'guard') && b.from > since && b.until > K.r + 1);
  const pools = K.O.pools.filter(p => !p.gone && !K.m.seen.has(p)); for (const p of K.O.pools) K.m.seen.add(p);
  const n = boons.length + pools.length; if (!n) { if (!emer) K.act('Airlock Cycles', K2 => K2.guard(.15, 2), 'the airlock cycles empty; the doors stay braced', { quiet: true }); return; }
  K.act(emer ? 'Emergency Cycle' : 'Airlock Purge', K2 => { for (const b of boons) b.until = K2.r + 1; for (const p of pools) p.until = K2.r + 1; K2.m.v += n; K2.expose(.08 * Math.min(4, n), 2); if (K2.at(3)) K2.hit(.015 * Math.min(4, n)); if (K2.at(5)) K2.guard(.06 * Math.min(4, n), 2); return n; },
    `${pl(n, 'arrival')} blown out of the airlock`);
}
/* ============ EPIC ============ */
defSig('nyokabi', {
  name: 'Station Shield', icon: '🛡', tag: 'Line shield', tags: ['line', 'charge', 'partner'],
  short: 'Her shield projector covers one troop line, always the one hit hardest last round, and soaks {.35} of its losses into a charge. When her partner moves, it opens over every line for that round.',
  tiers: {
    1: 'The hardest-hit line takes {.35} less, the soaked losses building charge. A partner move spreads the shield over every line that round.',
    3: 'A full charge vents into the enemy as a shield blast.',
    5: 'Charge reflects hexes: with half a charge, every hex on her host is thrown back.',
    6: 'Five stations: the shield covers the two hardest-hit lines.',
  },
  start(K) { K.m.ch = 0; K.m.lines = [LINES.find(l => K.share(l) > 0 && K.foeShare(l === 'spear' ? 'archer' : l === 'archer' ? 'rider' : 'spear') > .2) || LINES.find(l => K.share(l) > 0)]; },
  move(K, e) { if (byPartner(K, e)) K.m.all = K.r; },
  round(K) {
    const max = K.B.start * .08;
    if (K.at(3) && K.m.ch >= max) K.act('Shield Vent', K2 => { K2.m.ch = 0; K2.m.vents = (K2.m.vents || 0) + 1; return K2.hit(.04); }, k => `the generator vents (${F(k || 0)} fall)`);
    if (K.at(5) && K.m.ch >= max / 2 && K.B.buf.some(b => b.hex && b.until > K.r)) K.act('Shield Mirror', K2 => { K2.m.ch -= max / 2; return K2.reflectHexes(); }, n => `${pl(n || 0, 'hex')} thrown back`);
    K.gauge('Charge', 100 * K.m.ch / max, 100);
  },
  hit(K, e) {
    const inc = K.incoming(e), all = K.m.all === K.r, f = .35 * Math.min(1.4, K.pw) * (all ? .7 : 1), by = {};
    for (const t in inc) { const l = TROOPS[t].line; by[l] = (by[l] || 0) + inc[t]; if (all || K.m.lines.includes(l)) { const s = inc[t] * f; inc[t] -= s; K.m.ch += s; K.stats.saved += s; } }
    const next = Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, K.at(6) ? 2 : 1);
    if (next.length && next.join() !== K.m.lines.join()) { K.m.lines = next; K.m.shift = (K.m.shift || 0) + 1; if (K.m.shift <= 3) K.log('🛡', 'Shield Shift', `the shield swings to the ${next.join(' and ')}`); }
  },
  sum: K => `The shield soaked ${F(K.stats.saved)}${K.m.vents ? `, vented ${pl(K.m.vents, 'time')}` : ''}`,
});

defSig('raiden', {
  name: 'Thunder Follows', icon: '⚡', tag: 'Strikes→Morale', tags: ['strikes', 'morale', 'opening'],
  short: 'Lightning first, then thunder: every strike his side makes rolls back as thunder the next round, shaking the enemy\'s nerve. He opens the battle with a lightning charge.',
  tiers: {
    1: 'He opens with a charge. Each strike or burst by his side returns next round as thunder: enemy morale falls for every bolt.',
    3: 'He counts the bolts: every fifth bolt of his side calls a lightning charge of his own.',
    5: 'Below 30 enemy morale he becomes the Thunder: each roll also cuts down the enemy.',
    6: 'The storm feeds itself: each thunderclap is also a strike, and so rolls once more.',
  },
  openName: 'Lightning Charge', openText: 'the riders hit like lightning',
  start(K) { K.m.charges = 0; },
  open(K) { K.strike(.25); },
  strike(K, e) { if (e.ally && !K.m.inThunder) K.m.bolts = (K.m.bolts || 0) + 1; },
  move(K, e) { if (allyMove(K, e) && !e.sig && e.fx === 'burst') K.m.bolts = (K.m.bolts || 0) + 1; },
  round(K) {
    const b = Math.min(5, K.m.bolts || 0), fromStorm = K.m.storm && b === 1; K.m.bolts = 0; K.m.storm = false; if (!b) return;
    K.m.count = (K.m.count || 0) + b; if (K.at(3) && K.m.count >= 5) { K.m.count -= 5; K.act('Lightning Charge', K2 => K2.strike(.25), 'the fifth bolt calls the riders in again', { quiet: K.m.charges++ > 0 }); }
    K.act('Thunder', K2 => {
      K2.m.inThunder = true; K2.shake(5 * b);
      if (K2.at(5) && K2.foeMorale < 30 && !K2.formName) K2.form('The Thunder', 'they say he is the thunder');
      if (K2.formName) K2.hit(.006 * b);
      if (K2.at(6) && !fromStorm) { K2.strike(.04 * b); K2.m.bolts = 1; K2.m.storm = true; }
      K2.m.inThunder = false; K2.m.rolls = (K2.m.rolls || 0) + 1;
    }, b === 1 ? 'a bolt of thunder rolls over the enemy' : `${b} bolts of thunder roll over the enemy`, { quiet: K.m.rolls > 0 });
  },
  sum: K => `${pl(K.m.rolls || 0, 'thunderclap')}`,
});

defSig('anahi', {
  name: 'Moon Prayers', icon: '🌕', tag: 'Ledger', tags: ['delay', 'raise', 'silence'],
  short: 'Every round she offers a prayer shaped by that round: for healing after heavy losses, for silence after enemy moves, for calm otherwise. At moonrise (round 6) every prayer is answered at once.',
  tiers: {
    1: 'A prayer per round (healing, silence or calm). At moonrise on round 6 all are answered: fallen rise, enemy moves are smothered, morale returns.',
    3: 'If her host falls below 40% before moonrise, the moon rises at once.',
    5: 'After moonrise the moon stays up: each new prayer is answered the round it is made, at half.',
    6: 'Eclipse: at moonrise, prayers for silence also hold the enemy\'s strongest move for 3 rounds.',
  },
  start(K) { K.m.pr = []; K.m.x = K.later(5, K2 => moonrise(K2), 'Moonrise', 'the moon clears the ridge', '🌕'); },
  move(K, e) { if (!e.ally && !e.echo) K.m.foeMv = true; },
  losses(K) {
    const p = K.lost >= .06 ? 'healing' : K.m.foeMv ? 'silence' : 'calm'; K.m.foeMv = false;
    if (K.m.up && K.at(5)) { answer(K, [p], .5); return; }
    if (K.m.up) return;
    K.m.pr.push(p); K.gauge('Prayers', K.m.pr.length);
    if (K.at(3) && K.frac < .4 && !K.m.up) K.m.x.at = K.r + 1;
  },
  sum: K => K.m.up ? `The moon answered ${pl(K.m.ans || 0, 'prayer')}` : `${pl(K.m.pr.length, 'prayer')} unanswered`,
});
function moonrise(K) {
  if (K.m.up) return; K.m.up = true; const pr = K.m.pr.slice(); K.m.pr = [];
  K.act('Moonrise', K2 => answer(K2, pr, 1), x => x ? `${pl(pr.length, 'prayer')} answered: ${x}` : 'the moon rises on an empty ledger');
}
function answer(K, pr, f) {
  const c = { healing: 0, silence: 0, calm: 0 }; for (const p of pr) c[p]++; K.m.ans = (K.m.ans || 0) + pr.length;
  const parts = [];
  if (c.healing) { const n = raiseN(K, K.B.start * .03 * c.healing * f); parts.push(`${F(n)} wake healed`); }
  if (c.silence) { K.silence(Math.max(1, Math.min(3, Math.round(c.silence * f)))); parts.push(`${Math.min(3, c.silence)} enemy moves hushed`); }
  if (c.calm) { K.cheer(6 * c.calm * f); K.guard(.04 * Math.min(4, c.calm) * f, 2); parts.push('calm settles'); }
  if (K.at(6) && c.silence && f >= 1) { const a = K.capture('Eclipse', 3); if (a) parts.push(`${a.name} is held in the eclipse`); }
  return parts.join(', ');
}

defSig('devraj', {
  name: 'Chosen Losses', icon: '⛴', tag: 'Sacrifice', tags: ['sacrifice', 'fallen', 'partner'],
  short: 'He never loses a ship he did not choose to lose. Every third round he sends a fireship: some of his own host burn with it, and the blaze kills far more of the enemy. Chosen losses never shake morale.',
  tiers: {
    1: 'Rounds 3, 6, 9…: {.035} of his host are spent as a fireship that strikes the enemy far harder.',
    3: 'The burning wreck leaves the enemy exposed for 2 rounds.',
    5: 'Broadside: ally moves in a fireship round fire twice.',
    6: 'The flagship: the first time his host falls below 20%, it rams the enemy and his host refuses one rout.',
  },
  round(K) {
    if (K.r % 3 !== 2) return; K.m.fire = K.r; K.m.dbl = 0;
    K.act('Fireship', K2 => { const s = K2.sacrifice(.035 * Math.min(1.3, K2.pw)), k = K2.hit(.08); if (K2.at(3)) K2.expose(.1, 2); K2.m.ships = (K2.m.ships || 0) + 1; K2.m.spent = (K2.m.spent || 0) + s; return { s, k }; }, x => `${F(x ? x.s : 0)} sail in fire; ${F(x ? x.k : 0)} of the enemy burn`);
  },
  move(K, e) { if (K.at(5) && K.m.fire === K.r && allyMove(K, e) && !e.sig && K.m.dbl < 2 && K.B.lastAb) { K.m.dbl++; K.copyAbility(K.B.lastAb); } },
  losses(K) { if (K.at(6) && K.frac < .2 && K.once('flag')) K.act('Flagship Rams', K2 => { K2.noRout(1); return K2.hit(.12); }, k => `the flagship rams their line (${F(k || 0)} fall)`); },
  sum: K => K.m.ships ? `${pl(K.m.ships, 'fireship')}, ${F(K.m.spent)} chosen losses` : 'No ship was spent',
});

defSig('fumiko', {
  name: 'Kagenui Stitch', icon: '🪡', tag: 'Pin', tags: ['marks', 'capture', 'hexes'],
  short: 'Each round she pins a needle (a mark) into the enemy\'s shadow. At two needles she pulls the thread: the enemy\'s strongest move is pinned. If her needles are pulled out or she loses {.09} in a round, the thread snaps.',
  tiers: {
    1: 'A mark each round. At 2 she pins the strongest enemy move, and it bleeds (exposed). It frees if their marks drop below 2 or she loses heavily.',
    3: 'Backward thread: a snapped thread unwinds slowly; the move stays pinned as many rounds again as it was held.',
    5: 'At 5 needles she pins a second shadow.',
    6: 'A thread that holds 4 rounds pulls the body: the pinned move fires once for her side.',
  },
  start(K) { K.m.pins = []; },
  round(K) {
    K.mark(1);
    if (K.at(3)) for (const p of K.m.pins) if (!p.back && !K.O.captured.has(p.ab) && K.r - p.at > 0) { p.back = true; if (captureAb(K, p.ab, 'Backward Thread', K.r - p.at)) K.log('🪡', 'Backward Thread', `${p.ab.name} stays pinned while the thread unwinds`); }
    K.m.pins = K.m.pins.filter(p => K.O.captured.has(p.ab));
    if (K.m.pins.length) K.expose(.12, 1);
    if (K.at(6)) for (const p of K.m.pins) if (!p.pulled && K.r - p.at >= 4) { p.pulled = true; K.act('The Shadow Pulls', K2 => K2.copyAbility(clone(K2, p.ab, 'Shadow · ' + p.ab.name)), `${p.ab.name} answers to the stitcher`); }
    const want = K.at(5) && K.marks >= 5 ? 2 : K.marks >= 2 ? 1 : 0;
    if (K.m.pins.length < want) {
      const ab = live(K)[0]; if (!ab) return; const thr = K.pw * .09;
      K.act('Shadow Stitch', K2 => captureAb(K2, ab, 'Shadow Stitch', 99, MB => MB.other.marks < 2 || (MB.lostR || 0) / Math.max(1, MB.start) >= thr, 'the thread snaps'), a => a ? `${a.name} is pinned to its shadow` : 'no shadow to pin');
      K.m.pins.push({ ab, at: K.r }); K.m.n = (K.m.n || 0) + 1;
    }
    K.gauge('Needles', K.marks);
  },
  sum: K => K.m.n ? `Pinned ${pl(K.m.n, 'shadow')}` : 'No shadow pinned',
});

defSig('babajide', {
  name: 'Seven Systems Chart', icon: '🧭', tag: 'Prediction', tags: ['prediction', 'lines', 'delay'],
  short: 'Each round he names the enemy line he predicts will bleed most. A true reading lights a star on his chart and steadies the host; two misses in a row dim one. Four stars complete the chart.',
  tiers: {
    1: 'Each round he names an enemy line. Hit: a star (+{.08} attack, 3 rounds); two misses dim one. Four stars: his delays land at once and morale floods back.',
    3: 'A true reading also marks the enemy twice.',
    5: 'Taught half the navigators: an ally move in a round he misses rescues the reading.',
    6: 'He names two lines; either one bleeding most lights the star, and the chart can be completed again.',
  },
  start(K) { K.m.lit = 0; K.m.miss = 0; K.m.done = 0; },
  move(K, e) { if (K.at(5) && allyMove(K, e)) K.m.mv = K.r; },
  round(K) {
    K.m.snap = {}; for (const l of LINES) K.m.snap[l] = lineN(K.theirs, l);
    const ls = LINES.filter(l => K.m.snap[l] > 0); if (!ls.length) { K.m.named = null; return; }
    const score = l => K.m.snap[l] * (1 + LINES.reduce((s, m) => s + K.share(m) * ((COUNTER[m] && COUNTER[m][l]) ? .5 : 0), 0));
    const sorted = ls.slice().sort((a, b) => score(b) - score(a)); const guess = K.rand() < .15 ? ls[Math.floor(K.rand() * ls.length)] : (K.m.lastTop && ls.includes(K.m.lastTop) ? K.m.lastTop : sorted[0]);
    K.m.named = K.at(6) ? [...new Set([guess, sorted[0], sorted[1]].filter(Boolean))].slice(0, 2) : [guess];
  },
  losses(K) {
    if (!K.m.named || (K.m.done >= 1 && !K.at(6))) return;
    const lost = {}; for (const l of LINES) lost[l] = Math.max(0, (K.m.snap[l] || 0) - lineN(K.theirs, l));
    const top = LINES.slice().sort((a, b) => lost[b] - lost[a])[0]; K.m.lastTop = lost[top] > 0 ? top : K.m.lastTop; const hit = lost[top] > 0 && K.m.named.includes(top);
    if (hit || (K.at(5) && K.m.mv === K.r)) {
      K.m.miss = 0; K.m.lit++; K.rally(.08, 3); if (K.at(3)) K.mark(2);
      K.log('✦', 'Star Lit', `the ${top} bleed as foretold (${K.m.lit} of 4)`);
      if (K.m.lit >= 4) { K.m.lit = 0; K.m.done++; K.act('Chart Complete', K2 => { K2.amplify(.5); K2.hasten(9); K2.cheer(30); K2.rally(.2, 3); }, 'the chart is complete: every course comes true at once'); }
    } else if (++K.m.miss >= 2) { K.m.miss = 0; if (K.m.lit > 0) { K.m.lit--; K.log('✦', 'Star Dims', `the ${K.m.named.join(' or ')} did not bleed most`); } }
    K.gauge('Stars', K.m.lit, 4);
  },
  sum: K => K.m.done ? `Completed ${pl(K.m.done, 'chart')}` : `${K.m.lit} of 4 stars lit`,
});
defSig('zuberi', {
  name: 'Second Take', icon: '⏱', tag: 'Re-fight', tags: ['tempo', 'chance', 'haste'],
  short: 'He rides so fast that time runs slow for him: every second round he fights the round twice and keeps the better result, his losses from one take and the enemy\'s from the other.',
  tiers: {
    1: 'Rounds 2, 4, 6…: the round is fought twice; his host keeps the lighter of its two losses and the enemy the heavier.',
    3: 'Time runs faster on his side: each re-fought round brings his delayed effects a round sooner.',
    5: 'Clean take: if both halves of a re-fight came out better, the enemy is shaken.',
    6: 'He chooses the round: an enemy move fired outside a re-fight makes the next round a second take.',
  },
  move(K, e) { if (K.at(6) && !e.ally && !e.echo && K.r % 2 !== 1) K.m.pick = K.r + 1; },
  hit(K, e) {
    if (!(K.r % 2 === 1 || K.m.pick === K.r) || K.r < 1) return;
    const p = Math.min(1.2, Math.max(.8, K.pw)), a = .45 + K.rand() * .6, b = .9 + K.rand() * .6, ga = Math.min(1, a / p), gb = Math.max(1, b * p);
    const inc = K.incoming(e), out = K.outgoing(e); for (const t in inc) inc[t] *= ga; for (const t in out) out[t] *= gb;
    K.m.takes = (K.m.takes || 0) + 1;
    K.act('Second Take', K2 => { if (K2.at(3)) K2.hasten(1); if (K2.at(5) && ga < 1 && gb > 1) K2.shake(6); }, `the round is fought twice: ${Math.round((1 - ga) * 100)}% fewer losses, ${Math.round((gb - 1) * 100)}% more dealt`, { quiet: K.m.takes > 1 });
  },
  sum: K => `${pl(K.m.takes || 0, 'round')} fought twice`,
});
defSig('kenji', {
  name: 'Sunspear Games', icon: '🏅', tag: 'Contest', tags: ['contest', 'moves', 'morale'],
  short: 'The battle is his tournament. Round 2: the javelin (out-kill them). Round 4: the footrace (more moves made). Round 6: endurance (higher morale). Each win brings a prize; all three crown him champion.',
  tiers: {
    1: 'Three events, each with a prize: a javelin strike, a sprint that hastens, an endurance rally against fatigue. All three: their best move is held.',
    3: 'Three summers: a lost event is run again the next round.',
    5: 'The crowd roars at every win: enemy morale falls.',
    6: 'Rival\'s challenge: on round 8, short of the crown, he duels their leader; a win counts every lost event as won.',
  },
  start(K) { K.m.won = 0; K.m.ev = 0; K.m.retry = null; },
  round(K) {
    const sched = { 1: 0, 3: 1, 5: 2 };
    if (K.at(6) && K.r === 7 && K.m.won < 3) { const w = K.duel(1.2); K.act('Rival\'s Challenge', K2 => { if (w) { K2.m.won = 3; K2.form('Champion', 'the rival yields'); captureAb(K2, live(K2)[0], 'Champion', 99); } else K2.cheer(-8); }, w ? 'he beats their champion; the crown is his' : 'their champion holds; the crowd turns away'); return; }
    let ev = sched[K.r]; if (ev == null && K.m.retry && K.m.retry.r === K.r) ev = K.m.retry.ev; if (ev == null) return;
    const names = ['Javelin', 'Footrace', 'Endurance'];
    const win = ev === 0 ? K.foeLost >= K.lost : ev === 1 ? K.moves > K.foeMoves : K.morale > K.foeMorale;
    if (!win) { if (K.at(3) && !(K.m.retry && K.m.retry.r === K.r)) K.m.retry = { r: K.r + 1, ev }; K.log('🏅', names[ev] + ' · lost', 'the enemy takes the event'); return; }
    K.m.won++;
    K.act(names[ev], K2 => {
      if (ev === 0) K2.hit(.07); else if (ev === 1) { K2.hasten(2); K2.strike(.5); } else { K2.cheer(15); K2.rally(.18, 3); K2.rest(); }
      if (K2.at(5)) K2.shake(6);
    }, ['the javelin lands', 'first across the line', 'still standing at the end'][ev]);
    if (K.m.won === 3) K.act('Champion of the Games', K2 => { K2.form('Champion', 'three summers running'); return captureAb(K2, live(K2)[0], 'Champion', 99); }, a => a ? `the crowd crowns him; ${a.name} is forgotten` : 'the crowd crowns him');
  },
  sum: K => K.m.won >= 3 ? `Champion (${K.m.won} events)` : `${K.m.won} of 3 events won`,
});

/* ============ LEGENDARY ============ */
defSig('inti', {
  name: 'Sun Ultimatum', icon: '☀', tag: 'Ultimatum', tags: ['delay', 'morale', 'win'],
  short: 'He lights a sun over the field and offers terms. Each round it climbs, the enemy\'s nerve fails; on round 5 it falls on them. If their morale breaks below 25 first, they accept terms and yield the field.',
  tiers: {
    1: 'A sun that lands on round 5, shaking the enemy each round it climbs. Enemy morale under 25 before it lands: they yield.',
    3: 'Every ally move feeds the sun: it lands harder.',
    5: 'Sunfall blinds: the enemy\'s next two moves are smothered.',
    6: 'Suns between the stars: when the first falls, a second is lit, landing in 2 rounds.',
  },
  openName: 'Sun Ultimatum', openText: 'a sun is lit over the field; terms are offered',
  open(K, echo) { if (K.m.sun && K.m.sun.at > K.r) { K.m.sun.amp += .3; return; } lightSun(K, 4); },
  move(K, e) { if (K.at(3) && allyMove(K, e) && K.m.sun && K.m.sun.at > K.r) K.m.sun.amp = Math.min(2.5, K.m.sun.amp + .1); },
  round(K) {
    if (!K.m.sun || K.m.sun.at <= K.r) return;
    if (!K.m.falls) K.shake(5);
    if (K.foeMorale < 25 && !K.m.won) { K.m.won = true; K.act('Terms Accepted', K2 => K2.win(), 'the enemy accepts the terms and yields the field', { unstoppable: true }); }
  },
  sum: K => K.m.won ? 'The enemy accepted terms' : `${pl(K.m.falls || 0, 'sun')} fell`,
});
function lightSun(K, rounds, amp) {
  K.m.sun = K.later(rounds, (K2, x) => K2.act('Sunfall', K3 => { const k = K3.hit(.17 * x.amp); K3.weaken(.15, 2); if (K3.at(5)) K3.silence(2); K3.m.falls = (K3.m.falls || 0) + 1; if (K3.at(6) && K3.m.falls < 2) lightSun(K3, 2, .6); return k; }, k => `the sun falls on them (${F(k || 0)} burn)`, { unstoppable: true }), 'Sun Ultimatum', 'the sun reaches its height', '☀');
  if (amp) K.m.sun.amp = amp;
}

defSig('meera', {
  name: 'Sky\'s Verdict', icon: '⚖', tag: 'Verdict', tags: ['moves', 'capture', 'copy'],
  short: 'The sky hears every enemy move. After the first, her verdict falls: their strongest move is condemned, held captive, and each time it would have fired, it fires for her side instead.',
  tiers: {
    1: 'After their first move, their strongest live move is condemned: held, and fired for her side when due. Later moves draw arrows of judgement.',
    3: 'The verdict is read aloud: enemy morale falls for every move on the record.',
    5: 'A second verdict after 4 enemy moves.',
    6: 'The sky answers at once: every delayed effect on her side lands the moment a verdict falls.',
  },
  start(K) { K.m.rec = 0; K.m.cond = []; },
  move(K, e) {
    if (e.ally || e.echo) return; K.m.rec++;
    if (K.m.cond.length && (K.m.arrows = (K.m.arrows || 0) + 1) <= 6) K.act('Arrow of Judgement', K2 => K2.hit(.02), 'the sky answers their move', { quiet: true });
    if ((K.m.rec === 1 && !K.m.cond.length) || (K.at(5) && K.m.rec === 4 && K.m.cond.length === 1)) K.m.due = true;
  },
  round(K) {
    if (K.m.due) {
      K.m.due = false; const ab = live(K)[0];
      if (ab) K.act('Verdict', K2 => { captureAb(K2, ab, 'Condemned', 99); K2.weaken(.12, 3); K2.m.cond.push({ ab, below: false }); if (K2.at(3)) K2.shake(3 * K2.m.rec); if (K2.at(6)) K2.hasten(9); return ab; }, `${ab.name} is condemned`);
    }
    for (const c of K.m.cond) {
      const t = c.ab.trig || {}; if (!K.O.captured.has(c.ab)) continue;
      const fire = (t.below || t.enemyBelow) ? (!c.below && wouldFire(K, c.ab)) : wouldFire(K, c.ab);
      if (!fire) continue; if (t.below || t.enemyBelow) c.below = true;
      K.act('The Sentence', K2 => K2.copyAbility(clone(K2, c.ab, 'Sentence · ' + c.ab.name)), `${c.ab.name} fires for the sky`);
      K.m.sent = (K.m.sent || 0) + 1;
    }
  },
  sum: K => K.m.cond.length ? `Condemned ${K.m.cond.map(c => c.ab.name).join(' and ')}${K.m.sent ? `, sentenced ${K.m.sent}×` : ''}` : 'No verdict passed',
});

defSig('hikari', {
  name: 'First Light', icon: '🌅', tag: 'Rewind', tags: ['rewind', 'raise', 'silence'],
  short: 'Once a battle, after her host\'s first crushing round, she calls the dawn and the day begins again: most of that round\'s fallen stand back up, her host\'s hexes burn away, and the enemy\'s moves of that round go quiet.',
  tiers: {
    1: 'After a round costing {.07}+: 80% of it is undone, her host is cleansed, and the enemy\'s next moves are smothered, one per move they made that round.',
    3: 'A second dawn can break later in the battle.',
    5: 'Each dawn is a new morning: every opening move on her side rises again.',
    6: 'The dawn turns back their clock too: every enemy delayed effect waits 3 more rounds.',
  },
  start(K) { K.m.dawns = 0; },
  move(K, e) { if (!e.ally && !e.echo) K.m.fm = (K.m.fmR === K.r ? K.m.fm : 0) + 1, K.m.fmR = K.r; },
  losses(K) {
    if (K.m.dawns >= (K.at(3) ? 2 : 1) || K.r < 1 || K.m.last === K.r - 1 || !(K.lost >= .07 * Math.max(.6, Math.min(1, K.pw)))) return;
    const lost = K.B.lostR, moves = K.m.fmR === K.r ? K.m.fm : 0;
    K.m.dawns++; K.m.last = K.r;
    K.act('First Light', K2 => {
      const n = raiseN(K2, lost * .8); K2.cleanse(9); if (moves) K2.silence(Math.min(3, moves));
      if (K2.at(5)) K2.refireOpeners(); const g = K2.at(6) ? K2.delayFoe(3) : 0; K2.m.back = (K2.m.back || 0) + n; return { n, g };
    }, x => `the dawn breaks again; ${F(x ? x.n : 0)} stand back up${moves ? `, ${pl(Math.min(3, moves), 'enemy move')} go quiet` : ''}${x && x.g ? `, ${pl(x.g, 'enemy plan')} set back` : ''}`);
  },
  sum: K => K.m.dawns ? `${pl(K.m.dawns, 'dawn')} called, ${F(K.m.back || 0)} restored` : 'No dawn was needed',
});

defSig('makena', {
  name: 'Five Stations Stand', icon: '🏯', tag: 'Stations', tags: ['last-stand', 'summon', 'noRout'],
  short: 'Her host holds five stations; each 14% of it that falls costs one, and each gives something as it falls: Dock reserves, a Beacon that shakes them, a Forge that arms, a Garden that heals, a Citadel that holds.',
  tiers: {
    1: 'Stations fall at 86/72/58/44/30% strength: reserves, a beacon that shakes and marks, a forge rally, a garden that heals, a citadel that cannot rout.',
    3: 'Two rounds in a row out-killing the enemy relight the last fallen station.',
    5: 'When the Forge and the Citadel fall, the last ally move fires again.',
    6: 'They have never fallen: her host refuses its first rout while two stations still stand.',
  },
  start(K) { K.m.fell = 0; K.m.good = 0; K.gauge('Stations', 5, 5); },
  rout(K) { if (K.at(6) && K.m.fell < 4 && (K.m.ref = (K.m.ref || 0) + 1) <= 1) { K.B.morale = Math.max(K.B.morale, 20); K.log('🏯', 'The Stations Hold', 'the stations have never fallen'); return true; } },
  losses(K) {
    if (K.at(3) && K.m.fell > 0 && K.m.fell < 5) { K.m.good = K.foeLost > K.lost ? K.m.good + 1 : 0; if (K.m.good >= 2) { K.m.good = 0; K.m.fell--; K.m.relit = (K.m.relit || 0) + 1; K.log('🏯', 'Station Relit', `${STATIONS[K.m.fell]} stands again`); } }
    const th = [.86, .72, .58, .44, .3];
    while (K.m.fell < 5 && K.frac < th[K.m.fell]) {
      const i = K.m.fell; K.m.fell++;
      K.act('Station Falls: ' + STATIONS[i], K2 => { STATION_FX[i](K2); if (K2.at(5) && (i === 2 || i === 4) && K2.B.lastAb) K2.copyAbility(K2.B.lastAb); }, STATION_TXT[i], { quiet: true });
    }
    K.gauge('Stations', 5 - K.m.fell, 5);
  },
  sum: K => K.m.fell >= 5 ? 'All five stations fell' : `${5 - K.m.fell} of 5 stations stood`,
});
const STATIONS = ['Dock', 'Beacon', 'Forge', 'Garden', 'Citadel'];
const STATION_TXT = ['reserves come off the docks', 'the beacon blazes into their eyes', 'the forge arms the line', 'the garden tends the wounded', 'the citadel will not yield'];
const STATION_FX = [K => K.summon(.06, 3, 'Dock Reserves'), K => { K.shake(10); K.mark(3); }, K => K.rally(.25, 3), K => raiseN(K, K.B.start * .06), K => { K.noRout(1); K.holdOn(3); K.guard(.3, 3); }];

defSig('pachak', {
  name: 'Foam Tide', icon: '🌊', tag: 'Tide', tags: ['cycle', 'temp', 'boons'],
  short: 'He walks with the tide. At flood tide (rounds 2, 6, 10…) his fallen walk back out of the sea foam to fight for two rounds. At ebb tide (rounds 4, 8…) the sea drags the enemy\'s finest boon under and it becomes his.',
  tiers: {
    1: 'Flood: a share of his fallen return as foam-walkers for 2 rounds. Ebb: the enemy\'s best boon is taken and one hex on him washed off.',
    3: 'The foam carries the enemy\'s fallen too: more walkers at every flood.',
    5: 'Spring tide: if his partner acts on a flood round, the next flood is twice as strong and lasts 3 rounds.',
    6: 'Walking ever since: on flood rounds his host cannot rout, and it stays on the field at the brink.',
  },
  move(K, e) { if (byPartner(K, e) && K.r % 4 === 1) K.m.spring = true; },
  round(K) {
    if (K.r % 4 === 1) {
      const sp = K.at(5) && K.m.spring; K.m.spring = false;
      const pool = (K.fallen + (K.at(3) ? K.slain * .5 : 0)) / Math.max(1, K.B.start), f = Math.min(.18, pool * .7) * (sp ? 2 : 1);
      if (f < .005 && !K.at(6)) return;
      K.act(sp ? 'Spring Tide' : 'Flood Tide', K2 => { const n = f > .005 ? K2.summon(f, sp ? 3 : 2, 'Foam-walkers', { raw: true }) : 0; if (K2.at(6)) { K2.noRout(1); K2.holdOn(1); } K2.m.walk = (K2.m.walk || 0) + n; return n; }, n => `${F(n || 0)} walk out of the sea foam`);
    } else if (K.r % 4 === 3) {
      K.act('Ebb Tide', K2 => { const g = K2.steal(); K2.cleanse(1); if (g) K2.m.took = (K2.m.took || 0) + 1; return g; }, g => g ? 'the ebb drags their boon under, and it washes up at his feet' : 'the ebb pulls back across the field', { quiet: K.m.ebb++ > 0 });
    }
  },
  start(K) { K.m.ebb = 0; },
  sum: K => `${F(K.m.walk || 0)} foam-walkers, ${pl(K.m.took || 0, 'boon')} taken by the ebb`,
});

defSig('vikram', {
  name: 'Vajra Unbroken', icon: '🔱', tag: 'Pierce', tags: ['pierce', 'city', 'capture'],
  short: 'Nothing holds against the thunderbolt: enemy guards keep only a third of their strength against his host. He hurls the Vajra on round 2; it returns to his hand 3 rounds later to be thrown again.',
  tiers: {
    1: 'Enemy guards are mostly pierced. The Vajra is thrown on round 2 and every 3 rounds after; it hits harder for each guard it breaks, double on walls.',
    3: 'The returning bolt strikes again on its way back.',
    5: 'Each throw shatters the enemy\'s next move (smothered), and cannot itself be smothered.',
    6: 'On the third throw he hurls it at their leader: the enemy\'s strongest move is broken for the battle.',
  },
  start(K) { K.m.th = 0; },
  hit(K, e) { const g = enemyGuard(K); if (g <= 0) return; const out = K.outgoing(e), m = (1 - g / 3) / (1 - g); for (const t in out) out[t] *= m; K.m.pierced = (K.m.pierced || 0) + 1; },
  round(K) { if (K.r === 1) throwV(K); },
  sum: K => `${pl(K.m.th, 'throw')}${K.m.pierced ? `, ${K.m.pierced} rounds through their guard` : ''}`,
});
function throwV(K) {
  const g = enemyGuard(K), wall = K.foeS.isCity ? 2 : 1; K.m.th++; const third = K.at(6) && K.m.th === 3;
  K.act(third ? 'Vajra at the Leader' : 'Vajra', K2 => {
    const k = K2.hit((.08 + g * .1) * wall); if (g > 0) K2.expose(.12, 2); if (K2.at(5)) K2.silence(1);
    const a = third ? captureAb(K2, live(K2)[0], 'Broken by the Vajra', 99) : null; return { k, a };
  }, x => `the thunderbolt strikes (${F(x ? x.k : 0)} fall)${x && x.a ? `; ${x.a.name} is broken` : ''}`, { unstoppable: K.at(5) });
  K.later(3, K2 => { if (K2.at(3)) K2.hit(.02 * wall); throwV(K2); }, 'Vajra · return', 'the bolt flies back to his hand', '🔱');
}
})();
