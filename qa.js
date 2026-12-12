/* Emberveil QA harness. Run from the dev console with `qa` (or QA.run()).
   It exercises every system against a throwaway copy of the current game:
   saving is switched off while it runs and the page reloads your real save
   afterwards. Results print to the console and come back as a report. */
const QA = (() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const frames = n => new Promise(r => { let i = 0; setTimeout(r, 1500); const f = () => ++i >= n ? r() : requestAnimationFrame(f); requestAnimationFrame(f); });
  const finite = o => Object.values(o).every(v => Number.isFinite(v));
  const advance = (sec, dt = .5) => { for (let t = 0; t < sec; t += dt) step(dt); };
  async function fps(ms = 1500) { let n = 0; await new Promise(r => { const end = performance.now() + ms; setTimeout(r, ms + 50); const f = () => { n++; if (performance.now() < end) requestAnimationFrame(f); }; requestAnimationFrame(f); }); return n ? Math.round(n / (ms / 1000)) : 'no frames (window hidden)'; }
  const clearB = () => { for (const k of BUILD_Q) G.q[k] = null; };
  const give = () => { for (const r of RES) G.res[r] = Math.max(G.res[r], 5e7); if (G.space) G.space.metal = Math.max(G.space.metal || 0, 1e6); };

  const T = [];
  const test = (group, name, fn) => T.push({ group, name, fn });

  /* ----- core state ----- */
  test('Core', 'Game state is valid', () => { if (!G || !G.res || !G.b || !G.troops) throw 'missing core state'; if (!finite(G.res)) throw 'resources contain NaN'; if (!finite(G.troops)) throw 'troops contain NaN'; });
  test('Core', 'Save serializes and round-trips', () => { const o = JSON.parse(JSON.stringify({ ...G, explored: Array.from(G.explored).join('') })); if (o.explored.length !== G.explored.length) throw 'fog map size changed'; if (o.b.keep !== G.b.keep) throw 'buildings lost'; });
  test('Core', 'Save slots API', () => { if (!Saves.list().length) throw 'no slots'; if (Saves.list().length > Saves.MAX) throw 'too many slots'; if (Saves.save('auto') !== false) throw 'saved while QA had saving disabled'; });
  test('Economy', 'Resources grow over time', () => { const a = { ...G.res }; advance(20); for (const r of RES) if (!(G.res[r] > a[r])) throw `${r} did not grow`; });
  test('Economy', 'Production rates are positive', () => { for (const r of RES) if (!(prodRate(r) > 0)) throw r + ' rate ' + prodRate(r); });

  /* ----- city ----- */
  test('City', 'Build queue upgrades a building', () => { give(); clearB(); const b = G.b.farm >= G.b.keep ? 'keep' : 'farm', L = G.b[b]; const e = startBuild(b); if (e) throw e; const q = buildQueues()[0]; advance(q.end - G.t + 1); if (G.b[b] !== L + 1) throw `level stayed ${G.b[b]}`; });
  test('City', 'Busy builders are refused', () => { give(); clearB(); for (const id of BIDS) if (freeBuilder() && G.b[id] < G.b.keep) startBuild(id); while (freeBuilder()) G.q[freeBuilder()] = { id: 'x', start: G.t, end: G.t + 1e6 }; const e = startBuild('keep'); clearB(); if (!e) throw 'build accepted with every builder busy'; });
  test('City', 'Two builders work at once', () => { give(); clearB(); G.b.farm = Math.min(G.b.farm, G.b.keep - 1); G.b.mill = Math.min(G.b.mill, G.b.keep - 1); if (G.b.keep < 2) G.b.keep = 2; const a = startBuild('farm'), b = startBuild('mill'); clearB(); if (a || b) throw a || b; });
  test('City', 'Buildings cannot exceed the keep', () => { give(); clearB(); const save = G.b.farm; G.b.farm = G.b.keep; const e = startBuild('farm'); G.b.farm = save; clearB(); if (!e) throw 'farm went above keep'; });
  test('City', 'Not enough resources is refused', () => { const r = { ...G.res }; for (const k of RES) G.res[k] = 0; clearB(); const e = startBuild('farm'); Object.assign(G.res, r); clearB(); if (!e) throw 'free build'; });
  test('City', 'Layout has every built building', () => { ensureCityLayout(); for (const id in G.b) if (G.b[id] > 0 && id !== 'wall' && !G.city.items.some(i => i.kind === 'bld' && i.id === id)) throw id + ' missing from layout'; });

  /* ----- army ----- */
  test('Army', 'Training adds troops', () => { give(); G.q.train = null; const n = G.troops.spear; const e = startTrain('spear', 50); if (e) throw e; advance(G.q.train.end - G.t + 1); if (G.troops.spear !== n + 50) throw `spear ${n} → ${G.troops.spear}`; });
  test('Army', 'Troops have no upkeep and no garrison cap', () => { const r0 = RES.map(prodRate), t0 = { ...G.troops }; G.troops.spear += 5e6; const r1 = RES.map(prodRate); const f0 = G.res.food; step(1); const ok = r0.every((v, i) => Math.abs(v - r1[i]) < 1e-9) && G.res.food >= f0 && G.troops.spear >= 5e6; G.troops = t0; if (!ok) throw 'army size changed production or was capped'; });
  test('Army', 'Fallen defenders go to the Healing Halls while beds last, then heal', () => { const t0 = { ...G.troops }, w0 = { ...G.wounded }; G.wounded = {}; const r = woundTroops({ spear: 100 }, WOUND_SHARE.defend); const ok1 = r.wounded === 100 && r.died === 0; const n = G.troops.spear; healTick(1000); const ok2 = G.troops.spear === n + 100 && !woundedTotal(); G.wounded = { spear: woundCap() - 30 }; const r2 = woundTroops({ spear: 100 }, WOUND_SHARE.defend); G.troops = t0; G.wounded = w0; if (!ok1 || !ok2) throw JSON.stringify(r); if (r2.wounded !== 30 || r2.died !== 70) throw 'overflow: ' + JSON.stringify(r2); });
  test('Army', 'Beatable camps stay near home', () => { const me = player(); for (let i = 0; i < 4; i++) keepNearCamps(); const pw = troopPower(G.troops); const n = G.camps.filter(c => dist(c.x, c.y, me.x, me.y) < 260 && troopPower(c.troops) < pw * .75).length; if (n < 3) throw n + ' beatable nearby'; });
  test('Army', 'Best picks choose the strongest commander pair', () => { const c = G.camps[0]; UI.sel = { kind: 'camp', id: c.id }; for (const x of G.cmds) x.busy = false; openMarch('attack'); const M = UI.march, v = combatScore(cmdKeys(M.cmd), M.troops, 'camp') + (M.cmd2 ? combatScore(cmdKeys(M.cmd2, false), M.troops, 'camp') : 0); for (const a of G.cmds) if (combatScore(cmdKeys(a.id), M.troops, 'camp') > v + 1e-9) throw a.id + ' beats the pick'; closeModal(); });
  test('Army', 'Zero troops refused', () => { G.q.train = null; if (!startTrain('spear', 0)) throw 'accepted 0'; });
  test('Army', 'Counters favour the right side', () => { const mk = (t) => makeSide('camp', t, null); let w = 0; for (let i = 0; i < 40; i++) if (battle(mk({ spear: 1000 }), mk({ rider: 1000 })).win) w++; if (w < 26) throw `lancers beat outriders only ${w}/40`; });
  test('Army', 'Battle results are sane', () => { const r = battle(makeSide('you', { spear: 500, archer: 500 }, null), makeSide('camp', campTroops(3), null)); if (!finite(r.a1) || !finite(r.d1)) throw 'NaN casualties'; for (const k of TT) if (r.a1[k] > r.a0[k] || r.a1[k] < 0) throw 'troops grew or went negative'; });
  test('Army', 'Oracle odds in range', () => { const o = oracle(() => makeSide('you', { spear: 800 }, null), () => makeSide('camp', campTroops(2), null), 30); if (!(o.p >= 0 && o.p <= 1)) throw o.p; });
  test('Army', 'March to a camp resolves and returns', () => {
    const c = G.camps.filter(x => !G.marches.some(m => m.tKind === 'camp' && m.tId === x.id)).sort((a, b) => a.lvl - b.lvl)[0]; if (!c) throw 'no camps on the map'; const before = G.reports[0];
    const tr = { spear: 2000, archer: 2000, rider: 1000, siege: 0 }; for (const k in tr) G.troops[k] += tr[k];
    for (const k in tr) G.troops[k] -= tr[k];
    const m = createMarch('you', null, tr, player(), { x: c.x, y: c.y, kind: 'camp', id: c.id }, 'attack');
    const ap = G.dev.aiPaused; G.dev.aiPaused = true; // rivals could otherwise clear the camp first
    for (let i = 0; i < 4000 && G.marches.includes(m); i++) step(.5);
    G.dev.aiPaused = ap;
    if (G.marches.includes(m)) throw 'march never came home'; if (G.reports[0] === before) throw 'no battle report';
  });
  test('Army', 'Gathering brings resources home', () => {
    const n = G.nodes.find(x => !x.occupied); if (!n) throw 'no free node'; const r0 = G.res[n.type];
    const tr = { spear: 400, archer: 0, rider: 0, siege: 0 }; G.troops.spear = Math.max(G.troops.spear, 400); G.troops.spear -= 400;
    const m = createMarch('you', null, tr, player(), { x: n.x, y: n.y, kind: 'node', id: n.id }, 'gather');
    for (let i = 0; i < 20000 && G.marches.includes(m); i++) { step(.5); if (m.phase === 'gather' && i % 50 === 0) recall(m); }
    if (G.marches.includes(m)) throw 'gatherers never returned';
  });
  test('Heroes', 'Commander XP levels up', () => { const id = G.cmds[0] && G.cmds[0].id; if (!id) throw 'no commanders'; const c = cmdState(id), L = c.level; gainXP(id, xpNeed(L) + 1); if (cmdState(id).level <= L && L < 60) throw 'no level gained'; });

  /* ----- research ----- */
  const atlasSnap = () => JSON.stringify({ a: G.atlas, t: G.tech, q: RQ.map(k => G.q[k]), rp: G.prog.rpBonus }), atlasBack = s => { const o = JSON.parse(s); G.atlas = o.a; G.tech = o.t; RQ.forEach((k, i) => G.q[k] = o.q[i]); G.prog.rpBonus = o.rp; G.atlas.v++; _rm = null; };
  test('Research', 'The technology catalogue is sound', () => { const e = atlasValidate(); if (e.length) throw e.slice(0, 3).join('; '); if (TECHS.length < 90) throw 'only ' + TECHS.length; for (const a of AGES.keys()) if (!AGE_N[a]) throw 'empty Age ' + a; for (const d in DISC) if (TECHS.filter(t => t.d === d).length < 5) throw 'thin discipline ' + d; for (const k in TECH) if (!TECH_BY[k] || TECH_BY[k].kind !== 'mastery') throw 'mastery missing ' + k; for (const t of TECHS) { const c = atlasCost(t.id), d = atlasTime(t.id); if (!(d > 0 && isFinite(d)) || Object.values(c).some(v => !(v >= 0 && isFinite(v)))) throw 'bad cost/time ' + t.id; } });
  test('Research', 'Research completes and takes effect', () => { const sv = atlasSnap(); try { give(); G.b.academy = Math.max(1, G.b.academy); RQ.forEach(k => G.q[k] = null); const t = TECHS.find(x => x.kind === 'tech' && x.age === 0 && !atlasDone(x.id) && Object.keys(x.mods).length); if (!t) return; const k0 = Object.keys(t.mods)[0], before = realmMod(k0); const e = atlasStart(t.id); if (e) throw e; G.q.research.end = G.t; advance(1); if (!atlasDone(t.id)) throw 'not discovered'; if (!(realmMod(k0) > before)) throw 'no effect on ' + k0; } finally { atlasBack(sv); } });
  test('Research', 'Breakthroughs unlock capabilities', () => { const sv = atlasSnap(), kp = G.b.keep; try { const A = ensureAtlas(); if (scholarSlots() !== 1 + atlasHas('scholar2') + atlasHas('scholar3')) throw 'slots'; A.done.med_collegium = 1; A.done.mil_pro = 1; A.done.civ_masons = 1; A.done.gov_law = 1; A.v++; if (scholarSlots() < 2) throw 'no second scholar'; if (tierLv(2) !== 18) throw 'tier II at ' + tierLv(2); G.b.keep = 26; if (builderSlots() !== 3) throw 'no early builder'; } finally { G.b.keep = kp; atlasBack(sv); } });
  test('Research', 'Plans queue prerequisites and continue offline', () => { const sv = atlasSnap(); try { give(); G.b.academy = Math.max(1, G.b.academy); RQ.forEach(k => G.q[k] = null); const A = ensureAtlas(); A.q = []; const p = atlasQueue('med_collegium'); if (!p.includes('med_scribes') || p[p.length - 1] !== 'med_collegium') throw 'path ' + p; A.q = []; A.done = {}; A.v++; const f = TECHS.filter(t => t.age === 0).slice(0, 6).map(t => t.id); A.q = f.slice(); G.prog.lastReal = Date.now() - 8 * 3600e3; offlineCatchUp(); const n = f.filter(atlasDone).length; if (n < 3) throw 'only ' + n + ' discovered offline'; } finally { atlasBack(sv); } });
  test('Research', 'Atlas and Academy render', () => { openAtlas('agri_plough'); const h = document.getElementById('atlas').innerHTML; closeAtlas(); if (/undefined|NaN/.test(h.replace(/data-[a-z-]+="[^"]*"/g, ''))) throw 'atlas shows undefined/NaN'; const a = academyPanel(); if (/undefined|NaN/.test(a)) throw 'academy'; UI.rsub = 'academy'; if (!/Research Atlas/.test(TABS.research())) throw 'Lore tab'; });
  test('Tutorial', 'Every tour runs forwards and backwards', () => { const T0 = JSON.stringify(G.tut), tab = UI.tab; try { for (const id in Tut.TOURS) { if (id === 'intro') continue; Tut.startTour(id); const n = Tut.TOURS[id].steps.length; for (let i = 1; i < n; i++) { document.querySelector('#tutCard [data-t=next]').click(); if (Tut.step !== i) throw `${id}: stuck at ${Tut.step} (wanted ${i})`; } document.querySelector('#tutCard [data-t=back]').click(); if (Tut.step !== n - 2) throw id + ': back failed'; document.querySelector('#tutCard [data-t=end]').click(); if (Tut.tour) throw id + ': did not end'; } Tut.startTour('intro', 3); document.querySelector('#tutCard [data-t=back]').click(); if (Tut.step !== 2) throw 'intro back'; const w = document.querySelector('#tutCard [data-t=next]'); if (!w) throw 'no skip on a waiting step'; document.querySelector('#tutCard [data-t=end]').click(); } finally { if (typeof closeAtlas === 'function') closeAtlas(); if (typeof closeStudio === 'function') closeStudio(); closeModal(); G.tut = JSON.parse(T0); setTab(tab); } });
  test('Tutorial', 'The tour library lists every tour', () => { const h = Tut.menuHTML(); for (const id in Tut.TOURS) if (!h.includes(`data-tm="${id}"`)) throw id; if (!/Tours/.test(TABS.guide())) throw 'not in the Guide'; });

  /* ----- world ----- */
  test('World', 'Seasons follow the real calendar', () => { const d0 = G.dev.season; G.dev.season = null; const m = new Date().getMonth(), want = m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3; try { if (season() !== want) throw `season ${season()} in month ${m}`; G.dev.season = 1; if (season() !== 1) throw 'dev override ignored'; const h = new Date().getHours(); G.dev.hour = null; if (Math.floor(hour()) !== h && Math.floor(hour()) !== (h + 1) % 24) throw 'hour is not local time'; } finally { G.dev.season = d0; } });
  test('World', 'Weather rolls valid types', () => { for (let i = 0; i < 30; i++) { rollWeather(); if (!WEATHER[G.weather.type]) throw G.weather.type; } });
  test('World', 'Camps and nodes respawn', () => { G.camps.splice(0, 3); G.nodes.splice(0, 3); advance(120); if (G.camps.length < 10 || G.nodes.length < 10) throw `camps ${G.camps.length} nodes ${G.nodes.length}`; });
  test('World', 'AI realms act for a day without errors', () => { advance(DAY, 1); for (const k of G.kingdoms) if (!finite(k.res || {})) throw k.name + ' has NaN resources'; });

  /* ----- diplomacy ----- */
  test('Diplomacy', 'Gift raises relations', () => { give(); const k = G.kingdoms.find(x => x.id !== 'you'), r = k.rel; const e = DIP.gift(k.id, 'gold', 2000); if (e) throw e; if (!(k.rel > r) && r < 100) throw 'relations unchanged'; });
  test('Diplomacy', 'Trade, pact, war, peace cycle', () => {
    const k = G.kingdoms.filter(x => x.id !== 'you')[1]; k.rel = 90; G.honor = 50; if (k.stance !== 'neutral') setStance(k, 'neutral'); k.trade = false;
    for (const a of ['trade', 'pact']) { const e = DIP[a](k.id); if (e && !/already|open/i.test(e)) throw a + ': ' + e; }
    DIP.war(k.id); if (k.stance !== 'war') throw 'war not declared'; k.rel = -10; const e = DIP.peace(k.id); if (e) throw 'peace: ' + e; if (k.stance === 'war') throw 'still at war';
  });
  test('Diplomacy', 'Envoys arrive and resolve', () => { G.envoys.length = 0; const e = spawnEnvoy(); if (!e) return; resolveEnvoy(e.id, true); if (G.envoys.some(x => x.id === e.id)) throw 'envoy not resolved'; const e2 = spawnEnvoy(); if (e2) { resolveEnvoy(e2.id, false); } });

  /* ----- space ----- */
  test('Space', 'Shipyard builds a ship', () => { give(); G.b.spaceport = Math.max(G.b.spaceport, 1); G.q.ship = null; const n = G.space.ships.length; const e = startShip('shuttle'); if (e) throw e; advance(G.q.ship.end - G.t + 1); if (G.space.ships.length !== n + 1) throw 'no ship launched'; });
  test('Space', 'Fitting changes stats', () => { const s = G.space.ships[G.space.ships.length - 1], a = JSON.stringify(shipStats(s)); const slot = slotList(s.hull)[0], mod = Object.keys(MODULES).find(k => MODULES[k].slot === slot); if (!mod) return; give(); const e = fitModule(s.id, 0, mod, 1); if (e) throw e; if (JSON.stringify(shipStats(s)) === a) throw 'stats unchanged'; });
  test('Space', 'Trip plans are finite', () => { for (const b of BODIES) { const p = planTrip('aurel', b.id, 100, 12, 1); if (p && !(p.total > 0 && Number.isFinite(p.total))) throw b.id; } });
  test('Space', 'Ship flies and arrives', () => { const s = G.space.ships.find(x => x.status !== 'travel'); if (!s) throw 'no idle ship'; const target = (BODIES).find(b => b.sys === bodyById(s.at).sys && b.id !== s.at && !(b.danger > 0)); if (!target) return; const e = sendShips([s.id], target.id); if (e) throw e; advance(s.trip.end - G.t + 2, 1); if (s.status === 'travel') throw 'still travelling'; });

  /* ----- UI ----- */
  test('UI', 'Every tab renders', () => { for (const t of Object.keys(TABS)) { const h = TABS[t](); if (typeof h !== 'string' || h.length < 40) throw t + ' rendered empty'; } });
  test('UI', 'Tab switches are fast', () => { let worst = 0, wt = ''; for (const t of Object.keys(TABS)) { const a = performance.now(); setTab(t); const d = performance.now() - a; if (d > worst) { worst = d; wt = t; } } setTab('city'); if (worst > 25) throw `${wt} took ${worst.toFixed(1)} ms`; return `slowest ${wt} ${worst.toFixed(1)} ms`; });
  test('UI', 'Tab content appears immediately', () => { for (const t of Object.keys(TABS)) { setTab(t); if (document.getElementById('tabBody').innerHTML.length < 40) throw t + ' panel empty after switching'; } setTab('city'); });
  test('UI', 'Panel patching keeps nodes stable', () => { setTab('army'); renderPanel(true); const n = document.querySelector('#tabBody > *'); renderPanel(true); if (document.querySelector('#tabBody > *') !== n) throw 'panel rebuilt with no change'; setTab('city'); });
  /* ----- calendar, defence, administrator, city growth, expeditions, resource bar ----- */
  test('Realm', 'New realms start at City Level 1 with a founding date', () => { const src = newGame.toString(); if (!/keep: 1,/.test(src)) throw 'newGame does not start the Keep at 1'; if (!/founded: Date\.now\(\)/.test(src)) throw 'no founding date'; });
  test('Realm', 'Daily and weekly resets follow the local calendar', () => {
    const ws = weekStart(); if (ws.getDay() !== 1 || ws.getHours() !== 0) throw 'week does not start Monday 00:00 local';
    if (todayKey() !== ymd(new Date())) throw 'day key is not local'; if (nextWeekAt() - ws.getTime() < 6.9 * 864e5) throw 'week too short';
    const L = G.prog.ladder, w0 = L.week, f0 = G.founded, e0 = G.prog.esig;
    try { G.founded = Date.now(); L.week = 'w1999-01-04'; ladderTick(); if (G.prog.esig !== e0) throw 'a brand-new realm was paid for a week it did not play'; if (L.week !== weekKey()) throw 'week not advanced';
      G.founded = Date.now() - 30 * 864e5; L.week = 'w1999-01-04'; ladderTick(); if (G.prog.esig <= e0) throw 'an established realm was not paid'; } finally { L.week = w0; G.founded = f0; G.prog.esig = e0; }
  });
  test('Realm', 'Raids only take what is not protected; a breached Vault exposes its share', () => {
    const k = G.kingdoms.find(x => x.id !== 'you'), snap = { res: { ...G.res }, troops: { ...G.troops }, wounded: { ...G.wounded }, reports: G.reports.slice(), annals: G.annals.slice(), marches: G.marches.slice(), stance: k.stance, rel: k.rel, vault: JSON.stringify(G.vault), vL: G.b.vault, world: worldSnapshot(), prov: k.provoked, kingdoms: JSON.stringify(G.kingdoms.map(x => [x.stance, x.rel])) };
    try { k.stance = 'war';   // already at war, so the test raid declares nothing
      G.b.vault = 10; G.vault = { integrity: 100, breached: false, at: 0, interest: 0, earned: 0 };
      const p = protectedRes('food'); if (!(p.keep > 0 && p.building > 0 && p.vault > 0)) throw 'protection parts ' + JSON.stringify(p);
      G.res.food = p.total + 1e6; for (const t of TT) G.troops[t] = 0;
      const tr = {}; for (const t of TT) tr[t] = 0; tr.spear = 2e6; tr.siege = 5e5;
      const m = createMarch(k.id, null, tr, k, player(), 'attack'); arrive(m); G.marches.splice(G.marches.indexOf(m), 1);
      if (G.res.food < protectedRes('food').total - 1) throw `raid took protected grain (${fmt(G.res.food)} left)`;
      G.vault.integrity = 5; vaultSiege({}, { a1: { siege: 1000 } }); if (!G.vault.breached) throw 'vault not breached'; if (protectedRes('food').vault !== 0) throw 'breached vault still shelters';
      G.res.stone += 1e9; G.res.gold += 1e9; if (vaultRepair()) throw 'repair failed'; if (G.vault.breached || G.vault.integrity !== 100) throw 'repair did not seal';
    } finally { Object.assign(G.res, snap.res); G.troops = snap.troops; G.wounded = snap.wounded; G.reports = snap.reports; G.annals = snap.annals; G.marches = snap.marches; k.stance = snap.stance; k.rel = snap.rel; G.vault = JSON.parse(snap.vault); G.b.vault = snap.vL; worldRestore(snap.world); k.provoked = snap.prov; JSON.parse(snap.kingdoms).forEach(([st, rel], i) => { G.kingdoms[i].stance = st; G.kingdoms[i].rel = rel; }); }
  });
  test('Realm', 'The Keep lock stops every automatic Keep upgrade', () => {
    const C = G.city, a0 = JSON.stringify(C.admin), p0 = C.plan.slice(), b0 = { ...G.b }, r0 = { ...G.res }, q0 = { ...G.q };
    try { for (const r of RES) G.res[r] = 1e15; for (const k of BUILD_Q) G.q[k] = null;
      C.admin.on = true; C.admin.policy = 'balanced'; C.admin.keepLock = true; C.admin.keepFirst = true; C.plan = [];
      for (const id of BIDS) if (id !== 'keep') G.b[id] = G.b.keep;   // only the Keep could move now
      if (nextProject()) throw 'administrator raised the Keep: ' + nextProject().id;
      C.plan = [{ id: 'farm', to: G.b.keep + 3 }]; const n = nextProject(); if (n && n.id === 'keep') throw 'plan prerequisite raised the Keep';
      C.plan = [{ id: 'keep', to: G.b.keep + 1 }]; if ((nextProject() || {}).id !== 'keep') throw 'an explicit Keep plan was blocked';
      Object.assign(G.b, b0); C.plan = []; C.admin.keepLock = false; C.admin.policy = 'maxout'; G.b.farm = 1; const m = nextProject(); if (!m || m.id === 'keep') throw 'max-out picked ' + (m && m.id);
    } finally { C.admin = JSON.parse(a0); C.plan = p0; Object.assign(G.b, b0); Object.assign(G.res, r0); Object.assign(G.q, q0); }
  });
  test('Realm', 'The city grows every 10 City Levels and keeps its layout', () => {
    const c0 = JSON.stringify(G.city), k0 = G.b.keep;
    try { G.city.grid = CITY_GRID; const keep = G.city.items.find(i => i.id === 'keep'), x0 = keep.x; G.b.keep = 25; ensureCityGrid();
      if (G.city.grid !== CITY_GRID + 8) throw 'grid ' + G.city.grid; if (keep.x !== x0 + 4) throw 'layout not re-centred';
      const N = G.city.grid; for (const it of G.city.items) { const [w, d] = itemFoot(it); if (it.x < 0 || it.y < 0 || it.x + w > N || it.y + d > N) throw 'item outside the grid'; }
      if (cityGridFor(100) !== CITY_GRID + 40) throw 'City 100 size';
    } finally { G.city = JSON.parse(c0); G.b.keep = k0; }
  });
  test('Realm', 'Auto-expeditions plan winning camp marches and full gathering loads', () => {
    const X0 = JSON.stringify(ensureExped()), t0 = { ...G.troops }, X = G.exped, busy = G.cmds.map(c => c.busy);
    try { X.auto = true; X.keepHome = 0; X.odds = .8; for (const t of TT) if (TROOPS[t].tier === 1) G.troops[t] = 2e5;
      let camp = G.camps.find(c => !c.wonder && c.lvl <= 3) || spawnCamp(2); X.lvMin = 1; X.lvMax = camp.lvl;
      const p = xpPlanCamp(X.slots[0]); if (p.why) throw 'camp plan: ' + p.why; if (p.p < X.odds) throw 'odds ' + p.p; if (sum(p.tr) >= 2e5 * 3) throw 'used the whole army instead of the smallest winning force';
      const node = G.nodes.find(n => !n.occupied) || spawnNode('food'); X.res = node.type; X.minAmt = 0;
      const g = xpPlanGather(X.slots[0]); if (g.why) throw 'gather plan: ' + g.why; if (capacity(g.tr, g.cmd) < g.node.amount) throw 'not enough load to empty the deposit';
      const m = xpLaunch(p, 'camps'); if (!m.auto || !G.marches.includes(m)) throw 'launch'; G.marches.splice(G.marches.indexOf(m), 1);
    } finally { G.exped = JSON.parse(X0); G.troops = t0; G.cmds.forEach((c, i) => c.busy = busy[i]); }
  });
  test('Realm', 'The resource bar shows every resource with a hover card', () => {
    const chips = document.querySelectorAll('#resbar [data-res]'); if (chips.length !== 6) throw chips.length + ' resources shown';
    for (const x of XRES) { const h = resTipHTML(x.id); if (!/Comes from/.test(h) || !/Used for/.test(h) || !/Income/.test(h)) throw x.id + ' card incomplete'; }
    if (!/Safe from raids/.test(resTipHTML('food'))) throw 'no protection line';
  });
  /* ----- save protection ----- */
  const S_ = () => Saves._, qaId = () => 'qa' + Math.random().toString(36).slice(2, 10);
  const liveP = () => JSON.stringify({ ...G, explored: Array.from(G.explored).join(''), schema: Saves.SCHEMA });
  const wipeSlot = id => { for (const k of [S_().SLOT(id), S_().GEN(id, 'a'), S_().GEN(id, 'b'), S_().LOCK(id)]) localStorage.removeItem(k); };
  const wipeBackups = async id => Saves.Backups.del((await Saves.Backups.list(id)).map(r => r.k));
  test('Saves', 'Checksummed saves round-trip and catch damage', () => {
    const { wrap, unwrap } = S_(), P = liveP(), raw = wrap(P);
    if (unwrap(raw).data.b.keep !== G.b.keep) throw 'round-trip changed the City Level';
    try { unwrap(raw.slice(0, -40)); throw 'truncated save accepted'; } catch (e) { if (!/cut short/.test(e.message || e)) throw e; }
    const i = raw.indexOf('"t":') + 4, bad = raw.slice(0, i) + (raw[i] === '9' ? '8' : '9') + raw.slice(i + 1);
    try { unwrap(bad); throw 'edited save accepted'; } catch (e) { if (!/checksum/.test(e.message || e)) throw e; }
    const legacy = JSON.parse(P); delete legacy.schema; if (unwrap(JSON.stringify(legacy)).data.schema !== Saves.SCHEMA) throw 'old save not migrated';
  });
  test('Saves', 'Newer formats and broken data are refused', () => {
    const { migrate, validate } = S_();
    try { migrate({ schema: Saves.SCHEMA + 1 }); throw 'newer save accepted'; } catch (e) { if (!/newer version/.test(e.message || e)) throw e; }
    const d = JSON.parse(liveP()); if (validate(d).length) throw 'live game fails validation: ' + validate(d);
    d.res.food = null; d.explored = '01'; d.b.keep = 0; const p = validate(d).join();
    for (const w of ['resources', 'map exploration', 'City Level']) if (!p.includes(w)) throw 'missed ' + w;
  });
  test('Saves', 'Two copies: a failed or damaged write keeps the last good save', () => {
    const { wrap, writeSlot, readSlot, GEN } = S_(), id = qaId(), P = liveP(), r1 = wrap(P), sp = Storage.prototype.setItem;
    try {
      writeSlot(id, r1); const r2 = wrap(P, { n: 2 }); writeSlot(id, r2);
      if (readSlot(id).all.length !== 1) throw 'old copy not removed';
      Storage.prototype.setItem = function (k, v) { if (k.includes(id)) throw new Error('QuotaExceededError'); return sp.call(this, k, v); };
      let threw = false; try { writeSlot(id, wrap(P)); } catch (e) { threw = true; } Storage.prototype.setItem = sp;
      if (!threw || readSlot(id).best.raw !== r2) throw 'failed write lost the save';
      const other = readSlot(id).all[0].g === 'a' ? 'b' : 'a', dmg = wrap(P); localStorage.setItem(GEN(id, other), dmg.slice(0, -100));
      const R = readSlot(id); if (!R.best || R.best.raw !== r2 || !R.all.some(x => x.err)) throw 'damaged newer copy was preferred';
    } finally { Storage.prototype.setItem = sp; wipeSlot(id); }
  });
  test('Saves', 'Backups rotate, compress and restore exactly', async () => {
    const B = Saves.Backups; if (!B.ok()) return 'no IndexedDB (skipped)'; const id = qaId(), raw = S_().wrap(liveP());
    try {
      for (let i = 0; i < B.KEEP.roll + 3; i++) await B.put(id, 'roll', raw, { title: 'QA', day: 1, keep: 1 }, 'b' + String(i).padStart(3, '0'));
      const l = await B.list(id); if (l.length !== B.KEEP.roll) throw `kept ${l.length}, wanted ${B.KEEP.roll}`;
      const g = await B.get(l[0].k); if (g.raw !== raw) throw 'backup content changed';
      delete B._lastRoll[id]; if (!await B.rotate(id, raw, {})) throw 'rotation did not run'; if (await B.rotate(id, raw, {})) throw 'rotation not throttled';
      const kinds = new Set((await B.list(id)).map(r => r.kind)); for (const k of ['roll', 'hour', 'day']) if (!kinds.has(k)) throw 'no ' + k + ' backup';
    } finally { await wipeBackups(id); }
  });
  test('Saves', 'Export files are verified on import', () => {
    const { wrap, fileFor } = S_(), raw = wrap(liveP()), f = fileFor(raw, 'QA realm');
    if (!/^qa-realm-day\d+-\d{4}-\d\d-\d\d\.emberveil\.json$/.test(f.name)) throw 'file name ' + f.name;
    const p = Saves.parseImport(f.text); if (p.title !== 'QA realm' || p.data.b.keep !== G.b.keep) throw 'import changed the game';
    const j = f.text.indexOf('\\"t\\":'); const bad = f.text.slice(0, j + 6) + (f.text[j + 6] === '9' ? '8' : '9') + f.text.slice(j + 7);
    try { Saves.parseImport(bad); throw 'tampered file accepted'; } catch (e) { if (!/checksum|readable/.test(e.message || e)) throw e; }
    try { Saves.parseImport('{"format":"something-else"}'); throw 'foreign file accepted'; } catch (e) { if (!/not an Emberveil/.test(e.message || e)) throw e; }
  });
  test('Saves', 'Only one tab saves a game', () => {
    const { LOCK, lockHolder } = S_(), id = qaId();
    try { localStorage.setItem(LOCK(id), JSON.stringify({ tab: 'other', at: Date.now() })); if (!lockHolder(id)) throw 'lock ignored';
      localStorage.setItem(LOCK(id), JSON.stringify({ tab: 'other', at: Date.now() - 60000 })); if (lockHolder(id)) throw 'stale lock honoured'; } finally { localStorage.removeItem(LOCK(id)); }
  });
  test('Saves', 'Recovery screen lists backups and keeps the damaged copy', async () => {
    const { wrap, GEN } = S_(), B = Saves.Backups, id = qaId(), raw = wrap(liveP());
    try {
      localStorage.setItem(GEN(id, 'a'), raw.slice(0, -50)); await B.put(id, 'day', raw, { title: 'QA', day: 1, keep: G.b.keep }, '2026-01-01');
      Saves.recover(id, ['QA']);
      let el = null; for (let i = 0; i < 60 && !(el = document.querySelector('#recovery .rclist')); i++) await new Promise(r => setTimeout(r, 50));
      if (!el) throw 'no recovery screen'; if (!el.querySelector('[data-rc=restore]')) throw 'no restore button';
      if (!document.querySelector('#recovery [data-rc=damaged]')) throw 'no damaged download';
      if (!(await B.list(id)).some(r => r.kind === 'damaged')) throw 'damaged copy not kept';
    } finally { const r = document.querySelector('#recovery'); if (r) r.remove(); wipeSlot(id); await wipeBackups(id); }
  });
  test('Saves', 'Disk copies round-trip through the local server', async () => {
    const D = Saves.Disk; if (!await D.probe()) return 'server without the disk API (skipped)'; const id = qaId(), raw = S_().wrap(liveP());
    try {
      if (!await D.put(id, raw, 'manual')) throw 'write failed: ' + D.err;
      const l = (await D.list(id)).map(f => f.name); if (!l.includes('latest.json') || !l.some(n => n.startsWith('daily/')) || !l.some(n => n.startsWith('manual/'))) throw 'files: ' + l;
      if (await D.get(id, 'latest.json') !== raw) throw 'disk copy differs';
      const r = await fetch('/api/ping'); if (r.status !== 403) throw 'API answered without its header';
    } finally { await D.remove(id); }
  });
  test('UI', 'Menu opens with saves and settings', () => { openSaves(); const ok = document.querySelector('[data-set=quality]') && document.querySelector('.slots'); closeModal(); if (!ok) throw 'menu incomplete'; });
  test('UI', 'Tutorial steps resolve', () => { for (const s of Tut.STEPS) { if (!s.title || !s.text) throw 'step missing text'; try { s.target && s.target(); } catch (e) { throw `${s.title}: ${e.message || e}`; } } });
  test('UI', 'Dev console commands run', () => { for (const c of ['help', 'give all 1000', 'weather clear', 'speed 1']) { Con.run ? Con.run(c) : null; } });

  /* ----- audio ----- */
  test('Audio', 'Sound engine and effects', () => { if (!window.Sound) throw 'no sound module'; Sound.unlock(); for (const n of ['click', 'build', 'complete', 'train', 'research', 'clash', 'victory', 'warpIn']) Sound.play(n, { gap: 0 }); return Sound.ready ? 'running, theme ' + Sound.theme : 'waiting for a click to unlock audio'; });

  /* ----- 3D views (async) ----- */
  test('Views', 'Realm map frame rate', async () => { await frames(5); return (await fps()) + ' fps'; });
  test('Views', '3D city enters, renders, exits', async () => { City3D.enter(); await wait(1200); if (!City3D.active) throw 'did not enter'; const f = await fps(); City3D.exit(); await wait(900); if (City3D.active) throw 'did not exit'; return f + ' fps'; });
  test('Views', 'Star map enters, renders, exits', async () => { if (!window.Starmap) return 'no star map'; Starmap.enter(); await wait(1200); const f = await fps(); Starmap.exit(); await wait(900); return f + ' fps'; });
  test('Views', 'Portrait studio draws the captain', async () => { if (!window.Avatar) return 'no wardrobe'; const t0 = performance.now(); Avatar.open(); await wait(50); if (!Avatar._dbg().figure) throw 'no portrait'; for (const tab of ['face', 'features', 'hair', 'outfit', 'mood']) document.querySelector(`#wardPanel [data-w=tab][data-v=${tab}]`).click(); document.querySelector('#wardrobe [data-w=random]').click(); const ms = Math.round(performance.now() - t0); Avatar.close(); const url = Avatar.portrait('cockpit'); if (!url.startsWith('data:image/svg')) throw 'portrait url'; return `${ms} ms`; });

  /* ----- soak ----- */

  /* ----- City 1-100 ----- */
  test('Progression', 'Cost and time curves rise to level 100', () => { for (const id of BIDS) { let pc = 0, pt = 0; for (let L = 0; L < MAX_LV; L++) { const c = sum(bCost(id, L)), t = bTime(id, L); if (!(c >= pc && t >= pt) || !isFinite(c) || !isFinite(t)) throw `${id} at ${L}`; pc = c; pt = t; } } const top = bTime('keep', 99) / 3600; if (top > 1000 || top < 6) throw `keep 99→100 takes ${top.toFixed(1)} h`; });
  test('Progression', 'Builder slots grow at 30 and 60', () => { const k = G.b.keep; G.b.keep = 29; const a = builderSlots(); G.b.keep = 30; const b = builderSlots(); G.b.keep = 60; const c = builderSlots(); G.b.keep = k; if (a !== 2 || b !== 3 || c !== 4) throw [a, b, c].join(); });
  test('Progression', 'Keep waits on its prerequisites', () => { const s = { ...G.b }; for (const id of BIDS) G.b[id] = 20; G.b.wall = 5; give(); clearB(); const e = startBuild('keep'); Object.assign(G.b, s); clearB(); if (!e || !/needs/i.test(e)) throw 'keep built with a low wall: ' + e; });
  test('Progression', 'Eras cover 1-100', () => { for (let L = 1; L <= 100; L++) if (!eraOf(L) || eraOf(L).from > L || eraOf(L).to < L) throw 'gap at ' + L; });
  test('Progression', 'Upgrades reach level 100', () => { const s = { ...G.b }; give(); clearB(); for (const id of BIDS) G.b[id] = 99; G.b.wall = 99; const r0 = { ...G.res }; for (const [r, v] of Object.entries(bCost('keep', 99))) G.res[r] = Math.max(G.res[r], v); const e = startBuild('keep'); Object.assign(G.res, r0); if (e) { Object.assign(G.b, s); throw e; } G.q[buildQueues()[0].qk].end = G.t; advance(1); const L = G.b.keep, e2 = startBuild('keep'); Object.assign(G.b, s); clearB(); if (L !== 100 || !e2) throw `keep ${L}, second: ${e2}`; });
  test('Progression', 'Offline catch-up advances queues', () => { give(); clearB(); G.q.train = null; G.b.farm = Math.min(G.b.farm, G.b.keep - 1); startBuild('farm'); const L = G.b.farm, r = G.res.food; G.prog.lastReal = Date.now() - 3 * 3600e3; const o = offlineCatchUp(); clearB(); if (!o || G.b.farm !== L + 1 || !(G.res.food > r)) throw 'nothing happened'; });
  test('Progression', "Newcomer's Peace holds through the Founding Era and three days", () => { const k = G.kingdoms.find(x => x.id !== 'you'), kp = G.b.keep, st = k.stance, pv = k.provoked, saveT = { ...k.troops }, f0 = G.founded, l0 = G.peaceLifted; G.peaceLifted = false; for (const t of TT) k.troops[t] = 1e6; G.b.keep = 10; G.founded = Date.now() - 10 * 864e5; k.stance = 'war'; k.provoked = false; let hit = 0; for (let i = 0; i < 200; i++) { delete G.intents[k.id]; planAI(k); if (G.intents[k.id] && G.intents[k.id].tId === 'you') hit++; } G.b.keep = 12; G.founded = Date.now(); if (!peaceActive()) throw 'peace ended inside the first three days'; G.founded = Date.now() - 4 * 864e5; let after = 0; for (let i = 0; i < 200; i++) { delete G.intents[k.id]; planAI(k); if (G.intents[k.id] && G.intents[k.id].tId === 'you') after++; } delete G.intents[k.id]; Object.assign(k.troops, saveT); G.b.keep = kp; k.stance = st; k.provoked = pv; G.founded = f0; G.peaceLifted = l0; if (hit) throw `attacked ${hit}x before City Level 11`; if (!after) throw 'never attacks after the peace'; return `0 attacks before, ${after}/200 plans after`; });
  /* ----- tiers ----- */
  test('Tiers', 'Twenty troop types in four lines', () => { if (TT.length !== 20) throw TT.length; for (const l of LINES) for (let t = 1; t <= 5; t++) { const k = t === 1 ? l : l + t; if (!TROOPS[k] || TROOPS[k].tier !== t || TROOPS[k].line !== l) throw k; } });
  test('Tiers', 'Higher tiers are stronger and pricier', () => { for (const l of LINES) for (let t = 2; t <= 5; t++) { const a = TROOPS[t === 2 ? l : l + (t - 1)], b = TROOPS[l + t]; if (!(b.atk > a.atk && b.hp > a.hp && sum(b.cost) > sum(a.cost))) throw l + t; } });
  test('Tiers', 'Locked tiers are refused, unlocked train', () => { give(); G.q.train = null; const k = G.b.keep; G.b.keep = 20; const e1 = startTrain('spear2', 10); G.b.keep = 21; const e2 = startTrain('spear2', 10); G.b.keep = k; const n = G.troops.spear2; if (!e1 || e2) throw `${e1} / ${e2}`; advance(G.q.train.end - G.t + 1); if (G.troops.spear2 !== n + 10) throw 'not trained'; });
  test('Tiers', 'Promotion converts troops', () => { give(); G.q.train = null; const k = G.b.keep; G.b.keep = 41; G.troops.archer += 100; const a = G.troops.archer, b = G.troops.archer3; const e = startPromote('archer', 'archer3', 100); G.b.keep = k; if (e) throw e; G.q.train.end = G.t; step(.5); if (G.troops.archer !== a - 100 || G.troops.archer3 !== b + 100) throw 'counts wrong'; });
  test('Tiers', 'Counters work across tiers', () => { let w = 0; for (let i = 0; i < 30; i++) if (battle(makeSide('camp', fullTroops({ spear3: 1000 }), null), makeSide('camp', fullTroops({ rider3: 1000 }), null)).win) w++; if (w < 20) throw w; });
  test('Tiers', 'High-level camps field higher tiers', () => { const t = campTroops(30); if (!(t.spear4 > 0 || t.spear5 > 0 || t.archer4 > 0)) throw JSON.stringify(t); if (!finite(t)) throw 'NaN'; });
  /* ----- commanders ----- */
  test('Commanders', 'Roster of 60 with the planned rarities', () => { const c = [0, 1, 2, 3, 4].map(r => COMMANDERS.filter(d => d.rarity === r).length).join(); if (COMMANDERS.length !== 60 || c !== '12,14,14,12,8') throw c; if (new Set(COMMANDERS.map(d => d.id)).size !== 60) throw 'duplicate ids'; for (const d of COMMANDERS) if (!FACTIONS[d.faction] || !ARCH[d.trees[0]] || !TROOPS[d.spec]) throw d.id; });
  test('Commanders', 'Every commander has a distinct face', () => { const set = new Set(COMMANDERS.map(d => JSON.stringify(cmdLook(d)))); if (set.size !== 60) throw set.size + ' unique'; if (!/^<img/.test(face('eadric', 40))) throw 'face markup'; });
  test('Commanders', 'Altar pity guarantees Epic by 30 and Legendary by 90', () => { const P = G.prog; P.pity = { epic: 0, leg: 0 }; P.esig = 1e6; let sinceE = 0, sinceL = 0, maxE = 0, maxL = 0; for (let i = 0; i < 400; i++) { const r = altarPull(1).out[0].rarity; sinceE++; sinceL++; if (r >= 3) { maxE = Math.max(maxE, sinceE); sinceE = 0; } if (r === 4) { maxL = Math.max(maxL, sinceL); sinceL = 0; } } if (maxE > 30 || maxL > 90) throw `${maxE} / ${maxL}`; });
  test('Commanders', 'Duplicates become sigils; stars raise the cap', () => { const id = G.cmds[0].id, c = cmdState(id); c.stars = 1; G.prog.csig[id] = 0; grantCommander(id); if (G.prog.csig[id] !== 10) throw 'dup gave ' + G.prog.csig[id]; const e = starUp(id); if (e || c.stars !== 2 || levelCap(c) !== 30) throw e || c.stars; });
  test('Commanders', 'Level cap follows stars', () => { const c = G.cmds[0]; c.stars = 1; c.level = 1; c.xp = 0; gainXP(c.id, 1e9); if (c.level !== 20) throw c.level; });
  test('Commanders', 'Exchange recruits a met commander', () => { const d = COMMANDERS.find(x => !owned(x.id) && x.unlock === 'altar'); if (!d) return; G.prog.met[d.id] = true; G.prog.esig = 1e5; G.prog.csig[d.id] = 0; exchangeBuy(d.id, 5); exchangeBuy(d.id, 5); if (!owned(d.id)) throw 'not recruited'; });
  test('Commanders', 'Two commanders lead one army', () => { const [a, b] = G.cmds; const S1 = makeSide('you', { spear: 100 }, a.id), S2 = makeSide('you', { spear: 100 }, a.id, b.id); if (!(S2.atk >= S1.atk)) throw 'secondary added nothing'; });
  test('Commanders', 'Legendary questlines are defined', () => { for (const d of COMMANDERS.filter(x => x.rarity === 4)) if (!LEGEND_QUESTS[d.id] || LEGEND_QUESTS[d.id].length !== 3) throw d.id; });
  /* ----- talents ----- */
  test('Talents', 'Nine journeys: classes, crossroads, evolutions, a keystone, summit and Mastery', () => { if (Object.keys(CMD_TREES).length !== 9) throw 'trees'; for (const t in CMD_TREES) { const n = CMD_TREES[t]; if (n.length !== 16 + (t === 'vanguard' ? 1 : 0)) throw t + ' size ' + n.length; if (n.filter(x => x.evo).length !== 3 || n.filter(x => x.cls === 'keystone').length < 1 || n.filter(x => x.cls === 'crossroads').length !== 6 || !n.some(x => x.summit) || !n.some(x => x.mastery)) throw t + ' shape'; for (const x of n) if (!TCLASS[x.cls || 'attribute']) throw x.id; } });
  test('Talents', 'Road order, crossroads and respec', () => { const c = G.cmds[0], d = cmdDef(c.id), tr = d.trees[0], N = CMD_TREES[tr]; c.tal = {}; c.respec = null; c.level = 20; if (!talentAdd(c.id, tr, N.find(n => n.step === 1).id)) throw 'skipped the road'; for (let i = 0; i < 3; i++) talentAdd(c.id, tr, N[0].id); if (talentAdd(c.id, tr, N.find(n => n.step === 1).id)) throw 'next stop shut'; const [fa, fb] = N.filter(n => n.step === 2); talentAdd(c.id, tr, fa.id); if (!talentAdd(c.id, tr, fb.id)) throw 'both crossroads taken'; if (talentRespec(c.id) || talentSpent(c)) throw 'respec'; if (!talentRespec(c.id)) throw 'second respec'; });
  test('Talents', 'Old talent saves are refunded once', () => { const c = G.cmds[0]; c.tal = { vanguard: { vanguard00: 3 } }; c.talV = 1; migrateTalents(); if (talentSpent(c) || c.talV !== TALENT_V) throw 'not refunded'; });
  test('Abilities', 'Every commander has 1-5 abilities on their own roads', () => { for (const d of COMMANDERS) { const a = abilitiesOf(d); if (a.length !== RARITY[d.rarity].skills) throw d.id; for (const x of a) if (!d.trees.includes(x.road) || !(x.fx in FX_ICON)) throw d.id + ' ' + x.name; } });
  test('Abilities', 'Moves fire in battle and are logged', () => { const id = G.cmds[0].id; let n = 0; for (let i = 0; i < 10; i++) { const r = battle(marchSide('you', { spear: 800, archer: 800, rider: 800 }, id, null, 'camp'), (() => { const D = makeSide('camp', campTroops(5), null); D.abil = campAbilities(5); return D; })()); n += r.log.filter(e => !e.round).length; if (!r.log.some(e => e.round)) throw 'no round log'; } if (!n) throw 'no ability fired'; });
  test('Abilities', 'Road points make abilities stronger', () => { const c = G.cmds[0], d = cmdDef(c.id), ab = abilitiesOf(d)[0]; c.tal = {}; const p0 = abilityPower(c.id, ab); c.level = 30; const N = CMD_TREES[ab.road]; for (let i = 0; i < 3; i++) talentAdd(c.id, ab.road, N[0].id); if (!(abilityPower(c.id, ab) > p0)) throw 'no growth'; c.tal = {}; });
  test('Abilities', 'An idle commander leads the city defense', () => { for (const c of G.cmds) c.busy = false; if (!wardCommander()) throw 'none'; });
  test('Audio', 'Forty named tracks across eight moods, with skip', () => { const t = Sound.tracks(); if (t.length < 36) throw 'only ' + t.length; if (new Set(t.map(x => x.name)).size !== t.length) throw 'duplicate names'; if (new Set(t.map(x => x.mood)).size < 8) throw 'moods'; if (typeof Sound.skip !== 'function') throw 'skip'; });
  test('Battle', 'Morale, routs and terrain', () => { let rout = 0; for (let i = 0; i < 30; i++) { const r = battle(makeSide('camp', { spear: 1000, archer: 1000 }, null), makeSide('camp', { spear: 1000, archer: 1000 }, null)); if (!r.mtl || r.mtl.length < 2) throw 'no morale timeline'; if (r.routed) rout++; } if (!rout) throw 'even fights never rout'; if (!TERRAIN_NAME[terrainAt(G.cities ? 100 : 100, 100)]) throw 'terrain'; });
  test('Battle', 'Keystones change battles', () => { const c = G.cmds.find(x => cmdDef(x.id).trees[0] === 'cavalry') || G.cmds[0], road = cmdDef(c.id).trees[0], keep = c.tal; c.tal = greedyBuild(c.id, 99); const ks = CMD_TREES[road].find(n => n.cls === 'keystone'); if (!(c.tal[road] || {})[ks.id]) { c.tal = keep; throw 'greedy build missed the keystone'; } const S = marchSide('you', { spear: 500 }, c.id, null, 'camp'); c.tal = keep; if (!S[ks.ks]) throw 'keystone not on side'; });
  test('Battle', 'Pairs get a doctrine', () => { const [a, b] = G.cmds; const D = doctrineOf(a.id, b.id); if (!D || !D.name) throw 'none'; const S = makeSide('you', { spear: 100 }, a.id, b.id); if (!S.doctrine) throw 'not on side'; if (!DOCTRINES.find(x => x.name === 'Hammer and Anvil')) throw 'missing Hammer and Anvil'; });
  test('Talents', 'Evolutions transform abilities', () => { const c = G.cmds.find(x => abilitiesOf(cmdDef(x.id)).some(a => a.fx !== 'passive')), d = cmdDef(c.id), ab = abilitiesOf(d).find(a => a.fx !== 'passive'), keep = c.tal; c.tal = { [ab.road]: Object.fromEntries(CMD_TREES[ab.road].filter(n => n.step <= 4 && (!n.fork || n.id.endsWith('a'))).map(n => [n.id, 1])) }; const evo = abilitiesFor(c.id).find(a => a.evo); c.tal = keep; if (!evo || evo.name === ab.name) throw 'not evolved'; });
  test('Talents', 'Build strings round-trip and validate', () => { const c = G.cmds[0], tal = greedyBuild(c.id, 20), s = exportBuild(c.id, tal), r = importBuild(s); if (r.err || JSON.stringify(r.tal) !== JSON.stringify(Object.fromEntries(Object.entries(tal).filter(([, v]) => Object.keys(v).length)))) throw 'round trip'; if (!validateBuild(c.id, { [cmdDef(c.id).trees[0]]: { [CMD_TREES[cmdDef(c.id).trees[0]][5].id]: 1 } }, 99)) throw 'accepted a skipped step'; if (!importBuild('nonsense').err) throw 'accepted junk'; });
  test('Talents', 'Mastery has diminishing returns', () => { if (!(masteryValue(1, 50) < 50 * .8 && masteryValue(1, 2) > 1.9)) throw 'curve'; });
  test('Commanders', 'Lower rarities start with more points and learn faster', () => { if (!(RARITY_EDGE[0].start > RARITY_EDGE[4].start && RARITY_EDGE[0].xp > RARITY_EDGE[4].xp)) throw 'no edge'; });
  test('Commanders', 'Service records and titles', () => { const c = G.cmds[0], keep = c.rec; c.rec = null; const r = battle(marchSide('you', { spear: 3000 }, c.id, null, 'camp'), makeSide('camp', campTroops(1), null)); for (let i = 0; i < 25; i++) recordBattle(c.id, null, r, { side: 'A', kind: 'camp' }); const rec = c.rec; c.rec = keep; if (rec.battles !== 25 || rec.wins !== 25 || !rec.titles.includes('bane')) throw JSON.stringify(rec.titles); });
  test('Commanders', 'Studio opens, plans and simulates', () => { const id = G.cmds[0].id; openStudio(id); csAct('plan'); const n = CMD_TREES[CS.tree][0]; csAct('learn', n.id); if (!CS.plan || !CS.plan.tal[CS.tree]) throw 'plan'; csAct('undo'); if ((CS.plan.tal[CS.tree] || {})[n.id]) throw 'undo'; const S = simulate(id, {}, { foe: 'camp3', size: 1000, n: 10, terrain: 'plains' }, null); closeStudio(); if (!(S.res.w >= 0 && S.n === 10)) throw 'sim'; });
  test('Gear', 'Items equip, stack sets and reach the battle side', () => { const c = G.cmds.find(x => !x.busy) || G.cmds[0], keep = { eq: c.eq, busy: c.busy }, gs = G.gear; G.gear = null; c.busy = false; c.eq = {}; const a0 = makeSide('you', { spear: 100 }, c.id).def; for (const s of Object.keys(GSLOT)) { const it = makeItem(s, 4); it.set = 'warden'; it.stats = { def: .05 }; if (equip(c.id, it.id)) throw 'equip'; } const k = gearKeys(c.id); const a1 = makeSide('you', { spear: 100 }, c.id).def; c.eq = keep.eq; c.busy = keep.busy; G.gear = gs; if (!(k.morale >= .25 && k.def > .2)) throw 'sets ' + JSON.stringify(k); if (!(a1 > a0)) throw 'not on side'; });
  test('Gear', 'Forge, reforge and salvage', () => { const gs = G.gear, r0 = { ...G.res }; G.gear = null; for (const k of RES) G.res[k] = 1e7; const f = forge('weapon', 'spear'); if (f.err) throw f.err; const st = itemStats(f.it).spear_atk || Object.values(itemStats(f.it))[0]; if (reforge(f.it.id)) throw 'reforge'; if (!(Object.values(itemStats(f.it))[0] > st * 1.05)) throw 'reforge did nothing'; if (salvage(f.it.id) || gearState().items.length) throw 'salvage'; G.gear = gs; Object.assign(G.res, r0); });
  test('Training', 'Drills run, block marching and pay out', () => { const c = G.cmds.find(x => !x.busy), r0 = { ...G.res }, keep = G.cmds.map(x => x.drill); for (const k of RES) G.res[k] = 1e7; for (const x of G.cmds) if (x.drill) { x.drill = null; x.busy = false; } const xp0 = c.xp + c.level * 1e6; const err = startDrill(c.id, 'drill', 1); if (err) throw err; if (!c.busy) throw 'not busy'; G.t += GAME_HOUR + 1; trainTick(); G.t -= GAME_HOUR + 1; if (c.busy || c.drill) throw 'not finished'; if (!(c.xp + c.level * 1e6 > xp0)) throw 'no xp'; Object.assign(G.res, r0); });
  test('Talents', 'Every road but the Star Road has a Tactical stop', () => { for (const t in CMD_TREES) if (t !== 'starward' && !CMD_TREES[t].some(n => n.cls === 'tactical')) throw t; });
  test('Battle', 'Formation and counterattacks work', () => { const mk = k => { const S = makeSide('camp', { spear: 1000, archer: 1000 }, null); S[k] = .3; return S; }; let fr = 0, cr = 0; for (let i = 0; i < 20; i++) { const a = battle(mk('formation'), makeSide('camp', { spear: 1000, archer: 1000 }, null)); if (a.win) fr++; } if (fr < 13) throw 'formation weak ' + fr; const A = makeSide('camp', { spear: 1000 }, null); A.counter = .5; A.abil = []; const D = makeSide('camp', { spear: 1000 }, null); D.abil = campAbilities(5); const r = battle(A, D); if (!r.log.some(e => e.name === 'Counterattack')) throw 'no counterattack logged'; });
  test('Commanders', 'Build library, saga and balance report', () => { const id = G.cmds[0].id, P = presetBuilds(id); if (P.length < 3) throw 'presets'; for (const p of P) if (validateBuild(id, p.tal, 99)) throw 'invalid preset ' + p.name; const s = sagaText(id); if (!s.length || !s[0].includes(cmdDef(id).name)) throw 'saga'; });
  test('Commanders', 'Portraits draw armour, helms, hoods, fur and surcoats', () => { for (const [o, h] of [['warplate', 'none'], ['fur', 'warhelm'], ['tabard', 'hood']]) { const svg = Portrait.svg({ ...cmdLook(COMMANDERS[0]), outer: o, head: h }, { size: 120, bgCol: '#888' }); if (!svg.includes('<svg') || svg.includes('undefined') || svg.includes('NaN')) throw o + '/' + h; } });
  test('World', 'The Reach is divided into living provinces', () => { const W = G.world; if (!W || W.provs.length < 18) throw 'provinces ' + (W && W.provs.length); for (const k of G.kingdoms) if (!W.provs.some(p => p.seat === k.id && p.owner === k.id)) throw 'seat ' + k.id; if (W.mk.length !== 3) throw 'markets'; if (!WGRID || !WPSEGS.length) throw 'grid'; for (const k of ais()) if (!k.civ || !k.civ.ruler || W.gens.filter(g => g.realm === k.id && g.status === 'serving').length < 2) throw 'civ ' + k.id; });
  test('World', 'Catch-up is deterministic', () => { if (!worldDeterminism(1200)) throw 'two catch-ups from one save differ'; });
  test('World', 'A year away: safeguards hold', () => { const r = worldReport(YEAR, true); window.__wr1 = r; if (r.maxShare > .45) throw 'conquest ' + r.maxShare; if (r.priceMin < .5 || r.priceMax > 2.6) throw 'prices'; if (r.youProvinces[1] < r.youProvinces[0]) throw 'you lost land while away'; if (r.majorEvents < 3) throw 'stagnant: ' + r.majorEvents; if (r.maxWarDays > 6.5) throw 'forever war ' + r.maxWarDays; if (r.troopsMax > 4e5) throw 'runaway armies'; });
  test('World', 'A year online: no piling on, no stagnation', () => { const r = worldReport(YEAR, false); window.__wr2 = r; if (r.hostileVsYouMax > 2) throw 'piling on ' + r.hostileVsYouMax; if (r.longestQuietDays > 3) throw 'quiet ' + r.longestQuietDays; if (r.maxShare > .45) throw 'conquest'; });
  test('World', 'The steward never spends while you are away', () => { const W = G.world, k = ais()[0], g = makeGeneral(k, 5); g.status = 'free'; addDecision('general', { gen: g.id }); const d = W.dec[W.dec.length - 1]; d.until = W.clock - 1; const gold = G.res.gold, del = W.deleg.decisions; W.deleg.decisions = true; W.offline = true; try { decisionStep(); } finally { W.offline = false; W.deleg.decisions = del; } if (G.res.gold !== gold) throw 'gold spent'; if (W.dec.includes(d)) throw 'not settled'; g.status = 'serving'; });
  test('World', 'Command centre and map lenses render', () => { const sub = UI.wsub, lens = G.world.lens; try { for (const s of ['court', 'realms', 'intel', 'markets', 'chron']) { UI.wsub = s; const h = TABS.realms(); if (/undefined|NaN/.test(h.replace(/data-[a-z]+="[^"]*"/g, ''))) throw s + ' shows undefined/NaN'; } for (const l in LENS) { G.world.lens = l; rebuildLayer(); } } finally { UI.wsub = sub; G.world.lens = lens; G.world.mapDirty = true; } });
  test('World', 'Markets, contracts and provinces work', () => { const W = G.world, m = W.mk.findIndex(x => !marketClosed(x)); if (m >= 0) { const g = G.res.gold, f = G.res.food; G.res.gold += 1e6; if (marketTrade(m, 'food', 1000, true)) throw 'buy'; if (G.res.food !== f + 1000) throw 'no food'; G.res.gold = g; } const p = provsOf('you').find(x => !x.seat); if (p) { const v = provBonus('food'); if (!(v > 0)) throw 'no province bonus'; } });
  test('City', 'Ages pace the road to City Level 100', () => { let s = 0; for (let L = 11; L < 100; L++) { if (KEEP_DAYS[L + 1] < KEEP_DAYS[L] * .999) throw 'not monotonic at ' + L; } for (let L = 1; L < 100; L++) s += KEEP_DAYS[L]; if (Math.abs(s - 1200) > 15) throw 'keep total ' + s; for (const a of AGES) for (const [id, lv] of a.gate) if (!BUILDINGS[id] || lv >= a.from) throw 'bad gate ' + a.id; });
  test('City', 'Simulated players hit the Age targets', () => { const i = citySim('idle', 1210, [90, 365, 1200]).snaps, m = citySim('military', 1210, [1200]).snaps; window.__cs = { i, m }; if (i[0].keep < 34 || i[0].keep > 46) throw 'day 90 keep ' + i[0].keep; if (i[1].keep < 56 || i[1].keep > 72) throw 'year 1 keep ' + i[1].keep; if (i[2].keep < 97) throw 'day 1200 keep ' + i[2].keep; if (m[0].keep >= i[2].keep) throw 'military spending should slow building'; });
  test('City', 'Plans resolve prerequisites', () => { const b = Object.fromEntries(BIDS.map(id => [id, 1])); const s = planSteps('keep', 11, { ...b, keep: 10 }); const ids = new Set(s.map(x => x.id)); for (const id of ['farm', 'mill', 'wall', 'keep']) if (!ids.has(id)) throw 'missing ' + id; if (s[s.length - 1].id !== 'keep') throw 'keep not last'; const t = planSteps('farm', G.b.keep + 2); if (!t.some(x => x.id === 'keep')) throw 'farm above keep needs keep'; });
  test('City', 'Builders follow the plan and the administrator', () => { give(); clearB(); const C = G.city, p0 = C.plan.slice(), a0 = { ...C.admin }; try { C.plan = []; C.paused = false; G.b.farm = Math.min(G.b.farm, G.b.keep - 1); planAdd('farm', G.b.farm + 1); cityTick(3); if (!isBuilding('farm')) throw 'plan not started'; clearB(); C.plan = []; C.admin.on = true; C.admin.reserve = 0; cityTick(3); if (!buildQueues().length) throw 'administrator idle'; } finally { clearB(); C.plan = p0; Object.assign(C.admin, a0); } });
  test('City', 'Plans continue while you are away', () => { give(); clearB(); const C = G.city, p0 = C.plan.slice(), f = G.b.farm; try { G.b.farm = Math.min(G.b.farm, G.b.keep - 3); const L = G.b.farm; C.plan = [{ id: 'farm', to: L + 2 }]; C.paused = false; G.prog.lastReal = Date.now() - 6 * 3600e3; const o = offlineCatchUp(); if (G.b.farm < L + 1) throw 'no progress offline (' + L + '→' + G.b.farm + ')'; } finally { clearB(); C.plan = p0; G.b.farm = f; } });
  test('City', 'Specializations and identity change the realm', () => { const C = G.city, sv = { ...G.b }, sp = { ...C.spec }; try { for (const id of ['mill', 'quarry', 'keep']) G.b[id] = Math.max(G.b[id], SPEC_LV); G.b.keep = Math.max(G.b.keep, SPEC_LV); C.spec = {}; const a = realmMod('prod_wood'); C.specAt = {}; if (chooseSpec('mill', 'sawmill')) throw 'spec refused'; if (!(realmMod('prod_wood') > a + .3)) throw 'no effect'; if (!(realmMod('prod_food') < 0 || realmMod('prod_food') < realmMod('prod_wood'))) throw 'no drawback'; C.spec = { mill: 'sawmill', quarry: 'deep', wall: 'engines', keep: 'chancery' }; G.b.wall = Math.max(G.b.wall, SPEC_LV); const idn = cityIdentity(); if (!idn || idn.id !== 'industry') throw 'no identity'; for (const t in IDENTITY) if (t !== 'balanced' && BIDS.reduce((n, id) => n + (BCAT[id].spec || []).filter(s => s.tag === t).length, 0) < 3) throw t + ' unreachable'; } finally { Object.assign(G.b, sv); C.spec = sp; } });
  test('City', 'City tab, inspector, roadmap and treasury render', () => { for (const id of BIDS) { inspectBuilding(id); const h = $('#modalCard').innerHTML; if (/undefined|NaN/.test(h.replace(/data-[a-z]+="[^"]*"/g, ''))) throw id + ' inspector'; } roadmap(); treasury(); for (const h of [$('#modalCard').innerHTML, cityTabC()]) if (/undefined|NaN/.test(h.replace(/data-[a-z]+="[^"]*"/g, ''))) throw 'undefined/NaN'; closeModal(); });
  test('Talents', 'Builds save and load', () => { const c = G.cmds[0], tr = cmdDef(c.id).trees[0]; c.tal = {}; talentAdd(c.id, tr, CMD_TREES[tr][0].id); talentSave(c.id, 0); c.tal = {}; if (talentLoad(c.id, 0) || talentSpent(c) !== 1) throw 'load'; });
  test('Talents', 'Five realm trees of 60 nodes change production', () => { for (const t in REALM_TREES) if (REALM_TREES[t].length !== 60) throw t; G.prog.realm = {}; G.prog.realmRespec = null; _rm = null; const before = prodRate('food'); G.prog.rpBonus += 50; const n = REALM_TREES.economy.find(x => x.key === 'prod_food'); if (realmAdd('economy', n.id)) throw 'add failed'; if (!(prodRate('food') > before)) throw 'no effect'; });
  test('Talents', 'Realm trees fill about 70% by level 100', () => { const total = Object.values(REALM_TREES).flat().reduce((s, n) => s + n.max, 0), k = G.b.keep; G.b.keep = 100; const e = realmEarned() - (G.prog.rpBonus || 0); G.b.keep = k; const f = e / total; if (f < .45 || f > .9) throw (f * 100).toFixed(0) + '%'; });
  /* ----- guide ----- */
  test('Guide', 'Steward recommends for every focus', () => { for (const f in FOCUS) { G.prog.focus = f; invalidateGuide(); const r = recommendations(); if (!r.length) throw f + ' empty'; for (const x of r) if (!x.text || !x.act) throw 'bad rec'; } G.prog.focus = 'balanced'; });
  test('Guide', 'Tasks complete and pay out', () => { G.prog.tasks = null; ensureTasks(); const t = G.prog.tasks.list[0]; G.prog.stats[t.stat] = (G.prog.stats[t.stat] || 0) + t.n; const s = G.prog.esig; if (claimTask('daily', 0)) throw 'claim failed'; if (!(G.prog.esig > s)) throw 'no sigils'; if (!claimTask('daily', 0)) throw 'claimed twice'; });
  test('Guide', 'About 150 chapters, claimable once', () => { if (CHAPTERS.length < 140) throw CHAPTERS.length; const c = CHAPTERS.find(x => x.test() && !G.prog.chapters[x.id]); if (c) { if (claimChapter(c.id)) throw 'claim'; if (!claimChapter(c.id)) throw 'twice'; } });
  /* ----- events ----- */
  test('Events', 'Festival follows the real-world season', () => { const f = currentFestival(); if (!f || !f.months.includes(new Date().getMonth())) throw 'wrong festival'; });
  test('Events', 'Weekly event earns points and pays milestones', () => { const E = eventState(), w = currentWeekly(); E.week.points = WEEK_MILESTONES[0]; E.week.claimed = []; const s = G.prog.esig; if (claimEvent('week', 0) || !(G.prog.esig > s)) throw 'claim'; const p = E.week.points; emit(w.evt, { lvl: 5, type: 'gold', amt: 10000, win: true }); if (!(E.week.points > p)) throw 'no points from ' + w.evt; });
  test('Events', 'Festival shop spends tokens only', () => { G.prog.tokens = 100; const r = { ...G.res }; if (festShopBuy('res')) throw 'buy'; if (G.prog.tokens !== 85) throw 'tokens ' + G.prog.tokens; if (!(G.res.food > r.food)) throw 'no goods'; G.prog.tokens = 0; if (!festShopBuy('esig')) throw 'bought without tokens'; });
  test('Events', 'Festival mechanic runs', () => { const f = currentFestival(), E = eventState().fest; if (f.id === 'winter') { E.nextWave = G.t; const r = E.round; G.troops.spear += 5000; festivalTick(1); if (E.nextWave <= G.t) throw 'wave did not schedule'; } else if (f.id === 'summer') { const r = tournamentFight(G.cmds[0].id); if (r.err && !/attempts|won/.test(r.err)) throw r.err; } else festivalTick(60); });
  test('Events', 'Festival milestone unlocks its outfit', () => { const E = eventState(), f = currentFestival(); G.prog.outfits = G.prog.outfits.filter(o => o !== f.outfit); E.fest.points = FEST_MILESTONES[2]; E.fest.claimed = [0, 1]; if (claimEvent('fest', 2)) throw 'claim'; if (!G.prog.outfits.includes(f.outfit)) throw 'outfit not unlocked'; });
  test('Events', 'Ladder ranks every realm', () => { const r = ladderRows(); if (r.length !== G.kingdoms.length) throw r.length; if (!r.some(x => x.id === 'you')) throw 'missing you'; });
  /* ----- endgame ----- */
  test('Legacy', 'Ascension waits for level 100', () => { G.prog.asc.shards = 1e5; const k = G.b.keep; if (k < 100 && !ascendLine('spear')) throw 'ascended early'; G.b.keep = 100; const e = ascendLine('spear'); G.b.keep = k; if (e) throw e; });
  test('Legacy', 'Rifts and Wonders appear in the late game', () => { const k = G.b.keep; G.b.keep = 70; G.prog.nextRift = 0; riftTick(); wonderTick(); G.b.keep = k; if (!G.camps.some(c => c.rift)) throw 'no rift'; if (!G.camps.some(c => c.wonder)) throw 'no wonder'; const r = G.camps.find(c => c.rift); if (!(r.max > 0)) throw 'rift has no size'; });
  test('Legacy', 'Rift hits pay shards', () => { const r = G.camps.find(c => c.rift) || (G.b.keep = 70, G.prog.nextRift = 0, riftTick(), G.camps.find(c => c.rift)); const s = G.prog.asc.shards; const res = battle(makeSide('you', fullTroops({ spear5: 20000, archer5: 20000 }), null), makeSide('camp', r.troops, null)); onCampHit(r, res, {}); if (!(G.prog.asc.shards > s)) throw 'no shards'; });
  test('Legacy', 'Campaign chapters scale and resolve', () => { let p = 0; for (let n = 1; n <= 40; n++) { const c = campaignChapter(n); if (!(c.power > p)) throw n; p = c.power; } const k = G.b.keep; G.b.keep = 100; const r = campaignFight(); G.b.keep = k; if (r.err && !/starships/.test(r.err)) throw r.err; });
  test('Legacy', 'Hall of Legends needs six stars', () => { const c = G.cmds[0]; c.stars = 5; if (!legendTrial(c.id).err) throw 'entered at 5 stars'; c.stars = 6; const r = legendTrial(c.id); if (r.err && !/mastered/i.test(r.err)) throw r.err; });
  /* ----- interface ----- */
  test('UI', 'Every tab and sub-view renders', () => { for (const t of Object.keys(TABS)) { setTab(t); if (!$('#tabBody').innerHTML.trim()) throw t + ' empty'; } for (const s of ['roster', 'altar', 'exchange', 'legends']) { UI.csub = s; TABS.cmd(); } for (const t in REALM_DEF) { UI.rsub = 'realm'; UI.rtree = t; TABS.research(); } UI.rsub = 'academy'; openCmd(G.cmds[0].id); closeModal(); showReveal([{ id: G.cmds[0].id, rarity: 2, dup: true }]); closeModal(); setTab('city'); });
  test('Soak', 'Three in-game days without errors or NaN', () => { give(); advance(DAY * 3, 1); if (!finite(G.res)) throw 'NaN resources'; if (!finite(G.troops)) throw 'NaN troops'; if (G.marches.some(m => !Number.isFinite(m.p))) throw 'broken march'; });

  async function run(only) {
    window.__noSave = true;
    const errs = [], onErr = e => errs.push(String(e.message || e.reason || e)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
    const out = [], quiet = window.notify; window.notify = () => { };
    for (const t of T) {
      if (only && !t.group.toLowerCase().includes(only)) continue;
      const a = performance.now(); let ok = true, note = '';
      try { const r = await t.fn(); if (r) note = String(r); } catch (e) { ok = false; note = String(e && e.message || e); }
      out.push({ group: t.group, name: t.name, ok, note, ms: Math.round(performance.now() - a) });
    }
    window.notify = quiet; removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
    if (errs.length) out.push({ group: 'Runtime', name: 'Uncaught errors during QA', ok: false, note: errs.slice(0, 5).join(' | ') });
    const pass = out.filter(r => r.ok).length;
    console.table(out);
    QA.last = out;
    return { pass, fail: out.length - pass, results: out };
  }
  return { run, tests: T };
})();
