'use strict';
/* =====================================================================
   EMBERVEIL — the living world, on the map and in the Realms command centre
   ===================================================================== */
const LENS = { none: ['◌', 'Plain map'], sovereignty: ['⚑', 'Sovereignty'], diplomacy: ['✦', 'Diplomacy'], military: ['⚔', 'Military'], economy: ['❦', 'Economy'], trade: ['⚖', 'Trade'], culture: ['❂', 'Culture'], disputes: ['⚠', 'Disputes'], intel: ['◉', 'Intelligence'] };
const CAT_ICON = { war: '⚔', siege: '♜', politics: '✦', succession: '♛', rebellion: '⚠', economy: '⚖', you: '◈', steward: '✉' };

/* ---------- marching squares: smooth borders from the province grid ---------- */
function msq(test) {
  const segs = [], C = WCELL, v = (i, j) => i >= 0 && j >= 0 && i < WG && j < WG && test(j * WG + i) ? 1 : 0;
  for (let j = -1; j < WG; j++) for (let i = -1; i < WG; i++) {
    const c = v(i, j) * 8 + v(i + 1, j) * 4 + v(i + 1, j + 1) * 2 + v(i, j + 1); if (c === 0 || c === 15) continue;
    const X = (i + .5) * C, Y = (j + .5) * C, T = [X + C / 2, Y], Rt = [X + C, Y + C / 2], B = [X + C / 2, Y + C], L = [X, Y + C / 2];
    const add = (a, b) => segs.push(a[0], a[1], b[0], b[1]);
    switch (c) { case 1: case 14: add(L, B); break; case 2: case 13: add(B, Rt); break; case 3: case 12: add(L, Rt); break; case 4: case 11: add(T, Rt); break; case 5: add(L, T); add(B, Rt); break; case 6: case 9: add(T, B); break; case 7: case 8: add(L, T); break; case 10: add(T, Rt); add(L, B); break; }
  }
  return segs;
}

