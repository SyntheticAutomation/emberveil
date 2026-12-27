/* Ironhollow Holds signatures (see sigcore.js for the vocabulary) */
(() => {
// ---- small helpers (private to this file) ----
const live = (b, r) => b.from <= r && b.until > r;
const boonsOf = (buf, r) => buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && live(b, r));
const guardOf = (buf, r) => buf.reduce((s, b) => s + (!b.hex && b.k === 'guard' && live(b, r) ? b.v : 0), 0);
const scaleKills = (o, f) => { for (const t in o) o[t] *= f; };
const bigLine = K => LINES.slice().sort((x, y) => K.foeShare(y) - K.foeShare(x))[0];
const myBigLine = K => LINES.slice().sort((x, y) => K.share(y) - K.share(x))[0];
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const foeAct = e => e.ally === false && !e.echo;
const allyAct = (K, e) => e.ally && !(e.sig && e.by === K.id);

/* ===================== COMMONS ===================== */

// Thráinn — quarried half a mountain and wants the other half
defSig('thrainn', {
  name: 'The Other Half', icon: '⛏', tag: 'Banked blow', tags: ['delay', 'growing', 'moves'],
  short: 'Thráinn\'s round-2 hammer strike lands at half strength. The remaining half grows into a delayed strike that lands 5 rounds later or when the enemy falls below half strength.',
  tiers: {
    1: 'In round 2, strike at half strength. The other half grows each round and lands 5 rounds later, or when the enemy falls below half strength.',
    3: 'Each enemy move strengthens the pending stone.',
    5: 'The stone captures the enemy\'s strongest move for 2 rounds.',
    6: 'After the first stone lands, prepare a second.',
  },
  start(K) { K.m.stones = 0; },
  round(K) {
    const s = K.m.stone;
    if (s && !s.done) { s.amp += .12; if (K.foeFrac < .5 && s.at > K.r) s.at = K.r; K.gauge('Stone weight', s.amp * 100); }
    if (K.r === 1) K.act('Stonebreaker Blow', K2 => { K2.strike(.4); K2.m.stone = quarry(K2); }, 'half the blow lands; the other half is quarried for later');
  },
  move(K, e) { if (K.at(3) && foeAct(e) && K.m.stone && !K.m.stone.done) K.m.stone.amp += .2; },
  sum: K => `${pl(K.m.stones, 'stone')} landed`,
});
function quarry(K) {
  return K.later(5, (K2, x) => {
    x.done = true; K2.m.stones++;
    K2.act('The Other Half', K3 => {
      const n = K3.hit(.06 * x.amp); const cap = K3.at(5) ? K3.capture('Gate-stone', 2) : null;
      if (K3.at(6) && K3.m.stones === 1) K3.m.stone = quarry(K3);
      return { n, cap };
    }, o => `the quarried half lands at ${Math.round(x.amp * 100)}% weight: ${fmt(o.n)} crushed${o.cap ? `; ${o.cap.name} is pinned` : ''}`);
  }, 'Quarried stone', 'the stone is ready', '⛏');
}

// Ailsa — knows every sheep path by name
defSig('ailsa', {
  name: 'Every Path by Name', icon: '🐑', tag: 'Path-marker', tags: ['marks', 'opening', 'passive-foes'],
  short: 'Ailsa opens with 2 marks and adds another each round without an enemy move. At five unspent marks, she spends them on a strike against their largest line.',
  tiers: {
    1: 'Open with 2 marks and add 1 each round without an enemy move. At 5 unspent marks, spend them all on their largest line.',
    3: 'Once per round, replace one mark spent by another ally.',
    5: 'The strike exposes the entire enemy host for 2 rounds.',
    6: 'Each enemy move also places a mark.',
  },
  openName: 'Every Path by Name', openText: 'Mark two paths through the glen.',
  open(K) { K.mark(2); K.m.mk = K.marks; },
  move(K, e) { if (K.at(6) && foeAct(e) && K.m.m6 !== K.r) { K.m.m6 = K.r; K.mark(1); } },
  round(K) {
    if (K.at(3) && K.m.mk != null && K.marks < K.m.mk && K.m.own !== K.r - 1) K.act('Sheepdog', K2 => K2.mark(1), 'the dog brings a stray back onto the path', { quiet: true });
    if (K.r >= 1 && K.m.fm === K.foeMoves) K.act('Caught on the Path', K2 => K2.mark(1), n => `the enemy idles on a named path (${n} marks)`, { quiet: true });
    K.m.fm = K.foeMoves;
    if (K.marks >= 5) K.act('The Glen Springs', K2 => { K2.m.own = K2.r; const ln = bigLine(K2), m = K2.spendMarks(); const n = K2.hit(.02 * m, { line: ln }); if (K2.at(5)) K2.expose(.15, 2); return { n, m, ln }; }, o => `${o.m} marks spent: ${fmt(o.n)} of their ${o.ln}s cut off${K.at(5) ? ', the rest scattered and exposed' : ''}`);
    K.m.mk = K.marks;
  },
  sum: K => `${K.stats.marks} marks laid`,
});

// Gunnar — the peat that keeps the Holds warm through the long dark
defSig('gunnar', {
  name: 'Turves for the Long Dark', icon: '🔥', tag: 'Early night', tags: ['duration', 'morale', 'fatigue', 'night'],
  short: 'Gunnar\'s host ignores fatigue. He gathers turf each round and burns it for morale when morale or strength falls. Each turf burned brings night a round sooner.',
  tiers: {
    1: 'Ignores fatigue. Gain 1 turf a round; below 45 morale or half strength, burn it all for morale. Night falls at round 10, a round sooner per turf.',
    2: 'At night, each enemy move may be smothered, and the enemy is weakened more every round.',
    3: 'Each burned turf raises fallen troops.',
    5: 'His host is untouchable on the first round of night.',
    6: 'During night, allied morale stays at 30 or higher.',
  },
  start(K) { K.rest(); K.m.t = 0; K.m.burnt = 0; K.m.lost = 0; },
  move(K, e) { if (foeAct(e) && K.m.dark && K.at(2) && K.rand() < .5 && !(K.m.ls === K.r)) { K.m.ls = K.r; K.m.lost++; K.silence(1); } },
  round(K) {
    K.m.t = Math.min(12, K.m.t + 1);
    if (K.m.t >= 2 && (K.morale < 45 || K.frac < .5) && !(K.m.last >= K.r - 1)) {
      K.m.last = K.r;
      K.act('Peat Fires', K2 => { const t = K2.m.t; K2.m.t = 0; K2.m.burnt += t; K2.cheer(K2.p(4) * t); const n = K2.at(3) ? K2.raise(.012 * t) : 0; return { t, n }; }, o => `${o.t} ${o.t === 1 ? 'turf' : 'turves'} burned: morale returns${o.n ? `, ${fmt(o.n)} warmed back to their feet` : ''}; the smoke darkens the sky`);
    }
    const night = Math.max(3, 9 - K.m.burnt);
    if (K.r >= night) {
      if (!K.m.dark) K.act('The Long Dark', K2 => { K2.m.dark = K2.r; if (K2.at(5)) K2.untouchable(); }, `night falls early (round ${night + 1}); only the Holds can see${K.at(5) ? ', and the smoke hides them' : ''}`);
      if (K.at(2)) K.weaken(Math.min(.2, .03 * (K.r - night + 1)), 1);
      if (K.at(6) && K.morale < 30) K.cheer(30 - K.morale);
    }
    K.gauge('Turves', K.m.t, 12);
  },
  sum: K => K.m.dark != null ? `Night fell at round ${K.m.dark + 1}${K.m.lost ? `; ${pl(K.m.lost, 'enemy move')} lost in the dark` : ''}` : `${K.m.burnt} turves burned`,
});

// Solveig — walls collapse when she frowns at them
defSig('solveig', {
  name: 'Undermined', icon: '🕳', tag: 'Guard-breaker', tags: ['anti-guard', 'city', 'tunnels'],
  short: 'From round 3, enemy guards increase the damage they take instead of reducing it. Galleries collapse beneath the enemy, including city walls.',
  tiers: {
    1: 'From round 3 enemy guards work against them: the more they guard, the more they take. Galleries collapse at rounds 3 and 6.',
    3: 'Each enemy guard triggers an immediate gallery collapse.',
    5: 'Once, a sufficiently strong enemy guard triggers a heavy strike and exposes their entire host.',
    6: 'Each allied guard also strikes the enemy.',
  },
  round(K) {
    if (K.r === 2 || K.r === 5) K.act(K.foeS.isCity && K.r === 2 ? 'The Galleries Reach the Walls' : 'The Galleries Collapse', K2 => { const n = K2.hit(.04); if (K2.foeS.isCity && K2.r === 2) K2.expose(.15, 3); return n; }, n => `the ground gives way: ${fmt(n)} fall into the tunnels${K.foeS.isCity ? '; the walls sag' : ''}`);
    const g = guardOf(K.O.buf, K.r);
    if (K.at(5) && K.r >= 2 && g >= .2 && K.once('frown')) K.act('The Frown', K2 => { K2.expose(.25, 2); return K2.hit(.03); }, n => `she frowns at their wall, and it comes down on ${fmt(n)}`);
    if (K.at(6) && K.r >= 2) { const mine = guardOf(K.B.buf, K.r); if (mine > .05) K.strike(mine * .6); }
  },
  hit(K, e) {
    if (K.r < 2) return; const g = guardOf(K.O.buf, K.r) + (K.foeS.isCity ? .12 : 0); if (g <= 0) return;
    scaleKills(K.outgoing(e), 1 + Math.min(.9, 2 * g * K.pw)); K.m.bit = (K.m.bit || 0) + 1;
  },
  move(K, e) { if (K.at(3) && foeAct(e) && !e.sig && e.fx === 'guard') K.act('Props Alight', K2 => K2.hit(.03), n => `the gallery under their guard collapses: ${fmt(n)} fall`); },
  sum: K => K.m.bit ? `Turned their guards against them in ${pl(K.m.bit, 'round')}` : 'Found no wall to undermine',
});

// Kolbeinn — carries messages over the passes when no horse can
defSig('kolbeinn', {
  name: 'Word Brings the Snow', icon: '✉', tag: 'Avalanche timing', tags: ['delay', 'timing', 'capture', 'moves'],
  short: 'Every 3rd round, Kolbeinn sends a runner whose strike lands 2 rounds later. Enemy moves used when any allied delayed effect lands are buried and held captive.',
  tiers: {
    1: 'Send a runner every 3rd round, striking in 2 rounds. Enemy moves used when an allied delay lands inflict enemy losses and are held for 2 rounds.',
    3: 'Burying a move also exposes the enemy for 2 rounds.',
    5: 'Time runners to arrive when the enemy\'s next timed move is due.',
    6: 'Each burial delays all pending enemy effects.',
  },
  start(K) { K.m.bur = 0; K.m.due = {}; },
  round(K) {
    K.m.land = !!K.m.due[K.r]; K.m.due = {};
    if (K.r % 3 === 1) runnerSend(K, 2, 'the runner sets out over the pass');
    if (K.at(5) && !K.m.timed) { const nx = K.foeNext(); if (nx && nx.at - K.r >= 1 && nx.at - K.r <= 3) { K.m.timed = true; runnerSend(K, nx.at - K.r, `he runs to arrive with ${nx.ab.name}`); } }
    for (const x of K.B.later) K.m.due[x.at] = true;
  },
  move(K, e) {
    if (!foeAct(e) || e.sig || !K.m.land || K.m.bd === K.r) return; K.m.bd = K.r;
    K.act('Avalanche!', K2 => { K2.m.bur++; const n = K2.hit(.04); K2.capture('Buried', 2, null, null, list => list.find(a => a.name === e.label) || null); if (K2.at(3)) K2.expose(.15, 2); if (K2.at(6)) K2.delayFoe(2); return n; }, n => `${e.label} is made just as the word arrives; his shout brings the snow down on it: ${fmt(n)} buried`);
  },
  sum: K => K.m.bur ? `Buried ${pl(K.m.bur, 'enemy move')}` : 'The snow never came',
});
function runnerSend(K, rounds, why) {
  K.act('Over the Pass', K2 => { K2.later(rounds, K3 => { K3.strike(.25); K3.log('✉', 'The Word Arrives', 'the host surges as the message is read'); }, 'The word', '', '✉'); }, why, { quiet: true });
}

// Morag — drystone walls without mortar that stand two hundred years
defSig('morag', {
  name: 'Every Stone Falls Somewhere', icon: '🧱', tag: 'Wearing wall', tags: ['opening', 'guard', 'counter'],
  short: 'Morag begins with a five-stone dyke. Each stone reduces allied losses. Heavy rounds dislodge stones, striking the enemy with each one lost.',
  tiers: {
    1: 'Begin with a 5-stone dyke that reduces losses per stone. Every {.04}+ lost in a round dislodges one stone and strikes the enemy.',
    3: 'A quiet round (under 3% lost) restores one stone.',
    5: 'If the dyke survives to round 8, it retains at least 2 stones.',
    6: 'Each allied guard restores a stone, up to 7.',
  },
  openName: 'Drystone Dyke', openText: 'Raise a dyke of five stones.',
  open(K) { K.m.st = 5; K.m.fell = 0; K.gauge('Stones', 5, 5); },
  hit(K, e) { if (K.m.st > 0) scaleKills(K.incoming(e), Math.max(.4, 1 - .045 * K.m.st * K.pw)); },
  losses(K) {
    if (K.m.st == null) return; const floor = K.m.old ? 2 : 0;
    const n = Math.min(K.m.st - floor, Math.floor(K.lost / .04));
    if (n > 0) K.act('Stones Fall', K2 => { K2.m.st -= n; K2.m.fell += n; return K2.hit(.009 * n); }, k => `${pl(n, 'stone')} tumble${n === 1 ? 's' : ''} onto the attackers: ${fmt(k)} crushed`, { quiet: true });
    else if (K.at(3) && K.lost < .03 && K.m.st < (K.at(6) ? 7 : 5)) K.m.st++;
    if (K.at(5) && K.r >= 7 && K.m.st > 0 && K.once('old')) { K.m.old = true; K.form('Two-Hundred-Year Dyke', 'the dyke has settled; it will not come down'); }
    K.gauge('Stones', K.m.st, K.at(6) ? 7 : 5);
  },
  move(K, e) { if (K.at(6) && e.ally && !e.sig && e.fx === 'guard' && K.m.st != null && K.m.st < 7) K.m.st++; },
  sum: K => `${pl(K.m.fell || 0, 'stone')} fell on the enemy`,
});

// Hamish — has stalked deer since he was a boy; marauders are bigger and slower
defSig('hamish', {
  name: 'Stag at Bay', icon: '🦌', tag: 'Hunted line', tags: ['denial', 'execution', 'marks'],
  short: 'Hamish hunts the enemy\'s largest line and strikes down troops sent to reinforce it. Once the hunted line falls below half strength, he destroys most of its survivors.',
  tiers: {
    1: 'Hunt their largest line; troops added to it are struck on arrival. Below half strength, most of its remaining troops are destroyed.',
    3: 'Spend enemy marks to increase the strength threshold at which the hunted line falls.',
    5: 'Destroying the hunted line shakes the enemy. Hunt the line that counters his largest line next.',
    6: 'Each fallen quarry raises allied fallen.',
  },
  start(K) { K.m.st = 0; },
  round(K) {
    if (!K.m.ln) { const C = { spear: 'rider', archer: 'spear', rider: 'archer', siege: 'rider' }; const want = K.at(5) && K.m.st ? C[myBigLine(K)] : null;
      K.m.ln = want && lineN(K.theirs, want) > 0 ? want : bigLine(K); K.m.l0 = Math.max(1, lineN(K.theirs, K.m.ln)); K.m.cnt = K.m.l0; K.m.bar = .5;
      K.act('The Stalk', () => K.m.ln, ln => `he picks out their ${ln}s and follows`, { quiet: true }); return; }
    const now = lineN(K.theirs, K.m.ln);
    if (now > K.m.cnt + 1) { const add = now - K.m.cnt; K.act('Nothing Rejoins', K2 => K2.hit(add / Math.max(1, K2.foeN), { raw: true, line: K2.m.ln }), n => `${fmt(n)} trying to rejoin their ${K.m.ln}s are shot`, { quiet: true }); }
    if (K.at(3) && K.marks > 0) { const m = K.spendMarks(3); K.m.bar = Math.min(.65, K.m.bar + .03 * m); }
    if (lineN(K.theirs, K.m.ln) < K.m.l0 * K.m.bar) K.act('The Stag Falls', K2 => {
      const left = lineN(K2.theirs, K2.m.ln), n = K2.hit(.7 * left / Math.max(1, K2.foeN), { raw: true, line: K2.m.ln }); K2.m.st++;
      if (K2.at(5)) K2.shake(10); const back = K2.at(6) ? K2.raise(.04) : 0; const was = K2.m.ln; K2.m.ln = null; return { n, was, back };
    }, o => `their ${o.was}s are brought down: ${fmt(o.n)} more fall as it breaks${o.back ? `; ${fmt(o.back)} of his own fed and back up` : ''}`);
    K.m.cnt = lineN(K.theirs, K.m.ln || bigLine(K));
  },
  losses(K) { if (K.m.ln) K.m.cnt = lineN(K.theirs, K.m.ln); },
  sum: K => K.m.st ? `Brought down ${pl(K.m.st, 'stag')}` : K.m.ln ? `Still stalking their ${K.m.ln}s` : 'Found no stag',
});

/* ===================== UNCOMMONS ===================== */

// Hallveig — her forge has never gone cold in thirty winters
defSig('hallveig', {
  name: 'Thirty Winters\' Temper', icon: '⚒', tag: 'Line tempering', tags: ['heat', 'moves', 'anti-guard', 'lines'],
  short: 'Rounds and allied moves build forge heat. Every 4 heat permanently tempers an allied line, reducing its losses and allowing its attacks to bypass enemy guards.',
  tiers: {
    1: 'Heat +1 a round and per allied move. Every 4 heat tempers her largest untempered line: it takes fewer losses, and its blows ignore enemy guards.',
    3: 'At 4+ heat, spend 2 each round to remove one allied hex.',
    5: 'When a tempered line falls below half strength, temper it a second time.',
    6: 'Below 40% strength, spend all heat on a strike.',
  },
  start(K) { K.m.h = 0; K.m.tl = {}; },
  move(K, e) { if (allyAct(K, e)) K.m.h = Math.min(12, K.m.h + 1); },
  round(K) {
    K.m.h = Math.min(12, K.m.h + 1);
    if (K.m.h >= 4) { const ln = LINES.filter(l => K.share(l) > .05 && !K.m.tl[l]).sort((x, y) => K.share(y) - K.share(x))[0];
      if (ln) K.act('Tempered', K2 => { K2.m.h -= 4; K2.m.tl[ln] = { n0: lineN(K2.mine, ln), x: 1 }; return ln; }, l => `her ${l}s come off the anvil tempered`); }
    if (K.at(5)) for (const l in K.m.tl) { const t = K.m.tl[l]; if (t.x === 1 && lineN(K.mine, l) < t.n0 * .5) { t.x = 2; K.log('⚒', 'Re-forged', `her ${l}s go back on the anvil`); } }
    if (K.at(3) && K.m.h >= 4 && K.cleanse(1)) { K.m.h -= 2; K.log('⚒', 'Quench', 'a hex hisses off the hot iron'); }
    if (K.at(6) && K.frac < .4 && K.m.h > 0 && K.once('pour')) K.act('Pour the Forge', K2 => { const h = K2.m.h; K2.m.h = 0; K2.strike(.05 * h); return h; }, h => `thirty winters of heat poured at once (${h})`);
    K.gauge('Heat', K.m.h, 12);
  },
  hit(K, e) {
    const inc = K.incoming(e); let ts = 0;
    for (const t in inc) { const l = TROOPS[t] && TROOPS[t].line, x = l && K.m.tl[l]; if (x) inc[t] *= 1 - Math.min(.4, .15 * x.x * K.pw); }
    for (const l in K.m.tl) ts += K.share(l) * K.m.tl[l].x; const g = guardOf(K.O.buf, K.r) + (K.foeS.isCity ? .1 : 0);
    if (ts > 0) scaleKills(K.outgoing(e), 1 + ts * (.06 + Math.min(.6, g)));
  },
  sum: K => { const l = Object.keys(K.m.tl); return l.length ? `Tempered her ${l.join(', ')}` : 'Tempered nothing'; },
});

// Duncan — holds the narrow glen road with a pike and a grudge
const lineAtk = (K, ln) => TT.reduce((s, t) => s + (TROOPS[t].line === ln ? (K.theirs[t] || 0) * TROOPS[t].atk : 0), 0);
const lineN = (obj, ln) => TT.reduce((s, t) => s + (TROOPS[t].line === ln ? obj[t] || 0 : 0), 0);
function swear(K) {
  const ln = LINES.filter(l => !(K.m.done || []).includes(l) && lineN(K.theirs, l) > 0).sort((x, y) => lineAtk(K, y) - lineAtk(K, x))[0];
  if (!ln) return null; K.m.g = ln; K.m.g0 = Math.max(1, lineN(K.theirs, ln)); return ln;
}
defSig('duncan', {
  name: 'Grudge of the Glen', icon: '⚔', tag: 'Grudge-line', tags: ['targeting', 'anti-cavalry', 'morale'],
  short: 'Duncan targets the enemy\'s hardest-hitting line from round 2. Allied damage is concentrated on that line until it falls to a quarter strength, raising allied morale.',
  tiers: {
    1: 'Round 2: target their hardest-hitting line. Redirect allied damage onto it and increase that damage. At 25% strength, settle the grudge and cheer.',
    3: 'After settling a grudge, immediately choose another target.',
    5: 'While targeting riders, reduce allied losses.',
    6: 'Settling a grudge causes troops from the enemy\'s next-largest line to desert.',
  },
  start(K) { K.m.done = []; },
  round(K) {
    if (K.r === 1) K.act('A Grudge Is Sworn', swear, ln => ln ? `his pike points at their ${ln}s` : 'no one to hate');
  },
  hit(K, e) {
    if (!K.m.g) return; const out = K.outgoing(e), g = TT.filter(t => TROOPS[t].line === K.m.g && (K.theirs[t] || 0) > 0); if (!g.length) return;
    let moved = 0; for (const t in out) if (TROOPS[t] && TROOPS[t].line !== K.m.g) { const x = out[t] * .35; out[t] -= x; moved += x; }
    const gn = g.reduce((s, t) => s + K.theirs[t], 0); for (const t of g) out[t] = (out[t] || 0) + moved * K.theirs[t] / gn;
    for (const t of g) out[t] *= 1 + .25 * K.pw;
    if (K.at(5) && K.m.g === 'rider') scaleKills(K.incoming(e), 1 - .15 * K.pw);
  },
  losses(K) {
    if (!K.m.g || lineN(K.theirs, K.m.g) > K.m.g0 * .25) return; const was = K.m.g; K.m.done.push(was); K.m.g = null;
    K.act('The Grudge Is Settled', K2 => { K2.cheer(K2.p(12)); if (K2.at(6)) K2.m.wer = (K2.m.wer || 0) + K2.turn(.05, 2, 'Wergild', { desert: true }); return K2.at(3) ? swear(K2) : null; }, nx => `their ${was}s are paid for${K.at(6) ? ', and wergild is taken' : ''}${nx ? `; now the ${nx}s` : ''}`);
  },
  sum: K => K.m.done.length ? `Settled ${pl(K.m.done.length, 'grudge')}` : K.m.g ? `Died hating their ${K.m.g}s` : 'Swore no grudge',
});

// Ragna — rides the frozen lakes when no one else dares the ice
defSig('ragna', {
  name: 'Thin Ice', icon: '🧊', tag: 'Gamble', tags: ['risk', 'sacrifice', 'riders'],
  short: 'From round 2, Ragna strikes each round while riding thinning ice. When the ice breaks, she loses riders and inflicts greater losses on the enemy.',
  tiers: {
    1: 'From round 2, strike each round while the ice grows likelier to break. Breaking costs her riders and inflicts far greater enemy losses.',
    3: 'Below 50 enemy morale, break the ice immediately.',
    5: 'When the ice breaks, weaken the enemy for 3 rounds.',
    6: 'Breaking ice costs her zero troops. She can ride onto new ice once.',
  },
  start(K) { K.m.rode = 0; K.m.cracks = 0; K.m.on = true; },
  round(K) {
    if (K.r < 1 || !K.m.on) return; K.m.rode++; K.strike(.12); K.gauge('Rounds on the ice', K.m.rode);
    const brk = (K.at(3) && K.foeMorale < 50) || K.rand() < .07 * K.m.rode;
    if (!brk) return; K.m.on = false; K.m.cracks++;
    K.act('The Ice Breaks', K2 => {
      const lost = K2.at(6) ? 0 : K2.sacrifice(K2.share('rider') > .1 ? .08 : .03, K2.share('rider') > .1 ? 'rider' : null);
      const n = K2.hit(.04 + .018 * K2.m.rode); if (K2.at(5)) K2.weaken(.15, 3);
      if (K2.at(6) && K2.m.cracks < 2) { K2.m.on = true; K2.m.rode = 0; }
      return { lost, n, r: K2.m.rode };
    }, o => `the lake gives way: ${fmt(o.n)} of the enemy go through${o.lost ? `, and ${fmt(o.lost)} of her own` : ''}`);
  },
  sum: K => K.m.cracks ? `Broke the ice ${pl(K.m.cracks, 'time')}` : `Rode the ice ${K.m.rode} rounds and it held`,
});

// Ingrid — her broth has brought more soldiers back than any surgeon
defSig('ingrid', {
  name: 'Broth for Anyone', icon: '🍲', tag: 'Hungry foes', tags: ['raise', 'turn', 'morale'],
  short: 'Below 60% strength, Ingrid serves broth that raises fallen troops. Her upgrades can also recruit hungry enemies.',
  tiers: {
    1: 'Once, below 60%: the broth brings fallen back.',
    3: 'Below 40 enemy morale, recruit some enemy troops.',
    5: 'Each round the broth remains unserved, lower enemy morale.',
    6: 'Serve again below 30% strength. Enemy recruitment can occur twice.',
  },
  start(K) { K.m.ladles = 0; K.m.cross = 0; },
  round(K) {
    const maxL = K.at(6) ? 2 : 1;
    if (K.m.ladles < maxL && K.frac < (K.m.ladles ? .3 : .6)) K.act('Hot Broth', K2 => { K2.m.ladles++; return K2.raise(.13); }, n => `ladles broth to the wounded: ${fmt(n)} back on their feet`);
    else if (K.at(5) && K.m.ladles === 0 && K.r >= 1) K.shake(2.5);
    if (K.at(3) && K.m.cross < (K.at(6) ? 2 : 1) && K.foeMorale < 40 && !(K.m.cx >= K.r - 2)) { K.m.cx = K.r; K.act('Broth Across the Lines', K2 => { K2.m.cross++; return K2.turn(.09, 99, 'Fed deserters', { desert: true }); }, n => `${fmt(n)} hungry enemies cross over for a bowl`); }
  },
  sum: K => `${pl(K.m.ladles, 'ladle')}${K.m.cross ? `, ${K.stats.turned | 0} fed deserters` : ''}`,
});

// Torvald — his squares do not break
defSig('torvald', {
  name: 'The Square Does Not Break', icon: '⬛', tag: 'Formation', tags: ['opening', 'no-rout', 'spear'],
  short: 'Torvald\'s pike square prevents routing and reduces spear losses while spears comprise at least a quarter of his host.',
  tiers: {
    1: 'Open in a pike square. While spears are 25%+ of his host, it cannot rout and spears take {.22} fewer losses.',
    3: 'A round costing the square {.06}+ grants protection next round as it reforms.',
    5: 'Every 4th round in square, advance against enemy riders first and shake enemy morale.',
    6: 'If the square would dissolve, sacrifice some archers and convert the remaining ones into spears to preserve it.',
  },
  openName: 'Form Square', openText: 'the pikes come down on every side',
  open(K) { K.m.sq = true; K.m.rounds = 0; },
  round(K) {
    if (!K.m.sq) return;
    if (K.share('spear') < .25) {
      if (K.at(6) && K.share('archer') > .08 && K.once('pikes')) K.act('Pikes for the Bowmen', K2 => { const n = K2.sacrifice(.25, 'archer'); K2.summon(.08, 99, 'Bowmen with pikes', { line: 'spear', raw: false }); return n; }, n => `${fmt(n)} archers fall closing the gap; the rest take up pikes`);
      if (K.share('spear') < .25 && !K.m.pk) { K.m.sq = false; K.log('⬛', 'The Square Dissolves', 'too few pikes to close the ranks'); return; }
      K.m.pk = true;
    }
    K.m.rounds++; K.B.noRout = Math.max(K.B.noRout, 1);
    if (K.at(5) && K.m.rounds % 4 === 0) K.act('Push of Pike', K2 => { const n = K2.hit(.03, { line: K2.foeShare('rider') > .05 ? 'rider' : null }); K2.shake(8); return n; }, n => `the square advances: ${fmt(n)} go down before the pikes`);
  },
  hit(K, e) { if (!K.m.sq) return; const inc = K.incoming(e); for (const t in inc) if (TROOPS[t] && TROOPS[t].line === 'spear') inc[t] *= 1 - Math.min(.45, .22 * K.pw); },
  losses(K) { if (K.m.sq && K.at(3) && K.lost >= .06 * K.pw) K.act('Step Back, Reform', K2 => K2.guard(.25, 2), 'the square steps back and closes again', { quiet: true }); },
  sum: K => K.m.sq ? `The square held ${K.m.rounds} rounds and never broke` : `The square held ${K.m.rounds || 0} rounds`,
});

// Eilidh — when her pipes play, the Holds do not retreat
defSig('eilidh', {
  name: 'The Pipes Play On', icon: '🎶', tag: 'Rout-breaker', tags: ['morale', 'no-rout', 'verses', 'duration'],
  short: 'Eilidh gains a verse each round. Every 3rd verse raises allied morale and lowers enemy morale. Spend three verses to prevent a rout.',
  tiers: {
    1: '+1 verse a round; every 3rd is a march (her morale up, theirs down). A rout costs 3 verses and does not happen.',
    3: 'A round costing {.06}+, an allied sacrifice or the first allied strike each round adds a verse.',
    5: 'Each prevented rout lowers enemy morale.',
    6: 'At 8 verses, begin a pibroch that lowers enemy morale each subsequent round.',
  },
  start(K) { K.m.v = 0; K.m.played = 0; K.m.saved = 0; },
  round(K) {
    K.m.v = Math.min(9, K.m.v + 1); K.m.played++;
    if (K.m.played % 3 === 0) K.act('A March', K2 => { K2.cheer(K2.p(8)); K2.shake(5); }, 'the pipes strike up a march; the enemy hears it too', { quiet: true });
    if (K.at(6) && K.m.v >= 8 && K.once('pib')) K.act('Pibroch', K2 => { K2.m.v -= 5; K2.m.pib = true; }, 'the great music: the enemy cannot shut it out');
    if (K.m.pib) K.shake(3);
    K.gauge('Verses', K.m.v, 9);
  },
  losses(K) { if (K.at(3) && K.lost >= .06 * K.pw) K.m.v = Math.min(9, K.m.v + 1); },
  sacrifice(K, e) { if (K.at(3) && e.ally) K.m.v = Math.min(9, K.m.v + 1); },
  strike(K, e) { if (K.at(3) && e.ally && e.by !== K.id && K.m.sr !== K.r) { K.m.sr = K.r; K.m.v = Math.min(9, K.m.v + 1); } },
  rout(K) {
    if (K.m.v < 3) return false;
    return !!K.act('The Pipes Play On', K2 => { K2.m.v -= 3; K2.m.saved++; K2.cheer(Math.max(0, 25 - K2.morale)); if (K2.at(5)) K2.shake(15); return 1; }, 'the line should break; the pipes keep playing, and it does not', { unstoppable: true });
  },
  sum: K => K.m.saved ? `Stopped ${pl(K.m.saved, 'rout')}` : `Played ${K.m.played} verses`,
});

// Halldór — has opinions about how iron should be poured on attackers
defSig('halldor', {
  name: 'Melt It Down', icon: '🫕', tag: 'Boon-smelter', tags: ['boons', 'anti-buff', 'direct'],
  short: 'Halldór cancels the enemy\'s strongest boon each round and stores its strength in his crucible. When the crucible fills, it strikes the enemy. Empty rounds add scrap.',
  tiers: {
    1: 'Each round, cancel the enemy\'s strongest boon and store its strength. A full crucible strikes the enemy.',
    3: 'Cancelling a guard exposes the enemy for 2 rounds.',
    5: 'When defending, each melted boon triggers a strike.',
    6: 'Store full crucibles until the enemy falls below half strength, then release all together.',
  },
  start(K) { K.m.c = 0; K.m.melted = 0; K.m.pours = 0; },
  round(K) {
    if (K.r < 1) return;
    const b = K.steal();
    if (b) { K.B.buf.pop(); K.m.melted++; K.m.c += Math.min(.6, b.v); if (K.at(3) && b.k === 'guard') K.expose(.12, 2); K.log('🫕', 'Into the Crucible', `their boon is melted down`); }
    else K.m.c += .1;
    const full = K.m.c >= .4, def = K.at(5) && K.side === 'D' && b;
    if (K.at(6) && K.foeFrac >= .5 && !def) { K.gauge('Crucible', K.m.c * 100); return; }
    if (full || def) K.act('Molten Pour', K2 => { const c = K2.m.c; K2.m.c = 0; K2.m.pours++; return K2.hit(.04 + .08 * c * (K2.at(6) ? 1.2 : 1)); }, n => `molten iron poured on them: ${fmt(n)} burned`);
    K.gauge('Crucible', K.m.c * 100);
  },
  sum: K => `Melted ${pl(K.m.melted, 'boon')}, ${pl(K.m.pours, 'pour')}`,
});

// Sigrid — nothing crosses the fjords without her
defSig('sigrid', {
  name: 'The Last Ferry', icon: '⛴', tag: 'Evacuation', tags: ['rescue', 'survival', 'morale', 'toll'],
  short: 'After heavy rounds, Sigrid ferries a share of the fallen to safety, where they survive the battle. At low host strength, they return to fight.',
  tiers: {
    1: 'After each round costing {.05}+, save a share of the fallen and raise morale. Once below 35% strength, return the saved troops.',
    3: 'Enemy summons, raised troops and turncoats suffer losses on arrival.',
    5: 'Each ferry crossing also strikes the enemy.',
    6: 'Returning troops deliver a strike for 2 rounds.',
  },
  start(K) { K.m.saved = 0; K.m.back = 0; },
  losses(K) {
    if (K.lost < .05 || K.n <= 0) return; const lostN = K.lost * K.B.start;
    K.act('The Ferry Crosses', K2 => {
      const want = lostN * Math.min(.45, .3 * K2.pw); let tot = 0; const gone = {};
      for (const t of TT) { const g = Math.max(0, (K2.B.t0[t] || 0) - (K2.mine[t] || 0) - (K2.B.awayT[t] || 0)); if (g > 0) { gone[t] = g; tot += g; } }
      if (tot <= 0) return 0; for (const t in gone) K2.mine[t] += want * gone[t] / tot;
      const n = K2.withdraw(want / Math.max(1, K2.n), 99); K2.m.saved += n; K2.cheer(Math.min(10, 120 * n / K2.B.start));
      if (K2.at(5)) K2.hit(.3 * n / Math.max(1, K2.foeN), { raw: true }); return n;
    }, n => `${fmt(n)} of the fallen are carried to the boats alive`, { quiet: true });
  },
  round(K) { if (K.frac < .35 && K.m.saved > 0 && K.once('lastx')) K.act('The Last Crossing', K2 => { const n = K2.recall(); K2.m.back = n; if (K2.at(6)) K2.strike(.2, 2); return n; }, n => `${fmt(n)} ferried earlier come back across to stand with the host${K.at(6) ? ', landing at a run' : ''}`, { unstoppable: true }); },
  summon: (K, e) => toll(K, e), raise: (K, e) => toll(K, e), turn: (K, e) => toll(K, e),
  sum: K => `Ferried ${fmt(K.m.saved)} off the field alive`,
});
function toll(K, e) { if (!K.at(3) || e.ally !== false || !(e.n > 0) || K.actsR >= 2) return; K.act('The Toll', K2 => K2.hit(Math.min(.08, .5 * e.n / Math.max(1, K2.foeN)), { raw: true }), n => `nothing crosses without paying: ${fmt(n)}`, { quiet: true }); }

// Angus — has raised a cairn for every soldier he lost
defSig('angus', {
  name: 'A Cairn for Every One', icon: '🪨', tag: 'Shades', tags: ['fallen', 'dread', 'sacrifice', 'transformation'],
  short: 'For every 5% of his host lost, Angus raises a shade. Each shade lowers enemy morale every round. At 4 shades, the hillside charges.',
  tiers: {
    1: 'Raise a shade per 5% of his host lost. Each lowers enemy morale each round. At 4 shades, charge and weaken the enemy.',
    3: 'Each allied sacrifice raises two shades.',
    5: 'Each new shade marks the enemy.',
    6: 'While the hillside walks, strike the enemy\'s largest line every round.',
  },
  start(K) { K.m.f = 0; K.m.sh = 0; },
  losses(K) { K.m.f += K.lost; let n = 0; while (K.m.f >= .05 && n < 3) { K.m.f -= .05; n++; } if (n) shades(K, n, 'for the fallen'); },
  sacrifice(K, e) { if (K.at(3) && e.ally && e.n > 0 && K.m.sr !== K.r) { K.m.sr = K.r; shades(K, 2, 'for the given'); } },
  round(K) {
    if (K.m.sh) K.shake(Math.min(6, .9 * K.m.sh));
    if (K.m.walk) { K.weaken(.12, 1); if (K.at(6)) K.act('The Hillside Tramples', K2 => K2.hit(.02, { line: bigLine(K2) }), n => `the cairns walk over their ${bigLine(K)}s: ${fmt(n)}`, { quiet: true }); }
    K.gauge('Shades', K.m.sh);
  },
  sum: K => `${pl(K.m.sh, 'shade')} raised${K.m.walk ? '; the hillside walked' : ''}`,
});
function shades(K, n, why) {
  K.act('A Cairn Is Raised', K2 => { K2.m.sh += n; if (K2.at(5)) K2.mark(n);
    if (K2.m.sh >= 4 && !K2.m.walk) { K2.m.walk = true; K2.form('The Hillside Walks', 'every cairn on the hill gets up'); K2.hit(.012 * K2.m.sh); }
    return K2.m.sh; }, c => `${pl(n, 'cairn')} raised ${why}; ${c} shades stand with the host`, { quiet: true });
}

/* ===================== RARES ===================== */

// Brynja — has held the north gate of Kaldaholt against every raid for ten years
defSig('brynja', {
  name: 'Let One In', icon: '🚪', tag: 'Cut-off trap', tags: ['trap', 'rhythm', 'targeting', 'delay'],
  short: 'Every 4th round, Brynja traps the enemy\'s hardest-hitting line inside her gate. All allied damage targets that line, and only the trapped line can retaliate.',
  tiers: {
    1: 'Every 4th round, trap their hardest-hitting line. All allied damage hits it, harder, and only it can strike back.',
    3: 'If the trapped line falls below half strength that round, remove its remaining troops.',
    5: 'Losses suffered inside the gate inflict double enemy morale damage.',
    6: 'When the gate opens, all pending allied effects land inside immediately.',
  },
  start(K) { K.m.opens = 0; K.m.pen = 0; },
  round(K) {
    K.m.open = false; if (!K.m.ln || lineN(K.theirs, K.m.ln) <= 0) K.m.ln = LINES.filter(l => lineN(K.theirs, l) > 0).sort((x, y) => lineAtk(K, y) - lineAtk(K, x))[0];
    if (K.r % 4 === 3 && K.m.ln) K.act('Let One In', K2 => { K2.m.open = true; K2.m.opens++; K2.m.in0 = lineN(K2.theirs, K2.m.ln); return K2.at(6) ? K2.hasten(9) : 0; }, n => `the gate opens for their ${K.m.ln}s alone, and shuts behind them${n ? `; ${pl(n, 'pending effect')} land inside` : ''}`);
    else if (K.r === 0 || K.r % 4 === 0) K.log('🚪', 'The North Gate', `she watches their ${K.m.ln || 'lines'}`);
  },
  hit(K, e) {
    if (!K.m.open) return; const out = K.outgoing(e), inc = K.incoming(e), g = TT.filter(t => TROOPS[t].line === K.m.ln && (K.theirs[t] || 0) > 0); if (!g.length) return;
    let tot = 0; for (const t in out) { tot += out[t]; out[t] = 0; } const gn = g.reduce((s, t) => s + K.theirs[t], 0);
    for (const t of g) out[t] = tot * 1.5 * K.theirs[t] / gn;
    scaleKills(inc, Math.max(.3, K.foeShare(K.m.ln) + .1));
  },
  losses(K) {
    if (!K.m.open) return; const now = lineN(K.theirs, K.m.ln), took = Math.max(0, (K.m.in0 || 0) - now);
    if (K.at(5) && took > 0) K.shake(80 * took / Math.max(1, K.B.themStart));
    if (K.at(3) && now > 0 && now < (K.m.in0 || 0) * .5) K.act('Penned', K2 => { K2.m.pen++; return K2.hit(now / Math.max(1, K2.foeN), { raw: true, line: K2.m.ln }); }, n => `the rest of their ${K.m.ln}s are penned and taken: ${fmt(n)}`);
  },
  sum: K => `Let them in ${pl(K.m.opens, 'time')}${K.m.pen ? `, penned ${K.m.pen}` : ''}`,
});

// Fergus — his watchmen see everything in the highlands; then they shoot it
defSig('fergus', {
  name: 'Nothing Moves Unseen', icon: '👁', tag: 'Spotters', tags: ['targeting', 'arrivals', 'marks', 'spread'],
  short: 'Each round, Fergus identifies the enemy line his side has damaged least, increasing damage dealt to it. Incoming enemy troops are also struck on arrival.',
  tiers: {
    1: 'Each round one enemy line is spotted (the one least hit so far); blows on it land harder. Arrivals are shot as they appear.',
    3: 'Each spotted line marks the enemy.',
    5: 'Each round without arrivals delays one pending enemy effect by a round.',
    6: 'Every 3rd round, strike every enemy line spotted so far.',
  },
  start(K) { K.m.hit = {}; K.m.seen = new Set(); K.m.shots = 0; },
  round(K) {
    const live = LINES.filter(l => lineN(K.theirs, l) > 0); if (!live.length) return;
    const cur = {}; for (const l of live) cur[l] = lineN(K.theirs, l);
    if (K.m.prev) for (const l of live) K.m.hit[l] = (K.m.hit[l] || 0) + Math.max(0, (K.m.prev[l] || 0) - cur[l]) / Math.max(1, K.O.t0 ? lineN(K.O.t0, l) : 1);
    K.m.prev = cur; K.m.sp = live.sort((x, y) => (K.m.hit[x] || 0) - (K.m.hit[y] || 0))[0]; K.m.seen.add(K.m.sp);
    K.log('👁', 'Spotted', `the watch picks out their ${K.m.sp}s`); if (K.at(3)) K.mark(1);
    if (K.at(5) && !K.m.arr && K.O.later.length) K.delayFoe(1); K.m.arr = false;
    if (K.at(6) && K.r % 3 === 2) K.act('Crossfire', K2 => { let n = 0; for (const l of K2.m.seen) if (lineN(K2.theirs, l) > 0) n += K2.hit(.012, { line: l }); return n; }, n => `every post fires on every line it has seen: ${fmt(n)}`);
  },
  hit(K, e) { if (!K.m.sp) return; const out = K.outgoing(e); for (const t in out) if (TROOPS[t] && TROOPS[t].line === K.m.sp) out[t] *= 1 + .35 * K.pw; },
  summon: (K, e) => spotArrive(K, e, 'fresh troops are spotted arriving'), raise: (K, e) => spotArrive(K, e, 'the risen are spotted'), turn: (K, e) => spotArrive(K, e, 'turncoats are spotted crossing'),
  sum: K => `Spotted ${pl(K.m.seen.size, 'line')}${K.m.shots ? `, shot ${K.m.shots} arrivals` : ''}`,
});
function spotArrive(K, e, why) { if (e.ally !== false || !(e.n > 0)) return; K.m.arr = true; K.act('The Watch Fires', K2 => { K2.m.shots++; return K2.hit(Math.min(.1, .6 * e.n / Math.max(1, K2.foeN)), { raw: true }); }, n => `${why}: ${fmt(n)} shot`, { quiet: true }); }

// Thóra — her runes break shields, gates and curses
const strongest = (K, skip) => (K.foeS.abil || []).filter(ab => ab.fx !== 'passive' && ab !== skip).sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1))[0] || null;
defSig('thora', {
  name: 'Rune of Breaking', icon: 'ᚦ', tag: 'Backfire rune', tags: ['opening', 'anti-ability', 'hexes'],
  short: 'Thóra inscribes the enemy\'s strongest move with a rune. Whenever it fires, it inflicts losses on the enemy and weakens them.',
  tiers: {
    1: 'Open by runing the enemy\'s strongest move. Each time it fires, it costs them troops and weakens them for a round.',
    3: 'Inscribe a second rune on their next strongest move.',
    5: 'Remove incoming allied hexes. Each removal exposes the enemy.',
    6: 'After a runed move fires for the third time, hold it for the rest of the battle.',
  },
  openName: 'Carve the Rune', openText: 'a rune of breaking is cut into their best move',
  open(K) { K.m.runes = new Map(); const a = strongest(K); if (a) K.m.runes.set(a.name, 0); if (K.at(3)) { const b = strongest(K, a); if (b) K.m.runes.set(b.name, 0); } K.m.bites = 0; },
  move(K, e) {
    if (e.ally !== false || e.sig || !K.m.runes || !K.m.runes.has(e.label)) return;
    const c = K.m.runes.get(e.label) + 1; K.m.runes.set(e.label, c);
    K.act('The Rune Bites', K2 => { K2.m.bites++; const n = K2.hit(.045); K2.weaken(.1, 1); if (K2.at(6) && c >= 3) { K2.m.runes.delete(e.label); K2.capture('Shattered', 99, null, null, list => list.find(a => a.name === e.label) || null); } return n; }, n => `${e.label} breaks in their hands: ${fmt(n)} hurt by their own move${K.at(6) && c >= 3 ? '; the rune shatters it for good' : ''}`);
  },
  hex(K, e) { if (K.at(5) && e.ally === false && K.cleanse(1)) K.act('Curse-breaker', K2 => K2.expose(.12, 2), 'a curse is cut away and turned on them', { quiet: true }); },
  sum: K => `The rune bit ${pl(K.m.bites || 0, 'time')}`,
});

