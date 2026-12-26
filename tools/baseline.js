eval(await (await fetch('/tools/simlib.js')).text());
const partner = 'wynn', out = { rows: [] }, t0 = performance.now();
const only = (window.__only || null);
for (const d of COMMANDERS) {
  if (d.id === partner || (only && !only.includes(d.id))) continue;
  out.rows.push(SIM.withCmds([{ id: d.id, stars: 3 }, { id: partner, stars: 3 }], () => { const v = SIM.sigValue(d.id, partner, {}, 40); return [d.id, d.rarity, +v.v.toFixed(3), +v.on.toFixed(3)]; }));
}
out.ms = Math.round(performance.now() - t0);
return out;
