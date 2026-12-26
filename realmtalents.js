/* Realm Talents: five disciplines of talents that change how the realm plays, bridges between them,
   hidden talents found by playing, build titles. Data first, then the rules for learning them.
   Effects: k = realm modifier keys per rank (read through realmMod), b = battle keys per rank (your armies),
   fx = a mechanic implemented in realmhooks.js, which checks rk(id). */

const RT_RAR = {
  mi: { name: 'Minor', cost: 1 }, ma: { name: 'Major', cost: 3 }, ks: { name: 'Keystone', cost: 5 },
  lg: { name: 'Legendary', cost: 8 }, hd: { name: 'Hidden', cost: 3 }, x: { name: 'Bridge', cost: 4 }, tri: { name: 'Triune', cost: 6 },
};
const RT_DISC = {
  economy: { name: 'Economy', land: 'The Gilded Delta', col: '#ffd166', paths: { road: 'The Caravan Road', coin: 'The Countinghouse', wheel: 'The Sowing Wheel' } },
  military: { name: 'Military', land: 'The Warhost', col: '#ff6b5e', paths: { van: 'Vanguard', bul: 'Bulwark', rea: 'Reaper', vet: 'Veterancy' } },
  construction: { name: 'Construction', land: 'The Blueprint', col: '#c9a27a', paths: { scaf: 'The Scaffold Guild', arch: 'The Master Architect', stone: 'Living Stone' } },
  diplomacy: { name: 'Diplomacy', land: 'The Loom', col: '#7cc4ff', paths: { merch: 'Merchant Confederation', pup: 'Puppet Master', sanc: 'Sanctuary', agent: 'Double Agent' } },
  astral: { name: 'Astral', land: 'The Orrery', col: '#b48cff', paths: { wright: 'Starwright', miner: 'Voidminer', aug: 'Augury', chrono: 'Chronomancy' } },
};
const RT_GATE = 3;          // depth d opens after 3·d points in that discipline
const RT_KS_MAX = 2;        // keystones per discipline
const RT_X_NEED = 15;       // points in each parent discipline for a bridge talent
const RT_TRI_NEED = 20;

