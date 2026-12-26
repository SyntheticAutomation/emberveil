/* Emberveil · city.js — civilization development
   Ages and pacing, the building catalogue (roles, milestones, specializations), city identity,
   the construction planner and royal administrator, offline continuation, economic intelligence,
   and the progression simulator used for balancing. Everything is data-driven: add a building,
   milestone or specialization by adding a row. State lives in G.city (plain JSON). */

const REAL_DAY = 86400;

/* ================= Ages: the long road (pacing targets, gates, what each Age opens) ================= */
// day = target calendar day on which an ordinarily engaged player (administrator on, builders busy)
// reaches the Age's last level. Validated by citySim; see design/PROGRESSION.md.
const AGES = [
  { id: 'founding', name: 'The Founding Era', from: 1, to: 10, day: 1, col: '#c9a27a', motto: 'A palisade, a granary, a hall.', gate: [],
    opens: ['Sunfields, Timberworks, Stonecut and the Gilded Mint', 'The War Hall and your first commanders', "Newcomer's Peace until City Level 5", 'Chapters and the Ember Altar'] },
  { id: 'settlement', name: 'The Age of Settlement', from: 11, to: 25, day: 30, col: '#d8b27a', motto: 'Roads, markets and stone walls.', gate: [['farm', 8], ['mill', 8], ['wall', 5]],
    opens: ['Tier II troops (City Level 21)', 'Building specializations at building level 25', 'Province development and the regional exchanges', 'The construction planner remembers long plans'] },
  { id: 'kingdoms', name: 'The Age of Kingdoms', from: 26, to: 40, day: 100, col: '#d8c08a', motto: 'A crown worth contesting.', gate: [['wall', 20], ['barracks', 18], ['academy', 12], ['quarry', 18]],
    opens: ['A third builder (City Level 30)', 'City identity from your specializations', 'Alliances, vassals and coalitions take notice of you'] },
  { id: 'discovery', name: 'The Age of Discovery', from: 41, to: 55, day: 240, col: '#e8d49a', motto: 'Charts, instruments and far roads.', gate: [['academy', 30], ['watchtower', 25], ['mint', 30]],
    opens: ['Tier III troops (City Level 41)', 'Second milestone works in every building (level 40)', 'Deep exploration and the Astral Spaceport hulls'] },
  { id: 'empires', name: 'The Age of Empires', from: 56, to: 70, day: 480, col: '#f0e0b0', motto: 'Provinces, legions and monuments.', gate: [['wall', 45], ['barracks', 45], ['infirmary', 35]],
    opens: ['A fourth builder (City Level 60)', 'The Legacy: Rift Sieges, Wonders, the Starborne Campaign', 'Tier IV troops (City Level 61)'] },
  { id: 'ascendancy', name: 'The Age of Ascendancy', from: 71, to: 85, day: 800, col: '#ff9a52', motto: 'Ember-glass and grand works.', gate: [['academy', 60], ['spaceport', 30], ['farm', 55], ['mill', 55], ['quarry', 55]],
    opens: ['Third milestone works (level 70)', 'Tier V troops (City Level 81)'] },
  { id: 'legacy', name: 'The Age of Legacy', from: 86, to: 100, day: 1200, col: '#9ad0ff', motto: 'What the Reach will remember.', gate: [['wall', 75], ['mint', 70], ['academy', 75]],
    opens: ['Crowning works (level 90)', 'Ascension at City Level 100', 'Endless horizontal growth: Wonders, Rifts and commander ascension'] },
];
// each Age from Settlement to Empires opens one more march slot
for (const [i, l] of MARCH_SLOT_AT.entries()) { const A = AGES.find(a => a.from === l); if (A && i >= 2) A.opens.unshift(`A ${['', '', 'third', 'fourth', 'fifth', 'sixth'][i]} march slot (${i + 1} armies out at once)`); }

const ageOf = L => AGES.find(a => L >= a.from && L <= a.to) || AGES[AGES.length - 1];
const ageIdx = L => AGES.indexOf(ageOf(L));

// per-level Keep duration in days: log-linear through the average per-level duration of each Age
const EARLY_MIN = [0, 1, 3, 6, 12, 20, 35, 60, 100, 160, 240];   // City Levels 1-10: minutes, so the first sessions move
const KEEP_DAYS = (() => {
  const pts = [{ m: 10, v: EARLY_MIN[10] / 1440 }]; let prev = { L: 11, d: AGES[0].day };
  for (const a of AGES.slice(1)) { const n = a.to + 1 - prev.L; pts.push({ m: (prev.L + a.to) / 2, v: (a.day - prev.d) / n }); prev = { L: a.to + 1, d: a.day }; }
  const out = [];
  for (let L = 1; L <= 100; L++) {
    if (L <= 10) { out[L] = EARLY_MIN[L] / 1440; continue; }
    let i = 0; while (i < pts.length - 2 && L > pts[i + 1].m) i++;
    const A = pts[i], B = pts[i + 1], t = Math.min(1.5, (L - A.m) / (B.m - A.m));
    out[L] = Math.exp(Math.log(A.v) + (Math.log(B.v) - Math.log(A.v)) * t);
  }
  let tot = 0; for (let L = 11; L < 100; L++) tot += out[L];
  const want = AGES[AGES.length - 1].day - AGES[0].day; for (let L = 11; L <= 100; L++) out[L] *= want / tot;
  return out;
})();
const CITY_PACE = { KS: 1, OS: .75, U: 1 };   // calibrated by citySim (see design/PROGRESSION.md)
const _oldTime = (id, L) => BUILDINGS[id].t * Math.pow(L + 1, 1.9) * (id === 'keep' ? 1.6 * earlyKeep(id, L) : 1) * (1 + 8 * Math.pow(L / 100, 2));
function cityBuildTime(id, L) {
  const kd = KEEP_DAYS[Math.min(100, Math.max(1, L))], keep = kd * REAL_DAY * CITY_PACE.KS;
  const t = id === 'keep' ? keep : keep * BUILDINGS[id].t / 32 * CITY_PACE.OS;
  return Math.max(_oldTime(id, L), t);
}
// nominal production of a city whose producers stand at level L (no modifiers): the yardstick for costs
const nomProd = (r, L) => { const bid = { food: 'farm', wood: 'mill', stone: 'quarry', gold: 'mint' }[r]; return BUILDINGS[bid].rate * Math.pow(Math.max(1, L), 1.25) + (r === 'gold' ? .2 : 1); };
// a building upgrade costs about U × the nominal output of a city at that level over its build time,
// split by the building's material mix; early levels keep the old hand-tuned prices as a floor
function cityCostRaw(id, L) {
  const base = BUILDINGS[id].base, tot = Object.values(base).reduce((a, b) => a + b, 0), T = cityBuildTime(id, L), o = {};
  for (const r in base) {
    const old = base[r] * Math.pow(L + 1, 2.45) * earlyKeep(id, L) / 10;
    const share = base[r] / tot, n = nomProd(r, L) * T * CITY_PACE.U * share * (r === 'gold' ? 1.2 : 1);
    o[r] = Math.max(old, n);
  }
  return o;
}

