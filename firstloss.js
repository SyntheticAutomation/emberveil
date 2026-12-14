/* Emberveil: the first defeat at home. The first time a realm breaches Aurelholt, a letter opens (with a
   lament): who attacked, both armies by line, what you felled and what you lost, the plunder, how the
   Healing Halls bring the wounded back, and what to do now, each with a button that goes there.
   Built from the Realm battles entry (pvplog.js). Shown once per game (G.prog.firstLoss); the Guide
   can show it again for your latest lost defense. */
const flPct = (a, b) => b > 0 ? Math.round(a / b * 100) : 0;
// what would help, most important first
function flAdvice(e) {
  const out = [], sent = e.sent || 0, theirSent = Object.values(e.theirs || {}).reduce((s, v) => s + v[0], 0);
  const lineOf = o => Object.entries(o || {}).filter(([l]) => l !== 'siege').sort((a, b) => b[1][0] - a[1][0])[0];
  const top = lineOf(e.theirs);
  if (top && typeof LINE_LOSES !== 'undefined' && LINE_LOSES[top[0]]) {
    const need = LINE_LOSES[top[0]], have = (e.mine[need] || [0])[0];
    out.push({ i: '⚔', t: `Answer their ${LINE_LABEL[top[0]]} with ${LINE_LABEL[need]}`, d: `${flPct(top[1][0], theirSent)}% of their army was ${LINE_LABEL[top[0]]}. ${LINE_LABEL[need][0].toUpperCase() + LINE_LABEL[need].slice(1)} beat them${have ? `; you had ${fmt(have)}` : ', and you had none'}.`, go: 'train' });
  }
  if (theirSent > sent * 1.3) out.push({ i: '⚑', t: 'Grow the garrison', d: `They came with ${fmt(theirSent)} troops against your ${fmt(sent)}. Keep the barracks busy, or turn on the Muster to train without thinking about it.`, go: 'train' });
  const posts = typeof wallCmds === 'function' ? wallCmds().filter(Boolean).length : 2;
  if (posts < 2) out.push({ i: '⛨', t: posts ? 'Fill the second wall post' : 'Put two commanders on the walls', d: 'Commanders posted on the Bastion Walls add a large defense bonus (up to +150%) from their defense, level, stars and talents.', go: 'wall' });
  if (G.b.wall < Math.max(3, G.b.keep - 2)) out.push({ i: '▦', t: 'Raise the Bastion Walls', d: `Every level adds 5% defense whenever ${CN()} is attacked. Yours are at level ${G.b.wall}.`, go: 'wall' });
  if (!e.cmd) out.push({ i: '★', t: 'Keep a commander at home', d: 'No commander was home to lead the defense. The best idle commander always takes command of the city, with their bonuses and abilities.', go: 'heroes' });
  if (typeof allies === 'function' && !allies().length) out.push({ i: '🤝', t: 'Find an ally', d: 'Allies send a quarter of their host to defend ' + CN() + '. Treaties and gifts in the Realms tab open the way.', go: 'realms' });
  if (!(G.b.watchtower >= 1)) out.push({ i: '👁', t: 'Build a Skywatch Spire', d: 'It warns you when a realm masses troops against you and shows the Oracle\'s odds against every army on its way.', go: 'city' });
  out.push({ i: '🛡', t: 'You have a 3-day shield', d: typeof youShielded === 'function' && youShielded() ? `No realm will attack ${CN()} for ${fmtT(G.youShield - G.t)}. Use it to rebuild.` : 'When an attack on ' + CN() + ' is over, no realm attacks for 3 days. Use it to rebuild.', go: 'defend' });
  return out.slice(0, 5);
}
function firstLossHTML(e) {
  const lines = ['spear', 'archer', 'rider', 'siege'].filter(l => (e.mine[l] || e.theirs[l]));
  const theirSent = Object.values(e.theirs).reduce((s, v) => s + v[0], 0);
  const row = l => { const m = e.mine[l] || [0, 0], t = e.theirs[l] || [0, 0]; return `<tr><td>${LINE_NAME[l]}</td><td>${fmt(m[0])}</td><td class="l">−${fmt(m[1])}</td><td>${fmt(t[0])}</td><td class="w">−${fmt(t[1])}</td></tr>`; };
  const loot = RES.filter(r => (e.loot[r] || 0) > 0).map(r => `${ic(r)} ${fmt(e.loot[r])}`).join(' · ');
  const W = e.wound || { wounded: 0, died: 0 }, rate = typeof healRate === 'function' ? healRate() : 0, halls = BUILDINGS.infirmary ? BUILDINGS.infirmary.name : 'Healing Halls';
  const free = typeof woundCap === 'function' ? Math.max(0, woundCap() - woundedTotal()) : 0, healT = rate > 0 ? W.wounded / rate : 0;
  const foeCol = e.foe.color || '#ff8f7a';
  return `<div class="flmodal"><div class="flhead"><div class="flicon">🏚</div><div><div class="h big" style="font-size:22px">${CN()} has fallen</div>
      <div class="mute small"><b style="color:${foeCol}">${esc(e.foe.name)}</b> broke through your defenses after ${e.rounds || '?'} rounds. Every ruler loses a city fight sooner or later. Here is what happened, and how to come back stronger.</div></div></div>
    <div class="flkv"><div><small>You felled</small><b class="w">${fmt(e.felled)}</b><span>${flPct(e.felled, theirSent)}% of their ${fmt(theirSent)}</span></div>
      <div><small>You lost</small><b class="l">${fmt(e.lost)}</b><span>${flPct(e.lost, e.sent)}% of your ${fmt(e.sent)}</span></div>
      <div><small>They carried off</small><b>${loot ? '' : '—'}</b><span>${loot || 'nothing: your vaults held'}</span></div></div>
    <table class="tt fltab"><tr><th>Line</th><th>Yours</th><th>Lost</th><th>Theirs</th><th>You felled</th></tr>${lines.map(row).join('')}</table>
    <div class="flsec"><div class="h">✚ The ${halls}</div><div class="small">${W.wounded ? `<b style="color:#8fd6a4">${fmt(W.wounded)}</b> of your fallen are only <b>wounded</b>, not dead. They are in the ${halls}, ${rate > 0 ? `healing for free at ${fmt(rate * 60)} per minute: all back in about <b>${fmtT(healT)}</b>.` : `but you have no ${halls} yet to heal them. Build them in the City tab.`}` : `None of your fallen could be carried to the ${halls}${free ? '' : ': there were no free beds'}.`}${W.died ? ` ${fmt(W.died)} did not survive.` : ''} ${free ? `${fmt(free)} beds are free for the next fight.` : 'Upgrade the Halls for more beds and faster healing.'}</div></div>
    <div class="flsec"><div class="h">What to do now</div>${flAdvice(e).map(a => `<div class="fladv"><span class="fli">${a.i}</span><div class="grow"><b>${a.t}</b><div class="small mute">${a.d}</div></div><button class="btn ghost sm" data-fl="${a.go}">Go ⟶</button></div>`).join('')}</div>
    <div class="row end mt" style="gap:8px"><button class="btn ghost" data-fl="report">Full report and replay</button><button class="btn" data-act="close">We will rebuild</button></div></div>`;
}
function showFirstLoss(e, quiet) {
  if (!e) return; UI.flRep = e.rep; openModal(firstLossHTML(e)); $('#modalCard').classList.add('wide');
  if (!quiet && window.Sound) Sound.play('lament');
}
const lastCityLoss = () => (typeof ensureRealmLog === 'function' ? ensureRealmLog() : []).find(x => x.dir === 'defense' && x.place === 'city' && !x.win);
{ const _mr = makeReport; makeReport = function (m, t, res, loot, helpers) {
  _mr.apply(this, arguments);
  if (!t || t.id !== 'you' || !G.prog || G.prog.firstLoss) return;
  const rep = G.reports[0]; if (!rep || rep.youAtk || rep.win) return;
  // after the ledger has recorded it (it waits one microtask for the caller to finish the report)
  queueMicrotask(() => queueMicrotask(() => { const e = ensureRealmLog().find(x => x.rep === rep.id); if (!e || e.place !== 'city' || G.prog.firstLoss) return; G.prog.firstLoss = rep.id; showFirstLoss(e); }));
}; }
document.addEventListener('click', ev => {
  const b = ev.target.closest('#modalCard [data-fl]'); if (!b) return; const go = b.dataset.fl;
  if (go === 'report') { const id = UI.flRep; closeModal(); if (G.reports.some(r => r.id === id)) openReport(id); else notify('That report is no longer kept.', 'bad'); return; }
  closeModal();
  if (go === 'wall') { setTab('city'); inspectBuilding('wall'); return; }
  if (go === 'train' || go === 'defend') { if ('asub' in UI) UI.asub = go === 'train' ? 'train' : 'defend'; setTab('army'); return; }
  if (go === 'heroes') return setTab('cmd');
  if (go === 'realms') return setTab('realms');
  if (go === 'city') return setTab('city');
});
