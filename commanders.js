/* Emberveil: the commander roster. The first 60 commanders (200 more in roster2.js) across five rarities and seven
   cultures. Names borrow the sound and roots of real-world languages that fit
   each faction; every commander is an adult with their own look and story.

   Row format:
   id, name, title, faction, rarity (0 Common … 4 Legendary), troop line,
   talent trees, glyph, colour, look "skin|hair|hairColour|face|age|mark", lore, unlock */
const RARITY = [
  { id: 0, name: 'Common', col: '#e8e4da', glow: '#ffffff', skills: 1, trees: 1 },
  { id: 1, name: 'Uncommon', col: '#4fd66a', glow: '#6dff8a', skills: 2, trees: 1 },
  { id: 2, name: 'Rare', col: '#3f9bff', glow: '#62b4ff', skills: 3, trees: 2 },
  { id: 3, name: 'Epic', col: '#b463ff', glow: '#cf8cff', skills: 4, trees: 3 },
  { id: 4, name: 'Legendary', col: '#ff9a1f', glow: '#ffbb4a', skills: 5, trees: 3 },
];
const FACTIONS = {
  reach: { name: 'The Ashen Reach', lang: 'Old English and Old Norse roots', col: '#f2c14e' },
  vharr: { name: 'Vharr Dominion', lang: 'Turkic and Mongolian roots', col: '#d9534f' },
  sylvan: { name: 'Sylvan Concord', lang: 'Welsh and Irish Gaelic roots', col: '#5cbf7a' },
  dusk: { name: 'Duskmere Covenant', lang: 'Persian and Byzantine Greek roots', col: '#9b7bff' },
  iron: { name: 'Ironhollow Holds', lang: 'Icelandic and Scots roots', col: '#8fa6bf' },
  star: { name: 'Star Frontier', lang: 'Japanese, Swahili, Quechua and Hindi roots', col: '#6fd3ff' },
  wander: { name: 'Wanderers', lang: 'Latin, Yoruba and Finnish roots', col: '#d6b98c' },
};
const ROSTER = `
eadric|Eadric Sunhelm|Shield of the Hearth|reach|0|spear|vanguard|shield|#d9b36a|3|short|#5a3a22|m|30|beard|A farmer's son who held a ford against forty raiders.|start
wynn|Wynn Hallowmere|Marsh Archer|reach|0|archer|marksman|bow|#9bc46a|1|braid|#b07a3a|f|26||Can split a reed at two hundred paces, or so the taverns swear.|start
batu|Batu Kara|Dust Rider|vharr|0|rider|cavalry|horse|#c77b4a|4|tail|#120d0a|m|28|scar|Rode the salt flats for three summers without seeing a wall.|
ayla|Ayla Demir|Ironstring|vharr|0|archer|marksman|bow|#c98a5a|4|long|#1a120c|f|24||Her bowstrings are braided with iron wire; so is her patience.|
rhian|Rhian Glas|Hedgewarden|sylvan|0|archer|steward|leaf|#6fc48a|0|curls|#a0652c|f|29|freckles|Keeps the hedgerows, and everyone who hides behind them.|
cian|Cian Mac Dara|Oakspear|sylvan|0|spear|vanguard|shield|#7cae6a|1|short|#6e4224|m|33|beard|Carved his first spear from a lightning-split oak.|
darius|Darius Mehr|Gate Captain|dusk|0|spear|vanguard|shield|#8d6fd8|5|short|#120d0a|m|36|beard|Has never lost a gate, though he has lost several gatekeepers.|
eleni|Eleni Doukaina|Lamp Archer|dusk|0|archer|marksman|eye|#a68ae0|2|bun|#2a1a12|f|31||Shoots by lamplight in the narrow streets of Duskmere.|
thrainn|Thráinn Steinsson|Stonebreaker|iron|0|siege|siegecraft|hammer|#9aa7b4|0|short|#c89a5a|m|40|beard|Quarried half a mountain and wants the other half.|
ailsa|Ailsa Glencairn|Glen Scout|iron|0|archer|skirmish|bow|#8fb0c8|0|tail|#b0401e|f|27|freckles|Knows every sheep path in the Holds by name.|
haru|Haru Minase|Dock Pilot|star|0|rider|starward|star|#7fd8ff|1|short|#120d0a|m|25||Flew cargo skiffs before he could legally buy a drink.|
cassia|Cassia Valeria|Road Centurion|wander|0|spear|warlord|crown|#d6b98c|2|bun|#4a2d1a|f|35||Marches the old imperial roads for whoever pays on time.|
godric|Godric Ashford|Siege Reeve|reach|1|siege|siegecraft,warlord|hammer|#e0a050|2|short|#4a2d1a|m|44|beard|Rebuilt ${CN()}'s walls twice; burned an enemy's once.|
hild|Hild Emberlay|Hearthrider|reach|1|rider|cavalry,steward|flame|#ff9a52|3|braid|#c89a5a|f|30||Carries embers from the Keep's hearth to every new village.|
altan|Altan Khesig|Guard of the Yurt|vharr|1|rider|cavalry,vanguard|horse|#e08a3a|5|tail|#120d0a|m|38|beard|Sworn bodyguard to three warlords, and outlived all of them.|
borte|Börte Ulaankhan|Red Horizon|vharr|1|archer|marksman,skirmish|sun|#e05a3a|4|braid|#1a120c|f|34||Her red banner is the last thing her enemies see on the horizon.|
caerwyn|Caerwyn Dál|Spring Warden|sylvan|1|archer|steward,marksman|leaf|#7fe08a|1|long|#2a1a12|f|28||Speaks to the first buds of spring; they answer in harvests.|festival:spring
aoife|Aoife Ní Cheallaigh|Harvest Keeper|sylvan|1|spear|steward,vanguard|leaf|#9ad66a|0|curls|#b0401e|f|32|freckles|Counts the Concord's granaries the way others count blessings.|
bryn|Bryn Llewellyn|Hillrunner|sylvan|1|rider|cavalry,skirmish|horse|#6ac48a|2|short|#6e4224|m|26||Outran a storm across the Concord hills, then raced it back.|
roxana|Roxana Mehrzad|Silk Lancer|dusk|1|rider|cavalry,mystic|moon|#b38aff|3|long|#120d0a|f|29||Rides with silk banners that hide where her lances will fall.|
nikephoros|Nikephoros Argyros|Fire Engineer|dusk|1|siege|siegecraft,mystic|flame|#a080ff|2|short|#2a1a12|m|47|beard|Keeps the recipe for Duskmere fire in his head and nowhere else.|
hallveig|Hallveig Ormsdóttir|Forge Mother|iron|1|siege|siegecraft,steward|hammer|#a8b8c8|0|braid|#e2cc98|f|45||Her forge has never gone cold in thirty winters.|
duncan|Duncan MacTavish|Pike of the Glen|iron|1|spear|vanguard,warlord|shield|#8aa0b8|1|short|#6a1a1e|m|39|beard|Holds the narrow glen road with a pike and a grudge.|
ragna|Ragna Bjarkadóttir|Ice Rider|iron|1|rider|cavalry,vanguard|mountain|#b8d0e8|0|tail|#e8e8ea|f|33||Rides the frozen lakes when no one else dares the ice.|
zawadi|Zawadi Nuru|Lightkeeper|star|1|archer|starward,marksman|sun|#ffd46a|7|curls|#120d0a|f|30||Tends the beacon at Wardlight; ships trust her more than their charts.|
adebayo|Adebayo Adeyemi|Caravan Master|wander|1|spear|steward,warlord|crown|#d8a050|7|short|#120d0a|m|42|beard|His caravans cross every border; his ledgers cross every lie.|
ysolde|Ysolde Ashveil|The Ember Warden|reach|2|spear|vanguard,warlord|flame|#ff8a3d|2|long|#120d0a|f|31||She walked out of the burning of the old capital carrying its last ember.|start
corvin|Corvin Hale|The Stormrider|reach|2|rider|cavalry,skirmish|bolt|#5fb8ff|1|short|#2a1a12|m|34||His horse has never once been caught, not by riders, nor by rain.|start
maren|Maren Thistlewood|The Greenbow|reach|2|archer|marksman,steward|leaf|#6fd672|0|braid|#a0652c|f|29|freckles|Speaks to the old forests, and they keep her secrets.|start
oskar|Oskar Brann|The Iron Mason|reach|2|siege|siegecraft,vanguard|hammer|#c39bff|3|short|#4a2d1a|m|46|beard|Built the Bastion Walls, then built the engines that could break them.|start
arslan|Arslan Tegin|Lion of the Steppe|vharr|2|spear|warlord,vanguard|crown|#e0703a|4|short|#120d0a|m|37|scar|Took his name the day he faced a lion with a broken spear.|
saran|Saran Gerel|Moonlight Volley|vharr|2|archer|marksman,mystic|moon|#e8c070|5|long|#120d0a|f|28||Her archers loose only by moonlight, and rarely miss.|
saoirse|Saoirse Mac Brannagh|Free Arrow|sylvan|2|archer|skirmish,marksman|bow|#5cd67a|0|curls|#b0401e|f|30|freckles|Refused three crowns; kept one bow.|
gwilym|Gwilym ap Rhys|Thornwall|sylvan|2|spear|vanguard,steward|shield|#4fae6a|2|short|#2a1a12|m|41|beard|Grew a wall of thorn around a village in a single night.|
theodora|Theodora Kallistrate|The Quiet Blade|dusk|2|archer|mystic,skirmish|eye|#9b7bff|2|bun|#120d0a|f|36||Duskmere's spymistress; she reads letters before they are written.|
kaveh|Kaveh Azar|Smith of Embers|dusk|2|spear|vanguard,siegecraft|flame|#c06aff|5|short|#120d0a|m|43|beard|Forged the Covenant's lances in fires he claims never die.|
eirikur|Eiríkur Hammarsson|Thunder Mason|iron|2|siege|siegecraft,warlord|hammer|#90a8c0|0|short|#c89a5a|m|52|beard|His engines sound like thunder; so does his laugh.|
akari|Akari Tsukishiro|Moon Castle Archer|star|2|archer|starward,marksman|moon|#9ad8ff|1|long|#120d0a|f|27||Trained on the orbital ranges above Halcyon Drift.|
arjun|Arjun Taravana|Star Forger|star|2|siege|starward,siegecraft|star|#ffb86a|5|short|#120d0a|m|39|beard|Forges hull plates and siege engines on the same anvil.|
tiberius|Tiberius Marcellus|Legion Marshal|wander|2|spear|warlord,vanguard|crown|#e0c080|2|short|#9a9aa2|m|50|scar|Commanded a legion that no longer exists; he remembers every name.|
sigrun|Sigrun Flamecrest|Valkyrie of the Reach|reach|3|rider|cavalry,warlord,mystic|wing|#ff7040|1|braid|#e2cc98|f|32||Rides at the head of every charge, singing the old victory songs.|deed:keep:25
khulan|Khulan Tengerin|Sky Rider|vharr|3|rider|cavalry,skirmish,warlord|wing|#ff8a5a|4|tail|#120d0a|f|33||The Dominion says the sky itself rides with her.|deed:campWins:30
oktay|Oktay Bozkurt|Grey Wolf Engineer|vharr|3|siege|siegecraft,warlord,vanguard|mountain|#c8a080|5|short|#2a1a12|m|45|beard|Moves siege engines across the steppe faster than most armies march.|
niamh|Niamh of the Thousand Oaks|Forest Queen|sylvan|3|archer|marksman,steward,mystic|leaf|#4fe08a|0|long|#b0401e|f|38||Every oak in the Concord is said to answer to her.|deed:gathered:1000000
emrys|Emrys Tanglewood|Root Sage|sylvan|3|siege|siegecraft,mystic,steward|leaf|#5ac87a|1|long|#9a9aa2|m|61|beard|His engines are grown, not built, and they grow back.|
anahita|Anahita Shabnam|Dew of Dawn|dusk|3|archer|mystic,marksman,skirmish|sun|#c890ff|3|long|#120d0a|f|30||Her volleys fall like morning dew: quietly, and everywhere.|
basil|Basil Phokas|The Purple Wall|dusk|3|spear|vanguard,warlord,mystic|shield|#9060e0|3|short|#2a1a12|m|48|beard|A wall of purple shields that has never once broken.|deed:cityWins:10
grimur|Grímur Frostbeard|Hold Defender|iron|3|spear|vanguard,warlord,siegecraft|mountain|#a0c0e0|0|short|#e8e8ea|m|55|beard|Has defended the Holds through forty winters and every siege.|deed:defends:5
isla|Isla Strathmore|Mist Archer|iron|3|archer|skirmish,marksman,mystic|eye|#b0c8e0|0|long|#2a1a12|f|31||Shoots from the highland mists and is gone before they clear.|
zuberi|Zuberi Nyota|Starstrong|star|3|rider|starward,cavalry,warlord|star|#6fd3ff|8|short|#120d0a|m|36||Mapped five systems on a single fuel load.|deed:charted:5
kenji|Kenji Hoshikawa|River of Stars|star|3|spear|starward,vanguard,skirmish|wave|#80c8ff|1|tail|#120d0a|m|33||Champion of the Sunspear Games three summers running.|festival:summer
lumi|Lumi Aaltonen|First Snow|wander|3|rider|cavalry,mystic,skirmish|moon|#d0e8ff|0|long|#e8e8ea|f|29||Arrives with the first snow and leaves only after the thaw.|festival:winter
leofric|Leofric Dawnbringer|The Undimmed Crown|reach|4|spear|vanguard,warlord,mystic|sun|#ffb040|2|short|#c89a5a|m|42|beard|The first king of the Reach, returned from legend when the embers called.|quest
temurek|Temürek Steppefire|Khan of Ten Thousand|vharr|4|rider|cavalry,warlord,skirmish|horse|#ff6a2a|4|tail|#120d0a|m|44|scar|United the steppe clans in a single summer of fire.|quest
branwen|Branwen Silverbough|The White Bough|sylvan|4|archer|marksman,mystic,steward|leaf|#c8ffd8|1|long|#e8e8ea|f|35||A silver tree grows wherever she stands for an hour.|quest
kassandra|Kassandra Lykaina|She Who Foresaw|dusk|4|siege|siegecraft,mystic,warlord|eye|#d08aff|2|long|#120d0a|f|40||Foresaw the fall of three cities, and arranged two of them.|quest
asdis|Ásdís Mountainheart|Heart of the Holds|iron|4|siege|siegecraft,vanguard,warlord|mountain|#c0d8f0|0|braid|#c89a5a|f|47||Carries a stone from every hold; together they make a mountain.|quest
inti|Inti Qhapaq|Sun of the Void|star|4|siege|starward,siegecraft,mystic|sun|#ffd040|5|long|#120d0a|m|38||Fires suns between the stars and calls it diplomacy.|quest
meera|Meera Akashvani|Voice of the Sky|star|4|archer|starward,marksman,mystic|star|#ffa0d0|5|long|#1a120c|f|34||Her arrows carry messages across light-years, and verdicts.|quest
octavia|Octavia Aureliana|The Last Empress|wander|4|spear|warlord,vanguard,steward|crown|#ffd890|2|bun|#4a2d1a|f|45||Empress of an empire that fell; she intends to found another.|quest
`.trim().split('\n').map(r => {
  const [id, name, title, faction, rar, spec, trees, glyph, color, skin, hair, hairCol, face, age, mark, lore, unlock] = r.split('|');
  return { id, name, title, faction, rarity: +rar, spec, trees: trees.split(','), glyph, color, light: lightenHex(color, .55), look: { skin: +skin, hair, hairCol, face, age: +age, mark }, lore, unlock: unlock || 'altar', starter: unlock === 'start' };
});
function lightenHex(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); }
COMMANDERS.length = 0; COMMANDERS.push(...ROSTER);
for (const d of COMMANDERS) d.bonus = `${{ spear: 'Infantry', archer: 'Archers', rider: 'Cavalry', siege: 'Siege' }[d.spec]} +${Math.round((.10 + .03 * d.rarity) * 100)}% atk/def`;

