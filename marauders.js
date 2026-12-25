/* =====================================================================
   Marauder bands and their spoils.
   Every camp belongs to one of six bands. A band has its own troop mix,
   an edge in battle, a weakness you can exploit, and a reward it is known
   for. Every victory also opens one spoils chest (Wooden, Iron, Gold or
   the rare Ember chest), and everything a fight turns up (resources,
   chest, materials, gear, relics, sigils) is gathered into one Spoils
   summary on the toast and in the battle report.
   Commanders earn more XP leading a fight by hand than on Autopilot.
   ===================================================================== */
const BANDS = {
  wolves: { name: 'Wolf Den', who: 'Grey wolves', icon: '🐺', col: '#a9bfd6', w: 18,
    mix: { rider: .7, spear: .15, archer: .15, siege: 0 }, units: { rider: 'Dire wolves', spear: 'Pack hounds', archer: 'Howlers' },
    edge: { atk: 1.12, def: .9 }, weak: 'spear', desc: 'Fast and vicious: they hit hard, then break on a wall of spears.',
    reward: { food: 1.6 }, rewardTxt: 'Pelts and game: extra grain' },
  goblins: { name: 'Goblin Warren', who: 'Goblins', icon: '👺', col: '#8fd16a', w: 18,
    mix: { archer: .55, spear: .35, rider: .1, siege: 0 }, units: { archer: 'Goblin slingers', spear: 'Goblin spearlings', rider: 'Wolf riders' },
    edge: { atk: .95, def: .9 }, weak: 'rider', desc: 'A swarm of slingers. Cavalry scatters them.',
    reward: { gold: 2 }, scrap: 2, rewardTxt: 'Stolen trinkets: extra gold and double Goblin Scrap' },
  orcs: { name: 'Orc Warband', who: 'Orcs', icon: '👹', col: '#c9774a', w: 17,
    mix: { spear: .65, archer: .15, siege: .2, rider: 0 }, units: { spear: 'Orc brutes', archer: 'Orc spearthrowers', siege: 'Battering rams' },
    edge: { atk: 1.05, def: 1.15 }, weak: 'archer', desc: 'Heavy, slow and hard to kill. Archers wear them down before they close.',
    reward: { stone: 1.7 }, gear: 1.5, rewardTxt: 'Iron hoards: extra stone and better gear odds' },
  barbarians: { name: 'Barbarian Clan', who: 'Barbarians', icon: '🪓', col: '#e0b25c', w: 17,
    mix: { spear: .4, rider: .35, archer: .25, siege: 0 }, units: { spear: 'Axemen', rider: 'Horse-lords', archer: 'Skirmishers' },
    edge: { atk: 1.1, def: .95 }, weak: 'archer', desc: 'Fearless and well rounded. Hard fighting that teaches your commanders.',
    reward: { wood: 1.7 }, xp: 1.1, rewardTxt: 'Timber spoils and +10% commander XP' },
  raiders: { name: 'Raider Camp', who: 'Raiders', icon: '🏴', col: '#d0d0d0', w: 18,
    mix: { rider: .45, archer: .45, spear: .1, siege: 0 }, units: { rider: 'Outlaw riders', archer: 'Brigand bowmen', spear: 'Cutthroats' },
    edge: { atk: 1.05, def: 1 }, weak: 'spear', desc: 'Brigands on horse and bow, sitting on stolen caravans.',
    reward: { food: 1.25, wood: 1.25, stone: 1.25, gold: 1.25 }, chests: 2, rewardTxt: 'Stolen caravans: more of everything and two chests' },
  cult: { name: 'Ashen Cult', who: 'Cultists', icon: '💀', col: '#b88cff', w: 12, minLvl: 12,
    mix: { archer: .4, siege: .3, spear: .3, rider: 0 }, units: { archer: 'Ash-priests', siege: 'Bone engines', spear: 'Hollow knights' },
    edge: { atk: 1.1, def: 1.1 }, weak: 'rider', desc: 'Dark rites in the ruins. Strong, but slow to turn on fast cavalry.',
    reward: {}, rare: 3, relic: 2, rewardTxt: 'Ashen relics: rare chests ×3, relics ×2' },
};
const BAND_LINE = { spear: 'Infantry', archer: 'Archers', rider: 'Cavalry', siege: 'Siege' };
const bandOf = c => BANDS[c && c.band] || null;
const campTitle = c => c.label || (bandOf(c) ? bandOf(c).name : 'Marauder Camp');
function rollBand(lvl, fledgling) {
  const ok = Object.entries(BANDS).filter(([k, b]) => (!b.minLvl || lvl >= b.minLvl) && (!fledgling || k === 'wolves' || k === 'goblins'));
  let x = Math.random() * ok.reduce((a, [, b]) => a + b.w, 0); for (const [k, b] of ok) if ((x -= b.w) <= 0) return k; return ok[0][0];
}
// the same total strength as an ordinary camp of that level, shaped by the band's mix
function bandTroops(lvl, band) {
  const B = BANDS[band], t = campTroops(lvl); if (!B) return t;
  const tier = Math.min(5, 1 + Math.floor(Math.max(0, lvl - 6) / 6)), key = l => tier === 1 ? l : l + tier;
  const pw = troopPower(t), out = fullTroops(); let raw = {};
  for (const l of LINES) raw[key(l)] = B.mix[l] || 0;
  const unit = troopPower(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v * 1000]))) / 1000 || 1;
  for (const k in raw) if (raw[k]) out[k] = Math.max(1, Math.round(raw[k] * pw / unit));
  return out;
}
const campTroopsFor = (c, lvl) => c && c.band ? bandTroops(lvl, c.band) : campTroops(lvl);
function giveBand(c) {
  if (!c || c.band || c.wonder || c.rift || c.lantern) return c;
  c.band = rollBand(c.lvl, c.fledgling); c.troops = bandTroops(c.lvl, c.band); return c;
}
{ const _sc = spawnCamp; spawnCamp = function () { return giveBand(_sc.apply(this, arguments)); }; }
// camps from older saves join a band the first time they are seen
setInterval(() => { if (typeof G !== 'undefined' && G && G.camps) for (const c of G.camps) if (!c.band && !c.wonder && !c.rift && !c.lantern) giveBand(c); }, 1500);