// [id, name, disc, path, rarity, ranks, depth, opts]
const RT_LIST = [
  /* ---------------- ECONOMY ---------------- */
  ['e_seal', "Steward's Seal", 'economy', 'root', 'mi', 5, 0, { k: { prod: .02 }, f: 'Every ledger, one hand.' }],
  ['e_furrows', 'Hearth Furrows', 'economy', 'wheel', 'mi', 3, 1, { k: { prod_food: .04 }, req: ['e_seal'], t: 'During Rain, grain +2% more per rank.', fx: 1, f: 'Grain sown where rain falls.' }],
  ['e_charcoal', 'Charcoal Rights', 'economy', 'wheel', 'mi', 3, 1, { k: { prod_wood: .04 }, req: ['e_seal'], f: 'The forest pays its tithe in smoke.' }],
  ['e_quarry', 'Quarry Songs', 'economy', 'wheel', 'mi', 3, 2, { k: { prod_stone: .04 }, req: ['e_charcoal'], f: 'Hammers keep the work-chant\'s time.' }],
  ['e_assay', "Assayers' Bench", 'economy', 'coin', 'mi', 3, 1, { k: { prod_gold: .04 }, req: ['e_seal'], f: 'Every coin bitten twice.' }],
  ['e_axles', 'Broad Axles', 'economy', 'road', 'mi', 3, 1, { k: { load: .04 }, req: ['e_seal'], f: 'Wider wheels, heavier loads.' }],
  ['e_marks', "Pathfinders' Marks", 'economy', 'road', 'mi', 3, 1, { k: { gather: .04 }, req: ['e_seal'], f: 'Chalk marks on every milestone.' }],
  ['e_lanterns', 'Homeward Lanterns', 'economy', 'road', 'mi', 2, 2, { req: ['e_marks'], t: 'Armies heading home travel {8}% faster.', fx: 1, f: 'Lanterns lit for those coming home.' }],
  ['e_tally', "Quartermaster's Tally", 'economy', 'road', 'mi', 3, 2, { b: { loot: .05 }, req: ['e_axles'], f: 'Nothing left on the field.' }],
  ['e_sacks', 'Lucky Sacks', 'economy', 'road', 'mi', 3, 3, { req: ['e_marks'], t: '{3}% chance a gathering trip brings home 50% more, without draining the deposit.', fx: 1, f: 'Someone always finds the extra sack.' }],
  ['e_tolls', 'Tollkeepers', 'economy', 'coin', 'mi', 3, 2, { k: { mfee: .1 }, req: ['e_assay'], f: 'The bridge pays for itself.' }],
  ['e_clerks', 'Vault Clerks', 'economy', 'coin', 'mi', 3, 2, { k: { vint: .15 }, req: ['e_assay'], f: 'Ink-stained hands, compounding sums.' }],
  ['e_coffers', 'Sealed Coffers', 'economy', 'coin', 'mi', 3, 3, { k: { protect: .08 }, req: ['e_clerks'], f: 'What is hidden cannot be taken.' }],
  ['e_scribes', 'Contract Scribes', 'economy', 'coin', 'mi', 2, 3, { req: ['e_tolls'], t: 'Trade contracts pay {8}% more.', fx: 1, f: 'Fine print, finer profit.' }],
  ['e_winter', 'Winter Stores', 'economy', 'wheel', 'mi', 2, 3, { req: ['e_furrows'], t: 'The winter grain penalty shrinks by {25}%.', fx: 1, f: 'Cellars dug deep before the frost.' }],
  ['e_cellars', 'Storm Cellars', 'economy', 'wheel', 'mi', 1, 4, { req: ['e_winter'], t: 'Thunderstorms and Snowfall no longer slow production.', fx: 1, f: 'Shutters down, kilns lit.' }],
  ['e_fairs', 'Harvest Fairs', 'economy', 'wheel', 'mi', 2, 4, { k: { prod_food: .02, prod_gold: .02 }, req: ['e_quarry'], f: 'Music, mead, and a tax on both.' }],
  ['e_wagons', 'Wagonwrights', 'economy', 'road', 'ma', 1, 3, { k: { load: .12, march: -.04 }, req: ['e_axles'], t: 'Supply wagons restore 1% of your fallen each round for the first 6 rounds.', fx: 1, f: 'Behind every army, a creaking train.' }],
  ['e_floors', 'False Floors', 'economy', 'road', 'ma', 1, 4, { req: ['e_wagons'], t: 'Gold weighs nothing: gold deposits fill twice your carry load, and city raids take their whole gold share past the cargo limit.', fx: 1, f: 'Gold rides beneath the grain.' }],
  ['e_mercy', 'Mercy Road', 'economy', 'road', 'ma', 1, 4, { req: ['e_wagons'], t: 'Empty cargo space carries home up to 40% of those who would die (2 load each). They reach the Healing Halls when the army returns.', fx: 1, f: 'Empty wagons carry the fallen home.' }],
  ['e_night', 'Night Market', 'economy', 'road', 'ma', 1, 5, { req: ['e_axles', 'e_assay'], t: 'An army returning at least 90% full has a 15% chance to draw a travelling merchant with three offers (once per 3 hours).', fx: 1, f: 'Full wagons draw curious lanterns.' }],
  ['e_futures', 'Ember Futures', 'economy', 'coin', 'ma', 1, 4, { req: ['e_clerks'], t: 'Escrow up to 2 hours of one resource\'s output; 8 hours later 115% returns. One contract per resource.', fx: 1, act: 1, f: 'Sell tomorrow\'s harvest today.' }],
  ['e_bourse', 'Bourse Whispers', 'economy', 'coin', 'ma', 1, 3, { req: ['e_tolls'], t: 'Sales at exchanges priced 1.6 or higher earn 10% more.', fx: 1, f: 'Rumour travels faster than caravans.' }],
  ['e_seed', 'Seedbearers', 'economy', 'wheel', 'ma', 1, 5, { req: ['e_marks', 'e_quarry'], t: 'A deposit your gatherers empty sprouts a richer one nearby (+30%).', fx: 1, f: 'Every emptied vein leaves a seed.' }],
  ['e_weather', 'Weatherwise Almanac', 'economy', 'wheel', 'ma', 1, 3, { req: ['e_furrows'], t: 'Every sky pays: Rain +10% grain, Clear +6% stone, Mist +10% gold, Storm +15% timber, Snow +15% gathering.', fx: 1, f: 'Read the sky, plant the week.' }],
  ['e_golden', 'Golden Hour', 'economy', 'wheel', 'ma', 1, 4, { req: ['e_charcoal', 'e_assay'], t: 'Once a day, ring the bells: all production +30% for one hour.', fx: 1, act: 1, f: 'The bells ring; every hand works.' }],
  ['e_fallow', 'The Fallow Decree', 'economy', 'wheel', 'ks', 1, 6, { any: ['e_winter', 'e_weather'], t: 'One resource lies fallow (−60%); the other three +15%. The fallow field rests (1 per hour, up to 24). Changing the decree (every 6 hours) blooms the rested field: +3% per rest for 12 hours.', fx: 1, act: 1, f: 'Rest one field; feed three.' }],
  ['e_prince', 'Merchant Prince', 'economy', 'coin', 'ks', 1, 6, { k: { prod_gold: .3, mfee: 1, prod_food: -.15 }, req: ['e_bourse'], ex: ['e_hoard'], t: '+2% gold per trade partner.', fx: 1, f: 'The court counts in coin.' }],
  ['e_hoard', "Hoarder's Creed", 'economy', 'coin', 'ks', 1, 6, { k: { vint: .5, protect: .25 }, req: ['e_coffers'], ex: ['e_prince'], t: 'Exchange sales earn 20% less.', fx: 1, f: 'Gold sleeps; gold breeds.' }],
  ['e_litter', 'Oath of the Litter-Bearers', 'economy', 'road', 'ks', 1, 6, { b: { loot: -.15 }, req: ['e_mercy'], t: 'Mercy Road carries home up to 80% of the dead, and they come home healed.', fx: 1, f: 'No one is left on the field.' }],
  ['e_road', 'The Golden Road', 'economy', 'road', 'lg', 1, 10, { req: ['e_floors'], any: ['e_litter', 'e_fallow'], t: 'A gathering army that comes home full opens a trade lane to that deposit for 2 hours: it keeps harvesting at 25% of the army\'s rate with no troops.', fx: 1, f: 'Where wagons go, roads remember.' }],
  ['e_ages', 'Ledger of Ages', 'economy', 'coin', 'lg', 1, 10, { req: ['e_futures'], any: ['e_prince', 'e_hoard', 'e_fallow'], t: 'Time away counts up to 20 hours instead of 12, and production while away pays 110%.', fx: 1, f: 'The realm prospers in your absence.' }],
  ['e_panic', "Panic-Seller's Instinct", 'economy', 'coin', 'hd', 1, 0, { t: 'Sales at exchanges priced 1.8 or higher earn 10% more and move the price half as much.', fx: 1, hint: ['When the Reach is hungriest, the ledger is kindest.', 'scarcity'], f: 'Sell into the panic.' }],
  ['e_brimming', 'Brimming Holds', 'economy', 'road', 'hd', 1, 0, { t: 'A full return settles its sacks: +5% of the main cargo.', fx: 1, hint: ['Fill the wagon to the last nail, twenty times over.', 'full holds'], f: 'Not one nail more.' }],
  ['e_stormfor', 'Storm Foragers', 'economy', 'wheel', 'hd', 1, 0, { t: 'During Thunderstorms and Snowfall: gathering +25%, and marches lose only half the weather\'s slowdown.', fx: 1, hint: ['Fortune favours those who walk in thunder.', 'storms'], f: 'The thunder covers our footsteps.' }],

  /* ---------------- MILITARY ---------------- */
  ['m_steel', 'Keen Steel', 'military', 'root', 'mi', 3, 0, { k: { atk: .015 }, f: 'Edges that don\'t dull.' }],
  ['m_mail', 'Tempered Mail', 'military', 'root', 'mi', 3, 0, { k: { def: .015 }, f: 'Iron remembers the hammer.' }],
  ['m_lance', 'Lance Drill', 'military', 'van', 'mi', 2, 1, { k: { spear_atk: .03, spear_def: .03 }, req: ['m_steel'], f: 'Shoulder to shoulder, point to point.' }],
  ['m_bow', 'Bow Drill', 'military', 'van', 'mi', 2, 1, { k: { archer_atk: .03, archer_def: .03 }, req: ['m_steel'], f: 'Loose on the drum.' }],
  ['m_saddle', 'Saddle Drill', 'military', 'van', 'mi', 2, 1, { k: { rider_atk: .03, rider_def: .03 }, req: ['m_steel'], f: 'Knee and rein as one.' }],
  ['m_engine', 'Engine Drill', 'military', 'van', 'mi', 2, 1, { k: { siege_atk: .03, siege_def: .03 }, req: ['m_steel'], f: 'Wind the arm, mark the arc.' }],
  ['m_volley', 'First Volley', 'military', 'van', 'mi', 2, 2, { b: { opener: .05 }, req: ['m_bow'], f: 'The first breath of battle is ours.' }],
  ['m_roads', 'War Roads', 'military', 'van', 'mi', 2, 1, { k: { march: .03 }, req: ['m_steel'], f: 'Every road leads to the front.' }],
  ['m_hides', 'Thick Hides', 'military', 'bul', 'mi', 2, 1, { k: { hp: .02 }, req: ['m_mail'], f: 'Leather over linen over grit.' }],
  ['m_rampart', 'Rampart Wardens', 'military', 'bul', 'mi', 3, 1, { k: { wall: .06 }, req: ['m_mail'], f: 'Every crenel has a name.' }],
  ['m_shelter', 'Shelter Keepers', 'military', 'bul', 'mi', 2, 2, { k: { protect: .05 }, req: ['m_rampart'], f: 'Bread behind stone.' }],
  ['m_steady', 'Steady Ranks', 'military', 'bul', 'mi', 2, 2, { b: { morale: .05 }, req: ['m_hides'], f: 'Hold. Hold. Hold.' }],
  ['m_surgeons', 'Field Surgeons', 'military', 'rea', 'mi', 2, 0, { b: { mend: .03 }, f: 'A cot is a second chance.' }],
  ['m_beds', 'Bed Wards', 'military', 'rea', 'mi', 2, 1, { k: { beds: .08 }, req: ['m_surgeons'], f: 'One more cot in every hall.' }],
  ['m_mending', 'Quick Mending', 'military', 'rea', 'mi', 2, 2, { k: { heal: .08 }, req: ['m_beds'], f: 'Stitch, splint, send.' }],
  ['m_packs', 'Pack Trains', 'military', 'rea', 'mi', 2, 1, { k: { load: .04 }, req: ['m_surgeons'], f: 'The mules know the way.' }],
  ['m_drill', 'Drillmasters', 'military', 'vet', 'mi', 3, 0, { k: { tspeed: .03 }, f: 'Again. Faster. Again.' }],
  ['m_college', 'War College', 'military', 'vet', 'mi', 2, 2, { k: { cmdxp: .05, lead: .02 }, req: ['m_drill'], f: 'Old generals teach young ones.' }],
  ['m_grudge', 'Grudge Ledger', 'military', 'van', 'ma', 1, 3, { req: ['m_volley'], t: 'Each defeat by a foe writes a Grudge (up to 3): +6% attack against that foe per Grudge. Beating them clears it and pays commander XP.', fx: 1, f: 'Every defeat is written down. Every debt is paid.' }],
  ['m_forced', 'Forced March', 'military', 'van', 'ma', 1, 4, { req: ['m_roads'], t: 'While ordered: marches +35% faster, but fatigue comes 4 rounds sooner and attack −4%.', fx: 1, act: 1, f: 'Arrive first. Rest never.' }],
  ['m_harvest', 'Blood Harvest', 'military', 'rea', 'ma', 1, 3, { req: ['m_packs'], t: 'After a victory, gain 15% of the training cost of every enemy you killed (capped by the camp\'s loot).', fx: 1, f: 'Armour, arrows, rations: the dead pay their way.' }],
  ['m_echoes', 'Legion of Echoes', 'military', 'rea', 'ma', 1, 5, { req: ['m_harvest'], t: 'A quarter of your dead become Echoes (up to 10% of your army). Echoes join your next battle in round 3 at 60% strength; half the survivors return.', fx: 1, f: 'They fell. They did not leave.' }],
  ['m_turncoats', 'Turncoats', 'military', 'rea', 'ma', 1, 6, { req: ['m_harvest'], t: 'Beating a fair camp recruits 4% of its survivors (up to 5% of your army a day).', fx: 1, f: 'Some foes kneel. Strong ones are worth keeping.' }],
  ['m_shieldwall', 'Shieldwall', 'military', 'bul', 'ma', 1, 3, { req: ['m_steady'], t: 'While outnumbered: damage taken −8%, and −2% more each round from round 3 (up to −18%).', fx: 1, f: 'Outnumbered is not outfought.' }],
  ['m_sally', 'Sally Forth', 'military', 'bul', 'ma', 1, 5, { req: ['m_rampart'], t: 'When the city repels an attack, the fleeing attackers lose another 25%.', fx: 1, f: 'The gate opens behind the fleeing.' }],
  ['m_honors', 'Veteran Honors', 'military', 'vet', 'ma', 1, 4, { req: ['m_college'], any: ['m_grudge', 'm_shieldwall'], t: 'Each troop line earns Honor from victories against strong foes and loses it to deaths. Blooded (100) +3%, Hardened (300) +6%, Storied (600) +10% attack and defense for that line.', fx: 1, f: 'Survivors carry stories, and stories carry spears.' }],
  ['m_banners', 'Banners of the Fallen', 'military', 'vet', 'ma', 1, 6, { req: ['m_honors'], t: '30% of lost Honor becomes Banner Honor, which is never lost.', fx: 1, f: 'Name the dead, and the living stand taller.' }],
  ['m_glory', 'Glory or Death', 'military', 'van', 'ks', 1, 7, { k: { atk: .15 }, req: ['m_grudge'], ex: ['m_citadel'], t: 'Your armies never rout. Victories bring 20% more loot. On defeat, far more of the fallen die.', fx: 1, f: 'There is no road home but through them.' }],
  ['m_citadel', 'Citadel Doctrine', 'military', 'bul', 'ks', 1, 7, { k: { wall: .5 }, req: ['m_shieldwall'], ex: ['m_glory'], t: 'Defending the city: morale loss −30%. Marches: attack −10% and 10% slower.', fx: 1, f: 'The walls are the army.' }],
  ['m_reaper', "Reaper's Covenant", 'military', 'rea', 'ks', 1, 7, { k: { heal: -.4 }, req: ['m_echoes'], t: 'Half your dead become Echoes, the pool holds 15% of your army, and Echoes fight at 80%.', fx: 1, f: 'Grief is a resource.' }],
  ['m_few', 'Few and Proud', 'military', 'vet', 'ks', 1, 7, { k: { tspeed: -.25 }, req: ['m_honors'], ex: ['m_horde'], t: 'Honor is earned twice as fast, and new recruits dilute it half as much.', fx: 1, f: 'Ten hundred who remember beat ten thousand who don\'t.' }],
  ['m_horde', 'Horde Doctrine', 'military', 'vet', 'ks', 1, 7, { k: { tspeed: .3, def: -.1 }, req: ['m_college'], ex: ['m_few'], t: 'Training costs 20% less. Honor can\'t rise above Blooded.', fx: 1, f: 'Numbers are their own argument.' }],
  ['m_endless', 'The Endless Campaign', 'military', 'van', 'lg', 1, 10, { req: ['m_forced'], any: ['m_glory', 'm_horde'], t: 'After a camp victory with 60% of the host standing, the army marches on to the nearest camp no stronger than the last (up to 3 more), +5% attack per stop.', fx: 1, f: 'The war does not end; it moves.' }],
  ['m_legend', 'Living Legend', 'military', 'vet', 'lg', 1, 10, { req: ['m_banners'], t: 'Your most honored line is the Named Legion: its Honor never falls below 300, and every line earns Honor 50% faster.', fx: 1, f: 'Some legions outlive their kingdoms.' }],
  ['m_pyrrhic', 'Pyrrhic Saint', 'military', 'rea', 'hd', 1, 0, { t: 'Below 40% strength: attack +20% and damage taken −10%.', fx: 1, hint: ['Some victories cost everything. Win them anyway.', 'costly victories'], f: 'Saint of the last ten men.' }],
  ['m_ashen', 'Ashen Purity', 'military', 'van', 'hd', 1, 0, { k: { siege_atk: .15, siege_def: .1 }, hint: ['Fire alone can clear a field.', 'engines only'], f: 'Nothing left to burn.' }],
  ['m_dread', 'Dread Banner', 'military', 'van', 'hd', 1, 0, { t: 'Enemies lose 15% more morale.', fx: 1, hint: ['Break their will before their bones.', 'early routs'], f: 'They see the banner and remember.' }],

  /* ---------------- CONSTRUCTION ---------------- */
  ['c_plumb', 'Plumb Line', 'construction', 'root', 'mi', 5, 0, { k: { bspeed: .03 }, f: 'True walls rise faster.' }],
  ['c_qmason', 'Quarter-masons', 'construction', 'scaf', 'mi', 5, 1, { k: { bcost: .02 }, req: ['c_plumb'], f: 'Measure twice, cut once.' }],
  ['c_bell', "Foreman's Bell", 'construction', 'scaf', 'mi', 2, 2, { req: ['c_plumb'], t: 'A build started within a minute of a builder finishing takes {4}% less time.', fx: 1, f: 'The bell rings; tools change hands.' }],
  ['c_keepw', 'Keepwrights', 'construction', 'scaf', 'mi', 3, 2, { req: ['c_qmason'], t: 'Keep upgrades take {5}% less time.', fx: 1, f: 'The Keep is everyone\'s work.' }],
  ['c_yard', "Producers' Yard", 'construction', 'scaf', 'mi', 3, 2, { req: ['c_qmason'], t: 'Sunfields, Timberworks, Stonecut and Mint upgrades cost {4}% less.', fx: 1, f: 'Fields first, then flags.' }],
  ['c_warsc', 'War Scaffolds', 'construction', 'stone', 'mi', 3, 2, { req: ['c_plumb'], t: 'War Hall, Walls and Healing Halls take {6}% less time.', fx: 1, f: 'Barracks before ballrooms.' }],
  ['c_scholar', "Scholars' Wing", 'construction', 'arch', 'mi', 2, 2, { req: ['c_plumb'], t: 'Academy, Watchtower and Spaceport take {6}% less time.', fx: 1, f: 'Towers for the stargazers.' }],
  ['c_apprent', 'Apprentices', 'construction', 'scaf', 'mi', 3, 3, { req: ['c_bell'], t: 'Construction speedups cut {5}% more.', fx: 1, f: 'Eager hands stretch every hour.' }],
  ['c_draft', 'Drafting Room', 'construction', 'arch', 'mi', 3, 1, { k: { rspeed: .03 }, req: ['c_plumb'], f: 'Plans drawn while bricks dry.' }],
  ['c_retool', 'Guild Retooling', 'construction', 'arch', 'mi', 2, 2, { req: ['c_draft'], t: 'Specialization changes cost {35}% less.', fx: 1, f: 'New banners, same stones.' }],
  ['c_patrons', 'Monument Patrons', 'construction', 'arch', 'mi', 2, 4, { req: ['c_retool'], t: 'Wonders you raise last {15}% longer.', fx: 1, f: 'Patrons pay for permanence.' }],
  ['c_mortar', 'Mortar Lore', 'construction', 'stone', 'mi', 3, 1, { k: { wall: .06 }, req: ['c_plumb'], f: 'Ash-mortar, set for centuries.' }],
  ['c_barbican', 'Barbican Gates', 'construction', 'stone', 'mi', 3, 2, { req: ['c_mortar'], t: 'Defense of the city +{3}%.', fx: 1, f: 'Two gates, one killing yard.' }],
  ['c_vaultm', 'Vault Masons', 'construction', 'stone', 'mi', 3, 3, { req: ['c_mortar'], t: 'Siege damage to the Vault −{12}%.', fx: 1, f: 'Iron bands in every course.' }],
  ['c_hosp', 'Field Hospitals', 'construction', 'stone', 'mi', 3, 3, { k: { beds: .08 }, req: ['c_barbican'], f: 'Canvas wards beside stone ones.' }],
  ['c_eye', "Salvager's Eye", 'construction', 'stone', 'mi', 3, 4, { req: ['c_vaultm'], t: 'Salvaging gear returns {15}% more.', fx: 1, f: 'Nothing forged is ever wasted.' }],
  ['c_reclaim', 'Reclaimed Timbers', 'construction', 'scaf', 'mi', 2, 3, { req: ['c_qmason'], t: 'A finished level returns {3}% of its Timber and Stone.', fx: 1, f: 'Scaffolds become the next floor.' }],
  ['c_emergency', 'Emergency Works', 'construction', 'scaf', 'ma', 1, 4, { req: ['c_keepw'], t: 'While ordered (up to 4 hours): all production −30%, and every build in progress goes 60% faster.', fx: 1, act: 1, f: 'Every hand to the one wall.' }],
  ['c_nightshift', 'Night Shift', 'construction', 'scaf', 'ma', 1, 3, { req: ['c_warsc'], t: 'While you are away, builds progress 15% faster.', fx: 1, f: 'Torches on the scaffolds.' }],
  ['c_herald', 'Herald of Ages', 'construction', 'arch', 'ma', 1, 5, { req: ['c_keepw', 'c_retool'], t: 'Entering a new Age finishes 25% of every build in progress, and the next 3 builds cost 10% less.', fx: 1, f: 'A new Age, a new rush.' }],
  ['c_corner', 'Cornerstones', 'construction', 'arch', 'ma', 1, 3, { req: ['c_draft'], t: 'Each building milestone reached: +0.5% build speed and +0.25% production (up to +15% / +7.5%).', fx: 1, f: 'Every milestone lays a stone.' }],
  ['c_charters', 'Guild Charters', 'construction', 'arch', 'ma', 1, 4, { req: ['c_retool'], t: 'City identity forms from 2 matching specializations instead of 3, and its bonus is 50% stronger.', fx: 1, f: 'Two guilds make a tradition.' }],
  ['c_killing', 'Killing Ground', 'construction', 'stone', 'ma', 1, 4, { req: ['c_barbican'], t: 'When the city is attacked, the walls volley first: 0.4% of the attackers per Wall level fall before battle (up to 25%; engines half).', fx: 1, f: 'The walls strike before the gates.' }],
  ['c_sappers', "Sappers' Bane", 'construction', 'stone', 'ma', 1, 5, { req: ['c_vaultm'], t: 'Enemy siege engines against your city strike 20% softer, and Vault damage −30%.', fx: 1, f: 'Counter-mines under every tower.' }],
  ['c_salvage', 'Salvage Guild', 'construction', 'stone', 'ma', 1, 5, { any: ['c_killing', 'c_reclaim'], t: 'After every battle, recover Timber and Stone worth 6% of the training cost of all the dead on both sides.', fx: 1, f: 'Broken engines, fresh timber.' }],
  ['c_fortress', 'Living Fortress', 'construction', 'stone', 'ks', 1, 6, { k: { march: -.06 }, req: ['c_killing'], t: 'The walls gain Veterancy from defenses against real attacks (up to 40): wall effect +1% and defense +0.4% each.', fx: 1, f: 'Every siege teaches the stones.' }],
  ['c_crunch', 'Crunch Crews', 'construction', 'scaf', 'ks', 1, 6, { any: ['c_emergency', 'c_bell'], t: 'Choose a priority building: its builds take 35% less time. Every other build takes 15% longer.', fx: 1, act: 1, f: 'One trade, every crew.' }],
  ['c_monument', 'Monumental Style', 'construction', 'arch', 'ks', 1, 6, { req: ['c_corner'], ex: ['c_austerity'], t: 'Every level finished lays Grandeur (3 for the Keep, up to 400): +0.04% production and +0.03% defense each. Builds cost 20% more and take 10% longer.', fx: 1, f: 'Build for the bards, not the budget.' }],
  ['c_austerity', 'Austerity Masons', 'construction', 'scaf', 'ks', 1, 6, { k: { bcost: .15, bcost_cap: .05 }, req: ['c_qmason', 'c_reclaim'], ex: ['c_monument'], t: 'Builds take 15% longer, and construction speedups cut half as much.', fx: 1, f: 'Plain stone, honest work.' }],
  ['c_overlap', 'The Ever-Rising Scaffold', 'construction', 'scaf', 'lg', 1, 10, { any: ['c_crunch', 'c_austerity'], req: ['c_nightshift'], t: 'Queue a building\'s next level while the current one rises: it takes its own builder and starts the moment the first finishes, at 10% less cost.', fx: 1, f: 'The next floor rises on the last.' }],
  ['c_temporal', 'Temporal Architecture', 'construction', 'arch', 'lg', 1, 10, { req: ['c_herald'], any: ['c_monument', 'c_crunch'], t: 'Once a day, finish one build now and borrow its time (up to 8 hours). While in debt, builds and research run 35% slower; the debt repays one second per second. No respec while in debt.', fx: 1, act: 1, f: 'Finish today. Pay tomorrow.' }],
  ['c_hammers', 'Four Hammers, One Bell', 'construction', 'scaf', 'hd', 1, 0, { t: 'While every builder is busy: build speed +6%.', fx: 1, hint: ['When every hammer falls at once, the city listens.', 'builders'], f: 'One bell for all hands.' }],
  ['c_unbroken', 'The Unbroken Stone', 'construction', 'stone', 'hd', 1, 0, { t: 'Each defense won restores 15 Vault integrity and gives wall effect +2% for 12 hours (up to 3).', fx: 1, hint: ['Eight storms against one stone.', 'repelled attacks'], f: 'Eight storms, one stone.' }],
  ['c_patient', 'The Patient Stone', 'construction', 'arch', 'hd', 1, 0, { t: 'Builds longer than a day take 8% less time.', fx: 1, hint: ['Some walls are raised by waiting.', 'long builds'], f: 'Some walls are raised by waiting.' }],

  /* ---------------- DIPLOMACY ---------------- */
  ['d_tongue', 'Silver Tongue', 'diplomacy', 'merch', 'mi', 3, 0, { k: { gift: .08 }, f: 'Every gift is a sentence; choose the words.' }],
  ['d_caravan', 'Caravan Masters', 'diplomacy', 'merch', 'mi', 3, 0, { k: { trade: .06 }, f: 'Wagons that never miss a market day.' }],
  ['d_seals', 'Ember Seals', 'diplomacy', 'root', 'mi', 3, 0, { k: { esig: .03 }, f: 'Wax pressed with embers is remembered.' }],
  ['d_posts', 'Listening Posts', 'diplomacy', 'agent', 'mi', 3, 0, { k: { intel: 4 }, f: 'Every inn has a friend.' }],
  ['d_road', "Ambassadors' Road", 'diplomacy', 'root', 'mi', 2, 1, { k: { march: .02 }, req: ['d_seals'], f: 'The envoy\'s road is always swept.' }],
  ['d_ledgers', 'Open Ledgers', 'diplomacy', 'merch', 'mi', 2, 1, { k: { mfee: .06 }, req: ['d_caravan'], f: 'Clerks who round in your favour.' }],
  ['d_word', 'Sworn Word', 'diplomacy', 'sanc', 'mi', 2, 1, { req: ['d_seals'], t: 'Honor gains +{20}%.', fx: 1, f: 'Your word outweighs your seal.' }],
  ['d_welcome', 'Warm Welcome', 'diplomacy', 'sanc', 'mi', 3, 1, { req: ['d_seals'], t: 'Relations drift {3} warmer with every realm.', fx: 1, f: 'Bread and salt at every gate.' }],
  ['d_shelter', 'Sheltering Banners', 'diplomacy', 'sanc', 'mi', 2, 2, { k: { protect: .05 }, req: ['d_welcome'], f: 'Allied flags over the granaries.' }],
  ['d_patient', 'Patient Envoys', 'diplomacy', 'root', 'mi', 2, 2, { req: ['d_road'], t: 'Envoys wait {30} seconds longer, and tribute demands are {10}% smaller.', fx: 1, f: 'They wait, because you are worth waiting for.' }],
  ['d_brokers', 'Contract Brokers', 'diplomacy', 'merch', 'mi', 3, 2, { req: ['d_ledgers'], t: 'Trade contracts pay {8}% more.', fx: 1, f: 'Ink, then gold.' }],
  ['d_gilded', 'Gilded Gifts', 'diplomacy', 'merch', 'mi', 2, 2, { req: ['d_tongue'], t: 'Realms forget earlier gifts {25}% faster, so each new gift lands fuller.', fx: 1, f: 'Memory of a gift fades; its warmth need not.' }],
  ['d_hall', 'Hall of Tongues', 'diplomacy', 'root', 'mi', 2, 3, { req: ['d_patient'], t: 'Envoys arrive {15}% sooner.', fx: 1, f: 'Interpreters for every dialect of the Reach.' }],
  ['d_scribes', 'Treaty Scribes', 'diplomacy', 'pup', 'mi', 2, 3, { req: ['d_road'], t: 'Truces you sign last {25}% longer.', fx: 1, f: 'Peace written slowly lasts longer.' }],
  ['d_hands', 'Allied Hands', 'diplomacy', 'sanc', 'mi', 3, 2, { req: ['d_welcome'], t: 'Allies cut {2}% more from a build when they lend a hand.', fx: 1, f: 'Many hands, one wall.' }],
  ['d_charter', 'Confederation Charter', 'diplomacy', 'merch', 'ma', 1, 3, { req: ['d_caravan'], t: 'Each trade link between two of your trade partners: +2% production (up to +12%).', fx: 1, f: 'Friends of friends pay dividends.' }],
  ['d_tolls', 'Toll Roads', 'diplomacy', 'merch', 'ma', 1, 5, { req: ['d_charter'], t: 'Caravans between other realms that pass near your provinces pay you 8% of their value (up to 6 an hour).', fx: 1, f: 'Every road that crosses us, pays us.' }],
  ['d_profiteer', 'War Profiteer', 'diplomacy', 'merch', 'ma', 1, 4, { req: ['d_ledgers'], t: 'Sales at exchanges priced 1.6 or higher pay 20% more (20 sales a day).', fx: 1, f: 'Hunger is a price signal.' }],
  ['d_favours', 'Ledger of Favours', 'diplomacy', 'pup', 'ma', 1, 2, { req: ['d_seals'], t: 'Earn Markers (up to 5): every 3rd contract, every answered call for aid, every refugee wave. A Marker sends a demanding envoy home without war.', fx: 1, f: 'Everyone owes someone. Many will owe you.' }],
  ['d_discord', 'Whispered Grievance', 'diplomacy', 'pup', 'ma', 1, 4, { req: ['d_favours'], t: 'Sow Discord between two rival realms: grievance and tension rise, trust falls. Once a day per pair.', fx: 1, act: 1, f: 'A rumour, a dead courier, a border cairn moved.' }],
  ['d_gates', 'Sanctuary Gates', 'diplomacy', 'sanc', 'ma', 1, 3, { req: ['d_welcome'], t: 'When a province falls between other realms or rebels, refugees reach your city: soldiers equal to 6% of its militia (up to 40 + 8 per City Level), and +1 honor.', fx: 1, f: 'Those who flee the Reach\'s wars find our door.' }],
  ['d_drops', 'Dead Drops', 'diplomacy', 'agent', 'ma', 1, 3, { req: ['d_posts'], t: 'Your troops gain +8% attack against realms you hold 70+ intel on.', fx: 1, f: 'Their council meets at dawn; your letter arrives by noon.' }],
  ['d_embassy', 'Standing Embassies', 'diplomacy', 'sanc', 'ma', 1, 4, { req: ['d_hands'], t: 'Each pact or alliance: +1.5% production and +2 intel on every realm (up to 6).', fx: 1, f: 'Every capital has a room with our flag.' }],
  ['d_republic', 'The Merchant Republic', 'diplomacy', 'merch', 'ks', 1, 7, { req: ['d_charter'], ex: ['d_throne'], t: 'The trade-partner production bonus doubles, and caravans pay 50% more. Your marches against realms fight at −15% attack.', fx: 1, f: 'Our soldiers are accountants, and they are winning.' }],
  ['d_throne', 'The Hidden Throne', 'diplomacy', 'pup', 'ks', 1, 7, { req: ['d_discord'], ex: ['d_republic'], t: 'Spend 2 Markers: a realm that trusts you declares war on a target you choose (every 2 days). Honor is capped at 20, and each use costs 6.', fx: 1, act: 1, f: 'Wars are declared by kings. They are begun by you.' }],
  ['d_opengates', 'Open Gates', 'diplomacy', 'sanc', 'ks', 1, 7, { k: { prod_food: -.1 }, req: ['d_gates'], t: 'Refugee waves are three times larger, and civil wars send them too. Every 5th wave settles: +1 development in one of your provinces.', fx: 1, f: 'No one is turned away. Not even the hungry.' }],
  ['d_web', 'The Web of Whispers', 'diplomacy', 'agent', 'ks', 1, 7, { req: ['d_drops'], t: 'Intel on every realm never falls below 50, and Sow Discord costs half. Honor gains are halved.', fx: 1, f: 'Every court in the Reach has a chair kept for you.' }],
  ['d_pax', 'Pax Emberveil', 'diplomacy', 'sanc', 'ks', 1, 8, { k: { esig: .1, atk: -.1 }, req: ['d_embassy'], t: 'While no realm is at war with you: +1% all production per day of unbroken peace (up to +15%). The count restarts when war comes, or when this talent is learned again.', fx: 1, f: 'Peace is a harvest that ripens slowly.' }],
  ['d_congress', 'The Congress of Ash', 'diplomacy', 'pup', 'lg', 1, 10, { req: ['d_favours'], any: ['d_throne', 'd_pax', 'd_republic'], t: 'Once a week, call every crown to your table: every war between other realms ends in a 3-day truce.', fx: 1, act: 1, f: 'Every crown at one table, and the table is yours.' }],
  ['d_accord', 'The Eternal Accord', 'diplomacy', 'sanc', 'lg', 1, 10, { req: ['d_embassy'], any: ['d_pax', 'd_opengates'], t: 'Each ally: +3% attack, defense and production (up to 5). Allies answer a call to arms with 45% of their troops.', fx: 1, f: 'Oaths sworn in ember do not cool.' }],
  ['d_unseen', 'The Unseen Hand', 'diplomacy', 'pup', 'hd', 1, 0, { t: 'Sow Discord recharges twice as fast and costs half.', fx: 1, hint: ['Three fires, and no one saw the match.', 'discord'], f: 'Three fires, and no one saw the match.' }],
  ['d_oathkeeper', "Oathkeeper's Crown", 'diplomacy', 'sanc', 'hd', 1, 0, { t: 'Relations drift 10 warmer with everyone, and honor gains +25%.', fx: 1, hint: ['A word unbroken becomes a crown.', 'honor'], f: 'A word unbroken becomes a crown.' }],
  ['d_ferryman', 'The Ferryman', 'diplomacy', 'sanc', 'hd', 1, 0, { t: 'Each refugee wave has a 10% chance to bring a relic.', fx: 1, hint: ['Carry them across, and they carry treasures.', 'refugees'], f: 'Carry them across.' }],

  /* ---------------- ASTRAL ---------------- */
  ['a_gunnery', 'Gunnery Rites', 'astral', 'wright', 'mi', 3, 0, { k: { fleet: .03 }, f: 'Prayers timed to the recoil.' }],
  ['a_keels', 'Swift Keels', 'astral', 'wright', 'mi', 3, 0, { k: { shipspeed: .04 }, f: 'A keel cut for the dark.' }],
  ['a_ward', 'Ward Lattice', 'astral', 'wright', 'mi', 2, 1, { k: { shield: .06 }, req: ['a_gunnery'], f: 'Light woven into a net.' }],
  ['a_yards', 'Starwright Yards', 'astral', 'wright', 'mi', 3, 1, { k: { hullt: .04 }, req: ['a_keels'], f: 'Slipways that never cool.' }],
  ['a_coils', 'Long Coils', 'astral', 'wright', 'mi', 2, 2, { k: { jump: .3 }, req: ['a_keels'], f: 'A longer step between stars.' }],
  ['a_holds', 'Deep Holds', 'astral', 'miner', 'mi', 3, 0, { k: { shipcargo: .05 }, f: 'Room for one more seam.' }],
  ['a_seams', 'Seam Readers', 'astral', 'miner', 'mi', 3, 0, { k: { metal: .05 }, f: 'Read the rock by its colour.' }],
  ['a_bounty', 'Bounty Charts', 'astral', 'miner', 'mi', 2, 1, { req: ['a_holds'], t: 'Discovery bounties +{25}%.', fx: 1, f: 'First to the star, first paid.' }],
  ['a_danger', 'Danger Pilots', 'astral', 'miner', 'mi', 2, 2, { k: { danger: .08 }, req: ['a_seams'], f: 'They fly where the charts say no.' }],
  ['a_homeward', 'Homeward Star', 'astral', 'miner', 'mi', 1, 2, { req: ['a_holds'], t: 'Ships sent home arrive 40% sooner.', fx: 1, f: 'Every ship knows the way back.' }],
  ['a_ledger', "Stargazer's Ledger", 'astral', 'aug', 'mi', 2, 0, { k: { rspeed: .02 }, f: 'Write down what the sky says.' }],
  ['a_sigil', 'Sigil of Stars', 'astral', 'aug', 'mi', 2, 1, { k: { esig: .03 }, req: ['a_ledger'], f: 'Embers, and the stars behind them.' }],
  ['a_comet', 'Comet Lore', 'astral', 'aug', 'mi', 2, 1, { req: ['a_ledger'], t: 'Sky windows are {8}% stronger.', fx: 1, f: 'It comes back. It always comes back.' }],
  ['a_omens', 'Omen Keepers', 'astral', 'aug', 'mi', 1, 2, { req: ['a_comet'], t: 'You see the next weather before it comes.', fx: 1, f: 'Clouds have handwriting.' }],
  ['a_shard', 'Shard Attunement', 'astral', 'aug', 'mi', 2, 3, { req: ['a_sigil'], t: 'Ascension Shards +{5}%.', fx: 1, f: 'The shard hums when it is near.' }],
  ['a_quiet', 'Quiet Hours', 'astral', 'chrono', 'mi', 2, 1, { req: ['a_ledger'], t: 'Time away counts {1} hour longer.', fx: 1, f: 'The hourglass forgets to fall.' }],
  ['a_align', 'Celestial Alignment', 'astral', 'aug', 'ma', 1, 2, { req: ['a_ledger'], t: 'The sky keeps a calendar. The Moon of Aurel (gathering and load +8%), the Ember Comet (build and training speed +10%) and the Warden\'s Pulse (ship speed +12%, mining +15%) open windows; where two overlap, a conjunction adds more.', fx: 1, f: 'The sky keeps appointments.' }],
  ['a_weather', 'Weatherwright Augury', 'astral', 'aug', 'ma', 1, 4, { req: ['a_align'], t: 'Once a day, ask the clouds again: the weather rerolls.', fx: 1, act: 1, f: 'Ask the clouds politely, twice.' }],
  ['a_sling', 'Gravity Slingshot', 'astral', 'wright', 'ma', 1, 3, { req: ['a_keels'], t: 'Each jump after the first cuts 8% from the trip (up to 35%).', fx: 1, f: 'Fall past a star; leave faster.' }],
  ['a_known', 'Known Seams', 'astral', 'miner', 'ma', 1, 3, { req: ['a_seams'], t: 'Each mining run delivered from a body: +2% yield there (up to 10 runs).', fx: 1, f: 'Return where the ore remembers you.' }],
  ['a_salvage', 'Void Salvage', 'astral', 'wright', 'ma', 1, 4, { req: ['a_ward'], t: 'Damage your ships take in sorties yields starmetal.', fx: 1, f: 'A wound in a hull is a seam of metal.' }],
  ['a_still', 'Stillwater Hours', 'astral', 'chrono', 'ma', 1, 4, { req: ['a_quiet', 'a_known'], t: 'Mining ships keep working while you are away, at 60% pace.', fx: 1, f: 'The belts turn while you sleep.' }],
  ['a_harmonics', 'Orbital Harmonics', 'astral', 'wright', 'ma', 1, 3, { req: ['a_gunnery'], t: 'Fleet power +1.5% per charted system (up to +12%).', fx: 1, f: 'Every star you name sings back.' }],
  ['a_beacons', 'Lantern Beacons', 'astral', 'miner', 'ma', 1, 5, { req: ['a_danger'], t: 'Each charted system lets escorts count 5% stronger against danger.', fx: 1, f: 'Light a path and others will walk it.' }],
  ['a_mother', 'Mothership Doctrine', 'astral', 'wright', 'ks', 1, 7, { req: ['a_harmonics'], ex: ['a_swarm'], t: 'Your strongest warship counts 1.6× (+0.08 per other warship, up to 2.4×). Other warships count half.', fx: 1, f: 'One ship. Every hope aboard.' }],
  ['a_swarm', 'Swarm Doctrine', 'astral', 'wright', 'ks', 1, 7, { k: { shield: -.15 }, req: ['a_harmonics'], ex: ['a_mother'], t: 'Fleet power +2.5% per warship (up to +40%).', fx: 1, f: 'The dark is full of small teeth.' }],
  ['a_prospector', 'Star Prospector', 'astral', 'miner', 'ks', 1, 7, { k: { metal: .5, fleet: -.2 }, req: ['a_known'], f: 'We came for the ore.' }],
  ['a_astromancer', 'Astromancer', 'astral', 'aug', 'ks', 1, 7, { req: ['a_align'], t: 'Sky windows and conjunctions are 50% stronger. While no window is open, production −4%.', fx: 1, f: 'Between omens, the realm holds its breath.' }],
  ['a_patient', 'Patient Stars', 'astral', 'chrono', 'ks', 1, 7, { req: ['a_quiet'], t: 'Time away counts up to 20 hours and pays 10% more. Production while you play −5%.', fx: 1, f: 'Absence, rewarded.' }],
  ['a_destiny', 'Parallel Destiny', 'astral', 'chrono', 'lg', 1, 10, { req: ['a_still'], any: ['a_patient', 'a_astromancer'], t: 'Hold up to 3 Fate charges (one returns every 2 hours). A lost camp battle spends one and is fought again from your original host; the other timeline still takes half its toll.', fx: 1, f: 'In another sky, you won.' }],
  ['a_secondsky', 'The Second Sky', 'astral', 'aug', 'lg', 1, 10, { req: ['a_weather'], any: ['a_astromancer', 'a_patient'], t: 'Once a week, call the Ember Comet: its window opens now.', fx: 1, act: 1, f: 'You do not read the stars. You place them.' }],
  ['a_horizon', 'Event Horizon', 'astral', 'miner', 'hd', 1, 0, { k: { metal: .15, danger: .1 }, hint: ['Light goes in. Something comes back.', 'the deepest dark'], f: 'Light goes in. Something comes back.' }],
  ['a_orrery', 'Orrery Heart', 'astral', 'wright', 'hd', 1, 0, { k: { jump: 1 }, hint: ['Map every fire in the dark.', 'every system'], f: 'Map every fire in the dark.' }],
  ['a_veil', 'Veil Sight', 'astral', 'aug', 'hd', 1, 0, { t: 'Conjunctions are 10% stronger.', fx: 1, hint: ['When all three lamps burn, look up.', 'conjunction'], f: 'When all three lamps burn, look up.' }],

  /* ---------------- BRIDGES (two disciplines) ---------------- */
  ['x_midas', 'The Midas Accord', 'economy+construction', 'x', 'x', 1, 0, { t: 'When a build lacks Grain, Timber or Stone, Gold covers the gap at 2.5× its value.', fx: 1, f: 'Gold fills every gap in the mortar.' }],
  ['x_firsth', 'First Harvest', 'economy+construction', 'x', 'x', 1, 0, { t: 'A finished producer level pays 30 minutes of its new output at once.', fx: 1, f: 'A new mill pays its own feast.' }],
  ['x_wareco', 'War Economy', 'economy+military', 'x', 'x', 1, 0, { t: 'A fair camp victory or a city win adds War Footing (up to 3, 20 minutes): per stack, training speed +8%, production +2%, build speed −4%.', fx: 1, f: 'Victory fuels the forges.' }],
  ['x_bounty', 'Bounty Ledger', 'economy+military', 'x', 'x', 1, 0, { t: 'Camp victories pay a gold bounty worth 6% of the loot.', fx: 1, f: 'Every head has a price.' }],
  ['x_sworn', 'Sworn Roads', 'economy+diplomacy', 'x', 'x', 1, 0, { t: 'Trade caravans you receive pay 25% more, and each warms its sender by 1 (once an hour per realm).', fx: 1, f: 'Your banner on every wagon.' }],
  ['x_alchemy', 'Alchemical Exchange', 'economy+astral', 'x', 'x', 1, 0, { t: 'Trade starmetal at the Spaceport: 1 metal for 60 Grain or Timber, 40 Stone or 8 Gold; 150 Grain-value buys 1 metal back. 2,000 metal each way a day.', fx: 1, act: 1, f: 'Metal is just patient gold.' }],
  ['x_entropy', 'Entropy Engine', 'economy+astral', 'x', 'ks', 1, 0, { k: { prod: -.05 }, t: 'Unprotected stores hum with charge: up to +8% attack and +10% fleet power at a full hoard. A raider who breaches the city while charged loses up to 25% of its survivors.', fx: 1, f: 'Hoard enough and the hoard begins to hum.' }],
  ['x_masons', 'Foreign Masons', 'construction+diplomacy', 'x', 'x', 1, 0, { t: 'Allies cut 10% of the time left per ally instead of 6%, and pacts help too, at 4%.', fx: 1, f: 'Allied hands, shared scaffolds.' }],
  ['x_quarter', 'Embassy Quarter', 'construction+diplomacy', 'x', 'x', 1, 0, { t: 'Each pact or alliance: +2% build speed, +1% research (up to 5). Each realm at war with you: +3% wall effect (up to 5).', fx: 1, f: 'Foreign flags over your gates.' }],
  ['x_walking', 'Walking Fortresses', 'construction+military', 'x', 'x', 1, 0, { t: 'Marches with at least 10% siege engines: damage taken −12% in the first 4 rounds, and +10% against walls.', fx: 1, f: 'Bring the wall with you.' }],
  ['x_bastion', 'Living Bastion', 'construction+military', 'x', 'ks', 1, 0, { k: { march: -.1 }, t: 'Troop health +0.4% per Wall level in every battle (up to +16%).', fx: 1, f: 'The city lives in every shield.' }],
  ['x_calendar', "Star-Mason's Calendar", 'construction+astral', 'x', 'x', 1, 0, { t: 'Builds and research started during a sky window cost 12% less.', fx: 1, f: 'Lay the stone when the comet looks.' }],
  ['x_sword', 'Sword and Treaty', 'military+diplomacy', 'x', 'x', 1, 0, { t: '+3% attack per province you hold that another realm calls its own (up to +15%).', fx: 1, f: 'Take the land, then sign for it.' }],
  ['x_starsteel', 'Starsteel Tempering', 'military+astral', 'x', 'x', 1, 0, { t: 'Spend starmetal to temper a troop line: +2% attack and defense per level, up to 10.', fx: 1, act: 1, f: 'Forge the sky into the spear.' }],
  ['x_starfall', 'Starfall', 'military+astral', 'x', 'lg', 1, 0, { t: 'Every 3 days, strike a marauder camp from orbit: it loses up to 30% of its troops and drops starmetal.', fx: 1, act: 1, f: 'Ask the sky to choose a side.' }],
  ['x_moon', 'Moonlit Echoes', 'military+astral', 'x', 'x', 1, 0, { t: 'Under the Moon of Aurel, Echoes join in the first round, and every surviving Echo returns.', fx: 1, f: 'Under a full moon, the dead march first.' }],
  ['x_embassy', 'Starlit Embassy', 'diplomacy+astral', 'x', 'x', 1, 0, { t: '+1 intel on every realm per ship (up to +15).', fx: 1, f: 'Envoys arrive by sky now.' }],
  ['x_omen', 'Omen of Comets', 'diplomacy+astral', 'x', 'x', 1, 0, { t: 'Once a week, declare an omen: every realm at war grows weary (+20 weariness).', fx: 1, act: 1, f: 'The sky speaks; the Reach listens.' }],

  /* ---------------- TRIUNE (three disciplines, found by playing) ---------------- */
  ['t_silk', 'The Silk-and-Steel Throne', 'economy+military+diplomacy', 'x', 'tri', 1, 0, { t: 'Production +1% per vassal and trade partner together (up to +12%), and attack +6% against realms at war with an ally.', fx: 1, hint: ['Gold in one hand, a crown in the other.', 'vassals and trade'], f: 'Gold in one hand, a crown in the other.' }],
  ['t_helio', 'The Heliocentric Court', 'construction+diplomacy+astral', 'x', 'tri', 1, 0, { t: 'Wonders you raise last 50% longer, and each ally adds +2% research.', fx: 1, hint: ['Three suns over one court.', 'wonders and stars'], f: 'Three suns over one court.' }],
  ['t_last', 'The Last Treaty', 'military+diplomacy+astral', 'x', 'tri', 1, 0, { t: 'Coalitions can no longer form against you.', fx: 1, hint: ['Against all, and then with all.', 'many wars'], f: 'Against all, and then with all.' }],
];

