/* Realm Talents: the screen. A painted landscape per discipline with talents as medallions on lit roads,
   a detail panel, plan mode with undo/redo, compare, search and filters, presets, share codes, the
   Crossroads of bridge talents, the Discovery Journal and the build summary. */

const RTU = { open: false, disc: 'economy', view: 'map', sel: null, plan: null, undo: [], redo: [], q: '', filt: 'all', zoom: 1, sheet: false };
const RT_GLYPH = {
  e_seal: 'seal', e_furrows: 'wheat', e_charcoal: 'tree', e_quarry: 'mountain', e_assay: 'coin', e_axles: 'wheel', e_marks: 'river', e_lanterns: 'lantern', e_tally: 'scroll', e_sacks: 'chest',
  e_tolls: 'bridge', e_clerks: 'key', e_coffers: 'chest', e_scribes: 'quill', e_winter: 'wheat', e_cellars: 'castle', e_fairs: 'market_stall', e_wagons: 'wagon', e_floors: 'coins_stack', e_mercy: 'chalice',
  e_night: 'lantern', e_futures: 'hourglass', e_bourse: 'scales', e_seed: 'tree', e_weather: 'moon', e_golden: 'bell', e_fallow: 'wheat', e_prince: 'crown', e_hoard: 'chest', e_litter: 'dove',
  e_road: 'caravan', e_ages: 'hourglass', e_panic: 'scales', e_brimming: 'wagon', e_stormfor: 'flame',
  m_steel: 'sword', m_mail: 'helm', m_lance: 'spear', m_bow: 'bow', m_saddle: 'horse', m_engine: 'gear', m_volley: 'bow', m_roads: 'banner', m_hides: 'shield', m_rampart: 'wall', m_shelter: 'castle',
  m_steady: 'shield', m_surgeons: 'chalice', m_beds: 'rose', m_mending: 'chalice', m_packs: 'wagon', m_drill: 'crossed_swords', m_college: 'scroll', m_grudge: 'skull', m_forced: 'banner', m_harvest: 'skull',
  m_echoes: 'phoenix', m_turncoats: 'handshake', m_shieldwall: 'shield', m_sally: 'castle', m_honors: 'banner', m_banners: 'banner', m_glory: 'flame', m_citadel: 'castle', m_reaper: 'skull', m_few: 'helm',
  m_horde: 'crossed_swords', m_endless: 'sword', m_legend: 'crown', m_pyrrhic: 'phoenix', m_ashen: 'flame', m_dread: 'eye',
  c_plumb: 'arch', c_qmason: 'hammer', c_bell: 'bell', c_keepw: 'castle', c_yard: 'wheat', c_warsc: 'tower', c_scholar: 'tower', c_apprent: 'hammer', c_draft: 'quill', c_retool: 'gear', c_patrons: 'crown',
  c_mortar: 'wall', c_barbican: 'castle', c_vaultm: 'key', c_hosp: 'rose', c_eye: 'anvil', c_reclaim: 'tree', c_emergency: 'bell', c_nightshift: 'lantern', c_herald: 'banner', c_corner: 'arch', c_charters: 'scroll',
  c_killing: 'bow', c_sappers: 'gear', c_salvage: 'anvil', c_fortress: 'wall', c_crunch: 'crane', c_monument: 'tower', c_austerity: 'hammer', c_overlap: 'crane', c_temporal: 'hourglass', c_hammers: 'bell', c_unbroken: 'wall', c_patient: 'hourglass',
  d_tongue: 'rose', d_caravan: 'caravan', d_seals: 'seal', d_posts: 'eye', d_road: 'scroll', d_ledgers: 'scales', d_word: 'quill', d_welcome: 'chalice', d_shelter: 'banner', d_patient: 'hourglass', d_brokers: 'coin',
  d_gilded: 'rose', d_hall: 'bell', d_scribes: 'quill', d_hands: 'handshake', d_charter: 'scroll', d_tolls: 'bridge', d_profiteer: 'coins_stack', d_favours: 'key', d_discord: 'mask', d_gates: 'dove', d_drops: 'spider_web',
  d_embassy: 'seal', d_republic: 'market_stall', d_throne: 'crown', d_opengates: 'dove', d_web: 'spider_web', d_pax: 'dove', d_congress: 'crown', d_accord: 'handshake', d_unseen: 'mask', d_oathkeeper: 'crown', d_ferryman: 'ship_sail',
  a_gunnery: 'star', a_keels: 'ship_sail', a_ward: 'shield', a_yards: 'crane', a_coils: 'spiral', a_holds: 'crystal', a_seams: 'crystal', a_bounty: 'constellation', a_danger: 'comet', a_homeward: 'eye_star', a_ledger: 'scroll',
  a_sigil: 'rune', a_comet: 'comet', a_omens: 'moon', a_shard: 'crystal', a_quiet: 'hourglass', a_align: 'constellation', a_weather: 'moon', a_sling: 'planet', a_known: 'crystal', a_salvage: 'anvil', a_still: 'hourglass',
  a_harmonics: 'spiral', a_beacons: 'lantern', a_mother: 'ship_sail', a_swarm: 'star', a_prospector: 'crystal', a_astromancer: 'eye_star', a_patient: 'moon', a_destiny: 'portal', a_secondsky: 'comet', a_horizon: 'portal', a_orrery: 'planet', a_veil: 'eye_star',
  x_midas: 'coins_stack', x_firsth: 'wheat', x_wareco: 'anvil', x_bounty: 'skull', x_sworn: 'caravan', x_alchemy: 'crystal', x_entropy: 'spiral', x_masons: 'handshake', x_quarter: 'tower', x_walking: 'castle', x_bastion: 'wall',
  x_calendar: 'comet', x_sword: 'sword', x_starsteel: 'anvil', x_starfall: 'comet', x_moon: 'moon', x_embassy: 'ship_sail', x_omen: 'comet', t_silk: 'crown', t_helio: 'planet', t_last: 'seal',
};
const RT_RARMAP = { mi: 'minor', ma: 'major', ks: 'keystone', lg: 'legendary', hd: 'hidden', x: 'major', tri: 'legendary' };
// combinations worth finding: shown on a talent when it belongs to one
const RT_SYN = [
  ['The Mercy Convoy', ['e_wagons', 'e_floors', 'e_mercy', 'e_litter'], 'Raids take gold for free, and every empty sack carries a soldier home.'],
  ['The Ever-Vein', ['e_seed', 'e_road', 'e_floors'], 'Trade lanes drain veins, and every emptied vein sprouts a richer one.'],
  ['The Long Winter', ['e_fallow', 'e_winter', 'e_cellars'], 'Let grain rest through the frost, and bloom it in spring.'],
  ['The Stormcaller', ['e_weather', 'e_cellars', 'e_stormfor'], 'Storms stop being penalties and become your best hours.'],
  ['The Absentee Lord', ['e_ages', 'c_nightshift', 'e_futures'], 'Built for those who visit twice a day.'],
  ['The Age Rush', ['c_crunch', 'c_keepw', 'c_emergency', 'c_herald'], 'Push the Keep across an Age while the works run.'],
  ['The Bone Quarry', ['c_killing', 'c_fortress', 'c_salvage', 'c_unbroken'], 'Every assault you repel builds your walls.'],
  ['Death-Spiral Legion', ['m_glory', 'm_reaper', 'x_moon'], 'Glory\'s dead become echoes; under the moon they charge first.'],
  ['Cheat the Reaper', ['a_destiny', 'm_glory'], 'Fate refights the battles Glory would lose.'],
  ['The Locust Road', ['m_horde', 'm_turncoats', 'm_harvest', 'm_endless'], 'Raids that feed themselves.'],
  ['The Last Hundred', ['m_few', 'm_legend', 'm_surgeons', 'm_banners'], 'A small, irreplaceable elite.'],
  ['Bait the Raiders', ['m_citadel', 'x_bastion', 'm_sally', 'x_entropy'], 'A city that profits from being attacked.'],
  ['Clockwork Empire', ['a_astromancer', 'a_secondsky', 'x_calendar', 'c_temporal'], 'Borrow time under a comet you called yourself.'],
  ['The Ore Barons', ['a_prospector', 'a_known', 'a_still', 'x_alchemy'], 'Starmetal becomes the land economy.'],
  ['Sky-Forged Steel', ['a_prospector', 'x_starsteel'], 'Ships turn into spears.'],
  ['The Hammer from Orbit', ['a_mother', 'x_starfall'], 'One giant flagship behind every Starfall.'],
  ['The Grudge Hunt', ['m_grudge', 'm_dread', 'm_endless'], 'Hunt the same band, and break it early.'],
  ['Merchant Princes', ['e_prince', 'd_charter', 'd_republic'], 'Trade partners pay twice, then twice again.'],
  ['War for Profit', ['d_discord', 'd_profiteer', 'e_bourse'], 'Start the war, then sell into the famine.'],
  ['The Open Door', ['d_gates', 'd_opengates', 'd_ferryman'], 'Every war in the Reach fills your ranks.'],
  ['The Long Peace', ['d_pax', 'd_embassy', 'd_accord'], 'Every day without war is richer than the last.'],
  ['The Gilded Mortar', ['e_prince', 'x_midas'], 'Coin covers every missing stone.'],
];

