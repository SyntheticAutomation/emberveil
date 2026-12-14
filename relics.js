/* Emberveil — Relics of the Reach: rare finds in marauder camps.
   Marauders loot everything, and sometimes they carry off something older than any of the realms. Each camp victory
   has a small chance to turn up a relic (stronger camps: better odds and rarer finds) or a cache of Ember Sigils.
   A relic is kept forever in the Reliquary (Annals), with its story and a small permanent bonus; a second copy
   is melted down for Ember Sigils. */

const RELIC_RAR = [
  { name: 'Curio', col: '#9ac8ff', w: 62, min: 1, bonus: 1, dup: 8 },
  { name: 'Relic', col: '#b88cff', w: 28, min: 1, bonus: 2, dup: 15 },
  { name: 'Heirloom', col: '#f2c14e', w: 8, min: 15, bonus: 4, dup: 30 },
  { name: 'Mythic', col: '#ff7a4a', w: 2, min: 30, bonus: 8, dup: 60 },
];
// [id, name, icon, rarity, bonus key, lore]  — the bonus is RELIC_RAR[r].bonus × 0.5% of that key
const RELICS = [
  ['tallycord', 'The Tally Cord', '➰', 0, 'prod_food', 'A knotted cord a granary-keeper of the Founding Era used to count sacks. Each knot is a harvest. The last forty are untied.'],
  ['ashkey', 'Key of a Burned House', '🗝', 0, 'def', 'It opens nothing now. Marauders keep such keys for luck: a house that burned once, they say, will not burn twice.'],
  ['pilgrimshell', 'Pilgrim\'s Ember-Shell', '🐚', 0, 'march', 'Pilgrims walking to the eternal flame wore these. The road was long; the shell is worn smooth where a thumb rubbed it every mile.'],
  ['slingstone', 'Carved Sling-Stone', '◉', 0, 'archer_atk', 'Someone carved a name into it before throwing it. Ironhollow script, very old. Whoever it hit kept it.'],
  ['brokenspur', 'Broken Spur of Vharr', '✶', 0, 'rider_atk', 'Vharr riders break a spur over the grave of a horse that carried them through a war. This one was broken twice.'],
  ['mason', 'Mason\'s Plumb of Old Aurel', '⟟', 0, 'bspeed', 'Bronze, true to a hair. The guild mark is the first ever struck in ' + CN() + ', a century before the Keep had a name.'],
  ['ledger', 'Waterlogged Ledger', '📜', 0, 'prod_gold', 'A Sylvan trader\'s accounts, written in a cipher of leaves. Most pages are ruined. The ones that survive show a profit.'],
  ['rations', 'Tin of Iron Rations', '▣', 0, 'hp', 'Sealed in the Long Winter and still sealed. Nobody has been brave enough to open it, and the soldiers who carry it never seem to starve.'],
  ['whetstone', 'Whetstone of the Ninth Wall', '◆', 1, 'atk', 'Every sentry on the Ninth Wall of Duskmere sharpened their blade on this stone before their watch. The wall fell. The stone did not.'],
  ['starglass', 'Shard of First Starglass', '✧', 1, 'rspeed', 'The scholars who first poured Starglass ground their failures to dust. This shard escaped the mortar. Look through it and the stars sit closer.'],
  ['banner', 'Tattered Banner of the Ember Host', '⚑', 1, 'tspeed', 'The host that founded the Reach marched under this. Recruits who see it sign faster, and drill harder once they have.'],
  ['saddle', 'Saddle of the Sky-Rider', '⛰', 1, 'rider_def', 'Too light for any horse of this age. The leather is stamped with a wing. Riders of the Dominion will not say whose it was.'],
  ['quiver', 'Quiver of Nine Feathers', '➶', 1, 'archer_def', 'Each feather from a different bird of the Reach; each arrow ever drawn from it flew true. There are always nine.'],
  ['cart', 'Caravan Master\'s Bell', '🔔', 1, 'load', 'Hung on the lead mule of the first caravan across the Ashen Pass. Beasts that hear it carry more and complain less.'],
  ['coinpress', 'Die of the Old Crown Mint', '◎', 1, 'prod_gold', 'One half of the die that struck the coins of the Crown before the Ember Wars. The other half is somewhere in a Vharr treasury.'],
  ['oath', 'Oath-Stone of the Hollow Kings', '♜', 2, 'def', 'Ironhollow kings swore on this stone that no wall of theirs would ever be breached while they lived. It is cracked down the middle.'],
  ['lantern', 'The Lantern of Long Night', '🏮', 2, 'hp', 'It burned through the forty days without sun, and nobody ever filled it. Hold it in the dark and you can hear the wind of that winter.'],
  ['compass', 'Sylvan Root-Compass', '☸', 2, 'gather', 'A living root in a glass case that always turns toward water, ore or grain. Sylvan foresters would trade a forest for it.'],
  ['crown', 'Ash-Crown of the Last Marauder King', '♛', 2, 'atk', 'The marauders once had a king. His crown was forged from the hinges of every gate he broke. They have not had a king since; they still carry the crown.'],
  ['seal', 'Seal of the First Chancellor', '✉', 2, 'bcost', 'Every charter of ' + CN() + '\'s first century bears this seal. Builders who see it on their contract somehow find the stone cheaper.'],
  ['heart', 'The Ember Heart', '♥', 3, 'prod', 'A coal that has not gone out since the Reach was settled. The first fire of ' + CN() + ' was lit from it, and every hearth since, if you trace it back.'],
  ['blade', 'Kesh-Blade, the Unbroken', '⚔', 3, 'atk', 'The sword of the first Warlord of Vharr. It has been lost in nine battles and found after every one, always by whoever won.'],
  ['astrolabe', 'Astrolabe of the Drowned Observatory', '✺', 3, 'rspeed', 'Recovered from an observatory that slid into the sea. The rings still turn on their own, tracking stars that have not yet risen.'],
  ['aegis', 'Aegis of the Founding Wall', '⛨', 3, 'def', 'A shield built into the first wall of ' + CN() + ', then pried out by raiders when the wall fell. Brought home, it remembers.'],
].map(([id, name, icon, r, key, lore]) => ({ id, name, icon, r, key, lore }));
const RELIC = Object.fromEntries(RELICS.map(x => [x.id, x]));
// Ember Sigil caches: a rare drop of the realm's own currency, each with a line of its own
const SIGIL_CACHES = [
  'a warlord\'s strongbox, still locked, full of Ember Sigils',
  'a bundle of sigils sewn into a marauder\'s coat lining',
  'sigils hidden under a camp\'s cooking stone',
  'a reliquary purse of sigils taken from a burned chapel',
  'sigils pressed into the clay of a war-drum',
];

