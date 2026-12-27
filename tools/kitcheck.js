// python tools/cdp.py file tools/kitcheck.js ids=a,b,c [value=1] [log=1]
// For each kit: definition checks, activations across scenarios, errors, bad text, and (value=1) its worth.
eval(await (await fetch('/tools/simlib.js')).text());
const ids = (window.__ids || '').split(',').filter(Boolean), PARTNERS = ['wynn', 'batu', 'ysolde', 'corvin', 'oskar'];
const names = new Map(); for (const id in SIG_KITS) { const n = SIG_KITS[id].name; names.set(n, (names.get(n) || []).concat(id)); }
const out = {};
for (const id of ids) {
  const kit = SIG_KITS[id], d = cmdDef(id), o = { problems: [] }; out[id] = o;
  if (!d) { o.problems.push('no such commander'); continue; }
  if (!kit) { o.problems.push('no kit'); continue; }
  for (const f of ['name', 'icon', 'tag', 'short']) if (!kit[f]) o.problems.push('missing ' + f);
  if (!kit.tiers || !kit.tiers[1]) o.problems.push('missing tier 1');
  for (const t of Object.keys(kit.tiers || {})) if (![1, 2, 3, 4, 5, 6].includes(+t)) o.problems.push('odd tier ' + t);
  if ((names.get(kit.name) || []).length > 1) o.problems.push('name shared with ' + names.get(kit.name).join('/'));
  if (/undefined|NaN/.test(sigFmt(kit.short) + Object.values(kit.tiers || {}).map(t => sigFmt(t)).join(''))) o.problems.push('bad text');
  const warns = [], cw = console.warn; console.warn = (...a) => warns.push(a.map(x => x && x.stack ? x.stack.split('\n').slice(0, 2).join(' ') : String(x)).join(' ').slice(0, 240));
  let battles = 0, fired = 0, firedB = 0, bad = new Set(), sample = [];
  try {
    for (const stars of [1, 3, 6]) for (const primary of [true, false]) for (const foe of ['camp', 'horde', 'archers', 'warlord', 'city']) for (const army of ['mixed', 'infantry', 'cavalry']) for (const k of [.7, 1.3, 2]) {
      const pool = PARTNERS.filter(x => x !== id), p = pool[(battles) % pool.length]; const lead = primary ? id : p, second = primary ? p : id;
      if (lead === second) continue;
      SIM.withCmds([{ id, stars }, { id: p, stars: 3 }], () => {
        const A = makeSide('you', SIM.ARMIES[army], lead, second); A.seed = battles + 11; const D = SIM.FOES[foe](k);
        const r = battle(A, D); battles++;
        const mine = (r.sig || []).find(s => s.id === id); const f = mine ? mine.fired : 0; fired += f; if (f) firedB++;
        for (const e of r.log) if (e.sigId === id || e.by === d.name.split(' ')[0]) { const t = `${e.name}: ${e.text}`; if (/undefined|NaN|\[object/.test(t)) bad.add(t); if (sample.length < 14 && stars === 6 && !sample.includes(t)) sample.push(`R${e.r + 1} ${t}`); }
        if (mine && mine.sum != null && /undefined|NaN|\[object/.test(String(mine.sum))) bad.add('sum: ' + mine.sum);
        if (!(sum(r.a1) >= 0) || !(sum(r.d1) >= 0) || r.a1 && TT.some(t => r.a1[t] < 0 || r.a1[t] > (r.a0[t] || 0) + 1)) bad.add('survivors out of range');
      });
    }
  } finally { console.warn = cw; }
  o.battles = battles; o.firedPerBattle = +(fired / battles).toFixed(2); o.firedIn = +(firedB / battles).toFixed(2);
  if (warns.length) o.problems.push('errors: ' + [...new Set(warns)].slice(0, 3).join(' | '));
  if (bad.size) o.problems.push('bad: ' + [...bad].slice(0, 3).join(' | '));
  if (firedB === 0) o.problems.push('never fired');
  if (window.__log) o.sample = sample;
  if (window.__value) SIM.withCmds([{ id, stars: 3 }, { id: 'wynn', stars: 3 }], () => { const v = SIM.sigValue(id, id === 'wynn' ? 'batu' : 'wynn', {}, 40); o.value3 = +v.v.toFixed(3); });
  if (window.__value) SIM.withCmds([{ id, stars: 6 }, { id: 'wynn', stars: 3 }], () => { const v = SIM.sigValue(id, id === 'wynn' ? 'batu' : 'wynn', {}, 40); o.value6 = +v.v.toFixed(3); });
}
return out;
