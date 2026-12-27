/* Wanderer signatures (see sigcore.js for the vocabulary)
   Contracts and debts, copies and replicas, currencies turned into other currencies,
   loyalty that can be bought, tricks that punish the enemy's moves, songs that grow. */
(() => {
  // bring back a share of the starting host (not of the fallen), within the engine's caps
  const raiseAbs = (K, f) => K.raise(f / Math.max(.03, 1 - K.frac) / Math.max(.2, K.pw));
  const foeAb = (K, label) => (K.foeS.abil || []).find(a => a.name === label) || null;
  const pct = v => Math.round(v * 100) + '%';
  const enemyGuard = K => K.O.buf.some(b => !b.hex && b.k === 'guard' && b.from <= K.r && b.until > K.r);
  const LINE_NAME = { spear: 'Spears', archer: 'Bows', rider: 'Horse', siege: 'Engines' };

  /* ---------------- Common ---------------- */

  defSig('cassia', {
    name: 'Stipendium', icon: '🪙', tag: 'Payday', tags: ['turncoat', 'momentum', 'temp'],
    short: 'Every third round is payday. If her side out-killed the enemy since the last one, {.06} of the enemy take her coin and fight for her for 3 rounds. A missed payday rolls over and the next one hires more.',
    tiers: {
      1: 'Payday every 3 rounds: winning the stretch hires {.06} of the enemy for 3 rounds. Missed paydays roll over into a bigger one.',
      3: 'Hired for good: when the contract ends, the hired blades leave the field instead of going home.',
      5: 'Emergency wages: the round her host first falls below half is a payday, win or lose.',
      6: 'Advance pay: each hiring payday she spends 1% of her own host as earnest money, and half as many again take the coin.',
    },
    start(K) { K.m.led = 0; K.m.roll = 0; K.m.hired = 0; },
    losses(K) { K.m.led += K.foeLost * K.B.themStart - K.lost * K.B.start; },
    round(K) {
      const emergency = K.at(5) && K.frac < .5 && K.once('emerg');
      if ((K.r + 1) % 3 !== 0 && !emergency) return;
      if (K.m.led > 0 || emergency) {
        const f = .06 * (1 + .5 * K.m.roll);
        K.act('Payday', K2 => { const b = K2.at(6) ? K2.sacrifice(.01) : 0; const n = K2.turn(f * (b ? 1.5 : 1), 3, 'Hired blades', { desert: K2.at(3) }); K2.m.hired += n; return { n, b }; },
          x => `${fmt(x ? x.n : 0)} enemy soldiers take the coin${K.m.roll ? ` (${K.m.roll} payday${K.m.roll > 1 ? 's' : ''} owed)` : ''}${x && x.b ? ` (${fmt(x.b)} of her own paid as earnest money)` : ''}`);
        K.m.roll = 0;
      } else { K.m.roll = Math.min(3, K.m.roll + 1); K.log('🪙', 'Payday · owed', 'no one takes the coin; the wages roll over'); }
      K.m.led = 0; K.gauge('Wages owed', K.m.roll, 3);
    },
    sum: K => K.m.hired ? `Hired ${fmt(K.m.hired)} enemy soldiers` : 'No one took the coin',
  });

  defSig('marcus', {
    name: 'Via Strata', icon: '🛤', tag: 'Hastener', tags: ['delay', 'haste', 'raise'],
    short: 'Every second round he paves a mile: everything his side has waiting arrives a round sooner. With nothing on the road, he sends a supply cart that lands 3 rounds later.',
    tiers: {
      1: 'Paves every 2 rounds: his side\'s delayed effects come 1 round sooner. An empty road gets a supply cart (fallen return, morale up).',
      3: 'A paved road carries more: whatever he speeds up lands stronger.',
      5: 'The road runs one way: each mile he paves, the enemy\'s delayed effects wait a round longer.',
      6: 'Return trip: a cart that arrives early is sent out again at once.',
    },
    start(K) { K.m.carts = 0; K.m.miles = 0; },
    round(K) {
      if (K.r % 2 !== 1) return;
      if (K.pending > 0) {
        K.act('Paved Mile', K2 => { const n = K2.hasten(1); if (K2.at(3)) K2.amplify(.15); if (K2.at(5)) K2.delayFoe(1); K2.m.miles++; return n; }, n => `${n} waiting effect${n === 1 ? " comes" : "s come"} a round sooner`, { quiet: K.m.miles > 1 });
      } else K.act('Supply Cart', K2 => { K2.m.carts++; const sent = K2.r; K2.later(3, (K3, x) => { const n = raiseAbs(K3, .025 * x.amp); K3.cheer(8 * x.amp); if (K3.at(6) && K3.r < sent + 3) K3.later(3, x.fn, 'Supply cart', 'the cart rolls back in'); return n; }, 'Supply cart', 'the cart rolls in: the wounded climb aboard'); }, 'a cart sets out down the road');
    },
    sum: K => `${K.m.miles} miles paved, ${K.m.carts} cart${K.m.carts === 1 ? '' : 's'} sent`,
  });

  defSig('ayo', {
    name: 'Call and Response', icon: '🥁', tag: 'Chain', tags: ['moves', 'chain', 'copy'],
    short: 'A move on her side calls; a move in the very next round answers, and the drum repeats both at half. Each answer adds a link. A silent round breaks the chain; an unanswered call, the drum answers alone.',
    tiers: {
      1: 'An allied move answered the next round: both ordinary moves fire again at half, with a drum strike. Unanswered, the drum strikes alone.',
      3: 'Keep going: the first time morale falls below 40, the drum steadies the host.',
      5: 'The market answers too: an enemy move can answer her call (only her side\'s moves are repeated).',
      6: 'The whole market joins: from the third link on, the repeats fire at full strength.',
    },
    start(K) { K.m.rd = {}; K.m.chain = 0; K.m.best = 0; },
    move(K, e) {
      if (e.echo) return; if (e.sig && e.by === K.id) return;
      if (!e.ally) { if (K.at(5)) (K.m.rd[K.r] = K.m.rd[K.r] || { foe: true }).foe = true; return; }
      const x = K.m.rd[K.r] = K.m.rd[K.r] || {}; x.ally = true; if (!e.sig && K.B.lastAb) x.ab = K.B.lastAb; else x.sig = true;
    },
    round(K) {
      if (K.at(3) && K.morale < 40 && K.once('keep')) K.act('Keep Going', K2 => K2.cheer(25), 'the drum says keep going; the host keeps going');
      const call = K.m.rd[K.r - 2], ans = K.m.rd[K.r - 1];
      if (!ans || !(ans.ally || ans.foe)) { if (call && call.ally && !K.m.chain) K.act('The Drum Answers', K2 => K2.strike(.15), 'no one answers the call, so the drum does', { quiet: true }); else if (K.m.chain) K.log('🥁', 'The Chain Breaks', `a silent round ends a chain of ${K.m.chain}`); K.m.chain = 0; K.gauge('Chain', 0); return; }
      if (!call || !call.ally) return;
      K.m.chain++; K.m.best = Math.max(K.m.best, K.m.chain); K.gauge('Chain', K.m.chain);
      const full = K.at(6) && K.m.chain >= 3, f = full ? 1 : .5;
      K.act('Call and Response', K2 => { let s = 0;
        for (const ab of [call.ab, ans.ab]) if (ab) { K2.copyAbility({ ...ab, name: `${ab.name} (answered)`, pw: (ab.pw || 1) * f, trig: {} }); s++; }
        K2.strike((call.sig || ans.sig || !s ? .14 : .08) * f); return s; }, s => `link ${K.m.chain}: the drum answers${s ? ` with ${s} move${s === 1 ? '' : 's'} again` : ''}`, { quiet: K.m.chain > 2 });
    },
    sum: K => `Longest chain: ${K.m.best}`,
  });

  defSig('aino', {
    name: 'Hole in the Ice', icon: '🎣', tag: 'Patience', tags: ['quiet', 'raise', 'duration'],
    short: 'Every quiet round (her host loses little, or less than the enemy) puts a fish on the line, up to 5. When a round goes badly, she hauls the catch: fallen soldiers come back, more for every fish.',
    tiers: {
      1: 'Quiet rounds add fish (max 5). A round costing {.06}+ hauls the catch: {.009} of the host back per fish.',
      3: 'The ice cracks under the enemy at the haul: their attack falls next round.',
      5: 'A round where the enemy loses heavily hooks two fish.',
      6: 'Never home empty: her first haul counts at least 3 fish.',
    },
    start(K) { K.m.fish = 0; K.m.hauled = 0; K.gauge('Fish', 0, 5); },
    losses(K) {
      if (K.lost < .045 || K.lost * K.B.start < K.foeLost * K.B.themStart * 1.1) { K.m.fish = Math.min(5, K.m.fish + (K.at(5) && K.foeLost >= .05 ? 2 : 1)); K.gauge('Fish', K.m.fish, 5); }
      const bad = K.lost >= .06 * Math.max(.7, K.pw) || (K.m.fish >= 5 && K.frac < .6);
      if (bad && K.m.fish >= 1 && K.frac < .97) {
        const f = Math.max(K.m.fish, K.at(6) && !K.m.hauled ? 3 : 0);
        K.act('The Catch', K2 => { const n = raiseAbs(K2, .009 * f * K2.pw); if (K2.at(3)) K2.weaken(.12, 2); return n; }, n => `${f} fish through the ice: ${fmt(n || 0)} soldiers back on their feet`);
        K.m.hauled += f; K.m.fish = 0; K.gauge('Fish', 0, 5);
      }
    },
    sum: K => K.m.hauled ? `Hauled ${K.m.hauled} fish` : 'The line never bit',
  });

  defSig('flavia', {
    name: 'Curfew Bell', icon: '🔔', tag: 'Curfew', tags: ['enemy-moves', 'tempo', 'cancel'],
    short: 'The bell rings at the enemy\'s first move, and curfew follows every move they make: for 2 rounds, their moves are held indoors. Timed moves that miss their hour are lost.',
    tiers: {
      1: 'For 2 rounds after an enemy move, up to 2 of their due moves are held (a timed one is lost). A quiet curfew round: the watch patrols (strike, mark).',
      3: 'Patrols: each move the curfew holds pays her watch a strike.',
      5: 'Lanterns out: each held move costs its owners morale and leaves a mark on them.',
      6: 'The city sleeps soundly: at the start, her watch holds their strongest move for 2 rounds.',
    },
    open(K) { if (!K.at(6)) return null; const ab = K.capture('The Sleeping City', 2); return ab ? ab.name : null; },
    openName: 'Night Watch', openText: x => x ? `the watch keeps ${x} off the streets` : 'the watch is set before dawn',
    start(K) { K.m.held = 0; K.m.moved = -9; },
    due(K, ab) {
      const t = ab.trig || {}, used = K.O.used.has(ab);
      if (t.at != null) return !used && Math.max(0, t.at - (ab.early || 0)) === K.r;
      if (t.every) return K.r >= t.from && (K.r - t.from) % Math.max(1, t.every - (ab.cd || 0)) === 0;
      if (t.below) return !used && K.foeN < K.B.themStart * t.below;
      if (t.enemyBelow) return !used && K.n < K.B.start * t.enemyBelow;
      return false;
    },
    move(K, e) { if (e.ally || e.echo) return; if (!K.m.bell) { K.m.bell = true; K.log('🔔', 'The Bell', 'curfew is called'); } K.m.moved = K.r; },
    round(K) {
      if (!K.m.bell || K.r - K.m.moved > 2 || K.r === K.m.moved) return;
      const list = (K.foeS.abil || []).filter(ab => ab.fx !== 'passive' && !K.O.captured.has(ab) && this.due(K, ab)).slice(0, 2);
      if (!list.length) { K.act('Quiet Streets', K2 => { K2.strike(.16); K2.mark(1); }, 'the streets are empty; the watch walks them in force', { quiet: true }); return; }
      K.act('Curfew', K2 => { let n = 0; for (const ab of list) if (K2.capture('Curfew', 1, null, 'the curfew lifts', l => l.includes(ab) ? ab : null)) n++;
        if (K2.at(3) && n) K2.strike(.12 * n); if (K2.at(5) && n) { K2.shake(4 * n); K2.mark(n); } K2.m.held += n; return n; },
      n => `${list.map(a => a.name).join(' and ')} kept indoors this round`);
    },
    sum: K => `Curfew held ${K.m.held} move${K.m.held === 1 ? '' : 's'}`,
  });

  defSig('tunde', {
    name: 'The Village Ram', icon: '🔨', tag: 'Salvage', tags: ['fallen', 'siege', 'city'],
    short: 'Every soldier who falls leaves timber and iron. Each 3.5% of his host fallen is a plank; at 4 planks he swings a ram into the enemy, twice as hard against walls.',
    tiers: {
      1: 'Fallen become planks (every 3.5% of his host). Four planks: the ram kills {.04} of the enemy (double against a city).',
      3: 'His engines salvage too: with siege in the host, a plank is added every 2 rounds.',
      5: 'Each ram leaves a frame behind: the next one needs a plank fewer.',
      6: 'Against a city, the first ram breaks the gate: the garrison\'s best move is held for the rest of the battle.',
    },
    start(K) { K.m.scrap = 0; K.m.planks = 0; K.m.need = 4; K.m.rams = 0; },
    losses(K) {
      K.m.scrap += K.lost; while (K.m.scrap >= .035) { K.m.scrap -= .035; K.m.planks++; }
      if (K.at(3) && K.r % 2 === 1 && K.share('siege') >= .04) K.m.planks++;
      K.gauge('Planks', K.m.planks, K.m.need);
      if (K.m.planks < K.m.need) return;
      K.m.planks -= K.m.need; const city = !!K.foeS.isCity;
      K.act('Swing the Ram', K2 => { const n = K2.hit(.04 * (city ? 2 : 1)); if (K2.at(6) && city && K2.once('gate')) K2.capture('Gate Broken', 60); K2.m.rams++; if (K2.at(5)) K2.m.need = Math.max(2, K2.m.need - 1); return n; }, n => `${fmt(n || 0)} fall to the village ram${city ? ' at the gate' : ''}`);
    },
    sum: K => `Swung the ram ${K.m.rams} time${K.m.rams === 1 ? '' : 's'}`,
  });

  /* ---------------- Uncommon ---------------- */

  defSig('adebayo', {
    name: 'Owed in Full', icon: '📒', tag: 'Debt', tags: ['delay', 'revenge', 'debt'],
    short: 'Every round his host bleeds, the enemy\'s debt goes in the ledger. Three rounds later each debt is collected: the enemy loses a share of what it took.',
    tiers: {
      1: 'Each round costing 1.5%+ of his host is a debt, collected 3 rounds later as enemy losses.',
      3: 'Interest: every round a debt waits unpaid, it grows.',
      5: 'Creditors protect their debtor: if his host would rout with debts open, it holds and every debt falls due at once.',
      6: 'Foreclosure: debts collected from a broken enemy (below 40%) also take soldiers into his service.',
    },
    start(K) { K.m.debts = []; K.m.got = 0; },
    losses(K) {
      if (K.lost < .015 || K.r > 50) return; const owed = K.lost;
      const x = K.later(3, (K2, x2) => {
        K2.m.debts = K2.m.debts.filter(d => d !== x2);
        K2.act('Debt Collected', K3 => { const n = K3.hit(Math.min(.3, owed * .4 * x2.amp)); const t = K3.at(6) && K3.foeFrac < .4 ? K3.turn(owed * .25 * x2.amp, 3, 'Foreclosed', { desert: true }) : 0; K3.m.got++; return { n, t }; },
          y => `${fmt(y ? y.n : 0)} enemy pay what they owe${y && y.t ? `; ${fmt(y.t)} are taken as payment` : ''}`);
      }, 'Ledger', `a debt of ${pct(owed)} falls due`, '📒');
      K.m.debts.push(x); K.gauge('Debts open', K.m.debts.length);
    },
    round(K) { if (K.at(3)) for (const x of K.m.debts) x.amp += .1; },
    rout(K) {
      if (!K.at(5) || !K.m.debts.length || !K.once('creditors')) return false;
      K.act('Creditors\' Protection', K2 => { K2.cheer(30); for (const x of K2.m.debts) x.at = K2.r + 1; return K2.m.debts.length; }, n => `the host cannot run while it is owed: ${n} debt${n === 1 ? '' : 's'} called in`, { unstoppable: true });
      return true;
    },
    sum: K => `Collected ${K.m.got} debt${K.m.got === 1 ? '' : 's'}`,
  });

  defSig('lucia', {
    name: 'The Lantern Never Fails', icon: '🏮', tag: 'Ward', tags: ['anti-summon', 'expose', 'enemy-moves'],
    short: 'Every enemy move is made in her light and leaves them exposed. Ghosts and borrowed soldiers cannot stand in it: the enemy\'s temporary troops wither each round.',
    tiers: {
      1: 'After each enemy move, the enemy takes {.09} more damage for 2 rounds. Enemy temporary troops lose a quarter each round.',
      3: 'Caught in the light: each revealed move also costs its owners a little morale.',
      5: 'What the light shows stays marked: each revealed move leaves a mark on the enemy.',
      6: 'Ghosts walk with her: enemy temporary troops she withers come back as hers for 2 rounds.',
    },
    start(K) { K.m.shown = 0; K.m.burned = 0; },
    move(K, e) {
      if (e.ally || e.echo || K.m.lit === K.r) return; K.m.lit = K.r;
      K.act('In the Light', K2 => { K2.expose(.09, 2); if (K2.at(3)) K2.shake(3); if (K2.at(5)) K2.mark(1); K2.m.shown++; }, `the lantern shows ${e.label}`, { quiet: K.m.shown > 1 });
    },
    round(K) {
      const temp = K.O.pools.reduce((s, p) => s + (p.gone ? 0 : p.n), 0);
      if (temp > K.foeN * .01) K.act('Ghosts Flee the Light', K2 => { const n = K2.hit(Math.min(.3, .25 * temp / Math.max(1, K2.foeN)), { raw: true }); K2.m.burned += n; if (K2.at(6)) K2.summon(n / Math.max(1, K2.B.start), 2, 'Lantern ghosts', { raw: true }); return n; }, n => `${fmt(n || 0)} borrowed soldiers melt from the light`);
    },
    sum: K => `Showed ${K.m.shown} enemy move${K.m.shown === 1 ? '' : 's'}${K.m.burned ? `, withered ${fmt(K.m.burned)}` : ''}`,
  });
  defSig('kalle', {
    name: 'Sunrise Notches', icon: '🏹', tag: 'Marks', tags: ['marks', 'supplier', 'follow-up'],
    short: 'Every sunrise he notches a mark on the enemy. Whenever anyone spends marks, he looses a follow-up shot. Left alone, six marks become his own volley.',
    tiers: {
      1: 'A mark on the enemy every round. When marks are spent by anyone, a follow-up shot. At 6 unspent marks he spends 3 on a volley.',
      3: 'Rounds the enemy makes a move, he notches twice.',
      5: 'A follow-up for 3 or more spent marks pins their largest line: it takes the shot twice.',
      6: 'Sunrise counts blows: every strike his side lands notches a mark too (up to 2 a round).',
    },
    start(K) { K.m.prev = 0; K.m.shots = 0; },
    move(K, e) { if (!e.ally && !e.echo && K.at(3) && K.m.twice !== K.r) { K.m.twice = K.r; K.mark(1); } },
    strike(K, e) { if (!K.at(6) || !e.ally || e.by === K.id) return; if (K.m.sr !== K.r) { K.m.sr = K.r; K.m.sn = 0; } if (K.m.sn < 2) { K.m.sn++; K.mark(1); K.m.prev++; } },
    round(K) {
      const spent = K.m.prev - K.marks;
      if (spent > 0) K.act('Follow-up Shot', K2 => { const n = K2.hit(.012 * Math.min(6, spent)); if (K2.at(5) && spent >= 3) { const big = LINES.slice().sort((a, b) => K2.foeShare(b) - K2.foeShare(a))[0]; K2.hit(.01 * Math.min(6, spent), { line: big }); } K2.m.shots++; return n; }, n => `${spent} mark${spent === 1 ? '' : 's'} spent; the birchbark bow takes ${fmt(n || 0)}`);
      K.mark(1);
      const need = 6;
      if (K.marks >= need) K.act('Sun at Noon', K2 => { K2.spendMarks(3); K2.m.shots++; return K2.hit(.04); }, n => `a volley from the north lakes: ${fmt(n || 0)} fall`);
      K.m.prev = K.marks; K.gauge('Notches', K.marks);
    },
    sum: K => `${K.m.shots} shot${K.m.shots === 1 ? '' : 's'}, ${K.marks} marks left on the enemy`,
  });

  defSig('adaeze', {
    name: 'Wagons to Lances', icon: '🛞', tag: 'Laager', tags: ['opening', 'guard-to-strike', 'archer-hunter'],
    short: 'The battle opens with the caravan circled: her host takes less damage. The circle breaks after 3 rounds or when the enemy makes a move, and the wagons roll out as a charge, harder for every round it held.',
    tiers: {
      1: 'Circled: {.20} less damage each round. When it breaks (3 rounds, or an enemy move), a charge worth every round it held.',
      3: 'The charge runs down their bows first.',
      5: 'A guard move from her side holds the circle a round longer (up to 5).',
      6: 'Burn the wagons: the charge spends 2% of her own host as fire-wagons and lands twice as hard.',
    },
    open(K) { K.m.circle = true; K.m.held = 0; K.m.max = 3; return 'circle'; },
    openName: 'Circle the Wagons', openText: 'the caravan draws into a ring',
    start(K) { K.m.charges = 0; },
    move(K, e) {
      if (!K.m.circle || e.echo) return;
      if (!e.ally && K.m.held >= 1) K.m.broke = true;
      if (e.ally && K.at(5) && e.fx === 'guard') K.m.max = Math.min(5, K.m.max + 1);
    },
    round(K) {
      if (!K.m.circle) return;
      if (K.m.broke || K.m.held >= K.m.max) {
        const h = K.m.held; K.m.circle = false; K.m.broke = false; K.m.charges++;
        K.act('Wagons to Lances', K2 => { const fire = K2.at(6) ? K2.sacrifice(.02) : 0; K2.strike((.08 + .07 * h) * (fire ? 2 : 1)); return K2.at(3) ? K2.hit(.012 * h, { line: 'archer' }) : 0; }, n => `the circle held ${h} round${h === 1 ? '' : 's'}; the wagons charge${n ? ` and ride down ${fmt(n)} bowmen` : ''}`);
        return;
      }
      K.guard(.2, 1); K.m.held++; K.gauge('Circle', K.m.held, K.m.max);
    },
    sum: K => `${K.m.charges} wagon charge${K.m.charges === 1 ? '' : 's'}`,
  });

  defSig('gaius', {
    name: 'Asked Back Again', icon: '🐢', tag: 'Comeback', tags: ['guard', 'rescue', 'morale'],
    short: 'Gaius starts the battle retired. When the line is in trouble (a heavy round or wavering morale), he is asked back: the tortoise forms for 2 rounds and the host steadies. Then he retires again. Three times at most.',
    tiers: {
      1: 'Asked back (round costing {.07}+, or morale below 55): {.30} less damage for 2 rounds and morale up. Then he retires. Up to 3 returns.',
      3: 'Old comrades come with him: a few veterans join for 2 rounds.',
      5: 'The third return is the last: he stays, and every heavy round after it is answered by the tortoise with a counter-blow.',
      6: 'While he is back, the enemy\'s strongest move is held.',
    },
    start(K) { K.m.back = 0; K.m.until = -1; K.m.cool = -1; },
    losses(K) { if (K.lost >= .07 * Math.max(.7, K.pw)) { K.m.call = true; if (K.m.stays) K.later(1, K2 => K2.act('Tortoise Strikes', K3 => K3.strike(.2), 'the shields open and the tortoise bites'), 'Tortoise', 'the shields open', '🐢'); } },
    round(K) {
      if (K.m.until === K.r && !K.m.stays) { K.log('🐢', 'Retires Again', 'Gaius goes home. Again.'); K.m.cool = K.r + 1; }
      const trouble = K.m.call || K.morale < 55; K.m.call = false;
      if (!trouble || K.m.back >= 3 || K.m.until >= K.r || K.m.cool >= K.r) return;
      K.m.back++; const last = K.m.back === 3 && K.at(5);
      K.act(last ? 'Not Retiring' : 'Asked Back', K2 => { K2.guard(.3, last ? 60 : 2); K2.cheer(12); if (K2.at(3)) K2.summon(.04, 2, 'Old comrades', { line: 'spear' }); if (last) K2.m.stays = true; if (K2.at(6)) K2.capture('Held by the Tortoise', 2); K2.m.until = K2.r + 2; },
        last ? 'the third time, he stays to the end' : `out of retirement (${K.m.back}): the tortoise forms`);
    },
    sum: K => K.m.back ? `Came out of retirement ${K.m.back} time${K.m.back === 1 ? '' : 's'}` : 'Stayed retired',
  });

  defSig('yemisi', {
    name: 'Ewuro Draught', icon: '🌿', tag: 'Morale', tags: ['morale', 'cleanse', 'rout-stop'],
    short: 'When her host\'s morale drops sharply in a round, she doses it with bitter leaf: most of the drop comes back and a few wounded return, but the taste costs the host some attack that round.',
    tiers: {
      1: 'A morale drop of 10+ in a round: she gives back 60% of it and returns a few wounded; attack −6% that round.',
      3: 'Bitter for them too: each dose is thrown at the enemy as well, and their attack falls for a round.',
      5: 'She spits it back: the enemy loses the morale she restores.',
      6: 'It works every time: once, when the host would rout, a dose stops it.',
    },
    start(K) { K.m.pm = 100; K.m.doses = 0; },
    round(K) {
      const drop = K.m.pm - K.morale;
      if (drop >= 10) K.act('Ewuro Draught', K2 => { const back = drop * .6; K2.cheer(back); raiseAbs(K2, .012); K2.rally(-.06, 1); if (K2.at(3)) K2.weaken(.1, 1); if (K2.at(5)) K2.shake(back); K2.m.doses++; return back; }, b => `bitter leaf for the line: morale +${Math.round(b || 0)}`);
      K.m.pm = K.morale;
    },
    rout(K) {
      if (!K.at(6) || !K.once('brink')) return false;
      K.act('Works Every Time', K2 => { K2.cheer(45); raiseAbs(K2, .02); }, 'one more dose at the brink, and the line holds', { unstoppable: true });
      return true;
    },
    sum: K => `${K.m.doses} dose${K.m.doses === 1 ? '' : 's'} of bitter leaf`,
  });

  defSig('aatu', {
    name: 'Hundred-Mile Trapline', icon: '🪤', tag: 'Traps', tags: ['delay', 'anti-momentum', 'marks'],
    short: 'He sets snares along the enemy\'s path, one every 2 rounds (3 at most). A trap springs late on its own, but springs the next round whenever the enemy has a good round against him.',
    tiers: {
      1: 'Traps wait 7 rounds. A round where the enemy out-kills him springs the oldest next round: losses and a snare (attack down).',
      3: 'A sprung trap marks the enemy twice.',
      5: 'An enemy move walks into a trap too.',
      6: 'Snared: a sprung trap also holds the enemy\'s strongest move for 2 rounds.',
    },
    start(K) { K.m.traps = []; K.m.sprung = 0; },
    lay(K) {
      const x = K.later(7, (K2, x2) => {
        K2.m.traps = K2.m.traps.filter(t => t !== x2);
        K2.act('Snare Springs', K3 => { const n = K3.hit(.05 * x2.amp); K3.weaken(.12, 2); if (K3.at(3)) K3.mark(2); if (K3.at(6)) K3.capture('Snared', 2); K3.m.sprung++; return n; }, n => `${fmt(n || 0)} walk into the trap line`);
      }, 'Trapline', 'a snare is tripped', '🪤');
      K.m.traps.push(x); K.gauge('Traps set', K.m.traps.length, 3);
    },
    pull(K) { const x = K.m.traps.find(t => t.at > K.r + 1); if (x) x.at = K.r + 1; },
    round(K) { if (K.r % 2 === 0 && K.m.traps.length < 3) this.lay(K); },
    losses(K) { if (K.lost * K.B.start > K.foeLost * K.B.themStart) this.pull(K); },
    move(K, e) { if (!e.ally && !e.echo && K.at(5)) this.pull(K); },
    sum: K => `${K.m.sprung} trap${K.m.sprung === 1 ? '' : 's'} sprung`,
  });

  defSig('cassius', {
    name: 'The Eagle Falls', icon: '🦅', tag: 'Standard', tags: ['morale', 'delay', 'swing'],
    short: 'When the line takes a heavy round, the eagle falls and morale drops. Two rounds later he brings it back alone: morale surges, the host strikes, and it cannot rout that round.',
    tiers: {
      1: 'A round costing {.06}+ drops the eagle (morale −12). 2 rounds later it is recovered: morale +35, a strike, and no rout once.',
      3: 'Around the recovered eagle, the fallen get back up.',
      5: 'If the eagle has not fallen by round 6, he plants it: the host cannot rout once.',
      6: 'The legion fights for it: every strike his side lands while the eagle is down makes the recovery louder (+5 morale each).',
    },
    start(K) { K.m.state = 'up'; K.m.blows = 0; },
    strike(K, e) { if (e.ally && K.m.state === 'down') K.m.blows++; },
    losses(K) {
      if (K.m.state !== 'up' || K.lost < .06 * Math.max(.7, K.pw)) return;
      K.m.state = 'down';
      K.act('The Eagle Falls', K2 => { K2.cheer(-12); K2.later(2, K3 => {
        K3.m.state = 'back';
        K3.act('Eagle Recovered', K4 => { K4.cheer(35); K4.strike(.3); K4.noRout(1); if (K4.at(3)) raiseAbs(K4, .03); if (K4.at(6) && K4.m.blows) K4.cheer(5 * Math.min(6, K4.m.blows)); }, 'he went back for it alone; the legion roars', { unstoppable: true });
      }, 'Eagle', 'Cassius is back with the eagle', '🦅'); }, 'the standard goes down in the press');
    },
    round(K) { if (K.at(5) && K.r === 5 && K.m.state === 'up') { K.m.state = 'planted'; K.act('Eagle Planted', K2 => { K2.noRout(1); K2.cheer(10); }, 'the eagle is planted; no one runs past it'); } },
    sum: K => ({ up: 'The eagle never fell', down: 'The eagle was lost', back: 'Lost the eagle and brought it back', planted: 'Planted the eagle' })[K.m.state],
  });

  /* ---------------- Rare ---------------- */

  defSig('tiberius', {
    name: 'Roll of the Lost Legion', icon: '📜', tag: 'Names', tags: ['fallen', 'summon', 'morale'],
    short: 'He remembers every name. Each time another 15% of his host has fallen, he calls the roll, and the names answer: the lost legion stands in the line for 2 rounds.',
    tiers: {
      1: 'Every 15% of his host fallen: the roll call, and {.04} of his host returns as the lost legion for 2 rounds.',
      3: 'The enemy hears the dead answer: each roll call shakes their morale.',
      5: 'Those given up willingly are remembered twice: sacrifices on his side count double.',
      6: 'The roll is complete: once 30% have fallen, the legion stands for good (fallen return).',
    },
    start(K) { K.m.names = 0; K.m.calls = 0; },
    losses(K) { K.m.names += K.lost; this.call(K); },
    sacrifice(K, e) { if (e.ally && K.at(5)) { K.m.names += 2 * (e.n || 0) / Math.max(1, K.B.start); } },
    call(K) {
      K.gauge('Names', Math.round(K.m.names * 100), 15 * (K.m.calls + 1));
      if (K.m.names < .15 * (K.m.calls + 1)) return; K.m.calls++;
      const full = K.at(6) && K.m.names >= .3 && K.once('full');
      K.act(full ? 'The Roll Is Complete' : 'Roll Call', K2 => { const n = full ? raiseAbs(K2, .05) : K2.summon(.04, 2, 'The lost legion'); if (K2.at(3)) K2.shake(4); return n; }, n => full ? `every name answers, and ${fmt(n || 0)} stay` : `${fmt(n || 0)} names answer the roll`);
    },
    round(K) { if (K.at(5)) this.call(K); },
    sum: K => `Called the roll ${K.m.calls} time${K.m.calls === 1 ? '' : 's'}`,
  });

  defSig('folake', {
    name: 'Iron Does Not Bend', icon: '🛡', tag: 'Spear ward', tags: ['spear', 'anti-boost', 'store'],
    short: 'Her blessed spearmen take every blow as if the enemy had no boosts at all. The strength they turn aside heats the iron; when it glows, she quenches it on the enemy.',
    tiers: {
      1: 'Her spear line ignores every boost to the enemy\'s attack. What it ignores heats the iron; at 2% of her host, the quench returns it as enemy losses.',
      3: 'The blessing also covers whichever line lost most last round.',
      5: 'Cold iron for the fallen: each quench raises spearmen who fell (a third of the heat).',
      6: 'The iron answers: an enemy move fired while the iron glows fires for her side too, at half.',
    },
    start(K) { K.m.heat = 0; K.m.burst = {}; K.m.q = 0; K.m.line2 = null; },
    move(K, e) {
      if (e.ally || e.echo || e.sig) return; const ab = foeAb(K, e.label); if (!ab) return;
      if (e.fx === 'burst') K.m.burst[K.r] = (K.m.burst[K.r] || 0) + ab.p * (ab.pw || 1);
      if (K.at(6) && K.m.heat >= .015 && K.m.ans !== K.r) { K.m.ans = K.r; K.copyAbility({ ...ab, by: K.by, byId: K.id, name: `${ab.name} (iron answer)`, pw: Math.min(1.5, ab.pw || 1) * .5 * K.pw, trig: {} }); K.log('🛡', 'The Iron Answers', `${ab.name} rings off the iron and back at them`); }
    },
    hit(K, e) {
      const boost = K.O.buf.reduce((s, b) => s + (!b.hex && b.k === 'atk' && b.from <= K.r && b.until > K.r ? b.v : 0), 0) + (K.m.burst[K.r] || 0);
      const inc = K.incoming(e), lineOf = t => TROOPS[t].line, by = {}; let abs = 0;
      const f = boost > 0 ? 1 / (1 + Math.min(2, boost * 1.5 * Math.min(1.2, K.pw))) : 1;
      for (const t in inc) { const l = lineOf(t); by[l] = (by[l] || 0) + inc[t]; if (f < 1 && (l === 'spear' || l === K.m.line2)) { const a = inc[t] * (1 - f); inc[t] -= a; abs += a; } }
      if (K.at(3)) { let w = null, wv = 0; for (const l in by) if (by[l] > wv) { wv = by[l]; w = l; } K.m.line2 = w; }
      K.m.heat += abs / Math.max(1, K.B.start);
    },
    round(K) {
      K.gauge('Heat', Math.round(K.m.heat * 1000) / 10, 2);
      if (K.m.heat < .02) return; const h = K.m.heat; K.m.heat = 0; K.m.q++;
      K.act('Quench', K2 => { const n = K2.hit(Math.min(.3, h * 1.4 * K2.B.start / Math.max(1, K2.foeN)), { raw: true }); if (K2.at(5)) raiseAbs(K2, h / 3); return n; }, n => `the iron hisses in the trough: ${fmt(n || 0)} fall`);
    },
    sum: K => `Quenched the iron ${K.m.q} time${K.m.q === 1 ? '' : 's'}`,
  });

  const BEATS = { archer: 'rider', rider: 'spear', spear: 'archer', siege: 'rider' };
  defSig('ilmari', {
    name: 'The Bronze Company', icon: '⚒', tag: 'Forge', tags: ['summon', 'counter', 'forge'],
    short: 'Two rounds at the anvil, then he sends out a company of bronze soldiers cast to beat the enemy\'s largest line. The bronze never leaves on its own; it stands until it is broken.',
    tiers: {
      1: 'Round 3: a bronze company ({.06} of his host) of the line that beats their largest (spears if he fields none of it). It stays until destroyed.',
      3: 'Recast: when their largest line changes, he casts a second company against the new one.',
      5: 'Hot bronze: every enemy move made while the forge burns adds metal to the company.',
      6: 'The Sky Lid: once the bronze has stood 3 rounds, their two strongest moves are held for 3 rounds.',
    },
    big(K) { return LINES.slice().sort((a, b) => K.foeShare(b) - K.foeShare(a))[0]; },
    start(K) { K.m.metal = 0; K.m.casts = 0; },
    move(K, e) { if (K.at(5) && !e.ally && !e.echo && !K.m.casts) K.m.metal++; },
    cast(K, label) {
      const big = this.big(K), want = BEATS[big], line = TT.some(t => TROOPS[t].line === want && (K.B.t0[t] || 0) > 0) ? want : 'spear';
      K.m.vs = big; K.m.casts++; K.m.cr = K.r; const f = .06 + .012 * Math.min(5, K.m.metal);
      K.act(label, K2 => K2.summon(f, 60, 'Bronze company', { line }), n => `${fmt(n || 0)} bronze ${LINE_NAME[line].toLowerCase()} march out against their ${LINE_NAME[big].toLowerCase()}`);
    },
    round(K) {
      K.gauge('Forge', Math.min(2, K.r), 2);
      if (K.r === 2 && !K.m.casts) this.cast(K, 'The Bronze Company');
      else if (K.at(3) && K.m.casts === 1 && K.r > 2 && this.big(K) !== K.m.vs && K.foeShare(this.big(K)) > K.foeShare(K.m.vs) + .05) this.cast(K, 'Recast');
      if (K.at(6) && K.m.casts && K.r === K.m.cr + 3 && K.once('lid')) K.act('The Sky Lid', K2 => { K2.capture('The Sky Lid', 3); K2.capture('The Sky Lid', 3); }, 'the lid of the sky comes down; their strongest moves are shut beneath it');
    },
    sum: K => `Cast ${K.m.casts} bronze compan${K.m.casts === 1 ? 'y' : 'ies'}`,
  });

  defSig('valeria', {
    name: 'Pila Before Swords', icon: '🗡', tag: 'Openers', tags: ['opening', 'strikes', 'expose'],
    short: 'Javelins fly before the lines meet. Every opening move on her side is followed by a volley of her javelins, so the more openers in the army, the more volleys.',
    tiers: {
      1: 'She opens with a volley; every other opening move on her side (and every one fired again) adds a volley.',
      3: 'If the enemy has made no move by round 2, she throws again.',
      5: 'Re-armed: the first time the enemy falls below 60%, her opening volley is thrown again.',
      6: 'Javelins stick in the shields: every volley leaves the enemy taking more damage for 2 rounds.',
    },
    open(K) { return this.volley(K); },
    openName: 'Pila Before Swords', openText: 'the first javelins are in the air',
    volley(K) { K.m.v++; if (K.at(6)) K.expose(.05, 2); return K.hit(.03); },
    start(K) { K.m.v = 0; },
    move(K, e) {
      if (!e.ally) { K.m.foeMoved = true; return; }
      if (!e.opening || (e.sig && e.by === K.id)) return;
      K.act('Volley', K2 => this.volley(K2), n => `javelins after ${e.label}: ${fmt(n || 0)} fall`, { quiet: true });
    },
    round(K) {
      if (K.at(3) && K.r === 1 && !K.m.foeMoved) K.act('Second Volley', K2 => this.volley(K2), n => `still no answer from them: ${fmt(n || 0)} more fall`);
      if (K.at(5) && K.foeFrac < .6 && K.once('rearm')) K.openAct(true);
      K.gauge('Volleys', K.m.v);
    },
    sum: K => `${K.m.v} javelin volley${K.m.v === 1 ? '' : 's'}`,
  });

  defSig('dayo', {
    name: 'One Donkey', icon: '🫏', tag: 'Investment', tags: ['convert', 'compound', 'timing'],
    short: 'He stakes the opening rounds: his host fights a little weaker while one donkey goes to market. Every round the trade doubles. He cashes out when the battle turns, and the bigger the house, the bigger the blow.',
    tiers: {
      1: 'The first 2 rounds cost attack. The stake doubles each round (to 16). Cash-out (him below half, them below 45%, or 16): a strike per donkey.',
      3: 'Losing when he cashes out, half the house buys back the fallen.',
      5: 'Every signature move of his partner buys another donkey.',
      6: 'He always reinvests: after a cash-out, half the house stays in trade.',
    },
    start(K) { K.m.cap = 0; K.m.paid = 0; K.m.best = 0; },
    round(K) {
      if (K.r === 0) { K.act('The Stake', K2 => { K2.rally(-.1, 2); K2.m.cap = 1; K2.m.t = 0; }, 'one donkey goes to market'); return; }
      if (!K.m.cap) return;
      K.m.t++; K.m.cap = Math.min(16, K.m.cap * 2);
      K.m.best = Math.max(K.m.best, K.m.cap); K.gauge('Donkeys', K.m.cap, 16);
      if (!(K.frac < .5 || K.foeFrac < .45 || K.m.cap >= 16)) return;
      const c = K.m.cap, behind = K.at(3) && K.frac < K.foeFrac;
      K.act('Cash Out', K2 => { K2.m.paid++; K2.m.cap = K2.at(6) ? Math.floor(c / 2) : 0; K2.m.t = 0; if (behind) { K2.strike(Math.min(.45, .028 * c)); return { r: raiseAbs(K2, .008 * c) }; } K2.strike(Math.min(.9, .055 * c)); return { s: 1 }; },
        x => x && x.r != null ? `${c} donkeys: half buy back ${fmt(x.r)} soldiers, half pay in blows` : `a trading house of ${c} donkeys pays out in blows`);
    },
    move(K, e) { if (K.at(5) && e.ally && e.sig && !e.echo && K.partner && e.by === K.partner.id && K.m.cap) K.m.cap = Math.min(16, K.m.cap + 1); },
    sum: K => `Cashed out ${K.m.paid} time${K.m.paid === 1 ? '' : 's'} (best house: ${K.m.best} donkeys)`,
  });

  defSig('kaija', {
    name: 'Running with the Herd', icon: '🦌', tag: 'Strikes', tags: ['strikes', 'archer-hunter', 'momentum'],
    short: 'Every strike her side lands and every round it wins draws another reindeer into the run. At 4 the herd stampedes through the enemy\'s bowmen.',
    tiers: {
      1: 'Herd from her side\'s strikes (2 a round at most) and won rounds. At 4: a stampede through their bows (or their biggest line).',
      3: 'The herd keeps running: half of it stays after a stampede.',
      5: 'A bad round scatters the herd around her host: 2 reindeer become a guard.',
      6: 'Northwind: the herd splits, and each stampede also runs through a second enemy line.',
    },
    start(K) { K.m.herd = 0; K.m.st = 0; },
    add(K, n) { K.m.herd += n; K.gauge('Herd', K.m.herd, 4); },
    strike(K, e) { if (!e.ally || e.by === K.id) return; if (K.m.sr !== K.r) { K.m.sr = K.r; K.m.sn = 0; } if (K.m.sn < 2) { K.m.sn++; this.add(K, 1); } },
    move(K, e) { if (e.ally && !e.sig && e.fx === 'burst') this.add(K, 1); },
    losses(K) {
      if (K.foeLost * K.B.themStart > K.lost * K.B.start) this.add(K, 1);
      if (K.at(5) && K.lost >= .07 && K.m.herd >= 2) { K.m.herd -= 2; K.guard(.2, 2); K.log('🦌', 'Herd Scatters', 'the reindeer mill around the host'); }
    },
    round(K) {
      if (K.m.herd < 4) return; const line = K.foeShare('archer') > .05 ? 'archer' : LINES.slice().sort((a, b) => K.foeShare(b) - K.foeShare(a))[0];
      K.m.herd = K.at(3) ? Math.floor(K.m.herd / 2) : 0; K.m.st++;
      K.act('Stampede', K2 => { let n = K2.hit(.04, { line }); if (K2.at(6)) { const l2 = LINES.filter(x => x !== line).sort((a, b) => K2.foeShare(b) - K2.foeShare(a))[0]; n += K2.hit(.025, { line: l2 }); } return n; }, n => `the herd runs through their ${LINE_NAME[line].toLowerCase()}: ${fmt(n || 0)} trampled`);
    },
    sum: K => `${K.m.st} stampede${K.m.st === 1 ? '' : 's'}`,
  });

  const RULE = { burst: 'surprise blows', rally: 'war cries', guard: 'shield walls', weaken: 'curses', mend: 'mending' };
  defSig('septimus', {
    name: 'Articles of War', icon: '⚖', tag: 'Ruling', tags: ['enemy-moves', 'counter', 'rules'],
    short: 'He outlaws the kind of move the enemy will reach for first. Each time they break the article, the ruling cancels it with the opposite. He may amend the article twice, when they lean on another kind of move.',
    tiers: {
      1: 'The kind of their first timed move is outlawed: each one fired is undone and fined in blood. Two amendments, for any kind they use twice.',
      3: 'Every violation is fined: a mark on the enemy and a little of their nerve.',
      5: 'Sentenced: on the third violation, the guilty move is held for the rest of the battle.',
      6: 'The verdict is read: every ruling also lands as losses on them 2 rounds later.',
    },
    start(K) {
      const c = {}; for (const ab of K.foeS.abil || []) c[ab.fx] = (c[ab.fx] || 0) + 1;
      const first = (K.foeS.abil || []).filter(a => a.trig && (a.trig.at != null || a.trig.every)).sort((a, b) => (a.trig.at != null ? a.trig.at : a.trig.from || 0) - (b.trig.at != null ? b.trig.at : b.trig.from || 0))[0];
      K.m.law = first ? first.fx : Object.keys(c).sort((a, b) => c[b] - c[a])[0] || 'burst'; K.m.am = 0; K.m.v = 0;
      K.log('⚖', 'Article I', `${RULE[K.m.law] || K.m.law} are against the rules of war`);
    },
    move(K, e) {
      if (e.ally || e.echo || e.sig || !e.fx) return; const ab = foeAb(K, e.label); const v = ab ? ab.p * Math.min(1.5, ab.pw || 1) : .2;
      if (e.fx !== K.m.law) {
        K.m.seenK = K.m.seenK || {}; K.m.seenK[e.fx] = (K.m.seenK[e.fx] || 0) + 1;
        if (K.m.am >= 2 || K.m.seenK[e.fx] < 2) return; K.m.am++; K.m.law = e.fx;
        K.act(`Amendment ${K.m.am === 1 ? 'I' : 'II'}`, K2 => 0, `${RULE[e.fx] || e.fx} are outlawed from now on`);
        return;
      }
      K.m.v++;
      K.act('Ruling', K2 => {
        const d = Math.max(2, (ab && ab.dur) || 1);
        if (e.fx === 'rally') K2.weaken(v * 1.2, d); else if (e.fx === 'guard') K2.expose(v * .7, d); else if (e.fx === 'burst') raiseAbs(K2, Math.min(.04, v * .05));
        else if (e.fx === 'weaken') { K2.cleanse(9); K2.weaken(v * .6, d); } K2.hit(.035);
        if (K2.at(3)) { K2.mark(1); K2.shake(3); }
        if (K2.at(6)) K2.later(2, K3 => K3.act('The Verdict', K4 => K4.hit(.03), n => `the court\'s verdict is carried out: ${fmt(n || 0)}`), 'Verdict', 'the verdict is carried out', '⚖');
        if (K2.at(5) && K2.m.v === 3 && ab) K2.capture('Sentenced', 60, null, null, l => l.includes(ab) ? ab : null);
      }, `${e.label} breaks the articles and is struck from the record`);
    },
    sum: K => `${K.m.v} violation${K.m.v === 1 ? '' : 's'} ruled on, ${K.m.am} amendment${K.m.am === 1 ? '' : 's'}`,
  });

  defSig('oyelaran', {
    name: 'Stampede of the Great Herd', icon: '🐃', tag: 'Spill', tags: ['horde', 'marks', 'spill'],
    short: 'He drives the enemy\'s largest line as a herd. Every second round it stampedes into their next-largest line: the bigger the herd is next to it, the worse the trampling. Marks on the enemy goad it.',
    tiers: {
      1: 'Every 2 rounds: their largest line tramples their second-largest (losses grow with the size gap, up to 3×; spends up to 3 marks for more).',
      3: 'The trampled line falls into disorder: enemy attack drops next round.',
      5: 'A herd twice the size of the next line stampedes every round.',
      6: 'The last of the herd: a line below 20% of its start is driven off the field.',
    },
    lineN(K, l) { return TT.reduce((s, t) => s + (TROOPS[t].line === l ? K.theirs[t] || 0 : 0), 0); },
    start(K) { K.m.l0 = {}; for (const l of LINES) K.m.l0[l] = this.lineN(K, l); K.m.st = 0; K.m.done = {}; },
    round(K) {
      const ord = LINES.slice().sort((a, b) => K.foeShare(b) - K.foeShare(a)), herd = ord[0], prey = ord[1];
      if (K.at(6)) for (const l of LINES) { const n0 = K.m.l0[l], now = this.lineN(K, l); if (n0 > 0 && now > 0 && now < .2 * n0 && !K.m.done[l]) { K.m.done[l] = 1; K.act('Last of the Herd', K2 => K2.hit(Math.min(.35, now / Math.max(1, K2.foeN)), { raw: true, line: l }), n => `${fmt(n || 0)} ${LINE_NAME[l].toLowerCase()} are driven off the field`); } }
      const hs = K.foeShare(herd), ps = K.foeShare(prey); if (!(ps > .02)) return;
      const ratio = Math.min(3, Math.max(1, hs / ps));
      if (!(K.at(5) && ratio >= 2) && K.r % 2 === 0) return;
      K.act('Stampede', K2 => { const m = K2.spendMarks(3); K2.m.st++; if (K2.at(3)) K2.weaken(.12, 2); return K2.hit((.02 + .006 * m) * ratio, { line: prey }); }, n => `their ${LINE_NAME[herd].toLowerCase()} stampede through their own ${LINE_NAME[prey].toLowerCase()}: ${fmt(n || 0)} trampled`, { quiet: K.m.st > 1 });
    },
    sum: K => `${K.m.st} stampede${K.m.st === 1 ? '' : 's'} through their own lines`,
  });

  defSig('helmi', {
    name: 'The River Takes Their Dead', icon: '🌊', tag: 'Current', tags: ['enemy-fallen', 'delay', 'song'],
    short: 'The river carries the enemy\'s dead. Every 5% of their host that falls becomes a current: their waiting effects are pushed downstream, or the current drags at their feet. Each current grows her song.',
    tiers: {
      1: 'Every 5% of the enemy fallen: a current. It pushes their delayed effects a round later, or weakens them (more as the song grows).',
      3: 'Every third current the song rises: her host gains morale and a few wounded come off the riverbank.',
      5: 'Undertow: each current pulls a share of the enemy\'s temporary troops under.',
      6: 'Flood: at the sixth current the river bursts on them, and every effect they have waiting is pushed 2 rounds.',
    },
    start(K) { K.m.cur = 0; K.m.song = 0; },
    losses(K) {
      const due = Math.floor(K.slain / Math.max(1, K.B.themStart) / .05);
      while (K.m.cur < due && K.m.cur < 20) {
        K.m.cur++; K.m.song++; const c = K.m.cur;
        K.act('Current', K2 => {
          const n = K2.O.later.length ? K2.delayFoe(1) : 0; if (!n) K2.weaken(.03 + .006 * Math.min(8, K2.m.song), 2);
          if (K2.at(3) && c % 3 === 0) { K2.cheer(10); raiseAbs(K2, .015); }
          if (K2.at(5)) { const t = K2.O.pools.reduce((s, p) => s + (p.gone ? 0 : p.n), 0); if (t > 0) K2.hit(Math.min(.2, .3 * t / Math.max(1, K2.foeN)), { raw: true }); }
          if (K2.at(6) && c === 6) { K2.hit(.06); K2.delayFoe(2); }
          return n;
        }, n => c === 6 && K.at(6) ? 'the river bursts its banks on them' : n ? 'their waiting effects drift downstream' : 'the current drags at their feet', { quiet: c > 2 && c !== 6 });
      }
      K.gauge('Song', K.m.song);
    },
    sum: K => `${K.m.cur} current${K.m.cur === 1 ? '' : 's'} carried their dead away`,
  });

  defSig('tapio', {
    name: 'The Forest Keeps', icon: '🌲', tag: 'Keep', tags: ['temp', 'raise', 'convert'],
    short: 'When temporary soldiers leave his side (summoned, hired or turned), the deep forest keeps half of them: fallen of his host return in their place. Every 4 quiet rounds the forest sends folk of its own.',
    tiers: {
      1: 'Temporary troops that leave or fall are half kept: that many of his fallen return. Forest folk come every 4th round when none are there.',
      3: 'The forest folk are waiting at the start of the battle.',
      5: 'The forest answers its friends: when anyone on his side summons or hires troops, forest folk come with them (half as many).',
      6: 'Marauders cannot hide in it: the forest keeps half of the enemy\'s temporary troops that leave, too.',
    },
    start(K) { K.m.t = 0; K.m.ft = 0; K.m.kept = 0; },
    open(K) { if (K.at(3)) return K.summon(.05, 2, 'Forest folk'); },
    openName: 'Forest Folk', openText: n => n ? `${fmt(n)} forest folk step from the trees` : 'the forest is listening',
    round(K) {
      const ft = K.at(6) ? K.O.pools.reduce((s, p) => s + (p.gone ? 0 : p.n), 0) : 0;
      const d = Math.max(0, K.m.t - K.temp) + Math.max(0, K.m.ft - ft);
      if (d > K.B.start * .008) K.act('The Forest Keeps', K2 => { const n = raiseAbs(K2, d * .5 / Math.max(1, K2.B.start)); K2.m.kept += n; return n; }, n => `${fmt(n || 0)} come back out of the trees`, { quiet: K.m.kept > 0 });
      if (K.r % 4 === 3 && K.temp < K.B.start * .01) K.act('Forest Folk', K2 => K2.summon(.05, 2, 'Forest folk'), n => `${fmt(n || 0)} forest folk join the line`);
      K.m.t = K.temp; K.m.ft = ft;
    },
    summon(K, e) { if (!K.at(5) || !e.ally || e.by === K.id || K.m.ans === K.r) return; K.m.ans = K.r; K.summon(.5 * (e.n || 0) / Math.max(1, K.B.start), 2, 'Forest folk', { raw: true }); },
    turn(K, e) { this.summon(K, e); },
    sum: K => `The forest kept ${fmt(K.m.kept)}`,
  });
  /* ---------------- Epic ---------------- */

  defSig('lumi', {
    name: 'First Snow, Last Thaw', icon: '❄', tag: 'Winter clock', tags: ['delay', 'weaken', 'time'],
    short: 'She opens with the first snow. Each round it lies deeper: the enemy slows, their delays are buried longer, and her side\'s grow. At the thaw, everything her side was waiting for lands at once.',
    tiers: {
      1: 'Snow deepens each round (to 6): enemy attack falls, their delays wait, hers grow. The thaw (when ahead, hard-pressed or at 6) releases all of hers.',
      3: 'Second winter: two rounds after the thaw, the snow falls again.',
      5: 'Meltwater: the thaw floods their lines, and their morale falls with every round of snow.',
      6: 'Snowbound: at depth 4 the enemy\'s strongest move is buried until the thaw.',
    },
    open(K) { K.m.snow = true; K.m.depth = 1; return 1; },
    openName: 'First Snow', openText: 'the first snow comes down on the field',
    start(K) { K.m.thaws = 0; },
    round(K) {
      if (K.m.again === K.r) { K.m.snow = true; K.m.depth = 1; K.log('❄', 'Second Winter', 'the snow comes back'); }
      if (!K.m.snow) return;
      K.m.depth = Math.min(6, K.m.depth + 1); K.gauge('Snow', K.m.depth, 6);
      K.weaken(.035 * K.m.depth, 1);
      if (K.r % 2 === 1 && K.O.later.length) K.delayFoe(1);
      if (K.pending) K.amplify(.1);
      if (K.at(6) && K.m.depth >= 4 && K.once('buried')) K.capture('Snowbound', 30, () => !K.m.snow, 'the snow melts off it');
      const d = K.m.depth;
      if (d >= 3 && (K.frac > K.foeFrac + .05 || d >= 6 || K.frac < .45)) {
        K.m.snow = false; K.m.thaws++;
        K.act('The Thaw', K2 => { const n = K2.hasten(99); const k = K2.hit(.016 * d); if (K2.at(5)) K2.shake(1.5 * d); if (K2.at(3) && K2.m.thaws === 1) K2.m.again = K2.r + 2; return { n, k }; }, x => `snow ${d} deep melts at once: ${fmt(x ? x.k : 0)} swept away${x && x.n ? `, ${x.n} waiting effect${x.n === 1 ? ' lands' : 's land'} at once` : ''}`);
      }
    },
    sum: K => `${K.m.thaws} thaw${K.m.thaws === 1 ? '' : 's'}`,
  });

  defSig('aurelius', {
    name: 'One Order', icon: '🦅', tag: 'Unison', tags: ['moves', 'refire', 'capture'],
    short: 'For three rounds he watches every move his side makes. On the fourth he gives one order, and every one of those moves fires again, all at once.',
    tiers: {
      1: 'Ordinary moves of his side in rounds 1–3 are written into the Order. Round 4: they all fire again together.',
      3: 'The Order binds the enemy too: one of their moves is held 2 rounds for every two moves in it.',
      5: 'The legion moves twice: an Order of 4 or more moves is given again 2 rounds later.',
      6: 'His partner\'s signature moves are written into the Order as well.',
    },
    start(K) { K.m.rec = []; K.m.acts = []; K.m.orders = 0; },
    move(K, e) {
      if (!e.ally || e.echo || K.r > 2) return;
      if (!e.sig && K.B.lastAb && K.m.rec.length < 6 && !K.m.rec.includes(K.B.lastAb)) K.m.rec.push(K.B.lastAb);
      else if (e.sig && K.at(6) && K.partner && e.by === K.partner.id && K.B.lastAct && K.m.acts.length < 2) K.m.acts.push(K.B.lastAct);
      K.gauge('Order', K.m.rec.length + K.m.acts.length);
    },
    order(K, label, o) {
      const n = K.m.rec.length + K.m.acts.length; if (!n) return false; K.m.orders++;
      return K.act(label, K2 => { for (const ab of K2.m.rec) K2.copyAbility(ab); for (const a of K2.m.acts) K2.copy(a, .7); K2.strike(.08 + .07 * n); if (K2.at(3)) for (let i = 0; i < Math.min(2, Math.floor(n / 2)); i++) K2.capture('Bound by the Order', 2); return n; }, x => `one order, and ${x} move${x === 1 ? '' : 's'} answer as one`, o);
    },
    round(K) { if (K.r === 3) this.order(K, 'The Order'); if (K.at(5) && K.r === 5 && K.m.rec.length + K.m.acts.length >= 4) this.order(K, 'The Second Order'); },
    sum: K => `${K.m.orders} order${K.m.orders === 1 ? '' : 's'} given`,
  });

  defSig('yewande', {
    name: 'He Says Now', icon: '⚡', tag: 'Storm', tags: ['enemy-moves', 'marks', 'burst'],
    short: 'The storm gathers every round. The moment the enemy makes a move under a charged sky, lightning answers it, harder the longer it gathered. If they never move, the storm breaks on its own.',
    tiers: {
      1: 'Charge +1 a round. An enemy move at charge 2+ calls the bolt (bigger with charge). At charge 6 it falls anyway.',
      3: 'Lightning finds the marked: each bolt spends up to 3 marks for more and leaves one behind.',
      5: 'She conducts for her partner: their signature moves also call the bolt.',
      6: 'The storm does not break: after a bolt, half the charge remains.',
    },
    start(K) { K.m.c = 0; K.m.bolts = 0; },
    bolt(K, why) {
      if (K.m.last === K.r || K.m.c < 2) return; K.m.last = K.r; const c = K.m.c;
      K.act('Now.', K2 => { let m = 0; if (K2.at(3)) { m = K2.spendMarks(3); } const n = K2.hit(.017 * c + .012 * m); if (K2.at(3)) K2.mark(1); K2.m.c = K2.at(6) ? Math.floor(c / 2) : 0; K2.m.bolts++; return n; }, n => `${why}: the storm god says now (${fmt(n || 0)} struck)`);
      K.gauge('Charge', K.m.c, 8);
    },
    round(K) { K.m.c = Math.min(8, K.m.c + 1); K.gauge('Charge', K.m.c, 8); if (K.m.c >= 6) this.bolt(K, 'the sky can hold no more'); },
    move(K, e) {
      if (e.echo) return;
      if (!e.ally) this.bolt(K, e.label);
      else if (K.at(5) && e.sig && K.partner && e.by === K.partner.id) this.bolt(K, e.label);
    },
    sum: K => `${K.m.bolts} bolt${K.m.bolts === 1 ? '' : 's'}`,
  });

  defSig('vaino', {
    name: 'Sung into the Swamp', icon: '🎶', tag: 'Verses', tags: ['song', 'weaken', 'fragile'],
    short: 'He sings a verse every round and the song grows: the enemy sinks deeper, weaker and then more exposed. The seventh verse sings them into the swamp. A smothered verse breaks the song and it starts again.',
    tiers: {
      1: 'Verse a round: enemy attack falls more each verse; from verse 4 they also take more damage. Verse 7: the swamp takes them, and the song begins again.',
      3: 'His partner\'s signature moves add a verse.',
      5: 'Past the fourth verse, the song cannot be smothered.',
      6: 'The drowned rise singing: verse 7 also turns some of the enemy to his side for 3 rounds.',
    },
    start(K) { K.m.v = 0; K.m.done = 0; K.m.broke = 0; },
    smother(K, e) { if (e.ally && /^(Verse|Into the Swamp)/.test(e.label || '')) { K.m.v = 0; K.m.broke++; K.log('🎶', 'The Song Breaks', 'the verse is cut off; the song begins again'); K.gauge('Verse', 0, 7); } },
    move(K, e) { if (K.at(3) && e.ally && e.sig && !e.echo && K.partner && e.by === K.partner.id) K.m.v = Math.min(6, K.m.v + 1); },
    round(K) {
      const v = ++K.m.v; const hard = K.at(5) && v > 4;
      if (v >= 7) {
        K.act('Into the Swamp', K2 => { const n = K2.hit(.09); K2.shake(6); if (K2.at(6)) K2.turn(.05, 3, 'The drowned'); K2.m.done++; return n; }, n => `the seventh verse: ${fmt(n || 0)} sink into the swamp`, { unstoppable: hard });
        K.m.v = 0; K.gauge('Verse', 0, 7); return;
      }
      K.act(`Verse ${v}`, K2 => { K2.weaken(.03 * v, 1); if (v >= 4) K2.expose(.025 * v, 1); }, v >= 4 ? 'the ground opens under them' : 'the ground softens under them', { unstoppable: hard, quiet: true });
      K.gauge('Verse', K.m.v, 7);
    },
    sum: K => K.m.done ? `Sang them into the swamp ${K.m.done} time${K.m.done === 1 ? '' : 's'}` : `Reached verse ${K.m.v}`,
  });

  defSig('lavinia', {
    name: 'Raid on the Supply Train', icon: '🪶', tag: 'Stores', tags: ['capture', 'hunger', 'foresight'],
    short: 'Her riders raid the supply train for the move they need next (or their best, every third round). While it sits in her stores, they go hungrier, unless they kill twice what she does in a round.',
    tiers: {
      1: 'Their next timed move (every 3rd round, their best) is held up to 3 rounds; each round held, their attack falls. Killing twice what she does frees it.',
      3: 'The stores feed her riders: each round a move is held, a few of her fallen return.',
      5: 'Before the alarm: at the start of the battle she takes their opening move.',
      6: 'Burn the stores: a move held the full 3 rounds is burned for the rest of the battle.',
    },
    open(K) { if (!K.at(5)) return null; const ab = (K.foeS.abil || []).find(a => a.trig && a.trig.at === 0 && a.fx !== 'passive'); if (!ab) return null; return this.take(K, ab); },
    openName: 'Before the Alarm', openText: x => x ? `${x} is gone from their stores before the alarm` : 'the ravens circle the camp',
    start(K) { K.m.raids = 0; K.m.h = null; },
    take(K, ab) {
      const x = { ab, since: K.r, free: false }; const got = K.capture('In her stores', 3, () => x.free, 'they retake their stores', ab ? (l => l.includes(ab) ? ab : null) : undefined);
      if (!got) return null; x.ab = got; K.m.h = x; K.m.raids++; return got.name;
    },
    losses(K) { const h = K.m.h; if (h && !h.free && K.lost * K.B.start > 2 * K.foeLost * K.B.themStart && K.lost >= .03) { h.free = true; K.m.h = null; K.log('🪶', 'Stores Retaken', `they fight their way back to ${h.ab.name}`); } },
    round(K) {
      const h = K.m.h;
      if (h) {
        const k = K.r - h.since + 1;
        if (k > 3) { K.m.h = null; if (K.at(6)) K.act('Burn the Stores', K2 => K2.capture('Burned', 60, null, null, l => l.includes(h.ab) ? h.ab : null), `${h.ab.name} goes up in smoke`); }
        else K.act('Hunger', K2 => { K2.weaken(.06 * k, 1); if (K2.at(3)) raiseAbs(K2, .008); }, `${k} round${k === 1 ? '' : 's'} without ${h.ab.name}`, { quiet: true });
      }
      const nx = K.foeNext();
      if (!K.m.h && (nx && nx.at === K.r + 1 || K.r % 3 === 1)) { const ab = nx && nx.at === K.r + 1 ? nx.ab : null;
        K.act('Raid on the Supply Train', K2 => this.take(K2, ab), x => x ? `${x} is carried off before it can be used` : 'the train is too well guarded'); }
    },
    sum: K => `${K.m.raids} raid${K.m.raids === 1 ? '' : 's'} on their supply train`,
  });

  const GATES = [
    ['Bronze', K => K.weaken(.15, 2), 'their attack is blunted on it'],
    ['Thorns', K => K.expose(.12, 3), 'its thorns stay in them'],
    ['Silence', K => K.silence(1), 'their next move is smothered'],
    ['Chains', K => K.capture('Gate of Chains', 3), 'their strongest move is chained'],
    ['Echoes', K => K.O.lastAb ? K.copyAbility({ ...K.O.lastAb, by: K.by, byId: K.id, name: K.O.lastAb.name + ' (echoed)', pw: Math.min(1.5, K.O.lastAb.pw || 1) * .7 * K.pw, trig: {} }) : K.strike(.2), 'their own move echoes back at them'],
    ['Bones', K => raiseAbs(K, .05), 'the fallen of the gate stand again'],
    ['the Last Gate', K => { K.noRout(1); K.holdOn(3); }, 'the last gate: the host will not break'],
  ];
  defSig('oduya', {
    name: 'Keeper\'s Seven', icon: '🚪', tag: 'Layers', tags: ['guard', 'layers', 'payback'],
    short: 'The enemy must get through his gates one at a time. While a gate stands his host takes less damage. A gate breaks on a heavy round and takes its toll on the enemy; a gate that holds 3 rounds is sealed for good.',
    tiers: {
      1: 'Four gates: Bronze, Thorns, Silence, Chains. A standing gate cuts losses; a round of {.05}+ breaks it (its toll lands); 3 quiet rounds seal it.',
      3: 'Two more gates: Echoes (their own move turned back) and Bones (the fallen rise).',
      5: 'The seventh gate: the host cannot break once, nor be wiped out for 3 rounds.',
      6: 'All seven have held: a sealed gate pays its toll too.',
    },
    start(K) { K.m.g = 0; K.m.h = 0; K.m.sealed = 0; K.m.broken = 0; K.m.max = K.at(5) ? 7 : K.at(3) ? 6 : 4; },
    hit(K, e) { if (K.m.g >= K.m.max) return; const inc = K.incoming(e), f = 1 - Math.min(.35, (.08 + .03 * K.m.sealed) * K.pw); for (const t in inc) inc[t] *= f; },
    losses(K) {
      if (K.m.g >= K.m.max) return; const [nm, fn, txt] = GATES[K.m.g];
      if (K.lost >= .05 * Math.max(.7, K.pw)) { K.m.g++; K.m.h = 0; K.m.broken++; K.act(`Gate of ${nm} Falls`, K2 => fn(K2), txt); }
      else if (++K.m.h >= 3) { K.m.g++; K.m.h = 0; K.m.sealed++; K.act(`Gate of ${nm} Sealed`, K2 => { if (K2.at(6)) fn(K2); }, K.at(6) ? `sealed, and ${txt}` : 'sealed; it will never open again'); }
      K.gauge('Gates', K.m.g, K.m.max);
    },
    sum: K => `${K.m.sealed} gate${K.m.sealed === 1 ? '' : 's'} sealed, ${K.m.broken} broken`,
  });

  defSig('louhi', {
    name: 'The Long Winter', icon: '🧊', tag: 'Attrition', tags: ['duration', 'weaken', 'long-battle'],
    short: 'Her winters break sieges. Her host never tires, while from round 4 the cold bites the enemy harder every round. The longer the battle, the worse it gets for them.',
    tiers: {
      1: 'Her host ignores fatigue. From round 4, enemy attack falls a little more each round.',
      3: 'Frozen engines: every enemy move adds frost, and the cold bites harder.',
      5: 'The hall of the North: from round 8, her host cannot rout once.',
      6: 'The frost shatters: when the enemy falls below 35%, every frost they carry breaks them.',
    },
    start(K) { K.rest(); K.m.frost = 0; },
    move(K, e) { if (!e.ally && !e.echo && K.at(3)) { K.m.frost++; K.gauge('Frost', K.m.frost); } },
    round(K) {
      if (K.r === 3) K.act('The Long Winter', K2 => 0, 'the cold settles in; it will not lift');
      if (K.r >= 3) K.weaken(Math.min(.35, .03 * (K.r - 2) + .012 * K.m.frost), 1);
      if (K.at(5) && K.r === 7) K.act('Hall of the North', K2 => K2.noRout(1), 'deep winter: no one leaves her hall');
      if (K.at(6) && K.foeFrac < .35 && K.m.frost > 0 && K.once('shatter')) K.act('The Frost Shatters', K2 => K2.hit(.015 * K2.m.frost + .02), n => `${K.m.frost} frost break at once: ${fmt(n || 0)} fall`);
    },
    sum: K => `Winter for ${Math.max(0, K.r - 2)} rounds${K.m.frost ? `, ${K.m.frost} frost` : ''}`,
  });

  defSig('kayode', {
    name: 'Joy Comes Home', icon: '🏠', tag: 'Homecoming', tags: ['raise', 'morale', 'consumer'],
    short: 'Whenever anyone on his side brings soldiers back, they come home with joy: morale rises and the line strikes harder. Once, when his host falls below 70%, he rides back for the stragglers himself.',
    tiers: {
      1: 'Every return of the fallen on his side (once a round): morale +6, attack up for 2 rounds. Below 70%: he brings back {.06} of the host.',
      3: 'Joy is a weapon: every homecoming shakes the enemy.',
      5: 'The road goes both ways: when the enemy brings its fallen back, some of them come home to him instead.',
      6: 'A joyful host wins: if his morale is full while the enemy\'s is broken and their host is under half, they yield.',
    },
    start(K) { K.m.home = 0; },
    welcome(K, why) {
      if (K.m.last === K.r) return; K.m.last = K.r; K.m.home++;
      K.act('Homecoming', K2 => { K2.cheer(6); K2.rally(.1, 2); if (K2.at(3)) K2.shake(3); }, why, { quiet: K.m.home > 2 });
    },
    raise(K, e) {
      if (e.ally && (e.n || 0) > 0) this.welcome(K, 'the returned are home, and glad of it');
      else if (!e.ally && (e.n || 0) > 0 && K.at(5) && K.m.turned !== K.r) { K.m.turned = K.r; K.act('The Road Both Ways', K2 => K2.turn(.04, 3, 'Gone home'), n => `${fmt(n || 0)} of their returned take the road to his camp`); }
    },
    move(K, e) { if (e.echo || e.sig || e.fx !== 'mend') return; if (e.ally) this.welcome(K, 'the mended come home'); else if (K.at(5) && K.m.turned !== K.r) { K.m.turned = K.r; K.act('The Road Both Ways', K2 => K2.turn(.04, 3, 'Gone home'), n => `${fmt(n || 0)} of their mended take the road to his camp`); } },
    round(K) {
      if (K.frac < .7 && K.once('ride')) K.act('The Returning Road', K2 => raiseAbs(K2, .06 * K2.pw), n => `he rides back for the stragglers: ${fmt(n || 0)} home`);
      if (K.at(6) && K.morale >= 95 && K.foeMorale <= 20 && K.foeFrac < .5 && K.once('joy')) K.act('Joy Wins', K2 => K2.win(), 'the enemy cannot face a host this happy; they yield');
    },
    sum: K => `${K.m.home} homecoming${K.m.home === 1 ? '' : 's'}`,
  });
  /* ---------------- Legendary ---------------- */

  const TRIBUTE = {
    spear: [K => K.guard(.1, 60), 'their spearmen kneel: her host takes less damage'],
    archer: [K => K.weaken(.1, 60), 'their bowmen lay down strings: enemy attack falls'],
    rider: [K => K.rally(.1, 60), 'their horse is hers: her host strikes harder'],
    siege: [K => K.expose(.12, 60), 'their engines are hers: the enemy takes more damage'],
  };
  defSig('octavia', {
    name: 'The Second Empire', icon: '🏛', tag: 'Conquest', tags: ['line-hunter', 'permanent', 'copy'],
    short: 'She conquers the enemy line by line. Every troop line driven below 55% of its start becomes a province and pays her a tribute for the rest of the battle, a different one for each kind of soldier.',
    tiers: {
      1: 'A line below 55% becomes a province: spears (less damage taken), bows (enemy attack down), horse (attack up) or engines (enemy takes more).',
      3: 'Each province levies troops: some of the enemy march under her eagle for 3 rounds.',
      5: 'The old empire answers: once, when her host falls below half, its last legions join her, and provinces fall at 65%.',
      6: 'Empress twice over: after 3 provinces she is crowned, and every enemy move after that pays tribute (it fires for her too, at half).',
    },
    lineN(K, l) { return TT.reduce((s, t) => s + (TROOPS[t].line === l ? K.theirs[t] || 0 : 0), 0); },
    start(K) { K.m.l0 = {}; for (const l of LINES) K.m.l0[l] = this.lineN(K, l); K.m.prov = []; K.m.at = .55; },
    round(K) {
      if (K.at(5) && K.frac < .5 && K.once('old')) K.act('The Old Empire', K2 => { K2.m.at = .65; return K2.summon(.08, 3, 'Old legions'); }, n => `${fmt(n || 0)} of the old legions find their empress`);
      for (const l of LINES) {
        const n0 = K.m.l0[l]; if (n0 < K.B.themStart * .04 || K.m.prov.includes(l)) continue;
        if (this.lineN(K, l) >= K.m.at * n0) continue;
        K.m.prov.push(l); const [fn, txt] = TRIBUTE[l];
        K.act(`Province of ${LINE_NAME[l]}`, K2 => { fn(K2); if (K2.at(3) && K2.m.levy !== K2.r) { K2.m.levy = K2.r; K2.turn(.04, 3, 'Levy'); } }, txt);
        if (K.at(6) && K.m.prov.length === 3) K.form('Empress of the Second Empire', `${K.by} is crowned again`);
        K.gauge('Provinces', K.m.prov.length, LINES.filter(x => K.m.l0[x] >= K.B.themStart * .04).length);
      }
    },
    move(K, e) {
      if (e.ally || e.echo || e.sig || !K.formName) return; const ab = foeAb(K, e.label); if (!ab || K.m.trib === K.r) return; K.m.trib = K.r;
      K.copyAbility({ ...ab, by: K.by, byId: K.id, name: `${ab.name} (tribute)`, pw: Math.min(1.5, ab.pw || 1) * .5 * K.pw, trig: {} });
    },
    sum: K => K.m.prov.length ? `${K.m.prov.length} province${K.m.prov.length === 1 ? '' : 's'} conquered${K.formName ? '; crowned again' : ''}` : 'No province fell',
  });

  defSig('romulia', {
    name: 'The Furrow and the Wolves', icon: '🐺', tag: 'Founding', tags: ['opening', 'guard', 'summon'],
    short: 'She ploughs the line of the walls. Each steady round lays a course of stone; a heavy round breaches it, and the wolves come through for her. The first enemy move over a finished wall is punished.',
    tiers: {
      1: 'Steady rounds add wall courses (to 6) that cut losses. A round of {.045}+ breaches 2 and wolves come for 3 rounds. At 3 courses, their next move pays.',
      3: 'The wolves howl: each pack shakes the enemy and marks them.',
      5: 'The city on the hill: at 6 courses the city is founded; a breach costs only 1 course, and the founding round takes no losses.',
      6: 'The wolves carry the wounded home: every breach raises the fallen.',
    },
    open(K) { K.m.c = 0; K.m.plough = true; return 0; },
    openName: 'The Furrow', openText: 'her spear marks the line of the walls',
    start(K) { K.m.c = 0; K.m.packs = 0; K.m.leap = 0; },
    hit(K, e) { if (K.m.found) { K.m.found = false; const z = K.incoming(e); for (const t in z) z[t] = 0; K.log('🐺', 'The Founding', 'the new walls take every blow this round'); return; } if (!K.m.c) return; const inc = K.incoming(e), f = 1 - Math.min(.18, .018 * K.m.c * K.pw); for (const t in inc) inc[t] *= f; },
    losses(K) {
      if (!K.m.plough) return;
      if (K.lost >= .045 * Math.max(.7, K.pw)) {
        const lose = K.formName ? 1 : 2; K.m.c = Math.max(0, K.m.c - lose); K.m.packs++;
        K.act('Breach', K2 => { const n = K2.summon(.025, 3, 'Wolves of the hill', { line: 'rider' }); if (K2.at(3)) { K2.shake(4); K2.mark(2); } if (K2.at(6)) raiseAbs(K2, .008); return n; }, n => `the wall is breached, and ${fmt(n || 0)} wolves come through it`);
      } else {
        K.m.c = Math.min(6, K.m.c + 1);
        if (K.m.c >= 3 && !K.m.leap) K.m.leap = 1;
        if (K.m.c >= 6 && K.at(5) && !K.formName) { K.form('The City on the Hill', 'the city is founded'); K.m.found = true; }
      }
      K.gauge('Wall', K.m.c, 6);
    },
    move(K, e) {
      if (e.ally || e.echo || K.m.leap !== 1) return; K.m.leap = 2;
      K.act('Over the Wall', K2 => K2.hit(.06), n => `${e.label} leaps the wall; ${fmt(n || 0)} pay for it`);
    },
    sum: K => `${K.m.c} wall course${K.m.c === 1 ? '' : 's'} standing, ${K.m.packs} wolf pack${K.m.packs === 1 ? '' : 's'}${K.formName ? '; the city was founded' : ''}`,
  });

  defSig('adigun', {
    name: 'Ironway', icon: '⛏', tag: 'Breach', tags: ['anti-guard', 'city', 'steal'],
    short: 'He cuts a road through the enemy. Every round the road advances; every shield wall they raise is torn down and paves it. When the road is through, his host pours down it and splits their line.',
    tiers: {
      1: 'Road +1 a round (+1 with engines); a torn-down enemy guard adds 2. At 6 it is through: losses and a blow to morale. City walls fall a course a round.',
      3: 'Split line: once the road is through, the enemy takes more damage for 3 rounds.',
      5: 'Riders down the road: the breakthrough lands harder the more horse he fields.',
      6: 'The Iron Way stays open: after the first road, every guard they raise is torn down the round it rises, and a second road begins.',
    },
    start(K) { K.m.road = 0; K.m.thru = 0; K.m.walls = 0; },
    round(K) {
      if (K.foeS.isCity && K.m.walls < 5) { K.m.walls++; K.expose(.035 * K.m.walls, 1); }
      else if (K.foeS.isCity) K.expose(.035 * 5, 1);
      if (K.m.thru && !K.at(6)) return;
      K.m.road += 1 + (K.share('siege') >= .04 ? 1 : 0);
      if (enemyGuard(K) && (K.m.tore !== K.r) && (!K.m.thru || K.at(6))) { K.m.tore = K.r; K.act('Wall Torn Down', K2 => { K2.steal(); K2.strike(.08); K2.m.road += 2; }, 'their shield wall becomes his paving stones'); }
      K.gauge('Road', Math.min(6, K.m.road), 6);
      if (K.m.road < 6 || (K.m.thru && K.m.thru >= 2)) return;
      K.m.road = 0; K.m.thru++;
      K.act('The Road Through', K2 => { const n = K2.hit(.07); K2.shake(10); if (K2.at(3)) K2.expose(.12, 3); if (K2.at(5)) K2.strike(.15 + .5 * K2.share('rider')); return n; }, n => `the road is through: ${fmt(n || 0)} fall and their line splits`);
    },
    sum: K => `${K.m.thru ? `Road through ${K.m.thru} time${K.m.thru === 1 ? '' : 's'}` : 'The road never broke through'}${K.m.walls ? `, ${K.m.walls} wall courses down` : ''}`,
  });

  defSig('kullervo', {
    name: 'Stormborn Fury', icon: '🌩', tag: 'Fury', tags: ['hexes', 'sacrifice', 'unstoppable'],
    short: 'Heavy rounds, enemy moves and hexes on his host feed his fury. At 3 he breaks loose: hexes are thrown back, and each round he spends his own soldiers to strike ever harder.',
    tiers: {
      1: 'Fury from rounds of {.035}+, enemy moves and hexes (smothers count 2). At 3 he is Unbound: each round he spends 0.8% of his host on a growing strike.',
      3: 'Nothing holds him: once Unbound his moves cannot be smothered, and new hexes on him are thrown back every round.',
      5: 'Goaded: his partner\'s signature moves add fury, and each sacrifice marks the enemy.',
      6: 'Very hard to stop: Unbound, his host cannot be wiped out, and when it would rout he takes a share of the enemy with him and keeps fighting.',
    },
    start(K) { K.m.f = 0; K.m.un = false; },
    add(K, n) { if (K.m.un) { K.m.f += n; return; } K.m.f += n; K.gauge('Fury', K.m.f, 3); },
    losses(K) { if (K.lost >= .035 * Math.max(.7, K.pw)) this.add(K, 1); },
    hex(K, e) { if (e.side !== K.side) this.add(K, 1); },
    smother(K, e) { if (e.ally) this.add(K, 2); },
    move(K, e) { if (!e.ally && !e.echo && !e.sig && K.m.prov !== K.r) { K.m.prov = K.r; this.add(K, 1); } if (K.at(5) && e.ally && e.sig && !e.echo && K.partner && e.by === K.partner.id) this.add(K, 1); },
    round(K) {
      if (!K.m.un && K.m.f >= 3) { K.m.un = true; K.act('Unbound', K2 => { K2.form('Unbound', `${K2.by} breaks loose`); const b = K2.reflectHexes(); return b; }, b => `nothing holds him now${b ? `; ${b} hex${b > 1 ? 'es' : ''} thrown back` : ''}`, { unstoppable: true }); }
      if (!K.m.un) return;
      if (K.at(3)) K.reflectHexes(); if (K.at(6)) K.holdOn(1);
      K.act('Unbound Sword', K2 => { K2.sacrifice(.008); K2.strike(Math.min(.7, .14 + .04 * K2.m.f)); if (K2.at(5)) K2.mark(1); }, `fury ${K.m.f}: he cuts deeper, and so do they`, { unstoppable: K.at(3), quiet: true });
      K.gauge('Fury', K.m.f);
    },
    rout(K) { if (!K.at(6) || !K.m.un || !K.once('last')) return false; K.act('He Does Not Stop', K2 => { K2.cheer(30); return K2.hit(Math.min(.2, .02 * K2.m.f)); }, n => `he should fall; instead ${fmt(n || 0)} of them do`, { unstoppable: true }); return true; },
    sum: K => K.m.un ? `Unbound at fury ${K.m.f}` : `Fury ${K.m.f}, still bound`,
  });

  defSig('ayomide', {
    name: 'Goldriver', icon: '🌾', tag: 'Conversion', tags: ['morale', 'raise', 'hexes'],
    short: 'Where she walks the waters run sweet and the fields grow gold. Hexes on her host turn into boons; her host gains 3 morale a round. Morale above 70 is spent each round as gold: the fallen are bought back from the field.',
    tiers: {
      1: 'Hexes on her host wash off and become attack for 2 rounds. +3 morale a round; morale above 70 buys back the fallen (20 morale ≈ {.05} of the host).',
      3: 'Every enemy move pays her a golden tithe: +4 morale.',
      5: 'Gold buys loyalty: when the enemy wavers (morale under 40), she spends 20 morale to buy some of them for 3 rounds.',
      6: 'The fields grow on their dead: each round the enemy loses heavily, her host gains 10 morale.',
    },
    start(K) { K.m.gold = 0; K.m.sweet = 0; K.m.bought = 0; },
    move(K, e) { if (K.at(3) && !e.ally && !e.echo) K.cheer(4); },
    losses(K) { if (K.at(6) && K.foeLost >= .05) K.cheer(10); },
    round(K) {
      const n = K.cleanse(9);
      if (n) K.act('Sweet Waters', K2 => { K2.rally(.06 * n, 2); K2.m.sweet += n; }, `${n} curse${n === 1 ? '' : 's'} washed sweet, and the host drinks them`);
      K.cheer(3); const spare = K.morale - 70;
      if (spare >= 5 && K.frac < .97) K.act('Fields of Gold', K2 => { K2.cheer(-spare); const got = raiseAbs(K2, spare * .0025 * K2.pw); K2.m.gold += got; return got; }, g => `${Math.round(spare)} morale in gold buys back ${fmt(g || 0)} from the field`, { quiet: K.m.gold > 0 });
      if (K.at(5) && K.foeMorale < 40 && K.morale >= 40 && K.m.buy !== K.r && K.m.bought < 3) { K.m.buy = K.r; K.m.bought++; K.act('Gold Buys Loyalty', K2 => { K2.cheer(-20); return K2.turn(.05, 3, 'Bought with gold'); }, t => `${fmt(t || 0)} of them take her gold`); }
    },
    sum: K => `Bought back ${fmt(K.m.gold)}${K.m.sweet ? `, sweetened ${K.m.sweet} hexes` : ''}`,
  });

  defSig('janus', {
    name: 'Both Faces', icon: '🎭', tag: 'Two-faced time', tags: ['delay', 'foresight', 'copy'],
    short: 'Each round he faces one way. Forward, when no enemy move is due: his side strikes and its waiting effects come sooner. Back, when one is due: that move is turned away at the door, and his own effects wait.',
    tiers: {
      1: 'Forward (no enemy timed move due): a strike, and his side\'s delays come a round sooner. Back: the due move is turned away and his delays wait a round.',
      3: 'Doors swing both ways: a move turned away fires for his side on his next forward round, at half.',
      5: 'Keeper of roads: on a forward round he closes the road behind them, and their delayed effects wait a round.',
      6: 'Never caught looking the wrong way: facing back, he also turns away their conditional moves that would fire.',
    },
    start(K) { K.m.turned = 0; K.m.held = []; },
    due(K, ab) {
      const t = ab.trig || {}, used = K.O.used.has(ab);
      if (t.at != null) return !used && Math.max(0, t.at - (ab.early || 0)) === K.r;
      if (t.every) return K.r >= t.from && (K.r - t.from) % Math.max(1, t.every - (ab.cd || 0)) === 0;
      if (K.at(6) && t.below) return !used && K.foeN < K.B.themStart * t.below;
      return false;
    },
    round(K) {
      const due = (K.foeS.abil || []).filter(ab => ab.fx !== 'passive' && !K.O.captured.has(ab) && this.due(K, ab)).slice(0, 2);
      if (due.length) {
        K.act('Face Back', K2 => { let n = 0; for (const ab of due) if (K2.capture('Turned Away', 1, null, 'the door opens again', l => l.includes(ab) ? ab : null)) { n++; if (K2.at(3)) K2.m.held.push(ab); } K2.hasten(-1); K2.m.turned += n; return n; },
          `he is already looking at the door: ${due.map(a => a.name).join(' and ')} turned away`);
      } else {
        K.act('Face Forward', K2 => { K2.strike(.1); K2.hasten(1); if (K2.at(5)) K2.delayFoe(1);
          const ab = K2.m.held.shift(); if (ab) K2.copyAbility({ ...ab, by: K2.by, byId: K2.id, name: `${ab.name} (through the door)`, pw: Math.min(1.5, ab.pw || 1) * .5 * K2.pw, trig: {} }); return ab ? ab.name : null; },
          x => x ? `he looks ahead, and ${x} comes through his door` : 'he looks ahead', { quiet: true });
      }
    },
    sum: K => `Turned away ${K.m.turned} move${K.m.turned === 1 ? '' : 's'} at the door`,
  });

})();