/* ---------------- state helpers: real or planned ---------------- */
const rtOwnNow = () => RTU.plan || rtState().own;
const rtFreeNow = () => realmEarned() - rtSpent(rtOwnNow());
function rtNodeState(n, own = rtOwnNow()) {
  const r = own[n.id] || 0, hidden = n.rar === 'hd' || n.rar === 'tri';
  if (hidden && !rtState().found[n.id]) return 'undiscovered';
  if (r >= n.ranks) return 'maxed'; if (r > 0) return 'acquired';
  return !rtWhyNot(n.id, own, RTU.plan ? Infinity : undefined) ? 'available' : 'locked';
}

/* ---------------- layout: depth climbs up the map, paths are columns ---------------- */
const RTL = { W: 820, row: 112, top: 150 };
const _rtLay = {};
function rtLayout(d) {
  if (_rtLay[d]) return _rtLay[d];
  const D = RT_DISC[d], paths = Object.keys(D.paths), nodes = rtInDisc(d).filter(n => n.rar !== 'hd');
  // only depths that hold talents get a row, so the map has no empty stretches
  const depths = [...new Set(nodes.map(n => n.depth))].sort((a, b) => a - b), row = dep => depths.indexOf(dep);
  const H = RTL.top + depths.length * RTL.row + 40, M = 56, colW = (RTL.W - 2 * M) / paths.length;
  const colX = p => { const i = paths.indexOf(p); return i < 0 ? RTL.W / 2 : M + colW * (i + .5); };
  const groups = {};
  for (const n of nodes) { const x = n.path === 'root' ? RTL.W / 2 : colX(n.path), key = Math.round(x) + '|' + n.depth; (groups[key] ||= []).push(n); }
  const pos = {};
  for (const k in groups) {
    const [x, dep] = k.split('|').map(Number), g = groups[k], step = Math.min(96, colW / g.length);
    let x0 = x - step * (g.length - 1) / 2; x0 = clamp(x0, M - 20, RTL.W - M + 20 - step * (g.length - 1));
    g.forEach((n, i) => { pos[n.id] = { x: x0 + i * step, y: H - 70 - row(dep) * RTL.row + (g.length > 1 ? (i % 2 ? 16 : -6) : 0) }; });
  }
  const hid = rtInDisc(d).filter(n => n.rar === 'hd'); hid.forEach((n, i) => { pos[n.id] = { x: RTL.W * (i + 1) / (hid.length + 1), y: 58 }; });
  return _rtLay[d] = { pos, H, paths, colX, depths, row };
}

/* ---------------- drawing ---------------- */
const rtGl = n => RT_GLYPH[n.id] || 'rune';
function rtMed(n, own, r = 22, extra = {}) {
  const st = rtNodeState(n, own), sel = RTU.sel === n.id, disc = n.parents ? n.parents[0] : n.disc;
  return rartMedallion({ rarity: st === 'undiscovered' ? 'hidden' : RT_RARMAP[n.rar], state: st, disc, glyph: rtGl(n), r, ranks: n.ranks, rank: own[n.id] || 0, selected: sel, ...extra });
}
function rtMatch(n) {
  const q = RTU.q.trim().toLowerCase(), own = rtOwnNow(), st = rtNodeState(n, own);
  if (q && !(n.name.toLowerCase().includes(q) || rtText(n, 1).join(' ').toLowerCase().includes(q) || (n.f || '').toLowerCase().includes(q))) return false;
  const f = RTU.filt; if (f === 'avail') return st === 'available'; if (f === 'own') return st === 'acquired' || st === 'maxed'; if (f === 'big') return n.rar !== 'mi'; if (f === 'act') return !!RT_ACT[n.id];
  return true;
}
function rtChain(id, out = new Set()) { const n = RT[id]; if (!n || out.has(id)) return out; out.add(id); for (const r of [...(n.req || []), ...(n.any || [])]) rtChain(r, out); return out; }
function rtMapSVG(d) {
  const L = rtLayout(d), own = rtOwnNow(), nodes = rtInDisc(d), chain = RTU.sel && RT[RTU.sel] && RT[RTU.sel].disc === d ? rtChain(RTU.sel) : null, sp = rtSpentIn(d, own);
  let paths = '', meds = '', labels = '';
  // depth bands: where the next gate opens
  let shown = false;
  for (const dep of L.depths) { if (!dep) continue; const y = L.H - 70 - L.row(dep) * RTL.row + RTL.row / 2, open = sp >= dep * RT_GATE; paths += `<line x1="16" x2="${RTL.W - 16}" y1="${y}" y2="${y}" class="rtgate ${open ? 'open' : ''}"/>`; if (!open && !shown) { shown = true; paths += `<text x="${RTL.W - 20}" y="${y - 6}" class="rtgate-t" text-anchor="end">${dep * RT_GATE} points in ${RT_DISC[d].name}</text>`; } }
  for (const n of nodes) { const p = L.pos[n.id]; if (!p) continue;
    for (const [list, dashed] of [[n.req || [], false], [n.any || [], true]]) for (const r of list) { const q = L.pos[r]; if (!q || RT[r].disc !== d) continue; const lit = (own[r] || 0) > 0 && (own[n.id] || 0) > 0; const ch = chain && chain.has(n.id) && chain.has(r);
      paths += `<g class="${ch ? 'rp-chain' : ''}">${rartPath(q.x, q.y, p.x, p.y, { disc: d, lit, dashed })}</g>`; } }
  for (const n of nodes) { const p = L.pos[n.id]; if (!p) continue; const dim = !rtMatch(n), st = rtNodeState(n, own);
    meds += `<g class="rtn ${dim ? 'dim' : ''} ${chain && chain.has(n.id) ? 'inchain' : ''}" data-rt="sel" data-id="${n.id}" transform="translate(${p.x},${p.y})" tabindex="0" role="button" aria-label="${n.name}">${rtMed(n, own)}<circle r="${Math.round(22 * 1.5)}" class="rthit"/></g>`;
    if (st !== 'undiscovered') labels += `<text x="${p.x}" y="${p.y + (n.rar === 'mi' ? 36 : n.rar === 'lg' ? 52 : 44)}" class="rtlab ${st} ${dim ? 'dim' : ''} r-${n.rar}" text-anchor="middle">${n.name}${n.ranks > 1 ? ` ${own[n.id] || 0}/${n.ranks}` : ''}</text>`;
    else labels += `<text x="${p.x}" y="${p.y + 40}" class="rtlab undiscovered" text-anchor="middle">?</text>`; }
  const veil = `<text x="${RTL.W / 2}" y="22" text-anchor="middle" class="rtveil">THE VEILED RING</text>`;
  return `<svg class="rtmap" viewBox="0 0 ${RTL.W} ${L.H}" width="${Math.round(RTL.W * RTU.zoom)}" height="${Math.round(L.H * RTU.zoom)}" xmlns="http://www.w3.org/2000/svg">${rartDefs()}${veil}${paths}${meds}${labels}</svg>`;
}
const _rtLand = {};
function rtLand(d) { return _rtLand[d] ||= rartLandscape(d, 1600, 1000, 7); }

