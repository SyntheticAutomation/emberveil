/* =====================================================================
   EMBERVEIL: signature engine
   Every commander's signature is a "kit": hooks that run inside battle() and
   act through one shared vocabulary (strikes, delays, marks, hexes, fallen,
   temporary troops, turncoats, silences, captures, thefts, copies, forms,
   morale, rout and wipe-out guards). Kits on both sides of a battle, and
   both commanders of a pair, see the same events, so they interact.

   kit = { name, icon, tag, short, tiers: {1,3,5,6}, tags: [], hooks... }
     hooks: start(K) · open(K) (a battle-opening act, can be fired again)
            round(K) · move(K, e) · strike(K, e) · losses(K, e) · rout(K, e)
            mark(K, e) · summon(K, e) · sacrifice(K, e) · end(K)
   Text tokens: {.30} = 30% scaled by the kit's power; {3} = a plain number.
   ===================================================================== */
const SIG_KITS = {};
function defSig(id, kit) { SIG_KITS[id] = kit; }
const sigKit = id => SIG_KITS[id] || null;
let BRNG = () => Math.random();         // battle randomness; seeded when a side carries .seed (late-bound so seeded() wrappers reach it)
const SIG_CAP = { perRound: 4, depth: 3, raise: .5, inv: 2, turn: .25, summon: .6 };

// ---- text ----
function sigFmt(s, pw = 1) {
  if (typeof s === 'function') s = s(pw);
  return String(s || '').replace(/\{\.(\d+)\}/g, (_, d) => Math.round(+('.' + d) * pw * 100) + '%').replace(/\{(\d+(?:\.\d+)?)\}/g, '$1');
}
// which tiers are open at a star count
const sigTierOpen = (tier, stars) => (stars || 1) >= +tier;

