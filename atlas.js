/* Emberveil · atlas.js — the Starglass Academy's technology catalogue and research engine
   Technologies are rows in TECH_TABLE (id | name | discipline | Age | prerequisites | effects | description).
   Effects: modifier keys (fed into realmMod), cap=<capability>, rp=<one-time Realm Points>.
   The nine original studies live on as five-rank Masteries whose ranks open Age by Age.
   Research runs in scholar slots (1, then 2 and 3 through technology), from a queue that resolves prerequisites,
   continues while you are away, and can be delegated to a research policy. State: G.atlas (plain JSON). */

const DISC = {
  agri: { name: 'Agriculture', icon: '❦', col: '#9bd46a', mat: 'food' },
  forest: { name: 'Forestry', icon: '♣', col: '#5fae6e', mat: 'wood' },
  metal: { name: 'Industry and Metallurgy', icon: '⚒', col: '#e08a4a', mat: 'stone' },
  civil: { name: 'Civil Engineering', icon: '▦', col: '#c9a27a', mat: 'stone' },
  mil: { name: 'Military Science', icon: '⚔', col: '#ff6b5e', mat: 'food' },
  naval: { name: 'Shipwrighting', icon: '⚓', col: '#5fb8d8', mat: 'wood' },
  comm: { name: 'Commerce', icon: '◎', col: '#ffd166', mat: 'gold' },
  gov: { name: 'Governance', icon: '♜', col: '#f2c14e', mat: 'gold' },
  explore: { name: 'Exploration', icon: '☉', col: '#7cc4ff', mat: 'food' },
  med: { name: 'Medicine and Scholarship', icon: '⚕', col: '#b8e0c8', mat: 'food' },
  logi: { name: 'Logistics', icon: '⇢', col: '#d0a8ff', mat: 'wood' },
  astral: { name: 'Astral Studies', icon: '✦', col: '#b48cff', mat: 'gold' },
};
const CAPS = {
  scholar2: 'A second scholar: two research projects at once',
  scholar3: 'A third scholar: three research projects at once',
  masons3: 'Your third builder arrives at City Level 26 instead of 30',
  works4: 'Your fourth builder arrives at City Level 52 instead of 60',
  retool: 'Retooling a building specialization costs nothing',
  specamp: 'Building specializations are 25% stronger',
  tier2early: 'Tier II troops from City Level 18 (instead of 21)',
  tier3early: 'Tier III troops from City Level 38 (instead of 41)',
  tier4early: 'Tier IV troops from City Level 58 (instead of 61)',
  tier5early: 'Tier V troops from City Level 78 (instead of 81)',
};
const TECH_TABLE = `
agri_rotation|Crop Rotation|agri|0||prod_food=.04|Three fields, one fallow. The soil remembers.
agri_plough|Heavy Plough|agri|1|agri_rotation,met_bloomery|prod_food=.05|An iron share that turns the river clay.
agri_granary|Raised Granaries|agri|1|agri_rotation,civ_timber|prod_food=.03;hp=.01|Dry grain is a winter army.
agri_irrig|Irrigation Works|agri|2|agri_plough,civ_aqueduct|prod_food=.06|Channels and sluices carry the river to every furrow.
agri_breeding|Selective Breeding|agri|3|agri_irrig,med_herbals|prod_food=.03;rider_atk=.04;rider_def=.04|Stronger oxen, faster horses, heavier fleeces.
agri_estates|Estate Management|agri|4|agri_breeding,gov_estates|prod_food=.05;prod_gold=.02|Stewards, ledgers and long leases.
agri_terraces|Sun Terraces|agri|5|agri_estates,civ_cranes|prod_food=.07|Hillsides turned into staircases of grain.
agri_golden|*The Golden Harvest|agri|6|agri_terraces,ast_seasons|prod=.03;prod_food=.05|Sowing by the stars. Famine becomes a word in old books.
for_axes|Felling Axes|forest|0||prod_wood=.04|A better edge and a better swing.
for_sawpit|Saw Pits|forest|1|for_axes,met_bloomery|prod_wood=.05|Two sawyers, one blade, twice the planks.
for_charcoal|Charcoal Burning|forest|2|for_sawpit|prod_wood=.02;prod_stone=.02|Slow fires in earth mounds: fuel for every forge.
for_waterwheel|Water-Powered Saws|forest|2|for_sawpit,civ_masons|prod_wood=.06|The river does the sawing.
for_seasoning|Seasoned Timber|forest|3|for_waterwheel|prod_wood=.04;bcost=.01|Timber that does not warp or split.
for_replant|Royal Forest Law|forest|4|for_seasoning,agri_breeding|prod_wood=.06|Every felled oak replaced by two.
for_ironwood|Ironwood Groves|forest|5|for_replant,met_alloys|prod_wood=.05;siege_atk=.04;archer_atk=.03|Wood that turns a blade, for bows and siege frames.
for_eternal|*The Evergreen Covenant|forest|6|for_ironwood,ast_seasons|prod_wood=.06;prod=.02|Forests that grow as fast as the city.
met_bloomery|Bloomery Iron|metal|0||prod_stone=.03;atk=.01|Iron from bog ore and patience.
met_forge|Smithing Guild|metal|1|met_bloomery,for_axes|atk=.02;def=.01|Smiths with marks, standards and apprentices.
met_steel|Tempered Steel|metal|2|met_forge,for_charcoal|atk=.03;spear_def=.03|Quench, temper, and quench again.
met_blast|Blast Furnaces|metal|3|met_steel,civ_vaults|prod_stone=.05;atk=.02|Tall furnaces and water-driven bellows.
met_alloys|Alloys and Plate|metal|4|met_blast|def=.03;hp=.02|Plate that turns arrows.
met_guilds|*Master Guilds|metal|4|met_alloys,gov_charters|cap=specamp|Guild masters raise every specialized workshop to new standards.
met_emberglass|Emberglass Forging|metal|5|met_guilds,ast_metal|atk=.03;def=.03|Steel folded with ember-glass.
met_starsteel|*Starsteel|metal|6|met_emberglass,ast_orrery|atk=.04;hp=.03;metal=.05|Metal from the deep sky, worked on earth.
civ_timber|Timber Framing|civil|0||bspeed=.03|Pegged frames raised in a day.
civ_masons|*Guild of Masons|civil|1|civ_timber|cap=masons3;prod_stone=.02|A guild that trains builders as well as it builds.
civ_aqueduct|Aqueducts|civil|2|civ_masons|prod_food=.02;bspeed=.02|Clean water for a growing city.
civ_vaults|Stone Vaulting|civil|2|civ_masons|bspeed=.03;bcost=.01|Arches that carry towers.
civ_works|*Royal Works Office|civil|3|civ_vaults,gov_census|cap=works4|One office plans every scaffold in the realm.
civ_cranes|Treadwheel Cranes|civil|4|civ_works,met_blast|bspeed=.04|Stone lifted by walking men, faster than horses.
civ_monuments|Monumental Architecture|civil|5|civ_cranes|bcost=.02;prod=.01|Domes, colonnades and works meant to outlast you.
civ_eternal|*The Eternal City|civil|6|civ_monuments,gov_imperium|bspeed=.04;bcost=.02|Every street a plan, every plan a century.
mil_drill|Drill Manuals|mil|0||tspeed=.04|Every recruit learns the same steps.
mil_pro|*Professional Soldiery|mil|1|mil_drill|cap=tier2early;tspeed=.03|Paid soldiers who stay through the harvest.
mil_pikes|Pike and Shot Squares|mil|2|mil_pro,met_forge|spear_atk=.05;spear_def=.05|A hedge of iron that cavalry will not charge.
mil_officers|*Officer Corps|mil|2|mil_pro,med_scribes|cap=tier3early;atk=.02|Officers who can read, write and count.
mil_combined|Combined Arms|mil|3|mil_officers,mil_pikes,log_depots|atk=.02;def=.02|Every line covering another's weakness.
mil_staff|*General Staff|mil|4|mil_combined,log_relays|cap=tier4early;march=.03|Maps, couriers and plans before the first march.
mil_legions|*Standing Legions|mil|5|mil_staff|cap=tier5early;hp=.03|Armies that never disband.
mil_grand|The Grand Doctrine|mil|6|mil_legions,met_emberglass|atk=.03;def=.03;hp=.02|War as a science, taught in your colleges.
nav_keels|Keel and Rib|naval|1|for_sawpit,ast_stars|shipspeed=.04|Frames that hold their shape under strain.
nav_rigging|Rigging Lofts|naval|2|nav_keels|shipcargo=.08|Sails cut for the void's thin winds.
nav_dock|Dry Docks|naval|3|nav_rigging,civ_vaults|fleet=.04|Two hulls on the slips at once.
nav_hulls|Ironclad Hulls|naval|4|nav_dock,met_blast|fleet=.05;shipspeed=.03|Iron plate over oak ribs.
nav_lanes|Charted Lanes|naval|5|nav_hulls,exp_atlas|shipspeed=.05;shipcargo=.06|Safe lanes, marked and patrolled.
nav_armada|*The Armada|naval|6|nav_lanes|fleet=.08|A fleet that wins by sailing.
com_coin|Honest Coinage|comm|0||prod_gold=.04|Coin of a known weight, trusted at every stall.
com_ledger|Double-Entry Ledgers|comm|1|com_coin,med_scribes|prod_gold=.04|Every debt in two columns.
com_fairs|Market Fairs|comm|1|com_coin,log_roads|mfee=.1;trade=.05|Seasonal fairs draw merchants from every crown.
com_guildhall|Merchant Guildhall|comm|2|com_ledger|prod_gold=.05;trade=.05|Merchants who set their own standards.
com_credit|Letters of Credit|comm|3|com_guildhall,gov_census|prod_gold=.05;gift=.05|Gold that travels without wagons.
com_exchange|*The Royal Exchange|comm|4|com_credit,log_canals|mfee=.1;trade=.08|Your seal on every regional contract.
com_bank|Crown Bank|comm|5|com_exchange|prod_gold=.07|The crown lends, and the crown collects.
com_sovereign|*Sovereign Standard|comm|6|com_bank,gov_courts|prod_gold=.06;prod=.02|The Reach trades in your coin.
gov_law|Codified Law|gov|0||rp=6|Written laws, read aloud in every square. Grants 6 Realm Points.
gov_census|The Great Census|gov|1|gov_law,med_scribes|bcost=.01;tspeed=.02|Count the people and you know the realm.
gov_charters|*Guild Charters|gov|2|gov_census,com_ledger|cap=retool;gift=.05|Guilds licensed by the crown retool at its word.
gov_estates|Charter of Estates|gov|3|gov_charters|rp=10;prod=.01|Nobles, clergy and commons with written rights. Grants 10 Realm Points.
gov_bureau|The Bureaucracy|gov|4|gov_estates|bspeed=.03;rspeed=.03|Clerks, seals and forms. Slow, but it never forgets.
gov_courts|High Courts|gov|5|gov_bureau|rp=15;gift=.08|Justice the neighbours envy. Grants 15 Realm Points.
gov_imperium|*Imperium|gov|6|gov_courts|prod=.02;def=.02|A crown over crowns.
exp_maps|Road Maps|explore|0||gather=.05|Roads drawn as they are, not as legends tell them.
exp_scouts|Scout Companies|explore|1|exp_maps|march=.03;intel=5|Light riders who report back.
exp_compass|Lodestone Compass|explore|2|exp_scouts|gather=.04;load=.05|North, even under cloud.
exp_survey|Royal Survey|explore|3|exp_compass,civ_masons|intel=5;gather=.04|Every hill measured and every ford mapped.
exp_expeditions|Expedition Charters|explore|4|exp_survey,nav_rigging|load=.06;metal=.04|Crown money for far journeys.
exp_atlas|*The Grand Atlas|explore|5|exp_expeditions|march=.04;intel=5|The whole Reach on one table.
exp_worldsend|Beyond World's End|explore|6|exp_atlas,ast_starborne|gather=.06;load=.06|Maps that run off the edge of the world.
med_herbals|Herbal Lore|med|0||hp=.01|Willow bark, yarrow and clean linen.
med_scribes|Scriptoria|med|1|med_herbals|rspeed=.05|Every book copied twice.
med_collegium|*Collegium of Scholars|med|2|med_scribes|cap=scholar2|A college of scholars: two research projects at once.
med_surgery|Field Surgery|med|3|med_collegium,met_steel|hp=.03|Clean blades and steady hands behind the line.
med_univ|*University Charter|med|4|med_surgery,gov_bureau|cap=scholar3;rspeed=.04|A university with its own laws: three projects at once.
med_anatomy|Anatomy|med|5|med_univ|hp=.03;tspeed=.03|Knowing the body, healing it faster.
med_sanctum|The Sanctum of Learning|med|6|med_anatomy|rspeed=.06;hp=.02|Questions the old masters never asked.
log_roads|Paved Roads|logi|0||march=.03|Stone roads for wheels and boots.
log_wagons|Freight Wagons|logi|1|log_roads,for_axes|load=.06|Four wheels and a sprung bed.
log_depots|Supply Depots|logi|2|log_wagons|tspeed=.02;march=.02|Bread and arrows waiting where the army will be.
log_relays|Courier Relays|logi|3|log_depots,exp_scouts|march=.04|Fresh horses every ten leagues.
log_canals|Canals and Locks|logi|4|log_relays,civ_works|load=.06;prod_stone=.02|Barges carry what wagons cannot.
log_supply|Supply Trains|logi|5|log_canals|march=.03;hp=.02|An army that eats is an army that fights.
log_grand|*The Grand Trunk|logi|6|log_supply|march=.04;load=.06|One road from coast to mountains.
ast_stars|Star Charts|astral|1||rspeed=.02|The sky, written down.
ast_lens|Ground Starglass|astral|2|ast_stars,med_scribes|rspeed=.04|Lenses that bring the moons close.
ast_orrery|The Orrery|astral|3|ast_lens|rspeed=.03;shipspeed=.03|A brass sky that turns by clockwork.
ast_metal|Astral Metallurgy|astral|4|ast_orrery,met_alloys|metal=.08|Starmetal, refined.
ast_seasons|Celestial Seasons|astral|5|ast_metal|prod=.02|Planting and felling by the stars.
ast_starborne|*Starborne|astral|6|ast_seasons|rspeed=.05;fleet=.04|Your scholars think in light-years.
`;
// the nine original studies, now five-rank Masteries whose ranks open Age by Age
const MASTERY = { plows: ['agri', 1, 'agri_rotation'], saws: ['forest', 1, 'for_axes'], masonry: ['civil', 1, 'civ_timber'], ledgers: ['comm', 1, 'com_coin'], banners: ['logi', 1, 'log_roads'], drill: ['mil', 1, 'mil_drill'], carto: ['explore', 1, 'exp_maps'], steel: ['metal', 2, 'met_forge'], aegis: ['mil', 2, 'mil_pikes'] };