const relicBonus = x => RELIC_RAR[x.r].bonus * .005;
// chance that a camp victory turns up anything at all: 1.6% at Lv 1, about 3.5% at Lv 33, at most 6%
const relicChance = lvl => Math.min(.06, .015 + .0006 * lvl);
const sigilChance = lvl => Math.min(.05, .01 + .0005 * lvl);
function ensureRelics() { G.relics ||= { found: {}, log: [], seen: 0 }; return G.relics; }

function rollRelic(lvl, rnd = Math.random) {
  const ok = RELIC_RAR.map((R, i) => lvl >= R.min ? R.w * (1 + (i >= 2 ? lvl / 60 : 0)) : 0), tot = ok.reduce((a, b) => a + b, 0);
  let x = rnd() * tot, r = 0; for (; r < ok.length; r++) { if ((x -= ok[r]) <= 0) break; }
  const pool = RELICS.filter(z => z.r === Math.min(r, 3)); return pool[Math.floor(rnd() * pool.length)];
}
function grantRelic(x, lvl, auto) {
  const S = ensureRelics(), dup = !!S.found[x.id];
  if (dup) { giveSigils(RELIC_RAR[x.r].dup, 'a duplicate relic'); S.found[x.id].n++; }
  else S.found[x.id] = { at: Date.now(), lvl, n: 1 };
  S.log.unshift({ id: x.id, at: Date.now(), lvl, dup }); S.log.length = Math.min(S.log.length, 40);
  const R = RELIC_RAR[x.r];
  if (!dup) { annal(`${R.name} found in a Lv ${lvl} marauder camp: ${x.name}.`, R.col); notify(`${x.icon} ${R.name} found: ${x.name}! Its story is in the Reliquary (Annals).`, 'good'); }
  else notify(`${x.icon} Another ${x.name}: melted down for ${RELIC_RAR[x.r].dup} Ember Sigils.`, 'good');
  window._relicDrop = { id: x.id, dup, at: G.t };
  return { x, dup };
}
on('campWin', ({ lvl }) => {
  ensureRelics();
  if (Math.random() < relicChance(lvl)) return grantRelic(rollRelic(lvl), lvl);
  if (Math.random() < sigilChance(lvl)) {
    const n = Math.round(5 + lvl * .4 + Math.random() * 5); giveSigils(n, 'a marauder cache');
    const line = SIGIL_CACHES[Math.floor(Math.random() * SIGIL_CACHES.length)];
    ensureRelics().log.unshift({ cache: n, line, at: Date.now(), lvl });
    notify(`✦ In the ruins of a Lv ${lvl} camp: ${line} (${n} Ember Sigils).`, 'good');
    window._relicDrop = { cache: n, at: G.t };
  }
});
// the bonus each relic keeps giving
{ const _cm = cityMods; cityMods = function () { const m = _cm(); if (!G || !G.relics) return m; const o = { ...m }; for (const id in G.relics.found) { const x = RELIC[id]; if (x) o[x.key] = (o[x.key] || 0) + relicBonus(x); } return o; }; }
// fights in the War Ledger remember what they turned up
{ const _rc = recordCampFight; recordCampFight = function (m, t, res, A, rep) { const e = _rc(m, t, res, A, rep); const d = window._relicDrop; if (e && d && d.at === G.t) { e.relic = d.id || null; e.cache = d.cache || 0; window._relicDrop = null; } return e; }; }
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); ensureRelics(); }; }

