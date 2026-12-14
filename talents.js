/* =====================================================================
   EMBERVEIL — commander talent journeys (data + rules)
   A road per archetype. Every road has the same shape, so players learn it once:

     step 0  Attribute   (3 ranks)        step 6  Attribute  (5 ranks)
     step 1  Attribute   (3 ranks)        step 7  Keystone   (build-defining, with a drawback)
     step 2  Crossroads  (pick 1 of 2)    step 8  Crossroads (pick 1 of 2)
     step 3  Attribute   (3 ranks)        step 9  Summit
     step 4  Evolution   (pick 1 of 3: transforms this road's ability)
     step 5  Crossroads  (pick 1 of 2)    step 10 Mastery    (endless, diminishing, prestige titles)

   Talent effects are plain keys (see TKEY). Stats go through cmdKeys/applyKeys;
   battlefield mechanics are read by battle() in game.js.
   ===================================================================== */
const TCLASS = {
  attribute: { name: 'Attribute', shape: 'circle', desc: 'A steady improvement to a statistic.' },
  tactical: { name: 'Tactical', shape: 'diamond', desc: 'A conditional battlefield edge.' },
  crossroads: { name: 'Crossroads', shape: 'diamond', desc: 'Choose one of two roads. The other closes until you respec.' },
  evolution: { name: 'Evolution', shape: 'hex', desc: "Transforms this road's ability. Choose one of three." },
  keystone: { name: 'Keystone', shape: 'star', desc: 'A build-defining mechanic, with a real drawback.' },
  summit: { name: 'Summit', shape: 'peak', desc: 'The top of the road.' },
  mastery: { name: 'Mastery', shape: 'ring', desc: 'Endless, with diminishing returns. Earns prestige titles.' },
};
const TKEY = {   // effects beyond plain stats, read during battle
  opener: 'Opening strike: attack in the first 3 rounds', secondwind: 'Second wind: attack from round 7 of a long fight', laststand: 'Last stand: defense once below half strength',
  outnum: 'Defense while outnumbered', mixed: 'Attack for each extra troop line in the march', camp: 'Attack against marauder camps', loot: 'Spoils from victories',
  xp: 'Commander XP', mend: 'More of your fallen are wounded, not killed', ward: 'Defense when leading the defense of ' + CN() + '',
  skill: 'Ability power', cd: 'Repeating abilities recharge a round faster', early: 'Timed abilities fire a round sooner',
  plains: 'Attack and defense on open plains', hills: 'Attack and defense in the hills', highland: 'Attack and defense in the highlands',
  fort: 'Attack against walls, and defense behind them', flank: 'Attack when your host fields more troop lines than the enemy', vengeance: 'Attack for every 10% of the host lost (up to 4 times)',
  reinforce: 'Reinforcements: share of the fallen who return in round 5', solo: 'Attack and defense when leading alone', pair: 'Your partner commander contributes more (normally 60%)',
  morale: 'Morale holds: less morale lost to casualties',
  formation: 'Formation: less damage taken while the host holds its order (above 60% strength)', counter: 'Counterattack: after an enemy move, your next round strikes harder',
  ks_unbroken: 'Keystone: once per battle the host refuses to rout', ks_fortress: 'Keystone: the first 3 rounds hit you far less hard', ks_longwar: 'Keystone: no fatigue, and stronger every round',
  ks_hammer: 'Keystone: the first round strikes with double force', ks_siege: 'Keystone: built for sieges', ks_vengeful: 'Keystone: casualties feed the host\'s fury',
  ks_ghost: 'Keystone: hard to pin down while outnumbered', ks_supply: 'Keystone: supply lines that never break', ks_laststand: 'Keystone: deadliest at the brink', ks_tempo: 'Keystone: abilities come sooner and faster',
};
const TICON = { atk: '⚔', def: '⛨', hp: '♥', march: '»', gather: '⛏', load: '⚖', city: '♜', skill: '✧', fleet: '✦', spear_atk: '⚔', spear_def: '⛨', archer_atk: '➶', archer_def: '⛨', rider_atk: '♞', rider_def: '⛨', siege_atk: '✹', siege_def: '⛨',
  cd: '⟳', early: '⏱', opener: '⚡', secondwind: '↻', laststand: '⛉', outnum: '⚑', mixed: '❖', camp: '☠', loot: '◎', xp: '✎', mend: '✚', ward: '♖',
  plains: '≋', hills: '⛰', highland: '▲', fort: '♜', flank: '⇉', vengeance: '✠', reinforce: '⚐', solo: '◉', pair: '⚭', morale: '❤', formation: '▦', counter: '↺' };
// keystone drawbacks, applied in battle and shown in the inspector
const KEYSTONE_DRAWBACK = {
  ks_unbroken: { text: 'Attack −6% for the whole battle', atk: -.06 }, ks_fortress: { text: 'Attack −20% in the first 3 rounds', earlyAtk: -.2 },
  ks_longwar: { text: 'Attack −15% in the first 3 rounds', earlyAtk: -.15 }, ks_hammer: { text: 'Defense −10% for the whole battle', def: -.1 },
  ks_siege: { text: 'Attack −15% against camps and in the open field', field: -.15 }, ks_vengeful: { text: 'Defense −8% for the whole battle', def: -.08 },
  ks_ghost: { text: 'Attack −10% while you outnumber the enemy', bigAtk: -.1 }, ks_supply: { text: 'Attack −10% for the whole battle', atk: -.1 },
  ks_laststand: { text: 'Attack −8% while the host is above half strength', healthyAtk: -.08 }, ks_tempo: { text: 'Defense −8% for the whole battle', def: -.08 },
};
const KEYSTONE_TEXT = {
  ks_unbroken: 'When the host would rout or break, it rallies once: morale back to 50 and 30% less damage taken for 2 rounds.',
  ks_fortress: 'For the first 3 rounds, damage taken −35%. Built to absorb the opening blows.',
  ks_longwar: 'Ignores fatigue. From round 4, attack +2.5% every round (up to +30%).',
  ks_hammer: 'Round 1: +100% damage. A single crushing blow.',
  ks_siege: 'Against cities: +30% attack and +20% damage from siege engines.',
  ks_vengeful: 'Attack +5% for every 10% of the host lost (up to +40%).',
  ks_ghost: 'While outnumbered, damage taken −25% and morale losses halved.',
  ks_supply: 'Ignores fatigue, and 2% of the fallen rejoin every round.',
  ks_laststand: 'Below 25% of the host: attack +60% and damage taken −30%.',
  ks_tempo: 'Timed abilities fire a round sooner, and repeating abilities recharge a round faster.',
};
const tW = (name, key, val, max, flavor) => ({ cls: 'attribute', name, fx: { [key]: val }, max, flavor });
const tT = (name, key, val, max, flavor) => ({ cls: 'tactical', name, fx: { [key]: val }, max, flavor });
const tX = (name, fx, flavor) => ({ cls: 'crossroads', name, fx, max: 1, flavor });
const tK = (name, ks, flavor) => ({ cls: 'keystone', name, fx: { [ks]: 1 }, max: 1, flavor, ks });
const tS = (name, fx, flavor) => ({ cls: 'summit', name, fx: { ...fx, skill: (fx.skill || 0) + .1 }, max: 1, flavor });
const tE = (name, mod, flavor) => ({ name, mod, flavor });
// act environments (used by the journey canvas): sky, ground, particles
const ENV = {
  meadow: { sky: ['#bfd7e6', '#e9e1c8'], ground: '#4f7a3a', fx: 'mist', tint: 'rgba(255,240,210,.25)' },
  pass: { sky: ['#7f93ad', '#d6dde6'], ground: '#6c7480', fx: 'snow', tint: 'rgba(220,235,255,.2)' },
  gate: { sky: ['#2a1a18', '#a0472a'], ground: '#3b2a22', fx: 'embers', tint: 'rgba(255,140,60,.18)' },
  summit: { sky: ['#0d1026', '#3b3567'], ground: '#2b2b45', fx: 'stars', tint: 'rgba(200,190,255,.18)' },
  forest: { sky: ['#5f7f63', '#c9d8b4'], ground: '#2f5130', fx: 'leaves', tint: 'rgba(210,255,200,.18)' },
  ridge: { sky: ['#8aa0b6', '#e9d9bd'], ground: '#6b5a44', fx: 'wind', tint: 'rgba(255,230,190,.2)' },
  steppe: { sky: ['#d9b56f', '#f3e3b2'], ground: '#a68a4a', fx: 'dust', tint: 'rgba(255,220,150,.2)' },
  storm: { sky: ['#30384a', '#717b8e'], ground: '#3e4a3e', fx: 'rain', tint: 'rgba(180,200,230,.18)' },
  forge: { sky: ['#1d1412', '#6e3420'], ground: '#2c201b', fx: 'embers', tint: 'rgba(255,120,50,.2)' },
  camp: { sky: ['#6e5b4a', '#d7b48a'], ground: '#5a4632', fx: 'smoke', tint: 'rgba(255,210,160,.18)' },
  throne: { sky: ['#231512', '#7a3a1d'], ground: '#3a2418', fx: 'embers', tint: 'rgba(255,170,80,.2)' },
  shadow: { sky: ['#141a1f', '#3d4c4a'], ground: '#1f2b25', fx: 'mist', tint: 'rgba(160,200,190,.14)' },
  fields: { sky: ['#e6c98a', '#f6ecd0'], ground: '#9a8a3a', fx: 'pollen', tint: 'rgba(255,240,180,.22)' },
  shrine: { sky: ['#2b1d33', '#8a4a5a'], ground: '#33233a', fx: 'embers', tint: 'rgba(255,160,200,.16)' },
  void: { sky: ['#05060f', '#1b1f45'], ground: '#10132a', fx: 'stars', tint: 'rgba(150,180,255,.16)' },
};
/* ---------------------------------------------------------------------
   The nine roads. Every road has the same shape, so players learn it once:
   four Acts of ten stops, then the Summit, then endless Mastery.

     stop 0  Attribute (3 ranks)      stop 5  Crossroads (pick 1 of 2)
     stop 1  Attribute (3 ranks)      stop 6  Attribute  (3 ranks)
     stop 2  Crossroads (pick 1 of 2) stop 7  Act capstone: I Evolution · II Keystone · III Doctrine · IV Legend
     stop 3  Tactical  (2 ranks)      stop 8  Tactical   (2 ranks)
     stop 4  Attribute (3 ranks)      stop 9  Crossroads (pick 1 of 3)

   20 points per Act, 81 to reach the Summit. A commander earns one point per level,
   so walking a single road to its Summit is the work of a fully grown commander.
   Talent text below is "Name|effects|ranks", effects in percent ("atk 1.2" = +1.2% Attack).
   Crossroads options are separated by " || ". Later Acts are worth more (×1.1, ×1.2, ×1.3).
   --------------------------------------------------------------------- */