const RT = {};
for (const [id, name, disc, path, rar, ranks, depth, o] of RT_LIST) RT[id] = { id, name, disc, path, rar, ranks, depth, ...o, parents: disc.includes('+') ? disc.split('+') : null };
// bridge prerequisites: points in each parent and one named talent in each
const RT_BRIDGE_REQ = {
  x_midas: ['e_assay', 'c_qmason'], x_firsth: ['e_seal', 'c_yard'], x_wareco: ['e_tally', 'm_steel'], x_bounty: ['e_tally', 'm_harvest'],
  x_sworn: ['e_tolls', 'd_caravan'], x_alchemy: ['e_tolls', 'a_seams'], x_entropy: ['e_coffers', 'a_seams'], x_masons: ['c_bell', 'd_hands'],
  x_quarter: ['c_retool', 'd_welcome'], x_walking: ['c_mortar', 'm_shieldwall'], x_bastion: ['c_mortar', 'm_rampart'], x_calendar: ['c_draft', 'a_align'],
  x_sword: ['m_steel', 'd_scribes'], x_starsteel: ['m_honors', 'a_seams'], x_starfall: ['m_grudge', 'a_sling'], x_moon: ['m_echoes', 'a_align'], x_embassy: ['d_posts', 'a_keels'], x_omen: ['d_scribes', 'a_align'],
};
for (const id in RT_BRIDGE_REQ) RT[id].req = RT_BRIDGE_REQ[id];
const RT_IDS = Object.keys(RT);
const rtCost = n => RT_RAR[n.rar].cost;
const rtInDisc = d => RT_IDS.filter(id => RT[id].disc === d).map(id => RT[id]);