/* ================= The building catalogue ================= */
// role: the plain functional class shown under the thematic name
// makes/uses: resources; supports: systems the building feeds; ms: milestones (real effects); spec: three paths at SPEC_LV
const SPEC_LV = 25;
const BCAT = {
  keep: { role: 'Government and administration', cls: 'civic', look: ['Timber longhall', 'Stone keep', 'Crowned citadel', 'Ember palace', 'Starborne spire'],
    purpose: 'Its level is your City Level: it caps every other building, sets your Age and adds builders at 30 and 60.',
    supports: ['Every building (level cap)', 'Builders', 'Realm talents', 'Troop tiers', 'Ages and the Legacy'],
    ms: [[10, 'Chancery', 'A clerk for every ledger.', { bspeed: .03 }], [40, 'Hall of Petitions', 'The realm brings its quarrels here, not to the field.', { bcost: .02, gift: .05 }], [70, 'Imperial Archive', 'Precedent for every decision.', { rspeed: .04, bspeed: .03 }], [90, 'Throne of the Reach', 'A seat that outlives its kings.', { prod: .03 }]],
    spec: [
      { id: 'chancery', name: 'Grand Chancery', tag: 'infra', desc: 'Administrators and surveyors.', mods: { bspeed: .08, rspeed: .04 }, cons: 'No military benefit.' },
      { id: 'citadel', name: 'Citadel of the Crown', tag: 'military', desc: 'The Keep becomes the last fortress.', mods: { def: .05, hp: .03 }, cons: 'Builders work 3% slower around the fortifications.', neg: { bspeed: -.03 } },
      { id: 'court', name: 'Exchange Court', tag: 'commerce', desc: 'Merchants plead at the throne.', mods: { prod_gold: .12, trade: .1 }, cons: 'Grain is diverted to feed the court (−4%).', neg: { prod_food: -.04 } } ] },
  farm: { role: 'Agriculture', cls: 'economy', look: ['Strip fields', 'Walled farmsteads', 'Windmills and granaries', 'Terraced estates', 'Sun-glass orchards'],
    purpose: 'Grows grain for your people and armies.',
    supports: ['Troop training', 'Timberworks upgrades', 'Feast festivals', 'Market sales'],
    ms: [[10, 'Irrigation channels', 'Water reaches every furrow.', { prod_food: .05 }], [40, 'Windmills', 'Flour, not just grain.', { prod_food: .06 }], [70, 'Grand granaries', 'Winter no longer frightens the stewards.', { prod_food: .08 }], [90, 'Golden fields', 'A harvest the bards sing about.', { prod: .02, prod_food: .05 }]],
    spec: [
      { id: 'estates', name: 'Granary Estates', tag: 'agri', desc: 'Every acre under the plough.', mods: { prod_food: .3 }, cons: 'Woodland is cleared for fields (−5% timber).', neg: { prod_wood: -.05 } },
      { id: 'pasture', name: 'Pasture and Stud', tag: 'military', desc: 'Horses and oxen for the host.', mods: { prod_food: .1, rider_atk: .06, rider_def: .06 }, cons: 'Smaller harvests than the estates.' },
      { id: 'guild', name: 'Breadbasket Guild', tag: 'commerce', desc: 'Grain sold, not hoarded.', mods: { prod_food: .14, prod_gold: .06 }, cons: 'Balanced, never exceptional.' } ] },
  mill: { role: 'Forestry and lumber', cls: 'economy', look: ['Woodcutters\' camp', 'Water-wheel sawmill', 'Timber yards', 'Steam-saw works', 'Ember lumber halls'],
    purpose: 'Timber builds almost everything.',
    supports: ['Most construction', 'Siege engines', 'Starships (hull frames)', 'Research'],
    ms: [[10, 'Saw pits', 'Two men, one blade, twice the planks.', { prod_wood: .05 }], [40, 'Water wheels', 'The river saws for you.', { prod_wood: .06 }], [70, 'Seasoning sheds', 'Timber that does not warp.', { prod_wood: .08, bcost: .01 }], [90, 'Forest charter', 'Woods replanted as fast as they fall.', { prod_wood: .06, prod: .02 }]],
    spec: [
      { id: 'sawmill', name: 'Industrial Sawmill', tag: 'industry', desc: 'Maximum lumber, whatever the cost.', mods: { prod_wood: .35 }, cons: 'Labour leaves the fields (−6% grain).', neg: { prod_food: -.06 } },
      { id: 'forestry', name: 'Royal Forestry', tag: 'infra', desc: 'Managed woods for centuries of building.', mods: { prod_wood: .16, bcost: .03 }, cons: 'Lower peak output.' },
      { id: 'warwood', name: 'Warwood Works', tag: 'military', desc: 'Bows, shafts and siege frames.', mods: { prod_wood: .08, siege_atk: .07, archer_atk: .05 }, cons: 'Little extra timber.' } ] },
  quarry: { role: 'Quarrying and masonry', cls: 'economy', look: ['Open pit', 'Terraced quarry', 'Masons\' yards', 'Deep galleries', 'Crystal-cut works'],
    purpose: 'Stone for walls, keeps and great works.',
    supports: ['Ember Keep', 'Bastion Walls', 'Spaceport', 'Wonders'],
    ms: [[10, 'Cranes and sledges', 'Bigger blocks, fewer backs broken.', { prod_stone: .05 }], [40, 'Gunpowder-free blasting', 'Fire-setting splits the deep seams.', { prod_stone: .06 }], [70, 'Masons\' guildhall', 'Stone cut to measure before it leaves the pit.', { prod_stone: .08, bspeed: .02 }], [90, 'Heartstone seam', 'The mountain gives its best.', { prod_stone: .06, prod: .02 }]],
    spec: [
      { id: 'deep', name: 'Deep Quarry', tag: 'industry', desc: 'Galleries into the mountain.', mods: { prod_stone: .35 }, cons: 'Miners eat into the stores (−6% grain).', neg: { prod_food: -.06 } },
      { id: 'lodge', name: 'Masons\' Lodge', tag: 'infra', desc: 'Stone dressed for the builders.', mods: { prod_stone: .14, bspeed: .05 }, cons: 'Lower peak output.' },
      { id: 'fortress', name: 'Fortress Masonry', tag: 'military', desc: 'Stone for walls and engines.', mods: { prod_stone: .08, def: .04, siege_def: .06 }, cons: 'Little extra stone.' } ] },
  mint: { role: 'Treasury and coinage', cls: 'economy', look: ['Counting house', 'Stone mint', 'Gilded treasury', 'Bank of the Reach', 'Star-vault'],
    purpose: 'Gold pays for research, elite troops, diplomacy and markets.',
    supports: ['Research', 'Elite troops', 'Gifts and agents', 'Markets and contracts'],
    ms: [[10, 'Assay office', 'Honest coin travels further.', { prod_gold: .05 }], [40, 'Letters of credit', 'Gold that moves without wagons.', { prod_gold: .06, trade: .05 }], [70, 'Royal bank', 'The crown lends; the crown collects.', { prod_gold: .08 }], [90, 'Sovereign standard', 'The Reach trades in your coin.', { prod_gold: .06, prod: .02 }]],
    spec: [
      { id: 'treasury', name: 'Royal Treasury', tag: 'commerce', desc: 'Coin above all.', mods: { prod_gold: .3 }, cons: 'Scholars lose their stipends (−4% research speed).', neg: { rspeed: -.04 } },
      { id: 'bank', name: 'Merchant Bank', tag: 'commerce', desc: 'Credit for the whole Reach.', mods: { prod_gold: .12, trade: .15, gift: .1 }, cons: 'Wealth tempts raiders.' },
      { id: 'warchest', name: 'War Chest', tag: 'military', desc: 'Pay that keeps soldiers drilling.', mods: { prod_gold: .06, tspeed: .08 }, cons: 'Little extra gold.' } ] },
  barracks: { role: 'Military recruitment', cls: 'military', look: ['Muster yard', 'Stone barracks', 'Drill halls', 'War college', 'Legion citadel'],
    purpose: 'Trains troops. Levels enlarge batches and speed drilling.',
    supports: ['Troop training and promotion', 'Field armies', 'Commander battles'],
    ms: [[10, 'Drill sergeants', 'Shouting, mostly.', { tspeed: .04 }], [40, 'Armouries', 'Kit that fits.', { tspeed: .05, def: .02 }], [70, 'Officer school', 'Sergeants who can read maps.', { atk: .02, tspeed: .04 }], [90, 'Hall of Banners', 'Every regiment remembers its battles.', { hp: .03 }]],
    spec: [
      { id: 'drill', name: 'Drill Grounds', tag: 'military', desc: 'Quantity, quickly.', mods: { tspeed: .15 }, cons: 'No edge in battle itself.' },
      { id: 'veterans', name: 'Veterans\' Hall', tag: 'military', desc: 'Quality over numbers.', mods: { hp: .05, atk: .03 }, cons: 'Training 5% slower.', neg: { tspeed: -.05 } },
      { id: 'levy', name: 'Levy Office', tag: 'agri', desc: 'Soldiers who also haul and harvest.', mods: { tspeed: .05, gather: .08, load: .08 }, cons: 'Smaller battle edge.' } ] },
  academy: { role: 'Research and scholarship', cls: 'science', look: ['Scriptorium', 'Stone college', 'Starglass academy', 'Observatory campus', 'Astral university'],
    purpose: 'Unlocks research and speeds every project the scholars take on.',
    supports: ['Research', 'Ages (gates)', 'Astral studies'],
    ms: [[10, 'Copyists', 'Every book twice.', { rspeed: .04 }], [40, 'Lens grinders', 'Starglass, properly ground.', { rspeed: .05 }], [70, 'Disputation hall', 'Arguments, then answers.', { rspeed: .06 }], [90, 'Starglass dome', 'Questions the old masters never asked.', { rspeed: .05, prod: .01 }]],
    spec: [
      { id: 'library', name: 'Grand Library', tag: 'science', desc: 'Pure scholarship.', mods: { rspeed: .2 }, cons: 'Ivory tower: no practical bonus.' },
      { id: 'engineers', name: 'Engineers\' College', tag: 'infra', desc: 'Scholars on the scaffolds.', mods: { rspeed: .07, bspeed: .06 }, cons: 'Slower pure research.' },
      { id: 'warcollege', name: 'War College', tag: 'military', desc: 'Strategy as a science.', mods: { rspeed: .06, atk: .03 }, cons: 'Slower pure research.' } ] },
  watchtower: { role: 'Intelligence and sight', cls: 'science', look: ['Signal mast', 'Stone watchtower', 'Skywatch spire', 'Beacon network', 'Star-eye'],
    purpose: 'Widens your sight and sets your watch range: rival cities and their plans inside it show on the map.',
    supports: ['Map sight', 'Rival intelligence', 'Defence warnings'],
    ms: [[10, 'Beacon fires', 'Warning before the dust cloud.', { def: .01 }], [40, 'Long glasses', 'Banners counted at five leagues.', { march: .03 }], [70, 'Courier relays', 'News outruns armies.', { march: .03, gather: .03 }], [90, 'Star-eye', 'Nothing moves unseen.', { def: .02 }]],
    spec: [
      { id: 'spymaster', name: 'Spymaster\'s Spire', tag: 'science', desc: 'Eyes in every court.', mods: { intel: 15 }, cons: 'No battlefield benefit.' },
      { id: 'beacons', name: 'Beacon Network', tag: 'military', desc: 'Armies that are never surprised.', mods: { def: .04, march: .04 }, cons: 'Less intelligence.' },
      { id: 'carto', name: 'Cartographers\' Guild', tag: 'explore', desc: 'Every road and ford mapped.', mods: { gather: .1, load: .06 }, cons: 'Less intelligence.' } ] },
  wall: { role: 'City fortifications', cls: 'military', look: ['Palisade', 'Curtain wall', 'Bastion ring', 'Star fort', 'Ember ramparts'],
    purpose: 'Adds 5% defence per level whenever ' + CN() + ' is attacked. Walls decide sieges before swords do.',
    supports: ['City defence', 'Deterrence (rivals weigh your walls)', 'Ages (gates)'],
    ms: [[10, 'Gatehouse', 'One way in.', { def: .02 }], [40, 'Towers and hoardings', 'Arrows from three sides.', { archer_def: .05, def: .02 }], [70, 'Bastions', 'No blind corners.', { def: .03 }], [90, 'Ember ramparts', 'Walls that glow in the night.', { def: .03, hp: .02 }]],
    spec: [
      { id: 'rings', name: 'Bastion Rings', tag: 'military', desc: 'Wall behind wall.', mods: { def: .06 }, cons: 'Nothing for the field army.' },
      { id: 'gatemarket', name: 'Gatehouse Market', tag: 'commerce', desc: 'Every gate a toll.', mods: { prod_gold: .07, trade: .08 }, cons: 'Busy gates are weaker gates (−2% defence).', neg: { def: -.02 } },
      { id: 'engines', name: 'Bulwark Engines', tag: 'industry', desc: 'Engines on the walls, crews in the field.', mods: { siege_atk: .06, siege_def: .08 }, cons: 'Smaller general defence.' } ] },
  vault: { role: 'Treasury and protection', cls: 'civic', look: ['Strongbox cellar', 'Counting house', 'Royal treasury', 'Ember strongroom', 'Starvault'],
    purpose: 'Shelters a share of every resource and pays interest on gold. A siege can breach it.',
    supports: ['Raid protection', 'Gold interest', 'Siege resilience'],
    ms: [[10, 'Iron doors', 'Bars, bolts and a patient guard.', { def: .01 }], [40, 'Counting house', 'Ledgers that never sleep.', { prod_gold: .03 }], [70, 'Deep strongroom', 'Cut into the bedrock.', { def: .02 }], [90, 'Starvault', 'Sealed with ember-glass.', { prod_gold: .05 }]],
    spec: [
      { id: 'counting', name: 'Counting House', tag: 'commerce', desc: 'Lends the guarded gold out.', mods: { prod_gold: .04 }, cons: 'Vault interest ×2, but 25% less protection.' },
      { id: 'strongroom', name: 'Deep Strongroom', tag: 'military', desc: 'Built to outlast any siege.', mods: { def: .02 }, cons: '+50% protection and half the siege damage, but no interest.' },
      { id: 'granary', name: 'Sealed Granaries', tag: 'agri', desc: 'Stores that feed a city under siege.', mods: { prod_food: .05 }, cons: 'Grain and Timber protection ×2, Gold protection halved.' } ] },
  infirmary: { role: 'Medicine and recovery', cls: 'military', look: ['Herb hut', 'Hospice', 'Healing halls', 'Surgeons\' college', 'Sanctum of mending'],
    purpose: 'Wounded troops recover here for free. Levels add beds and speed healing.',
    supports: ['Wounded recovery', 'Army sustainability'],
    ms: [[10, 'Herb gardens', 'Willow bark and yarrow.', { hp: .01 }], [40, 'Surgeons', 'Clean blades, steady hands.', { hp: .02 }], [70, 'Convalescent wards', 'Rest, then the line.', { tspeed: .03 }], [90, 'Sanctum of mending', 'Few are lost who reach the halls.', { hp: .03 }]],
    spec: [
      { id: 'surgeons', name: 'Surgeons\' Guild', tag: 'military', desc: 'Battle medicine.', mods: { hp: .05 }, cons: 'No economic benefit.' },
      { id: 'herbarium', name: 'Herbarium', tag: 'agri', desc: 'Physic and botany.', mods: { prod_food: .06, rspeed: .04 }, cons: 'Smaller battle benefit.' },
      { id: 'mercy', name: 'Chapter of Mercy', tag: 'commerce', desc: 'Healers to every court.', mods: { def: .02, gift: .12 }, cons: 'Smaller battle benefit.' } ] },
  spaceport: { role: 'Shipyards and astral trade', cls: 'science', look: ['Launch scaffold', 'Stone gantry', 'Astral yard', 'Orbital docks', 'Star harbour'],
    purpose: 'Builds starships. Levels unlock larger hulls and modules.',
    supports: ['Starships', 'Astral expeditions', 'Rare metals'],
    ms: [[10, 'Dry docks', 'Two hulls at once.', { fleet: .03 }], [40, 'Rigging lofts', 'Sails for the void.', { shipspeed: .05 }], [70, 'Astral foundry', 'Metals from the deep sky.', { metal: .06 }], [90, 'Star harbour', 'The Reach looks up.', { fleet: .05 }]],
    spec: [
      { id: 'wrights', name: 'Shipwrights', tag: 'explore', desc: 'Warships first.', mods: { fleet: .08 }, cons: 'Slower merchants.' },
      { id: 'harbour', name: 'Star Harbour', tag: 'explore', desc: 'Cargo and trade.', mods: { shipcargo: .15, shipspeed: .05 }, cons: 'Weaker warships.' },
      { id: 'observatory', name: 'Astral Observatory', tag: 'science', desc: 'Science from orbit.', mods: { rspeed: .05, metal: .08 }, cons: 'No fleet bonus.' } ] },
};
// the administrator weighs buildings that open with City Level below the core twelve, so they never starve the Keep
const DIST_W = .25;
const CLS = { civic: { name: 'Civic', col: '#f2c14e' }, economy: { name: 'Economy', col: '#8fd6a4' }, military: { name: 'Military', col: '#ff8a6a' }, science: { name: 'Science', col: '#9ac8ff' } };
const IDENTITY = {
  industry: { name: 'Industrial Powerhouse', desc: 'Saws and galleries run day and night.', mods: { prod_wood: .05, prod_stone: .05 } },
  commerce: { name: 'Commercial Capital', desc: 'The Reach counts in your coin.', mods: { prod_gold: .06, trade: .05 } },
  military: { name: 'Military Fortress', desc: 'Every citizen knows a drill.', mods: { def: .03, tspeed: .04 } },
  agri: { name: 'Agricultural Heartland', desc: 'Granaries that never empty.', mods: { prod_food: .08 } },
  science: { name: 'Seat of Learning', desc: 'Scholars from every crown.', mods: { rspeed: .08 } },
  infra: { name: 'City of Builders', desc: 'Scaffolds are part of the skyline.', mods: { bspeed: .05 } },
  explore: { name: 'Pathfinders\' Seat', desc: 'Your maps and ships reach furthest.', mods: { gather: .05, march: .03, fleet: .03 } },
  balanced: { name: 'Balanced Metropolis', desc: 'A little of everything, done well.', mods: { prod: .02, bspeed: .02 } },
};
const TIERS = ['I', 'II', 'III', 'IV', 'V'];
const devTier = L => Math.min(4, Math.floor(Math.max(0, L - 1) / 20));