// ---- one battle's signature controller ----
function sigBattle(A, D, BA, BD, a, d, A0, D0, log) {
  const kits = [];
  const sideRT = (S, B, me, them, start, themStart, side) => {
    Object.assign(B, { away: [], awayT: {}, marks: 0, silence: 0, captured: new Map(), later: [], pools: [], fallen: 0, slain: 0, moves: 0, movesR: 0, raised: 0, invUsed: 0, inv: -1, hold: -1, noRout: 0, sgWin: false, forms: {}, flags: {}, lastAct: null, side, me, them, start, themStart, S });
  };
  sideRT(A, BA, a, d, A0, D0, 'A'); sideRT(D, BD, d, a, D0, A0, 'D');
  const ctl = { kits, r: 0, log, depth: 0, BA, BD, a, d, gone: { A: 0, D: 0 }, leaving: {} };
  const add = (S, B, O, id, primary) => {
    if (S.sigOnly && S.sigOnly !== id) return;
    const kit = sigKit(id), c = typeof cmdState === 'function' ? cmdState(id) : null, def = cmdDef(id); if (!kit || !def) return;
    const stars = S.sigStars && S.sigStars[id] || (c ? c.stars || 1 : (S.sigStars0 || 1));
    let pw = c && typeof abilityPower === 'function' ? abilityPower(id, { road: 'sig' }, primary) : (primary ? 1 : .6);
    if (S.sigPw) pw *= S.sigPw;
    const asc = c && typeof ascChoice === 'function' ? ascChoice(c.tal) : null; if (asc) pw *= 1.25;
    const K = sigK(ctl, { id, kit, def, by: def.name.split(' ')[0], S, B, O, primary, stars, pw, side: B.side });
    if (asc) K.asc = asc.name; kits.push(K);
  };
  for (const [S, B, O] of [[A, BA, BD], [D, BD, BA]]) {
    if (S.sigOff) continue;
    if (S.cmd && S.cmd !== 'ai') add(S, B, O, S.cmd, true);
    if (S.cmd2 && S.cmd2 !== S.cmd && S.cmd2 !== 'ai') add(S, B, O, S.cmd2, false);
  }
  if (!kits.length) return null;
  for (const B of [BA, BD]) { const side = B.side;
    B.sgMove = (ab, echo) => { B.moves++; B.movesR++; B.lastAb = echo ? B.lastAb : ab; ctl.emit('move', { side, sig: false, by: ab.byId || null, label: ab.name, echo: !!echo, opening: !!(ab.trig && ab.trig.at === 0), fx: ab.fx }); };
    B.sgRout = () => ctl.rout(side);
    B.sgSmother = ab => ctl.emit('smother', { side, sig: false, label: ab.name }); }
  ctl.emit = (ev, e, onlySide) => {
    if (ctl.depth >= SIG_CAP.depth) return false;
    ctl.depth++; let ret = false;
    try { for (const K of kits) { if (onlySide && K.side !== onlySide) continue; const h = K.kit[ev]; if (!h) continue; const ee = e ? { ...e, ally: e.side ? e.side === K.side : undefined } : {}; if (h.call(K.kit, K, ee)) ret = true; } }
    catch (err) { if (typeof console !== 'undefined') console.warn('signature', err); }
    ctl.depth--; return ret;
  };
  // ---- the battle calls these ----
  ctl.begin = () => { ctl.r = 0; for (const K of kits) { K.actsR = 0; if (K.kit.start) safe(() => K.kit.start(K)); if (K.kit.open) K.openAct(false); } };
  ctl.round = r => {
    ctl.r = r; for (const K of kits) K.actsR = 0; BA.movesR = 0; BD.movesR = 0;
    for (const B of [BA, BD]) {
      const due = B.later.filter(x => x.at <= r); B.later = B.later.filter(x => x.at > r);
      for (const x of due) { const K = x.K, f0 = K.fired, l0 = ctl.log.length; safe(() => x.fn(K, x)); if (K.fired === f0) ctl.log.splice(l0, 0, { r: ctl.r, side: K.side, by: K.by, name: x.label, fx: 'clock', icon: x.icon || '⏳', text: typeof x.text === 'function' ? '' : x.text || '', sigId: K.id }); }
    }
    ctl.emit('round', { r });
  };
  // incoming kills before they land: invulnerability, redirects, kit tweaks
  ctl.hit = (kd, ka) => {
    for (const [B, kk] of [[BA, ka], [BD, kd]]) {
      if (B.inv === ctl.r) for (const k in kk) kk[k] = 0;
    }
    ctl.emit('hit', { kd, ka });
  };
  ctl.after = (preA, preD) => {
    for (const [B, me, pre] of [[BA, a, preA], [BD, d, preD]]) {
      // temporary troops share their type's losses
      for (const p of B.pools) { const k = p.k; p.n = pre[k] > 0 ? p.n * Math.min(1, me[k] / pre[k]) : 0; }
      const lost = Math.max(0, sum(pre) - sum(me)); B.fallen += lost; B.other.slain += lost; B.lostR = lost;
      // pools whose time is up leave the field (not a loss: morale does not count them)
      ctl.leaving = {}; let gone = 0;
      for (const p of B.pools.filter(p => p.until <= ctl.r + 1)) gone += poolLeave(ctl, B, p);
      B.pools = B.pools.filter(p => !p.gone); ctl.gone[B.side] = gone;
      for (const g of Object.values(ctl.leaving)) if (g.n >= 1) kitLog(ctl, g.K, g.home ? '⇆' : '◌', g.label + (g.home ? ' · return' : ' · fade'), `${fmt(Math.round(g.n))} ${g.home ? 'go back to their own lines' : 'are gone'}`, 'sig');
      // withdrawn troops come back
      for (const w of B.away.filter(w => w.at <= ctl.r + 1)) { B.me[w.k] = (B.me[w.k] || 0) + w.n; B.awayT[w.k] -= w.n; w.back = true; ctl.gone[B.side] -= w.n; }
      B.away = B.away.filter(w => !w.back);
    }
    ctl.emit('losses', { r: ctl.r, lostA: BA.lostR, lostD: BD.lostR });
    for (const B of [BA, BD]) for (const [ab, c] of B.captured) if (c.until <= ctl.r + 1 || (c.free && c.free(B.other))) { B.captured.delete(ab); kitLog(ctl, c.K, '⛓', c.label + ' · freed', c.freeText || 'the captive is recovered', 'sig'); }
  };
  ctl.rout = side => { const B = side === 'A' ? BA : BD; if (B.noRout > 0) { B.noRout--; B.morale = Math.max(B.morale, 25); return true; } return ctl.emit('rout', { side }, side); };
  ctl.holds = side => { const B = side === 'A' ? BA : BD, me = side === 'A' ? a : d; return B.hold >= ctl.r && sum(me) > 0; };
  ctl.forced = () => BA.sgWin ? 'A' : BD.sgWin ? 'D' : null;
  ctl.end = () => {
    for (const B of [BA, BD]) { for (const p of B.pools) poolLeave(ctl, B, p, true); B.pools = []; for (const w of B.away) B.me[w.k] = (B.me[w.k] || 0) + w.n; B.away = []; B.awayT = {}; }
    ctl.emit('end', {});
    return kits.map(K => ({ id: K.id, side: K.side, by: K.by, name: K.kit.name, icon: K.kit.icon || '✦', primary: K.primary, stars: K.stars, fired: K.fired, form: K.formName || null, asc: K.asc || null, meter: K.meter || null, stats: K.stats, moments: K.moments.slice(0, 4), sum: K.kit.sum ? safe(() => K.kit.sum(K)) : null }));
  };
  return ctl;
}
const safe = f => { try { return f(); } catch (e) { if (typeof console !== 'undefined') console.warn('signature', e); return null; } };
function kitLog(ctl, K, icon, name, text, fx = 'sig') { ctl.log.push({ r: ctl.r, side: K.side, by: K.by, name, fx, icon, text, sigId: K.id }); }
// a pool of temporary troops leaves: summoned ones vanish, turncoats go home (or desert)
function poolLeave(ctl, B, p, final) {
  if (p.gone) return 0; p.gone = true; const n = Math.min(B.me[p.k] || 0, p.n); if (n <= 0) return 0;
  B.me[p.k] = Math.max(0, B.me[p.k] - n); if (p.home && !final) B.them[p.k] = (B.them[p.k] || 0) + n;
  if (!final && p.K) { const key = p.K.id + '|' + p.label + '|' + !!p.home; const g = ctl.leaving[key] || (ctl.leaving[key] = { K: p.K, label: p.label, home: p.home, n: 0 }); g.n += n; }
  return n;
}