// Donnchadh Mór — the gentlest man in the hills, until someone starts a fight
defSig('duncanmor', {
  name: 'The Highland Brawl', icon: '✊', tag: 'Bare-knuckle', tags: ['anger', 'capture', 'spear', 'melee'],
  short: 'Duncan initially reduces damage on both sides. Enemy moves build anger. At 3 anger, a two-round brawl holds all enemy moves and strengthens his host\'s attacks based on spear count.',
  tiers: {
    1: 'Initially reduce damage on both sides. Each enemy move adds anger. At 3, brawl for 2 rounds: hold enemy moves and strengthen attacks per spear.',
    3: 'Incoming enemy hexes also add anger.',
    5: 'After a brawl, return to his gentle state and begin accumulating anger again.',
    6: 'If the enemy suffers greater losses during the brawl, extend it to a third round.',
  },
  start(K) { K.m.gentle = true; K.m.a = 0; K.m.br = 0; },
  move(K, e) { if (foeAct(e)) anger(K, e.label); },
  hex(K, e) { if (K.at(3) && e.ally === false) anger(K, 'a curse'); },
  round(K) {
    if (K.m.until != null && K.r >= K.m.until) {
      if (K.at(6) && !K.m.ext && K.m.dFoe > K.m.dMe) { K.m.ext = true; K.m.until++; holdAll(K, 1); K.log('✊', 'Last Man Standing', 'they are losing, so it goes on'); }
      else { K.m.until = null; K.m.ext = false; K.log('✊', 'The Brawl Ends', 'he dusts himself off'); if (K.at(5)) { K.m.gentle = true; K.m.a = 0; } }
    }
    K.gauge('Anger', K.m.a, 3);
  },
  hit(K, e) {
    if (K.m.gentle) { scaleKills(K.incoming(e), .82); scaleKills(K.outgoing(e), .9); }
    else if (K.m.until != null) { scaleKills(K.outgoing(e), 1 + (.15 + K.share('spear')) * K.pw); scaleKills(K.incoming(e), .9); }
  },
  losses(K) { if (K.m.until != null) { K.m.dMe += K.lost; K.m.dFoe += K.foeLost; } },
  sum: K => K.m.br ? `Started ${pl(K.m.br, 'brawl')}` : 'Stayed gentle',
});
function anger(K, why) {
  if (!K.m.gentle) return; K.m.a++;
  if (K.m.a >= 3) K.act('The Brawl', K2 => { K2.m.gentle = false; K2.m.br++; K2.m.until = K2.r + 2; K2.m.dMe = 0; K2.m.dFoe = 0; return holdAll(K2, 2); }, n => `${why} was one too many: the big man wades in${n ? `, and ${pl(n, 'enemy move')} ${n === 1 ? 'is' : 'are'} held while they brawl` : ''}`);
}
function holdAll(K, rounds) { let n = 0; while (n < 6 && K.capture('Brawling', rounds)) n++; return n; }

