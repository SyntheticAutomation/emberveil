/* =====================================================================
   Settlements: what the provinces you hold actually are.
   Each province you own is a settlement that grows from a camp to a
   provincial seat (Development 1-5) and from open fields to a fortress
   (Fortifications 0-3). Developing or fortifying is a project that takes
   time, one per settlement; the window shows what kind of place it is,
   what it does for your realm, and exactly what the next level changes.
   ===================================================================== */
const SETTLE_TIERS = {
  farmland: ['Steading', 'Farming Village', 'Granary Town', 'Market Town', 'Breadbasket Seat'],
  woodland: ['Woodcutters\' Camp', 'Lodge Village', 'Timber Town', 'Sawmill Town', 'Forest March'],
  hills: ['Quarry Camp', 'Quarry Village', 'Stone Town', 'Masons\' Town', 'Hill Bastion'],
  highland: ['Shepherds\' Croft', 'Highland Village', 'Mine Town', 'Silver Town', 'Highland Hold'],
  coast: ['Fishing Hamlet', 'Harbor Village', 'Port Town', 'Trade Port', 'Free Harbor'],
};
const SETTLE_PURPOSE = {
  farmland: 'Fields and granaries. Feeds your realm: its biggest gift is grain.',
  woodland: 'Forest and sawpits. Keeps your builders in timber.',
  hills: 'Quarries and kilns. Stone for walls and great buildings; the hills also help its defenders.',
  highland: 'Mines and high pastures. Gold and stone, and hard ground that favours whoever holds it.',
  coast: 'Harbors and fishing fleets. Grain and trade gold from the sea.',
};
const WALL_TIERS = ['Open fields', 'Palisade', 'Stone walls', 'Fortress'];
const DEV_TIME = [0, 600, 1200, 2400, 4800];   // seconds of play to reach Development 2..5 (index = current level)
const FORT_TIME = [900, 2700, 7200];           // to reach Fortifications 1..3 (index = current level)
const settleName = p => (SETTLE_TIERS[p.type] || SETTLE_TIERS.farmland)[clamp(p.dev, 1, 5) - 1];
const projOf = p => (G.world.proj || {})[p.id] || null;

// what a settlement gives your realm at a given development / walls
function settleFx(p, dev = p.dev, fort = p.fort) {
  const T = PTYPE[p.type], un = 1 - p.unrest / 200, q = { ...p, dev, fort };
  const prod = {}; for (const r of RES) prod[r] = T.y[r] * (.5 + .25 * dev) * un * .03;   // share added to that resource's production (see provBonus)
  return {
    prod, cap: milCap(q), def: 1 + fort * .15 + (T.def || 0) + (p.choke ? .1 : 0),
    siege: 45 + fort * 40 + (p.choke ? 25 : 0),          // how long a siege takes before it falls (world clock)
    calm: dev * 3 + fort * 2,                            // how far it pulls unrest down
  };
}
const stPct = v => `+${(v * 100).toFixed(1)}%`;
function settleRows(p, kind) {
  const now = settleFx(p), nx = kind === 'dev' ? settleFx(p, p.dev + 1, p.fort) : settleFx(p, p.dev, p.fort + 1);
  const row = (k, a, b, f, why) => `<tr><td>${k}${why ? `<div class="dim small">${why}</div>` : ''}</td><td class="dim">${f(a)}</td><td>→</td><td class="${b > a ? 'pos' : ''}"><b>${f(b)}</b></td></tr>`;
  let h = '<table class="citab sttab">';
  if (kind === 'dev') for (const r of RES) h += row(`${ic(r)} ${RES_NAME[r]} production`, now.prod[r], nx.prod[r], stPct, '');
  h += row('Garrison it can hold', now.cap, nx.cap, fmt, 'troops that defend it and grow back between fights');
  if (kind === 'fort') { h += row('Defenders\' strength', now.def, nx.def, v => '×' + v.toFixed(2), 'every defender fights harder behind the walls'); h += row('A siege lasts', now.siege, nx.siege, v => fmtT(v), 'more time for you to ride to its relief'); }
  h += row('Unrest pulled down by', now.calm, nx.calm, v => '−' + v, 'calmer lands rebel less and yield more');
  return h + '</table>';
}