/* ================= state ================= */
function ensureCity() {
  if (!G.city) G.city = { plan: [], admin: { on: false, policy: 'balanced', reserve: .2, keepFirst: true }, spec: {}, specAt: {}, hist: [], log: [], paused: false, v: 1 };
  const C = G.city; C.plan ||= []; C.spec ||= {}; C.specAt ||= {}; C.hist ||= []; C.log ||= []; C.admin ||= { on: false, policy: 'balanced', reserve: .2, keepFirst: true };
  return C;
}
function cityLog(text, col) { const C = G.city; C.log.unshift({ t: G.t, text, col }); if (C.log.length > 60) C.log.length = 60; }

/* ================= modifiers: milestones, specializations, identity ================= */
let _cm = null, _cmKey = '';
function cityIdentity(spec = (G.city || {}).spec || {}) {
  const tags = {}; let n = 0;
  for (const id in spec) { const s = (BCAT[id].spec || []).find(x => x.id === spec[id]); if (s) { tags[s.tag] = (tags[s.tag] || 0) + 1; n++; } }
  if (n < 3) return null;
  const top = Object.entries(tags).sort((a, b) => b[1] - a[1])[0];
  if (top[1] >= 3 && top[1] / n >= .45) return { id: top[0], ...IDENTITY[top[0]], n: top[1], of: n };
  if (n >= 6) return { id: 'balanced', ...IDENTITY.balanced, n, of: n };
  return null;
}
function cityMods() {
  if (typeof G === 'undefined' || !G || !G.b) return {};
  const key = BIDS.map(id => G.b[id]).join(',') + JSON.stringify((G.city || {}).spec || {}) + (G.atlas ? G.atlas.v : 0);
  if (_cm && key === _cmKey) return _cm;
  const m = {}, add = (o, k = 1) => { for (const x in o) m[x] = (m[x] || 0) + o[x] * k; };
  for (const id in BCAT) { for (const [lv, , , mods] of BCAT[id].ms) if ((G.b[id] || 0) >= lv) add(mods); const s = (BCAT[id].spec || []).find(x => x.id === ((G.city || {}).spec || {})[id]); if (s) { add(s.mods, 1 + (typeof atlasHas === 'function' && atlasHas('specamp') ? .25 : 0)); if (s.neg) add(s.neg); } }
  const idn = cityIdentity(); if (idn) add(idn.mods);
  _cm = m; _cmKey = key; return m;
}
const _realmMod0 = realmMod;
realmMod = function (key) { return _realmMod0(key) + (cityMods()[key] || 0); };
// the Spymaster's Spire feeds the intelligence network
if (typeof intelOf === 'function') { const _io = intelOf; intelOf = function (k) { return Math.min(100, _io(k) + realmMod('intel')); }; }