// Ragnhild — forges iron in the cold; says it makes it harder
defSig('ragnhild', {
  name: 'Harder in the Cold', icon: '❄', tag: 'Banked cold', tags: ['morale', 'capture', 'freeze'],
  short: 'Half of allied morale loss becomes stored cold. Every 10 cold captures the enemy\'s strongest move for 2 rounds.',
  tiers: {
    1: 'Half of each round\'s morale loss is kept as cold. At 10 cold: their strongest move is frozen 2 rounds.',
    3: 'Each freeze also strikes the enemy.',
    5: 'After accumulating 30 cold in total, morale wavering carries zero penalty for her host.',
    6: 'Freezing a move for the second time captures it for the remainder of the battle.',
  },
  start(K) { K.m.c = 0; K.m.all = 0; K.m.fz = 0; K.m.seen = {}; },
  losses(K) {
    const ml = K.lost * 135 * .5; if (ml <= .2) return; K.cheer(ml); K.m.c += ml; K.m.all += ml;
    if (K.at(5) && K.m.all >= 30 && K.once('cold')) { K.form('Cold Forge', 'the host goes quiet and hard as winter iron'); K.m.cf = true; }
    while (K.m.c >= 10 && (K.foeS.abil || []).some(a => !K.O.captured.has(a) && a.fx !== 'passive')) { K.m.c -= 10;
      K.act('Frozen', K2 => {
        const cand = (K2.foeS.abil || []).filter(a => !K2.O.captured.has(a) && a.fx !== 'passive').sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1))[0];
        const twice = !!(cand && K2.at(6) && K2.m.seen[cand.name]);
        const ab = K2.capture(twice ? 'Shattered' : 'Frozen', twice ? 99 : 2, null, null, list => list.find(a => a === cand) || list.sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1))[0] || null); if (!ab) return null;
        K2.m.fz++; K2.m.seen[ab.name] = 1;
        const n = K2.at(3) ? K2.hit(.035) : 0; return { ab, n, twice };
      }, o => o ? `${o.ab.name} freezes in the cold she banked${o.twice ? ', and shatters' : ''}${o.n ? `; ${fmt(o.n)} of its makers frozen with it` : ''}` : 'nothing left to freeze', { quiet: true });
    }
    K.gauge('Cold', K.m.c, 10);
  },
  round(K) { if (K.m.cf && K.morale < 40) { K.rally(.1, 1); K.guard(.08, 1); } },
  sum: K => `${pl(K.m.fz, 'move')} frozen`,
});

