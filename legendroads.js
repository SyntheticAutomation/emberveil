/* =====================================================================
   EMBERVEIL — Legendary roads
   A Legendary commander doesn't walk the same road as everyone else:
   - every stop on their roads gives half as much again (×1.5);
   - each of their roads has its own name and its own Summit: twice the usual Summit,
     plus a gift of their own;
   - on the Harvest Road, the stops that fight battles become gathering stops, and the
     road brings the Bonus haul (a chance a trip brings home half as much again).
   Talent ids and point costs are unchanged, so saved builds keep working.
   ===================================================================== */
const LEG_MUL = 1.5, LEG_SUMMIT = 2;
// id: { road: [road name, summit name, summit words, the summit's own gift] }
const LEG_ROADS = {
  leofric: { vanguard: ['The Road of the Undimmed Crown', 'The Crown Unbroken', 'The first king held the gate alone. He has not forgotten how.', 'ward 12, morale 10'],
    warlord: ["The Dawnbringer's Muster", 'Dawn over the Reach', 'Every banner in the Reach turns toward him at sunrise.', 'pair 12, atk 4'],
    mystic: ["The Returned King's Rite", 'The King Beyond the Ash', 'He came back from legend, and brought some of it with him.', 'skill 10, laststand 10'] },
  temurek: { cavalry: ['The Steppefire Ride', 'Ten Thousand Hooves', 'The grass burns behind him and grows back greener.', 'opener 14, march 6'],
    warlord: ["The Khan's Kurultai", 'The Summer of Fire', 'One summer, every clan. No one has done it since.', 'pair 12, mixed 4'],
    skirmish: ['The Burning Grass', 'Wildfire on the Steppe', 'You do not fight a grass fire. You run from it.', 'camp 12, loot 12'] },
  branwen: { marksman: ['The Silver Bough Road', 'The Silver Volley', 'Her arrows are cut from the silver tree, and they fly true.', 'archer_atk 8, opener 8'],
    mystic: ['The Rite of the White Bough', 'The Tree That Answers', 'Stand beside her an hour and a silver tree grows. Stand longer and it shelters you.', 'skill 10, mend 8'],
    steward: ['The Silver Orchard', 'Silver Boughs Bending', 'The silver trees fruit in every season.', 'gather 8, haul 8'] },
  kassandra: { siegecraft: ['The Road of Foretold Walls', 'The City That Fell on Time', 'She knew the day the wall would fall, and brought the engines a day early.', 'city 12, early 1'],
    mystic: ["The Seer's Road", 'The Foreseen Hour', 'Nothing surprises her. That is the problem for everyone else.', 'skill 10, counter 8'],
    warlord: ['The Arranged Fall', 'Three Cities, Two Arranged', 'She did not merely foresee it.', 'atk 5, fort 10'] },
  asdis: { siegecraft: ['The Road of the Hold-Stones', 'A Mountain Made of Stones', 'A stone from every hold, and every one a battering ram.', 'city 12, siege_atk 6'],
    vanguard: ['The Mountainheart Wall', 'The Heart That Holds', 'The holds do not fall while she stands in the gate.', 'ward 12, hp 5'],
    warlord: ['The Council of Holds', 'Every Hold Answers', 'When she calls, every hold marches.', 'pair 10, morale 12'] },
  inti: { starward: ['The Sun-Lance Road', 'Diplomacy by Sunlight', 'He fires suns between the stars and calls it diplomacy.', 'fleet 14, opener 6'],
    siegecraft: ['The Solar Engines', 'The Sun Breaks the Wall', 'No wall was built to stand in the heart of a sun.', 'city 12, siege_atk 6'],
    mystic: ['The Rite of the Inner Sun', 'Noon Without End', 'Where he stands it is always noon.', 'skill 10, hp 5'] },
  meera: { starward: ['The Light-Year Road', 'The Verdict Across the Stars', 'Her messages arrive before the fleets do, and so do her verdicts.', 'fleet 14, march 6'],
    marksman: ["The Messenger's Bow", 'The Arrow Across Light-Years', 'She has never missed. She has occasionally been early.', 'archer_atk 8, opener 8'],
    mystic: ['The Voice of the Sky', 'When the Sky Speaks', 'The sky speaks through her. It is rarely kind to her enemies.', 'skill 10, early 1'] },
  octavia: { warlord: ['The Imperial Road', 'The Empire Reborn', 'She lost one empire. She is building the next, march by march.', 'pair 12, atk 4'],
    vanguard: ["The Legion's Line", 'The Last Legion', 'The last legion of a fallen empire does not break twice.', 'formation 10, def 4'],
    steward: ['The Imperial Granaries', 'Bread for an Empire', 'Empires are fed before they are fought for.', 'load 10, haul 8'] },
  aelfric: { vanguard: ["The First Spear's Road", 'The Spear That Leads', 'Every battle the Reach has won began with his spear.', 'spear_atk 8, opener 8'],
    warlord: ['The First Muster', 'The Reach Behind Him', 'Where the first spear goes, the Reach follows.', 'pair 12, morale 8'],
    cavalry: ['The Lance of Dawn', 'The Dawn Charge', 'At dawn even the horses follow his spear.', 'opener 14, rider_atk 5'] },
  eadgyth: { mystic: ['The Burning Isle Rite', 'The Isle Still Burns', 'She carries the last fire of the Burning Isle. It has not gone out.', 'skill 12, vengeance 3'],
    marksman: ["The Ember Queen's Archers", 'Arrows from the Pyre', 'Every arrow is lit from the same fire.', 'archer_atk 8, secondwind 8'],
    warlord: ['The Queen in Exile', 'A Crown of Embers', 'An island burned. Its queen did not.', 'atk 5, laststand 10'] },
  sigeweard: { vanguard: ["The Gatekeeper's Road", 'Thirty Winters at the Gate', 'Thirty winters, and the gate never opened without his word.', 'ward 14, formation 6'],
    siegecraft: ['The Gate Engines', 'The Gate Turned Outward', 'He knows how gates fall. He has been studying it for thirty years.', 'fort 14, city 6'],
    warlord: ["The Warden's Watch", 'The One Who Stayed', 'Everyone else left. He stayed, and so did the Reach.', 'morale 14, def 3'] },
  aethelric: { cavalry: ["The Far-Rider's Road", 'Every Road in a Season', 'He has ridden every road in the Reach, and knows which ones are short.', 'march 10, opener 8'],
    steward: ['The Long Roads Home', 'The Mapped Reach', 'He knows the road to every deposit, and a shorter one back.', 'march 6, haul 10'],
    skirmish: ['The Unmapped Ways', 'Roads Nobody Knew', 'He found the roads nobody knew. The enemy still does not know them.', 'camp 12, outnum 8'] },
  tengri: { mystic: ['The Eternal Sky Rite', 'The Sky Answers', 'When the sky speaks, he listens. So does everyone else.', 'skill 12, morale 8'],
    marksman: ['The Sky-Bow Road', 'Arrows from a Clear Sky', 'The arrows fall out of an empty blue sky.', 'archer_atk 8, opener 8'],
    warlord: ["The Dominion's Voice", 'All the Dominion Listens', 'When he speaks, the Dominion listens.', 'pair 12, atk 4'] },
  ulagchi: { cavalry: ['The Relay Road', 'A Message Across the Dominion', 'Fresh horses at every station; nothing rides faster.', 'march 12, opener 6'],
    steward: ['The Thousand Stations', 'The Road That Carries Everything', 'Every station on her road keeps a full storehouse.', 'load 10, haul 8'],
    skirmish: ['The Road Riders', 'Riders of the Thousand Roads', 'Her riders strike one station and are three away by dusk.', 'camp 12, march 5'] },
  asena: { warlord: ["The Wolfmother's Road", 'Every Clan Her Children', 'Every clan of the grey wolf answers to its mother.', 'pair 12, morale 8'],
    mystic: ['The Grey Wolf Rite', 'The Howl of the Clans', 'The howl comes from every hill at once.', 'skill 10, vengeance 3'],
    cavalry: ['The Wolf Run', 'The Pack Rides', 'The pack never runs in a straight line, and never stops.', 'opener 12, flank 8'] },
  gwenhwyfar: { warlord: ["The Green Queen's Road", 'The Crowned Exception', 'The Concord crowns no kings. It made one exception.', 'pair 12, def 3'],
    mystic: ['The Rite of the Green Crown', 'The Living Crown', 'Her crown is still growing.', 'skill 10, mend 8'],
    steward: ["The Queen's Meadows", 'The Green Abundance', 'The Concord eats well while she reigns.', 'gather 10, haul 8'] },
  cernach: { cavalry: ['The Stag Road', 'The Horned Charge', 'The stag does not go around the hunter.', 'opener 14, rider_atk 5'],
    mystic: ['The Deep Forest Rite', 'Born of the Deep Wood', 'The deep forest remembers him, and lends him its strength.', 'skill 10, hills 8'],
    skirmish: ['The Hunter Hunted', 'The Forest Closes', 'Follow him into the forest and you do not come out.', 'camp 12, opener 6'] },
  rhiannon: { cavalry: ["The White Mare's Road", 'Never Hurried, Never Caught', 'Her mare never seems to hurry, and is never caught.', 'march 10, outnum 8'],
    steward: ["The White Mare's Burden", 'The Mare Carries All', 'The white mare carries twice what a cart can, and never tires.', 'load 12, haul 8'],
    marksman: ["The Mounted Archer's Road", 'Arrows from the Saddle', 'She looses as she rides, and rides on.', 'archer_atk 8, march 5'] },
  simorgh: { mystic: ['The Rite of the Great Bird', 'The Many-Coloured Wing', 'Her feathers heal any wound; her wings cover the whole host.', 'skill 10, mend 10'],
    steward: ['The Nest of Plenty', 'The Many-Coloured Harvest', "The great bird's nest was never empty. Neither are her wagons.", 'gather 8, haul 10, mend 6'],
    marksman: ['The Feather Volley', 'Feathers Like Arrows', 'Each feather she looses heals a friend or finds a foe.', 'archer_atk 8, mend 6'] },
  alexios: { warlord: ["The Strategos' Road", 'The Battle He Chose', 'He has never lost a battle he chose to fight.', 'atk 5, pair 10'],
    cavalry: ['The Thunderhelm Charge', 'Thunder on the Flank', 'The charge comes from the side you were not watching.', 'flank 12, opener 8'],
    vanguard: ['The Covenant Line', 'The Line That Chooses', 'He picks the ground; the line does the rest.', 'formation 10, def 4'] },
  roshanak: { marksman: ['The Sunbeam Road', 'Arrows of Noon', 'Her arrows come out of the sun. Nobody sees them.', 'archer_atk 8, opener 8'],
    mystic: ['The Sun Throne Rite', 'Chosen by the Throne', 'The throne chose her. It chose well.', 'skill 12, morale 6'],
    warlord: ["The Throne's Daughter", 'Brothers Still Arguing', 'Her brothers are still arguing. She is already marching.', 'atk 5, early 1'] },
  hrafnhildur: { mystic: ['The One-Eyed Rite', 'The Bargain of the Eye', 'One eye for all the wisdom in the holds. A bargain.', 'skill 12, counter 8'],
    warlord: ["The Oracle's Council", 'The Holds Take Counsel', 'Every hold-king asks her before they march.', 'pair 12, morale 6'],
    marksman: ['The Raven Archers', 'The Eye That Aims', 'She aims with the eye she has left. It is enough.', 'archer_atk 8, secondwind 8'] },
  bjarnolf: { vanguard: ["The Bear's Road", 'The Bear in the Gate', 'Wake the bear in the gate. See what happens.', 'hp 6, laststand 12'],
    warlord: ['The High Holds Muster', 'Lord of the High Holds', 'The high holds march when the bear roars.', 'morale 12, atk 4'],
    siegecraft: ["The Bear's Engines", 'The Mauling of Walls', 'On bad days he does not need the engines.', 'city 12, vengeance 3'] },
  mairi: { cavalry: ['The Storm Ride', 'The Storm She Leads', 'The highland storm follows her. Sometimes she leads it.', 'opener 12, highland 10'],
    mystic: ['The Thunderglen Rite', 'Thunder in the Glen', 'The glen thunders when she calls.', 'skill 10, highland 8'],
    warlord: ["The Highland Queen's Road", 'Queen of the Storm', 'Every clan in the highlands rides with the storm.', 'pair 10, morale 8'] },
  stigandr: { siegecraft: ['The Deep Engines', 'The Mountain Gives Way', 'He knows every vein beneath the walls too.', 'city 12, fort 6'],
    steward: ['The Road Under the Mountain', 'The Mountain Gives Freely', 'The mountain gives him what it hides from everyone else.', 'gather 10, haul 10'],
    vanguard: ["The Hold-King's Wall", 'King Under the Mountain', 'Nobody has taken a hold he defended.', 'ward 12, def 3'] },
  hikari: { starward: ['The First Light Road', 'Dawn Over Every Station', 'The first light on every station is called by her name.', 'fleet 14, opener 6'],
    mystic: ['The Dawn Rite', 'The Light Before the Battle', 'The battle begins at dawn, and dawn belongs to her.', 'skill 10, early 1'],
    warlord: ['The Frontier Empress', 'Empress of the Frontier', 'Every station flies her colours.', 'pair 12, atk 4'] },
  makena: { vanguard: ['The Starshield Road', 'Five Stations, None Fallen', 'She holds all five. None has ever fallen.', 'ward 12, formation 6'],
    starward: ['The Station Guard', 'The Shield Among the Stars', 'Her shield stretches between the stations.', 'fleet 12, def 3'],
    warlord: ["The Warden's Command", 'Five Garrisons, One Word', 'One word from her and five garrisons move.', 'pair 10, morale 8'] },
  pachak: { starward: ['The Sea-Foam Road', 'Out of the Foam, Into the Stars', 'He walked out of the sea and kept going.', 'fleet 12, march 6'],
    cavalry: ['The Tide Ride', 'The Tide Comes In', 'Nothing stops the tide. It only comes back.', 'secondwind 12, opener 6'],
    mystic: ['The Foam Rite', 'Salt and Starlight', 'The sea taught him patience; the stars taught him the rest.', 'skill 10, mend 6'] },
  vikram: { siegecraft: ['The Thunderbolt Road', 'The Bolt That Breaks Gates', 'Any gate, any wall, any hull.', 'city 14, opener 6'],
    starward: ['The Storm Among Stars', 'Thunder Without Air', 'Thunder should not sound in the void. His does.', 'fleet 12, opener 6'],
    warlord: ['The Vajra Lord', 'Lord of the Thunderbolt', 'Armies part where his bolt is raised.', 'atk 5, morale 8'] },
  romulia: { warlord: ["The Founder's Road", 'The City on the Hill', 'Raised by wolves; founded a city; still arguing about the rest.', 'pair 12, atk 4'],
    vanguard: ['The First Wall', 'The Wall She Marked', 'She marked the walls with her spear before they were built.', 'ward 12, formation 6'],
    steward: ['The Founding Harvest', 'Bread for a New City', 'A city needs grain before it needs walls.', 'gather 8, load 8, haul 6'] },
  adigun: { siegecraft: ['The Ironway', 'The Road Through Everything', 'Forests, mountains, walls: he clears them all the same way.', 'city 12, march 4'],
    vanguard: ["The Road-Clearer's Line", 'The Line That Clears', 'His line moves forward like a road being laid.', 'spear_atk 6, formation 6'],
    warlord: ['The Iron Muster', 'Iron Road, Iron Will', 'Everyone who marches the ironway arrives.', 'pair 10, morale 8'] },
  kullervo: { cavalry: ['The Stormborn Ride', 'Born in the Storm', 'Born in a storm, he rides like one.', 'opener 12, vengeance 3'],
    skirmish: ['The Unbound Road', 'Very Hard to Stop', 'He fights on long after the wise would have fallen.', 'laststand 14, camp 8'],
    warlord: ['The Sword Unbound', 'Raised in a War', 'War raised him. He learned everything it had to teach.', 'atk 5, vengeance 3'] },
  ayomide: { mystic: ['The Sweet Waters Rite', 'The Rivers Run Sweet', 'Where she walks the rivers run sweet, and the wounded drink.', 'skill 10, mend 10'],
    steward: ['The Golden Fields', 'The Fields Grow Gold', 'Where she walks the fields grow gold, and her carts bring it home.', 'gather 12, haul 8'],
    marksman: ['The River Archers', 'Arrows from the Reeds', 'The river hides her archers until it is too late.', 'archer_atk 8, opener 6'] },
  janus: { vanguard: ['The Road of Doors', 'The Door That Holds', 'He watches every door. None opens without his leave.', 'ward 12, counter 8'],
    skirmish: ['The Two-Faced Road', 'Both Ways at Once', 'He looks both ways and is ready for both.', 'outnum 12, opener 6'],
    mystic: ['The Rite of Thresholds', 'Every Door, Every Road', 'Every threshold is his, and every road through it.', 'skill 10, counter 8'] },
};
// the Legendary Harvest Road: battle stops become gathering stops (same ranks, same place on the road)
const LEG_HARVEST = {
  'Wagon Laager': ['Laden Return', 'load 2.5'], 'Maximum Effort': ['Rich Seams', 'haul 6'], 'Camp Cooks': ['Sharp Eyes', 'haul 2'],
  'Circle the Carts': ['Lucky Wagons', 'haul 2'], 'Caravan Guards': ['Caravan Hands', 'gather 1.5'], 'Spoils of the Road': ['Finds of the Road', 'haul 8'],
  'Quiet Courage': ['Quick Hands', 'gather 3'], 'Road Warden': ['Deep Seams', 'haul 8'],
  'Hold the Wagons': ['Hold the Seam', 'gather 10'], 'Abandon the Wagons': ['Take It All', 'load 12, haul 4'], 'Field Kitchens': ['Field Kitchens', 'gather 2.5'],
  'Stout Porters': ['Stout Porters', 'load 1.5'], 'Wagon Counter': ['Second Pass', 'haul 2'],
  'Keeper of the Keep': ['Keeper of the Granaries', 'gather 10, load 6'], 'Caravan Formation': ['Caravan Rhythm', 'gather 2.5'], 'Well Fed': ['Well Fed', 'load 1.5'],
  'Merchant Prince': ['Merchant Prince', 'haul 10, load 6'], 'Hearty Morale': ['Bountiful Luck', 'haul 2'],
  'Guarded Fields': ['Gleaned Fields', 'haul 1.5'], 'Home Guard': ['Home Granaries', 'gather 12'], 'Safe Roads': ['Safe Roads', 'load 3'],
  'Lord of Granaries': ['Lord of Granaries', 'haul 10, load 6'], 'Watchful Drovers': ['Watchful Drovers', 'haul 1.5'],
  'Guard Every Gate': ['Find Every Seam', 'haul 10, gather 6'], 'Fair Weather': ['Fair Weather', 'gather 4'], 'Crown of Markets': ['Crown of Markets', 'haul 12, xp 10'],
  'The Wealth of the Realm': ['The Wealth of the Realm', 'gather 16, haul 8'], 'Phoenix Granary': ['Phoenix Granary', 'load 18, haul 8'], 'Endless Harvest': ['Endless Harvest', 'gather 12, load 12'],
};
const legFlag = k => ROUND_KEYS.has(k) || k.startsWith('ks_') || k.startsWith('myth_');
function legendTree(d, arch, base) {
  const P = (LEG_ROADS[d.id] || {})[arch];
  return base.map(n => {
    const m = { ...n, fx: { ...n.fx }, leg: true };
    const sw = arch === 'steward' && LEG_HARVEST[n.name];
    if (sw) { m.fx = parseFx(sw[1], ACT_SCALE[Math.min(ACT_SCALE.length - 1, n.act)]); m.name = sw[0]; m.legSwap = true; if (n.myth) m.flavor = 'Legendary Harvest Road: in place of a battle mechanic, a harvest no other road gives.'; }
    if (n.summit) {
      for (const k in m.fx) if (!legFlag(k)) m.fx[k] = +(m.fx[k] * LEG_SUMMIT).toFixed(5);
      if (P) { m.name = P[1]; m.flavor = P[2]; const g = parseFx(P[3]); for (const k in g) m.fx[k] = +((m.fx[k] || 0) + g[k]).toFixed(5); }
      m.legSummit = true; return m;
    }
    for (const k in m.fx) if (!legFlag(k)) m.fx[k] = +(m.fx[k] * LEG_MUL).toFixed(5);
    return m;
  });
}
// the road as a commander sees it: their own name and summit for a Legendary
function journeyOf(id, arch) {
  const J = JOURNEY[arch], d = id && cmdDef(id); if (!J || !d || d.rarity !== 4) return J;
  const P = (LEG_ROADS[d.id] || {})[arch];
  return { ...J, title: P ? P[0] : J.title, summitName: P ? P[1] : J.summitName, legend: true, baseTitle: J.title };
}
const LEG_NOTE = 'Legendary road: every stop gives half as much again, and the Summit is twice as strong with a gift of their own.';
const LEG_NOTE_H = ' On their Harvest Road the battle stops become gathering stops, with the Bonus haul.';