// in battle: the band's edge on the camp side
function bandEdge(D, c) { const B = bandOf(c); if (!B) return; D.atk *= B.edge.atk; D.def *= B.edge.def; }

// XP: leading a fight yourself teaches more than Autopilot does
const XP_HAND = 1.15, XP_AUTO = .92;
const campXPMult = (m, c) => (m && m.auto ? XP_AUTO : XP_HAND) * ((bandOf(c) || {}).xp || 1);

/* ---------- chests ---------- */
const CHESTS = {
  wood: { name: 'Wooden Chest', icon: '📦', col: '#c9a06a' },
  iron: { name: 'Iron Chest', icon: '🧰', col: '#b9c4cf' },
  gold: { name: 'Gold Chest', icon: '💰', col: '#f2c14e' },
  ember: { name: 'Ember Chest', icon: '🔥', col: '#ff8a4c' },
};
// odds for one chest; higher camps and the Ashen Cult tilt toward the rare ones
function chestOdds(lvl, c) {
  const rare = (bandOf(c) || {}).rare || 1;
  const ember = Math.min(.03, (.004 + lvl * .0001) * rare), gold = Math.min(.15, (.05 + lvl * .0008) * rare), iron = .24 + Math.min(.1, lvl * .002);
  return { ember, gold, iron, wood: Math.max(0, 1 - ember - gold - iron) };
}
function rollChest(lvl, c) { const o = chestOdds(lvl, c), r = Math.random(); return r < o.ember ? 'ember' : r < o.ember + o.gold ? 'gold' : r < o.ember + o.gold + o.iron ? 'iron' : 'wood'; }
function fragDrop(minR, maxR, n) {
  const pool = COMMANDERS.filter(d => d.rarity >= minR && d.rarity <= maxR && !d.custom); if (!pool.length) return null;
  const d = pick(pool), P = G.prog; P.met[d.id] = true; P.csig[d.id] = (P.csig[d.id] || 0) + n;
  let joined = false; if (!owned(d.id) && P.csig[d.id] >= FRAG_RECRUIT) { P.csig[d.id] -= FRAG_RECRUIT; grantCommander(d.id, 0, 'a spoils chest'); joined = true; }
  return `${n} fragments of ${d.name}${joined ? ' (joins you!)' : ''}`;
}
// open a chest: returns the lines of what was inside
function openChest(kind, lvl) {
  const L = campLoot(lvl), out = [], res = r => { const n = Math.round(L * (kind === 'wood' ? .3 : kind === 'iron' ? .6 : 1.2) * (r === 'gold' ? .3 : 1) * (.7 + Math.random() * .6)); G.res[r] += n; out.push(`${fmt(n)} ${RES_NAME[r]}`); };
  const spd = () => {};   // chests no longer hold speedups (those come from building up and the Wayfarer's Road)
  if (kind === 'wood') { res(pick(['food', 'wood', 'stone'])); if (Math.random() < .5 && typeof giveMat === 'function') { const k = pick(Object.keys(MATS).filter(x => x !== 'glass')); giveMat(k, 1); out.push(`${MATS[k].icon} 1 ${MATS[k].name}`); } }
  if (kind === 'iron') { const a = pick(RES), b = pick(RES.filter(r => r !== a)); res(a); res(b); out.push(`✦ ${giveSigils(1 + Math.floor(Math.random() * 3), 'an iron chest')} Ember Sigils`); if (Math.random() < .6) spd(900); }
  if (kind === 'gold') { for (const r of RES) res(r); out.push(`✦ ${giveSigils(3 + Math.floor(Math.random() * 4), 'a gold chest')} Ember Sigils`); const f = fragDrop(0, 3, 3); if (f) out.push('◈ ' + f); spd(3600); }
  if (kind === 'ember') { if (Math.random() < .6) { const f = fragDrop(3, 4, 10); if (f) out.push('◈ ' + f); } else out.push(`✦ ${giveSigils(25, 'an ember chest')} Ember Sigils`); spd(28800); }
  return out;
}

