eval(await (await fetch('/tools/simlib.js')).text());
const ids = (window.__args || 'anastasia,eadric').split(',');
return SIM.withCmds([{ id: ids[0], stars: +(window.__stars || 6) }, { id: ids[1], stars: +(window.__stars || 6) }], () => {
  const warn = []; const cw = console.warn; console.warn = (...a) => warn.push(a.map(String).join(' ').slice(0, 200));
  try {
    const r = SIM.fight(ids[0], ids[1], { k: +(window.__k || 1.6), seed: 3 });
    return { win: r.win, rounds: r.rounds, sig: r.sig, log: r.log.filter(e => !e.round).map(e => `R${e.r + 1} ${e.side} ${e.by} ${e.name}: ${e.text}`).slice(0, 40), warn };
  } finally { console.warn = cw; }
});