const ACT_LEN = 10, ACTS = 4, SUMMIT_STEP = ACT_LEN * ACTS, MASTERY_STEP = SUMMIT_STEP + 1;
const ACT_SCALE = [1, 1.1, 1.2, 1.3];
const actOf = s => Math.min(ACTS, Math.floor(s / ACT_LEN));
const CAP_NAME = ['Evolution', 'Keystone', 'Doctrine', 'Legend'];
const ROADS = {
  vanguard: { title: "The Shieldbearer's Road", role: 'Infantry defense', tagline: 'Hold the line: infantry that will not break',
    pitch: 'The defensive road. Infantry take less damage, the whole host survives longer and rarely routs. Choose it for the commander who defends ' + CN() + ' or anchors a big mixed army.',
    best: ['Defending ' + CN() + '', 'Infantry-heavy armies', 'Long fights against bigger armies'], weak: ['Killing quickly', 'Fast raids and far marches'],
    acts: ['The Muster Field', 'The Narrow Pass', 'The Unbroken Gate', 'The Iron Bastion'], focus: ['shields and health', 'fighting outnumbered', 'walls and home ground', 'an army that cannot break'],
    env: ['meadow', 'pass', 'gate', 'forge', 'summit'], summitName: 'The Unbroken Gate',
    evo: [['Last Bastion', { pMul: 1.35, later: true }, 'Waits until the very brink, then refuses to give an inch.'], ['Unyielding Formation', { pMul: .72, dur: 2, sooner: true }, 'Holds earlier and longer, a little less firmly.'], ['Vengeful Guard', { extra: { fx: 'burst', p: .25 } }, 'Every blocked blow is answered.']],
    ks: [['The Unbroken Oath', 'ks_unbroken', 'Once, when the line should break, it does not.'], ['Immovable Fortress', 'ks_fortress', 'Let them come. Let them all come.']],
    summit: ['Shield of the Reach', { def: .06, hp: .06 }, 'Songs say the gate never fell. The songs are right.'],
    steps: [
      ['Tempered Shields|spear_def 2|3', 'Steady Ranks|hp 1.2|3', 'Hold the Pass|outnum 12, highland 5 || Shield Brothers|pair 12, mixed 3', 'Shieldwall Formation|formation 3|2', 'Pike Drill|spear_atk 2|3', 'Sustained Defense|secondwind 10, morale 20 || Emergency Defense|laststand 16, reinforce 10', 'Phalanx Doctrine|spear_def 1.5|3', 'Brace for Impact|counter 5|2', 'Hill Fort|hills 10 || Plains Wall|plains 10 || Mountain Gate|highland 12'],
      ['Thick Hauberks|hp 1.2|3', 'Locked Shields|spear_def 2|3', 'Hold Ground|outnum 14 || Push Forward|spear_atk 6, opener 6', 'Rear Guard|morale 8|2', 'Archer Cover|archer_def 2|3', 'Field Dressings|mend 12 || Fresh Reserves|reinforce 10', 'Iron Discipline|def 1|3', 'Close the Gap|formation 3|2', 'Guard the Banner|morale 20 || Guard the Archers|archer_def 8, mixed 3 || Guard the Partner|pair 12']],
    more: [
      ['Gatewarden|ward 4|3', 'Stone Footing|spear_def 1.5|3', 'Wall Defender|fort 12 || Field Defender|plains 6, hills 6', 'Shield Bash|counter 5|2', 'Hardened Veterans|hp 1.2|3', 'Hold Until Dawn|secondwind 12 || Stand at the Brink|laststand 16', 'Shield of Many|def 1|3', 'Steady Breath|morale 8|2', 'Keep the Wounded|mend 12 || Keep the Gate|ward 14 || Keep the Pace|march 8'],
      ['Unbreakable|hp 1.5|3', 'Bulwark|spear_def 2|3', 'Last Line|laststand 18 || Long Watch|secondwind 14', 'Rally Point|reinforce 4|2', 'Tower Shields|archer_def 2|3', 'Bring Them Home|mend 14 || Fight to the End|vengeance 4', 'Living Wall|def 1.2|3', 'Counter-Thrust|counter 5|2', 'Warden of the Keep|ward 14, fort 6 || Captain of the Line|formation 8 || Shield of the Partner|pair 14']],
    doctrine: 'Doctrine of the Wall|def 4, fort 12 || Doctrine of the Field|def 3, plains 8, hills 8 || Doctrine of the Host|def 3, mixed 4, pair 8',
    legend: 'Legend of the Gate|def 6, ward 10 || Legend of the Pass|def 5, outnum 14 || Legend of the Shield|spear_def 10, hp 4' },

  marksman: { title: "The Hunter's Trail", role: 'Archers', tagline: 'Archers who strike first and from afar',
    pitch: 'The archer road. Archers hit much harder, the opening volleys land before the enemy closes, and hills become a weapon. Choose it for the commander who leads archer-heavy armies.',
    best: ['Archer-heavy armies', 'Hills and highlands', 'Battles decided in the first rounds'], weak: ['Armies with few archers', 'Breaking walls'],
    acts: ["Fletcher's Glade", 'The High Ridge', "Hawk's Eyrie", 'The Storm of Shafts'], focus: ['arrows and aim', 'terrain and range', 'volleys and patience', 'mass fire'],
    env: ['forest', 'ridge', 'storm', 'storm', 'summit'], summitName: 'The Last Volley',
    evo: [['Overdraw', { pMul: 1.4 }, 'Every string pulled to breaking.'], ['Volley Echo', { again: 2 }, 'A second flight, two rounds later, half as heavy.'], ['Pinning Fire', { extra: { fx: 'weaken', p: .12, dur: 2 } }, 'They cannot advance into the rain.']],
    ks: [['The Long War', 'ks_longwar', 'Arrows run out. Patience does not.'], ['Nock and Loose', 'ks_tempo', 'The second arrow is in the air before the first lands.']],
    summit: ['Ember Barrage', { archer_atk: .1, atk: .04 }, 'The sky catches fire and does not go out.'],
    steps: [
      ['Fletching|archer_atk 2|3', 'Keen Sight|atk 1.2|3', 'Opening Volley|opener 14 || Patient Aim|secondwind 12, morale 10', 'Return Volley|counter 5|2', 'Full Quivers|archer_atk 1.5|3', 'High Ground|hills 10, highland 6 || Open Field|plains 10, flank 6', 'Light Armour|archer_def 2|3', 'Steady Hands|morale 8|2', 'Camp Hunter|camp 12 || King Hunter|opener 8, flank 5 || Hill Hunter|hills 12'],
      ['Longbows|archer_atk 2|3', 'Ridge Runners|march 2|3', 'Plunging Fire|hills 12 || Sweeping Fire|plains 12', 'Pinning Shots|formation 3|2', 'Wind Reading|atk 1|3', 'Behind the Spears|mixed 4, pair 8 || Lone Hunter|solo 12, camp 6', 'Stakes and Pits|archer_def 2|3', 'Second Quiver|secondwind 6|2', 'Eyes on the Ridge|highland 14 || Eyes on the Road|march 8, opener 6 || Eyes on the Flank|flank 10']],
    more: [
      ['Broadheads|archer_atk 2|3', 'Hawk Eyes|atk 1.2|3', 'Volley First|opener 14 || Volley Last|laststand 14', 'Answering Arrows|counter 5|2', 'Hide and Draw|hp 1.2|3', 'Trophy Hunters|loot 20 || Hunting Lessons|xp 20', 'Draw Weight|archer_atk 1.5|3', 'Arrow Wall|formation 3|2', 'Quick Nock|cd 1 || Ready Strings|early 1 || Heavy Shafts|archer_atk 8'],
      ['Bodkin Points|archer_atk 2|3', 'Thousand Bows|atk 1.2|3', 'Rain on the Walls|fort 12 || Rain on the Field|plains 8, hills 8', 'Echoing Volleys|counter 6|2', 'Ranger Cloaks|archer_def 2|3', 'Never Outshot|outnum 14 || Never Outpaced|march 10', 'Master Archers|archer_atk 1.5|3', 'Clear Orders|morale 8|2', 'Bowmen of ' + CN() + '|ward 14 || Bowmen of the Wilds|camp 14 || Bowmen of the Host|pair 12']],
    doctrine: 'Doctrine of the Volley|archer_atk 8, opener 10 || Doctrine of the Long Fight|archer_atk 6, secondwind 14 || Doctrine of Cover|archer_def 8, mixed 4',
    legend: 'Legend of the Bow|archer_atk 12 || Legend of the Eyrie|atk 5, highland 12 || Legend of the Hunt|atk 4, camp 14' },

  cavalry: { title: 'The Open Steppe', role: 'Cavalry', tagline: 'Charge first, ride far: cavalry shock and speed',
    pitch: 'The cavalry road. Riders hit hardest on the first charge, the army marches faster, and open plains favour you. Choose it for the commander who leads cavalry or must reach far targets quickly.',
    best: ['Cavalry-heavy armies', 'Open plains', 'Far targets, raids and camps'], weak: ['Hills and walls', 'Long defensive battles'],
    acts: ['The Horse Fair', 'The Long Ride', 'Thunder Plain', 'The Endless Horizon'], focus: ['riders and speed', 'flanks and plains', 'the shock of the charge', 'raids across the realm'],
    env: ['steppe', 'ridge', 'storm', 'steppe', 'summit'], summitName: 'The Horizon',
    evo: [['Trampling Charge', { pMul: 1.45 }, 'Through them, not around them.'], ['Second Pass', { again: 2 }, 'Wheel about and ride through again.'], ['Scattering Charge', { extra: { fx: 'weaken', p: .15, dur: 2 } }, 'Broken ranks do not strike back.']],
    ks: [['Hammerfall', 'ks_hammer', 'One blow. Make it count.'], ['Blood on the Steppe', 'ks_vengeful', 'Every empty saddle spurs the rest harder.']],
    summit: ['Lightning Raid', { rider_atk: .08, march: .08 }, 'Seen at dawn on one border, at dusk on the other.'],
    steps: [
      ['Spur and Saddle|rider_atk 2|3', 'Fleet Hooves|march 2|3', "Thundering Charge|opener 16 || Outriders' Pace|march 10, flank 6", 'Wheel and Counter|counter 6|2', 'Barding|rider_def 2|3', 'Open Plains|plains 12 || Mobility over Formation|march 8, vengeance 3', 'Charge Doctrine|rider_atk 1.5|3', 'Hold the Reins|morale 8|2', 'Raiders|loot 20, camp 6 || Mixed Host|mixed 4, pair 8 || Lone Riders|solo 12'],
      ['Lance Drill|rider_atk 2|3', 'Remounts|march 2|3', 'Flank Riders|flank 12 || Shock Riders|opener 14', 'Feigned Retreat|counter 5|2', 'Saddle-Hardened|hp 1.2|3', 'Steppe Born|plains 12 || Hill Riders|hills 12', 'Horse Archers|archer_atk 2|3', 'Wedge Formation|formation 3|2', 'Ride to the Camps|camp 12 || Ride for Spoils|loot 20 || Ride to Learn|xp 20']],
    more: [
      ['Heavy Lances|rider_atk 2|3', 'Warhorses|rider_def 2|3', 'First Charge|opener 16 || Last Charge|laststand 14, vengeance 3', 'Rally the Squadrons|reinforce 4|2', "Riders' Grit|atk 1.2|3", 'Run Them Down|flank 10, plains 6 || Cut Through Them|outnum 12', 'Horse Lords|rider_atk 1.5|3', 'Steady Mounts|morale 8|2', 'Swift Wheel|cd 1 || Quick Bugle|early 1 || Crushing Weight|rider_atk 8'],
      ['Endless Stride|march 2|3', 'Steppe Fury|rider_atk 2|3', 'Ride at the Walls|fort 10 || Ride Through Storms|secondwind 14', 'Counter-Charge|counter 6|2', 'Lamellar|rider_def 2|3', 'Bring the Wounded|mend 14 || Never Look Back|vengeance 4', "Khan's Host|atk 1.2|3", 'Close Ranks|formation 3|2', 'Riders of ' + CN() + '|ward 14 || Riders of the Wild|camp 14 || Riders Beside You|pair 14']],
    doctrine: 'Doctrine of the Hammer|rider_atk 8, opener 12 || Doctrine of the Wind|march 10, flank 8 || Doctrine of the Escort|rider_def 8, pair 10',
    legend: 'Legend of the Charge|rider_atk 12 || Legend of the Horizon|march 14, plains 10 || Legend of the Raid|atk 4, loot 25' },

  siegecraft: { title: "The Engineer's Road", role: 'Siege', tagline: 'Break walls and burn cities',
    pitch: 'The siege road. Siege engines and the whole army do far more damage to cities and walls, and later the engines fight in the open too. Choose it for the commander you send against rival cities.',
    best: ['Attacking rival cities', 'Armies with siege engines', 'Breaching walls'], weak: ['Marauder camps', 'Fast marches'],
    acts: ['The Workshop', "The Sapper's Trench", 'The Wall of Fire', 'The Fallen Citadel'], focus: ['engines and powder', 'walls and earthworks', 'bombardment', 'conquest'],
    env: ['forge', 'camp', 'gate', 'throne', 'summit'], summitName: 'The Breach',
    evo: [['Greek Fire', { pMul: 1.4 }, 'It burns on water. It burns on stone.'], ['Rolling Barrage', { again: 2 }, 'Reload, re-aim, fire again.'], ['Shattering Shot', { extra: { fx: 'weaken', p: .15, dur: 2 } }, 'Their towers fall silent.']],
    ks: [["Wallbreaker's Creed", 'ks_siege', 'Built for one purpose.'], ['Endless Supply Trains', 'ks_supply', 'Shot, stone and bread arrive every dawn.']],
    summit: ['The Breach', { city: .12, siege_atk: .06 }, 'No wall is a promise. Only a delay.'],
    steps: [
      ['Pitch and Powder|siege_atk 2|3', 'Ram Crews|city 2|3', 'Siege Specialist|fort 12, city 4 || Field Artillery|plains 8, hills 6', 'Fortified Batteries|fort 3|2', 'Engine Shelters|siege_def 2|3', 'Plunderers|loot 25 || Engine Wrights|mend 10, reinforce 8', 'Molten Shot|siege_atk 1.5|3', 'Steady Crews|morale 8|2', 'Escorted Engines|mixed 4, pair 8 || Lone Battery|solo 12 || Opening Barrage|opener 12'],
      ['Sapper Picks|city 2|3', 'Mantlets|siege_def 2|3', 'Undermine|fort 14 || Earthworks|formation 6, def 3', 'Counter-Battery|counter 5|2', 'Heavy Timbers|hp 1.2|3', 'Hill Emplacements|hills 12 || Plains Emplacements|plains 12', 'Trebuchet Arms|siege_atk 2|3', 'Trench Lines|formation 3|2', 'Sack the City|loot 25 || Study the Walls|xp 20 || Guard the Crews|mend 12']],
    more: [
      ['Fire Pots|siege_atk 2|3', 'Breaching Rams|city 2|3', 'Firestorm Opening|opener 16 || Endless Bombardment|secondwind 14', 'Covering Fire|counter 5|2', 'Engineer Corps|def 1.2|3', 'Spear Escort|spear_def 6, mixed 3 || Archer Escort|archer_atk 6, mixed 3', 'Siege Masters|siege_atk 1.5|3', 'Discipline Under Fire|morale 8|2', 'Rapid Reload|cd 1 || Pre-Sighted Range|early 1 || Heavier Stones|city 8'],
      ['Grand Engines|siege_atk 2|3', 'Siege Towers|city 2|3', 'Storm the Walls|fort 14 || Starve the City|secondwind 14', 'Reload Drill|reinforce 4|2', 'Iron Plating|siege_def 2|3', 'Last Barrage|laststand 14 || Measured Fire|formation 6, morale 10', "Conqueror's Artillery|atk 1.2|3", 'Return Fire|counter 5|2', 'Guns of ' + CN() + '|ward 14, fort 6 || Guns of the Host|pair 14 || Guns for Hire|loot 25']],
    doctrine: 'Doctrine of the Breach|city 10, fort 10 || Doctrine of the Field Gun|siege_atk 8, plains 8 || Doctrine of the Escort|siege_def 8, pair 10',
    legend: 'Legend of the Breach|city 14 || Legend of the Forge|siege_atk 12 || Legend of the Siege|atk 4, fort 14' },

  warlord: { title: "The Conqueror's March", role: 'All-rounder', tagline: 'Attack, defense and morale for any army',
    pitch: 'The generalist road. Instead of one troop type it raises attack, defense and health for the whole army and keeps morale high. Choose it for the commander who leads mixed armies or has no clear specialty.',
    best: ['Mixed armies', 'Even, hard-fought battles', 'Marching with a partner commander'], weak: ['Single-troop armies (a specialist road does more)', 'Gathering'],
    acts: ['The War Camp', 'Banner Hill', 'The Crown Field', 'The Throne Road'], focus: ['the whole host', 'morale and nerve', 'decisive battles', 'empire'],
    env: ['camp', 'ridge', 'throne', 'throne', 'summit'], summitName: 'The Throne of Ash',
    evo: [['Thunderous Command', { pMul: 1.35 }, 'Heard over the din of any field.'], ['Unending Drums', { dur: 2 }, 'The beat never stops.'], ['Rallying Banner', { morale: 25 }, 'Where the banner stands, the host stands.']],
    ks: [['The Vengeful Host', 'ks_vengeful', 'Every fallen friend sharpens a blade.'], ['The Unbroken Banner', 'ks_unbroken', 'While the banner stands, so do they.']],
    summit: ['Conqueror', { atk: .06, def: .04, hp: .04 }, 'Crowns kneel to the one who never did.'],
    steps: [
      ['Battle Cry|atk 1.2|3', 'Iron Will|def 1.2|3', 'Offensive Burst|opener 12, flank 5 || Prolonged Attrition|secondwind 12, morale 15', 'Disciplined Ranks|formation 3|2', 'Field Rations|hp 1.2|3', 'Glory Seeker|xp 30, loot 10 || Iron Discipline|morale 25, def 3', "Conqueror's Drill|atk 1|3", 'Sharp Reply|counter 5|2', 'Combined Arms|mixed 4, pair 10 || Never Yield|outnum 14, solo 5 || Bloodied Host|vengeance 4'],
      ['Standard Bearers|def 1.2|3', 'Drums of War|atk 1.2|3', 'Hold the Hill|hills 12 || Take the Plain|plains 12', 'Rallying Cry|morale 8|2', 'Shield and Spear|spear_atk 2|3', 'Bowmen in Support|archer_atk 6, mixed 3 || Riders in Support|rider_atk 6, mixed 3', 'Veteran Cadre|hp 1.2|3', 'Steady Lines|formation 3|2', 'Brothers in Arms|pair 12 || Alone at the Front|solo 12 || Against the Odds|outnum 14']],
    more: [
      ['Crown Guard|def 1.2|3', 'Decisive Blow|atk 1.2|3', 'Strike First|opener 14 || Strike Back|counter 12', 'Fresh Companies|reinforce 4|2', 'War Engines|siege_atk 2|3', 'Merciful Victor|mend 14 || Merciless Victor|loot 20, vengeance 2', 'Generalship|def 1|3', 'Turn the Flank|flank 5|2', 'Swift Orders|cd 1 || Early Signal|early 1 || Overwhelm|atk 4'],
      ['Imperial Legions|atk 1.2|3', 'Imperial Shields|def 1.2|3', 'Lord of Walls|fort 14 || Lord of the Field|plains 8, hills 8', 'Iron Morale|morale 8|2', 'Army Physicians|hp 1.2|3', 'Last Stand of Kings|laststand 16 || Long Campaign|secondwind 14', "Marshal's Eye|atk 1|3", 'Counter-Offensive|counter 5|2', 'Defender of the Crown|ward 14 || Scourge of Camps|camp 14 || Teacher of Captains|xp 25']],
    doctrine: 'Doctrine of Conquest|atk 4, fort 10 || Doctrine of Endurance|def 4, secondwind 12 || Doctrine of Command|pair 14, mixed 3',
    legend: 'Legend of the Conqueror|atk 6, def 3 || Legend of the Unbowed|def 6, hp 3 || Legend of the Throne|atk 3, def 3, hp 3' },

  skirmish: { title: 'The Shadow Road', role: 'Raider', tagline: 'Ambushes, raids and speed',
    pitch: "The raider's road. The army strikes before the enemy is ready, marches fast, picks marauder camps clean and slips away when outnumbered. Choose it for the commander who farms camps, raids, and travels far.",
    best: ['Farming marauder camps', 'Fast marches and raids', 'Fighting bigger armies'], weak: ['Breaking city walls', 'Long, grinding battles'],
    acts: ['The Hedge Paths', 'Ambush Wood', 'Ghost Valley', 'The Night March'], focus: ['speed and the first blow', 'ambush and counter', 'vanishing under pressure', 'raiding at scale'],
    env: ['forest', 'shadow', 'storm', 'shadow', 'summit'], summitName: 'The Vanishing',
    evo: [['Deeper Cuts', { pMul: 1.4 }, 'Aim for the gaps in the armour.'], ['Strike Twice', { again: 2 }, 'Back again before they bandage the first.'], ['Smoke and Mirrors', { extra: { fx: 'guard', p: .15, dur: 2 } }, 'Gone before the counter lands.']],
    ks: [['Ghost Army', 'ks_ghost', 'Count them. Count again. They are gone.'], ['First Blood', 'ks_hammer', 'The whole battle, decided in the first breath.']],
    summit: ['Swift Blades', { atk: .06, march: .08 }, 'Gone before the dust settles.'],
    steps: [
      ['Quick Blades|atk 1.2|3', 'Light Packs|march 2|3', 'Ambush|opener 18 || Ghost Step|laststand 14, morale 10', 'Harrying Counter|counter 5|2', 'Leather Jerkins|def 1|3', 'Independent Operations|solo 12, march 5 || Screening Force|pair 12, flank 5', 'Hit and Run|atk 1|3', 'Scattered Ranks|formation 3|2', "Bandit-Hunter|camp 14, loot 10 || Pathfinder|march 10 || Scout's Lessons|xp 20"],
      ['Hidden Knives|atk 1.2|3', 'Woodcraft|march 2|3', 'Strike from Cover|opener 16 || Strike as They Strike|counter 12', 'Melt Away|morale 8|2', 'Archer Skirmishers|archer_atk 2|3', 'Forest Fighters|hills 12 || Plains Raiders|plains 12', 'Poisoned Blades|atk 1|3', 'Drawn Into Traps|flank 5|2', 'Camp Raiders|camp 14 || Saddlebag Thieves|loot 25 || Outnumbered Again|outnum 14']],
    more: [
      ['Shadow Cloaks|def 1.2|3', 'Swift Riders|rider_atk 2|3', 'Vanish|laststand 16 || Linger|secondwind 12', 'Ambush Counter|counter 5|2', 'Hardy Scouts|hp 1.2|3', 'Leave No One|mend 14 || Spare No One|vengeance 4', 'Knife Work|atk 1|3', 'Regroup|reinforce 4|2', 'First to Move|early 1 || Again and Again|cd 1 || Deep Cuts|atk 4'],
      ['Night March|march 2|3', 'Moonlit Blades|atk 1.2|3', 'Raid the Walls|fort 10 || Raid the Roads|march 10', 'Ghost Formation|formation 3|2', 'Spare Horses|load 3|3', 'Lone Wolves|solo 14 || Pack Hunters|pair 14', 'Shadow Lords|def 1|3', 'Steady Nerves|morale 8|2', 'Shadow over the Camps|camp 16 || Shadow over ' + CN() + '|ward 14 || Shadow of a Legend|xp 25']],
    doctrine: 'Doctrine of the Ambush|atk 4, opener 14 || Doctrine of the Ghost|def 4, outnum 14 || Doctrine of the Raid|camp 14, loot 15',
    legend: 'Legend of the Ambush|atk 6, opener 10 || Legend of the Vanishing|def 5, outnum 14 || Legend of the Night March|march 14, camp 10' },

  steward: { title: 'The Harvest Road', role: 'Gatherer', tagline: 'Gathering, carrying and bringing everyone home',
    pitch: 'The economy road. Marches gather faster and carry more, fewer soldiers die, and the commander guards your stores. Choose it for the commander you send to gather resources rather than to fight.',
    best: ['Gathering resources', 'Carrying spoils home', 'Keeping troops alive'], weak: ['Winning hard battles', 'Sieges'],
    acts: ['The Village Green', 'The Granary', 'The Golden Fields', 'The Market Road'], focus: ['faster gathering', 'bigger loads', 'safe caravans', 'the wealth of the realm'],
    env: ['meadow', 'fields', 'fields', 'meadow', 'summit'], summitName: 'The Bountiful Hills',
    evo: [['Abundance', { pMul: 1.4 }, 'There is always a little more.'], ['Steady Supply', { dur: 2, again: 3 }, 'Slow and certain.'], ['Hearty Meals', { morale: 25 }, 'An army marches on its stomach.']],
    ks: [['Supply Lines', 'ks_supply', 'The wagons always get through.'], ['The Fortified Granary', 'ks_fortress', 'Circle the wagons before the first arrow flies.']],
    summit: ['The Bountiful', { gather: .12, load: .12 }, 'Where the steward walks, the land gives freely.'],
    steps: [
      ['Bountiful Hands|gather 3|3', 'Pack Mules|load 3|3', 'Swift Harvest|gather 12 || Deep Wagons|load 12', 'Wagon Laager|formation 2.5|2', 'Sturdy Boots|march 2|3', 'Resource Conservation|mend 14, reinforce 8 || Maximum Effort|atk 5, opener 6', 'Golden Granary|load 2|3', 'Camp Cooks|morale 8|2', 'Forager|gather 12 || Hauler|load 14 || Ledger Keeper|xp 25'],
      ['Sickles and Saws|gather 3|3', 'Ox Carts|load 3|3', 'Short Trips|march 10 || Long Hauls|load 14', 'Circle the Carts|formation 2.5|2', 'Caravan Guards|def 1.2|3', 'Bring Them Home|mend 14 || Spoils of the Road|loot 20', 'Harvest Songs|gather 2|3', 'Quiet Courage|morale 8|2', "Granary Keeper|ward 14 || Road Warden|camp 10 || Apprentice's Ledger|xp 25, gather 5"]],
    more: [
      ['Golden Sickles|gather 3|3', 'Iron-Shod Wheels|march 2|3', 'Hold the Wagons|outnum 12 || Abandon the Wagons|laststand 14', 'Field Kitchens|reinforce 4|2', 'Stout Porters|hp 1.2|3', 'Hill Harvest|hills 10, gather 4 || Plains Harvest|plains 10, gather 4', 'Bulging Saddlebags|load 2|3', 'Wagon Counter|counter 5|2', 'Bountiful Rites|skill 6 || Quick Provisions|early 1 || Plenty for All|gather 8'],
      ['Master Harvesters|gather 3|3', 'Great Wains|load 3|3', 'Keeper of the Keep|ward 14, fort 6 || Merchant Prince|loot 25', 'Caravan Formation|formation 2.5|2', 'Well Fed|hp 1.2|3', 'Partnered Caravans|pair 14 || Lone Caravan|solo 14', 'Swift Carts|march 2|3', 'Hearty Morale|morale 8|2', 'Ever-Full Wagons|load 16 || Ever-Swift Hands|gather 14 || Ever-Wise Steward|xp 30']],
    doctrine: 'Doctrine of Plenty|gather 14 || Doctrine of the Long Road|load 14, march 6 || Doctrine of Safe Return|mend 16, def 3',
    legend: 'Legend of the Harvest|gather 16 || Legend of the Caravan|load 16, march 6 || Legend of the Granary|ward 16, mend 10' },

  mystic: { title: 'The Ember Path', role: 'Abilities', tagline: 'Stronger, faster abilities and survival at the brink',
    pitch: "The ability road. This commander's abilities hit harder and come sooner, the wounded are saved, and a losing battle can turn. Choose it for commanders with several strong abilities, epic and legendary ones especially.",
    best: ['Commanders with many abilities', 'Battles that start badly', 'Saving the wounded'], weak: ['Commanders with one weak ability', 'Gathering'],
    acts: ['The Candle Shrine', 'The Veil', 'The Starwell', 'The Phoenix Halls'], focus: ['ability power', 'timing and foresight', 'fire and fury', 'rebirth'],
    env: ['shrine', 'shadow', 'void', 'shrine', 'summit'], summitName: 'The Phoenix Rite',
    evo: [['Kindled', { pMul: 1.4 }, 'Hotter, brighter.'], ['Lingering Flame', { dur: 2, again: 3 }, 'It burns a while longer.'], ['Searing Light', { extra: { fx: 'weaken', p: .14, dur: 2 } }, 'They cannot look straight at it.']],
    ks: [['The Last Stand', 'ks_laststand', 'Brightest just before it goes out.'], ['Ember Tempo', 'ks_tempo', 'The fire answers before it is called.']],
    summit: ['Phoenix Rite', { skill: .1, hp: .06 }, 'From the ash, brighter.'],
    steps: [
      ['Ember Ward|hp 1.2|3', 'Inner Fire|skill 2|3', 'Foresight|opener 12, early 1 || Veil of Ash|laststand 16', 'Retribution|counter 5|2', 'Candle Light|def 1|3', 'Mending Light|mend 14, morale 15 || Quickened Rites|cd 1, skill 4', 'Rites of Embers|skill 1.5|3', 'Calm Mind|morale 8|2', 'Undying Flame|secondwind 14 || Ward of Embers|ward 16, fort 6 || Ember Scholar|xp 20'],
      ['Veil Sight|skill 2|3', 'Ash Skin|hp 1.2|3', 'See the Blow|counter 12 || See the End|secondwind 12', 'Smoke Screen|formation 3|2', 'Star Charts|atk 1|3', 'Shared Sight|pair 12 || Solitary Sight|solo 12', 'Deeper Trance|skill 1.5|3', 'Healing Hands|mend 5|2', 'Visions of Camps|camp 12 || Visions of Gold|loot 20 || Visions of the Gate|ward 14']],
    more: [
      ['Starfire|skill 2|3', 'Burning Blades|atk 1.2|3', 'Kindle the Host|opener 14 || Fan the Embers|vengeance 4', 'Flame Counter|counter 5|2', 'Starlit Armour|def 1.2|3', 'Fire on the Walls|fort 12 || Fire on the Fields|plains 6, hills 6', 'Starwell Rites|skill 1.5|3', 'Inner Calm|morale 8|2', 'Faster Chants|cd 1 || Sooner Signs|early 1 || Hotter Flames|skill 8'],
      ['Phoenix Feathers|hp 1.5|3', 'Phoenix Song|skill 2|3', 'Rise Again|reinforce 12 || Burn Brighter|laststand 18', 'Warm Hearth|morale 8|2', 'Ashen Armour|def 1.2|3', 'Twin Flames|pair 14 || Single Flame|solo 14', 'Ember Lords|skill 1.5|3', 'Searing Answer|counter 5|2', 'Flame of ' + CN() + '|ward 16 || Flame of Learning|xp 25 || Flame of War|atk 4']],
    doctrine: 'Doctrine of the Flame|skill 12 || Doctrine of the Veil|def 4, laststand 14 || Doctrine of Healing|mend 16, hp 3',
    legend: 'Legend of the Phoenix|skill 14, hp 3 || Legend of the Veil|def 6, laststand 12 || Legend of the Starwell|skill 8, atk 4' },

  starward: { title: 'The Star Road', role: 'Starfleet', tagline: 'Starships, fleets and swift travel',
    pitch: 'The fleet road. It raises the power of your starships in space battles and speeds up every march. Choose it for the commander who will lead your fleet once ' + CN() + ' reaches the stars.',
    best: ['Fleet battles in space', 'Fast marches', 'Fighting bigger fleets'], weak: ['Ground sieges', 'Gathering'],
    acts: ['The Launch Field', 'The Black Between', 'The Nebula Gate', 'The Far Stars'], focus: ['navigation', 'fleet discipline', 'strike and cloak', 'dominion among the stars'],
    env: ['ridge', 'void', 'void', 'void', 'summit'], summitName: 'Supernova',
    evo: [['Focused Lance', { pMul: 1.4 }, 'All power to the lance.'], ['Jump Calculus', { again: 2 }, 'Spin up before the last shot cools.'], ['Ion Storm', { extra: { fx: 'weaken', p: .14, dur: 2 } }, 'Their instruments go dark.']],
    ks: [['Tempo', 'ks_tempo', 'Fire first. Fire again.'], ['Ghost Fleet', 'ks_ghost', 'Sensors show nothing. Then everything.']],
    summit: ['Supernova', { fleet: .1, atk: .04 }, 'For one moment, brighter than a galaxy.'],
    steps: [
      ['Navigator|fleet 2|3', 'Swift Course|march 2|3', 'Warp Strike|opener 14 || Star Shield|laststand 14, morale 10', 'Point Defense|formation 2.5|2', 'Pilot Training|atk 1|3', 'Salvagers|loot 25 || Star Charts|xp 25, march 5', 'Fleet Doctrine|fleet 1.5|3', 'Return Fire|counter 5|2', 'Nebula Cloak|outnum 14 || Comet Fall|secondwind 12 || Wingmates|pair 12'],
      ['Hull Plating|fleet 2|3', 'Deck Crews|hp 1.2|3', 'Broadside|opener 14 || Long Patrol|secondwind 14', 'Shield Rotation|formation 2.5|2', 'Fast Burn|march 2|3', 'Squadron Leader|pair 14 || Lone Ship|solo 14', 'Gunnery|fleet 1.5|3', 'Calm Bridge|morale 8|2', 'Pirate Hunter|camp 12 || Prize Crews|loot 25 || Flight School|xp 25']],
    more: [
      ['Ion Cannons|fleet 2|3', 'Boarding Parties|atk 1.2|3', 'Strike from the Dark|opener 16 || Hide in the Dust|outnum 14', 'Counter-Battery|counter 5|2', 'Armoured Bulkheads|def 1.2|3', 'Repair Drones|mend 14 || Reserve Wings|reinforce 10', 'Fleet Admiral|fleet 1.5|3', 'Tight Formation|formation 2.5|2', 'Fast Capacitors|cd 1 || Pre-Plotted Jumps|early 1 || Overcharge|skill 8'],
      ['Capital Ships|fleet 2|3', 'Star Lanes|march 2|3', 'Hold the Gate|ward 14 || Raid the Stars|loot 25', 'Steady Helm|morale 8|2', 'Crew Quarters|hp 1.2|3', 'Last Broadside|laststand 16 || Endless Sortie|secondwind 14', 'Star Marshal|atk 1|3', 'Answer Every Shot|counter 5|2', 'Admiral of ' + CN() + '|fleet 8 || Explorer|xp 30 || Escort Fleet|pair 14']],
    doctrine: 'Doctrine of the Lance|fleet 12 || Doctrine of the Cloak|def 4, outnum 14 || Doctrine of the Swift|march 12, opener 8',
    legend: 'Legend of the Fleet|fleet 16 || Legend of the Void|def 5, outnum 14 || Legend of the Comet|march 14, opener 10' },
};
// short labels for the map, and plain "helps most when" hints for every effect
const KEY_SHORT = { opener: 'Attack, first 3 rounds', secondwind: 'Attack from round 7', laststand: 'Defense when below half', outnum: 'Defense when outnumbered', mixed: 'Attack per extra troop type', camp: 'Attack vs camps', loot: 'Spoils', xp: 'Commander XP',
  mend: 'Fallen who are only wounded', ward: 'Defense of ' + CN() + '', skill: 'Ability power', plains: 'Plains fighting', hills: 'Hills fighting', highland: 'Highland fighting', fort: 'Wall fighting', flank: 'Flanking attack', vengeance: 'Attack per 10% lost',
  reinforce: 'Fallen who return in round 5', solo: 'Leading alone', pair: 'Partner commander strength', morale: 'Morale held', formation: 'Damage reduction while strong', counter: 'Counterattack', cd: 'Abilities recharge faster', early: 'Abilities fire sooner' };