/* ================= Keep gates: clear milestones instead of lockstep ================= */
function ageGateFor(L) { const nxt = AGES.find(a => a.from === L + 1); return nxt ? nxt.gate : []; }
keepBlocker = function () {
  const L = G.b.keep; if (L < 4) return null;
  for (const [id, lv] of ageGateFor(L)) if (G.b[id] < lv) return `${BUILDINGS[id].name} Lv ${lv}`;
  // a light tether so the city does not hollow out: the Keep can't run more than 12 levels ahead of the War Hall and Walls
  for (const id of ['wall', 'barracks']) if (G.b[id] < L - 12) return `${BUILDINGS[id].name} Lv ${L - 12}`;
  return null;
};

/* ================= what a building does at level L (for previews) ================= */
const PROD_OF = { farm: 'food', mill: 'wood', quarry: 'stone', mint: 'gold' };
function prodAt(id, L) { const r = PROD_OF[id]; if (!r) return 0; const s = G.b[id]; G.b[id] = L; _cm = null; const v = prodRate(r); G.b[id] = s; _cm = null; return v; }
function effectsOf(id, L) {
  const E = [];
  switch (id) {
    case 'keep': E.push({ k: 'Building level cap', v: L, f: v => 'Lv ' + v }, { k: 'Builders', v: 2 + (L >= 30) + (L >= 60), f: v => v }, { k: 'Realm Points earned', v: Math.max(0, L - 1) * 3, f: v => v }); break;
    case 'farm': case 'mill': case 'quarry': case 'mint': E.push({ k: RES_NAME[PROD_OF[id]] + ' per hour', v: prodAt(id, L) * 3600, f: fmt, prod: PROD_OF[id] }); break;
    case 'barracks': E.push({ k: 'Training batch', v: 200 + L * 150, f: fmt }, { k: 'Training speed', v: 1 + .1 * L, f: v => '×' + v.toFixed(1) }); break;
    case 'academy': E.push({ k: 'Research speed', v: 1 + .1 * L, f: v => '×' + v.toFixed(1) }); break;
    case 'watchtower': E.push({ k: 'Sight radius', v: L, f: v => fmt(260 + v * 300 + tech('carto') * 120) + ' map units' }); E.push({ k: 'Watch range (rival intent and cities)', v: L, f: v => v ? fmt((260 + v * 300 + tech('carto') * 120) * 2.5) + ' map units' : 'none' }); break;
    case 'wall': E.push({ k: 'City defence', v: .05 * L, f: v => '+' + Math.round(v * 100) + '%' }); break;
    case 'infirmary': E.push({ k: 'Hospital beds', v: woundCap(L), f: fmt }, { k: 'Healing per minute', v: healRate(L) * 60, f: fmt }); break;
    case 'spaceport': E.push({ k: 'Shipyard level', v: L, f: v => 'Lv ' + v }); break;
    case 'vault': if (typeof vaultEffects === 'function') E.push(...vaultEffects(L)); break;
  }
  return E;
}
const RVALUE = { food: 1, wood: 1.1, stone: 1.6, gold: 5 };
const costValue = c => Object.entries(c).reduce((s, [r, v]) => s + v * (RVALUE[r] || 1), 0);
// hours of the extra output needed to repay the upgrade's cost (producers only)
function payback(id) {
  const r = PROD_OF[id]; if (!r) return null; const L = G.b[id], gain = prodAt(id, L + 1) - prodAt(id, L);
  return gain > 0 ? costValue(bCost(id, L)) / (gain * RVALUE[r]) / 3600 : null;
}
function timeToAfford(c) { let t = 0; for (const r in c) { const need = c[r] - G.res[r]; if (need > 0) { const p = prodRate(r); t = Math.max(t, p > 0 ? need / p : Infinity); } } return t; }