/* ---------- the map layer ---------- */
let WFILL = null, WSEGS = {}, WLT = 0, WLKEY = '';
function lensColor(p) {
  const W = G.world, o = p.owner, c = o ? hexRgb(colOf(o)) : null;
  switch (W.lens) {
    case 'sovereignty': return c ? [...c, 95] : [150, 145, 130, 40];
    case 'diplomacy': { if (!o) return [150, 145, 130, 25]; if (o === 'you') return [242, 193, 78, 90]; const k = kingdomById(o); return [...hexRgb(k.civ && k.civ.overlord === 'you' ? '#f2c14e' : STANCE[k.stance].col), k.stance === 'neutral' ? 40 : 100]; }
    case 'military': { if (p.siege) return [255, 70, 50, 160]; if (o && anyWar(o)) return [255, 120, 60, 85]; return [90, 110, 160, 20 + clamp(defPower(p) / 30000, 0, 1) * 90]; }
    case 'economy': { const v = clamp(provValue(p) / 2.2, 0, 1); return [80 + 40 * v, 150 + 90 * v, 70, 30 + v * 110]; }
    case 'trade': return p.mkt ? [255, 209, 102, 130] : o && (o === 'you' || trading(o, 'you')) ? [255, 209, 102, 50] : [20, 20, 30, 55];
    case 'culture': return p.core ? [...hexRgb(colOf(p.core)), 90] : [150, 145, 130, 30];
    case 'disputes': return p.siege ? [255, 70, 50, 160] : p.core && p.owner && p.core !== p.owner ? [255, 150, 60, 130] : p.rebel ? [255, 210, 90, 120] : [20, 20, 30, 45];
    case 'intel': { if (!o) return [20, 20, 30, 70]; if (o === 'you') return [242, 193, 78, 60]; return [200, 220, 255, 15 + intelOf(kingdomById(o)) * 1.2]; }
  }
  return c ? [...c, 34] : null;
}
function rebuildLayer() {
  const W = G.world; buildGrid();
  if (!WFILL) { WFILL = document.createElement('canvas'); WFILL.width = WFILL.height = WG; }
  const x = WFILL.getContext('2d'), img = x.createImageData(WG, WG), cols = W.provs.map(lensColor);
  for (let i = 0; i < WG * WG; i++) { const pi = WGRID[i]; if (pi < 0) continue; const c = cols[pi]; if (c) img.data.set(c.map(v => Math.round(v)), i * 4); }
  x.putImageData(img, 0, 0);
  const owners = [...new Set(W.provs.map(p => p.owner).filter(Boolean))]; WSEGS = {};
  for (const o of owners) WSEGS[o] = msq(i => WGRID[i] >= 0 && W.provs[WGRID[i]].owner === o);
  W.mapDirty = false; WLT = performance.now(); WLKEY = W.lens;
}
function segPath(ctx, segs, ox, oy, z) { ctx.beginPath(); for (let i = 0; i < segs.length; i += 4) { ctx.moveTo(ox + segs[i] * z, oy + segs[i + 1] * z); ctx.lineTo(ox + segs[i + 2] * z, oy + segs[i + 3] * z); } }
function drawWorldLayer(ctx) {
  const W = G.world;
  if (W.mapDirty || !WFILL || WLKEY !== W.lens || (W.lens !== 'none' && performance.now() - WLT > 2000)) rebuildLayer();
  const [ox, oy] = w2s(0, 0), z = R.cam.z;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(WFILL, ox, oy, WORLD * z, WORLD * z);
  ctx.lineJoin = ctx.lineCap = 'round';
  if (z > .85 || W.lens !== 'none') { segPath(ctx, WPSEGS, ox, oy, z); ctx.strokeStyle = 'rgba(30,22,12,.32)'; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]); }
  for (const o in WSEGS) { segPath(ctx, WSEGS[o], ox, oy, z); ctx.strokeStyle = 'rgba(10,8,6,.4)'; ctx.lineWidth = 3.6; ctx.stroke(); ctx.strokeStyle = rgba(hexRgb(colOf(o)), .8); ctx.lineWidth = 1.6; ctx.stroke(); }
  if (W.lens === 'trade') {   // corridors between the exchanges, and the roads of your partners
    ctx.setLineDash([6, 6]); ctx.lineDashOffset = -R.time * 12; ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 2;
    for (let i = 0; i < W.mk.length; i++) for (let j = i + 1; j < W.mk.length; j++) { const a = W.provs[W.mk[i].prov], b = W.provs[W.mk[j].prov]; const [ax, ay] = w2s(a.x, a.y), [bx, by] = w2s(b.x, b.y); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,209,102,.4)';
    for (const k of G.kingdoms) for (const o of G.kingdoms) if (k.id < o.id && trading(k.id, o.id)) { const [ax, ay] = w2s(k.x, k.y), [bx, by] = w2s(o.x, o.y); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  ctx.restore();
}
function drawWorldTop(ctx) {
  const W = G.world, z = R.cam.z, s = clamp(z * .9, .5, 1.6), t = R.time, rev = G.dev.reveal;
  // provinces: a small crest at each seat of local power
  for (const p of W.provs) {
    if (p.seat || !visibleAt(p.x, p.y)) continue; const [px, py] = w2s(p.x, p.y); if (!onScreen(px, py)) continue;
    const col = colOf(p.owner), r = 6.5 * s;
    if (p.siege) { ctx.strokeStyle = `rgba(255,90,60,${.6 + .4 * Math.sin(t * 6)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, py, r * 2.1 + Math.sin(t * 5) * 2, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = 'rgba(10,8,6,.75)'; ctx.beginPath(); ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py - r); ctx.lineTo(px + r, py + r * .2); ctx.quadraticCurveTo(px, py + r * 1.5, px - r, py + r * .2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
    if (p.mkt) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(px, py - r * .1, r * 1.55, 0, TAU); ctx.stroke(); }
    if (p.choke) { ctx.fillStyle = '#e8d9a8'; ctx.beginPath(); ctx.moveTo(px, py - r * 2.3); ctx.lineTo(px + 3 * s, py - r * 1.5); ctx.lineTo(px - 3 * s, py - r * 1.5); ctx.fill(); }
    ctx.fillStyle = col; ctx.font = `${Math.round(8 * s)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.mkt ? '⚖' : PTYPE[p.type].icon, px, py - r * .15);
    if (W.lens !== 'none' || z >= 1.5) pill(ctx, px, py + r * 2.3, p.name, col, 10);
    R.hits.push({ kind: 'prov', id: p.id, x: px, y: py, r: 13 * s });
  }
  // caravans on the roads
  for (const c of W.cvs) {
    const [wx, wy] = bez(c, c.p); if (!(visibleAt(wx, wy) || W.lens === 'trade')) continue; const [px, py] = w2s(wx, wy); if (!onScreen(px, py)) continue;
    ctx.fillStyle = c.kind === 'merchant' ? '#ffd166' : colOf(c.owner); ctx.strokeStyle = 'rgba(10,8,6,.8)'; ctx.lineWidth = 1;
    ctx.fillRect(px - 3 * s, py - 2 * s, 6 * s, 4 * s); ctx.strokeRect(px - 3 * s, py - 2 * s, 6 * s, 4 * s);
  }
  // hosts in the field
  for (const h of W.hosts) {
    const [wx, wy] = hostPos(h), k = kingdomById(h.owner); if (!k || !(rev || visibleAt(wx, wy) || intelOf(k) >= 55)) continue;
    const [px, py] = w2s(wx, wy), col = hexRgb(k.color);
    if (h.phase === 'march') { ctx.beginPath(); for (let i = 0; i <= 18; i++) { const [ax, ay] = bez(h, lerp(h.p, 1, i / 18)); const [sx, sy] = w2s(ax, ay); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); } ctx.setLineDash([5, 6]); ctx.lineDashOffset = -t * 20; ctx.strokeStyle = rgba(col, h.foe === 'you' ? .95 : .6); ctx.lineWidth = h.foe === 'you' ? 2.2 : 1.5; ctx.stroke(); ctx.setLineDash([]); }
    if (!onScreen(px, py)) continue;
    const g = genById(h.gen), ring = h.phase === 'siege' && provById(h.tp) && provById(h.tp).siege ? clamp((W.clock - provById(h.tp).siege.start) / (provById(h.tp).siege.end - provById(h.tp).siege.start), 0, 1) : null;
    drawMarker(ctx, px, py - 6 * s, s, col, g ? g.name[0] : '⚑', t, h.id + 999, ring);
    R.hits.push({ kind: 'host', id: h.id, x: px, y: py - 6 * s, r: 14 * s, pri: 1 });
  }
}
(function hookMap() {
  const _dwe = drawWorldEntities;
  drawWorldEntities = function (ctx, night) { const ok = G && G.world && G.world.provs && WGRID; if (ok) drawWorldLayer(ctx); _dwe(ctx, night); if (ok) drawWorldTop(ctx); };
  // lens bar
  const bar = document.createElement('div'); bar.id = 'lensbar';
  bar.innerHTML = Object.entries(LENS).map(([id, [ic, nm]]) => `<button data-w="lens" data-v="${id}" title="Map lens: ${nm}"><span>${ic}</span><em>${nm}</em></button>`).join('');
  document.body.appendChild(bar);
  setInterval(() => { if (!G || !G.world) return; bar.classList.toggle('hidden', !!(UI.inCity || UI.inSpace)); for (const b of bar.children) b.classList.toggle('on', b.dataset.v === G.world.lens); }, 400);
})();

/* ---------- inspecting provinces and hosts ---------- */
const insHead = (glyph, col, title, sub) => `<div class="ins-head"><div class="ins-glyph" style="background:radial-gradient(circle at 30% 25%,${col}55,${col}11);color:${col};border-color:${col}66">${glyph}</div><div class="grow"><div class="h big">${title}</div><div class="mute small">${sub}</div></div><button class="btn ghost sm" data-act="deselect">✕</button></div>`;
const devCost = p => ({ stone: 1200 * p.dev, wood: 1200 * p.dev, gold: 300 * p.dev });
const fortCost = p => ({ stone: 3000 * (p.fort + 1), gold: 600 * (p.fort + 1) });
const pacifyCost = p => Math.round((400 + p.unrest * 20) / 50) * 50;
const costStr = c => Object.entries(c).map(([r, v]) => `${fmt(v)} ${RES_NAME[r]}`).join(', ');
function provInspect(p) {
  const W = G.world, k = p.owner && p.owner !== 'you' ? kingdomById(p.owner) : null, I = k ? intelOf(k) : 100, T = PTYPE[p.type];
  const sub = `${T.name}${p.choke ? ' · Chokepoint' : ''}${p.mkt ? ' · Exchange' : ''} · ${p.owner ? nameOf(p.owner) : p.rebel || 'Free lands'}`;
  let h = insHead(p.mkt ? '⚖' : T.icon, colOf(p.owner), p.name, sub);
  h += `<div class="kv"><div><small>Development</small><b>${p.dev} / 5</b></div><div><small>Fortifications</small><b>${p.fort} / 3</b></div><div><small>Unrest</small><b style="color:${p.unrest > 60 ? 'var(--red)' : 'inherit'}">${Math.round(p.unrest)}</b></div><div><small>Defenders</small>${p.owner === 'you' || !p.owner ? `<b>${fmt(sum(defenderSide(p).tr))}</b>` : est(sum(defenderSide(p).tr), I, p.id)}</div></div>`;
  h += `<div class="small mute">Yields ${RES.map(r => `${ic(r)} ${T.y[r].toFixed(1)}`).join(' ')}${p.core && p.core !== p.owner ? ` · <span style="color:#ffb070">old lands of ${nameOf(p.core)}</span>` : ''}</div>`;
  if (p.siege) h += `<div class="warnbox">Besieged by ${nameOf(p.siege.by)}: falls in ${fmtT(Math.max(0, p.siege.end - W.clock))}${p.owner === 'you' && W.offline ? ' (paused)' : ''}.</div>`;
  let b = '';
  if (p.owner === 'you') {
    if (!p.seat) b += `<button class="btn sm grn" data-w="develop" data-id="${p.id}" title="${costStr(devCost(p))}">Develop</button><button class="btn sm" data-w="fortify" data-id="${p.id}" title="${costStr(fortCost(p))}">Fortify</button>`;
    if (p.unrest > 10) b += `<button class="btn sm ghost" data-w="pacify" data-id="${p.id}" title="${fmt(pacifyCost(p))} Gold">Pacify</button>`;
    if (p.siege) b += `<button class="btn sm red" data-act="attack">⚔ Relieve</button>`;
  } else if (p.seat) b += `<span class="dim small">The capital of ${nameOf(p.owner)}. Lay siege to the city itself.</span>`;
  else {
    if (k && k.stance !== 'war') h += `<div class="warnbox">Marching on ${p.name} is an act of war against ${k.name}${pacted('you', k.id) ? ', and breaks your oath' : ''}.</div>`;
    b += `<button class="btn red" data-act="attack">⚔ ${p.owner ? 'Conquer' : 'Claim by force'}</button>`;
  }
  return h + `<div class="row end">${b}</div>`;
}
function hostInspect(hv) {
  const W = G.world, h = hv, k = kingdomById(h.owner), I = intelOf(k), g = genById(h.gen), p = provById(h.tp);
  const what = { march: `Marching on ${p ? p.name : '?'}`, siege: `Besieging ${p ? p.name : '?'}`, home: 'Returning home', hold: `Waiting outside ${p ? p.name : '?'}` }[h.phase];
  let x = insHead('⚑', k.color, `${k.short} Host`, what);
  x += `<div class="kv"><div><small>Troops</small>${est(sum(h.troops), Math.max(I, visibleAt(...hostPos(h)) && G.b.watchtower >= 1 ? 70 : 35), 'h' + h.id)}</div><div><small>General</small><b>${g ? (I >= 30 ? `${g.name} · Lv ${g.lvl}` : g.name) : 'none'}</b></div><div><small>Purpose</small><b>${h.purpose || '—'}</b></div></div>`;
  if (g && I >= 55) x += `<div class="small mute">${g.tal.map(t => `<span class="wtal" title="${GTAL[t].d}">${GTAL[t].name}</span>`).join(' ')}${g.vsYou >= 2 ? ' <span class="wrival">your rival</span>' : ''}</div>`;
  if (k.stance === 'war') x += `<div class="row end"><button class="btn red" data-act="attack">⚔ Intercept</button></div>`;
  return x;
}
(function hookInspect() {
  const _ri = renderInspect;
  renderInspect = function () {
    if (!UI.sel || (UI.sel.kind !== 'prov' && UI.sel.kind !== 'host') || !G.world) return _ri();
    const box = $('#inspect'), e = entityOf(UI.sel); if (!e) { UI.sel = null; box.classList.add('hidden'); return; }
    const h = UI.sel.kind === 'prov' ? provInspect(e.ref) : hostInspect(e.ref);
    if (box._h !== h) { box.innerHTML = h; box._h = h; } box.classList.remove('hidden');
  };
})();

/* ---------- the Realms command centre ---------- */
UI.wsub = 'court'; UI.wAmt = 5000; UI.wcf = 'all';
function wsubBar() { const S = { court: '♛ Court', realms: '⚑ Realms', intel: '◉ Intel', markets: '⚖ Markets', chron: '✎ Chronicle' }; return `<div class="wsub">${Object.entries(S).map(([id, n]) => `<button class="${UI.wsub === id ? 'on' : ''}" data-w="sub" data-v="${id}">${n}${id === 'court' && G.world.dec.length ? ` <i>${G.world.dec.length}</i>` : ''}</button>`).join('')}</div>`; }
function newRealmsTab() {
  if (!G.world || !G.world.provs) return _oldRealms();
  const v = { court: courtTab, realms: realmsList, intel: intelTab, markets: marketsTab, chron: chronTab }[UI.wsub] || courtTab;
  return wsubBar() + v();
}
const _oldRealms = realmsTab;
function decCard(d) {
  const D = DEC[d.kind], deflt = (D.opts(d.data).find(o => o[0] === (G.world.deleg.decisions ? D.def(d.data) : D.safe)) || [, ''])[1].split(' · ')[0];
  return `<div class="card wdec"><div class="row sp"><span class="h">${D.title(d.data)}</span><span class="time">⧗ ${fmtT(Math.max(0, d.until - G.world.clock))}</span></div><div class="small mt">${D.text(d.data)}</div>
    <div class="dipbtns">${D.opts(d.data).map(([v, l], i) => `<button class="btn sm ${i === 0 ? 'grn' : 'ghost'}" data-w="dec" data-id="${d.id}" data-v="${v}">${l}</button>`).join('')}</div><div class="dim small">If unanswered: ${deflt.toLowerCase()}.</div></div>`;
}
function envoyCards() {
  let h = '';
  for (const e of G.envoys) {
    const k = kingdomById(e.from), fresh = !(UI.seenEnv ||= new Set()).has(e.id); UI.seenEnv.add(e.id);
    h += `<div class="card envoy${fresh ? ' fresh' : ''}" style="border-color:${k.color}66;box-shadow:0 0 24px ${k.color}22"><div class="row sp"><span class="h" style="color:${k.color}">✉ ${k.name}</span><span class="time">⧗ ${fmtT(e.at - G.t)}</span></div>
      <div class="small mt">${envoyText(e)}</div><div class="row end mt"><button class="btn ghost sm" data-act="envoy" data-id="${e.id}" data-v="0">Decline</button><button class="btn grn sm" data-act="envoy" data-id="${e.id}" data-v="1">Accept</button></div></div>`;
  }
  return h;
}
const tog = (key, label, desc) => `<label class="toggle" data-w="deleg" data-v="${key}"><span class="sw ${G.world.deleg[key] ? 'on' : ''}"></span><span><b>${label}</b> <span class="mute small">· ${desc}</span></span></label>`;
function courtTab() {
  const W = G.world, mine = provsOf('you'), D = DOCTRINE[W.doctrine], since = W.chron.filter(e => e.c > (W.look || 0) && e.imp >= 2).length, cd = Math.max(0, W.docAt + DAY - W.clock);
  let h = `<div class="card hero"><div class="row sp"><span class="h big">♛ The Ember Crown</span><span class="stance" style="color:#f2c14e;border-color:#f2c14e55">${D.icon} ${D.name}</span></div>
    <div class="mute small">${wDate()} · ${mine.length} provinces · ${Math.round(shareOf('you') * 100)}% of the Reach · Honor ${Math.round(G.honor)} (${honorTitle(G.honor)})</div>
    <div class="kv"><div><small>Allies</small><b>${allies().length}</b></div><div><small>At war</small><b style="color:${ais().some(k => k.stance === 'war') ? 'var(--red)' : 'inherit'}">${ais().filter(k => k.stance === 'war').length}</b></div><div><small>Trade</small><b>${tradePartners()}</b></div><div><small>Vassals</small><b>${ais().filter(k => k.civ.overlord === 'you').length}</b></div></div>
    ${since ? `<div class="row sp wsince"><span>${since} notable event${since > 1 ? 's' : ''} since you last looked</span><button class="btn sm" data-w="since">Read</button></div>` : ''}</div>`;
  if (W.dec.length) h += `<div class="sect">Crown Decisions · ${W.dec.length}</div>` + W.dec.map(decCard).join('');
  if (G.envoys.length) h += `<div class="sect">Envoys Awaiting · ${G.envoys.length}</div>` + envoyCards();
  if (!W.dec.length && !G.envoys.length) h += `<div class="dim small" style="margin:10px 2px">No decisions await. Your steward handles the routine business of the crown.</div>`;
  h += `<div class="sect">National Doctrine</div><div class="wdocs">${Object.entries(DOCTRINE).map(([id, d]) => `<button class="wdoc ${W.doctrine === id ? 'on' : ''}" data-w="doctrine" data-v="${id}" ${cd && W.doctrine !== id ? 'disabled' : ''}><b>${d.icon} ${d.name}</b><span>${d.desc}</span></button>`).join('')}</div>${cd ? `<div class="dim small">The court will consider a new doctrine in ${fmtT(cd)}.</div>` : ''}`;
  h += `<div class="sect">Delegated Authority</div><div class="card">${tog('envoys', 'Steward answers routine envoys', 'pacts, trade, deals and aid by your doctrine; tribute demands only at the last moment')}${tog('contracts', 'Steward fulfils contracts', 'only when your stores hold four times the amount')}${tog('decisions', 'Lapsed decisions follow your doctrine', 'otherwise the safest choice. While you are away the steward never spends gold or starts a war')}</div>`;
  h += `<div class="sect">Your Provinces · ${mine.length}</div>` + mine.map(p => `<div class="card wprov"><div class="row sp"><span class="h">${PTYPE[p.type].icon} ${p.name}</span><span class="small mute">${typeof settleName === 'function' ? `${settleName(p)} · ${WALL_TIERS[p.fort]}${projOf(p) ? ' · ⧗ ' + fmtT(Math.max(0, projOf(p).end - G.t)) : ''}` : `Dev ${p.dev} · Fort ${p.fort}`}${p.unrest > 15 ? ` · <span style="color:#ffb070">Unrest ${Math.round(p.unrest)}</span>` : ''}</span></div>${p.siege ? `<div class="small" style="color:var(--red)">Besieged by ${shortOf(p.siege.by)} · falls in ${fmtT(Math.max(0, p.siege.end - W.clock))}</div>` : ''}
    <div class="row end">${p.seat ? '' : `<button class="btn sm grn" data-w="develop" data-id="${p.id}" title="${costStr(devCost(p))}">Develop</button><button class="btn sm" data-w="fortify" data-id="${p.id}" title="${costStr(fortCost(p))}">Fortify</button>`}${p.unrest > 10 ? `<button class="btn sm ghost" data-w="pacify" data-id="${p.id}">Pacify · ${fmt(pacifyCost(p))} Gold</button>` : ''}<button class="btn ghost sm" data-w="goto" data-id="${p.id}">⌖</button></div></div>`).join('');
  const free = frontier('you').filter(p => !p.owner);
  h += `<div class="dim small">Provinces add to your production. ${free.length ? `${free.length} free province${free.length > 1 ? 's' : ''} border${free.length > 1 ? '' : 's'} your lands: ${free.map(p => `<a data-w="goto" data-id="${p.id}">${p.name}</a>`).join(', ')}. March on one to claim it.` : ''}</div>`;
  h += `<div class="sect">Dispatches</div><div class="card wnot">${Object.entries(NOTIF_CATS).map(([c, n]) => `<div class="row sp small"><span>${n}</span>${c === 'you' ? '<span class="dim">always pop up</span>' : `<button class="btn ghost sm" data-w="notif" data-v="${c}">${{ toast: 'Pop-up and Annals', annals: 'Annals only', off: 'Chronicle only' }[W.notif[c]]}</button>`}</div>`).join('')}</div>`;
  return h;
}
const dimChip = (n, v, bad) => { const c = bad ? (v > 40 ? 'var(--red)' : v > 15 ? '#ffb070' : 'var(--mute)') : v > 15 ? 'var(--green)' : v < -15 ? 'var(--red)' : 'var(--mute)'; return `<div><small>${n}</small><b style="color:${c}">${v > 0 && !bad ? '+' : ''}${Math.round(v)}</b></div>`; };
function realmCard(k) {
  const W = G.world, c = k.civ, C = civOf(k), I = intelOf(k), S = STANCE[k.stance], t = tieOf(k.id, 'you'), rel = Math.round(k.rel), T = TRAITS[k.trait];
  const bar = rel >= 0 ? `left:50%;width:${rel / 2}%;background:linear-gradient(90deg,#2a925f,#72e3a6)` : `left:${50 + rel / 2}%;width:${-rel / 2}%;background:linear-gradient(90deg,#ff6b5e,#b72f36)`;
  let b = `<button class="btn ghost sm" data-act="gift" data-id="${k.id}">❖ Gift</button>`;
  if (!k.trade && k.stance !== 'war' && !W.sanc[k.id]) b += dipBtn(k, 'trade', '⇄ Trade', dipScore(k, 'trade'), DIP_NEED.trade, 'grn');
  if (k.stance === 'neutral') b += dipBtn(k, 'pact', '⛨ Pact', dipScore(k, 'pact'), DIP_NEED.pact, 'grn');
  if (k.stance === 'pact') b += dipBtn(k, 'alliance', '✦ Alliance', dipScore(k, 'alliance'), DIP_NEED.alliance, 'grn') + dipBtn(k, 'breakPact', 'Break Pact');
  if (k.stance === 'alliance') b += dipBtn(k, 'leave', 'Release');
  if (k.stance === 'war') { const free = dipScore(k, 'peace') >= DIP_NEED.peace; b += `<button class="btn sm grn" data-act="dip" data-a="peace" data-id="${k.id}">☮ Peace${free ? '' : ` · ${fmt(reparations(k))} Gold`}</button>`; }
  if (k.stance === 'neutral' || k.stance === 'war') b += dipBtn(k, 'tribute', '⚖ Demand Tribute', dipScore(k, 'tribute'), tributeNeed(k));
  if (k.stance !== 'war') b += dipBtn(k, 'war', '⚔ War', null, 0, 'red');
  b += `<button class="btn ghost sm" data-w="embargo" data-id="${k.id}">${W.sanc[k.id] ? 'Lift embargo' : '⊘ Embargo'}</button><button class="btn ghost sm" data-act="locate" data-id="${k.id}">⌖</button>`;
  const wars = G.kingdoms.filter(o => o.id !== k.id && atWar(k.id, o.id)).map(o => shortOf(o.id)), frs = G.kingdoms.filter(o => o.id !== k.id && allied(k.id, o.id)).map(o => shortOf(o.id));
  const gens = W.gens.filter(g => g.realm === k.id && g.status === 'serving');
  return `<div class="card realm wrealm" style="border-left:3px solid ${k.color}">
    <div class="row sp"><span class="h" style="color:${k.color}">${k.name}</span><span class="stance" style="color:${S.col};border-color:${S.col}55">${S.icon} ${S.name}</span></div>
    <div class="mute small">${C.gov} · ${C.culture}${typeof facOf === 'function' && facOf(k) && FAC_NAME[facOf(k)] !== k.name ? ` · of the ${FAC_NAME[facOf(k)]}` : ''}${typeof nationOfCity === 'function' && nationOfCity(k) ? ` · ${nationOfCity(k).icon} ${nationOfCity(k).name}` : ''} · <span class="trait" title="${T.desc}">${T.name}</span>${c.overlord ? ` · vassal of ${shortOf(c.overlord)}` : ''}${W.sanc[k.id] ? ' · <span style="color:var(--red)">embargoed</span>' : k.trade ? ' · <span style="color:#ffd166">⇄ trading</span>' : ''}</div>
    ${C.ethos ? `<div class="dim small wethos">“${C.ethos}”</div>` : ''}
    <div class="small mt">♛ <b>${k.warlord}</b>${I >= 25 ? `, ${Math.floor(c.ruler.age)} · ${c.ruler.traits.map(x => LTRAIT[x].name).join(', ')} · legitimacy ${Math.round(c.ruler.legit)}` : ''}${c.civil ? ` · <span style="color:#ff9f5e">civil war with ${c.civil.name}</span>` : ''}</div>
    ${I >= 45 && c.heir ? `<div class="dim small">Heir: ${c.heir.name}, ${Math.floor(c.heir.age)}</div>` : ''}
    <div class="kv"><div><small>Provinces</small><b>${provsOf(k.id).length}</b></div><div><small>Army</small>${est(sum(k.troops), I, k.id + 'a')}</div><div><small>Treasury</small>${est(k.res.gold, I - 15, k.id + 'g')}</div><div><small>Stability</small><b style="color:${c.stab < 35 ? 'var(--red)' : 'inherit'}">${I >= 30 ? Math.round(c.stab) : '?'}</b></div></div>
    ${typeof civCity === 'function' && civCity(k) ? (cc => `<div class="small"><span class="mute">Capital:</span> City Level ${I >= 35 ? cc.lv : '?'} · ${cc.works} <span class="dim">(${cc.identity})</span></div>`)(civCity(k)) : ''}
    <div class="small"><span class="mute">Ambition:</span> ${I >= 60 && c.goal ? c.goal.label : '<span class="dim">their council keeps its counsel</span>'}</div>
    ${wars.length || frs.length ? `<div class="small">${wars.length ? `<span style="color:var(--red)">⚔ ${wars.join(', ')}</span> ` : ''}${frs.length ? `<span style="color:var(--green)">✦ ${frs.join(', ')}</span>` : ''}</div>` : ''}
    <div class="kv wdims">${dimChip('Trust', t.trust)}${dimChip('Respect', t.respect)}${dimChip('Affinity', t.aff)}${dimChip('Ties', t.inter)}${dimChip('Tension', t.tension, true)}${dimChip('Grievance', t.griev, true)}</div>
    <div class="relbar"><i style="${bar}"></i><span class="mid"></span></div>
    <div class="row sp small"><span class="mute">Relations <b style="color:${rel >= 0 ? 'var(--green)' : 'var(--red)'}">${rel > 0 ? '+' : ''}${rel}</b></span><span class="mute">Intel ${Math.round(I)}%</span></div>
    ${I >= 30 ? `<div class="small wgens">${gens.map(g => `<span class="wgen" title="${I >= 55 ? g.tal.map(x => GTAL[x].name + ': ' + GTAL[x].d).join('\n') : 'talents unknown'}">${g.name} · Lv ${g.lvl}${g.vsYou >= 2 ? ' <i class="wrival">rival</i>' : ''}</span>`).join('')}</div>` : ''}
    <div class="dipbtns">${b}</div></div>`;
}
function realmsList() { return `<div class="dim small" style="margin:6px 2px">Every crown runs its own economy, armies, generals and ambitions. What you can see depends on your intelligence.</div>` + ais().map(realmCard).join(''); }
function intelTab() {
  const W = G.world;
  let h = `<div class="sect">The Web of Crowns</div><canvas id="politics" width="704" height="420"></canvas>
    <div class="legend wleg"><span><i style="background:#ff6b5e"></i>War</span><span><i style="background:#72e3a6"></i>Alliance</span><span><i style="background:#7cc4ff"></i>Pact</span><span><i style="background:#ffd166"></i>Trade</span><span><i style="background:#c084fc"></i>Vassal</span><span><i style="background:#ff9f5e;opacity:.5"></i>Tension</span></div>`;
  h += `<div class="sect">Your Agents</div>` + ais().map(k => { const I = intelOf(k), lv = W.spies[k.id] || 0; return `<div class="row sp wagent"><span style="color:${k.color}">${k.short}</span><span class="wibar"><i style="width:${I}%"></i></span><span class="small">${Math.round(I)}%</span><button class="btn ghost sm" data-w="spy" data-id="${k.id}" ${lv >= 3 ? 'disabled' : ''}>${lv >= 3 ? 'Network complete' : `Agents ${lv}/3 · ${fmt(700 * (lv + 1))} Gold`}</button></div>`; }).join('') + `<div class="dim small">Intelligence comes from your Skywatch Spire, treaties, trade and agents. Above 35% figures are estimated; above 70% they are confirmed. Agents may be unmasked.</div>`;
  const hosts = W.hosts.filter(x => { const k = kingdomById(x.owner); return k && (G.dev.reveal || visibleAt(...hostPos(x)) || intelOf(k) >= 55); });
  h += `<div class="sect">Hosts in the Field · ${hosts.length}</div>` + (hosts.length ? hosts.map(x => { const k = kingdomById(x.owner), g = genById(x.gen), p = provById(x.tp); return `<div class="row sp small whost"><span style="color:${k.color}">⚑ ${k.short}${g ? ' · ' + g.name : ''}</span><span>${{ march: '→', siege: '♜', home: '↩', hold: '…' }[x.phase]} ${p ? p.name : ''}</span><span>${est(sum(x.troops), intelOf(k), 'h' + x.id)}</span><button class="btn ghost sm" data-w="gohost" data-id="${x.id}">⌖</button></div>`; }).join('') : '<div class="dim small">No known armies are on the move.</div>');
  const gens = W.gens.filter(g => g.status !== 'yours' && (g.status === 'free' || intelOf(kingdomById(g.realm)) >= 30)).sort((a, b) => b.lvl - a.lvl);
  h += `<div class="sect">Generals of the Reach</div><table class="tt wgt"><tr><th>General</th><th>Realm</th><th>Lv</th><th>Record</th><th>Talents</th></tr>${gens.map(g => { const I = g.status === 'free' ? 100 : intelOf(kingdomById(g.realm)); return `<tr><td>${g.name}${g.vsYou >= 2 ? ' <i class="wrival">rival</i>' : ''}</td><td style="color:${colOf(g.realm)}">${g.status === 'free' ? 'masterless' : shortOf(g.realm)}</td><td>${I >= 45 ? g.lvl : '?'}</td><td>${g.wins}–${g.losses}${g.vsYou ? ` · vs you ${g.lostToYou}–${g.beatYou}` : ''}</td><td class="small">${I >= 55 ? g.tal.map(t => GTAL[t].name).join(', ') : '?'}</td></tr>`; }).join('')}</table>`;
  return h;
}
const spark = a => { if (a.length < 2) return ''; const mn = Math.min(...a), mx = Math.max(...a), r = Math.max(.05, mx - mn); return `<svg class="wspark" viewBox="0 0 60 16"><polyline fill="none" stroke="currentColor" stroke-width="1.4" points="${a.map((v, i) => `${(i / (a.length - 1) * 58 + 1).toFixed(1)},${(15 - (v - mn) / r * 14).toFixed(1)}`).join(' ')}"/></svg>`; };
function marketsTab() {
  const W = G.world;
  let h = `<div class="row sp" style="margin:8px 2px"><span class="small mute">Trade in lots of</span><span>${[1000, 5000, 25000].map(a => `<button class="btn sm ${UI.wAmt === a ? '' : 'ghost'}" data-w="amt" data-v="${a}">${fmt(a)}</button>`).join('')}</span></div>`;
  W.mk.forEach((m, i) => {
    const p = W.provs[m.prov], why = marketClosed(m);
    h += `<div class="card wmk"><div class="row sp"><span class="h">⚖ ${m.name}</span><span class="small" style="color:${colOf(p.owner)}">${shortOf(p.owner)}</span></div>${why ? `<div class="small" style="color:var(--red)">Closed: ${why}</div>` : m.disrupt > W.clock ? '<div class="small" style="color:#ffb070">Bandits on the roads: prices are climbing</div>' : ''}
      <table class="wmt"><tr><th></th><th>Buy /1k</th><th>Sell /1k</th><th></th><th></th></tr>${MRES.map(r => { const hs = [...m.hist[r], m.px[r]], up = hs.length > 1 && hs[hs.length - 1] > hs[hs.length - 2]; return `<tr><td>${ic(r)} ${RES_NAME[r]}</td><td>${fmt(unitPrice(m, r, true) * 1000)}</td><td>${fmt(unitPrice(m, r, false) * 1000)}</td><td style="color:${up ? '#ff9f5e' : '#72e3a6'}">${spark(hs)}</td><td class="wtb"><button class="btn sm grn" data-w="buy" data-id="${i}" data-v="${r}" ${why ? 'disabled' : ''}>Buy</button><button class="btn sm ghost" data-w="sell" data-id="${i}" data-v="${r}" ${why ? 'disabled' : ''}>Sell</button></td></tr>`; }).join('')}</table></div>`;
  });
  h += `<div class="dim small">Prices are in Gold for 1,000 units and move with harvests, wars, famines, bandits and the caravans that carry goods between exchanges. Fee ${Math.round(marketFee(W.mk[0] || { prov: 0 }) * 100)}%${W.doctrine === 'commerce' ? ' (reduced by Commercial Expansion)' : ''}.</div>`;
  h += `<div class="sect">Contracts · ${W.contracts.length}</div>` + (W.contracts.length ? W.contracts.map(c => `<div class="card wcon"><div class="row sp"><span class="h" style="color:${colOf(c.from)}">${nameOf(c.from)}</span><span class="time">⧗ ${fmtT(c.until - W.clock)}</span></div><div class="small">Wants ${fmt(c.amt)} ${RES_NAME[c.res]} and pays <b>${fmt(c.pay)} Gold</b>.</div><div class="row end"><button class="btn sm grn" data-w="fulfil" data-id="${c.id}" ${G.res[c.res] < c.amt ? 'disabled' : ''}>Deliver</button></div></div>`).join('') : '<div class="dim small">No realm is asking for supplies right now.</div>');
  const parts = ais().filter(k => k.trade), cv = W.cvs.filter(c => c.to === 'you' || c.owner === 'you').length;
  h += `<div class="sect">Your Trade Routes · ${parts.length}</div><div class="small">${parts.length ? parts.map(k => `<span style="color:${k.color}">⇄ ${k.short}</span>`).join(' · ') + ` · ${cv} caravan${cv === 1 ? '' : 's'} on the road` : '<span class="dim">Open trade with a realm to send caravans.</span>'}</div>${W.tradeLog.length ? `<div class="dim small mt">${W.tradeLog.slice(0, 5).map(x => `+${fmt(x.g)} Gold from ${shortOf(x.from)}`).join(' · ')}</div>` : ''}`;
  const sanc = Object.keys(W.sanc); if (sanc.length) h += `<div class="sect">Embargoes</div><div class="small">${sanc.map(id => `<span style="color:${colOf(id)}">⊘ ${shortOf(id)}</span> <button class="btn ghost sm" data-w="embargo" data-id="${id}">Lift</button>`).join(' ')}</div>`;
  return h;
}
function chronTab() {
  const W = G.world; W.look = W.clock;
  const cats = { all: 'All', you: '' + CN() + '', steward: 'Steward', war: 'Wars', siege: 'Sieges', politics: 'Politics', succession: 'Rulers', rebellion: 'Crises', economy: 'Trade' };
  const list = W.chron.filter(e => UI.wcf === 'all' ? e.imp >= 1 : e.cat === UI.wcf).slice(0, 70);
  const S = W.stats;
  return `<div class="wcfil">${Object.entries(cats).map(([c, n]) => `<button class="btn sm ${UI.wcf === c ? '' : 'ghost'}" data-w="cf" data-v="${c}">${n}</button>`).join('')}</div>
    <div class="dim small" style="margin:4px 2px">${S.wars} wars · ${S.peace} treaties · ${S.captures} provinces changed hands · ${S.successions} successions · ${S.rebellions} rebellions · ${S.caravans} caravans arrived</div>
    <div class="card annals wchron">${list.map(e => `<div><span class="dim">${wDate(e.c)}</span> <i class="wci">${CAT_ICON[e.cat] || '·'}</i> <span style="color:${e.col}">${e.msg}</span></div>`).join('') || '<div class="dim">The chronicle is still blank.</div>'}</div>`;
}
function sinceHTML(fresh, secs) {
  if (!fresh || !fresh.length) return '';
  const imp = fresh.filter(e => e.imp >= 2 || e.who.includes('you')), cnt = {}; for (const e of fresh) cnt[e.cat] = (cnt[e.cat] || 0) + 1;
  return `<div class="sect">The Reach while you were away${secs ? ` · ${fmtT(secs)}` : ''}</div><div class="small">${Object.entries(cnt).map(([c, n]) => `${CAT_ICON[c] || ''} ${n} ${NOTIF_CATS[c] ? NOTIF_CATS[c].toLowerCase() : c}`).join(' · ')}</div>
    <div class="card annals wchron">${imp.slice(0, 12).map(e => `<div><i class="wci">${CAT_ICON[e.cat] || '·'}</i> <span style="color:${e.col}">${e.msg}</span></div>`).join('') || '<div class="dim">Nothing of note.</div>'}</div><div class="dim small">Your sieges paused and no realm marched on you while you were gone.</div>`;
}
/* ---------- the Web of Crowns: an intelligence network on the real geography ---------- */
drawPolitics = function () {
  const cv = $('#politics'); if (!cv || !G.world) return;
  const x = cv.getContext('2d'), Wd = cv.width, H = cv.height, list = G.kingdoms, W = G.world, now = performance.now() / 1000; x.textAlign = 'center';
  const xs = list.map(k => k.x), ys = list.map(k => k.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sc = Math.min((Wd - 170) / Math.max(1, x1 - x0), (H - 120) / Math.max(1, y1 - y0)), ox = (Wd - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2 - 6;
  const P = id => { const k = kingdomById(id); return [ox + (k.x - x0) * sc, oy + (k.y - y0) * sc]; };
  x.clearRect(0, 0, Wd, H);
  // provinces as faint stars for context
  for (const p of W.provs) { const px = ox + (p.x - x0) * sc, py = oy + (p.y - y0) * sc; if (px < 0 || py < 0 || px > Wd || py > H) continue; x.fillStyle = rgba(hexRgb(colOf(p.owner)), p.owner ? .45 : .18); x.beginPath(); x.arc(px, py, p.mkt ? 4 : 2.2, 0, TAU); x.fill(); }
  const curve = (a, b, bend) => { const [ax, ay] = P(a), [bx, by] = P(b), mx = (ax + bx) / 2 - (by - ay) * bend, my = (ay + by) / 2 + (bx - ax) * bend; return [ax, ay, mx, my, bx, by]; };
  const line = (c, col, w, dash, alpha, glow) => { x.save(); x.strokeStyle = col; x.globalAlpha = alpha; x.lineWidth = w; if (dash) { x.setLineDash(dash); x.lineDashOffset = -now * 18; } if (glow) { x.shadowColor = col; x.shadowBlur = 12; } x.beginPath(); x.moveTo(c[0], c[1]); x.quadraticCurveTo(c[2], c[3], c[4], c[5]); x.stroke(); x.restore(); };
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i].id, b = list[j].id, t = tieOf(a, b), you = a === 'you' || b === 'you', other = kingdomById(you ? (a === 'you' ? b : a) : a), I = you ? intelOf(other) : Math.min(intelOf(kingdomById(a)), intelOf(kingdomById(b)));
    if (!you && I < 15) { line(curve(a, b, .08), '#ffffff', 1, [2, 8], .12); continue; }
    if (t.tension > 25) line(curve(a, b, .08), '#ff9f5e', 2 + t.tension / 14, null, t.tension / 260);
    if (atWar(a, b)) line(curve(a, b, .08), '#ff6b5e', 3.2, [10, 7], .95, true);
    else if (allied(a, b)) line(curve(a, b, .08), '#72e3a6', 4, null, .9, true);
    else if (pacted(a, b)) line(curve(a, b, .08), '#7cc4ff', 2.5, null, .8);
    if (trading(a, b)) { const c = curve(a, b, -.1); line(c, '#ffd166', 1.6, [2, 6], .85); const f = (now * .25 + i * .3 + j * .17) % 1, u = 1 - f; x.fillStyle = '#ffd166'; x.beginPath(); x.arc(u * u * c[0] + 2 * u * f * c[2] + f * f * c[4], u * u * c[1] + 2 * u * f * c[3] + f * f * c[5], 3.2, 0, TAU); x.fill(); }
    for (const [v, o] of [[a, b], [b, a]]) { const vk = kingdomById(v); if (vk && vk.civ && vk.civ.overlord === o) { const c = curve(v, o, .2); line(c, '#c084fc', 2.4, null, .9); const [bx, by] = P(o); x.fillStyle = '#c084fc'; x.beginPath(); x.arc(bx + (c[2] - bx) * .12, by + (c[3] - by) * .12, 4, 0, TAU); x.fill(); } }
  }
  for (const k of list) {
    const [px, py] = P(k.id), you = k.id === 'you', I = intelOf(k), pw = you ? realmPower() : I >= 15 ? kingdomPower(k) : 0, r = you ? 36 : clamp(20 + Math.sqrt(pw) / 20, 22, 42), col = k.color || '#f2c14e', c = hexRgb(col);
    const g = x.createRadialGradient(px - r * .3, py - r * .3, 1, px, py, r); g.addColorStop(0, rgbf(c, 1.5)); g.addColorStop(1, rgbf(c, .55));
    x.save(); x.shadowColor = col; x.shadowBlur = 22; x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); x.restore();
    x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,255,255,.85)'; if (!you && I < 35) x.setLineDash([4, 4]); x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke(); x.setLineDash([]);
    if (!you && k.civ) { x.strokeStyle = k.civ.stab < 35 ? '#ff6b5e' : '#72e3a6'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * (I >= 30 ? k.civ.stab / 100 : 0)); x.stroke(); }
    x.fillStyle = '#fff'; x.font = `700 ${Math.round(r * .9)}px Cinzel,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(you ? 'A' : I < 15 ? '?' : (k.short || k.name)[0], px, py + 2);
    const label = you ? '' + CN() + '' : k.short, sub = you ? DOCTRINE[G.world.doctrine].name : k.civ.civil ? 'civil war' : k.warlord;
    x.font = '700 26px Cinzel,serif'; x.lineWidth = 6; x.strokeStyle = 'rgba(6,9,16,.9)'; x.strokeText(label, px, py + r + 26); x.fillStyle = col; x.fillText(label, px, py + r + 26);
    x.font = '17px sans-serif'; x.strokeText(sub, px, py + r + 48); x.fillStyle = 'rgba(230,220,200,.85)'; x.fillText(sub, px, py + r + 48);
  }
};
TABS.realms = newRealmsTab;
setInterval(() => { if (UI.tab === 'realms' && UI.wsub === 'intel' && !document.hidden) drawPolitics(); }, 120);

/* ---------- actions ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-w]'); if (!el || el.disabled || !G.world) return;
  const W = G.world, a = el.dataset.w, v = el.dataset.v, id = el.dataset.id; let err = null;
  const pay = c => { for (const r in c) if (G.res[r] < c[r]) return `You need ${costStr(c)}.`; for (const r in c) G.res[r] -= c[r]; return null; };
  switch (a) {
    case 'sub': UI.wsub = v; break;
    case 'lens': W.lens = v; W.mapDirty = true; break;
    case 'doctrine': if (v === W.doctrine) break; if (W.clock - W.docAt < DAY) { err = 'Your court needs time before changing doctrine again.'; break; } W.doctrine = v; W.docAt = W.clock; wlog('you', `${CN()} adopts a doctrine of ${DOCTRINE[v].name}.`, '#f2c14e', 2, ['you']); W.mapDirty = true; break;
    case 'deleg': W.deleg[v] = !W.deleg[v]; break;
    case 'notif': W.notif[v] = { toast: 'annals', annals: 'off', off: 'toast' }[W.notif[v]]; break;
    case 'dec': err = decide(+id, v); break;
    case 'develop': { const p = provById(id); if (p.owner !== 'you' || p.dev >= 5) break; err = pay(devCost(p)); if (!err) { p.dev++; notify(`${p.name} grows to development ${p.dev}`, 'good'); } break; }
    case 'fortify': { const p = provById(id); if (p.owner !== 'you' || p.fort >= 3) break; err = pay(fortCost(p)); if (!err) { p.fort++; notify(`${p.name}'s walls rise to level ${p.fort}`, 'good'); } break; }
    case 'pacify': { const p = provById(id); err = pay({ gold: pacifyCost(p) }); if (!err) p.unrest = Math.max(0, p.unrest - 30); break; }
    case 'goto': { const p = provById(id); R.cam.tx = p.x; R.cam.ty = p.y; UI.sel = { kind: 'prov', id }; if (UI.inCity && window.City3D) City3D.exit(); break; }
    case 'gohost': { const h = W.hosts.find(x => x.id === +id); if (h) { const [hx, hy] = hostPos(h); R.cam.tx = hx; R.cam.ty = hy; UI.sel = { kind: 'host', id: h.id }; } break; }
    case 'spy': { const lv = W.spies[id] || 0; if (lv >= 3) break; err = pay({ gold: 700 * (lv + 1) }); if (!err) { W.spies[id] = lv + 1; notify(`Your agents settle into ${nameOf(id)}`, 'good'); } break; }
    case 'embargo': { const k = kingdomById(id), t = tieOf(id, 'you'); if (W.sanc[id]) { delete W.sanc[id]; addRel(k, 3); wlog('you', `${CN()} lifts its embargo on ${k.name}.`, '#bdb49e', 1, ['you', id]); } else { W.sanc[id] = W.clock; k.trade = false; t.griev = clamp(t.griev + 12, 0, 100); t.trust = clamp(t.trust - 10, -100, 100); addRel(k, -10); wlog('you', `${CN()} embargoes ${k.name}: no caravan of theirs may enter your markets.`, '#ffb070', 2, ['you', id]); if (W.doctrine === 'collective') for (const al of allies()) { tieOf(al.id, id).trade = false; } } break; }
    case 'amt': UI.wAmt = +v; break;
    case 'buy': err = marketTrade(+id, v, UI.wAmt, true); break;
    case 'sell': err = marketTrade(+id, v, UI.wAmt, false); break;
    case 'fulfil': err = fulfil(+id); break;
    case 'cf': UI.wcf = v; break;
    case 'since': { const f = W.chron.filter(x => x.c > (W.look || 0)); W.look = W.clock; openModal(`<div class="h big" style="font-size:22px">Since you last looked</div>${sinceHTML(f, 0).replace(/<div class="dim small">Your sieges.*?<\/div>$/, '')}<div class="row end mt"><button class="btn" data-act="close">Close</button></div>`); break; }
  }
  if (err) notify(err, 'bad');
  renderPanel(true); renderInspect(); if (UI.tab === 'realms' && UI.wsub === 'intel') drawPolitics();
});

