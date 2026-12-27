'use strict';
/* =====================================================================
   EMBERVEIL — guided intro tutorial
   Each step highlights a target and either waits for the player to do
   the thing (wait) or offers a Next button. Timed jobs started during
   the tutorial are shortened so the tour keeps moving.
   ===================================================================== */
const Tut = (() => {
  const el = s => document.querySelector(s);
  let scrolledFor = -1;
  const elT = s => (typeof revealCity === 'function' && revealCity(s)) || el(s);   // targets: open the City sub-tab and group that hold them
  const vis = s => {
    const e = elT(s); if (!e) return null; let r = e.getBoundingClientRect(); if (!r.width || !r.height) return null;
    if ((r.top < 90 || r.bottom > innerHeight - 10) && scrolledFor !== (tour || 'x') + cur) { scrolledFor = (tour || 'x') + cur; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return r;
  };
  const mapPt = (x, y, rad = 46) => { const [sx, sy] = w2s(x, y); return { left: sx - rad, top: sy - rad, width: rad * 2, height: rad * 2, right: sx + rad, bottom: sy + rad }; };
  const hurry = (qk, s = 4) => { for (const k of qk === 'build' ? BUILD_Q : [qk]) { const q = G.q[k]; if (q && q.end - G.t > s) q.end = G.t + s; } };
  const nearestCamp = () => { const p = player(); let b = null, bd = Infinity; for (const c of G.camps) { const d = dist(c.x, c.y, p.x, p.y); if (d < bd) { bd = d; b = c; } } return b; };
  const city = () => window.City3D && City3D.active, space = () => window.Starmap && Starmap.active;
  // what stands between the player and a Sunfields upgrade, and where to press
  function econGoal() {
    const F = BUILDINGS.farm.name, K = BUILDINGS.keep.name;
    if (isBuilding('keep')) return { id: 'keep', text: `The ${K} is rising. ${F} can follow it to the next level.` };
    if (G.b.farm >= G.b.keep) return { id: 'keep', text: `${F} can't pass the ${K}'s level. Press <b>Upgrade</b> on the <b>${K}</b> first.` };
    if (!freeBuilder()) return { id: 'farm', text: `Every builder is busy. ${F} is next when one is free.` };
    if (!afford(bCost('farm', G.b.farm))) return { id: 'farm', text: `Farms feed everything. ${F} needs more resources; they arrive every second.` };
    return { id: 'farm', text: `Farms feed everything. Press <b>Upgrade</b> on <b>${F}</b>.` };
  }
  let firstRep = null;
  const newRep = () => { const r = G.reports[0]; return r && r.youAtk && r.id !== firstRep ? r : null; };
  const textOf = s => typeof s.text === 'function' ? s.text() : s.text;

  const INTRO = [
    { title: 'Welcome, Sovereign', text: 'Grow <b>' + CN() + '</b>, raise armies, deal with rival realms, then take to the stars. <b>‹ Back</b> and <b>Skip step</b> work on every step; more tours are under <b>?</b>.', next: 'Begin the tour', skip: true },
    { title: 'Your treasury', target: () => vis('#resbar'), text: 'Grain, Timber, Stone and Gold build the realm. <b>Starmetal</b> builds ships; <b>Ember Sigils</b> recruit commanders. Green numbers are income per hour; hover one for details.' },
    { title: '' + CN() + '', enter: () => { const p = player(); R.cam.tx = p.x; R.cam.ty = p.y; R.cam.tz = 1.4; }, target: () => { const p = player(); return mapPt(p.x, p.y, 54); }, text: 'Your city. Drag to pan, scroll to zoom, <b>H</b> to fly home.' },
    { title: 'Grow the economy', enter: () => setTab('city'), target: () => vis(`#tabBody [data-act=build][data-id=${econGoal().id}]`), text: () => econGoal().text, wait: () => G.b.farm > 1 || isBuilding('farm'), tick: () => { if (isBuilding('keep')) hurry('build', 2); }, done: () => hurry('build') },
    { title: 'Time and speed', target: () => vis('#speedChip'), text: 'Day, night and seasons follow your real clock. Building, training and research take time; tap here to change the game speed.' },
    { title: 'Raise an army', target: () => vis('.tabs [data-tab=army]'), text: 'Open the <b>Army</b> tab.', wait: () => UI.tab === 'army' },
    { title: 'Train Lancers', enter: () => { if (UI.asub !== 'train') { UI.asub = 'train'; renderPanel(true); } }, target: () => vis('#tabBody [data-act=train][data-id=spear]'), text: 'Lancers beat Outriders, Outriders beat Longbows, Longbows beat Lancers. Press <b>Train</b> on Lancers.', wait: () => !!G.q.train, done: () => hurry('train') },
    { title: 'Marauders nearby', enter: () => { const c = nearestCamp(); if (c) { R.cam.tx = c.x; R.cam.ty = c.y; R.cam.tz = 1.6; } }, target: () => { const c = nearestCamp(); return c ? mapPt(c.x, c.y, 40) : null; }, text: 'A marauder camp near home. <b>Click it.</b>', wait: () => UI.sel && UI.sel.kind === 'camp' },
    { title: 'Prepare the attack', target: () => vis('#inspect [data-act=attack]'), text: 'Press <b>Attack</b>.', wait: () => !!UI.march || G.marches.some(m => m.owner === 'you') },
    { title: 'The Oracle', target: () => vis('#modalCard'), text: 'Pick commanders and troops. The <b>Oracle</b> shows your odds and expected losses. Press <b>March to War</b>.', wait: () => G.marches.some(m => m.owner === 'you') },
    { title: 'The clash', enter: () => { closeModal(); firstRep = (G.reports[0] || {}).id; const m = G.marches.find(x => x.owner === 'you' && x.phase === 'out'); if (m) { R.cam.tx = m.x1; R.cam.ty = m.y1; R.cam.tz = 1.6; } }, target: () => { const m = G.marches.find(x => x.owner === 'you'); return m ? mapPt(m.x1, m.y1, 44) : null; }, text: 'Your army is on the road. The battle plays out when it arrives.', wait: () => !!newRep(), tick: () => { for (const m of G.marches) if (m.owner === 'you' && m.phase === 'out' && m.p < .92) m.p = .92; } },
    { title: 'After the battle', enter: () => { const r = newRep(); if (r) openReport(r.id); }, target: () => vis('#modalCard'), text: () => { const r = newRep(); return r && r.win ? 'Victory. Survivors march home with the spoils; the wounded recover in the Healing Halls. Fewer losses next time: try another mix of troops in the Oracle.' : 'A defeat. The wounded recover in the Healing Halls. Train more troops, or pick a weaker camp, and try again.'; } },
    { title: 'Friends and rivals', enter: () => closeModal(), target: () => vis('.tabs [data-tab=realms]'), text: 'Rival realms share the Reach. Open the <b>Realms</b> tab.', wait: () => UI.tab === 'realms' },
    { title: 'Diplomacy', target: () => vis('#tabBody'), text: 'Gifts raise relations; trade, pacts and alliances follow. Allies defend you and answer your Call to Arms.' },
    { title: 'Walk into your city', enter: () => setTab('city'), target: () => vis('#tabBody [data-act=enterCity]'), text: 'Press <b>Walk In</b> to enter ' + CN() + ', or double-click your castle.', wait: city },
    { title: 'Edit the layout', target: () => vis('#cEdit'), text: 'Press <b>Edit Layout</b> (or <b>B</b>).', wait: () => city() && City3D._debug().edit },
    { title: 'Move a building', target: () => vis('#cityBar'), text: '<b>Drag a building</b> to move it: green fits, red is blocked. <b>R</b> rotates, <b>Ctrl+Z</b> undoes.', wait: () => city() && City3D._debug().undo > 0, next: 'Skip this step' },
    { title: 'Back to the realm', target: () => vis('#cityBar [data-c=exit]'), text: 'Press <b>↩ Realm</b> (or <b>M</b>).', wait: () => !city() },
    { title: 'The realm awaits', text: 'Grow, win camps, raise commanders. At <b>City Level 41</b> the Spaceport opens the stars. <b>?</b> holds every other tour.', final: true },
  ];
  // helpers for the feature tours
  const card = (s, up = '.card') => { const e = elT(s); if (!e) return null; const c = e.closest(up) || e; const r = c.getBoundingClientRect(); return r.width ? vis2(c) : null; };
  const vis2 = c => { let r = c.getBoundingClientRect(); if ((r.top < 90 || r.bottom > innerHeight - 10) && scrolledFor !== key()) { scrolledFor = key(); c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return r; };
  const key = () => (tour || 'x') + cur;
  const realm = sub => () => { setTab('realms'); UI.wsub = sub; renderPanel(true); };
  const studioOpen = () => { if (!el('#cstudio') && G.cmds.length) openStudio(G.cmds[0].id); };
  const studioPane = p => () => { studioOpen(); if (typeof CS !== 'undefined' && CS.pane !== p) { const b = el(`#cstudio [data-cs=pane][data-id=${p}]`); if (b) b.click(); } };

  const CITY = [
    { title: 'Ages', enter: () => { closeModal(); setTab('city'); }, target: () => card('.cityhero'), text: '' + CN() + ' grows through seven <b>Ages</b>. The bar is your progress; the chips are what the Keep needs next.' },
    { title: 'Four sub-tabs', enter: () => { UI.citysub = 'home'; renderPanel(true); }, target: () => vis('.citynav'), text: '<b>Overview</b>, <b>Buildings</b> (a green number counts upgrades ready), <b>Plan</b> and <b>Defense</b>.' },
    { title: 'The roadmap', target: () => vis('[data-ci=roadmap]'), text: 'Every Age, what it opens and what it needs. <b>Make this my objective</b> plans every step.' },
    { title: 'The treasury', target: () => vis('[data-ci=treasury]'), text: 'Income, planned spending and best-value upgrades. A <b>Bottleneck</b> warning appears here when something holds you back.' },
    { title: 'A building up close', target: () => card('.cbcard'), text: 'Level and effect; hover for the next milestone. Click to open the <b>inspector</b>.' },
    { title: 'The inspector', enter: () => inspectBuilding('mill'), target: () => vis('#modalCard'), text: 'What the next level adds, how fast it pays back, and what it unlocks.' },
    { title: 'Specializations', target: () => card('#modalCard .cispecs', '.cisec'), text: 'At level 25 each building takes one of <b>three paths</b>. Three on the same path give ' + CN() + ' an <b>identity</b> bonus.' },
    { title: 'Plan, then let it run', enter: () => closeModal(), target: () => card('[data-ci=nextage]'), text: 'Queue long targets like "Timberworks to 40". Prerequisites are added, and steps start as builders free up, even offline.' },
    { title: 'Keep the Keep in your hands', target: () => vis('.ckeeplock') || card('[data-ci=admin]'), text: '<b>Never upgrade the Keep</b> stops anything automatic from raising it. <b>Max out this City Level</b> raises everything else to the Keep\'s level.' },
    { title: 'The royal administrator', target: () => card('[data-ci=admin]'), text: 'The <b>administrator</b> keeps idle builders busy. Pick a policy and a <b>reserve</b> for troops and research.' },
    { title: 'Your city is ready', text: 'Plan ahead, appoint the administrator, and check the treasury when a bottleneck appears.', final: true },
  ];
  const ATLAS = [
    { title: 'The Research Atlas', enter: () => { closeModal(); openAtlas(); }, target: () => vis('#atlas .at-view'), text: 'Every technology on one map: columns are Ages, rows are disciplines. Drag to pan, scroll to zoom.' },
    { title: 'Reading a technology', target: () => vis('#atlas .at-node.open') || vis('#atlas .at-node'), text: 'Glowing: ready now. Dimmed: locked. <b>Gold</b>: breakthroughs. Dashed: five-rank <b>Masteries</b>.' },
    { title: 'Details and paths', enter: () => { const t = TECHS.find(x => x.id === 'med_collegium'); AT.sel = t.id; renderAtlas(); atCenter(t.id); }, target: () => vis('#atlas .at-right'), text: 'Select one to see what it grants and needs. <b>Plan path</b> queues the whole chain.' },
    { title: 'Search and filter', target: () => vis('#atlas .at-search'), text: 'Search by name or effect, or filter by discipline.' },
    { title: 'Scholars and the plan', target: () => vis('#atlas .at-left'), text: 'Each <b>scholar</b> works one project. The <b>research plan</b> runs in order, even offline.' },
    { title: 'When the plan runs out', target: () => vis('#atlas .at-pols'), text: 'Pick what scholars study when the plan is empty.' },
    { title: 'Done', enter: () => { AT.sel = null; renderAtlas(); }, target: () => vis('#atlas .at-tools'), text: '<b>Now</b> jumps to your Age. Esc closes the Atlas.', final: true },
  ];
  const REALMS = [
    { title: 'A living Reach', enter: realm('court'), target: () => vis('#lensbar'), text: 'Every crown has its own economy, armies and ambitions. <b>Lenses</b> recolour the map by sovereignty, diplomacy, strength, trade and more.' },
    { title: 'Your Court', target: () => card('#tabBody .wsub', '#tabBody') && vis('#tabBody .card'), text: 'Your standing, what happened since you last looked, and the <b>Crown Decisions</b> that need you.' },
    { title: 'National doctrine', target: () => vis('#tabBody .wdocs'), text: 'Your <b>doctrine</b> sets how the world treats you. You can change it once a day.' },
    { title: 'Rival dossiers', enter: realm('realms'), target: () => vis('#tabBody .card'), text: 'Ruler, generals, economy and ambition. "est." marks estimates; better <b>intelligence</b> confirms them.' },
    { title: 'The Web of Crowns', enter: realm('intel'), target: () => vis('#tabBody'), text: 'Alliances, wars, trade and vassals. Buy <b>agents</b> for better intelligence.' },
    { title: 'Markets', enter: realm('markets'), target: () => vis('#tabBody'), text: 'Three <b>exchanges</b> with their own prices. Buy, sell, take contracts or embargo a rival.' },
    { title: 'The Chronicle', enter: realm('chron'), target: () => vis('#tabBody'), text: 'Everything that happens in the Reach, by date. Rivals never attack your provinces while you\'re offline.', final: true },
  ];
  const STUDIO = [
    { title: 'The Commander Studio', enter: () => { closeModal(); studioOpen(); }, target: () => vis('#cstudio .cs-view'), text: 'Each commander walks <b>talent roads</b>: Acts of ten stops, then the Summit. Every stop shows its effect.' },
    { title: 'Which road?', target: () => vis('#cstudio .cs-guide') || vis('#cstudio'), text: 'What this road is <b>strong</b> and <b>weak</b> for. One point per level: go deep on one road, or split.' },
    { title: 'Crossroads and capstones', target: () => vis('#cstudio .cs-view'), text: 'At each ⑂ <b>crossroads</b> pick one option. Each Act ends in a capstone.' },
    { title: 'Talents', target: () => vis('#cstudio .cs-right') || vis('#cstudio'), text: 'Select a node to read it, then <b>Learn</b> it. Rarity sets the level cap, from Common 15 to Legendary 60.' },
    { title: 'Quick spend', target: () => vis('#cstudio .cs-quick') || vis('#cstudio .cs-learnbar') || vis('#cstudio'), text: 'After your first point, <b>⚡ Quick spend</b> fills the road you last learned on, picking the best option at each crossroads.' },
    { title: 'Plan ahead', target: () => vis('#cstudio [data-cs=plan]') || vis('#cstudio'), text: '<b>Plan</b> designs a build without spending. Save builds in the <b>Library</b>.' },
    { title: 'Simulate before you commit', enter: studioPane('sim'), target: () => vis('#cstudio .cs-right') || vis('#cstudio'), text: 'The <b>simulator</b> fights your build hundreds of times. <b>Compare</b> two builds side by side.' },
    { title: 'Arms and training', enter: studioPane('gear'), target: () => vis('#cstudio .cs-right') || vis('#cstudio'), text: 'Equip <b>gear</b>, train in the drill yards, and see good <b>pairings</b> and the commander\'s <b>Saga</b>.' },
    { title: 'Your own commanders', enter: studioPane('library'), target: () => vis('#cstudio [data-cs=creator]') || vis('#cstudio'), text: 'The <b>Commander Creator</b> designs your own commander. ✕ closes the Studio.', final: true, done: () => { if (typeof closeStudio === 'function') closeStudio(); } },
  ];
  const PROGRESS = [
    { title: 'Your guide', enter: () => setTab('guide'), target: () => vis('#tabBody .steward') || vis('#tabBody'), text: 'The Steward suggests what to do next. Daily and weekly tasks pay Ember Sigils.' },
    { title: 'Chapters', target: () => vis('.guidenav'), text: '<b>Now</b>, <b>Tasks</b>, <b>Chapters</b> and <b>Tours</b>. A green number means a reward to claim.' },
    { title: 'Claim all', enter: () => { UI.gsub = 'chap'; renderPanel(true); }, target: () => vis('#tabBody .claimall') || vis('.guidenav'), text: 'Tasks and Chapters each have <b>Claim all</b> when rewards are ready.' },
    { title: 'Realm talents', enter: () => { setTab('research'); UI.rsub = 'realm'; renderPanel(true); }, target: () => vis('#tabBody'), text: 'Realm Points buy permanent talents across five disciplines. One free respec a day.' },
    { title: 'Events and the Legacy', enter: () => { UI.rsub = 'academy'; setTab('legacy'); }, target: () => vis('#tabBody'), text: 'Seasonal <b>events</b>, and from City Level 60 the <b>Legacy</b>: Rift Sieges, Wonders and the Starborne Campaign. Ascension at 100.', final: true },
  ];
  const xpOpen = () => { if (!el('#modalCard .xpgrid')) openExped(); };
  const MUSTER = [
    { title: 'Auto-training', enter: () => { closeModal(); UI.asub = 'train'; setTab('army'); }, target: () => card('.cmuster'), text: 'With <b>auto-training</b> on, the War Hall trains your best tier whenever it is free.' },
    { title: '1 · The army you want', enter: () => { UI.cOpen ||= {}; UI.cOpen.muster = true; renderPanel(true); }, target: () => card('.cmuster'), text: 'Pick a <b>preset</b> or drag the sliders to set your army\'s mix. Each batch goes to the line furthest below its mark.' },
    { title: '2 · How much to spend', target: () => card('.cmuster'), text: '<b>Troops per batch</b>, a reserve it never spends (<b>Always keep</b>), and <b>Answer threats</b> to train counters to incoming armies.' },
    { title: 'Promotion', enter: () => { UI.asub = 'train'; setTab('army'); }, target: () => vis('#tabBody .promrow') || card('.cmuster'), text: 'When a new tier opens, <b>Promote</b> moves older troops up: about half the cost and 60% of the time of a new troop, but the army keeps its size. <b>Promote automatically</b> does it whenever the War Hall is free.' },
    { title: 'The garrison report', enter: () => { UI.asub = 'defend'; setTab('army'); }, target: () => card('.cgarrison'), text: 'Troops at home by line, what they beat and fear, who leads the defense, and free beds.' },
    { title: 'Ask the Oracle', target: () => card('.cgarrison'), text: 'Incoming armies appear here with their arrival time and the Oracle\'s odds.', final: true },
  ];
  const DISTRICTS_T = [
    { title: 'Buildings that open as you grow', enter: () => { closeModal(); setTab('city'); }, target: () => card('.dlocked') || card('.cityhero'), text: 'More buildings open as your <b>City Level</b> rises. The next two show here.' },
    { title: 'A lot appears in the city', target: () => card('.cityhero'), text: 'An empty lot appears in your city when one opens. Build it like any other.' },
    { title: 'What each one does', target: () => card('.dlocked') || card('.cityhero'), text: 'Each gives a steady bonus, milestones at 10, 40 and 70, and a specialization at 25.', final: true },
  ];
  const SPEED_T = [
    { title: 'Speedups', enter: () => { closeModal(); setTab('city'); }, target: () => card('.spdcard'), text: 'Speedups cut time off <b>construction</b> and <b>research</b>. <b>General</b> ones work on both.' },
    { title: 'Use them on a queue', target: () => card('.spdbtn') || card('.spdcard'), text: 'Every queue has <b>Speed up</b>. <b>Finish now</b> uses the fewest that finish it.' },
    { title: 'Where they come from', target: () => card('.spdcard'), text: 'From the 🥾 Wayfarer\'s Road, tasks, chapters, events and City Levels.', final: true },
  ];
  const sigOpen = () => { closeModal(); setTab('cmd'); const c = G.cmds.slice().sort((a, b) => b.stars - a.stars || b.level - a.level)[0]; if (c) openCmd(c.id); };
  const SIG_TOUR = [
    { title: 'Signature abilities', enter: sigOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard'), text: 'Each commander brings a signature of their own, marked ✦: a rule of battle only they can bend.' },
    { title: 'Grows with stars', enter: sigOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard'), text: 'New tiers open at <b>3★, 5★ and 6★</b>. Its numbers grow with stars and Ability power.' },
    { title: 'Always in the fight', enter: sigOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard'), text: 'It works from the <b>second commander</b> too, and the two signatures play off each other. After a battle, the report shows what each one did.', final: true },
  ];
  const nuOpen = () => { closeModal(); const U = typeof nationUnit === 'function' && nationUnit(); if (U) { UI.tierSel = UI.tierSel || {}; UI.tierSel[TROOPS[U.key].line] = U.key; } if (typeof UI.asub !== 'undefined') UI.asub = 'train'; setTab('army'); };
  const NUNIT_T = [
    { title: 'Your nation unit', enter: nuOpen, target: () => card('.natunit') || card('[data-train]'), text: 'Your nation\'s <b>signature unit</b> takes the place of the tier-1 troop of its line.' },
    { title: 'Grows with the Barracks', enter: nuOpen, target: () => card('.natunit') || card('[data-train]'), text: 'It grows with every <b>Barracks</b> level, to about tier 5 at Barracks 100.' },
    { title: 'Only yours', enter: nuOpen, target: () => card('.natunit') || card('[data-train]'), text: 'Only you field it; rivals use the plain troop.', final: true },
  ];
  const wcOpen = () => { closeModal(); setTab('city'); inspectBuilding('wall'); };
  const WALLCMD_T = [
    { title: 'Wall commanders', enter: wcOpen, target: () => card('#modalCard .wallcmd') || vis('#modalCard'), text: 'The walls have <b>two posts</b>. Tap one to pick a commander, or <b>★ Appoint the best</b>.' },
    { title: 'What counts', enter: wcOpen, target: () => card('#modalCard .wallcmd') || vis('#modalCard'), text: 'Defense, health and warding count; the second post at 75%. Up to <b>+150% defense</b>.' },
    { title: 'Home to count', enter: wcOpen, target: () => card('#modalCard .wallcmd') || vis('#modalCard'), text: 'A wall commander away on a march leaves the post empty.' },
    { title: 'The 3-day shield', enter: () => { closeModal(); if (typeof UI.asub !== 'undefined') UI.asub = 'defend'; setTab('army'); }, target: () => card('.cgarrison') || vis('#panel'), text: 'One attack at a time. After a battle, a <b>3-day shield</b> goes up.', final: true },
  ];
  const flOpen = () => { closeModal(); const e = typeof lastCityLoss === 'function' && lastCityLoss(); if (e) showFirstLoss(e, true); };
  const FIRSTLOSS_T = [
    { title: 'When ' + CN() + ' falls', enter: flOpen, target: () => card('.flhead') || vis('#modalCard'), text: 'Who broke through, and how.' },
    { title: 'Both sides', enter: flOpen, target: () => card('.fltab') || card('.flkv'), text: 'What you felled, what you lost, what they took.' },
    { title: 'The wounded come back', enter: flOpen, target: () => card('.flsec') || vis('#modalCard'), text: 'Most of your fallen are wounded; the <b>Healing Halls</b> heal them free.' },
    { title: 'What to do now', enter: flOpen, target: () => card('.fladv') || vis('#modalCard'), text: 'What to change, each with a <b>Go</b> button. Reopen it from the Guide.', final: true },
  ];
  const CAMPS_T = [
    { title: 'Camps fit their lands', enter: () => { closeModal(); const c = G.camps.find(c => !c.wonder && !c.rift); if (c) { UI.sel = { kind: 'camp', id: c.id }; R.cam.tx = c.x; R.cam.ty = c.y; renderInspect(); } }, target: () => vis('#inspect'), text: 'Camps run <b>Lv 1–100</b> and match the strength of the realms around them.' },
    { title: 'Clear one, another rises', target: () => vis('#inspect'), text: 'A fallen camp is replaced at once nearby. Camps near ' + CN() + ' stay beatable.' },
    { title: 'Fledgling camps', target: () => vis('#inspect'), text: 'A few <b>Fledgling Camps</b> (Lv 1–5) always remain.' },
    { title: 'The highest camp you can take', enter: () => { UI.sel = null; renderInspect(); if (!el('#modalCard .xpgrid')) openExped(); }, target: () => vis('#modalCard .xprule') || vis('#modalCard .xpgrid'), text: 'Auto-expeditions go for the <b>highest camp</b> your commanders can beat at your odds.', final: true },
  ];
  const CF_T = [
    { title: 'Find a camp', enter: () => { closeModal(); const p = el('#cfPop'); if (p) p.classList.add('hidden'); }, target: () => vis('#cfBtn'), text: 'Finds a marauder camp of any level.' },
    { title: 'Pick a level', enter: () => { const p = el('#cfPop'); if (p && p.classList.contains('hidden')) CampFinder.open(); }, target: () => vis('#cfPop'), text: 'Pick a level. It shows how many you\'ve explored and the highest you beat comfortably.' },
    { title: 'Take me there', target: () => vis('#cfPop [data-cf=go]') || vis('#cfPop'), text: 'Flies to one; if none is explored, one rises. The <b>Skywatch Spire</b> widens what you see.', final: true, done: () => { const p = el('#cfPop'); if (p) p.classList.add('hidden'); } },
  ];
  const XPC_T = [
    { title: 'Who goes on expeditions', enter: () => { if (!el('#modalCard .xpcmds')) { ensureExped().auto = true; ensureExped().mode = 'camps'; openExped(); } }, target: () => vis('#modalCard .xpcmds'), text: 'Tap a face to leave a commander out. New commanders join the list. <b>Clear</b> empties it.' },
    { title: 'Who gets raised first', target: () => vis('#modalCard .xpcmds .cpol'), text: '<b>Raise my best</b> levels your top commanders first, <b>Lowest level first</b> evens the roster, <b>Strongest first</b> clears fastest.', final: true },
  ];
  const XPAWAY_T = [
    { title: 'Expeditions while you are away', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped'), text: 'Auto-expeditions keep running while you\'re away, up to 12 hours.' },
    { title: 'The catch-up screen', target: () => card('.cexped'), text: 'A short catch-up screen runs when you return, then one summary.' },
    { title: 'The away report', enter: () => { if (!el('#modalCard .xpgrid')) openExped(); }, target: () => vis('#modalCard .clog') || vis('#modalCard .xpgrid'), text: 'Each march keeps its real time; <b>☾ While you were away</b> sums it up.', final: true, done: () => closeModal() },
  ];
  const TWOCMD_T = [
    { title: 'Two commanders on every march', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped') || vis('#tabBody'), text: 'Every march needs a leader and a second, who adds half their Leadership. <b>★ Best</b> fills both.' },
    { title: 'When commanders run short', target: () => card('.cexped') || vis('#tabBody'), text: 'If fewer than two are free, the march waits.', final: true },
  ];
  const harvOpen = () => { closeModal(); setTab('cmd'); const c = G.cmds.find(x => typeof isHarvester === 'function' && isHarvester(cmdDef(x.id))); if (c) openCmd(c.id); };
  const legOpen = () => { closeModal(); setTab('cmd'); const c = G.cmds.find(x => (cmdDef(x.id) || {}).rarity === 4); if (c) { const d = cmdDef(c.id); openCmd(c.id); UI.cdet.tree = d.trees.includes('steward') ? 'steward' : d.trees[0]; renderCmd(); } };
  const nearRival = () => { const p = player(); return ais().filter(k => !k.fallen).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0]; };
  const WIDE_T = [
    { title: 'The realm map', enter: () => { closeModal(); if (UI.inCity && window.City3D) City3D.exit(); R.cam.tx = WORLD / 2; R.cam.ty = WORLD / 2; R.cam.tz = .07; }, target: () => vis('#world'), text: 'Zoom out to see the whole realm. Press <b>H</b> to fly home.' },
    { title: 'Rival cities', enter: () => { const k = nearRival(); if (k) { R.cam.tx = k.x; R.cam.ty = k.y; R.cam.tz = .9; } }, target: () => { const k = nearRival(); return k ? mapPt(k.x, k.y, 60) : vis('#world'); }, text: 'Every faction holds several cities, each its own rival with a ruler and nation. A faction\'s cities are allies.' },
    { title: 'Long roads', enter: () => { const p = player(); R.cam.tx = p.x; R.cam.ty = p.y; R.cam.tz = 1.2; }, target: () => { const p = player(); return mapPt(p.x, p.y, 54); }, text: 'The longer the road, the faster a march moves.' },
    { title: 'The Skywatch Spire', enter: () => { closeModal(); setTab('city'); }, target: () => vis('#tabBody'), text: 'Each level widens your sight. Rival cities and their plans show within its <b>watch range</b>.', final: true },
  ];
  const PHONE_T = [
    { title: 'The bottom bar', enter: () => { closeModal(); if (window.Mobile) Mobile.closeSheet(); }, target: () => vis('#panel .tabs'), text: 'Tap a tab to open it. Tap it again, or the map, to close it.' },
    { title: 'Map tools', enter: () => { if (window.Mobile) Mobile.closeSheet(); }, target: () => vis('#lensbar'), text: '<b>⌂</b> flies home. Tap the lens to change it; the finders search for camps and deposits.' },
    { title: 'Fingers', target: () => vis('#world'), text: 'One finger pans, two pinch to zoom. In the city, two fingers also twist the view. Double-tap your castle to walk in.' },
    { title: 'Full-screen pages', target: () => vis('#world'), text: 'Talents and the Research Atlas open full screen. The switch at the top changes view; <b>‹ Back</b> or <b>✕</b> leaves.', final: true },
  ];
  const RSORT_T = [
    { title: 'Sort your roster', enter: () => { closeModal(); UI.csub = 'roster'; setTab('cmd'); }, target: () => card('.rsort') || vis('#tabBody'), text: '<b>Sort</b> by rarity, level, stars, Leadership and more. Your choice is remembered.' },
    { title: 'Sort and filter together', target: () => card('.rfilt') || vis('#tabBody'), text: 'Combine it with the troop-line chips: <b>Cavalry</b> by <b>Level</b>, say.', final: true },
  ];
  const LOCK_T = [
    { title: 'Not yet recruited', enter: () => { closeModal(); UI.csub = 'roster'; UI.rfilt = 'all'; UI.rlock = true; setTab('cmd'); renderPanel(true); }, target: () => vis('.lkhead') || vis('#tabBody'), text: 'Every commander you don\'t have yet sits below your roster, greyed. <b>Hide</b> folds the list away.' },
    { title: 'Preview one', target: () => vis('.lktile') || vis('#tabBody'), text: 'Tap one to see their line, duty, signature and <b>how to recruit</b> them, with your progress.', final: true },
  ];
  const ARMORY_T = [
    { title: 'The Armory', enter: () => { closeBench(); closeModal(); openArmory('all'); }, target: () => vis('#armoryChip') || vis('#armory .ar-head'), text: '<b>⛨ Armory</b> in the top bar holds every piece you own.' },
    { title: 'Find a piece', target: () => vis('#armory .ar-slots') || vis('#armory'), text: 'Filter by slot. The coloured bar counts each rarity; tap a colour to show only that one.' },
    { title: 'Lock', target: () => vis('#armory .ar-lk') || vis('#armory .ar-grid') || vis('#armory'), text: '🔒 keeps a piece safe from bulk salvage, bulk uncraft and auto-salvage.' },
    { title: 'Clear out', target: () => vis('#armory .ar-tools') || vis('#armory'), text: '<b>Salvage</b> and <b>⟲ Uncraft</b> act on every spare, unlocked piece shown.' },
    { title: 'Auto-salvage', enter: () => { AR.openRules = true; openArmory(); }, target: () => vis('#armory .ar-auto') || vis('#armory'), text: 'Tick rarities, Legendary included, and new camp and Forge pieces of those rarities are salvaged as they arrive.', final: true, done: () => closeArmory() },
  ];
  const UNCRAFT_T = [
    { title: 'Uncraft', enter: () => { closeBench(); closeModal(); studioPane('gear')(); }, target: () => vis('#cstudio [data-cs=uncraft]') || vis('#cstudio .cs-right') || vis('#cstudio'), text: 'A crafted piece nobody wears can go back into the <b>materials and gold</b> it cost, reforging included.' },
    { title: 'All at once', target: () => vis('#cstudio [data-cs=uncraftall]') || vis('#cstudio .cs-right') || vis('#cstudio'), text: '<b>⟲ Uncraft</b> beside the auto-equip buttons does every unworn crafted piece of the slot you are viewing.', final: true, done: () => closeStudio() },
  ];
  const PAIRBEST_T = [
    { title: 'The best pair, by battle', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped') || vis('#tabBody'), text: '<b>★ Best</b> picks the pair that wins the most simulated battles against the camp.' },
    { title: 'Strongest first', target: () => card('.cexped') || vis('#tabBody'), text: '<b>Strongest first</b> does the same. <b>Raise my best</b> and <b>Lowest level first</b> pair the commanders being raised.', final: true },
  ];
  const HARVSIG_T = [
    { title: "Gatherers' signatures", enter: harvOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard') || vis('#tabBody'), text: 'Gatherers have a <b>gathering signature</b>: faster gathering, more load, or a <b>Bonus haul</b>.' },
    { title: 'The Bonus haul', enter: harvOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard') || vis('#tabBody'), text: 'A <b>Bonus haul</b> may bring home half as much again. Full for the leader, half for the second.', final: true },
  ];
  const LEGROAD_T = [
    { title: 'Legendary roads', enter: legOpen, target: () => vis('#modalCard .jguide') || vis('#modalCard') || vis('#tabBody'), text: 'Legendaries walk <b>their own version</b> of each road: every stop worth half as much again, and a stronger Summit.' },
    { title: 'The Legendary Harvest Road', enter: legOpen, target: () => vis('#modalCard .jguide') || vis('#modalCard') || vis('#tabBody'), text: 'On their Harvest Road, battle stops become <b>gathering</b> stops.', final: true },
  ];
  const ALTARJOIN_T = [
    { title: 'Epic and Legendary calls', enter: () => { closeModal(); UI.csub = 'altar'; setTab('cmd'); }, target: () => card('.altar') || vis('#tabBody'), text: 'An Epic or Legendary call of a commander you lack <b>joins outright</b>.' },
    { title: 'Fragments', target: () => vis('#tabBody .odds') || card('.altar'), text: 'Other calls bring <b>fragments</b>: 10 recruit, more raise <b>stars</b>.', final: true },
  ];
  const CNAME_T = [
    { title: 'Your city\'s name', enter: () => { closeModal(); setTab('city'); }, target: () => vis('[data-cn=open]'), text: 'At <b>City Level 3</b> you name your city.' },
    { title: 'Rename any time', target: () => vis('[data-cn=open]'), text: 'Tap ✎ to rename it any time.', final: true },
  ];
  const SETTLE_T = [
    { title: 'Your settlements', enter: () => { const p = G.world && G.world.provs.find(q => q.owner === 'you' && !q.seat); if (p) openSettle(p.id); }, target: () => vis('#modalCard .stwin'), text: 'Each province you hold is a <b>settlement</b>, with Development (1–5) and Fortifications (0–3).' },
    { title: 'What it does for you', target: () => vis('#modalCard .stwin .kv') || vis('#modalCard .stwin'), text: 'It adds to your realm\'s production, keeps a garrison and slows sieges.' },
    { title: 'Develop and fortify take time', target: () => vis('#modalCard .stcard') || vis('#modalCard .stwin'), text: 'Each card shows what the next level changes, its cost and time. Cancelling refunds everything.', final: true, done: () => closeModal() },
  ];
  const BAND_T = [
    { title: 'Six marauder bands', enter: () => { closeModal(); const c = G.camps.find(c => c.band); if (c) { UI.sel = { kind: 'camp', id: c.id }; R.cam.tx = c.x; R.cam.ty = c.y; renderInspect(); } }, target: () => vis('#inspect .bandcard') || vis('#inspect'), text: 'Every camp belongs to a band: 🐺 Wolves, 👺 Goblins, 👹 Orcs, 🪓 Barbarians, 🏴 Raiders or the 💀 Ashen Cult.' },
    { title: 'Know your enemy', target: () => vis('#inspect .bandcard') || vis('#inspect'), text: 'Each has its own troops and a <b>weakness</b>: bring more of that line.' },
    { title: 'Chests', target: () => vis('#inspect .bandcard') || vis('#inspect'), text: 'Every win opens a chest: 📦 Wooden, 🧰 Iron, 💰 Gold or the rare 🔥 Ember.' },
    { title: 'Lead by hand', target: () => vis('#inspect'), text: 'Commanders earn <b>15% more XP</b> in fights you send by hand.', final: true },
  ];
  const DEEDS_T = [
    { title: 'More than buildings', enter: () => { closeModal(); UI.tab = 'city'; UI.citysub = 'home'; renderPanel(true); }, target: () => vis('.cgate') || vis('#panel'), text: 'To enter a new Age the Keep also needs an <b>army</b>, <b>research</b> and <b>camps beaten</b>.' },
    { title: 'Inside an Age', target: () => vis('.cgate') || vis('#panel'), text: 'They\'re asked only at an Age\'s door; in between, buildings alone raise the Keep.', final: true },
  ];
  const SCOUT_T = [
    { title: 'Scout a rival', enter: () => { closeModal(); const k = G.kingdoms.find(k => k.kind === 'city' && k.id !== 'you' && !k.fallen); if (k) { UI.sel = { kind: 'city', id: k.id }; R.cam.tx = k.x; R.cam.ty = k.y; renderInspect(); } }, target: () => vis('#inspect .scoutbox') || vis('#inspect'), text: 'With a <b>Skywatch Spire</b>, send scouts to any rival city for a little gold.' },
    { title: 'The report', target: () => vis('#inspect .scoutbox') || vis('#inspect'), text: 'Troops, <b>thinnest line</b>, stores, and how your best march compares. Reports age.', final: true },
  ];
  const DOCK_T = [
    { title: 'Build from inside the city', enter: () => { closeModal(); if (!City3D.active) { UI.sel = { kind: 'city', id: 'you' }; renderInspect(); const b = document.querySelector('[data-act=enterCity]'); if (b) b.click(); } setTimeout(() => CityBuild.open(), 400); }, target: () => vis('#cbDock') || vis('#cityBar'), text: '<b>🔨 Build</b> (or <b>U</b>) opens building cards. <b>Ready now</b> shows what you can start.' },
    { title: 'Find it on the ground', target: () => vis('#cbDock .cbk') || vis('#cbDock'), text: 'Tap a card to fly to that building.', final: true, done: () => CityBuild.close() },
  ];
  const GEAR_T = [
    { title: 'Equipment', enter: () => { closeBench(); closeModal(); setTab('cmd'); UI.csub = 'roster'; renderPanel(true); }, target: () => vis('.cb2open') || vis('#panel'), text: 'Four slots: <b>weapon</b>, <b>armor</b>, <b>helm</b> and <b>standard</b>. Gear adds to every battle, plus a little <b>Leadership</b>.' },
    { title: 'Where gear comes from', target: () => vis('.cb2open') || vis('#panel'), text: 'From camps, chests and the Forge. Rarer is stronger; <b>sets</b> add bonuses at 2 and 4 pieces.' },
    { title: 'Materials', enter: () => openBench('armor'), target: () => vis('#craftBench .cb2-mats') || vis('#craftBench'), text: 'Each band leaves its own <b>material</b>. Salvaging gear gives some back.' },
    { title: 'Crafting', target: () => vis('#craftBench .cb2-odds') || vis('#craftBench'), text: 'Add up to 10 materials; the bar shows your odds. Three or more of one kind steer toward its set.' },
    { title: 'Craft all', target: () => vis('#craftBench [data-cb2=all]') || vis('#craftBench'), text: '<b>⚡ Craft all</b> uses your best materials first, ten at a time, until materials or gold run out. <b>✦ Any</b> picks the slot you have least of.' },
    { title: 'Wear it', target: () => vis('#craftBench [data-cb2=craft]') || vis('#craftBench'), text: 'Equip it in the Studio\'s <b>Armory</b>, and reforge it there.', done: () => closeBench() },
    { title: 'Auto-equip', enter: () => closeBench(), target: () => vis('.gearall') || vis('.cb2open') || vis('#panel'), text: '<b>Auto-equip all</b> gives each commander their best gear, strongest first, and prefers full sets. Each commander\'s Equipment has its own Auto-equip and Unequip all.' },
    { title: 'One wearer at a time', target: () => vis('.cb2open') || vis('#panel'), text: 'A piece is worn by one commander at a time.', final: true },
  ];
  const rto = (v, sel) => () => { closeModal(); rtOpen(v, sel === undefined ? null : sel); };
  const RTAL_T = [
    { title: 'Realm Talents', enter: rto('economy'), target: () => vis('#rtv .rtv-tabs'), text: 'Five lands, one per discipline. The number on each is the points spent there; a gold dot means something can be learned.' },
    { title: 'Roads upward', enter: rto('economy', 'e_seal'), target: () => vis('#rtv [data-rt=sel][data-id=e_seal]'), text: 'Talents climb from the bottom. Every 3 points spent in a land opens the next depth. Lit roads are learned.' },
    { title: 'Reading a talent', target: () => vis('#rtv .rtv-side'), text: 'Effect, requirements, the combinations it belongs to, and what it has done for you so far. <b>Learn</b> spends points at once.' },
    { title: 'Plan first', target: () => vis('#rtv [data-rt=plan]'), text: '<b>Plan</b> lets you try a build without spending: undo, redo, compare, then commit it as a whole.' },
    { title: 'The Crossroads', enter: rto('cross'), target: () => vis('#rtv .rtv-stage'), text: 'Talents between two disciplines open with 15 points in each. Three rarer ones sit in the middle.' },
    { title: 'Hidden talents', enter: rto('journal'), target: () => vis('#rtv .rtv-stage'), text: 'Some talents are found by playing, not bought. The Journal whispers clues as you draw near, and remembers finds across realms.' },
    { title: 'Your title', enter: rto('build'), target: () => vis('#rtv .rtv-side'), text: 'How you build earns a title. Saved builds and share codes live here. One full respec a day is free.', final: true, done: () => rtClose() },
  ];
  const JOURNEY_T = [
    { title: 'The Wayfarer\'s Road', enter: () => { closeModal(); openJourney(); }, target: () => vis('#journey .jroad') || vis('#journey'), text: 'A road of <b>48 stops</b>. Each step costs a <b>🥾 Waystone</b>.' },
    { title: 'Waystones', target: () => vis('#journey [data-jy=travel]') || vis('#journey'), text: 'Earned by building, research, gathering and tasks. Hold up to 40.' },
    { title: 'Crossroads', target: () => vis('#journey .jroad') || vis('#journey'), text: 'At a crossroads: the <b>⛰ High Road</b> (fights, treasure) or the <b>🌾 Low Road</b> (shrines, traders).' },
    { title: 'Encounters', target: () => vis('#journey') , text: 'A commander fights alone; the odds show before you roll.' },
    { title: 'Only on the Road', target: () => vis('#journey .jwhere') || vis('#journey'), text: 'Speedups, the <b>Wayfarer set</b>, and a <b>Pilgrim\'s Crown</b> for finishing.', final: true, done: () => closeJourney() },
  ];
  const SPACE_T = [
    { title: 'Reach for the stars', enter: () => setTab('fleet'), target: () => vis('#tabBody [data-act=build][data-id=spaceport]') || vis('.tabs [data-tab=fleet]'), text: 'Build the <b>Astral Spaceport</b> in the <b>Fleet</b> tab.', wait: () => G.b.spaceport > 0 || (G.q.build && G.q.build.id === 'spaceport'), done: () => hurry('build', 3) },
    { title: 'Raising the Spaceport', target: () => vis('#tabBody .card'), text: 'Higher levels unlock bigger hulls.', wait: () => { hurry('build', 3); return G.b.spaceport > 0; } },
    { title: 'Your first ship', enter: () => setTab('fleet'), target: () => vis('#tabBody [data-act=buildShip][data-id=shuttle]'), text: 'Build a <b>Shuttle</b> to mine <span class="metal">◈</span> starmetal.', wait: () => !!G.q.ship || G.space.ships.length > 0, done: () => hurry('ship', 3) },
    { title: 'Launch', target: () => vis('#tabBody .card'), text: 'Once it launches, fit modules with <b>⚙ Fit</b>.', wait: () => { hurry('ship', 3); return G.space.ships.length > 0; } },
    { title: 'The star map', target: () => vis('#starBtn'), text: 'Press <b>Star Map</b>.', wait: space },
    { title: 'The Ashen Expanse', target: () => vis('#spaceCard'), text: 'Left-drag to turn, right-drag to pan, scroll to zoom. Gold lanes are jumps you can make.' },
    { title: 'Start a mining run', enter: () => window.Starmap && Starmap.select('body', 'aurelbelt'), target: () => vis('#spaceCard [data-sa=mine]') || vis('#spaceCard'), text: 'Press <b>⛏ Mining Run</b>: mine, haul home, repeat.', wait: () => G.space.ships.some(s => s.status === 'travel' || s.status === 'mining') },
    { title: 'Take the helm', target: () => vis('#spaceBar [data-s=cockpit]'), text: 'Press <b>◉ Cockpit</b> (or <b>C</b>) to ride along. Esc leaves.', wait: () => window.Starmap && !!Starmap.cockpit, next: 'Skip this step' , final: true },
  ];
  const HEAL_T = [
    { title: 'The Healing Halls', enter: () => { closeModal(); setTab('army'); UI.asub = 'heal'; renderPanel(true); }, target: () => vis('.armynav [data-asub=heal]') || vis('.armynav'), text: 'The <b>✚ Healing</b> sub-tab. Its badge counts your wounded.' },
    { title: 'Beds and healing', target: () => card('#tabBody .card') || vis('#tabBody'), text: 'Fallen troops are <b>wounded</b> while beds last, and heal for free. More levels, more beds.', final: true },
  ];
  const SLOTS_T = [
    { title: 'March slots', enter: () => { closeModal(); setTab('army'); UI.asub = 'field'; renderPanel(true); }, target: () => vis('#tabBody .sect') || vis('#tabBody'), text: 'The <b>Field Armies</b> header shows armies out and slots free.' },
    { title: 'More with each Age', target: () => vis('#tabBody .sect') || vis('#tabBody'), text: 'You start with <b>2</b>; each Age adds one, up to <b>6</b>.', final: true },
  ];
  const ROSTER_T = [
    { title: 'Every commander has a duty', enter: sigOpen, target: () => card('.cduty') || vis('#modalCard'), text: 'A <b>duty</b> is a commander\'s job: Foragers gather faster, Wardens hold the wall. Full when leading, half as second.' },
    { title: 'Specialists', enter: sigOpen, target: () => vis('#modalCard'), text: 'Duties make the humble useful: a Common Forager can outgather a Legendary warlord.' },
    { title: 'Roads grow with rarity', enter: sigOpen, target: () => vis('#jscroll') || vis('#modalCard'), text: 'Common roads run 2 Acts, up to 6 for Legendary. Rare and up also open the first Act of a second road.' },
    { title: 'Max it, then move on', enter: sigOpen, target: () => vis('#jscroll') || vis('#modalCard'), text: 'A stop opens only when the one below it is maxed.' },
    { title: 'Ascension and Mythic', enter: sigOpen, target: () => vis('#jscroll') || vis('#modalCard'), text: 'Epic Act V ends in an <b>Ascension</b>; Legendary Act VI in a <b>Mythic</b> stop.', final: true, done: closeModal },
  ];
  const NODES_T = [
    { title: 'Deposit levels', enter: () => { closeModal(); if (window.NodeFinder) NodeFinder.close(); }, target: () => vis('#nfBtn'), text: 'Deposits run <b>Lv 1–100</b>; higher ones hold more. You can gather up to your City Level.' },
    { title: 'Find a deposit', enter: () => { if (window.NodeFinder) NodeFinder.open(); }, target: () => vis('#nfPop') || vis('#nfBtn'), text: 'Pick a resource and a level to fly to a free deposit.' },
    { title: 'Auto-gathering', target: () => vis('#nfPop') || vis('#nfBtn'), text: 'Auto-gathering sends the trip that brings home the most per second.', final: true, done: () => window.NodeFinder && NodeFinder.close() },
  ];
  const RAID_T = [
    { title: 'An army is coming', target: () => vis('#raidTag.on') || vis('#raidGlow'), text: 'Red edges and this tag: an army is marching on ' + CN() + '.' },
    { title: 'Get ready', target: () => vis('#raidTag.on') || vis('#raidGlow'), text: 'Tap it for the garrison and the Oracle\'s odds.', final: true },
  ];
  const LEAD_T = [
    { title: 'Leadership', enter: () => { closeModal(); setTab('cmd'); const c = G.cmds.slice().sort((a, b) => leadCap(b.id) - leadCap(a.id))[0]; if (c) openCmd(c.id); }, target: () => card('.leadcard') || vis('#modalCard'), text: '<b>Leadership</b> caps the troops a commander leads. It grows with level, stars, rarity, ascension and gear.' },
    { title: 'Two commanders', target: () => card('.leadcard') || vis('#modalCard'), text: 'A second commander adds <b>half</b> of theirs.' },
    { title: 'On the dispatch screen', target: () => card('.leadcard') || vis('#modalCard'), text: 'The march screen\'s bar shows how full a march is.', final: true },
  ];
  const RELICS_T = [
    { title: 'Relics of the Reach', enter: () => { closeModal(); UI.wl.view = 'relics'; setTab('reports'); }, target: () => card('.reliqhead'), text: 'Camps sometimes turn up a <b>relic</b>. Stronger camps, better odds.' },
    { title: 'Kept forever', target: () => card('.reliqgrid') || card('.reliqhead'), text: 'Each gives a <b>permanent bonus</b>; duplicates become Ember Sigils.' },
    { title: 'Caches', target: () => card('.reliqhead'), text: 'Some camps hide a cache of Sigils instead.', final: true },
  ];
  const LEDGER = [
    { title: 'The War Ledger', enter: () => { closeModal(); UI.wl.view = 'ledger'; setTab('reports'); }, target: () => card('.wltrend') || card('[data-wlv]'), text: 'Your last 250 camp fights; the top card sums up recent results.' },
    { title: 'Keeps happening', target: () => card('.wltrend') || card('[data-wlv]'), text: 'Recurring problems, each with its fix.' },
    { title: 'One fight, three notes', target: () => card('.wlrow') || card('[data-wlv]'), text: 'Tap a fight for what decided it and the full replay.', final: true },
  ];
  const rlOpen = () => { closeModal(); UI.wl.view = 'realm'; setTab('reports'); };
  const REALMLOG_T = [
    { title: 'Realm battles', enter: rlOpen, target: () => card('.rltot') || card('[data-wlv=realm]'), text: 'Every battle with another realm: attacks on ' + CN() + ', your sieges, field battles.' },
    { title: 'Against each realm', enter: rlOpen, target: () => card('.rlrealms') || card('[data-wlv=realm]'), text: 'Your record against each realm. Tap a row to filter.' },
    { title: 'One battle', enter: rlOpen, target: () => card('.rlrow') || card('[data-wlv=realm]'), text: 'Tap a battle for both sides, the plunder and the replay.', final: true },
  ];
  const NATION = [
    { title: 'Your nation', enter: () => { closeModal(); setTab('city'); }, target: () => card('.nline') || card('[data-natopen]'), text: 'Your people descend from one of <b>fifteen nations</b>. Green chips are strengths, red ones weaknesses.' },
    { title: 'Power curves', target: () => card('.nline') || card('[data-natopen]'), text: 'Some nations peak <b>early</b>, some <b>late</b>, some stay <b>steady</b>. All are worth the same in total.' },
    { title: 'Reputation and your founder', target: () => card('.nline') || card('[data-natopen]'), text: '<b>Feared</b> nations start colder with rivals, <b>trusted</b> ones warmer. Your founder is an <b>Epic</b> commander only your nation has.', final: true },
  ];
  const DEFENSE = [
    { title: 'Defending ' + CN() + '', enter: () => { closeModal(); setTab('city'); }, target: () => card('.cvault'), text: 'What raiders can <b>never</b> take. Hover a number for the split.' },
    { title: 'Newcomer\'s Peace', target: () => vis('[data-peace]') ? card('[data-peace]', 'div') : card('.cityhero'), text: 'No rival attacks during the <b>Founding Era</b> (to City Level 11, at least two days). <b>Lift early</b> ends it.' },
    { title: 'The Royal Vault', target: () => card('.cvault'), text: 'The <b>Royal Vault</b> shelters more and pays interest. A siege can breach it; it mends over time.' },
    { title: 'The wounded', target: () => card('.cvault'), text: 'Fallen defenders go to the <b>Healing Halls</b> while beds last.', final: true },
  ];
  const EXPED = [
    { title: 'Expeditions on autopilot', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped'), text: 'Armies farm camps or gather on their own, march after march. Press <b>Set up</b>.' },
    { title: 'Camps or gathering', enter: xpOpen, target: () => vis('#modalCard .cpol'), text: '<b>Farm marauder camps</b> or <b>Gather resources</b>.' },
    { title: 'How many, how long', enter: xpOpen, target: () => vis('#modalCard .xpgrid'), text: 'How many marches at once, for how long, how many troops stay home, and the odds the Oracle needs.' },
    { title: 'Autopilot or your own orders', enter: xpOpen, target: () => vis('#modalCard [data-xp=auto]'), text: '<b>Autopilot</b> picks commanders and the smallest force that wins. Off, you set every march.' },
    { title: 'Start, and ask the Oracle', enter: xpOpen, target: () => vis('#modalCard [data-xp=toggle]'), text: '<b>Start</b> sends the first march. Marches pause while an enemy marches on ' + CN() + '.', final: true, done: () => closeModal() },
  ];
  const svOpen = () => { if (!el('#modalCard .svprot')) openSaves(); };
  const SAVES = [
    { title: 'Your saves are protected', enter: svOpen, target: () => card('#modalCard .svprot'), text: '<b>☰ Menu</b> opens this. Every save is checked, and two copies are kept.' },
    { title: 'Backups', enter: svOpen, target: () => vis('#modalCard [data-sv=backups]'), text: '<b>Backups…</b> lists automatic backups, each with Restore.' },
    { title: 'Export', enter: svOpen, target: () => vis('#modalCard [data-sv=export]'), text: '<b>Export</b> downloads this game as one file.' },
    { title: 'Import', enter: svOpen, target: () => vis('#modalCard [data-sv=import]'), text: '<b>Import</b> adds an exported game as a new one.' },
    { title: 'A save file on your computer', enter: svOpen, target: () => card('#modalCard .svfile', '.svfile'), text: '<b>Keep a save file…</b> (Chrome, Edge) keeps a file on your computer up to date.' },
    { title: 'Copies on disk', enter: svOpen, target: () => card('#modalCard .svdisk', '.svdisk'), text: 'Copies also go to a folder on your computer. The tick box turns that off.' },
    { title: 'If something goes wrong', enter: svOpen, target: () => vis('#modalCard'), text: 'If a save can\'t open, a recovery screen lists every backup.', final: true, done: () => closeModal() },
  ];
  const clOpen = () => { if (!el('#modalCard .svcloud')) openSaves(); };
  const CLOUD_T = [
    { title: 'Cloud saves', enter: clOpen, target: () => card('#modalCard .svcloud'), text: '<b>Sign in with Google</b> to keep your games in a private folder in your Drive.' },
    { title: 'Play on any device', enter: clOpen, target: () => card('#modalCard .svcloud'), text: 'On another device, sign in and tap <b>Play here</b>.' },
    { title: 'Staying in step', enter: clOpen, target: () => card('#modalCard .svcloud'), text: 'Your game uploads every few minutes. If another device saved newer progress, you choose which to keep.' },
    { title: 'Signing in again', enter: clOpen, target: () => card('#modalCard .svcloud'), text: '<b>☁ Reconnect</b> appears after a restart. <b>Sign out</b> stops syncing.', final: true, done: () => closeModal() },
  ];
  const SB_T = [
    { title: 'The Starborne Campaign', enter: () => setTab('legacy'), target: () => vis('#tabBody .sbcard') || vis('#tabBody'), text: 'Chapters 1–4 are missions: each needs a different fleet.' },
    { title: 'Assign ships', target: () => vis('#tabBody .sbships') || vis('#tabBody .sbcard'), text: 'Tick the ships to send. Ships on a sortie can\'t mine or travel until they return.' },
    { title: 'Hull damage', target: () => vis('#tabBody .sbcard'), text: 'Sorties damage hulls, more on a failure. Damaged ships repair while docked, or at once for starmetal.' },
    { title: 'The boss', target: () => vis('#tabBody .sbphases') || vis('#tabBody .sbcard'), text: 'Chapter 4 has three phases. Phases won stay won. Recon in chapter 2 reveals the strong one; pick the tactic for it.' },
    { title: 'Choices and charts', target: () => vis('#tabBody .sbcard'), text: 'Each chapter ends with a lasting choice. From chapter 5, a chapter needs its star system charted.', final: true },
  ];
  const TOURS = {
    intro: { name: 'First steps', icon: '✦', desc: 'Economy, army, battle, diplomacy and your city.', steps: INTRO },
    city: { name: 'Building a civilization', icon: '♜', desc: 'Ages, the inspector, planning and the administrator.', steps: CITY, when: () => UI.tab === 'city' && !city() && G.b.keep >= 2 },
    atlas: { name: 'The Research Atlas', icon: '✦', desc: 'Technologies, research plans and scholars.', steps: ATLAS, when: () => !!el('#atlas') },
    realms: { name: 'The living Reach', icon: '⚑', desc: 'Lenses, the Court, dossiers, markets and the Chronicle.', steps: REALMS, when: () => UI.tab === 'realms' },
    studio: { name: 'The Commander Studio', icon: '⚔', desc: 'Talent roads, planning, simulation and gear.', steps: STUDIO, when: () => !!el('#cstudio') },
    muster: { name: 'Auto-training and the garrison', icon: '⚒', desc: 'Auto-training, promotion and the garrison.', steps: MUSTER, when: () => UI.tab === 'army' && UI.asub === 'train' && !!el('.cmuster') },
    districts: { name: 'Buildings by City Level', icon: '⚖', desc: 'Buildings that open as you grow.', steps: DISTRICTS_T, when: () => UI.tab === 'city' },
    speedups: { name: 'Speedups', icon: '⏩', desc: 'Cutting time off construction and research.', steps: SPEED_T, when: () => UI.tab === 'city' && !!el('.spdcard') },
    signature: { name: 'Signature abilities', icon: '✦', desc: 'Each commander\'s own move.', steps: SIG_TOUR, when: () => !!el('#modalCard .abil.sig') },
    nationunit: { name: 'Nation unit', icon: '⚔', desc: 'Your nation\'s own troop.', steps: NUNIT_T, when: () => !!el('.natunit') },
    wallcmd: { name: 'Wall commanders and the shield', icon: '⛨', desc: 'Wall posts and the 3-day shield.', steps: WALLCMD_T, when: () => !!el('#modalCard .wallcmd') },
    firstloss: { name: 'After a defeat at home', icon: '🏚', desc: 'Losses, the wounded and what to do next.', steps: FIRSTLOSS_T, when: () => !!el('.flmodal') },
    camps: { name: 'Marauder camps', icon: '⛺', desc: 'Camp levels, respawns and expedition targets.', steps: CAMPS_T, when: () => G.camps.some(c => c.lvl > 1) && (G.prog && G.prog.campWins > 0 || (G.reports || []).some(r => r.youAtk && /Camp/.test(r.title || ''))) },
    campfinder: { name: 'Find a camp', icon: '⛺', desc: 'Find a camp of any level.', steps: CF_T, when: () => !!el('#cfBtn') && G.b.keep >= 3 },
    xpcmds: { name: 'Commanders on expeditions', icon: '⚙', desc: 'Who Auto-expeditions send.', steps: XPC_T, when: () => !!el('#modalCard .xpcmds') },
    phone: { name: 'Playing on a phone', icon: '📱', desc: 'The bottom bar, map tools and gestures.', steps: PHONE_T, when: () => !UI.inCity && !!(window.Mobile && Mobile.on) },
    widerealm: { name: 'The realm map', icon: '🗺', desc: 'Zooming out, rival cities, long roads and the Spire.', steps: WIDE_T, when: () => !UI.inCity },
    armory: { name: 'The Armory', icon: '⛨', desc: 'All your gear, and auto-salvage.', steps: ARMORY_T, when: () => gearState().items.length >= 3 },
    uncraft: { name: 'Uncrafting', icon: '⟲', desc: 'Crafted gear back into materials.', steps: UNCRAFT_T, when: () => gearState().items.some(i => i.crafted) },
    rlocked: { name: 'Commanders to find', icon: '🔒', desc: 'Previewing commanders you don\'t have yet.', steps: LOCK_T, when: () => UI.tab === 'cmd' && G.cmds.length < COMMANDERS.length },
    rostersort: { name: 'Sorting the roster', icon: '⇅', desc: 'Sorting your commanders.', steps: RSORT_T, when: () => G.cmds.length >= 2 && UI.tab === 'cmd' },
    pairbest: { name: 'The best pair, by battle', icon: '★', desc: 'How ★ Best picks a pair.', steps: PAIRBEST_T, when: () => G.cmds.length >= 3 && UI.tab === 'army' },
    harvestsig: { name: "Gatherers' signatures", icon: '⛏', desc: 'Gathering signatures and the Bonus haul.', steps: HARVSIG_T, when: () => G.cmds.some(c => typeof isHarvester === 'function' && isHarvester(cmdDef(c.id))) && UI.tab === 'cmd' },
    legendroads: { name: 'Legendary roads', icon: '✦', desc: 'Legendary versions of each road.', steps: LEGROAD_T, when: () => G.cmds.some(c => (cmdDef(c.id) || {}).rarity === 4) && UI.tab === 'cmd' },
    altarjoin: { name: 'Epic and Legendary calls', icon: '✦', desc: 'Who joins outright, and fragments.', steps: ALTARJOIN_T, when: () => UI.tab === 'cmd' && UI.csub === 'altar' },
    twocmd: { name: 'Two commanders on every march', icon: '⚔', desc: 'A leader and a second.', steps: TWOCMD_T, when: () => G.cmds.length >= 2 && UI.tab === 'army' },
    xpaway: { name: 'Expeditions while you are away', icon: '☾', desc: 'Expeditions while you are away.', steps: XPAWAY_T, when: () => !!(G.exped && G.exped.on) },
    cityname: { name: 'Your city\'s name', icon: '✎', desc: 'Naming your city.', steps: CNAME_T, when: () => !!(G.prog && G.prog.cityNamed) && UI.tab === 'city' },
    settle: { name: 'Settlements', icon: '⌂', desc: 'Provinces, development and walls.', steps: SETTLE_T, when: () => !!(G.world && G.world.provs.some(q => q.owner === 'you' && !q.seat)) },
    bands: { name: 'Marauder bands and chests', icon: '🐺', desc: 'Six bands and their chests.', steps: BAND_T, when: () => UI.sel && UI.sel.kind === 'camp' && G.camps.some(c => c.band) },
    deeds: { name: 'Keep prerequisites', icon: '♜', desc: 'What the Keep needs for each Age.', steps: DEEDS_T, when: () => G.b.keep >= 6 },
    scout: { name: 'Scouting', icon: '🔭', desc: 'Reports on rival cities.', steps: SCOUT_T, when: () => (G.b.watchtower || 0) >= 1 },
    dock: { name: 'Building inside the city', icon: '🔨', desc: 'Building from inside the walls.', steps: DOCK_T, when: () => !!City3D.active },
    gear: { name: 'Equipment and crafting', icon: '⚒', desc: 'Gear, materials and crafting.', steps: GEAR_T, when: () => G.cmds.length >= 1 && (G.prog.stats.campWins || 0) >= 2 },
    rtal: { name: 'Realm Talents', icon: '✧', desc: 'Disciplines, plans and hidden talents.', steps: RTAL_T, when: () => !!document.getElementById('rtv') && !document.getElementById('rtv').hidden },
    journey: { name: 'The Wayfarer\'s Road', icon: '🥾', desc: 'Waystones, crossroads and rewards.', steps: JOURNEY_T, when: () => !!el('#jyBtn') && G.b.keep >= 2 },
    space: { name: 'Into the stars', icon: '⟁', desc: 'The Spaceport, ships and mining.', steps: SPACE_T, when: () => G.b.keep >= SPACEPORT_AT },
    heal: { name: 'The Healing Halls', icon: '✚', desc: 'Wounded troops and beds.', steps: HEAL_T, when: () => UI.tab === 'army' && UI.asub === 'heal' },
    slots: { name: 'March slots', icon: '⚑', desc: 'How many armies can be out.', steps: SLOTS_T, when: () => UI.tab === 'army' && UI.asub === 'field' },
    roster2: { name: 'Duties and talent roads', icon: '✦', desc: 'Duties, road length and Ascension.', steps: ROSTER_T, when: () => G.cmds.length > 0 },
    nodes: { name: 'Gathering deposits', icon: '⛏', desc: 'Deposit levels and auto-gathering.', steps: NODES_T, when: () => !!el('#nfBtn') && G.b.keep >= 3 },
    raidglow: { name: 'Armies marching on you', icon: '⚠', desc: 'The warning for incoming armies.', steps: RAID_T, when: () => !!(window.RaidGlow && RaidGlow.on) },
    leadership: { name: 'Leadership', icon: '⚑', desc: 'Troops per commander.', steps: LEAD_T, when: () => !!el('#modalCard .leadcard') },
    relics: { name: 'Relics of the Reach', icon: '✧', desc: 'Rare finds in camps.', steps: RELICS_T, when: () => UI.tab === 'reports' && UI.wl && UI.wl.view === 'relics' },
    realmlog: { name: 'Realm battles', icon: '⚑', desc: 'Your battles with other realms.', steps: REALMLOG_T, when: () => UI.tab === 'reports' && UI.wl && UI.wl.view === 'realm' && !!el('.rltot') },
    ledger: { name: 'The War Ledger', icon: '⚔', desc: 'Every camp fight and what decided it.', steps: LEDGER, when: () => UI.tab === 'reports' },
    nation: { name: 'Your nation', icon: '⚑', desc: 'Strengths, weaknesses and reputation.', steps: NATION, when: () => UI.tab === 'city' && !city() },
    defense: { name: 'Defending ' + CN() + '', icon: '⛁', desc: 'Peace, the Vault and the wounded.', steps: DEFENSE, when: () => UI.tab === 'city' && !city() && !!el('.cvault') && G.b.keep >= 3 },
    exped: { name: 'Expeditions on autopilot', icon: '⚙', desc: 'Camps or gathering on a loop.', steps: EXPED, when: () => UI.tab === 'army' && UI.asub === 'field' && !!el('.cexped') },
    saves: { name: 'Keeping your realm safe', icon: '💾', desc: 'Backups, export, import and recovery.', steps: SAVES, when: () => !!el('#modalCard .svprot') },
    cloud: { name: 'Cloud saves', icon: '☁', desc: 'Your games in Google Drive.', steps: CLOUD_T, when: () => !!el('#modalCard .svcloud') && typeof Cloud !== 'undefined' && Cloud.configured },
    starborne: { name: 'The Starborne Campaign', icon: '⟁', desc: 'Missions, ship assignment, hull damage, the boss and choices.', steps: SB_T, when: () => UI.tab === 'legacy' && !!el('#tabBody .sbcard') && G.b.keep >= 41 },
    progress: { name: 'Long-term progress', icon: '❦', desc: 'Tasks, chapters and Claim all, realm talents and the Legacy.', steps: PROGRESS, when: () => UI.tab === 'guide' },
  };

  /* ---------- engine: tours, back / skip, resume, first-visit offers ---------- */
  let tour = null, cur = -1, entered = -1, timer = 0, back = false;
  const steps = () => (TOURS[tour] || {}).steps || [];
  function st() {
    G.tut ||= {};
    if (!G.tut.tours) { const old = G.tut; G.tut = { tours: { intro: { done: !!old.done, at: old.stopped != null ? old.stopped : old.i || 0 } }, offered: {} }; }
    G.tut.offered ||= {}; return G.tut;
  }
  const rec = id => (st().tours[id] ||= { done: false, at: 0 });
  function save() { if (tour) { rec(tour).at = cur; st().cur = { id: tour, i: cur }; } }
  function show(i) {
    const S = steps(); cur = i; save();
    const s = S[i]; if (!s) return finish();
    if (entered !== i) { entered = i; try { s.enter && s.enter(); } catch (e) { } }
    el('#tut').classList.remove('hidden'); hideOffer();
    const waiting = s.wait && !back, T = TOURS[tour]; s._shown = textOf(s);
    const dots = S.length <= 14 ? `<div class="tdots">${S.map((_, j) => `<i class="${j < i ? 'd' : j === i ? 'c' : ''}"></i>`).join('')}</div>` : '';
    el('#tutCard').innerHTML = `<div class="row sp"><span class="step">${T.icon} ${T.name} · ${i + 1} / ${S.length}</span><button class="btn ghost xs" data-t="end" title="End this tour (you can resume later)">✕</button></div>
      <div class="h mt">${s.title}</div><p class="small">${(window.Mobile && Mobile.on ? Mobile.words(textOf(s)) : textOf(s))}</p>${waiting ? '<div class="wait">Waiting for you… or skip this step</div>' : ''}${dots}
      <div class="row sp mt" style="gap:6px"><span>${i > 0 ? '<button class="btn ghost sm" data-t="back">‹ Back</button>' : (tour === 'intro' && i === 0 ? '<button class="btn ghost sm" data-t="end">Skip tour</button>' : '')}</span>
      <span class="row" style="gap:6px">${waiting ? '<button class="btn ghost sm" data-t="next">Skip step ›</button>' : `<button class="btn sm" data-t="next">${s.final ? 'Finish' : s.next && !s.wait ? s.next : 'Next ›'}</button>`}</span></div>`;
    position();
  }
  function position() {
    const s = steps()[cur]; if (!s) return;
    let r = null; try { r = s.target ? s.target() : null; } catch (e) { r = null; }
    const spot = el('#tutSpot'), cardEl = el('#tutCard'), cw = 340, ch = cardEl.offsetHeight || 180, pad = 8;
    if (!r) { spot.className = 'none'; Object.assign(spot.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px' }); cardEl.style.left = (innerWidth - cw) / 2 + 'px'; cardEl.style.top = (innerHeight - ch) / 2 + 'px'; if (window.Mobile && Mobile.on) cardEl.style.top = ((parseFloat(getComputedStyle(document.body).getPropertyValue('--sat')) || 0) + 56) + 'px'; return; }
    const big = r.width * r.height > innerWidth * innerHeight * .2;
    spot.className = big ? 'soft' : '';
    Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    let x, y;
    if (big) { x = r.left > innerWidth / 2 ? 16 : innerWidth - cw - 16; y = 84; if (r.left < 300 && r.right > innerWidth - 300) { x = (innerWidth - cw) / 2; y = innerHeight - ch - 20; } }
    else if (r.width > innerWidth * .45) { x = clamp(r.left + r.width / 2 - cw / 2, 12, innerWidth - cw - 12); y = r.bottom + 18; if (y + ch > innerHeight - 12) y = r.top - ch - 18; }
    else { x = r.left > innerWidth / 2 ? r.left - cw - 24 : r.right + 24; if (x < 12 || x + cw > innerWidth - 12) x = clamp(r.left + r.width / 2 - cw / 2, 12, innerWidth - cw - 12); y = clamp(r.top + r.height / 2 - ch / 2, 80, innerHeight - ch - 12); }
    if (y < 12) y = 12;
    // a target in the side panel: keep the card clear of the whole panel, so what the step talks about stays readable
    const pn = el('#panel'), pr = pn && pn.getBoundingClientRect();
    if (!big && pr && pr.width && r.left >= pr.left - 1 && r.right <= pr.right + 1 && pr.left - cw - 16 >= 12) x = pr.left - cw - 16;
    cardEl.style.left = x + 'px'; cardEl.style.top = y + 'px';
    // phones: the card spans the screen, above or below whatever it points at
    if (window.Mobile && Mobile.on) { const top = (parseFloat(getComputedStyle(document.body).getPropertyValue('--sat')) || 0) + 56, sh = el('#panel').getBoundingClientRect().top; cardEl.style.top = (r.top + r.height / 2 > innerHeight / 2 ? top : Math.max(top, Math.min(innerHeight, sh) - ch - 10)) + 'px'; }
  }
  function advance() { if (!tour) return; const s = steps()[cur]; try { s && s.done && s.done(); } catch (e) { } back = false; if (s && s.final) return finish(); show(cur + 1); }
  function goBack() { if (cur <= 0) return; back = true; entered = -1; show(cur - 1); }
  function stop() { window.__promptAt = Date.now(); el('#tut').classList.add('hidden'); clearInterval(timer); timer = 0; cur = -1; tour = null; st().cur = null; }
  function finish() { const id = tour, s = steps()[cur]; try { s && s.done && s.done(); } catch (e) { } rec(id).done = true; rec(id).at = 0; stop(); notify(id === 'intro' ? 'Tour complete. More tours under ?' : `Tour complete: ${TOURS[id].name}`, 'season'); }
  function end() { const id = tour, at = cur; stop(); if (id) { rec(id).at = at; if (id === 'intro') rec(id).done = true; } notify(`Tour paused. Press ? to resume ${TOURS[id] ? TOURS[id].name : 'it'} or start another.`); }
  function startTour(id, from = 0) {
    if (!TOURS[id]) return; if (tour) stop(); closeOffer(); tour = id; entered = -1; back = false; st().offered[id] = 1;
    if (timer) clearInterval(timer); timer = setInterval(tick, 150); show(clamp(from, 0, TOURS[id].steps.length - 1));
  }
  function tick() {
    if (cur < 0 || !tour) return; const s = steps()[cur];
    if (s.wait && !back) { let ok = false; try { ok = s.wait(); } catch (e) { } if (ok) return advance(); }
    if (s.tick && !back) try { s.tick(); } catch (e) { }
    // steps whose words follow the game (a prerequisite met, a builder freed) redraw when those words change
    if (typeof s.text === 'function') { const t = textOf(s); if (t !== s._shown) { s._shown = t; show(cur); return; } }
    position();
  }
  function start(force) { startTour('intro', force ? 0 : rec('intro').at || 0); }
  function boot() { const T = st(); if (T.tours.intro && T.tours.intro.done) return; startTour('intro', rec('intro').at || 0); }
  // the ? button: the tour library
  function menuHTML() {
    const T = st();
    return `<div class="tlib">${Object.entries(TOURS).map(([id, t]) => { const r = T.tours[id] || {}; const mid = !r.done && r.at > 0; return `<div class="tl ${r.done ? 'done' : ''}"><div class="tli">${t.icon}</div><div class="grow"><b>${t.name}</b> <span class="dim small">· ${t.steps.length} steps${r.done ? ' · ✓ done' : mid ? ` · stopped at ${r.at + 1}` : ''}</span><div class="dim small">${t.desc}</div></div>
      <span class="row" style="gap:4px">${mid ? `<button class="btn sm grn" data-tm="${id}" data-at="${r.at}">Resume</button>` : ''}<button class="btn sm ${mid ? 'ghost' : ''}" data-tm="${id}" data-at="0">${r.done || mid ? 'Restart' : 'Start'}</button></span></div>`; }).join('')}</div>`;
  }
  function menu() { if (tour) end(); openModal(`<div class="h big" style="font-size:22px">Tours</div><p class="small mute">Pause, resume, step back or replay any tour.</p>${menuHTML()}<div class="row end mt"><button class="btn ghost" data-act="close">Close</button></div>`); }
  document.addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b) return; if (!$('#modal').classList.contains('hidden') && b.closest('#modalCard')) closeModal(); startTour(b.dataset.tm, +b.dataset.at || 0); });
  document.addEventListener('click', e => { const b = e.target.closest('#tutCard [data-t]'); if (!b) return; ({ next: advance, back: goBack, end, skip: end })[b.dataset.t](); });
  // first-visit offers: a small card, never a blocking modal
  let offerId = null;
  function hideOffer() { const o = el('#tutOffer'); if (o) o.remove(); }
  function closeOffer() { hideOffer(); offerId = null; }
  function offer(id) {
    offerId = id; const t = TOURS[id]; let o = el('#tutOffer'); if (!o) { o = document.createElement('div'); o.id = 'tutOffer'; o.className = 'glass'; document.body.appendChild(o); }
    o.innerHTML = `<div class="row"><div class="tli">${t.icon}</div><div class="grow"><b>New here? ${t.name}</b><div class="dim small">${t.desc} (${t.steps.length} steps)</div></div></div><div class="row end mt" style="gap:6px"><button class="btn ghost sm" data-to="never">Don't offer</button><button class="btn ghost sm" data-to="later">Later</button><button class="btn sm grn" data-to="go">Take the tour</button></div>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest('#tutOffer [data-to]'); if (!b) return; const id = offerId, a = b.dataset.to; closeOffer(); window.__promptAt = Date.now(); if (a === 'go') startTour(id); else if (a === 'never') st().offered[id] = 2; else st().offered[id] = 0, st().later = { ...(st().later || {}), [id]: Date.now() }; });
  setInterval(() => {
    if (!G || !G.prog || tour || offerId || document.hidden) return;
    // one prompt at a time: never next to a Steward tip, and give the player a minute after a tour or offer closes
    if (el('#stewardTip:not(.hidden)') || !el('#modal').classList.contains('hidden') || el('#welcome') || Date.now() - (window.__promptAt || 0) < 60000) return;   // never over an open window
    const T = st(); if (!(T.tours.intro && T.tours.intro.done)) return;
    const full = el('#atlas') ? 'atlas' : el('#cstudio') ? 'studio' : (window.City3D && City3D.active) || (window.Starmap && Starmap.active) ? 'scene' : null;   // never offer one tour on top of another full-screen view
    for (const [id, t] of Object.entries(TOURS)) { if (!t.when || T.offered[id] || (T.tours[id] && T.tours[id].done)) continue; if (full && id !== full) continue; if ((T.later || {})[id] && Date.now() - T.later[id] < 36e5) continue; let ok = false; try { ok = t.when(); } catch (e) { } if (ok) { offer(id); break; } }
  }, 1500);
  return { start, boot, skip: end, menu, startTour, menuHTML, get step() { return cur; }, get tour() { return tour; }, TOURS, STEPS: INTRO };
})();
// the Guide lists every tour
/* the Guide's Tours sub-tab lists every tour (ui_prog.js guideTab) */