/* ================= planner and administrator ================= */
const POLICIES = {
  balanced: { name: 'Balanced growth', desc: 'Keeps everything close to the Keep, Keep first.', w: { keep: 3, farm: 1, mill: 1, quarry: 1, mint: 1, barracks: 1, academy: 1, watchtower: .6, wall: 1, infirmary: .7, spaceport: .5, vault: .7 } },
  economy: { name: 'Economic development', desc: 'Producers first, then what they need.', w: { keep: 2.5, farm: 2, mill: 2, quarry: 2, mint: 2, barracks: .5, academy: .8, watchtower: .3, wall: .5, infirmary: .3, spaceport: .3, vault: .7 } },
  military: { name: 'Military readiness', desc: 'War Hall, Walls and Healing Halls.', w: { keep: 2.5, farm: .8, mill: .6, quarry: .6, mint: .7, barracks: 2.2, academy: .6, watchtower: .9, wall: 2, infirmary: 1.6, spaceport: .3, vault: .7 } },
  fortify: { name: 'Fortification', desc: 'Walls, towers and stone.', w: { keep: 2.5, farm: .6, mill: .6, quarry: 1.6, mint: .5, barracks: 1, academy: .5, watchtower: 1.5, wall: 2.6, infirmary: 1, spaceport: .2, vault: .7 } },
  science: { name: 'Research and technology', desc: 'Academy and the gold to fund it.', w: { keep: 2.5, farm: .8, mill: .8, quarry: .7, mint: 1.6, barracks: .5, academy: 2.6, watchtower: 1, wall: .5, infirmary: .4, spaceport: 1, vault: .7 } },
  commerce: { name: 'Commercial development', desc: 'Mint and producers for the markets.', w: { keep: 2.5, farm: 1.2, mill: 1, quarry: 1, mint: 2.6, barracks: .4, academy: .7, watchtower: .5, wall: .6, infirmary: .3, spaceport: .8, vault: .7 } },
  maxout: { name: 'Max out this City Level', desc: 'Raises every building to the Keep\'s level, lowest first. Never touches the Keep.', noKeep: true, w: { keep: 0, farm: 1, mill: 1, quarry: 1, mint: 1, barracks: 1, academy: 1, watchtower: 1, wall: 1, infirmary: 1, spaceport: .6, vault: 1 } },
  infra: { name: 'Infrastructure expansion', desc: 'Keep and Age gates first, everything else in step.', w: { keep: 4, farm: 1, mill: 1.2, quarry: 1.4, mint: .8, barracks: .8, academy: 1, watchtower: .6, wall: 1, infirmary: .6, spaceport: .6, vault: .7 } },
};
// expand a target into the ordered steps needed, prerequisites first (each step: one level of one building)
function planSteps(id, to, b = { ...G.b }, out = [], depth = 0) {
  if (depth > 400) return out;
  while (b[id] < to) {
    const L = b[id];
    if (id !== 'keep' && L >= b.keep) planSteps('keep', L + 1, b, out, depth + 1);
    if (id === 'keep') { for (const [g, lv] of ageGateFor(L)) if (b[g] < lv) planSteps(g, lv, b, out, depth + 1); for (const g of ['wall', 'barracks']) if (b[g] < L - 12) planSteps(g, L - 12, b, out, depth + 1); }
    out.push({ id, L }); b[id] = L + 1;
  }
  return out;
}
function planAdd(id, to) {
  const C = ensureCity(); to = Math.min(MAX_LV, Math.max(to, G.b[id] + 1));
  const ex = C.plan.find(p => p.id === id); if (ex) ex.to = Math.max(ex.to, to); else C.plan.push({ id, to });
  return null;
}
function planForecast() {
  // naive serial forecast: each step on the earliest free builder, waiting for income where needed
  const C = ensureCity(), slots = builderSlots(), free = BUILD_Q.slice(0, slots).map(k => G.q[k] ? G.q[k].end - G.t : 0);
  const b = { ...G.b }; for (const k of BUILD_Q) if (G.q[k]) b[G.q[k].id]++;
  const res = { ...G.res }, rate = Object.fromEntries(RES.map(r => [r, prodRate(r)])), out = [];
  let tNow = 0;
  for (const p of C.plan) {
    const steps = planSteps(p.id, p.to, b);
    for (const s of steps) {
      free.sort((x, y) => x - y); let t = Math.max(free[0], tNow);
      const c = bCost(s.id, s.L); for (const r of RES) res[r] += rate[r] * (t - tNow); tNow = t;
      let wait = 0, wr = null; for (const r in c) if (res[r] < c[r]) { const w = (c[r] - res[r]) / Math.max(1e-6, rate[r]); if (w > wait) { wait = w; wr = r; } }
      if (wait > 0) { for (const r of RES) res[r] += rate[r] * wait; tNow += wait; t = tNow; }
      for (const r in c) res[r] -= c[r];
      const end = t + bTime(s.id, s.L); free[0] = end; out.push({ ...s, start: t, end, wait, wr });
    }
    p.eta = out.length ? out[out.length - 1].end : 0;
  }
  return out;
}
function reserveOK(c) { const R = (G.city.admin.reserve || 0); for (const r in c) if (G.res[r] - c[r] < 0) return false; if (!R) return true; return true; }
// pick the next startable step: the plan first, then (if delegated) the administrator's policy
// the Keep lock: the administrator, the plan's prerequisites and offline building never raise the Keep
const keepLocked = () => !!(G.city && G.city.admin && (G.city.admin.keepLock || (POLICIES[G.city.admin.policy] || {}).noKeep));
function nextProject() {
  const C = ensureCity(), b = { ...G.b };
  for (const p of C.plan) {
    if (G.b[p.id] >= p.to) continue;
    const steps = planSteps(p.id, p.to, b);
    for (const s of steps) { if (isBuilding(s.id)) continue; if (s.L !== G.b[s.id]) continue; if (s.id === 'keep' && p.id !== 'keep' && keepLocked()) break; if (canStart(s.id)) return { id: s.id, why: 'plan' }; break; }
  }
  if (!C.admin.on && !C.plan.length) return null;
  const P = POLICIES[C.admin.policy] || POLICIES.balanced, k = G.b.keep, cands = [];
  // with only a plan (administrator resting), spare builders still work: they take the policy's best
  // non-Keep upgrades, but never spend what the plan's next steps need
  const helper = !C.admin.on;
  for (const id of BIDS) {
    if (isBuilding(id) || G.b[id] >= MAX_LV || !(typeof bldOpen !== 'function' || bldOpen(id))) continue;
    if (id !== 'keep' && G.b[id] >= k) continue;
    let u = P.w[id] || (BUILDINGS[id].district ? DIST_W : .5);
    if (id === 'keep') { if (helper || keepLocked() || keepBlocker()) continue; if (C.admin.keepFirst) u *= 2; }
    else { u *= 1 + (k - G.b[id]) / 6; for (const [g, lv] of ageGateFor(k)) if (g === id && G.b[id] < lv) u *= 3; const blk = keepBlocker(); if (blk && blk.startsWith(BUILDINGS[id].name)) u *= 4; }
    if (id === 'spaceport' && G.b.keep < 20) continue;
    cands.push({ id, u });
  }
  cands.sort((a, b) => b.u - a.u);
  if (helper) { for (const c of cands.slice(0, 6)) if (canStart(c.id) && planDelay(bCost(c.id, G.b[c.id])) <= PLAN_SLACK) return { id: c.id, why: 'helper' }; return null; }
  C.saving = null;
  for (const c of cands.slice(0, 3)) if (canStart(c.id, true)) return { id: c.id, why: 'admin' };
  // none of the top three is affordable above the reserve: save for the best one only if it's close (10 minutes),
  // otherwise keep the builders busy with the best upgrade that is affordable now
  const top = cands.find(c => adminWait(c.id) < Infinity) || cands[0], w = top ? adminWait(top.id) : Infinity;
  if (top && w <= 600) { C.saving = { id: top.id, w }; return null; }
  for (const c of cands.slice(3)) if (canStart(c.id, true)) return { id: c.id, why: 'admin' };
  if (top) C.saving = { id: top.id, w };
  return null;
}
// seconds of production until the administrator could start this above its reserve (Infinity: a resource isn't produced)
function adminWait(id) {
  const c = bCost(id, G.b[id]), R = G.city.admin.reserve || 0; let w = 0;
  for (const r in c) { const need = c[r] + R * reserveScale(r) - G.res[r]; if (need > 0) { const p = prodRate(r); w = Math.max(w, p > 0 ? need / p : Infinity); } }
  return w;
}
// what the plan will spend next: the next level of every goal's current step (busy ones too, since they finish soon)
function planNeed() {
  const need = {}, b = { ...G.b };
  for (const p of G.city.plan) { if (G.b[p.id] >= p.to) continue; const s = planSteps(p.id, p.to, b).find(x => x.L >= G.b[x.id]); if (!s) continue;
    const L = isBuilding(s.id) && s.L === G.b[s.id] ? s.L + 1 : s.L; const c = bCost(s.id, Math.min(L, MAX_LV - 1)); for (const r in c) need[r] = (need[r] || 0) + c[r]; }
  return need;
}
// the plan's next step that cannot start yet for want of resources: the work spare builders must not hold up
function planBlocked() {
  const b = { ...G.b };
  for (const p of G.city.plan) { if (G.b[p.id] >= p.to) continue; const s = planSteps(p.id, p.to, b).find(x => x.L === G.b[x.id] && !isBuilding(x.id)); if (!s) continue;
    const c = bCost(s.id, s.L); if (!afford(c)) return { id: s.id, L: s.L, c }; }
  return null;
}
const resWait = (need, have) => { let w = 0; for (const r in need) { const d = need[r] - (have[r] || 0); if (d > 0) w = Math.max(w, d / Math.max(1e-6, prodRate(r))); } return w; };
// seconds by which spending c now pushes back the plan's next blocked step (0 if nothing in the plan is waiting)
function planDelay(c) {
  const B = planBlocked(); if (!B) return 0;
  const after = { ...G.res }; for (const r in c) after[r] -= c[r];
  const w0 = resWait(B.c, G.res), w1 = resWait(B.c, after);
  return Math.max(0, w1 - w0) - Math.max(0, .1 * w0);   // a tenth of the existing wait is free slack
}
const PLAN_SLACK = 120;
// why a builder stands idle, in plain words
function idleReason() {
  const C = ensureCity();
  if (C.paused) return 'the plan and administrator are paused';
  if (!C.plan.length && !C.admin.on) return '';
  const B = C.plan.length ? planBlocked() : null;
  if (C.admin.on && C.saving && BUILDINGS[C.saving.id]) return `administrator saving for ${BUILDINGS[C.saving.id].name}${C.saving.w < Infinity ? ` (~${fmtT(C.saving.w)})` : ''}${(C.admin.reserve || 0) > 0 ? ', keeping its reserve' : ''}`;
  if (B) { const r = Object.keys(B.c).filter(r => G.res[r] < B.c[r]).sort((a, b) => (B.c[b] - G.res[b]) / prodRate(b) - (B.c[a] - G.res[a]) / prodRate(a))[0];
    return `${BUILDINGS[B.id].name} → Lv ${B.L + 1} needs ${fmt(Math.ceil(B.c[r] - G.res[r]))} more ${RES_NAME[r]} (~${fmtT(resWait(B.c, G.res))})${C.admin.on ? '' : '; nothing affordable would keep it on schedule'}`; }
  if (C.admin.on && (C.admin.reserve || 0) > 0) return 'nothing affordable above the administrator\'s reserve';
  return 'nothing affordable to build';
}
const afterNeed = (c, need) => Object.keys(c).every(r => G.res[r] - c[r] >= (need[r] || 0));
function canStart(id, admin) {
  const L = G.b[id]; if (L >= MAX_LV || isBuilding(id)) return false; if (id !== 'keep' && L >= G.b.keep) return false; if (id === 'keep' && keepBlocker()) return false;
  const c = bCost(id, L); if (!afford(c)) return false;
  if (admin) { const R = G.city.admin.reserve || 0; for (const r in c) if (G.res[r] - c[r] < R * reserveScale(r)) return false; }
  return true;
}
// the administrator keeps a reserve of roughly R × an hour of production per resource (for troops, research, emergencies)
const reserveScale = r => prodRate(r) * 3600 * 4;
let _cpt = 0;
function cityTick(dt) {
  if (!G.city) return; _cpt += dt; if (_cpt < 2) return; _cpt = 0;
  const C = G.city;
  C.plan = C.plan.filter(p => G.b[p.id] < p.to);
  if (!C.paused) for (let i = 0; i < 4 && freeBuilder(); i++) { const n = nextProject(); if (!n) break; const L = G.b[n.id], err = startBuild(n.id); if (err) break; cityLog(`${n.why === 'plan' ? 'Plan' : n.why === 'helper' ? 'Spare builder' : 'Administrator'}: ${BUILDINGS[n.id].name} → Lv ${L + 1}`, n.why === 'plan' ? '#f2c14e' : n.why === 'helper' ? '#b9d98a' : '#9ac8ff'); }
  if (!C.histAt || G.t - C.histAt >= 600) { C.histAt = G.t; C.hist.push({ t: G.t, k: G.b.keep, p: RES.map(r => Math.round(prodRate(r) * 3600)) }); if (C.hist.length > 288) C.hist.shift(); }
}
const _stepC = step; step = function (dt) { _stepC(dt); cityTick(dt); };
const _ensureProgC = ensureProgression; ensureProgression = function () { _ensureProgC(); ensureCity(); };

