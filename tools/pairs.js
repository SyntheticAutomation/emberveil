// python tools/cdp.py file tools/pairs.js [n=3] [k=1.4] [stars=3] [foe=camp]
// Screens every ordered pair (leader, second): win rate and survivors over n seeded battles near an even fight.
// Synergy = pair score minus what the leader and the second bring on average (an interaction term).
eval(await (await fetch('/tools/simlib.js')).text());
const n = +(window.__n || 3), k = +(window.__k || 1.4), stars = +(window.__stars || 3), foe = window.__foe || 'camp';
const ids = COMMANDERS.map(d => d.id), t0 = performance.now();
return SIM.withCmds(ids.map(id => ({ id, stars })), () => {
  const S = {}, L = {}, Sc = {}, cnt = {};
  for (const a of ids) for (const b of ids) { if (a === b) continue; let s = 0, w = 0;
    for (let i = 0; i < n; i++) { const r = SIM.fight(a, b, { k, seed: 1000 + i, foe }); s += sum(r.a1) / Math.max(1, sum(r.a0)) * .5 + (r.win ? .5 : 0); if (r.win) w++; }
    const v = s / n; S[a + '+' + b] = v; L[a] = (L[a] || 0) + v; Sc[b] = (Sc[b] || 0) + v; }
  const N = ids.length - 1; for (const a of ids) { L[a] /= N; Sc[a] /= N; }
  const grand = ids.reduce((s, a) => s + L[a], 0) / ids.length;
  const rows = Object.entries(S).map(([p, v]) => { const [a, b] = p.split('+'); return [p, +v.toFixed(3), +(v - L[a] - Sc[b] + grand).toFixed(3)]; });
  const by = (i, dir) => rows.slice().sort((x, y) => dir * (y[i] - x[i])).slice(0, 25);
  const rank = o => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([id, v]) => [id, +v.toFixed(3)]);
  return { n, k, stars, foe, pairs: rows.length, ms: Math.round(performance.now() - t0), grand: +grand.toFixed(3), bestPairs: by(1, 1), worstPairs: by(1, -1), synergy: by(2, 1), antiSynergy: by(2, -1), leaders: rank(L), seconds: rank(Sc) };
});