/* ---------- one Spoils summary per victory ---------- */
let _spoils = null;   // while a camp victory is being paid out, the separate drop toasts are gathered here
function spoilsBegin() { _spoils = []; }
{ const _n = notify; notify = function (msg, kind) { if (_spoils && /^Spoils of war|found:|In the ruins|speedup/.test(String(msg))) { _spoils.push(String(msg).replace(/^Spoils of war: /, '⚔ ').replace(/\. Equip it.*$/, '').replace(/ Its story is in.*$/, '')); return; } return _n.apply(this, arguments); }; }
{ const _g = giveSpd; giveSpd = function (kind, s, n, why, quiet) { if (_spoils && why === 'a marauder camp') { _spoils.push(`⏱ ${n > 1 ? n + ' × ' : ''}${spdLong(s)} speedup`); return _g.call(this, kind, s, n, why, true); } return _g.apply(this, arguments); }; }
function campSpoils(m, c, loot) {
  const B = bandOf(c), drops = _spoils || []; _spoils = null;
  if (B) for (const r in B.reward) if (loot[r]) loot[r] = Math.round(loot[r] * B.reward[r]);
  const chests = [];
  for (let i = 0; i < ((B && B.chests) || 1); i++) { const k = rollChest(c.lvl, c); chests.push({ kind: k, items: openChest(k, c.lvl) }); }
  const sp = { band: c.band || null, chests, drops };
  m._spoils = sp;
  const best = chests.reduce((a, x) => ['wood', 'iron', 'gold', 'ember'].indexOf(x.kind) > ['wood', 'iron', 'gold', 'ember'].indexOf(a.kind) ? x : a, chests[0]);
  const rare = best.kind === 'gold' || best.kind === 'ember';
  if (!m.auto || rare) notify(`${CHESTS[best.kind].icon} ${chests.map(x => CHESTS[x.kind].name).join(' + ')} from the ${B ? B.name : 'camp'}: ${[...chests.flatMap(x => x.items), ...drops].slice(0, 5).join(' · ')}${chests.flatMap(x => x.items).length + drops.length > 5 ? ' …' : ''}`, rare ? 'season' : 'good');
  return sp;
}
// rewards are kept as plain text; icons are added only where HTML is drawn (older reports already hold their icons)
const spoilItemHTML = s => { s = String(s); if (/<svg/.test(s)) return s; const e = esc(s); for (const r of RES) { const m = e.match(new RegExp(`^([\\d.,]+[KMB]?) ${RES_NAME[r]}$`)); if (m) return `${ic(r)} ${m[1]}`; } return e; };
const spoilsHTML = sp => !sp ? '' : `<div class="card spoilcard"><div class="mute small">CHESTS AND FINDS</div>${sp.chests.map(x => `<div class="row" style="gap:8px;align-items:flex-start"><span style="font-size:20px">${CHESTS[x.kind].icon}</span><div><b style="color:${CHESTS[x.kind].col}">${CHESTS[x.kind].name}</b><div class="small">${x.items.map(spoilItemHTML).join(' · ')}</div></div></div>`).join('')}${sp.drops.length ? `<div class="small mt">${sp.drops.map(spoilItemHTML).join(' · ')}</div>` : ''}</div>`;

// the camp card: who they are, what they're weak to, what they pay, and the chest odds
function bandCardHTML(c) {
  const B = bandOf(c); if (!B) return '';
  const mix = Object.entries(c.troops).filter(([, n]) => n > 0).map(([k, n]) => { const l = TROOPS[k] ? TROOPS[k].line : k; return `${B.units[l] || BAND_LINE[l]} <b>${fmt(n)}</b>`; }).join(' · ');
  const o = chestOdds(c.lvl, c), pc = v => v >= .1 ? Math.round(v * 100) + '%' : (v * 100).toFixed(1) + '%';
  return `<div class="bandcard" style="--bc:${B.col}"><div class="small">${B.desc}</div>
    <div class="small mt">${mix}</div>
    <div class="row sp small mt"><span>Weak to <b style="color:#9be37a">${BAND_LINE[B.weak]}</b></span><span>Known for <b style="color:${B.col}">${B.rewardTxt}</b></span></div>
    <div class="small dim mt">Chest per win${B.chests ? ' (×' + B.chests + ')' : ''}: 📦 ${pc(o.wood)} · 🧰 ${pc(o.iron)} · 💰 ${pc(o.gold)} · 🔥 ${pc(o.ember)} · commander XP ${m_xpTxt(c)}</div></div>`;
}
const m_xpTxt = c => `+${Math.round((XP_HAND * ((bandOf(c) || {}).xp || 1) - 1) * 100)}% by hand, ${Math.round((XP_AUTO * ((bandOf(c) || {}).xp || 1) - 1) * 100)}% on Autopilot`;
