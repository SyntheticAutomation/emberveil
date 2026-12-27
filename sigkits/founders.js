/* Founders' signatures: the fifteen nation founders (see sigcore.js for the vocabulary) */
{
// troops of ours that leave the field this round (summons fading, turncoats leaving) are not casualties:
// battle() counts their departure in the morale step, so give that morale back
const fdLeaving = K => { K.m._leave = K.B.pools.reduce((s, p) => s + (p.K === K && !p.gone && p.until <= K.r + 1 ? p.n : 0), 0); };
const fdRefund = K => { K.m._leave = 0; };   // departures no longer cost morale (the engine leaves them out)
const fdPartnerAct = (K, e) => e.ally && e.sig && e.by !== K.id && !e.echo;

/* ---- Yi Sun-sin: the tide in the roaring strait ---- */
const yiTurn = (K, why) => {
  K.m.tide = null; K.m.wave = (K.m.wave || 0) + 1; K.m.turns++; K.m.roof = false;
  K.act('The Tide Turns', K2 => {
    const ratio = Math.max(1, K2.foeN / Math.max(1, K2.n)), n = K2.hit(Math.min(.3, .045 + .05 * (ratio - 1)));
    let wing = 0; if (K2.at(3)) for (const l of LINES) if (K2.share(l) >= .05 && K2.foeShare(l) > 0) { wing += K2.hit(.018, { line: l }); }
    K2.shake(6 + 4 * Math.min(4, ratio));
    return { n, wing, ratio };
  }, x => `${why || 'the current runs the other way'}: the crowded enemy fouls itself (${fmt(x ? x.n : 0)} lost${x && x.wing ? `, the crane's wings take ${fmt(x.wing)} more` : ''})`, { icon: '🌊' });
  if (K.at(5) && K.m.turns < 2) { K.m.roofAt = K.r + 1; yiTide(K, 4, 'the tide turns again'); }
};
const yiTide = (K, n, why) => { const w = K.m.wave || 0; K.m.tide = K.later(n, K2 => { if (K2.m.wave === w && K2.m.tide) yiTurn(K2, why); }, 'The Current Builds', 'the strait runs hard against him', '🌊'); };
defSig('yisunsin', {
  name: 'The Roaring Strait', icon: '🌊', tag: 'Tide', tags: ['outnumbered', 'delay', 'siege', 'timer'],
  short: 'His iron-roofed ships take no losses while the tide runs against him. At round 4 the tide turns and the enemy host fouls itself; the more they outnumber him, the harder.',
  tiers: {
    1: 'Iron Roofs: his siege line takes no losses until the tide turns (round 4). The turn strikes harder the more the enemy outnumbers him.',
    3: 'Crane Wing: when the tide turns, each line he fields wraps a separate blow around the matching enemy line.',
    5: 'The strait runs twice: the roofs close again and the tide turns a second time 4 rounds later.',
    6: 'Never Beaten at Sea: if his host would rout while a turn is coming, the tide turns at once and the rout is stopped.',
  },
  start(K) { K.m.turns = 0; K.m.wave = 0; K.m.roof = true; yiTide(K, 3); K.log('🌊', 'Iron Roofs', 'the turtle ships close their roofs'); },
  round(K) { if (K.m.roofAt === K.r) K.m.roof = true; },
  hit(K, e) { if (!K.m.roof) return; const inc = K.incoming(e); for (const t in inc) if (TROOPS[t].line === 'siege') { K.stats.saved += inc[t]; inc[t] = 0; } },
  rout(K) {
    if (!K.at(6) || !K.m.tide || !K.once('sea')) return false;
    K.cheer(30); yiTurn(K, 'never beaten at sea'); return true;
  },
  sum: K => K.m.turns ? `The tide turned ${K.m.turns} time${K.m.turns > 1 ? 's' : ''}` : 'The tide never turned',
});

/* ---- Subutai: lose a round on purpose, and the pursuers ride too far ---- */
const subLine = K => K.foeShare('rider') > .03 ? 'rider' : K.foeShare('archer') > .03 ? 'archer' : null;
const subLineN = (K, line) => line ? TT.reduce((s, t) => s + (TROOPS[t].line === line ? K.theirs[t] || 0 : 0), 0) : K.foeN;
const subCut = K => (K.m.cut || []).filter(b => !b.done && !b.home).reduce((s, b) => s + b.n, 0);
defSig('subutai', {
  name: 'Lured Too Far', icon: '🐎', tag: 'Over-pursuit', tags: ['losing rounds', 'rider', 'marks', 'delay', 'counterplay'],
  short: 'After every round he loses, the enemy\'s fastest troops chase too far and are cut off. They fight no more and are destroyed 3 rounds later, unless the enemy spends a move to call them back.',
  tiers: {
    1: 'Each round he loses severs a band of their riders (archers if none): out of the fight, and destroyed in 3 rounds. Each enemy move recalls one band.',
    3: 'Scouts shadow every severed band: each one marks the enemy twice.',
    5: 'Kalka: when a band is destroyed, his host takes heart and the enemy loses it.',
    6: 'Mohi: a band takes two enemy moves to recall.',
  },
  start(K) { K.m.cut = []; K.m.killed = 0; K.m.bands = 0; },
  losses(K) {
    if (K.r < 1 || K.lost <= K.foeLost || K.m.cutR === K.r) return;
    const line = subLine(K), avail = subLineN(K, line) - subCut(K); if (avail < 20) return;
    K.m.cutR = K.r;
    K.act('Lured Too Far', K2 => {
      const b = { n: avail * Math.min(.3, K2.p(.14)), line, need: K2.at(6) ? 2 : 1, done: false, home: false }; K2.m.cut.push(b); K2.m.bands++;
      if (K2.at(3)) K2.mark(2);
      K2.later(3, K3 => {
        if (b.home) return; b.done = true; const n = Math.min(b.n, subLineN(K3, b.line)); if (n < 1) return;
        K3.act('Cut Off', K4 => { const k = K4.hit(Math.min(.35, n / Math.max(1, K4.foeN)), { line: b.line || undefined, raw: true }); K4.m.killed += k; if (K4.at(5)) { K4.cheer(8); K4.shake(8); } return k; }, k => `the severed band is ridden down far from its army (${fmt(k || 0)} lost)`, { icon: '🐎' });
      }, 'Cut Off', 'the band is never seen again', '🐎');
      return Math.round(b.n);
    }, n => `${fmt(n || 0)} ${line ? line + 's' : 'pursuers'} chase the "beaten" host too far and are cut off`, { icon: '🐎' });
  },
  move(K, e) {
    if (e.ally || e.side === K.side) return;
    const b = (K.m.cut || []).find(x => !x.done && !x.home); if (!b) return;
    if (--b.need > 0) { K.log('🐎', 'Recall Sounded', `${e.label} spent; the band hears the horns but cannot break through yet`); return; }
    b.home = true; K.log('🐎', 'Recalled', `${e.label} is spent calling the cut-off band home`);
  },
  hit(K, e) { const c = subCut(K); if (c <= 0) return; const inc = K.incoming(e), f = 1 - Math.min(.5, c / Math.max(1, K.foeN)); for (const t in inc) inc[t] *= f; },
  sum: K => `${K.m.bands} band${K.m.bands === 1 ? '' : 's'} cut off, ${fmt(K.m.killed)} destroyed`,
});

/* ---- Belisarius: a small host that looks like a great one ---- */
defSig('belisarius', {
  name: 'The Envoy\'s Hunt', icon: '🦌', tag: 'Bluff', tags: ['outnumbered', 'morale', 'hex', 'risk'],
  short: 'Stages a show of strength: the bluff grows every round, faster when he is outnumbered, and drains the enemy\'s nerve. Once his host falls below 60% the bluff is called and his own men pay.',
  tiers: {
    1: 'The Bluff: grows each round (twice as fast when outnumbered) and shakes the enemy by its size. Called below 60% strength: his host loses morale.',
    3: 'Cautious Foe: while the bluff stands, the enemy holds back (attack weakened by its size).',
    5: 'The King Withdraws: if enemy morale falls below 25 while the bluff stands, the enemy yields the field.',
    6: 'Last of the Romans: once his bluff is called, the enemy must bluff in turn; theirs grows each round and breaks on their first round losing 5%+.',
  },
  start(K) { K.m.bluff = 0; K.m.up = true; K.m.hunts = 1; },
  round(K) {
    if (K.m.foeBluff > 0) { K.m.foeBluff = Math.min(7, K.m.foeBluff + 1); K.gauge('Their bluff', K.m.foeBluff, 7); }
    if (!K.m.up) return;
    K.m.bluff = Math.min(7, K.m.bluff + (K.foeN > K.n * 1.1 ? 2 : 1));
    if (K.m.bluff <= 2 && !K.m['shown' + K.m.hunts]) { K.m['shown' + K.m.hunts] = true; K.act('The Envoy\'s Hunt', K2 => K2.m.bluff, 'his riders hunt in plain sight, as if the plain were full of his men', { icon: '🦌' }); }
    K.shake(1.4 * K.m.bluff); if (K.at(3)) K.weaken(.012 * K.m.bluff, 1);
    K.gauge('Bluff', K.m.bluff, 7);
    if (K.at(5) && K.foeMorale < 25 && K.foeMorale > 0 && K.once('withdraw')) K.act('The King Withdraws', K2 => { K2.win(); }, 'the enemy believes the plain is his and yields the field', { icon: '🦌' });
  },
  losses(K) {
    if (K.m.foeBluff > 0 && K.foeLost >= .05) { const fb = K.m.foeBluff; K.m.foeBluff = -1; K.act('Their Bluff Is Called', K2 => { K2.shake(4 + 2.5 * fb); return fb; }, x => `the enemy's show of strength falls apart (a bluff of ${x})`, { icon: '🎭' }); }
    if (!K.m.up || K.frac >= .6) return;
    K.m.up = false; const b = K.m.bluff;
    K.act('The Bluff Is Called', K2 => { K2.cheer(-(4 + 2 * b)); return b; }, x => `the gaps in his line show; a bluff of ${x} costs his own men their nerve`, { icon: '🎭' });
    if (K.at(6)) K.m.foeBluff = 1;
  },
  sum: K => K.m.up ? `The bluff held (${K.m.bluff})` : `Bluff called at ${K.m.bluff}`,
});

/* ---- Sundiata: a charter written against the enemy's own habits ---- */
const SUN_LAW = {
  hex: { name: 'No Curse Shall Stand', text: 'hexes laid on his host are thrown back every round' },
  boon: { name: 'Shared Fortune', text: 'every strength the enemy raises, his host raises too' },
  burst: { name: 'Peace at the Market', text: 'in any round the enemy makes a sudden strike, his host gives a quarter less ground' },
};
const sunProclaim = K => {
  const c = K.m.count, order = Object.keys(c).sort((a, b) => c[b] - c[a]);
  const n = K.at(6) ? 3 : K.at(3) ? 2 : 1; K.m.laws = order.slice(0, n);
  K.act('The Charter Is Proclaimed', K2 => { K2.cheer(15); K2.shake(15); if (K2.at(5)) return K2.summon(.1, 3, 'The Mande clans'); return 0; },
    x => `${K.m.laws.map(l => SUN_LAW[l].name + ' (' + SUN_LAW[l].text + ')').join('; ')}${x ? `; ${fmt(x)} clansmen gather to keep it` : ''}`, { icon: '📜' });
  K.form('Mansa', `${K.by} proclaims the charter`);
};
defSig('sundiata', {
  name: 'The Charter of the Hunters', icon: '📜', tag: 'Charter', tags: ['enemy moves', 'hex', 'boons', 'counter'],
  short: 'He watches how the enemy fights. After their second move (or round 4), he proclaims a law against their favourite tool: hexes, boons or sudden strikes. The law blunts it; every breach shakes them.',
  tiers: {
    1: 'One law against what they used most: hexes thrown back, boons matched, or burst rounds blunted. Each time they break it, they lose heart.',
    3: 'The charter has a second law, against their second habit.',
    5: 'The Assembly: clansmen gather to keep the law (temporary troops for 3 rounds).',
    6: 'The Whole Charter: all three laws hold.',
  },
  start(K) { K.m.count = { boon: .1, hex: 0, burst: 0 }; K.m.seen = 0; K.m.laws = null; },
  move(K, e) {
    if (e.ally || e.side === K.side || e.echo) return;
    if (e.fx === 'rally' || e.fx === 'guard') K.m.count.boon += 1.2; else if (e.fx === 'weaken') K.m.count.hex++; else K.m.count.burst++;
    if (K.m.laws && K.m.laws.includes('burst') && (e.fx === 'burst' || e.sig)) K.m.burstR = K.r;
    K.m.seen++;
    if (K.m.laws && K.m.laws.includes(e.fx === 'rally' || e.fx === 'guard' ? 'boon' : e.fx === 'weaken' ? 'hex' : 'burst')) { K.shake(7); K.m.broken = (K.m.broken || 0) + 1; K.log('📜', 'The Law Is Broken', `${e.label} breaks the charter; their own ranks lose heart`); }
  },
  hex(K, e) { if (e.side === K.side) return; K.m.count.hex++; if (K.m.laws && K.m.laws.includes('hex') && K.m.hexR !== K.r) { K.m.hexR = K.r; K.shake(7); } },
  round(K) {
    if (!K.m.laws && (K.m.seen >= 2 || K.r >= 3)) sunProclaim(K);
    const L = K.m.laws; if (!L) return;
    if (L.includes('hex')) { const n = K.reflectHexes(); if (n) K.log('📜', 'No Curse Shall Stand', `${n} hex${n > 1 ? 'es' : ''} thrown back`); }
    if (L.includes('boon')) {
      const live = K.O.buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && b.from <= K.r && b.until > K.r), pw = Math.max(.3, K.pw);
      const a = live.reduce((x, b) => x + (b.k === 'atk' ? b.v : 0), 0), g = live.reduce((x, b) => x + (b.k === 'guard' ? b.v : 0), 0);
      if (a > 0) K.rally(Math.min(.5, a) / pw, 1); if (g > 0) K.guard(Math.min(.4, g) / pw, 1);
    }
  },
  hit(K, e) { if (K.m.burstR === K.r) { const inc = K.incoming(e); for (const t in inc) inc[t] *= .75; } },
  sum: K => K.m.laws ? `Charter: ${K.m.laws.map(l => SUN_LAW[l].name).join(', ')}${K.m.broken ? ` (broken ${K.m.broken}×)` : ''}` : 'No charter proclaimed',
});

/* ---- Yue Fei: the army that will not be shaken ---- */
const yueAxes = K => {
  const spend = K.m.resolve; K.m.resolve = 0; K.m.fired++;
  K.act('Axes at the Horses\' Legs', K2 => {
    const rid = K2.foeShare('rider'), n = rid > .02 ? K2.hit(.05 + .22 * rid, { line: 'rider' }) : K2.hit(.04, { line: 'spear' });
    if (K2.at(5)) K2.shake(spend / 3);
    return n;
  }, n => `${Math.round(spend)} resolve spent: the foot soldiers cut down ${fmt(n || 0)} ${K.foeShare('rider') > .02 ? 'riders' : 'of the front rank'}`, { icon: '🪓' });
};
defSig('yuefei', {
  name: 'Harder Than the Mountain', icon: '⛰', tag: 'Resolve', tags: ['morale', 'anti-rider', 'spender', 'duration'],
  short: 'His host feels only half the fear its losses bring; the other half is banked as Resolve. At 25 Resolve his foot soldiers cut at the legs of the enemy\'s horses.',
  tiers: {
    1: 'Losses shake his host half as much; the rest becomes Resolve. At 25, the axes strike the enemy riders (the front rank if none).',
    3: 'Loyal to the End: when his host would rout, it spends 15+ Resolve to stand, with morale equal to the Resolve spent.',
    5: 'The axes break more than legs: each strike shakes the enemy by a third of the Resolve spent.',
    6: 'Return the Rivers and Mountains: after the third strike, losses no longer shake his host at all.',
  },
  start(K) { K.m.resolve = 0; K.m.fired = 0; },
  losses(K) {
    if (K.lost <= 0) return;
    const L = K.lost * 135 * (1 - Math.min(.6, K.S.morale || 0)), keep = K.at(6) && K.m.fired >= 3 ? L : L / 2;
    K.cheer(keep); K.m.resolve += L / 2; K.gauge('Resolve', K.m.resolve, 25);
    if (K.m.resolve >= 25) yueAxes(K);
  },
  rout(K) {
    if (!K.at(3) || K.m.resolve < 15) return false;
    const r = K.m.resolve; K.m.resolve = 0;
    K.act('Loyal to the End', K2 => { K2.cheer(r + 5); return r; }, x => `the ranks refuse to break (${Math.round(x)} resolve spent)`, { icon: '⛰', unstoppable: true });
    return true;
  },
  sum: K => `${K.m.fired} axe strike${K.m.fired === 1 ? '' : 's'}`,
});

/* ---- Tomoe Gozen: a single rider worth a thousand ---- */
defSig('tomoe', {
  name: 'Worth a Thousand', icon: '🏇', tag: 'Champion', tags: ['duel', 'moves', 'capture', 'marks'],
  short: 'Every round she rides out to single combat. Each duel won takes a champion: a blow and shaken morale. A lost duel wounds her for 2 rounds. Three champions taken and the enemy\'s strongest move falls with them.',
  tiers: {
    1: 'A duel each round from round 2 (riders and archers help). Won: a blow and a shake. Lost: out 2 rounds. At 3 won, their best move is held 3 rounds.',
    3: 'Mounted archer: a lost duel still leaves an arrow in the enemy (a mark).',
    5: 'Awazu: once, when her host would rout, she holds the road and her host stands.',
    6: 'The Challenge Answered: each duel won smothers the enemy\'s next move.',
  },
  start(K) { K.m.heads = 0; K.m.out = 0; K.m.duels = 0; },
  round(K) {
    if (K.r < 1 || K.r < K.m.out) return;
    const edge = 1 + .6 * (K.share('rider') + K.share('archer'));
    K.m.duels++;
    K.act('Single Combat', K2 => {
      if (K2.duel(edge)) { K2.m.heads++; const n = K2.hit(.03); K2.shake(6); if (K2.at(6)) K2.silence(1); K2.gauge('Champions taken', K2.m.heads); return { won: true, n }; }
      K2.m.out = K2.r + 3; if (K2.at(3)) K2.mark(1); return { won: false };
    }, x => x && x.won ? `${K.by} unhorses their champion (${fmt(x.n)} fall with him)` : `${K.by} is wounded and rides back to the line`, { icon: '🏇', quiet: true });
    if (K.m.heads >= 3 && K.once('head')) K.act('Their Banner Falls', K2 => K2.capture('Leaderless', 3), ab => ab ? `with their champions gone, ${ab.name} is held captive` : 'their champions are gone', { icon: '🏇' });
  },
  rout(K) {
    if (!K.at(5) || !K.once('awazu')) return false;
    K.act('Awazu Road', K2 => { K2.cheer(30); K2.m.out = 0; }, 'she turns her horse and holds the road alone; her host stands', { icon: '🏇', unstoppable: true });
    return true;
  },
  sum: K => `${K.m.heads} champion${K.m.heads === 1 ? '' : 's'} in ${K.m.duels} duel${K.m.duels === 1 ? '' : 's'}`,
});

/* ---- Scipio Africanus: the centre bends, the wings close ---- */
const scpTop = (K, k) => LINES.filter(l => K.foeShare(l) > .05).sort((a, b) => K.foeShare(b) - K.foeShare(a)).slice(0, k);
const scpClose = (K, why) => {
  if (K.m.env) return; K.m.bend = false;
  K.act('The Wings Close', K2 => {
    const lines = scpTop(K2, K2.at(6) ? 4 : 2); K2.m.env = lines; K2.m.envUntil = K2.r + 3;
    let n = 0; if (K2.at(5) && lines.length) n = K2.hit(.03 + .15 * K2.share('rider'), { line: lines[0] });
    return { lines, n };
  }, x => `${why}: his best troops on the wings swing in around their ${x && x.lines.length ? x.lines.join(', ') : 'line'}${x && x.n ? ` (the horse returns from the chase: ${fmt(x.n)} lost)` : ''}`, { icon: '🦅' });
};
defSig('scipio', {
  name: 'Wings of Ilipa', icon: '🦅', tag: 'Double Envelopment', tags: ['tempo', 'line-target', 'enemy moves', 'risk'],
  short: 'His weak centre gives ground for two rounds, at a cost. Then his best troops on the wings close around the enemy\'s two largest lines, which take far heavier losses for 3 rounds.',
  tiers: {
    1: 'Rounds 1–2: his centre bends (he takes more losses and deals less). Round 3: the wings close on their two largest lines for 3 rounds.',
    3: 'Read the Enemy: if the enemy commits a timed move during the bend, the wings close the round after.',
    5: 'The Horse Returns: as the wings close, his riders strike the largest enveloped line.',
    6: 'Every Line Taken: the wings close around all of their lines.',
  },
  start(K) { K.m.bend = true; K.m.env = null; },
  round(K) {
    if (K.m.bend && (K.r >= 2 || K.m.early === K.r)) scpClose(K, K.r >= 2 ? 'the centre has given enough' : 'the enemy has committed');
    if (K.m.env && K.r < K.m.envUntil && K.r > 0) K.shake(5);
    if (K.m.env && K.r >= K.m.envUntil && !K.m.done) { K.m.done = true; K.log('🦅', 'The Ring Opens', 'the wings re-form'); }
  },
  move(K, e) { if (!K.at(3) || e.ally || e.side === K.side || !K.m.bend || e.opening || e.echo) return; K.m.early = K.r + 1; },
  hit(K, e) {
    const inc = K.incoming(e), out = K.outgoing(e);
    if (K.m.bend) { for (const t in inc) inc[t] *= 1.08; for (const t in out) out[t] *= .94; return; }
    if (K.m.env && K.r < K.m.envUntil) for (const t in out) if (K.m.env.includes(TROOPS[t].line)) out[t] *= 1.55;
  },
  sum: K => K.m.env ? `Enveloped their ${K.m.env.join(' and ') || 'line'}` : 'The wings never closed',
});

/* ---- Henry V: march into bowshot and make them come ---- */
defSig('henryv', {
  name: 'Within Bowshot', icon: '🏹', tag: 'Provocation', tags: ['tempo', 'archers', 'risk', 'enemy moves'],
  short: 'In round 2 he marches his line into bowshot and goads the enemy into attacking. While they are goaded, both sides bleed faster, they far more. Each round they lose more than he does, the goad holds another round.',
  tiers: {
    1: 'Goaded (3 rounds): he takes a little more damage, they take much more (more again with more archers). Rounds they lose extend the goad.',
    3: 'The Stakes: every move the goaded enemy makes runs onto sharpened stakes.',
    5: 'Mallets: after 3 goaded rounds in a row, his archers drop their bows and wade into the press.',
    6: 'Advance Again: two rounds after the goad lapses, he marches forward and goads them once more.',
  },
  start(K) { K.m.until = -1; K.m.next = 1; K.m.runs = 0; K.m.streak = 0; K.m.staked = 0; },
  round(K) {
    if (K.r === K.m.next && K.r >= K.m.until) {
      K.m.next = -1;
      K.act(K.m.runs ? 'Advance Again' : 'Advance into Bowshot', K2 => { K2.m.until = K2.r + 3; K2.m.runs++; K2.m.streak = 0; }, 'the line walks forward, replants its stakes, and the archers loose at extreme range', { icon: '🏹' });
    }
    if (K.r < K.m.until) K.gauge('Goaded', K.m.until - K.r);
  },
  losses(K) {
    if (K.r >= K.m.until) return;
    K.m.streak++;
    if (K.foeLost > K.lost && K.m.until - K.r < 3 && K.m.runs) K.m.until++;
    if (K.at(5) && K.m.streak >= 3 && K.once('mallet')) K.act('Mallets', K2 => { K2.form('Mallets', 'the archers drop their bows and wade in'); return K2.hit(.03 + .12 * K2.share('archer')); }, n => `the archers club ${fmt(n || 0)} of the struggling front ranks`, { icon: '🔨' });
    if (K.r + 1 >= K.m.until && K.at(6) && K.m.runs < 2) K.m.next = K.r + 3;
  },
  move(K, e) {
    if (!K.at(3) || e.ally || e.side === K.side || K.r >= K.m.until || e.echo || K.m.stakeR === K.r) return;
    K.m.stakeR = K.r; const n = K.hit(.015); K.m.staked += n; K.log('🏹', 'The Stakes', `${e.label} runs onto the stakes (${fmt(n)} lost)`);
  },
  hit(K, e) {
    if (K.r >= K.m.until) return; const inc = K.incoming(e), out = K.outgoing(e);
    for (const t in inc) inc[t] *= 1.1; const g = 1 + Math.max(.6, K.pw) * (.18 + .45 * K.share('archer')); for (const t in out) out[t] *= g;
  },
  sum: K => K.m.runs ? `Goaded them ${K.m.runs === 1 ? 'once' : 'twice'}` : 'Never advanced',
});

/* ---- Joan of Arc: the banner moves with the fight ---- */
const joanStep = (K, d, why) => {
  K.m.banner += d; K.gauge('Banner', K.m.banner, 3); if (d > 0) { K.cheer(6); K.shake(10); }
  if (d > 0 && K.at(3)) { const g = K.steal(); if (!g) K.mark(1); }
  if (K.m.banner >= 3) {
    K.m.banner = 1; K.m.walls++;
    K.act('The Banner Touches the Wall', K2 => { K2.shake(22); K2.expose(.2, 2); const n = K2.hit(.12); if (K2.at(6) && K2.r < 9 && !K2.m.lifted) K2.m.lifted = K2.m.walls; return n; }, n => `the line follows her standard over the wall (${fmt(n || 0)} lost, the enemy shaken and open for 2 rounds)${K.m.lifted === K.m.walls ? '; the siege is lifted' : ''}`, { icon: '⚜' });
  } else if (K.m.banner <= -3 && K.m.rallies < 2) {
    K.m.rallies++; K.m.banner = 1;
    K.act('Follow the Banner', K2 => { K2.cheer(30); K2.later(1, K3 => K3.strike(.3), 'The Host Charges', 'they run after her standard', '⚜'); }, 'she rides forward alone with the standard; the host will charge after her', { icon: '⚜' });
  }
};
defSig('joan', {
  name: 'Where the Standard Goes', icon: '⚜', tag: 'Momentum', tags: ['momentum', 'morale', 'boons', 'partner'],
  short: 'Her standard moves with the fight: forward each round her host wins, back each round it loses. At +3 it touches the wall; at −3 she rides ahead alone and the host charges after her.',
  tiers: {
    1: 'Each step forward lifts her host and shakes the enemy. The wall: a blow, a shake, the enemy opened. At −3 (twice): morale up, then a charge.',
    3: 'Every step forward takes one of the enemy\'s strongholds: their best boon, or a mark if they have none.',
    5: 'Beneath Her Banner: each signature move of her partner carries the banner one step forward.',
    6: 'Lifted in Nine Days: if the banner reaches the wall before round 10, the enemy\'s nerve keeps draining for the rest of the battle.',
  },
  start(K) { K.m.banner = 0; K.m.walls = 0; K.m.rallies = 0; },
  round(K) { if (K.m.lifted) K.shake(3); },
  losses(K) {
    if (K.foeLost > K.lost * 1.05 && K.foeLost > .005) joanStep(K, 1);
    else if (K.lost > K.foeLost * 1.05 && K.lost > .005) joanStep(K, -1);
  },
  move(K, e) { if (!K.at(5) || !fdPartnerAct(K, e) || K.m.pushed === K.r) return; K.m.pushed = K.r; joanStep(K, 1); },
  sum: K => K.m.walls ? `Reached the wall ${K.m.walls} time${K.m.walls > 1 ? 's' : ''}` : `Banner at ${K.m.banner}`,
});

/* ---- Amda Seyon: whoever climbs his mountains turns back ---- */
defSig('amdaseyon', {
  name: 'The Highland Climb', icon: '🏔', tag: 'Highlands', tags: ['turncoat', 'desert', 'attrition', 'anti-fallen', 'strikes'],
  short: 'The enemy must climb to reach him. The longer and harder they push up the slopes, the more of them turn back: every other round some fight their own ranks on the way down, then leave the field for good.',
  tiers: {
    1: 'The climb grows each round, faster when the enemy wins it. Every second round a share turns back: a round against their own side, then gone.',
    3: 'Those who turn back spread fear in their own ranks as they leave.',
    5: 'The King Charges Alone: the first time his morale falls below 40, he rides out in single combat; a win restores the host and doubles the climb.',
    6: 'Stones from the Heights: every signature blow his side lands sends stones down the slope: +2 to the climb (twice a round at most).',
  },
  start(K) { K.m.climb = 0; K.m.bands = 0; K.m.gone = 0; },
  round(K) {
    K.m.climb++; K.gauge('Climb', K.m.climb); if (K.r < 1 || K.r % 2 === 0) return;
    const f = Math.min(.06, .008 * K.m.climb);
    const n = K.act('Turned Back on the Slopes', K2 => K2.turn(f, 1, 'Turned back', { desert: true, raw: true }), x => `${fmt(x || 0)} climbers turn back down the mountain into their own ranks`, { icon: '🏔', quiet: K.m.bands > 0 });
    if (n && n > 0) { K.m.bands++; K.m.gone += n; K.m.goneR = n; }
  },
  hit(K) { fdLeaving(K); },
  losses(K) {
    fdRefund(K);
    if (K.lost > K.foeLost) K.m.climb++;
    if (K.at(3) && K.m.goneR) { K.shake(2 + 60 * K.m.goneR / Math.max(1, K.B.themStart)); K.m.goneR = 0; }
    if (K.at(5) && K.morale < 40 && K.once('alone')) K.act('The King Charges Alone', K2 => { const w = K2.duel(1.2); if (w) { K2.cheer(35); K2.m.climb *= 2; } else K2.cheer(12); return w; }, w => w ? 'he rides into the enemy alone and comes back; the host roars after him' : 'he rides out alone and is driven back, but the host has seen him', { icon: '🏔' });
  },
  strike(K, e) { if (!K.at(6) || !e.ally || K.m.stoneR === K.r && K.m.stones >= 2) return; if (K.m.stoneR !== K.r) { K.m.stoneR = K.r; K.m.stones = 0; } K.m.stones++; K.m.climb += 2; K.m.stonesT = (K.m.stonesT || 0) + 1; },
  sum: K => `${fmt(K.m.gone)} turned back${K.m.stonesT ? `, ${K.m.stonesT} stone falls` : ''}`,
});

/* ---- Moctezuma I: a dike across the lake cuts their army in two ---- */
const mocBiggest = (K, not) => LINES.filter(l => l !== not && K.foeShare(l) > .05).sort((a, b) => K.foeShare(b) - K.foeShare(a))[0] || null;
const mocRaise = (K, not) => {
  const line = mocBiggest(K, not); if (!line) return;
  K.act('The Dike Rises', K2 => { K2.m.cut = line; K2.m.until = K2.r + 3; K2.m.dikes++; return line; }, l => `a causeway-dike rises across the lake: half their ${l}s are stranded on the far side`, { icon: '🌊' });
};
const mocOpen = K => {
  const line = K.m.cut; K.m.cut = null;
  K.act('The Sluices Open', K2 => { const n = K2.hit(.03 + .2 * K2.foeShare(line), { line }); K2.shake(6); return n; }, n => `the lake pours through onto the stranded ${line}s (${fmt(n || 0)} lost)`, { icon: '🌊' });
  if (K.at(5) && K.m.dikes < 2) mocRaise(K, line);
  else if (K.at(6)) K.m.again = K.r + 2;
};
defSig('moctezuma', {
  name: 'The Dike of the Lake', icon: '🌊', tag: 'Partition', tags: ['line-target', 'partner', 'delay', 'terrain'],
  short: 'In round 2 he raises a dike across the field and strands half of the enemy\'s largest line on the far side for 3 rounds. They can neither strike nor be struck there, until the sluices open on them.',
  tiers: {
    1: 'Half their largest line is cut off for 3 rounds (its blows and the blows aimed at it both fall away), then the sluices flood it.',
    3: 'Triple Alliance: each signature move of his partner keeps the dike up a round longer (2 at most).',
    5: 'Second Causeway: when the sluices open, a second dike strands half of their next-largest line.',
    6: 'City in the Lake: two rounds after a flood, a new dike rises, for the rest of the battle.',
  },
  start(K) { K.m.dikes = 0; K.m.held = 0; K.m.again = 1; },
  round(K) {
    if (K.m.cut && K.r >= K.m.until) mocOpen(K);
    if (!K.m.cut && K.m.again === K.r) { K.m.again = -1; mocRaise(K); }
    if (K.m.cut) K.gauge('Dike holds', K.m.until - K.r);
  },
  move(K, e) { if (!K.at(3) || !K.m.cut || !fdPartnerAct(K, e) || K.m.held >= 2) return; K.m.held++; K.m.until++; K.log('🌊', 'Triple Alliance', 'the allies build the dike higher'); },
  hit(K, e) {
    if (!K.m.cut) return; const line = K.m.cut, sh = K.foeShare(line), inc = K.incoming(e), out = K.outgoing(e);
    const f = 1 - .5 * sh; for (const t in inc) inc[t] *= f;
    let moved = 0, rest = 0; for (const t in out) { if (TROOPS[t].line === line) { moved += out[t] * .5; out[t] *= .5; } else rest += out[t]; }
    if (rest > 0) for (const t in out) if (TROOPS[t].line !== line) out[t] += moved * out[t] / rest;
  },
  sum: K => `${K.m.dikes} dike${K.m.dikes === 1 ? '' : 's'} raised`,
});

/* ---- Mehmed II: guns that open breaches no one can close ---- */
const mehShot = K => {
  K.act('The Bombard Fires', K2 => {
    const n = K2.hit(.05 + .2 * K2.share('siege'));
    const k = K2.foeS.isCity ? 2 : 1; for (let i = 0; i < k; i++) K2.expose(.045, 60);
    K2.m.breach += k; K2.m.haul = K2.r + 1;
    K2.gauge('Breaches', K2.m.breach);
    if (K2.at(5) && K2.m.breach >= 3 && K2.once('assault')) for (let w = 1; w <= 3; w++) K2.later(w, K3 => K3.act(`Assault Wave ${w}`, K4 => { const nn = K4.hit(.025 * w); K4.shake(3 * w); return nn; }, nn => `wave ${w} goes through the breaches (${fmt(nn || 0)} lost)`, { icon: '⚔' }), 'The Assault Gathers', `wave ${w} forms up`, '⚔');
    return n;
  }, n => `a stone ball the size of a man smashes ${fmt(n || 0)}; breach ${K.m.breach} opens${K.m.breach > 1 ? ', none of them close' : ''}`, { icon: '💥' });
  const reload = K.at(6) ? Math.max(1, 3 - Math.floor(K.m.breach / 2)) : 3;
  K.later(reload, K2 => mehShot(K2), 'Reloading', 'the great gun is swabbed and loaded', '💥');
};
defSig('mehmed', {
  name: 'The Unclosing Breach', icon: '💥', tag: 'Breach', tags: ['siege', 'hex', 'delay', 'anti-city'],
  short: 'A great bombard fires in round 2 and every third round after. Each shot opens a breach that never closes: the enemy takes more damage for the rest of the battle. Against a city, each shot opens two.',
  tiers: {
    1: 'The bombard fires in round 2, then reloads for 3 rounds (hastening reloads it sooner). Every breach is a lasting weakness on the enemy.',
    3: 'Ships Over the Hills: the round after a shot, the enemy\'s shields count for nothing.',
    5: 'The Final Assault: at 3 breaches, three waves storm through on the following rounds, each bigger than the last.',
    6: 'Guns Cast for the Purpose: each pair of breaches shortens the reload by a round.',
  },
  start(K) { K.m.breach = 0; K.m.haul = -1; K.later(1, K2 => mehShot(K2), 'The Guns Are Laid', 'the bombard is dragged into place', '💥'); },
  hit(K, e) {
    if (!K.at(3) || K.m.haul !== K.r) return;
    const O = K.O, g = Math.min(.75, O.buf.reduce((s, b) => s + (b.k === 'guard' && b.from <= K.r && b.until > K.r ? b.v : 0), 0)); if (g <= 0) return;
    const out = K.outgoing(e); for (const t in out) out[t] /= (1 - g);
    if (K.once('haul')) K.log('⛵', 'Ships Over the Hills', 'the ships are hauled overland behind their defenses');
  },
  sum: K => `${K.m.breach} breach${K.m.breach === 1 ? '' : 'es'} opened`,
});

/* ---- Harald Hardrada: the king who feigns his own funeral ---- */
const harDie = (K, n) => {
  K.m.dead = true; K.m.funerals++; K.m.guardN = 0; K.m.fall0 = K.fallen; K.m.lieR = 0;
  K.act('The King Is Dead', K2 => {
    K2.form('Lying in State', `${K2.by} is carried off on a bier`); K2.cheer(-12);
    if (K2.at(5)) K2.m.guardN = K2.sacrifice(.05);
  }, () => `his men carry a coffin through the lines; the enemy lowers its guard${K.m.guardN ? ` (${fmt(K.m.guardN)} of the burial guard lie down around it)` : ''}`, { icon: '⚰' });
  K.later(2, K2 => {
    K2.m.dead = false; const lost = Math.max(0, K2.fallen - K2.m.fall0) / Math.max(1, K2.B.start);
    K2.act('The Coffin Opens', K3 => {
      K3.form('The Last Viking', `${K3.by} climbs out of the coffin, sword in hand`);
      const second = K3.m.funerals > 1 ? .5 : 1, hit = K3.hit(second * Math.min(.28, .03 + .015 * K3.m.lieR + .6 * lost + 2 * (K3.m.guardN || 0) / Math.max(1, K3.B.start))); K3.shake(14 * second); K3.cheer(28 * second);
      const up = K3.at(3) && second === 1 ? K3.raise(.1) : 0;
      return { hit, up };
    }, x => `the dead king leads the charge (${fmt(x ? x.hit : 0)} lost${x && x.up ? `, ${fmt(x.up)} "dead" men stand up with him` : ''})`, { icon: '⚔' });
  }, 'The Funeral', 'the enemy celebrates', '⚰');
};
defSig('hardrada', {
  name: 'The Feigned Funeral', icon: '⚰', tag: 'Deception', tags: ['deception', 'fallen', 'hex', 'sacrifice'],
  short: 'When his host first falls below 75%, he plays dead and the enemy grows careless. Two rounds later the coffin opens and the king charges; the more his host suffered meanwhile, the harder.',
  tiers: {
    1: 'His morale dips while he lies; the enemy is more exposed each round. After 2 rounds the coffin opens, striking by his losses meanwhile.',
    3: 'Not all the dead were dead: as the coffin opens, a share of his fallen stand back up.',
    5: 'Varangian Burial Guard: a twentieth of his host lies down around the bier (sacrificed). The coffin counts each of them three times over.',
    6: 'Two Funerals: below 35% strength he plays dead once more; the second rising is half as fierce.',
  },
  start(K) { K.m.funerals = 0; K.m.dead = false; },
  round(K) { if (K.m.dead) { K.m.lieR++; K.expose(.05 * K.m.lieR, 1); } },
  losses(K) {
    if (K.m.dead) return;
    if (K.m.funerals === 0 && K.frac < .75) harDie(K);
    else if (K.m.funerals === 1 && K.at(6) && K.frac < .35) harDie(K);
  },
  sum: K => K.m.funerals ? `Buried ${K.m.funerals === 1 ? 'once' : 'twice'}, rose every time` : 'Never needed a coffin',
});

/* ---- Cyrus the Great: a hollow square with a face for every people ---- */
const CYR_BEATS = { rider: 'spear', archer: 'rider', spear: 'archer' };
defSig('cyrus', {
  name: 'The Hollow Square', icon: '🛡', tag: 'Formation', tags: ['formation', 'mixed army', 'counter', 'smother'],
  short: 'His host forms a square with a face for each line: half of every loss is shared out by size, so no line of his can be singled out. The blows the square turns aside build up, until it opens and a face charges out.',
  tiers: {
    1: 'Half of every loss is spread by size. Each time the blows turned aside reach 1% of his host, the hardest-pressed face charges out.',
    3: 'Camels Before the Horse: the battle opens with camels at the front; enemy riders shy and fight weaker for 3 rounds.',
    5: 'Liberator: when one of his side\'s ordinary moves is smothered, it is freed and fires twice.',
    6: 'Closing Ranks: once, when a line of his falls below a sixth of its start, the square closes round it: it takes no losses for 2 rounds.',
  },
  start(K) {
    K.m.held = 0; K.m.opens = 0; K.m.press = {};
    if (K.at(3) && K.foeShare('rider') > .02) K.act('Camels Before the Horse', K2 => K2.weaken(.08 + .3 * K2.foeShare('rider'), 3), 'the enemy horses smell the camels and will not close', { icon: '🐪' });
  },
  hit(K, e) {
    const inc = K.incoming(e), n = K.n; if (n <= 0) return; let tot = 0; for (const t in inc) tot += inc[t] || 0; if (tot <= 0) return;
    const pressBy = {};
    for (const t of TT) { const had = inc[t] || 0, want = .5 * had + .5 * tot * (K.mine[t] || 0) / n; if (had > want) { K.m.held += had - want; const l = TROOPS[t].line; pressBy[l] = (pressBy[l] || 0) + had - want; } inc[t] = want; }
    if (K.m.shield != null && K.r <= K.m.shieldUntil) for (const t of TT) if (TROOPS[t].line === K.m.shield) { const x = inc[t] || 0; inc[t] = 0; const others = TT.filter(u => TROOPS[u].line !== K.m.shield && (K.mine[u] || 0) > 0), os = others.reduce((s, u) => s + K.mine[u], 0); for (const u of others) inc[u] = (inc[u] || 0) + x * K.mine[u] / Math.max(1, os); }
    const top = Object.keys(pressBy).sort((a, b) => pressBy[b] - pressBy[a])[0]; if (top) K.m.top = top;
    K.gauge('Turned aside', K.m.held, K.B.start * .01);
  },
  losses(K) {
    if (K.m.held >= K.B.start * .01) {
      K.m.held = 0; K.m.opens++; const face = K.m.top || 'spear', foe = CYR_BEATS[face];
      K.act('The Square Opens', K2 => { K2.expose(.1, 2); const n = K2.hit(.065, { line: foe && K2.foeShare(foe) > .02 ? foe : undefined }); return n; }, n => `the ${face} face charges out at the ${foe && K.foeShare(foe) > .02 ? foe + 's' : 'enemy'} who pressed it (${fmt(n || 0)} lost)`, { icon: '🛡' });
    }
    if (K.at(6) && K.m.shield == null) for (const l of LINES) {
      const start = TT.reduce((s, t) => s + (TROOPS[t].line === l ? K.B.t0[t] || 0 : 0), 0), now = TT.reduce((s, t) => s + (TROOPS[t].line === l ? K.mine[t] || 0 : 0), 0);
      if (start > K.B.start * .08 && now > 0 && now < start / 6) { K.m.shield = l; K.m.shieldUntil = K.r + 2; K.act('Closing Ranks', () => l, `the square closes around the last of the ${l}s`, { icon: '🛡' }); break; }
    }
  },
  smother(K, e) {
    if (!K.at(5) || e.side !== K.side || e.sig || K.m.freed >= 2) return;
    const ab = (K.S.abil || []).find(a => a.name === e.label); if (!ab) return;
    K.m.freed = (K.m.freed || 0) + 1; K.copyAbility(ab); K.copyAbility(ab); K.log('🛡', 'Liberator', `${e.label} is freed and fires twice`);
  },
  sum: K => `The square opened ${K.m.opens} time${K.m.opens === 1 ? '' : 's'}`,
});

/* ---- Pachacuti: every victory builds a terrace, every terrace a new law ---- */
const PACH_T = [
  { name: 'The Royal Road', text: 'every waiting effect on his side runs a round faster' },
  { name: 'The Storehouses', text: 'his host never tires and regains a little heart each round' },
  { name: 'Terraced Slopes', text: 'the enemy weakens every round they fight up his terraces' },
  { name: 'Cusco Rebuilt', text: 'a share of his fallen return to the rebuilt city' },
];
defSig('pachacuti', {
  name: 'He Who Remakes the World', icon: '🏛', tag: 'Terraces', tags: ['progression', 'delay', 'duration', 'hex'],
  short: 'Every eighth of the enemy host that falls builds a terrace, and every terrace adds a lasting law for his side: roads that hurry his delayed effects, storehouses, slopes that sap the enemy.',
  tiers: {
    1: 'Three terraces (at 12%, 25% and 37% of the enemy fallen): the Royal Road, the Storehouses, Terraced Slopes.',
    3: 'A fourth terrace at half the enemy fallen: Cusco Rebuilt, and his fallen return.',
    5: 'From the Ruins: his own fallen count half toward the terraces.',
    6: 'World Remade: each terrace also pushes the enemy\'s waiting effects back and shakes them.',
  },
  start(K) { K.m.t = 0; },
  round(K) {
    const t = K.m.t; if (!t) return;
    if (t >= 1 && K.pending) K.hasten(1);
    if (t >= 2) { K.rest(); K.cheer(3); }
    if (t >= 3) K.weaken(.025 * t, 1);
  },
  losses(K) {
    const max = K.at(3) ? 4 : 3, prog = (K.slain + (K.at(5) ? K.fallen / 2 : 0)) / Math.max(1, K.B.themStart);
    while (K.m.t < max && prog >= (K.m.t + 1) / 8) {
      const T = PACH_T[K.m.t]; K.m.t++;
      K.act(T.name, K2 => { if (K2.m.t === 4) K2.raise(.15); if (K2.at(6)) { K2.delayFoe(1); K2.shake(6); } return K2.m.t; }, n => `terrace ${n} is built: ${T.text}`, { icon: '🏛' });
      K.gauge('Terraces', K.m.t, max);
      if (K.m.t === max) K.form('Remaker of the World', `${K.by} has remade the field`);
    }
  },
  sum: K => `${K.m.t} terrace${K.m.t === 1 ? '' : 's'} built`,
});
}