function settleHTML(p) {
  const T = PTYPE[p.type], pr = projOf(p), fx = settleFx(p);
  const total = RES.map(r => `${ic(r)} ${stPct(fx.prod[r])}`).join(' · ');
  const devMax = p.dev >= 5, fortMax = p.fort >= 3;
  const card = (kind) => {
    const isDev = kind === 'dev', lv = isDev ? p.dev : p.fort, max = isDev ? devMax : fortMax, c = isDev ? devCost(p) : fortCost(p), t = isDev ? DEV_TIME[p.dev] : FORT_TIME[p.fort];
    const to = isDev ? (SETTLE_TIERS[p.type] || SETTLE_TIERS.farmland)[p.dev] : WALL_TIERS[p.fort + 1];
    if (max) return `<div class="card stcard"><div class="h">${isDev ? '⌂ Development' : '⛨ Fortifications'}</div><div class="mute small">${isDev ? `${settleName(p)} is as grand as a settlement gets (5/5).` : 'A full fortress (3/3).'}</div></div>`;
    const busy = pr && pr.kind === kind, other = pr && pr.kind !== kind;
    return `<div class="card stcard"><div class="row sp"><div class="h">${isDev ? '⌂ Develop' : '⛨ Fortify'}: <span style="color:#f2c14e">${to}</span></div><span class="lvl">${isDev ? `${lv} → ${lv + 1} / 5` : `${lv} → ${lv + 1} / 3`}</span></div>
      <div class="mute small">${isDev ? 'Grow the settlement: more people, more output, a bigger garrison and calmer streets.' : 'Raise its defenses: rival hosts need more to take it, and it holds out longer.'}</div>
      ${settleRows(p, kind)}
      ${busy ? `<div class="stprog"><i style="width:${Math.round(100 * (1 - (pr.end - G.t) / (pr.end - pr.start)))}%"></i></div><div class="row sp small"><span>Under way · <b>${fmtT(Math.max(0, pr.end - G.t))}</b> left</span><button class="btn ghost xs" data-st="cancel" data-id="${p.id}">Cancel (full refund)</button></div>`
        : `<div class="row sp mt"><span>${costHTML(c)} <span class="time">⧗ ${fmtT(t)}</span></span><button class="btn sm ${isDev ? 'grn' : ''}" data-st="${kind}" data-id="${p.id}" ${other || p.siege || !afford(c) ? 'disabled' : ''}>${isDev ? 'Develop' : 'Fortify'}</button></div>
          ${other ? '<div class="dim small">One project at a time: wait for the current one to finish.</div>' : p.siege ? '<div class="warnbox small">Under siege: no building until it is lifted.</div>' : !afford(c) ? `<div class="small" style="color:#ffb36a">Not enough resources.</div>` : ''}`}
    </div>`;
  };
  return `<div class="stwin"><div class="row"><div class="ins-glyph" style="width:46px;height:46px;font-size:22px">${T.icon}</div><div class="grow" style="margin-left:10px">
      <div class="h big" style="font-size:22px">${p.name}</div>
      <div class="mute">${settleName(p)} · ${T.name}${p.choke ? ' · guards a pass' : ''}${p.mkt ? ' · Exchange' : ''} · ${WALL_TIERS[p.fort]}</div></div><button class="btn ghost sm" data-act="close">✕</button></div>
    <div class="small mt">${SETTLE_PURPOSE[p.type] || ''}${p.choke ? ' It sits on a <b>chokepoint</b>: armies crossing here meet its walls first (+10% to its defenders).' : ''}${p.mkt ? ' It hosts an <b>Exchange</b> where you can trade.' : ''}</div>
    <div class="sect">What it gives your realm now</div>
    <div class="small">${total}<div class="dim small">Each is added to your whole realm's production of that resource. Unrest (${Math.round(p.unrest)}) trims it.</div></div>
    <div class="kv mt"><div><small>Garrison</small><b>${fmt(sum(defenderSide(p).tr))} / ${fmt(fx.cap)}</b></div><div><small>Defense</small><b>×${fx.def.toFixed(2)}</b></div><div><small>A siege lasts</small><b>${fmtT(fx.siege)}</b></div></div>
    ${card('dev')}${card('fort')}</div>`;
}
function openSettle(id) { const p = provById(id); if (!p || p.owner !== 'you' || p.seat) return; UI.settle = id; openModal(settleHTML(p)); }

