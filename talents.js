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
  xp: 'Commander XP', mend: 'More of your fallen are wounded, not killed', ward: 'Defense when leading the defense of Aurelholt',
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
const JOURNEY = {
  vanguard: { title: "The Shieldbearer's Road", acts: ['The Muster Field', 'The Narrow Pass', 'The Unbroken Gate'], env: ['meadow', 'pass', 'gate', 'summit'], summitName: 'The Unbroken Gate', steps: [
    tW('Tempered Shields', 'spear_def', .02, 3, 'Oak and iron, hammered until they ring true.'), tW('Steady Ranks', 'hp', .012, 3, 'No one steps back alone.'),
    [tX('Hold the Pass', { outnum: .12, highland: .05 }, 'Delaying actions and narrow places: a small host made mighty.'), tX('Shield Brothers', { pair: .12, mixed: .03 }, 'Fight beside others: your partner fights harder beside you.')],
    tT('Shieldwall Formation', 'formation', .03, 3, 'Lock shields. Hold the line together, or not at all.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Last Bastion', { pMul: 1.35, later: true }, 'Waits until the very brink, then refuses to give an inch.'), tE('Unyielding Formation', { pMul: .72, dur: 2, sooner: true }, 'Holds earlier and longer, a little less firmly.'), tE('Vengeful Guard', { extra: { fx: 'burst', p: .25 } }, 'Every blocked blow is answered.')] },
    [tX('Sustained Defense', { secondwind: .1, morale: .2 }, 'Built to hold for days.'), tX('Emergency Defense', { laststand: .16, reinforce: .1 }, 'Built for the moment everything goes wrong.')],
    tW('Phalanx Doctrine', 'spear_def', .015, 5, 'A hedge of spears no horse will cross.'),
    [tK('The Unbroken Oath', 'ks_unbroken', 'Once, when the line should break, it does not.'), tK('Immovable Fortress', 'ks_fortress', 'Let them come. Let them all come.')],
    [tX('Warden of the Keep', { ward: .15, fort: .08 }, 'Home ground, home walls, home oath.'), tX('Field Surgeons', { mend: .12, morale: .1 }, 'Bandages travel with the banners.')],
    tS('Shield of the Reach', { def: .06, hp: .06 }, 'Songs say the gate never fell. The songs are right.')] },
  marksman: { title: "The Hunter's Trail", acts: ["Fletcher's Glade", 'The High Ridge', "Hawk's Eyrie"], env: ['forest', 'ridge', 'storm', 'summit'], summitName: 'The Last Volley', steps: [
    tW('Fletching', 'archer_atk', .02, 3, 'Grey goose, straight shaft, true flight.'), tW('Keen Sight', 'atk', .01, 3, 'See the twitch before the charge.'),
    [tX('Opening Volley', { opener: .14 }, 'The first arrows decide the day.'), tX('Patient Aim', { secondwind: .12, morale: .1 }, 'Wait for the gap. It comes.')],
    tT('Return Volley', 'counter', .05, 3, 'They strike; we answer before they reload.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Overdraw', { pMul: 1.4 }, 'Every string pulled to breaking.'), tE('Volley Echo', { again: 2 }, 'A second flight, two rounds later, half as heavy.'), tE('Pinning Fire', { extra: { fx: 'weaken', p: .12, dur: 2 } }, 'They cannot advance into the rain.')] },
    [tX('High Ground', { hills: .1, highland: .06 }, 'Archers love a slope.'), tX('Open Field', { plains: .1, flank: .06 }, 'Space to shoot, and space to move.')],
    tW('Volley Craft', 'archer_atk', .015, 5, 'A thousand bows, one breath.'),
    tK('The Long War', 'ks_longwar', 'Arrows run out. Patience does not.'),
    [tX('Combined Arms', { mixed: .04, pair: .08 }, 'Arrows sing louder over a wall of spears.'), tX('Lone Hunter', { solo: .1, camp: .08 }, 'Better alone, in the deep woods.')],
    tS('Ember Barrage', { archer_atk: .1, atk: .04 }, 'The sky catches fire and does not go out.')] },
  cavalry: { title: 'The Open Steppe', acts: ['The Horse Fair', 'The Long Ride', 'Thunder Plain'], env: ['steppe', 'ridge', 'storm', 'summit'], summitName: 'The Horizon', steps: [
    tW('Spur and Saddle', 'rider_atk', .02, 3, 'A good horse knows the way to the fight.'), tW('Fleet Hooves', 'march', .02, 3, 'Dust on the road, then nothing.'),
    [tX('Thundering Charge', { opener: .16 }, 'The ground shakes before the lances land.'), tX("Outriders' Pace", { march: .1, flank: .06 }, 'Arrive before the rumour does.')],
    tT('Wheel and Counter', 'counter', .06, 3, 'Let them commit, then hit the flank they forgot.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Trampling Charge', { pMul: 1.45 }, 'Through them, not around them.'), tE('Second Pass', { again: 2 }, 'Wheel about and ride through again.'), tE('Scattering Charge', { extra: { fx: 'weaken', p: .15, dur: 2 } }, 'Broken ranks do not strike back.')] },
    [tX('Open Plains', { plains: .12 }, 'Room to run is room to win.'), tX('Mobility over Formation', { march: .08, vengeance: .03 }, 'Never where they braced.')],
    tW('Charge Doctrine', 'rider_atk', .015, 5, 'Wedge, wheel, wedge again.'),
    tK('Hammerfall', 'ks_hammer', 'One blow. Make it count.'),
    [tX('Raiders', { loot: .25, camp: .08 }, 'Fast in, faster out, saddlebags full.'), tX('Mixed Host', { mixed: .04, pair: .08 }, 'Spears hold them, riders break them.')],
    tS('Lightning Raid', { rider_atk: .08, march: .08 }, 'Seen at dawn on one border, at dusk on the other.')] },
  siegecraft: { title: "The Engineer's Road", acts: ['The Workshop', "The Sapper's Trench", 'The Wall of Fire'], env: ['forge', 'camp', 'gate', 'summit'], summitName: 'The Breach', steps: [
    tW('Pitch and Powder', 'siege_atk', .02, 3, 'Mind the sparks.'), tW('Ram Crews', 'city', .02, 3, 'Heave. Heave. HEAVE.'),
    [tX('Siege Specialist', { fort: .12, city: .04 }, 'Walls are just slow enemies.'), tX('Field Artillery', { plains: .08, hills: .06 }, 'Engines that fight in the open too.')],
    tT('Fortified Batteries', 'fort', .03, 3, 'Earthworks first, engines second.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Greek Fire', { pMul: 1.4 }, 'It burns on water. It burns on stone.'), tE('Rolling Barrage', { again: 2 }, 'Reload, re-aim, fire again.'), tE('Shattering Shot', { extra: { fx: 'weaken', p: .15, dur: 2 } }, 'Their towers fall silent.')] },
    [tX('Plunderers', { loot: .25 }, 'What the walls guarded, the wagons carry.'), tX('Engine Wrights', { mend: .1, reinforce: .08 }, 'Every crew comes home, even if limping.')],
    tW('Molten Shot', 'siege_atk', .015, 5, 'Glowing iron, arcing high.'),
    tK("Wallbreaker's Creed", 'ks_siege', 'Built for one purpose.'),
    [tX('Escorted Engines', { mixed: .04, pair: .08 }, 'Spears guard the trebuchets.'), tX('Last Barrage', { laststand: .14 }, 'Fire everything before they reach us.')],
    tS('The Breach', { city: .12, siege_atk: .06 }, 'No wall is a promise. Only a delay.')] },
  warlord: { title: "The Conqueror's March", acts: ['The War Camp', 'Banner Hill', 'The Crown Field'], env: ['camp', 'ridge', 'throne', 'summit'], summitName: 'The Throne of Ash', steps: [
    tW('Battle Cry', 'atk', .012, 3, 'One voice, then ten thousand.'), tW('Iron Will', 'def', .012, 3, 'The host takes its courage from the front.'),
    [tX('Offensive Burst', { opener: .12, flank: .05 }, 'Win in the first hour.'), tX('Prolonged Attrition', { secondwind: .12, morale: .15 }, 'Win by still standing.')],
    tT('Disciplined Ranks', 'formation', .025, 3, 'Scars teach what drills cannot: keep your place.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Thunderous Command', { pMul: 1.35 }, 'Heard over the din of any field.'), tE('Unending Drums', { dur: 2 }, 'The beat never stops.'), tE('Rallying Banner', { morale: 25 }, 'Where the banner stands, the host stands.')] },
    [tX('Glory Seeker', { xp: .3, loot: .1 }, 'Every battle is a lesson, every lesson a legend.'), tX('Iron Discipline', { morale: .25, def: .03 }, 'No one runs. No one.')],
    tW("Conqueror's Drill", 'atk', .01, 5, 'Discipline is a weapon that never dulls.'),
    tK('The Vengeful Host', 'ks_vengeful', 'Every fallen friend sharpens a blade.'),
    [tX('Combined Arms', { mixed: .04, pair: .1 }, 'Every kind of soldier, every kind of victory.'), tX('Never Yield', { outnum: .14, solo: .05 }, 'Count the dead after. Not before.')],
    tS('Conqueror', { atk: .06, def: .04, hp: .04 }, 'Crowns kneel to the one who never did.')] },
  skirmish: { title: 'The Shadow Road', acts: ['The Hedge Paths', 'Ambush Wood', 'Ghost Valley'], env: ['forest', 'shadow', 'storm', 'summit'], summitName: 'The Vanishing', steps: [
    tW('Quick Blades', 'atk', .012, 3, 'Strike before the thought finishes.'), tW('Light Packs', 'march', .02, 3, 'Carry less, arrive sooner.'),
    [tX('Ambush', { opener: .18 }, 'They never saw the first arrow, or the second.'), tX('Ghost Step', { laststand: .14, morale: .1 }, 'Hurt them and they vanish into the trees.')],
    tT('Harrying Counter', 'counter', .05, 3, 'Sting, retreat, sting again.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Deeper Cuts', { pMul: 1.4 }, 'Aim for the gaps in the armour.'), tE('Strike Twice', { again: 2 }, 'Back again before they bandage the first.'), tE('Smoke and Mirrors', { extra: { fx: 'guard', p: .15, dur: 2 } }, 'Gone before the counter lands.')] },
    [tX('Independent Operations', { solo: .12, march: .05 }, 'No one to wait for.'), tX('Screening Force', { pair: .12, flank: .05 }, "Be the partner's eyes and knives.")],
    tW('Hit and Run', 'atk', .01, 5, 'Never the same place twice.'),
    tK('Ghost Army', 'ks_ghost', 'Count them. Count again. They are gone.'),
    [tX('Bandit-Hunter', { camp: .14, loot: .1 }, 'It takes a shadow to catch a thief.'), tX('First to Move', { early: 1, cd: 1 }, 'Strike while they are still forming up.')],
    tS('Swift Blades', { atk: .06, march: .08 }, 'Gone before the dust settles.')] },
  steward: { title: 'The Harvest Road', acts: ['The Village Green', 'The Granary', 'The Golden Fields'], env: ['meadow', 'fields', 'fields', 'summit'], summitName: 'The Bountiful Hills', steps: [
    tW('Bountiful Hands', 'gather', .03, 3, 'Many hands, light work, full baskets.'), tW('Pack Mules', 'load', .03, 3, 'Stubborn, tireless, beloved.'),
    [tX('Swift Harvest', { gather: .12 }, 'Gather before the weather turns.'), tX('Deep Wagons', { load: .12 }, 'Bigger wheels, wider beds, fuller roads home.')],
    tT('Wagon Laager', 'formation', .025, 3, 'Circle the wagons. Every caravan comes home.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Abundance', { pMul: 1.4 }, 'There is always a little more.'), tE('Steady Supply', { dur: 2, again: 3 }, 'Slow and certain.'), tE('Hearty Meals', { morale: 25 }, 'An army marches on its stomach.')] },
    [tX('Resource Conservation', { mend: .14, reinforce: .08 }, 'Bring everyone home.'), tX('Maximum Effort', { atk: .05, opener: .06 }, 'Spend what you must.')],
    tW('Golden Granary', 'load', .02, 5, 'Fill it, and fill it again.'),
    tK('Supply Lines', 'ks_supply', 'The wagons always get through.'),
    [tX('Keeper of the Keep', { ward: .15, fort: .06 }, 'The steward guards the store, and the city with it.'), tX("Apprentice's Ledger", { xp: .25, gather: .05 }, 'Count everything. Learn from all of it.')],
    tS('The Bountiful', { gather: .12, load: .12 }, 'Where the steward walks, the land gives freely.')] },
  mystic: { title: 'The Ember Path', acts: ['The Candle Shrine', 'The Veil', 'The Starwell'], env: ['shrine', 'shadow', 'void', 'summit'], summitName: 'The Phoenix Rite', steps: [
    tW('Ember Ward', 'hp', .012, 3, 'A small flame, held close.'), tW('Inner Fire', 'skill', .02, 3, 'Breathe in ash, breathe out light.'),
    [tX('Foresight', { opener: .12, early: 1 }, 'Strike where they will be.'), tX('Veil of Ash', { laststand: .16 }, 'When the host falters, the smoke rises.')],
    tT('Retribution', 'counter', .05, 3, 'Borrowed from the sky, returned with interest.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Kindled', { pMul: 1.4 }, 'Hotter, brighter.'), tE('Lingering Flame', { dur: 2, again: 3 }, 'It burns a while longer.'), tE('Searing Light', { extra: { fx: 'weaken', p: .14, dur: 2 } }, 'They cannot look straight at it.')] },
    [tX('Mending Light', { mend: .14, morale: .15 }, 'The wounded wake, warm and alive.'), tX('Quickened Rites', { cd: 1, skill: .04 }, 'The fire answers faster every time it is called.')],
    tW('Rites of Embers', 'skill', .015, 5, 'Old words, older fires.'),
    tK('The Last Stand', 'ks_laststand', 'Brightest just before it goes out.'),
    [tX('Undying Flame', { secondwind: .14 }, 'Burn longer than they can.'), tX('Ward of Embers', { ward: .16, fort: .06 }, 'A ring of fire around home.')],
    tS('Phoenix Rite', { skill: .1, hp: .06 }, 'From the ash, brighter.')] },
  starward: { title: 'The Star Road', acts: ['The Launch Field', 'The Black Between', 'The Nebula Gate'], env: ['ridge', 'void', 'void', 'summit'], summitName: 'Supernova', steps: [
    tW('Navigator', 'fleet', .02, 3, 'Stars are just signposts, far apart.'), tW('Swift Course', 'march', .02, 3, 'The shortest line between two worlds.'),
    [tX('Warp Strike', { opener: .14 }, 'Arrive mid-swing.'), tX('Star Shield', { laststand: .14, morale: .1 }, 'Raise the shields. All of them.')],
    tT('Point Defense', 'formation', .025, 3, 'Every hull covers its neighbour.'),
    { cls: 'evolution', name: 'Evolution', options: [tE('Focused Lance', { pMul: 1.4 }, 'All power to the lance.'), tE('Jump Calculus', { again: 2 }, 'Spin up before the last shot cools.'), tE('Ion Storm', { extra: { fx: 'weaken', p: .14, dur: 2 } }, 'Their instruments go dark.')] },
    [tX('Salvagers', { loot: .25 }, "One wreck is another fleet's parts."), tX('Star Charts', { xp: .25, march: .05 }, 'Map everything. Remember all of it.')],
    tW('Fleet Doctrine', 'fleet', .015, 5, 'Formation is survival.'),
    tK('Tempo', 'ks_tempo', 'Fire first. Fire again.'),
    [tX('Nebula Cloak', { outnum: .14 }, 'Hidden in the dust, the few become many.'), tX('Comet Fall', { secondwind: .12 }, 'The longer the fall, the harder the strike.')],
    tS('Supernova', { fleet: .1, atk: .04 }, 'For one moment, brighter than a galaxy.')] },
};
const MASTERY_KEY = { vanguard: 'spear_def', marksman: 'archer_atk', cavalry: 'rider_atk', siegecraft: 'city', warlord: 'atk', skirmish: 'atk', steward: 'gather', mystic: 'skill', starward: 'fleet' };
const MASTERY_TITLES = [[10, 'Adept'], [25, 'Master'], [50, 'Grandmaster'], [99, 'Legend of the Road']];
// mastery: each rank is worth a little less than the one before (the 25th rank gives half as much as the 1st)
const masteryValue = (base, r) => { let v = 0; for (let i = 0; i < r; i++) v += base / (1 + i / 25); return v; };

