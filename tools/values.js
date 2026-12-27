// python tools/cdp.py file tools/values.js [ids=a,b] [n=30]  → value of each signature alone (partner's kit off)
eval(await (await fetch('/tools/simlib.js')).text());
const n = +(window.__n || 30), ids = window.__ids ? window.__ids.split(',') : COMMANDERS.map(d => d.id), out = {}, t0 = performance.now();
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(String(a[1] || a[0]).slice(0, 160));
try {
  for (const id of ids) {
    const mate = id === 'cian' ? 'rhian' : 'cian', o = { only: id }, row = {};
    SIM.withCmds([{ id, stars: 3 }, { id: mate, stars: 3 }], () => {
      for (const foe of ['camp', 'horde', 'archers', 'warlord', 'city']) { const v = SIM.sigValue(id, mate, { ...o, foe }, n); row[foe] = +v.v.toFixed(3); }
      row.second = +SIM.sigValue(mate, id, { ...o }, n).v.toFixed(3);
      const s = SIM.series(id, mate, { ...o, k: 1.5 }, 40); row.fire = +s.fired.toFixed(2); row.rounds = +s.rounds.toFixed(1);
    });
    SIM.withCmds([{ id, stars: 6 }, { id: mate, stars: 3 }], () => { row.six = +SIM.sigValue(id, mate, o, n).v.toFixed(3); });
    SIM.withCmds([{ id, stars: 1 }, { id: mate, stars: 3 }], () => { row.one = +SIM.sigValue(id, mate, o, n).v.toFixed(3); });
    out[id] = row;
  }
} finally { console.warn = cw; }
return { ms: Math.round(performance.now() - t0), n, warns: [...new Set(warns)].slice(0, 10), rows: out };