/* ---------- balance harness: run the world forward on a copy, measure, and put everything back ---------- */
function worldSnapshot() { return JSON.stringify({ w: G.world, k: G.kingdoms, res: G.res, troops: G.troops, envoys: G.envoys, annals: G.annals, reports: G.reports, honor: G.honor, marches: G.marches, intents: G.intents, cmds: G.cmds }); }
function worldRestore(s) { const o = JSON.parse(s); Object.assign(G, { world: o.w, kingdoms: o.k, res: o.res, troops: o.troops, envoys: o.envoys, annals: o.annals, reports: o.reports, honor: o.honor, marches: o.marches, intents: o.intents, cmds: o.cmds }); G.world.mapDirty = true; }
function worldReport(secs = YEAR, away = true) {
  const snap = worldSnapshot(), W = G.world, s0 = { ...W.stats }, yp0 = provsOf('you').length, n0 = window.notify, r0 = UI.onReport;
  const m = { secs, maxShare: 0, maxWarDays: 0, priceMin: 9, priceMax: 0, troopsMax: 0, troopsMin: 1e12, majorEvents: 0, longestQuietDays: 0, hostileVsYouMax: 0, warFraction: 0 };
  window.notify = () => { }; UI.onReport = null; W.quiet = true; W.offline = away;
  let lastMajor = W.clock, samples = 0, warS = 0;
  try {
    seeded(() => {
      for (let t = 0; t < secs; t += WSTEP) {
        moveEntities(WSTEP); simStep(WSTEP);
        if (W.chron[0] && W.chron[0].c >= W.clock - WSTEP && W.chron[0].imp >= 2) { m.majorEvents++; m.longestQuietDays = Math.max(m.longestQuietDays, (W.clock - lastMajor) / DAY); lastMajor = W.clock; }
        if (t % 60 === 0) {
          samples++; if (ais().some(k => anyWar(k.id))) warS++;
          for (const k of ais()) { m.maxShare = Math.max(m.maxShare, shareOf(k.id)); const n = sum(k.troops); m.troopsMax = Math.max(m.troopsMax, n); m.troopsMin = Math.min(m.troopsMin, n); }
          for (const key in W.ties) { const tw = W.ties[key].war; if (tw) m.maxWarDays = Math.max(m.maxWarDays, (W.clock - tw.since) / DAY); }
          for (const mk of W.mk) for (const r of MRES) { m.priceMin = Math.min(m.priceMin, mk.px[r]); m.priceMax = Math.max(m.priceMax, mk.px[r]); }
          m.hostileVsYouMax = Math.max(m.hostileVsYouMax, new Set(W.hosts.filter(h => h.foe === 'you').map(h => h.owner)).size);
        }
      }
    });
  } finally { W.quiet = false; W.offline = false; window.notify = n0; UI.onReport = r0; }
  m.longestQuietDays = +Math.max(m.longestQuietDays, (W.clock - lastMajor) / DAY).toFixed(2); m.maxWarDays = +m.maxWarDays.toFixed(2); m.maxShare = +m.maxShare.toFixed(3); m.priceMin = +m.priceMin.toFixed(2); m.priceMax = +m.priceMax.toFixed(2);
  m.warFraction = +(warS / Math.max(1, samples)).toFixed(2); m.youProvinces = [yp0, provsOf('you').length];
  m.stats = {}; for (const k in W.stats) m.stats[k] = W.stats[k] - (s0[k] || 0);
  m.realms = ais().map(k => ({ id: k.id, provinces: provsOf(k.id).length, troops: sum(k.troops), stab: Math.round(k.civ.stab), ruler: k.civ.ruler.name }));
  worldRestore(snap);
  return m;
}
function worldDeterminism(secs = 1800) {
  const snap = worldSnapshot(), q = window.notify, r = UI.onReport; UI.onReport = null;
  const run = () => { worldRestore(snap); G.world.seen = G.world.clock; worldCatchUp(secs); return JSON.stringify([G.world.chron.slice(0, 40), G.world.provs.map(p => p.owner + p.dev), ais().map(k => sum(k.troops))]); };
  try { const a = run(), b = run(); return a === b; } finally { worldRestore(snap); window.notify = q; UI.onReport = r; }
}