function cmdTree(arch) {
  const J = JOURNEY[arch], nodes = [];
  J.steps.forEach((st, i) => {
    const act = i < 3 ? 0 : i < 6 ? 1 : i < 9 ? 2 : 3;
    if (Array.isArray(st)) st.forEach((o, j) => nodes.push({ ...o, id: `${arch}${i}${'ab'[j]}`, step: i, act, fork: true }));
    else if (st.cls === 'evolution') st.options.forEach((o, j) => nodes.push({ cls: 'evolution', name: o.name, flavor: o.flavor, mod: o.mod, fx: {}, max: 1, id: `${arch}${i}${'abc'[j]}`, step: i, act, fork: true, evo: true }));
    else nodes.push({ ...st, id: `${arch}${i}`, step: i, act, summit: st.cls === 'summit' });
  });
  const mk = MASTERY_KEY[arch];
  nodes.push({ cls: 'mastery', id: `${arch}M`, step: 10, act: 3, name: 'Mastery', fx: { [mk]: mk === 'gather' || mk === 'skill' ? .006 : .004 }, max: 99, mastery: true, flavor: 'The road goes on. So do you.' });
  return nodes;
}
const CMD_TREES = Object.fromEntries(Object.keys(ARCH).map(a => [a, cmdTree(a)]));
const TALENT_V = 3;
// rarity viability: lower rarities start with more points, learn faster, and focus harder on their one road
const RARITY_EDGE = [{ start: 8, xp: 1.45, focus: .15 }, { start: 6, xp: 1.3, focus: .12 }, { start: 4, xp: 1.15, focus: .05 }, { start: 2, xp: 1, focus: 0 }, { start: 2, xp: 1, focus: 0 }];
const TALENT_START = 2;
const treeSpent = (tal, arch) => CMD_TREES[arch] ? CMD_TREES[arch].reduce((s, n) => s + ((tal[arch] || {})[n.id] || 0), 0) : 0;
const talentPoints = c => { const d = cmdDef(c.id); return c.level + (c.asc || 0) + (d ? RARITY_EDGE[d.rarity].start : TALENT_START); };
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
  const spent = Object.keys(tal).reduce((s, a) => s + treeSpent(tal, a), 0); if (spent >= points) return 'No talent points left. Commanders earn one per level.';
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
  let n = 0; for (const c of G.cmds) if ((c.talV || 1) < TALENT_V) { if (Object.keys(c.tal || {}).length) n++; c.tal = {}; c.builds = []; c.respec = null; c.talV = TALENT_V; }
  for (const c of G.cmds) if (!Array.isArray(c.builds)) c.builds = []; else c.builds = c.builds.filter(Boolean);
  return n;
}
const pctTxt = v => `${(v * 100).toFixed(Math.abs(v) < .1 ? 1 : 0)}%`;
const talentText = (fx, mul = 1) => Object.entries(fx).map(([k, v]) => k === 'cd' || k === 'early' || k.startsWith('ks_') ? TKEY[k] : `${TKEY[k] || KEY_NAME[k] || k} +${pctTxt(v * mul)}`).join(' · ');
// talent keys of a commander (or of a planned build), with mastery's diminishing returns
function talentKeysOf(tal) {
  const o = {};
  for (const a in tal || {}) if (CMD_TREES[a]) for (const n of CMD_TREES[a]) { const r = tal[a][n.id] || 0; if (!r) continue; for (const k in n.fx) o[k] = (o[k] || 0) + (n.mastery ? masteryValue(n.fx[k], r) : n.fx[k] * r); }
  return o;
}
const masteryTitle = r => { let t = null; for (const [n, name] of MASTERY_TITLES) if (r >= n) t = name; return t; };