/* ---------------- the Crossroads: bridges between disciplines, triune talents in the heart ---------------- */
function rtCrossSVG() {
  const own = rtOwnNow(), W = 760, H = 720, cx = W / 2, cy = H / 2 + 10, R = 280, ds = Object.keys(RT_DISC);
  const at = i => [cx + R * Math.sin(i * 2 * Math.PI / 5), cy - R * Math.cos(i * 2 * Math.PI / 5)];
  let s = `<svg class="rtmap rtcross" viewBox="0 0 ${W} ${H}" style="width:min(100%,${Math.round(W * RTU.zoom)}px);height:auto" xmlns="http://www.w3.org/2000/svg">${rartDefs()}`;
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { const [x1, y1] = at(i), [x2, y2] = at(j); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="rtx-edge"/>`; }
  const bridges = RT_IDS.map(id => RT[id]).filter(n => n.rar !== 'tri' && n.parents);
  const byPair = {}; for (const n of bridges) (byPair[n.parents.join('+')] ||= []).push(n);
  let meds = '', labels = '';
  for (const k in byPair) { const [a, b] = k.split('+'), ia = ds.indexOf(a), ib = ds.indexOf(b), [x1, y1] = at(ia), [x2, y2] = at(ib), g = byPair[k];
    g.forEach((n, i) => { const f = (i + 1) / (g.length + 1), x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f, dim = !rtMatch(n);
      meds += `<g class="rtn ${dim ? 'dim' : ''}" data-rt="sel" data-id="${n.id}" transform="translate(${x},${y})" tabindex="0" role="button" aria-label="${n.name}">${rtMed(n, own, 18)}<circle r="27" class="rthit"/></g>`;
      labels += `<text x="${x}" y="${y + 36}" class="rtlab ${rtNodeState(n, own)} small" text-anchor="middle">${n.name}</text>`; }); }
  RT_IDS.map(id => RT[id]).filter(n => n.rar === 'tri').forEach((n, i) => { const a = i * 2 * Math.PI / 3 - Math.PI / 2, x = cx + 70 * Math.cos(a), y = cy + 70 * Math.sin(a), st = rtNodeState(n, own);
    meds += `<g class="rtn" data-rt="sel" data-id="${n.id}" transform="translate(${x},${y})" tabindex="0" role="button" aria-label="${st === 'undiscovered' ? 'Undiscovered triune talent' : n.name}">${rtMed(n, own, 20)}<circle r="34" class="rthit"/></g>`;
    labels += `<text x="${x}" y="${y + 44}" class="rtlab ${st} small" text-anchor="middle">${st === 'undiscovered' ? '?' : n.name}</text>`; });
  ds.forEach((d, i) => { const [x, y] = at(i), D = RT_DISC[d], sp = rtSpentIn(d, own);
    s += `<g class="rtx-seal" data-rt="disc" data-id="${d}" transform="translate(${x},${y})"><circle r="46" style="fill:${RART_THEME[d].palette.sky1};stroke:${D.col}"/><g transform="translate(0,-8)" style="color:${D.col}">${rartGlyph(d, 30)}</g><text y="24" text-anchor="middle" style="fill:${D.col}">${D.name}</text><text y="40" text-anchor="middle" class="rtx-pts ${sp >= RT_X_NEED ? 'ok' : ''}">${sp} pts</text></g>`; });
  return s + meds + labels + `<text x="${cx}" y="${cy + 6}" text-anchor="middle" class="rtveil">TRIUNE</text></svg>`;
}

/* ---------------- the detail panel ---------------- */
function rtDetail() {
  const id = RTU.sel, n = RT[id]; if (!n) return rtSummaryHTML();
  const own = rtOwnNow(), R = rtState(), r = own[id] || 0, st = rtNodeState(n, own), col = n.parents ? n.parents.map(p => RT_DISC[p].col)[0] : RT_DISC[n.disc].col;
  const hidden = st === 'undiscovered', tier = (n.rar === 'hd' || n.rar === 'tri') ? rtTier(id) : 2;
  const discName = n.parents ? n.parents.map(p => RT_DISC[p].name).join(' + ') : RT_DISC[n.disc].name + (n.path !== 'root' && RT_DISC[n.disc].paths[n.path] ? ' · ' + RT_DISC[n.disc].paths[n.path] : '');
  let h = `<div class="rtd-head"><svg viewBox="-40 -40 80 80" width="72" height="72">${rartDefs()}${rtMed(n, own, 24, { selected: false })}</svg><div><div class="rtd-rar" style="color:${col}">${RT_RAR[n.rar].name}${n.ranks > 1 ? ` · ${r}/${n.ranks}` : ''}</div><div class="rtd-name">${hidden && tier < 2 ? 'Unknown' : n.name}</div><div class="rtd-path">${discName}</div></div><button class="rtx" data-rt="unsel" aria-label="Close">✕</button></div>`;
  if (hidden) {
    const p = rtSeek(id);
    h += `<div class="rtd-flav">“${n.hint ? n.hint[0] : n.f}”</div>${tier >= 1 ? `<div class="rtd-clue">${RT_CLUE[id] || ''}</div><div class="rtbar"><i style="width:${Math.round(p * 100)}%"></i></div><div class="dim small">${Math.round(p * 100)}% of the way${rtJournal()[id] ? ' · remembered from another realm' : ''}</div>` : `<div class="dim small">Something here waits to be found. Keep playing; the Journal will say more as you draw near.</div>`}`;
    return h;
  }
  if (n.f) h += `<div class="rtd-flav">“${n.f}”</div>`;
  const now = r ? rtText(n, r) : null, next = r < n.ranks ? rtText(n, r + 1) : null;
  if (now) h += `<div class="rtd-sect">${r >= n.ranks ? 'Learned' : 'Now'}</div><ul class="rtd-fx">${now.map(x => `<li>${x}</li>`).join('')}</ul>`;
  if (next) h += `<div class="rtd-sect">${r ? 'Next rank' : 'Effect'}</div><ul class="rtd-fx next">${next.map(x => `<li>${x}</li>`).join('')}</ul>`;
  // requirements
  const reqs = [];
  if (n.parents) for (const p of n.parents) { const need = n.rar === 'tri' ? RT_TRI_NEED : RT_X_NEED; reqs.push([rtSpentIn(p, own) >= need, `${need} points in ${RT_DISC[p].name}`]); }
  else if (n.depth && n.rar !== 'hd') reqs.push([rtSpentIn(n.disc, own) >= n.depth * RT_GATE, `${n.depth * RT_GATE} points in ${RT_DISC[n.disc].name}`]);
  for (const q of n.req || []) reqs.push([(own[q] || 0) > 0, `<a data-rt="jump" data-id="${q}">${RT[q].name}</a>`]);
  if (n.any) reqs.push([n.any.some(q => (own[q] || 0) > 0), n.any.map(q => `<a data-rt="jump" data-id="${q}">${RT[q].name}</a>`).join(' or ')]);
  for (const q of n.ex || []) reqs.push([!((own[q] || 0) > 0), `Not with <a data-rt="jump" data-id="${q}">${RT[q].name}</a>`]);
  if (n.rar === 'ks') reqs.push([true, `At most ${RT_KS_MAX} keystones per discipline`]);
  if (reqs.length) h += `<div class="rtd-sect">Requires</div><ul class="rtd-req">${reqs.map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '·'} ${t}</li>`).join('')}</ul>`;
  // learn / plan
  const why = r < n.ranks ? rtWhyNot(id, own, RTU.plan ? Infinity : undefined) : null, cost = rtCost(n);
  h += `<div class="rtd-act">`;
  if (r < n.ranks) h += `<button class="btn rtlearn" data-rt="learn" data-id="${id}" ${why ? 'disabled' : ''}>${RTU.plan ? 'Add to plan' : 'Learn'} · ${cost} RP</button>`;
  if (RTU.plan && r > 0) h += `<button class="btn ghost" data-rt="unplan" data-id="${id}" ${rtWhyNotRefund(id, own) ? 'disabled' : ''}>Remove from plan</button>`;
  if (!RTU.plan && rtUndoable() && rtUndoable().id === id) h += `<button class="btn ghost" data-rt="undo1">Take back</button>`;
  h += `</div>${why ? `<div class="rtd-why">${why}</div>` : ''}`;
  // actions this talent gives
  const A = RT_ACT[id];
  if (A && rk(id)) { const picks = A.pick ? A.pick() : [null]; h += `<div class="rtd-sect">Orders</div><div class="rtd-orders">${picks.length ? picks.map((p, i) => { const why2 = A.can(p); return `<button class="btn sm ${why2 ? 'ghost' : ''}" data-rt="act" data-id="${id}" data-i="${i}" title="${why2 || ''}" ${why2 ? 'aria-disabled="true"' : ''}>${A.label(p)}</button>`; }).join('') : '<span class="dim small">Nothing to order right now.</span>'}</div>`; }
  if (rk(id)) h += rtLiveNote(id);
  // what it has done so far
  const ls = R.ls[id]; if (ls) h += `<div class="rtd-sect">So far</div><div class="rtd-ls">${Object.entries(ls).map(([k, v]) => `<div><span>${k}</span><b>${fmt(Math.round(v))}</b></div>`).join('')}</div>`;
  // synergies
  const syn = RT_SYN.filter(s => s[1].includes(id));
  if (syn.length) h += `<div class="rtd-sect">Works with</div>${syn.map(([nm, ids, txt]) => `<div class="rtd-syn"><b>${nm}</b> <span class="dim">${txt}</span><div>${ids.map(q => `<a data-rt="jump" data-id="${q}" class="${(own[q] || 0) > 0 ? 'have' : ''}">${(own[q] || 0) > 0 ? '✓ ' : ''}${RT[q].name}</a>`).join(' · ')}</div></div>`).join('')}`;
  return h;
}
// a line that shows a talent's live state
function rtLiveNote(id) {
  const R = rtState(), line = t => `<div class="rtd-live">${t}</div>`;
  switch (id) {
    case 'm_grudge': { const g = R.grudge || {}, ks = Object.keys(g); return line(ks.length ? 'Grudges held: ' + ks.map(k => `${k.startsWith('band:') ? (typeof BANDS !== 'undefined' && BANDS[k.slice(5)] ? BANDS[k.slice(5)].name : 'Marauders') : shortOf(k)} ×${g[k]}`).join(', ') : 'No grudges held.'); }
    case 'm_echoes': case 'm_reaper': return line(`Echo pool: ${fmt(sum(R.echo || {}))}`);
    case 'm_honors': case 'm_banners': case 'm_legend': return line(LINES.map(l => `${LINE_NAME[l]}: ${rtHonorRank(((R.honor || {})[l] || 0) + ((R.banner || {})[l] || 0))} (${Math.round(((R.honor || {})[l] || 0) + ((R.banner || {})[l] || 0))})${R.named === l && rk('m_legend') ? ' ★' : ''}`).join(' · '));
    case 'c_fortress': return line(`Wall Veterancy: ${R.fortVet || 0} / 40`);
    case 'c_monument': return line(`Grandeur: ${R.grandeur || 0} / 400`);
    case 'd_favours': return line(`Markers held: ${R.markers || 0} / 5`);
    case 'd_pax': return line(G.kingdoms.some(k => k.stance === 'war') ? 'At war: the peace count waits.' : `Unbroken peace: ${Math.floor((rtNow() - (R.peaceSince || rtNow())) / 864e5)} days`);
    case 'a_destiny': return line(`Fate charges: ${rtFate()} / 3`);
    case 'x_entropy': return line(`Charge: ${Math.round(rtCharge() * 100)}%`);
    case 'a_align': case 'a_astromancer': case 'a_comet': return rtSkyHTML();
    case 'e_road': return line(`Trade lanes open: ${(R.lanes || []).length}`);
    case 'a_omens': case 'e_weather': return R.nextW ? line(`Next weather: ${WEATHER[R.nextW].icon} ${WEATHER[R.nextW].name}`) : '';
  }
  return '';
}
function rtSkyHTML() {
  const now = skyNow(), fc = skyForecast(24), d0 = rtDayN(), W = 300, X = d => (d - d0) / 24 * W;
  const rows = SKY.map((s, i) => `<g transform="translate(0,${i * 18})"><text x="0" y="11" class="rtsky-l">${s.name}</text>${fc.filter(f => f.id === s.id).map(f => `<rect x="${110 + X(f.from) * .62}" y="2" width="${Math.max(2, (f.to - f.from) / 24 * W * .62)}" height="11" rx="3" class="rtsky-w ${s.id}"/>`).join('')}</g>`).join('');
  return `<div class="rtd-sect">The sky, next 24 world days (${fmtT(24 * DAY)})</div><svg viewBox="0 0 300 60" class="rtsky">${rows}</svg><div class="dim small">${now.open.length ? 'Open now: ' + now.open.map(id => SKY.find(s => s.id === id).name).join(', ') : 'No window is open.'}${now.conj.length ? ' · Conjunction: ' + now.conj.map(c => SKY_CONJ[c].name).join(', ') : ''}</div>`;
}
function rtSummaryHTML() {
  const own = rtOwnNow(), tot = Math.max(1, rtSpent(own)), title = rtTitle();
  let h = `<div class="rtd-name" style="margin-bottom:4px">${title || 'An untitled realm'}</div><div class="dim small">Your title follows how you build. Pick any talent to read it.</div><div class="rtd-sect">Your build</div>`;
  for (const d in RT_DISC) { const v = rtSpentIn(d, own); h += `<div class="rtsum-row" data-rt="disc" data-id="${d}"><span style="color:${RT_DISC[d].col}">${RT_DISC[d].name}</span><div class="rtbar"><i style="width:${Math.round(v / tot * 100)}%;background:${RT_DISC[d].col}"></i></div><b>${v}</b></div>`; }
  const d = RTU.disc; if (RT_DISC[d]) { h += `<div class="rtd-sect">${RT_DISC[d].name} roads</div>`; for (const p in RT_DISC[d].paths) { const v = rtInDisc(d).filter(n => n.path === p).reduce((s, n) => s + (own[n.id] || 0) * rtCost(n), 0); h += `<div class="rtsum-row"><span>${RT_DISC[d].paths[p]}</span><div class="rtbar"><i style="width:${Math.min(100, v * 2)}%;background:${RT_DISC[d].col}"></i></div><b>${v}</b></div>`; } }
  const fx = rtStaticMods(); const keys = Object.keys(fx).filter(k => fx[k] && !k.endsWith('_cap')).slice(0, 14);
  if (keys.length && !RTU.plan) h += `<div class="rtd-sect">Talents give</div><ul class="rtd-fx">${keys.map(k => `<li>${rtText({ k: { [k]: fx[k] } }, 1)[0]}</li>`).join('')}</ul>`;
  const syn = RT_SYN.filter(s => s[1].every(q => (own[q] || 0) > 0)); if (syn.length) h += `<div class="rtd-sect">Active combinations</div>${syn.map(s => `<div class="rtd-syn"><b>${s[0]}</b> <span class="dim">${s[2]}</span></div>`).join('')}`;
  return h;
}

/* ---------------- views: build, compare, journal, presets ---------------- */
function rtJournalHTML() {
  const ids = RT_IDS.filter(id => RT[id].rar === 'hd' || RT[id].rar === 'tri'), R = rtState(), found = ids.filter(id => R.found[id]).length;
  return `<div class="rtj"><div class="rtj-head"><div class="rtd-name">The Discovery Journal</div><div class="dim small">${found} of ${ids.length} discovered. Discoveries are remembered in every realm you play on this device.</div></div><div class="rtj-grid">${ids.map(id => { const n = RT[id], t = rtTier(id), p = rtSeek(id), col = n.parents ? '#e8c8ff' : RT_DISC[n.disc].col;
    return `<button class="rtj-card t${t}" data-rt="sel" data-id="${id}" style="--c:${col}"><svg viewBox="-34 -34 68 68" width="56" height="56">${rartDefs()}${rartMedallion({ rarity: n.rar === 'tri' ? 'legendary' : 'hidden', state: t === 2 ? 'acquired' : 'undiscovered', disc: n.parents ? n.parents[0] : n.disc, glyph: rtGl(n), r: 20 })}</svg><div><div class="rtj-name">${t === 2 ? n.name : t === 1 ? (n.hint ? n.hint[1] : '…') : '· · ·'}</div><div class="rtj-ins">“${n.hint ? n.hint[0] : ''}”</div>${t === 1 ? `<div class="rtbar"><i style="width:${Math.round(p * 100)}%"></i></div>` : t === 2 ? `<div class="dim small">Found ${new Date(R.found[id].at).toLocaleDateString()}</div>` : ''}</div></button>`; }).join('')}</div></div>`;
}
function rtTitlesHTML() {
  const R = rtState(), now = rtTitleNow();
  return `<div class="rtd-sect">Titles</div>${RT_TITLES.map(t => `<div class="rttitle ${R.titles[t.id] ? 'have' : ''} ${R.title === t.id ? 'on' : ''}" ${R.titles[t.id] ? `data-rt="title" data-id="${t.id}"` : ''}><b>${R.titles[t.id] ? t.name : '· · ·'}</b><span class="dim small">${R.titles[t.id] ? t.why : 'Not yet earned'}${now && now.id === t.id ? ' · fits you now' : ''}</span></div>`).join('')}<label class="small dim"><input type="checkbox" data-rt="pin" ${R.pinTitle ? 'checked' : ''}> Keep my chosen title</label>`;
}
function rtCompareHTML() {
  if (!RTU.plan) return '<div class="dim">Start a plan to compare it with your realm.</div>';
  const a = rtState().own, b = RTU.plan, mods = own => { const o = {}; for (const id in own) { const n = RT[id]; if (n && n.k) for (const k in n.k) o[k] = (o[k] || 0) + n.k[k] * own[id]; } return o; }, ma = mods(a), mb = mods(b);
  const keys = [...new Set([...Object.keys(ma), ...Object.keys(mb)])].filter(k => !k.endsWith('_cap') && Math.abs((mb[k] || 0) - (ma[k] || 0)) > 1e-9);
  const add = Object.keys(b).filter(id => (b[id] || 0) > (a[id] || 0)), rem = Object.keys(a).filter(id => (a[id] || 0) > (b[id] || 0));
  return `<div class="rtd-sect">Plan against your realm</div><div class="dim small">${rtSpent(b)} points planned · ${rtSpent(a)} spent · ${realmEarned()} earned${rtSpent(b) > realmEarned() ? ` · <b style="color:#ff9a7a">${rtSpent(b) - realmEarned()} more than you have</b>` : ''}</div>
    ${keys.length ? `<ul class="rtd-fx">${keys.map(k => { const dv = (mb[k] || 0) - (ma[k] || 0); return `<li class="${dv > 0 ? 'up' : 'down'}">${rtText({ k: { [k]: dv } }, 1)[0]}</li>`; }).join('')}</ul>` : ''}
    ${add.length ? `<div class="rtd-sect">Adds</div><div class="rtchips">${add.map(id => `<a data-rt="jump" data-id="${id}">${RT[id].name}</a>`).join('')}</div>` : ''}${rem.length ? `<div class="rtd-sect">Removes</div><div class="rtchips">${rem.map(id => `<a data-rt="jump" data-id="${id}">${RT[id].name}</a>`).join('')}</div>` : ''}`;
}
function rtPresetsHTML() {
  const P = rtState().presets;
  return `<div class="rtd-sect">Saved builds</div>${Object.keys(P).length ? Object.entries(P).map(([nm, own]) => `<div class="rtpre"><b>${nm}</b><span class="dim small">${rtSpent(own)} pts</span><button class="btn sm" data-rt="pload" data-id="${nm}">Plan it</button><button class="btn sm ghost" data-rt="pdel" data-id="${nm}">✕</button></div>`).join('') : '<div class="dim small">None yet.</div>'}
    <div class="row mt" style="gap:6px"><input id="rtPreName" class="rtinput" placeholder="Name this build" maxlength="24"><button class="btn sm" data-rt="psave">Save ${RTU.plan ? 'plan' : 'current'}</button></div>
    <div class="rtd-sect">Share code</div><textarea id="rtCode" class="rtinput" rows="3" spellcheck="false">${rtExport(rtOwnNow())}</textarea><div class="row mt" style="gap:6px"><button class="btn sm ghost" data-rt="copy">Copy</button><button class="btn sm" data-rt="import">Plan from code</button></div>`;
}

/* ---------------- the frame ---------------- */
function rtHeaderHTML() {
  const R = rtState(), own = rtOwnNow(), free = rtFreeNow(), title = rtTitle(), undo1 = !RTU.plan && rtUndoable();
  const tabs = [...Object.keys(RT_DISC).map(d => [d, RT_DISC[d].name, RT_DISC[d].col]), ['cross', 'Crossroads', '#e8c8ff'], ['journal', 'Journal', '#e8c8ff'], ['build', 'Build', '#f2c14e']];
  const cur = RTU.view === 'map' ? RTU.disc : RTU.view;
  return `<div class="rtv-top"><div class="rtv-ttl"><div class="rtv-name">Realm Talents</div><div class="rtv-sub">${title ? `<span class="rtv-title">${title}</span> · ` : ''}${RTU.plan ? `<b class="rtv-plan">PLANNING</b> · ` : ''}<b>${free}</b> free · ${rtSpent(own)} / ${realmEarned()}</div></div>
    <div class="rtv-tools"><input class="rtinput rtsearch" id="rtSearch" placeholder="Search talents" value="${RTU.q.replace(/"/g, '&quot;')}" aria-label="Search talents">
    <button class="btn sm ${RTU.plan ? '' : 'ghost'}" data-rt="plan" title="Plan without spending">${RTU.plan ? 'Commit plan' : 'Plan'}</button>${RTU.plan ? `<button class="btn sm ghost" data-rt="discard">Discard</button><button class="btn sm ghost" data-rt="undo" ${RTU.undo.length ? '' : 'disabled'} aria-label="Undo">↶</button><button class="btn sm ghost" data-rt="redo" ${RTU.redo.length ? '' : 'disabled'} aria-label="Redo">↷</button>` : undo1 ? `<button class="btn sm ghost" data-rt="undo1" title="Take back ${RT[undo1.id].name}">↶ ${RT[undo1.id].name}</button>` : ''}
    <button class="btn sm ghost" data-rt="respec" ${G.prog.realmRespec === todayKey() ? 'disabled' : ''} title="Free once a day">Respec</button><button class="rtx" data-rt="tour" aria-label="Tour of Realm Talents">?</button><button class="rtx" data-rt="close" aria-label="Close">✕</button></div></div>
    <div class="rtv-tabs" role="tablist">${tabs.map(([k, nm, c]) => { const n = RT_DISC[k] ? rtInDisc(k).filter(x => rtNodeState(x, own) === 'available').length : 0; return `<button role="tab" class="${cur === k ? 'on' : ''}" data-rt="${RT_DISC[k] ? 'disc' : 'view'}" data-id="${k}" style="--c:${c}">${RT_DISC[k] ? `<span class="rtv-sp">${rtSpentIn(k, own)}</span>` : ''}${nm}${n && free > 0 ? '<i class="rtdot"></i>' : ''}</button>`; }).join('')}</div>
    <div class="rtv-filt">${[['all', 'All'], ['avail', 'Can learn'], ['own', 'Learned'], ['big', 'Major+'], ['act', 'Orders']].map(([k, nm]) => `<button class="${RTU.filt === k ? 'on' : ''}" data-rt="filt" data-id="${k}">${nm}</button>`).join('')}<span class="rtv-zoom"><button data-rt="zoom" data-id="-" aria-label="Zoom out">−</button><button data-rt="zoom" data-id="+" aria-label="Zoom in">+</button></span></div>`;
}
function rtSideHTML() {
  if (RTU.view === 'build') return rtTitlesHTML() + rtPresetsHTML() + (RTU.plan ? rtCompareHTML() : '');
  return rtDetail() + (RTU.plan && !RTU.sel ? rtCompareHTML() : '');
}
function rtStageHTML() {
  if (RTU.view === 'journal') return rtJournalHTML();
  if (RTU.view === 'build') return `<div class="rtbuild">${rtSummaryHTML()}${rtMerchantHTML()}</div>`;
  return `<div class="rtscroll" id="rtScroll">${RTU.view === 'cross' ? rtCrossSVG() : rtMapSVG(RTU.disc)}</div>`;
}
function rtMerchantHTML() { const M = rtState().merchant; return M && M.until > rtNow() ? `<div class="rtd-sect">Night Market · ${fmtT((M.until - rtNow()) / 1000)} left</div><div class="rtd-orders">${M.offers.map(o => `<button class="btn sm" data-rt="night" data-id="${o.id}">${o.name}${o.cost.gold ? ' · ' + fmt(o.cost.gold) + ' Gold' : ''}</button>`).join('')}</div>` : ''; }
function rtSearchHits() {
  const q = RTU.q.trim().toLowerCase(); if (q.length < 2) return '';
  const hits = RT_IDS.map(id => RT[id]).filter(n => rtNodeState(n) !== 'undiscovered' && (n.name.toLowerCase().includes(q) || rtText(n, 1).join(' ').toLowerCase().includes(q))).slice(0, 8);
  return hits.length ? `<div class="rthits">${hits.map(n => `<button data-rt="jump" data-id="${n.id}"><b>${n.name}</b><span>${n.parents ? 'Crossroads' : RT_DISC[n.disc].name} · ${RT_RAR[n.rar].name}</span></button>`).join('')}</div>` : '';
}

function rtRender(keepScroll = true) {
  let el = document.getElementById('rtv'); if (!el) return;
  const sc = document.getElementById('rtScroll'), pos = sc && keepScroll ? [sc.scrollLeft, sc.scrollTop] : null, sd = el.querySelector('.rtv-side'), sdTop = sd ? sd.scrollTop : 0;
  const focus = document.activeElement && document.activeElement.id === 'rtSearch' ? document.activeElement.selectionStart : null;
  const d = RTU.view === 'cross' || RTU.view === 'journal' || RTU.view === 'build' ? 'astral' : RTU.disc;
  el.className = `rtv rtv-${RTU.view} rtv-d-${RTU.disc} ${RTU.sel ? 'has-sel' : ''} ${RTU.plan ? 'planning' : ''}`;
  el.innerHTML = `<div class="rtv-land">${rtLand(RTU.view === 'map' ? RTU.disc : 'astral')}</div><div class="rtv-shade"></div>${rtHeaderHTML()}${rtSearchHits()}<div class="rtv-body"><div class="rtv-stage">${rtStageHTML()}</div><aside class="rtv-side" aria-live="polite">${rtSideHTML()}</aside></div>`;
  const sc2 = document.getElementById('rtScroll');
  if (sc2) { if (pos && RTU._lastStage === RTU.view + RTU.disc) { sc2.scrollLeft = pos[0]; sc2.scrollTop = pos[1]; } else { sc2.scrollTop = RTU.view === 'map' ? sc2.scrollHeight : 0; sc2.scrollLeft = (sc2.scrollWidth - sc2.clientWidth) / 2; } sc2.addEventListener('scroll', rtParallax, { passive: true }); rtParallax(); }
  RTU._lastStage = RTU.view + RTU.disc;
  const sd2 = el.querySelector('.rtv-side'); if (sd2) sd2.scrollTop = sdTop;
  if (focus != null) { const s = document.getElementById('rtSearch'); s.focus(); s.setSelectionRange(focus, focus); }
}
function rtParallax() {
  const sc = document.getElementById('rtScroll'), land = document.querySelector('#rtv .rtv-land svg'); if (!sc || !land) return;
  const fy = sc.scrollHeight > sc.clientHeight ? sc.scrollTop / (sc.scrollHeight - sc.clientHeight) - .5 : 0, fx = sc.scrollWidth > sc.clientWidth ? sc.scrollLeft / (sc.scrollWidth - sc.clientWidth) - .5 : 0;
  for (const g of land.querySelectorAll('.rl')) { const k = +g.dataset.depth || 0; g.setAttribute('transform', `translate(${(-fx * 120 * k).toFixed(1)},${(-fy * 160 * k).toFixed(1)})`); }
}
// keep a talent in view after it is picked
function rtReveal(id) {
  const sc = document.getElementById('rtScroll'), g = sc && sc.querySelector(`[data-id="${id}"]`); if (!g) return;
  const a = g.getBoundingClientRect(), b = sc.getBoundingClientRect(), pad = 80;
  if (a.top < b.top + pad || a.bottom > b.bottom - pad || a.left < b.left + pad || a.right > b.right - pad) sc.scrollTo({ left: sc.scrollLeft + a.left - b.left - b.width / 2 + a.width / 2, top: sc.scrollTop + a.top - b.top - b.height / 2 + a.height / 2, behavior: 'smooth' });
}
function rtFeedback(id) {
  const n = RT[id], g = document.querySelector(`#rtScroll [data-id="${id}"] .rm`); if (!g) return;
  const cls = n.rar === 'lg' || n.rar === 'tri' ? 'rm-legend' : 'rm-burst'; g.classList.add(cls); setTimeout(() => g.classList.remove(cls), n.rar === 'lg' ? 2400 : 800);
  const t = rtText(n, 1)[0]; const host = document.querySelector('#rtScroll [data-id="' + id + '"]');
  if (host && t) { const svg = host.ownerSVGElement, tf = host.getAttribute('transform'); const el = document.createElementNS('http://www.w3.org/2000/svg', 'text'); el.setAttribute('class', 'rtfloat'); el.setAttribute('text-anchor', 'middle'); el.setAttribute('transform', tf); el.setAttribute('y', '-34'); el.textContent = t.length > 40 ? n.name : t; svg.appendChild(el); setTimeout(() => el.remove(), 1600); }
  if (navigator.vibrate) try { navigator.vibrate(n.rar === 'lg' ? [20, 40, 30] : 12); } catch (e) { }
  if (window.Sound) Sound.play(n.rar === 'lg' || n.rar === 'ks' ? 'levelup' : 'good');
}

/* ---------------- input ---------------- */
function rtPlanPush() { RTU.undo.push({ ...RTU.plan }); if (RTU.undo.length > 60) RTU.undo.shift(); RTU.redo = []; }
function rtClick(e) {
  const t = e.target.closest('[data-rt]'); if (!t || !document.getElementById('rtv').contains(t)) return;
  const k = t.dataset.rt, id = t.dataset.id; let err = null, after = null;
  switch (k) {
    case 'close': return rtClose();
    case 'tour': if (typeof Tut !== 'undefined') Tut.startTour('rtal'); return;
    case 'disc': RTU.view = 'map'; RTU.disc = id; if (RTU.sel && RT[RTU.sel] && RT[RTU.sel].disc !== id) RTU.sel = null; break;
    case 'view': RTU.view = id; RTU.sel = null; break;
    case 'sel': RTU.sel = RTU.sel === id ? null : id; after = () => rtReveal(id); break;
    case 'unsel': RTU.sel = null; break;
    case 'jump': { const n = RT[id]; if (!n) break; RTU.q = ''; if (n.parents) RTU.view = n.rar === 'tri' ? 'journal' : 'cross'; else if (n.rar === 'hd') { RTU.view = 'map'; RTU.disc = n.disc; } else { RTU.view = 'map'; RTU.disc = n.disc; } RTU.sel = id; after = () => rtReveal(id); break; }
    case 'filt': RTU.filt = id; break;
    case 'zoom': RTU.zoom = clamp(RTU.zoom * (id === '+' ? 1.2 : 1 / 1.2), .6, 2); break;
    case 'learn':
      if (RTU.plan) { const why = rtWhyNot(id, RTU.plan, Infinity); if (why) err = why; else { rtPlanPush(); RTU.plan[id] = (RTU.plan[id] || 0) + 1; after = () => rtFeedback(id); } }
      else { err = rtLearn(id); if (!err) { after = () => rtFeedback(id); rtTitleTick(true); } }
      break;
    case 'unplan': if (RTU.plan) { const why = rtWhyNotRefund(id, RTU.plan); if (why) err = why; else { rtPlanPush(); RTU.plan[id]--; if (!RTU.plan[id]) delete RTU.plan[id]; } } break;
    case 'undo1': err = rtUndo(); break;
    case 'plan': if (!RTU.plan) { RTU.plan = { ...rtState().own }; RTU.undo = []; RTU.redo = []; } else { err = rtCommit(RTU.plan); if (!err) { RTU.plan = null; notify('The plan is now your realm.', 'good'); rtTitleTick(true); } } break;
    case 'discard': RTU.plan = null; break;
    case 'undo': if (RTU.undo.length) { RTU.redo.push({ ...RTU.plan }); RTU.plan = RTU.undo.pop(); } break;
    case 'redo': if (RTU.redo.length) { RTU.undo.push({ ...RTU.plan }); RTU.plan = RTU.redo.pop(); } break;
    case 'respec': if (confirm('Refund every Realm Point? Free once a day.')) err = rtRespec(); break;
    case 'act': { const A = RT_ACT[id], picks = A.pick ? A.pick() : [null]; err = rtAct(id, picks[+t.dataset.i]); break; }
    case 'night': err = rtNightBuy(id); break;
    case 'title': rtState().title = id; rtState().pinTitle = true; break;
    case 'pin': rtState().pinTitle = t.checked; break;
    case 'psave': { const nm = (document.getElementById('rtPreName').value || '').trim() || `Build ${Object.keys(rtState().presets).length + 1}`; if (Object.keys(rtState().presets).length >= 8 && !rtState().presets[nm]) { err = 'Eight saved builds at most.'; break; } rtState().presets[nm] = { ...rtOwnNow() }; break; }
    case 'pload': RTU.plan = { ...rtState().presets[id] }; RTU.undo = []; RTU.redo = []; break;
    case 'pdel': delete rtState().presets[id]; break;
    case 'copy': { const v = document.getElementById('rtCode').value; if (navigator.clipboard) navigator.clipboard.writeText(v).then(() => notify('Build code copied.', 'good'), () => { }); break; }
    case 'import': { const r = rtImport(document.getElementById('rtCode').value); if (r.err) err = r.err; else { const ok = rtOrder(r.own); if (!ok) err = 'That build can\'t be reached with these rules.'; else { RTU.plan = r.own; RTU.undo = []; RTU.redo = []; RTU.view = 'build'; } } break; }
    default: return;
  }
  if (err) notify(err, 'bad');
  rtRender(); if (after) requestAnimationFrame(after);
}
function rtKey(e) {
  if (!RTU.open) return;
  if (e.key === 'Escape') { if (RTU.sel) { RTU.sel = null; rtRender(); } else rtClose(); return; }
  if (e.target && e.target.id === 'rtSearch') return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-rt="sel"]')) { e.preventDefault(); e.target.closest('[data-rt="sel"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && RTU.plan) { e.preventDefault(); const b = document.querySelector(`#rtv [data-rt="${e.shiftKey ? 'redo' : 'undo'}"]`); if (b) b.click(); }
}
function rtInput(e) { if (e.target.id !== 'rtSearch') return; RTU.q = e.target.value; rtRender(); }
function rtOpen(disc, sel) {
  ensureProgression(); rtState();
  let el = document.getElementById('rtv');
  if (!el) { el = document.createElement('div'); el.id = 'rtv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Realm Talents'); document.body.appendChild(el); el.addEventListener('click', rtClick); el.addEventListener('input', rtInput); document.addEventListener('keydown', rtKey); }
  if (!document.getElementById('rtCss')) { const s = document.createElement('style'); s.id = 'rtCss'; s.textContent = rartCSS + RT_CSS; document.head.appendChild(s); }
  RTU.open = true; if (disc) { if (RT_DISC[disc]) { RTU.view = 'map'; RTU.disc = disc; } else RTU.view = disc; } if (sel !== undefined) RTU.sel = sel;
  el.hidden = false; rtRender(false); if (RTU.sel) requestAnimationFrame(() => rtReveal(RTU.sel));
  clearInterval(RTU._tick); RTU._tick = setInterval(() => { if (RTU.open && !document.hidden && !document.querySelector('#rtv input:focus, #rtv textarea:focus')) rtRenderSide(); }, 4000);
}
function rtRenderSide() { const sd = document.querySelector('#rtv .rtv-side'); if (!sd) return; const top = sd.scrollTop; sd.innerHTML = rtSideHTML(); sd.scrollTop = top; }
function rtClose() { RTU.open = false; const el = document.getElementById('rtv'); if (el) el.hidden = true; clearInterval(RTU._tick); if (typeof renderPanel === 'function') renderPanel(true); }