/* ---------------- state ---------------- */
function rtState() {
  const P = G.prog; P.rt ||= {};
  const R = P.rt; R.v ||= 2; R.own ||= {}; R.found ||= {}; R.ls ||= {}; R.cnt ||= {}; R.cd ||= {}; R.presets ||= {}; R.hist ||= []; R.titles ||= {};
  return R;
}
const rk = id => { const R = G && G.prog && G.prog.rt; return R && R.own ? R.own[id] || 0 : 0; };
// what one point would add on top of the current ranks
const rtSpentIn = (d, own = rtState().own) => { let s = 0; for (const id in own) { const n = RT[id]; if (!n) continue; if (n.disc === d) s += own[id] * rtCost(n); else if (n.parents && n.parents.includes(d)) s += 0; } return s; };
const rtSpent = (own = rtState().own) => { let s = 0; for (const id in own) if (RT[id]) s += own[id] * rtCost(RT[id]); return s; };
// a bridge or triune counts toward each parent for nothing; it is paid from the shared pool

/* ---------------- the rules for learning a talent ---------------- */
// returns null when it can be learned, else the reason
function rtWhyNot(id, own = rtState().own, free = realmEarned() - rtSpent(own)) {
  const n = RT[id]; if (!n) return 'Unknown talent.';
  const cur = own[id] || 0; if (cur >= n.ranks) return 'Fully learned.';
  if ((n.rar === 'hd' || n.rar === 'tri') && !rtState().found[id]) return 'Not yet discovered.';
  if (free < rtCost(n)) return `Needs ${rtCost(n)} Realm Point${rtCost(n) > 1 ? 's' : ''}.`;
  if (n.parents) {
    const need = n.rar === 'tri' ? RT_TRI_NEED : RT_X_NEED;
    for (const p of n.parents) if (rtSpentIn(p, own) < need) return `Needs ${need} points in ${RT_DISC[p].name}.`;
  } else if (n.rar !== 'hd' && rtSpentIn(n.disc, own) < n.depth * RT_GATE) return `Spend ${n.depth * RT_GATE} points in ${RT_DISC[n.disc].name} to reach this depth.`;
  if (n.req) for (const r of n.req) if (!(own[r] > 0)) return `Requires ${RT[r].name}.`;
  if (n.any && !n.any.some(r => own[r] > 0)) return `Requires ${n.any.map(r => RT[r].name).join(' or ')}.`;
  if (n.ex) for (const e of n.ex) if (own[e] > 0) return `Can't be held with ${RT[e].name}.`;
  if (n.rar === 'ks' && !cur) {
    const d = n.parents ? null : n.disc;
    if (d && rtInDisc(d).filter(x => x.rar === 'ks' && own[x.id] > 0).length >= RT_KS_MAX) return `At most ${RT_KS_MAX} keystones in ${RT_DISC[d].name}.`;
  }
  if (n.rar === 'lg' && !cur && !n.parents && rtInDisc(n.disc).some(x => x.rar === 'lg' && own[x.id] > 0)) return `One legendary per discipline.`;
  return null;
}
const rtCan = (id, own, free) => !rtWhyNot(id, own, free);
// a talent can be unlearned only if nothing learned still needs it (and gates stay met)
function rtWhyNotRefund(id, own = rtState().own) {
  if (!(own[id] > 0)) return 'Not learned.';
  const test = { ...own }; test[id]--; if (!test[id]) delete test[id];
  for (const o in test) { const n = RT[o]; const t2 = { ...test }; t2[o]--; if (!t2[o]) delete t2[o];
    const why = rtWhyNot(o, t2, Infinity); if (why && why !== 'Not yet discovered.') return `${RT[o].name} still needs it.`; }
  return null;
}

