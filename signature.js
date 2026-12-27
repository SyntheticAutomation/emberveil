/* Emberveil: signature abilities. Every commander has one move that is theirs alone, open from 1★
   and stronger with every star (and with Ability power from talents). It leads their ability list,
   always comes to battle (a second commander brings it too, at their usual 60%), and pairs two
   effects: a main one and a follow-up (ab.extra). It belongs to no talent road ('sig'), so road
   points and Evolutions never change it. Commanders made in the Studio get one built from their
   first road. */
const SIG_T = { open: { at: 0 }, r: n => ({ at: n }), every: (n, f) => ({ every: n, from: f }), low: x => ({ below: x }), kill: x => ({ enemyBelow: x }), hit: x => ({ hit: x }) };
const SIGX = (fx, p, dur) => ({ fx, p, dur });
// id: [name, fx, p, dur, trigger, follow-up, what they do]
const SIGNATURES = (T => ({
  eadric: ['Hearthward', 'guard', .28, 3, T.open, SIGX('mend', .06), 'plants his shield before the hearth'],
  wynn: ['Reedmarsh Volley', 'burst', .55, 0, T.r(1), SIGX('weaken', .12, 2), 'looses from the reeds, unseen'],
  batu: ['Dust Devil', 'burst', .6, 0, T.open, SIGX('guard', .12, 1), 'vanishes into his own dust and strikes'],
  ayla: ['Ironstring Draw', 'burst', .45, 0, T.every(3, 1), SIGX('rally', .06, 1), 'draws the iron bow to the ear'],
  rhian: ['Hedge Snare', 'weaken', .2, 2, T.r(1), SIGX('mend', .06), 'springs the hedge snares'],
  cian: ['Oakroot Stand', 'guard', .3, 2, T.low(.6), SIGX('rally', .08, 2), 'stands like an oak in the storm'],
  darius: ['Bar the Gate', 'guard', .32, 2, T.hit(.08), SIGX('weaken', .1, 1), 'bars the gate behind the line'],
  eleni: ['Lamplight Volley', 'burst', .5, 0, T.r(2), SIGX('weaken', .12, 2), 'lights the lamps and looses by their glow'],
  thrainn: ['Stonebreaker Blow', 'burst', .7, 0, T.r(2), SIGX('weaken', .1, 1), 'brings down the great hammer'],
  ailsa: ['Glen Ambush', 'burst', .65, 0, T.open, SIGX('guard', .1, 1), 'springs the glen ambush'],
  haru: ['Harbour Run', 'rally', .16, 2, T.open, SIGX('guard', .1, 2), 'runs the harbour lanes at full tilt'],
  cassia: ['Road Discipline', 'rally', .15, 3, T.open, SIGX('guard', .08, 2), 'calls the cadence of the road'],
  godric: ['Reeve\'s Barrage', 'burst', .55, 0, T.every(3, 2), SIGX('weaken', .1, 1), 'orders the engines to loose together'],
  hild: ['Hearthfire Charge', 'burst', .7, 0, T.open, SIGX('rally', .1, 2), 'rides out with the hearthfire banner'],
  altan: ['Yurt Guard', 'guard', .3, 2, T.low(.55), SIGX('burst', .35), 'circles the riders and turns on them'],
  borte: ['Red Horizon', 'weaken', .22, 3, T.open, SIGX('burst', .3), 'fills the horizon with red-fletched arrows'],
  caerwyn: ['Spring Rain', 'mend', .15, 0, T.low(.5), SIGX('guard', .12, 2), 'calls the spring rain over the wounded'],
  aoife: ['Harvest Home', 'mend', .12, 0, T.low(.6), SIGX('rally', .1, 2), 'feeds the line from the harvest carts'],
  bryn: ['Hillrunner\'s Flank', 'burst', .6, 0, T.r(2), SIGX('weaken', .14, 2), 'comes down the hill on their flank'],
  roxana: ['Silk Road Lance', 'burst', .65, 0, T.r(1), SIGX('rally', .1, 2), 'lowers the silk-pennoned lances'],
  nikephoros: ['Sea Fire', 'burst', .8, 0, T.r(2), SIGX('weaken', .15, 2), 'unleashes the liquid fire'],
  hallveig: ['Forge Mother\'s Blessing', 'rally', .16, 3, T.open, SIGX('guard', .1, 2), 'blesses every blade she forged'],
  duncan: ['Pike Hedge', 'guard', .3, 2, T.r(1), SIGX('weaken', .12, 2), 'sets the pikes against the charge'],
  ragna: ['Ice Ride', 'burst', .6, 0, T.kill(.5), SIGX('weaken', .15, 2), 'rides across the frozen field'],
  zawadi: ['Lighthouse Beam', 'weaken', .2, 2, T.open, SIGX('burst', .35), 'turns the great lamp on the enemy'],
  adebayo: ['Caravan Circle', 'guard', .3, 2, T.low(.5), SIGX('mend', .1), 'draws the caravan into a circle'],
  ysolde: ['Ember Vigil', 'guard', .3, 3, T.open, SIGX('rally', .1, 3), 'keeps the ember vigil'],
  corvin: ['Ride the Storm', 'burst', .8, 0, T.r(1), SIGX('rally', .12, 2), 'rides in on the thunderhead'],
  maren: ['Greenwood Arrows', 'burst', .55, 0, T.every(2, 1), SIGX('weaken', .08, 1), 'looses from the green shade'],
  oskar: ['Mason\'s Bastion', 'guard', .32, 3, T.open, SIGX('burst', .35), 'raises a field bastion overnight'],
  arslan: ['Lion\'s Roar', 'rally', .22, 3, T.open, SIGX('weaken', .14, 2), 'roars like the lion of the steppe'],
  saran: ['Moonlight Volley', 'burst', .7, 0, T.r(3), SIGX('weaken', .15, 2), 'looses by the light of the moon'],
  saoirse: ['Free Arrow', 'burst', .75, 0, T.kill(.6), SIGX('guard', .12, 2), 'lets fly the free arrow'],
  gwilym: ['Thornwall', 'guard', .34, 3, T.r(1), SIGX('weaken', .12, 2), 'grows the thornwall across the field'],
  theodora: ['The Quiet Blade', 'weaken', .28, 2, T.r(1), SIGX('burst', .45), 'is behind their captain before anyone sees'],
  kaveh: ['Ember Smithing', 'rally', .18, 3, T.r(1), SIGX('guard', .12, 2), 'reforges the blades mid-battle'],
  eirikur: ['Thunder Mason', 'burst', .75, 0, T.every(3, 1), SIGX('weaken', .1, 1), 'brings the walls down like thunder'],
  akari: ['Moon Castle Volley', 'burst', .6, 0, T.every(3, 2), SIGX('guard', .12, 1), 'looses from the castle walls'],
  arjun: ['Star Forge', 'rally', .2, 3, T.r(1), SIGX('burst', .4), 'lights the star forge'],
  tiberius: ['Legion Wedge', 'rally', .2, 3, T.open, SIGX('guard', .14, 2), 'forms the legion wedge'],
  sigrun: ['Valkyrie\'s Choice', 'burst', .9, 0, T.kill(.5), SIGX('mend', .1), 'chooses who falls and who rises'],
  khulan: ['Sky Rider\'s Descent', 'burst', .85, 0, T.open, SIGX('weaken', .16, 2), 'falls on them out of the open sky'],
  oktay: ['Grey Wolf Engines', 'burst', .65, 0, T.every(2, 2), SIGX('weaken', .1, 1), 'lets the grey wolf engines howl'],
  niamh: ['Thousand Oaks', 'guard', .3, 3, T.open, SIGX('burst', .5), 'wakes the thousand oaks'],
  emrys: ['Root and Branch', 'weaken', .26, 3, T.r(1), SIGX('burst', .45), 'binds their engines in root and branch'],
  anahita: ['Dew of Dawn', 'mend', .2, 0, T.low(.45), SIGX('guard', .18, 2), 'lets the dew of dawn fall on the wounded'],
  basil: ['The Purple Wall', 'guard', .38, 3, T.hit(.08), SIGX('rally', .1, 2), 'raises the purple wall'],
  grimur: ['Hold the Hold', 'guard', .36, 3, T.low(.6), SIGX('mend', .1), 'will not give one step of the hold'],
  isla: ['Mistcloak', 'guard', .3, 2, T.open, SIGX('burst', .55), 'hides the archers in the mist, then looses'],
  zuberi: ['Starstrong', 'rally', .24, 3, T.r(1), SIGX('burst', .4), 'shows them what starstrong means'],
  kenji: ['River of Stars', 'burst', .6, 0, T.every(3, 1), SIGX('guard', .12, 1), 'flows through them like a river of stars'],
  lumi: ['First Snow', 'weaken', .3, 3, T.open, SIGX('guard', .14, 2), 'brings the first snow down on the field'],
  leofric: ['The Undimmed Crown', 'rally', .25, 4, T.open, SIGX('guard', .16, 3), 'raises the undimmed crown'],
  temurek: ['Ten Thousand Riders', 'burst', 1, 0, T.r(1), SIGX('weaken', .2, 2), 'sends ten thousand riders'],
  branwen: ['White Bough', 'mend', .22, 0, T.low(.5), SIGX('burst', .7), 'raises the white bough: the fallen rise and loose'],
  kassandra: ['Foretold', 'weaken', .32, 3, T.open, SIGX('guard', .16, 2), 'already knew where they would strike'],
  asdis: ['Mountainheart', 'guard', .38, 3, T.hit(.08), SIGX('burst', .7), 'answers with the heart of the mountain'],
  inti: ['Sun of the Void', 'burst', 1.1, 0, T.r(2), SIGX('weaken', .16, 2), 'lets the sun of the void rise over the field'],
  meera: ['Voice of the Sky', 'rally', .24, 3, T.r(1), SIGX('weaken', .18, 2), 'speaks, and the sky answers'],
  octavia: ['Empire Reborn', 'rally', .26, 4, T.open, SIGX('mend', .12), 'raises the eagle of the empire reborn'],
  yisunsin: ['Turtle Ship', 'guard', .36, 3, T.open, SIGX('burst', .6), 'brings up the iron-roofed turtle ships'],
  subutai: ['Feigned Retreat', 'guard', .3, 1, T.r(1), SIGX('burst', .8), 'feigns a retreat, then turns on the pursuers'],
  belisarius: ['Few Against Many', 'guard', .34, 3, T.low(.6), SIGX('rally', .16, 2), 'shows how few can hold against many'],
  sundiata: ['Lion of Mali', 'rally', .2, 3, T.open, SIGX('mend', .1), 'lets the lion of Mali roar'],
  yuefei: ['Repay the Nation', 'rally', .2, 3, T.r(1), SIGX('guard', .14, 2), 'reminds them whom they serve'],
  tomoe: ['Rider of the Genpei', 'burst', .8, 0, T.open, SIGX('rally', .12, 2), 'rides into the thick of it, bow in hand'],
  scipio: ['Lanes of Zama', 'weaken', .3, 2, T.r(1), SIGX('burst', .55), 'opens lanes in the line; their charge runs through'],
  henryv: ['Longbows at Agincourt', 'burst', .7, 0, T.every(3, 1), SIGX('weaken', .14, 1), 'plants the stakes and the longbows sing'],
  joan: ['The Maid\'s Banner', 'rally', .22, 3, T.low(.6), SIGX('mend', .1), 'raises her banner where the fighting is thickest'],
  amdaseyon: ['Pillar of Zion', 'guard', .34, 3, T.open, SIGX('rally', .12, 2), 'stands like a pillar'],
  moctezuma: ['Arrows at the Sky', 'burst', .7, 0, T.r(2), SIGX('rally', .12, 2), 'shoots arrows at the sky'],
  mehmed: ['The Great Bombard', 'burst', .95, 0, T.r(2), SIGX('weaken', .14, 2), 'fires the great bombard'],
  hardrada: ['Shield Wall Breaker', 'burst', .75, 0, T.hit(.1), SIGX('rally', .12, 2), 'breaks through their shield wall'],
  cyrus: ['Four Corners', 'weaken', .24, 3, T.open, SIGX('rally', .14, 2), 'calls the four corners of the world to war'],
  pachacuti: ['Remake the World', 'mend', .16, 0, T.low(.5), SIGX('rally', .14, 3), 'remakes the battle from the ground up'],
}))(SIG_T);
function signatureOf(d) {
  if (!d) return null;
  const s = SIGNATURES[d.id];
  if (s) { const [name, fx, p, dur, trig, extra, say] = s; return { name, fx, p, dur: dur || undefined, trig: { ...trig }, extra: extra && { ...extra }, say, road: 'sig', sig: true }; }
  // a Studio creation: their first road's opening move, with a follow-up
  const list = (ABIL[d.trees && d.trees[0]] || ABIL.warlord).filter(a => a.fx !== 'passive'), b = list[d.name.length % list.length];
  return { ...b, name: d.title || b.name, trig: { ...b.trig }, p: b.p * 1.1, extra: b.fx === 'rally' ? SIGX('guard', .1, 2) : SIGX('rally', .1, 2), road: 'sig', sig: true };
}
{ const _af = abilitiesFor; abilitiesFor = function (id, tal) { const list = _af(id, tal), s0 = signatureOf(cmdDef(id)), s = s0 && typeof sigKit === 'function' && sigKit(id) && s0.fx !== 'harvest' ? null : s0; return s ? [s, ...list] : list; }; }