// Calum — pipes the cavalry down the glen and rides with them
defSig('calum', {
  name: 'Tempo of the Charge', icon: '🥁', tag: 'Move-counter', tags: ['moves', 'riders', 'burst'],
  short: 'Rounds and allied moves build tempo. At full tempo, Calum charges, then resets the count.',
  tiers: {
    1: 'Tempo +1 a round and +1 per allied move. At 5: the charge (direct losses and a strike), then tempo resets.',
    3: 'Each charge is followed by a smaller charge next round.',
    5: 'With riders comprising 40%+ of his host, each charge also lowers enemy morale.',
    6: 'Enemy moves also add tempo.',
  },
  start(K) { K.m.t = 0; K.m.c = 0; },
  move(K, e) { if (allyAct(K, e) || (K.at(6) && foeAct(e))) K.m.t++; },
  round(K) {
    K.m.t++;
    if (K.m.t >= 5) K.act('Down the Glen', K2 => {
      K2.m.t = 0; K2.m.c++; K2.strike(.25); const n = K2.hit(.025 + .035 * K2.share('rider'));
      if (K2.at(5) && K2.share('rider') >= .4) K2.shake(10);
      if (K2.at(3)) K2.later(1, K3 => K3.hit(.015 + .015 * K3.share('rider')), 'Back Up the Glen', 'the second wave', '🥁');
      return n;
    }, n => `the pipes reach full tempo and the riders charge: ${fmt(n)} ridden down`);
    K.gauge('Tempo', Math.min(5, K.m.t), 5);
  },
  sum: K => `${pl(K.m.c, 'charge')} piped`,
});