let _rtLive = null;
function rtReset() { _rm = null; _rtLive = null; if (typeof _rtSideCache !== 'undefined') _rtSideCache = null; }
// active operations lock committed changes: armies abroad, a sortie in progress, time debt
function rtLocked() {
  if (!G) return null;
  if (G.marches.some(m => m.owner === 'you' && m.kind !== 'gather')) return 'An army is in the field. Talents can change once every attack has returned.';
  if (typeof sbState === 'function' && G.space && sbState().sortie) return 'A Starborne sortie is under way.';
  const R = rtState(); if (R.debt && R.debt.left > 0) return 'Temporal debt is still being repaid.';
  return null;
}
function rtLearn(id, quiet) {
  const R = rtState(), why = rtWhyNot(id); if (why) return why;
  R.own[id] = (R.own[id] || 0) + 1; R.hist.unshift({ id, at: Date.now(), t: G.t }); if (R.hist.length > 30) R.hist.length = 30;
  if (typeof rtOnLearn === 'function') rtOnLearn(id, R.own[id]);
  rtReset(); emit('realmLearn', { id, rank: R.own[id] }); return null;
}
// the last talent learned can be taken back within two minutes, if nothing has been fought since
function rtUndoable() { const R = rtState(), h = R.hist[0]; if (!h || Date.now() - h.at > 120000 || !(R.own[h.id] > 0) || h.t < (R.lastFight || 0)) return null; if (rtWhyNotRefund(h.id)) return null; return h; }
function rtUndo() { const R = rtState(), h = rtUndoable(); if (!h) return 'Nothing to take back.'; const lock = rtLocked(); if (lock) return lock; R.own[h.id]--; if (!R.own[h.id]) delete R.own[h.id]; R.hist.shift(); if (typeof rtOnUnlearn === 'function') rtOnUnlearn(h.id); rtReset(); return null; }
function rtRespec() {
  const R = rtState(); if (G.prog.realmRespec === todayKey()) return 'The free respec is used for today.';
  const lock = rtLocked(); if (lock) return lock;
  for (const id in R.own) if (typeof rtOnUnlearn === 'function') rtOnUnlearn(id);
  R.own = {}; R.hist = []; G.prog.realmRespec = todayKey(); rtReset(); emit('realmLearn', {}); return null;
}
// apply a whole build at once (presets, imports, plans): checked step by step from an empty or current start
function rtApply(target, from = {}) {
  const own = { ...from }, order = rtOrder(target, own);
  if (!order) return { err: 'That build can\'t be reached with these rules.' };
  for (const id of order) { const why = rtWhyNot(id, own); if (why) return { err: `${RT[id].name}: ${why}` }; own[id] = (own[id] || 0) + 1; }
  return { own };
}
// an order that learns every rank of target without breaking gates
function rtOrder(target, start = {}) {
  const own = { ...start }, out = [], want = { ...target };
  for (let guard = 0; guard < 2000; guard++) {
    let did = false;
    const ids = Object.keys(want).filter(id => RT[id] && (own[id] || 0) < want[id]).sort((a, b) => (RT[a].parents ? 50 : RT[a].depth) - (RT[b].parents ? 50 : RT[b].depth));
    if (!ids.length) return out;
    for (const id of ids) if (!rtWhyNot(id, own, Infinity)) { own[id] = (own[id] || 0) + 1; out.push(id); did = true; break; }
    if (!did) return null;
  }
  return null;
}
function rtCommit(own) {
  const R = rtState();
  const plus = []; for (const id in own) if ((own[id] || 0) > (R.own[id] || 0)) plus.push(id);
  for (const id in R.own) if ((own[id] || 0) < R.own[id]) { if (G.prog.realmRespec === todayKey()) return 'This plan takes back talents, and the free respec is used for today.'; }
  const minus = Object.keys(R.own).some(id => (own[id] || 0) < R.own[id]);
  if (minus) { const lock = rtLocked(); if (lock) return lock; }
  const res = rtApply(own, minus ? {} : R.own); if (res.err) return res.err;
  if (rtSpent(res.own) > realmEarned()) return 'Not enough Realm Points for this plan.';
  if (minus) { for (const id in R.own) if (!(own[id] > 0) && typeof rtOnUnlearn === 'function') rtOnUnlearn(id); G.prog.realmRespec = todayKey(); }
  for (const id of plus) if (typeof rtOnLearn === 'function') rtOnLearn(id, own[id]);
  R.own = res.own; rtReset(); emit('realmLearn', {}); return null;
}
// share codes: discipline-free compact text, e.g. "EV2:e_seal5.e_assay3"
const rtExport = (own = rtState().own) => 'EV2:' + Object.keys(own).filter(id => own[id] > 0).sort().map(id => id + own[id]).join('.');
function rtImport(code) {
  const m = /^EV2:(.*)$/.exec((code || '').trim()); if (!m) return { err: 'Not a Realm build code.' };
  const own = {}; for (const part of m[1].split('.').filter(Boolean)) { const x = /^([a-z]_[a-z]+)(\d+)$/.exec(part); if (!x || !RT[x[1]]) return { err: 'Unknown talent in code: ' + part }; own[x[1]] = Math.min(RT[x[1]].ranks, +x[2]); }
  return { own };
}

