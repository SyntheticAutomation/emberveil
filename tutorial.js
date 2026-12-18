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

  const INTRO = [
    { title: 'Welcome, Sovereign', text: 'The Ashen Reach is yours to shape: grow <b>' + CN() + '</b>, raise armies, bargain with rival realms, then take to the stars. This tour shows you the essentials in about five minutes. Use <b>‹ Back</b> to revisit a step and <b>Skip step</b> to move on. More tours (the city, research, realms, commanders) wait in the <b>?</b> menu.', next: 'Begin the tour', skip: true },
    { title: 'Your treasury', target: () => vis('#resbar'), text: 'Grain, Timber, Stone and Gold build the realm; <b>Starmetal</b> builds starships and <b>Ember Sigils</b> recruit commanders. The green numbers are income per hour. <b>Hover any resource</b> to see where it comes from, what it is for, and how much of it raiders can never take.' },
    { title: '' + CN() + '', enter: () => { const p = player(); R.cam.tx = p.x; R.cam.ty = p.y; R.cam.tz = 1.4; }, target: () => { const p = player(); return mapPt(p.x, p.y, 54); }, text: 'This is your city on the realm map. Drag to pan, scroll to zoom, and press <b>H</b> any time to fly home.' },
    { title: 'Grow the economy', enter: () => setTab('city'), target: () => vis('#tabBody [data-act=build][data-id=farm]'), text: 'Your farms feed everything else. Press <b>Upgrade</b> on <b>Sunfields</b> to queue your first construction.', wait: () => !!G.q.build || G.b.farm > 1, done: () => hurry('build') },
    { title: 'Time and speed', target: () => vis('#speedChip'), text: 'The realm keeps <b>your real clock and calendar</b>: day and night follow your local time, the seasons follow the real month, daily tasks reset at midnight and weekly events on Monday. Construction, training and research take time; click this chip to run the game faster. (For the tour, the Crown has hurried your builders.)' },
    { title: 'Raise an army', target: () => vis('.tabs [data-tab=army]'), text: 'Open the <b>Army</b> tab.', wait: () => UI.tab === 'army' },
    { title: 'Train Lancers', enter: () => { if (UI.asub !== 'train') { UI.asub = 'train'; renderPanel(true); } }, target: () => vis('#tabBody [data-act=train][data-id=spear]'), text: 'Lancers beat Outriders, Outriders beat Longbows, Longbows beat Lancers. Press <b>Train</b> on Lancers.', wait: () => !!G.q.train, done: () => hurry('train') },
    { title: 'Marauders nearby', enter: () => { const c = nearestCamp(); if (c) { R.cam.tx = c.x; R.cam.ty = c.y; R.cam.tz = 1.6; } }, target: () => { const c = nearestCamp(); return c ? mapPt(c.x, c.y, 40) : null; }, text: 'A marauder camp sits close to home. <b>Click it</b> to inspect it.', wait: () => UI.sel && UI.sel.kind === 'camp' },
    { title: 'Prepare the attack', target: () => vis('#inspect [data-act=attack]'), text: 'Press <b>Attack</b> to open the dispatch screen.', wait: () => !!UI.march || G.marches.some(m => m.owner === 'you') },
    { title: 'The Oracle', target: () => vis('#modalCard'), text: 'Pick a hero and troops. The <b>Oracle</b> simulates the battle 150 times and shows your odds before you commit. When you\'re happy, press <b>March to War</b>.', wait: () => G.marches.some(m => m.owner === 'you') },
    { title: 'Friends and rivals', target: () => vis('.tabs [data-tab=realms]'), text: 'Four rival realms share the Reach. Open the <b>Realms</b> tab.', wait: () => UI.tab === 'realms' },
    { title: 'Diplomacy', target: () => vis('#tabBody'), text: 'Send gifts to raise relations, then trade, sign pacts or form an alliance. Each button shows your <b>accord score</b> against what that realm needs. Envoys will arrive with offers too. Allies defend you, speed up your queues and answer your Call to Arms.' },
    { title: 'Walk into your city', enter: () => setTab('city'), target: () => vis('#tabBody [data-act=enterCity]'), text: 'Press <b>Walk In</b> to see ' + CN() + ' up close. You can also double-click your castle on the map.', wait: city },
    { title: 'Edit the layout', target: () => vis('#cEdit'), text: 'Everything here can be rearranged. Press <b>Edit Layout</b> (or <b>B</b>).', wait: () => city() && City3D._debug().edit },
    { title: 'Move a building', target: () => vis('#cityBar'), text: '<b>Drag any building</b> to move it. It snaps to the grid: green means it fits, red means something\'s in the way. <b>R</b> rotates and <b>Ctrl+Z</b> undoes. The bar above adds roads, trees, statues and more.', wait: () => city() && City3D._debug().undo > 0, next: 'Skip this step' },
    { title: 'Back to the realm', target: () => vis('#cityBar [data-c=exit]'), text: 'Press <b>↩ Realm</b> (or <b>M</b>) to return to the map.', wait: () => !city() },
    { title: 'The realm awaits', text: 'That\'s the tour. Grow your city, win camps and raise your commanders. When ' + CN() + ' reaches <b>the Age of Discovery (City Level 41)</b>, the Astral Spaceport opens and the stars with it. The <b>?</b> button opens every other tour.', final: true },
  ];
  // helpers for the feature tours
  const card = (s, up = '.card') => { const e = elT(s); if (!e) return null; const c = e.closest(up) || e; const r = c.getBoundingClientRect(); return r.width ? vis2(c) : null; };
  const vis2 = c => { let r = c.getBoundingClientRect(); if ((r.top < 90 || r.bottom > innerHeight - 10) && scrolledFor !== key()) { scrolledFor = key(); c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return r; };
  const key = () => (tour || 'x') + cur;
  const realm = sub => () => { setTab('realms'); UI.wsub = sub; renderPanel(true); };
  const studioOpen = () => { if (!el('#cstudio') && G.cmds.length) openStudio(G.cmds[0].id); };
  const studioPane = p => () => { studioOpen(); if (typeof CS !== 'undefined' && CS.pane !== p) { const b = el(`#cstudio [data-cs=pane][data-id=${p}]`); if (b) b.click(); } };

  const CITY = [
    { title: 'The City, reimagined', enter: () => { closeModal(); setTab('city'); }, target: () => card('.cityhero'), text: '' + CN() + ' grows through seven <b>Ages</b>, from the Founding Era to the Age of Legacy. The bar shows your progress through this Age, and the chips list the buildings the Keep needs to enter the next one.' },
    { title: 'Four sub-tabs', enter: () => { UI.citysub = 'home'; renderPanel(true); }, target: () => vis('.citynav'), text: '<b>Overview</b> shows ' + CN() + ' at a glance and your builders. <b>Buildings</b> lists every building in folding groups; a green number counts the ones you can upgrade now. <b>Plan</b> holds the construction plan and the administrator. <b>Defense</b> shows what raiders can never take.' },
    { title: 'The roadmap', target: () => vis('[data-ci=roadmap]'), text: '<b>Roadmap</b> shows every Age: what it opens and what its gate requires. Press <b>Make this my objective</b> on an Age and every construction step it needs is planned for you.' },
    { title: 'The treasury', target: () => vis('[data-ci=treasury]'), text: '<b>Treasury</b> shows income per resource, what your plan will spend over the next day, your balance afterwards, trends and the best-value upgrades. When something holds you back, a <b>Bottleneck</b> warning appears on this card with advice.' },
    { title: 'A building up close', target: () => card('.cbcard'), text: 'Each card shows the building\'s level and current effect; hover it for its role and next <b>milestone</b>. Click a group\'s title to fold it. Click any building card to open its <b>inspector</b>.' },
    { title: 'The inspector', enter: () => inspectBuilding('mill'), target: () => vis('#modalCard'), text: 'The inspector renders the building\'s 3D model at your level. It shows exactly what the next level adds (now versus after, per hour and per day), how long the upgrade takes to pay for itself, what it unlocks, and which Ages depend on it.' },
    { title: 'Specializations', target: () => card('#modalCard .cispecs', '.cisec'), text: 'At level 25 every building chooses one of <b>three paths</b>. Each has a strength and a drawback. Specialize three buildings the same way and ' + CN() + ' gains an <b>identity</b>, such as Industrial Powerhouse, with a bonus of its own.' },
    { title: 'Plan, then let it run', enter: () => closeModal(), target: () => card('[data-ci=nextage]'), text: 'The <b>construction plan</b> holds long targets such as "Timberworks to 40". Prerequisites are added automatically, and each step starts as soon as a builder and the resources are free, even while you\'re offline. Builders the plan can\'t use yet take other useful upgrades, without touching what the plan needs next. Reorder or pause it here.' },
    { title: 'Keep the Keep in your hands', target: () => vis('.ckeeplock') || card('[data-ci=admin]'), text: 'Tick <b>Never upgrade the Keep</b> and nothing automatic will ever raise it: not the administrator, not a plan\'s prerequisites, not building while you are away. The policy <b>Max out this City Level</b> raises every other building to the Keep\'s level, lowest first. Every 10 City Levels the city itself grows: the walls move outward and you get more room to build.' },
    { title: 'The royal administrator', target: () => card('[data-ci=admin]'), text: 'Appoint the <b>administrator</b> to keep idle builders busy when the plan has nothing ready. Pick a policy (balanced, economic, military…) and a <b>reserve</b> so troops and research always have resources left.' },
    { title: 'Your city is ready', text: 'That\'s city development. Your builders never need to sit idle: plan a few Ages ahead, appoint the administrator, and check the treasury when a bottleneck appears.', final: true },
  ];
  const ATLAS = [
    { title: 'The Research Atlas', enter: () => { closeModal(); openAtlas(); }, target: () => vis('#atlas .at-view'), text: 'Every technology in the realm on one map. <b>Columns</b> are the seven Ages and <b>rows</b> the twelve disciplines. Lines show prerequisites, often across disciplines. <b>Drag</b> to pan and <b>scroll</b> to zoom.' },
    { title: 'Reading a technology', target: () => vis('#atlas .at-node.open') || vis('#atlas .at-node'), text: 'A glowing frame means you can <b>research it now</b>. Dimmed ones need prerequisites or a later Age. <b>Gold frames are breakthroughs</b>: more scholars and builders, earlier troop tiers, Realm Points. Dashed frames are five-rank <b>Masteries</b>.' },
    { title: 'Details and paths', enter: () => { const t = TECHS.find(x => x.id === 'med_collegium'); AT.sel = t.id; renderAtlas(); atCenter(t.id); }, target: () => vis('#atlas .at-right'), text: 'Select any technology to see what it grants, what it requires and what it leads to. Its whole prerequisite chain lights up. <b>Plan path</b> queues everything needed in the right order.' },
    { title: 'Search and filter', target: () => vis('#atlas .at-search'), text: 'Search by name or effect ("builder", "gold", "Tier III"), or filter by discipline with the icons below.' },
    { title: 'Scholars and the plan', target: () => vis('#atlas .at-left'), text: 'Your <b>scholars</b> work one project each: one at first, three after the Collegium and the University. The <b>research plan</b> runs in order, skipping projects that must wait for their Age, and continues while you\'re away.' },
    { title: 'When the plan runs out', target: () => vis('#atlas .at-pols'), text: 'Choose what scholars study when the plan is empty: nothing, the cheapest open project, or a focus such as Economy, Military, Growth or Horizons.' },
    { title: 'Done', enter: () => { AT.sel = null; renderAtlas(); }, target: () => vis('#atlas .at-tools'), text: 'Press <b>Now</b> to jump back to your current Age, and <b>?</b> to replay this tour. Close the Atlas with ✕ or Esc. The Academy panel in the <b>Lore</b> tab shows your scholars at a glance.', final: true },
  ];
  const REALMS = [
    { title: 'A living Reach', enter: realm('court'), target: () => vis('#lensbar'), text: 'The Reach is divided into provinces, and every crown has its own economy, armies, generals and ambitions. These <b>map lenses</b> recolour the map by sovereignty, diplomacy, military strength, economy, trade, culture, disputes or your intelligence.' },
    { title: 'Your Court', target: () => card('#tabBody .wsub', '#tabBody') && vis('#tabBody .card'), text: 'The <b>Court</b> is your royal dashboard: your standing, <b>since you last looked</b> (wars, sieges, successions while you were away), and <b>Crown Decisions</b>, the only things that truly need you.' },
    { title: 'National doctrine', target: () => vis('#tabBody .wdocs'), text: 'Your <b>doctrine</b> sets how the world treats you: Isolationism, Armed Neutrality, Commercial Expansion, Collective Security or Imperial Expansion. You can change it once a day. Your steward handles routine envoys and contracts in its spirit.' },
    { title: 'Rival dossiers', enter: realm('realms'), target: () => vis('#tabBody .card'), text: 'Each realm has a ruler and heir, generals, an economy and an ambition. What you can see depends on your <b>intelligence</b>: ✓ marks confirmed figures and "est." marks estimates. Standing has many sides: trust, respect, affinity, ties, tension and grievance.' },
    { title: 'The Web of Crowns', enter: realm('intel'), target: () => vis('#tabBody'), text: 'Alliances, wars, trade and vassals, drawn on real geography. Buy <b>agents</b> for better intelligence, follow hosts in the field, and study the generals. A foreign general can become your rival, or your recruit if exiled.' },
    { title: 'Markets', enter: realm('markets'), target: () => vis('#tabBody'), text: 'Three regional <b>exchanges</b> with their own prices. War, famine, seasons and caravans move them. Buy and sell, take supply contracts, or embargo a rival.' },
    { title: 'The Chronicle', enter: realm('chron'), target: () => vis('#tabBody'), text: 'Everything that happens in the Reach is recorded here by date: treaties, sieges, coups, rebellions, silver strikes. Filter by type. The world keeps moving while you\'re away, but it never attacks your provinces while you\'re offline.', final: true },
  ];
  const STUDIO = [
    { title: 'The Commander Studio', enter: () => { closeModal(); studioOpen(); }, target: () => vis('#cstudio .cs-view'), text: 'Each commander walks one or more <b>talent roads</b>. Every road has the same shape: <b>four Acts of ten stops</b>, then the Summit and endless Mastery: 81 points from the first stop to the Summit. Every stop shows its effect right on the map.' },
    { title: 'Which road?', target: () => vis('#cstudio .cs-guide') || vis('#cstudio'), text: 'This card says what the road is for, what it is <b>strong for</b> and <b>weaker for</b>, and what your points have bought so far. A commander earns one point per level, so most will walk one road deep, or two halfway: choose the one that fits how you will use them.' },
    { title: 'Crossroads and capstones', target: () => vis('#cstudio .cs-view'), text: 'At each ⑂ <b>crossroads</b> you pick one option; the others close until you respec. Each Act ends with a capstone: Act I an <b>Evolution</b> of the road\'s ability, Act II a <b>Keystone</b> (a big mechanic with a drawback), Act III a <b>Doctrine</b> and Act IV a <b>Legend</b>. The inspector says where each option helps most.' },
    { title: 'Talents', target: () => vis('#cstudio .cs-right') || vis('#cstudio'), text: 'Select a node to read exactly what it does and when it helps. Then <b>Learn</b> it with talent points (earned as they level, exactly one full road by their top level; ascension adds more). Commanders learn at a steady pace. Rarity sets how high they can climb (Common 20, Uncommon 30, Rare 60, Epic 80, Legendary 100) and stars open the way there.' },
    { title: 'Plan ahead', target: () => vis('#cstudio [data-cs=plan]') || vis('#cstudio'), text: '<b>Plan</b> mode lets you design a build for a future level without spending anything. Save builds in the <b>Library</b>, and share them by export and import.' },
    { title: 'Simulate before you commit', enter: studioPane('sim'), target: () => vis('#cstudio .cs-right') || vis('#cstudio'), text: 'The <b>simulator</b> fights your build against standard opponents hundreds of times. <b>Compare</b> two builds side by side and check the <b>Balance</b> report.' },
    { title: 'Arms and training', enter: studioPane('gear'), target: () => vis('#cstudio .cs-right') || vis('#cstudio'), text: 'Equip forged <b>gear</b> and train commanders in the drill yards while you\'re away. <b>Pairings</b> show which partners suit this commander, and the <b>Saga</b> tells the story of their battles.' },
    { title: 'Your own commanders', enter: studioPane('library'), target: () => vis('#cstudio [data-cs=creator]') || vis('#cstudio'), text: 'The <b>Commander Creator</b> lets you design a commander of your own: portrait, road and title. Close the Studio with ✕.', final: true, done: () => { if (typeof closeStudio === 'function') closeStudio(); } },
  ];
  const PROGRESS = [
    { title: 'Your guide', enter: () => setTab('guide'), target: () => vis('#tabBody .steward') || vis('#tabBody'), text: 'The <b>Guide</b> tab: the Steward recommends what to do next for your chosen focus. Daily and weekly tasks pay Ember Sigils. They are optional and never punish you for missing them.' },
    { title: 'Chapters', target: () => vis('.guidenav'), text: 'The Guide has four sub-tabs: <b>Now</b> (the Steward), <b>Tasks</b> (daily and weekly), <b>Chapters</b> (milestones across every system, paying sigils and sometimes Realm Points) and <b>Tours</b>, where you can replay any tour. A green number means something is ready to claim.' },
    { title: 'Realm talents', enter: () => { setTab('research'); UI.rsub = 'realm'; renderPanel(true); }, target: () => vis('#tabBody'), text: 'Realm Points (3 per City Level, plus chapters, events, Governance research and Ascension) buy permanent bonuses across Economy, Military, Construction, Diplomacy and Astral. You get one free respec per day.' },
    { title: 'Events and the Legacy', enter: () => { UI.rsub = 'academy'; setTab('legacy'); }, target: () => vis('#tabBody'), text: 'Seasonal <b>events</b> bring festivals and rewards. From City Level 60 the <b>Legacy</b> opens Rift Sieges, Wonders and the Starborne Campaign. At City Level 100 comes Ascension. There is always a next goal, in every Age and beyond City Level 100.', final: true },
  ];
  const xpOpen = () => { if (!el('#modalCard .xpgrid')) openExped(); };
  const MUSTER = [
    { title: 'Auto-training', enter: () => { closeModal(); UI.asub = 'train'; setTab('army'); }, target: () => card('.cmuster'), text: 'Turn on <b>auto-training</b> and the War Hall never sits idle: whenever it is free it starts a batch of the best tier you have unlocked.' },
    { title: '1 · The army you want', enter: () => { UI.cOpen ||= {}; UI.cOpen.muster = true; renderPanel(true); }, target: () => card('.cmuster'), text: 'Pick a <b>preset</b> or drag the sliders to set what share of your army each line should be. The four always add up to <b>100%</b>: raise one and the others shrink. The bar under each slider is your army today and the white mark is the target; each batch goes to the line furthest below its mark.' },
    { title: '2 · How much to spend', target: () => card('.cmuster'), text: '<b>Troops per batch</b> is how many each batch trains, up to what the War Hall allows. <b>Always keep</b> is the share of every resource auto-training will never touch, so buildings and research keep theirs. <b>Answer threats</b> shifts training toward the troops that beat an army marching on you.' },
    { title: 'The garrison report', enter: () => { UI.asub = 'defend'; setTab('army'); }, target: () => card('.cgarrison'), text: 'Your troops at home by line, what they are <b>strong</b> and <b>weak</b> against (Infantry beat cavalry, cavalry beat archers, archers beat infantry), who leads the defense and how many beds are free.' },
    { title: 'Ask the Oracle', target: () => card('.cgarrison'), text: 'When an army marches on ' + CN() + ' it appears here with its arrival time and the Oracle\'s odds that your walls hold, plus which troops would answer it. Click any march on the realm map to see its commanders and troops.', final: true },
  ];
  const DISTRICTS_T = [
    { title: 'Buildings that open as you grow', enter: () => { closeModal(); setTab('city'); }, target: () => card('.dlocked') || card('.cityhero'), text: 'Twelve more buildings open as your <b>City Level</b> rises, from the <b>Grand Market</b> at Level 5 to <b>The Colossus</b> at Level 88. The next two to open are shown here with a lock and the level they need.' },
    { title: 'A lot appears in the city', target: () => card('.cityhero'), text: 'When one unlocks you get a message, and an empty lot with scaffolding appears in the 3D city. Build its first level like any other building; the Keep still caps its level.' },
    { title: 'What each one does', target: () => card('.dlocked') || card('.cityhero'), text: 'Each level gives a steady bonus (the Stables strengthen cavalry, the Observatory speeds research, the Foundry sharpens every blade), plus milestones at 10, 40 and 70 and a choice of two specializations at 25. The <b>Roadmap</b> lists them by Age.', final: true },
  ];
  const SPEED_T = [
    { title: 'Speedups', enter: () => { closeModal(); setTab('city'); }, target: () => card('.spdcard'), text: 'Speedups cut time off <b>construction</b> and <b>research</b>, in sizes from 1 minute to 7 days. <b>General</b> ones work on both; <b>Building</b> and <b>Research</b> ones only on their own, but drop more often. Tap here to see what you have.' },
    { title: 'Use them on a queue', target: () => card('.spdbtn') || card('.spdcard'), text: 'Every construction and research queue has a <b>Speed up</b> button. <b>Finish now</b> picks the fewest speedups that finish it with the least time wasted, or you can use them one at a time.' },
    { title: 'Where they come from', target: () => card('.spdcard'), text: 'They come from building up, not fighting: the 🥾 Wayfarer\'s Road, daily and weekly tasks, chapters, event milestones and every City Level.', final: true },
  ];
  const sigOpen = () => { closeModal(); setTab('cmd'); const c = G.cmds.slice().sort((a, b) => b.stars - a.stars || b.level - a.level)[0]; if (c) openCmd(c.id); };
  const SIG_TOUR = [
    { title: 'Signature abilities', enter: sigOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard'), text: 'Every commander has one move that is <b>theirs alone</b>: their signature, marked ✦ and listed first. It works from 1★ and pairs two effects, a main one and a follow-up.' },
    { title: 'Grows with stars', enter: sigOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard'), text: 'The signature grows with every <b>star</b> and with Ability power from talents. Talent roads and Evolutions never change it, so it is always the move you know.' },
    { title: 'Always in the fight', enter: sigOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard'), text: 'The signature always comes to battle, even from a <b>second commander</b> (at their usual 60%). It shows in the battle log under its own name.', final: true },
  ];
  const nuOpen = () => { closeModal(); const U = typeof nationUnit === 'function' && nationUnit(); if (U) { UI.tierSel = UI.tierSel || {}; UI.tierSel[TROOPS[U.key].line] = U.key; } if (typeof UI.asub !== 'undefined') UI.asub = 'train'; setTab('army'); };
  const NUNIT_T = [
    { title: 'Your nation unit', enter: nuOpen, target: () => card('.natunit') || card('[data-train]'), text: 'Every nation has a <b>signature unit</b>. It takes the place of the tier-1 troop of its line, so you can train it from the very start, and the troops of that kind you already have become it.' },
    { title: 'Grows with the Barracks', enter: nuOpen, target: () => card('.natunit') || card('[data-train]'), text: 'It grows stronger with every <b>Barracks</b> level: a little better than a tier-1 troop at Barracks 1, about as strong as tier 5 at Barracks 100. Its cost rises more slowly than its power, so it stays good value.' },
    { title: 'Only yours', enter: nuOpen, target: () => card('.natunit') || card('[data-train]'), text: 'Rivals and marauders field the plain troop. In battle reports, their side shows the plain name and yours shows your nation unit.', final: true },
  ];
  const wcOpen = () => { closeModal(); setTab('city'); inspectBuilding('wall'); };
  const WALLCMD_T = [
    { title: 'Wall commanders', enter: wcOpen, target: () => card('#modalCard .wallcmd') || vis('#modalCard'), text: 'The Bastion Walls have <b>two posts</b> for commanders. Tap a post and pick a commander: the recommended defender is starred, commanders on a <b>♖ wall road</b> (Shieldbearer\'s or Engineer\'s) are listed first, and each shows what they would add. <b>★ Appoint the best</b> fills both posts.' },
    { title: 'What counts', enter: wcOpen, target: () => card('#modalCard .wallcmd') || vis('#modalCard'), text: 'A commander\'s <b>defense, health and warding</b> bonuses, their line defenses, level, stars, rarity and talents all count. The second post counts at 75%, and the two together add up to <b>+150% defense</b>.' },
    { title: 'Home to count', enter: wcOpen, target: () => card('#modalCard .wallcmd') || vis('#modalCard'), text: 'Wall commanders can still march, but a commander away on a march leaves their post empty until they return. Their bonus shows in the garrison report and in the Oracle\'s odds for every attack on ' + CN() + '.' },
    { title: 'The 3-day shield', enter: () => { closeModal(); if (typeof UI.asub !== 'undefined') UI.asub = 'defend'; setTab('army'); }, target: () => card('.cgarrison') || vis('#panel'), text: 'One attack at a time: while a realm\'s army is on its way, no other realm marches on you. When that battle is over, a <b>3-day shield</b> goes up, other armies on their way turn back, and no realm attacks until it ends. The garrison report shows how long it has left.', final: true },
  ];
  const flOpen = () => { closeModal(); const e = typeof lastCityLoss === 'function' && lastCityLoss(); if (e) showFirstLoss(e, true); };
  const FIRSTLOSS_T = [
    { title: 'When ' + CN() + ' falls', enter: flOpen, target: () => card('.flhead') || vis('#modalCard'), text: 'The first time a realm breaks through your defenses, this letter opens. It shows who attacked and how many rounds it took.' },
    { title: 'Both sides', enter: flOpen, target: () => card('.fltab') || card('.flkv'), text: 'How many of their troops you <b>felled</b> and how many you <b>lost</b>, line by line, and what they carried off.' },
    { title: 'The wounded come back', enter: flOpen, target: () => card('.flsec') || vis('#modalCard'), text: 'Most of your fallen are only wounded. The <b>Healing Halls</b> heal them for free and show how long that takes.' },
    { title: 'What to do now', enter: flOpen, target: () => card('.fladv') || vis('#modalCard'), text: 'Up to five steps chosen from this battle: the troop line that answers theirs, the garrison, wall commanders, the walls, allies and scouting. <b>Go</b> takes you there. You can reopen this from the Guide for your latest lost defense.', final: true },
  ];
  const CAMPS_T = [
    { title: 'Camps fit their lands', enter: () => { closeModal(); const c = G.camps.find(c => !c.wonder && !c.rift); if (c) { UI.sel = { kind: 'camp', id: c.id }; R.cam.tx = c.x; R.cam.ty = c.y; renderInspect(); } }, target: () => vis('#inspect'), text: 'Marauder camps run from <b>Lv 1 to 100</b>. Each camp\'s level follows the realms around it: their City Level and army power, the nearest counting most. Strong lands breed strong camps.' },
    { title: 'Clear one, another rises', target: () => vis('#inspect'), text: 'When a camp falls, a new one rises <b>at once</b> elsewhere in the same lands. Camps left far below their lands grow bolder over time, but camps near ' + CN() + ' stay ones your army can beat.' },
    { title: 'Fledgling camps', target: () => vis('#inspect'), text: 'A few <b>Fledgling Camps</b> (Lv 1–5) always stay on the map, in the weakest lands, so a brand-new realm always has something to fight.' },
    { title: 'The highest camp you can take', enter: () => { UI.sel = null; renderInspect(); if (!el('#modalCard .xpgrid')) openExped(); }, target: () => vis('#modalCard .xprule') || vis('#modalCard .xpgrid'), text: 'In <b>Auto-expeditions</b> there is no level to set. Each launch, the Oracle works out the <b>highest camp</b> your chosen commanders can beat, at your odds and bringing home at least your <b>Bring home</b> share of the march (85% unless you change it), and goes for the nearest one. If none is free, one rises near ' + CN() + '.', final: true },
  ];
  const CF_T = [
    { title: 'Find a camp', enter: () => { closeModal(); const p = el('#cfPop'); if (p) p.classList.add('hidden'); }, target: () => vis('#cfBtn'), text: 'This button under the map lenses finds a marauder camp of <b>any level from 1 to 100</b>.' },
    { title: 'Pick a level', enter: () => { const p = el('#cfPop'); if (p && p.classList.contains('hidden')) CampFinder.open(); }, target: () => vis('#cfPop'), text: 'Slide to the level you want. It tells you how many such camps are in the land you have explored, and the highest level your army comfortably beats.' },
    { title: 'Take me there', target: () => vis('#cfPop [data-cf=go]') || vis('#cfPop'), text: 'The camera flies to a camp of that level in explored land. If there is none, one rises at a random explored spot (one every 20 seconds). Raise the <b>Skywatch Spire</b> to explore further.', final: true, done: () => { const p = el('#cfPop'); if (p) p.classList.add('hidden'); } },
  ];
  const XPC_T = [
    { title: 'Who goes on expeditions', enter: () => { if (!el('#modalCard .xpcmds')) { ensureExped().auto = true; ensureExped().mode = 'camps'; openExped(); } }, target: () => vis('#modalCard .xpcmds'), text: 'With Autopilot on, choose <b>which commanders</b> Auto-expeditions may send: tap a face to leave them out or bring them back. Commanders who join later, from the Ember Altar or anywhere else, are added automatically. <b>Clear</b> empties the list so you can pick a few; marches wait until you choose at least one.' },
    { title: 'Who gets raised first', target: () => vis('#modalCard .xpcmds .cpol'), text: '<b>Raise my best</b> sends your highest-rarity, highest-star commanders first while they are below their level cap, so new Epics and Legendaries catch up. <b>Lowest level first</b> evens out the roster. <b>Strongest first</b> clears fastest. The Oracle sends the first of your picks, in this order, that can win at your odds.', final: true },
  ];
  const XPAWAY_T = [
    { title: 'Expeditions while you are away', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped'), text: 'Auto-expeditions keep going while you are away. If the page sleeps (a hidden tab or a sleeping computer) or the game is closed, your marches and the loop are <b>played out over the time away</b>, up to 12 hours, when you come back. The realm holds still for the few seconds that takes. Rival armies stay where they were.' },
    { title: 'The catch-up screen', target: () => card('.cexped'), text: 'While that runs, a quiet <b>☾ The Reach catches up</b> screen shows how long you were away, a progress bar and the marches sent, won and lost so far. The map, battle sounds and per-battle popups wait until it is done; then one summary tells you what happened.' },
    { title: 'The away report', enter: () => { if (!el('#modalCard .xpgrid')) openExped(); }, target: () => vis('#modalCard .clog') || vis('#modalCard .xpgrid'), text: 'Each march in the log keeps the time it really happened, and a <b>☾ While you were away</b> line sums up the marches, wins and spoils. If no commander you picked can win at your odds, your strongest picks are tried before a march waits.', final: true, done: () => closeModal() },
  ];
  const TWOCMD_T = [
    { title: 'Two commanders on every march', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped') || vis('#tabBody'), text: 'Every march, sent by hand or by Auto-expeditions, attacking or gathering, sets out with <b>two commanders</b>: a leader and a second, who adds half their Leadership and their duty. On the march screen, <b>March</b> stays greyed out until both slots are filled; <b>★ Best</b> fills them.' },
    { title: 'When commanders run short', target: () => card('.cexped') || vis('#tabBody'), text: 'If fewer than two commanders are free, a march waits until one comes home. Auto-expeditions do the same: if only one of your picks is free, another free commander rides along as second, and if none is, the march waits.', final: true },
  ];
  const harvOpen = () => { closeModal(); setTab('cmd'); const c = G.cmds.find(x => typeof isHarvester === 'function' && isHarvester(cmdDef(x.id))); if (c) openCmd(c.id); };
  const legOpen = () => { closeModal(); setTab('cmd'); const c = G.cmds.find(x => (cmdDef(x.id) || {}).rarity === 4); if (c) { const d = cmdDef(c.id); openCmd(c.id); UI.cdet.tree = d.trees.includes('steward') ? 'steward' : d.trees[0]; renderCmd(); } };
  const nearRival = () => { const p = player(); return ais().filter(k => !k.fallen).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0]; };
  const WIDE_T = [
    { title: 'A wide realm', enter: () => { closeModal(); if (UI.inCity && window.City3D) City3D.exit(); R.cam.tx = WORLD / 2; R.cam.ty = WORLD / 2; R.cam.tz = .07; }, target: () => vis('#world'), text: 'The realm is <b>100 times the area</b> it was. Zoom all the way out to see it whole: camps and deposits turn into dots, cities keep their names. Scroll or press <b>H</b> to fly home.' },
    { title: 'Many cities, many rivals', enter: () => { const k = nearRival(); if (k) { R.cam.tx = k.x; R.cam.ty = k.y; R.cam.tz = .9; } }, target: () => { const k = nearRival(); return k ? mapPt(k.x, k.y, 60) : vis('#world'); }, text: 'Every faction holds <b>several cities</b>, and each one is its own rival with its own name, ruler and nation of origin. A faction\'s cities stand together in their own country and start out as allies.' },
    { title: 'Long roads', enter: () => { const p = player(); R.cam.tx = p.x; R.cam.ty = p.y; R.cam.tz = 1.2; }, target: () => { const p = player(); return mapPt(p.x, p.y, 54); }, text: 'Marches past 600 map units travel faster the longer the road, so a march across the realm takes minutes, not an hour. Most camps and deposits lie around the cities, with quieter country between.' },
    { title: 'The Skywatch Spire sees further', enter: () => { closeModal(); setTab('city'); }, target: () => vis('#tabBody'), text: 'Each Spire level widens your sight by 95 map units, and its <b>watch range</b> (2.5 times your sight) shows rival cities and the attacks they are planning. Build it up to know your neighbours.', final: true },
  ];
  const RSORT_T = [
    { title: 'Sort your roster', enter: () => { closeModal(); UI.csub = 'roster'; setTab('cmd'); }, target: () => card('.rsort') || vis('#tabBody'), text: 'The <b>Sort</b> menu orders your commanders by rarity, level, stars, Leadership, talent points to spend, who is ready, name, or newest. Your choice is remembered.' },
    { title: 'Sort and filter together', target: () => card('.rfilt') || vis('#tabBody'), text: 'The troop-line chips still filter: pick <b>Cavalry</b> and sort by <b>Level</b> to see your highest cavalry commanders first.', final: true },
  ];
  const PAIRBEST_T = [
    { title: 'The best pair, by battle', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped') || vis('#tabBody'), text: 'On a march to a marauder camp, <b>★ Best</b> picks the two commanders by <b>simulated battles</b>, not by stats alone: abilities, signatures and how the pair fights together decide most fights. It fills in a quick pick at once, then the battle-tested pair a moment later.' },
    { title: 'Strongest first', target: () => card('.cexped') || vis('#tabBody'), text: 'Auto-expeditions set to <b>Strongest first</b> choose leaders and partners the same way. <b>Raise my best</b> and <b>Lowest level first</b> still pair the commanders you are raising, so both share the XP.', final: true },
  ];
  const HARVSIG_T = [
    { title: "Gatherers' signatures", enter: harvOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard') || vis('#tabBody'), text: 'Gatherers (anyone with the Harvest Road among their roads, Foragers and Quartermasters) have a <b>gathering signature</b> instead of a battle move: more gathering speed, more load, or a <b>Bonus haul</b>.' },
    { title: 'The Bonus haul', enter: harvOpen, target: () => card('#modalCard .abil.sig') || vis('#modalCard') || vis('#tabBody'), text: 'The <b>Bonus haul</b> is a chance that a gathering trip brings home half as much again, without emptying the deposit faster. Signatures work in full for the leader and at half for the second commander, and grow with stars.', final: true },
  ];
  const LEGROAD_T = [
    { title: 'Legendary roads', enter: legOpen, target: () => vis('#modalCard .jguide') || vis('#modalCard') || vis('#tabBody'), text: 'A Legendary walks <b>their own version</b> of each road: its own name, every stop worth <b>half as much again</b>, and a Summit of their own, twice as strong, with a gift no one else gets.' },
    { title: 'The Legendary Harvest Road', enter: legOpen, target: () => vis('#modalCard .jguide') || vis('#modalCard') || vis('#tabBody'), text: 'On a Legendary\'s Harvest Road, the stops that fight battles become <b>gathering</b> stops, and the road brings the <b>Bonus haul</b>. Talent points and saved builds carry over unchanged.', final: true },
  ];
  const ALTARJOIN_T = [
    { title: 'Epic and Legendary calls', enter: () => { closeModal(); UI.csub = 'altar'; setTab('cmd'); }, target: () => card('.altar') || vis('#tabBody'), text: 'At the <b>Ember Altar</b>, an Epic or Legendary call of a commander you don\'t have yet <b>joins outright</b>. The reveal says <b>JOINS!</b> on their card.' },
    { title: 'Fragments', target: () => vis('#tabBody .odds') || card('.altar'), text: 'Common, Uncommon and Rare calls bring <b>fragments</b>: 10 recruit that commander. Once a commander is yours, every call of them brings fragments that raise their <b>stars</b>. The green number on a roster card counts them.', final: true },
  ];
  const CNAME_T = [
    { title: 'Your city\'s name', enter: () => { closeModal(); setTab('city'); }, target: () => vis('[data-cn=open]'), text: 'Your city was founded under your nation\'s name. At <b>City Level 3</b> you are asked to give it one of your own, and every report, letter and map label uses it.' },
    { title: 'Rename any time', target: () => vis('[data-cn=open]'), text: 'Tap the name here (✎) to rename it whenever you like.', final: true },
  ];
  const SETTLE_T = [
    { title: 'Your settlements', enter: () => { const p = G.world && G.world.provs.find(q => q.owner === 'you' && !q.seat); if (p) openSettle(p.id); }, target: () => vis('#modalCard .stwin'), text: 'Every province you hold is a <b>settlement</b>: a farming village, a mine town, a port. Its kind comes from the land, and it grows from a camp to a provincial seat (Development 1–5) and from open fields to a fortress (Fortifications 0–3).' },
    { title: 'What it does for you', target: () => vis('#modalCard .stwin .kv') || vis('#modalCard .stwin'), text: 'Each settlement adds to your <b>whole realm\'s production</b> (the percentages), keeps its own garrison, and slows any siege. Chokepoints guard passes; some host an Exchange.' },
    { title: 'Develop and fortify take time', target: () => vis('#modalCard .stcard') || vis('#modalCard .stwin'), text: 'Each card shows exactly what the next level changes, now → after, with its cost and how long the work takes (10 minutes to over an hour for development, 15 minutes to 2 hours for walls). One project per settlement; cancelling refunds everything; a siege halts new work.', final: true, done: () => closeModal() },
  ];
  const BAND_T = [
    { title: 'Six marauder bands', enter: () => { closeModal(); const c = G.camps.find(c => c.band); if (c) { UI.sel = { kind: 'camp', id: c.id }; R.cam.tx = c.x; R.cam.ty = c.y; renderInspect(); } }, target: () => vis('#inspect .bandcard') || vis('#inspect'), text: 'Every camp belongs to a band: 🐺 Wolf Den, 👺 Goblin Warren, 👹 Orc Warband, 🪓 Barbarian Clan, 🏴 Raider Camp, or (from Lv 12) the 💀 Ashen Cult. The map label shows which.' },
    { title: 'Know your enemy', target: () => vis('#inspect .bandcard') || vis('#inspect'), text: 'Each band has its own troops and an edge in battle, and a <b>weakness</b>: bring more of that line. The card lists their units and what they are known for paying out.' },
    { title: 'Chests', target: () => vis('#inspect .bandcard') || vis('#inspect'), text: 'Every victory opens a <b>spoils chest</b>: 📦 Wooden (common, resources and a crafting material), 🧰 Iron (Ember Sigils), 💰 Gold (commander fragments, a 1-hour speedup) or the rare 🔥 Ember chest (Epic or Legendary fragments). Everything a fight turns up is gathered into one Spoils summary and the battle report.' },
    { title: 'Lead by hand', target: () => vis('#inspect'), text: 'Commanders earn <b>15% more XP</b> in fights you send by hand, and 8% less on Autopilot.', final: true },
  ];
  const DEEDS_T = [
    { title: 'More than buildings', enter: () => { closeModal(); UI.tab = 'city'; UI.citysub = 'home'; renderPanel(true); }, target: () => vis('.cgate') || vis('#panel'), text: 'To enter each new Age the Keep needs more than building levels: an <b>army</b> of a certain size (at home and marching), <b>research</b> finished, and <b>marauder camps</b> beaten. They sit beside the building gates here, ticked off as you go.' },
    { title: 'Inside an Age', target: () => vis('.cgate') || vis('#panel'), text: 'Deeds are only asked at an Age\'s door (City Level 10 → 11, 25 → 26 and so on). In between, the Keep rises on buildings alone. The Keep\'s card says exactly what is still missing.', final: true },
  ];
  const SCOUT_T = [
    { title: 'Scout a rival', enter: () => { closeModal(); const k = G.kingdoms.find(k => k.kind === 'city' && k.id !== 'you' && !k.fallen); if (k) { UI.sel = { kind: 'city', id: k.id }; R.cam.tx = k.x; R.cam.ty = k.y; renderInspect(); } }, target: () => vis('#inspect .scoutbox') || vis('#inspect'), text: 'With a <b>Skywatch Spire</b> you can send scouts to any rival city. They ride out and back (longer for farther cities) for a little gold.' },
    { title: 'The report', target: () => vis('#inspect .scoutbox') || vis('#inspect'), text: 'Scouts bring back the city\'s troops by line and its <b>thinnest line</b> (bring its counter), its stores of each resource, and how your best march compares. The report ages: the city keeps changing after your scouts leave. A higher Spire trains more scouts at once.', final: true },
  ];
  const DOCK_T = [
    { title: 'Build from inside the city', enter: () => { closeModal(); if (!City3D.active) { UI.sel = { kind: 'city', id: 'you' }; renderInspect(); const b = document.querySelector('[data-act=enterCity]'); if (b) b.click(); } setTimeout(() => CityBuild.open(), 400); }, target: () => vis('#cbDock') || vis('#cityBar'), text: 'Inside the walls, <b>🔨 Build</b> (or <b>U</b>) opens a row of building cards: what each does, its cost and time, and one button. <b>Ready now</b> shows what you can start this moment; the chips filter by kind.' },
    { title: 'Find it on the ground', target: () => vis('#cbDock .cbk') || vis('#cbDock'), text: 'Tap a card and the camera flies to that building and selects it. Buildings under construction show their progress bar right on the card.', final: true, done: () => CityBuild.close() },
  ];
  const GEAR_T = [
    { title: 'Equipment', enter: () => { closeBench(); closeModal(); setTab('cmd'); UI.csub = 'roster'; renderPanel(true); }, target: () => vis('.cb2open') || vis('#panel'), text: 'Every commander wears four pieces: a <b>weapon</b> (attack), <b>armor</b> (defense and health), a <b>helm</b> (health, morale, ability power) and a <b>standard</b> (march speed, load, XP). Each piece adds its bonuses to every battle that commander leads, and a little <b>Leadership</b> (more troops per march).' },
    { title: 'Where gear comes from', target: () => vis('.cb2open') || vis('#panel'), text: 'Marauder camps sometimes drop a piece; chests and the Forge give more. Rarity runs <b>Worn → Tempered → Runed → Emberforged → Crownforged</b>: rarer pieces have bigger and more bonuses, and some belong to a <b>set</b> (2 and 4 pieces of one set add extra bonuses).' },
    { title: 'Materials', enter: () => openBench('armor'), target: () => vis('#craftBench .cb2-mats') || vis('#craftBench'), text: 'Each marauder band leaves its own <b>material</b>: 🐺 Wolf Pelts, ⚙ Goblin Scrap, ⛓ Orc Iron, 🪓 Clan Leather, 🧵 Raider Silk, and rare 🔮 Ashen Glass from the Cult. Iron, Gold and Ember chests carry more, and salvaging gear you don\'t need gives some back.' },
    { title: 'Crafting', target: () => vis('#craftBench .cb2-odds') || vis('#craftBench'), text: 'Pick a slot and put in up to 10 materials. The bar shows your odds of each rarity <b>as you add them</b>: every material helps, Ashen Glass most. Put in <b>3 or more of one kind</b> to steer the piece toward that kind\'s set. Every craft has a 5% chance to come out a <b>Masterwork</b>, one rarity higher.' },
    { title: 'Wear it', target: () => vis('#craftBench [data-cb2=craft]') || vis('#craftBench'), text: 'Craft, then equip the piece: Heroes tab → tap a commander → Studio → <b>Armory</b>. Reforge it there (+1 to +5) to make it stronger.', done: () => closeBench() },
    { title: 'One wearer at a time', enter: () => closeBench(), target: () => vis('.cb2open') || vis('#panel'), text: 'A piece is worn by <b>one commander</b>. In the Armory, pieces another commander wears show <b>Worn by</b> and have no Equip button: unequip it from them first if you want to move it.', final: true },
  ];
  const JOURNEY_T = [
    { title: 'The Wayfarer\'s Road', enter: () => { closeModal(); openJourney(); }, target: () => vis('#journey .jroad') || vis('#journey'), text: 'A board-game road of <b>48 stops in four legs</b>. Each step costs one <b>🥾 Waystone</b>.' },
    { title: 'Waystones', target: () => vis('#journey [data-jy=travel]') || vis('#journey'), text: 'Waystones come from <b>building up, not fighting</b>: +1 for each building and research you finish and each gathering trip, +2 a daily task, +5 a weekly task, +3 a chapter. You can hold up to 40.' },
    { title: 'Crossroads', target: () => vis('#journey .jroad') || vis('#journey'), text: 'Every fourth stop is a crossroads. The <b>⛰ High Road</b> has fights and treasure; the <b>🌾 Low Road</b> has shrines (an hour\'s blessing), traders and wayside tales. You see the next three stops before you choose.' },
    { title: 'Encounters', target: () => vis('#journey') , text: 'On the road a commander fights alone: the chance is shown before you roll, and it grows with level, rarity and stars. A win pays resources and XP; another try costs a Waystone.' },
    { title: 'Only on the Road', target: () => vis('#journey .jwhere') || vis('#journey'), text: 'Speedups mostly come from here now (camps no longer drop them). Each landmark gives a piece of the <b>Wayfarer set</b> and a title; finish all four legs for a <b>Pilgrim\'s Crown</b> (+1% production, up to 5) and a harder, richer road.', final: true, done: () => closeJourney() },
  ];
  const SPACE_T = [
    { title: 'Reach for the stars', enter: () => setTab('fleet'), target: () => vis('#tabBody [data-act=build][data-id=spaceport]') || vis('.tabs [data-tab=fleet]'), text: 'Your city has reached the Age of Discovery: the <b>Fleet</b> tab is where your space empire begins. Build the <b>Astral Spaceport</b>. If the builders are still busy, it unlocks in a moment.', wait: () => G.b.spaceport > 0 || (G.q.build && G.q.build.id === 'spaceport'), done: () => hurry('build', 3) },
    { title: 'Raising the Spaceport', target: () => vis('#tabBody .card'), text: 'The Spaceport is under construction. Higher levels unlock bigger hulls, up to the Supercarrier and Bulk Carrier.', wait: () => { hurry('build', 3); return G.b.spaceport > 0; } },
    { title: 'Your first ship', enter: () => setTab('fleet'), target: () => vis('#tabBody [data-act=buildShip][data-id=shuttle]'), text: 'Build a <b>Shuttle</b>. It\'s a light courier with a cargo hold, perfect for mining <span class="metal">◈</span> starmetal, the material bigger hulls need.', wait: () => !!G.q.ship || G.space.ships.length > 0, done: () => hurry('ship', 3) },
    { title: 'Launch', target: () => vis('#tabBody .card'), text: 'Your shuttle is on the slipway. Once it launches, you can fit it with modules using <b>⚙ Fit</b>.', wait: () => { hurry('ship', 3); return G.space.ships.length > 0; } },
    { title: 'The star map', target: () => vis('#starBtn'), text: 'Press <b>Star Map</b>.', wait: space },
    { title: 'The Ashen Expanse', target: () => vis('#spaceCard'), text: 'Seven star systems, only one charted. <b>Left-drag</b> to turn, <b>right-drag</b> to pan, <b>scroll</b> to zoom, and click stars, worlds or labels to select them. Gold lanes show jumps your fleet can make.' },
    { title: 'Start a mining run', enter: () => window.Starmap && Starmap.select('body', 'aurelbelt'), target: () => vis('#spaceCard [data-sa=mine]') || vis('#spaceCard'), text: '<b>The Goldwrack</b> belt is selected and your shuttle is picked. Press <b>⛏ Mining Run</b>: it will mine until full, haul the ore home and repeat.', wait: () => G.space.ships.some(s => s.status === 'travel' || s.status === 'mining') },
    { title: 'Take the helm', target: () => vis('#spaceBar [data-s=cockpit]'), text: 'Press <b>◉ Cockpit</b> (or <b>C</b>) to ride along in your ship. Esc leaves the cockpit.', wait: () => window.Starmap && !!Starmap.cockpit, next: 'Skip this step' , final: true },
  ];
  const HEAL_T = [
    { title: 'The Healing Halls', enter: () => { closeModal(); setTab('army'); UI.asub = 'heal'; renderPanel(true); }, target: () => vis('.armynav [data-asub=heal]') || vis('.armynav'), text: 'The Army tab\'s <b>✚ Healing</b> sub-tab holds the Healing Halls. Its badge counts your wounded.' },
    { title: 'Beds and healing', target: () => card('#tabBody .card') || vis('#tabBody'), text: 'Fallen defenders, and most fallen attackers, are <b>wounded, not killed</b>, while there are beds. They heal for free over time, or now for resources. Upgrade the Halls for more beds and faster healing.', final: true },
  ];
  const SLOTS_T = [
    { title: 'March slots', enter: () => { closeModal(); setTab('army'); UI.asub = 'field'; renderPanel(true); }, target: () => vis('#tabBody .sect') || vis('#tabBody'), text: 'You can have a limited number of armies out at once, sent by hand or by Auto-expeditions. The <b>Field Armies</b> header shows how many slots are in use.' },
    { title: 'More with each Age', target: () => vis('#tabBody .sect') || vis('#tabBody'), text: 'You start with <b>2</b>. Each Age adds one: City Level 11, 26, 41 and 56, up to <b>6</b> armies in the field.', final: true },
  ];
  const ROSTER_T = [
    { title: 'Every commander has a duty', enter: sigOpen, target: () => card('.cduty') || vis('#modalCard'), text: 'Every commander now has a <b>duty</b>: their job in one word, with a real effect. A Forager gathers faster, a Warden holds the wall, a Siegebreaker hits harder against walls. It counts in full when they lead and at half as the second commander, and it grows with rarity. The Oracle reads duties too, so auto-gathering picks Foragers and the wall picker picks Wardens.' },
    { title: '200 new commanders', enter: sigOpen, target: () => vis('#modalCard'), text: 'Two hundred new commanders have joined the Ember Altar, across all seven cultures and every rarity, each with a duty, a signature move and a story. Common and Uncommon commanders specialise: a Common Forager can outgather a Legendary warlord.' },
    { title: 'Roads grow with rarity', enter: sigOpen, target: () => vis('#jscroll') || vis('#modalCard'), text: 'Talent roads now run <b>2 Acts for Common, 3 for Uncommon, 4 for Rare, 5 for Epic and 6 for Legendary</b>. Every commander earns enough points by their top level to reach the Summit of their own road. Rare and up also get the first Act of a second road.' },
    { title: 'Max it, then move on', enter: sigOpen, target: () => vis('#jscroll') || vis('#modalCard'), text: 'A stop opens only when the stop below it is <b>maxed out</b>, every rank of it. No more skipping up the road with one point per stop.' },
    { title: 'Ascension and Mythic', enter: sigOpen, target: () => vis('#jscroll') || vis('#modalCard'), text: 'Epic and Legendary roads go further. Act V ends in an <b>Ascension</b> that transforms the commander’s own signature. Legendary Act VI ends in a <b>Mythic</b> stop: a battle mechanic nothing else gives, like Rise from the Ashes, Dread, Echo or Rising Tide.', final: true, done: closeModal },
  ];
  const NODES_T = [
    { title: 'Deposit levels', enter: () => { closeModal(); if (window.NodeFinder) NodeFinder.close(); }, target: () => vis('#nfBtn'), text: 'Every gathering deposit has a <b>level</b>, 1 to 100, like the marauder camps. Higher levels hold far more and gather faster; the richest lie farther from ' + CN() + '. You can gather deposits up to your City Level.' },
    { title: 'Find a deposit', enter: () => { if (window.NodeFinder) NodeFinder.open(); }, target: () => vis('#nfPop') || vis('#nfBtn'), text: 'Pick a resource and a level: the camera flies to a free deposit of it, and if there is none in the land you have explored, your prospectors find one.' },
    { title: 'Auto-gathering', target: () => vis('#nfPop') || vis('#nfBtn'), text: 'In <b>Auto-expeditions → Gather</b>, the Oracle weighs every deposit against your best gathering commanders, each with the biggest march they can lead, and sends the trip that brings home the most per second. <b>Whatever is lowest</b> goes for the resource you have the fewest hours of.', final: true, done: () => window.NodeFinder && NodeFinder.close() },
  ];
  const RAID_T = [
    { title: 'An army is coming', target: () => vis('#raidTag.on') || vis('#raidGlow'), text: 'While an enemy army marches on ' + CN() + ', the edges of the screen pulse <b>red</b> and this tag shows who is coming and when they arrive.' },
    { title: 'Get ready', target: () => vis('#raidTag.on') || vis('#raidGlow'), text: 'Tap the tag for the <b>Defend</b> tab: the garrison report and the Oracle\'s odds for every army on its way. The red fades as soon as the last army arrives or turns back.', final: true },
  ];
  const LEAD_T = [
    { title: 'Leadership', enter: () => { closeModal(); setTab('cmd'); const c = G.cmds.slice().sort((a, b) => leadCap(b.id) - leadCap(a.id))[0]; if (c) openCmd(c.id); }, target: () => card('.leadcard') || vis('#modalCard'), text: 'A commander can only lead so many troops. <b>Leadership</b> grows with their <b>level</b>, <b>stars</b>, <b>rarity</b>, <b>ascension</b> and the rarity of their <b>gear</b>.' },
    { title: 'Two commanders', target: () => card('.leadcard') || vis('#modalCard'), text: 'A second commander on an attack adds <b>half</b> of their own leadership. Without any commander, a march is a band of at most 500.' },
    { title: 'On the dispatch screen', target: () => card('.leadcard') || vis('#modalCard'), text: 'When you send a march, the <b>Leadership</b> bar shows how full it is, and the troop sliders stop at the limit. Auto-expeditions follow the same rule.', final: true },
  ];
  const RELICS_T = [
    { title: 'Relics of the Reach', enter: () => { closeModal(); UI.wl.view = 'relics'; setTab('reports'); }, target: () => card('.reliqhead'), text: 'Every camp you defeat has a small chance to turn up a <b>relic</b>: something older than any of the realms, with its own story. Stronger camps give better odds, and the rarest only lie in strong camps.' },
    { title: 'Kept forever', target: () => card('.reliqgrid') || card('.reliqhead'), text: 'Each relic adds a small <b>permanent bonus</b> the first time you find it. A second copy melts into <b>Ember Sigils</b> for the Altar. Undiscovered relics show as question marks.' },
    { title: 'Caches', target: () => card('.reliqhead'), text: 'Sometimes a camp hides a cache of <b>Ember Sigils</b> instead. Finds are marked on the fight in the <b>War Ledger</b> too.', final: true },
  ];
  const LEDGER = [
    { title: 'The War Ledger', enter: () => { closeModal(); UI.wl.view = 'ledger'; setTab('reports'); }, target: () => card('.wltrend') || card('[data-wlv]'), text: 'Every fight against a marauder camp, by hand or on autopilot, is logged here: the last 250 of them. The top card sums up your <b>recent fights</b>: wins, average losses and which commanders did best.' },
    { title: 'Keeps happening', target: () => card('.wltrend') || card('[data-wlv]'), text: 'When the same problem shows up again and again (fatigue, routs, one troop line bleeding, being out-moved) it is listed here with the <b>talent, keystone or army change</b> that fixes it.' },
    { title: 'One fight, three notes', target: () => card('.wlrow') || card('[data-wlv]'), text: 'Tap a fight to open it: up to <b>three notes on what decided it</b>, each with an arrow pointing at what would help, troops by line, and the moves both sides used. <b>Full report and replay</b> opens the round-by-round account.', final: true },
  ];
  const rlOpen = () => { closeModal(); UI.wl.view = 'realm'; setTab('reports'); };
  const REALMLOG_T = [
    { title: 'Realm battles', enter: rlOpen, target: () => card('.rltot') || card('[data-wlv=realm]'), text: 'Every battle with another realm is kept here: rivals attacking <b>' + CN() + '</b> or your provinces, your <b>sieges</b> of their cities and provinces, and field battles against their hosts. The top card is your record attacking and defending, plunder taken and lost, and troops felled and lost.' },
    { title: 'Against each realm', enter: rlOpen, target: () => card('.rlrealms') || card('[data-wlv=realm]'), text: 'Your record against each realm. Tap a row to see only the battles with that realm. Every rival today is an <b>AI realm</b>; when other players arrive they are marked <b>Player</b> and logged the same way.' },
    { title: 'One battle', enter: rlOpen, target: () => card('.rlrow') || card('[data-wlv=realm]'), text: 'Tap a battle for both sides\' troops by line, the plunder, the wounded, and the <b>full report and replay</b>. Filter by Attacks, Defenses or Defeats above the list.', final: true },
  ];
  const NATION = [
    { title: 'Your nation', enter: () => { closeModal(); setTab('city'); }, target: () => card('.nline') || card('[data-natopen]'), text: '' + CN() + '\'s people descend from one of <b>fifteen historical nations</b>. Green chips are your strengths, red chips your weaknesses, and the percentage shows how strong your strengths are <b>right now</b>.' },
    { title: 'Power curves', target: () => card('.nline') || card('[data-natopen]'), text: 'Every nation is worth the same in total, but not at the same time. <b>Early</b> nations hit hardest before City Level 25, <b>late</b> nations shine after 50, <b>mid</b> nations peak in between, and <b>steady</b> ones never change. Weaknesses never change.' },
    { title: 'Reputation and your founder', target: () => card('.nline') || card('[data-natopen]'), text: '<b>Feared</b> nations start colder with rival realms, <b>trusted</b> ones warmer. Your nation\'s greatest captain joined you as an <b>Epic</b> commander who can only come from that nation: strong, but legendaries still climb higher.', final: true },
  ];
  const DEFENSE = [
    { title: 'Defending ' + CN() + '', enter: () => { closeModal(); setTab('city'); }, target: () => card('.cvault'), text: 'Rival realms and raiders will come for your stores one day. This card shows what they can <b>never</b> take: a share of each resource sheltered by the Keep, by that resource\'s own building, and by the <b>Royal Vault</b>. Hover a number to see the split.' },
    { title: 'Newcomer\'s Peace', target: () => vis('[data-peace]') ? card('[data-peace]', 'div') : card('.cityhero'), text: 'No rival marches on a new realm through the whole <b>Founding Era</b> (until City Level 11) and for at least two real days. Use it: upgrade, research and train. A day before it ends you get a warning. Attacking a realm provokes it, and <b>Lift early</b> ends the peace if you want the fight sooner.' },
    { title: 'The Royal Vault', target: () => card('.cvault'), text: 'The Vault shelters far more than the Keep alone and pays <b>interest</b> on the gold it guards. A siege that beats your defenders damages it; at 0% it is <b>breached</b> and raiders can reach its stores until it seals again at 60% (it mends 4% an hour, or <b>Repair now</b>). At level 25 choose a path: Counting House, Deep Strongroom or Sealed Granaries.' },
    { title: 'The wounded', target: () => card('.cvault'), text: 'When ' + CN() + ' is attacked, every defender who falls is carried to the <b>Healing Halls</b> while there are beds, and heals for free. Beyond the beds, the fallen die. Raise the Healing Halls before the peace ends.', final: true },
  ];
  const EXPED = [
    { title: 'Expeditions on autopilot', enter: () => { closeModal(); UI.asub = 'field'; setTab('army'); }, target: () => card('.cexped'), text: 'Your armies can farm marauder camps or gather resources on their own, march after march. If the page sleeps or you close the game, the time away (up to 12 hours) is played out when you come back. Press <b>Set up</b>.' },
    { title: 'Camps or gathering', enter: xpOpen, target: () => vis('#modalCard .cpol'), text: 'Choose <b>Farm marauder camps</b> (spoils and commander XP) or <b>Gather resources</b> (pick one, or let it fetch whatever you are lowest on).' },
    { title: 'How many, how long', enter: xpOpen, target: () => vis('#modalCard .xpgrid'), text: 'Set how many marches run at once, the <b>duration</b> (up to Unlimited), how much of the army stays home to defend, the <b>camp levels</b> to hunt (any range from 1 to 100; a camp rises if none is free) and the victory odds the Oracle must foresee before a march sets out.' },
    { title: 'Autopilot or your own orders', enter: xpOpen, target: () => vis('#modalCard [data-xp=auto]'), text: 'On <b>Autopilot</b> the Oracle picks each march\'s commander, troop mix and the <b>smallest force that still wins</b>. Switch it off to set every march yourself: commander, mix (or custom shares) and a fixed size.' },
    { title: 'Start, and ask the Oracle', enter: xpOpen, target: () => vis('#modalCard [data-xp=toggle]'), text: '<b>Start</b> sends the first march within seconds. <b>Ask the Oracle now</b> shows the next camp it would pick and its odds. New marches pause while an enemy army marches on ' + CN() + '; results and a log appear below.', final: true, done: () => closeModal() },
  ];
  const svOpen = () => { if (!el('#modalCard .svprot')) openSaves(); };
  const SAVES = [
    { title: 'Your saves are protected', enter: svOpen, target: () => card('#modalCard .svprot'), text: 'Open this menu with <b>☰ Menu</b> at the top. Every save carries a <b>checksum</b>, so a save that is cut short or damaged is caught instead of loaded. Each game keeps <b>two copies</b>: a new save is written and checked before the older copy is removed, so a crash mid-save cannot cost you your realm.' },
    { title: 'Backups', enter: svOpen, target: () => vis('#modalCard [data-sv=backups]'), text: 'This browser also keeps rotating <b>backups</b>: one every 5 minutes (the last 12), hourly (24), daily (30), your manual saves, and the last state of any game you delete. <b>Backups…</b> lists them with a Restore button. Restoring makes a safety copy of your current game first.' },
    { title: 'Export', enter: svOpen, target: () => vis('#modalCard [data-sv=export]'), text: '<b>Export</b> downloads this game as a single file. Keep one somewhere safe from time to time: it survives clearing your browser, and it moves your realm to another computer.' },
    { title: 'Import', enter: svOpen, target: () => vis('#modalCard [data-sv=import]'), text: '<b>Import</b> reads an exported file, checks it, and adds it as a <b>new game</b> in your list. It never overwrites a game you already have.' },
    { title: 'A save file on your computer', enter: svOpen, target: () => card('#modalCard .svfile', '.svfile'), text: 'Clearing your browser\'s site data erases games kept only in the browser. In Chrome and Edge, <b>Keep a save file…</b> picks a file on your computer that the game keeps up to date; it survives clearing the browser. After a browser restart, one click on <b>Resume saving</b> lets it carry on. To get a game back, choose <b>Returning? Open a save file</b> on the welcome screen, or use Import.' },
    { title: 'Copies on disk', enter: svOpen, target: () => card('#modalCard .svdisk', '.svdisk'), text: 'When the game runs from its own server, a copy also goes to a folder on your computer, outside the game folder: the newest save, one per day (30 kept) and your manual saves. The tick box turns it off.' },
    { title: 'If something goes wrong', enter: svOpen, target: () => vis('#modalCard'), text: 'If a save ever cannot be opened, the game shows a <b>recovery screen</b> listing every backup it can find, newest first, and keeps the damaged copy for you to download. Only one browser tab saves a game at a time, so a forgotten second tab cannot overwrite your progress.', final: true, done: () => closeModal() },
  ];
  const clOpen = () => { if (!el('#modalCard .svcloud')) openSaves(); };
  const CLOUD_T = [
    { title: 'Cloud saves', enter: clOpen, target: () => card('#modalCard .svcloud'), text: 'Open <b>☰ Menu</b> and <b>Sign in with Google</b> to keep your games in your own <b>Google Drive</b>. They go into a hidden folder that only Emberveil can see; the game cannot see or change anything else in your Drive.' },
    { title: 'Play on any device', enter: clOpen, target: () => card('#modalCard .svcloud'), text: 'On another computer or browser, open the game and sign in with the same Google account. Your games appear under <b>In your Drive</b>; <b>Play here</b> brings one over, and from then on both places sync the same game.' },
    { title: 'Staying in step', enter: clOpen, target: () => card('#modalCard .svcloud'), text: 'While you are signed in, the game you are playing uploads every couple of minutes, on <b>Save now</b> and when you leave. If another device saved newer progress first, nothing is overwritten: you <b>choose</b> which version to keep, and the other goes to <b>Backups</b>.' },
    { title: 'Signing in again', enter: clOpen, target: () => card('#modalCard .svcloud'), text: 'A Google sign-in lasts about an hour and renews on your next click. After you close the browser, a small <b>☁ Reconnect</b> button appears in the corner. <b>Sign out</b> stops syncing; your games stay in the browser and in your Drive.', final: true, done: () => closeModal() },
  ];
  const TOURS = {
    intro: { name: 'First steps', icon: '✦', desc: 'Economy, army, battle, diplomacy, your 3D city and the stars.', steps: INTRO },
    city: { name: 'Building a civilization', icon: '♜', desc: 'Ages, the building inspector, specializations, planning and the administrator.', steps: CITY, when: () => UI.tab === 'city' && !city() && G.b.keep >= 2 },
    atlas: { name: 'The Research Atlas', icon: '✦', desc: 'Disciplines, breakthroughs, research plans and scholars.', steps: ATLAS, when: () => !!el('#atlas') },
    realms: { name: 'The living Reach', icon: '⚑', desc: 'Lenses, the Court, doctrine, dossiers, intelligence, markets and the Chronicle.', steps: REALMS, when: () => UI.tab === 'realms' },
    studio: { name: 'The Commander Studio', icon: '⚔', desc: 'Talent roads, planning, simulation, gear and the Creator.', steps: STUDIO, when: () => !!el('#cstudio') },
    muster: { name: 'Auto-training and the garrison', icon: '⚒', desc: 'The Muster, reserves, answering threats, and your garrison\'s strengths and weaknesses.', steps: MUSTER, when: () => UI.tab === 'army' && UI.asub === 'train' && !!el('.cmuster') },
    districts: { name: 'New buildings by City Level', icon: '⚖', desc: 'Twelve buildings that open as your city grows, and what each one does.', steps: DISTRICTS_T, when: () => UI.tab === 'city' },
    speedups: { name: 'Speedups', icon: '⏩', desc: 'Cut time off construction and research.', steps: SPEED_T, when: () => UI.tab === 'city' && !!el('.spdcard') },
    signature: { name: 'Signature abilities', icon: '✦', desc: 'The one move each commander has that no one else does.', steps: SIG_TOUR, when: () => !!el('#modalCard .abil.sig') },
    nationunit: { name: 'Nation unit', icon: '⚔', desc: 'Your nation\'s signature troop and how the Barracks makes it stronger.', steps: NUNIT_T, when: () => !!el('.natunit') },
    wallcmd: { name: 'Wall commanders and the shield', icon: '⛨', desc: 'Two commanders on the walls for a large defense bonus, and the 3-day shield after an attack.', steps: WALLCMD_T, when: () => !!el('#modalCard .wallcmd') },
    firstloss: { name: 'After a defeat at home', icon: '🏚', desc: 'The letter that opens when ' + CN() + ' falls: losses, the wounded, and how to come back.', steps: FIRSTLOSS_T, when: () => !!el('.flmodal') },
    camps: { name: 'Marauder camps', icon: '⛺', desc: 'Camp levels 1–100 that follow their lands, instant respawns, fledgling camps, and expeditions that go for the highest camp you can beat.', steps: CAMPS_T, when: () => G.camps.some(c => c.lvl > 1) && (G.prog && G.prog.campWins > 0 || (G.reports || []).some(r => r.youAtk && /Camp/.test(r.title || ''))) },
    campfinder: { name: 'Find a camp', icon: '⛺', desc: 'The map button that finds or raises a camp of any level in the land you have explored.', steps: CF_T, when: () => !!el('#cfBtn') && G.b.keep >= 3 },
    xpcmds: { name: 'Commanders on expeditions', icon: '⚙', desc: 'Choose which commanders Auto-expeditions sends, and who it raises first.', steps: XPC_T, when: () => !!el('#modalCard .xpcmds') },
    widerealm: { name: 'The wide realm', icon: '🗺', desc: 'A map 100 times the area, several rival cities in every faction, long roads and a Spire that sees further.', steps: WIDE_T, when: () => !UI.inCity },
    rostersort: { name: 'Sorting the roster', icon: '⇅', desc: 'Sort your commanders by rarity, level, stars, Leadership and more.', steps: RSORT_T, when: () => G.cmds.length >= 2 && UI.tab === 'cmd' },
    pairbest: { name: 'The best pair, by battle', icon: '★', desc: '★ Best and Strongest first choose commander pairs by simulated battles.', steps: PAIRBEST_T, when: () => G.cmds.length >= 3 && UI.tab === 'army' },
    harvestsig: { name: "Gatherers' signatures", icon: '⛏', desc: 'Gatherers have a gathering signature, with the Bonus haul.', steps: HARVSIG_T, when: () => G.cmds.some(c => typeof isHarvester === 'function' && isHarvester(cmdDef(c.id))) && UI.tab === 'cmd' },
    legendroads: { name: 'Legendary roads', icon: '✦', desc: 'Legendaries walk their own, stronger version of each road.', steps: LEGROAD_T, when: () => G.cmds.some(c => (cmdDef(c.id) || {}).rarity === 4) && UI.tab === 'cmd' },
    altarjoin: { name: 'Epic and Legendary calls', icon: '✦', desc: 'Epic and Legendary calls recruit outright; lower rarities and repeats bring fragments.', steps: ALTARJOIN_T, when: () => UI.tab === 'cmd' && UI.csub === 'altar' },
    twocmd: { name: 'Two commanders on every march', icon: '⚔', desc: 'No march sets out without a leader and a second commander.', steps: TWOCMD_T, when: () => G.cmds.length >= 2 && UI.tab === 'army' },
    xpaway: { name: 'Expeditions while you are away', icon: '☾', desc: 'Auto-expeditions play out the time the page slept or the game was closed, up to 12 hours.', steps: XPAWAY_T, when: () => !!(G.exped && G.exped.on) },
    cityname: { name: 'Your city\'s name', icon: '✎', desc: 'Named for your nation, then named by you at City Level 3.', steps: CNAME_T, when: () => !!(G.prog && G.prog.cityNamed) && UI.tab === 'city' },
    settle: { name: 'Settlements', icon: '⌂', desc: 'What your provinces are, what they give you, and developing or fortifying them over time.', steps: SETTLE_T, when: () => !!(G.world && G.world.provs.some(q => q.owner === 'you' && !q.seat)) },
    bands: { name: 'Marauder bands and chests', icon: '🐺', desc: 'Six bands with their own troops, weaknesses and rewards; chests on every win; more XP by hand.', steps: BAND_T, when: () => UI.sel && UI.sel.kind === 'camp' && G.camps.some(c => c.band) },
    deeds: { name: 'Keep prerequisites', icon: '♜', desc: 'Army, research and camps beaten: what the Keep needs, besides buildings, to enter each new Age.', steps: DEEDS_T, when: () => G.b.keep >= 6 },
    scout: { name: 'Scouting', icon: '🔭', desc: 'Send scouts to rival cities for a report on their troops, weakest line and stores.', steps: SCOUT_T, when: () => (G.b.watchtower || 0) >= 1 },
    dock: { name: 'Building inside the city', icon: '🔨', desc: 'The build dock in the walled city: cards for every building, filters, and the camera flies to what you tap.', steps: DOCK_T, when: () => !!City3D.active },
    gear: { name: 'Equipment and crafting', icon: '⚒', desc: 'What armor and gear do, where they come from, and crafting them from marauder materials.', steps: GEAR_T, when: () => G.cmds.length >= 1 && (G.prog.stats.campWins || 0) >= 2 },
    journey: { name: 'The Wayfarer\'s Road', icon: '🥾', desc: 'The board-game road you walk with Waystones from building, research, gathering and tasks, for speedups, blessings and rewards found nowhere else.', steps: JOURNEY_T, when: () => !!el('#jyBtn') && G.b.keep >= 2 },
    space: { name: 'Into the stars', icon: '⟁', desc: 'The Astral Spaceport (from the Age of Discovery), your first ship, the star map, mining and the cockpit.', steps: SPACE_T, when: () => G.b.keep >= SPACEPORT_AT },
    heal: { name: 'The Healing Halls', icon: '✚', desc: 'The Army tab\'s Healing sub-tab: wounded troops, beds and healing.', steps: HEAL_T, when: () => UI.tab === 'army' && UI.asub === 'heal' },
    slots: { name: 'March slots', icon: '⚑', desc: 'How many armies can be out at once, and the Ages that add more (up to 6).', steps: SLOTS_T, when: () => UI.tab === 'army' && UI.asub === 'field' },
    roster2: { name: 'Duties and longer roads', icon: '✦', desc: '200 new commanders, duties, rarity-length roads, max-before-next, Ascension and Mythic stops.', steps: ROSTER_T, when: () => G.cmds.length > 0 },
    nodes: { name: 'Gathering deposits', icon: '⛏', desc: 'Deposit levels 1–100, Find a deposit, and how auto-gathering picks the best trip.', steps: NODES_T, when: () => !!el('#nfBtn') && G.b.keep >= 3 },
    raidglow: { name: 'Armies marching on you', icon: '⚠', desc: 'The red screen edge and the tag that warn you an enemy is on the way.', steps: RAID_T, when: () => !!(window.RaidGlow && RaidGlow.on) },
    leadership: { name: 'Leadership', icon: '⚑', desc: 'How many troops each commander can lead, and what raises it.', steps: LEAD_T, when: () => !!el('#modalCard .leadcard') },
    relics: { name: 'Relics of the Reach', icon: '✧', desc: 'Rare finds in marauder camps, their stories and their bonuses.', steps: RELICS_T, when: () => UI.tab === 'reports' && UI.wl && UI.wl.view === 'relics' },
    realmlog: { name: 'Realm battles', icon: '⚑', desc: 'Every attack on ' + CN() + ' and every siege you launch, with your record against each realm.', steps: REALMLOG_T, when: () => UI.tab === 'reports' && UI.wl && UI.wl.view === 'realm' && !!el('.rltot') },
    ledger: { name: 'The War Ledger', icon: '⚔', desc: 'Every marauder fight, what decided it, and which talents would help.', steps: LEDGER, when: () => UI.tab === 'reports' },
    nation: { name: 'Your nation', icon: '⚑', desc: 'Strengths, weaknesses, power curves, reputation and your founding commander.', steps: NATION, when: () => UI.tab === 'city' && !city() },
    defense: { name: 'Defending ' + CN() + '', icon: '⛁', desc: 'Newcomer\'s Peace, raid protection, the Royal Vault and the wounded.', steps: DEFENSE, when: () => UI.tab === 'city' && !city() && !!el('.cvault') && G.b.keep >= 3 },
    exped: { name: 'Expeditions on autopilot', icon: '⚙', desc: 'Farm camps or gather on a loop: marches, duration, autopilot and the Oracle.', steps: EXPED, when: () => UI.tab === 'army' && UI.asub === 'field' && !!el('.cexped') },
    saves: { name: 'Keeping your realm safe', icon: '💾', desc: 'Checksums, backups, export and import, a save file on your computer, disk copies and recovery.', steps: SAVES, when: () => !!el('#modalCard .svprot') },
    cloud: { name: 'Cloud saves', icon: '☁', desc: 'Keep your games in Google Drive and play them on any device.', steps: CLOUD_T, when: () => !!el('#modalCard .svcloud') && typeof Cloud !== 'undefined' && Cloud.configured },
    progress: { name: 'Long-term progress', icon: '❦', desc: 'Guide, chapters, realm talents, events and the Legacy.', steps: PROGRESS, when: () => UI.tab === 'guide' },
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
    const waiting = s.wait && !back, T = TOURS[tour];
    const dots = S.length <= 14 ? `<div class="tdots">${S.map((_, j) => `<i class="${j < i ? 'd' : j === i ? 'c' : ''}"></i>`).join('')}</div>` : '';
    el('#tutCard').innerHTML = `<div class="row sp"><span class="step">${T.icon} ${T.name} · ${i + 1} / ${S.length}</span><button class="btn ghost xs" data-t="end" title="End this tour (you can resume later)">✕</button></div>
      <div class="h mt">${s.title}</div><p class="small">${s.text}</p>${waiting ? '<div class="wait">Waiting for you… or skip this step</div>' : ''}${dots}
      <div class="row sp mt" style="gap:6px"><span>${i > 0 ? '<button class="btn ghost sm" data-t="back">‹ Back</button>' : (tour === 'intro' && i === 0 ? '<button class="btn ghost sm" data-t="end">Skip tour</button>' : '')}</span>
      <span class="row" style="gap:6px">${waiting ? '<button class="btn ghost sm" data-t="next">Skip step ›</button>' : `<button class="btn sm" data-t="next">${s.final ? 'Finish' : s.next && !s.wait ? s.next : 'Next ›'}</button>`}</span></div>`;
    position();
  }
  function position() {
    const s = steps()[cur]; if (!s) return;
    let r = null; try { r = s.target ? s.target() : null; } catch (e) { r = null; }
    const spot = el('#tutSpot'), cardEl = el('#tutCard'), cw = 340, ch = cardEl.offsetHeight || 180, pad = 8;
    if (!r) { spot.className = 'none'; Object.assign(spot.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px' }); cardEl.style.left = (innerWidth - cw) / 2 + 'px'; cardEl.style.top = (innerHeight - ch) / 2 + 'px'; return; }
    const big = r.width * r.height > innerWidth * innerHeight * .2;
    spot.className = big ? 'soft' : '';
    Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    let x, y;
    if (big) { x = r.left > innerWidth / 2 ? 16 : innerWidth - cw - 16; y = 84; if (r.left < 300 && r.right > innerWidth - 300) { x = (innerWidth - cw) / 2; y = innerHeight - ch - 20; } }
    else if (r.width > innerWidth * .45) { x = clamp(r.left + r.width / 2 - cw / 2, 12, innerWidth - cw - 12); y = r.bottom + 18; if (y + ch > innerHeight - 12) y = r.top - ch - 18; }
    else { x = r.left > innerWidth / 2 ? r.left - cw - 24 : r.right + 24; if (x < 12 || x + cw > innerWidth - 12) x = clamp(r.left + r.width / 2 - cw / 2, 12, innerWidth - cw - 12); y = clamp(r.top + r.height / 2 - ch / 2, 80, innerHeight - ch - 12); }
    if (y < 12) y = 12;
    cardEl.style.left = x + 'px'; cardEl.style.top = y + 'px';
  }
  function advance() { if (!tour) return; const s = steps()[cur]; try { s && s.done && s.done(); } catch (e) { } back = false; if (s && s.final) return finish(); show(cur + 1); }
  function goBack() { if (cur <= 0) return; back = true; entered = -1; show(cur - 1); }
  function stop() { window.__promptAt = Date.now(); el('#tut').classList.add('hidden'); clearInterval(timer); timer = 0; cur = -1; tour = null; st().cur = null; }
  function finish() { const id = tour, s = steps()[cur]; try { s && s.done && s.done(); } catch (e) { } rec(id).done = true; rec(id).at = 0; stop(); notify(id === 'intro' ? 'Tutorial complete. The Reach is yours. More tours wait under ?' : `Tour complete: ${TOURS[id].name}`, 'season'); }
  function end() { const id = tour, at = cur; stop(); if (id) { rec(id).at = at; if (id === 'intro') rec(id).done = true; } notify(`Tour paused. Press ? to resume ${TOURS[id] ? TOURS[id].name : 'it'} or start another.`); }
  function startTour(id, from = 0) {
    if (!TOURS[id]) return; if (tour) stop(); closeOffer(); tour = id; entered = -1; back = false; st().offered[id] = 1;
    if (timer) clearInterval(timer); timer = setInterval(tick, 150); show(clamp(from, 0, TOURS[id].steps.length - 1));
  }
  function tick() {
    if (cur < 0 || !tour) return; const s = steps()[cur];
    if (s.wait && !back) { let ok = false; try { ok = s.wait(); } catch (e) { } if (ok) return advance(); }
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
  function menu() { if (tour) end(); openModal(`<div class="h big" style="font-size:22px">Tours</div><p class="small mute">Every tour can be paused, resumed, stepped back and replayed. New features come with their own tour.</p>${menuHTML()}<div class="row end mt"><button class="btn ghost" data-act="close">Close</button></div>`); }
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