// Vigdís — her lighthouse guides every ship home; her bow sends the others away
defSig('vigdis', {
  name: 'Wrong Light, Wrong Shore', icon: '🗼', tag: 'Lure', tags: ['turn', 'desert', 'temporary'],
  short: 'Every 3rd round, Vigdís recruits enemy troops for 3 rounds. All allied turncoats permanently desert when their service ends.',
  tiers: {
    1: 'Every 3rd round, recruit {.06} of the enemy for 3 rounds. All allied turncoats permanently desert when their service ends.',
    3: 'Each recruitment delays enemy pending effects by a round.',
    5: 'Each recruitment lowers enemy morale according to the share recruited.',
    6: 'Troops recruited by her lure stay until battle ends.',
  },
  round(K) {
    for (const p of K.B.pools) if (p.home) p.home = false;
    if (K.r % 3 === 2) K.act('The Long Light', K2 => { const n = K2.turn(.06, K2.at(6) ? 99 : 3, 'Lured ships', { desert: true }); if (K2.at(3)) K2.delayFoe(1); if (K2.at(5)) K2.shake(250 * n / Math.max(1, K2.B.themStart)); return n; }, n => n ? `${fmt(n)} follow the wrong light` : 'no one is left to lure');
  },
  sum: K => `${fmt(K.stats.turned)} lured off course`,
});

// Eiríkur — his engines sound like thunder; so does his laugh
defSig('eirikur', {
  name: 'Flash, Then Thunder', icon: '⚡', tag: 'Echo chain', tags: ['delay', 'echo', 'siege'],
  short: 'Every 3rd round, Eiríkur\'s engines fire an immediate strike, a thunder strike 2 rounds later and a half-strength echo 2 rounds after that.',
  tiers: {
    1: 'Every 3rd round, strike at once, again 2 rounds later, and once more at half strength 2 rounds after that.',
    3: 'Each echo repeats at half strength until it fades.',
    5: 'When two thunder strikes land together, lower enemy morale.',
    6: 'Each echo targets the enemy line that lost the fewest troops last round.',
  },
  start(K) { K.m.land = -1; K.m.cnt = 0; },
  round(K) {
    if (K.at(6)) { const now = {}; for (const l of LINES) now[l] = lineN(K.theirs, l); if (K.m.prev) K.m.aim = LINES.filter(l => now[l] > 0).sort((x, y) => (K.m.prev[x] - now[x]) / Math.max(1, K.m.prev[x]) - (K.m.prev[y] - now[y]) / Math.max(1, K.m.prev[y]))[0]; K.m.prev = now; }
    if (K.r % 3 === 1) K.act('Flash', K2 => { const n = K2.hit(.02); thunder(K2, .05, 0); return n; }, n => `the engines flash: ${fmt(n)}; thunder is coming`, { quiet: true });
  },
  sum: K => `${pl(K.m.cnt, 'thunderclap')}`,
});
function thunder(K, v, depth) {
  K.later(2, (K2, x) => {
    K2.act(depth ? 'Echo Strikes' : 'Thunderclap', K3 => {
      K3.m.cnt++; const aim = depth && K3.at(6) && K3.m.aim; const n = K3.hit(v * x.amp * (aim ? 1.3 : 1), aim ? { line: aim } : {});
      if (K3.m.land === K3.r && K3.at(5)) { K3.shake(10); K3.log('⚡', 'The Mountains Ring', 'two thunders at once'); }
      K3.m.land = K3.r;
      if ((depth === 0 || K3.at(3)) && v >= .007) thunder(K3, v / 2, depth + 1);
      return { n, aim };
    }, o => `${depth ? 'it rolls back off the peaks' : 'it rolls in over the field'}: ${fmt(o.n)}${o.aim ? ` (aimed at their ${o.aim}s)` : ''}`, { quiet: true, icon: '⚡' });
  }, depth ? 'Echo off the mountains' : 'Thunder', depth ? 'the echo is lost in the hills' : 'the thunder is lost in the wind', '⚡');
}

/* ===================== EPICS ===================== */

