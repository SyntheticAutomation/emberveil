// Emberveil balance harness (load with: eval(await (await fetch('/tools/simlib.js')).text()) inside tools/cdp.py)
window.SIM = (() => {
  const ARMIES = {
    mixed: { spear: 3000, archer: 3000, rider: 2500, siege: 500 },
    infantry: { spear: 8000, archer: 1000 },
    archers: { archer: 7000, spear: 2000 },
    cavalry: { rider: 7000, spear: 2000 },
    siege: { siege: 3000, spear: 4000, archer: 2000 },
  };
  const FOES = {
    camp: (k, lvl = 20) => { const D = makeSide('camp', scale(ARMIES.mixed, k), null); D.abil = campAbilities(lvl); return D; },
    horde: (k) => { const D = makeSide('camp', scale({ spear: 6000, rider: 3000 }, k), null); D.abil = campAbilities(40); return D; },
    archers: (k) => { const D = makeSide('camp', scale({ archer: 6000, spear: 3000 }, k), null); D.abil = campAbilities(10); return D; },
    warlord: (k) => { const D = makeSide('camp', scale(ARMIES.mixed, k), null); D.abil = warlordAbilities('Warlord', 12); return D; },
    city: (k) => { const D = makeSide('camp', scale(ARMIES.mixed, k), null); D.isCity = true; D.abil = cityAbilities(12); D.def *= 1.4; return D; },
  };
  function scale(t, k) { const o = {}; for (const x in t) o[x] = Math.round(t[x] * k); return o; }
  // put commanders on the roster for the length of fn (stars, level), then restore
  function withCmds(list, fn) {
    const saved = G.cmds.map(c => ({ ...c })), had = new Set(G.cmds.map(c => c.id));
    try {
      for (const x of list) { if (!x || !x.id) continue; let c = G.cmds.find(c => c.id === x.id); if (!c) { c = { id: x.id, level: 1, xp: 0, busy: false, stars: 1, tal: {}, builds: [], asc: 0, talV: 5 }; G.cmds.push(c); } c.stars = x.stars || 3; c.level = x.level || 30; c.tal = {}; c.busy = false; }
      return fn();
    } finally { G.cmds = G.cmds.filter(c => had.has(c.id)); for (const c of G.cmds) Object.assign(c, saved.find(s => s.id === c.id)); }
  }
  // one battle; o: { army, foe, k, seed, sigOff, stars, level, oldSigOff }
  function fight(lead, second, o = {}) {
    const A = makeSide('you', scale(ARMIES[o.army || 'mixed'], 1), lead || null, second || null);
    if (o.sigOff) { A.sigOff = true; if (A.abil) A.abil = A.abil.filter(ab => !ab.sig); }
    if (o.only) A.sigOnly = o.only;
    if (o.oldOnly && A.abil) A.abil = A.abil.filter(ab => !ab.sig || ab.byId === lead);
    A.seed = o.seed;
    const D = FOES[o.foe || 'camp'](o.k || 1);
    return battle(A, D);
  }
  // n seeded battles; returns win rate, survivors, rounds, signature activations
  function series(lead, second, o = {}, n = 100) {
    let w = 0, surv = 0, rounds = 0, fired = 0, comeback = 0;
    for (let i = 0; i < n; i++) {
      const r = fight(lead, second, { ...o, seed: (o.seed0 || 1) * 7919 + i });
      if (r.win) w++; surv += sum(r.a1) / Math.max(1, sum(r.a0)); rounds += r.rounds;
      if (r.sig) fired += r.sig.filter(s => s.side === 'A').reduce((s, x) => s + x.fired, 0);
      if (r.win && r.tl.some(p => p[0] / r.tl[0][0] < p[1] / r.tl[0][1] - .1)) comeback++;
    }
    return { win: w / n, surv: surv / n, rounds: rounds / n, fired: fired / n, comeback: comeback / n };
  }
  // the even-fight multiplier for a reference leader (no signature)
  function calibrate(lead = 'eadric', second = 'wynn', o = {}) {
    let lo = .5, hi = 2;
    return withCmds([{ id: lead }, { id: second }], () => { for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2; const s = series(lead, second, { ...o, k, sigOff: true }, 80); if (s.win > .5) lo = k; else hi = k; } return (lo + hi) / 2; });
  }
  // the enemy size (× the reference army) this pair beats half the time
  function strength(lead, second, o = {}, n = 50, steps = 9) {
    let lo = .4, hi = 4;
    for (let i = 0; i < steps; i++) { const k = Math.sqrt(lo * hi); const s = series(lead, second, { ...o, k }, n); if (s.win > .5) lo = k; else hi = k; }
    return Math.sqrt(lo * hi);
  }
  // what a signature is worth: strength with it over strength without it
  function sigValue(lead, second, o = {}, n = 50) { const on = strength(lead, second, o, n), off = strength(lead, second, { ...o, sigOff: true }, n); return { on, off, v: on / off - 1 }; }
  return { ARMIES, FOES, scale, withCmds, fight, series, calibrate, strength, sigValue };
})();
'simlib ready';