// offline: builders who finished while you were away pick up the plan (backdated, deterministic)
const _offC = offlineCatchUp;
offlineCatchUp = function () {
  const last = G.prog && G.prog.lastReal, away = last ? Math.min(12 * 3600, (Date.now() - last) / 1000) : 0;
  const slots = typeof builderSlots === 'function' ? builderSlots() : 2;
  const freeAt = BUILD_Q.slice(0, slots).map(k => G.q[k] ? Math.max(0, (G.q[k].end - G.t)) : 0);   // seconds into the absence when each builder frees
  const o = _offC();
  if (!o || away < 120 || !G.city || G.city.paused || (!G.city.plan.length && !G.city.admin.on)) return o;
  const quiet = window.notify; window.notify = () => { }; const done = [];
  try {
    for (let guard = 0; guard < 200; guard++) {
      let i = -1, best = Infinity; freeAt.forEach((f, j) => { if (f < best && f < away && !G.q[BUILD_Q[j]]) { best = f; i = j; } });
      if (i < 0) break;
      const n = nextProject(); if (!n) break;
      const L = G.b[n.id]; if (startBuild(n.id)) break;
      const qk = BUILD_Q.find(k => G.q[k] && G.q[k].id === n.id), q = G.q[qk], dur = q.end - q.start, ago = away - freeAt[i];
      q.start = G.t - ago; q.end = q.start + dur;
      if (qk !== BUILD_Q[i]) { G.q[BUILD_Q[i]] = q; G.q[qk] = null; }
      if (q.end <= G.t) { processQueues(); freeAt[i] += dur; done.push(`${BUILDINGS[n.id].name} Lv ${L + 1}`); }
      else { freeAt[i] = Infinity; cityLog(`While you were away: ${BUILDINGS[n.id].name} → Lv ${L + 1} begun`, '#9ac8ff'); }
    }
  } finally { window.notify = quiet; }
  if (done.length) { o.ups = [...(o.ups || []), ...done]; cityLog(`While you were away the builders finished ${done.join(', ')}`, '#8fd6a4'); }
  return o;
};

