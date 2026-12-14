/* Emberveil: wall commanders. Two commanders can be appointed to the Bastion Walls. While they are
   home (not marching), each adds a large bonus to Aurelholt's defense, built from what makes them a
   defender: their defense, health and warding bonuses and their line defenses (level, rarity, talents
   and passive abilities all feed these through cmdKeys), plus a base for level, stars and rarity.
   The first post counts in full, the second at 75%. Total at most +150%. Applied through wallMult(),
   so it reaches every attack on Aurelholt, the Oracle's odds and the garrison report. */
const WALL_POSTS = 2, WALL_SECOND = .75, WALL_CAP = 1.5;
const wallCmds = () => { if (!G.wallCmds) G.wallCmds = [null, null]; G.wallCmds = G.wallCmds.map(id => id && cmdState(id) ? id : null); while (G.wallCmds.length < WALL_POSTS) G.wallCmds.push(null); return G.wallCmds; };
// the talent roads built for walls: the Shieldbearer's (walls, warding, the Unbroken Gate) and the Engineer's (fortifications)
const WALL_ROADS = { vanguard: 'Shieldbearer', siegecraft: 'Engineer' };
const wallRoads = id => { const d = cmdDef(id); return d ? (d.trees || []).filter(t => WALL_ROADS[t]).map(t => WALL_ROADS[t]) : []; };
// the best two for the posts (highest worth first)
const wallBest = () => G.cmds.slice().sort((a, b) => wallValue(b.id) - wallValue(a.id)).slice(0, WALL_POSTS).map(c => c.id);
// one commander's worth on the wall
function wallValue(id) {
  const c = cmdState(id), d = cmdDef(id); if (!c || !d) return 0;
  const k = typeof cmdKeys === 'function' ? cmdKeys(id, true) : {};
  const lineDef = ['spear', 'archer', 'rider', 'siege'].reduce((s, l) => s + (k[l + '_def'] || 0), 0) / 4;
  const traits = (k.def || 0) + (k.hp || 0) * .7 + (k.ward || 0) + (k.fort || 0) * .5 + lineDef;   // fort: defense behind walls
  const base = (.04 + .0025 * c.level) * (1 + .1 * ((c.stars || 1) - 1)) * (1 + .1 * d.rarity);
  return base + .8 * traits;
}
// the walls' bonus from the commanders on them now (away on a march: their post is empty until they return)
function wallCmdBonus() {
  if (typeof G === 'undefined' || !G || !G.cmds) return 0;
  const v = wallCmds().map(id => id && !cmdState(id).busy ? wallValue(id) : 0).sort((a, b) => b - a);
  return Math.min(WALL_CAP, (v[0] || 0) + (v[1] || 0) * WALL_SECOND);
}
function wallCmdHTML() {
  const posts = wallCmds(), bonus = wallCmdBonus();
  const slot = (id, i) => {
    const open = UI.wcPick === i;
    if (!id) return `<div class="mqslot empty ${open ? 'on' : ''}" data-wc="open" data-id="${i}"><span class="mqplus">+</span><span class="small mute">Appoint</span></div>`;
    const c = cmdState(id), d = cmdDef(id), v = wallValue(id) * (i ? WALL_SECOND : 1);
    return `<div class="mqslot ${open ? 'on' : ''}" data-wc="open" data-id="${i}">${face(id, 38)}<div><div class="nm" style="color:${RARITY[d.rarity].col}">${d.name.split(' ')[0]}</div><div class="dim small">${c.busy ? '<span style="color:#ffd166">away on a march</span>' : `+${Math.round(v * 100)}% defense`}</div></div></div>`;
  };
  let strip = '';
  if (UI.wcPick != null) {
    const other = posts[1 - UI.wcPick], pool = G.cmds.filter(c => c.id !== other).sort((a, b) => wallValue(b.id) - wallValue(a.id)), rec = pool[0] && pool[0].id;
    const card = c => { const d = cmdDef(c.id), w = wallRoads(c.id), v = Math.round(wallValue(c.id) * 100);
      return `<div class="mqc ${posts[UI.wcPick] === c.id ? 'on' : ''} ${c.id === rec ? 'wcrec' : ''}" data-wc="set" data-id="${c.id}" title="${esc(d.name)}: +${v}% on the wall${w.length ? ' · ' + w.join(' and ') + '\'s Road' : ''}${c.id === rec ? ' · recommended' : ''}">${c.id === rec ? '<span class="bestb">★</span>' : ''}${face(c.id, 34)}<div class="nm">${d.name.split(' ')[0]}</div><div class="dim" style="font-size:10px">+${v}%${w.length ? ' <span class="wcroad">♖</span>' : ''}</div></div>`; };
    const walled = pool.filter(c => wallRoads(c.id).length), rest = pool.filter(c => !wallRoads(c.id).length);
    strip = `${rec ? `<div class="small mt">★ Recommended: <b>${cmdDef(rec).name}</b> · +${Math.round(wallValue(rec) * 100)}%${wallRoads(rec).length ? ` · ${wallRoads(rec).join(' and ')}'s Road` : ''}</div>` : ''}
      ${walled.length ? `<div class="wcgrp">♖ Wall roads <span class="dim">(Shieldbearer's and Engineer's: warding and fortifications as they level)</span></div><div class="mqstrip">${walled.map(card).join('')}</div>` : ''}
      <div class="wcgrp">${walled.length ? 'Other commanders' : 'Commanders'}</div><div class="mqstrip">${rest.map(card).join('')}
      <div class="mqc ${!posts[UI.wcPick] ? 'on' : ''}" data-wc="set" data-id=""><div class="mqnone">∅</div><div class="nm">Empty</div></div></div>`;
  }
  return `<div class="cisec wallcmd"><div class="row sp"><div class="h">⛨ Wall commanders</div><span class="row" style="gap:8px;align-items:center">${wallBest().join() !== posts.filter(Boolean).join() && wallBest().some(id => !posts.includes(id)) ? '<button class="btn ghost xs" data-wc="best" title="Put the two strongest wall commanders on the posts">★ Appoint the best</button>' : ''}<b style="color:#8fd6a4">+${Math.round(bonus * 100)}% defense</b></span></div>
    <div class="dim small">Two commanders on the walls make ${CN()} far harder to take. Their defense, health and warding, line defenses, level, stars and talents all count. The second post counts at 75%. A commander on a march leaves their post empty until they return.</div>
    <div class="mqslots mt">${slot(posts[0], 0)}${slot(posts[1], 1)}</div>${strip}</div>`;
}
{ const _ib = inspectBuilding; inspectBuilding = function (id) { const r = _ib.apply(this, arguments); if (id === 'wall') { const box = document.querySelector('#modalCard .cinsp'); if (box) { const first = box.querySelector('.cisec'); if (first) first.insertAdjacentHTML('beforebegin', wallCmdHTML()); else box.insertAdjacentHTML('beforeend', wallCmdHTML()); } } else UI.wcPick = null; return r; }; }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wc]'); if (!b) return; const a = b.dataset.wc, id = b.dataset.id;
  if (a === 'best') { const B = wallBest(), P = wallCmds(); B.forEach((id, i) => P[i] = id); notify(`${B.map(id => cmdDef(id).name.split(' ')[0]).join(' and ')} take the Bastion Walls.`, 'good'); UI.wcPick = null; }
  else if (a === 'open') UI.wcPick = UI.wcPick === +id ? null : +id;
  else if (a === 'set' && UI.wcPick != null) { const P = wallCmds(); P[UI.wcPick] = id || null; if (id && P[1 - UI.wcPick] === id) P[1 - UI.wcPick] = null; if (id) notify(`${cmdDef(id).name} takes a post on the Bastion Walls.`, 'good'); UI.wcPick = null; }
  if (typeof renderPanel === 'function') renderPanel(true);
  if (UI.cinsp === 'wall' && document.querySelector('#modalCard .wallcmd')) { const sc = $('#modalCard').scrollTop; inspectBuilding('wall'); $('#modalCard').scrollTop = sc; }
});