/* ---------------- the Lore tab: a summary and the door in ---------------- */
function rtLoreHTML() {
  const free = realmEarned() - realmSpent(), own = rtState().own, title = rtTitle();
  let h = `<div class="card rtlore"><div class="row sp"><span class="h">${title || 'Realm Talents'}</span><b style="color:var(--gold2)">${free} free · ${realmSpent()} / ${realmEarned()}</b></div><div class="dim small">3 Realm Points per City Level, plus chapters, events, the Ladder and Ascension${catchup() > 0 ? ` · catch-up bonus +${Math.round(catchup() * 100)}%` : ''}.</div>
    ${rtState().fresh ? `<div class="small mt" style="color:var(--gold2)">Your earlier talents were refunded: every point is free to spend.</div>` : ''}
    <button class="btn wide mt" data-pa="rtopen" data-id="">Open Realm Talents</button></div><div class="rtlore-grid">`;
  for (const d in RT_DISC) { const n = rtInDisc(d).filter(x => rtNodeState(x, own) === 'available').length; h += `<button class="card rtlore-d" data-pa="rtopen" data-id="${d}" style="--c:${RT_DISC[d].col}"><b>${RT_DISC[d].name}</b><span class="dim small">${RT_DISC[d].land}</span><span class="small">${rtSpentIn(d)} spent${n && free ? ` · ${n} to learn` : ''}</span></button>`; }
  h += `<button class="card rtlore-d" data-pa="rtopen" data-id="cross" style="--c:#e8c8ff"><b>Crossroads</b><span class="dim small">Talents between two disciplines</span></button><button class="card rtlore-d" data-pa="rtopen" data-id="journal" style="--c:#e8c8ff"><b>Journal</b><span class="dim small">${Object.keys(rtState().found).length} discovered</span></button></div>`;
  return h;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pa="rtopen"]'); if (!b) return; e.stopPropagation(); rtState().fresh = false; rtOpen(b.dataset.id || null); }, true);