// ---- the kit's handle: everything a signature can do ----
function sigK(ctl, o) {
  const K = { ...o, ctl, m: {}, fired: 0, actsR: 0, stats: { dmg: 0, kills: 0, saved: 0, raised: 0, summoned: 0, turned: 0, hexed: 0, smothered: 0, stolen: 0, copied: 0, marks: 0, morale: 0, sacrificed: 0 }, moments: [], formName: null };
  const B = K.B, O = K.O;
  Object.defineProperties(K, {
    r: { get: () => ctl.r },
    mine: { get: () => B.me }, theirs: { get: () => B.them },
    n: { get: () => sum(B.me) }, foeN: { get: () => sum(B.them) },
    frac: { get: () => sum(B.me) / Math.max(1, B.start) }, foeFrac: { get: () => sum(B.them) / Math.max(1, B.themStart) },
    morale: { get: () => B.morale }, foeMorale: { get: () => O.morale },
    lost: { get: () => (B.lostR || 0) / Math.max(1, B.start) }, foeLost: { get: () => (O.lostR || 0) / Math.max(1, B.themStart) },
    fallen: { get: () => B.fallen }, slain: { get: () => B.slain }, moves: { get: () => B.moves }, foeMoves: { get: () => O.moves },
    away: { get: () => B.away.reduce((s, w) => s + w.n, 0) },
    marks: { get: () => O.marks }, pending: { get: () => B.later.length }, temp: { get: () => B.pools.reduce((s, p) => s + p.n, 0) },
    partner: { get: () => ctl.kits.find(x => x.side === K.side && x !== K) || null },
    foeKits: { get: () => ctl.kits.filter(x => x.side !== K.side) },
    tier: { get: () => K.stars },
  });
  Object.assign(K, {
    p: v => v * K.pw,                     // a number scaled by power
    t0: X => (X.abDone === ctl.r ? ctl.r + 1 : ctl.r),   // first round a new buff on side X can count
    rand: () => BRNG(),
    at: s => K.stars >= s,
    log: (icon, name, text, fx) => kitLog(ctl, K, icon || K.kit.icon, name || K.kit.name, text, fx || 'sig'),
    moment: t => { if (K.moments.length < 6) K.moments.push(`R${ctl.r + 1}: ${t}`); },
    // --- an act: a move that counts, can be smothered, copied and answered ---
    act: (label, fn, text, o2 = {}) => {
      if (!o2.echo && B.silence > 0 && !o2.unstoppable) { B.silence--; K.log('🤐', label + ' · smothered', 'the move is smothered before it lands', 'sig'); ctl.emit('smother', { side: K.side, label }); return false; }
      if (K.actsR >= SIG_CAP.perRound) return false;
      K.actsR++; K.fired++; B.moves++; B.movesR++;
      const res = safe(() => fn(K)); K.log(o2.icon, label + (o2.echo ? ' · again' : ''), typeof text === 'function' ? text(res) : text || '', 'sig');
      B.lastAct = { K, label, fn, text, icon: o2.icon, echo: !!o2.echo }; if (!o2.quiet) K.moment(label + (o2.echo ? ' (again)' : ''));
      ctl.emit('move', { side: K.side, sig: true, by: K.id, label, echo: !!o2.echo, opening: !!o2.opening });
      return res == null ? true : res;
    },
    openAct: echo => K.kit.open ? K.act(K.kit.openName || K.kit.name, K2 => K.kit.open(K2, !!echo), K.kit.openText || '', { echo, opening: true }) : false,
    // --- force ---
    strike: (v, label) => { const f = K.t0(B); B.buf.push({ k: 'atk', v: K.p(v), from: f, until: f + 1, src: K.id }); K.stats.dmg += v; ctl.emit('strike', { side: K.side, by: K.id, v }); return v; },
    rally: (v, dur = 2) => { const f = K.t0(B); B.buf.push({ k: 'atk', v: K.p(v), from: f, until: f + dur, src: K.id }); return v; },
    guard: (v, dur = 2) => { const f = K.t0(B); B.buf.push({ k: 'guard', v: K.p(v), from: f, until: f + dur, src: K.id }); return v; },
    // direct losses to the enemy now (a fraction of their current host), spread over their troop types
    hit: (frac, o2 = {}) => {
      const tot = sum(B.them); if (tot <= 0) return 0; const f = Math.min(.35, o2.raw ? frac : K.p(frac)); let n = 0;
      const only = o2.line ? TT.filter(t => TROOPS[t].line === o2.line && B.them[t] > 0) : null;
      const pool = only && only.length ? only : TT; const ptot = pool.reduce((s, t) => s + (B.them[t] || 0), 0);
      for (const t of pool) { const x = (B.them[t] || 0) * f * tot / Math.max(1, ptot); const k = Math.min(B.them[t] || 0, x); B.them[t] -= k; n += k; }
      O.fallen += n; B.slain += n; K.stats.kills += n; ctl.emit('strike', { side: K.side, by: K.id, n, direct: true }); return Math.round(n);
    },
    // --- hexes on the enemy ---
    weaken: (v, dur = 2) => { const f = K.t0(O); O.buf.push({ k: 'weak', v: K.p(v), from: f, until: f + dur, src: K.id, hex: 1 }); K.stats.hexed++; ctl.emit('hex', { side: K.side, by: K.id, kind: 'weak' }); return v; },
    expose: (v, dur = 2) => { const f = K.t0(O); O.buf.push({ k: 'expose', v: K.p(v), from: f, until: f + dur, src: K.id, hex: 1 }); K.stats.hexed++; ctl.emit('hex', { side: K.side, by: K.id, kind: 'expose' }); return v; },
    hexes: () => O.buf.filter(b => b.hex && b.from <= ctl.r && b.until > ctl.r).length + (O.silence > 0 ? 1 : 0) + O.captured.size + (O.marks > 0 ? 1 : 0),
    cleanse: (n = 9) => { let c = 0; B.buf = B.buf.filter(b => { if (b.hex && b.until > ctl.r && c < n) { c++; return false; } return true; }); return c; },
    // turn the enemy's hexes on you into their own medicine
    reflectHexes: () => { let c = 0; for (const b of B.buf) if (b.hex && b.until > ctl.r) { O.buf.push({ ...b, from: ctl.r, src: K.id }); b.until = ctl.r; c++; } return c; },
    mark: n => { O.marks += n; K.stats.marks += n; ctl.emit('mark', { side: K.side, by: K.id, n }); return O.marks; },
    spendMarks: (max = 99) => { const n = Math.min(max, O.marks); O.marks -= n; return n; },
    silence: n => { O.silence += n; K.stats.hexed++; ctl.emit('hex', { side: K.side, by: K.id, kind: 'silence' }); },
    // take one enemy ability out of the fight until a condition frees it (or `rounds` pass)
    capture: (label, rounds, free, freeText, pick) => {
      const list = (K.foeS.abil || []).filter(ab => !O.captured.has(ab) && ab.fx !== 'passive' && !(ab.trig && ab.trig.at != null && (O.used.has(ab) || ab.trig.at < ctl.r)) && !(ab.trig && (ab.trig.below || ab.trig.enemyBelow) && O.used.has(ab))); const ab = pick ? pick(list) : list.sort((x, y) => (y.p * (y.pw || 1)) - (x.p * (x.pw || 1)))[0];
      if (!ab) return null; O.captured.set(ab, { until: ctl.r + rounds, free, freeText, K, label }); K.stats.hexed++; ctl.emit('hex', { side: K.side, by: K.id, kind: 'capture' }); return ab;
    },
    // the best active enemy boon becomes yours
    steal: () => {
      const live = O.buf.filter(b => !b.hex && (b.k === 'atk' || b.k === 'guard') && b.until > ctl.r).sort((x, y) => y.v - x.v)[0];
      if (!live) return null; O.buf.splice(O.buf.indexOf(live), 1); B.buf.push({ ...live, from: ctl.r, src: K.id, stolen: 1 }); K.stats.stolen++; return live;
    },
    // --- the living and the dead ---
    raise: frac => {
      const room = Math.max(0, B.start * SIG_CAP.raise - B.raised); let n = 0;
      for (const t of TT) { const gone = Math.max(0, (B.t0[t] || 0) - B.me[t] - (B.awayT[t] || 0)); const back = Math.min(gone * Math.min(.6, K.p(frac)), room - n); if (back > 0) { B.me[t] += back; n += back; } }
      B.raised += n; K.stats.raised += n; ctl.emit('raise', { side: K.side, by: K.id, n }); return Math.round(n);
    },
    summon: (frac, rounds, label, o2 = {}) => {
      const cap = B.start * SIG_CAP.summon - B.pools.filter(p => !p.home).reduce((s, p) => s + p.n, 0); const want = Math.min(cap, B.start * (o2.raw ? frac : K.p(frac)));
      if (want <= 0) return 0; const types = o2.line ? TT.filter(t => TROOPS[t].line === o2.line && (B.t0[t] || 0) > 0) : TT.filter(t => (B.t0[t] || 0) > 0);
      const tsum = types.reduce((s, t) => s + (B.t0[t] || 0), 0) || 1; let n = 0;
      for (const t of (types.length ? types : ['spear'])) { const x = want * ((B.t0[t] || 0) / tsum || 1); B.me[t] = (B.me[t] || 0) + x; B.pools.push({ k: t, n: x, until: ctl.r + rounds, label: label || K.kit.name, K }); n += x; }
      K.stats.summoned += n; ctl.emit('summon', { side: K.side, by: K.id, n }); return Math.round(n);
    },
    // enemy troops change sides for a while
    turn: (frac, rounds, label, o2 = {}) => {
      const room = B.themStart * SIG_CAP.turn - (B.turnedTot || 0); const f = Math.min(.3, o2.raw ? frac : K.p(frac)); let n = 0;
      for (const t of TT) { const x = Math.min((B.them[t] || 0) * f, Math.max(0, room - n)); if (x <= 0) continue; B.them[t] -= x; B.me[t] = (B.me[t] || 0) + x; B.pools.push({ k: t, n: x, until: ctl.r + rounds, label: label || K.kit.name, K, home: !o2.desert }); n += x; }
      B.turnedTot = (B.turnedTot || 0) + n; K.stats.turned += n; ctl.emit('turn', { side: K.side, by: K.id, n }); return Math.round(n);
    },
    sacrifice: (frac, line) => {
      let n = 0; for (const t of TT) { if (line && TROOPS[t].line !== line) continue; const x = (B.me[t] || 0) * Math.min(.5, frac); B.me[t] -= x; n += x; }
      B.fallen += n; K.stats.sacrificed += n; ctl.emit('sacrifice', { side: K.side, by: K.id, n }); return Math.round(n);
    },
    // --- morale ---
    // troops leave the field for a while (not a loss) and come back on their own; call from round/open hooks
    withdraw: (frac, rounds, line) => { let n = 0; for (const t of TT) { if (line && TROOPS[t].line !== line) continue; const x = (B.me[t] || 0) * Math.min(.6, frac); if (x <= 0) continue; B.me[t] -= x; B.awayT[t] = (B.awayT[t] || 0) + x; B.away.push({ k: t, n: x, at: ctl.r + Math.max(1, rounds), by: K.id }); n += x; } return Math.round(n); },
    recall: () => { let n = 0; for (const w of B.away) if (w.by === K.id) { B.me[w.k] = (B.me[w.k] || 0) + w.n; B.awayT[w.k] -= w.n; n += w.n; w.back = true; } B.away = B.away.filter(w => !w.back); return Math.round(n); },
    cheerFoe: v => { O.morale = Math.min(100, O.morale + v); },
    cheer: v => { B.morale = Math.min(100, B.morale + v); K.stats.morale += v; },
    shake: v => { O.morale = Math.max(-1, O.morale - K.p(v)); K.stats.morale += K.p(v); ctl.emit('hex', { side: K.side, by: K.id, kind: 'morale' }); },
    noRout: (n = 1) => { B.noRout += n; },
    holdOn: rounds => { B.hold = Math.max(B.hold, ctl.r + rounds); },
    untouchable: () => { if (B.invUsed >= SIG_CAP.inv) return false; B.invUsed++; B.inv = ctl.r; return true; },
    win: () => { B.sgWin = true; },
    // --- time ---
    later: (rounds, fn, label, text, icon) => { const x = { at: ctl.r + Math.max(1, rounds), fn, label: label || K.kit.name, text, icon, K, amp: 1 }; B.later.push(x); return x; },
    hasten: (n = 1) => { for (const x of B.later) x.at = Math.max(ctl.r + 1, x.at - n); return B.later.length; },
    amplify: v => { for (const x of B.later) x.amp += v; return B.later.length; },
    delayFoe: n => { let c = 0; for (const x of O.later) { const k = Math.min(n, 3 - (x.pushed || 0)); if (k > 0) { x.at += k; x.pushed = (x.pushed || 0) + k; c++; } } return c; },   // no effect is pushed back more than 3 rounds in all
    // --- other moves ---
    copyAbility: ab => { if (!ab) return false; (B.refire = B.refire || []).push(ab); K.stats.copied++; return true; },
    copy: (act, mult = 1) => { if (!act || act.echo || act.K === K && act.label === K.m._lastCopy) return false;   // echoes are never echoed again
      K.stats.copied++; const save = act.K.pw; act.K.pw = save * mult; K.m._lastCopy = act.label; const r = act.K.act(act.label, act.fn, act.text, { echo: true, icon: act.icon }); act.K.pw = save; return r; },
    refireOpeners: () => {
      if ((B.refired = (B.refired || 0) + 1) > 2) return 0;   // a side re-fires its openers at most twice a battle
      let n = 0; for (const ab of (K.S.abil || [])) if (ab.trig && ab.trig.at === 0 && ab.fx !== 'passive') { B.refire = B.refire || []; B.refire.push(ab); n++; }
      for (const X of ctl.kits) if (X.side === K.side && X.kit.open && X !== K) { X.openAct(true); n++; }
      return n;
    },
    form: (name, text) => { K.formName = name; B.forms[K.id] = name; K.log('✧', name, text || '', 'sig'); K.moment(name); },
    duel: (edge = 1) => { const foe = Math.max(.5, (K.foeS.abil || []).reduce((s, ab) => Math.max(s, ab.pw || 1), 0) || 1); return K.rand() < Math.min(.9, Math.max(.1, .5 * (K.pw * edge) / foe + .25)); },
    lines: () => LINES.filter(l => TT.some(t => TROOPS[t].line === l && (B.me[t] || 0) > 0)).length,
    share: line => { const n = sum(B.me); return n > 0 ? TT.reduce((s, t) => s + (TROOPS[t].line === line ? B.me[t] || 0 : 0), 0) / n : 0; },
    foeShare: line => { const n = sum(B.them); return n > 0 ? TT.reduce((s, t) => s + (TROOPS[t].line === line ? B.them[t] || 0 : 0), 0) / n : 0; },
    // incoming/outgoing kills inside a hit hook (objects you may scale or move between troop types)
    incoming: e => K.side === 'A' ? e.ka : e.kd, outgoing: e => K.side === 'A' ? e.kd : e.ka,
    // the enemy's next timed move: { ab, at } (round index) or null
    foeNext: () => { let best = null; for (const ab of (K.foeS.abil || [])) { const t = ab.trig || {}; let at = null; if (t.at != null && t.at > ctl.r && !O.used.has(ab)) at = t.at; else if (t.every) { const e = Math.max(1, t.every); at = ctl.r < t.from ? t.from : ctl.r + (e - ((ctl.r - t.from) % e)); } if (at != null && (!best || at < best.at)) best = { ab, at }; } return best; },
    rest: () => { B.fatigueOff = true; },
    gauge: (label, n, max) => { K.meter = { label, n: Math.round(n), max: max || null }; },
    once: key => { if (K.m['once_' + key]) return false; K.m['once_' + key] = true; return true; },
  });
  K.foeS = K.B === ctl.BA ? ctl.BD.S : ctl.BA.S;
  return K;
}

/* ---------- reading a kit for the interface ---------- */
function sigDescribe(id, stars = 1, pw = 1) {
  const k = sigKit(id); if (!k) return null;
  const tiers = Object.keys(k.tiers || {}).map(t => ({ at: +t, text: sigFmt(k.tiers[t], pw), open: stars >= +t }));
  return { name: k.name, icon: k.icon || '✦', tag: k.tag || '', short: sigFmt(k.short, pw), tiers, tags: k.tags || [], say: k.say || '' };
}