const KEY_WHEN = { atk: 'every battle', def: 'every battle', hp: 'every battle', march: 'far targets and quick returns', gather: 'gathering marches', load: 'gathering and carrying spoils', city: 'attacking cities', skill: 'commanders with strong abilities', fleet: 'space battles',
  spear_atk: 'infantry-heavy armies', spear_def: 'infantry-heavy armies', archer_atk: 'archer-heavy armies', archer_def: 'archer-heavy armies', rider_atk: 'cavalry-heavy armies', rider_def: 'cavalry-heavy armies', siege_atk: 'armies with siege engines', siege_def: 'armies with siege engines',
  opener: 'short battles you start strong', secondwind: 'long battles', laststand: 'battles that go badly', outnum: 'fighting bigger armies', mixed: 'armies with several troop types', camp: 'farming marauder camps', loot: 'raids and camps', xp: 'levelling this commander faster',
  mend: 'keeping soldiers alive', ward: 'defending ' + CN() + '', plains: 'battles on open plains', hills: 'battles in the hills', highland: 'battles in the highlands', fort: 'sieges and walls', flank: 'mixed armies against simpler foes', vengeance: 'bloody, even fights',
  reinforce: 'long battles with heavy losses', solo: 'marching without a second commander', pair: 'marching with a partner commander', morale: 'avoiding routs', formation: 'big, healthy armies', counter: 'enemies who use abilities', cd: 'ability-heavy commanders', early: 'ability-heavy commanders' };