const TECHS = (() => {
  const out = [];
  for (const line of TECH_TABLE.trim().split('\n')) {
    const [id, nm, d, age, req, eff, desc] = line.split('|'), key = nm.startsWith('*'), e = { mods: {}, cap: null, rp: 0 };
    for (const kv of eff.split(';').filter(Boolean)) { const [k, v] = kv.split('='); if (k === 'cap') e.cap = v; else if (k === 'rp') e.rp = +v; else e.mods[k] = +v; }
    out.push({ id, name: key ? nm.slice(1) : nm, key, d, age: +age, req: req ? req.split(',') : [], ...e, desc, kind: 'tech' });
  }
  for (const [id, [d, age, req]] of Object.entries(MASTERY)) out.push({ id, name: TECH[id].name, d, age, req: [req], mods: {}, desc: TECH[id].desc + ' A Mastery: five ranks, each opening one Age later.', kind: 'mastery', max: TECH[id].max });
  return out;
})();
const TECH_BY = Object.fromEntries(TECHS.map(t => [t.id, t]));
const masteryAge = (t, r) => Math.min(6, t.age + r);   // rank r (0-based) needs this Age

/* ---------- state ---------- */
function ensureAtlas() {
  if (!G.atlas) G.atlas = { done: {}, q: [], hist: [], policy: 'off', v: 1 };
  const A = G.atlas; A.done ||= {}; A.q ||= []; A.hist ||= []; A.policy ||= 'off'; A.v ||= 1;
  return A;
}
const atlasDone = id => { const t = TECH_BY[id]; return t.kind === 'mastery' ? tech(id) >= t.max : !!(G.atlas && G.atlas.done[id]); };
const atlasRank = id => TECH_BY[id].kind === 'mastery' ? tech(id) : atlasDone(id) ? 1 : 0;
function atlasHas(cap) { if (typeof G === 'undefined' || !G || !G.atlas) return false; for (const id in G.atlas.done) if (TECH_BY[id] && TECH_BY[id].cap === cap) return true; return false; }
function atlasTierEarly(t) { return atlasHas('tier' + t + 'early') ? 3 : 0; }
let _am = null, _amV = -1;
function atlasMods() {
  if (!G || !G.atlas) return {}; if (_am && _amV === G.atlas.v) return _am;
  const m = {}; for (const id in G.atlas.done) { const t = TECH_BY[id]; if (t) for (const k in t.mods) m[k] = (m[k] || 0) + t.mods[k]; }
  _am = m; _amV = G.atlas.v; return m;
}
{ const _rmA = realmMod; realmMod = function (key) { return _rmA(key) + (atlasMods()[key] || 0); }; }

