/* =====================================================================
   EMBERVEIL — gatherers' signatures and the bonus haul
   A gatherer (a commander with the Harvest Road among their roads, or whose duty is
   Forager or Quartermaster) has a gathering signature instead of a battle move:
   it works on every gathering march they lead (half as second commander), and
   grows with stars and Ability power like any signature.
   Effects: Gathering speed, Carry load, and Bonus haul (a chance that a trip
   brings home half as much again, without emptying the deposit any faster).
   ===================================================================== */
const HARVEST_BASE = { gather: .14, load: .16, haul: .10 };
const HAUL_CAP = .75;
// id: [name, what they do, main effect, follow-up effect]
const GATHER_SIG = {
  rhian: ['Hedgerow Gleaning', 'gleans every hedgerow on the way', 'gather', 'haul'],
  caerwyn: ['Spring Rain', 'calls the spring rain over the deposit', 'gather', 'load'],
  aoife: ['Harvest Home', 'brings the harvest home before the frost', 'load', 'gather'],
  adebayo: ['Caravan Circle', 'runs the caravan like a ledger', 'load', 'haul'],
  aldwyn: ['Ferry Run', 'ferries every bale across without losing one', 'load', 'gather'],
  hrefna: ['Net and Gaff', 'hauls in the nets, full every time', 'haul', 'gather'],
  aelfgifu: ['Wellspring', 'finds the spring beneath the seam', 'gather', 'haul'],
  ealdred: ['The Chronicle', 'knows from the old records where the rich seams lie', 'haul', 'gather'],
  orkhan: ['Caravan Ring', 'packs the caravan ring tight', 'load', 'gather'],
  tuyaa: ['Felt Bales', 'rolls the load into felt bales', 'load', 'haul'],
  kutlu: ['Sweet Water', 'waters the beasts at every well', 'gather', 'load'],
  erdene: ['Horse Fair', 'trades for the strongest pack horses', 'load', 'gather'],
  altantsetseg: ['Golden Grass', 'finds golden grass where others see only steppe', 'gather', 'haul'],
  morwen: ['Hazel Divining', 'dowses for the richest seam with a hazel wand', 'haul', 'gather'],
  ffion: ['Honey Harvest', 'robs the wild hives on the way home', 'haul', 'load'],
  emrhys: ['Sacred Well', 'blesses the deposit at the sacred well', 'gather', 'haul'],
  farrokh: ['Ledger of Plenty', 'counts twice and carries the difference', 'load', 'haul'],
  shirin: ['Rosewater', 'distils rosewater from what others throw away', 'haul', 'gather'],
  roxane: ['Laden Camels', 'loads the camels to the hump', 'load', 'gather'],
  eirene: ['The Archives', 'reads the old surveys before setting out', 'haul', 'gather'],
  gunnar: ['Peat Fires', 'keeps the diggers working through the night by peat fire', 'gather', 'load'],
  ingrid: ['Broth for the Porters', 'keeps the porters on hot broth and on their feet', 'load', 'gather'],
  sigrid: ['Fjord Ferry', 'ships the load home by the fjord', 'load', 'haul'],
  vigdis: ['The Long Light', 'works the whole of the long summer light', 'gather', 'load'],
  stigandr: ['The Deep Veins', 'follows the vein down where nobody else can', 'haul', 'gather'],
  hoshi: ['Cargo Lift', 'lifts the cargo straight into the holds', 'load', 'gather'],
  killa: ['Terrace Harvest', 'works the deposit in terraces, top to bottom', 'gather', 'load'],
  priya: ['Sorted Loads', 'sorts every load so nothing rides home half-empty', 'load', 'haul'],
  neema: ['Supply Drop', 'leaves supplies along the road and picks up more', 'load', 'gather'],
  lakshmi: ['Jewel of Plenty', 'finds jewels in the spoil heaps', 'haul', 'load'],
  marcus: ['Paved Road', 'paves the road to the deposit', 'gather', 'load'],
  aino: ['Through the Ice', 'cuts through the ice to the seam below', 'gather', 'haul'],
  yemisi: ['Bitter Leaf Tea', 'brews the bitter-leaf tea that keeps the diggers going', 'gather', 'load'],
  dayo: ["Merchant's Train", 'joins every merchant train heading home', 'load', 'haul'],
  ayomide: ['Sweet Waters', 'opens the sweet waters over the fields', 'gather', 'haul'],
  tapio: ["Forest's Bounty", "opens the forest's larder", 'gather', 'haul'],
  sundiata: ['Lion of Mali', 'brings the gold home like the Lion of Mali', 'haul', 'load'],
  pachacuti: ['Remake the World', 'terraces the mountain to reach its riches', 'gather', 'load'],
  hild: ['Hearth Wagons', 'drives the hearth wagons home at a gallop', 'gather', 'load'],
  hallveig: ['Quarry Hammers', 'splits the seam with forge-made hammers', 'gather', 'haul'],
  maren: ['Greenwood Larder', 'knows every larder the greenwood keeps', 'gather', 'haul'],
  gwilym: ['Thornhedge Stores', 'stores the take behind the thornhedge', 'load', 'gather'],
  niamh: ['Thousand Orchards', 'shakes the fruit from a thousand orchards', 'gather', 'haul'],
  emrys: ['Root Cellars', 'digs root cellars along the way', 'load', 'haul'],
  branwen: ['White Bough Blossom', 'brings the white bough into blossom over the deposit', 'haul', 'gather'],
  octavia: ['Granaries of Empire', 'fills the granaries as an empire would', 'load', 'gather'],
  eormen: ['Hearth Stores', 'keeps the hearth stores full through winter', 'load', 'haul'],
  aethelric: ['Long Roads Home', 'knows every short way home on the long roads', 'gather', 'load'],
  sechen: ["Regent's Tithe", 'collects the tithe before anyone else', 'haul', 'load'],
  ulagchi: ['Ten Thousand Packs', 'loads ten thousand pack horses', 'load', 'gather'],
  blodwen: ['Foxglove Fields', 'gathers foxglove by the armful', 'gather', 'haul'],
  maelona: ['Green Mantle Harvest', 'spreads the green mantle over the fields', 'gather', 'haul'],
  cerys: ["Falcon's Survey", 'spots the richest deposit from the air', 'haul', 'gather'],
  oisin: ['Tales of Plenty', 'tells tales that keep the diggers singing', 'gather', 'load'],
  gwenhwyfar: ['Oak Crown Harvest', 'blesses the harvest under the oak crown', 'haul', 'load'],
  rhiannon: ['White Mare Loads', 'carries more than any horse should', 'load', 'haul'],
  theodosia: ['Silver Bargains', 'talks every load up to its true worth', 'haul', 'load'],
  sophia: ['Dome Storehouse', 'stacks the load like the stones of a great dome', 'load', 'gather'],
  simorgh: ['Feather of Plenty', 'lets a feather fall where the richest seam lies', 'haul', 'gather'],
  asvor: ["Ravens' Scouting", 'sends the ravens ahead to find the deposit', 'gather', 'haul'],
  fridgerd: ['Farshore Cargo', 'brings the cargo home from the far shore', 'load', 'haul'],
  nyokabi: ['Field Generators', 'powers the diggers through the night', 'gather', 'load'],
  anahi: ['Moonlit Gathering', 'gathers by moonlight while others sleep', 'gather', 'haul'],
  babajide: ['Star-Charted Seams', 'reads the stars to find the seam', 'haul', 'gather'],
  septimus: ['By the Ledger', 'keeps the ledger so nothing goes missing', 'load', 'gather'],
  helmi: ['River Barges', 'floats the load home on the river', 'load', 'haul'],
  vaino: ['Sung from the Ground', 'sings the riches up out of the ground', 'gather', 'haul'],
  kayode: ['Harvest Festival', 'turns the work into a festival', 'gather', 'load'],
  romulia: ['Founding Granary', 'builds the granary before the walls', 'load', 'gather'],
  amdaseyon: ['Highland Terraces', 'cuts terraces into the highlands', 'gather', 'load'],
  cyrus: ['Four Corners Trade', 'trades for goods from the four corners', 'haul', 'load'],
};
const isHarvester = d => !!d && ((d.trees || []).includes('steward') || ['forager', 'hauler'].includes(dutyOf(d)));
function harvestSig(d, name, say, k1, k2) {
  const r = 1 + .08 * (d.rarity || 0);
  return { name, fx: 'harvest', key: k1, p: HARVEST_BASE[k1] * r, extra: { fx: 'harvest', key: k2, p: HARVEST_BASE[k2] * .5 * r }, trig: { gather: 1 }, say, road: 'sig', sig: true };
}
{ const _so = signatureOf; signatureOf = function (d) {
  if (!d || !isHarvester(d)) return _so(d);
  const g = GATHER_SIG[d.id];
  if (g) return harvestSig(d, ...g);
  // a gatherer made in the Studio: a harvest built from their title
  const ks = ['gather', 'load', 'haul'], k1 = ks[d.name.length % 3];
  return harvestSig(d, d.title || 'Bountiful Hands', 'brings home more than the deposit should hold', k1, ks[(d.name.length + 1) % 3]);
}; }