// Grímur — has defended the Holds through forty winters and every siege
defSig('grimur', {
  name: 'Forty Winters', icon: '🏔', tag: 'Siege clock', tags: ['duration', 'delay', 'hexes', 'hold-on'],
  short: 'Every 4th round, or every 3rd below 60% strength, winter strikes the enemy and delays their pending effects. Winters are stronger when defending.',
  tiers: {
    1: 'Every 4th round (3rd below 60%): a winter. Enemy losses, and their pending effects wait a round. Harsher when defending.',
    3: 'After each winter, his host cannot be wiped out for 3 rounds.',
    5: 'Each active enemy hex strengthens winter.',
    6: 'If the enemy has more troops remaining, sacrifice {.02} of his host to double winter\'s strength.',
  },
  start(K) { K.m.w = 0; K.m.last = -1; },
  round(K) {
    const gap = K.frac < .6 ? 3 : 4;
    if (K.r - K.m.last < gap) return; K.m.last = K.r;
    K.act('Winter Falls', K2 => {
      K2.m.w++; const h = K2.at(5) ? K2.hexes() : 0, hungry = K2.at(6) && K2.foeFrac > K2.frac ? K2.sacrifice(.02) : 0;
      const n = K2.hit((hungry ? 2 : 1) * (.06 + .01 * h) * (K2.side === 'D' ? 1.5 : 1)); const d = K2.delayFoe(1); if (K2.at(3)) K2.holdOn(3);
      return { n, d, h, hungry };
    }, o => `winter ${K.m.w} falls on the besiegers: ${fmt(o.n)} freeze${o.hungry ? ` (${fmt(o.hungry)} of his own given to the cold)` : ''}${o.d ? `, ${pl(o.d, 'plan')} delayed` : ''}${o.h ? ` (${pl(o.h, 'hex')} deepen it)` : ''}`);
  },
  sum: K => `${pl(K.m.w, 'winter')} fell`,
});

// Isla — shoots from the highland mists and is gone before they clear
const archerTypes = () => TT.filter(t => TROOPS[t].line === 'archer');
defSig('isla', {
  name: 'Gone Before It Clears', icon: '🌫', tag: 'Hide and loose', tags: ['opening', 'archers', 'rhythm', 'silence'],
  short: 'Mist protects Isla\'s archers for 2 rounds. When it clears, they fire a volley and remain exposed for one round before the mist returns.',
  tiers: {
    1: 'Mist reduces archer losses for 2 rounds, followed by 1 round of exposure and a volley. Repeat.',
    3: 'Each rising mist smothers the enemy\'s next move.',
    5: 'Once after a heavy allied round, the whole host is untouchable next round.',
    6: 'Each rising mist summons ghost archers for 2 rounds.',
  },
  openName: 'Mistcloak', openText: 'the mist comes down off the hill',
  open(K) { K.m.c = 0; K.m.v = 0; rise(K); },
  round(K) {
    if (K.m.c == null) return; const ph = K.r % 3;
    if (ph === 2) K.act('Loose from the Mist', K2 => { K2.m.v++; return K2.hit(.01 + .03 * K2.share('archer')); }, n => `the mist clears and they are not where anyone looked: ${fmt(n)} shot`);
    else if (ph === 0 && K.r > 0) rise(K);
  },
  hit(K, e) {
    if (K.m.c == null) return; const inc = K.incoming(e), hid = K.r % 3 !== 2;
    for (const t of archerTypes()) if (inc[t]) inc[t] *= hid ? Math.max(.35, 1 - .45 * K.pw) : 1.35;
  },
  losses(K) { if (K.at(5) && K.lost >= .08 && K.once('veil')) K.later(1, K2 => { K2.untouchable(); K2.log('🌫', 'The Mist Covers All', 'the whole host disappears for a round'); }, 'Rising mist', 'the mist thickens', '🌫'); },
  sum: K => `${pl(K.m.v, 'volley')} from the mist`,
});
function rise(K) {
  K.m.c++; K.log('🌫', 'The Mist Rises', 'her archers are gone from sight');
  if (K.at(3)) K.silence(1);
  if (K.at(6)) K.summon(.03, 2, 'Mist-walkers', { line: 'archer' });
}

// Skarði — laughs in every fight; the enemy finds this deeply worrying
defSig('skardi', {
  name: 'The Laughing Axe', icon: '😆', tag: 'Fear transfer', tags: ['morale', 'shake', 'avenger'],
  short: 'After a round costing his host {.06} or more, Skarði restores a third of its lost morale and lowers enemy morale by a similar amount. He rests between laughs.',
  tiers: {
    1: 'After a round costing {.06}+, restore a third of lost allied morale and drain that amount from the enemy. Trigger at most every other round.',
    3: 'Below half strength, each laugh also grants an offensive boost.',
    5: 'Once below 30 enemy morale, a laugh causes some enemy troops to desert permanently.',
    6: 'Once, after a round costing {.10}+, transfer its morale loss to the enemy.',
  },
  start(K) { K.m.l = 0; },
  losses(K) {
    const ml = K.lost * 135;
    if (K.at(6) && K.lost >= .1 && K.once('last')) { K.act('The Last Laugh', K2 => { K2.cheer(ml / 2); K2.shake(Math.min(14, ml / 2)); }, 'the worst blow of the day, and he laughs loudest: the enemy is the one who breaks'); return; }
    if (K.lost < .06 * Math.min(1, K.pw) || K.m.lr === K.r - 1) return; K.m.lr = K.r;
    K.act('Skarði Laughs', K2 => {
      K2.m.l++; K2.cheer(ml / 3); K2.shake(ml / 2 / Math.max(1, K2.pw));
      if (K2.at(3) && K2.frac < .5) K2.rally(.2, 2);
      const n = K2.at(5) && K2.foeMorale < 30 && K2.once('flee') ? K2.turn(.04, 2, 'Fled from the laugh', { desert: true }) : 0;
      return n;
    }, n => `he laughs at the blow, and the enemy is the one who flinches${n ? `; ${fmt(n)} throw down their arms and run` : ''}`);
  },
  sum: K => `Laughed ${pl(K.m.l, 'time')}`,
});

// Ásvör — the ravens tell her everything; she tells the jarls only what they need
defSig('asvor', {
  name: 'Only What They Need', icon: '🐦', tag: 'Boon bank', tags: ['boons', 'delay', 'partner', 'clutch'],
  short: 'From round 2, Ásvör stores and strengthens the first 3 allied boons. Release them below 65% strength, when enemy morale wavers, or at round 6.',
  tiers: {
    1: 'Banks 3 boons (safe from thieves), growing. Released below 65%, enemy morale under 50, or round 6: their next move smothered, enemy exposed.',
    3: 'Each released boon delays enemy pending effects by a round.',
    5: 'While boons are stored, each allied strike strengthens them.',
    6: 'When the bank is empty, store the enemy\'s newest boon.',
  },
  start(K) { K.m.bank = []; K.m.rel = 0; K.m.done = false; },
  move(K, e) {
    if (!allyAct(K, e) || e.echo || K.m.done || K.m.bank.length >= 3 || K.r < 1) return;
    const b = K.B.buf.filter(x => !x.hex && (x.k === 'atk' || x.k === 'guard') && x.from === K.r && x.until > K.r + 1 && !x.asv).pop();
    if (!b) return; K.B.buf.splice(K.B.buf.indexOf(b), 1); K.m.bank.push({ ...b, dur: b.until - b.from, asv: 1, at: K.r });
    K.log('🐦', 'Counsel Kept', `a boon goes into the ravens' keeping (${K.m.bank.length})`); K.gauge('Counsel kept', K.m.bank.length, 3);
  },
  strike(K, e) { if (K.at(5) && e.ally && K.m.bank && K.m.bank.length && !K.m.done) K.m.sk = (K.m.sk || 0) + 1; },
  round(K) {
    if (K.at(6) && !K.m.done && K.m.bank.length === 0 && K.r >= 1) { const s = K.steal(); if (s) { const b = K.B.buf.pop(); K.m.bank.push({ ...b, dur: Math.max(2, s.until - s.from), asv: 1, at: K.r }); K.log('🐦', 'Ravens Over Their Camp', 'their counsel is hers now'); } }
  },
  losses(K) {
    if (K.m.done || (!K.m.bank.length && K.m.spoke) || !(K.frac < .65 || K.foeMorale < 50 || K.r >= 5)) return; K.m.spoke = true;
    K.act('The Ravens Speak', K2 => {
      const n = K2.m.bank.length, ex = 0;
      for (const b of K2.m.bank) K2.B.buf.push({ ...b, v: b.v * Math.min(2.6, 1.2 + .2 * (K2.r - b.at) + .1 * (K2.m.sk || 0)), from: K2.r + 1, until: K2.r + 2 + b.dur + ex });
      const held = K2.r - (K2.m.lastRel || 0); K2.m.lastRel = K2.r; K2.m.bank = []; K2.m.sk = 0; K2.m.rel += n; K2.silence(1); K2.expose(Math.min(.35, .08 + .05 * held), 2); if (!K2.at(6)) K2.m.done = true; if (K2.at(3)) K2.delayFoe(n); K2.gauge('Counsel kept', 0, 3); return n;
    }, n => n ? `she tells the jarls what they need: ${pl(n, 'held boon')} released at once, and the enemy's next move is known before it is made` : `the ravens tell her the enemy's next move before it is made`);
  },
  sum: K => K.m.rel ? `Released ${pl(K.m.rel, 'boon')} at the right moment` : 'Kept her counsel',
});

// Coinneach — he has seen how this battle ends; he is smiling
defSig('kenneth', {
  name: 'The Doomed Line', icon: '🔮', tag: 'Doomed line', tags: ['sacrifice', 'doom', 'capture'],
  short: 'Coinneach\'s smallest line loses troops each round while strengthening his attacks. When it falls, the enemy\'s strongest move is permanently captured.',
  tiers: {
    1: 'Doom his smallest line. Attacks grow stronger with its remaining troops; sacrifice a tenth of it each round. Its destruction breaks their best move.',
    3: 'While the doomed line stands, enemy morale falls each round.',
    5: 'When the doomed line falls, inflict losses equal to its starting size on the enemy.',
    6: 'After the first doomed line falls, designate another.',
  },
  start(K) { K.m.dooms = 0; K.m.broke = []; },
  round(K) {
    if (!K.m.ln && (K.m.dooms === 0 || (K.at(6) && K.m.dooms === 1))) {
      const ln = LINES.filter(l => K.share(l) >= .06 && l !== K.m.was).sort((x, y) => K.share(x) - K.share(y))[0]; if (!ln) return;
      K.m.ln = ln; K.m.l0 = lineN(K.mine, ln); K.m.dooms++;
      K.act('The Doom Is Spoken', () => ln, l => `he has seen it: his ${l}s will not come home, and they know it`); return;
    }
    if (!K.m.ln) return;
    if (lineN(K.mine, K.m.ln) < K.m.l0 * .25) {
      const ln = K.m.ln, l0 = K.m.l0; K.m.ln = null; K.m.was = ln;
      K.act('As It Was Foreseen', K2 => { const ab = K2.capture('Broken', 99); if (ab) K2.m.broke.push(ab.name); const n = K2.at(5) ? K2.hit(Math.min(.3, l0 / Math.max(1, K2.foeN)), { raw: true }) : 0; return { ab, n }; }, o => `his ${ln}s fall as he saw they would${o.ab ? `; ${o.ab.name} is broken for the battle` : ''}${o.n ? `, and their last blow takes ${fmt(o.n)}` : ''}`);
      return;
    }
    K.sacrifice(.1, K.m.ln); if (K.at(3)) K.shake(3);
  },
  hit(K, e) { if (K.m.ln) scaleKills(K.outgoing(e), 1 + Math.min(.55, 1.8 * K.share(K.m.ln)) * Math.min(1.1, K.pw)); },
  sum: K => K.m.broke.length ? `Foresaw the end of ${pl(K.m.dooms, 'line')}; broke ${K.m.broke.join(', ')}` : K.m.ln ? `His ${K.m.ln}s were still standing` : 'Named no doom',
});