/* ---------- time and cost: data-driven from the Ages ---------- */
const AGE_LEN = AGES.map((a, i) => i === 0 ? .25 : a.day - AGES[i - 1].day);   // days
const AGE_SLOTS = [1, 1, 2, 2, 3, 3, 3];                                        // scholars a steady player has by then
const AGE_MID = AGES.map(a => (a.from + a.to) / 2);
const AGE_N = AGES.map((_, a) => TECHS.reduce((n, t) => n + (t.kind === 'mastery' ? Array.from({ length: t.max }, (_, r) => masteryAge(t, r)).filter(x => x === a).length : t.age === a ? 1 : 0), 0));
const scholarSpeed = (ac = G.b.academy) => (1 + .03 * ac) * (1 + realmMod('rspeed'));
const nominalSpeed = a => (1 + .03 * AGE_MID[a]) * 1.15;
const R_PACE = { K: .9, U: .2 };
// days of research for one project of Age a, before the player's speed
const techDays = a => AGE_LEN[a] / Math.max(1, AGE_N[a]) * R_PACE.K * AGE_SLOTS[a] * nominalSpeed(a);
const projAge = (t, rank = atlasRank(t.id)) => t.kind === 'mastery' ? masteryAge(t, rank) : t.age;
function atlasTime(id, rank) { const t = TECH_BY[id], a = projAge(t, rank); return techDays(a) * REAL_DAY / scholarSpeed() * (t.key ? 1.25 : 1); }
function atlasCost(id, rank) {
  const t = TECH_BY[id], a = projAge(t, rank), T = techDays(a) * REAL_DAY / nominalSpeed(a), L = AGE_MID[a], mat = DISC[t.d].mat, o = {};
  const share = { gold: .5, food: .3 }; share[mat] = (share[mat] || 0) + .2;
  for (const r in share) o[r] = Math.round(nomProd(r, L) * T * R_PACE.U * share[r] * (t.key ? 1.25 : 1) / 10) * 10;
  return o;
}

