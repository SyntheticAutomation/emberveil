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
  test('Army', 'Beatable camps stay near home', () => { const me = player(); for (let i = 0; i < 4; i++) keepNearCamps(); const pw = troopPower(G.troops); const n = G.camps.filter(c => dist(c.x, c.y, me.x, me.y) < 260 && troopPower(c.troops) < pw * .75).length; if (n < 2) throw n + ' beatable nearby'; });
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
  test('Heroes', 'Commander XP levels up', () => { const id = G.cmds[0] && G.cmds[0].id; if (!id) throw 'no commanders'; const c = cmdState(id), L = c.level; gainXP(id, (xpNeed(L) + 1) / CMD_XP_RATE); if (cmdState(id).level <= L && L < 60) throw 'no level gained'; });

  /* ----- research ----- */
  const atlasSnap = () => JSON.stringify({ a: G.atlas, t: G.tech, q: RQ.map(k => G.q[k]), rp: G.prog.rpBonus }), atlasBack = s => { const o = JSON.parse(s); G.atlas = o.a; G.tech = o.t; RQ.forEach((k, i) => G.q[k] = o.q[i]); G.prog.rpBonus = o.rp; G.atlas.v++; _rm = null; };
  test('Research', 'The technology catalogue is sound', () => { const e = atlasValidate(); if (e.length) throw e.slice(0, 3).join('; '); if (TECHS.length < 90) throw 'only ' + TECHS.length; for (const a of AGES.keys()) if (!AGE_N[a]) throw 'empty Age ' + a; for (const d in DISC) if (TECHS.filter(t => t.d === d).length < 5) throw 'thin discipline ' + d; for (const k in TECH) if (!TECH_BY[k] || TECH_BY[k].kind !== 'mastery') throw 'mastery missing ' + k; for (const t of TECHS) { const c = atlasCost(t.id), d = atlasTime(t.id); if (!(d > 0 && isFinite(d)) || Object.values(c).some(v => !(v >= 0 && isFinite(v)))) throw 'bad cost/time ' + t.id; } });
  test('Research', 'Research completes and takes effect', () => { const sv = atlasSnap(); try { give(); G.b.academy = Math.max(1, G.b.academy); RQ.forEach(k => G.q[k] = null); const t = TECHS.find(x => x.kind === 'tech' && x.age === 0 && !atlasDone(x.id) && Object.keys(x.mods).length); if (!t) return; const k0 = Object.keys(t.mods)[0], before = realmMod(k0); const e = atlasStart(t.id); if (e) throw e; G.q.research.end = G.t; advance(1); if (!atlasDone(t.id)) throw 'not discovered'; if (!(realmMod(k0) > before)) throw 'no effect on ' + k0; } finally { atlasBack(sv); } });
  test('Research', 'Breakthroughs unlock capabilities', () => { const sv = atlasSnap(), kp = G.b.keep; try { const A = ensureAtlas(); if (scholarSlots() !== 1 + atlasHas('scholar2') + atlasHas('scholar3')) throw 'slots'; A.done.med_collegium = 1; A.done.mil_pro = 1; A.done.civ_masons = 1; A.done.gov_law = 1; A.v++; if (scholarSlots() < 2) throw 'no second scholar'; if (tierLv(2) !== 18) throw 'tier II at ' + tierLv(2); G.b.keep = 26; if (builderSlots() !== 3) throw 'no early builder'; } finally { G.b.keep = kp; atlasBack(sv); } });
  test('Research', 'Plans queue prerequisites and continue offline', () => { const sv = atlasSnap(); try { give(); G.b.academy = Math.max(1, G.b.academy); RQ.forEach(k => G.q[k] = null); const A = ensureAtlas(); A.q = []; const p = atlasQueue('med_collegium'); if (!p.includes('med_scribes') || p[p.length - 1] !== 'med_collegium') throw 'path ' + p; A.q = []; A.done = {}; A.v++; const f = TECHS.filter(t => t.age === 0).slice(0, 6).map(t => t.id); A.q = f.slice(); G.prog.lastReal = Date.now() - 8 * 3600e3; offlineCatchUp(); const n = f.filter(atlasDone).length; if (n < 3) throw 'only ' + n + ' discovered offline'; } finally { atlasBack(sv); } });
  test('Research', 'Atlas and Academy render', () => { openAtlas('agri_plough'); const h = document.getElementById('atlas').innerHTML; closeAtlas(); if (/undefined|NaN/.test(h.replace(/data-[a-z-]+="[^"]*"/g, ''))) throw 'atlas shows undefined/NaN'; const a = academyPanel(); if (/undefined|NaN/.test(a)) throw 'academy'; UI.rsub = 'academy'; if (!/Research Atlas/.test(TABS.research())) throw 'Lore tab'; });
  test('Tutorial', 'Every tour runs forwards and backwards', () => { const T0 = JSON.stringify(G.tut), tab = UI.tab; try { for (const id in Tut.TOURS) { if (id === 'intro') continue; Tut.startTour(id); const n = Tut.TOURS[id].steps.length; for (let i = 1; i < n; i++) { document.querySelector('#tutCard [data-t=next]').click(); if (Tut.step !== i) throw `${id}: stuck at ${Tut.step} (wanted ${i})`; } document.querySelector('#tutCard [data-t=back]').click(); if (Tut.step !== n - 2) throw id + ': back failed'; document.querySelector('#tutCard [data-t=end]').click(); if (Tut.tour) throw id + ': did not end'; } Tut.startTour('intro', 3); document.querySelector('#tutCard [data-t=back]').click(); if (Tut.step !== 2) throw 'intro back'; const w = document.querySelector('#tutCard [data-t=next]'); if (!w) throw 'no skip on a waiting step'; document.querySelector('#tutCard [data-t=end]').click(); } finally { if (typeof closeAtlas === 'function') closeAtlas(); if (typeof closeStudio === 'function') closeStudio(); closeModal(); G.tut = JSON.parse(T0); setTab(tab); } });
  test('Tutorial', 'The tour library lists every tour', () => { const h = Tut.menuHTML(); for (const id in Tut.TOURS) if (!h.includes(`data-tm="${id}"`)) throw id; const gs = UI.gsub; UI.gsub = 'tours'; const gh = TABS.guide(); UI.gsub = gs; if (!gh.includes(Tut.menuHTML())) throw 'not in the Guide'; });

  /* ----- world ----- */
  test('World', 'Seasons follow the real calendar', () => { const d0 = G.dev.season; G.dev.season = null; const m = new Date().getMonth(), want = m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3; try { if (season() !== want) throw `season ${season()} in month ${m}`; G.dev.season = 1; if (season() !== 1) throw 'dev override ignored'; const h = new Date().getHours(); G.dev.hour = null; if (Math.floor(hour()) !== h && Math.floor(hour()) !== (h + 1) % 24) throw 'hour is not local time'; } finally { G.dev.season = d0; } });
  test('World', 'Weather rolls valid types', () => { for (let i = 0; i < 30; i++) { rollWeather(); if (!WEATHER[G.weather.type]) throw G.weather.type; } });
  test('World', 'Camps and nodes respawn', () => { G.camps.splice(0, 3); G.nodes.splice(0, 3); let nc = 0, nn = 0; const sc = spawnCamp, sn = spawnNode; spawnCamp = function () { const c = sc.apply(this, arguments); if (c) nc++; return c; }; spawnNode = function () { const n = sn.apply(this, arguments); if (n) nn++; return n; }; try { G.nextCamp = Math.min(G.nextCamp, G.t + 1); advance(130); } finally { spawnCamp = sc; spawnNode = sn; } if (!nc || !nn) throw `spawned ${nc} camps and ${nn} deposits in 130 s`; });   /* counts spawns: rivals and marches may clear camps meanwhile, so the total alone proves nothing */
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
  test('UI', 'Tab switches are fast', () => { let worst = 0, wt = ''; for (const t of Object.keys(TABS)) { let d = Infinity; for (let i = 0; i < 3; i++) { setTab('city'); const a = performance.now(); setTab(t); d = Math.min(d, performance.now() - a); } if (d > worst) { worst = d; wt = t; } } /* best of three: a garbage-collection pause is not a slow tab */ setTab('city'); if (worst > 25) throw `${wt} took ${worst.toFixed(1)} ms`; return `slowest ${wt} ${worst.toFixed(1)} ms`; });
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
    try { ensureCityGrid(); const g0 = cityGrid(), keep = G.city.items.find(i => i.id === 'keep'), x0 = keep.x; G.b.keep = Math.min(MAX_LV, ((g0 - CITY_GRID) / 4 + 2) * 10); ensureCityGrid();
      if (G.city.grid !== cityGridFor(G.b.keep) || G.city.grid <= g0) throw 'grid ' + G.city.grid; if (keep.x !== x0 + (G.city.grid - g0) / 2) throw 'layout not re-centred';
      const N = G.city.grid; for (const it of G.city.items) { const [w, d] = itemFoot(it); if (it.x < 0 || it.y < 0 || it.x + w > N || it.y + d > N) throw 'item outside the grid'; }
      if (cityGridFor(100) !== CITY_GRID + 40) throw 'City 100 size';
    } finally { G.city = JSON.parse(c0); G.b.keep = k0; }
  });
  test('Realm', 'Time away: marches and auto-expeditions are played out when the page wakes, rivals stay put', () => {
    const snap = JSON.stringify({ X: ensureExped(), troops: G.troops, wounded: G.wounded, res: G.res, cmds: G.cmds, camps: G.camps, nodes: G.nodes, marches: G.marches, reports: G.reports || null, last: G.prog.lastReal, nc: G.nextDemandCamp });
    const t0 = G.t, rival = { id: 'qa_rival', owner: 'qa', kind: 'attack', tKind: 'city', tId: 'you', phase: 'out', p: .1, len: 1e6, troops: {}, loot: {} };
    try {
      const X = ensureExped(); X.on = true; X.mode = 'camps'; X.auto = true; X.pick = null; X.marches = 2; X.until = 0; X.odds = .8; X.surv = .85; X.keepHome = 0; X.hold = true; X.log = [];
      for (const t of TT) if (TROOPS[t].tier === 1) G.troops[t] = 5e4;
      G.marches = G.marches.filter(m => m.owner !== 'you'); G.marches.push(rival);
      window.__xpReplayed = null; G.prog.lastReal = Date.now() - 20 * 60 * 1000;
      const o = offlineCatchUp(); if (!o || !o.exped) throw 'no replay started for 20 minutes away';
      const before = G.t; update(5); if (G.t !== before) throw 'the realm moved while the replay ran';
      xpReplayNow(); const r = window.__xpReplayed;
      if (!r || r.runs < 2) throw 'replay sent ' + (r ? r.runs : 0) + ' marches';
      if (G.t !== t0) throw 'game time drifted by ' + (G.t - t0);
      if (!G.marches.includes(rival) || rival.p !== .1) throw 'a rival march moved or vanished';
      const away = X.log.find(l => /While you were away/.test(l.msg)); if (!away) throw 'no away line in the log';
      const sent = X.log.filter(l => /^⚔/.test(l.msg)); if (!sent.length || sent.some(l => l.at > Date.now() || l.at < Date.now() - 21 * 60 * 1000)) throw 'log times are not the real times of the away period';
      if (_xpRep || _xpFast) throw 'replay state left behind';
    } finally {
      const S = JSON.parse(snap); G.exped = S.X; G.troops = S.troops; G.wounded = S.wounded; G.res = S.res; G.cmds = S.cmds; G.camps = S.camps; G.nodes = S.nodes; G.marches = S.marches; if (S.reports) G.reports = S.reports; G.prog.lastReal = S.last; G.nextDemandCamp = S.nc; G.t = t0; _xpRep = null; _xpFast = null;
    }
  });
  test('Realm', 'Catching up time away shows a quiet progress screen: no map drawing, battle sounds or per-battle popups', () => {
    const snap = JSON.stringify({ X: ensureExped(), troops: G.troops, wounded: G.wounded, res: G.res, cmds: G.cmds, camps: G.camps, nodes: G.nodes, marches: G.marches, reports: G.reports || null, nc: G.nextDemandCamp });
    const t0 = G.t, or0 = UI.onReport; let reps = 0;
    try {
      const X = ensureExped(); X.on = true; X.mode = 'camps'; X.auto = true; X.pick = null; X.marches = 2; X.until = 0; X.odds = .8; X.surv = .85; X.keepHome = 0; X.hold = false; X.log = [];
      for (const t of TT) if (TROOPS[t].tier === 1) G.troops[t] = 5e4;
      G.marches = G.marches.filter(m => m.owner !== 'you');
      UI.onReport = () => reps++;
      if (!xpReplayStart(Date.now() - 1200 * 1000, 1200, 3 * 86400)) throw 'no replay started';
      const el = document.getElementById('xpCatch'); if (!el || el.classList.contains('out')) throw 'no catch-up screen';
      if (!/3d/.test(el.textContent) || !/keeps up to/.test(el.textContent)) throw 'screen does not give the real time away and the cap: ' + el.textContent.slice(0, 120);
      const rt = R.time; render(.016); if (R.time !== rt) throw 'the map was drawn during the replay';
      xpReplayNow(); const r = window.__xpReplayed;
      if (!r || r.runs < 1) throw 'no marches replayed';
      if (reps) throw reps + ' battle popups/sounds fired during the replay';
      if (UI.onReport === null) throw 'report hook not restored';
      if (!el.classList.contains('out')) throw 'screen not dismissed';
      return `${r.runs} marches, ${r.won} won, screen dismissed`;
    } finally {
      UI.onReport = or0; document.getElementById('xpCatch')?.remove();
      const S = JSON.parse(snap); G.exped = S.X; G.troops = S.troops; G.wounded = S.wounded; G.res = S.res; G.cmds = S.cmds; G.camps = S.camps; G.nodes = S.nodes; G.marches = S.marches; if (S.reports) G.reports = S.reports; G.nextDemandCamp = S.nc; G.t = t0; _xpRep = null; _xpFast = null;
    }
  });
  test('Realm', 'Auto-expeditions plan winning camp marches and full gathering loads', () => {
    const X0 = JSON.stringify(ensureExped()), t0 = { ...G.troops }, X = G.exped, busy = G.cmds.map(c => c.busy);
    try { X.auto = true; X.keepHome = 0; X.odds = .8; for (const t of TT) if (TROOPS[t].tier === 1) G.troops[t] = 2e5;
      
      const p = xpPlanCamp(X.slots[0]); if (p.why) throw 'camp plan: ' + p.why; if (p.p < X.odds) throw 'odds ' + p.p; if (sum(p.tr) >= 2e5 * 3) throw 'used the whole army instead of the smallest winning force';
      const node = G.nodes.find(n => !n.occupied) || spawnNode('food'); X.res = node.type; X.minAmt = 0;
      const g = xpPlanGather(X.slots[0]); if (g.why) throw 'gather plan: ' + g.why; if (capacity(g.tr, g.cmd) < g.node.amount && sum(g.tr) < (typeof marchCap === 'function' ? marchCap(g.cmd, g.cmd2) : Infinity)) throw 'not enough load to empty the deposit';
      const m = xpLaunch(p, 'camps'); if (!m.auto || !G.marches.includes(m)) throw 'launch'; G.marches.splice(G.marches.indexOf(m), 1);
    } finally { G.exped = JSON.parse(X0); G.troops = t0; G.cmds.forEach((c, i) => c.busy = busy[i]); }
  });
  test('Realm', 'The resource bar shows every resource with a hover card', () => {
    const chips = document.querySelectorAll('#resbar [data-res]'); if (chips.length !== 6) throw chips.length + ' resources shown';
    for (const x of XRES) { const h = resTipHTML(x.id); if (!/Comes from/.test(h) || !/Used for/.test(h)) throw x.id + ' card incomplete'; if (!!x.rate !== /Income/.test(h)) throw x.id + (x.rate ? ' is missing its income' : ' shows an income but is not produced on a timer'); if (!x.rate && document.getElementById('rr_' + x.id)?.textContent) throw x.id + ' chip shows an income'; }
    if (!/Safe from raids/.test(resTipHTML('food'))) throw 'no protection line';
  });
  test('Realm', 'Camps and rivals scale with your strongest commander', () => { const lv = G.cmds.map(c => c.level); try { G.cmds.forEach(c => c.level = 1); const a1 = makeSide(G.kingdoms.find(k => k.id !== 'you').id, { spear: 100 }, null).atk; G.cmds[0].level = 100; const a2 = makeSide(G.kingdoms.find(k => k.id !== 'you').id, { spear: 100 }, null).atk; if (!(a2 - a1 > .25)) throw 'rivals did not grow: ' + a1.toFixed(2) + ' → ' + a2.toFixed(2); if (CAMP_MAX < 60 || campWarlord(45) <= 1.3 || campAbilities(40).length < 4) throw 'camps'; } finally { G.cmds.forEach((c, i) => c.level = lv[i]); } });
  test('Realm', 'March details show both commanders and every troop line', () => { const [a, b] = G.cmds; const m = { owner: 'you', cmd: a.id, cmd2: b.id, troops: fullTroops({ spear: 10, archer: 5 }), loot: { food: 50 }, phase: 'out', kind: 'attack' }; const h = marchDetailHTML(m, true); if (!h.includes(cmdDef(a.id).name) || !h.includes(cmdDef(b.id).name) || !h.includes(TROOPS.spear.name) || !h.includes(TROOPS.archer.name)) throw 'missing details'; });
  test('Realm', 'The Muster trains the right mix and keeps the reserve', () => { const M0 = JSON.stringify(ensureMuster()), q0 = G.q.train, r0 = { ...G.res }, t0 = { ...G.troops }; try { const M = G.muster; G.q.train = null; for (const r of RES) G.res[r] = 1e7; for (const t of TT) G.troops[t] = 0; G.troops.spear = 5000; M.on = true; M.reserve = .5; M.threats = false; M.mix = { spear: 50, archer: 50, rider: 0, siege: 0 }; const p = musterPlan(); if (musterHTML().indexOf('%') < 0) throw 'card'; if (p.line !== 'archer') throw 'trained ' + p.line + ' with no archers at home'; musterTick(5); if (!G.q.train || TROOPS[G.q.train.type].line !== 'archer') throw 'no batch'; for (const k in TROOPS[G.q.train.type].cost) if (G.res[k] < 1e7 * .5 - 1) throw 'spent the reserve'; } finally { G.muster = JSON.parse(M0); G.q.train = q0; Object.assign(G.res, r0); G.troops = t0; } });
  test('Realm', 'The garrison report names strengths, weaknesses and the odds against an incoming army', () => { const t0 = { ...G.troops }; try { for (const t of TT) G.troops[t] = 0; G.troops.spear = 4000; G.troops.rider = 200; const R = garrisonReport(); if (!R.good.some(x => /cavalry/.test(x)) || !R.bad.some(x => /archers/.test(x))) throw JSON.stringify(R.good) + JSON.stringify(R.bad); const k = G.kingdoms.find(x => x.id !== 'you'); const p = holdOdds({ owner: k.id, troops: fullTroops({ archer: 300 }), cmd: null, cmd2: null }, 10); if (!(p >= 0 && p <= 1)) throw 'odds ' + p; } finally { G.troops = t0; } });
  test('Realm', 'The game keeps running while the tab is in the background', () => { const t0 = G.t, sp = G.speed, pz = G.paused; try { G.paused = false; G.speed = 1; lastT = performance.now() - 5000; const gap = bgBeat(); if (gap < 4.9) throw 'no catch-up'; if (G.t - t0 < 4.9) throw 'time did not advance: ' + (G.t - t0); } finally { G.speed = sp; G.paused = pz; } });
  test('Commanders', 'The altar and the forge each keep their own rarity roll', () => { if (rollRarity.length !== 0 || typeof gearRarity !== 'function') throw 'a later script replaced the altar roll'; const P = G.prog, s = JSON.stringify(P.pity); try { P.pity = { epic: 44, leg: 44 }; const r = rollRarity(); if (r < 3) throw 'an overdue Epic guarantee gave rarity ' + r; if (pityLeft(PITY_EPIC, 44) !== 'next call') throw 'shows ' + pityLeft(PITY_EPIC, 44); } finally { P.pity = JSON.parse(s); } });
  test('Review', 'Recruited commanders keep their talents across a reload', () => { const c = { id: 'x', tal: { [Object.keys(CMD_TREES)[0]]: { [CMD_TREES[Object.keys(CMD_TREES)[0]][0].id]: 1 } }, builds: [] }; const s = G.cmds; try { G.cmds = [c]; migrateTalents(); if (!talentSpent(c)) throw 'talents wiped'; if (c.talV !== TALENT_V) throw 'not tagged'; } finally { G.cmds = s; } });
  test('Review', 'Wall, raid-protection, XP and relation bonuses from a nation take effect', () => { const n = G.nation; try { G.nation = null; const w0 = wallMult(), p0 = protectedRes('food').total; G.nation = 'joseon'; if (!(wallMult() > w0)) throw 'walls'; if (!(protectedRes('food').total > p0)) throw 'protection'; G.nation = 'byzantium'; if (!(nationRelBase() > 0)) throw 'relations'; } finally { G.nation = n; } });
  test('Review', 'The Muster reserve holds after many batches', () => { const M = ensureMuster(), r = { ...G.res }, pk = JSON.stringify(M.spent || {}), rv = M.reserve; try { M.spent = {}; M.reserve = .25; for (const k of RES) G.res[k] = 100000; for (let i = 0; i < 30; i++) { const p = musterPlan(); if (!p.type) break; const c = {}; for (const k in TROOPS[p.type].cost) { c[k] = TROOPS[p.type].cost[k] * p.n; G.res[k] -= c[k]; } musterSpend(c); } for (const k of RES) if (G.res[k] < 24999) throw k + ' fell to ' + G.res[k]; } finally { Object.assign(G.res, r); M.spent = JSON.parse(pk); M.reserve = rv; } });
  test('Diplomacy', 'A treaty holds: armies turn back and no war for two days', () => { const snap = JSON.stringify({ k: G.kingdoms, m: G.marches, i: G.intents, e: G.envoys }); try { const k = G.kingdoms.find(x => x.id !== 'you'); k.stance = 'war'; const m = createMarch(k.id, 'ai', { spear: 10 }, k, findTarget('city', 'you'), 'attack'); setStance(k, 'neutral'); if (m.phase !== 'back') throw 'army kept marching'; if (!inTruce(k)) throw 'no truce'; declareWar(k.id, 'you', 'test'); if (k.stance === 'war') throw 'declared war in a truce'; G.envoys = []; k.stance = 'war'; G.envoys.push({ id: 999999, from: k.id, type: 'demand', res: 'food', amt: 100, at: G.t }); let n = 0; const on = notify; notify = m => { if (/declares war/.test(m)) n++; }; try { resolveEnvoy(999999, false); } finally { notify = on; } if (n) throw 'refusing a demand re-declared a war already on'; } finally { const o = JSON.parse(snap); G.kingdoms.forEach((k, i) => { for (const key of Object.keys(k)) if (!(key in o.k[i])) delete k[key]; Object.assign(k, o.k[i]); }); G.marches = o.m; G.intents = o.i; G.envoys = o.e; } });
  test('Buildings', 'Twelve buildings open between City Level 5 and 88, each complete', () => { if (DIST_IDS.length !== 12) throw DIST_IDS.length; let last = 0; for (const id of DIST_IDS) { const D = DISTRICTS[id], C = BCAT[id]; if (!BUILDINGS[id] || !BIDS.includes(id) || !CITY_FOOT[id]) throw id + ' not registered'; if (D.at < 5 || D.at > 88 || D.at <= last) throw id + ' unlock order'; last = D.at; if (C.ms.length !== 3 || C.spec.length !== 2 || C.look.length !== 5 || !CLS[C.cls]) throw id + ' catalogue'; for (const k of Object.keys(D.per).concat(...C.ms.map(m => Object.keys(m[3])), ...C.spec.map(s => Object.keys(s.mods)))) if (!DIST_KEY[k] && !['prod_food'].includes(k)) throw id + ' unknown bonus ' + k; if (!effectsOf(id, 10).length || /NaN|undefined/.test(effectsOf(id, 10).map(e => e.f(e.v)).join())) throw id + ' effects'; if (!ageOf(D.at).opens.some(o => o.includes(D.name))) throw id + ' not in the Roadmap'; } });
  test('Buildings', 'Locked until their City Level, then a lot appears and the bonus counts', () => { const b0 = JSON.stringify(G.b), d0 = JSON.stringify(G.dist), items = G.city.items.length; const on = notify; let msg = ''; try { G.b.keep = 10; G.b.stables = 0; delete G.dist.seen.stables; if (!/opens at City Level 12/.test(startBuild('stables'))) throw 'built while locked'; const shown = DIST_IDS.filter(id => bCard(id)); if (shown.some(id => !bldOpen(id) && !nextDistricts().includes(id))) throw 'showed a far-off building'; if (!bCard('stables').includes('🔒')) throw 'no lock card'; G.b.keep = 12; notify = m => msg += m; checkUnlocks(); if (!/Royal Stables/.test(msg)) throw 'no unlock message'; if (!G.city.items.some(i => i.kind === 'bld' && i.id === 'stables')) throw 'no lot in the city'; const r0 = realmMod('rider_atk'); G.b.stables = 10; if (!(realmMod('rider_atk') > r0 + .03)) throw 'bonus did not count'; } finally { notify = on; Object.assign(G.b, JSON.parse(b0)); G.dist = JSON.parse(d0); G.city.items.splice(items); } });
  test('UI', 'The Army tab splits into Train, Healing, Defend and Field, and every piece still appears', () => { const s0 = UI.asub, t0 = UI.tab; try { setTab('army'); const seen = {}; for (const k of ['train', 'heal', 'defend', 'field']) { UI.asub = k; renderPanel(true); const b = document.getElementById('tabBody'); seen[k] = b.innerHTML; if (!b.querySelector(`[data-asub="${k}"].on`)) throw 'no active sub-tab ' + k; if (/undefined|NaN/.test(b.innerText)) throw 'bad text in ' + k; } if (!/cmuster/.test(seen.train) || !/data-act="train"/.test(seen.train)) throw 'Train is missing training or auto-training'; if (!/cgarrison/.test(seen.defend)) throw 'Defend is missing the garrison report'; if (!/Healing Halls/.test(seen.heal) || /Healing Halls ·/.test(seen.train)) throw 'the Healing Halls are not on their own sub-tab'; if (!/cexped/.test(seen.field) || !/Field Armies/.test(seen.field)) throw 'Field is missing expeditions or field armies'; for (const k in seen) if (seen[k].length > 60000) throw k + ' is too long'; } finally { UI.asub = s0; setTab(t0); } });
  test('Balance', 'Stronger camps pay more for their strength', () => { const pw = l => Object.values(linePower(campTroops(l))).reduce((a, b) => a + b, 0) * campWarlord(l); let last = 0; for (const l of [1, 5, 10, 20]) { const v = campLoot(l) / pw(l); if (v < last * .97) throw `Lv ${l} pays ${v.toFixed(2)} per strength, less than the level below`; last = v; } if (campLoot(33) < 10 * campLoot(1) * 33) throw 'Lv 33 spoils too low'; if (campLoot(1) !== CAMP_LOOT_BASE) throw 'Lv 1 is not the base'; });
  test('Balance', 'Attacks on Aurelholt are sized to a real fight, not to the rival\'s whole host', () => { const k = G.kingdoms.filter(x => x.id !== 'you')[0], kt = { ...k.troops }, st = k.stance, gt = { ...G.troops }; try { G.troops = {}; for (const t of TT) G.troops[t] = 0; G.troops.spear = 4000; G.troops.archer = 3000; G.troops.rider = 2500;   /* a fixed garrison, so earlier tests can't change the odds */ for (const t of TT) k.troops[t] = (G.troops[t] || 0) * 40 + 500; k.stance = 'neutral'; const f = attackShare(k, { tId: 'you' }); if (!(f > 0 && f < .2)) throw 'share ' + f.toFixed(3) + ' of a host 40x your garrison'; const tr = {}; for (const t of TT) tr[t] = Math.floor(k.troops[t] * f); const p = player(), hold = 1 - (typeof withGen === 'function' ? withGen(genFor(k), () => oracle(() => marchSide(k.id, tr, 'ai', null, 'city', terrainAt(p.x, p.y)), citySide, 80)) : oracle(() => marchSide(k.id, tr, 'ai', null, 'city', terrainAt(p.x, p.y)), citySide, 80)).p; if (hold < .4 || hold > .92) throw 'a neutral raid should usually be held, but not always: ' + Math.round(hold * 100) + '%'; } finally { k.troops = kt; k.stance = st; G.troops = gt; } });
  test('Balance', 'Camps come back slowly and marches take time', () => { if (CAMP_RESPAWN < 90 || NEAR_CAMP_EVERY < 180) throw 'camps respawn too fast'; if (MARCH_BASE > 12) throw 'marches too fast'; });
  test('Speedups', 'Speedups cut construction and research only, and Finish now wastes little', () => { const q0 = JSON.stringify(G.q), s0 = JSON.stringify(G.spd); try { G.spd = { inv: {}, got: [] }; giveSpd('any', 3600, 1, null, true); giveSpd('build', 1800, 1, null, true); giveSpd('any', 300, 3, null, true); giveSpd('research', 600, 1, null, true); G.q.build = { id: 'farm', start: G.t, end: G.t + 5000 }; const p = spdPlan('build'); if (p.some(x => x.kind === 'research')) throw 'research speedup on a building'; if (spdPlanTime(p) !== 5400) throw 'plan wastes time: ' + spdPlanTime(p); const lvl = G.b.farm; for (const x of p) useSpd('build', x.kind, x.s, x.n); if (G.q.build) throw 'not finished'; if (G.b.farm !== lvl + 1) throw 'building did not level'; G.q.train = { type: 'spear', n: 1, start: G.t, end: G.t + 999 }; if (!useSpd('train', 'any', 300)) throw 'training accepted a speedup'; if (spdBtn('train')) throw 'button on training'; if (useSpd('research', 'build', 300) === null && G.q.research) throw 'building speedup on research'; G.b.farm = lvl; } finally { G.q = JSON.parse(q0); G.spd = JSON.parse(s0); } });
  test('Speedups', 'Camps no longer drop speedups (chests neither); the Road does', () => { const s0 = JSON.stringify(G.spd), c = (G.camps || [])[0] || { lvl: 20, band: 'goblins' }; const m0 = JSON.stringify(G.mats || null), w0 = G.prog.stats.campWins; try { G.spd = { inv: {}, got: [] }; spoilsBegin(); emit('campWin', { lvl: 30, camp: c }); for (const k of ['wood', 'iron', 'gold', 'ember']) openChest(k, 30); campSpoils({ owner: 'you' }, c, {}); if (Object.keys(G.spd.inv).length) throw 'a camp or chest gave a speedup: ' + JSON.stringify(G.spd.inv); } finally { G.spd = JSON.parse(s0); _spoils = null; G.mats = JSON.parse(m0) || undefined; G.prog.stats.campWins = w0; } }); 
  test('City', 'A plan keeps every builder busy, and spare builders never spend what the plan needs next', () => {
    const q0 = JSON.stringify(BUILD_Q.map(k => G.q[k])), p0 = JSON.stringify(G.city.plan), a0 = G.city.admin.on, ps = G.city.paused, r0 = { ...G.res }, l0 = G.city.log.length;
    try { for (const k of BUILD_Q) G.q[k] = null; G.city.plan = []; G.city.admin.on = false; G.city.paused = false; for (const r of RES) G.res[r] = 1e9;
      const id = BIDS.find(i => i !== 'keep' && G.b[i] < G.b.keep - 1 && canStart(i)); if (!id) return; planAdd(id, G.b.keep); cityTick(3); const busy = BUILD_Q.filter(k => G.q[k]).length; if (busy < Math.min(2, builderSlots())) throw `only ${busy} of ${builderSlots()} builders busy`;
      for (const k of BUILD_Q) G.q[k] = null; for (const r of RES) G.res[r] = 0; const kc = bCost(id, G.b[id]); for (const r in kc) G.res[r] = kc[r] * 1.5; cityTick(3);
      if (!G.q[BUILD_Q[0]] || G.q[BUILD_Q[0]].id !== id) throw 'plan step not started'; if (BUILD_Q.slice(1).some(k => G.q[k])) throw 'spare builder spent the plan\'s resources';
    } finally { const q = JSON.parse(q0); BUILD_Q.forEach((k, i) => G.q[k] = q[i]); G.city.plan = JSON.parse(p0); G.city.admin.on = a0; G.city.paused = ps; G.res = r0; G.city.log.splice(0, G.city.log.length - l0); }
  });
  test('City', 'The administrator never leaves builders idle for long: it fills them with what it can afford when its top pick is far off', () => {
    const q0 = JSON.stringify(BUILD_Q.map(k => G.q[k])), p0 = JSON.stringify(G.city.plan), a0 = JSON.stringify(G.city.admin), ps = G.city.paused, r0 = { ...G.res }, l0 = G.city.log.length, pr = prodRate;
    try { for (const k of BUILD_Q) G.q[k] = null; G.city.plan = []; G.city.admin.on = true; G.city.paused = false; prodRate = () => .001;
      const ids = BIDS.filter(id => id !== 'keep' && G.b[id] < G.b.keep && (typeof bldOpen !== 'function' || bldOpen(id))); if (ids.length < 5) return;
      const cheap = ids.slice().sort((x, y) => sum(bCost(x, G.b[x])) - sum(bCost(y, G.b[y])))[0], c = bCost(cheap, G.b[cheap]);
      for (const r of RES) G.res[r] = (c[r] || 0) * 1.05 + 20;
      cityTick(3); const busy = BUILD_Q.filter(k => G.q[k]); if (!busy.length) throw 'administrator idle with ' + BUILDINGS[cheap].name + ' affordable (saving for ' + (G.city.saving && G.city.saving.id) + ')';
    } finally { prodRate = pr; const q = JSON.parse(q0); BUILD_Q.forEach((k, i) => G.q[k] = q[i]); G.city.plan = JSON.parse(p0); G.city.admin = JSON.parse(a0); G.city.paused = ps; G.res = r0; G.city.log.splice(0, G.city.log.length - l0); G.city.saving = null; }
  });
  test('Space', 'The Astral Spaceport opens only with the Age of Discovery (City Level 41)', () => {
    if (bldOpenAt('spaceport', SPACEPORT_AT - 1) || !bldOpenAt('spaceport', SPACEPORT_AT)) throw 'gate wrong';
    const k0 = G.b.keep, s0 = G.b.spaceport, q0 = JSON.stringify(BUILD_Q.map(k => G.q[k])); try { G.b.keep = SPACEPORT_AT - 1; G.b.spaceport = 0; for (const k of BUILD_Q) G.q[k] = null; const e = startBuild('spaceport'); if (!e || !/City Level 41/.test(e)) throw 'built early: ' + e; } finally { G.b.keep = k0; G.b.spaceport = s0; const q = JSON.parse(q0); BUILD_Q.forEach((k, i) => G.q[k] = q[i]); }
    if (Tut.TOURS.space.steps.length < 2) throw 'no space tour'; if (Tut.STEPS.some(s => /Spaceport/.test(s.title))) throw 'opening tutorial still builds the Spaceport';
  });
  test('Marches', 'March slots: 2 at the start, one more each Age to 6 at City Level 56, and they bind hand and Auto marches alike', () => {
    const want = { 1: 2, 10: 2, 11: 3, 26: 4, 41: 5, 55: 5, 56: 6, 100: 6 }; for (const k in want) if (marchSlots(+k) !== want[k]) throw `City Level ${k}: ${marchSlots(+k)} slots`;
    if (xpMaxMarches() !== marchSlots()) throw 'Auto-expeditions use a different cap';
    if (!AGES.find(a => a.from === 11).opens.some(o => /third march slot/.test(o))) throw 'Ages do not list the new slots';
  });
  test('Gathering', 'Deposits have levels 1-100 that grow richer and faster; you gather up to your City Level; Find a deposit raises the level you ask for', () => {
    for (const r of RES) { let last = 0; for (const L of [1, 5, 10, 25, 50, 100]) { const a = nodeAmount(r, L); if (!(a > last)) throw `${r} Lv ${L} holds ${a}`; last = a; } }
    if (!(nodeRateMul(50) > nodeRateMul(10) && nodeRateMul(1) === 1)) throw 'richness';
    const n0 = G.nodes.length, nf = G.nfNext; try { G.nfNext = 0; const L = Math.max(1, gatherCap() - 1), r = findNode('stone', L); if (r.why) throw r.why; if (r.node.lvl !== L || r.node.type !== 'stone') throw 'found the wrong deposit';
      if (!findNode('gold', gatherCap() + 1).why) throw 'found a deposit above City Level';
      if (G.nodes.some(n => !(n.lvl >= 1))) throw 'a deposit without a level';
      if (!document.getElementById('nfBtn')) throw 'no Find a deposit button';
    } finally { G.nfNext = nf; while (G.nodes.length > n0) G.nodes.pop(); }
  });
  test('Gathering', 'Auto-gather picks the resource you are lowest on, two commanders, the biggest march and the deposit that pays most per second', () => {
    const X = ensureExped(), X0 = JSON.stringify(X), t0 = { ...G.troops }, r0 = { ...G.res }, n0 = G.nodes.length;
    try { X.auto = true; X.keepHome = 0; X.mode = 'gather'; X.res = 'auto'; X.minAmt = 0; for (const t of TT) if (TROOPS[t].tier === 1) G.troops[t] = 2e5;
      for (const r of RES) G.res[r] = 1e9; G.res.stone = 0; const g = xpPlanGather(X.slots[0]); if (g.why) throw g.why;
      if (g.node.type !== 'stone') throw 'went for ' + g.node.type + ', not the lowest (stone)'; if ((g.node.lvl || 1) > gatherCap()) throw 'deposit above City Level';
      if (G.cmds.filter(c => !c.busy).length >= 2 && !g.cmd2) throw 'only one commander';
      const lim = marchCap(g.cmd, g.cmd2); if (sum(g.tr) < Math.min(lim, 2e5) * .95 && capacity(g.tr, g.cmd) < g.node.amount) throw 'not the biggest march';
    } finally { G.exped = JSON.parse(X0); G.troops = t0; G.res = r0; while (G.nodes.length > n0) G.nodes.pop(); }
  });
  test('Commanders', '200 new commanders: each with a duty, signature, lore, look and a real effect', () => {
    if (typeof ROSTER2 === 'undefined' || ROSTER2.length !== 200) throw 'roster';
    for (const r of ROSTER2) { const d = cmdDef(r.id); if (!d) throw r.id + ' missing'; if (!DUTIES[d.duty]) throw r.id + ' duty'; const s = signatureOf(d); if (!s || !SIGNATURES[r.id] || !(s.p > 0) || !s.extra) throw r.id + ' signature'; if (!d.lore || d.lore.length < 30) throw r.id + ' lore'; if (!/^<img|<svg|<canvas|<div/.test(face(r.id, 40))) throw r.id + ' face'; if (d.trees.length !== RARITY[d.rarity].trees) throw r.id + ' roads'; for (const t of d.trees) if (!CMD_TREES[t]) throw r.id + ' road ' + t; }
    const ids = COMMANDERS.map(d => d.id); if (new Set(ids).size !== ids.length) throw 'duplicate id';
    const f = COMMANDERS.find(d => d.duty === 'forager'), k0 = cmdKeys(f.id).gather || 0, k1 = cmdKeys(f.id, false).gather || 0; if (!(k0 > 0 && k1 > 0 && k1 < k0)) throw 'duty keys';
    const by = r => ROSTER2.filter(x => x.rarity === r).length; if ([0, 1, 2, 3, 4].some(r => by(r) < 20)) throw 'rarity spread';
  });
  test('Talents', 'Ascension transforms the signature; Mythic stops change battles', () => {
    const c = G.cmds.find(x => cmdDef(x.id).rarity >= 3) || G.cmds[0], d = cmdDef(c.id), road = d.trees[0], o = JSON.stringify(c.tal || {});
    try { const asc = CMD_TREES[road].find(n => n.asc); c.tal = { [road]: { [asc.id]: 1 } }; if (typeof sigKit === 'function' && sigKit(c.id)) { const one = () => { const S = marchSide('you', { spear: 3000, archer: 2000 }, null, null, 'camp'); S.cmd = c.id; S.cmd2 = null; S.seed = 7; const res = battle(S, marchSide('you', { spear: 3000, archer: 2000 }, null, null, 'camp')); return (res.sig || []).find(k => k.id === c.id); }; const k = one(); if (!k || !k.asc || !k.asc.includes(asc.name)) throw 'signature not ascended'; } else { const s = abilitiesFor(c.id).find(a => a.sig); if (!s || !s.asc || !s.name.includes(asc.name)) throw 'signature not ascended'; } } finally { c.tal = JSON.parse(o); }
    const mk = (myth) => () => Object.assign(marchSide('you', { spear: 3000, archer: 2000 }, null, null, 'camp'), myth || {}), foe = () => marchSide('you', { spear: 3300, archer: 2200 }, null, null, 'camp');
    const base = oracle(mk(), mk(), 150).p; for (const k of ['myth_aegis', 'myth_phoenix', 'myth_echo', 'myth_tide', 'myth_dread', 'myth_conquest']) { const v = oracle(mk({ [k]: 1 }), mk(), 150).p; if (!(v > base + .2)) throw `${k} did not tip an even fight (${v.toFixed(2)} vs ${base.toFixed(2)})`; }
  });
  test('Wall', 'The wall picker recommends the best, lists wall-road commanders first, and Appoint the best fills both posts', () => {
    const w0 = JSON.stringify(G.wallCmds || null), p0 = UI.wcPick;
    try { G.wallCmds = [null, null]; UI.wcPick = 0; const h = wallCmdHTML(), box = document.createElement('div'); box.innerHTML = h;
      const best = wallBest(); if (!box.querySelector(`.wcrec[data-id="${best[0]}"]`)) throw 'recommended is not the best';
      const strips = box.querySelectorAll('.mqstrip'); if (G.cmds.some(c => wallRoads(c.id).length) && G.cmds.some(c => !wallRoads(c.id).length)) { if (strips.length !== 2) throw 'no wall-road group'; if ([...strips[0].querySelectorAll('[data-id]')].some(e => !wallRoads(e.dataset.id).length)) throw 'non-wall-road commander in the wall group'; }
      if (!box.querySelector('[data-wc=best]')) throw 'no Appoint the best';
      document.body.appendChild(box); box.querySelector('[data-wc=best]').click(); box.remove(); if (wallCmds().join() !== best.join()) throw 'best not appointed: ' + wallCmds().join();
    } finally { G.wallCmds = JSON.parse(w0) || undefined; UI.wcPick = p0; }
  });
  test('World', 'The realm is 38,400 across with tiled terrain at every zoom, every faction holds several cities, long roads go faster, and the Spire sees further', () => {
    if (WORLD !== 38400) throw 'map is ' + WORLD + ' across';
    if (tileLevel(1) !== 0 || tileLevel(.3) !== 1 || tileLevel(.05) !== 2 || tileLevel(.03) !== -1) throw 'terrain tile levels';
    for (const lv of [1, 2]) { const c = Terrain.tile(3, 2, lv); if (!c || c.width !== TILE) throw 'no level ' + lv + ' terrain tile'; }
    const rivals = ais().filter(k => !k.fallen), facs = {};
    for (const k of rivals) { const f = facOf(k); if (!f || !CIV[f]) throw 'no faction for ' + k.id; (facs[f] = facs[f] || []).push(k); if (!k.nation || !NATIONS[k.nation]) throw 'no nation for ' + k.id; }
    for (const f of ['vharr', 'sylv', 'dusk', 'iron', 'star', 'wander', 'reach']) if (!facs[f] || facs[f].length < 3) throw 'faction ' + f + ' has ' + ((facs[f] || []).length) + ' cities';
    if (new Set(G.kingdoms.map(k => k.name)).size !== G.kingdoms.length) throw 'two cities share a name';
    let gap = 1e9; for (const a of G.kingdoms) for (const b of G.kingdoms) if (a !== b) gap = Math.min(gap, dist(a.x, a.y, b.x, b.y)); if (gap < 900) throw 'cities only ' + Math.round(gap) + ' apart';
    for (const k of G.kingdoms) if (Terrain.elev(k.x, k.y) < 0) throw k.name + ' stands in the sea';
    // fog: run-length save and older 150x150 maps
    const f = new Uint8Array(FOG * FOG); for (let i = 0; i < f.length; i++) f[i] = (i * 7919 % 13) < 4 ? 1 : 0; const back = decodeFog(encodeFog(f)); if (back.some((v, i) => v !== f[i])) throw 'fog does not survive a save';
    const old = '0'.repeat(150 * 75) + '1'.repeat(150 * 75), up = decodeFog(old); if (up[0] || !up[FOG * FOG - 1] || up.length !== FOG * FOG) throw 'an older fog map is not read';
    // an older save: cities move out with the map, camps near a city keep their place around it, far ones move out too
    const o = { ws: 1, kingdoms: [{ x: 100, y: 50 }], camps: [{ x: 10, y: 20 }, { x: 600, y: 600 }], nodes: [], marches: [{ x0: 1, y0: 2, x1: 3, y1: 4, cx: 2, cy: 3, len: 5 }] }; scaleWorld(o, 32);
    if (o.kingdoms[0].x !== 3200 || o.camps[0].x !== 2300 || o.camps[0].y !== 1300 || o.camps[1].x !== 19200 || Math.abs(o.marches[0].len - Math.hypot(20, 20) * 1.03) > 1e-6 || o.ws !== WS) throw 'an older save is not moved out';
    // long roads: speed-1 troops cross 3,000 map units in under 3 minutes; short marches are unchanged
    if (roadMul(400) !== 1 || !(3000 / (MARCH_BASE * roadMul(3000)) < 180)) throw 'long marches too slow';
    const w0 = G.b.watchtower; try { G.b.watchtower = 0; const s0 = sightRadius(), r0 = watchRange(); G.b.watchtower = 10; if (sightRadius() - s0 !== 3000 || r0 !== 0 || Math.abs(watchRange() - sightRadius() * 2.5) > 1e-6) throw 'Spire sight or watch range off'; } finally { G.b.watchtower = w0; }
    for (let i = 0; i < 20; i++) { const p = wildSpot(); if (p && crowdAt(p.x, p.y) >= CROWD_MAX + 1) throw 'a new camp lands in crowded country'; }
    return `${rivals.length} rival cities in ${Object.keys(facs).length} factions, nearest two ${Math.round(gap)} apart; ${G.camps.length} camps, ${G.nodes.length} deposits`;
  });
  test('Commanders', 'The roster sorts by level, rarity, stars, Leadership, name and more, and remembers the choice', () => {
    const k0 = UI.rsort, l0 = localStorage.getItem('ev_rsort'); if (G.cmds.length < 2) return 'too few commanders';
    try { for (const k of Object.keys(ROSTER_SORT)) { UI.rsort = k; const box = document.createElement('div'); box.innerHTML = cmdTabP(); const ids = [...box.querySelectorAll('.cmdgrid [data-pa=cmdOpen]')].map(e => e.dataset.id);
        if (!box.querySelector('select[data-rsort] option[value="' + k + '"][selected]')) throw 'menu does not show ' + k;
        const v = ids.map(id => ROSTER_SORT[k][1]({ c: G.cmds.find(c => c.id === id), d: cmdDef(id), i: G.cmds.findIndex(c => c.id === id) }));
        for (let i = 1; i < v.length; i++) if (typeof v[i] === 'string' ? v[i - 1].localeCompare(v[i]) > 0 : v[i - 1] > v[i]) throw k + ' out of order at ' + ids[i]; }
      const sel = document.createElement('select'); sel.dataset.rsort = '1'; sel.innerHTML = '<option value="level">x</option>'; document.body.appendChild(sel); sel.value = 'level'; sel.dispatchEvent(new Event('change', { bubbles: true })); sel.remove();
      if (rosterSortKey() !== 'level' || localStorage.getItem('ev_rsort') !== 'level') throw 'choice not remembered';
    } finally { UI.rsort = k0; if (l0 == null) localStorage.removeItem('ev_rsort'); else localStorage.setItem('ev_rsort', l0); }
    return Object.keys(ROSTER_SORT).length + ' sorts';
  });
  test('Commanders', 'Commanders not yet recruited show greyed below the roster, follow the line filter, and each preview says how to recruit them', () => {
    const r0 = UI.rlock, f0 = UI.rfilt, l0 = localStorage.getItem('ev_rlock');
    try { UI.rlock = true; UI.rfilt = 'all'; const box = document.createElement('div'); box.innerHTML = cmdTabP();
      const ids = [...box.querySelectorAll('.lkgrid [data-pa=lockOpen]')].map(e => e.dataset.id), miss = COMMANDERS.filter(d => !owned(d.id));
      if (ids.length !== miss.length) throw `${ids.length} locked tiles for ${miss.length} missing`; if (ids.some(owned)) throw 'an owned commander shows as locked';
      UI.rfilt = 'rider'; box.innerHTML = cmdTabP(); if ([...box.querySelectorAll('.lkgrid [data-pa=lockOpen]')].some(e => cmdDef(e.dataset.id).spec !== 'rider')) throw 'filter ignored';
      for (const d of miss) { const w = lockHow(d); if (!w.text || !w.tag || !['altar', 'exchange', 'legends'].includes(w.sub)) throw 'no recruit path for ' + d.id; }
      if (miss[0]) { openLocked(miss[0].id); const m = $('#modalCard').innerHTML; closeModal(); if (!m.includes('How to recruit') || !m.includes(miss[0].name)) throw 'preview incomplete'; }
      UI.rlock = false; UI.rfilt = 'all'; box.innerHTML = cmdTabP(); if (miss.length && (box.querySelector('.lkgrid') || !box.querySelector('.lkhead'))) throw 'Hide does not fold the list';
      return miss.length + ' to find';
    } finally { UI.rlock = r0; UI.rfilt = f0; if (l0 == null) localStorage.removeItem('ev_rlock'); else localStorage.setItem('ev_rlock', l0); }
  });
  test('Expeditions', 'Every auto march takes two commanders, the second following your order (Strongest first: the partner that wins most), and the log names both', () => {
    const X = ensureExped(), f0 = X.focus, idle = xpIdle(); if (idle.length < 3) return;
    try { X.focus = 'raise'; const order = xpCmdOrder(idle).map(c => c.id); if (xpSecond(order[0], order) !== order[1]) throw 'second is not the next in Raise my best order';
      X.focus = 'strong'; const s2 = xpSecond(order[0], order), top = order.filter(id => id !== order[0]).sort((a, b) => leadCap(b) - leadCap(a))[0]; const S = xpStrength(order), rest = order.filter(id => id !== order[0] && !cmdState(id).busy); if (sum(S.tr) && rest.length) { const k = order[0] + '|' + rest.slice().sort().join(); if (!rest.includes(s2) || S.partner[k] !== s2) throw 'Strongest first did not take the battle-tested partner'; } else if (s2 !== top) throw 'Strongest first did not pick the most Leadership';
      if (!xpSecond(order[0], [])) throw 'no second when none of your picks is free';
    } finally { X.focus = f0; }
  });
  test('Journey', 'The Wayfarer\'s Road: Waystones from building, crossroads, encounters, a landmark, the Wayfarer set and a crown', () => {
    const j0 = JSON.stringify(G.journey || null), r0 = JSON.stringify(G.res), g0 = JSON.stringify(G.gear), s0 = JSON.stringify(G.spd), e0 = G.prog.esig, m0 = JSON.stringify(G.mats || null), x0 = G.cmds.map(c => [c.xp, c.level]), st0 = JSON.stringify(G.prog.stats);
    try {
      G.journey = undefined; const J = jState(); if (J.ws !== JY.START) throw 'start Waystones';
      emit('build', { id: 'farm', level: 2 }); emit('research', { id: 'x' }); if (J.ws !== JY.START + 2) throw 'building/research gave ' + (J.ws - JY.START);
      if (Object.keys(GSETS).includes('wayfarer')) throw 'Wayfarer set can drop at random';
      J.ws = 40; if (jTravel()) throw 'could not step'; if (J.active.type !== 'fork') throw 'stop 1 is ' + J.active.type + ', not a crossroads';
      if (jType(2) !== null) throw 'road beyond the crossroads is known before choosing';
      if (jAct('act', 'high')) throw 'fork'; if (!jType(2)) throw 'road unknown after choosing';
      for (let n = 0; n < 200 && J.pos < JY.LEG - 1 || J.active; n++) {
        if (!J.active) { if (jTravel()) throw 'travel'; continue; }
        const A = J.active, t = A.type;
        if (t === 'fork') jAct('act', 'low');
        else if (t === 'encounter') { const c = G.cmds.find(x => !x.busy); const p = jOdds(A.i, c.id); if (!(p >= .1 && p <= .95)) throw 'odds ' + p; jAct('leave'); }
        else if (t === 'shrine') { if (jAct('act', 'bspeed')) throw 'shrine'; if (realmMod('bspeed') < .15 - 1e-9 + 0) throw 'blessing not applied'; }
        else if (t === 'merchant') jAct('leave');
        else jAct('act', 'a');
      }
      if (J.pos !== JY.LEG - 1 || J.active) throw 'did not reach the first landmark: ' + J.pos;
      const way = gearState().items.filter(i => i.set === 'wayfarer'); if (way.length !== 1 || way[0].slot !== 'standard' || way[0].rar !== 2) throw 'landmark item ' + JSON.stringify(way.map(i => [i.slot, i.rar]));
      if (!J.titles.includes('Wayfarer')) throw 'no title';
      J.pos = JY.LEG * JY.LEGS - 1; J.active = null; const p0 = realmMod('prod'); J.ws = 5; jTravel(); if (J.crowns !== 1 || J.loop !== 1 || J.pos !== 0) throw 'no crown';
      if (!(realmMod('prod') > p0)) throw 'crown not applied'; if (jTier(0) !== 3) throw 'second road not harder';
      openJourney(); if (!document.querySelector('#journey .jroad')) throw 'no road drawn'; if (/undefined|NaN/.test(document.getElementById('journey').innerText)) throw 'bad text'; closeJourney();
      if (!document.getElementById('jyBtn')) throw 'no map button';
    } finally { G.journey = JSON.parse(j0) || undefined; G.res = JSON.parse(r0); G.gear = JSON.parse(g0); G.spd = JSON.parse(s0); G.prog.esig = e0; G.mats = JSON.parse(m0) || undefined; G.cmds.forEach((c, i) => { c.xp = x0[i][0]; c.level = x0[i][1]; }); G.prog.stats = JSON.parse(st0); }
  });
  test('Leadership', 'Leadership grows with level, stars, rarity and ascension, and marches respect it', () => { const c = G.cmds[0], s = { level: c.level, stars: c.stars, asc: c.asc }; try { c.level = 10; c.stars = 1; c.asc = 0; const a = leadCap(c.id); c.level = 40; const b = leadCap(c.id); c.stars = 4; const d = leadCap(c.id); c.asc = 3; const e = leadCap(c.id); if (!(a < b && b < d && d < e)) throw [a, b, d, e].join(' '); } finally { Object.assign(c, s); } const lo = G.cmds.find(x => cmdDef(x.id).rarity === 0), hi = G.cmds.find(x => cmdDef(x.id).rarity === 4); if (lo && hi) { const L = [lo, hi].map(x => ({ l: x.level, s: x.stars, a: x.asc })); try { for (const x of [lo, hi]) { x.level = 20; x.stars = 1; x.asc = 0; } if (!(leadCap(hi.id) > leadCap(lo.id))) throw 'rarity does not count'; } finally { [lo, hi].forEach((x, i) => Object.assign(x, { level: L[i].l, stars: L[i].s, asc: L[i].a })); } } if (marchCap(null) !== NO_LEAD) throw 'leaderless cap'; const f = fitCap({ spear: 9000, archer: 3000 }, 1200); if (sum(f) !== 1200 || f.spear !== 900) throw 'fitCap ' + JSON.stringify(f); if (!/Leadership/.test(leadHTML(c.id))) throw 'commander card'; });
  test('Gathering', 'Grain gathers fastest, then timber, stone and gold', () => { const r = RES.map(k => gatherRate({ spear: 500 }, null, k)); if (!(r[0] > r[1] && r[1] > r[2] && r[2] > r[3])) throw r.map(Math.round).join(' '); });
  test('Relics', 'Twenty-four relics with lore; drops are rare, scale with camp level and gate the rarest', () => { if (RELICS.length !== 24 || new Set(RELICS.map(x => x.id)).size !== 24) throw 'ids'; for (const x of RELICS) { if (x.lore.length < 60) throw x.id + ' needs lore'; if (!relicKeyName(x.key) || relicKeyName(x.key) === x.key) throw x.id + ' bonus ' + x.key; } if (!(relicChance(1) < .02 && relicChance(33) > relicChance(1) && relicChance(200) <= .06)) throw 'chances'; let seq = 0; const rnd = () => { seq = (seq * 9301 + 49297) % 233280; return seq / 233280; }; const c = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) c[rollRelic(5, rnd).r]++; if (c[2] || c[3]) throw 'heirloom or mythic from a Lv 5 camp'; const d = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) d[rollRelic(60, rnd).r]++; if (!d[3] || d[3] > d[0]) throw 'mythic odds at Lv 60: ' + d; });
  test('Relics', 'A relic is kept with its bonus, a duplicate melts into sigils, and the ledger remembers', () => { const s = JSON.stringify(G.relics), e0 = G.prog.esig; try { G.relics = { found: {}, log: [], seen: 0 }; const x = RELIC.whetstone, a0 = realmMod('atk'); grantRelic(x, 20); if (!G.relics.found.whetstone) throw 'not kept'; if (!(realmMod('atk') > a0 + .009)) throw 'no bonus'; const s1 = G.prog.esig; grantRelic(x, 20); if (G.prog.esig <= s1 || G.relics.found.whetstone.n !== 2) throw 'duplicate'; if (!/Whetstone/.test(relicsHTML()) || !/Undiscovered/.test(relicsHTML())) throw 'reliquary'; window._relicDrop = { id: 'whetstone', at: G.t }; const L = ensureWarlog(), ws = JSON.stringify(G.warlog); try { const e = recordCampFight({ owner: 'you', troops: {} }, { lvl: 20 }, { win: true, a0: { spear: 10 }, a1: { spear: 9 }, d0: { spear: 10 }, d1: { spear: 0 }, rounds: 2, log: [] }, {}, null); if (e.relic !== 'whetstone') throw 'ledger did not note the find'; } finally { G.warlog = JSON.parse(ws); } } finally { G.relics = JSON.parse(s); G.prog.esig = e0; } });
  test('Ledger', 'Every camp fight is logged with notes that point somewhere', () => { const L = ensureWarlog(), n0 = L.length, snap = JSON.stringify(G.warlog); try { const c = G.camps[0]; if (!c) return 'no camp'; const A = marchSide('you', { spear: 400, archer: 50 }, G.cmds[0].id, null, 'camp', 'hills'), D = makeSide('camp', c.troops, null); D.abil = campAbilities(c.lvl); const res = battle(A, D); const e = recordCampFight({ owner: 'you', cmd: G.cmds[0].id, troops: {} }, c, res, A, null); if (L.length !== n0 + 1 || L[0] !== e) throw 'not logged'; if (!(e.notes.length <= 3)) throw 'too many notes'; for (const o of e.notes) if (!o.text || /undefined|null/.test(o.text + o.fix)) throw 'bad note ' + o.text + o.fix; if (!e.mine.spear || !(e.lossF >= 0 && e.lossF <= 1)) throw 'troops'; const h = warLedgerHTML(); if (!/wlrow/.test(h) || /undefined/.test(h)) throw 'html'; UI.wl.open = e.id; if (!/What decided it/.test(warLedgerHTML())) throw 'detail'; UI.wl.open = null; return e.notes.map(o => o.key).join(','); } finally { G.warlog = JSON.parse(snap); } });
  test('Ledger', 'A camp march writes to the ledger, and trends find repeated problems', () => { const snap = JSON.stringify(G.warlog); try { G.warlog = []; for (let i = 0; i < 12; i++) recordCampFight({ owner: 'you', cmd: null, troops: {} }, { lvl: 5 }, { win: i % 3 > 0, a0: { spear: 100 }, a1: { spear: 60 }, d0: { spear: 100 }, d1: { spear: 0 }, rounds: 14, routed: null, terrain: 'plains', log: [] }, {}, null); const T = warTrends(); if (T.n !== 12 || T.wins !== 8) throw 'counts ' + T.wins; if (!T.top.some(x => x.o.key === 'nocmd')) throw 'missed repeated no-commander note'; if (!T.top.some(x => x.o.key === 'fatigue')) throw 'missed fatigue'; if (!/Keeps happening/.test(trendsHTML())) throw 'trend card'; if (!roadFor('morale') || !/keystone/.test(ksWhere('ks_longwar'))) throw 'talent pointers'; } finally { G.warlog = JSON.parse(snap); } });
  test('Nations', 'Fifteen nations, each worth exactly the same budget, none alike', () => { const ids = Object.keys(NATIONS); if (ids.length !== 15) throw ids.length; const shapes = new Set(); for (const id of ids) { const N = NATIONS[id]; if (Math.abs(N.net - NATION_BUDGET) > 1) throw id + ' net ' + N.net; if (!Object.values(N.fx).some(v => v < 0)) throw id + ' has no weakness'; for (const k in N.fx) if (!(k in NV) || !NLABEL[k]) throw id + ' unpriced ' + k; shapes.add(Object.keys(N.fx).sort().join()); for (const v of Object.values(N.fx)) if (v > .6 && !N.fx.relations) throw id + ' outsized bonus ' + v; } if (shapes.size !== 15) throw 'two nations share the same bonuses'; for (const c in NCURVE) { const a = NCURVE[c].reduce((x, y) => x + y) / 4; if (Math.abs(a - 1) > .02) throw c + ' curve averages ' + a; } return ids.map(id => NATIONS[id].name + ' ' + NATIONS[id].net).join(', '); });
  test('Nations', 'Founding commanders are epic, historical and only come from their nation', () => { for (const id in NATIONS) { const d = cmdDef(NATIONS[id].cmd.id); if (!d || d.rarity !== 3 || d.trees.length !== 3 || !d.historical) throw id; } for (let r = 0; r < 5; r++) if (altarPool(r).some(d => d.unlock.startsWith('nation:'))) throw 'altar offers a nation commander'; });
  test('Nations', 'Choosing a nation applies its effects and grants its commander', () => { const n0 = G.nation, c0 = G.cmds.length, rel = G.kingdoms.map(k => k.rel); try { G.nation = null; const p0 = RM('prod_gold'); if (chooseNation('mali')) throw 'refused'; if (!owned('sundiata')) throw 'no commander'; if (!(RM('prod_gold') > p0)) throw 'no gold bonus'; if (!chooseNation('rome')) throw 'chose twice'; const S = makeSide('you', { spear: 100 }, null); G.nation = 'mongol'; const S2 = makeSide('you', { spear: 100 }, null); if (!(S2.plains > 0) || S.plains) throw 'battle keys'; } finally { G.nation = n0; if (G.cmds.length > c0 && !['sundiata'].includes(n0)) G.cmds = G.cmds.filter(c => c.id !== 'sundiata' || n0 === 'mali'); G.kingdoms.forEach((k, i) => k.rel = rel[i]); } });
  test('Nations', 'Strengths follow the power curve; weaknesses stay fixed', () => { const n0 = G.nation, k0 = G.b.keep; try { G.nation = 'mongol'; G.b.keep = 10; const e = NM('march'), w = NM('wall'); G.b.keep = 90; const l = NM('march'); if (!(e > l * 1.8)) throw 'early nation not stronger early'; if (NM('wall') !== w || w >= 0) throw 'weakness moved'; } finally { G.nation = n0; G.b.keep = k0; } });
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
  test('Progression', "Newcomer's Peace holds through the Founding Era and two days", () => { const k = G.kingdoms.find(x => x.id !== 'you'), kp = G.b.keep, st = k.stance, pv = k.provoked, saveT = { ...k.troops }, f0 = G.founded, l0 = G.peaceLifted, tr0 = k.truce, ys0 = G.youShield, gm0 = G.marches; G.youShield = 0; G.marches = G.marches.filter(m => !(m.owner !== 'you' && m.tId === 'you')); G.peaceLifted = false; k.truce = 0; for (const t of TT) k.troops[t] = 1e6; G.b.keep = 10; G.founded = Date.now() - 10 * 864e5; k.stance = 'war'; k.provoked = false; let hit = 0; for (let i = 0; i < 200; i++) { delete G.intents[k.id]; planAI(k); if (G.intents[k.id] && G.intents[k.id].tId === 'you') hit++; } G.b.keep = 12; G.founded = Date.now(); if (!peaceActive()) throw 'peace ended inside the first two days'; G.founded = Date.now() - 4 * 864e5; let after = 0; for (let i = 0; i < 200; i++) { delete G.intents[k.id]; planAI(k); if (G.intents[k.id] && G.intents[k.id].tId === 'you') after++; } delete G.intents[k.id]; Object.assign(k.troops, saveT); G.b.keep = kp; k.stance = st; k.provoked = pv; G.founded = f0; G.peaceLifted = l0; k.truce = tr0; G.youShield = ys0; G.marches = gm0; if (hit) throw `attacked ${hit}x before City Level 11`; if (!after) throw 'never attacks after the peace'; return `0 attacks before, ${after}/200 plans after`; });
  /* ----- tiers ----- */
  test('Tiers', 'Twenty troop types in four lines', () => { if (TT.length !== 20) throw TT.length; for (const l of LINES) for (let t = 1; t <= 5; t++) { const k = t === 1 ? l : l + t; if (!TROOPS[k] || TROOPS[k].tier !== t || TROOPS[k].line !== l) throw k; } });
  test('Tiers', 'Higher tiers are stronger and pricier', () => { for (const l of LINES) for (let t = 2; t <= 5; t++) { const a = TROOPS[t === 2 ? l : l + (t - 1)], b = TROOPS[l + t]; if (!(b.atk > a.atk && b.hp > a.hp && sum(b.cost) > sum(a.cost))) throw l + t; } });
  test('Tiers', 'Locked tiers are refused, unlocked train', () => { give(); G.q.train = null; const k = G.b.keep; G.b.keep = 20; const e1 = startTrain('spear2', 10); G.b.keep = 21; const e2 = startTrain('spear2', 10); G.b.keep = k; const n = G.troops.spear2; if (!e1 || e2) throw `${e1} / ${e2}`; advance(G.q.train.end - G.t + 1); if (G.troops.spear2 !== n + 10) throw 'not trained'; });
  test('Tiers', 'Promotion converts troops', () => { give(); G.q.train = null; const k = G.b.keep; G.b.keep = 41; G.troops.archer += 100; const a = G.troops.archer, b = G.troops.archer3; const e = startPromote('archer', 'archer3', 100); G.b.keep = k; if (e) throw e; G.q.train.end = G.t; step(.5); if (G.troops.archer !== a - 100 || G.troops.archer3 !== b + 100) throw 'counts wrong'; });
  test('Tiers', 'Counters work across tiers', () => { let w = 0; for (let i = 0; i < 30; i++) if (battle(makeSide('camp', fullTroops({ spear3: 1000 }), null), makeSide('camp', fullTroops({ rider3: 1000 }), null)).win) w++; if (w < 20) throw w; });
  test('Tiers', 'High-level camps field higher tiers', () => { const t = campTroops(30); if (!(t.spear4 > 0 || t.spear5 > 0 || t.archer4 > 0)) throw JSON.stringify(t); if (!finite(t)) throw 'NaN'; });
  /* ----- commanders ----- */
  test('Commanders', 'Roster of 275 (60 + 200 new + 15 nation founders) with the planned rarities', () => { const c = [0, 1, 2, 3, 4].map(r => COMMANDERS.filter(d => d.rarity === r && !d.custom).length).join(); const n = COMMANDERS.filter(d => !d.custom).length; if (n !== 275 || c !== '47,57,66,71,34') throw n + ': ' + c; if (new Set(COMMANDERS.map(d => d.id)).size !== COMMANDERS.length) throw 'duplicate ids'; for (const d of COMMANDERS) if (!FACTIONS[d.faction] || !ARCH[d.trees[0]] || !TROOPS[d.spec]) throw d.id; });
  test('Commanders', 'Every original commander has a painted portrait that loads (new ones have generated faces)', async () => { const miss = COMMANDERS.filter(d => !d.custom && !d.duty && !ART.map[d.id]).map(d => d.id); if (miss.length) throw 'no portrait: ' + miss.join(); if (new Set(Object.values(ART.map)).size !== Object.keys(ART.map).length) throw 'two commanders share a file'; const bad = []; await Promise.all(COMMANDERS.filter(d => ART.map[d.id]).map(d => new Promise(res => { const im = new Image(); im.onload = () => { if (im.naturalWidth < 200) bad.push(d.id); res(); }; im.onerror = () => { bad.push(d.id); res(); }; im.src = 'portraits/' + ART.map[d.id]; }))); if (bad.length) throw 'failed to load: ' + bad.join(); if (!/class="face art/.test(face('eadric', 40))) throw 'face() does not use the portrait'; return COMMANDERS.length + ' portraits'; });
  test('Commanders', 'Every commander has a distinct face', () => { const set = new Set(COMMANDERS.map(d => JSON.stringify(cmdLook(d)))); if (set.size !== COMMANDERS.length) throw set.size + ' unique'; if (!/^<img/.test(face('eadric', 40))) throw 'face markup'; });
  test('Commanders', 'Older saves recruit, once, the Epics and Legendaries they hold Altar fragments of', () => {
    const P = G.prog, snap = JSON.stringify({ g: P.csig, f: P.altarJoin1 }), snapC = JSON.stringify(G.cmds);
    try {
      const leg = COMMANDERS.find(d => d.rarity === 4 && !owned(d.id)), com = COMMANDERS.find(d => d.rarity === 0 && !owned(d.id)); if (!leg || !com) return 'nothing unowned';
      P.csig[leg.id] = 5; P.csig[com.id] = 5; delete P.altarJoin1; ensureProgression();
      if (!owned(leg.id) || P.csig[leg.id] !== 2) throw 'the Legendary did not join (or fragments were not kept)';
      if (owned(com.id)) throw 'a Common joined without 10 fragments';
      G.cmds = G.cmds.filter(c => c.id !== leg.id); P.csig[leg.id] = 5; ensureProgression(); if (owned(leg.id)) throw 'the catch-up ran twice';
    } finally { const o = JSON.parse(snap); P.csig = o.g; if (o.f) P.altarJoin1 = o.f; else delete P.altarJoin1; G.cmds = JSON.parse(snapC); }
  });
  test('Commanders', 'Altar pity guarantees Epic by 30 and Legendary by 90', () => { const P = G.prog, snapP = JSON.stringify(P.pity), snapS = P.esig, snapC = JSON.stringify(G.cmds), snapG = JSON.stringify(P.csig); try { P.pity = { epic: 0, leg: 0 }; P.esig = 1e6; let sinceE = 0, sinceL = 0, maxE = 0, maxL = 0; for (let i = 0; i < 400; i++) { const r = altarPull(1).out[0].rarity; sinceE++; sinceL++; if (r >= 3) { maxE = Math.max(maxE, sinceE); sinceE = 0; } if (r === 4) { maxL = Math.max(maxL, sinceL); sinceL = 0; } } if (maxE > 30 || maxL > 90) throw `${maxE} / ${maxL}`; if (!maxE || !maxL) throw 'no Epic or Legendary in 400 calls: the altar is not rolling its own odds'; } finally { P.pity = JSON.parse(snapP); P.esig = snapS; G.cmds = JSON.parse(snapC); P.csig = JSON.parse(snapG); } });
  test('Commanders', 'Altar calls give fragments; an Epic or Legendary you lack joins outright', () => { const P = G.prog, snap = JSON.stringify({ p: P.pity, e: P.esig, g: P.csig, m: P.met }), snapC = JSON.stringify(G.cmds); try { P.pity = { epic: 0, leg: 0 }; P.esig = 1e6; const n0 = G.cmds.length, out = altarPull(10).out; let joins = 0; for (const o of out) { if (!o.frag && cmdDef(o.id).rarity < 3) throw 'a Common-Rare call gave a whole commander'; if (!o.frag && !o.joined) throw 'an Epic/Legendary newcomer did not join'; if (o.frag && cmdDef(o.id).rarity >= 3 && !JSON.parse(snapC).some(c => c.id === o.id) && !out.slice(0, out.indexOf(o)).some(x => x.id === o.id)) throw 'an Epic/Legendary newcomer came as fragments'; if (o.frag && o.frag !== FRAG_CALL[o.rarity]) throw 'wrong fragment count ' + o.frag; if (o.joined) joins++; } if (G.cmds.length - n0 !== joins) throw 'commanders joined without a reason'; for (const o of JSON.parse(snapC)) { const c = cmdState(o.id); if (c && c.stars !== o.stars) throw 'a call raised stars by itself'; } } finally { const o = JSON.parse(snap); P.pity = o.p; P.esig = o.e; P.csig = o.g; P.met = o.m; G.cmds = JSON.parse(snapC); } });
  test('Commanders', 'Duplicates become sigils; stars raise the cap', () => { const own = G.cmds.find(x => (cmdDef(x.id) || {}).rarity >= 2) || G.cmds[0], id = own.id, c = cmdState(id), s0 = c.stars; c.stars = 1; const cap1 = levelCap(c), top = RARITY_MAX[(cmdDef(id) || {}).rarity || 0]; G.prog.csig[id] = 0; grantCommander(id); if (G.prog.csig[id] !== 10) throw 'dup gave ' + G.prog.csig[id]; const e = starUp(id), cap2 = levelCap(c); const s2 = c.stars; c.stars = s0 || 1; if (e || s2 !== 2 || cap2 < cap1 || (Math.round(top * STAR_FRAC[1]) > cap1 && cap2 <= cap1)) throw e || 'cap ' + cap1 + '→' + cap2; /* a Common commander tops out at 15 */ });
  test('Commanders', 'Level cap follows stars and rarity; XP comes at half pace', () => { const c = G.cmds[0], s0 = c.stars, l0 = c.level, x0 = c.xp; try { c.stars = 1; c.level = 1; c.xp = 0; gainXP(c.id, 1e9); if (c.level !== levelCap(c) || levelCap(c) < CAP_FLOOR) throw c.level; const caps = [0, 1, 2, 3, 4].map(r => { const d = COMMANDERS.find(x => x.rarity === r); return d ? levelCap({ id: d.id, stars: 6 }) : RARITY_MAX[r]; }); if (caps.join() !== '15,20,30,40,60') throw 'rarity caps ' + caps; const leg = COMMANDERS.find(d => d.rarity === 4); if (leg && !(levelCap({ id: leg.id, stars: 1 }) < levelCap({ id: leg.id, stars: 3 }))) throw 'stars do not open levels'; c.stars = 6; c.level = 10; c.xp = 0; gainXP(c.id, 1000, false); const got = c.xp; if (Math.abs(got - 1000 * CMD_XP_RATE * (1 + (cmdKeys(c.id).xp || 0)) * RARITY_EDGE[cmdDef(c.id).rarity].xp) > 1) throw 'rate ' + got; } finally { c.stars = s0; c.level = l0; c.xp = x0; } });
  test('Commanders', 'Levels run 15/20/30/40/60; Lv 60 fights as hard as the old Lv 100 and every rarity can finish its own road', () => {
    if (RARITY_MAX.join() !== '15,20,30,40,60' || MAX_CMD_LEVEL !== 60) throw 'caps ' + RARITY_MAX;
    if (Math.abs(60 * LV_K - 100) > 1e-9) throw 'battle scale';
    let tot = 0; for (let L = 1; L < 60; L++) tot += xpNeed(L); let old = 0; for (let L = 1; L < 100; L++) old += Math.round(100 * Math.pow(L, 1.5)); if (Math.abs(tot / old - 1) > .05) throw 'XP to the top ' + tot + ' vs ' + old;
    for (let r = 0; r < 5; r++) if (talentPointsAt(r, RARITY_MAX[r], 0) < roadCost(r)) throw 'rarity ' + r + ' cannot finish its road';
    const c = G.cmds[0], l0 = c.level; try { c.level = 30; const t = topCmdLevel(); if (G.cmds.every(x => x === c || x.level <= 30) && t !== 50) throw 'topCmdLevel ' + t; } finally { c.level = l0; }
  });
  test('Fixes', 'Auto-training and auto-promote keep the War Hall busy while you are away', () => {
    const snap = JSON.stringify({ m: G.muster, tr: G.troops, res: G.res, q: G.q.train, lr: G.prog.lastReal, W: G.world && G.world.seen });
    try {
      const M = ensureMuster(); M.on = true; M.promote = false; M.reserve = 0; M.threats = false; M.mix = { spear: 100, archer: 0, rider: 0, siege: 0 }; M.batch = 1;
      for (const r of RES) G.res[r] = 1e9; G.q.train = null; const n0 = sum(G.troops);
      const one = batchMax(), d = trainTime(TT.filter(t => TROOPS[t].line === 'spear' && tierUnlocked(t)).pop(), one);
      G.prog.lastReal = Date.now() - Math.min(6 * 3600, d * 4.5) * 1000; if (G.world) G.world.seen = G.world.clock;
      const o = offlineCatchUp(); const got = sum(G.troops) - n0;
      if (!o) throw 'no catch-up'; if (got < one * 2) throw `only ${got} trained (one batch is ${one})`;
      if (!o.ups.some(u => /\d/.test(u) && TT.some(t => u.includes(TROOPS[t].name)))) throw 'the welcome-back report does not list the troops';
      if (!G.q.train) throw 'no batch left running at the end of the absence';
    } finally { const o = JSON.parse(snap); G.muster = o.m; G.troops = o.tr; G.res = o.res; G.q.train = o.q; G.prog.lastReal = o.lr; if (G.world) G.world.seen = o.W; }
  });
  test('Fixes', 'Quick spend follows the road you last learned on and fills it in order', () => {
    const c = G.cmds.find(x => cmdDef(x.id).rarity >= 2) || G.cmds[0], d = cmdDef(c.id), snap = JSON.stringify({ tal: c.tal, lv: c.level, lt: c.lastTal });
    try {
      c.tal = {}; delete c.lastTal; c.level = Math.min(RARITY_MAX[d.rarity], 25);
      if (quickRoad(c.id)) throw 'offered before any point was spent';
      const road = d.trees[Math.min(1, RARITY[d.rarity].trees - 1)], first = treeOf(c.id, road)[0];
      if (talentAdd(c.id, road, first.id)) throw 'first point'; c.lastTal = road;
      if (quickRoad(c.id) !== road) throw 'not the road last learned on';
      const got = quickSpend(c.id, road, c.tal, talentPoints(c), nid => talentAdd(c.id, road, nid));
      if (!got.length) throw 'nothing learned';
      if (talentSpent(c) !== talentPoints(c)) throw `left ${talentPoints(c) - talentSpent(c)} points`;
      if (treeSpent(c.tal, road) !== talentSpent(c)) throw 'spent on another road';
      if (validateBuild(c.id, c.tal, talentPoints(c))) throw 'the result is not a legal build';
      const t2 = {}; let a2 = 0; quickSpend(c.id, road, t2, talentPoints(c), nid => { const e = talentAddT(t2, c.id, road, nid, talentPoints(c)); a2++; return e; });
      if (JSON.stringify(t2) === '{}' || a2 !== talentPoints(c)) throw 'not repeatable on a plan';
    } finally { const o = JSON.parse(snap); c.tal = o.tal; c.level = o.lv; if (o.lt) c.lastTal = o.lt; else delete c.lastTal; }
  });
  test('Fixes', 'A Guide step for one commander opens their window over the Guide', () => {
    const t0 = UI.tab; try { UI.tab = 'guide'; goRec({ tab: 'cmd', id: G.cmds[0].id }); if (UI.tab !== 'guide') throw 'left the Guide for ' + UI.tab; if (!document.querySelector('#modalCard') || $('#modal').classList.contains('hidden')) throw 'no commander window'; } finally { closeModal(); UI.tab = t0; }
  });
  test('Fixes', 'Cloud sign-in: kept across reloads, renewed on the first click, Reconnect only after that fails', () => {
    if (!Cloud._renew) throw 'no renewal';
    Cloud._renew.reset(); const st = Cloud._renew.state(); if (st.autoFail || st.asking) throw 'starts failed';
    if (document.getElementById('cloudChip') && !Cloud._renew.state().autoFail) throw 'Reconnect shown before any try';
  });
  test('Fixes', 'Uncraft: a crafted piece goes back into exactly the materials and gold it cost, reforging included; Uncraft all skips worn pieces', () => {
    const snap = JSON.stringify({ m: G.mats, g: G.gear, res: G.res, st: G.prog.stats, eq: G.cmds.map(c => c.eq) });
    try {
      G.mats = { pelt: 0, scrap: 0, iron: 7, leather: 3, silk: 0, glass: 2 }; G.res.gold = 1e9; G.res.stone = 1e9;
      const m0 = { ...G.mats }, g0 = G.res.gold, s0 = G.res.stone;
      const r = craft('armor', { iron: 5, glass: 2 }); if (r.err) throw r.err; if (!r.it.recipe || r.it.recipe.mats.iron !== 5) throw 'no recipe kept';
      reforge(r.it.id); reforge(r.it.id); if (r.it.plus !== 2) throw 'reforge failed';
      if (uncraft(r.it.id)) throw 'uncraft refused'; if (itemById(r.it.id)) throw 'piece still in the armory';
      for (const k in m0) if (G.mats[k] !== m0[k]) throw `${k}: ${G.mats[k]} back, had ${m0[k]}`;
      if (Math.abs(G.res.gold - g0) > 1e-6 || Math.abs(G.res.stone - s0) > 1e-6) throw 'gold or stone not returned in full';
      const f = forge('weapon', 'spear'); if (!f.err && !uncraft(f.it.id)) throw 'a forged piece was uncrafted';
      const a = craft('armor', { iron: 2 }).it, b = craft('armor', { leather: 3 }).it, c = G.cmds.find(x => !x.busy);
      if (c) equip(c.id, a.id); const n0 = gearState().items.length, R = uncraftAll('armor');
      if (c && !itemById(a.id)) throw 'a worn piece was uncrafted'; if (itemById(b.id)) throw 'Uncraft all missed a piece';
      if (gearState().items.length !== n0 - R.n) throw 'count mismatch';
      const old = craft('helm', { glass: 0, iron: 0, pelt: 0, scrap: 0, silk: 0, leather: 1 }).it; delete old.recipe; const v = uncraftValue(old); if (Object.values(v.mats).reduce((x, y) => x + y, 0) !== CRAFT_MAX) throw 'a piece without a recipe should give a full load back';
    } finally { const o = JSON.parse(snap); G.mats = o.m; G.gear = o.g; G.res = o.res; G.prog.stats = o.st; G.cmds.forEach((c, i) => c.eq = o.eq[i]); }
  });
  test('Fixes', 'Armory: top-bar link opens it; auto-salvage takes new Legendary camp and Forge pieces, honours locks, sets and the off switch', () => {
    const snap = JSON.stringify({ g: G.gear, res: G.res, m: G.mats, st: G.prog.stats, eq: G.cmds.map(c => c.eq), AR }), _gr = gearRarity, _rnd = Math.random;
    try {
      document.getElementById('armoryChip').click(); if (!armoryOpen() || !document.querySelector('#armory .ar-slots')) throw 'the Armory did not open from the top bar';
      G.res.wood = G.res.stone = G.res.gold = 1e9; const R = arRules(); R.rar = [false, false, false, false, false]; R.sets = false; R.ups = false;
      gearRarity = () => 4; Math.random = () => .01;
      let n0 = gearState().items.length; emit('campWin', { lvl: 10 }); if (gearState().items.length !== n0 + 1) throw 'with the rules off a drop should be kept';
      R.rar[4] = true; n0 = gearState().items.length; const g0 = G.res.gold; emit('campWin', { lvl: 10 }); if (gearState().items.length !== n0) throw 'a Legendary drop was not auto-salvaged'; if (G.res.gold <= g0) throw 'nothing came back';
      const f = forge('weapon', 'spear'); if (!f.salvaged || itemById(f.it.id)) throw 'a Legendary Forge piece was not auto-salvaged';
      Math.random = _rnd; gearRarity = _gr;
      const a = makeItem('helm', 4), b = makeItem('helm', 4), c = makeItem('helm', 3); a.lock = true; b.set = Object.keys(GSETS)[0];
      if (arMatches(a)) throw 'a locked piece matched'; if (!arMatches(b)) throw 'a Legendary set piece should match unless sets are kept'; if (arMatches(c)) throw 'an Epic matched a Legendary-only rule';
      R.sets = true; if (arMatches(b)) throw 'Keep set pieces ignored';
      const k = makeItem('armor', 4); k.crafted = true; if (arMatches(k)) throw 'a crafted piece matched';
      openArmory(); if (!document.querySelector('#armory .ar-it.doomed') && gearState().items.some(arMatches)) throw 'matching pieces are not marked';
    } finally { Math.random = _rnd; gearRarity = _gr; closeArmory(); const o = JSON.parse(snap); G.gear = o.g; G.res = o.res; G.mats = o.m; G.prog.stats = o.st; G.cmds.forEach((c, i) => c.eq = o.eq[i]); Object.assign(AR, o.AR); }
  });
  test('Fixes', 'Equip all stays fast with a big armory (600 pieces, every commander)', () => {
    const snap = JSON.stringify({ g: G.gear, eq: G.cmds.map(c => c.eq) });
    try { const S = gearState(); for (let i = 0; i < 600; i++) { makeItem(pick(Object.keys(GSLOT)), i % 5, null); }
      const t = performance.now(); autoEquipAll(); const ms = performance.now() - t; if (ms > 250) throw `took ${Math.round(ms)} ms`; }
    finally { const o = JSON.parse(snap); G.gear = o.g; G.cmds.forEach((c, i) => c.eq = o.eq[i]); }
  });
  test('Fixes', 'Craft all: best materials first, ten at a time, until materials or gold run out', () => {
    const snap = JSON.stringify({ m: G.mats, g: G.gear, gold: G.res.gold, cr: G.prog.stats.crafted, last: CB2.last, slot: CB2.slot });
    try {
      G.mats = { pelt: 12, scrap: 0, iron: 5, leather: 4, silk: 0, glass: 6 }; G.res.gold = 1e9; const n0 = gearState().items.length;
      if (craftAllCount() !== 2) throw 'expected 2 crafts from 27 materials, got ' + craftAllCount();
      const L = bestLoad(); if (L.glass !== 6 || L.leather !== 4) throw 'first load is not the best materials: ' + JSON.stringify(L);
      const made = craftAll('any'); if (made.length !== 2 || gearState().items.length !== n0 + 2) throw 'made ' + made.length;
      if (loadSize(matState()) !== 7) throw 'leftovers ' + loadSize(matState());
      G.mats = { pelt: 3, scrap: 0, iron: 0, leather: 0, silk: 0, glass: 0 }; if (craftAllCount() !== 1) throw 'a small store should make one piece';
      G.mats.pelt = 30; G.res.gold = craftCost().gold * 2 + 1; if (craftAllCount() !== 2) throw 'gold limit ignored';
      openBench('armor'); if (!document.querySelector('#craftBench [data-cb2=all]')) throw 'no Craft all button';
      const css = document.createElement('style'); css.id = 'qaCb2'; css.textContent = '.cb2-card{max-height:120px!important}'; document.head.appendChild(css); openBench(); const cd = document.querySelector('#craftBench .cb2-card'); cd.scrollTop = 60; const t = cd.scrollTop; document.querySelector('#craftBench [data-cb2=add]').click(); if (document.querySelector('#craftBench .cb2-card').scrollTop !== t) throw 'a click scrolled the bench back to the top';
    } finally { const q = document.getElementById('qaCb2'); if (q) q.remove(); closeBench(); const o = JSON.parse(snap); G.mats = o.m; G.gear = o.g; G.res.gold = o.gold; G.prog.stats.crafted = o.cr; CB2.last = o.last; CB2.slot = o.slot; }
  });
  test('Fixes', 'Auto-equip: best pieces, sets preferred, one commander or all; unequip all', () => {
    const snap = JSON.stringify({ g: G.gear, eq: G.cmds.map(c => [c.id, c.eq, c.busy]) });
    try {
      for (const c of G.cmds) { c.eq = {}; c.busy = false; } G.gear = { items: [], next: 1, forged: 0 };
      const c = G.cmds[0], d = cmdDef(c.id), mk = (slot, rar, set) => { const it = makeItem(slot, rar, d.spec); it.set = set || null; return it; };
      const loose = ['weapon', 'armor', 'helm', 'standard'].map(s => mk(s, 2)), war = ['weapon', 'armor', 'helm', 'standard'].map(s => mk(s, 2, 'warden'));
      for (const it of war) it.stats = { ...loose.find(l => l.slot === it.slot).stats };   // same stats: only the set differs
      const r = autoEquip(c.id); if (typeof r === 'string') throw r;
      if (Object.keys(c.eq).length !== 4) throw 'not every slot filled';
      if (!Object.values(c.eq).every(id => itemById(id).set === 'warden')) throw 'the set was not preferred';
      const strong = mk('weapon', 4); strong.set = null; autoEquip(c.id); if (c.eq.weapon !== strong.id && keysValue(c.id, itemStats(strong)) > keysValue(c.id, itemStats(war[0])) + setValue(c.id, 'warden', 4) - setValue(c.id, 'warden', 3)) throw 'ignored a much stronger piece';
      if (unequipAll(c.id) || Object.keys(c.eq).length) throw 'unequip all';
      if (G.cmds.length > 1) { const A = autoEquipAll(); if (!A.heroes) throw 'nobody equipped'; const worn = gearState().items.filter(i => i.by); if (new Set(worn.map(i => i.id)).size !== worn.length) throw 'a piece on two commanders'; if (unequipEveryone() !== worn.length) throw 'unequip everyone'; }
    } finally { const o = JSON.parse(snap); G.gear = o.g; for (const [id, eq, b] of o.eq) { const c = cmdState(id); c.eq = eq; c.busy = b; } }
  });
  test('Fixes', 'Realm Power shows its sources, and they add up', () => {
    const P = realmPowerParts(), t = P.reduce((s, x) => s + x.v, 0); if (Math.abs(t - realmPower()) > 1) throw `parts ${t} vs ${realmPower()}`;
    UI._pwT = 0; updateTopbar(); if (!/Troops at home/.test($('#powerChip').title)) throw 'no hover breakdown';
    openPowerBreakdown(); const ok = /Buildings/.test($('#modalCard').innerText) && /Commanders/.test($('#modalCard').innerText); closeModal(); if (!ok) throw 'no breakdown window';
  });
  test('Fixes', 'Tutorial: the Sunfields step waits for Sunfields, and points at the Keep when the Keep holds it back', () => {
    const st = Tut.STEPS.find(x => x.title === 'Grow the economy'), b0 = { ...G.b }, q0 = JSON.stringify(G.q);
    try {
      for (const k of BUILD_Q) G.q[k] = null; G.b.keep = 1; G.b.farm = 1;
      const t = typeof st.text === 'function' ? st.text() : st.text; if (!/Keep/.test(t)) throw 'did not name the Keep: ' + t;
      G.q.build = { id: 'keep', start: G.t, end: G.t + 60 }; if (st.wait()) throw 'a Keep upgrade finished the Sunfields step';
      G.q.build = null; G.b.keep = 2; const t2 = st.text(); if (!/Sunfields/.test(t2) || /Keep first/.test(t2)) throw 'still pointed at the Keep: ' + t2;
      G.q.build = { id: 'farm', start: G.t, end: G.t + 60 }; if (!st.wait()) throw 'Sunfields upgrade did not finish the step';
    } finally { Object.assign(G.b, b0); Object.assign(G.q, JSON.parse(q0)); }
  });
  test('Fixes', 'Toasts never show markup, chest rewards are plain text, and repeats fold into one', () => {
    const box = $('#toasts'), n0 = box.children.length;
    UI.toast(`${ic('wood')} 1,200 test <b>bold</b>`); const last = box.lastElementChild; if (/[<>]/.test(last.textContent) || !/1,200 test bold/.test(last.textContent)) throw 'toast showed markup: ' + last.textContent;
    UI.toast('QA repeat'); UI.toast('QA repeat'); const rep = [...box.children].filter(x => x.dataset.txt === 'QA repeat'); if (rep.length !== 1 || !/×2$/.test(rep[0].textContent)) throw 'repeats not folded';
    const r0 = { ...G.res }; try { for (const k of ['wood', 'iron', 'gold', 'ember']) for (const it of openChest(k, 5)) if (/[<>]/.test(it)) throw `${k} chest item holds markup: ${it}`; } finally { Object.assign(G.res, r0); }
    if (!/<svg/.test(spoilItemHTML('1,200 Timber'))) throw 'spoils card lost its icon';
    [...box.children].slice(n0).forEach(x => x.remove());
  });
  test('Fixes', 'Battles: rounds counted from one, the replay ends on the report, routs and one-round fights', () => {
    const seen = { rout: 0, one: 0, loss: 0, win: 0 };
    for (let i = 0; i < 400; i++) {
      const lvl = 1 + (i % 12), mine = { spear: 20 + (i * 37) % 400, archer: (i * 53) % 300, rider: (i * 71) % 250 };
      const A = marchSide('you', mine, G.cmds[0].id, G.cmds[1] && G.cmds[1].id, 'camp', null), D = makeSide('camp', campTroops(lvl), null); D.abil = campAbilities(lvl);
      const r = battle(A, D);
      if (r.tl.length !== r.rounds + 1) throw `timeline ${r.tl.length} points for ${r.rounds} rounds`;
      const last = r.tl[r.tl.length - 1]; if (last[0] !== sum(r.a1) || last[1] !== sum(r.d1)) throw `replay ends ${last} but the report says ${sum(r.a1)},${sum(r.d1)}`;
      if (r.mtl && r.mtl.length > r.tl.length) throw 'morale line longer than the battle';
      if (r.routed) seen.rout++; if (r.rounds === 1) seen.one++; r.win ? seen.win++ : seen.loss++;
    }
    if (!seen.win || !seen.loss) throw 'test armies did not cover wins and losses ' + JSON.stringify(seen);
    const rep = { rv: 2, rounds: 1 }, old = { rounds: 0 }; if (roundsOf(rep) !== 1 || roundsOf(old) !== 1 || plural(1, 'round') !== '1 round' || plural(9, 'round') !== '9 rounds') throw 'round wording';
  });
  test('Fixes', 'The march bonuses panel reads the troops on the sliders', () => {
    const c = G.camps[0]; if (!c || G.cmds.length < 2) return; const s0 = UI.sel, t0 = { ...G.troops };
    try {
      G.troops.spear = Math.max(G.troops.spear, 200); G.troops.archer = Math.max(G.troops.archer, 200); G.troops.rider = Math.max(G.troops.rider, 200);
      UI.sel = { kind: 'camp', id: c.id }; openMarch('attack'); const M = UI.march; if (!M) throw 'no march window'; M.cmd = M.cmd || G.cmds[0].id; M.cmd2 = M.cmd2 || G.cmds.find(x => x.id !== M.cmd).id; renderMarch();
      for (const t of TT) M.troops[t] = 0; renderMarch();
      const sl = $('#modalCard [data-mt="archer"]'); if (!sl) throw 'no archer slider'; sl.value = 50; sl.dispatchEvent(new Event('input', { bubbles: true }));
      const fx = $('#modalCard .mqfx'); if (fx && /no Archers sent/.test(fx.textContent) && /archer/i.test(fx.textContent)) throw 'bonuses still say no archers after the slider moved';
      if (M.troops.archer !== 50) throw 'slider did not set the march';
    } finally { closeModal(); UI.march = null; UI.sel = s0; Object.assign(G.troops, t0); }
  });
  test('Fixes', 'Planner: spare builders take affordable work that does not hold up the plan; the bottleneck is the next step, not the whole queue', () => {
    const C = ensureCity(), snap = JSON.stringify({ plan: C.plan, admin: C.admin, b: G.b, res: G.res, q: G.q });
    try {
      for (const k of BUILD_Q) G.q[k] = null; C.admin.on = false; C.paused = false;
      for (const id of BIDS) G.b[id] = Math.max(G.b[id] || 0, 9); G.b.keep = 10; G.b.quarry = 5;
      const big = bCost('keep', 10); for (const r of RES) G.res[r] = 0;
      for (const r in bCost('quarry', 5)) G.res[r] = bCost('quarry', 5)[r] * 1.01;
      C.plan = [{ id: 'keep', to: 11 }];
      const B = planBlocked(); if (!B || B.id !== 'keep') throw 'blocked step not found';
      const d = planDelay(bCost('quarry', 5)); const n = nextProject();
      if (d <= PLAN_SLACK && (!n || n.why !== 'helper')) throw `a spare builder stayed idle (delay ${Math.round(d)}s)`;
      if (!/needs .* more/.test(idleReason())) throw 'idle reason is vague: ' + idleReason();
      C.plan = [{ id: 'keep', to: 11 }, { id: 'farm', to: 30 }, { id: 'mill', to: 30 }]; const bn = bottleneck(), fc = planForecast(), first = fc.find(x => x.wait > 60);
      if (bn && first && Math.abs(bn.t - first.wait) > 1) throw 'bottleneck is not the next step\'s wait';
    } finally { const o = JSON.parse(snap); C.plan = o.plan; C.admin = o.admin; Object.assign(G.b, o.b); Object.assign(G.res, o.res); Object.assign(G.q, o.q); }
  });
  test('Fixes', 'Road guides never print undefined; the top bar never overlaps itself', () => {
    for (const d of COMMANDERS.filter(x => !x.custom).slice(0, 260)) for (const a of d.trees.slice(0, 1)) { const h = roadGuideHTML(a, {}, 'x', d.id); if (/undefined|NaN/.test(h)) throw `${d.name} ${a}: ${h.match(/.{30}undefined.{0,20}/)}`; }
    if (!document.body.classList.contains('mobile')) { fitTopbar(); const b = $('#topbar'); if (b.scrollWidth > b.clientWidth + 1) throw 'top bar overflows'; }
  });
  test('Onboarding', 'Claim all collects every finished chapter and task with one toast', () => {
    const k0 = G.b.keep, ch0 = { ...G.prog.chapters }, s0 = G.prog.esig, shown = [], q = window.notify;
    try {
      G.b.keep = Math.max(k0, 6); for (const c of CHAPTERS) if (c.id.startsWith('keep')) delete G.prog.chapters[c.id];
      const want = claimableChapters().length; if (want < 2) throw 'fixture: ' + want + ' chapters ready';
      UI.gsub = 'chap'; if (!/data-pa="claimAll"/.test(guideChaptersHTML())) throw 'no Claim all button';
      window.notify = m => shown.push(String(m));
      const n = claimAll('chapters'); if (n !== want) throw `claimed ${n} of ${want}`;
      if (claimableChapters().length) throw 'chapters left unclaimed';
      if (G.prog.esig <= s0) throw 'no sigils paid';
      if (shown.length !== 1 || !/Claimed \d+ chapters: \+\d+ Ember Sigils/.test(shown[0])) throw 'toasts: ' + JSON.stringify(shown);
      if (/data-pa="claimAll"/.test(guideChaptersHTML())) throw 'button stays after claiming';
      shown.length = 0; claimAll('chapters'); if (!/Nothing to claim/.test(shown[0] || '')) throw 'empty claim: ' + shown[0];
    } finally { window.notify = q; G.b.keep = k0; G.prog.chapters = ch0; }
  });
  test('Combat', 'The Oracle predicts losses, wounded and dead, and flags a costly victory', () => {
    const c = G.camps.slice().sort((x, y) => x.lvl - y.lvl)[0], tr = { spear: 300 }, sent = 300;
    const r = oracle(() => marchSide('you', tr, G.cmds[0].id, G.cmds[1] && G.cmds[1].id, 'camp', terrainAt(c.x, c.y)), enemySide(c), 60);
    const sl = sent * .02; // the mean can sit just outside the 10th-90th percentile band when one run is an outlier
    if (!(r.lossLo <= r.lossHi && r.lossLo - sl <= r.loss && r.loss <= r.lossHi + sl)) throw `range ${r.lossLo} ${r.loss} ${r.lossHi}`;
    if (Math.abs(r.loss - (1 - r.surv) * sent) > 2) throw `loss ${r.loss} vs survive ${r.surv}`;
    const k = oracleCasualties(r); if (Math.abs(k.wounded + k.died - r.loss) > 1) throw 'wounded + dead != losses';
    const W = G.wounded, L = G.b.infirmary;
    try {
      if (!/Costly victory/.test(oracleLossHTML({ p: .95, surv: .55, loss: 180, lossLo: 160, lossHi: 200, mend: 0 }, 400))) throw 'no costly flag at 45% losses';
      if (/Costly victory/.test(oracleLossHTML({ p: .95, surv: .9, loss: 40, lossLo: 30, lossHi: 50, mend: 0 }, 400))) throw 'costly flag at 10% losses';
      if (/Costly victory/.test(oracleLossHTML({ p: .4, surv: .3, loss: 280, lossLo: 260, lossHi: 300, mend: 0 }, 400))) throw 'costly flag on a likely defeat';
      G.b.infirmary = 0; const z = oracleCasualties({ loss: 100, mend: 0 }); if (z.wounded !== 0 || z.died !== 100 || !z.full) throw 'no beds should mean all dead';
    } finally { G.wounded = W; G.b.infirmary = L; }
  });
  test('Starborne', 'Missions use assigned ships, damage persists, the boss keeps won phases, choices last, charting gates chapters', () => {
    const snap = JSON.stringify({ sp: G.space, sb: G.prog.sb, c: G.prog.campaign, k: G.b.keep, port: G.b.spaceport, sh: G.prog.asc.shards, e: G.prog.esig }), q = window.notify, rnd = Math.random, mult = sbMult;
    try {
      window.notify = () => { }; sbMult = () => 1; /* the realm's own fleet bonuses would make every roll a sure thing */ G.b.keep = 45; G.b.spaceport = 3; G.space = { metal: 0, ships: [], next: 1, known: ['aurel'], names: 0 }; G.prog.sb = null; G.prog.campaign = 0;
      const ids = ['corvette', 'frigate', 'frigate', 'shuttle', 'hauler'].map(h => launchShip(h).id), war = ids.slice(0, 3);
      if (!sbOdds(1, war).err) throw 'escort without a cargo ship should be refused';
      { const e = sbLaunch(ids); if (e || shipById(ids[0]).status !== 'sortie') throw 'launch failed: ' + (e || shipById(ids[0]).status); }
      if (!sendShips([ids[0]], 'aurelbelt')) throw 'a ship on a sortie could fly away';
      if (!sbLaunch(ids)) throw 'second sortie allowed';
      if (campaignFight().err !== 'Open the mission briefing.') throw 'old launch path open for chapter 1';
      const S = sbState(); S.sortie.end = G.t; Math.random = () => 0;
      sbResolve(); if (G.prog.campaign !== 1 || S.pending !== 1) throw 'chapter 1 not cleared';
      if (!(shipById(G.space.ships[0].id).dmg > 0)) throw 'no hull damage';
      const h0 = shipStats({ ...G.space.ships[0], dmg: 0 }).hull; if (!(shipStats(G.space.ships[0]).hull < h0)) throw 'damage does not lower hull';
      if (!sbLaunch(G.space.ships.map(s => s.id))) throw 'launched with a choice pending';
      sbChoose(1, 'lane'); if (!S.perks.lane || S.pending) throw 'choice not kept';
      const all = G.space.ships.map(s => s.id); if (!(sbOdds(2, [all[3]]).p > sbOdds(2, all).p)) throw 'recon should favour a small fast squad';
      sbLaunch([all[3]]); S.sortie.end = G.t; sbResolve(); if (!S.intel) throw 'recon gave no intel'; sbChoose(2, 'charts'); if (!G.space.known.includes('tessar')) throw 'charts not given';
      if (!(sbOdds(3, all.slice(0, 4)).p < sbOdds(3, all).p)) throw 'rescue should need the hauler';
      sbLaunch(all); S.sortie.end = G.t; sbResolve(); sbChoose(3, 'settle');
      for (const s of G.space.ships) s.dmg = 0;
      const tac = SB_PHASES[S.strong].id, other = SB_PHASES[(S.strong + 1) % 3].id;
      const a = sbOdds(4, all, tac).phases.find(x => x.i === S.strong).p, b = sbOdds(4, all, other).phases.find(x => x.i === S.strong).p; if (!(a > b)) throw 'tactic does not help the strong phase';
      Math.random = () => 1; S.boss.phase = 1; sbLaunch(all, tac); S.sortie.end = G.t; sbResolve(); if (S.boss.phase !== 1 || G.prog.campaign !== 3) throw 'a failed attempt lost or won phases';
      if (!(G.space.ships[0].dmg >= .18)) throw 'a failed phase should hurt more';
      Math.random = () => 0; for (const s of G.space.ships) s.dmg = 0; sbLaunch(all, tac); S.sortie.end = G.t; const r = sbResolve(); if (r.phases[0].i !== 1 || G.prog.campaign !== 4) throw 'boss did not resume from the won phase';
      sbChoose(4, 'spare'); G.space.known = ['aurel']; if (campaignFight().err !== 'Chart Halcyon Drift first.') throw 'chapter 5 not gated by charting';
      G.space.ships[0].status = 'mining'; const fp = fleetPower(); G.space.ships[0].status = 'docked'; if (!(fp < fleetPower())) throw 'ships away still count for the campaign';
    } finally { Math.random = rnd; window.notify = q; sbMult = mult; const o = JSON.parse(snap); G.space = o.sp; G.prog.sb = o.sb; G.prog.campaign = o.c; G.b.keep = o.k; G.b.spaceport = o.port; G.prog.asc.shards = o.sh; G.prog.esig = o.e; }
  });
  test('Army', 'Promotion: shown on the line, cheaper and faster per troop than training, and automatic when asked', () => {
    const snap = JSON.stringify({ tr: G.troops, k: G.b.keep, q: G.q.train, res: G.res, m: G.muster });
    try {
      G.b.keep = Math.max(G.b.keep, 21); G.q.train = null; for (const k of TT) G.troops[k] = 0; G.troops.spear = 1000; for (const r of RES) G.res[r] = 1e7;
      const pr = promotable('spear'); if (pr.top !== 'spear2' || pr.n !== 1000) throw 'promotable: ' + JSON.stringify(pr);
      UI.asub = 'train'; if (!/class="row sp mt promrow"/.test(TABS.army())) throw 'no promotion row on the Lancers card';
      const v = promoteVsTrain('spear', 'spear2'); if (!(v.pCost < v.tCost && v.pTime < v.tTime)) throw 'promotion should be cheaper and faster per troop';
      const M = ensureMuster(); M.on = false; M.promote = true; M.reserve = 0; M.batch = 1; M.spent = {};
      musterTick(5); if (!G.q.train || G.q.train.promote !== 'spear' || G.q.train.type !== 'spear2') throw 'auto-promote did not start: ' + JSON.stringify(G.q.train);
      if (G.troops.spear !== 1000 - G.q.train.n) throw 'troops not taken for promotion';
      G.q.train = null; M.promote = false; musterTick(5); if (G.q.train) throw 'nothing should start with both toggles off';
    } finally { const o = JSON.parse(snap); G.troops = o.tr; G.b.keep = o.k; G.q.train = o.q; G.res = o.res; G.muster = o.m; }
  });
  test('Commanders', 'Exchange recruits a met commander', () => { const d = COMMANDERS.find(x => !owned(x.id) && x.unlock === 'altar'); if (!d) return; G.prog.met[d.id] = true; G.prog.esig = 1e5; G.prog.csig[d.id] = 0; exchangeBuy(d.id, 5); exchangeBuy(d.id, 5); if (!owned(d.id)) throw 'not recruited'; });
  test('Commanders', 'Two commanders lead one army', () => { const [a, b] = G.cmds; const S1 = makeSide('you', { spear: 100 }, a.id), S2 = makeSide('you', { spear: 100 }, a.id, b.id); if (!(S2.atk >= S1.atk)) throw 'secondary added nothing'; });
  test('Commanders', 'Legendary questlines are defined', () => { for (const d of COMMANDERS.filter(x => x.rarity === 4 && x.unlock === 'quest')) if (!LEGEND_QUESTS[d.id] || LEGEND_QUESTS[d.id].length !== 3) throw d.id; });
  /* ----- talents ----- */
  test('Talents', 'Nine six-Act roads (97 stops each); each rarity walks its own length (2/3/4/5/6 Acts); every effect explained', () => { if (Object.keys(CMD_TREES).length !== 9) throw 'trees'; let total = 0; for (const t in CMD_TREES) { const n = CMD_TREES[t], R = JOURNEY[t]; total += n.length; if (n.length !== 97) throw t + ' size ' + n.length; if (n.filter(x => x.evo).length !== 3 || n.filter(x => x.cls === 'keystone').length !== 2 || n.filter(x => x.asc).length !== 3 || n.filter(x => x.myth).length !== 3 || !n.some(x => x.summit) || !n.some(x => x.mastery)) throw t + ' shape'; if (!R.pitch || R.best.length < 2 || R.weak.length < 1 || R.acts.length !== 6 || R.focus.length !== 6 || R.env.length !== 7) throw t + ' guide'; for (const x of n) { if (!TCLASS[x.cls || 'attribute']) throw x.id; if (!x.evo && !x.asc && x.cls !== 'keystone' && !x.mastery && (!fxShort(x.fx) || /undefined|NaN/.test(fxShort(x.fx)))) throw x.id + ' unclear: ' + fxShort(x.fx); for (const k in x.fx) if (!(k in KEY_NAME) && !(k in TKEY)) throw x.id + ' unknown key ' + k; } for (let r = 0; r < 5; r++) { const T = treeForActs(ROAD_ACTS[r], t), top = Math.max(...T.filter(x => !x.mastery).map(x => x.step)); if (!T.find(x => x.summit && x.step === ROAD_ACTS[r] * ACT_LEN) || top !== ROAD_ACTS[r] * ACT_LEN) throw `${t} rarity ${r} summit`; if (r < 3 && T.some(x => x.asc || x.myth)) throw 'Ascension below Epic'; if (r === 3 && (!T.some(x => x.asc) || T.some(x => x.myth))) throw 'Epic road'; if (r === 4 && !T.some(x => x.myth)) throw 'Legendary road'; } } if ([0, 1, 2, 3, 4].map(roadCost).join() !== '41,61,81,101,121') throw 'road costs ' + [0, 1, 2, 3, 4].map(roadCost); return total + ' talents'; });
  test('Talents', 'Max a talent before the road goes on; crossroads and respec', () => { const c = G.cmds[0], d = cmdDef(c.id), tr = d.trees[0], N = treeOf(c.id, tr), o = { level: c.level, tal: JSON.parse(JSON.stringify(c.tal || {})), respec: c.respec }; try { c.tal = {}; c.respec = null; c.level = RARITY_MAX[d.rarity]; const s0 = N.find(n => n.step === 0), s1 = N.find(n => n.step === 1); if (!talentAdd(c.id, tr, s1.id)) throw 'skipped the road'; talentAdd(c.id, tr, s0.id); if (s0.max > 1 && !talentAdd(c.id, tr, s1.id)) throw 'opened with one point in the stop below'; for (let i = 1; i < s0.max; i++) talentAdd(c.id, tr, s0.id); if (talentAdd(c.id, tr, s1.id)) throw 'next stop shut after maxing'; for (let i = 1; i < s1.max; i++) talentAdd(c.id, tr, s1.id); const [fa, fb] = N.filter(n => n.step === 2); if (talentAdd(c.id, tr, fa.id)) throw 'crossroads'; if (!talentAdd(c.id, tr, fb.id)) throw 'both crossroads taken'; if (talentRespec(c.id) || talentSpent(c)) throw 'respec'; if (!talentRespec(c.id)) throw 'second respec'; const beyond = CMD_TREES[tr].find(n => n.act >= ROAD_ACTS[d.rarity] && !n.summit && !n.mastery); if (beyond && !/end before/.test(talentAddT({}, c.id, tr, beyond.id, 999) || '')) throw 'a stop beyond this rarity was allowed'; } finally { Object.assign(c, o); } });
  test('Talents', 'Old talent saves are refunded once', () => { const c = G.cmds[0]; c.tal = { vanguard: { vanguard00: 3 } }; c.talV = 1; migrateTalents(); if (talentSpent(c) || c.talV !== TALENT_V) throw 'not refunded'; });
  test('Abilities', 'Every commander has 1-5 abilities on their own roads', () => { for (const d of COMMANDERS) { const a = abilitiesOf(d); if (a.length !== RARITY[d.rarity].skills) throw d.id; for (const x of a) if (!d.trees.includes(x.road) || !(x.fx in FX_ICON)) throw d.id + ' ' + x.name; } });
  test('Abilities', 'Moves fire in battle and are logged', () => { const id = G.cmds[0].id; let n = 0; for (let i = 0; i < 10; i++) { const r = battle(marchSide('you', { spear: 800, archer: 800, rider: 800 }, id, null, 'camp'), (() => { const D = makeSide('camp', campTroops(5), null); D.abil = campAbilities(5); return D; })()); n += r.log.filter(e => !e.round).length; if (!r.log.some(e => e.round)) throw 'no round log'; } if (!n) throw 'no ability fired'; });
  test('Defense', 'Two wall commanders raise defense from their traits; away on a march they count for nothing', () => {
    const w0 = JSON.stringify(G.wallCmds || null), busy = G.cmds.map(c => c.busy);
    try {
      G.wallCmds = [null, null]; const m0 = wallMult(); if (wallCmdBonus() !== 0) throw 'bonus with no one posted';
      const best = G.cmds.slice().sort((a, b) => wallValue(b.id) - wallValue(a.id)); if (best.length < 2) return 'needs two commanders';
      G.cmds.forEach(c => c.busy = false);
      G.wallCmds = [best[0].id, null]; const b1 = wallCmdBonus(); G.wallCmds = [best[0].id, best[1].id]; const b2 = wallCmdBonus();
      if (!(b1 > .1)) throw 'one commander adds only ' + b1; if (!(b2 > b1) || b2 > WALL_CAP + 1e-9) throw 'two: ' + b2;
      if (!(wallMult() > m0 * 1.1)) throw 'wallMult ignores them';
      const lo = best[best.length - 1]; if (!(wallValue(best[0].id) >= wallValue(lo.id))) throw 'ordering';
      const c = cmdState(best[0].id), l0 = c.level; c.level = Math.max(1, l0 - 10); const v1 = wallValue(c.id); c.level = l0 + 10; const v2 = wallValue(c.id); c.level = l0; if (!(v2 > v1)) throw 'level does not count';
      cmdState(best[0].id).busy = true; if (!(wallCmdBonus() < b2)) throw 'a marching commander still counts';
      inspectBuilding('wall'); if (!$('#modalCard .wallcmd')) throw 'no wall commanders section'; closeModal();
    } finally { G.wallCmds = JSON.parse(w0) || [null, null]; G.cmds.forEach((c, i) => c.busy = busy[i]); }
  });
  test('Defense', 'No march can be sent at a city with a shield up; your siege gives the city a 3-day shield', () => {
    const [k, k2] = G.kingdoms.filter(x => x.id !== 'you'), s0 = k.shield, keep = G.marches.slice(), tr = { ...G.troops }, M0 = UI.march, sel = UI.sel, t2 = k2 ? { ...k2.troops } : null;
    try {
      k.shield = 0; const out = createMarch('you', null, { spear: 1 }, player(), k, 'attack');
      shieldCity(k); if (!cityShielded(k) || Math.abs(k.shield - G.t - 3 * 86400) > 1) throw 'no 3-day city shield';
      if (out.phase !== 'back') throw 'your army already on its way did not turn back';
      const n = G.marches.length; UI.sel = { kind: 'city', id: k.id }; G.troops.spear = (G.troops.spear || 0) + 100;
      UI.march = { kind: 'attack', tKind: 'city', tId: k.id, cmd: null, troops: { spear: 50 }, summon: false }; dispatch();
      if (G.marches.length !== n) throw 'a march was sent at a shielded city';
      renderMarch(); const b = $('#modalCard [data-act=dispatch]'); if (!b || !b.disabled) throw 'March is not disabled on the march screen'; closeModal();
      if (k2) { k2.troops.spear = (k2.troops.spear || 0) + 5000; const n2 = G.marches.length; launchAI(k2, { tKind: 'city', tId: k.id }); if (G.marches.length !== n2) throw 'a rival marched on a shielded city'; }
      k.shield = G.t - 1; if (cityShielded(k)) throw 'shield never ends';
    } finally { k.shield = s0; G.marches = keep; G.troops = tr; UI.march = M0; UI.sel = sel; if (k2) k2.troops = t2; closeModal(); }
  });
  test('UI', 'Playthrough fixes: Keep pinned with a link from capped buildings, folded auto-training, nation stats in the garrison, cleared-camp name kept', () => {
    const h = cityBuildingsHTML(); if (h.indexOf('data-id="keep"') > h.indexOf('class="cgrp"', 10) && h.indexOf('ckeep') < 0) throw 'the Keep is not pinned on top';
    const id = BIDS.find(x => x !== 'keep'), L0 = G.b[id]; G.b[id] = G.b.keep; const c = bCard(id); G.b[id] = L0; if (!/data-ci="inspect" data-id="keep"/.test(c)) throw 'a capped building does not link to the Keep';
    const M = ensureMuster(), on = M.on, co = UI.cOpen && UI.cOpen.muster; M.on = false; if (UI.cOpen) delete UI.cOpen.muster; const mh = musterHTML(); M.on = on; if (co !== undefined) UI.cOpen.muster = co; if (/data-fold="muster" open/.test(mh)) throw 'auto-training settings open while it is off';
    const U = nationUnit(); if (U && G.troops[U.key] > 0) { const st = unitStats(U.key); if (!garrisonHTML().includes('⚔ ' + st.atk)) throw 'garrison shows base stats for the nation unit'; }
    const m = { owner: 'you', tKind: 'camp', tId: 'gone-camp', phase: 'back', troops: {}, tName: 'Camp Lv 2' }; G.marches.push(m); const sel = UI.sel; UI.sel = { kind: 'march', id: m.id = 'qa-m' }; try { renderInspect(); const t = $('#inspect').innerText; if (/Returning from —/.test(t)) throw 'cleared camp shows a dash'; } finally { G.marches.splice(G.marches.indexOf(m), 1); UI.sel = sel; renderInspect(); }
  });
  test('Defense', 'The shield counts 3 days from the last attack on Aurelholt, even in an older save, and turns back any army still on its way', () => {
    const keep = G.marches.slice(), ys = G.youShield, reps = G.reports.slice(), pl = G.pvplog, ks = G.kingdoms.filter(x => x.id !== 'you'), a = ks[0], at = { ...a.troops };
    try {
      G.youShield = 0; G.reports = []; G.pvplog = []; G.marches = G.marches.filter(m => !(m.owner !== 'you' && m.tId === 'you'));
      a.troops.spear = (a.troops.spear || 0) + 5000; launchAI(a, { tKind: 'city', tId: 'you', force: true }); if (!youUnderAttack()) throw 'no test army';
      G.reports.unshift({ id: -77, t: G.t - 3600, youAtk: false, win: false, title: 'Defense of Aurelholt' });   // beaten an hour ago, but no shield was saved
      enforceShield();
      if (!youShielded() || Math.abs(G.youShield - (G.t - 3600 + 3 * 86400)) > 1) throw 'shield not restored from the last defense';
      if (youUnderAttack()) throw 'an army still marches on you under the shield';
      G.reports[0].t = G.t - 3 * 86400 - 10; G.youShield = 0; enforceShield(); if (youShielded()) throw 'an old defense still shields you';
    } finally { G.marches = keep; G.youShield = ys; G.reports = reps; G.pvplog = pl; a.troops = at; }
  });
  test('Realm', 'Camps: levels 1-100 follow their lands, a cleared camp is replaced at once, fledglings stay, and expeditions can ask for any level', () => {
    const keep = G.camps.slice(), X0 = JSON.stringify(ensureExped()), nd = G.nextDemandCamp, ks = G.kingdoms.filter(k => k.id !== 'you'), kt = ks.map(k => ({ l: k.lvl, t: { ...k.troops } })), gk = G.b.keep;
    try {
      if (CAMP_MAX !== 100) throw 'camps do not reach level 100';
      // strong lands breed strong camps, weak lands weak ones
      const me = player(); G.b.keep = 1; ks.forEach(k => { k.lvl = 1; k.troops = {}; }); const weak = areaCampLvl(me.x, me.y);
      G.b.keep = 60; ks.forEach(k => { k.lvl = 60; for (const t of TT) k.troops[t] = 20000; }); const strong = areaCampLvl(me.x, me.y);
      if (!(strong > weak + 15)) throw `camp level ${weak} → ${strong} does not follow its lands`;
      // a cleared camp is replaced at once, elsewhere
      const c = spawnCamp(5); const n = G.camps.length; G.camps.splice(G.camps.indexOf(c), 1); const r = campReplaced(c);
      if (!r || G.camps.length !== n || (r.x === c.x && r.y === c.y)) throw 'no replacement camp';
      // fledglings
      G.camps = G.camps.filter(x => !x.fledgling); keepFledglings(); keepFledglings(); keepFledglings();
      const f = G.camps.filter(x => x.fledgling); if (f.length < 3 || f.some(x => x.lvl > 5)) throw 'fledgling camps missing';
      const ff = f[0]; G.camps.splice(G.camps.indexOf(ff), 1); const fr = campReplaced(ff); if (!fr || !fr.fledgling || fr.lvl > 5) throw 'a cleared fledgling was not replaced by a fledgling';
      // bolder camps
      const low = spawnCamp(1, findLand((x, y) => clearOf(x, y) && dist(x, y, me.x, me.y) > 600)); if (low) { const all = G.camps; G.camps = [low]; for (let i = 0; i < 10; i++) growCamps(); G.camps = all; if (low.lvl <= 1) throw 'a camp far below its lands never grows'; }
      // expeditions: any range, a camp rises when none is free
      G.camps = G.camps.filter(x => x.lvl !== 1); G.nextDemandCamp = 0;
      const d = campOnDemand(1, 1); if (!d || d.lvl !== 1) throw 'no Lv 1 camp on demand';
    } finally { G.camps = keep; G.exped = JSON.parse(X0); G.nextDemandCamp = nd; ks.forEach((k, i) => { k.lvl = kt[i].l; k.troops = kt[i].t; }); G.b.keep = gk; }
  });
  test('Expeditions', 'Each launch goes for the highest camp the chosen commanders can beat (odds met, 60%+ come home); no level slider', () => {
    const X0 = JSON.stringify(ensureExped()), t0 = { ...G.troops }, X = G.exped, busy = G.cmds.map(c => c.busy), keep = G.camps.slice();
    try {
      X.auto = true; X.keepHome = 0; X.odds = .8; X.pick = null; G.cmds.forEach(c => c.busy = false); for (const t of TT) G.troops[t] = TROOPS[t].tier === 1 ? 3e4 : 0;
      if (openExped(), /Camp levels/.test($('#modalCard').innerText)) throw 'the level slider is still there'; closeModal(); UI.exped = false;
      const p = xpPlanCamp(X.slots[0]); if (p.why) throw p.why;
      if (p.p < X.odds || p.surv < xpSurv()) throw `sent at ${Math.round(p.p * 100)}% / ${Math.round(p.surv * 100)}% home`;
      if (!(p.top >= 1) || p.camp.lvl > p.top || p.camp.lvl < 1) throw `went for Lv ${p.camp.lvl}, top is ${p.top}`;
      // one level higher must fail the rule with the same pair at full strength
      if (p.top < CAMP_MAX) { const v = { kind: 'camp', id: '_v', lvl: p.top + 1, troops: campTroops(p.top + 1), x: player().x, y: player().y }, cap = marchCap(p.cmd, p.cmd2);
        const ok = ['balanced', 'spear', 'archer', 'rider'].some(mk => { const f = xpForce(xpPool(), XP_MIX[mk].w, Math.min(poolOfLines(xpPool(), XP_MIX[mk].w), cap)); const o = xpOdds(f, p.cmd, v, 60, p.cmd2); return o.p >= X.odds + .08 && o.surv >= xpSurv() + .08; });
        if (ok) throw `Lv ${p.top + 1} was clearly winnable too`; }
      if (G.cmds.filter(c => !c.busy).length >= 2 && !p.cmd2) throw 'no second commander rode along';
    } finally { G.exped = JSON.parse(X0); G.troops = t0; G.cmds.forEach((c, i) => c.busy = busy[i]); G.camps = keep; closeModal(); UI.exped = false; }
  });
  test('Expeditions', 'No march sets out without two commanders, by hand or on Auto-expeditions, attack or gather', () => {
    const X0 = JSON.stringify(ensureExped()), X = ensureExped(), keep = G.marches.slice(), tr = { ...G.troops }, busy = G.cmds.map(c => c.busy), sel = UI.sel;
    try {
      if (G.cmds.length < 2) return 'needs two commanders';
      G.cmds.forEach(c => c.busy = false); for (const t of TT) G.troops[t] = TROOPS[t].tier === 1 ? 3e4 : 0;
      const camp = G.camps.find(c => !c.wonder && !c.rift && c.lvl <= 3) || G.camps[0], node = G.nodes.find(n => !n.occupied && (n.lvl || 1) <= gatherCap());
      // by hand: the sheet fills both slots, refuses one, and its March button waits for two
      for (const [kind, t] of [['attack', camp], ['gather', node]]) { if (!t) continue;
        UI.sel = { kind: t.kind, id: t.id }; openMarch(kind); const M = UI.march;
        if (!M.cmd || !M.cmd2 || M.cmd === M.cmd2) throw kind + ': the sheet did not fill two commanders';
        if (!$('#modalCard .mqslot[data-id=cmd2]')) throw kind + ': no second slot';
        M.cmd2 = null; renderMarch(); const b = $('#modalCard [data-act=dispatch]'); if (!b || !b.disabled) throw kind + ': March is not disabled with one commander';
        const n = G.marches.length; dispatch(); if (G.marches.length !== n) throw kind + ': a march left with one commander';
        closeModal(); }
      if (/None<\/div>/.test(renderMarch.toString())) throw 'the sheet still offers None';
      // Auto-expeditions: plans always carry two, a lone pick gets a partner, an empty pick waits, one free commander waits
      X.auto = true; X.keepHome = 0; X.odds = .6; X.surv = .6; X.mode = 'camps';
      X.pick = [G.cmds[0].id]; let p = xpPlanCamp(X.slots[0]); if (!p.why && (!p.cmd || !p.cmd2)) throw 'a camp plan without two commanders';
      X.pick = null; X.res = node ? node.type : 'food'; X.minAmt = 0; const g = xpPlanGather(X.slots[0]); if (!g.why && (!g.cmd || !g.cmd2)) throw 'a gathering plan without two commanders';
      X.pick = []; if (!xpPlanCamp(X.slots[0]).why || !xpPlanGather(X.slots[0]).why) throw 'an empty pick list still sent a march';
      X.pick = null; G.cmds.forEach((c, i) => c.busy = i > 0); if (!xpPlanCamp(X.slots[0]).why || !xpPlanGather(X.slots[0]).why) throw 'a march planned with only one commander free';
      if (xpLaunch({ cmd: G.cmds[0].id, cmd2: null, tr: { spear: 10 }, camp, p: 1 }, 'camps')) throw 'xpLaunch sent a lone commander';
      if (/value="none"/.test((openExped(), $('#modalCard').innerHTML))) throw 'the No commander option is still offered'; closeModal(); UI.exped = false;
    } finally { G.exped = JSON.parse(X0); G.marches = keep; G.troops = tr; G.cmds.forEach((c, i) => c.busy = busy[i]); UI.sel = sel; closeModal(); UI.exped = false; }
  });
  test('Expeditions', 'Commanders who join later (the Ember Altar) are added to your expedition picks', () => {
    const X0 = JSON.stringify(ensureExped()), X = ensureExped(), n0 = G.cmds.length, csig = JSON.stringify(G.prog.csig || {}), met = JSON.stringify(G.prog.met || {});
    try {
      if (G.cmds.length < 2) return 'needs two commanders';
      const fresh = COMMANDERS.find(d => !owned(d.id) && d.unlock === 'altar'); if (!fresh) return 'no unowned commander';
      X.pick = [G.cmds[0].id]; ensureExped();
      grantCommander(fresh.id, 0, 'qa'); ensureExped();
      if (!X.pick || !X.pick.includes(fresh.id)) throw 'the new commander was not added to the picks';
      if (X.pick.includes(G.cmds[1].id)) throw 'a commander you left out was switched back on';
      openExped(); const chip = document.querySelector(`#modalCard .xpc[data-v="${fresh.id}"]`); if (!chip || !chip.classList.contains('on')) throw 'the new commander is not shown as chosen'; closeModal(); UI.exped = false;
      // an older save (no record of who the list has met) opens up once so nobody stays left out by accident
      X.pick = [G.cmds[0].id]; delete X.pickSeen; ensureExped(); if (X.pick !== null) throw 'an old pick list was not opened up';
    } finally { while (G.cmds.length > n0) G.cmds.pop(); G.exped = JSON.parse(X0); G.prog.csig = JSON.parse(csig); G.prog.met = JSON.parse(met); closeModal(); UI.exped = false; }
  });
  test('Expeditions', 'Autopilot sends only the commanders you choose, raising your best (rarest, starred, below cap) first', () => {
    const X0 = JSON.stringify(ensureExped()), X = ensureExped(), cs = G.cmds.map(c => ({ id: c.id, l: c.level, b: c.busy, d: c.drill }));
    try {
      if (G.cmds.length < 2) return 'needs two commanders';
      G.cmds.forEach(c => { c.busy = null; c.drill = null; });
      X.auto = true; X.mode = 'camps'; X.focus = 'raise'; X.pick = null; X.odds = .6;
      const below = G.cmds.filter(c => c.level < levelCap(c));
      const ord = xpCmdOrder(G.cmds), rmax = Math.max(...below.map(c => (cmdDef(c.id) || {}).rarity));
      if (below.length && (cmdDef(ord[0].id) || {}).rarity !== rmax) throw 'Raise my best does not put the rarest first';
      X.focus = 'low'; const lo = xpCmdOrder(G.cmds); if (below.length && lo[0].level > Math.min(...below.map(c => c.level))) throw 'Lowest level first is not lowest';
      const only = G.cmds[G.cmds.length - 1]; X.pick = [only.id]; X.focus = 'raise';
      for (let i = 0; i < 5; i++) { const p = xpPlanCamp({ cmd: 'auto', mix: 'oracle', size: 'oracle' }); if (p.cmd && p.cmd !== only.id) throw 'sent a commander you did not choose'; }
      X.pick = []; const p2 = xpPlanCamp({ cmd: 'auto', mix: 'oracle', size: 'oracle' }); if (p2.cmd) throw 'Clear still sent a commander';
      openExped(); if (!$('#modalCard .xpcmds') || document.querySelectorAll('#modalCard .xpc').length !== G.cmds.length) throw 'no commander picker on the screen'; closeModal(); UI.exped = false;
    } finally { G.exped = JSON.parse(X0); cs.forEach(o => { const c = cmdState(o.id); c.level = o.l; c.busy = o.b; c.drill = o.d; }); closeModal(); }
  });
  test('Realm', 'Find a camp: a map button, a 1-100 slider, and a camp of that level in explored land (found or raised)', () => {
    const keep = G.camps.slice(), nx = G.cfNext, lv = G.cfLvl, sel = UI.sel;
    try {
      if (!$('#cfBtn')) throw 'no Find a camp button on the map';
      CampFinder.open(); const pop = $('#cfPop'); if (pop.classList.contains('hidden')) throw 'the popover did not open';
      const sl = pop.querySelector('[data-cf=lvl]'); if (+sl.min !== 1 || +sl.max !== 100) throw 'slider is not 1-100';
      pop.classList.add('hidden');
      G.cfNext = 0; G.camps = G.camps.filter(c => c.lvl !== 37); const r = findCamp(37);
      if (!r.camp || r.camp.lvl !== 37 || !r.made) throw 'no Lv 37 camp raised: ' + (r.why || '');
      if (!isExplored(r.camp.x, r.camp.y)) throw 'camp raised outside explored land';
      const r2 = findCamp(37); if (r2.camp !== r.camp || r2.made) throw 'did not find the existing camp';
      G.camps = G.camps.filter(c => c.lvl !== 12); const r3 = findCamp(12); if (!r3.why) throw 'no cooldown between raised camps';
      goToCamp(r.camp); if (!UI.sel || UI.sel.id !== r.camp.id) throw 'did not take you to the camp';
    } finally { G.camps = keep; G.cfNext = nx; G.cfLvl = lv; UI.sel = sel; renderInspect(); const pp = $('#cfPop'); if (pp) pp.classList.add('hidden'); }
  });
  test('Realm', "Your city carries your nation's name, is named at City Level 3, and every mention uses the current name", () => {
    const k = kingdomById('you'), n0 = k.name, cn0 = G.prog.cityNamed, kp = G.b.keep, nf = window.__noNationPrompt;
    try {
      if (nationCityName(NATIONS.rome) !== 'Roman Republic') throw 'nation name not used for the city';
      if (setCityName('x') === null) throw 'a one-letter name was accepted';
      const rival = G.kingdoms.find(x => x.id !== 'you'); if (setCityName(rival.name) === null) throw "a rival's name was accepted";
      if (setCityName('  Ember   Hollow <b> ') !== null || CN() !== 'Ember Hollow b') throw 'name not cleaned: ' + CN();
      const tb = UI.tab, cs = UI.citysub; UI.citysub = 'home'; setTab('city'); const shown = $('[data-cn=open]') && $('[data-cn=open]').textContent.includes('Ember Hollow b'); UI.citysub = cs; setTab(tb); if (!shown) throw 'the new name does not show in the City tab';
      const rp = G.reports.slice(), pl = (G.pvplog || []).slice(), fl = G.prog.firstLoss; G.prog.firstLoss = G.prog.firstLoss || 1;
      makeReport({ owner: rival.id, troops: { spear: 1 }, cmd: null }, k, { a0: { spear: 1 }, a1: { spear: 0 }, d0: { spear: 1 }, d1: { spear: 1 }, win: false, rounds: 1, log: [], tl: [] }, {});
      const rep = G.reports[0]; G.reports = rp; G.pvplog = pl; G.prog.firstLoss = fl;
      if (!rep || !/Ember Hollow b/.test(rep.title) || !rep.home) throw 'reports do not use the current name';
      G.prog.cityNamed = 0; G.b.keep = 3; window.__noNationPrompt = false; closeModal(); openRename(true);
      if (!$('#cnInput') || !$('[data-cn=keep]')) throw 'no naming prompt'; $('#cnInput').value = 'Stormhaven'; $('[data-cn=save]').click();
      if (CN() !== 'Stormhaven' || !G.prog.cityNamed) throw 'naming prompt did not name the city';
      if (!$('[data-cn=open]')) { renderPanel(true); }
    } finally { k.name = n0; G.prog.cityNamed = cn0; G.b.keep = kp; window.__noNationPrompt = nf; closeModal(); renderPanel(true); }
  });
  test('World', 'Settlements: a named kind of place, a window that explains it, and develop / fortify projects that take time', () => {
    const W = G.world, p = W.provs.find(q => !q.seat && q.owner !== 'you' && !q.siege) || W.provs.find(q => !q.seat), o = { owner: p.owner, dev: p.dev, fort: p.fort, siege: p.siege }, pj = JSON.stringify(W.proj || {}), r0 = { ...G.res }, t0 = G.t;
    try {
      p.owner = 'you'; p.dev = 1; p.fort = 0; p.siege = null; for (const r of RES) G.res[r] = 1e9;
      if (!settleName(p) || settleName(p) === settleName({ ...p, dev: 3 })) throw 'settlement kinds do not change with development';
      openSettle(p.id); const t = $('#modalCard').innerText;
      if (!t.includes(settleName(p)) || !/production/.test(t) || !/Garrison/.test(t) || !/siege lasts/i.test(t)) throw 'the window does not explain the place';
      if (startProject(p, 'dev') !== null) throw 'could not start developing';
      if (p.dev !== 1) throw 'development was instant';
      if (startProject(p, 'fort') === null) throw 'two projects at once';
      G.t = W.proj[p.id].end + 1; settleTick(); if (p.dev !== 2 || W.proj[p.id]) throw 'development never finished';
      const before = settleFx(p).prod.food, before2 = settleFx(p).cap;
      if (!(settleFx(p, 3).prod.food > before) || !(settleFx(p, 3).cap > before2)) throw 'developing does not raise output and garrison';
      if (startProject(p, 'fort') !== null) throw 'could not fortify'; const g = { ...G.res }; $('#modalCard') && openSettle(p.id);
      document.querySelector(`[data-st=cancel][data-id="${p.id}"]`).click(); if (W.proj[p.id] || p.fort !== 0) throw 'cancel did not stop the works';
      p.siege = { by: 'x' }; if (startProject(p, 'dev') === null) throw 'built during a siege'; p.siege = null;
      if (!(settleFx(p, 2, 1).def > settleFx(p, 2, 0).def) || !(settleFx(p, 2, 1).siege > settleFx(p, 2, 0).siege)) throw 'walls do nothing';
    } finally { Object.assign(p, o); W.proj = JSON.parse(pj); G.res = r0; G.t = t0; closeModal(); }
  });
  test('Realm', 'Marauder bands: identity, weakness and reward; a chest every win in one Spoils summary; more XP by hand than on Autopilot', () => {
    const keep = G.camps.slice(), r0 = { ...G.res }, es = G.prog.esig, cs = JSON.stringify(G.prog.csig), mt = JSON.stringify(G.prog.met), sp = JSON.stringify(G.spd || {});
    try {
      const c = spawnCamp(14); if (!c.band || !BANDS[c.band]) throw 'a new camp has no band';
      for (const k of Object.keys(BANDS)) { const t = bandTroops(20, k), pw = troopPower(t), base = troopPower(campTroops(20)); if (Math.abs(pw / base - 1) > .15) throw `${k} camps are not the same strength as others (${(pw / base).toFixed(2)})`;
        const B = BANDS[k], top = Object.entries(B.mix).sort((a, b) => b[1] - a[1])[0][0], lines = {}; for (const [u, n] of Object.entries(t)) if (n) lines[TROOPS[u].line] = (lines[TROOPS[u].line] || 0) + n; if (!(lines[top] >= Math.max(...Object.values(lines)))) throw `${k} mix not led by ${top}`; }
      const seen = new Set(); for (let i = 0; i < 300; i++) seen.add(rollBand(5)); if (seen.has('cult')) throw 'Ashen Cult below Lv 12'; if (seen.size < 5) throw 'bands missing';
      for (let i = 0; i < 100; i++) if (!['wolves', 'goblins'].includes(rollBand(3, true))) throw 'a fledgling camp of a hard band';
      // the card
      UI.sel = { kind: 'camp', id: c.id }; renderInspect(); const t = $('#inspect').innerText; if (!/Weak to/.test(t) || !/Known for/.test(t) || !/Chest per win/.test(t)) throw 'camp card does not explain the band';
      // chest odds sum to 1, rare ones are rare, higher levels richer
      const o = chestOdds(10, {}), o2 = chestOdds(60, {}); if (Math.abs(o.wood + o.iron + o.gold + o.ember - 1) > 1e-9) throw 'chest odds do not add up';
      if (!(o.wood > o.iron && o.iron > o.gold && o.gold > o.ember)) throw 'rarer chests are not rarer'; if (!(o2.gold > o.gold)) throw 'higher camps no better';
      const n = { wood: 0, iron: 0, gold: 0, ember: 0 }; for (let i = 0; i < 4000; i++) n[rollChest(10, c)]++; if (n.ember > 80 || n.wood < 2000) throw 'chest roll off: ' + JSON.stringify(n);
      for (const k of ['wood', 'iron', 'gold', 'ember']) if (!openChest(k, 10).length) throw `empty ${k} chest`;
      // one summary: the separate drop toasts are gathered
      spoilsBegin(); notify('Spoils of war: Test Blade (Rare). Equip it in a commander\'s Studio.', 'good'); giveSpd('any', 300, 1, 'a marauder camp');
      const loot = { food: 100, wood: 100, stone: 100, gold: 100 }, m = { auto: false }, s = campSpoils(m, c, loot);
      if (!s.chests.length || !s.drops.some(d => /speedup/.test(d))) throw 'drops not gathered into the Spoils summary';
      if (!/CHESTS AND FINDS/.test(spoilsHTML(s))) throw 'no spoils section for the report';
      // XP
      if (!(campXPMult({ auto: false }, { band: 'wolves' }) / campXPMult({ auto: true }, { band: 'wolves' }) > 1.2)) throw 'hand vs Autopilot XP gap wrong';
      if (Math.abs(campXPMult({ auto: true }, {}) - .92) > 1e-9 || Math.abs(campXPMult({}, {}) - 1.15) > 1e-9) throw 'XP multipliers not 0.92 / 1.15';
    } finally { G.camps = keep; G.res = r0; G.prog.esig = es; G.prog.csig = JSON.parse(cs); G.prog.met = JSON.parse(mt); G.spd = JSON.parse(sp); UI.sel = null; renderInspect(); }
  });
  test('Heroes', 'Talent points: every commander reaches the end of their own road at their top level (plus a first Act of a second road from Rare up); excess is trimmed', () => {
    for (let r = 0; r < RARITY_MAX.length; r++) {
      if (talentPointsAt(r, RARITY_MAX[r], 0) !== talentTotal(r) || talentTotal(r) < roadCost(r)) throw `rarity ${r} gets ${talentPointsAt(r, RARITY_MAX[r], 0)} at its top level, needs ${roadCost(r)}`;
      let prev = 0; for (let L = 1; L <= RARITY_MAX[r]; L++) { const v = talentPointsAt(r, L, 0); if (v < prev) throw 'points fell with level'; prev = v; }
    }
    for (const d of COMMANDERS.filter(x => !x.custom)) { const T = treeOf(d.id, d.trees[0]), tal = {}, pts = talentPointsAt(d.rarity, RARITY_MAX[d.rarity], 0); for (const n of T) if (!n.mastery && (!n.fork || n.id.endsWith('a'))) for (let i = 0; i < n.max; i++) { const e = talentAddT(tal, d.id, d.trees[0], n.id, pts); if (e) throw `${d.id} could not reach ${n.name}: ${e}`; } if (!(tal[d.trees[0]] || {})[d.trees[0] + '99']) throw d.id + ' never reached the Summit'; }
    const c = G.cmds[0], o = { level: c.level, tal: JSON.parse(JSON.stringify(c.tal || {})), asc: c.asc };
    try {
      c.level = 1; c.asc = 0; c.tal = {}; const tree = cmdDef(c.id).trees[0];
      for (const n of treeOf(c.id, tree)) if (!n.mastery && (!n.fork || n.id.endsWith('a'))) c.tal[tree] = { ...(c.tal[tree] || {}), [n.id]: n.max };
      if (talentSpent(c) !== roadCost(cmdDef(c.id).rarity)) throw 'test road not full';
      trimTalents(); if (talentSpent(c) !== talentPoints(c)) throw 'excess not trimmed';
      if (validateBuild(c.id, c.tal, talentPoints(c))) throw 'trimmed road is not a valid build';
    } finally { Object.assign(c, o); }
  });
  test('Realm', 'Camp label uses the march you can send: a camp beyond your best march is never "easy"', () => {
    const keep = G.camps.slice(), tr = { ...G.troops };
    try {
      const c = spawnCamp(20); c.band = null; const cap = (() => { const l = G.cmds.filter(x => !x.busy).map(x => leadCap(x.id)).sort((a, b) => b - a); return l.length ? l[0] + (l[1] ? Math.round(l[1] * .5) : 0) : NO_LEAD; })();
      for (const t of TT) G.troops[t] = 0; G.troops[TT[0]] = 1e7;   // a huge army at home
      c.troops = { [TT[0]]: Math.round(cap * 1.5) };              // a camp bigger than one march can carry
      _bmp = { t: -1, v: 0 };
      if (campThreat(c)[1] === 'easy') throw 'labelled easy though one march cannot carry enough';
      c.troops = { [TT[0]]: Math.round(cap * .3) }; _bmp = { t: -1, v: 0 };
      if (campThreat(c)[1] !== 'easy') throw 'a small camp is not easy';
    } finally { G.camps = keep; G.troops = tr; _bmp = { t: -1, v: 0 }; }
  });
  test('City', 'Keep prerequisites: entering a new Age also needs an army, research and camps beaten', () => {
    const b0 = { ...G.b }, tr = { ...G.troops }, st = G.prog.stats.campWins, tech = { ...G.tech }, at = JSON.stringify(G.atlas || {});
    try {
      G.b.keep = 10; for (const [id, lv] of ageGateFor(10)) G.b[id] = Math.max(G.b[id], lv); for (const id of ['wall', 'barracks']) G.b[id] = Math.max(G.b[id], 10);
      for (const t of TT) G.troops[t] = 0; G.prog.stats.campWins = 0; G.tech = {}; if (G.atlas) G.atlas.done = {};
      const D = AGE_DEEDS.settlement; if (!keepBlocker() || !/troops/.test(keepBlocker())) throw 'an empty army did not block the Keep';
      G.troops[TT[0]] = D.troops; if (!/research/.test(keepBlocker() || '')) throw 'missing research did not block';
      G.tech[Object.keys(TECH)[0]] = D.research; if (!/camps/.test(keepBlocker() || '')) throw 'missing camp wins did not block';
      G.prog.stats.campWins = D.camps; if (keepBlocker()) throw 'still blocked with every deed done: ' + keepBlocker();
      G.b.keep = 12; if (deedsFor(12).length) throw 'deeds asked for inside an Age';
      G.b.keep = 10; renderPanel(true); UI.tab = 'city'; UI.citysub = 'home'; renderPanel(true); if (!/Camps beaten/.test($('#panel').innerText)) throw 'deeds not shown on the City overview';
    } finally { Object.assign(G.b, b0); G.troops = tr; G.prog.stats.campWins = st; G.tech = tech; G.atlas = JSON.parse(at); renderPanel(true); }
  });
  test('Realm', 'Scouting: scouts ride out and back with a report on a rival city', () => {
    const S0 = JSON.stringify(G.scout || null), r0 = { ...G.res }, w0 = G.b.watchtower, t0 = G.t, k = G.kingdoms.find(k => k.kind === 'city' && k.id !== 'you' && !k.fallen);
    try {
      G.scout = null; G.b.watchtower = 0; if (!/Spire/.test(sendScout(k.id) || '')) throw 'scouted without a Spire';
      G.b.watchtower = 1; G.res.gold = 1e6; const g = G.res.gold; if (sendScout(k.id)) throw 'could not scout'; if (!(G.res.gold < g)) throw 'scouting was free';
      if (!sendScout(k.id)) throw 'scouted the same city twice at once';
      const s = scouting(k.id); G.t = s.back + 1; scoutTick(); const r = G.scout.rep[k.id]; if (!r) throw 'no report came back';
      if (r.troops !== Object.values(k.troops).reduce((a, b) => a + b, 0) && r.t <= s.look) throw 'report troop count wrong';
      UI.sel = { kind: 'city', id: k.id }; renderInspect(); if (!/Scout report/.test($('#inspect').innerText) || !/Thinnest line|No troops/.test($('#inspect').innerText)) throw 'report not on the city card';
    } finally { G.scout = JSON.parse(S0); G.res = r0; G.b.watchtower = w0; G.t = t0; UI.sel = null; renderInspect(); }
  });
  test('City', 'Build dock inside the city: cards for every open building, filters, and one-tap upgrades', () => {
    if (!document.getElementById('cbBtn') || !document.getElementById('cbDock')) throw 'no Build button in the city bar';
    CityBuild.filter = 'all'; CityBuild.open(); const n = document.querySelectorAll('#cbDock .cbk').length; CityBuild.close();
    if (n < 5) throw 'only ' + n + ' cards';
    CityBuild.filter = 'ready'; CityBuild.open(); const ok = [...document.querySelectorAll('#cbDock .cbk')].every(c => c.classList.contains('ok')); CityBuild.close(); if (!ok) throw 'Ready now lists something you cannot start';
  });
  test('Docs', 'The public docs (docs/data.json) match the game\'s formulas: regenerate with DocsData if this fails', async () => {
    const r = await fetch('docs/data.json?x=' + Date.now()); if (!r.ok) throw 'docs/data.json missing';
    const saved = await r.text(), now = DocsData.json(); if (saved !== now) { const a = JSON.parse(saved), b = JSON.parse(now); const diff = Object.keys(b).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])); throw 'docs out of date: ' + diff.join(', '); }
  });
  test('Heroes', 'Crafting: band materials, odds that rise with what you put in, set steering, a crafted piece you can equip', () => {
    const M0 = JSON.stringify(G.mats || null), r0 = { ...G.res }, g0 = JSON.stringify(gearState()), st = G.prog.stats.crafted, cw = G.prog.stats.campWins, sp0 = JSON.stringify(G.spd || null), es0 = G.prog.esig;
    try {
      G.mats = null; matState(); G.res.gold = 1e7;
      if (!craft('armor', {}).err) throw 'crafted from nothing';
      const o1 = craftOdds({ pelt: 1 }), o10 = craftOdds({ glass: 10 }); if (Math.abs(o1.reduce((a, b) => a + b, 0) - 1) > 1e-9) throw 'odds do not add up';
      if (!(o10[4] + o10[3] > o1[4] + o1[3])) throw 'more and better materials do not raise the odds';
      if (craftSet({ iron: 2, pelt: 2 })) throw 'set steering below 3 of a kind'; if (!craftSet({ iron: 5, pelt: 1 }) || craftSet({ iron: 5, pelt: 1 }).set !== 'warden') throw 'Orc Iron does not steer to Ashen Warden';
      if (!craft('armor', { iron: 1 }).err) throw 'crafted without the materials';
      giveMat('iron', 6); giveMat('glass', 4); const n0 = gearState().items.length, g = G.res.gold;
      const r = craft('armor', { iron: 6, glass: 4 }); if (r.err) throw r.err;
      if (gearState().items.length !== n0 + 1 || r.it.slot !== 'armor' || !r.it.crafted) throw 'no crafted armor';
      if (G.mats.iron !== 0 || G.mats.glass !== 0 || !(G.res.gold < g)) throw 'materials or gold not spent';
      const c = G.cmds.find(c => !c.busy); if (c && equip(c.id, r.it.id)) throw 'cannot equip the crafted piece';
      if (c) unequip(c.id, 'armor');
      // where materials come from
      const before = G.mats.pelt; emit('campWin', { lvl: 20, camp: { band: 'wolves' } }); if (!(G.mats.pelt > before)) throw 'a wolf camp left no pelts';
      const items = openChest('ember', 10).join(' '); if (!/Ashen Glass/.test(items)) throw 'ember chest has no Ashen Glass';
      openBench('armor'); if (!/Crafting/.test($('#craftBench').innerText) || document.querySelectorAll('#craftBench .cb2-mat').length !== 6) throw 'bench does not show';
      closeBench();
    } finally { G.mats = JSON.parse(M0); G.res = r0; G.gear = JSON.parse(g0); G.prog.stats.crafted = st; G.prog.stats.campWins = cw; G.spd = JSON.parse(sp0); G.prog.esig = es0; closeBench(); }
  });
  test('Defense', 'One attack at a time: while an army is on its way no other realm launches, and the 3-day shield starts when the battle is over', () => {
    const snap = JSON.stringify({ i: G.intents, s: G.youShield || 0 }), keep = G.marches.slice(), ks = G.kingdoms.filter(x => x.id !== 'you'), tr = ks.map(k => ({ ...k.troops }));
    try {
      const [a, b] = ks; G.youShield = 0; G.marches = G.marches.filter(m => !(m.owner !== 'you' && m.tId === 'you')); a.troops.spear = (a.troops.spear || 0) + 5000;
      launchAI(a, { tKind: 'city', tId: 'you', force: true });
      if (youShielded()) throw 'the shield went up while their army was still marching';
      if (!youUnderAttack()) throw 'no attack in flight';
      if (b) { G.intents[b.id] = { tKind: 'city', tId: 'you', at: G.t, force: false }; const n = G.marches.length; launchAI(b, G.intents[b.id]); if (G.marches.length !== n) throw 'a second realm launched while an attack was on its way'; }
      for (let i = 0; i < 30; i++) for (const k of ks) { planAI(k); const it = G.intents[k.id]; if (it && it.tId === 'you' && !it.force) throw k.name + ' planned an attack while one was on its way'; }
      raiseShield();
      if (!youShielded() || Math.abs(G.youShield - G.t - 3 * 86400) > 1) throw 'no 3-day shield after the battle';
      if (youUnderAttack()) throw 'armies still marching on you under the shield';
      for (let i = 0; i < 30; i++) for (const k of ks) { planAI(k); const it = G.intents[k.id]; if (it && it.tId === 'you' && !it.force) throw k.name + ' planned an attack while shielded'; }
      G.t += 3 * 86400 + 1; const ok = !youShielded(); G.t -= 3 * 86400 + 1; if (!ok) throw 'shield never ends';
    } finally { G.marches = keep; const o = JSON.parse(snap); G.intents = o.i; G.youShield = o.s; ks.forEach((k, i) => k.troops = tr[i]); }
  });
  test('Nations', 'Every nation has a signature unit that replaces a tier-1 troop and grows with the Barracks', () => {
    const n0 = G.nation, b0 = G.b.barracks;
    try {
      for (const id in NATIONS) { const U = NATION_UNIT[id]; if (!U || !NU_BASE[U.key] || TROOPS[U.key].tier !== 1) throw 'no tier-1 unit for ' + id; }
      if (new Set(Object.values(NATION_UNIT).map(u => u.name)).size !== Object.keys(NATIONS).length) throw 'unit names repeat';
      G.nation = 'rome'; G.b.barracks = 1; applyNationUnit();
      if (TROOPS.spear.name !== 'Legionaries' || plainName('spear') !== NU_BASE.spear.name) throw 'Lancers were not replaced';
      const m1 = nationUnitMult(1), m100 = nationUnitMult(100); if (!(m1 > 1 && m1 < 1.3) || !(m100 > 4.5 && m100 < 5.5)) throw `scaling ${m1} → ${m100}`;
      const c1 = TROOPS.spear.cost.food; G.b.barracks = 100; applyNationUnit(); if (!(TROOPS.spear.cost.food > c1)) throw 'cost does not rise';
      const me = makeSide('you', { spear: 1000 }, null), foe = makeSide('camp', { spear: 1000 }, null);
      if (!(me.unit && me.unit.spear > 4.5) || foe.unit) throw 'the multiplier is not only on your side';
      const k1 = kills({ spear: 1000 }, { spear: 1000 }, me, foe).spear, k0 = kills({ spear: 1000 }, { spear: 1000 }, foe, foe).spear;
      if (!(k1 > k0 * 3)) throw 'Legionaries at Barracks 100 hit no harder';
      const tk = kills({ spear: 1000 }, { spear: 1000 }, foe, me).spear; if (!(tk < k0 / 3)) throw 'Legionaries at Barracks 100 are no tougher';
      G.nation = null; applyNationUnit(); if (TROOPS.spear.name !== NU_BASE.spear.name || TROOPS.spear.nat) throw 'swap not undone';
    } finally { G.nation = n0; G.b.barracks = b0; applyNationUnit(); }
  });
  test('Abilities', 'Every commander has a signature that leads their abilities, grows with stars and comes to battle', () => {
    const c = G.cmds[0], d = cmdDef(c.id), kit = sigKit(c.id);
    if (kit) {
      if (abilitiesFor(c.id).some(x => x.sig && x.fx !== 'harvest')) throw 'a kit commander also carries an old signature';
      const c2 = G.cmds.find(x => x.id !== c.id); const r = battle(makeSide('you', { spear: 2000, archer: 2000 }, c.id, c2 && c2.id), makeSide('camp', { spear: 2600, archer: 2600 }, null));
      if (!r.sig || !r.sig.some(s => s.id === c.id)) throw 'the signature does not come to battle';
      const p1 = sigDescribe(c.id, 1, 1), p6 = sigDescribe(c.id, 6, 1.5); if (p1.tiers.filter(t => t.open).length >= p6.tiers.filter(t => t.open).length && p6.tiers.length > 1) throw 'stars open nothing';
      openStudio(c.id); const sh = document.body.innerHTML; closeStudio(); if (!sh.includes('kitcard') || !sh.includes(kit.name)) throw 'the Studio does not show the signature';
    } else {
      const sig = abilitiesFor(c.id)[0]; if (!sig.sig) throw 'signature does not lead the list';
      const s0 = c.stars; c.stars = 1; const p1 = abilityPower(c.id, sig); c.stars = 5; const p5 = abilityPower(c.id, sig); c.stars = s0; if (!(p5 > p1)) throw 'stars do not raise it';
    }
    if (COMMANDERS.some(d => d.rarity === 4 && !abilitiesFor(d.id).some(x => x.ult)) && G.cmds.some(x => cmdDef(x.id).rarity === 4)) throw 'a legendary lost its ultimate';
  });
  // ---------- signature kits ----------
  const sgWith = (list, fn) => { const had = new Set(G.cmds.map(c => c.id)), saved = G.cmds.map(c => ({ ...c })); try { for (const [id, st] of list) { let c = G.cmds.find(c => c.id === id); if (!c) { c = { id, level: 30, xp: 0, busy: false, stars: st, tal: {}, builds: [], asc: 0, talV: 5 }; G.cmds.push(c); } c.stars = st; } return fn(); } finally { G.cmds = G.cmds.filter(c => had.has(c.id)); for (const c of G.cmds) Object.assign(c, saved.find(s => s.id === c.id)); } };
  const sgProbe = (kit, fn, host = 'eadric', mate = 'wynn') => { const k0 = SIG_KITS[host], m0 = SIG_KITS[mate]; SIG_KITS[host] = kit; delete SIG_KITS[mate]; try { return sgWith([[host, 6], [mate, 3]], fn); } finally { SIG_KITS[host] = k0; if (m0) SIG_KITS[mate] = m0; } };
  const sgFight = (o = {}) => { const A = makeSide('you', o.mine || { spear: 3000, archer: 3000, rider: 2000 }, 'eadric', 'wynn'); A.seed = o.seed || 5; const D = makeSide('camp', o.foe || { spear: 3600, archer: 3600, rider: 2400 }, null); D.abil = o.abil || campAbilities(20); return battle(A, D); };
  test('Signatures', 'Every commander has a signature kit: a name, a tag, what it does and a 1★ core; names are unique', () => {
    const names = new Map(), missing = [];
    for (const d of COMMANDERS) { const k = sigKit(d.id); if (!k) { missing.push(d.id); continue; } if (!k.name || !k.tag || !k.short || !k.tiers || !k.tiers[1]) throw 'incomplete kit ' + d.id; if (names.has(k.name)) throw `${d.id} and ${names.get(k.name)} share ${k.name}`; names.set(k.name, d.id); }
    if (missing.length) throw `${missing.length} without a kit: ${missing.slice(0, 6).join(', ')}`;
    return names.size + ' signatures';
  });
  test('Signatures', 'Every kit acts in battle, throws nothing and prints no broken text', () => {
    const warns = [], cw = console.warn; console.warn = (...a) => warns.push(a.join(' ').slice(0, 160)); const idle = [], bad = [];
    try {
      for (const d of COMMANDERS) { const k = sigKit(d.id); if (!k) continue; let fired = 0;
        for (const D of [sigDescribe(d.id, 6, 1.2)]) if (/undefined|NaN|\[object/.test(D.short + D.tiers.map(t => t.text).join(''))) bad.push(d.id);
        sgWith([[d.id, 6], ['wynn', 3], ['batu', 3]], () => { const mate = d.id === 'wynn' ? 'batu' : 'wynn';
          for (let i = 0; i < 6 && !fired; i++) { const A = makeSide('you', [{ spear: 3000, archer: 3000, rider: 2000, siege: 400 }, { rider: 6000, spear: 2000 }][i % 2], i % 3 === 2 ? mate : d.id, i % 3 === 2 ? d.id : mate); A.seed = 31 + i; const Dd = makeSide('camp', SIM_FOE(i), null); Dd.abil = i % 2 ? warlordAbilities('Warlord', 12) : campAbilities(20); if (i === 4) Dd.isCity = true; const r = battle(A, Dd); const s = (r.sig || []).find(x => x.id === d.id); fired += s ? s.fired : 0; for (const e of r.log) if (e.sigId === d.id && /undefined|NaN|\[object/.test(e.name + e.text)) bad.push(d.id); } });
        if (!fired) idle.push(d.id); }
    } finally { console.warn = cw; }
    if (warns.length) throw 'errors: ' + warns.slice(0, 2).join(' | ');
    if (bad.length) throw 'broken text: ' + [...new Set(bad)].slice(0, 5).join(', ');
    if (idle.length > COMMANDERS.length * .03) throw `${idle.length} kits never acted: ${idle.slice(0, 8).join(', ')}`;
    return `${idle.length} idle in the sample${idle.length ? ': ' + idle.slice(0, 5).join(', ') : ''}`;
  });
  window.SIM_FOE = i => [{ spear: 3600, archer: 3600, rider: 3000, siege: 600 }, { spear: 7000, rider: 3500 }, { archer: 6000, spear: 3000 }, { spear: 2000, archer: 2000, rider: 1500 }, { spear: 4000, archer: 4000, rider: 3000, siege: 800 }, { spear: 5000, archer: 5000, rider: 4000 }][i % 6];
  test('Signatures', 'A seeded battle plays out the same every time', () => {
    const a = sgWith([['anastasia', 6], ['eadric', 6]], () => { const f = () => { const A = makeSide('you', { spear: 3000, archer: 3000, rider: 2000 }, 'anastasia', 'eadric'); A.seed = 99; const D = makeSide('camp', { spear: 4000, archer: 4000, rider: 3000 }, null); D.abil = campAbilities(20); const r = battle(A, D); return JSON.stringify([r.a1, r.d1, r.rounds, r.log.length]); }; return [f(), f()]; });
    if (a[0] !== a[1]) throw 'two runs differ';
  });
  test('Signatures', 'Temporary troops and turncoats never count as survivors; raising and turning are capped', () => {
    const kit = { name: 'Probe', icon: '?', tag: 't', short: 's', tiers: { 1: 'x' }, open(K) { K.summon(.6, 99, 'Probe levy', { raw: true }); K.turn(.3, 99, 'Probe turn', { raw: true }); }, round(K) { if (K.r === 3) { K.raise(5); K.raise(5); } } };
    const r = sgProbe(kit, () => sgFight({ mine: { spear: 3000, archer: 3000 }, foe: { spear: 3000, archer: 3000 } }));
    const mine = sum(r.a1), start = sum(r.a0); if (mine > start * 1.5 + 1) throw `raising ran away: ${mine} of ${start}`;
    const s = r.sig.find(x => x.id === 'eadric'); if (!(s.stats.summoned > 0 && s.stats.turned > 0)) throw 'probe did not act';
    if (s.stats.turned > start * .26) throw 'turning above its cap'; if (s.stats.raised > start * .51) throw 'raising above its cap';
    for (const t of TT) if ((r.a1[t] || 0) > (r.a0[t] || 0) + (s.stats.raised || 0) + 1) throw 'summoned troops left as survivors';
  });
  test('Signatures', 'Smothered and captive enemy moves do not fire; the boon thief takes the best enemy boon', () => {
    const kit = { name: 'Probe', icon: '?', tag: 't', short: 's', tiers: { 1: 'x' }, open(K) { K.silence(1); K.capture('Probe hold', 99); }, round(K) { if (K.r === 2) K.m.stole = K.steal(); } };
    const abil = [{ name: 'Probe Opener', fx: 'burst', p: .5, trig: { at: 0 }, by: 'Foe', pw: 1 }, { name: 'Probe Big', fx: 'rally', p: .9, dur: 3, trig: { at: 1 }, by: 'Foe', pw: 1 }, { name: 'Probe Small', fx: 'rally', p: .2, dur: 4, trig: { at: 1 }, by: 'Foe', pw: 1 }];
    const r = sgProbe(kit, () => sgFight({ abil }));
    const fired = n => r.log.some(e => e.name === n);
    if (fired('Probe Opener') || !fired('Probe Opener · smothered')) throw 'the smother missed'; if (fired('Probe Big')) throw 'the captive fired'; if (!fired('Probe Small')) throw 'the free move did not fire';
    if (!r.sig.find(x => x.id === 'eadric').stats.stolen) throw 'no boon stolen';
  });
  test('Signatures', 'Loops are capped: a kit that copies every move, re-fires openers and raises on every event stays bounded', () => {
    const kit = { name: 'Probe', icon: '?', tag: 't', short: 's', tiers: { 1: 'x' }, open(K) { K.strike(.1); }, move(K, e) { K.act('Echo', K2 => { K2.refireOpeners(); K2.copy(K2.B.lastAct); }); }, strike(K) { K.act('Echo2', K2 => K2.raise(.01)); } };
    const t0 = performance.now(), r = sgProbe(kit, () => sgFight()); const ms = performance.now() - t0;
    if (ms > 400) throw `slow: ${Math.round(ms)} ms`; if (r.log.length > 1500) throw 'log ran away: ' + r.log.length;
    if (!(r.rounds > 0)) throw 'no battle';
  });
  test('Signatures', 'Untouchable twice at most; a rout can be refused; a kit can end the battle in its favour', () => {
    const kit = { name: 'Probe', icon: '?', tag: 't', short: 's', tiers: { 1: 'x' }, round(K) { K.m.u = (K.m.u || 0) + (K.untouchable() ? 1 : 0); if (K.r === 0) K.noRout(1); if (K.r === 6) K.win(); } };
    const r = sgProbe(kit, () => sgFight({ mine: { spear: 1500 }, foe: { spear: 6000, archer: 6000 } }));
    const loss = r.tl.slice(1).map((p, i) => r.tl[i][0] - p[0]); if (loss.filter(x => x <= 0).length > 3) throw 'untouchable more than twice';
    if (r.rounds > 7) throw 'win() did not end it';
  });
  test('Signatures', 'Born in the Purple: crowned below half strength, the opening moves fire again and the report shows the crown', () => {
    if (!sigKit('anastasia')) return 'no kit yet';
    let crowned = 0, again = 0;
    sgWith([['anastasia', 3], ['eadric', 3]], () => { for (let i = 0; i < 12; i++) { const A = makeSide('you', { spear: 3000, archer: 3000, rider: 2000 }, 'anastasia', 'eadric'); A.seed = 70 + i; const D = makeSide('camp', { spear: 5000, archer: 5000, rider: 3000 }, null); D.abil = campAbilities(20); const r = battle(A, D); const s = r.sig.find(x => x.id === 'anastasia'); if (s.form) crowned++; if (r.log.some(e => / · (echo|again)$/.test(e.name))) again++;
      if (s.form && i === 0) { G.reports.unshift({ id: -501, t: G.t, at: Date.now(), win: r.win, youAtk: true, title: 'QA', att: { name: 'You', color: '#fff', cmd: 'anastasia', t0: r.a0, t1: r.a1 }, def: { name: 'Foe', color: '#f00', t0: r.d0, t1: r.d1 }, loot: {}, tl: r.tl, rounds: r.rounds, rv: 2, log: r.log, sig: r.sig }); try { openReport(-501); const h = $('#modalCard').innerHTML; closeModal(); if (!h.includes('sigrep') || !h.includes('kitcrown')) throw 'report misses the coronation'; } finally { G.reports = G.reports.filter(x => x.id !== -501); } } } });
    if (!crowned) throw 'never crowned in losing fights'; if (!again) throw 'no opening move fired again';
    return `crowned in ${crowned}/12`;
  });
  test('Abilities', 'Road points make abilities stronger', () => { const c = G.cmds[0], d = cmdDef(c.id), ab = abilitiesOf(d)[0]; c.tal = {}; const p0 = abilityPower(c.id, ab); c.level = 30; const N = CMD_TREES[ab.road]; for (let i = 0; i < 3; i++) talentAdd(c.id, ab.road, N[0].id); if (!(abilityPower(c.id, ab) > p0)) throw 'no growth'; c.tal = {}; });
  test('Abilities', 'An idle commander leads the city defense', () => { for (const c of G.cmds) c.busy = false; if (!wardCommander()) throw 'none'; });
  test('Audio', 'Forty named tracks across eight moods, with skip', () => { const t = Sound.tracks(); if (t.length < 36) throw 'only ' + t.length; if (new Set(t.map(x => x.name)).size !== t.length) throw 'duplicate names'; if (new Set(t.map(x => x.mood)).size < 8) throw 'moods'; if (typeof Sound.skip !== 'function') throw 'skip'; });
  test('Battle', 'Morale, routs and terrain', () => { let rout = 0; for (let i = 0; i < 30; i++) { const r = battle(makeSide('camp', { spear: 1000, archer: 1000 }, null), makeSide('camp', { spear: 1000, archer: 1000 }, null)); if (!r.mtl || r.mtl.length < 2) throw 'no morale timeline'; if (r.routed) rout++; } if (!rout) throw 'even fights never rout'; if (!TERRAIN_NAME[terrainAt(G.cities ? 100 : 100, 100)]) throw 'terrain'; });
  test('Battle', 'Keystones change battles', () => { const c = G.cmds.find(x => cmdDef(x.id).trees[0] === 'cavalry') || G.cmds[0], road = cmdDef(c.id).trees[0], keep = c.tal; c.tal = greedyBuild(c.id, 99); const ks = CMD_TREES[road].find(n => n.cls === 'keystone'); if (!(c.tal[road] || {})[ks.id]) { c.tal = keep; throw 'greedy build missed the keystone'; } const S = marchSide('you', { spear: 500 }, c.id, null, 'camp'); c.tal = keep; if (!S[ks.ks]) throw 'keystone not on side'; });
  test('Battle', 'Pairs get a doctrine', () => { const [a, b] = G.cmds; const D = doctrineOf(a.id, b.id); if (!D || !D.name) throw 'none'; const S = makeSide('you', { spear: 100 }, a.id, b.id); if (!S.doctrine) throw 'not on side'; if (!DOCTRINES.find(x => x.name === 'Hammer and Anvil')) throw 'missing Hammer and Anvil'; });
  test('Talents', 'Evolutions transform abilities', () => { const c = G.cmds.find(x => abilitiesOf(cmdDef(x.id)).some(a => a.fx !== 'passive')), d = cmdDef(c.id), ab = abilitiesOf(d).find(a => a.fx !== 'passive'), keep = c.tal; c.tal = { [ab.road]: Object.fromEntries(CMD_TREES[ab.road].filter(n => n.step <= 7 && (!n.fork || n.id.endsWith('a'))).map(n => [n.id, 1])) }; const evo = abilitiesFor(c.id).find(a => a.evo); c.tal = keep; if (!evo || evo.name === ab.name) throw 'not evolved'; });
  test('Talents', 'Build strings round-trip and validate', () => { const c = G.cmds[0], tal = greedyBuild(c.id, 20), s = exportBuild(c.id, tal), r = importBuild(s); if (r.err || JSON.stringify(r.tal) !== JSON.stringify(Object.fromEntries(Object.entries(tal).filter(([, v]) => Object.keys(v).length)))) throw 'round trip'; if (!validateBuild(c.id, { [cmdDef(c.id).trees[0]]: { [CMD_TREES[cmdDef(c.id).trees[0]][5].id]: 1 } }, 99)) throw 'accepted a skipped step'; if (!importBuild('nonsense').err) throw 'accepted junk'; });
  test('Talents', 'Mastery has diminishing returns', () => { if (!(masteryValue(1, 50) < 50 * .8 && masteryValue(1, 2) > 1.9)) throw 'curve'; });
  test('Commanders', 'Lower rarities start with more points and learn faster', () => { if (!(RARITY_EDGE[0].start > RARITY_EDGE[4].start && RARITY_EDGE[0].xp > RARITY_EDGE[4].xp)) throw 'no edge'; });
  test('Commanders', 'Service records and titles', () => { const c = G.cmds[0], keep = c.rec; c.rec = null; const r = battle(marchSide('you', { spear: 3000 }, c.id, null, 'camp'), makeSide('camp', campTroops(1), null)); for (let i = 0; i < 25; i++) recordBattle(c.id, null, r, { side: 'A', kind: 'camp' }); const rec = c.rec; c.rec = keep; if (rec.battles !== 25 || rec.wins !== 25 || !rec.titles.includes('bane')) throw JSON.stringify(rec.titles); });
  test('Commanders', 'Studio opens, plans and simulates', () => { const id = G.cmds[0].id; openStudio(id); csAct('plan'); const n = CMD_TREES[CS.tree][0]; csAct('learn', n.id); if (!CS.plan || !CS.plan.tal[CS.tree]) throw 'plan'; csAct('undo'); if ((CS.plan.tal[CS.tree] || {})[n.id]) throw 'undo'; const S = simulate(id, {}, { foe: 'camp3', size: 1000, n: 10, terrain: 'plains' }, null); closeStudio(); if (!(S.res.w >= 0 && S.n === 10)) throw 'sim'; });
  test('Commanders', 'The best pair for a camp is chosen by battle: it matches the best of every pair', () => {
    const ids = G.cmds.filter(c => !c.busy).slice(0, 8).map(c => c.id); if (ids.length < 3) return 'needs three free commanders';
    const tr = {}; for (const t of TT) tr[t] = TROOPS[t].tier === 1 ? 1500 : 0;
    const L = Math.max(3, typeof fairCampLvl === 'function' ? fairCampLvl() : 5), me = player(), camp = { kind: 'camp', id: '_qa', lvl: L, troops: campTroops(L), x: me.x, y: me.y };
    const all = []; for (const a of ids) for (const b of ids) if (a !== b) all.push({ a, b, v: pairScore(pairOdds(tr, a, b, camp, 16)) });
    all.sort((x, y) => y.v - x.v);
    const s = simBestPair(tr, camp, ids); if (!s || !s.cmd2 || s.cmd === s.cmd2) throw 'no pair chosen';
    const mine = pairScore(pairOdds(tr, s.cmd, s.cmd2, camp, 40)), top = pairScore(pairOdds(tr, all[0].a, all[0].b, camp, 40));
    if (mine < top - .2) throw `chose ${s.cmd}+${s.cmd2} (${mine.toFixed(2)}), best is ${all[0].a}+${all[0].b} (${top.toFixed(2)})`;
    const rank = all.findIndex(r => r.a === s.cmd && r.b === s.cmd2) + 1;
    return `camp Lv ${L}: ${cmdDef(s.cmd).name.split(' ')[0]} + ${cmdDef(s.cmd2).name.split(' ')[0]}, #${rank} of ${all.length} pairs`;
  });
  test('Commanders', "Gatherers have gathering signatures (no battle move), and the Bonus haul brings home more", () => {
    const gs = COMMANDERS.filter(d => !d.custom && isHarvester(d)); if (gs.length < 30) throw 'only ' + gs.length + ' gatherers';
    for (const d of gs) { const s = signatureOf(d); if (!s || s.fx !== 'harvest' || !s.extra || s.extra.fx !== 'harvest' || !(s.p > 0) || !HARVEST_BASE[s.key] || !HARVEST_BASE[s.extra.key]) throw 'no gathering signature for ' + d.id; if (!GATHER_SIG[d.id]) throw 'not authored: ' + d.id; }
    const fighter = COMMANDERS.find(d => !d.custom && !isHarvester(d)); if (signatureOf(fighter).fx === 'harvest') throw 'a fighter got a harvest';
    const g = G.cmds.find(c => isHarvester(cmdDef(c.id))); if (!g) return gs.length + ' gatherers (none recruited here)';
    if (sideAbilities(g.id, null).some(a => a.fx === 'harvest')) throw 'a harvest went to battle';
    const h = harvestKeys(g.id), k = cmdKeys(g.id); for (const key in h) if (!((k[key] || 0) >= h[key] - 1e-9)) throw 'harvest ' + key + ' missing from commander keys';
    const n = { id: 'qa_node', type: 'food', amount: 1e6, x: 0, y: 0 }; G.nodes.push(n);
    const m = { owner: 'you', tKind: 'node', tId: n.id, gAmt: 1000, loot: {}, cmd: g.id, troops: {} }, r0 = Math.random, ok = haulChance(m) > 0;
    try { Math.random = () => 0; finishGather(m); } finally { Math.random = r0; G.nodes = G.nodes.filter(x => x !== n); }
    if (ok && m.loot.food !== 1500) throw 'bonus haul gave ' + m.loot.food;
    return `${gs.length} gatherers; ${cmdDef(g.id).name.split(' ')[0]}: ${Object.entries(h).map(([a, v]) => a + ' +' + Math.round(v * 100) + '%').join(', ')}`;
  });
  test('Talents', 'Legendaries walk their own roads: own name and Summit, every stop ×1.5, a gathering Harvest Road', () => {
    const legs = COMMANDERS.filter(d => d.rarity === 4 && !d.custom); let n = 0;
    for (const d of legs) for (const road of d.trees.slice(0, RARITY[4].trees)) {
      const P = (LEG_ROADS[d.id] || {})[road]; if (!P) throw `no own road for ${d.id} ${road}`;
      const base = treeForActs(ACTS, road), mine = treeOf(d.id, road); n++;
      if (mine.length !== base.length || mine.some((x, i) => x.id !== base[i].id || x.max !== base[i].max)) throw `${d.id} ${road}: stops or costs differ`;
      const su = mine.find(x => x.summit); if (su.name !== P[1] || journeyOf(d.id, road).title !== P[0]) throw `${d.id} ${road}: own names missing`;
      for (const k in base.find(x => x.summit).fx) if (!(su.fx[k] >= base.find(x => x.summit).fx[k] * 2 - 1e-9)) throw `${d.id} summit weaker`;
      for (const k in parseFx(P[3])) if (!(k in KEY_NAME) && !(k in TKEY)) throw `${d.id} unknown key ${k}`;
      const at = mine.find(x => x.cls === 'attribute' && !x.legSwap), at0 = base.find(x => x.id === at.id), k = Object.keys(at0.fx)[0];
      if (Math.abs(at.fx[k] - at0.fx[k] * 1.5) > 1e-4) throw `${d.id} ${road} not ×1.5`;
      if (road === 'steward') { const fight = ['atk', 'opener', 'outnum', 'laststand', 'camp', 'loot', 'formation', 'counter', 'ward', 'fort', 'morale', 'def'];
        const bad = mine.filter(x => x.legSwap && Object.keys(x.fx).some(q => fight.includes(q))); if (bad.length) throw 'battle stop left on a Legendary Harvest Road: ' + bad[0].name;
        if (!mine.some(x => x.fx.haul)) throw 'no Bonus haul on ' + d.id; if (mine.some(x => Object.keys(x.fx).some(q => q.startsWith('myth_')))) throw 'battle Mythic on ' + d.id + "'s Harvest Road"; }
    }
    // the same points are worth more on a Legendary
    const L = legs[0], E = COMMANDERS.find(d => d.rarity === 3 && d.trees.includes(L.trees[0])), road = L.trees[0], tal = { [road]: Object.fromEntries(CMD_TREES[road].filter(x => x.step < 2).map(x => [x.id, x.max])) };
    const kl = talentKeysOf(tal, L.id), ke = talentKeysOf(tal, E.id), key = Object.keys(ke)[0]; if (!(kl[key] > ke[key] * 1.4)) throw 'Legendary talents not stronger';
    return `${legs.length} Legendaries, ${n} roads of their own`;
  });
  test('Gear', 'A piece another commander wears is not offered or taken: no Equip button, equip refuses', () => {
    const [a, b] = G.cmds.filter(x => !x.busy); if (!a || !b) return 'needs two free commanders';
    const ka = a.eq, kb = b.eq, gs = G.gear, cs = CS.id; G.gear = null; a.eq = {}; b.eq = {};
    try {
      const it = makeItem('weapon', 4); if (equip(a.id, it.id)) throw 'first equip failed';
      if (!equip(b.id, it.id)) throw 'equip took a piece another commander wears';
      if (it.by !== a.id || a.eq.weapon !== it.id || b.eq.weapon) throw 'the piece moved';
      CS.id = b.id; const h = itemCard(it, null); if (/data-cs="equip"/.test(h)) throw 'Equip offered on a worn piece'; if (!/Worn by/.test(h)) throw 'no Worn by line';
      CS.id = a.id; if (!/data-cs="unequip"/.test(itemCard(it, it))) throw 'wearer lost Unequip';
      unequip(a.id, 'weapon'); if (equip(b.id, it.id) || it.by !== b.id) throw 'could not equip after unequipping';
    } finally { a.eq = ka; b.eq = kb; G.gear = gs; CS.id = cs; }
  });
  test('Gear', 'Items equip, stack sets and reach the battle side', () => { const c = G.cmds.find(x => !x.busy) || G.cmds[0], keep = { eq: c.eq, busy: c.busy }, gs = G.gear; G.gear = null; c.busy = false; c.eq = {}; const a0 = makeSide('you', { spear: 100 }, c.id).def; for (const s of Object.keys(GSLOT)) { const it = makeItem(s, 4); it.set = 'warden'; it.stats = { def: .05 }; if (equip(c.id, it.id)) throw 'equip'; } const k = gearKeys(c.id); const a1 = makeSide('you', { spear: 100 }, c.id).def; c.eq = keep.eq; c.busy = keep.busy; G.gear = gs; if (!(k.morale >= .25 && k.def > .2)) throw 'sets ' + JSON.stringify(k); if (!(a1 > a0)) throw 'not on side'; });
  test('Gear', 'Forge, reforge and salvage', () => { const gs = G.gear, r0 = { ...G.res }; G.gear = null; for (const k of RES) G.res[k] = 1e7; const f = forge('weapon', 'spear'); if (f.err) throw f.err; const st = itemStats(f.it).spear_atk || Object.values(itemStats(f.it))[0]; if (reforge(f.it.id)) throw 'reforge'; if (!(Object.values(itemStats(f.it))[0] > st * 1.05)) throw 'reforge did nothing'; if (salvage(f.it.id) || gearState().items.length) throw 'salvage'; G.gear = gs; Object.assign(G.res, r0); });
  test('Training', 'Drills run, block marching and pay out', () => { const c = G.cmds.find(x => !x.busy), r0 = { ...G.res }, keep = G.cmds.map(x => x.drill); for (const k of RES) G.res[k] = 1e7; for (const x of G.cmds) if (x.drill) { x.drill = null; x.busy = false; } const xp0 = c.xp + c.level * 1e6; const err = startDrill(c.id, 'drill', 1); if (err) throw err; if (!c.busy) throw 'not busy'; G.t += GAME_HOUR + 1; trainTick(); G.t -= GAME_HOUR + 1; if (c.busy || c.drill) throw 'not finished'; if (!(c.xp + c.level * 1e6 > xp0)) throw 'no xp'; Object.assign(G.res, r0); });
  test('Talents', 'Every road but the Star Road has a Tactical stop', () => { for (const t in CMD_TREES) if (t !== 'starward' && !CMD_TREES[t].some(n => n.cls === 'tactical')) throw t; });
  test('Battle', 'Formation and counterattacks work', () => { const mk = k => { const S = makeSide('camp', { spear: 1000, archer: 1000 }, null); S[k] = .3; return S; }; let fr = 0, cr = 0; for (let i = 0; i < 20; i++) { const a = battle(mk('formation'), makeSide('camp', { spear: 1000, archer: 1000 }, null)); if (a.win) fr++; } if (fr < 13) throw 'formation weak ' + fr; const A = makeSide('camp', { spear: 1000 }, null); A.counter = .5; A.abil = []; const D = makeSide('camp', { spear: 1000 }, null); D.abil = campAbilities(5); const r = battle(A, D); if (!r.log.some(e => e.name === 'Counterattack')) throw 'no counterattack logged'; });
  test('Commanders', 'Build library, saga and balance report', () => { const id = G.cmds[0].id, P = presetBuilds(id); if (P.length < 3) throw 'presets'; for (const p of P) if (validateBuild(id, p.tal, talentTotal(cmdDef(id).rarity) + (cmdState(id).asc || 0))) throw 'invalid preset ' + p.name; const s = sagaText(id); if (!s.length || !s[0].includes(cmdDef(id).name)) throw 'saga'; });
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
  test('City', 'Plans continue while you are away', () => { give(); clearB(); const C = G.city, p0 = C.plan.slice(), f = G.b.farm, k0 = G.b.keep; try { if (G.b.keep < 4) G.b.keep = 4; /* a new city's Keep is too low for farm = Keep - 3 */ G.b.farm = Math.max(1, Math.min(G.b.farm, G.b.keep - 3)); const L = G.b.farm; C.plan = [{ id: 'farm', to: L + 2 }]; C.paused = false; G.prog.lastReal = Date.now() - 6 * 3600e3; const o = offlineCatchUp(); if (G.b.farm < L + 1) throw 'no progress offline (' + L + '→' + G.b.farm + ')'; } finally { clearB(); C.plan = p0; G.b.farm = f; G.b.keep = k0; } });
  test('City', 'Specializations and identity change the realm', () => { const C = G.city, sv = { ...G.b }, sp = { ...C.spec }; try { for (const id of ['mill', 'quarry', 'keep']) G.b[id] = Math.max(G.b[id], SPEC_LV); G.b.keep = Math.max(G.b.keep, SPEC_LV); C.spec = {}; const a = realmMod('prod_wood'); C.specAt = {}; if (chooseSpec('mill', 'sawmill')) throw 'spec refused'; if (!(realmMod('prod_wood') > a + .3)) throw 'no effect'; if (!(realmMod('prod_food') < 0 || realmMod('prod_food') < realmMod('prod_wood'))) throw 'no drawback'; C.spec = { mill: 'sawmill', quarry: 'deep', wall: 'engines', keep: 'chancery' }; G.b.wall = Math.max(G.b.wall, SPEC_LV); const idn = cityIdentity(); if (!idn || idn.id !== 'industry') throw 'no identity'; for (const t in IDENTITY) if (t !== 'balanced' && BIDS.reduce((n, id) => n + (BCAT[id].spec || []).filter(s => s.tag === t).length, 0) < 3) throw t + ' unreachable'; } finally { Object.assign(G.b, sv); C.spec = sp; } });
  test('City', 'City tab, inspector, roadmap and treasury render', () => { for (const id of BIDS) { inspectBuilding(id); const h = $('#modalCard').innerHTML; if (/undefined|NaN/.test(h.replace(/data-[a-z]+="[^"]*"/g, ''))) throw id + ' inspector'; } roadmap(); treasury(); for (const h of [$('#modalCard').innerHTML, cityTabC(), ...CITY_SUBS.map(([k]) => citySubHTML(k))]) if (/undefined|NaN/.test(h.replace(/data-[a-z]+="[^"]*"/g, ''))) throw 'undefined/NaN'; closeModal(); });
  test('UI', 'City sub-tabs: every section on exactly one sub-tab, groups fold and tours find them', () => {
    const was = UI.citysub, wo = UI.cOpen; setTab('city');
    const where = sel => CITY_SUBS.filter(([k]) => { const t = document.createElement('template'); t.innerHTML = citySubHTML(k); return t.content.querySelector(sel); }).map(([k]) => k);
    for (const [sel, k] of [['.cityhero', 'home'], ['.spdcard', 'home'], ['.cvault', 'def'], ['[data-ci=admin]', 'plan'], ['.cbcard', 'build']]) { const w = where(sel); if (w.length !== 1 || w[0] !== k) throw sel + ' is on ' + (w.join(',') || 'no sub-tab'); }
    UI.citysub = 'home'; UI.cOpen = { cls_civic: false }; renderPanel(true); for (const k in _subTried) delete _subTried[k];
    if (!revealCity('.cvault') || UI.citysub !== 'def') throw 'tour could not reach the vault';
    const cv = BIDS.find(id => BCAT[id].cls === 'civic' && id !== 'keep' && bldOpenC(id)) || 'keep'; const e = revealCity(`[data-act=build][data-id=${cv}]`); if (!e || UI.citysub !== 'build' || (cv !== 'keep' && !UI.cOpen.cls_civic) || e.closest('details:not([open])')) throw 'tour could not open the Civic group';
    $('details[data-fold=cls_civic] > summary').click(); if (UI.cOpen.cls_civic) throw 'group did not fold';
    if ($('details[data-fold=cls_civic]').open) throw 'fold state lost on re-render';
    UI.citysub = was; UI.cOpen = wo; renderPanel(true);
  });
  test('Talents', 'Builds save and load', () => { const c = G.cmds[0], tr = cmdDef(c.id).trees[0]; c.tal = {}; talentAdd(c.id, tr, CMD_TREES[tr][0].id); talentSave(c.id, 0); c.tal = {}; if (talentLoad(c.id, 0) || talentSpent(c) !== 1) throw 'load'; });
  /* ----- realm talents ----- */
  const rtKeep = fn => { const R = rtState(), o = JSON.stringify(R), k = G.b.keep, rb = G.prog.rpBonus, rr = G.prog.realmRespec, m = G.marches.slice(); try { fn(R); } finally { Object.assign(R, JSON.parse(o)); for (const x in R) if (!(x in JSON.parse(o))) delete R[x]; G.b.keep = k; G.prog.rpBonus = rb; G.prog.realmRespec = rr; G.marches = m; rtReset(); } };
  test('Talents', 'Five disciplines, each with minor, major, keystone, legendary and hidden talents', () => {
    for (const d in RT_DISC) { const c = r => rtInDisc(d).filter(n => n.rar === r).length; if (c('mi') < 15 || c('ma') < 8 || c('ks') < 4 || c('lg') < 2 || c('hd') < 2) throw `${d}: ${['mi', 'ma', 'ks', 'lg', 'hd'].map(c).join('/')}`; }
    const pairs = new Set(RT_IDS.map(id => RT[id]).filter(n => n.parents && n.rar !== 'tri').map(n => n.parents.slice().sort().join('+'))); if (pairs.size < 10) throw `only ${pairs.size} of 10 discipline pairs have bridge talents`;
    if (RT_IDS.filter(id => RT[id].rar === 'tri').length < 3) throw 'triune talents missing';
  });
  test('Talents', 'Every talent has a name, an effect, an existing glyph and reachable requirements', () => {
    for (const id of RT_IDS) { const n = RT[id]; if (!n.name || !rtText(n, 1).length) throw id + ' has no text'; if (!RART_GLYPHS.includes(RT_GLYPH[id] || 'rune')) throw id + ' glyph'; for (const r of [...(n.req || []), ...(n.any || []), ...(n.ex || [])]) if (!RT[r]) throw id + ' needs missing ' + r; }
  });
  test('Talents', 'Learning changes production; gates, requirements, the keystone limit and one legendary hold', () => rtKeep(R => {
    R.own = {}; G.b.keep = 100; rtReset(); const before = prodRate('food');
    for (const id of ['e_seal', 'e_seal', 'e_seal', 'e_furrows']) { const e = rtLearn(id); if (e) throw id + ': ' + e; } if (!(prodRate('food') > before)) throw 'no effect on production';
    if (!/depth/.test(rtWhyNot('e_ages') || '')) throw 'depth gate missing: ' + rtWhyNot('e_ages');
    const ks = rtInDisc('military').filter(n => n.rar === 'ks'), all = {}; for (const n of rtInDisc('military')) if (n.rar === 'mi' || n.rar === 'ma') all[n.id] = n.ranks;
    all[ks[0].id] = 1; all[ks[1].id] = 1; const third = ks.slice(2).find(n => !(n.ex || []).some(e => all[e]) && (n.req || []).every(r => all[r]) && (!n.any || n.any.some(r => all[r])));
    if (third && !/keystone/i.test(rtWhyNot(third.id, all, 999) || '')) throw 'a third keystone was allowed';
    const lg = rtInDisc('military').filter(n => n.rar === 'lg'); const own2 = { ...all, [lg[0].id]: 1 }; for (const r of lg[1].req || []) own2[r] = 1; for (const r of lg[1].any || []) own2[r] = 1;
    if (!/legendary/i.test(rtWhyNot(lg[1].id, own2, 999) || '')) throw 'two legendaries in one discipline: ' + rtWhyNot(lg[1].id, own2, 999);
  }));
  test('Talents', 'Points earned fill most, never all, of the talents by City Level 100', () => { const tot = RT_IDS.filter(id => RT[id].rar !== 'tri').reduce((s, id) => s + RT[id].ranks * rtCost(RT[id]), 0), k = G.b.keep; G.b.keep = 100; const e = realmEarned() - (G.prog.rpBonus || 0); G.b.keep = k; const f = e / tot; if (f < .3 || f > .75) throw (f * 100).toFixed(0) + '%'; });
  test('Talents', 'Old realm points are refunded once, and the free respec is restored', () => rtKeep(R => {
    const P = G.prog, o = P.realm, oo = P.realmOld; try { delete R.migrated; R.own = {}; P.realm = { economy: { e3: 3, e7: 2 }, military: { m1: 4 } }; P.realmRespec = todayKey(); rtMigrate();
      if (R.refunded !== 9 || Object.keys(P.realm).length || P.realmRespec) throw 'refund ' + R.refunded; const r2 = R.migrated; rtMigrate(); if (R.migrated !== r2) throw 'migrated twice'; } finally { P.realm = o; P.realmOld = oo; }
  }));
  test('Talents', 'Respecs, take-backs and plans that drop talents wait while an attack is out', () => rtKeep(R => {
    G.b.keep = 60; R.own = {}; G.prog.realmRespec = null; rtLearn('e_seal'); G.marches.push({ owner: 'you', kind: 'attack', troops: {} });
    if (!rtRespec()) throw 'respec allowed mid-attack'; if (!rtUndo()) throw 'take-back allowed mid-attack'; if (rtLearn('e_seal')) throw 'learning was blocked';
    if (!rtCommit({})) throw 'a dropping plan committed mid-attack'; G.marches.pop();
    if (rtRespec()) throw 'respec failed'; if (rtSpent()) throw 'points not refunded'; if (!rtRespec()) throw 'second free respec the same day';
  }));
  test('Talents', 'Share codes round-trip and a plan commits as a whole', () => rtKeep(R => {
    G.b.keep = 60; R.own = {}; const want = { e_seal: 5, e_assay: 3, e_axles: 2, m_steel: 2 }; const code = rtExport(want), back = rtImport(code);
    if (back.err || JSON.stringify(back.own) !== JSON.stringify(Object.fromEntries(Object.entries(want).sort()))) throw code + ' → ' + JSON.stringify(back);
    if (!rtImport('EV2:nope9').err) throw 'bad code accepted'; if (rtCommit(want)) throw 'commit failed'; if (rtSpent() !== 12) throw 'spent ' + rtSpent();
    if (rtCommit({ ...want, e_ages: 1 }) == null) throw 'an unreachable plan committed';
  }));
  test('Talents', 'Hidden talents stay hidden until found, and the Journal remembers them', () => rtKeep(R => {
    const J = localStorage.getItem('emberveil.journal'); try { G.b.keep = 100; R.found = {}; if (!/discovered/.test(rtWhyNot('e_panic') || '')) throw 'hidden talent learnable'; if (rtTier('e_panic') === 2) throw 'shown as found';
      rtFind('e_panic'); if (!R.found.e_panic || !rtJournal().e_panic) throw 'not recorded'; R.found = {}; if (rtTier('e_panic') !== 1) throw 'the journal forgot it';
    } finally { J == null ? localStorage.removeItem('emberveil.journal') : localStorage.setItem('emberveil.journal', J); }
  }));
  test('Talents', 'The sky turns: three lamps meet once every 40 world days', () => { let tri = 0; for (let d = 0; d < 40; d += .05) if (skyNow(d).triple) tri++; if (!tri) throw 'no triple conjunction'; if (tri > 40) throw 'triple too long: ' + tri; if (!skyForecast(24).length) throw 'no forecast'; });
  test('Talents', 'Legion of Echoes: fallen soldiers return as echoes in a later battle', () => rtKeep(R => {
    G.b.keep = 100; R.own = { m_echoes: 1 }; R.echo = { [TT[0]]: 400 }; rtReset(); const A = marchSide('you', { [TT[0]]: 2000 }, null, null, 'camp'), D = makeSide('camp', { [TT[0]]: 2000 });
    if (!A.echo) throw 'side carries no echoes'; const r = battle(A, D); if (!r.echoIn || !sum(r.echoIn)) throw 'echoes never joined';
  }));
  test('UI', 'Realm Talents: the map opens, a talent learns, a plan undoes, and it closes', () => rtKeep(R => {
    G.b.keep = 60; R.own = {}; rtOpen('economy', null); const g = document.querySelector('#rtv [data-rt="sel"][data-id="e_seal"]'); if (!g) throw 'no medallion';
    g.dispatchEvent(new MouseEvent('click', { bubbles: true })); const b = document.querySelector('#rtv [data-rt="learn"]'); if (!b) throw 'no detail panel'; b.click(); if (rk('e_seal') !== 1) throw 'not learned';
    document.querySelector('#rtv [data-rt="plan"]').click(); document.querySelector('#rtv [data-rt="learn"]').click(); if (RTU.plan.e_seal !== 2 || rk('e_seal') !== 1) throw 'plan spent real points';
    document.querySelector('#rtv [data-rt="undo"]').click(); if (RTU.plan.e_seal !== 1) throw 'undo'; document.querySelector('#rtv [data-rt="discard"]').click();
    for (const v of ['cross', 'journal', 'build']) { document.querySelector(`#rtv [data-rt="view"][data-id="${v}"]`).click(); if (!document.querySelector('#rtv .rtv-stage').innerHTML.trim()) throw v + ' empty'; }
    rtClose(); if (!document.getElementById('rtv').hidden) throw 'did not close';
  }));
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
  test('Legacy', 'Campaign chapters scale and resolve', () => { let p = 0; for (let n = 1; n <= 40; n++) { const c = campaignChapter(n); if (!(c.power > p)) throw n; p = c.power; } const k = G.b.keep, c0 = G.prog.campaign, kn = G.space && G.space.known.slice(); G.b.keep = 100; G.prog.campaign = Math.max(c0, SB_LAST); if (G.space) G.space.known = SYSTEMS.map(s => s.id); let r; try { r = G.prog.campaign >= 40 ? {} : campaignFight(); } finally { G.b.keep = k; G.prog.campaign = c0; if (G.space) G.space.known = kn; } if (r.err && !/starships/.test(r.err)) throw r.err; });
  test('Legacy', 'Hall of Legends needs six stars', () => { const c = G.cmds[0]; c.stars = 5; if (!legendTrial(c.id).err) throw 'entered at 5 stars'; c.stars = 6; const r = legendTrial(c.id); if (r.err && !/mastered/i.test(r.err)) throw r.err; });
  /* ----- interface ----- */
  test('UI', 'Phones: the panel is a bottom sheet, two fingers zoom, and hints speak of touch', () => {
    const b = document.body, had = b.classList.contains('mobile'), sh = b.classList.contains('sheet'), p = $('#panel'), cam = { ...R.cam };
    p.style.transition = 'none'; b.classList.add('mobile');
    try {
      Mobile.closeSheet(); const low = p.getBoundingClientRect(); if (low.height > 120) throw 'closed sheet is ' + low.height + ' tall';
      if (Math.abs(low.bottom - innerHeight) > 2) throw 'sheet not at the bottom';
      Mobile.openSheet(); const hi = p.getBoundingClientRect().height; if (hi < innerHeight * .5) throw 'open sheet is ' + hi + ' tall';
      if (getComputedStyle($('#tabBody')).display === 'none') throw 'open sheet hides its body';
      const z0 = R.cam.tz = 1; const cv = R.cv, pe = (t, id, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 900 + id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
      pe('pointerdown', 1, 400, 400); pe('pointerdown', 2, 500, 400); for (let i = 1; i <= 5; i++) { pe('pointermove', 1, 400 - i * 10, 400); pe('pointermove', 2, 500 + i * 10, 400); } pe('pointerup', 1, 350, 400); pe('pointerup', 2, 550, 400);
      if (Math.abs(R.cam.tz - 2) > .05) throw 'pinch x2 gave zoom ' + R.cam.tz.toFixed(2);
      if (Mobile.open) throw 'touching the map did not close the sheet';
      const w = Mobile.words('Drag to pan, scroll to zoom, <b>H</b> to fly home. Hover a number, then click it or double-click.');
      if (/scroll|hover|Hover|click|<b>H<\/b>/.test(w)) throw w;
      if (Tut.TOURS.phone.steps.length < 2) throw 'phone tour too short';
    } finally { b.classList.toggle('mobile', had); b.classList.toggle('sheet', sh); p.style.transition = ''; Object.assign(R.cam, cam); }
  });
  test('UI', 'Phones: the Studio, Atlas and wardrobe switch to one-pane layouts with talents a tap away', () => {
    const b = document.body, had = b.classList.contains('mobile'); b.classList.add('mobile');
    try {
      const id = G.cmds[0].id; openCmd(id); const tb = $('#modalCard [data-csopen]'); if (!tb || !/Talents/.test(tb.textContent)) throw 'no Talents button on the commander'; closeModal();
      openStudio(id); const st = $('#cstudio'), vis = s => { const e = st.querySelector(s); return !!e && e.getClientRects().length > 0; };
      if (st.dataset.mv !== 'road' || !vis('.cs-mseg')) throw 'no Road/Commander/Builds switch';
      if (!vis('.cs-view') || !vis('.cs-right') || vis('.cs-left') || vis('.cs-bottom')) throw 'Road view shows the wrong panes';
      if (!vis('[data-cs=learn]')) throw 'no Learn button under the tree';
      csAct('mview', 'cmd'); if (!vis('.cs-left') || vis('.cs-view')) throw 'Commander view';
      csAct('mview', 'build'); if (!vis('.cs-bottom') || vis('.cs-left')) throw 'Builds view';
      csAct('pane', 'library'); const r = st.querySelector('.cs-right'); if (getComputedStyle(r).position !== 'fixed' || !vis('.cs-back')) throw 'panes do not open full screen with Back';
      csAct('pane', 'library'); if (st.dataset.pane !== 'node') throw 'Back does not return';
      if (typeof st.__pinch !== 'function') throw 'the tree has no pinch';
      closeStudio();
      openAtlas(); const at = $('#atlas'); if (!at.querySelector('.at-mtop') || getComputedStyle(at.querySelector('.at-mtop')).display === 'none') throw 'Atlas has no phone bar';
      if (at.querySelector('.at-left').getClientRects().length) throw 'Atlas plan shows over the map';
      at.querySelector('[data-at=mview][data-v=plan]').click(); if (!$('#atlas .at-left').getClientRects().length || $('#atlas .at-view').getClientRects().length) throw 'Atlas Plan view';
      closeAtlas();
      if (getComputedStyle($('#wardrobe') || document.createElement('div')).flexDirection === 'row' && $('#wardrobe')) throw 'wardrobe still side by side';
    } finally { b.classList.toggle('mobile', had); AT.mview = 'map'; if ($('#cstudio')) closeStudio(); if ($('#atlas')) closeAtlas(); closeModal(); }
  });
  test('UI', 'Every tab and sub-view renders', () => { for (const t of Object.keys(TABS)) { setTab(t); if (!$('#tabBody').innerHTML.trim()) throw t + ' empty'; } for (const s of ['roster', 'altar', 'exchange', 'legends']) { UI.csub = s; TABS.cmd(); } for (const t in REALM_DEF) { UI.rsub = 'realm'; UI.rtree = t; TABS.research(); } UI.rsub = 'academy'; openCmd(G.cmds[0].id); closeModal(); showReveal([{ id: G.cmds[0].id, rarity: 2, dup: true }]); closeModal(); setTab('city'); });
  test('Saves', 'Cloud saves: upload, update, and never overwrite newer progress from another device', async () => { if (typeof Cloud === 'undefined') throw 'cloud.js missing'; const r = await Cloud._selftest(); if (r) throw r; });
  test('Saves', 'Cloud saves card appears in the Saves menu', () => { openSaves(); const c = $('#modalCard .svcloud'); closeModal(); if (!c) throw 'no cloud card'; if (Cloud.configured && !Cloud.on() && !/Sign in with Google/.test(c.innerHTML)) throw 'no sign-in button'; });
  test('Saves', 'Welcome screen offers Google sign-in, account creation and playing in the browser, explains autosave on that same screen, then starts the tutorial', () => {
    const had = localStorage.getItem(Welcome.KEY); let started = false;
    try { Welcome.show(() => { started = true; }); const w = $('#welcome'); if (!w) throw 'no welcome screen';
      for (const a of ['create', 'skip', 'open']) if (!w.querySelector(`[data-wl=${a}]`)) throw 'missing ' + a;
      if (Cloud.configured && !w.querySelector('[data-wl=signin]')) throw 'missing Google sign-in';
      if (!Cloud.hold) throw 'cloud uploads not held while choosing';
      w.querySelector('[data-wl=skip]').click(); if (Welcome.step !== 'local' || !$('#welcome [data-wl=begin]')) throw 'play-in-browser step';
      if (!/site data/.test($('#welcome').innerText)) throw 'does not explain what clearing browser data does';
      if (!/saves itself/.test($('#welcome').innerText) || !/30 seconds/.test($('#welcome').innerText)) throw 'does not explain autosave before the game begins';
      if (started) throw 'started before the autosave note'; $('#welcome [data-wl=begin]').click(); if ($('#welcome')) throw 'a second saving screen followed Just play'; if (!started) throw 'tutorial not started';
      if (Cloud.hold) throw 'cloud still held';
    } finally { $('#welcome')?.remove(); had ? localStorage.setItem(Welcome.KEY, had) : localStorage.removeItem(Welcome.KEY); Cloud.hold = false; }
  });
  test('Saves', 'The save file is an ordinary export that Import and Open a save file accept', () => { const id = Saves.current(); if (!Saves._.readSlot(id).best) return 'nothing saved yet in this browser'; const p = Saves.parseImport(SaveFile.textFor(id)); if (!p.data || !p.data.b) throw 'unreadable'; if (p.head.slot && p.head.slot !== id) throw 'file does not keep its game id'; });
  test('Defense', 'The screen edge glows red while an enemy army marches on Aurelholt, and stops after', () => {
    const k = G.kingdoms.find(x => x.id !== 'you'), keep = G.marches.slice(), rp = G.reports, pl = G.pvplog, ys = G.youShield;
    try {
      G.reports = []; G.pvplog = []; G.youShield = 0;   // no shield, or it would rightly turn the test army back
      G.marches = G.marches.filter(m => !(m.owner !== 'you' && m.tId === 'you')); RaidGlow.tick(); if (RaidGlow.on) throw 'red with no army coming';
      const m = createMarch(k.id, 'ai', { spear: 50 }, k, kingdomById('you'), 'attack'); RaidGlow.tick();
      if (!RaidGlow.on || !$('#raidGlow').classList.contains('on')) throw 'no red edge with an army coming';
      if (!$('#raidTag').innerText.includes(k.name)) throw 'tag does not name the attacker';
      if (getComputedStyle($('#raidGlow')).pointerEvents !== 'none') throw 'the glow blocks clicks';
      G.marches.splice(G.marches.indexOf(m), 1); RaidGlow.tick(); if (RaidGlow.on) throw 'still red after the army is gone';
    } finally { G.marches = keep; G.reports = rp; G.pvplog = pl; G.youShield = ys; RaidGlow.tick(); }
  });
  test('Realm', 'The first lost defense of Aurelholt opens a letter with losses, kills, the wounded and advice, once', async () => {
    const k = G.kingdoms.find(x => x.id !== 'you'), me = kingdomById('you'), rp = G.reports.slice(), L0 = ensureRealmLog().slice(), f0 = G.prog.firstLoss;
    const res = { a0: { rider: 900, spear: 100 }, a1: { rider: 600, spear: 80 }, d0: { spear: 300, archer: 200 }, d1: { spear: 0, archer: 20 }, win: true, rounds: 5, log: [], tl: [] };
    try {
      G.prog.firstLoss = null; closeModal();
      makeReport({ owner: k.id, cmd: 'ai', troops: {}, _wound: { wounded: 300, died: 180 } }, me, res, { food: 900, gold: 120 }, []);
      for (let i = 0; i < 4; i++) await Promise.resolve();
      const m = $('#modalCard .flmodal'); if (!m || $('#modal').classList.contains('hidden')) throw 'no letter after the first lost defense';
      const tx = m.innerText; if (!tx.includes(k.name)) throw 'attacker not named'; if (!/320/.test(tx)) throw 'enemy troops felled missing (320)'; if (!/480/.test(tx)) throw 'your losses missing (480)';
      if (!/wounded/i.test(tx) || !/Healing Halls/.test(tx)) throw 'no word on the wounded and the Healing Halls';
      if (m.querySelectorAll('.fladv').length < 2) throw 'too little advice'; if (!/infantry/i.test(m.querySelector('.fladv').innerText)) throw 'first advice should answer their cavalry with infantry';
      if (/undefined|NaN/.test(m.innerHTML.replace(/data-[a-z]+="[^"]*"/g, ''))) throw 'undefined/NaN';
      if (!G.prog.firstLoss) throw 'not remembered'; closeModal();
      makeReport({ owner: k.id, cmd: 'ai', troops: {} }, me, res, {}, []); for (let i = 0; i < 4; i++) await Promise.resolve();
      if (!$('#modal').classList.contains('hidden') && $('#modalCard .flmodal')) throw 'opened again on the second loss';
    } finally { closeModal(); G.reports = rp; G.pvplog = L0; G.prog.firstLoss = f0; }
  });
  test('Realm', 'Realm battles log attacks on Aurelholt and your sieges, by realm', async () => {
    const k = G.kingdoms.find(x => x.id !== 'you'), me = kingdomById('you'), rp = G.reports.slice(), L0 = ensureRealmLog().slice();
    const res = (win) => ({ a0: { spear: 100 }, a1: { spear: 60 }, d0: { spear: 80 }, d1: { spear: 20 }, win, rounds: 3, log: [], tl: [] });
    try {
      makeReport({ owner: k.id, cmd: 'ai', troops: {}, _wound: { wounded: 10, died: 5 } }, me, res(false), { food: 500 }, []);
      makeReport({ owner: 'you', cmd: null, troops: {} }, k, res(true), { gold: 300 }, []);
      makeReport({ owner: 'you', cmd: null, troops: {} }, { kind: 'camp', lvl: 2, troops: {} }, res(true), {}, []);
      await Promise.resolve(); await Promise.resolve();
      const L = G.pvplog, d = L.find(e => e.dir === 'defense'), a = L.find(e => e.dir === 'attack');
      if (L.length !== L0.length + 2) throw 'expected 2 new realm battles (camp fights stay in the War Ledger), got ' + (L.length - L0.length);
      if (!d || d.foe.id !== k.id || d.place !== 'city' || d.loot.food !== 500 || d.win !== true) throw 'defense entry wrong';
      if (!a || a.foe.id !== k.id || a.felled !== 60 || a.lost !== 40 || !a.win) throw 'attack entry wrong';
      if (a.foe.vs !== 'ai') throw 'rivals should be AI realms';
      UI.wl.view = 'realm'; UI.wl.ropen = a.id; const h = realmLedgerHTML(); UI.wl.ropen = null;
      if (/undefined|NaN/.test(h.replace(/data-[a-z]+="[^"]*"/g, ''))) throw 'undefined/NaN in the ledger';
      if (!h.includes(k.name)) throw 'realm missing from the by-realm table';
    } finally { G.reports = rp; G.pvplog = L0; UI.wl.view = 'ledger'; }
  });
  test('Army', 'The march screen is short: March in view without scrolling, commanders on demand', () => {
    const c = G.camps[0]; if (!c) return 'no camp on the map'; const sel = UI.sel; UI.sel = { kind: 'camp', id: c.id };
    try { openMarch('attack'); const mc = $('#modalCard'), b = mc.querySelector('[data-act=dispatch]');
      if (!b) throw 'no March button'; if (mc.scrollHeight > mc.clientHeight + 2) throw `the sheet scrolls (${mc.scrollHeight}px)`;
      if (mc.querySelectorAll('.mqc').length) throw 'commander list open before asking';
      mc.querySelector('[data-mq=open]').click(); if (!$('#modalCard .mqstrip')) throw 'commander row did not open';
    } finally { closeModal(); UI.march = null; UI.sel = sel; }
  });
  test('Soak', 'Three in-game days without errors or NaN', () => { give(); advance(DAY * 3, 1); if (!finite(G.res)) throw 'NaN resources'; if (!finite(G.troops)) throw 'NaN troops'; if (G.marches.some(m => !Number.isFinite(m.p))) throw 'broken march'; });

  async function run(only) {
    window.__noSave = true; window.__noNationPrompt = true; document.getElementById("nationPick")?.remove();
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