/* ================= specialization ================= */
function chooseSpec(id, sid) {
  const C = ensureCity(), b = BCAT[id], s = (b.spec || []).find(x => x.id === sid); if (!s) return 'Unknown path.';
  if (G.b[id] < SPEC_LV) return `${BUILDINGS[id].name} specializes at level ${SPEC_LV}.`;
  if (C.spec[id] === sid) return 'Already on that path.';
  if (C.spec[id]) { if (G.t - (C.specAt[id] || 0) < REAL_DAY) return 'The guilds need a day before changing course again.'; const c = specCost(id); if (!afford(c)) return 'Not enough resources to retool.'; pay(c); }
  C.spec[id] = sid; C.specAt[id] = G.t; _cm = null;
  cityLog(`${BUILDINGS[id].name} becomes ${s.name}`, '#f2c14e'); if (typeof annal === 'function') annal(`${BUILDINGS[id].name} of ${CN()} becomes the ${s.name}.`, '#f2c14e');
  return null;
}
const specCost = id => { if (typeof atlasHas === 'function' && atlasHas('retool')) return {}; const c = bCost(id, G.b[id]), o = {}; for (const r in c) o[r] = Math.round(c[r] * .5 / 10) * 10; return o; };

/* ================= economic intelligence ================= */
function prodBreakdown(r) {
  const bid = { food: 'farm', wood: 'mill', stone: 'quarry', gold: 'mint' }[r], tid = { food: 'plows', wood: 'saws', stone: 'masonry', gold: 'ledgers' }[r], w = WEATHER[G.weather.type];
  const base = BUILDINGS[bid].rate * Math.pow(G.b[bid], 1.25) + (r === 'gold' ? .2 : 1), cm = cityMods();
  const rows = [['Base (' + BUILDINGS[bid].name + ' Lv ' + G.b[bid] + ')', base, 'abs'], ['Research', .12 * tech(tid)], ['Season', SEASON_FX[season()][r] - 1], ['Weather', (w.prod || 1) * (w[r] || 1) - 1], ['Trade partners', .06 * G.kingdoms.filter(k => k.trade).length],
    ['Realm talents', _realmMod0('prod') + _realmMod0('prod_' + r)], ['City works and specializations', (cm.prod || 0) + (cm['prod_' + r] || 0)], ['Events', typeof eventProdBonus === 'function' ? eventProdBonus(r) : 0]];
  if (typeof provBonus === 'function') rows.push(['Provinces', provBonus(r)]);
  return rows;
}
function bottleneck() {
  // which resource holds up the plan's next works: the first step that has to wait for income, and how long
  // (the forecast already spends earlier steps' costs and counts income until each step starts)
  const steps = planForecast();
  const s = steps.find(x => x.wait > 60 && x.wr); if (s) return { r: s.wr, t: s.wait, id: s.id, L: s.L, at: s.start };
  if (steps.length) return null;
  const need = {};
  if (!steps.length) for (const id of BIDS) if (G.b[id] < G.b.keep || id === 'keep') { const c = bCost(id, G.b[id]); for (const r in c) need[r] = (need[r] || 0) + c[r] / BIDS.length; }
  let worst = null; for (const r in need) { const t = Math.max(0, need[r] - G.res[r]) / Math.max(1e-6, prodRate(r)); if (!worst || t > worst.t) worst = { r, t }; }
  return worst && worst.t > 60 ? worst : null;
}

/* ================= foreign cities (light): each civilization develops its own seat ================= */
const CIV_SPEC = { vharr: ['military', 'War-forges of the steppe'], sylv: ['commerce', 'Merchant quays'], dusk: ['science', 'Seer colleges'], iron: ['industry', 'Deep forges'] };
function civCity(k) {
  const W = G.world; if (!W || !k.civ) return null;
  const pr = W.provs.filter(p => p.owner === k.id), dev = pr.reduce((s, p) => s + p.dev, 0);
  const lv = clamp(Math.round(G.b.keep * .6 + dev * 1.4 + Math.min(20, (W.clock || 0) / REAL_DAY * 1.2)), 1, 100);
  const sp = CIV_SPEC[k.fac || k.id] || ['balanced', 'Guild halls'];
  return { lv, spec: sp[0], works: sp[1], identity: IDENTITY[sp[0]].name };
}