/* ---------- availability ---------- */
const RQ = ['research', 'research2', 'research3'];
const scholarSlots = () => 1 + (atlasHas('scholar2') ? 1 : 0) + (atlasHas('scholar3') ? 1 : 0);
const researching = id => RQ.some(k => G.q[k] && G.q[k].id === id);
const freeScholar = () => RQ.slice(0, scholarSlots()).find(k => !G.q[k]);
const cityAge = () => ageIdx(G.b.keep);
function atlasBlock(id) {
  const t = TECH_BY[id]; if (!t) return 'Unknown technology.';
  if (G.b.academy < 1) return 'Build the Starglass Academy first.';
  if (atlasDone(id)) return t.kind === 'mastery' ? 'Fully mastered.' : 'Already discovered.';
  if (researching(id)) return 'Already being researched.';
  const a = projAge(t); if (a > cityAge()) return `Needs ${AGES[a].name} (City Level ${AGES[a].from}).`;
  for (const r of t.req) if (!atlasDone(r) && !(TECH_BY[r].kind === 'mastery' && tech(r) > 0)) return `Needs ${TECH_BY[r].name} first.`;
  return null;
}
function atlasStart(id, quiet) {
  const err = atlasBlock(id); if (err) return err;
  const slot = freeScholar(); if (!slot) return scholarSlots() < 3 ? 'All scholars are busy. Research more scholars in Medicine and Scholarship.' : 'All scholars are busy.';
  const c = atlasCost(id); if (!afford(c)) return 'Not enough resources.';
  pay(c); const d = G.dev.instant ? 0 : atlasTime(id);
  G.q[slot] = { id, start: G.t, end: G.t + d, atlas: 1, rank: atlasRank(id) };
  if (!quiet) notify(`Scholars begin ${TECH_BY[id].name}`, 'good');
  return null;
}
function atlasComplete(q) {
  const t = TECH_BY[q.id], A = ensureAtlas();
  if (t.kind === 'mastery') G.tech[t.id] = tech(t.id) + 1; else A.done[t.id] = G.t;
  if (t.rp) { G.prog.rpBonus = (G.prog.rpBonus || 0) + t.rp; }
  A.v++; _am = null; if (typeof _rm !== 'undefined') _rm = null;
  A.hist.unshift({ t: G.t, id: t.id, rank: t.kind === 'mastery' ? tech(t.id) : 0 }); if (A.hist.length > 200) A.hist.length = 200;
  notify(`Discovery: ${t.name}${t.kind === 'mastery' ? ' rank ' + tech(t.id) : ''}${t.cap ? '. ' + CAPS[t.cap] : ''}`, 'good');
  if (t.key && typeof annal === 'function') annal(`The scholars of Aurelholt complete ${t.name}.`, DISC[t.d].col);
  emit('research', { id: t.id }); if (t.id === 'carto') revealHome();
}
// the original queue handler knows only the old studies; atlas projects are finished here first
{ const _pq = processQueues; processQueues = function () { for (const k of RQ) { const q = G.q[k]; if (q && q.atlas && G.t >= q.end) { G.q[k] = null; atlasComplete(q); } } _pq(); }; }
// the old Study buttons now route through the atlas
startResearch = function (id) { return atlasStart(id); };