/* ---------- the Reliquary ---------- */
const relicKeyName = k => (typeof DIST_KEY !== 'undefined' && DIST_KEY[k]) || { prod_food: 'Grain production', prod_wood: 'Timber production', prod_stone: 'Stone production' }[k] || k;
function relicsHTML() {
  const S = ensureRelics(), n = Object.keys(S.found).length;
  const tot = {}; for (const id in S.found) { const x = RELIC[id]; tot[x.key] = (tot[x.key] || 0) + relicBonus(x); }
  let h = `<div class="card reliqhead"><div class="row sp"><b>The Reliquary</b><span class="small"><b>${n}</b> of ${RELICS.length} found</span></div>
    <div class="dim small">Marauders carry off more than grain. Every camp you defeat has a small chance to turn up a relic of the Reach (about ${Math.round(relicChance(1) * 1000) / 10}% at Lv 1, ${Math.round(relicChance(33) * 1000) / 10}% at Lv 33). Heirlooms only lie in camps of Lv ${RELIC_RAR[2].min}+, Mythics in Lv ${RELIC_RAR[3].min}+. Each relic adds a small bonus for good; a second copy melts into Ember Sigils.</div>
    ${n ? `<div class="small mt">Bonuses: ${Object.entries(tot).map(([k, v]) => `<span class="nplus">+${(v * 100).toFixed(1)}% ${relicKeyName(k)}</span>`).join(' ')}</div>` : ''}</div>`;
  for (let r = 3; r >= 0; r--) {
    const R = RELIC_RAR[r], list = RELICS.filter(x => x.r === r);
    h += `<div class="sect" style="color:${R.col}">${R.name}s · ${list.filter(x => S.found[x.id]).length}/${list.length}${R.min > 1 ? ` <span class="dim small">· camps Lv ${R.min}+</span>` : ''}</div><div class="reliqgrid">`;
    for (const x of list) { const f = S.found[x.id];
      h += f ? `<div class="card relic" style="--rc:${R.col}"><div class="row sp"><span class="ricon">${x.icon}</span><span class="dim small">${f.n > 1 ? '×' + f.n + ' · ' : ''}Lv ${f.lvl} camp</span></div><b>${x.name}</b><div class="small rlore">${x.lore}</div><div class="small nplus">+${(relicBonus(x) * 100).toFixed(1)}% ${relicKeyName(x.key)}</div></div>`
        : `<div class="card relic unknown" style="--rc:${R.col}"><span class="ricon">?</span><b>Undiscovered ${R.name}</b><div class="dim small">Still out there in a marauder camp.</div></div>`; }
    h += `</div>`;
  }
  const caches = S.log.filter(l => l.cache).slice(0, 3);
  if (caches.length) h += `<div class="sect">Recent caches</div>${caches.map(c => `<div class="small dim">✦ ${c.line} (${c.cache} Ember Sigils, Lv ${c.lvl})</div>`).join('')}`;
  return h;
}
const relicTabLabel = () => `✦ Reliquary ${Object.keys(ensureRelics().found).length}/${RELICS.length}`;