// Gríma — the lava has never come in; it has gone out, toward attackers
defSig('grima', {
  name: 'The Lava Channels', icon: '🌋', tag: 'Steered hazard', tags: ['opening', 'moves', 'sacrifice', 'risk'],
  short: 'Lava flow increases each round. If her side moved last round, it burns the enemy. Otherwise, it burns her own host and its flow halves.',
  tiers: {
    1: 'Gain 1 flow each round. If an allied move fired last round, strike the enemy. Otherwise, sacrifice allied troops and halve the flow.',
    3: 'When defending, lava always flows toward the enemy.',
    5: 'At flow 5, erupt, strike and expose the enemy; reduce flow to 2.',
    6: 'Each eruption grants allied protection for 3 rounds.',
  },
  openName: 'Open the Channels', openText: 'the lava starts to move',
  open(K) { K.m.f = 1; K.m.mv = 0; K.m.er = 0; K.m.burnt = 0; },
  move(K, e) { if (allyAct(K, e)) K.m.mv = K.r + 1; },
  round(K) {
    if (K.m.f == null || K.r < 1) return; K.m.f = Math.min(8, K.m.f + 1);
    const steer = K.m.mv === K.r || (K.at(3) && K.side === 'D');
    if (K.at(5) && K.m.f >= 5 && steer) {
      K.act('Eruption', K2 => { K2.m.er++; K2.m.f = 2; const n = K2.hit(.06); K2.expose(.15, 2); if (K2.at(6)) K2.guard(.15, 3); return n; }, n => `the fire mountain erupts at them: ${fmt(n)}`);
    } else if (steer) K.act('The Lava Runs', K2 => K2.hit(.014 * K2.m.f), n => `the flow (${K.m.f}) runs at the enemy: ${fmt(n)}`, { quiet: true });
    else K.act('The Lava Turns', K2 => { const n = K2.sacrifice(.004 * K2.m.f); K2.m.burnt += n; K2.m.f = Math.max(1, Math.floor(K2.m.f / 2)); return n; }, n => `no one steers it: the lava runs back into her lines (${fmt(n)})`, { quiet: true });
    K.gauge('Flow', K.m.f, 8);
  },
  sum: K => `${pl(K.m.er, 'eruption')}${K.m.burnt ? `, ${fmt(K.m.burnt)} of her own burned` : ''}`,
});

// Ewan — nine glens answer his call; they have never failed to come
defSig('ewan', {
  name: 'Nine Glens Answer', icon: '📯', tag: 'Muster waves', tags: ['summon', 'temporary', 'duration'],
  short: 'From round 2, summon one of nine clans each round for 4 rounds. Enemy moves postpone the next clan by a round.',
  tiers: {
    1: 'One glen a round from round 2 (temporary troops, 4 rounds), nine in all. An enemy move holds the next glen up a round.',
    3: 'A clan arriving while two others remain raises allied morale.',
    5: 'When the ninth clan arrives, all active clans remain until battle ends.',
    6: 'Each clan arrives as the troop type that counters the enemy\'s largest line.',
  },
  start(K) { K.m.g = 0; K.m.held = 0; },
  move(K, e) { if (foeAct(e)) K.m.block = K.r + 1; },
  round(K) {
    if (K.r < 1 || K.m.g >= 9) return;
    if (K.m.block === K.r) { K.m.held++; K.log('📯', 'Held Up on the Road', 'the next glen is late, but coming'); return; }
    const two = 1, COUNTER = { spear: 'archer', archer: 'rider', rider: 'spear', siege: 'rider' }, ln = K.at(6) ? COUNTER[bigLine(K)] : null;
    K.act('A Glen Answers', K2 => {
      let n = 0; for (let i = 0; i < two && K2.m.g < 9; i++) { K2.m.g++; n += K2.summon(.03, 4, `Glen ${K2.m.g}`, ln ? { line: ln } : {}); }
      const fighting = K2.B.pools.filter(p => !p.home && /^Glen /.test(p.label)).map(p => p.label); const uniq = new Set(fighting).size;
      if (K2.at(3) && uniq >= 3) K2.cheer(5);
      if (K2.at(5) && K2.m.g >= 9) for (const p of K2.B.pools) if (/^Glen /.test(p.label)) p.until = 999;
      return n;
    }, n => `glen ${K.m.g} of nine comes over the hill: ${fmt(n)}${K.at(5) && K.m.g >= 9 ? '; the nine stand together to the end' : ''}`);
    K.gauge('Glens', K.m.g, 9);
  },
  sum: K => `${K.m.g} of nine glens came${K.m.held ? ` (${K.m.held} held up)` : ''}`,
});

// Friðgerður — sailed west until the maps ran out, then kept going
const SHORES = [
  ['Driftwood Strand', K => `${fmt(K.summon(.06, 3, 'Strand-folk'))} strand-folk join`],
  ['Seal Rocks', K => `${fmt(K.hit(.04))} caught on the rocks`],
  ['Fog Bank', K => { K.silence(1); K.guard(.15, 2); return 'hidden in fog; their next move goes astray'; }],
  ['Whale Road', K => { K.strike(.4); return 'the host comes ashore at a run'; }],
  ['Black Sand', K => { K.weaken(.2, 2); return 'the enemy bogs down in black sand'; }],
  ['Hot Springs', K => `${fmt(K.raise(.05))} of the wounded recover`],
];
defSig('fridgerd', {
  name: 'Past the Last Map', icon: '🧭', tag: 'Discovery', tags: ['random', 'variety', 'opening'],
  short: 'At the opening and every 3rd round, discover a random shore with one of six effects: allies, rocks, fog, a running start, a hex or recovery.',
  tiers: {
    1: 'Landfall at the opening and every 3rd round, on a random shore of six: allies, rocks, fog, a running start, a hex or recovery.',
    3: 'Each shore can be drawn once until all six are discovered.',
    5: 'After discovering all six shores, the next landfall applies every shore\'s effect.',
    6: 'Each landfall draws two shores and selects the more suitable one.',
  },
  start(K) { K.m.seen = []; K.m.deck = []; },
  openName: 'First Landfall', openText: 'Land on an uncharted shore.',
  open(K) { const s = landfall(K); K.log('🧭', s[0], s[1]); },
  round(K) { if (K.r % 3 === 2) K.act('Landfall', landfall, s => s ? `${s[0]}: ${s[1]}` : 'the shore is empty'); },
  sum: K => `Charted ${new Set(K.m.seen).size} of six shores${K.m.edge ? ', and the one beyond' : ''}`,
});
function landfall(K) {
  if (K.at(5) && !K.m.edge && new Set(K.m.seen).size >= 6) { K.m.edge = true; const parts = SHORES.map(s => s[1](K)); K.form('Beyond the Edge', 'a shore no one has seen'); return ['The Shore No One Has Seen', 'every shore at once']; }
  let i;
  if (K.at(3)) { if (!K.m.deck.length) K.m.deck = [0, 1, 2, 3, 4, 5].filter(j => !K.m.seen.includes(j) || new Set(K.m.seen).size >= 6); if (!K.m.deck.length) K.m.deck = [0, 1, 2, 3, 4, 5]; i = K.m.deck.splice(Math.floor(K.rand() * K.m.deck.length), 1)[0]; }
  else i = Math.floor(K.rand() * 6);
  if (K.at(6)) { const j = Math.floor(K.rand() * 6), want = K.frac < .6 ? [5, 0, 2, 4, 1, 3] : [1, 3, 4, 0, 2, 5]; if (want.indexOf(j) < want.indexOf(i)) { if (K.at(3)) K.m.deck.push(i); i = j; } }
  K.m.seen.push(i); const s = SHORES[i]; return [s[0], s[1](K)];
}

/* ===================== LEGENDARIES ===================== */

// Ásdís — carries a stone from every hold; together they make a mountain
const STONES = { open: 'Dawnhold', move: 'Kaldaholt', mark: 'Hrafnsgil', hex: 'Rúnavík', fallen: 'Cairnmoor', sac: 'Blóðfell', temp: 'Glenmuster', raise: 'Brunnhold', delay: 'Seinagil', strike: 'Hamarsheim', foe: 'Umsátur', long: 'Vetrarhold' };
function deny(K, kind) {
  if (kind === 'foe' || kind === 'move' || kind === 'open') { const ab = K.capture('Stoned', 2); if (ab) K.log('🪨', 'Thrown Stone', `${ab.name} is held under a thrown stone`); }
  else if (kind === 'hex') { if (K.cleanse(9)) K.log('🪨', 'Thrown Stone', 'the curses on her are knocked loose'); }
  else if (kind === 'temp' || kind === 'raise' || kind === 'sac') K.hit(.015);
  else K.expose(.05, 2);
}
function stone(K, kind) {
  if (!K.m.st || K.m.st.has(kind)) return; K.m.st.add(kind); const n = K.m.st.size, need = 5;
  K.log('🪨', `Stone of ${STONES[kind]}`, `set in the heart (${n} of ${need})`); K.gauge('Stones of the holds', n, 12);
  if (K.at(3) && !K.m.mtn) K.hit(.012);
  if (K.at(5)) deny(K, kind);
  if (!K.m.mtn && n >= need) K.act('Mountainheart', K2 => { K2.m.mtn = true; K2.form('The Mountain', 'every hold is in her, and she does not move'); K2.noRout(9); K2.guard(.14, 99); return n; }, x => `${x} stones of the holds become a mountain`);
  else if (K.m.mtn && K.at(6) && (K.m.av = (K.m.av || 0) + 1) <= 3) K.act('Avalanche', K2 => { K2.shake(8); return K2.hit(.05); }, x => `a new stone shakes the mountain: an avalanche takes ${fmt(x)}`);
}
defSig('asdis', {
  name: 'A Stone from Every Hold', icon: '⛰', tag: 'Collection', tags: ['variety', 'transformation', 'all-currencies'],
  short: 'Ásdís collects stones for distinct allied events: openings, moves, marks, hexes, fallen, sacrifices, summons, delays and strikes. Five kinds unlock her Mountain form.',
  tiers: {
    1: 'Collect a stone per distinct allied event type. At 5 types, become the Mountain: rout immunity, increased protection and a strike each round.',
    3: 'Each collected stone also strikes the enemy.',
    5: 'Each new stone blocks that event type for the enemy for 2 rounds: moves held, incoming hexes cleared and arrivals struck.',
    6: 'In Mountain form, each of the next 3 new stone types triggers a heavy strike.',
  },
  start(K) { K.m.st = new Set(); K.m.fall = 0; },
  move(K, e) {
    if (e.ally === false) { if (!e.echo) stone(K, 'foe'); return; }
    if (!e.ally || (e.sig && e.by === K.id)) return;
    stone(K, e.opening ? 'open' : 'move');
  },
  mark: (K, e) => { if (e.ally) stone(K, 'mark'); },
  hex: (K, e) => { if (e.ally) stone(K, 'hex'); },
  sacrifice: (K, e) => { if (e.ally) stone(K, 'sac'); },
  summon: (K, e) => { if (e.ally) stone(K, 'temp'); },
  turn: (K, e) => { if (e.ally) stone(K, 'temp'); },
  raise: (K, e) => { if (e.ally && e.by !== K.id) stone(K, 'raise'); },
  strike: (K, e) => { if (e.ally && e.by !== K.id) stone(K, 'strike'); },
  losses(K) { K.m.fall += K.lost; if (K.m.fall >= .1) stone(K, 'fallen'); },
  round(K) {
    if (K.B.later.some(x => x.K !== K)) stone(K, 'delay');
    if (K.r >= 7) stone(K, 'long');
    if (K.m.mtn) K.act('The Mountain Sheds', K2 => K2.hit(.018), n => `stone slides off the mountain: ${fmt(n)}`, { quiet: true });
  },
  sum: K => K.m.mtn ? `Became the Mountain with ${K.m.st.size} stones` : `${K.m.st.size} stones gathered`,
});