/* ---------- planning: queue with prerequisites, policies ---------- */
function atlasPath(id, have = new Set()) {
  // every unfinished prerequisite first (depth-first, deduplicated), then the target
  const out = [], seen = new Set(have);
  const visit = x => { if (seen.has(x)) return; seen.add(x); const t = TECH_BY[x]; for (const r of t.req) if (!atlasDone(r) && !(TECH_BY[r].kind === 'mastery' && tech(r) > 0)) visit(r); if (!atlasDone(x)) out.push(x); };
  visit(id); return out;
}
function atlasQueue(id) {
  const A = ensureAtlas(), path = atlasPath(id, new Set(A.q)).filter(x => !A.q.includes(x) && !researching(x));
  A.q.push(...path); return path;
}
const R_POLICY = { off: { name: 'Only my queue', desc: 'Scholars rest when the queue is empty.' }, balanced: { name: 'Balanced', desc: 'The cheapest open project in any discipline.' }, economy: { name: 'Economy', desc: 'Agriculture, Forestry, Commerce, Industry.', d: ['agri', 'forest', 'comm', 'metal'] }, military: { name: 'Military', desc: 'Military Science, Logistics, Medicine, Industry.', d: ['mil', 'logi', 'med', 'metal'] }, growth: { name: 'Growth', desc: 'Civil Engineering, Governance, Scholarship.', d: ['civil', 'gov', 'med'] }, horizons: { name: 'Horizons', desc: 'Exploration, Shipwrighting, Astral Studies.', d: ['explore', 'naval', 'astral'] } };
function atlasNext() {
  const A = ensureAtlas();
  for (const id of A.q) if (!atlasBlock(id) && afford(atlasCost(id))) return id;
  if (A.policy === 'off') return null;
  const P = R_POLICY[A.policy], open = TECHS.filter(t => !atlasBlock(t.id) && (!P.d || P.d.includes(t.d)));
  open.sort((a, b) => (b.key - a.key) || (projAge(a) - projAge(b)) || (costValue(atlasCost(a.id)) - costValue(atlasCost(b.id))));
  for (const t of open) if (afford(atlasCost(t.id))) return t.id;
  return null;
}
let _atk = 0;
function atlasTick(dt) {
  if (!G.atlas) return; _atk += dt; if (_atk < 2) return; _atk = 0;
  const A = G.atlas; A.q = A.q.filter(id => !atlasDone(id));
  for (let i = 0; i < 3 && freeScholar(); i++) { const id = atlasNext(); if (!id) break; if (atlasStart(id, true)) break; A.q = A.q.filter(x => x !== id || TECH_BY[x].kind === 'mastery' && tech(x) + 1 < TECH_BY[x].max); }
}
{ const _st = step; step = function (dt) { _st(dt); atlasTick(dt); }; }
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); ensureAtlas(); }; }
// away: scholars who finished pick up the queue, backdated (same approach as the builders)
{ const _off = offlineCatchUp; offlineCatchUp = function () {
  const last = G.prog && G.prog.lastReal, away = last ? Math.min(12 * 3600, (Date.now() - last) / 1000) : 0;
  const freeAt = RQ.slice(0, scholarSlots()).map(k => G.q[k] ? Math.max(0, G.q[k].end - G.t) : 0);
  const o = _off(); if (!o || away < 120 || !G.atlas || (!G.atlas.q.length && G.atlas.policy === 'off')) return o;
  const quiet = window.notify; window.notify = () => { }; const done = [];
  try {
    for (let g = 0; g < 60; g++) {
      let i = -1, best = Infinity; freeAt.forEach((f, j) => { if (f < best && f < away && !G.q[RQ[j]]) { best = f; i = j; } }); if (i < 0) break;
      const id = atlasNext(); if (!id || atlasStart(id, true)) break;
      const qk = RQ.find(k => G.q[k] && G.q[k].id === id && G.q[k].start === G.t), q = G.q[qk], dur = q.end - q.start, ago = away - freeAt[i];
      q.start = G.t - ago; q.end = q.start + dur; if (qk !== RQ[i]) { G.q[RQ[i]] = q; G.q[qk] = null; }
      if (q.end <= G.t) { processQueues(); freeAt[i] += dur; done.push(TECH_BY[id].name); } else freeAt[i] = Infinity;
      G.atlas.q = G.atlas.q.filter(x => !atlasDone(x));
    }
  } finally { window.notify = quiet; }
  if (done.length) o.ups = [...(o.ups || []), ...done.map(n => 'Discovered ' + n)];
  return o;
}; }