function startProject(p, kind) {
  const W = G.world; W.proj ||= {};
  if (p.owner !== 'you' || p.seat) return 'Not your settlement.';
  if (W.proj[p.id]) return 'A project is already under way there.';
  if (p.siege) return 'It is under siege.';
  if (kind === 'dev' ? p.dev >= 5 : p.fort >= 3) return 'Already at the top.';
  const c = kind === 'dev' ? devCost(p) : fortCost(p); if (!afford(c)) return 'Not enough resources.';
  for (const r in c) G.res[r] -= c[r];
  const t = kind === 'dev' ? DEV_TIME[p.dev] : FORT_TIME[p.fort];
  W.proj[p.id] = { kind, start: G.t, end: G.t + t, cost: c };
  notify(`${kind === 'dev' ? 'Builders head' : 'Masons head'} to ${p.name}: ${kind === 'dev' ? (SETTLE_TIERS[p.type] || SETTLE_TIERS.farmland)[p.dev] : WALL_TIERS[p.fort + 1]} in ${fmtT(t)}.`, 'good');
  return null;
}
function settleTick() {
  const W = G && G.world; if (!W || !W.proj) return;
  for (const id in W.proj) {
    const j = W.proj[id], p = provById(id);
    if (!p || p.owner !== 'you') { delete W.proj[id]; if (p) notify(`The works at ${p.name} were lost with the province.`, 'bad'); continue; }
    if (G.t < j.end) continue;
    delete W.proj[id];
    if (j.kind === 'dev') { p.dev = Math.min(5, p.dev + 1); notify(`${p.name} grows into a ${settleName(p)} (Development ${p.dev}).`, 'good'); }
    else { p.fort = Math.min(3, p.fort + 1); notify(`${p.name}: ${WALL_TIERS[p.fort]} complete (Fortifications ${p.fort}).`, 'good'); }
    if (typeof wlog === 'function') wlog('you', `${p.name} ${j.kind === 'dev' ? 'is now a ' + settleName(p) : 'is ringed with ' + WALL_TIERS[p.fort].toLowerCase()}.`, '#f2c14e');
    if (UI.settle === id && !$('#modal').classList.contains('hidden')) openSettle(id);
  }
}
setInterval(() => { try { if (typeof G !== 'undefined' && G) settleTick(); } catch (e) { } }, 1000);
setInterval(() => { if (UI.settle && G && G.world && !$('#modal').classList.contains('hidden') && $('#modalCard .stwin')) { const p = provById(UI.settle); if (p && projOf(p)) { const s = $('#modalCard').scrollTop; openSettle(UI.settle); $('#modalCard').scrollTop = s; } } }, 1000);

// Develop / Fortify anywhere in the game now open the settlement window instead of building instantly
document.addEventListener('click', e => {
  const b = e.target.closest('[data-w=develop],[data-w=fortify]'); if (b && G && G.world) { e.preventDefault(); e.stopImmediatePropagation(); openSettle(b.dataset.id); return; }
  const s = e.target.closest('[data-st]'); if (!s || !G || !G.world) return; const p = provById(s.dataset.id); if (!p) return;
  if (s.dataset.st === 'cancel') { const j = projOf(p); if (j) { for (const r in j.cost) G.res[r] += j.cost[r]; delete G.world.proj[p.id]; notify(`Works at ${p.name} called off; everything refunded.`); } }
  else { const err = startProject(p, s.dataset.st); if (err) notify(err, 'bad'); }
  openSettle(p.id); if (typeof renderPanel === 'function') renderPanel(true);
}, true);

// the province card names the settlement and shows any project under way
{ const _pi = provInspect; provInspect = function (p) {
    let h = _pi.apply(this, arguments);
    if (p.owner !== 'you' || p.seat) return h;
    const pr = projOf(p);
    const line = `<div class="stline"><b>${settleName(p)}</b> · ${WALL_TIERS[p.fort]}${pr ? ` · <span style="color:#f2c14e">${pr.kind === 'dev' ? '⌂ developing' : '⛨ fortifying'} · ${fmtT(Math.max(0, pr.end - G.t))}</span>` : ''}</div>`;
    h = h.replace('<div class="kv">', line + '<div class="kv">');
    // the buttons always open the settlement window (even at the top level, to read what the place does)
    return h.replace(/(data-w="(?:develop|fortify)"[^>]*?) disabled/g, '$1').replace('>Develop</button>', '>Develop ›</button>').replace('>Fortify</button>', '>Fortify ›</button>');
  };
}