// Hrafnhildur — gave one eye for wisdom, and says it was a bargain
function dueNow(K) {
  const O = K.O, r = K.r;
  return (K.foeS.abil || []).filter(ab => { const t = ab.trig || {}; if (O.captured.has(ab) || ab.fx === 'passive') return false; if (t.at != null) return !O.used.has(ab) && Math.max(0, t.at - (ab.early || 0)) === r; if (t.every) return r >= t.from && (r - t.from) % Math.max(1, t.every - (ab.cd || 0)) === 0; return false; })
    .sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1))[0] || null;
}
defSig('hrafnhildur', {
  name: 'The Bargain of the Eye', icon: '👁‍🗨', tag: 'Paid sight', tags: ['sacrifice', 'refire', 'timing', 'marks'],
  short: 'Three times a battle, when an allied timed move is due, Hrafnhildur sacrifices a few troops. That round, every ordinary allied move fires twice.',
  tiers: {
    1: 'Three times, when an allied timed move is due, sacrifice {.02} of her host. That round, every ordinary allied move fires twice.',
    3: 'Each sight places two marks on the enemy.',
    5: 'Below half strength, sight requires zero sacrificed troops.',
    6: 'Partner signature moves also fire twice during a sighted round.',
  },
  start(K) { K.m.s = 3; K.m.sights = 0; },
  round(K) {
    K.m.sight = false; if (K.m.s <= 0) return;
    if (!ownDue(K)) return;
    K.act('The Eye Is Paid', K2 => { K2.m.s--; K2.m.sights++; K2.m.sight = K2.r; const n = K2.at(5) && K2.frac < .5 ? 0 : K2.sacrifice(.02); if (K2.at(3)) K2.mark(2); return n; }, n => n ? `${fmt(n)} are the price of one round seen whole` : 'the dead pay the price; she sees the round whole');
    K.gauge('Bargains left', K.m.s, 3);
  },
  move(K, e) {
    if (K.m.sight !== K.r || !e.ally || e.echo) return;
    if (!e.sig) { if (K.B.lastAb) K.copyAbility(K.B.lastAb); }
    else if (K.at(6) && K.partner && e.by === K.partner.id && K.B.lastAct && K.B.lastAct.K === K.partner) K.copy(K.B.lastAct, 1);
  },
  sum: K => `${pl(K.m.sights, 'round')} bought with the eye`,
});
function ownDue(K) {
  const B = K.B, r = K.r;
  return (K.S.abil || []).some(ab => { const t = ab.trig || {}; if (ab.fx === 'passive') return false; if (t.at != null) return !B.used.has(ab) && Math.max(0, t.at - (ab.early || 0)) === r; if (t.every) return r >= t.from && (r - t.from) % Math.max(1, t.every - (ab.cd || 0)) === 0; return false; });
}

// Bjarnólfur — the heart of a bear, the beard of one, and on bad days the temper (the Pyrrhic Victor)
defSig('bjarnolf', {
  name: 'The Dear-Bought Field', icon: '🐻', tag: 'Pyrrhic', tags: ['sacrifice', 'transformation', 'no-rout', 'attrition'],
  short: 'Below 60% strength, enter Bear form. His host cannot rout, and each round he sacrifices {.03} of his host to inflict nearly twice as many enemy losses.',
  tiers: {
    1: 'Below 60%: The Bear. No rout; each round he spends some of his own host to kill nearly twice as many of theirs.',
    3: 'In Bear form, reflect half of each round\'s allied losses onto the enemy.',
    5: 'Below 20% allied strength, win immediately if the enemy is below 35%.',
    6: 'Enter Bear form after the first round costing {.10}.',
  },
  start(K) { K.m.spent = 0; K.m.paid = 0; },
  round(K) {
    if (!K.m.bear && (K.frac < .6 || K.m.wake)) K.act('The Bear Wakes', K2 => { K2.m.bear = true; K2.form('The Bear', 'the lord of the high holds stops counting'); K2.holdOn(60); }, 'he stands up like a bear among dogs');
    if (!K.m.bear) return; K.B.noRout = Math.max(K.B.noRout, 1);
    if (K.at(5) && K.frac < .2 && K.foeFrac < .35 && K.once('pyrrhic')) { K.act('The Dear-Bought Field', K2 => K2.win(), 'the field is his; ask later what it cost'); return; }
    K.act('No Count of the Cost', K2 => { const n = K2.sacrifice(.03 * Math.min(1.1, K2.pw)); K2.m.spent += n; const k = K2.hit(Math.min(.3, 1.8 * n / Math.max(1, K2.foeN)), { raw: true }); K2.m.paid += k; return { n, k }; }, o => `${fmt(o.n)} of his own thrown in; ${fmt(o.k)} of theirs go down with them`, { quiet: true });
  },
  losses(K) {
    if (K.at(6) && !K.m.bear && K.lost >= .1 * Math.min(1, K.pw)) K.m.wake = true;
    if (K.at(3) && K.m.bear && K.lost > 0) { const k = K.hit(Math.min(.2, .4 * K.lost * K.B.start / Math.max(1, K.foeN)), { raw: true }); K.m.paid += k; }
  },
  sum: K => K.m.bear ? `The Bear spent ${fmt(K.m.spent)} and took ${fmt(K.m.paid)}` : 'The Bear slept',
});

// Máiri — the highland storms follow her; sometimes she leads them
defSig('mairi', {
  name: 'The Storm Follows Her', icon: '⛈', tag: 'Storm engine', tags: ['moves', 'all-moves', 'silence', 'transformation'],
  short: 'Each move by either side builds storm and calls delayed lightning onto the enemy. At full storm, enter the Eye, smother two enemy moves and charge.',
  tiers: {
    1: 'Every move adds 1 storm and calls lightning next round. At 7 storm, enter the Eye, smother 2 enemy moves and charge.',
    3: 'Enemy moves call two lightning strikes onto their own host.',
    5: 'If their strongest move is about to fire and storm is at 5, enter the Eye immediately.',
    6: 'Each Eye detonates pending enemy effects on them. With zero pending effects, capture their next timed move for 2 rounds.',
  },
  start(K) { K.m.s = 0; K.m.bolts = 0; K.m.eyes = 0; },
  move(K, e) { if (e.sig && e.by === K.id) return; if (e.side == null) return; K.m.s = Math.min(20, K.m.s + 1); K.m.bolts += (e.ally === false && K.at(3)) ? 2 : 1; },
  round(K) {
    if (K.m.bolts > 0) { const b = Math.min(8, K.m.bolts); K.m.bolts = 0; K.act('Lightning', K2 => K2.hit(.012 * b), n => `${pl(b, 'bolt')} out of the storm: ${fmt(n)}`, { quiet: true }); }
    const lead = K.at(5) && K.m.s >= 5 && dueNow(K) && dueNow(K) === strongest(K);
    if (K.m.s >= 7 || lead) K.act('The Eye of the Storm', K2 => {
      K2.m.eyes++; K2.m.s = 0; K2.silence(2); K2.strike(.45); const n = K2.hit(.06);
      if (K2.at(6)) { if (!K2.m.th) { K2.m.th = true; K2.form('Thunderhead', 'the storm will not calm now'); } const due = K2.O.later.length; if (due) { K2.O.later.length = 0; K2.hit(Math.min(.2, .03 * due)); K2.log('⛈', 'Detonated', `${pl(due, 'pending effect')} blow up in their hands`); } else K2.capture('Struck by lightning', 2, null, null, list => list.filter(a => a.trig && (a.trig.at != null || a.trig.every)).sort((x, y) => y.p * (y.pw || 1) - x.p * (x.pw || 1))[0] || null); }
      return n;
    }, n => `the storm goes still and she rides through the eye: ${fmt(n)}`);
    K.gauge('Storm', Math.min(7, K.m.s), 7);
  },
  sum: K => `${pl(K.m.eyes, 'eye')} of the storm`,
});

// Stígandr — the mountain gives him whatever he asks
const GIFTS = [
  ['The Deep Veins Open', K => K.frac < .55 && K.B.raised < K.B.start * .45, K => `${fmt(K.raise(.07))} come back up out of the deep`],
  ['Clean Ore', K => K.B.buf.some(b => b.hex && live(b, K.r)), K => `${pl(K.reflectHexes(), 'curse')} thrown back from clean ore`],
  ['Hearthstone', K => K.morale < 45, K => { K.cheer(K.p(20)); return 'the mountain warms the host'; }],
  ['Their Gold Is Ours', K => boonsOf(K.O.buf, K.r).length > 0, K => K.steal() ? 'their boon is dug out from under them' : 'nothing found'],
  ['Veins Run Fast', K => K.B.later.length > 0, K => { const n = K.hasten(1); K.amplify(.3); return `${pl(n, 'pending effect')} come sooner and stronger`; }],
  ['Ore-fall', K => true, K => `${fmt(K.hit(.04))} buried under falling ore`],
];
defSig('stigandr', {
  name: 'The Mountain Gives', icon: '💎', tag: 'Ore economy', tags: ['resource', 'adaptive', 'raise', 'steal', 'delay'],
  short: 'Stígandr gathers ore each round, with extra ore from siege. He spends it on situational gifts: raising fallen, cleansing hexes, morale, stealing boons, hastening or a strike.',
  tiers: {
    1: 'Gain 1 ore per round, plus 1 with 10%+ siege. Buy the gift best suited to the battle whenever affordable. Each gift increases the price.',
    3: 'When he can afford two gifts, buy two different gifts together.',
    5: 'Below 30% strength, spend all available ore at half price.',
    6: 'When ore is insufficient, sacrifice allied troops to pay for a gift.',
  },
  start(K) { K.m.o = 1; K.m.price = 2; K.m.gifts = []; },
  round(K) {
    K.m.o += 1 + (K.share('siege') >= .1 ? 1 : 0);
    const lode = K.at(5) && K.frac < .3 && !K.m.lode; if (lode) K.m.lode = true;
    let asks = 0, max = lode ? 6 : K.at(3) ? 2 : 1; const used = new Set();
    while (asks < max) {
      const price = lode ? Math.ceil(K.m.price / 2) : K.m.price;
      if (K.m.o < price && K.at(6) && asks === 0 && K.frac > .2 && price - K.m.o <= 3 && (GIFTS.find(x => x[1](K)) || [])[0] !== 'Ore-fall') { const n = K.sacrifice(.015 * (price - K.m.o)); K.m.o = price; K.m.blood = (K.m.blood || 0) + n; K.log('💎', 'Blood for Ore', `${fmt(n)} go down into the deep in payment`); }
      if (K.m.o < price) break;
      const g = GIFTS.find(x => !used.has(x[0]) && x[1](K)); if (!g) break;
      used.add(g[0]); K.m.o -= price; K.m.price++; asks++;
      K.act(g[0], g[2], t => t, { icon: '💎' }); K.m.gifts.push(g[0]);
    }
    K.gauge('Ore', K.m.o);
  },
  sum: K => K.m.gifts.length ? `The mountain gave ${K.m.gifts.length}: ${[...new Set(K.m.gifts)].slice(0, 3).join(', ')}` : 'Asked the mountain for nothing',
});

})();
