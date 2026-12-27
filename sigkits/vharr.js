/* Vharr Dominion signatures (see sigcore.js for the vocabulary) */
(() => {
  // ---- shared helpers for this faction ----
  const lineOf = t => TROOPS[t] ? TROOPS[t].line : null;
  const lineN = (o, l) => TT.reduce((s, t) => s + (lineOf(t) === l ? o[t] || 0 : 0), 0);
  const foeLines = K => LINES.map(l => [l, lineN(K.theirs, l)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const LNAME = { spear: 'pikes', archer: 'archers', rider: 'riders', siege: 'engines' };
  const BEATER = { rider: 'spear', archer: 'rider', spear: 'archer' };   // the line that beats the key
  const BEATS = { spear: 'rider', rider: 'archer', archer: 'spear' };    // the line the key beats
  const tierType = (line, t) => { const tier = TROOPS[t].tier || 1; return tier > 1 ? line + tier : line; };
  const s1 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const F = n => typeof fmt === 'function' ? fmt(Math.round(n || 0)) : String(Math.round(n || 0));
  // kit-side engine helpers (listed as engine requests in design/kits_vharr.md)
  // move a share of one of my lines into another line, tier for tier; undone at the battle's end
  function convert(K, from, to, f) {
    let n = 0; K.m.conv = K.m.conv || [];
    for (const t of TT) { if (lineOf(t) !== from) continue; const x = (K.mine[t] || 0) * f; if (x <= 0) continue; const u = tierType(to, t); if (!TROOPS[u]) continue; K.mine[t] -= x; K.mine[u] = (K.mine[u] || 0) + x; K.m.conv.push({ from: t, to: u, n: x }); n += x; }
    return n;
  }
  function unconvert(K) {
    const list = K.m.conv || []; if (!list.length) return; const into = {};
    for (const c of list) into[c.to] = (into[c.to] || 0) + c.n;
    for (const u in into) {
      const t0 = K.B.t0[u] || 0, now = K.mine[u] || 0, back = now * into[u] / Math.max(1, t0 + into[u]);
      K.mine[u] = Math.max(0, now - back);
      for (const c of list) if (c.to === u) { const b = back * c.n / into[u]; K.mine[c.from] = Math.min(K.B.t0[c.from] || 0, (K.mine[c.from] || 0) + b); }
    }
    K.m.conv = [];
  }
  // spend temporary troops on my side (summons first, then turncoats)
  function spendTemp(K, want) {
    let n = 0; const pools = K.B.pools.slice().sort((a, b) => (a.home ? 1 : 0) - (b.home ? 1 : 0));
    for (const p of pools) { if (p.gone || n >= want) continue; const x = Math.min(p.n, K.mine[p.k] || 0, want - n); if (x <= 0) continue; p.n -= x; K.mine[p.k] -= x; n += x; }
    return n;
  }
  const liveBoons = (B, r) => B.buf.filter(b => !b.hex && b.from <= r && b.until > r);

  // ===================== COMMON =====================
  defSig('batu', {
    name: 'Saltflat Run', icon: '🌪', tag: 'Wallbreaker', tags: ['anti-guard', 'city', 'marks', 'boons'],
    short: 'Every few rounds he rides straight through the enemy\'s strongest guard and it is gone. Each guard torn down brings his next run a round sooner. With no guard up, he rides through their pikes.',
    tiers: {
      1: 'Runs every 3 rounds: their strongest guard is cancelled; each one torn down shortens the wait. No guard: their pike line is laid open.',
      3: 'Each wall ridden through leaves {2} marks on the enemy.',
      5: 'Behind the wall: after each run his riders cut into their archers.',
      6: 'Never seen a wall: a city\'s walls are torn down on his first run and stay down.',
    },
    start(K) { K.m.next = 1; K.m.runs = 0; K.m.torn = 0; },
    round(K) {
      if (K.r < K.m.next) return;
      const g = liveBoons(K.O, K.r).filter(b => b.k === 'guard').sort((a, b) => b.v - a.v)[0];
      const city = K.foeS.isCity && K.at(6) && !K.m.walls;
      K.m.next = K.r + Math.max(1, 3 - K.m.torn);
      K.act('Saltflat Run', K2 => {
        let kind = 'pikes';
        if (g) { K2.expose(g.v / Math.max(.3, K2.pw), Math.max(1, g.until - K2.r)); K2.m.torn++; kind = 'guard'; }
        else if (city) { K2.m.walls = true; K2.expose(.2, 99); kind = 'walls'; }
        else K2.expose(.06 + K2.foeShare('spear') * .25, 2);
        if (K2.at(3)) K2.mark(2); if (K2.at(5)) K2.hit(.015, { line: 'archer' }); K2.m.runs++; return kind;
      }, k => k === 'guard' ? 'rides straight through their shield wall; it is gone' : k === 'walls' ? 'rides at the walls until there are none' : 'rides through the pike line');
    },
    sum: K => `Rode through ${s1(K.m.runs || 0, 'wall')}, tore down ${K.m.torn || 0}`,
  });

  defSig('ayla', {
    name: 'Iron Patience', icon: '🏹', tag: 'Held Draw', tags: ['answer', 'enemy-moves', 'marks'],
    short: 'She holds her draw. The first enemy move after she draws is answered by one arrow that grows with every round she held it. At 6 rounds the string sings on its own.',
    tiers: {
      1: 'Holds the draw: the next enemy move is answered at once; each round held makes the arrow heavier. Looses itself at 6.',
      3: 'The arrow pins: the enemy takes one mark for every round it was held.',
      5: 'A draw held 4+ rounds also smothers the enemy\'s next move.',
      6: 'Iron wire: after loosing, she keeps half the rounds of the draw.',
    },
    start(K) { K.m.held = 0; K.m.draw = true; K.m.shots = 0; K.m.last = 0; },
    round(K) {
      if (!K.m.draw) { K.m.draw = true; K.m.held = K.at(6) ? Math.floor(K.m.last / 2) : 0; }
      K.m.held++; K.gauge('Draw held', K.m.held, 6);
      if (K.m.held >= 6) this.loose(K, 'The String Sings');
    },
    move(K, e) { if (e.ally !== false || !K.m.draw || K.m.held < 1) return; this.loose(K, 'Ironstring Loose'); },
    loose(K, label) {
      const h = K.m.held; K.m.draw = false; K.m.last = h;
      K.act(label, K2 => { const n = K2.hit(.014 * h * (h >= 6 ? 1.3 : 1)); if (K2.at(3)) K2.mark(h); if (K2.at(5) && h >= 4) K2.silence(1); K2.m.shots++; return n; },
        n => `held ${s1(h, 'round')}: ${F(n)} fall`);
    },
    sum: K => `${s1(K.m.shots || 0, 'arrow')} loosed`,
  });

  defSig('orkhan', {
    name: 'Salt the Earth', icon: '🧂', tag: 'Salt', tags: ['anti-heal', 'attrition', 'fallen'],
    short: 'Each round he salts the enemy line that bled most: salted lines can never grow back (no healing, raising, reinforcing or returning turncoats), and the salt in their wounds takes a few more each round.',
    tiers: {
      1: 'The line that lost most is salted: it can never regain troops, and loses {1}% more each round.',
      3: 'A caravan pays its way: each newly salted line steadies his host.',
      5: 'Salted dead weigh double: losses on salted lines count twice toward his side\'s fallen-counting kits.',
      6: 'Salt the wells: from round 6 every enemy line is salted.',
    },
    start(K) { K.m.salt = {}; K.m.prev = {}; for (const l of LINES) K.m.prev[l] = lineN(K.theirs, l); },
    round(K) {
      const lines = foeLines(K).map(x => x[0]);
      if (K.at(6) && K.r >= 5) for (const l of lines) if (K.m.salt[l] == null) K.m.salt[l] = lineN(K.theirs, l);
      let worst = null, wl = 0; for (const l of lines) { const lost = (K.m.prev[l] || 0) - lineN(K.theirs, l); if (K.m.salt[l] == null && lost > wl) { wl = lost; worst = l; } }
      if (K.r >= 1 && worst) K.act('Salt the Earth', K2 => { K2.m.salt[worst] = lineN(K2.theirs, worst); if (K2.at(3)) K2.cheer(5); return worst; }, l => `salt is ground into the wounds of their ${LNAME[l]}`);
      const salted = Object.keys(K.m.salt).filter(l => lineN(K.theirs, l) > 0);
      if (salted.length) { let n = 0; for (const l of salted) n += K.hit(.01 * lineN(K.theirs, l) / Math.max(1, K.foeN), { line: l }); K.m.bit = (K.m.bit || 0) + n; }
      for (const l of LINES) K.m.prev[l] = lineN(K.theirs, l);
    },
    losses(K) {
      for (const l in K.m.salt) {
        const now = lineN(K.theirs, l), cap = K.m.salt[l];
        if (now > cap + .5) { const f = (now - cap) / now; for (const t of TT) if (lineOf(t) === l) K.theirs[t] *= (1 - f); K.m.denied = (K.m.denied || 0) + now - cap; }
        else K.m.salt[l] = now;
        if (K.at(5)) { const d = Math.max(0, (K.m.prev[l] || 0) - lineN(K.theirs, l)); K.B.slain += d; }
      }
      K.gauge('Salted lines', Object.keys(K.m.salt).length, 4);
    },
    sum: K => `${s1(Object.keys(K.m.salt || {}).length, 'line')} salted, ${F(K.m.denied || 0)} kept from returning`,
  });

  defSig('tuyaa', {
    name: 'Wet Felt', icon: '🧶', tag: 'Hex Soak', tags: ['anti-hex', 'anti-archer', 'guard'],
    short: 'Every hex laid on her host is soaked into the felt and gone. Each felt is a screen: it takes the brunt of a heavy round ({.35} spared). She starts with more felt against archers.',
    tiers: {
      1: 'Hexes on her host are soaked away, and each becomes a felt screen that softens the next heavy round. Archers add felt.',
      3: 'Every second soak is wrung out onto the enemy: the hexes go back to them.',
      5: 'Felt yurts: below half strength, every felt left is raised as shelter and lifts morale.',
      6: 'The felt never dries out: a new felt is woven every 3 rounds.',
    },
    start(K) { K.m.felt = 1 + Math.round(K.foeShare('archer') * 4); K.m.soaked = 0; K.m.screens = 0; },
    round(K) {
      const hx = K.B.buf.filter(b => b.hex && b.from <= K.r && b.until > K.r).length;
      if (hx > 0) K.act('Wet Felt', K2 => { const c = K2.at(3) && K2.m.soaked % 2 === 1 ? K2.reflectHexes() : K2.cleanse(9); K2.m.soaked += c; K2.m.felt += c; return c; }, c => `${c} hex${c === 1 ? '' : 'es'} soaked into the felt`);
      if (K.at(6) && K.r > 0 && K.r % 3 === 0) K.m.felt++;
      if (K.at(5) && K.frac < .5 && K.m.felt > 0 && K.once('yurt')) K.act('Felt Yurts', K2 => { const f = K2.m.felt; K2.cheer(6 * f); K2.m.felt = 0; return f; }, f => `${s1(f, 'felt')} raised as shelter`);
      K.gauge('Felt', K.m.felt);
    },
    hit(K, e) {
      if (K.m.felt < 1) return; const inc = K.incoming(e); let tot = 0; for (const t in inc) tot += inc[t] || 0;
      if (tot < K.n * .035) return; const f = Math.max(.5, 1 - .35 * K.pw);
      K.act('Felt Screen', K2 => { K2.m.felt--; K2.m.screens++; for (const t in inc) inc[t] *= f; K2.stats.saved += tot * (1 - f); return tot * (1 - f); }, n => `a wall of wet felt takes the blow: ${F(n)} spared`, { quiet: true });
    },
    sum: K => `${s1(K.m.soaked || 0, 'hex')} soaked, ${s1(K.m.screens || 0, 'screen')}`,
  });

  defSig('bekir', {
    name: 'One Whistle', icon: '🎶', tag: 'Horse-Caller', tags: ['anti-cavalry', 'summon', 'morale', 'sacrifice'],
    short: 'Every horse on the steppe knows his whistle. Every 2 rounds the enemy\'s horses throw their riders and their morale shakes. With no enemy horses to call, his own herd turns as one and charges.',
    tiers: {
      1: 'Every 2 rounds: enemy riders are thrown (scaled by their rider share) and shaken; against a host with no horses, his own herd charges.',
      3: 'The bolted horses run to his herd: half join his host for 3 rounds.',
      5: 'Stampede: each whistle drives {2}% of his own riders into their largest line; every rider lost takes two of theirs.',
      6: 'The thousand-horse whistle: each whistle leaves the enemy weaker for 2 rounds, by their rider share.',
    },
    round(K) {
      if (K.r < 1 || (K.r - 1) % 2) return; const rs = K.foeShare('rider');
      if (K.at(5) && K.share('rider') > .05) {
        const fl = foeLines(K); const big = fl.length ? fl[0][0] : null;
        if (big) K.act('Stampede', K2 => { const n = K2.sacrifice(.02, 'rider'); return K2.hit(Math.min(.35, n * 2 / Math.max(1, K2.foeN)), { line: big, raw: true }); }, n => `his own horses run into their ${LNAME[big]}: ${F(n)} trampled`);
      }
      if (rs > .03) K.act('One Whistle', K2 => {
        const n = K2.hit(.01 + .1 * rs, { line: 'rider' }); K2.shake(3 + 10 * rs);
        if (K2.at(3) && n > 0) K2.summon(n * .5 / Math.max(1, K2.B.start), 3, 'Bolted horses', { line: 'rider', raw: true });
        if (K2.at(6)) K2.weaken(.25 * rs, 2); K2.m.thrown = (K2.m.thrown || 0) + n; return n;
      }, n => `their horses know the whistle: ${F(n)} riders thrown`);
      else K.act('The Herd Turns', K2 => K2.strike(.12 + .3 * K2.share('rider')), 'every horse in his host turns at once');
    },
    sum: K => `${F(K.m.thrown || 0)} enemy riders thrown`,
  });

  defSig('nergui', {
    name: 'Nobody\'s Rivets', icon: '🔩', tag: 'Unnoticed', tags: ['quiet-rounds', 'anti-silence', 'silence-payoff'],
    short: 'Nobody watches him. After every round in which the enemy made no move, his cart of hot rivets fires. Nothing can smother it.',
    tiers: {
      1: 'After each round the enemy makes no move, hot rivets fire into them. Never smothered.',
      3: 'Rivets heat up: each quiet round in a row adds to the next cart.',
      5: 'Whenever his side smothers or captures an enemy move, a cart fires at once.',
      6: 'Hot rivets weld their armour shut: each cart leaves the enemy taking more damage.',
    },
    move(K, e) { if (e.ally === false) K.m.loud = K.r; },
    hex(K, e) { if (K.at(5) && e.ally && (e.kind === 'silence' || e.kind === 'capture')) this.rivet(K, 'Nobody Saw It'); },
    round(K) {
      if (K.r < 1) return;
      if (K.m.loud === K.r - 1) { K.m.streak = 0; return; }
      K.m.streak = (K.m.streak || 0) + 1; this.rivet(K, 'Hot Rivets');
    },
    rivet(K, label) {
      const s = K.at(3) ? Math.min(4, K.m.streak || 1) : 1;
      K.act(label, K2 => { const n = K2.hit(.008 + .01 * s); if (K2.at(6)) K2.expose(.05, 2); K2.m.carts = (K2.m.carts || 0) + 1; return n; }, n => `nobody saw the cart: ${F(n)} fall`, { unstoppable: true, quiet: true });
    },
    sum: K => `${s1(K.m.carts || 0, 'cart')} of rivets`,
  });

  defSig('sarnai', {
    name: 'Rose off the Bush', icon: '🌹', tag: 'Line Eraser', tags: ['smallest-line', 'marks', 'morale'],
    short: 'Every 2 rounds she shoots their smallest troop line from the saddle. When a line is nearly gone she picks it clean: it leaves the field entirely and the enemy shakes.',
    tiers: {
      1: 'Shoots the enemy\'s smallest line; when it is down to a few, she finishes it and the whole line is gone.',
      3: 'Each rose picked leaves {2} marks on the enemy.',
      5: 'For fun: each rose picked earns her a free shot next round.',
      6: 'Down to one line, the enemy is a single target: her shots land twice as hard.',
    },
    round(K) {
      if (K.r < 1 || ((K.r - 1) % 2 && !K.m.free)) return; K.m.free = false;
      const fl = foeLines(K); if (!fl.length) return; const [line] = fl[fl.length - 1], one = fl.length === 1;
      K.act('Rose Shot', K2 => K2.hit(.025 * (one && K2.at(6) ? 2 : 1), { line }), n => `from the saddle at a gallop: ${F(n)} of their ${LNAME[line]}`, { quiet: true });
      const left = lineN(K.theirs, line), t0 = lineN(K.O.t0, line);
      if (fl.length > 1 && left > 0 && (left < t0 * .15 || left < K.foeN * .03)) K.act('Rose off the Bush', K2 => {
        const n = K2.hit(Math.min(.35, left / Math.max(1, K2.foeN)), { line, raw: true }); K2.shake(10); K2.m.roses = (K2.m.roses || 0) + 1; K2.gauge('Roses', K2.m.roses);
        if (K2.at(3)) K2.mark(2); if (K2.at(5)) K2.m.free = true; return n;
      }, `their ${LNAME[line]} are gone from the field`);
    },
    sum: K => K.m.roses ? `Picked ${s1(K.m.roses, 'line')} clean` : 'No line picked clean',
  });

  // ===================== UNCOMMON =====================
  defSig('altan', {
    name: 'Yurt Ring', icon: '⛺', tag: 'Bodyguard', tags: ['redirect', 'protect-archers', 'protect-siege'],
    short: 'His riders ring the archers and the engines: {.60} of the blows aimed at them fall on the riders instead, who take them 40% lighter. When the riders are worn below 40%, the ring breaks.',
    tiers: {
      1: 'Blows meant for archers and engines fall on his riders, lighter. Breaks when his riders fall below 40%.',
      3: 'When the ring breaks, each round it held lands as a counter-charge.',
      5: 'Outlived three warlords: while the ring holds, the first rout is refused.',
      6: 'The ring re-forms once, 3 rounds after it breaks, from whoever is left.',
    },
    open(K) { if (K.m.r0 != null) return false; K.m.r0 = lineN(K.mine, 'rider'); K.m.ring = K.m.r0 > 0; K.m.held = 0; return K.m.ring; },
    openName: 'Yurt Ring', openText: 'the riders ring the archers and the engines',
    hit(K, e) {
      if (!K.m.ring) return; const inc = K.incoming(e), riders = TT.filter(t => lineOf(t) === 'rider' && (K.mine[t] || 0) > 0); if (!riders.length) return;
      const rn = riders.reduce((s, t) => s + K.mine[t], 0), f = Math.min(.8, .6 * K.pw); let moved = 0;
      for (const t in inc) { const l = lineOf(t); if (l !== 'archer' && l !== 'siege') continue; const x = (inc[t] || 0) * f; inc[t] -= x; moved += x; }
      if (!moved) return; const land = moved * .6; for (const t of riders) inc[t] = (inc[t] || 0) + land * K.mine[t] / rn;
      K.stats.saved += moved - land; K.m.moved = (K.m.moved || 0) + moved;
    },
    losses(K) {
      if (!K.m.ring) return; K.m.held++; K.gauge('Ring held', K.m.held);
      if (lineN(K.mine, 'rider') < K.m.r0 * .4) {
        K.m.ring = false; K.m.broke = K.r;
        K.act('The Ring Breaks', K2 => { const h = K2.m.held; if (K2.at(3)) K2.later(1, K3 => K3.strike(.08 * h), 'Oath Charge', `${s1(h, 'round')} of the oath`, '⚔'); return h; }, h => `held ${s1(h, 'round')}; the riders turn on them`);
      }
    },
    round(K) {
      if (K.at(6) && !K.m.ring && K.m.broke != null && K.r === K.m.broke + 3 && lineN(K.mine, 'rider') > 0 && K.once('reform'))
        K.act('The Ring Re-forms', K2 => { K2.m.ring = true; K2.m.r0 = lineN(K2.mine, 'rider'); K2.m.held = 0; }, 'the last riders close the ring again');
    },
    rout(K) { if (K.m.ring && K.at(5) && K.once('rout')) { K.cheer(25); K.log('⛺', 'Outlived Them All', 'the ring does not break, so neither does the host'); return true; } },
    sum: K => K.m.moved ? `Took ${F(K.m.moved)} blows for the archers and engines` : 'No ring to make',
  });

  defSig('borte', {
    name: 'Red Horizon', icon: '🚩', tag: 'Dread', tags: ['morale', 'fear', 'rout'],
    short: 'Every round the enemy bleeds faster than she does, her red banner climbs and their morale sinks further. When their morale falls below 45, her archers volley into the backs that have turned.',
    tiers: {
      1: 'Rounds the enemy loses more shake them extra. Below 45 morale, she volleys into their backs, harder for every round of dread.',
      3: 'The volley shakes them again, by what it killed.',
      5: 'An enemy shaken below 20 by her volley breaks outright.',
      6: 'The banner is seen before the battle: the enemy opens shaken.',
    },
    start(K) { K.m.fear = 0; K.m.next = 0; K.m.volleys = 0; },
    round(K) {
      if (K.at(6) && K.r === 0) K.act('Banner on the Horizon', K2 => K2.shake(15), 'the red banner is seen before the battle');
      if (K.r >= K.m.next && K.foeMorale < 45) {
        K.m.next = K.r + 3;
        K.act('Red Horizon', K2 => { const n = K2.hit(.05 + .006 * K2.m.fear); if (K2.at(3)) K2.shake(n / Math.max(1, K2.foeN + n) * 120); if (K2.at(5) && K2.foeMorale < 20) K2.shake(40); K2.m.volleys++; return n; },
          n => `volleys into backs that have turned: ${F(n)} fall`);
      }
    },
    losses(K) { if (K.foeLost > K.lost && K.foeLost > .005) { K.m.fear++; K.shake(2 + 2 * Math.min(3, K.foeLost / Math.max(.01, K.lost))); K.gauge('Dread', K.m.fear); } },
    sum: K => `${s1(K.m.fear || 0, 'round')} of dread, ${s1(K.m.volleys || 0, 'volley')}`,
  });

  defSig('alpaslan', {
    name: 'Unbroken Stallion', icon: '🐎', tag: 'Taming', tags: ['random', 'transformation', 'strikes'],
    short: 'He rides a stallion no one has broken. Each round it either bolts at the enemy (a wild {.30} charge) or bucks and fights him. Every buck tames it; after three it is broken and charges every round.',
    tiers: {
      1: 'Each round: a wild charge, or a buck. Three bucks break the stallion, and it leads a steady charge every round after.',
      3: 'A buck kicks dust in their faces: the enemy is weakened that round.',
      5: 'Once broken, the stallion runs down their archers with every charge.',
      6: 'Breaker of the unridden: the moment it is broken, the enemy\'s own horses panic.',
    },
    open(K) { if (K.m.tame == null) { K.m.tame = .3; K.m.bucks = 0; } return true; },
    openName: 'Unbroken Stallion', openText: 'rides in on a horse no one else can sit',
    round(K) {
      if (K.r < 1) return;
      if (K.formName) { K.act('Broken Charge', K2 => { K2.strike(.14); if (K2.at(5)) K2.hit(.012, { line: 'archer' }); }, 'the broken stallion leads the charge', { quiet: true }); return; }
      if (K.rand() < K.m.tame) { K.m.tame += .05; K.act('Wild Charge', K2 => K2.strike(.3), 'the stallion bolts straight at the enemy'); return; }
      K.m.bucks++; K.m.tame += .2; if (K.at(3)) K.weaken(.06, 1);
      K.log('🐎', 'The Stallion Bucks', K.at(3) ? 'it kicks dust in their faces' : 'it fights him instead of the enemy'); K.gauge('Bucks', K.m.bucks, 3);
      if (K.m.bucks >= 3) K.act('Broken to the Saddle', K2 => { K2.form('Horse Breaker', 'the stallion is broken'); if (K2.at(6)) { K2.hit(.04, { line: 'rider' }); K2.shake(10); } }, 'the stallion stops fighting him');
    },
    sum: K => K.formName ? `Broke the stallion after ${K.m.bucks} bucks` : `Rode it wild (${s1(K.m.bucks || 0, 'buck')})`,
  });

  const gerelDark = (K2) => {
    const lit = K2.B.pools.filter(p => p.label === 'Lantern horses' && !p.gone), left = lit.reduce((t, p) => t + Math.min(p.n, K2.mine[p.k] || 0), 0);
    const fell = Math.max(0, (K2.m.lit || 0) - left);
    K2.act('From the Dark', K3 => { K3.strike(.25); let n = 0;
      if (K3.at(3) && fell > 0) n += K3.hit(Math.min(.35, fell * .4 / Math.max(1, K3.foeN)), { raw: true });
      if (K3.at(5) && left > 0) { let cut = 0; for (const p of lit) { const x = Math.min(p.n, K3.mine[p.k] || 0); p.n -= x; K3.mine[p.k] -= x; cut += x; }
        K3.B.fallen += cut; K3.stats.sacrificed += cut; K3.ctl.emit('sacrifice', { side: K3.side, by: K3.id, n: cut }); n += K3.hit(Math.min(.35, cut / Math.max(1, K3.foeN)), { raw: true }); }
      return n; }, n => n > 0 ? `she strikes from the dark beside the lanterns: ${F(n)} fall` : 'she strikes from the dark beside the lanterns');
  };
  defSig('gerel', {
    name: 'Lantern Horses', icon: '🏮', tag: 'Decoys', tags: ['summon', 'decoy', 'opening', 'strikes', 'sacrifice'],
    short: 'Riderless horses carry lanterns into the enemy line ({.11} of her host) and soak the blows. As the lanterns burn low, on the third round, she strikes from the dark beside them.',
    tiers: {
      1: 'Opens with lantern horses that take blows; on the third round, as they burn low, she strikes from the dark.',
      3: 'Fallen lanterns set the grass alight: the strike from the dark also kills for every lantern horse lost.',
      5: 'She cuts the last lantern horses loose into their line: each one sacrificed takes one of theirs.',
      6: 'In the dark beside them: while the lanterns burn, her host takes less damage.',
    },
    open(K) { if (K.m.lit != null) return false; const n = K.summon(.11, 3, 'Lantern horses', { line: 'rider' }); K.m.lit = n; K.later(2, gerelDark, 'Lanterns Low', 'the lanterns burn low', '🏮'); if (K.at(6)) K.guard(.1, 3); return n; },
    openName: 'Lantern Horses', openText: 'riderless horses carry lanterns into the line',
    sum: K => `${F(K.m.lit || 0)} lantern horses in the dark`,
  });

  defSig('kutlu', {
    name: 'The Eleventh Well', icon: '💧', tag: 'Wells', tags: ['raise', 'fallen', 'timing'],
    short: 'A share of everyone who falls is only thirsty. Every fourth round he finds water where there should be none, and the thirsty get back up.',
    tiers: {
      1: 'A fifth of his fallen are thirsty; every 4th round a well is found and they rise.',
      3: 'A round that costs {.08}+ makes him dig at once.',
      5: 'Sweet water: each well also lifts morale.',
      6: 'Below a third of his host, a last well opens at once, twice as deep.',
    },
    losses(K) {
      K.m.th = (K.m.th || 0) + K.lost * K.B.start * .2; K.gauge('Thirsty', K.m.th);
      if (K.at(3) && K.lost >= .08) K.m.dig = true;
      if (K.at(6) && K.frac < .34 && K.once('deep')) K.m.deep = true;
    },
    round(K) {
      if (!(K.r > 0 && (K.r % 4 === 3 || K.m.dig || K.m.deep))) return; const deep = K.m.deep; K.m.dig = false; K.m.deep = false;
      if ((K.m.th || 0) < 1) return;
      const gone = TT.reduce((s, t) => s + Math.max(0, (K.B.t0[t] || 0) - (K.mine[t] || 0)), 0); if (gone < 1) return;
      const f = Math.min(.6, K.m.th * (deep ? 2 : 1) / gone);
      K.act(deep ? 'The Last Well' : 'Sweet Water', K2 => { const n = K2.raise(f / Math.max(.2, K2.pw)); K2.m.th = 0; K2.m.wells = (K2.m.wells || 0) + 1; if (K2.at(5)) K2.cheer(12); return n; },
        n => `water where there should be none: ${F(n)} thirsty rise`);
    },
    sum: K => `${s1(K.m.wells || 0, 'well')} found`,
  });

  const WN = { wind: 'Steppe Wind', hail: 'Hail', fog: 'Fog', clear: 'Clear Sky', storm: 'Storm Out of the Blue' };
  const WT = { wind: 'the wind fills her archers\' arrows', hail: 'hail falls on them while her host keeps under felt', fog: 'they cannot see where to stand', storm: 'wind, hail and fog all at once' };
  function oyForecast(K) {
    let w = ['wind', 'hail', 'fog', 'clear'][Math.floor(K.rand() * (K.at(3) ? 3 : 4))]; K.m.n = (K.m.n || 0) + 1; if (K.at(6) && K.m.n % 3 === 0) w = 'storm';
    let d = 2 + Math.floor(K.rand() * 2); if (K.at(5)) { const nx = K.foeNext(); if (nx && nx.at - K.r >= 1 && nx.at - K.r <= 4) d = nx.at - K.r; }
    K.later(d, K2 => oyWeather(K2, w), 'The Sky Turns', '', '☁'); K.log('☁', 'Forecast', `${WN[w]} in round ${K.r + d + 1}`);
    K.gauge('Next weather', K.r + d + 1);
  }
  function oyWeather(K, w) {
    if (w === 'clear') { K.log('☀', WN.clear, 'the sky only talks about the weather'); oyForecast(K); return; }
    K.act(WN[w], K2 => {
      if (w === 'wind' || w === 'storm') K2.strike(.18 + .25 * K2.share('archer'));
      if (w === 'hail' || w === 'storm') { K2.hit(.05); K2.guard(.15, 1); }
      if (w === 'fog' || w === 'storm') K2.weaken(.18, 2);
      K2.m.told = (K2.m.told || 0) + 1;
    }, WT[w]);
    oyForecast(K);
  }
  defSig('oyunaa', {
    name: 'Forecast', icon: '☁', tag: 'Weather', tags: ['delay', 'random', 'opening'],
    short: 'She reads the sky and says what comes, and when: wind for her archers, hail on the enemy, fog in their eyes, or a clear sky that does nothing. Then she reads it again.',
    tiers: {
      1: 'Forecasts weather 2–3 rounds ahead: wind (her attack), hail (losses on them, cover for her), fog (they weaken), or clear sky.',
      3: 'The sky never stays clear for her.',
      5: 'She times the weather to land on the round the enemy\'s next move is due.',
      6: 'Every third forecast is a storm: wind, hail and fog together.',
    },
    open(K) { if (K.once('read')) oyForecast(K); return true; },
    openName: 'Reading the Sky', openText: 'she reads the sky and tells them where to stand',
    sum: K => `${s1(K.m.told || 0, 'forecast')} came true`,
  });

  defSig('temur', {
    name: 'Yurt-Pole Trebuchet', icon: '🪵', tag: 'Engine Builder', tags: ['sacrifice', 'spend-summons', 'growing'],
    short: 'Every third round he adds to a trebuchet built from whatever the camp has: borrowed temporary troops first, his own pikemen if he must. Each part makes the engine throw harder, every round.',
    tiers: {
      1: 'Every 3 rounds he builds a part (spending temporary troops, else {3}% of his pikes). The engine fires every round, harder per part.',
      3: 'The first part needs no one: it is built from yurt poles.',
      5: 'The spent parts are flung too: each build hits the enemy at once.',
      6: 'Below half strength he breaks the engine down for one last shot with every part.',
    },
    round(K) {
      if (K.r >= 1 && (K.r - 1) % 3 === 0 && (K.m.lv || 0) < 4 && !K.m.broken) this.build(K);
      if (K.m.lv > 0 && !K.m.broken) K.act('Trebuchet', K2 => K2.hit(.012 * K2.m.lv), n => `a trebuchet of ${s1(K.m.lv, 'part')} lets fly: ${F(n)} fall`, { quiet: true });
      if (K.at(6) && K.frac < .5 && K.m.lv > 0 && !K.m.broken && K.once('last')) K.act('The Camp Itself', K2 => { const n = K2.hit(.03 * K2.m.lv); K2.m.broken = true; return n; }, n => `he breaks the engine down for one last shot: ${F(n)} fall`);
    },
    build(K) {
      K.act('Builds a Part', K2 => {
        const free = K2.at(3) && !K2.m.lv; let src = 'camp', used = 0;
        if (!free) { used = spendTemp(K2, K2.B.start * .03); if (used > 0) src = 'spare'; else { used = K2.sacrifice(.03, K2.share('spear') > 0 ? 'spear' : null); src = 'own'; } }
        K2.m.lv = (K2.m.lv || 0) + 1; K2.gauge('Engine parts', K2.m.lv, 4);
        if (K2.at(5) && used > 0) K2.hit(used * .6 / Math.max(1, K2.foeN), { raw: true }); return src;
      }, s => s === 'camp' ? 'from yurt poles and the camp itself' : s === 'spare' ? 'from borrowed hands: temporary troops become engine parts' : 'from his own pikemen\'s shields and shafts');
    },
    sum: K => `A trebuchet of ${s1(K.m.lv || 0, 'part')}`,
  });

  defSig('batbayar', {
    name: 'Nine Horses', icon: '📜', tag: 'Timer Swap', tags: ['delay', 'swap', 'rest', 'foresight'],
    short: 'Every 2 rounds he rides a dispatch out (it lands in 4) and swaps two of his side\'s timers: whatever is due last arrives next round, and whatever was due first waits in its place. His host never tires.',
    tiers: {
      1: 'Every 2 rounds: a dispatch strike due in 4, and the latest pending effect on his side trades arrival rounds with the soonest.',
      3: 'Fresh horses: an effect he brings forward arrives stronger.',
      5: 'Wrong road: each swap also sends the enemy\'s soonest pending effect the long way round (2 rounds later).',
      6: 'He rides ahead of their moves: an effect brought forward lands on the round the enemy\'s next timed move fires, and his host is braced for it.',
    },
    start(K) { K.rest(); K.m.swaps = 0; },
    round(K) {
      if (K.r < 1 || (K.r - 1) % 2) return;
      K.act('Nine Horses', K2 => {
        K2.later(4, K3 => K3.act('Dispatch Delivered', K4 => { K4.strike(.15); return K4.hit(.02); }, n => `the dispatch rides in with orders: ${F(n)} fall`), 'Dispatch', '', '📜');
        const L = K2.B.later.slice().sort((a, b) => a.at - b.at); if (L.length < 2) return 0;
        const near = L[0], far = L[L.length - 1]; if (far.at <= near.at) return 0;
        let land = K2.r + 1; if (K2.at(6)) { const nx = K2.foeNext(); if (nx && nx.at > K2.r && nx.at < far.at) { land = nx.at; K2.m.braceAt = nx.at; } }
        const old = far.at; far.at = land; near.at = Math.max(near.at, old); if (K2.at(3)) far.amp = (far.amp || 1) + .3;
        if (K2.at(5)) K2.delayFoe(2); K2.m.swaps++; K2.gauge('Swaps', K2.m.swaps, 9); return far.label;
      }, x => x ? `a courier swaps the timers: ${x} rides ahead` : 'a dispatch rides out');
      if (K.m.braceAt === K.r) K.guard(.2, 1);
    },
    sum: K => `${s1(K.m.swaps || 0, 'swap')} of the timers`,
  });

  defSig('arslan', {
    name: 'Lion Hunt', icon: '🦁', tag: 'Biggest Prey', tags: ['line-hunt', 'marks-spender', 'morale'],
    short: 'He hunts the biggest beast: every 2 rounds he strikes their largest troop line, spending up to {3} marks for a heavier blow. When that line is halved, the lion roars and the herd scatters.',
    tiers: {
      1: 'Hunts their largest line every 2 rounds (marks add weight). Halve it and he roars: morale and attack fall.',
      3: 'After the roar he turns on the next-biggest line.',
      5: 'Broken spear: after a round costing {.07}+, his next hunt strikes twice.',
      6: 'The roar carries: every roar leaves {2} marks for each line they still field.',
    },
    start(K) { K.m.next = 1; K.m.roars = 0; },
    pick(K, not) { const fl = foeLines(K).filter(x => x[0] !== not); if (!fl.length) return; K.m.prey = fl[0][0]; K.m.prey0 = fl[0][1]; },
    round(K) {
      if (!K.m.prey || lineN(K.theirs, K.m.prey) <= 0) this.pick(K); if (!K.m.prey) return;
      if (K.r >= K.m.next) {
        K.m.next = K.r + 2; const brk = K.m.broken; K.m.broken = false; const prey = K.m.prey;
        K.act('Lion Hunt', K2 => { const mk = K2.spendMarks(3); let n = K2.hit(.03 + .012 * mk, { line: prey }); if (brk) n += K2.hit(.03, { line: prey }); return { n, mk }; },
          x => `hunts their ${LNAME[prey]}${x && x.mk ? ` (${s1(x.mk, 'mark')})` : ''}: ${F(x && x.n)} fall`);
      }
      const prey = K.m.prey;
      if (!K.m.roared && lineN(K.theirs, prey) < K.m.prey0 * .5) {
        K.m.roared = true;
        K.act('The Lion Roars', K2 => { K2.shake(18); K2.weaken(.1, 2); K2.m.roars++; if (K2.at(6)) K2.mark(2 * foeLines(K2).length); }, `their ${LNAME[prey]} break; the herd scatters`);
        if (K.at(3)) { K.m.roared = false; this.pick(K, prey); }
      }
    },
    losses(K) { if (K.at(5) && K.lost >= .07) K.m.broken = true; },
    sum: K => `${s1(K.m.roars || 0, 'roar')}`,
  });

  defSig('saran', {
    name: 'Moonrise Volleys', icon: '🌙', tag: 'Night Arrows', tags: ['delay', 'amplify', 'hex'],
    short: 'Each round she looses an arrow into the dark. Nothing lands until moonrise (every 4th round): then every arrow loosed since lands at once. Hasteners bring the moon sooner.',
    tiers: {
      1: 'Arrows loosed each round wait in the dark and land together at moonrise, every 4th round.',
      3: 'Moon-blind: the enemy is weakened for 2 rounds, more for every arrow.',
      5: 'Moonlight gathers: at moonrise every other effect waiting on her side grows.',
      6: 'Each arrow is aimed at their largest line as it flies; moonrise falls on the line with most arrows, half again as hard.',
    },
    round(K) {
      if (K.r % 4 === 3) return;
      let x = K.m.q;
      if (!x || !K.B.later.includes(x)) {
        const due = K.r - (K.r % 4) + 3;
        x = K.m.q = K.later(due - K.r, (K2, e) => {
          const n = e.n; K2.m.rises = (K2.m.rises || 0) + 1; const tags = e.tags || {}; const tl = Object.keys(tags).filter(l => lineN(K2.theirs, l) > 0).sort((a, b) => tags[b] - tags[a])[0]; const blood = K2.at(6) && !!tl;
          K2.act('Moonrise Volley', K3 => { const k = K3.hit(.03 * n * (e.amp || 1) * (blood ? 1.5 : 1), blood ? { line: tl } : {}); if (K3.at(3)) K3.weaken(.03 * n, 2); if (K3.at(5)) K3.amplify(.25); return k; },
            k => `${s1(n, 'arrow')} loosed into the dark land at once${blood ? ` on their ${LNAME[tl]}` : ''}: ${F(k)} fall`);
        }, 'Moonrise', 'the moon clears the steppe', '🌙');
        x.n = 0;
      }
      x.n++; if (K.at(6)) { const fl = foeLines(K); if (fl.length) { x.tags = x.tags || {}; x.tags[fl[0][0]] = (x.tags[fl[0][0]] || 0) + 1; } } K.gauge('Arrows in the dark', x.n);
    },
    sum: K => `${s1(K.m.rises || 0, 'moonrise')}`,
  });

  defSig('chaghan', {
    name: 'A Thousand Bows', icon: '🎌', tag: 'Flag Signals', tags: ['ally-moves', 'strikes', 'archers', 'hex'],
    short: 'Every move on the field raises a flag, his side\'s or theirs, and so does every round his host out-kills them. At the second flag a thousand archers loose on a single look, harder the more are archers.',
    tiers: {
      1: 'Any move, ally or enemy, and every won round raises a flag; at 2, a volley scaled by his archer share.',
      3: 'The volley pins them: the enemy is weakened for 2 rounds.',
      5: 'He picks the target: the volley falls on the enemy line that beats his own largest line.',
      6: 'Two thousand bows: each volley also falls on their smallest line.',
    },
    flag(K) {
      K.m.flags = (K.m.flags || 0) + 1; K.gauge('Flags', K.m.flags, 2); if (K.m.flags < 2) return; K.m.flags = 0; K.m.loosed = (K.m.loosed || 0) + 1;
      let line = null; if (K.at(5)) { const mine = LINES.filter(l => l !== 'siege').sort((a, b) => lineN(K.mine, b) - lineN(K.mine, a))[0]; const l2 = mine && BEATER[mine]; if (l2 && lineN(K.theirs, l2) > 0) line = l2; }
      K.act('A Thousand Bows', K2 => { let n = K2.hit(.04 + .1 * K2.share('archer'), line ? { line } : {}); if (K2.at(3)) K2.weaken(.08, 2); if (K2.at(6)) { const fl = foeLines(K2); if (fl.length > 1) n += K2.hit(.02, { line: fl[fl.length - 1][0] }); } return n; }, n => `one flag, one look, a thousand arrows${line ? ` into their ${LNAME[line]}` : ''}: ${F(n)} fall`);
    },
    move(K, e) {
      if (e.sig && e.by === K.id) return;
      this.flag(K);
    },
    losses(K) { if (K.foeLost > K.lost) this.flag(K); },
    sum: K => `${s1(K.m.loosed || 0, 'volley')}`,
  });

  defSig('erdene', {
    name: 'Horse Fair', icon: '🏇', tag: 'Remount', tags: ['composition', 'counter-triangle', 'summon', 'strikes'],
    short: 'Every other round she trades mounts: {.30} of the line the enemy\'s main line beats is mounted or dismounted into the line that beats it, and arrives charging. The horses go back to the fair after the battle.',
    tiers: {
      1: 'Every 2 rounds part of her worst-matched line is remounted or dismounted into the line that counters their main line, and charges.',
      3: 'She buys their horses: their main line loses one for every two she trades.',
      5: 'Any trade, not only horses, and the traded troops are covered the round they change.',
      6: 'More horses than people: each trade also brings fresh troops from the fair for 3 rounds.',
    },
    round(K) {
      if (K.r < 1 || (K.r - 1) % 2) return; const fl = foeLines(K).filter(x => x[0] !== 'siege'); if (!fl.length) return;
      const big = fl[0][0]; let to = BEATER[big], from = BEATS[big];
      if (!K.at(5) && from !== 'rider' && to !== 'rider') { from = 'archer'; to = 'rider'; }
      if (lineN(K.mine, from) <= 0) return;
      K.act('Horse Fair', K2 => {
        const n = convert(K2, from, to, Math.min(.5, .3 * K2.pw)); K2.strike(.22); if (K2.at(5)) K2.guard(.12, 1);
        if (K2.at(3) && n > 0) K2.hit(Math.min(.35, n / 2 / Math.max(1, K2.foeN)), { line: big, raw: true });
        if (K2.at(6)) K2.summon(.04, 3, 'Fair horses', { line: to }); K2.m.traded = (K2.m.traded || 0) + n; return n;
      }, n => `${F(n)} ${LNAME[from]} become ${LNAME[to]} against their ${LNAME[big]}`);
    },
    end(K) { unconvert(K); },
    sum: K => K.m.traded ? `Traded ${F(K.m.traded)} mounts` : 'Nothing worth trading',
  });

  defSig('kara', {
    name: 'The Wind Turns', icon: '🌬', tag: 'Feigned Flight', tags: ['false-retreat', 'rout', 'untouchable', 'cavalry'],
    short: 'When her host wavers, or would rout, her riders break and flee down the pass. For a round no blow lands either way, and the chasers break ranks and are left open. Then the black wind turns.',
    tiers: {
      1: 'Below 50 morale (or at a rout) she feigns flight: a round of flight with no blows either way while they lie open, then a crushing turn.',
      3: 'Into the pass: the chase leaves {3} marks on the pursuers.',
      5: 'Outnumbered at the start, she feigns at once in round 2.',
      6: 'They fall for it twice: a second feint is ready after the first turn.',
    },
    can(K) { return K.share('rider') >= .15 && (!K.m.fled || (K.at(6) && K.m.fled === 1 && K.r > (K.m.turnAt || 0))); },
    feint(K, later) {
      const ok = K.act('Black Wind Flees', K2 => { K2.m.fled = (K2.m.fled || 0) + 1; K2.m.fleeAt = later ? K2.r + 1 : K2.r; K2.m.turnAt = K2.m.fleeAt + 1; }, 'her riders break and scatter down the pass');
      if (ok && K.m.fleeAt === K.r) this.flee(K);
      return !!ok;
    },
    flee(K) { K.untouchable(); K.expose(.25, 2); K.log('🌬', 'The Chase', 'the enemy breaks ranks to run them down; nobody strikes anybody'); if (K.at(3)) K.mark(3); },
    round(K) {
      if (K.m.fleeAt === K.r && K.m.fleeLater) { K.m.fleeLater = false; this.flee(K); }
      if (K.m.turnAt === K.r) K.act('The Wind Turns', K2 => { const rs = Math.max(.2, K2.share('rider')); K2.strike(.2 + .4 * rs); const n = K2.hit(.02 + .05 * rs); K2.shake(15); K2.cheer(30); K2.m.turned = (K2.m.turned || 0) + 1; return n; }, n => `the fleeing riders wheel as one: ${F(n)} fall`);
      if (!this.can(K) || K.m.fleeAt === K.r) return;
      if (K.morale < 50 || (K.at(5) && K.r === 1 && !K.m.fled && K.foeN > K.n * 1.1)) this.feint(K, false);
    },
    hit(K, e) { if (K.m.fleeAt === K.r) { const out = K.outgoing(e); for (const t in out) out[t] = 0; } },
    rout(K) { if (K.m.fled || !this.can(K)) return false; if (this.feint(K, true)) { K.m.fleeLater = true; K.cheer(30); return true; } return false; },
    sum: K => K.m.turned ? `The wind turned ${K.m.turned === 2 ? 'twice' : 'once'}` : 'Never needed to flee',
  });

  defSig('dorgon', {
    name: 'Several Have Tried', icon: '🛡', tag: 'Nightguard', tags: ['enemy-moves', 'ambush', 'anti-silence', 'capture'],
    short: 'Every enemy move is someone trying for the khan\'s tent: the watch thickens ({.07} cover each time). After the first try, the Nightguard waits in ambush and cuts down whoever tries next.',
    tiers: {
      1: 'Each enemy move adds a watch; after one, the next enemy move is ambushed: losses and weakness on them.',
      3: 'A smother or capture on his side sets the ambush at once.',
      5: 'While the ambush waits, the first rout is refused.',
      6: 'The one who tried is held at the tent: the ambush captures their strongest move for 2 rounds.',
    },
    try(K, n) { K.m.tries = (K.m.tries || 0) + n; K.guard(.07, 2); K.gauge('Tries', Math.min(1, K.m.tries), 1); if (K.m.tries >= 1 && !K.m.set) { K.m.set = true; K.log('🛡', 'The Watch Doubles', 'the Nightguard waits for the next one'); } },
    move(K, e) {
      if (e.ally !== false) return;
      if (K.m.set) {
        K.m.set = false; K.m.tries = 0;
        K.act('Nightguard Ambush', K2 => { const n = K2.hit(.07); K2.weaken(.12, 2); if (K2.at(6)) K2.capture('Held at the Tent', 2); K2.m.cut = (K2.m.cut || 0) + 1; return n; }, n => `another one tried: ${F(n)} cut down at the tent`);
        return;
      }
      this.try(K, 1);
    },
    smother(K, e) { if (K.at(3) && e.ally) this.try(K, 2); },
    hex(K, e) { if (K.at(3) && e.ally === false && (e.kind === 'silence' || e.kind === 'capture')) this.try(K, 2); },
    rout(K) { if (K.at(5) && K.m.set && K.once('tent')) { K.cheer(25); K.log('🛡', 'Nobody Reaches the Tent', 'the Nightguard holds, and the host holds with it'); return true; } },
    sum: K => `${s1(K.m.cut || 0, 'ambush')} at the tent`,
  });

  defSig('ilkay', {
    name: 'Forty Days', icon: '🐆', tag: 'Tracker', tags: ['marks', 'morale-gap', 'patience'],
    short: 'She marks her prey every round of the hunt. The first round the enemy tires (morale under 70), the leopard gives up: she spends every mark on one killing shot. Waiting longer means more marks.',
    tiers: {
      1: 'One mark each round. When their morale falls under 70, all marks are spent on one shot.',
      3: 'She picks up the trail again once their morale climbs back level with hers, for another shot.',
      5: 'Forty days: by round 8 the leopard gives up anyway.',
      6: 'Twin trail: every round leaves 2 marks, and each shot spends only half, keeping the rest on the trail.',
    },
    start(K) { K.m.armed = true; K.m.days = 0; },
    round(K) {
      K.mark(K.at(6) ? 2 : 1); K.m.days++; K.gauge('Days on the trail', K.m.days);
      if (!K.m.armed) { if (K.at(3) && K.foeMorale >= K.morale) K.m.armed = true; return; }
      if (K.r < 1 || K.marks <= 0) return;
      if (K.foeMorale < 70 || (K.at(5) && K.r >= 7 && !K.m.shots))
        K.act('The Leopard Gives Up', K2 => { const mk = K2.spendMarks(K2.at(6) ? Math.ceil(K2.marks / 2) : 99); const n = K2.hit(Math.min(.3, .025 * mk)); K2.shake(10); K2.m.shots = (K2.m.shots || 0) + 1; K2.m.armed = false; return { n, mk }; },
          x => `${s1(x && x.mk || 0, 'mark')} from the trail spent on one shot: ${F(x && x.n)} fall`);
    },
    sum: K => K.m.shots ? `${s1(K.m.shots, 'killing shot')}` : `${K.m.days || 0} days tracking`,
  });

  defSig('jorgal', {
    name: 'Horde of Exiles', icon: '🐺', tag: 'Turncoats', tags: ['turn', 'desert', 'marks'],
    short: 'After any round the enemy loses {.05}+ of its host, some of their beaten men cross over to ride with the exiles for 3 rounds. Then they desert: neither side gets them back.',
    tiers: {
      1: 'Heavy enemy rounds send a band of theirs over to him for 3 rounds; then they leave the field for good.',
      3: 'Departing exiles show the way in: {2} marks on the enemy.',
      5: 'Outcast prince: below half strength, a band twice as large crosses at once.',
      6: 'Nobody goes home: turncoats on his side, from any ally, desert instead of returning.',
    },
    band(K, f, label) {
      K.act(label, K2 => { const n = K2.turn(f * .7, 3, 'Exiles', { desert: true }); if (K2.at(3) && n > 0) K2.later(3, K3 => K3.mark(2), 'Exiles Leave', 'they know the way in now', '🐾'); K2.m.ex = (K2.m.ex || 0) + n; return n; },
        n => `${F(n)} of theirs cross over to ride with the exiles`);
    },
    losses(K) { if (K.foeLost < .05 || K.r < (K.m.cd || 0)) return; K.m.cd = K.r + 2; this.band(K, .06, 'Exiles Join'); },
    round(K) {
      if (K.at(5) && K.frac < .5 && K.once('outcast')) this.band(K, .12, 'The Outcast\'s Call');
      if (K.at(6)) for (const p of K.B.pools) if (p.home) p.home = false;
    },
    sum: K => `${F(K.m.ex || 0)} exiles rode with him`,
  });

  defSig('altantsetseg', {
    name: 'Golden Grass', icon: '🌾', tag: 'Bloom', tags: ['fallen-both-sides', 'raise', 'guard', 'sacrifice'],
    short: 'The grass drinks what falls, from both armies. Each time a fifth of everyone on the field has fallen, it blooms gold: her host is covered, steadied, and some of her fallen rise.',
    tiers: {
      1: 'Every 20% of both hosts fallen, the grass blooms: cover for 2 rounds, morale, and a few of hers rise.',
      3: 'Roots under the enemy: each bloom leaves them taking more damage.',
      5: 'Her side\'s sacrifices feed the grass double.',
      6: 'Golden steppe: the third bloom raises a field of her fallen.',
    },
    sacrifice(K, e) { if (K.at(5) && e.ally) K.m.sac = (K.m.sac || 0) + (e.n || 0); },
    losses(K) {
      const tot = (K.fallen + K.slain + (K.m.sac || 0)) / Math.max(1, K.B.start + K.B.themStart), lvl = Math.floor(tot / .2);
      K.gauge('Bloom', Math.round((tot % .2) * 100), 20);
      if (lvl <= (K.m.bl || 0)) return; K.m.bl = lvl;
      K.act('Golden Grass', K2 => { K2.guard(.05, 3); K2.cheer(3); let n = K2.raise(.015); if (K2.at(3)) K2.expose(.1, 3); if (K2.at(6) && lvl === 3) n += K2.raise(.2); return n; },
        n => `the field blooms gold over the fallen: ${F(n)} rise`);
    },
    sum: K => `${s1(K.m.bl || 0, 'bloom')}`,
  });

  // ===================== EPIC =====================
  defSig('khulan', {
    name: 'Open Sky', icon: '🦅', tag: 'Withdraw & Stoop', tags: ['withdraw', 'opening', 'anti-archer', 'cleanse'],
    short: 'Her riders climb out of the fight (half of them): two rounds where nothing touches them and they strike nothing. Then they stoop out of the open sky onto the enemy archers.',
    tiers: {
      1: 'Opens with half her riders lifted out of the battle for 2 rounds, then a stoop onto their archers that leaves them open.',
      3: 'Seen from above: the stoop falls on their largest line instead of their archers, and marks them {3}.',
      5: 'From above she watches her side: each ally move while aloft adds to the stoop.',
      6: 'The sky rides with her: the stoop cannot be smothered, and her host\'s hexes fall away.',
    },
    rise(K, rounds) {
      if (K.m.w) return 0; const n = K.withdraw(.5, 99, 'rider'); K.m.w = { n }; K.m.downAt = K.r + rounds; K.m.watch = 0;
      K.gauge('Aloft', n); return n;
    },
    open(K) { if (K.m.w || K.once('opened') === false) return false; return this.rise(K, 2); },
    openName: 'Into the Open Sky', openText: 'her riders climb out of the fight',
    stoop(K) {
      const w = K.m.w; K.m.w = null; K.recall(); K.m.landed = (K.m.landed || 0) + 1; const share = w.n / Math.max(1, K.B.start), watch = K.m.watch || 0;
      K.gauge('Aloft', 0);
      K.act('Stoop of the Sky', K2 => { const tgt = K2.at(3) ? (foeLines(K2)[0] || ['archer'])[0] : 'archer'; const n = K2.hit(.06 + share * .8 + .015 * watch, { line: tgt }); if (K2.at(3)) K2.mark(3); K2.expose(.12, 2); if (K2.at(6)) K2.cleanse(9); return n; },
        n => `the riders fall out of the open sky: ${F(n)} fall`, { unstoppable: K.at(6) });
    },
    round(K) {
      if (K.m.w && K.r >= K.m.downAt) this.stoop(K);
      else if (K.m.rise2 && !K.m.w) { K.m.rise2 = false; K.act('Back Into the Sky', K2 => this.rise(K2, 1), 'her riders climb again'); }
    },
    move(K, e) { if (K.at(5) && K.m.w && e.ally && !(e.sig && e.by === K.id)) K.m.watch++; },
    sum: K => `Stooped ${K.m.landed || 0} time${K.m.landed === 1 ? '' : 's'}`,
  });

  const oktayEngine = (K2, x) => K2.act('Grey Wolf Engine', K3 => { const n = K3.hit(.055 * (x.amp || 1)); if (K3.at(3)) K3.hasten(1); if (K3.at(5)) K3.delayFoe(1); K3.m.landed = (K3.m.landed || 0) + 1; return n; }, n => `the engine arrives howling: ${F(n)} fall`);
  defSig('oktay', {
    name: 'Grey Wolf Pace', icon: '🐺', tag: 'Hastener', tags: ['delay', 'haste', 'engines'],
    short: 'Every 2 rounds an engine rolls out, due in 3. Whenever his side wins a round, every effect waiting on his side, the partner\'s too, comes a round sooner.',
    tiers: {
      1: 'Engines roll out every 2 rounds and land 3 later. Rounds his side wins hasten everything pending on his side.',
      3: 'Each engine that lands hurries the rest: every pending effect comes a round sooner.',
      5: 'Each engine that lands holds the enemy\'s pending effects back a round.',
      6: 'The pack: with 3 effects pending at once, all of them land next round, stronger.',
    },
    round(K) {
      if (K.r >= 1 && (K.r - 1) % 2 === 0) K.act('Engine Rolls Out', K2 => { K2.later(3, oktayEngine, 'Grey Wolf Engine', '', '⚙'); return K2.pending; }, p => `an engine is on the move (${p} pending)`, { quiet: true });
      if (K.at(6) && K.pending >= 3 && K.once('pack')) K.act('The Pack Howls', K2 => { K2.hasten(9); K2.amplify(.5); return K2.pending; }, p => `all ${p} pending effects run for the enemy together`);
      K.gauge('Pending', K.pending);
    },
    losses(K) { if (K.pending > 0 && K.foeLost > K.lost) { K.hasten(1); K.m.h = (K.m.h || 0) + 1; } },
    sum: K => `${s1(K.m.landed || 0, 'engine')} landed, hastened ${K.m.h || 0}×`,
  });

  defSig('yesun', {
    name: 'Hundred Banners', icon: '🏳', tag: 'Banner Lord', tags: ['ally-moves', 'variety', 'refire'],
    short: 'Every different move his side makes raises a new clan banner. The same move twice in a row starts a quarrel, and a banner comes down. Every 2nd banner the clans rally; every 4th, they charge.',
    tiers: {
      1: 'Each new kind of ally move raises a banner; repeats in a row cost one. every 2nd banner the clans rally, every 4th they charge.',
      3: 'Old grudges: when the enemy repeats a move in a row, he raises a banner from their quarrel.',
      5: 'He settles quarrels: a repeat costs nothing and covers his host for a round.',
      6: 'Six banners: every opening move on his side fires again.',
    },
    start(K) { K.m.seen = new Set(); K.m.b = 0; K.m.q = 0; },
    move(K, e) {
      if (e.sig && e.by === K.id) return; const lab = String(e.label || '');
      if (e.ally === false) { if (K.at(3) && lab === K.m.foeLast && !K.m.seen.has('grudge:' + lab)) { K.m.seen.add('grudge:' + lab); K.m.b++; } K.m.foeLast = lab; }
      else if (lab === K.m.last) { if (K.at(5)) K.guard(.1, 1); else if (K.m.b > 0) { K.m.b--; K.m.q++; K.log('🏳', 'A Quarrel', `two clans argue over ${lab}; a banner comes down`); } }
      else if (!K.m.seen.has(lab)) { K.m.seen.add(lab); K.m.b++; }
      if (e.ally) K.m.last = lab;
      K.gauge('Banners', K.m.b, K.at(6) ? 6 : 4);
    },
    round(K) {
      const tier = Math.floor(K.m.b / 2);
      if (tier > (K.m.paid || 0)) { K.m.paid = tier;
        if (tier % 2) K.act('The Banners Gather', K2 => K2.rally(.18, 3), `${s1(K.m.b, 'clan')} ride under his banner`);
        else K.act('The Clans Charge', K2 => { K2.strike(.35); return K2.hit(.06); }, n => `the gathered clans charge together: ${F(n)} fall`); }
      if (K.at(6) && K.m.b >= 6 && K.once('b9')) K.act('Hundred Banners', K2 => K2.refireOpeners(), n => `every opening move fires again (${n})`);
    },
    sum: K => `${s1(K.m.b || 0, 'banner')}, ${s1(K.m.q || 0, 'quarrel')}`,
  });

  defSig('odval', {
    name: 'Undefeated', icon: '🤼', tag: 'Pin', tags: ['duel', 'capture', 'opening', 'boons'],
    short: 'She opens by calling out their champion. If she wins the bout, their strongest move stays pinned under her for as long as her grip holds; if she loses, her host is shaken.',
    tiers: {
      1: 'Opening duel: win, and their strongest move is held captive while her grip lasts (a small chance to slip each round).',
      3: 'Horses were bet on it: winning the bout takes the enemy\'s best boon.',
      5: 'Undefeated: thrown once, she gets up and calls them out again next round.',
      6: 'When the pin ends, she throws them: losses on them for every round pinned.',
    },
    bout(K) {
      if (K.m.pin) return false; const won = K.duel(1.5);
      if (won) {
        const ab = K.capture('Pinned', 99, () => !!K.m.slip, 'the champion slips free'); K.m.pin = true; K.m.held = 0; K.m.wins = (K.m.wins || 0) + 1; K.shake(15);
        if (!ab) K.weaken(.1, 3); if (K.at(3) && K.once('bet')) K.steal();
        K.log('🤼', 'The Throw', ab ? `${ab.name} is pinned under her` : 'their champion is pinned under her'); K.moment('Pins their champion');
        return 'won';
      }
      K.cheer(-6); K.log('🤼', 'Thrown', 'the champion throws her; her host groans'); if (K.at(5) && K.m.again == null) K.m.again = K.r + 1; return 'lost';
    },
    open(K) { if (K.m.opened) return false; K.m.opened = true; return this.bout(K); },
    openName: 'Wrestler\'s Challenge', openText: 'she calls out their champion',
    round(K) {
      if (K.m.again === K.r) { K.m.again = -1; K.act('Back on Her Feet', K2 => this.bout(K2), 'she gets up and calls them out again'); }
      if (K.m.pin && !K.m.slip && K.r > 0) {
        K.m.held++; K.gauge('Pinned', K.m.held); K.shake(2);
        if (K.rand() < .15) { K.m.slip = true; if (K.at(6)) { const h = K.m.held; K.act('Thrown Down', K2 => K2.hit(.02 * h), n => `pinned ${s1(h, 'round')}, then thrown: ${F(n)} fall`); } }
      }
    },
    sum: K => K.m.pin ? `Pinned their champion ${s1(K.m.held || 0, 'round')}` : 'Lost the bout',
  });

  const flipF = (sh, L) => L === 'siege' ? 1 : (1 + .35 * sh(BEATS[L])) / (1 + .35 * sh(BEATER[L]));
  defSig('arigh', {
    name: 'Frozen Rivers', icon: '❄', tag: 'Season', tags: ['transformation', 'counter-triangle', 'composition', 'rest'],
    short: 'In autumn the old rules hold. From round 3 winter freezes the rivers and the steppe turns over: for both sides every troop type is hunted by the one it used to hunt. An army built for winter wins.',
    tiers: {
      1: 'From round 3 counters run backwards for both sides (riders beat pikes, archers riders, pikes archers); their largest line goes through the ice.',
      3: 'Winter quarters: in winter his host\'s morale never falls below 30.',
      5: 'Early frost: winter comes the round after his host first outfights the enemy.',
      6: 'He chooses the season: in any round the reversed counters would hurt his host more than theirs, the rivers thaw.',
    },
    round(K) {
      if (K.formName) { if (K.at(3) && K.morale < 30) K.cheer(30 - K.morale); return; }
      if (!(K.r >= 2 || (K.at(5) && K.m.ahead))) return;
      K.act('Winter Comes', K2 => { K2.form('Winter Khan', 'the rivers freeze'); K2.rest();
        const fl = foeLines(K2); if (fl.length) K2.hit(.08, { line: fl[0][0] }); }, 'the rivers freeze and the steppe turns over; their largest line goes through the ice');
    },
    hit(K, e) {
      if (!K.formName) return; const inc = K.incoming(e), out = K.outgoing(e);
      const my = l => K.share(l), th = l => K.foeShare(l);
      let i0 = 0, i1 = 0, o0 = 0, o1 = 0;
      for (const t in inc) { const f = flipF(th, lineOf(t)); i0 += inc[t] || 0; i1 += (inc[t] || 0) * f; }
      for (const t in out) { const f = flipF(my, lineOf(t)); o0 += out[t] || 0; o1 += (out[t] || 0) * f; }
      if (K.at(6) && i0 > 0 && o0 > 0 && (o1 / o0) < (i1 / i0)) { if (!K.m.thawLog) { K.m.thawLog = true; K.log('❄', 'The Rivers Thaw', 'winter would favour them; he lets it pass'); } return; }
      for (const t in inc) inc[t] = (inc[t] || 0) * flipF(th, lineOf(t));
      for (const t in out) out[t] = (out[t] || 0) * flipF(my, lineOf(t));
      K.m.w = (K.m.w || 0) + 1; K.gauge('Winter', K.m.w);
    },
    losses(K) { if (K.foeLost > K.lost) K.m.ahead = true; },
    sum: K => K.formName ? `${s1(K.m.w || 0, 'round')} of frozen rivers` : 'Winter never came',
  });

  defSig('sechen', {
    name: 'Regent\'s Seal', icon: '🔏', tag: 'Continuance', tags: ['boons', 'hexes', 'duration', 'ally-boons', 'morale'],
    short: 'While the khans argue, the regent keeps every order running: each boon on her side and each hex on the enemy that runs out is sealed for 2 more rounds, and an enemy boon that ends is sealed against them.',
    tiers: {
      1: 'She opens with an order of her own. Expiring boons on her side and hexes on the enemy are renewed for 2 rounds; enemy attack boons return as weakness.',
      3: 'The council sits: every order sealed steadies her host.',
      5: 'Taxes in the khans\' name: every order sealed takes a toll of the enemy host.',
      6: 'The Regency: below half strength, every boon given this battle is given again at a third, at once.',
    },
    open(K) { if (K.m.spoke) return false; K.m.spoke = true; K.rally(.12, 3); return true; },
    openName: 'The Regent Speaks', openText: 'she gives the first order of the day',
    round(K) {
      if (K.r < 1) return; const dur = 2;
      for (const b of K.B.buf) if (!b.hex && !b.cont && !b.seen && b.from < K.r) { b.seen = 1; if (b.k === 'atk') K.m.atk = (K.m.atk || 0) + b.v; else if (b.k === 'guard') K.m.grd = (K.m.grd || 0) + b.v; }
      const mine = K.B.buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && b.until === K.r && !b.cont);
      const theirs = K.O.buf.filter(b => b.hex && (b.k === 'weak' || b.k === 'expose') && b.until === K.r && !b.cont);
      const debts = K.O.buf.filter(b => !b.hex && b.k === 'atk' && b.until === K.r && !b.sealed);
      if (mine.length + theirs.length + debts.length) K.act('Regent\'s Seal', K2 => {
        for (const b of mine) { (b.k === 'atk' ? K2.rally : K2.guard)(b.v, dur); const nb = K2.B.buf[K2.B.buf.length - 1]; if (nb) nb.cont = 1; }
        for (const b of theirs) { (b.k === 'weak' ? K2.weaken : K2.expose)(b.v, dur); const nb = K2.O.buf[K2.O.buf.length - 1]; if (nb) nb.cont = 1; }
        for (const b of debts) { b.sealed = 1; K2.weaken(b.v * .8, 2); }
        const c = mine.length + theirs.length + debts.length; K2.m.carried = (K2.m.carried || 0) + c;
        if (K2.at(3)) K2.cheer(3 * c); if (K2.at(5)) K2.hit(.008 * c);
        return c;
      }, c => `${s1(c, 'order')} sealed again in the khans' name`, { quiet: true });
      if (K.at(6) && K.frac < .5 && K.once('regency')) K.act('The Regency', K2 => { K2.rally(Math.min(.4, (K2.m.atk || 0) / 3), 2); K2.guard(Math.min(.3, (K2.m.grd || 0) / 3), 2); }, 'every order of the day is given again');
    },
    sum: K => `${s1(K.m.carried || 0, 'order')} sealed again`,
  });

  defSig('tumen', {
    name: 'Scent-Carrier', icon: '🐕', tag: 'Strike Counter', tags: ['strikes', 'marks', 'line-hunt'],
    short: 'Strikes by his side and bloody rounds for them lay scent on their most-hurt line. At 3 scent the fourth hound runs it down; when the line is finished, the scent carries to their freshest line, doubled.',
    tiers: {
      1: 'Ally strikes, bursts and heavy enemy rounds lay scent; every 3, a run-down. A finished line\'s scent jumps, doubled, to their freshest line.',
      3: 'The fast one: each run-down marks the enemy once per scent spent.',
      5: 'Hounds in relay: a run-down that finishes a line runs on at once into the next.',
      6: 'The pack of four: his partner\'s strikes lay double scent.',
    },
    start(K) { K.m.sc = 0; K.m.line = null; K.m.prev = {}; },
    pickWorst(K) { let w = null, wl = -1; for (const [l, n] of foeLines(K)) { const t0 = lineN(K.O.t0, l) || 1, f = 1 - n / t0; if (f > wl) { wl = f; w = l; } } return w; },
    scent(K, n) { K.m.sc += n; if (!K.m.line || lineN(K.theirs, K.m.line) <= 0) K.m.line = this.pickWorst(K); K.gauge('Scent', K.m.sc); },
    strike(K, e) { if (e.ally && e.by !== K.id) this.scent(K, K.at(6) && K.partner && e.by === K.partner.id ? 2 : 1); },
    move(K, e) { if (e.ally && !e.sig && e.fx === 'burst') this.scent(K, 1); },
    losses(K) { if (K.foeLost >= .04) this.scent(K, 1); },
    round(K) { if (K.m.sc >= 3 && K.m.line) this.run(K, 0); },
    run(K, depth) {
      const line = K.m.line, sc = K.m.sc; K.m.sc = 0;
      K.act('The Hound Runs', K2 => { const n = K2.hit(.018 * sc, { line }); if (K2.at(3)) K2.mark(sc); K2.m.down = (K2.m.down || 0) + n; return n; }, n => `the fourth hound runs down their ${LNAME[line]}: ${F(n)} fall`);
      const left = lineN(K.theirs, line), t0 = lineN(K.O.t0, line) || 1;
      if (left < t0 * .15 && foeLines(K).length > 1) {
        const fresh = foeLines(K).filter(x => x[0] !== line).map(([l, n]) => [l, n / (lineN(K.O.t0, l) || 1)]).sort((a, b) => b[1] - a[1])[0][0];
        K.m.line = fresh; K.m.sc = sc * 2; K.log('🐕', 'The Scent Carries', `the hound carries the scent onto their ${LNAME[fresh]}, doubled`);
        if (K.at(5) && depth < 1) this.run(K, depth + 1);
      }
    },
    sum: K => `Ran down ${F(K.m.down || 0)}`,
  });

  defSig('sorkhan', {
    name: 'Thirty Surrendered', icon: '🏰', tag: 'Line Surrender', tags: ['morale', 'surrender', 'city', 'raise-siege'],
    short: 'His engines are always on display. Any enemy line worn below 30% may lay down its arms, likelier the lower their morale; the men who yield are put to work rebuilding his wrecked engines.',
    tiers: {
      1: 'Each round, a line under 30% of its start may surrender (chance grows as their morale falls); its men rebuild his lost engines.',
      3: 'A city\'s line that yields opens a gate: the city lies open for 3 rounds.',
      5: 'Engines rebuilt by the yielded are shown off at once: each one shakes the enemy.',
      6: 'The thirty-first city: once two lines have yielded, a host down to a single line surrenders whole.',
    },
    round(K) {
      if (K.r < 1) return; const fl = foeLines(K);
      for (const [l, n] of fl) {
        const t0 = lineN(K.O.t0, l) || 1; if (n >= t0 * .3) continue;
        const ch = Math.min(.8, .25 + (70 - K.foeMorale) / 100 + .5 * K.share('siege')); if (K.rand() > ch) continue;
        K.act('They Lay Down Arms', K2 => {
          const k = K2.hit(Math.min(.35, n / Math.max(1, K2.foeN)), { line: l, raw: true }); let built = 0;
          for (const t of TT) { if (lineOf(t) !== 'siege') continue; const gone = Math.max(0, (K2.B.t0[t] || 0) - (K2.mine[t] || 0)); const x = Math.min(gone, k * .5 - built); if (x > 0) { K2.mine[t] += x; built += x; } }
          if (K2.foeS.isCity && K2.at(3)) K2.expose(.15, 3); if (K2.at(5) && built > 0) K2.shake(4 + built / Math.max(1, K2.foeN) * 100);
          K2.m.yielded = (K2.m.yielded || 0) + 1; K2.m.built = (K2.m.built || 0) + built; return { k, built };
        }, x => `their ${LNAME[l]} surrender at the sight of the engines (${F(x && x.k)})${x && x.built ? `; ${F(x.built)} engines rebuilt by their hands` : ''}`);
        break;
      }
      if (K.at(6) && (K.m.yielded || 0) >= 2 && foeLines(K).length === 1 && K.once('whole')) K.act('The Thirty-First City', K2 => K2.win(), 'the last of them throws down its arms');
      K.gauge('Lines yielded', K.m.yielded || 0, 4);
    },
    sum: K => K.m.yielded ? `${s1(K.m.yielded, 'line')} yielded, ${F(K.m.built || 0)} engines rebuilt` : 'No line yielded',
  });

  // steppefire: n burns, one a round from next round
  const temBurn = (K, n) => { for (let i = 1; i <= n; i++) K.later(i, K2 => K2.act('Steppefire', K3 => K3.hit(.015), x => `the grass burns behind them: ${F(x || 0)} fall`, { icon: '🔥' }), 'Steppefire', 'the grass burns', '🔥'); };
  defSig('temurek', {
    name: 'The Closing Ring', icon: '⭕', tag: 'Encirclement', tags: ['lines', 'encircle', 'marks', 'summon'],
    short: 'Each round the horns of his host reach further around the enemy, one step for every troop line he fields. At 10 steps the ring closes: every round inside it, they fall and shake.',
    tiers: {
      1: 'The ring grows by his number of troop lines each round; at 10 it closes. Inside: losses and morale every round, and they lie open.',
      3: 'Steppefire: the closing ring sets the grass alight behind them, three times.',
      5: 'Marks on the enemy show the riders the way: they close the ring faster and tighten it harder.',
      6: 'Ten thousand: fielding all four lines, the ring closes at once and the clans ride in.',
    },
    start(K) { K.m.ring = 0; },
    round(K) {
      if (!K.m.closed) {
        let step = K.lines(); if (K.at(5)) step += 2 * K.spendMarks(2); if (K.at(6) && K.r === 0 && K.lines() >= 4) step = 99;
        K.m.ring += step; K.gauge('Ring', Math.min(10, K.m.ring), 10); if (K.m.ring < 10) return;
        K.act('The Ring Closes', K2 => {
          K2.m.closed = true; K2.form('Khan of the Ring', 'the horns of the host meet behind them'); K2.expose(.12, 3);
          if (K2.at(3)) temBurn(K2, 3); if (K2.at(6) && K2.r === 0) K2.summon(.06, 4, 'Ten thousand riders', { line: 'rider' }); return K2.lines();
        }, n => `${s1(n, 'line')} of riders meet behind them`);
      }
      K.act('The Ring Tightens', K2 => { const n = K2.hit(.022 + (K2.at(5) ? .01 * K2.spendMarks(1) : 0)); K2.shake(4); K2.m.inside = (K2.m.inside || 0) + 1; return n; }, n => `nowhere to run: ${F(n)} fall`, { quiet: true });
    },
    sum: K => K.m.closed ? `Held them in the ring ${s1(K.m.inside || 0, 'round')}` : `The ring reached ${K.m.ring || 0}/10`,
  });

  function tenSpeak(K, ab, m) { K.copyAbility({ ...ab, pw: (ab.pw || 1) * m * K.pw, by: K.by, name: ab.name + ' (spoken back)', again: 0, ult: false, morale: 0, trig: {} }); }
  defSig('tengri', {
    name: 'The Sky Translates', icon: '🌩', tag: 'Ability Theft', tags: ['copy-enemy', 'enemy-moves', 'silence'],
    short: 'He hears every enemy move once and learns it. The next round he speaks it back: their own move fires for his side, in his voice.',
    tiers: {
      1: 'Each enemy move he hears for the first time fires for his side next round, at reduced strength.',
      3: 'The sky answers: every third move he speaks back also smothers their next move.',
      5: 'Eternal Sky: a learned move is spoken back every time they use it.',
      6: 'Once, below half strength, he speaks every move he has ever learned, all at once, twice as loud.',
    },
    move(K, e) {
      if (e.ally !== false || e.sig) return; const lab = String(e.label || ''); const ab = (K.foeS.abil || []).find(a => a.name === lab); if (!ab) return;
      K.m.learn = K.m.learn || new Map(); const known = K.m.learn.has(ab.name); if (!known) K.m.learn.set(ab.name, ab);
      if (!known || K.at(5)) (K.m.q = K.m.q || []).push(ab);
    },
    round(K) {
      if (K.m.q && K.m.q.length) {
        const list = K.m.q.splice(0, 2);
        K.act('The Sky Translates', K2 => {
          for (const ab of list) tenSpeak(K2, ab, 1); K2.m.tr = (K2.m.tr || 0) + list.length;
          if (K2.at(3) && Math.floor(K2.m.tr / 3) > (K2.m.sil || 0)) { K2.m.sil = Math.floor(K2.m.tr / 3); K2.silence(1); }
          return list.map(a => a.name).join(', ');
        }, s => `speaks their own words back at them: ${s}`);
      }
      if (K.at(6) && K.frac < .5 && K.m.learn && K.m.learn.size && K.once('sky')) K.act('When the Sky Speaks', K2 => { for (const ab of K2.m.learn.values()) tenSpeak(K2, ab, 2); return K2.m.learn.size; }, n => `every word he has learned is spoken at once (${n})`);
    },
    sum: K => `Spoke back ${s1(K.m.tr || 0, 'move')}`,
  });

  function ulaDeliver(K2) {
    K2.act('The Road Delivers', K3 => {
      let n = 0; for (const ab of [...(K3.m.abs || new Map()).values()].slice(0, 6)) { K3.copyAbility({ ...ab, pw: (ab.pw || 1) * 2, again: 0, ult: false }); n++; }
      for (const a of [...(K3.m.acts || new Map()).values()].slice(0, 3)) if (K3.copy(a, 1)) n++;
      if (K3.at(5)) K3.delayFoe(3); K3.m.arrived = (K3.m.arrived || 0) + 1;
      if (K3.at(6) && K3.m.arrived === 1) K3.m.msg = K3.later(6, ulaDeliver, 'The Second Message', 'another rider reaches the last post', '📜');
      return n;
    }, n => `every order of the battle arrives again (${n})`);
  }
  defSig('ulagchi', {
    name: 'The Khan\'s Road', icon: '🛤', tag: 'Relay Road', tags: ['opening', 'replay', 'delay', 'copy'],
    short: 'A rider sets out on the relay road as the battle opens, four posts out. Each round his host holds its own, he passes a post. At the last, every move his side has made arrives again, louder.',
    tiers: {
      1: 'A message due in 4 rounds; each round he loses no more than the enemy, it comes a round sooner. It replays every move his side has made.',
      3: 'Each post passed cheers the host.',
      5: 'The road runs both ways: the arrival sends the enemy\'s pending effects 3 rounds back.',
      6: 'A thousand roads: the arrival sends a second message, 4 posts out.',
    },
    open(K) { if (K.m.msg) return false; K.m.msg = K.later(4, ulaDeliver, 'The Message Arrives', 'the relay road delivers', '📜'); return true; },
    openName: 'The Khan\'s Road', openText: 'a rider leaves the first post of the relay road',
    move(K, e) {
      if (!e.ally || e.echo) return;
      if (e.sig) { if (e.by === K.id) return; const a = K.B.lastAct; if (a && a.K !== K) (K.m.acts = K.m.acts || new Map()).set(a.label, a); }
      else { const ab = K.B.lastAb; if (ab && ab.name && !/spoken back/.test(ab.name)) (K.m.abs = K.m.abs || new Map()).set(ab.name, ab); }
    },
    losses(K) {
      const x = K.m.msg; if (!x || !K.B.later.includes(x)) return;
      if (K.lost <= K.foeLost && x.at > K.r + 1) { x.at--; K.m.posts = (K.m.posts || 0) + 1; if (K.at(3)) K.cheer(3); }
      K.gauge('Posts to go', Math.max(0, x.at - K.r - 1), 4);
    },
    sum: K => K.m.arrived ? `The road delivered ${K.m.arrived === 2 ? 'twice' : 'once'}` : `The rider passed ${s1(K.m.posts || 0, 'post')}`,
  });

  defSig('asena', {
    name: 'The Wolf Mother', icon: '🐺', tag: 'Growing Clans', tags: ['summon', 'growing', 'temp-payoff', 'raise', 'marks'],
    short: 'A grey wolf clan answers her at the start, and a bigger one every 2 rounds. Below half strength every clan howls: a strike that grows with all temporary troops on her side, and her fallen rise.',
    tiers: {
      1: 'Clans arrive every 2 rounds (each bigger, 6 rounds each). Below half: the Howl, scaled by all temporary troops on her side.',
      3: 'Each clan that arrives marks the enemy.',
      5: 'The Howl comes again below a quarter.',
      6: 'Mother of all clans: from the Howl on, a clan arrives every round.',
    },
    clan(K, f) { const n = K.summon(f, 6, 'Grey wolf clan'); K.m.clans = (K.m.clans || 0) + 1; if (K.at(3)) K.mark(1); K.gauge('Clans', K.m.clans); return n; },
    open(K) { if (K.m.clans) return false; return this.clan(K, .08); },
    openName: 'The Wolf Mother\'s Call', openText: 'the first grey wolf clan answers her',
    round(K) {
      if (K.r >= 2 && (K.r % 2 === 0 || K.m.reborn)) K.act('A Clan Comes of Age', K2 => this.clan(K2, .03 + .012 * Math.min(6, K2.m.clans || 0)), n => `${F(n)} wolves join, more than the last clan`, { quiet: true });
      const h1 = K.frac < .5 && !K.m.h1, h2 = K.at(5) && K.m.h1 && K.frac < .25 && !K.m.h2;
      if (h1 || h2) {
        if (h1) K.m.h1 = true; else K.m.h2 = true;
        K.act('Every Clan Howls', K2 => { const ts = K2.temp / Math.max(1, K2.n); K2.strike(.12 + ts * 1.2); const n = K2.raise(.06); if (K2.at(6)) K2.m.reborn = true; return n; },
          n => `every clan answers its mother; ${F(n)} of hers rise`);
      }
    },
    sum: K => `${s1(K.m.clans || 0, 'clan')} answered${K.m.h1 ? ', and howled' : ''}`,
  });
})();
