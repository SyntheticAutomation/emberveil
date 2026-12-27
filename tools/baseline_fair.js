// old signatures, one at a time (kits switched off for the run): leader's old signature alone, partner Cian
eval(await (await fetch('/tools/simlib.js')).text());
const saved = { ...SIG_KITS }; for (const k in SIG_KITS) delete SIG_KITS[k];
const out = {};
try { for (const d of COMMANDERS) { const mate = d.id === 'cian' ? 'rhian' : 'cian';
  out[d.id] = SIM.withCmds([{ id: d.id, stars: 3 }, { id: mate, stars: 3 }], () => +SIM.sigValue(d.id, mate, { oldOnly: true }, 30).v.toFixed(3)); } }
finally { Object.assign(SIG_KITS, saved); }
return out;