// parse "Name|atk 1.2, march 2|3" into a talent; effects are percent, except whole-round ones (cd, early)
const ROUND_KEYS = new Set(['cd', 'early']);
function parseFx(str, scale = 1) { const fx = {}; for (const part of str.split(',')) { const [k, v] = part.trim().split(/\s+/); fx[k] = ROUND_KEYS.has(k) ? +v : +(+v / 100 * scale).toFixed(5); } return fx; }
function parseOpt(str, cls, scale) { const [name, fx, max] = str.split('|').map(x => x.trim()); return { cls, name, fx: parseFx(fx, scale), max: max ? +max : 1 }; }
function roadSteps(R) {
  const out = [], acts = [...R.steps, ...R.more];
  acts.forEach((list, a) => {
    const sc = ACT_SCALE[a];
    list.forEach((txt, i) => {
      if (i === 7) {   // the act's capstone comes before the second tactical stop
        if (a === 0) out.push({ cls: 'evolution', options: R.evo.map(([name, mod, flavor]) => ({ name, mod, flavor })) });
        else if (a === 1) out.push(R.ks.map(([name, ks, flavor]) => tK(name, ks, flavor)));
        else out.push((a === 2 ? R.doctrine : R.legend).split(' || ').map(o => ({ ...parseOpt(o, 'crossroads', sc), cap: CAP_NAME[a] })));
      }
      if (txt.includes(' || ')) out.push(txt.split(' || ').map(o => parseOpt(o, 'crossroads', sc)));
      else out.push(parseOpt(txt, i === 3 || i === 7 ? 'tactical' : 'attribute', sc));
    });
  });
  out.push(tS(...R.summit));
  return out;
}
const JOURNEY = Object.fromEntries(Object.entries(ROADS).map(([k, R]) => [k, { ...R, steps: roadSteps(R) }]));
const MASTERY_KEY = { vanguard: 'spear_def', marksman: 'archer_atk', cavalry: 'rider_atk', siegecraft: 'city', warlord: 'atk', skirmish: 'atk', steward: 'gather', mystic: 'skill', starward: 'fleet' };
const MASTERY_TITLES = [[10, 'Adept'], [25, 'Master'], [50, 'Grandmaster'], [99, 'Legend of the Road']];
// mastery: each rank is worth a little less than the one before (the 25th rank gives half as much as the 1st)
const masteryValue = (base, r) => { let v = 0; for (let i = 0; i < r; i++) v += base / (1 + i / 25); return v; };