// labels and text
FX_ICON.harvest = '⛏'; FX_NAME.harvest = 'Harvest';
KEY_NAME.haul = 'Bonus haul chance';
Object.assign(TKEY, { haul: 'Bonus haul: chance a gathering trip brings home half as much again' });
Object.assign(KEY_SHORT, { haul: 'Bonus haul chance' });
Object.assign(KEY_WHEN, { haul: 'gathering marches' });
TICON.haul = '✚';
{ const _at = abilityText; abilityText = function (ab, pw = 1) {
  if (ab.fx !== 'harvest') return _at(ab, pw);
  return `${KEY_NAME[ab.key]} +${Math.round(ab.p * pw * 100)}%`;
}; }
{ const _tt = trigText; trigText = function (t) { return t && t.gather ? 'On every gathering march they lead (half as second commander)' : _tt(t); }; }
// battle never sees a harvest; the keys reach gathering through cmdKeys
{ const _sa = sideAbilities; sideAbilities = function (cmd, cmd2) { return _sa(cmd, cmd2).filter(ab => ab.fx !== 'harvest'); }; }
{ const _ev = evolveAbility; evolveAbility = function (ab, node) { const a = _ev(ab, node); if (ab.fx === 'harvest' && !node.mod.pMul) a.p = ab.p * 1.25; return a; }; }
function harvestKeys(id, primary = true, tal) {
  const o = {}; for (const ab of abilitiesFor(id, tal)) if (ab.fx === 'harvest') {
    const pw = abilityPower(id, ab, primary, tal); o[ab.key] = (o[ab.key] || 0) + ab.p * pw;
    if (ab.extra) o[ab.extra.key] = (o[ab.extra.key] || 0) + ab.extra.p * pw;
  }
  return o;
}

// the bonus haul
const haulChance = m => Math.min(HAUL_CAP, (m.cmd ? cmdKeys(m.cmd).haul || 0 : 0) + (m.cmd2 ? cmdKeys(m.cmd2, false).haul || 0 : 0));
{ const _fg = finishGather; finishGather = function (m) {
  _fg(m);
  if (m.owner !== 'you') return;
  const ty = RES.find(r => (m.loot[r] || 0) > 0), ch = haulChance(m); if (!ty || !(ch > 0)) return;
  if (Math.random() < ch) { const b = Math.floor(m.loot[ty] * .5); m.loot[ty] += b; m.haul = b; if (!m.auto) notify(`Bonus haul: +${fmt(b)} ${RES_NAME[ty]}`, 'good'); }
}; }
// the pickers weigh the expected bonus haul too
{ const _ge = gatherEdge; gatherEdge = function (id) { const h = Math.min(HAUL_CAP, cmdKeys(id).haul || 0); return (1 + _ge(id)) * (1 + h * .5) - 1; }; }