// Legendary questlines: three steps each, using lifetime stats
const LEGEND_QUESTS = {
  leofric: [['keep', 20, 'Raise the Keep to City Level 20'], ['campWins', 50, 'Win 50 battles against marauder camps'], ['keep', 45, 'Raise the Keep to City Level 45']],
  temurek: [['campWins', 100, 'Win 100 camp battles'], ['tier', 3, 'Field Tier 3 cavalry'], ['cityWins', 15, 'Win 15 battles against rival cities']],
  branwen: [['gathered', 2000000, 'Gather 2 million resources'], ['research', 30, 'Complete 30 research levels'], ['keep', 50, 'Raise the Keep to City Level 50']],
  kassandra: [['envoys', 25, 'Answer 25 envoys'], ['festival', 'autumn', 'Take part in the Ember Harvest festival'], ['keep', 55, 'Raise the Keep to City Level 55']],
  asdis: [['defends', 10, 'Repel 10 attacks on ' + CN() + ''], ['built', 300, 'Complete 300 building upgrades'], ['keep', 60, 'Raise the Keep to City Level 60']],
  inti: [['charted', 7, 'Chart all seven known systems'], ['campaign', 10, 'Clear chapter 10 of the Starborne Campaign'], ['keep', 65, 'Raise the Keep to City Level 65']],
  meera: [['ships', 10, 'Command 10 starships'], ['campaign', 20, 'Clear chapter 20 of the Starborne Campaign'], ['keep', 70, 'Raise the Keep to City Level 70']],
  octavia: [['owned', 40, 'Recruit 40 commanders'], ['wonders', 3, 'Claim 3 Wonders'], ['keep', 80, 'Raise the Keep to City Level 80']],
};