/* ---------------- realmMod: static keys from learned talents ---------------- */
function rtStaticMods() {
  const o = {}, own = rtState().own;
  for (const id in own) { const n = RT[id]; if (!n || !n.k) continue; for (const key in n.k) o[key] = (o[key] || 0) + n.k[key] * own[id]; }
  return o;
}
function rtBattleKeys() {
  const o = {}, own = rtState().own;
  for (const id in own) { const n = RT[id]; if (!n || !n.b) continue; for (const key in n.b) o[key] = (o[key] || 0) + n.b[key] * own[id]; }
  return o;
}
// the text of a talent's effect at a given rank
function rtText(n, rank = Math.max(1, rk(n.id))) {
  const lines = [];
  const name = k => (typeof RKEY !== 'undefined' && RKEY[k]) || (typeof TKEY !== 'undefined' && TKEY[k] && TKEY[k].split(':')[0]) || RT_KEYNAME[k] || k;
  const fmtv = (k, v) => k === 'intel' ? `${v > 0 ? '+' : ''}${Math.round(v)}` : k === 'jump' ? `${v > 0 ? '+' : ''}${(+v.toFixed(1))} ly` : k === 'mfee' && v >= 1 ? 'none' : `${v > 0 ? '+' : ''}${+(v * 100).toFixed(1)}%`;
  for (const src of [n.k, n.b]) if (src) for (const k in src) { if (k.endsWith('_cap')) continue; const v = src[k] * rank; lines.push(k === 'mfee' ? (v >= 1 ? 'Market fees: none' : `Market fees −${+(v * 100).toFixed(0)}%`) : k === 'bcost' ? `Build cost −${+(v * 100).toFixed(1)}%` : `${name(k)} ${fmtv(k, v)}`); }
  if (n.t) lines.push(n.t.replace(/\{(\d+(?:\.\d+)?)\}/g, (_, x) => +(x * rank).toFixed(1)));
  return lines;
}
const RT_KEYNAME = { vint: 'Vault interest', beds: 'Healing Hall beds', heal: 'Healing speed', wall: 'Wall effect', protect: 'Sheltered stores', intel: 'Intel on every realm', lead: 'Leadership', cmdxp: 'Commander XP', shield: 'Ship shields', hullt: 'Hull build speed', jump: 'Jump range', danger: 'Escort strength vs danger', mfee: 'Market fees' };

/* ---------------- migration from the old 60-node trees ---------------- */
// every point spent in the old trees comes back as a free Realm Point; earned points are unchanged
function rtMigrate() {
  const P = G.prog; if (!P) return; const R = rtState();
  if (!R.migrated) {
    let old = 0; for (const t in P.realm || {}) for (const k in P.realm[t]) old += P.realm[t][k] || 0;
    R.migrated = Date.now(); R.refunded = old; P.realmOld = P.realm; P.realm = {};
    if (old > 0) { P.realmRespec = null; R.fresh = true; }
  }
  for (const id in R.own) if (!RT[id]) delete R.own[id];
}
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); rtMigrate(); }; }