// battle reports name the talents that fired
{ const _or2 = openReport; openReport = function (id) { _or2(id); const r = G.reports.find(x => x.id === id); if (!r || !r.rt || !r.rt.length) return; const card = document.createElement('div'); card.className = 'card rtrep'; card.innerHTML = `<div class="mute small" style="letter-spacing:.15em">REALM TALENTS</div>${r.rt.map(x => `<div class="small">${x}</div>`).join('')}`; const s = [...document.querySelectorAll('#modalCard .sect')].find(x => x.textContent === 'Battle Replay'); if (s) s.before(card); }; }

const RT_CSS = `
#rtv{position:fixed;inset:0;z-index:24;display:flex;flex-direction:column;color:#efe6d2;font-family:inherit;background:#0b0a10;overflow:hidden}
#rtv[hidden]{display:none}
.rtv-land{position:absolute;inset:0;pointer-events:none}.rtv-land svg{width:100%;height:100%}
.rtv-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(8,7,12,.78) 0,rgba(8,7,12,.15) 140px,rgba(8,7,12,.1) 60%,rgba(8,7,12,.55))}
.rtv-top,.rtv-tabs,.rtv-filt,.rtv-body,.rthits{position:relative}
.rtv-top{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 14px 6px;flex-wrap:wrap}
.rtv-name{font-size:20px;font-weight:700;letter-spacing:.06em;color:#f6d98c;text-shadow:0 2px 10px #000}
.rtv-sub{font-size:12.5px;color:#d9cfb8}.rtv-title{color:#ffe3a3;font-style:italic}.rtv-plan{color:#9be3ff;letter-spacing:.12em}
.rtv-tools{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.rtinput{background:rgba(10,9,14,.7);border:1px solid rgba(242,193,78,.35);color:#efe6d2;border-radius:8px;padding:6px 9px;font:inherit;font-size:13px}
.rtsearch{width:170px}textarea.rtinput{width:100%;font-family:ui-monospace,monospace;font-size:11.5px;resize:vertical}
.rtx{background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.18);color:#efe6d2;border-radius:50%;width:32px;height:32px;cursor:pointer;font-size:14px}
.rtv-tabs{display:flex;gap:4px;padding:0 10px;overflow-x:auto;scrollbar-width:none}.rtv-tabs::-webkit-scrollbar{display:none}
.rtv-tabs button{flex:0 0 auto;background:rgba(10,9,14,.55);border:1px solid rgba(255,255,255,.12);color:#d9cfb8;padding:7px 12px;border-radius:10px 10px 0 0;cursor:pointer;font:inherit;font-size:13px;position:relative}
.rtv-tabs button.on{color:var(--c);border-color:var(--c);background:rgba(10,9,14,.85);box-shadow:0 -2px 14px -4px var(--c)}
.rtv-sp{display:inline-block;min-width:20px;margin-right:6px;padding:0 5px;border-radius:7px;background:rgba(255,255,255,.08);font-size:11px}
.rtdot{position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:50%;background:#ffd166;box-shadow:0 0 8px #ffd166}
.rtv-filt{display:flex;gap:4px;padding:6px 10px;align-items:center;flex-wrap:wrap;border-top:1px solid rgba(255,255,255,.08);background:rgba(10,9,14,.5)}
.rtv-filt button{background:transparent;border:1px solid rgba(255,255,255,.14);color:#cfc4ab;border-radius:999px;padding:3px 10px;font:inherit;font-size:12px;cursor:pointer}
.rtv-filt button.on{background:rgba(242,193,78,.18);border-color:#f2c14e;color:#ffe3a3}
.rtv-zoom{margin-left:auto;display:flex;gap:4px}.rtv-zoom button{width:28px;padding:3px 0}
.rthits{margin:0 10px;display:flex;flex-direction:column;background:rgba(14,12,20,.96);border:1px solid rgba(242,193,78,.3);border-radius:10px;max-width:420px;z-index:3}
.rthits button{display:flex;justify-content:space-between;gap:10px;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.06);color:#efe6d2;padding:7px 10px;text-align:left;cursor:pointer;font:inherit;font-size:13px}.rthits span{color:#a89f8a;font-size:11.5px}
.rtv-body{flex:1;display:flex;min-height:0}
.rtv-stage{flex:1;min-width:0;position:relative;display:flex}
.rtscroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.rtmap{display:block;margin:0 auto}
.rtv-side{width:340px;flex:0 0 340px;overflow-y:auto;background:rgba(12,10,16,.86);backdrop-filter:blur(6px);border-left:1px solid rgba(242,193,78,.22);padding:14px 14px 30px}
.rtn{cursor:pointer;outline:none}.rtn .rthit{fill:transparent}.rtn.dim{opacity:.22}.rtn:focus-visible .rthit{stroke:#ffe3a3;stroke-width:2;stroke-dasharray:4 4}
.rtn.inchain .rm{filter:drop-shadow(0 0 6px #ffe3a3)}
.rp-chain .rp path{stroke-width:4px!important;opacity:1!important}
.rtlab{font-size:11.5px;fill:#efe6d2;paint-order:stroke;stroke:rgba(5,4,8,.9);stroke-width:3.5px;pointer-events:none;font-weight:600}
.rtlab.locked{fill:#a3998a}.rtlab.available{fill:#fff4d3}.rtlab.maxed,.rtlab.acquired{fill:#ffe3a3}.rtlab.dim{opacity:.25}.rtlab.r-lg,.rtlab.r-ks{font-size:12.5px}.rtlab.small{font-size:10.5px}.rtlab.undiscovered{fill:#9d8fb8}
.rtgate{stroke:rgba(255,255,255,.06);stroke-dasharray:2 7}.rtgate.open{stroke:rgba(255,232,170,.12)}
.rtgate-t{font-size:10.5px;fill:#cdbf9f;paint-order:stroke;stroke:#000;stroke-width:3px;letter-spacing:.06em}
.rtveil{font-size:10px;letter-spacing:.4em;fill:#bfaee0;opacity:.75}
.rtfloat{font-size:13px;font-weight:700;fill:#fff1c2;paint-order:stroke;stroke:#000;stroke-width:3px;animation:rtfl 1.6s ease-out forwards;pointer-events:none}
@keyframes rtfl{0%{opacity:0;translate:0 6px}15%{opacity:1}100%{opacity:0;translate:0 -36px}}
.rtx-edge{stroke:rgba(232,200,255,.14);stroke-width:1.5}.rtx-seal{cursor:pointer}.rtx-seal circle{stroke-width:2;opacity:.95}.rtx-seal text{font-size:12px;font-weight:700}.rtx-pts{fill:#a89f8a;font-size:10.5px!important;font-weight:400!important}.rtx-pts.ok{fill:#9be3a6}
.rtd-head{display:flex;gap:10px;align-items:center;position:relative}.rtd-head .rtx{position:absolute;top:-4px;right:-4px}
.rtd-rar{font-size:11px;letter-spacing:.18em;text-transform:uppercase}.rtd-name{font-size:18px;font-weight:700;color:#f6e7c1}.rtd-path{font-size:12px;color:#a89f8a}
.rtd-flav{font-style:italic;color:#d6c9a8;margin:10px 0 6px;font-size:13px}
.rtd-sect{margin:14px 0 6px;font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;color:#bfa978}
.rtd-fx{margin:0;padding-left:18px;font-size:13.5px;line-height:1.45}.rtd-fx.next{color:#fff4d3}.rtd-fx li.up{color:#9be3a6}.rtd-fx li.down{color:#ff9a7a}
.rtd-req{list-style:none;margin:0;padding:0;font-size:13px}.rtd-req li.no{color:#ff9a7a}.rtd-req li.ok{color:#9be3a6}.rtd-req a,.rtd-syn a,.rtchips a{color:#ffd88a;cursor:pointer;text-decoration:underline dotted}
.rtd-act{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}.rtlearn{flex:1;min-height:42px;font-size:15px}
.rtd-why{margin-top:6px;font-size:12.5px;color:#ffb38a}
.rtd-orders{display:flex;flex-wrap:wrap;gap:6px}.rtd-orders [aria-disabled]{opacity:.55}
.rtd-live{font-size:12.5px;color:#cfe8ff;background:rgba(124,196,255,.08);border:1px solid rgba(124,196,255,.2);border-radius:8px;padding:6px 8px;margin-top:8px}
.rtd-ls div{display:flex;justify-content:space-between;font-size:13px;border-bottom:1px dotted rgba(255,255,255,.1);padding:3px 0}
.rtd-syn{font-size:12.5px;margin-bottom:8px}.rtd-syn a.have{color:#9be3a6}
.rtd-clue{margin:8px 0;color:#e8c8ff;font-size:13.5px}
.rtbar{height:6px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden;flex:1}.rtbar i{display:block;height:100%;background:#e8c8ff;border-radius:4px}
.rtsum-row{display:flex;gap:8px;align-items:center;font-size:13px;margin:5px 0;cursor:pointer}.rtsum-row span{width:120px;flex:0 0 120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rtsum-row b{width:28px;text-align:right}
.rtsky{width:100%;height:60px}.rtsky-l{font-size:9px;fill:#cfc4ab}.rtsky-w{opacity:.85}.rtsky-w.moon{fill:#dfe9ff}.rtsky-w.comet{fill:#ff9a5a}.rtsky-w.pulse{fill:#9be3ff}
.rtj{flex:1;overflow-y:auto;padding:14px}.rtj-head{margin-bottom:10px}
.rtj-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.rtj-card{display:flex;gap:10px;align-items:center;text-align:left;background:rgba(12,10,16,.82);border:1px solid rgba(232,200,255,.18);border-radius:12px;padding:8px 10px;color:#efe6d2;cursor:pointer;font:inherit}
.rtj-card.t2{border-color:var(--c);box-shadow:0 0 18px -8px var(--c)}.rtj-card>div{flex:1;min-width:0}
.rtj-name{font-weight:700;font-size:14px}.rtj-ins{font-style:italic;font-size:12px;color:#bfb3d6;margin:2px 0 4px}
.rtbuild{flex:1;overflow-y:auto;padding:14px 18px;max-width:640px;background:rgba(12,10,16,.6)}
.rttitle{display:flex;flex-direction:column;padding:6px 8px;border-radius:8px;margin-bottom:4px;background:rgba(255,255,255,.03)}.rttitle.have{cursor:pointer}.rttitle.on{outline:1px solid #f2c14e;background:rgba(242,193,78,.1)}.rttitle:not(.have) b{color:#6e6657}
.rtpre{display:flex;gap:6px;align-items:center;margin:4px 0}.rtpre b{flex:1}
.rtchips{display:flex;flex-wrap:wrap;gap:6px;font-size:12.5px}
.rtrep{font-size:13px}
.rtlore-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.rtlore-d{display:flex;flex-direction:column;gap:2px;text-align:left;border-left:3px solid var(--c)!important;cursor:pointer;color:inherit;font:inherit}.rtlore-d b{color:var(--c)}
#rtv.planning .rtv-shade{box-shadow:inset 0 0 0 3px rgba(155,227,255,.45)}
@media (max-width:760px){
  .rtv-top{padding:8px 10px 4px}.rtv-name{font-size:17px}.rtsearch{width:120px}
  .rtv-side{position:absolute;left:0;right:0;bottom:0;width:auto;max-height:56vh;border-left:0;border-top:1px solid rgba(242,193,78,.35);border-radius:16px 16px 0 0;transform:translateY(calc(100% - 46px));transition:transform .25s ease;padding-top:10px}
  #rtv.has-sel .rtv-side,#rtv.rtv-build .rtv-side{transform:none}
  #rtv:not(.has-sel):not(.rtv-build) .rtv-side{overflow:hidden}
  .rtv-side::before{content:'';display:block;width:40px;height:4px;border-radius:2px;background:rgba(255,255,255,.25);margin:0 auto 8px}
  .rtv-stage{padding-bottom:46px}.rtj-grid{grid-template-columns:1fr}.rtbuild{max-width:none}
}
@media (prefers-reduced-motion:reduce){.rtfloat{animation:none;opacity:0}.rtv-side{transition:none}}
`;