/* ---------- forecasting and validation ---------- */
function atlasForecast(ids = ensureAtlas().q) {
  const slots = RQ.slice(0, scholarSlots()).map(k => G.q[k] ? G.q[k].end - G.t : 0), out = [];
  for (const id of ids) { slots.sort((a, b) => a - b); const t = TECH_BY[id], a = projAge(t), gate = a > cityAge() ? Infinity : 0, d = atlasTime(id); const s = Math.max(slots[0], gate); slots[0] = s + d; out.push({ id, start: s, end: s + d, ageLocked: gate > 0 }); }
  return out;
}
function atlasValidate() {
  const errs = [];
  for (const t of TECHS) {
    if (!DISC[t.d]) errs.push(t.id + ': discipline'); if (!(t.age >= 0 && t.age < AGES.length)) errs.push(t.id + ': age');
    for (const r of t.req) { const p = TECH_BY[r]; if (!p) errs.push(`${t.id}: missing prerequisite ${r}`); else if (p.age > t.age) errs.push(`${t.id}: needs ${r} from a later Age`); }
    if (t.cap && !CAPS[t.cap]) errs.push(t.id + ': unknown capability');
    if (t.kind === 'tech' && !Object.keys(t.mods).length && !t.cap && !t.rp) errs.push(t.id + ': does nothing');
  }
  // no cycles
  const state = {}; const dfs = id => { if (state[id] === 1) { errs.push('cycle at ' + id); return; } if (state[id] === 2) return; state[id] = 1; for (const r of TECH_BY[id].req) if (TECH_BY[r]) dfs(r); state[id] = 2; };
  for (const t of TECHS) dfs(t.id);
  return errs;
}