function cmdTree(arch) {
  const J = JOURNEY[arch], nodes = [];
  J.steps.forEach((st, i) => {
    const act = actOf(i);
    if (Array.isArray(st)) st.forEach((o, j) => nodes.push({ ...o, id: `${arch}${i}${'abc'[j]}`, step: i, act, fork: true }));
    else if (st.cls === 'evolution') st.options.forEach((o, j) => nodes.push({ cls: 'evolution', name: o.name, flavor: o.flavor, mod: o.mod, fx: {}, max: 1, id: `${arch}${i}${'abc'[j]}`, step: i, act, fork: true, evo: true }));
    else nodes.push({ ...st, id: `${arch}${i}`, step: i, act, summit: st.cls === 'summit' });
  });
  const mk = MASTERY_KEY[arch];
  nodes.push({ cls: 'mastery', id: `${arch}M`, step: MASTERY_STEP, act: ACTS, name: 'Mastery', fx: { [mk]: mk === 'gather' || mk === 'skill' ? .006 : .004 }, max: 99, mastery: true, flavor: 'The road goes on. So do you.' });
  return nodes;
}
const CMD_TREES = Object.fromEntries(Object.keys(ARCH).map(a => [a, cmdTree(a)]));
const TALENT_V = 4;
// rarity viability: lower rarities start with more points, learn faster, and focus harder on their one road
const RARITY_EDGE = [{ start: 8, xp: 1.45, focus: .15 }, { start: 6, xp: 1.3, focus: .12 }, { start: 4, xp: 1.15, focus: .05 }, { start: 2, xp: 1, focus: 0 }, { start: 2, xp: 1, focus: 0 }];
const TALENT_START = 2;
const treeSpent = (tal, arch) => CMD_TREES[arch] ? CMD_TREES[arch].reduce((s, n) => s + ((tal[arch] || {})[n.id] || 0), 0) : 0;
// One road from its foot to its summit costs ROAD_COST points (Mastery aside). A commander earns exactly that by
// their rarity's top level: a head start at Lv 1 (bigger for lower rarities), the rest spread evenly over the levels.
// Ascension (after the top level) adds a point each, for Mastery.
const ROAD_COST = (() => { const by = {}; for (const n of Object.values(CMD_TREES)[0]) if (!n.mastery) by[n.step] = Math.max(by[n.step] || 0, n.max); return Object.values(by).reduce((s, x) => s + x, 0); })();
function talentPointsAt(rarity, level, asc) {
  const st = RARITY_EDGE[rarity] ? RARITY_EDGE[rarity].start : TALENT_START, top = RARITY_MAX[rarity] || 100, L = clamp(level || 1, 1, top);
  return Math.min(ROAD_COST, st + Math.floor((L - 1) * (ROAD_COST - st) / Math.max(1, top - 1))) + (asc || 0);
}
const talentPoints = c => { const d = cmdDef(c.id); return talentPointsAt(d ? d.rarity : 0, c.level, c.asc); };
const talentPerLevel = r => (ROAD_COST - (RARITY_EDGE[r] ? RARITY_EDGE[r].start : TALENT_START)) / Math.max(1, (RARITY_MAX[r] || 100) - 1);
// commanders who had spent more than the new count: take back the excess from the top of their roads
function trimTalents() {
  let n = 0;
  for (const c of G.cmds || []) {
    let over = talentSpent(c) - talentPoints(c); if (over <= 0) continue; n++;
    while (over > 0) {
      let top = null; for (const a in c.tal) for (const nid in c.tal[a]) if (c.tal[a][nid] > 0 && CMD_TREES[a]) { const nd = CMD_TREES[a].find(x => x.id === nid); if (nd && (!top || nd.step > top.n.step)) top = { a, nid, n: nd }; }
      if (!top) break; c.tal[top.a][top.nid]--; if (!c.tal[top.a][top.nid]) delete c.tal[top.a][top.nid]; over--;
    }
  }
  return n;
}
const talentSpent = c => Object.keys(c.tal || {}).reduce((s, a) => s + (CMD_TREES[a] ? treeSpent(c.tal, a) : 0), 0);
const stepTaken = (tal, arch, step) => CMD_TREES[arch].some(n => n.step === step && ((tal[arch] || {})[n.id] || 0) > 0);
function nodeStateT(tal, arch, n) {
  const r = (tal[arch] || {})[n.id] || 0;
  if (n.fork) { const other = CMD_TREES[arch].filter(x => x.step === n.step && x.id !== n.id); if (other.some(o => (tal[arch] || {})[o.id])) return { r, open: false, closed: true }; }
  return { r, open: n.step === 0 || stepTaken(tal, arch, n.step - 1), closed: false };
}
const nodeState = (c, arch, n) => nodeStateT(c.tal || {}, arch, n);
// works on any talent map, so the build lab can plan without touching the commander
function talentAddT(tal, id, arch, nodeId, points) {
  const d = cmdDef(id); if (!d.trees.slice(0, RARITY[d.rarity].trees).includes(arch)) return 'Not one of this commander\'s roads.';
  const n = CMD_TREES[arch].find(x => x.id === nodeId); if (!n) return 'Unknown talent.';
  const st = nodeStateT(tal, arch, n);
  if (st.closed) return 'You took the other road here. Respec to choose again.';
  if (!st.open) return 'Walk the road before this one first.';
  if (st.r >= n.max) return 'Already mastered.';
  const spent = Object.keys(tal).reduce((s, a) => s + treeSpent(tal, a), 0); if (spent >= points) return 'No talent points left. Commanders earn more as they level.';
  (tal[arch] ||= {})[nodeId] = st.r + 1; return null;
}
function talentAdd(id, arch, nodeId) { const c = cmdState(id); if (!c) return 'Not recruited.'; const e = talentAddT(c.tal, id, arch, nodeId, talentPoints(c)); if (!e) c.talLog = (c.talLog || 0) + 1; return e; }
// validate a whole build (imported strings, old saves): returns null if every rank is reachable in order
function validateBuild(id, tal, points) {
  const test = {}; const want = [];
  for (const a in tal) for (const nid in tal[a]) for (let i = 0; i < tal[a][nid]; i++) want.push([a, nid]);
  // add in road order, repeatedly, until nothing more fits
  let left = want.slice(), guard = 0;
  while (left.length && guard++ < 400) { const before = left.length; left = left.filter(([a, nid]) => talentAddT(test, id, a, nid, points) !== null); if (left.length === before) break; }
  return left.length ? `${left.length} point${left.length > 1 ? 's' : ''} could not be placed (order, crossroads or points).` : null;
}
function talentRespec(id) { const c = cmdState(id); if (c.respec === todayKey()) return 'Free respec already used today.'; c.tal = {}; c.respec = todayKey(); return null; }
function talentSave(id, slot, name) { const c = cmdState(id); c.builds ||= []; c.builds[slot] = { name: name || `Build ${slot + 1}`, tal: JSON.parse(JSON.stringify(c.tal)), v: TALENT_V, at: Date.now() }; }
function talentLoad(id, slot) { const c = cmdState(id), b = (c.builds || [])[slot]; if (!b) return 'Empty slot.'; if (b.v !== TALENT_V) return 'That build is from an older talent version.'; const err = validateBuild(id, b.tal, talentPoints(c)); if (err) return err; c.tal = JSON.parse(JSON.stringify(b.tal)); return null; }
// shareable build strings: EVB1.<commander>.<road:node=rank,...>
function exportBuild(id, tal) { const parts = []; for (const a in tal) for (const nid in tal[a]) if (tal[a][nid]) parts.push(`${nid}=${tal[a][nid]}`); return `EVB${TALENT_V}.${id}.${btoa(parts.join(','))}`; }
function importBuild(str) {
  const m = /^EVB(\d+)\.([a-z]+)\.([A-Za-z0-9+/=]*)$/.exec((str || '').trim()); if (!m) return { err: 'That is not a build string.' };
  if (+m[1] !== TALENT_V) return { err: 'That build is from another talent version.' };
  const tal = {}; let raw = ''; try { raw = atob(m[3]); } catch (e) { return { err: 'The build string is damaged.' }; }
  for (const p of raw.split(',').filter(Boolean)) { const [nid, r] = p.split('='); const arch = Object.keys(CMD_TREES).find(a => CMD_TREES[a].some(n => n.id === nid)); if (!arch) return { err: 'Unknown talent in the string.' }; (tal[arch] ||= {})[nid] = +r; }
  return { id: m[2], tal };
}
function migrateTalents() {
  // a commander with no version tag but only today's talents was recruited mid-game, not carried from an old save
  const current = c => Object.entries(c.tal || {}).every(([a, t]) => CMD_TREES[a] && Object.keys(t).every(id => CMD_TREES[a].some(n => n.id === id)));
  let n = 0; for (const c of G.cmds) if ((c.talV || 1) < TALENT_V && !c.talV && current(c)) c.talV = TALENT_V;
  for (const c of G.cmds) if ((c.talV || 1) < TALENT_V) { if (Object.keys(c.tal || {}).length) n++; c.tal = {}; c.builds = []; c.respec = null; c.talV = TALENT_V; }
  for (const c of G.cmds) if (!Array.isArray(c.builds)) c.builds = []; else c.builds = c.builds.filter(Boolean);
  return n;
}
const fxShort = fx => Object.entries(fx).map(([k, v]) => ROUND_KEYS.has(k) ? `${KEY_SHORT[k]}${v > 1 ? ' ×' + v : ''}` : k.startsWith('ks_') ? 'Keystone' : `+${pctTxt(v)} ${KEY_SHORT[k] || KEY_NAME[k] || k}`).join(', ');
const fxWhen = fx => [...new Set(Object.keys(fx).map(k => KEY_WHEN[k]).filter(Boolean))].join('; ');
// what a road gives so far, in plain words
function roadSoFar(tal, arch) { const o = talentKeysOf({ [arch]: (tal || {})[arch] || {} }); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => k.startsWith('ks_') ? (KEYSTONE_TEXT[k] ? '✶ ' + CMD_TREES[arch].find(n => n.ks === k).name : '') : ROUND_KEYS.has(k) ? KEY_SHORT[k] : `+${pctTxt(v)} ${KEY_SHORT[k] || KEY_NAME[k] || k}`).filter(Boolean); }
const pctTxt = v => `${(v * 100).toFixed(Math.abs(v) < .1 ? 1 : 0)}%`;
const talentText = (fx, mul = 1) => Object.entries(fx).map(([k, v]) => k === 'cd' || k === 'early' ? TKEY[k] + (v * mul > 1 ? ` (${v * mul} rounds)` : '') : k.startsWith('ks_') ? TKEY[k] : `${TKEY[k] || KEY_NAME[k] || k} +${pctTxt(v * mul)}`).join(' · ');
// talent keys of a commander (or of a planned build), with mastery's diminishing returns
function talentKeysOf(tal) {
  const o = {};
  for (const a in tal || {}) if (CMD_TREES[a]) for (const n of CMD_TREES[a]) { const r = tal[a][n.id] || 0; if (!r) continue; for (const k in n.fx) o[k] = (o[k] || 0) + (n.mastery ? masteryValue(n.fx[k], r) : n.fx[k] * r); }
  return o;
}
const masteryTitle = r => { let t = null; for (const [n, name] of MASTERY_TITLES) if (r >= n) t = name; return t; };
