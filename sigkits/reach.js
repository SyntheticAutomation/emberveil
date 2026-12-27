/* Ashen Reach signatures (see sigcore.js for the vocabulary) */
(() => {
const LN = t => TROOPS[t] ? TROOPS[t].line : null;
const lineN = (obj, line) => TT.reduce((s, t) => s + (LN(t) === line ? obj[t] || 0 : 0), 0);
const scaleLine = (kk, line, f) => { for (const t in kk) if (LN(t) === line) kk[t] *= f; };
const scaleAll = (kk, f) => { for (const t in kk) kk[t] *= f; };
const pl = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`;
const foeMove = e => e.ally === false && !e.sig;
const allyMove = (K, e) => e.ally && !(e.sig && e.by === K.id);
const pct = v => Math.round(v * 100) + '%';

/* ---------------- Eadric: the ford ---------------- */
defSig('eadric', {
  name: 'Hold the Ford', icon: '⛨', tag: 'Chokepoint', tags: ['outnumbered', 'counter', 'sacrifice'],
  short: 'While the ford holds, a larger enemy fights at his host\'s size. Losing {.12} in a round breaks the ford, releasing a counter-strike for every round it held.',
  tiers: {
    1: 'The ford reduces losses based on how much the enemy outnumbers him. Losing {.12}+ in a round breaks it, triggering a counter-strike per round held.',
    3: 'Once per battle, winning the round after the ford breaks restores it.',
    5: 'Twice per battle, he can sacrifice {.03} of his host to prevent the ford from breaking.',
    6: 'After holding for 4 rounds, the ford becomes unbreakable.',
  },
  start(K) { K.m.held = 0; K.m.open = true; K.m.spent = 0; K.log('⛨', 'The Ford', 'takes the crossing'); },
  round(K) { if (K.m.open) K.gauge('Rounds held', K.m.held); },
  hit(K, e) {
    if (!K.m.open) return; const inc = K.incoming(e), ratio = K.foeN / Math.max(1, K.n);
    if (ratio <= 1) { scaleAll(inc, .94); return; } scaleAll(inc, Math.max(.45, 1 / Math.sqrt(ratio)));
  },
  losses(K) {
    if (!K.m.open) {
      if (K.at(3) && !K.m.retaken && K.m.brokeR === K.r - 1) { K.m.retaken = true; if (K.foeLost > K.lost) { K.m.open = true; K.act('Retake the Crossing', () => null, 'the ford is held again', { icon: '⛨' }); } }
      return;
    }
    K.m.held++;
    if (K.at(6) && K.m.held >= 4) { if (!K.m.forever) { K.m.forever = true; K.log('⛨', 'Forty Raiders', 'the ford will not break today'); K.moment('Forty Raiders'); } return; }
    if (K.lost < .12 * Math.max(.6, K.pw)) return;
    if (K.at(5) && K.m.spent < 2 && K.frac > .3) { K.m.spent++; K.act('Bodies in the Water', K2 => K2.sacrifice(.03), n => `${fmt(n)} give themselves to hold the ford`, { icon: '⛨' }); return; }
    K.m.open = false; K.m.brokeR = K.r; const held = K.m.held;
    K.act('The Ford Breaks', K2 => { K2.later(1, K3 => K3.strike(Math.min(.6, .14 * held)), 'Counter-blow', `${pl(held, 'round')} of anger`); return held; }, n => `the ford held ${pl(n, 'round')}`);
  },
  sum: K => K.m.forever ? 'The ford never broke' : `Held the ford ${pl(K.m.held, 'round')}`,
});

/* ---------------- Wynn: the last arrow ---------------- */
const wynnLoose = (K, why) => {
  const held = K.m.held;
  K.act('The Last Arrow', K2 => {
    const n = K2.hit(.035 + .012 * Math.min(10, held)); K2.shake(4 + 2 * Math.min(10, held));
    if (K2.at(5)) K2.silence(1);
    return n;
  }, n => `${why}: held ${pl(held, 'round')}, it takes ${fmt(n)}${K.at(5) ? ' and smothers their next move' : ''}`, { icon: '➶' });
  K.m.loosed++; K.m.held = 0; K.m.nocked = K.at(6) && K.m.loosed < 2;
  if (K.m.nocked) K.log('➶', 'Another Arrow', 'a second arrow is nocked');
};
defSig('wynn', {
  name: 'The Last Arrow', icon: '➶', tag: 'One Shot', tags: ['finisher', 'morale', 'marks'],
  short: 'Wynn saves a single arrow that grows stronger each round. She fires when the enemy begins to break or her own host would rout.',
  tiers: {
    1: 'The arrow grows stronger each round. It fires when the enemy falls below 60% or wavers, or when her own host would rout.',
    3: 'She marks the enemy each round she holds the arrow.',
    5: 'Firing the arrow also smothers the enemy\'s next move.',
    6: 'A second arrow is nocked once the first is gone.',
  },
  start(K) { K.m.held = 0; K.m.loosed = 0; K.m.nocked = true; },
  round(K) {
    if (!K.m.nocked) return;
    if (K.r > 0 && K.m.held >= (K.m.loosed ? 3 : 1) && (K.foeFrac < .6 || K.foeMorale < 45)) return wynnLoose(K, 'they waver');
    K.m.held++; if (K.at(3)) K.mark(1); K.gauge('Arrow held', K.m.held);
  },
  rout(K) {
    if (!K.m.nocked) return false;
    wynnLoose(K, 'to hold the line'); K.cheer(30); return true;
  },
  sum: K => K.m.loosed ? `Loosed ${pl(K.m.loosed, 'last arrow')}` : `Held the arrow ${pl(K.m.held, 'round')} and never loosed`,
});

/* ---------------- Godric: the reeve's torch ---------------- */
defSig('godric', {
  name: 'Reeve\'s Torch', icon: '🔥', tag: 'Boon-burner', tags: ['anti-buff', 'city', 'hexes'],
  short: 'Godric burns the enemy\'s newest boon, counters its effect and strikes with his engines. Against cities, he burns their walls throughout the battle.',
  tiers: {
    1: 'Every 2 rounds, cancel the newest enemy boon. Counter guard with expose or rally with weaken, then strike. City walls burn throughout.',
    3: 'The first two rounds costing him {.08}+ each trigger an engine strike the next round.',
    5: 'Burning a boon exposes the enemy for 2 more rounds.',
    6: 'Burns every active enemy boon at once.',
  },
  start(K) { K.m.cd = 0; K.m.burnt = 0; K.m.rebuilt = 0; K.m.seen = new WeakSet(); },
  round(K) {
    if (K.r === 0 && K.foeS.isCity) K.act('Walls Alight', K2 => K2.expose(.12, 60), 'their walls catch and burn all battle', { icon: '🔥' });
    if (K.r < K.m.cd) return;
    const live = K.O.buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && b.until > K.r && !K.m.seen.has(b)).sort((x, y) => y.from - x.from);
    if (!live.length) return;
    const pick = K.at(6) ? live : [live[0]];
    K.act('Torch the Works', K2 => {
      for (const b of pick) { K2.m.seen.add(b); const left = Math.max(1, b.until - K2.r); if (b.k === 'guard') K2.expose(b.v / K2.pw, left); else K2.weaken(b.v / K2.pw, left); }
      K2.strike(.18 * pick.length); if (K2.at(5)) K2.expose(.08, pick.length ? 3 + Math.max(...pick.map(b => b.until - K2.r)) : 2);
      K2.m.burnt += pick.length; return pick.length;
    }, n => `${pl(n, 'boon')} burned`, { icon: '🔥' });
    K.m.cd = K.r + 2;
  },
  losses(K) {
    if (!K.at(3) || K.m.rebuilt >= 2 || K.lost < .08 * Math.max(.6, K.pw)) return;
    K.m.rebuilt++; const n = K.m.rebuilt;
    K.act('Rebuilt', K2 => { K2.later(1, K3 => K3.strike(.22), 'Engines Loose', 'the rebuilt engines loose'); return n; }, x => `the engines are rebuilt (${x} of 2)`);
  },
  sum: K => `Burned ${pl(K.m.burnt, 'boon')}${K.m.rebuilt ? `, rebuilt ${K.m.rebuilt}×` : ''}`,
});

/* ---------------- Hild: the ember road ---------------- */
defSig('hild', {
  name: 'Ember Road', icon: '🕯', tag: 'Relighter', tags: ['copy', 'moves', 'thresholds'],
  short: 'At each quarter of her host\'s lost strength, Hild lights a hearth, charges the enemy and repeats her side\'s latest move.',
  tiers: {
    1: 'At 75%, 50% and 25% strength, she lights a hearth, charges and repeats her side\'s latest move.',
    3: 'She also lights a hearth whenever the enemy crosses one of these thresholds.',
    5: 'Each hearth raises her host\'s morale.',
    6: 'Each hearth repeats her side\'s last two moves.',
  },
  start(K) { K.m.mine = [.75, .5, .25]; K.m.theirs = [.75, .5, .25]; K.m.q = []; K.m.lit = 0; },
  move(K, e) {
    if (!allyMove(K, e) || e.echo) return;
    const x = e.sig ? { act: K.B.lastAct } : { ab: K.B.lastAb };
    if (!(x.act || x.ab)) return;
    K.m.q.push(x); if (K.m.q.length > 2) K.m.q.shift();
  },
  round(K) {
    let why = null;
    if (K.m.mine.length && K.frac < K.m.mine[0]) { why = `her host past ${pct(K.m.mine[0])}`; while (K.m.mine.length && K.frac < K.m.mine[0]) K.m.mine.shift(); }
    else if (K.at(3) && K.m.theirs.length && K.foeFrac < K.m.theirs[0]) { why = `the enemy past ${pct(K.m.theirs[0])}`; while (K.m.theirs.length && K.foeFrac < K.m.theirs[0]) K.m.theirs.shift(); }
    if (!why) return;
    const list = K.at(6) ? K.m.q.slice() : K.m.q.slice(-1);
    K.act('Ember Road', K2 => {
      K2.strike(.3); for (const x of list) { if (x.ab) K2.copyAbility(x.ab); else K2.copy(x.act, .8); }
      if (K2.at(5)) K2.cheer(8); K2.m.lit++; return list.map(x => x.ab ? x.ab.name : x.act.label).join(' and ');
    }, s => `${why}: a new hearth, and the riders charge from it${s ? `; ${s} ${list.length > 1 ? 'burn' : 'burns'} again` : ''}`, { icon: '🕯' });
  },
  sum: K => K.m.lit ? `Lit ${pl(K.m.lit, 'new hearth')}` : 'The ember stayed in its lantern',
});

/* ---------------- Ysolde: out of the burning ---------------- */
defSig('ysolde', {
  name: 'Out of the Burning', icon: '🜂', tag: 'Rekindling', tags: ['below-30', 'raise', 'last-stand'],
  short: 'Near defeat, Ysolde raises the recently fallen and transforms her host into the Ember-Born, which cannot be wiped out for 3 rounds.',
  tiers: {
    1: 'Once below 30% strength, raise the fallen of the last 2 rounds. The host cannot be wiped out for 3 rounds and sheds hexes each round.',
    3: 'The Ember-Born strike the enemy every round.',
    5: 'The transformation delays enemy effects and exposes their host.',
    6: 'The transformation occurs again below 12% strength.',
  },
  start(K) { K.m.rec = [0, 0]; K.m.walks = 0; K.m.until = -1; },
  losses(K) { K.m.rec.push(K.lost); K.m.rec.shift(); },
  round(K) {
    if (K.r <= K.m.until) { K.cleanse(9); if (K.at(3)) K.strike(.2); }
    const need = K.m.walks === 0 ? .3 : (K.at(6) && K.m.walks === 1 ? .12 : -1);
    if (K.frac >= need || K.n <= 0) return;
    K.m.walks++;
    K.act('Out of the Burning', K2 => {
      const gone = Math.max(.01, 1 - K2.frac), recent = K2.m.rec[0] + K2.m.rec[1];
      const n = K2.raise(Math.min(.6, Math.max(.12, recent / gone) / Math.max(.4, K2.pw)));
      K2.holdOn(3); K2.m.until = K2.r + 2; K2.cleanse(9);
      if (!K2.formName) K2.form('Ember-Born', `${K2.by} walks out of the fire`);
      if (K2.at(5)) { K2.delayFoe(2); K2.expose(.12, 3); }
      return n;
    }, n => `${fmt(n)} of the fallen rise from the ash`, { icon: '🜂' });
  },
  sum: K => K.m.walks ? `Walked out of the burning${K.m.walks > 1 ? ' twice' : ''}` : 'Never needed the ember',
});

/* ---------------- Corvin: hit and gone ---------------- */
defSig('corvin', {
  name: 'Never Caught', icon: '⚡', tag: 'Hit-and-run', tags: ['riders', 'cadence', 'back-line'],
  short: 'Corvin\'s riders raid every other round, striking enemy archers and siege while taking zero losses. They take extra losses during regrouping rounds.',
  tiers: {
    1: 'During raids, riders take zero losses and strike enemy archers and siege. During regrouping rounds, riders take extra losses.',
    3: 'Each raid where the enemy loses more adds a storm cloud. At 3 clouds, lightning shakes enemy morale.',
    5: 'A raid immediately following an enemy move deals double damage.',
    6: 'During raids, his entire host becomes harder to hit.',
  },
  start(K) { K.m.clouds = 0; K.m.raids = 0; K.m.foeMoved = -9; },
  move(K, e) { if (e.ally === false) K.m.foeMoved = K.r; },
  round(K) {
    if (K.r % 2 !== 1) return;
    const deep = K.at(5) && K.m.foeMoved >= K.r - 1 ? 2 : 1, riders = K.share('rider');
    K.m.raidR = K.r; K.m.raids++;
    K.act('Raid', K2 => {
      const w = (riders > .05 ? .02 : .01) * deep;
      let n = K2.foeShare('archer') > 0 ? K2.hit(w, { line: 'archer' }) : 0;
      n += K2.foeShare('siege') > 0 ? K2.hit(w * .6, { line: 'siege' }) : K2.hit(w * .4);
      K2.m.pre = K2.foeN; return n;
    }, n => `${deep > 1 ? 'on the thunderhead, ' : ''}the riders cut down ${fmt(n)} and are gone`, { icon: '⚡', quiet: K.m.raids > 2 });
  },
  hit(K, e) {
    const inc = K.incoming(e);
    if (K.m.raidR === K.r) { scaleLine(inc, 'rider', 0); if (K.at(6)) for (const t in inc) if (LN(t) !== 'rider') inc[t] *= .7; }
    else scaleLine(inc, 'rider', 1.15);
  },
  losses(K) {
    if (!K.at(3) || K.m.raidR !== K.r || K.foeLost <= K.lost) return;
    K.m.clouds++; K.gauge('Storm', K.m.clouds, 3);
    if (K.m.clouds >= 3) { K.m.clouds = 0; K.act('Lightning', K2 => { K2.shake(12); K2.later(1, K3 => K3.strike(.15), 'Thunder', 'the thunder follows'); }, 'the storm breaks over them', { icon: '⚡' }); }
  },
  sum: K => `${pl(K.m.raids, 'raid')}, never caught`,
});

/* ---------------- Maren: green shade ---------------- */
defSig('maren', {
  name: 'The Green Canopy', icon: '🌳', tag: 'Canopy', tags: ['terrain', 'anti-archer', 'melee', 'duration'],
  short: 'Maren\'s canopy reduces archer damage and increases melee damage on both sides. Her own archers shoot through a gap each round, bypassing the penalty.',
  tiers: {
    1: 'Under the canopy, archers on both sides deal less and melee deals more. Each round a gap opens for her own archers, who shoot through it unhindered.',
    3: 'The canopy reduces archer damage further each round.',
    5: 'Whenever enemy archers outnumber hers, her archers fire a volley at them.',
    6: 'Once, when her front line falls below a quarter, the canopy shelters her host for a round.',
  },
  start(K) { K.m.thick = 0; K.m.volleys = 0; },
  round(K) {
    if (K.r === 0) K.act('The Canopy', () => null, 'the old wood closes over the field', { icon: '🌳' });
    if (K.at(3) && K.m.thick < 4) K.m.thick++;
    K.gauge('Canopy', 1 + K.m.thick, 5);
    if (K.at(5) && K.foeShare('archer') > K.share('archer') && K.foeShare('archer') > .1 && K.r % 2 === 1) { K.m.volleys++; K.act('Through the Gap', K2 => K2.hit(.018, { line: 'archer' }), n => `${fmt(n)} of their archers fall to shots through the leaves`, { icon: '🏹', quiet: K.m.volleys > 2 }); }
    if (K.at(6) && !K.m.closed && K.r > 0) {
      const front = (lineN(K.mine, 'spear') + lineN(K.mine, 'rider')) / Math.max(1, lineN(K.B.t0, 'spear') + lineN(K.B.t0, 'rider'));
      if (front < .25 && front > 0) { K.m.closed = true; K.act('The Forest Closes', K2 => K2.untouchable(), 'the wood swallows the host for a round', { icon: '🌳' }); }
    }
  },
  hit(K, e) {
    const pull = Math.min(.55, (.3 + .06 * K.m.thick) * Math.max(.7, K.pw));
    const fa = K.foeShare('archer'), fm = K.foeShare('spear') + K.foeShare('rider');
    scaleAll(K.incoming(e), Math.max(.5, 1 - pull * fa + .05 * fm));
    const mm = K.share('spear') + K.share('rider');
    scaleAll(K.outgoing(e), 1 + .2 * mm);
  },
  sum: K => `The canopy stood ${pl(K.r + 1, 'round')}${K.m.volleys ? `; ${K.m.volleys} volleys through the gap` : ''}`,
});

/* ---------------- Oskar: builder and breaker ---------------- */
const oskarStance = (K, st, why) => {
  if (K.m.st === st && (!K.at(6) || K.m.until > K.r)) return;
  const was = K.m.st; K.m.st = st; K.m.until = K.r + 2; K.m.sw++;
  K.act(st === 'bulwark' ? 'Mason\'s Wall' : 'Engine Line', K2 => {
    if (st === 'breach') { K2.rally(.2 * (K2.foeS.isCity && K2.at(5) ? 1.6 : 1), 2); K2.expose(.08, 2); }
    if (K2.at(3) && was) K2.hit(.015);
    if (K2.at(6)) K2.m.both = K2.r + 1;
  }, `${why}: ${st === 'bulwark' ? 'he walls the line' : 'he turns the engines on them'}`, { icon: st === 'bulwark' ? '🧱' : '🔨', quiet: K.m.sw > 3 });
};
defSig('oskar', {
  name: 'Wall and Engine', icon: '🧱', tag: 'Stance', tags: ['answer', 'stance', 'city'],
  short: 'Oskar switches between defensive and offensive stances in response to enemy moves. Attack moves raise his wall; defensive moves bring out his engines.',
  tiers: {
    1: 'Enemy attack moves raise the Mason\'s Wall (losses shrink); enemy defensive moves bring the Engine Line (his attack rises and they are exposed).',
    3: 'Each stance switch strikes the enemy with rubble.',
    5: 'The Engine Line deals increased damage against cities.',
    6: 'Both stances remain active for a round after switching. The same move can trigger another switch.',
  },
  start(K) { K.m.st = null; K.m.sw = 0; K.m.until = -1; K.m.both = -1; },
  round(K) { if (K.r === 0) oskarStance(K, K.foeS.isCity ? 'breach' : 'bulwark', 'first stones'); },
  move(K, e) {
    if (e.ally !== false) return;
    const st = e.fx === 'rally' || e.fx === 'burst' ? 'bulwark' : 'breach';
    oskarStance(K, st, e.label);
  },
  hit(K, e) { if (K.m.st === 'bulwark' || K.m.both >= K.r) scaleAll(K.incoming(e), 1 - Math.min(.4, .22 * K.pw)); },
  sum: K => `Switched ${pl(K.m.sw, 'time')}, ended behind ${K.m.st === 'breach' ? 'the engines' : 'the wall'}`,
});

/* ---------------- Leofric: the king under the ember ---------------- */
defSig('leofric', {
  name: 'The King Under the Ember', icon: '♔', tag: 'Return', tags: ['arrival', 'moves', 'delays', 'legend'],
  short: 'Rounds, allied moves and fallen troops build embers. When enough embers gather or his host falls below half strength, Leofric returns as the king.',
  tiers: {
    1: 'Allied moves, rounds and fallen build embers. At 10 embers or below half strength, he returns. Delays land stronger; allied moves earn royal commands.',
    3: 'His return shakes enemy morale and marks each enemy line.',
    5: 'His return raises fallen troops.',
    6: 'During his reign, allied delayed effects arrive a round sooner and royal commands strike harder.',
  },
  start(K) { K.m.emb = 0; K.m.back = false; K.m.cmd = 0; K.m.pact = null; },
  move(K, e) {
    if (!e.ally || (e.sig && e.by === K.id)) return;
    if (e.sig && !e.echo) K.m.pact = K.B.lastAct;
    if (!K.m.back) { K.m.emb += 1; K.gauge('Embers', K.m.emb, 10); return; }
    K.strike(K.at(6) ? .14 : .1); K.m.cmd++; if (K.m.cmdR !== K.r) { K.m.cmdR = K.r; K.log('♔', 'Royal Command', `the king answers ${e.label}`); }
  },
  losses(K) { if (!K.m.back) { K.m.emb += K.lost * 20; K.gauge('Embers', K.m.emb, 10); } },
  round(K) {
    if (K.m.back) { if (K.at(6)) K.hasten(1); return; }
    K.m.emb += 1; K.gauge('Embers', K.m.emb, 10);
    if (K.m.emb < 10 && K.frac >= .5) return;
    K.m.back = true; K.m.at = K.r;
    K.act('The King Returns', K2 => {
      K2.form('Ember King', `${K2.by} steps out of the legend`);
      const n = K2.pending; K2.hasten(9); K2.amplify(.5); K2.rally(.25, 3);
      if (K2.at(3)) { K2.shake(15); K2.mark(3); }
      if (K2.at(5)) K2.raise(.1);
      return n;
    }, n => n ? `the embers blaze; ${pl(n, 'delayed effect')} ${n === 1 ? 'is' : 'are'} called in` : 'the embers blaze and the first king stands in the line', { icon: '♔', unstoppable: true });
  },
  sum: K => K.m.back ? `Returned in round ${K.m.at + 1}; ${pl(K.m.cmd, 'royal command')}` : 'The embers never called him',
});

/* ---------------- Aldwyn: the ferry ---------------- */
defSig('aldwyn', {
  name: 'Ferry Run', icon: '⛴', tag: 'Ferryman', tags: ['temporary', 'protect', 'cadence'],
  short: 'Every few rounds, Aldwyn ferries temporary troops into battle. All temporary troops on his side take reduced losses.',
  tiers: {
    1: 'Every 4 rounds, temporary troops worth {.05} of his host join for 3 rounds. All allied temporary troops avoid most of their share of losses.',
    3: 'Each ferry arrival raises some of the fallen.',
    5: 'Below a fifth of his host, the ferry raises morale and shelters his host for a round.',
    6: 'Each enemy move removes part of his host from the field for that round.',
  },
  start(K) { K.m.runs = 0; K.m.wn = 0; },
  round(K) {
    if (K.r % 4 !== 1) return;
    K.m.runs++; const big = 1;
    K.act('Ferry Run', K2 => { const n = K2.summon(.05 * big, 3, 'Ferry passengers'); if (K2.at(3)) K2.raise(.03); return n; }, n => `${fmt(n)} come across the Ash`, { icon: '⛴', quiet: K.m.runs > 2 });
    K.gauge('Crossings', K.m.runs);
  },
  hit(K, e) {
    if (!K.B.pools.length) return; const inc = K.incoming(e), tmp = {};
    for (const p of K.B.pools) tmp[p.k] = (tmp[p.k] || 0) + p.n;
    const keep = .8;
    for (const t in inc) if (tmp[t] && K.mine[t] > 0) inc[t] *= 1 - keep * Math.min(.95, tmp[t] / K.mine[t]);
  },
  losses(K) {
    if (!K.at(5) || K.m.saved || K.frac > .2 || K.n <= 0) return;
    K.m.saved = true; K.act('The Last Passengers', K2 => { K2.later(1, K3 => K3.untouchable(), 'Out of Reach', 'the ferry holds them on the water'); K2.cheer(25); }, 'the ferry takes the last of them off the bank', { icon: '⛴' });
  },
  move(K, e) {
    if (!K.at(6) || e.ally !== false || K.m.wR === K.r) return; K.m.wR = K.r;
    K.act('Off the Bank', K2 => K2.withdraw(.15, 1), n => `the ferry takes ${fmt(n)} out of reach of ${e.label}`, { icon: '⛴', quiet: K.m.wn++ > 1 });
  },
  sum: K => `${pl(K.m.runs, 'crossing')}${K.m.saved ? ', and not one passenger lost' : ''}`,
});

/* ---------------- Hrefna: the net ---------------- */
defSig('hrefna', {
  name: 'Net and Gaff', icon: '🕸', tag: 'Netter', tags: ['anti-summon', 'temporary', 'raise'],
  short: 'Hrefna captures incoming enemy troops and some of the fallen from heavy rounds. When her net fills, the captured troops fight for her.',
  tiers: {
    1: 'Captures enemy summons, turncoats, raised troops and fallen from heavy rounds. A full net joins her host for 3 rounds.',
    3: 'Each haul also strikes the enemy.',
    5: 'Each haul raises her host\'s morale and lowers enemy morale.',
    6: 'Captured troops remain until the battle ends.',
  },
  start(K) { K.m.catch = 0; K.m.hauls = 0; K.m.netted = 0; },
  catchIt(K, n, what) {
    if (!(n > 0) || K.foeN <= 0) return;
    const got = K.hit(Math.min(.3, n * .7 / Math.max(1, K.foeN)), { raw: true }); K.m.catch += got; K.m.netted += got;
    K.log('🕸', 'Netted', `${fmt(got)} ${what} are caught in the shallows`);
  },
  summon(K, e) { if (e.ally === false) this.catchIt(K, e.n, 'newcomers'); },
  turn(K, e) { if (e.ally === false) this.catchIt(K, e.n, 'turncoats'); },
  raise(K, e) { if (e.ally === false) this.catchIt(K, e.n, 'risen'); },
  losses(K) {
    if (K.foeLost >= .04) K.m.catch += K.foeLost * K.B.themStart * .18;
  },
  round(K) {
    if (K.m.catch >= K.B.start * .03) {
      const c = K.m.catch; K.m.catch = 0; K.m.hauls++;
      K.act('Haul the Net', K2 => { const n = K2.summon(c * .6 / Math.max(1, K2.B.start), K2.at(6) ? 60 : 3, 'The catch', { raw: true }); if (K2.at(3)) K2.hit(.03); if (K2.at(5)) { K2.cheer(8); K2.shake(6); } return n; }, n => `the net is hauled in: ${fmt(n)} fight for Embermouth`, { icon: '🪝' });
    } else if (K.r > 0) { K.raise(.022); if (K.r === 1) K.act('Embermouth Eats', () => null, 'the empty net still feeds the host', { icon: '🐟', quiet: true }); }
  },
  sum: K => K.m.hauls ? `${pl(K.m.hauls, 'net')} hauled in, ${fmt(K.m.netted)} netted` : 'The net fed the host',
});

/* ---------------- Osric: the Ashfen ---------------- */
defSig('osric', {
  name: 'The Ashfen', icon: '🌫', tag: 'Bog', tags: ['anti-cavalry', 'anti-siege', 'terrain', 'temporary'],
  short: 'The bog inflicts losses on enemy riders and siege each round, doubling after an enemy charge. Against foot troops alone, his host takes reduced losses.',
  tiers: {
    1: 'Each round the bog swallows a little of the enemy\'s riders and siege, twice as much after an enemy charge. Against foot alone, his host takes less.',
    3: 'Each instance of bog damage marks the enemy.',
    5: 'Each instance of bog damage lowers enemy morale.',
    6: 'Troops lost to the bog join his host as bog-bodies for 2 rounds.',
  },
  start(K) { K.m.charged = -9; K.m.took = 0; },
  move(K, e) { if (e.ally === false && (e.fx === 'burst' || e.fx === 'rally' || e.sig)) K.m.charged = K.r; },
  round(K) {
    const rid = K.foeShare('rider'), sie = K.foeShare('siege');
    if (rid + sie < .03) { K.m.firm = true; return; }
    K.m.firm = false; const x = K.m.charged >= K.r - 1 ? 2 : 1;
    K.act('The Bog Takes Them', K2 => {
      let n = 0; if (rid > 0) n += K2.hit(.008 * x * Math.min(1, rid * 2.5), { line: 'rider' }); if (sie > 0) n += K2.hit(.01 * x, { line: 'siege' });
      if (K2.at(3)) K2.mark(x); if (K2.at(5)) K2.shake(3 * x);
      if (K2.at(6) && n > 0) K2.summon(.5 * n / Math.max(1, K2.B.start), 2, 'Bog-bodies', { raw: true, line: 'spear' });
      K2.m.took += n; return n;
    }, n => `${x > 1 ? 'after their charge, ' : ''}${fmt(n)} sink into the fen`, { icon: '🌫', quiet: true });
  },
  hit(K, e) { if (K.m.firm) scaleAll(K.incoming(e), 1 - Math.min(.25, .12 * K.pw)); },
  sum: K => K.m.took ? `The fen took ${fmt(K.m.took)}` : 'Stood on firm ground',
});

/* ---------------- Wulfgar: smoulder pits ---------------- */
const wulfPit = (K, why) => {
  K.m.laid++;
  K.later(3, (K2, x) => {
    const flare = K2.at(3) && K2.m.foeMoved >= K2.r - 1 ? 1.6 : 1;
    const n = K2.hit(.026 * x.amp * flare * (K2.at(5) && K2.foeS.isCity ? 1.6 : 1));
    if (K2.at(5) && K2.foeS.isCity) K2.expose(.06, 2);
    K2.m.burnt += n; if (flare > 1) K2.log('🔥', 'Pit Flares', `${fmt(n)} caught in white-hot charcoal`);
    if (K2.at(6) && K2.m.laid < 12) wulfPit(K2);
  }, 'Pit Erupts', 'the charcoal bursts under them', '🔥');
  if (why) K.gauge('Pits laid', K.m.laid);
};
defSig('wulfgar', {
  name: 'Smoulder Pits', icon: '🔥', tag: 'Slow Burn', tags: ['delays', 'traps', 'city'],
  short: 'Wulfgar digs a charcoal pit in each of the first three rounds. Each erupts three rounds later. Allied effects can hasten or strengthen the eruptions.',
  tiers: {
    1: 'Rounds 1–3: a pit is dug each round; each erupts 3 rounds later. Pits are delayed effects: others can hasten or amplify them.',
    3: 'A pit deals increased damage if it erupts immediately after an enemy move.',
    5: 'Against cities, pits deal increased damage and strip walls.',
    6: 'Each eruption creates another pit.',
  },
  start(K) { K.m.laid = 0; K.m.burnt = 0; K.m.foeMoved = -9; },
  move(K, e) { if (e.ally === false) K.m.foeMoved = K.r; },
  round(K) { if (K.r < 3) K.act('Dig the Pit', K2 => wulfPit(K2, true), 'another pit smoulders under their feet', { icon: '⛏', quiet: K.r > 0 }); },
  sum: K => `${pl(K.m.laid, 'pit')} dug, ${fmt(K.m.burnt)} burned`,
});

/* ---------------- Edda: stone for the bear ---------------- */
defSig('edda', {
  name: 'Stone for the Bear', icon: '🪨', tag: 'Sling Duel', tags: ['duel', 'smother', 'anti-warlord'],
  short: 'Every third round, Edda challenges the enemy leader with her sling. Winning smothers their next move and lowers their morale. Losing improves her next attempt.',
  tiers: {
    1: 'Every 3 rounds, she duels the enemy leader. A win smothers their next move and shakes morale. A loss improves her next attempt.',
    3: 'Winning a duel also weakens the enemy for a round.',
    5: 'Two consecutive wins hold their strongest move for 2 rounds.',
    6: 'Her first win captures the enemy leader\'s opening move and fires it for her side.',
  },
  start(K) { K.m.edge = 1; K.m.hits = 0; K.m.miss = 0; K.m.streak = 0; },
  round(K) {
    const every = 3; if (K.r % every !== every - 1) return;
    K.act('Sling Stone', K2 => {
      const won = K2.duel(K2.m.edge);
      if (won) { K2.m.hits++; K2.m.streak++; K2.m.edge = 1; K2.silence(1); K2.shake(8); K2.hit(.008); if (K2.at(3)) K2.weaken(.15, 1); if (K2.at(6) && !K2.m.took) { const op = (K2.foeS.abil || []).find(ab => ab.trig && ab.trig.at != null && ab.fx !== 'passive'); if (op) { K2.m.took = true; K2.copyAbility({ ...op, by: K2.by, name: 'Taken: ' + op.name, pw: Math.max(.5, K2.pw), trig: {}, again: 0 }); } } if (K2.at(5) && K2.m.streak >= 2) { K2.m.streak = 0; K2.capture('The Confused Bear', 2); } }
      else { K2.m.miss++; K2.m.streak = 0; K2.m.edge += .25; }
      return won;
    }, w => w ? 'the stone finds the leader; their next move is smothered' : 'a miss; her aim steadies', { icon: '🪨', quiet: K.m.hits + K.m.miss > 2 });
  },
  sum: K => `${pl(K.m.hits, 'stone')} found the leader, ${K.m.miss} missed`,
});

/* ---------------- Cyneric: the toll ---------------- */
defSig('cyneric', {
  name: 'Bridge Toll', icon: '🪙', tag: 'Toll', tags: ['anti-ability', 'moves', 'punish'],
  short: 'Every move the enemy makes costs them troops.',
  tiers: {
    1: 'Each enemy move, ordinary or signature, pays a toll: they lose {.015} of their host.',
    3: 'Every 3 tolls raise morale and rally his host for 2 rounds.',
    5: 'Enemy summons and turncoats pay a double toll.',
    6: 'After 3 rounds without an enemy move, the enemy is weakened each round until they move.',
  },
  start(K) { K.m.toll = 0; K.m.coins = 0; K.m.last = 0; K.m.took = 0; },
  move(K, e) {
    if (e.ally !== false) return; K.m.last = K.r;
    K.act('Toll', K2 => { const n = K2.hit(.015); K2.m.toll++; K2.m.took += n; return n; }, n => `${e.label} pays the toll: ${fmt(n)}`, { icon: '🪙', quiet: K.m.toll > 1 });
    if (K.at(3) && ++K.m.coins >= 3) { K.m.coins = 0; K.act('The Coffers Pay', K2 => { K2.cheer(10); K2.rally(.14, 3); }, 'the tolls are paid out to the line', { icon: '💰' }); }
    K.gauge('Coffers', K.m.coins, 3);
  },
  summon(K, e) { if (K.at(5) && e.ally === false) { const n = K.hit(.03); K.m.took += n; K.log('🪙', 'Double Toll', `the newcomers pay ${fmt(n)}`); } },
  turn(K, e) { if (K.at(5) && e.ally === false) { const n = K.hit(.03); K.m.took += n; K.log('🪙', 'Double Toll', `turncoats pay ${fmt(n)}`); } },
  round(K) { if (K.at(6) && K.r - K.m.last >= 3 && K.r > 2) K.act('The Bridge Closes', K2 => K2.weaken(.12, 1), 'no toll, no crossing', { icon: '🚧', quiet: true }); },
  sum: K => `${pl(K.m.toll, 'toll')} collected (${fmt(K.m.took)})`,
});

/* ---------------- Saewynn: beacon chain ---------------- */
defSig('saewynn', {
  name: 'Beacon Chain', icon: '🗼', tag: 'Relay', tags: ['partner', 'delays', 'moves'],
  short: 'Each allied move lights a beacon and sends a volley that lands two rounds later. The fifth beacon triggers all waiting volleys at once.',
  tiers: {
    1: 'Each allied move lights a beacon and sends a volley due 2 rounds later. The fifth beacon lands every waiting volley at once and shakes the enemy.',
    3: 'Enemy moves also light beacons.',
    5: 'After the fifth beacon, the chain starts again.',
    6: 'Every 4 allied strikes light another beacon.',
  },
  start(K) { K.m.lit = 0; K.m.chains = 0; K.m.mine = []; K.m.pact = null; },
  move(K, e) {
    if (e.sig && e.by === K.id) return;
    if (e.ally && e.sig && !e.echo) K.m.pact = K.B.lastAct;
    if (!(e.ally || (K.at(3) && e.ally === false))) return;
    if (K.m.lit >= 5 || (K.m.chains && !K.at(5))) return;
    K.m.lit++; K.gauge('Beacons', K.m.lit, 5);
    const x = K.later(2, (K2, x2) => { K2.hit(.016 * x2.amp); }, 'Beacon Volley', 'a volley answers the beacon', '🗼'); K.m.mine.push(x);
    if (K.m.lit < 5) return;
    K.m.lit = 0; K.m.chains++;
    K.act('The Coast Answers', K2 => {
      const due = K2.m.mine.filter(y => y.at > K2.r); for (const y of due) y.at = K2.r + 1; K2.m.mine = [];
      K2.shake(10);
      return due.length;
    }, n => `the fifth beacon burns; ${pl(n, 'volley')} land together`, { icon: '🗼' });
  },
  strike(K, e) {
    if (!K.at(6) || !e.ally || e.by === K.id) return;
    K.m.sparks = (K.m.sparks || 0) + 1; if (K.m.sparks < 4) return; K.m.sparks = 0;
    if (K.m.lit < 4) { K.m.lit++; K.gauge('Beacons', K.m.lit, 5); K.m.mine.push(K.later(2, (K2, x2) => { K2.hit(.016 * x2.amp); }, 'Beacon Volley', 'a volley answers the sparks', '🗼')); }
  },
  sum: K => `${pl(K.m.chains, 'full chain')} lit`,
});

/* ---------------- Thurstan: ride them down ---------------- */
defSig('thurstan', {
  name: 'Ride Them Down', icon: '🐎', tag: 'Pursuit', tags: ['snowball', 'finisher', 'riders', 'marks'],
  short: 'Thurstan pursues the enemy after any round in which it loses nearly as many troops as his host or more. Consecutive pursuits grow stronger.',
  tiers: {
    1: 'After a round in which the enemy lost nearly as much as he did or more, he gives chase: a share of their losses again. Chases in a row grow.',
    3: 'Each pursuit places one mark per consecutive pursuit.',
    5: 'Pursuits target enemy archers and siege first.',
    6: 'A pursuit that leaves the enemy below 18% ends the battle.',
  },
  start(K) { K.m.chases = 0; K.m.took = 0; K.m.run = 0; },
  losses(K) {
    if (!(K.foeLost >= K.lost * .85 && K.foeLost > .012) || K.foeN <= 0) { K.m.run = 0; return; }
    K.m.run++; const run = K.m.run, f = Math.min(.08, (.35 + .12 * Math.min(4, run - 1)) * K.foeLost);
    K.act('The Chase', K2 => {
      let n = 0;
      if (K2.at(5) && K2.foeShare('archer') + K2.foeShare('siege') > .05) { n += K2.hit(f * .6, { line: K2.foeShare('archer') > 0 ? 'archer' : 'siege' }); n += K2.hit(f * .4); }
      else n = K2.hit(f);
      if (K2.at(3)) K2.mark(run);
      if (K2.at(6) && K2.foeFrac < .18) K2.win();
      K2.m.chases++; K2.m.took += n; return n;
    }, n => `${run > 1 ? `chase ${run} in a row: ` : ''}he rides down ${fmt(n)} as they fall back${K.at(6) && K.foeFrac < .18 ? '; none escape' : ''}`, { icon: '🐎', quiet: K.m.chases > 2 });
  },
  sum: K => K.m.chases ? `${pl(K.m.chases, 'chase')}, ${fmt(K.m.took)} ridden down` : 'Nothing gave way to chase',
});

/* ---------------- Aelfgifu: stitches ---------------- */
const stitch = (K, n0, why) => {
  if (n0 <= 0) return;
  const soon = K.at(5) && K.lost > K.foeLost ? 1 : 2;
  K.later(soon, (K2, x) => {
    const gone = TT.reduce((s, t) => s + Math.max(0, (K2.B.t0[t] || 0) - (K2.mine[t] || 0)), 0); if (gone <= 0) return;
    K2.act('Back to the Line', K3 => { const n = K3.raise(Math.min(.6, n0 * x.amp / gone) / Math.max(.3, K3.pw)); K3.m.back += n; if (K3.at(3)) K3.strike(.06); return n; }, n => `${fmt(n)} stitched ${why ? 'sacrificed ' : ''}stand again`, { icon: '🩹', quiet: true });
  }, 'Stitches', why ? 'the sacrificed are sewn up' : 'the wounded are sewn up', '🧵');
};
defSig('aelfgifu', {
  name: 'Every Wound Remembered', icon: '🩹', tag: 'Delayed Mending', tags: ['delays', 'raise', 'sacrifice'],
  short: 'A fifth of each round\'s fallen return two rounds later. Allied effects can hasten or strengthen these returns.',
  tiers: {
    1: 'A fifth of each round\'s losses come back 2 rounds later. Each return is a delayed effect others can hasten or amplify.',
    3: 'Each return of fallen troops also strikes the enemy.',
    5: 'When her host loses more than the enemy in a round, its fallen return a round sooner.',
    6: 'Half of every allied sacrifice also returns.',
  },
  start(K) { K.m.back = 0; },
  losses(K) { const n = (K.B.lostR || 0) * .22; if (n > K.B.start * .01) stitch(K, n); },
  sacrifice(K, e) { if (K.at(6) && e.ally && e.n > 0) stitch(K, e.n * .5, true); },
  sum: K => `${fmt(K.m.back)} stitched and sent back`,
});

/* ---------------- Beornwulf: the ram improves ---------------- */
const LW = { spear: 'spearmen', archer: 'archers', rider: 'riders', siege: 'engines' };
const RAM = ['strikes', 'and opens a gap (exposed)', 'and splinters their engines', 'and stuns their captains (next move smothered)', 'and splits the line in two'];
defSig('beornwulf', {
  name: 'The Master\'s Ram', icon: '🐏', tag: 'Escalation', tags: ['strikes', 'siege', 'escalate'],
  short: 'Every second round, Beornwulf\'s ram strikes and gains a new effect. Each strike retains its previous improvements until his siege line suffers heavy losses.',
  tiers: {
    1: 'Every 2 rounds, the ram strikes and gains another effect: breach, siege damage, stun or a split line. Losing a third of his siege breaks it.',
    3: 'Against a city, every blow counts as two improvements.',
    5: 'A rebuilt ram retains half its improvements.',
    6: 'Each partner strike applies the ram\'s latest effect.',
  },
  start(K) { K.m.lv = 0; K.m.blows = 0; K.m.breaks = 0; K.m.sg = lineN(K.mine, 'siege'); },
  round(K) {
    if (K.r % 2 !== 1) return;
    const sg = lineN(K.mine, 'siege');
    if (K.m.sg > 0 && sg < K.m.sg * .67) { K.m.breaks++; K.m.lv = K.at(5) ? Math.floor(K.m.lv / 2) : 0; K.log('🐏', 'Back to the Forge', 'the ram is smashed and rebuilt'); }
    K.m.sg = sg;
    K.m.lv = Math.min(5, K.m.lv + (K.at(3) && K.foeS.isCity ? 2 : 1)); const lv = K.m.lv;
    K.act('Ram Blow', K2 => {
      K2.strike(.16 + .04 * lv);
      if (lv >= 2) K2.expose(.08, 2);
      if (lv >= 3 && K2.foeShare('siege') > 0) K2.hit(.03, { line: 'siege' }); else if (lv >= 3) K2.hit(.008);
      if (lv >= 4) K2.silence(1);
      if (lv >= 5) K2.hit(.02);
      K2.m.blows++; return lv;
    }, l => `the ram ${RAM.slice(0, l).join(', ')}`, { icon: '🐏', quiet: K.m.blows > 3 });
    K.gauge('Ram', lv, 5);
  },
  strike(K, e) {
    if (!K.at(6) || !e.ally || e.by === K.id || e.direct || K.m.tR === K.r || K.m.lv < 2) return; K.m.tR = K.r; const lv = K.m.lv;
    if (lv >= 5) K.hit(.01); else if (lv >= 3 && K.foeShare('siege') > 0) K.hit(.015, { line: 'siege' }); else K.expose(.06, 1);
  },
  sum: K => `${pl(K.m.blows, 'blow')}, improved to ${K.m.lv}${K.m.breaks ? `, broken ${K.m.breaks}×` : ''}`,
});

/* ---------------- Godwine: the hall oath ---------------- */
const OATHS = [
  { name: 'Blood for Blood', text: 'we bleed them worse than they bleed us', rounds: 4, ok: K => (1 - K.foeFrac) >= (1 - K.frac) },
  { name: 'None Waver', text: 'no one wavers', rounds: 4, ok: K => K.m.minMor >= 30 },
  { name: 'Our Own Blood', text: 'what we give, they repay', rounds: 3, ok: K => K.m.won3 >= 2 },
];
const swear = (K, i) => {
  const o = OATHS[i]; K.m.oath = i; K.m.due = K.r + o.rounds; K.m.minMor = K.morale; K.m.won3 = 0;
  K.act('Oath: ' + o.name, K2 => { if (i === 2) K2.m.paid = K2.sacrifice(.04); }, i === 2 ? 'the hall gives its own blood to swear it' : `sworn: ${o.text} within ${o.rounds} rounds`, { icon: '🍺' });
};
defSig('godwine', {
  name: 'The Long Hall Oath', icon: '🍺', tag: 'Vows', tags: ['oath', 'morale', 'risk', 'sacrifice'],
  short: 'Godwine\'s host takes reduced losses while pursuing an oath. Completing it grants a strike, rally and morale; breaking it costs morale.',
  tiers: {
    1: 'Within 4 rounds, the enemy must lose a larger share. While sworn, losses shrink. Success grants a strike, rally and morale; failure costs morale.',
    3: 'After keeping an oath, maintain morale above 30 for 4 rounds to complete another.',
    5: 'A broken oath sends his host into a fury with high attack and reduced protection.',
    6: 'After two kept oaths, sacrifice {.04} of his host. Winning 2 of the next 3 rounds raises twice as many.',
  },
  start(K) { K.m.kept = 0; K.m.broke = 0; K.m.oath = -1; },
  losses(K) { if (K.m.oath === 2 && K.foeLost > K.lost) K.m.won3++; },
  round(K) {
    if (K.r === 0) return swear(K, 0);
    if (K.m.oath < 0) return;
    K.m.minMor = Math.min(K.m.minMor, K.morale);
    if (K.r < K.m.due) return;
    const o = OATHS[K.m.oath], kept = o.ok(K), i = K.m.oath; K.m.oath = -1;
    if (kept) {
      K.m.kept++; K.act('Oath Kept', K2 => { K2.rally(.28, 3); K2.cheer(20); K2.strike(.15); if (i === 2 && K2.m.paid) { const gone = TT.reduce((s, t) => s + Math.max(0, (K2.B.t0[t] || 0) - (K2.mine[t] || 0)), 0); K2.raise(Math.min(.6, 2 * K2.m.paid / Math.max(1, gone)) / Math.max(.3, K2.pw)); K2.shake(12); } }, `${o.name}: the hall honours it`, { icon: '🍺' });
      if (i === 0 && K.at(3)) swear(K, 1); else if (i < 2 && K.at(6) && K.m.kept >= 2) swear(K, 2);
    } else {
      K.m.broke++; K.act('Oath Broken', K2 => { K2.cheer(-4); if (K2.at(5)) { K2.rally(.3, 2); K2.guard(-.12, 2); } }, `${o.name}: the oath is broken${K.at(5) ? '; they fight to atone' : ''}`, { icon: '💔' });
    }
  },
  hit(K, e) { if (K.m.oath >= 0 && K.m.oath < 2) scaleAll(K.incoming(e), 1 - Math.min(.22, .13 * K.pw)); },
  sum: K => `${pl(K.m.kept, 'oath')} kept, ${K.m.broke} broken`,
});

/* ---------------- Leofwen: the king's word ---------------- */
defSig('leofwen', {
  name: 'The King\'s Word', icon: '📜', tag: 'Courier', tags: ['partner', 'copy', 'delays'],
  short: 'Leofwen repeats her partner\'s signature move the following round at reduced strength. She rests between deliveries.',
  tiers: {
    1: 'Her partner\'s signature move fires again the next round at 60%. She can carry one order every 3 rounds.',
    3: 'With zero signature moves available, she repeats her side\'s strongest ordinary move.',
    5: 'Each delivery smothers the enemy\'s next move.',
    6: 'Twice per battle, she can sacrifice {.02} of her host to deliver an order while resting.',
  },
  start(K) { K.m.ready = 0; K.m.sent = 0; K.m.paid = 0; },
  move(K, e) {
    if (!e.ally || e.echo || (e.sig && e.by === K.id)) return;
    const tired = K.r < K.m.ready; if (tired && !(K.at(6) && K.m.paid < 2)) return;
    let act = null, ab = null;
    if (e.sig) act = K.B.lastAct; else if (K.at(3)) ab = K.B.lastAb;
    if (!act && !ab) return;
    if (ab && !(ab.p > 0 && /burst|rally|weaken|guard/.test(ab.fx || ''))) return;
    if (tired) { K.m.paid++; K.sacrifice(.02); K.log('📜', 'Through the Night', 'riders are spent to carry the order'); }
    K.m.ready = K.r + 3; K.m.sent++;
    const name = act ? act.label : ab.name;
    K.later(1, K2 => K2.act('The Word Arrives', K3 => { if (act) K3.copy(act, .6); else K3.copyAbility(ab); if (K3.at(5)) K3.silence(1); }, `${name}, carried down the line`, { icon: '📜' }), 'Courier', `${K.by} rides with the order`, '🐎');
  },
  sum: K => `${pl(K.m.sent, 'order')} carried`,
});

/* ---------------- Eadmund: the fyrd ---------------- */
const fyrdLine = K => { let big = null, bn = 0; for (const l of LINES) { const n = lineN(K.theirs, l); if (n > bn) { bn = n; big = l; } } for (const l in COUNTER) if (COUNTER[l][big]) return l; return 'spear'; };
defSig('eadmund', {
  name: 'Call the Fyrd', icon: '🛡', tag: 'Levy', tags: ['temporary', 'shield-wall', 'numbers'],
  short: 'Each round Eadmund calls another band of farmers to the line; they stay three rounds and go home. Whenever three bands stand together, they lock into a shield wall.',
  tiers: {
    1: 'Rounds 1–6: a levy of {.025} of his host joins for 3 rounds. With 3 levies standing, the shield wall forms and losses shrink.',
    3: 'Each departing levy fires a parting volley.',
    5: 'Once below half strength, summon a muster four times the size of a levy.',
    6: 'Levies join as the troop type that counters the enemy\'s largest line.',
  },
  start(K) { K.m.levies = []; K.m.called = 0; K.m.wall = 0; },
  round(K) {
    K.m.levies = K.m.levies.filter(u => u > K.r);
    if (K.r < 6) { K.summon(.025, 3, 'Fyrd levy', { line: K.at(6) ? fyrdLine(K) : 'spear' }); K.m.levies.push(K.r + 3); K.m.called++; K.gauge('Levies standing', K.m.levies.length, 3); }
    if (K.at(5) && !K.m.great && K.frac < .5) { K.m.great = true; K.act('The Shire Answers', K2 => K2.summon(.1, 4, 'Great muster', { line: 'spear' }), n => `${fmt(n)} farmers come over the hill`, { icon: '🛡' }); K.m.levies.push(K.r + 4, K.r + 4); }
    const wall = K.m.levies.length >= 3;
    if (wall && !K.m.on) { K.m.on = true; K.m.wall++; K.act('Shield Wall', () => null, 'three levies lock shields', { icon: '🛡', quiet: K.m.wall > 1 }); }
    if (!wall) K.m.on = false;
  },
  hit(K, e) { if (K.m.on) scaleAll(K.incoming(e), 1 - Math.min(.3, .18 * K.pw)); },
  losses(K) {
    if (!K.at(3)) return;
    const leaving = K.m.levies.filter(u => u === K.r + 1).length;
    if (leaving) K.hit(.006 * leaving);
  },
  sum: K => `${pl(K.m.called, 'levy', 'levies')} called, the wall formed ${K.m.wall}×`,
});

/* ---------------- Sunniva: ebb and flow ---------------- */
defSig('sunniva', {
  name: 'Ebb and Flow', icon: '🌊', tag: 'Tide', tags: ['rhythm', 'moves', 'hexes'],
  short: 'Sunniva alternates between two rounds of high tide and two rounds of low tide. High tide reduces allied losses and strengthens allied moves; low tide inflicts enemy losses.',
  tiers: {
    1: 'High tide (rounds 1–2, 5–6 …) reduces allied losses and strengthens allied moves. Low tide (3–4, 7–8 …) inflicts enemy losses each round.',
    3: 'Once, when her host falls below half, she holds the tide high for 3 rounds.',
    5: 'Each tide change exposes the enemy for 2 rounds and lowers their morale.',
    6: 'High tide follows an enemy move. All other rounds have low tide.',
  },
  start(K) { K.m.high = true; K.m.hold = -1; K.m.turns = 0; K.m.foeMoved = -9; },
  move(K, e) {
    if (e.ally === false) K.m.foeMoved = K.r;
    if (K.m.high && allyMove(K, e)) K.strike(.06);
  },
  round(K) {
    let high = K.at(6) && K.r > 0 ? K.m.foeMoved >= K.r - 1 : Math.floor(K.r / 2) % 2 === 0;
    if (K.at(3) && K.m.hold < 0 && K.frac < .5) { K.m.hold = K.r + 3; K.act('Hold the Tide', () => null, 'the river stays high', { icon: '🌊' }); }
    if (K.r < K.m.hold) high = true;
    if (high !== K.m.high) {
      K.m.high = high; K.m.turns++;
      K.act(high ? 'High Tide' : 'Low Tide', K2 => { if (K2.at(5)) { K2.expose(.08, 2); K2.shake(5); } }, high ? 'the river rises around her host' : 'the river falls; the drowned fords open', { icon: '🌊', quiet: K.m.turns > 2 });
    }
    if (!high) K.hit(.012);
    K.gauge(high ? 'High tide' : 'Low tide', K.r + 1);
  },
  hit(K, e) { if (K.m.high) scaleAll(K.incoming(e), 1 - Math.min(.25, .12 * K.pw)); },
  sum: K => `The tide turned ${pl(K.m.turns, 'time')}`,
});

/* ---------------- Hrothgar: cull the pack ---------------- */
defSig('hrothgar', {
  name: 'Break the Pack', icon: '🐺', tag: 'Pack Breaker', tags: ['composition', 'counter', 'morale', 'marks'],
  short: 'When an enemy line falls below half strength, Hrothgar strikes it, shakes its morale and temporarily disables the enemy\'s troop-type advantages.',
  tiers: {
    1: 'When an enemy line drops below half, he springs: it is hit and shaken, and for 3 rounds the enemy loses its troop-type edge over his host.',
    3: 'At the start, he sets a trap on the enemy\'s largest line. It strikes 2 rounds later.',
    5: 'Destroying an enemy line removes the enemy\'s troop-type advantages for the battle.',
    6: 'Each wounded enemy line adds a mark every round.',
  },
  start(K) { K.m.sprung = new Set(); K.m.until = -1; K.m.springs = 0; K.m.forever = false; },
  round(K) {
    if (K.r === 0 && K.at(3)) { let big = null, bn = 0; for (const l of LINES) { const n = lineN(K.theirs, l); if (n > bn) { bn = n; big = l; } } if (big) K.later(2, K2 => K2.hit(.04, { line: big }), 'Wolf Trap', `the traps snap shut on their ${LW[big]}`, '🪤'); }
    for (const l of LINES) {
      const t0 = lineN(K.O.t0, l), n = lineN(K.theirs, l); if (t0 <= 0) continue;
      if (K.at(6) && n < t0 * .5 && n > 0) K.mark(1);
      if (K.at(5) && n < 1 && !K.m.forever) { K.m.forever = true; K.act('A Hole in the Pack', () => null, `their ${LW[l]} are gone; the hole never closes`, { icon: '🐺' }); }
      if (K.m.sprung.has(l) || n >= t0 * .5 || n < 1) continue;
      K.m.sprung.add(l); K.m.springs++; K.m.until = K.r + 3;
      K.act('The Pack Springs', K2 => { const k = K2.hit(.03, { line: l }); K2.shake(10); return k; }, k => `on their wounded ${LW[l]}: ${fmt(k)}; the pack loses its edge`, { icon: '🐺' });
    }
  },
  hit(K, e) {
    if (K.r >= K.m.until && !K.m.forever) return; const inc = K.incoming(e);
    for (const t in inc) { const mine = LN(t); let f = 0; for (const L in COUNTER) if (COUNTER[L][mine]) f += K.foeShare(L) * (1 - 1 / COUNTER[L][mine]); inc[t] *= 1 - f; }
  },
  sum: K => K.m.springs ? `The pack sprang ${pl(K.m.springs, 'time')}${K.m.forever ? '; a hole never closed' : ''}` : 'No line bled enough to spring on',
});

/* ---------------- Ricola: the sluices ---------------- */
defSig('ricola', {
  name: 'Open the Sluices', icon: '🌊', tag: 'Reservoir', tags: ['answer', 'charge-up', 'anti-burst'],
  short: 'Ricola\'s moat fills each round. An enemy move releases the water, reducing her host\'s losses that round and striking the enemy front line.',
  tiers: {
    1: 'Water accumulates each round. When the enemy moves with 2+ water stored, the flood reduces allied losses and strikes harder per water stored.',
    3: 'Each flood weakens the enemy for 2 rounds.',
    5: 'Each flood spends only two thirds of the stored water.',
    6: 'Below 40% strength, release all stored water. Her host is untouchable that round.',
  },
  start(K) { K.m.w = 0; K.m.floods = 0; K.m.fR = -1; K.m.fW = 0; },
  round(K) {
    K.m.w = Math.min(6, K.m.w + 1); K.gauge('Moat', K.m.w, 6);
    if (K.at(6) && !K.m.dam && K.frac < .4) { K.m.dam = true; const w = K.m.w + 3; K.m.w = 0; K.act('Break the Dam', K2 => { K2.untouchable(); return K2.hit(.008 * w); }, n => `the dam goes; ${fmt(n)} are swept away`, { icon: '🌊' }); }
  },
  move(K, e) {
    if (e.ally !== false || K.m.w < 2 || K.m.fR === K.r) return;
    const w = K.m.w; K.m.fR = K.r; K.m.fW = w; K.m.w = K.at(5) ? Math.floor(w / 3) : 0; K.m.floods++;
    K.act('Open the Sluices', K2 => { const n = K2.hit(.006 * w); if (K2.at(3)) K2.weaken(.1, 2); return n; }, n => `${e.label} is met by the flood: ${fmt(n)} drown`, { icon: '🌊' });
  },
  hit(K, e) { if (K.m.fR === K.r) scaleAll(K.incoming(e), 1 - Math.min(.45, .065 * K.m.fW * Math.max(.6, K.pw))); },
  sum: K => `${pl(K.m.floods, 'flood')}${K.m.dam ? ', and the dam broken' : ''}`,
});

/* ---------------- Cuthred: last rites ---------------- */
defSig('cuthred', {
  name: 'Last Rites', icon: '⚰', tag: 'Executioner', tags: ['marks', 'fallen', 'finisher'],
  short: 'Heavy losses place marks on the enemy. At three available marks, Cuthred spends every mark in a single strike.',
  tiers: {
    1: 'A round costing his host {.03}+ marks the enemy. At 3+ marks from any source, spend them all on a strike.',
    3: 'A sufficiently damaging strike raises allied morale.',
    5: 'Below a quarter of his host, losses place twice as many marks and the strike requires only 1 mark.',
    6: 'Each strike exposes the enemy for 2 rounds.',
  },
  start(K) { K.m.rites = 0; K.m.took = 0; },
  losses(K) { if (K.lost >= .03 * Math.max(.6, K.pw)) K.mark(K.at(5) && K.frac < .25 ? 2 : 1); },
  round(K) {
    const need = K.at(5) && K.frac < .25 ? 1 : 3; if (K.marks < need) return;
    K.act('Last Rites', K2 => {
      const n0 = K2.spendMarks(8), n = K2.hit(.012 * n0); K2.m.rites++; K2.m.took += n;
      if (K2.at(3) && n >= K2.B.themStart * .015) K2.cheer(10);
      if (K2.at(6)) K2.expose(.1, 2);
      return [n0, n];
    }, x => `${pl(x[0], 'mark')} spent; ${fmt(x[1])} go into the ground`, { icon: '⚰' });
  },
  sum: K => `${pl(K.m.rites, 'rite')} given, ${fmt(K.m.took)} buried`,
});

/* ---------------- Aethelwyn: the burhs ---------------- */
defSig('aethelwyn', {
  name: 'Ring of Burhs', icon: '🏰', tag: 'Shelter', tags: ['anti-focus', 'counter', 'temporary'],
  short: 'Her three largest lines each receive a burh. Each burh absorbs part of its line\'s losses until its protection is exhausted.',
  tiers: {
    1: 'Her three largest lines each get a burh. A sheltered line takes less than its share of a round; the burh soaks the rest until it falls.',
    3: 'A destroyed burh releases its garrison as temporary troops for 3 rounds.',
    5: 'After 4 quiet rounds, restore a destroyed burh.',
    6: 'The burh that absorbed the most damage becomes permanent and exposes the enemy line that struck it hardest.',
  },
  start(K) { const ls = LINES.filter(l => lineN(K.mine, l) > 0).sort((a, b) => lineN(K.mine, b) - lineN(K.mine, a)).slice(0, 3); K.m.burh = {}; for (const l of ls) K.m.burh[l] = .06; K.m.took = {}; K.m.quiet = 0; K.m.soaked = 0; K.m.fell = 0; K.m.dead = []; },
  hit(K, e) {
    const inc = K.incoming(e), tot = Object.values(inc).reduce((s, v) => s + v, 0); if (tot <= 0) return; let any = false;
    for (const l in K.m.burh) {
      const sh = K.share(l), got = TT.reduce((s, t) => s + (LN(t) === l ? inc[t] || 0 : 0), 0), fair = tot * sh * .88;
      if (got <= fair || got <= 0) continue; any = true;
      const over = got - fair; scaleLine(inc, l, fair / got); K.m.soaked += over; K.m.took[l] = (K.m.took[l] || 0) + over;
      const keep = K.at(6) && Object.keys(K.m.took).sort((a, b) => K.m.took[b] - K.m.took[a])[0] === l;
      if (keep) continue;
      K.m.burh[l] -= over / K.B.start;
      if (K.m.burh[l] <= 0) { delete K.m.burh[l]; K.m.fell++; K.m.dead.push(l); K.act('A Burh Falls', K2 => { if (K2.at(3)) K2.summon(.04, 3, 'Burh garrison', { line: l }); }, `the burh of the ${LW[l]} falls`, { icon: '🏚' }); }
    }
    K.m.quiet = any ? 0 : K.m.quiet + 1;
  },
  round(K) {
    K.gauge('Burhs', Object.keys(K.m.burh).length, 3);
    if (K.at(6) && K.r % 2 === 0 && Object.keys(K.m.took).length) K.expose(.06, 2);
    if (K.at(5) && K.m.dead.length && K.m.quiet >= 4) { const l = K.m.dead.shift(); K.m.burh[l] = .06; K.m.quiet = 0; K.act('The Burh Rises', () => null, `the burh of the ${LW[l]} is raised again`, { icon: '🏰' }); }
  },
  sum: K => `The burhs soaked ${fmt(K.m.soaked)}; ${K.m.fell} fell`,
});

/* ---------------- Wystan: empty larders ---------------- */
defSig('wystan', {
  name: 'The Poacher\'s Map', icon: '🦌', tag: 'Stores', tags: ['opening', 'thresholds', 'theft', 'raise'],
  short: 'Wystan captures the enemy\'s opening move. At each quarter of enemy strength lost, he steals their strongest boon or raises fallen troops.',
  tiers: {
    1: 'Capture the enemy\'s opening move before battle. At 75%, 50% and 25% enemy strength, steal their best boon or raise fallen troops.',
    3: 'His host ignores fatigue.',
    5: 'Each raid weakens the enemy for 2 rounds.',
    6: 'Below 10% enemy strength, surviving enemies begin to desert.',
  },
  start(K) {
    K.m.q = [.75, .5, .25]; K.m.raids = 0; K.m.boons = 0; if (K.at(3)) K.rest();
    const op = (K.foeS.abil || []).filter(ab => ab.trig && ab.fx !== 'passive' && ((ab.trig.at != null && ab.trig.at <= 1) || (ab.trig.every && !ab.trig.from)));
    if (op.length) { const pick = op.sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1))[0]; K.act('Their Stores Are Gone', K2 => K2.capture('The Poacher\'s Map', 3, null, 'the opening is lost', list => list.includes(pick) ? pick : null), x => x ? `${x.name} never happens` : 'their stores are found empty', { icon: '🦌' }); }
  },
  round(K) {
    if (!K.m.q.length || K.foeFrac >= K.m.q[0]) {
      if (K.at(6) && !K.m.last && K.foeFrac < .1 && K.foeN > 0) { K.m.last = true; K.act('The Last Store', K2 => K2.turn(.2, 3, 'Starving', { desert: true }), n => `${fmt(n)} throw down their arms for bread`, { icon: '🍞' }); }
      return;
    }
    while (K.m.q.length && K.foeFrac < K.m.q[0]) K.m.q.shift();
    K.m.raids++;
    K.act('Raid a Store', K2 => { const b = K2.steal(); if (b) K2.m.boons++; else K2.raise(.05); if (K2.at(5)) K2.weaken(.1, 2); return b; }, b => b ? 'their best boon is in his bag' : 'their food feeds his wounded', { icon: '🦌' });
  },
  sum: K => `${pl(K.m.raids, 'store')} raided${K.m.boons ? `, ${K.m.boons} boons taken` : ''}`,
});

/* ---------------- Brihtric: nine halls ---------------- */
const HALLS = [
  ['Hall of Spears', 'a wall of spears', K => K.strike(.25)],
  ['Hall of Horns', 'horns break their nerve', K => K.shake(10)],
  ['Hall of Hounds', 'hounds mark the quarry', K => K.mark(2)],
  ['Hall of Shields', 'the shields come down over the host', K => { K.m.shield = K.r; }],
  ['Hall of Axes', 'axes in their ranks', K => K.hit(.02)],
  ['Hall of Mead', 'the mead-oath rallies the host', K => { K.cheer(15); K.rally(.1, 2); }],
  ['Hall of Smoke', 'smoke hides the charge; their next move is smothered', K => K.silence(1)],
  ['Hall of Wolves', 'wolves fall on their weakest line', K => { let s = null, sn = Infinity; for (const l of LINES) { const n = lineN(K.theirs, l); if (n > 0 && n < sn) { sn = n; s = l; } } K.hit(.03, s ? { line: s } : {}); }],
  ['Hall of Kings', 'the king\'s own riders', K => { if (K.foeFrac < (K.m.vharr && K.at(5) ? .6 : .4)) K.win(); else K.strike(.4); }],
];
const hallCharge = (K, why) => {
  if (K.m.h >= 9) { if (!K.at(6)) return; K.m.h = 0; K.m.cycles++; }
  const i = K.m.h++, [name, text, fn] = HALLS[i], times = K.m.vharr ? 2 : 1;
  K.act(name, K2 => { for (let j = 0; j < times; j++) fn(K2); }, `${why ? why + ': ' : ''}${text}${times > 1 ? ' (the grudge doubles it)' : ''}`, { icon: '⚔', quiet: true });
  K.gauge('Halls ridden', K.m.h, 9);
};
defSig('brihtric', {
  name: 'The Nine Halls', icon: '⚔', tag: 'Procession', tags: ['sequence', 'timing', 'grudge', 'finisher'],
  short: 'Brihtric\'s nine halls charge one each round, always in the same order: spears, horns, hounds, shields, axes, mead, smoke, wolves, and last the Hall of Kings. Against the Vharr, every charge doubles.',
  tiers: {
    1: 'One hall a round, in order, each with its own trick. The ninth ends the battle if the enemy is below 40%. Against the Vharr, every hall charges twice.',
    3: 'Each enemy move immediately summons the next hall.',
    5: 'Each partner signature move summons a hall. Against the Vharr, the Hall of Kings triggers at 60% enemy strength.',
    6: 'The procession repeats after the ninth hall.',
  },
  start(K) { K.m.h = 0; K.m.cycles = 0; K.m.extra = -1; K.m.vharr = K.foeKits.some(x => x.def && x.def.faction === 'vharr'); },
  round(K) { if (K.r === 0 && K.m.vharr) K.log('⚔', 'The Long Grudge', 'Brihtric knows these banners'); hallCharge(K); },
  move(K, e) {
    if (e.sig && e.by === K.id) return;
    if (K.at(3) && e.ally === false && K.m.extra !== K.r) { K.m.extra = K.r; hallCharge(K, `answering ${e.label}`); }
    else if (K.at(5) && e.ally && e.sig && !e.echo) hallCharge(K, 'with his partner');
  },
  hit(K, e) { if (K.m.shield === K.r) scaleAll(K.incoming(e), 1 - Math.min(.4, .25 * K.pw)); },
  sum: K => `${K.m.cycles ? `${K.m.cycles + 1} processions; ` : ''}${K.m.h} of 9 halls rode`,
});

/* ---------------- Eormen: the hearth ---------------- */
defSig('eormen', {
  name: 'The Hearth Undying', icon: '🔥', tag: 'Fuel', tags: ['moves', 'guard', 'fallen', 'raise'],
  short: 'Allied moves add fuel to Eormen\'s hearth. Fuel reduces allied losses and burns away each round. An empty hearth lowers morale.',
  tiers: {
    1: 'Each ally move adds fuel; the more fuel, the smaller her host\'s losses. One fuel burns each round. If the fire goes out, morale falls.',
    3: 'Heavy allied losses also add fuel.',
    5: 'At full fuel, raise fallen troops and reduce the stored fuel.',
    6: 'Fuel stays at 3 or higher. Each move at full fuel also strikes the enemy.',
  },
  start(K) { K.m.f = 3; K.m.out = 0; K.m.banked = 0; },
  move(K, e) {
    if (!allyMove(K, e)) return;
    K.m.f = Math.min(10, K.m.f + 1); K.gauge('Hearth', K.m.f, 10);
    if (K.at(6) && K.m.f >= 10) K.strike(.06);
  },
  losses(K) { if (K.at(3)) K.m.f = Math.min(10, K.m.f + K.lost * 25); },
  round(K) {
    if (K.r === 0) K.act('Light the Hearth', () => null, 'the hearth of the Reach burns on the field', { icon: '🔥', quiet: true });
    if (K.at(5) && K.m.f >= 10) { K.m.f = 5; K.m.banked++; K.act('Bank the Fire', K2 => K2.raise(.1), n => `${fmt(n)} come home to the hearth`, { icon: '🏠' }); }
    const lo = K.at(6) ? 3 : 0, was = K.m.f; K.m.f = Math.max(lo, K.m.f - 1); K.gauge('Hearth', K.m.f, 10);
    if (was > 0 && K.m.f <= 0) { K.m.out++; K.act('The Hearth Goes Out', K2 => K2.cheer(-10), 'the fire dies and the host feels the cold', { icon: '❄' }); }
  },
  hit(K, e) { if (K.m.f > 0) scaleAll(K.incoming(e), 1 - Math.min(.32, .032 * K.m.f * K.pw)); },
  sum: K => `${K.m.out ? `The hearth went out ${K.m.out}×` : 'The hearth never went out'}${K.m.banked ? `; banked ${K.m.banked}×` : ''}`,
});

/* ---------------- Ragnvald: raider and defender ---------------- */
defSig('ragnvald', {
  name: 'Two Coasts', icon: '⛵', tag: 'Raider', tags: ['side', 'turncoats', 'morale', 'opening'],
  short: 'When attacking, Ragnvald recruits defeated enemies as temporary thralls. When defending, he smothers the enemy\'s opening moves.',
  tiers: {
    1: 'Attacking: after an enemy round costing {.05}+, some of them fight for him, then desert. Defending: smother their first 2 moves.',
    3: 'Each departing band of thralls raises allied morale and lowers enemy morale.',
    5: 'Below 40% strength, recruit a large band of thralls and rally his host for 3 rounds.',
    6: 'When attacking, his first round costs fewer losses. When defending, he also recruits thralls.',
  },
  start(K) { K.m.raid = K.side === 'A' || K.at(6); K.m.home = K.side === 'D'; K.m.edge = K.side === 'D' || K.at(6); K.m.thralls = 0; K.m.sold = 0; K.m.bands = []; if (K.m.home) K.silence(2); },
  round(K) {
    if (K.r === 0) K.act(K.m.raid && K.m.home ? 'Every Coast' : K.m.raid ? 'Longships Beach' : 'Home Waters', () => null, K.m.home ? 'he knows where the raiders will land; their first moves are smothered' : 'the longships run up the beach', { icon: '⛵', quiet: true });
    if (K.at(3)) { const leaving = K.m.bands.filter(u => u === K.r).length; if (leaving) { K.m.sold += leaving; K.cheer(4 * leaving); K.shake(2 * leaving); K.log('⛓', 'Thralls Sold', 'the thralls are sold down the coast'); } K.m.bands = K.m.bands.filter(u => u > K.r); }
    if (K.at(5) && !K.m.burnt && K.frac < .4) { K.m.burnt = true; K.act('Burn the Longships', K2 => { K2.rally(.2, 3); return K2.turn(.04, 3, 'Last haul', { desert: true }); }, n => `there is no way home now; ${fmt(n)} more thralls`, { icon: '🔥' }); K.m.bands.push(K.r + 3); }
  },
  hit(K, e) { if (K.m.edge && K.r < (K.m.home ? 2 : 1)) scaleAll(K.incoming(e), 1 - Math.min(.35, (K.m.home ? .2 : .08) * K.pw)); },
  losses(K) {
    if (!K.m.raid || K.foeLost < .05 || K.foeN <= 0 || (K.B.turnedTot || 0) > K.B.themStart * .22) return;
    const n = K.turn(.035, 3, 'Thralls', { desert: true }); if (n < 15) return; K.m.thralls += n; K.m.bands.push(K.r + 3);
    K.act('Thralls', () => n, `${fmt(n)} broken men are taken as thralls`, { icon: '⛓', quiet: K.m.thralls > n });
  },
  sum: K => `${fmt(K.m.thralls)} thralls${K.m.sold ? `, ${K.m.sold} bands sold` : ''}`,
});

/* ---------------- Wynflaed: the agents ---------------- */
const sabotage = (K, ab) => {
  K.silence(1); let weak = null, wn = Infinity; for (const l of LINES) { const n = lineN(K.theirs, l); if (n > 0 && n < wn) { wn = n; weak = l; } }
  const v = Math.min(.06, .02 + .02 * (ab.p || .2) * (ab.pw || 1));
  const n = K.hit(v, weak ? { line: weak } : {});
  if (K.at(3)) K.shake(6); if (K.at(5)) K.weaken(.1, 2);
  if (K.at(6)) { let big = null, bn = 0; for (const l of LINES) { const x = lineN(K.theirs, l); if (x > bn) { bn = x; big = l; } } if (big) K.hit(v * .6, { line: big }); }
  return n;
};
defSig('wynflaed', {
  name: 'Agents in Every Hall', icon: '🕵', tag: 'Sabotage', tags: ['anti-ability', 'marks', 'composition'],
  short: 'Wynflæd redirects enemy timed moves onto their own weakest line. The third sabotage marks and exposes their host.',
  tiers: {
    1: 'Each enemy timed move lands on their own weakest line when due. The third sabotage marks and exposes their host.',
    3: 'Each sabotage lowers enemy morale.',
    5: 'Each sabotage weakens the enemy for 2 rounds.',
    6: 'Sabotaged moves also strike the enemy\'s strongest line.',
  },
  start(K) { K.m.sab = 0; K.m.bare = false; },
  round(K) {
    const due = (K.foeS.abil || []).filter(ab => { const t = ab.trig || {}; if (ab.fx === 'passive' || K.O.captured.has(ab)) return false; if (t.at != null) return !K.O.used.has(ab) && Math.max(0, t.at - (ab.early || 0)) === K.r; if (t.every) return K.r >= t.from && (K.r - t.from) % Math.max(1, t.every - (ab.cd || 0)) === 0; return false; }).sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1));
    if (!due.length || K.m.sab >= 6) return; const ab = due[0];
    K.m.sab++;
    K.act('Sabotage', K2 => sabotage(K2, ab), n => `${ab.name} lands on their own lines: ${fmt(n)}`, { icon: '🕵', unstoppable: true });
    if (K.m.sab === 3 && !K.m.bare) { K.m.bare = true; K.act('The Plan Laid Bare', K2 => { K2.mark(4); K2.expose(.12, 3); }, 'every order they have is known', { icon: '📜' }); }
  },
  sum: K => `${pl(K.m.sab, 'move')} sabotaged${K.m.bare ? '; their plan laid bare' : ''}`,
});

/* ---------------- Sigrun: chosen of the slain ---------------- */
defSig('sigrun', {
  name: 'Chosen of the Slain', icon: '🪽', tag: 'Chooser', tags: ['fallen', 'temporary', 'raise', 'morale'],
  short: 'After heavy losses, Sigrun raises her own fallen or recruits enemy fallen as temporary troops, depending on which host lost more. Four choices trigger her victory song.',
  tiers: {
    1: 'After a {.05}+ round, recruit enemy fallen for 3 rounds if they lost more. Otherwise, raise her own fallen. Four choices trigger the victory song.',
    3: 'Each verse marks the enemy.',
    5: 'The first time she recruits enemy fallen, their last move fires for her side.',
    6: 'She chooses a line for 3 rounds. Whenever it loses troops, its fallen fight for her.',
  },
  start(K) { K.m.verses = 0; K.m.songs = 0; K.m.rode = 0; K.m.rose = 0; K.m.named = null; K.m.until = -1; },
  round(K) {
    if (K.at(6) && !K.m.named && K.r >= 1) {
      let big = null, bn = 0; for (const l of LINES) { const n = lineN(K.theirs, l); if (n > bn) { bn = n; big = l; } }
      if (big) { K.m.named = big; K.m.until = K.r + 3; K.m.lineN = bn; K.act('She Names Them', () => null, `their ${LW[big]} are chosen`, { icon: '🪽' }); }
    }
  },
  losses(K) {
    if (K.m.named && K.r < K.m.until) {
      const now = lineN(K.theirs, K.m.named), lost = Math.max(0, K.m.lineN - now); K.m.lineN = now;
      if (lost > 0) { const n = K.summon(.35 * lost / Math.max(1, K.B.start), 2, 'The named', { raw: true, line: 'rider' }); K.m.rode += n; }
    }
    const big = Math.max(K.lost, K.foeLost); if (big < .05 * Math.max(.6, K.pw)) return;
    const foes = K.foeLost > K.lost;
    K.act(foes ? 'Chosen from Their Slain' : 'Chosen from Her Kin', K2 => {
      let n; if (foes) {
        n = K2.summon(.1 * K2.foeLost * K2.B.themStart / Math.max(1, K2.B.start), 3, 'The chosen', { raw: true, line: 'rider' }); K2.m.rode += n;
        const ab = K2.O.lastAb; if (K2.at(5) && !K2.m.banner && ab && ab.fx !== 'passive') { K2.m.banner = true; K2.copyAbility({ ...ab, by: K2.by, name: 'Chosen Banner: ' + ab.name, pw: Math.max(.5, K2.pw), trig: {}, again: 0 }); }
      } else { n = K2.raise(.045); K2.m.rose += n; }
      K2.m.verses++; if (K2.at(3)) K2.mark(1); K2.gauge('Verses', K2.m.verses, 4); return n;
    }, n => foes ? `${fmt(n)} of the slain ride for her` : `${fmt(n)} of her kin rise`, { icon: '🪽', quiet: K.m.verses > 2 });
    if (K.m.verses >= 4) { K.m.verses = 0; K.m.songs++; K.act('The Victory Song', K2 => { K2.cheer(12); K2.shake(9); }, 'she sings, and the field hears it', { icon: '🎶' }); }
  },
  sum: K => `${fmt(K.m.rode)} chosen rode, ${fmt(K.m.rose)} rose; ${pl(K.m.songs, 'song')}`,
});

/* ---------------- Oswin: not one step ---------------- */
defSig('oswin', {
  name: 'The Unbowed Guard', icon: '🪨', tag: 'Unbowed', tags: ['no-rout', 'duration', 'attrition', 'marks'],
  short: 'Oswin\'s host is immune to routing. At broken morale, it suffers additional losses each round. Its attack grows as the battle continues.',
  tiers: {
    1: 'His host cannot rout. At broken morale, it loses an additional {.03} each round. Its attack increases each round from round 4.',
    3: 'Every round he holds while outnumbered, he marks the enemy.',
    5: 'Each round spent fighting at broken morale also triggers a heavy strike.',
    6: 'Below 15% strength, his host cannot be wiped out and strikes the enemy every round.',
  },
  start(K) { K.m.bled = 0; K.m.last = false; },
  rout(K) {
    K.m.bled++; K.sacrifice(.03 * Math.max(.6, Math.min(1.2, 1 / K.pw)));
    if (K.m.bled === 1) K.act('Not One Step', () => null, 'the line should break, and stands', { icon: '🪨' });
    if (K.at(5)) K.strike(.25);
    return true;
  },
  round(K) {
    if (K.r >= 3) { K.strike(Math.min(.36, .06 * (K.r - 2))); if (K.r === 3) K.act('The Old Guard Remembers', () => null, 'forty years of standing their ground', { icon: '🪨', quiet: true }); }
    if (K.at(3) && K.foeN > K.n) K.mark(1);
    if (K.morale <= 0 && K.at(5)) K.strike(.25);
    if (K.at(6) && K.frac < .15) { K.holdOn(1); K.hit(.02); if (!K.m.last) { K.m.last = true; K.act('The Last of the Old Guard', () => null, 'they will be the last to leave', { icon: '🪨' }); } }
    K.gauge('Rounds stood', K.r + 1);
  },
  sum: K => K.m.bled ? `Stood ${pl(K.m.bled, 'round')} past breaking` : 'Never came close to breaking',
});

/* ---------------- Hildegyth: the ravens ---------------- */
defSig('hildegyth', {
  name: 'The Raven\'s Due', icon: '🐦', tag: 'Carrion', tags: ['fallen', 'morale', 'smother', 'avenger'],
  short: 'Losses on either side gather ravens. At sufficient numbers, the ravens harry and mark a more shaken enemy, or prepare a retaliatory strike.',
  tiers: {
    1: 'Losses on either side gather ravens. At 6, harry and mark the enemy if their morale is lower; otherwise, strike next round.',
    3: 'Each raven descent smothers the enemy\'s next move.',
    5: 'Below half strength, ravens gather twice as fast.',
    6: 'At 12 ravens, the entire flock strikes the enemy.',
  },
  start(K) { K.m.rav = 0; K.m.desc = 0; K.m.storms = 0; },
  losses(K) {
    const add = (K.lost + K.foeLost * K.B.themStart / Math.max(1, K.B.start)) * 15 * (K.at(5) && K.frac < .5 ? 2 : 1);
    K.m.rav += add; K.gauge('Ravens', K.m.rav, K.at(6) ? 12 : 6);
    if (K.at(6) && K.m.rav >= 12) {
      K.m.rav -= 12; K.m.storms++; K.act('Raven-storm', K2 => { const n = K2.hit(.03); K2.shake(10); return n; }, n => `the whole flock falls on them: ${fmt(n)}`, { icon: '🐦' }); return;
    }
    if (K.m.rav < 6 || (K.at(6) && K.m.rav < 12 && K.m.desc >= 2 && K.m.rav < 9)) return;
    K.m.rav -= 6; K.m.desc++;
    const harry = K.foeMorale <= K.morale;
    K.act('The Ravens Descend', K2 => { if (harry) { K2.shake(7); K2.mark(2); } else K2.later(1, K3 => K3.strike(.35), 'Raven\'s Due', 'she avenges the fallen'); if (K2.at(3)) K2.silence(1); }, harry ? 'they harry the wavering enemy' : 'they wait for her answer', { icon: '🐦', quiet: K.m.desc > 2 });
  },
  sum: K => `The ravens came down ${pl(K.m.desc + K.m.storms, 'time')}`,
});

/* ---------------- Ealdred: the chronicle ---------------- */
defSig('ealdred', {
  name: 'The Chronicle Read Aloud', icon: '📖', tag: 'Replay', tags: ['moves', 'copy', 'refire'],
  short: 'Ealdred records allied moves. When the chronicle is ready, every recorded ordinary move type fires again, along with the last two signature moves at half strength.',
  tiers: {
    1: 'After 4 allied moves, every distinct ordinary move made so far fires again, and the last 2 signature moves fire at half strength.',
    3: 'Each repeated move marks the enemy.',
    5: 'Read the chronicle again after 6 additional moves.',
    6: 'Each allied move gains strength after a reading.',
  },
  start(K) { K.m.abs = []; K.m.acts = []; K.m.n = 0; K.m.reads = 0; K.m.need = 4; },
  move(K, e) {
    if (!allyMove(K, e) || e.echo) return;
    if (e.sig) { const a = K.B.lastAct; if (a) { K.m.acts.push(a); if (K.m.acts.length > 2) K.m.acts.shift(); } }
    else { const ab = K.B.lastAb; if (ab && !K.m.abs.includes(ab) && ab.fx !== 'passive') K.m.abs.push(ab); }
    K.m.n++; K.gauge('Chronicle', K.m.n, K.m.need);
    if (K.m.reads && K.at(6)) K.strike(.04);
  },
  round(K) {
    if (K.m.n < K.m.need || (K.m.reads >= (K.at(5) ? 2 : 1))) return;
    K.m.reads++; K.m.n = 0; K.m.need = 6;
    const abs = K.m.abs.slice(0, 6), acts = K.m.acts.slice();
    K.act('The Chronicle Read Aloud', K2 => { for (const ab of abs) K2.copyAbility(ab); for (const a of acts) K2.copy(a, .5); if (K2.at(3)) K2.mark(abs.length + acts.length); return abs.length + acts.length; }, n => `${pl(n, 'deed')} retold, and done again`, { icon: '📖' });
  },
  sum: K => K.m.reads ? `Read the chronicle ${pl(K.m.reads, 'time')}` : 'The page was never filled',
});

/* ---------------- Aelfric: the initiative ---------------- */
defSig('aelfric', {
  name: 'The First Spear', icon: '🗡', tag: 'Initiative', tags: ['duel', 'momentum', 'moves', 'marks'],
  short: 'Ælfric duels for the initiative. While he holds it, allied moves gain strength and the enemy is marked each round. Losing a round forfeits the initiative.',
  tiers: {
    1: 'Duel in round 1. Holding initiative strengthens allied moves and marks the enemy each round. Losing a round forfeits it; duel every 2 rounds.',
    3: 'Winning initiative strikes the enemy and lowers their morale.',
    5: 'Initiative is protected for 2 rounds after being won.',
    6: 'Holding initiative for 5 rounds breaks enemy morale.',
  },
  start(K) { K.m.init = false; K.m.held = 0; K.m.tot = 0; K.m.seized = 0; K.m.safe = -1; K.m.next = 0; },
  move(K, e) { if (K.m.init && allyMove(K, e)) K.strike(.07); },
  round(K) {
    if (K.m.init) { K.mark(1); K.m.held++; K.m.tot++; K.gauge('Initiative', K.m.held); if (K.at(6) && K.m.held >= 5 && !K.m.broke) { K.m.broke = true; K.act('Twenty Years', K2 => { K2.shake(25); K2.mark(3); }, 'the enemy remembers every first spear', { icon: '🗡' }); } return; }
    if (K.r < K.m.next) return;
    K.m.next = K.r + 2;
    K.act(K.r === 0 ? 'The First Spear' : 'Seize the Initiative', K2 => {
      const w = K2.duel(1.15); if (!w) return false;
      K2.m.init = true; K2.m.held = 0; K2.m.seized++; K2.m.safe = K2.r + (K2.at(5) ? 2 : 0);
      if (K2.m.seized === 1) K2.form('First Spear', `${K2.by} holds the field`);
      if (K2.at(3)) { K2.hit(.025); K2.shake(10); }
      return true;
    }, w => w ? 'the spear flies first; the initiative is his' : 'the spear is turned; the enemy keeps the initiative', { icon: '🗡' });
  },
  losses(K) { if (K.m.init && K.r > K.m.safe && K.lost > K.foeLost * 1.05) { K.m.init = false; K.m.next = Math.max(K.m.next, K.r + 2); K.log('🗡', 'Initiative Lost', 'the enemy takes the initiative'); } },
  sum: K => `Held the initiative ${pl(K.m.tot, 'round')}, seized it ${K.m.seized}×`,
});

/* ---------------- Eadgyth: the burning isle ---------------- */
defSig('eadgyth', {
  name: 'The Isle Still Burns', icon: '🔥', tag: 'Mirror Fire', tags: ['fallen', 'sacrifice', 'temporary', 'spectacle'],
  short: 'Eadgyth reflects a share of her host\'s losses onto the enemy. Departing temporary troops also strike the enemy. At low strength, she becomes the Queen of Cinders.',
  tiers: {
    1: 'Each round, the enemy loses a share of what her host lost. Temporary troops leaving her side burn the enemy as they go.',
    3: 'Departing allied summons and turncoats strike harder and mark the enemy.',
    5: 'Below 40% strength, become the Queen of Cinders: reflected losses double and weaken the enemy.',
    6: 'As Queen of Cinders, sacrifice a tenth of her host to inflict many times as many enemy losses.',
  },
  start(K) { K.m.burnt = 0; K.m.plist = []; },
  round(K) {
    if (K.at(5) && !K.formName && K.frac < .4) {
      K.act('Queen of Cinders', K2 => { K2.form('Queen of Cinders', `${K2.by} becomes the fire`); if (K2.at(6)) { const n = K2.sacrifice(.1); K2.hit(Math.min(.35, n * 2.5 / Math.max(1, K2.foeN)), { raw: true }); return n; } return 0; }, n => n ? `${fmt(n)} go into the pyre; the blaze answers` : 'the queen becomes the fire', { icon: '🔥' });
    }
  },
  losses(K) {
    const cinder = K.formName ? 2 : 1, lostN = K.B.lostR || 0;
    let n = 0; if (lostN > 0 && K.foeN > 0) n += K.hit(Math.min(.2, lostN * .32 * cinder / K.foeN));
    const now = new Set(K.B.pools), gone = (K.m.plist || []).filter(p => !now.has(p)).reduce((s2, p) => s2 + (p.n || 0), 0); K.m.plist = K.B.pools.slice();
    if (gone > 5 && K.foeN > 0) { const t = K.hit(Math.min(.15, gone * (K.at(3) ? .5 : .3) / K.foeN)); n += t; if (K.at(3)) K.mark(1); K.log('🔥', 'Torches', `${fmt(gone)} leaving her side go up as torches: ${fmt(t)} burn`); }
    if (cinder > 1 && n > 0) K.weaken(.06, 1);
    K.m.burnt += n; K.gauge('Burned', K.m.burnt);
    if (n > 0 && K.once('mirror')) K.act('The Isle Burns', () => n, `her fallen burn them: ${fmt(n)}`, { icon: '🔥' });
  },
  sum: K => `Her fire took ${fmt(K.m.burnt)}${K.formName ? ' as Queen of Cinders' : ''}`,
});

/* ---------------- Sigeweard: the gate ---------------- */
defSig('sigeweard', {
  name: 'Thirty Winters', icon: '🚪', tag: 'Siege Arc', tags: ['duration', 'stall', 'burst', 'delays'],
  short: 'With the gate closed, Sigeweard\'s host deals and takes reduced damage while weakening the enemy each round. Opening the gate releases a sally.',
  tiers: {
    1: 'Closed gate: reduced losses and attack, plus enemy weaken each winter (round). When enemy morale breaks or 6 winters pass, release a sally.',
    3: 'While the gate is closed, his host cannot be wiped out and ignores fatigue.',
    5: 'After the sally, the gate can be shut once more if his host falls below 40%.',
    6: 'All allied delayed effects are held until the sally, then land together.',
  },
  start(K) { K.m.shut = true; K.m.w = 0; K.m.sallies = 0; K.m.reshut = false; if (K.at(3)) K.rest(); },
  round(K) {
    if (K.m.shut) {
      if (K.r > 0) K.m.w++; K.weaken(Math.min(.22, .035 * K.m.w), 1); K.gauge('Winters', K.m.w, 6);
      if (K.at(3)) K.holdOn(1);
      if (K.r === 0) K.act('The Gate Is Shut', () => null, 'the great gate closes', { icon: '🚪' });
      if (K.m.w >= 6 || (K.r > 1 && K.foeMorale < 45)) {
        const w = Math.max(1, K.m.w); K.m.shut = false; K.m.sallies++;
        K.act('The Gate Opens', K2 => { K2.strike(Math.min(1, .16 * w)); K2.shake(3 * w); if (K2.at(6)) { K2.hasten(9); K2.amplify(.1 * w); } }, `${pl(w, 'winter')} come out at once`, { icon: '🚪' });
        K.m.w = 0;
      }
    } else if (K.at(5) && !K.m.reshut && K.frac < .4) { K.m.reshut = true; K.m.shut = true; K.act('Bar the Gate', () => null, 'the gate shuts again', { icon: '🚪' }); }
  },
  hit(K, e) { if (!K.m.shut) return; scaleAll(K.incoming(e), 1 - Math.min(.45, .32 * K.pw)); scaleAll(K.outgoing(e), .75); },
  sum: K => `${pl(K.m.sallies, 'sally', 'sallies')} from the gate`,
});

/* ---------------- Aethelric: the unmapped road ---------------- */
defSig('aethelric', {
  name: 'The Unmapped Road', icon: '🗺', tag: 'Flank Arrival', tags: ['absence', 'arrival', 'riders', 'delays'],
  short: 'Æthelric withdraws his riders for three rounds, during which they deal and take zero damage. They return behind the enemy in a powerful charge.',
  tiers: {
    1: 'Riders withdraw in rounds 1–3, dealing and taking zero losses. In round 4, their return strikes by rider count, exposes and shakes the enemy.',
    3: 'The arrival smothers the enemy\'s next 2 moves.',
    5: 'Every allied delayed effect lands with his arrival.',
    6: 'His riders withdraw again 3 rounds after arriving, then return once more.',
  },
  start(K) { K.m.away = true; K.m.until = 3; K.m.arr = 0; K.m.trips = 1; K.m.rid = K.share('rider'); },
  round(K) {
    if (K.r === 0) K.act('Already Gone', () => null, K.m.rid > .05 ? 'his riders are on a road no map shows' : 'he rides alone down a road no map shows', { icon: '🗺' });
    if (K.m.away && K.r >= K.m.until) {
      K.m.away = false; K.m.arr++; const rid = Math.max(.08, K.share('rider'));
      K.act('Out of the Rear', K2 => { const n = K2.hit(Math.min(.3, .03 + .2 * rid)); K2.expose(.12, 2); K2.shake(12); if (K2.at(3)) K2.silence(2); if (K2.at(5)) K2.hasten(9); return n; }, n => `riders burst from behind their lines: ${fmt(n)}`, { icon: '🐎' });
      if (K.at(6) && K.m.trips < 2) { K.m.trips++; K.m.back = K.r + 3; }
    }
    if (K.m.back === K.r) { K.m.away = true; K.m.until = K.r + 3; K.log('🗺', 'Gone Again', 'the riders melt back onto the road'); }
  },
  hit(K, e) {
    if (!K.m.away) return; const rid = K.share('rider'); if (rid <= 0) return;
    scaleLine(K.incoming(e), 'rider', 0); scaleAll(K.outgoing(e), 1 - .85 * rid);
  },
  sum: K => `Came out of the rear ${pl(K.m.arr, 'time')}`,
});

})();