/* ================= the progression simulator ================= */
// Event-driven: builders, real cost/time curves, the real administrator weights, nominal production with
// profile multipliers. Returns snapshots at the given days. Pure: G is not touched.
const SIM_PROFILES = {
  idle: { name: 'Mostly idle', income: 1, spend: .1, policy: 'balanced', online: 0, specs: 'auto' },
  casual: { name: 'Casual daily', income: 1.12, spend: .2, policy: 'balanced', online: .05, specs: 'auto' },
  engaged: { name: 'Highly engaged', income: 1.3, spend: .3, policy: 'balanced', online: .2, specs: 'auto' },
  economic: { name: 'Economic specialist', income: 1.2, spend: .1, policy: 'economy', online: .1, specs: 'eco' },
  military: { name: 'Military specialist', income: 1.15, spend: .45, policy: 'military', online: .1, specs: 'mil' },
  explorer: { name: 'Explorer', income: 1.25, spend: .15, policy: 'science', online: .1, specs: 'auto' },
};
function citySim(profile = 'idle', days = 1200, marks = [1, 7, 30, 90, 180, 365, 730, 1095, 1200, 1825]) {
  const P = SIM_PROFILES[profile], b = Object.fromEntries(BIDS.map(id => [id, id === 'keep' ? 1 : 0])); b.farm = b.mill = 1;
  const res = { food: 3000, wood: 3000, stone: 1500, gold: 500 }, slotsOf = () => 2 + (b.keep >= 30) + (b.keep >= 60);
  const q = []; let t = 0, idleT = 0, blockT = { food: 0, wood: 0, stone: 0, gold: 0 }, out = [], mi = 0, built = 0;
  const avgSeason = r => SEASON_FX.reduce((s, x) => s + x[r], 0) / 4;
  const msMods = () => { const m = {}; for (const id in BCAT) for (const [lv, , , mods] of BCAT[id].ms) if (b[id] >= lv) for (const x in mods) m[x] = (m[x] || 0) + mods[x]; return m; };
  const rate = r => { const bid = { food: 'farm', wood: 'mill', stone: 'quarry', gold: 'mint' }[r], m = msMods(); return (BUILDINGS[bid].rate * Math.pow(b[bid], 1.25) + (r === 'gold' ? .2 : 1)) * avgSeason(r) * (1 + .12 * Math.min(5, b.academy / 4)) * (1 + (m.prod || 0) + (m['prod_' + r] || 0) + (b[bid] >= SPEC_LV ? .2 : 0)) * P.income * (1 - P.spend); };
  const gateOK = () => { const L = b.keep; if (L < 4) return true; for (const [id, lv] of ageGateFor(L)) if (b[id] < lv) return false; for (const id of ['wall', 'barracks']) if (b[id] < L - 12) return false; return true; };
  const pick = () => {
    const W = POLICIES[P.policy].w, c = [];
    for (const id of BIDS) {
      if (q.some(x => x.id === id) || b[id] >= 100 || (typeof bldOpenAt === 'function' && !bldOpenAt(id, b.keep))) continue; if (id !== 'keep' && b[id] >= b.keep) continue;
      let u = W[id] || (BUILDINGS[id].district ? DIST_W : .5);
      if (id === 'keep') { if (!gateOK()) continue; u *= 2; }
      else { u *= 1 + (b.keep - b[id]) / 6; for (const [g, lv] of ageGateFor(b.keep)) if (g === id && b[id] < lv) u *= 3; for (const g of ['wall', 'barracks']) if (g === id && b[id] < b.keep - 12) u *= 4; }
      if (id === 'spaceport' && b.keep < 20) continue;
      c.push({ id, u });
    }
    return c.sort((x, y) => y.u - x.u).slice(0, 3);
  };
  const step = dt => { for (const r of RES) res[r] += rate(r) * dt; t += dt; };
  while (t < days * REAL_DAY) {
    // start projects on free builders
    let started = true;
    while (q.length < slotsOf() && started) {
      started = false;
      for (const c of pick()) {
        const L = b[c.id], cost = cityCostRaw(c.id, L);
        if (Object.keys(cost).every(r => res[r] >= cost[r])) { for (const r in cost) res[r] -= cost[r]; q.push({ id: c.id, end: t + cityBuildTime(c.id, L) / (1 + .03 * (b.keep >= 10) + (P.online * .1)) }); started = true; break; }
      }
      if (!started && q.length < slotsOf()) { const c = pick()[0]; if (c) { const cost = cityCostRaw(c.id, b[c.id]); for (const r in cost) if (res[r] < cost[r]) blockT[r] += 1; } }
    }
    // advance to the next completion, or wait for income (at most an hour)
    const nextEnd = q.length ? Math.min(...q.map(x => x.end)) : Infinity;
    const free = slotsOf() - q.length;
    let dt = Math.min(nextEnd - t, free > 0 ? 3600 : Infinity, days * REAL_DAY - t);
    if (free > 0) idleT += dt * free;
    // snapshots
    while (mi < marks.length && marks[mi] * REAL_DAY <= t + dt) {
      const at = marks[mi] * REAL_DAY; step(at - t); dt -= at - t; dt = Math.max(0, dt);
      const lv = BIDS.filter(id => id !== 'keep').map(id => b[id]);
      out.push({ day: marks[mi], keep: b.keep, age: ageOf(b.keep).name, avgOther: +(lv.reduce((s, v) => s + v, 0) / lv.length).toFixed(1), builds: built, perHour: Object.fromEntries(RES.map(r => [r, Math.round(rate(r) * 3600)])), stock: Object.fromEntries(RES.map(r => [r, Math.round(res[r])])), idleShare: +(idleT / Math.max(1, t * slotsOf())).toFixed(2), blocked: Object.entries(blockT).sort((x, y) => y[1] - x[1])[0][0] });
      mi++;
    }
    if (dt > 0) step(dt);
    for (let i = q.length - 1; i >= 0; i--) if (q[i].end <= t + 1e-6) { b[q[i].id]++; built++; q.splice(i, 1); }
    if (b.keep >= 100 && marks[mi] > days) break;
  }
  return { profile: P.name, snaps: out, final: { ...b } };
}
// how long until each system runs dry for a given profile (in days)
function exhaustion() {
  let research = 0; for (const id in TECH) for (let L = 0; L < TECH[id].max; L++) research += TECH[id].t * Math.pow(1.55, L) / (1 + .1 * 10);
  const nodes = typeof RT_IDS !== 'undefined' ? RT_IDS.reduce((s, id) => s + RT[id].ranks * RT_RAR[RT[id].rar].cost, 0) : 0;
  return { researchDaysAtAcademy10: +(research / REAL_DAY).toFixed(2), researchProjects: Object.values(TECH).reduce((s, t) => s + t.max, 0), realmRanks: nodes, realmPointsAt100: 297, commanderTalentRanksPerRoad: Object.values(CMD_TREES)[0].reduce((a, n) => a + (n.max || 1), 0), commanderMaxPoints: LEVEL_CAP[5] + 8 };
}
