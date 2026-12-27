/* =====================================================================
   EMBERVEIL — the Commander Studio
   - service records, earned titles, veterancy
   - portrait art pipeline (drop-in painted portraits)
   - the full-screen studio: profile · journey canvas · inspector · build lab · simulator
   ===================================================================== */

/* ---------------- service records, titles and veterancy ---------------- */
const TITLES = [
  { id: 'warden', name: 'Ember Warden', text: 'Lead 5 successful defenses of ' + CN() + '', test: r => r.defWins >= 5 },
  { id: 'pass', name: 'Defender of the Pass', text: 'Win 10 battles in the hills or highlands', test: r => (r.terrain.hills || 0) + (r.terrain.highland || 0) >= 10 },
  { id: 'bane', name: 'Bane of Marauders', text: 'Win 25 battles against marauder camps', test: r => r.campWins >= 25 },
  { id: 'wall', name: 'Wallbreaker', text: 'Win 3 assaults on enemy cities', test: r => r.cityWins >= 3 },
  { id: 'unbroken', name: 'The Unbroken', text: 'Win a battle after the Unbroken keystone saved the line', test: r => r.unbrokenWins >= 1 },
  { id: 'giant', name: 'Giant-Slayer', text: 'Win while outnumbered two to one', test: r => r.giant >= 1 },
  { id: 'iron', name: 'Ironsides', text: 'Win 10 battles in a row', test: r => r.bestStreak >= 10 },
  { id: 'oath', name: 'Sworn Companion', text: 'Fight 20 battles beside the same partner', test: r => Math.max(0, ...Object.values(r.pairs)) >= 20 },
  { id: 'breaker', name: 'Breaker of Hosts', text: 'Rout 15 enemy armies', test: r => r.routs >= 15 },
  { id: 'hundred', name: 'Veteran of a Hundred Fields', text: 'Fight 100 battles', test: r => r.battles >= 100 },
];
const VET_RANKS = ['Recruit', 'Blooded', 'Seasoned', 'Veteran', 'Hardened', 'Legend of the Field'];
const vetRank = r => Math.min(5, Math.floor((r ? r.battles : 0) / 20));
function recOf(id) {
  const c = cmdState(id); if (!c) return null;
  return c.rec ||= { battles: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, largest: 0, kills: 0, lost: 0, routs: 0, defWins: 0, campWins: 0, cityWins: 0, unbrokenWins: 0, giant: 0, terrain: {}, pairs: {}, abil: {}, hist: [], titles: [], shown: null };
}
function recordBattle(id, partner, res, o) {
  const r = recOf(id); if (!r) return;
  const mine = o.side, won = mine === 'A' ? res.win : !res.win;
  const e0 = sum(mine === 'A' ? res.d0 : res.a0), e1 = sum(mine === 'A' ? res.d1 : res.a1), m0 = sum(mine === 'A' ? res.a0 : res.d0), m1 = sum(mine === 'A' ? res.a1 : res.d1);
  r.battles++; if (won) { r.wins++; r.streak++; r.bestStreak = Math.max(r.bestStreak, r.streak); r.largest = Math.max(r.largest, e0); } else { r.losses++; r.streak = 0; }
  r.kills += Math.max(0, e0 - e1); r.lost += Math.max(0, m0 - m1);
  if (res.routed && res.routed !== mine) r.routs++;
  if (won && o.kind === 'defend') r.defWins++; if (won && o.kind === 'camp') r.campWins++; if (won && o.kind === 'city') r.cityWins++;
  if (won && res.terrain) r.terrain[res.terrain] = (r.terrain[res.terrain] || 0) + 1;
  if (won && res.log.some(e => e.side === mine && e.name === 'The Unbroken')) r.unbrokenWins++;
  if (won && e0 >= 2 * m0) r.giant++;
  if (partner) r.pairs[partner] = (r.pairs[partner] || 0) + 1;
  const first = cmdDef(id).name.split(' ')[0];
  for (const e of res.log) if (!e.round && e.side === mine && e.by === first) r.abil[e.name] = (r.abil[e.name] || 0) + 1;
  r.hist.unshift({ t: G.t, won, kind: o.kind, e0, m0, rounds: res.rounds, routed: res.routed === mine ? 'us' : res.routed ? 'them' : null }); if (r.hist.length > 12) r.hist.pop();
  const before = vetRank({ battles: r.battles - 1 });
  for (const T of TITLES) if (!r.titles.includes(T.id) && T.test(r)) { r.titles.push(T.id); r.shown ||= T.id; notify(`${cmdDef(id).name} earned the title “${T.name}”!`, 'good'); if (typeof annal === 'function') annal(`${cmdDef(id).name} is now called ${T.name}.`, '#ffd166'); }
  if (vetRank(r) > before) notify(`${cmdDef(id).name} is now ${VET_RANKS[vetRank(r)]} (veterancy +${vetRank(r)}%).`, 'good');
}
const titleOf = id => { const r = cmdState(id) && cmdState(id).rec; const T = r && r.shown && TITLES.find(t => t.id === r.shown); return T ? T.name : null; };
// veterancy: +1% attack, defense and health for every 20 battles (up to +5%)
{
  const _ck = cmdKeys;
  cmdKeys = function (id, primary = true) { const o = _ck(id, primary), c = cmdState(id); const v = c && c.rec ? vetRank(c.rec) * .01 * (primary ? 1 : .6) : 0; if (v) for (const k of ['atk', 'def', 'hp']) o[k] = (o[k] || 0) + v; return o; };
}

/* ---------------- portrait art pipeline ----------------
   Drop painted portraits into  portraits/<commander id>.webp|png|jpg  and list them in portraits/manifest.json:
   { "ysolde": "ysolde.webp", ... }. Custom commanders from the Creator can carry their own uploaded art. */
// Built-in portraits: public-domain paintings from Wikimedia Commons, cropped to faces (see portraits/CREDITS.md).
const PORTRAIT_IDS = 'darius nikephoros oktay basil arslan zuberi godric niamh hild maren ysolde sigrun thrainn bryn corvin aoife duncan meera arjun adebayo inti kenji haru akari theodora kassandra borte khulan temurek altan branwen caerwyn rhian saoirse anahita roxana eleni wynn tiberius cassia octavia eadric leofric grimur oskar emrys eirikur zawadi lumi ragna isla ailsa gwilym batu ayla saran hallveig asdis cian kaveh joan mehmed moctezuma henryv hardrada yuefei pachacuti subutai tomoe amdaseyon yisunsin sundiata cyrus belisarius scipio'.split(' ');
const ART = { map: Object.fromEntries(PORTRAIT_IDS.map(id => [id, id + '.jpg'])), loaded: false };
fetch('portraits/manifest.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(m => { Object.assign(ART.map, m || {}); ART.loaded = true; }).catch(() => { ART.loaded = true; });
const artURL = id => { const d = cmdDef(id); if (d && d.art) return d.art; return ART.map[id] ? 'portraits/' + ART.map[id] : null; };
{
  const _face = face;
  face = function (id, size = 46, opt = {}) {
    const u = artURL(id), d = cmdDef(id); if (!u || !d) return _face(id, size, opt);
    const rc = RARITY[d.rarity] ? RARITY[d.rarity].col : '#888';
    return `<img class="face art ${opt.cls || ''}" src="${u}" width="${size}" height="${size}" alt="${d.name}" draggable="false" style="object-fit:cover;object-position:50% 20%;--rc:${rc}">`;
  };
}

/* ---------------- the studio ---------------- */
const CS = { id: null, tree: null, sel: null, zoom: .8, px: 0, py: 0, plan: null, undo: [], redo: [], pane: 'node', sim: null, partner: null, simOpt: { foe: 'camp6', size: 3000, n: 200, terrain: 'plains', army: 'line' }, compare: null, rm: false };
const CS_STEP = 150, CS_X0 = 130, CS_H = 660;
const csX = s => CS_X0 + s * CS_STEP, csY = s => CS_H / 2 - 10 + 60 * Math.sin(s * .8 + .3);
const CS_W = csX(MASTERY_STEP) + 160;
const csA = () => actsOfR(cmdDef(CS.id) ? cmdDef(CS.id).rarity : 2), csSum = () => csA() * ACT_LEN;
function csNodePos(n) {
  if (!n.fork) return [csX(n.step), csY(n.step)];
  const k = 'abc'.indexOf(n.id.slice(-1)), cnt = n.id.endsWith('c') || n.evo || CMD_TREES[n.id.replace(/\d.*$/, '')].some(x => x.step === n.step && x.id.endsWith('c')) ? 3 : 2, off = (k - (cnt - 1) / 2) * (cnt === 3 ? 135 : 150);
  return [csX(n.step), csY(n.step) + off];
}
const csTal = () => CS.plan ? CS.plan.tal : cmdState(CS.id).tal;
const csPoints = () => { const c = cmdState(CS.id), d = cmdDef(CS.id); return CS.plan ? talentPointsAt(d.rarity, CS.plan.level, c.asc) : talentPoints(c); };
const csSpent = tal => Object.keys(tal).reduce((s, a) => s + (CMD_TREES[a] ? treeSpent(tal, a) : 0), 0);
// run anything "as if" the commander had a given build
function withTal(id, tal, fn) { const c = cmdState(id), keep = c.tal; c.tal = tal; try { return fn(); } finally { c.tal = keep; } }

function openStudio(id, tree) {
  const d = cmdDef(id), c = cmdState(id); if (!c) return;
  CS.id = id; CS.tree = tree || d.trees[0]; CS.sel = null; CS.mview = 'road'; CS.pane = 'node'; CS.plan = null; CS.undo = []; CS.redo = []; CS.sim = null; CS.compare = null;
  CS.partner = typeof bestPartner === 'function' ? (() => { try { return bestPartner({ cmd: id, kind: 'attack', troops: {} }); } catch (e) { return null; } })() : null;
  CS.rm = localStorage.getItem('ev.reducedMotion') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let el = document.getElementById('cstudio'); if (!el) { el = document.createElement('div'); el.id = 'cstudio'; document.body.appendChild(el); bindStudio(el); }
  el.className = 'cstudio' + (CS.rm ? ' rm' : ''); CS.zoom = Math.min(1, (innerWidth - 700) / CS_W * 1.6); CS.px = 20; CS.py = 0;
  if (typeof closeModal === 'function') closeModal();
  renderStudio(); const v = el.querySelector('.cs-view'); CS.zoom = window.Mobile && Mobile.on ? .85 : Math.max(.45, Math.min(.9, v.clientWidth / (CS_STEP * 6.5), v.clientHeight / CS_H)); csFocusNext(); renderStudio(); csCenter(treeOf(CS.id, CS.tree).find(n => n.id === CS.sel));
}
function closeStudio() { const el = document.getElementById('cstudio'); if (el) el.remove(); }

function csFocusNext() {
  const tal = csTal(), nodes = treeOf(CS.id, CS.tree);
  const n = nodes.find(n => { const s = nodeStateT(tal, CS.tree, n, CS.id); return s.open && !s.closed && s.r < n.max; }) || nodes[0];
  CS.sel = n.id; csCenter(n);
}
function csCenter(n) { const v = document.querySelector('#cstudio .cs-view'); if (!v) return; const [x, y] = csNodePos(n); CS.px = v.clientWidth / 2 - x * CS.zoom; CS.py = v.clientHeight / 2 - y * CS.zoom; csApplyView(); }
function csApplyView() {
  const vv = document.querySelector('#cstudio .cs-view');
  if (vv) { const W = CS_W * CS.zoom, H = CS_H * CS.zoom, vw = vv.clientWidth, vh = vv.clientHeight;
    CS.px = W <= vw ? (vw - W) / 2 : Math.min(0, Math.max(vw - W, CS.px)); CS.py = H <= vh ? (vh - H) / 2 : Math.min(0, Math.max(vh - H, CS.py)); }
  const w = document.querySelector('#cstudio .cs-world'); if (w) w.style.transform = `translate(${CS.px}px,${CS.py}px) scale(${CS.zoom})`;
  const v = document.querySelector('#cstudio .cs-view'), r = document.querySelector('#cstudio .cs-mini i');
  if (v && CS.id && !CS.rm) { const cx0 = (v.clientWidth / 2 - CS.px) / CS.zoom; for (const b of v.querySelectorAll('.cs-band')) b.style.setProperty('--d', Math.max(-700, Math.min(700, cx0 - +b.dataset.cx)).toFixed(0)); }
  if (v && CS.id) { const cx = (v.clientWidth / 2 - CS.px) / CS.zoom, st = Math.round((cx - CS_X0) / CS_STEP), act = actOf(Math.max(0, st)), env = (JOURNEY[CS.tree].env || [])[act]; window.CS_SCENE = env && ENV[env] ? ENV[env].fx : null; }
  if (v && r) { const k = 180 / CS_W; r.style.left = (-CS.px / CS.zoom * k) + 'px'; r.style.top = (-CS.py / CS.zoom * k) + 'px'; r.style.width = (v.clientWidth / CS.zoom * k) + 'px'; r.style.height = (v.clientHeight / CS.zoom * k) + 'px'; }
}

/* stat breakdown: where every number comes from */
function statSources(id, tal) {
  const c = cmdState(id), d = cmdDef(id), rows = {};
  const add = (k, src, v) => { if (!v) return; (rows[k] ||= []).push([src, v]); };
  const star = 1 + .1 * ((c.stars || 1) - 1);
  add('atk', 'Level ' + c.level, c.level * .008 * (1 + .08 * d.rarity)); add('def', 'Level ' + c.level, c.level * .006 * (1 + .08 * d.rarity));
  add(d.spec + '_atk', 'Specialty', (.10 + .03 * d.rarity) * star); add(d.spec + '_def', 'Specialty', (.10 + .03 * d.rarity) * star);
  const tk = talentKeysOf(tal, id); for (const k in tk) add(k, 'Talents', tk[k]);
  withTal(id, tal, () => { for (const ab of abilitiesFor(id)) if (ab.fx === 'passive') add(ab.key, ab.name, ab.p * abilityPower(id, ab, true)); else if (ab.fx === 'harvest') { const pw = abilityPower(id, ab, true); add(ab.key, ab.name, ab.p * pw); if (ab.extra) add(ab.extra.key, ab.name, ab.extra.p * pw); } add('skill', 'Evolutions (no ability on road)', evoFallback(id)); });
  if (c.asc) for (const k of ['atk', 'def', 'hp']) add(k, 'Ascension', c.asc * .01);
  const v = c.rec ? vetRank(c.rec) * .01 : 0; if (v) for (const k of ['atk', 'def', 'hp']) add(k, 'Veterancy', v);
  if (typeof gearKeys === 'function') { const g = gearKeys(id); for (const k in g) add(k, 'Equipment', g[k]); }
  return rows;
}
// the road guide: what this road is for, when to pick it, and what it gives you so far
function roadGuideHTML(road, tal, cls = 'jguide', id) {
  const R = (typeof journeyOf === 'function' ? journeyOf(id, road) : null) || JOURNEY[road], so = roadSoFar(tal, road, id), sp = treeSpent(tal, road);
  return `<div class="${cls}"><div><b>${ROLE[road] ? ROLE[road][0] : ''} ${R.title}</b> <span class="cs-role">${R.role}</span> <span class="dim small">· ${R.tagline}</span></div>${R.legendary ? `<div class="small legnote">✦ ${R.title !== R.baseTitle ? `${cmdDef(id).name.split(' ')[0]}'s own ${R.baseTitle}. ` : ''}${LEG_NOTE}${road === 'steward' ? LEG_NOTE_H : ''}</div>` : ''}
    <div class="small">${R.pitch}</div>
    <div class="small row" style="gap:14px;flex-wrap:wrap;margin-top:3px"><span style="color:#8fd6a4">✔ Strong for: ${R.best.join(' · ')}</span><span style="color:#ff9a86">✘ Weaker for: ${R.weak.join(' · ')}</span></div>
    <div class="small dim" style="margin-top:3px">${sp ? `<b>${sp}</b> of 81 points to the Summit · so far: ${so.slice(0, 6).join(', ')}${so.length > 6 ? '…' : ''}` : 'Nothing learned on this road yet.'}</div></div>`;
}
const keyLabel = k => TKEY[k] || KEY_NAME[k] || k;
const fmtKey = (k, v) => k === 'cd' || k === 'early' ? `${v >= 1 ? '−' + Math.round(v) + ' round' : ''}` : k.startsWith('ks_') ? '✶' : '+' + pct(v);

function renderStudio() {
  const el = document.getElementById('cstudio'); if (!el) return;
  const id = CS.id, c = cmdState(id), d = cmdDef(id), rc = RARITY[d.rarity].col, trees = d.trees.slice(0, RARITY[d.rarity].trees);
  if (!trees.includes(CS.tree)) CS.tree = trees[0];
  const tal = csTal(), pts = csPoints(), spent = csSpent(tal), free = pts - spent, J = journeyOf(CS.id, CS.tree), nodes = treeOf(CS.id, CS.tree);
  const r = recOf(id), title = titleOf(id), mt = masteryTitles(id);
  /* ----- left: profile ----- */
  const srcs = statSources(id, tal);
  const statRows = Object.entries(srcs).sort((a, b) => b[1].reduce((s, x) => s + x[1], 0) - a[1].reduce((s, x) => s + x[1], 0)).map(([k, list]) => {
    const tot = list.reduce((s, x) => s + x[1], 0);
    return `<details class="cs-stat"><summary><span>${TICON[k] || '·'} ${keyLabel(k)}</span><b>${fmtKey(k, tot)}</b></summary>${list.map(([s, v]) => `<div class="row sp dim small"><span>${s}</span><span>${fmtKey(k, v)}</span></div>`).join('')}</details>`;
  }).join('');
  const topAb = Object.entries(r.abil).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const pairs = Object.entries(r.pairs).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const left = `<div class="cs-left">
    <div class="cs-portrait" style="--rc:${rc}">${face(id, 220, { cls: 'big' })}<div class="cs-glyph">${RARITY[d.rarity].name}</div></div>
    <div class="h big" style="color:${rc};font-size:22px;margin-top:8px">${d.name}</div>
    <div class="mute">${title ? `<b style="color:#ffd166">${title}</b> · ` : ''}${d.title}</div>
    <div class="row" style="gap:8px;margin:6px 0;flex-wrap:wrap">${starStr(c.stars)}<span class="lvl" title="${rarityCapText(d.rarity)}">Lv ${c.level} / ${levelCap(c)}</span><span class="dim small">${FACTIONS[d.faction].name}</span></div>
    <div class="lore">“${d.lore}”</div>
    ${typeof sigKit === 'function' && sigKit(d.id) ? sigCardHTML(d.id, { big: true }) : ''}${typeof signatureOf === 'function' && signatureOf(d) && !(typeof sigKit === 'function' && sigKit(d.id) && signatureOf(d).fx !== 'harvest') ? (() => { const sg = signatureOf(d), c = cmdState(d.id), pw = c ? abilityPower(d.id, sg) : 1; return `<div class="cs-sig"><div class="row sp"><b>${FX_ICON[sg.fx]} ${sg.name}</b><span class="sigtag small">✦ Signature</span></div><div class="small">${abilityText(sg, pw)}${sg.fx === 'harvest' ? ' and ' : ', then '}${abilityText({ ...sg.extra, dur: sg.extra.dur || 1 }, pw)}</div><div class="dim small">${trigText(sg.trig)} · “${d.name.split(' ')[0]} ${sg.say}”</div><div class="dim small">Theirs alone. Grows with stars${c ? ` (now ${c.stars}★)` : ''} and Ability power; talents never change it.</div></div>`; })() : ''}
    ${typeof gearPanel === 'function' ? gearPanel(id) + trainPanel(id) : ''}
    <div class="sect">Service record</div>
    <div class="cs-rec"><span><b>${r.battles}</b>battles</span><span><b>${r.wins}</b>victories</span><span><b>${r.battles ? Math.round(r.wins / r.battles * 100) : 0}%</b>win rate</span><span><b>${fmt(r.largest)}</b>largest host beaten</span><span><b>${r.bestStreak}</b>best streak</span><span><b>${r.routs}</b>armies routed</span></div>
    <div class="small" style="margin-top:6px">Veterancy: <b>${VET_RANKS[vetRank(r)]}</b> <span class="dim">(+${vetRank(r)}% attack, defense, health · next rank at ${Math.min(100, (vetRank(r) + 1) * 20)} battles)</span></div>
    ${topAb.length ? `<div class="small dim">Signature moves: ${topAb.map(([n, k]) => `${n} ×${k}`).join(', ')}</div>` : ''}
    ${pairs.length ? `<div class="small dim">Fights most beside: ${pairs.map(([p, k]) => `${cmdDef(p) ? cmdDef(p).name.split(' ')[0] : p} ×${k}${comradeBonus(id, p) ? ` (+${Math.round(comradeBonus(id, p) * 100)}% comrades)` : ''}`).join(', ')}</div>` : ''}
    ${mt.length ? `<div class="small" style="margin-top:4px">${mt.map(m => `<span class="cs-mt">✦ ${m.title} of ${m.road}</span>`).join(' ')}</div>` : ''}
    <div class="sect">Titles</div>
    <div class="cs-titles">${TITLES.map(T => { const got = r.titles.includes(T.id); return `<button class="cs-title ${got ? 'got' : ''} ${r.shown === T.id ? 'on' : ''}" data-cs="title" data-id="${T.id}" ${got ? '' : 'disabled'} title="${T.text}">${got ? '♛' : '·'} ${T.name}<small>${T.text}</small></button>`; }).join('')}</div>
    <div class="sect">Statistics <span class="dim small">· click a row for its sources</span></div>
    <div class="cs-stats">${statRows || '<div class="dim small">No bonuses yet.</div>'}</div>
  </div>`;
  /* ----- centre: canvas ----- */
  const env = J.env || ['meadow', 'pass', 'gate', 'forge', 'summit'];
  const bands = [...Array(csA()).keys()].map(k => [k * ACT_LEN, k * ACT_LEN + ACT_LEN - 1]).concat([[csSum(), (csSum() + 1)]]).map(([a, b], k) => { const E = ENV[k < csA() ? env[k] : env[env.length - 1]] || ENV.meadow, x0 = k ? (csX(a) + csX(a - 1)) / 2 : 0, x1 = k === csA() ? CS_W : (csX(b) + csX(b + 1)) / 2;
    return `<div class="cs-band fx-${E.fx}" data-cx="${(x0 + x1) / 2}" style="left:${x0}px;width:${x1 - x0}px;background:linear-gradient(${E.sky[0]},${E.sky[1]} 70%)">
      <svg class="cs-hills cs-far" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 40 L0 ${22 + k * 2} Q15 ${10 + k * 3} 30 ${20 + k} T60 ${16 + k * 2} T100 ${18 + k} L100 40Z" fill="${E.ground}" opacity=".5"/></svg>
      <svg class="cs-hills cs-mid" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 40 L0 ${27 + k} Q12 ${19 + k * 2} 26 ${25} T55 ${23 + k} T100 ${24} L100 40Z" fill="${E.ground}" opacity=".75"/></svg>
      <svg class="cs-hills cs-near" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 40 L0 30 Q20 22 45 29 T100 27 L100 40Z" fill="${E.ground}"/></svg>
      <div class="cs-fx"></div><div class="cs-tint" style="background:${E.tint}"></div>
      <div class="cs-actlbl"><small>${k < csA() ? 'Act ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][k] + ' · ' + J.focus[k] : 'The Summit'}</small><b>${k < csA() ? J.acts[k] : J.summitName}</b></div></div>`; }).join('');
  const st = n => nodeStateT(tal, CS.tree, n, CS.id);
  const anchors = i => { const ns = nodes.filter(n => n.step === i), tk = ns.filter(n => (tal[CS.tree] || {})[n.id]); return (tk.length ? tk : ns).map(n => ({ p: csNodePos(n), on: !!(tal[CS.tree] || {})[n.id] })); };
  let roads = '';
  for (let i = 1; i <= (csSum() + 1); i++) for (const A of anchors(i - 1)) for (const B of anchors(i)) { const [x1, y1] = A.p, [x2, y2] = B.p, mx = (x1 + x2) / 2; roads += `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" class="${A.on && B.on ? 'walked' : A.on ? 'next' : ''}"/>`; }
  const sel = nodes.find(n => n.id === CS.sel) || nodes[0]; CS.sel = sel.id;
  const nodeHTML = n => {
    const s = st(n), [x, y] = csNodePos(n), cls = n.cls || 'attribute', key = Object.keys(n.fx)[0];
    const state = s.closed ? 'closed' : !s.open ? 'lock' : s.r >= n.max ? 'max' : s.r ? 'has' : 'open';
    const icon = cls === 'keystone' ? '✶' : cls === 'evolution' ? '⬡' : cls === 'summit' ? '▲' : TICON[key] || '✧';
    const pips = n.max > 1 && n.max < 10 ? `<i class="pips">${Array.from({ length: n.max }, (_, k) => `<u class="${k < s.r ? 'on' : ''}"></u>`).join('')}</i>` : n.mastery ? `<i class="pips">${s.r}${masteryTitle(s.r) ? ' · ' + masteryTitle(s.r) : ''}</i>` : '';
    return `<button class="cs-n c-${cls} ${state} ${n.id === sel.id ? 'sel' : ''} ${CS.just === n.id ? 'just' : ''}" style="left:${x}px;top:${y}px" data-cs="sel" data-id="${n.id}">${n.id === sel.id ? '<span class="cs-selfx" aria-hidden="true"><b></b><i></i><i></i><i></i><u></u></span>' : ''}<span class="cs-med">${icon}</span>${pips}<span class="cs-nl">${n.name}${n.cls === 'evolution' || n.cls === 'keystone' || n.mastery ? '' : `<em>${fxShort(n.fx)}${n.max > 1 && !n.mastery ? ' /rank' : ''}</em>`}</span></button>`;
  };
  const mini = nodes.map(n => { const [x, y] = csNodePos(n), s = st(n), k = 180 / CS_W; return `<u class="${s.r ? 'on' : ''}" style="left:${x * k}px;top:${y * k}px"></u>`; }).join('');
  const centre = `<div class="cs-centre">
    <div class="cs-roads">${trees.map(t => `<button class="${t === CS.tree ? 'on' : ''}" data-cs="tree" data-id="${t}" title="${JOURNEY[t].role}: ${JOURNEY[t].tagline}">${ROLE[t] ? ROLE[t][0] : ''} ${journeyOf(CS.id, t).title} <i class="cs-role">${JOURNEY[t].role}</i> <small>${treeSpent(tal, t)}</small></button>`).join('')}
      <span class="grow"></span><span class="cs-pts ${free > 0 ? 'has' : ''}">${CS.plan ? '<b class="cs-plan">PLAN</b> ' : ''}<b>${free}</b> of ${pts} points free</span></div>
    ${roadGuideHTML(CS.tree, tal, 'cs-guide', CS.id)}
    <div class="cs-view" tabindex="0"><div class="cs-world" style="width:${CS_W}px;height:${CS_H}px">${bands}
      <svg class="cs-rd" viewBox="0 0 ${CS_W} ${CS_H}" width="${CS_W}" height="${CS_H}">${roads}</svg>${nodes.map(nodeHTML).join('')}</div>
      <div class="cs-mini" data-cs="mini" style="height:${CS_H * 180 / CS_W}px">${mini}<i></i></div>
      <div class="cs-zoom"><button data-cs="zoom" data-id="1.2">+</button><button data-cs="zoom" data-id="0.83">−</button><button data-cs="fit" title="Fit">⤢</button></div>
      <div class="cs-legend">${['attribute', 'tactical', 'crossroads', 'evolution', 'keystone', 'summit', 'mastery'].map(k => `<span><i class="c-${k}"></i>${TCLASS[k].name}</span>`).join('')}</div>
      <div class="cs-keys dim small">Drag to pan · wheel to zoom · ←→ walk the road · ↑↓ switch option · Enter learn · Esc close</div>
    </div></div>`;
  /* ----- right: inspector ----- */
  const right = `<div class="cs-right">${CS.pane && CS.pane !== 'node' ? `<button class="cs-back" data-cs="pane" data-id="${CS.pane}">‹ Back</button>` : ''}${CS.pane === 'library' ? libraryPane() : CS.pane === 'balance' ? balancePane() : CS.pane === 'saga' ? sagaPane() : CS.pane === 'gear' ? armoryPane() : CS.pane === 'train' ? trainPane() : CS.pane === 'sim' ? simPane() : CS.pane === 'compare' ? comparePane() : CS.pane === 'doctrine' ? doctrinePane() : inspector(sel, st(sel), free)}</div>`;
  /* ----- bottom: build lab ----- */
  const builds = (c.builds || []).filter(Boolean);
  const bottom = `<div class="cs-bottom">
    <div class="row" style="gap:6px;flex-wrap:wrap">
      <button class="btn sm ${CS.plan ? 'grn' : 'ghost'}" data-cs="plan" title="Plan freely without spending real points">${CS.plan ? '✎ Planning' : '✎ Plan a build'}</button>
      ${CS.plan ? `<label class="small">At level <input type="range" min="1" max="${MAX_CMD_LEVEL + 50}" value="${CS.plan.level}" data-cs-in="lvl" style="width:110px;vertical-align:middle"> <b>${CS.plan.level}</b></label>
        <button class="btn ghost sm" data-cs="undo" ${CS.undo.length ? '' : 'disabled'}>↶ Undo</button><button class="btn ghost sm" data-cs="redo" ${CS.redo.length ? '' : 'disabled'}>↷ Redo</button>
        <button class="btn ghost sm" data-cs="clear">Clear plan</button><button class="btn sm" data-cs="apply">Apply plan</button>` : `<button class="btn ghost sm" data-cs="respec" ${c.respec === todayKey() ? 'disabled' : ''}>Free respec${c.respec === todayKey() ? ' (used today)' : ''}</button>`}
      <span class="grow"></span>
      <select data-cs-in="build" class="cs-sel"><option value="">Saved builds (${builds.length})…</option>${builds.map((b, i) => `<option value="${i}">${b.name}${b.v !== TALENT_V ? ' (old)' : ''}</option>`).join('')}</select>
      <button class="btn ghost sm" data-cs="bsave">Save as…</button><button class="btn ghost sm" data-cs="bdup" ${builds.length ? '' : 'disabled'}>Duplicate</button><button class="btn ghost sm" data-cs="bdel" ${builds.length ? '' : 'disabled'}>Delete</button>
      <button class="btn ghost sm" data-cs="export">Export</button><button class="btn ghost sm" data-cs="import">Import</button>
      <button class="btn ghost sm ${CS.pane === 'library' ? 'on' : ''}" data-cs="pane" data-id="library">Library</button><button class="btn ghost sm ${CS.pane === 'compare' ? 'on' : ''}" data-cs="pane" data-id="compare">Compare</button>
      <button class="btn ghost sm ${CS.pane === 'doctrine' ? 'on' : ''}" data-cs="pane" data-id="doctrine">Pairings</button>
      <button class="btn sm ${CS.pane === 'sim' ? 'grn' : ''}" data-cs="pane" data-id="sim">⚔ Simulator</button>
    </div></div>`;
  el.dataset.mv = CS.mview || 'road'; el.dataset.pane = CS.pane && CS.pane !== 'node' ? CS.pane : 'node';
  const mseg = `<div class="cs-mseg">${[['road', 'Road'], ['cmd', d.name.split(' ')[0]], ['build', 'Builds']].map(([k, t]) => `<button class="${(CS.mview || 'road') === k ? 'on' : ''}" data-cs="mview" data-id="${k}">${t}</button>`).join('')}</div>`;
  el.innerHTML = `<div class="cs-top"><b class="h">Commander Studio</b>${mseg}<span class="dim small">${CS.plan ? 'Planning: nothing is spent until you apply.' : 'Live build.'}</span><span class="grow"></span>
    <label class="small dim"><input type="checkbox" data-cs-in="rm" ${CS.rm ? 'checked' : ''}> Reduce motion</label>
    <button class="btn ghost sm ${CS.pane === 'saga' ? 'on' : ''}" data-cs="pane" data-id="saga">📜 Saga</button><button class="btn ghost sm ${CS.pane === 'balance' ? 'on' : ''}" data-cs="pane" data-id="balance">Balance report</button><button class="btn ghost sm" data-cs="creator">✦ Commander Creator</button><button class="btn ghost sm" data-cs="close">✕ Close</button></div>
    <div class="cs-grid">${left}${centre}${right}</div>${bottom}`;
  csApplyView();
}

function inspector(n, s, free) {
  const id = CS.id, cls = TCLASS[n.cls] || TCLASS.attribute, tal = csTal();
  let body = '';
  if (n.cls === 'evolution') {
    const base = withTal(id, {}, () => abilitiesFor(id)).find(a => a.road === CS.tree && a.fx !== 'passive') || withTal(id, {}, () => abilitiesFor(id)).find(a => a.road === CS.tree);
    if (base) {
      const pw0 = withTal(id, tal, () => abilityPower(id, base)), ev = evolveAbility(base, n), pw1 = withTal(id, tal, () => abilityPower(id, ev));
      body = `<div class="cs-ba"><div><small>Before</small><b>${FX_ICON[base.fx]} ${base.name}</b><div class="small">${abilityText(base, pw0)}</div><div class="dim small">${base.fx === 'passive' ? 'Always on' : trigText(base.trig)}</div></div>
        <div class="cs-arrow">➜</div><div class="after"><small>After</small><b>${FX_ICON[ev.fx]} ${ev.name}</b><div class="small">${abilityText(ev, pw1)}${ev.extra ? ` · then ${abilityText({ ...ev.extra, dur: ev.extra.dur || 1 }, pw1)}` : ''}${ev.again ? ` · echoes ${ev.again} rounds later at half strength` : ''}${ev.morale ? ` · +${ev.morale} morale` : ''}</div><div class="dim small">${ev.fx === 'passive' ? 'Always on' : trigText(ev.trig)}</div></div></div>`;
    } else body = `<div class="small">This commander has no ability on this road, so the evolution becomes <b>+6% Ability power</b> for every move instead.</div>`;
  } else if (n.cls === 'keystone') {
    const D = KEYSTONE_DRAWBACK[n.ks];
    body = `<div class="cs-ks"><div class="small"><b style="color:#ffd166">✶ ${KEYSTONE_TEXT[n.ks]}</b></div><div class="small" style="color:#ff8f7a;margin-top:4px">Drawback: ${D.text}</div></div>`;
  } else {
    body = `<div class="small">${s.r ? `Now: <b style="color:#8fd6a4">${talentText(n.fx, n.mastery ? masteryValue(1, s.r) : s.r)}</b><br>` : ''}${s.r < n.max ? `${s.r ? 'Next' : 'Grants'}: <b>${talentText(n.fx, n.mastery ? masteryValue(1, s.r + 1) : s.r + 1)}</b>` : ''}</div>`;
    if (n.mastery) body += `<div class="dim small">Each rank is worth a little less than the last. Titles at ${MASTERY_TITLES.map(([k, t]) => `${k} (${t})`).join(', ')}.</div>`;
  }
  if (n.fork) { const alts = treeOf(CS.id, CS.tree).filter(x => x.step === n.step && x.id !== n.id); body += `<div class="cs-alt"><small>${n.evo ? 'Other evolutions' : 'The other road'}</small>${alts.map(a => `<button class="cs-altb" data-cs="sel" data-id="${a.id}"><b>${a.name}</b><span class="dim small">${a.cls === 'evolution' ? a.flavor : a.cls === 'keystone' ? KEYSTONE_TEXT[a.ks] : talentText(a.fx) + (fxWhen(a.fx) ? ' · best for ' + fxWhen(a.fx) : '')}</span></button>`).join('')}</div>`; }
  const why = s.closed ? 'You chose another option at this crossroads. Respec (or plan) to choose again.' : !s.open ? 'Walk the road before this one first.' : s.r >= n.max ? 'Mastered.' : free <= 0 ? (CS.plan ? 'No points left at this level: raise the planning level.' : 'No free points. Commanders earn one per level.') : '';
  const can = s.open && !s.closed && s.r < n.max && free > 0;
  return `<div class="cs-insp"><div class="row" style="gap:10px"><div class="cs-bigmed c-${n.cls || 'attribute'}"><span>${n.cls === 'keystone' ? '✶' : n.cls === 'evolution' ? '⬡' : n.summit ? '▲' : TICON[Object.keys(n.fx)[0]] || '✧'}</span></div>
    <div class="grow"><div class="h" style="font-size:17px">${n.name}</div><div class="dim small">${n.cap ? n.cap + ' (Act capstone)' : cls.name} · ${n.act < csA() ? `Act ${['I', 'II', 'III', 'IV', 'V', 'VI'][n.act]}: ${JOURNEY[CS.tree].acts[n.act]}` : 'The Summit'} · stop ${n.step + 1}${n.max > 1 ? ` · ${s.r}/${n.max}` : ''}</div></div></div>
    <div class="cs-learnbar row" style="gap:6px"><button class="btn ${can ? 'grn' : 'ghost'} grow" data-cs="learn" data-id="${n.id}" ${can ? '' : 'disabled'}>${CS.plan ? 'Plan' : 'Learn'}${n.fork && !s.r ? ' · choose this' : ''} · 1 point${n.max > 1 ? ` <span class="dim">(${s.r}/${n.max})</span>` : ''}</button>${free > 0 && quickRoad(CS.id) ? `<button class="btn cs-quick" data-cs="quick" title="Spends every free point up ${journeyOf(CS.id, quickRoad(CS.id)).title}, the road you last learned on, taking the best option at each crossroads">⚡ Quick spend</button>` : ''}</div>
    <div class="dim small" style="margin:6px 0">${cls.desc}</div>${n.flavor ? `<div class="lore">“${n.flavor}”</div>` : ''}${body}${fxWhen(n.fx) ? `<div class="small" style="margin-top:6px">✔ <b>Helps most in:</b> ${fxWhen(n.fx)}.</div>` : ''}
    ${why ? `<div class="dim small" style="margin-top:8px">${why}</div>` : ''}
    <div class="sect">Abilities with this build</div>${typeof sigKit === 'function' && sigKit(CS.id) ? sigCardHTML(CS.id, { details: false }) : ''}${withTal(CS.id, csTal(), () => abilitiesFor(CS.id)).map(ab => { const pw = withTal(CS.id, csTal(), () => abilityPower(CS.id, ab)); return `<div class="cs-ab ${ab.evo ? 'evo' : ''} ${ab.sig ? 'sig' : ''}"><b>${FX_ICON[ab.fx]} ${ab.name}</b>${ab.sig ? ' <span class="sigtag small">✦ Signature</span>' : ''}${ab.evo ? ` <span class="dim small">evolved from ${ab.baseName}</span>` : ''}<div class="small">${abilityText(ab, pw)}${ab.extra ? `${ab.fx === 'harvest' ? ' and ' : ', then '}${abilityText({ ...ab.extra, dur: ab.extra.dur || 1 }, pw)}` : ''}</div><div class="dim small">${ab.fx === 'passive' ? 'Always on' : trigText(ab.trig)}</div></div>`; }).join('')}
  </div>`;
}
function doctrinePane() {
  const id = CS.id, role = cmdDef(id).trees[0];
  const mine = DOCTRINES.filter(D => D.roles.includes(role) || D.roles.includes('*'));
  const roster = G.cmds.filter(c => c.id !== id).map(c => ({ c, D: doctrineOf(id, c.id) }));
  return `<div class="cs-insp"><div class="h" style="font-size:17px">Pairing doctrines</div><div class="dim small">Two commanders' roads decide a doctrine. Battles together build comradeship (up to +5%).</div>
    <div class="sect">This commander's doctrines</div>${mine.map(D => `<div class="cs-ab"><b>⚭ ${D.name}</b> <span class="dim small">${D.roles.map(r => r === '*' ? 'anyone' : ROLE[r] ? ROLE[r][1] : r).join(' + ')}</span><div class="small">${D.text}</div></div>`).join('')}
    <div class="sect">Your roster</div><div class="cs-pairs">${roster.slice(0, 40).map(({ c, D }) => `<div class="row sp small"><span>${face(c.id, 26)} ${cmdDef(c.id).name}</span><span class="dim">${D ? D.name : '—'}${comradeBonus(id, c.id) ? ` · +${Math.round(comradeBonus(id, c.id) * 100)}%` : ''}</span></div>`).join('')}</div></div>`;
}
function comparePane() {
  const id = CS.id, c = cmdState(id), builds = (c.builds || []).filter(Boolean);
  const opts = [['live', 'Live build'], ...(CS.plan ? [['plan', 'Current plan']] : []), ...builds.map((b, i) => ['b' + i, b.name])];
  CS.compare ||= { a: 'live', b: CS.plan ? 'plan' : builds.length ? 'b0' : 'live' };
  const talOf = k => k === 'live' ? c.tal : k === 'plan' && CS.plan ? CS.plan.tal : builds[+k.slice(1)] ? builds[+k.slice(1)].tal : c.tal;
  const A = statSources(id, talOf(CS.compare.a)), B = statSources(id, talOf(CS.compare.b));
  const tot = (R, k) => (R[k] || []).reduce((s, x) => s + x[1], 0), keys = [...new Set([...Object.keys(A), ...Object.keys(B)])];
  const sel = w => `<select class="cs-sel" data-cs-in="cmp${w}">${opts.map(([v, n]) => `<option value="${v}" ${CS.compare[w] === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const abA = withTal(id, talOf(CS.compare.a), () => abilitiesFor(id).map(a => a.name)), abB = withTal(id, talOf(CS.compare.b), () => abilitiesFor(id).map(a => a.name));
  return `<div class="cs-insp"><div class="h" style="font-size:17px">Compare builds</div><div class="row" style="gap:6px;margin:6px 0">${sel('a')}<span>vs</span>${sel('b')}</div>
    <table class="cs-cmp"><tr><th></th><th>A</th><th>B</th><th>Δ</th></tr>${keys.map(k => { const a = tot(A, k), b = tot(B, k), dd = b - a; return `<tr><td>${keyLabel(k)}</td><td>${fmtKey(k, a)}</td><td>${fmtKey(k, b)}</td><td class="${dd > 1e-4 ? 'up' : dd < -1e-4 ? 'dn' : ''}">${Math.abs(dd) > 1e-4 && !k.startsWith('ks_') ? (dd > 0 ? '+' : '−') + pct(Math.abs(dd)) : ''}</td></tr>`; }).join('')}</table>
    <div class="sect">Abilities</div><div class="small">A: ${abA.join(', ')}</div><div class="small">B: ${abB.join(', ')}</div>
    <div class="dim small" style="margin-top:8px">For win rates, run both builds through the Simulator.</div></div>`;
}

/* ---------------- the combat simulator (the real battle engine) ---------------- */
const SIM_FOES = { camp3: 'Marauder camp, level 3', camp6: 'Marauder camp, level 6', camp9: 'Marauder camp, level 9', mirror: 'Equal army, no commander', bigger: 'Army 40% larger, no commander', warlord: 'Equal army led by a rival warlord' };
function simArmy(id, size) { const d = cmdDef(id), t = {}; const main = { spear: 'spear', archer: 'archer', rider: 'rider', siege: 'siege' }[d.spec] || 'spear'; for (const l of ['spear', 'archer', 'rider']) t[l] = Math.round(size * (l === main ? .55 : .225)); if (main === 'siege') { t.siege = Math.round(size * .4); t.spear = Math.round(size * .3); t.archer = Math.round(size * .3); t.rider = 0; } return t; }
function simFoe(key, army) {
  if (key.startsWith('camp')) { const lvl = +key.slice(4); return () => { const D = makeSide('camp', fullTroops ? fullTroops(campTroops(lvl)) : campTroops(lvl), null); D.abil = campAbilities(lvl); return D; }; }
  const k = key === 'bigger' ? 1.4 : 1, t = {}; for (const x in army) t[x] = Math.round(army[x] * k);
  if (key === 'warlord') return () => { const D = makeSide('camp', t, null); D.atk *= 1.08; D.abil = warlordAbilities('The rival warlord', 6); return D; };
  return () => makeSide('camp', t, null);
}
function simulate(id, tal, opt, partner) {
  const gar = Object.fromEntries(Object.entries(G.troops || {}).filter(([, v]) => v > 0));
  const army = opt.army === 'garrison' && sum(gar) > 0 ? gar : simArmy(id, opt.size), mkD = simFoe(opt.foe, army), n = opt.n;
  const run = t => withTal(id, t, () => {
    const o = { w: 0, surv: 0, rounds: 0, rout: 0, routed: 0, ab: {}, dl: 0 };
    for (let i = 0; i < n; i++) {
      const A = marchSide('you', army, id, partner || null, opt.foe.startsWith('camp') ? 'camp' : 'field', opt.terrain); A.god = false;
      const r = battle(A, mkD());
      if (r.win) o.w++; o.surv += sum(r.a1) / sum(r.a0); o.rounds += r.rounds; if (r.routed === 'D') o.rout++; if (r.routed === 'A') o.routed++; o.dl += sum(r.d0) - sum(r.d1);
      for (const e of r.log) if (!e.round && e.side === 'A') o.ab[e.name] = (o.ab[e.name] || 0) + 1;
    }
    return o;
  });
  const res = run(tal), none = run({});
  return { n, res, none, army, foe: SIM_FOES[opt.foe], terrain: opt.terrain, partner };
}
function simPane() {
  const o = CS.simOpt, S = CS.sim, mates = G.cmds.filter(c => c.id !== CS.id);
  let out = '';
  if (S) {
    const p = S.res.w / S.n, ci = 1.96 * Math.sqrt(p * (1 - p) / S.n), p0 = S.none.w / S.n, f = v => (v * 100).toFixed(0) + '%';
    out = `<div class="cs-simres"><div class="cs-big">${f(p)}<small>win rate · ±${(ci * 100).toFixed(0)}% (95%, ${S.n} battles)</small></div>
      <div class="cs-rec"><span><b>${f(1 - S.res.surv / S.n)}</b>casualties</span><span><b>${(S.res.rounds / S.n).toFixed(1)}</b>rounds</span><span><b>${f(S.res.rout / S.n)}</b>enemy routed</span><span><b>${f(S.res.routed / S.n)}</b>we routed</span></div>
      <div class="sect">Talent contribution</div><div class="small">Without talents: win <b>${f(p0)}</b>, casualties <b>${f(1 - S.none.surv / S.n)}</b>. This build adds <b style="color:${p - p0 >= 0 ? '#8fd6a4' : '#ff8f7a'}">${p - p0 >= 0 ? '+' : ''}${((p - p0) * 100).toFixed(0)} points</b> of win rate${Math.abs(p - p0) < ci ? ' <span class="dim">(within the noise: try more battles)</span>' : ''}.</div>
      <div class="sect">Moves per battle</div>${Object.entries(S.res.ab).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `<div class="cs-bar"><span>${k}</span><i style="width:${Math.min(100, v / S.n * 40)}%"></i><b>${(v / S.n).toFixed(2)}</b></div>`).join('') || '<div class="dim small">No moves fired.</div>'}
      <div class="dim small" style="margin-top:6px">Army: ${Object.entries(S.army).filter(([, v]) => v).map(([k, v]) => `${fmt(v)} ${TROOPS[k] ? TROOPS[k].name : k}`).join(', ')} · ${S.foe} · ${TERRAIN_NAME[S.terrain]}${S.partner ? ` · with ${cmdDef(S.partner).name.split(' ')[0]} (${doctrineOf(CS.id, S.partner).name})` : ''}</div></div>`;
  }
  return `<div class="cs-insp"><div class="h" style="font-size:17px">⚔ Combat simulator</div><div class="dim small">Runs the real battle engine many times with ${CS.plan ? 'your <b>plan</b>' : 'the live build'}, then again with no talents, so you can see what the build is worth.</div>
    <div class="cs-form"><label>Opponent<select class="cs-sel" data-cs-in="foe">${Object.entries(SIM_FOES).map(([k, v]) => `<option value="${k}" ${o.foe === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Your army<select class="cs-sel" data-cs-in="army"><option value="line" ${o.army !== 'garrison' ? 'selected' : ''}>Built for this commander</option><option value="garrison" ${o.army === 'garrison' ? 'selected' : ''}>Your garrison (${fmt(sum(G.troops || {}))})</option></select></label>
      <label>Army size${o.army === 'garrison' ? ' <span class="dim">(not used)</span>' : ''}<select class="cs-sel" data-cs-in="size">${[1000, 3000, 8000, 20000].map(v => `<option ${o.size === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Terrain<select class="cs-sel" data-cs-in="terrain">${Object.entries(TERRAIN_NAME).map(([k, v]) => `<option value="${k}" ${o.terrain === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Partner<select class="cs-sel" data-cs-in="partner"><option value="">None</option>${mates.map(c => `<option value="${c.id}" ${CS.partner === c.id ? 'selected' : ''}>${cmdDef(c.id).name}</option>`).join('')}</select></label>
      <label>Battles<select class="cs-sel" data-cs-in="n">${[50, 200, 500].map(v => `<option ${o.n === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <button class="btn grn" style="width:100%" data-cs="simrun">Run simulation</button>${out}</div>`;
}

/* ---------------- interaction ---------------- */
function csMutate(fn) { // plan edits go through undo/redo
  if (!CS.plan) return fn();
  const snap = JSON.stringify(CS.plan.tal); const err = fn(); if (!err) { CS.undo.push(snap); if (CS.undo.length > 100) CS.undo.shift(); CS.redo = []; } return err;
}
function csAct(a, id, el) {
  const c = cmdState(CS.id); let err = null, keepView = true;
  switch (a) {
    case 'close': closeStudio(); if (typeof renderPanel === 'function') try { renderPanel(); } catch (e) { } return;
    case 'tree': CS.tree = id; CS.pane = 'node'; renderStudio(); csFocusNext(); return;
    case 'sel': CS.sel = id; CS.pane = 'node'; break;
    case 'learn':
      if (CS.plan) err = csMutate(() => talentAddT(CS.plan.tal, CS.id, CS.tree, id, csPoints()));
      else { err = talentAdd(CS.id, CS.tree, id); if (!err) c.lastTal = CS.tree; }
      if (!err) csFeedback(id);
      if (!err) { const n = treeOf(CS.id, CS.tree).find(x => x.id === id), s = nodeStateT(csTal(), CS.tree, n, CS.id); if (s.r >= n.max) { const nx = treeOf(CS.id, CS.tree).find(x => x.step === n.step + 1); if (nx) CS.sel = nx.id; } }
      break;
    case 'quick': {
      const road = quickRoad(CS.id); if (!road) break; CS.tree = road;
      const add = nid => CS.plan ? talentAddT(CS.plan.tal, CS.id, road, nid, csPoints()) : talentAdd(CS.id, road, nid);
      let got = []; csMutate(() => { got = quickSpend(CS.id, road, csTal(), csPoints(), add); return got.length ? null : 'none'; });
      if (!got.length) { err = 'Nothing left to learn on this road.'; break; }
      if (window.Sound) Sound.play('good'); CS.sel = null; renderStudio(); csFocusNext(); csReveal(treeOf(CS.id, CS.tree).find(n => n.id === CS.sel), true);
      notify(`${got.length} point${got.length > 1 ? 's' : ''} on ${journeyOf(CS.id, road).title}: ${[...new Set(got)].slice(0, 4).join(', ')}${new Set(got).size > 4 ? '…' : ''}`, 'good'); return;
    }
    case 'plan': if (CS.plan) { CS.plan = null; CS.undo = []; CS.redo = []; } else CS.plan = { tal: JSON.parse(JSON.stringify(c.tal)), level: c.level }; break;
    case 'undo': if (CS.undo.length) { CS.redo.push(JSON.stringify(CS.plan.tal)); CS.plan.tal = JSON.parse(CS.undo.pop()); } break;
    case 'redo': if (CS.redo.length) { CS.undo.push(JSON.stringify(CS.plan.tal)); CS.plan.tal = JSON.parse(CS.redo.pop()); } break;
    case 'clear': csMutate(() => { CS.plan.tal = {}; return null; }); break;
    case 'apply': {
      const P = CS.plan.tal, live = c.tal; const superset = Object.keys(live).every(r => Object.keys(live[r]).every(n => ((P[r] || {})[n] || 0) >= live[r][n]));
      const e1 = validateBuild(CS.id, P, talentPoints(c)); if (e1) { err = `This plan needs more points than ${cmdDef(CS.id).name.split(' ')[0]} has (or skips steps): ${e1}`; break; }
      if (!superset) { if (c.respec === todayKey()) { err = 'This plan removes points, which needs the free daily respec, and it is used today.'; break; } c.respec = todayKey(); }
      c.tal = JSON.parse(JSON.stringify(P)); CS.plan = null; CS.undo = []; CS.redo = []; notify('Plan applied.', 'good'); break;
    }
    case 'respec': err = talentRespec(CS.id); if (!err) { CS.plan = null; CS.undo = []; CS.redo = []; CS.mview = 'road'; CS.pane = 'node'; CS.resetFx = true; } break;
    case 'bsave': { const name = prompt('Name this build:', `${JOURNEY[CS.tree].title.replace(/^The /, '')} ${((c.builds || []).length + 1)}`); if (!name) return; c.builds ||= []; c.builds.push({ name: name.slice(0, 40), tal: JSON.parse(JSON.stringify(csTal())), v: TALENT_V, at: Date.now() }); notify(`Saved “${name}”.`, 'good'); break; }
    case 'bdup': { const i = +document.querySelector('[data-cs-in="build"]').value; const b = (c.builds || [])[isNaN(i) ? 0 : i]; if (b) c.builds.push({ ...JSON.parse(JSON.stringify(b)), name: b.name + ' (copy)', at: Date.now() }); break; }
    case 'bdel': { const v = document.querySelector('[data-cs-in="build"]').value; if (v === '') { err = 'Pick a saved build first.'; break; } const b = c.builds[+v]; if (b && confirm(`Delete the build “${b.name}”?`)) c.builds.splice(+v, 1); break; }
    case 'export': { const s = exportBuild(CS.id, csTal()); try { navigator.clipboard.writeText(s); } catch (e) { } prompt('Build string (copied to the clipboard):', s); return; }
    case 'import': {
      const s = prompt('Paste a build string:'); if (!s) return; const r = importBuild(s); if (r.err) { err = r.err; break; }
      if (r.id !== CS.id) { err = `That build is for ${cmdDef(r.id) ? cmdDef(r.id).name : 'another commander'}.`; break; }
      const e2 = validateBuild(CS.id, r.tal, talentTotal(cmdDef(CS.id).rarity) + (c.asc || 0)); if (e2) { err = e2; break; }
      CS.plan ||= { tal: {}, level: c.level }; csMutate(() => { CS.plan.tal = r.tal; return null; }); CS.plan.level = Math.max(CS.plan.level, (() => { const rr = cmdDef(CS.id).rarity, need = csSpent(r.tal) - (c.asc || 0); let L = 1; while (L < RARITY_MAX[rr] && talentPointsAt(rr, L, 0) < need) L++; return L; })()); notify('Imported into your plan. Apply it when you are ready.', 'good'); break;
    }
    case 'mview': CS.mview = id; CS.pane = 'node'; renderStudio(); if (id === 'road') csCenter(treeOf(CS.id, CS.tree).find(n => n.id === CS.sel)); return;
    case 'pane': CS.pane = CS.pane === id ? 'node' : id; if (id === 'compare') CS.compare = null; break;
    case 'simrun': {
      const b = el; b.disabled = true; b.textContent = 'Simulating…';
      setTimeout(() => { CS.sim = simulate(CS.id, csTal(), CS.simOpt, CS.partner); renderStudio(); }, 30); return;
    }
    case 'title': { const r = recOf(CS.id); r.shown = r.shown === id ? null : id; break; }
    case 'zoom': csZoom(+id); return;
    case 'fit': { const v = document.querySelector('#cstudio .cs-view'); CS.zoom = Math.min(1.2, v.clientWidth / CS_W); CS.px = 0; CS.py = (v.clientHeight - CS_H * CS.zoom) / 2; csApplyView(); return; }
    case 'creator': openCreator(); return;
    case 'preset': { const P = presetBuilds(CS.id)[+id]; if (!P) break; const c2 = cmdState(CS.id); CS.plan ||= { tal: {}, level: c2.level }; csMutate(() => { CS.plan.tal = JSON.parse(JSON.stringify(P.tal)); return null; }); CS.plan.level = Math.max(c2.level, Math.min(60, P.level)); CS.pane = 'node'; notify(`“${P.name}” loaded into your plan. Simulate it, compare it, or apply it.`, 'good'); break; }
    case 'balrun': el.disabled = true; el.textContent = 'Simulating every commander…'; setTimeout(() => { CS.bal = balanceReport(40); renderStudio(); }, 30); return;
    case 'sagacopy': try { navigator.clipboard.writeText(sagaText(CS.id).join('\n\n')); notify('Saga copied.', 'good'); } catch (e) { } return;
    case 'slot': CS.pane = 'gear'; CS.gslot = id; break;
    case 'armory': CS.pane = 'gear'; CS.gslot = id || null; CS.gshow = 40; break;
    case 'fullarmory': closeStudio(); openArmory(CS.gslot || 'all'); return;
    case 'gmore': CS.gshow = (CS.gshow || 40) + 40; break;
    case 'uncraft': { const it = itemById(+id), v = it && uncraftValue(it); err = uncraft(+id); if (!err) { notify(`Uncrafted into ${uncraftText(v.mats, v.res)}.`, 'good'); if (window.Sound) Sound.play('build'); } break; }
    case 'uncraftall': { const slot = id || null, list = gearState().items.filter(i => canUncraft(i) && !i.lock && (!slot || i.slot === slot)); if (!list.length) break;
      if (!confirm(`Uncraft ${fmt(list.length)} crafted ${slot ? GSLOT[slot].name.toLowerCase() : 'piece'}${list.length === 1 ? '' : 's'} that nobody is wearing? Each goes back into the materials and gold it cost.`)) break;
      const r = uncraftAll(slot); notify(`${fmt(r.n)} uncrafted: ${uncraftText(r.mats, r.res)}.`, 'good'); if (window.Sound) Sound.play('build'); break; }
    case 'equip': err = equip(CS.id, +id); if (!err && window.Sound) Sound.play('good'); break;
    case 'unequip': err = unequip(CS.id, id); break;
    case 'gauto': { const r = autoEquip(CS.id); if (r.err || typeof r === 'string') err = r; else { notify(r.n ? `${r.n} piece${r.n > 1 ? 's' : ''} changed.` : 'Already wearing the best free gear.', 'good'); if (r.n && window.Sound) Sound.play('good'); } break; }
    case 'gnone': err = unequipAll(CS.id); break;
    case 'gall': { const r = autoEquipAll(); notify(`${r.heroes} commander${r.heroes === 1 ? '' : 's'} equipped${r.away ? ` · ${r.away} away, not changed` : ''}.`, 'good'); break; }
    case 'gallnone': if (confirm('Take the gear off every commander at home?')) notify(`${unequipEveryone()} pieces back in the armory.`); break;
    case 'salvage': { const it = itemById(+id); if (it && (it.rar < 3 || confirm(`Salvage ${it.name}? It cannot be undone.`))) { const v = salvageValue(it); err = salvage(+id); if (!err) notify(`Salvaged for ${Object.entries(v).map(([k, n]) => fmt(Math.round(n)) + ' ' + k).join(', ')}.`, 'good'); } break; }
    case 'reforge': err = reforge(+id); if (!err && window.Sound) Sound.play('build'); break;
    case 'forge': { const r = forge(id, cmdDef(CS.id).spec); if (r.err) err = r.err; else if (!r.salvaged) { notify(`The Forge made ${r.it.name} (${GRAR[r.it.rar].name}).`, 'good'); CS.newItem = r.it.id; } break; }
    case 'trainpane': CS.pane = 'train'; break;
    case 'drillkind': CS.drillOpt = { ...(CS.drillOpt || {}), kind: id, hours: DRILLS[id].hours[0] }; break;
    case 'drillhours': CS.drillOpt.hours = +id; break;
    case 'drillgo': err = startDrill(CS.id, CS.drillOpt.kind, CS.drillOpt.hours, CS.drillOpt.partner); if (!err) { notify(`${cmdDef(CS.id).name.split(' ')[0]} begins ${DRILLS[CS.drillOpt.kind].name}.`, 'good'); CS.pane = 'node'; } break;
    case 'drillstop': if (confirm('Stop the drill early? Rewards are given for the time spent; the cost is not refunded.')) err = cancelDrill(CS.id); break;
  }
  if (err) notify(err, 'bad');
  renderStudio();
  if (a === 'learn' || a === 'sel') csReveal(treeOf(CS.id, CS.tree).find(n => n.id === CS.sel));
  if (CS.resetFx) { CS.resetFx = false; csRewind(); }
}
// after a respec: the view glides back to the first stop while the road dims and relights from the start
function csRewind() {
  const nodes = treeOf(CS.id, CS.tree), first = nodes.slice().sort((a, b) => a.step - b.step)[0]; if (!first) return;
  CS.sel = first.id; renderStudio();
  const w = document.querySelector('#cstudio .cs-world'); if (w && !CS.rm) { w.classList.remove('cs-rewind'); void w.offsetWidth; w.classList.add('cs-rewind'); setTimeout(() => w.classList.remove('cs-rewind'), 1300); }
  csReveal(first, true, CS.rm ? 0 : 1100);
}
// keep the selected stop on screen: pan to it (smoothly) when it is near or past the edge of the view
function csReveal(n, force, ms = 280) {
  const v = document.querySelector('#cstudio .cs-view'); if (!v || !n || CS.mview !== 'road') return;
  const [x, y] = csNodePos(n), sx = CS.px + x * CS.zoom, sy = CS.py + y * CS.zoom, m = 70;
  if (!force && sx > m && sx < v.clientWidth - m && sy > m && sy < v.clientHeight - m) return;
  const tx = v.clientWidth / 2 - x * CS.zoom, ty = v.clientHeight / 2 - y * CS.zoom;
  cancelAnimationFrame(CS._anim);
  if (CS.rm) { CS.px = tx; CS.py = ty; return csApplyView(); }
  const x0 = CS.px, y0 = CS.py, t0 = performance.now();
  const f = now => { const k = Math.min(1, (now - t0) / ms), e = ms > 400 ? (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2) : 1 - Math.pow(1 - k, 3); CS.px = x0 + (tx - x0) * e; CS.py = y0 + (ty - y0) * e; csApplyView(); if (k < 1) CS._anim = requestAnimationFrame(f); };
  CS._anim = requestAnimationFrame(f);
}

/* ---------------- quick spend: the rest of the points along the road you last learned on ---------------- */
function quickRoad(id) {
  const c = cmdState(id), d = cmdDef(id); if (!c || !d || !talentSpent(c)) return null;
  const roads = d.trees.slice(0, RARITY[d.rarity].trees);
  return c.lastTal && roads.includes(c.lastTal) ? c.lastTal : roads.slice().sort((a, b) => treeSpent(c.tal, b) - treeSpent(c.tal, a))[0];
}
// a crossroads option's worth for this commander: gathering and fleet roads by their bonuses, combat roads by a short
// run of the battle engine (a fixed seed, so the same build always makes the same choice)
const QS_N = 16;
function forkScore(id, road, tal, n) {
  const t2 = JSON.parse(JSON.stringify(tal)); (t2[road] ||= {})[n.id] = n.max;
  if (road === 'steward' || road === 'starward') { const k = talentKeysOf(t2, id); return Object.keys(n.fx).reduce((s, key) => s + (+k[key] || 0), 0) + (n.cls === 'keystone' || n.cls === 'evolution' ? .05 : 0); }
  const army = simArmy(id, 3000), mk = simFoe('camp6', army), R0 = Math.random; let seed = 12345;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try { return withTal(id, t2, () => { let s = 0; for (let i = 0; i < QS_N; i++) { const A = marchSide('you', army, id, null, 'camp', 'plains'); A.god = false; const r = battle(A, mk()); s += (r.win ? 1 : 0) + sum(r.a1) / Math.max(1, sum(r.a0)); } return s; }); }
  finally { Math.random = R0; }
}
// learn stop after stop up one road until the points run out; returns the names learned, in order
function quickSpend(id, road, tal, points, add) {
  const T = treeOf(id, road), out = []; let free = points - csSpent(tal);
  for (let guard = 0; free > 0 && guard < 600; guard++) {
    const open = T.filter(n => { const s = nodeStateT(tal, road, n, id); return s.open && !s.closed && s.r < n.max; }); if (!open.length) break;
    const step = Math.min(...open.map(n => n.step)), here = open.filter(n => n.step === step);
    const n = here.length > 1 ? here.map(x => [x, forkScore(id, road, tal, x)]).sort((a, b) => b[1] - a[1])[0][0] : here[0];
    if (add(n.id)) break; free--; out.push(n.name);
  }
  return out;
}
function csZoom(k, cx, cy) {
  const v = document.querySelector('#cstudio .cs-view'); if (!v) return; cx ??= v.clientWidth / 2; cy ??= v.clientHeight / 2;
  const z = Math.max(.35, Math.min(2, CS.zoom * k)), f = z / CS.zoom; CS.px = cx - (cx - CS.px) * f; CS.py = cy - (cy - CS.py) * f; CS.zoom = z; csApplyView();
}
function bindStudio(el) {
  el.__pinchArea = '.cs-view'; el.__pinch = (f, x, y) => { const v = el.querySelector('.cs-view'); if (!v) return; const r = v.getBoundingClientRect(); csZoom(f, x - r.left, y - r.top); };
  el.addEventListener('click', e => { if (e.target.closest('.cs-guide') && !e.target.closest('button,a')) el.classList.toggle('gopen'); const b = e.target.closest('[data-cs]'); if (!b || b.disabled) return;
    if (b.dataset.cs === 'mini') { const r = b.getBoundingClientRect(), v = el.querySelector('.cs-view'), k = 180 / CS_W; const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k; CS.px = v.clientWidth / 2 - x * CS.zoom; CS.py = v.clientHeight / 2 - y * CS.zoom; csApplyView(); return; }
    if (CS._dragged) { CS._dragged = false; if (b.dataset.cs === 'sel') return; }
    csAct(b.dataset.cs, b.dataset.id, b); });
  el.addEventListener('change', e => { const t = e.target, k = t.dataset.csIn; if (!k) return;
    if (k === 'rm') { CS.rm = t.checked; localStorage.setItem('ev.reducedMotion', t.checked ? '1' : '0'); el.classList.toggle('rm', CS.rm); return; }
    if (k === 'build') { if (t.value === '') return; const b = cmdState(CS.id).builds[+t.value]; if (!b) return; if (b.v !== TALENT_V) { notify('That build is from an older talent version.', 'bad'); return; } CS.plan ||= { tal: {}, level: cmdState(CS.id).level }; csMutate(() => { CS.plan.tal = JSON.parse(JSON.stringify(b.tal)); return null; }); notify(`Loaded “${b.name}” into your plan.`); }
    else if (k === 'lvl') CS.plan.level = +t.value;
    else if (k === 'partner') CS.partner = t.value || null;
    else if (k === 'dpartner') CS.drillOpt.partner = t.value || null;
    else if (k === 'cmpa' || k === 'cmpb') CS.compare[k.slice(3)] = t.value;
    else if (k in CS.simOpt) CS.simOpt[k] = isNaN(+t.value) ? t.value : +t.value;
    renderStudio(); });
  el.addEventListener('input', e => { if (e.target.dataset.csIn === 'lvl') { CS.plan.level = +e.target.value; const b = e.target.parentElement.querySelector('b'); if (b) b.textContent = e.target.value; } });
  let drag = null;
  el.addEventListener('pointerdown', e => { const v = e.target.closest('.cs-view'); if (!v || e.target.closest('.cs-mini,.cs-zoom')) return; drag = { x: e.clientX, y: e.clientY, px: CS.px, py: CS.py, moved: false }; });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; if (drag.moved) { CS.px = drag.px + dx; CS.py = drag.py + dy; csApplyView(); } });
  addEventListener('pointerup', () => { if (drag && drag.moved) CS._dragged = true; drag = null; setTimeout(() => CS._dragged = false, 50); });
  addEventListener('pointercancel', () => { drag = null; });
  el.addEventListener('wheel', e => { const v = e.target.closest('.cs-view'); if (!v) return; e.preventDefault(); const r = v.getBoundingClientRect(); csZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  addEventListener('keydown', e => {
    if (!document.getElementById('cstudio') || document.getElementById('ccreator') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const nodes = treeOf(CS.id, CS.tree), n = nodes.find(x => x.id === CS.sel); if (!n) return;
    const at = s => nodes.filter(x => x.step === s);
    if (e.key === 'Escape') { csAct('close'); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const s = at(n.step + (e.key === 'ArrowRight' ? 1 : -1)); if (s.length) { const tk = s.find(x => (csTal()[CS.tree] || {})[x.id]) || s[0]; CS.sel = tk.id; renderStudio(); csCenter(tk); } }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const s = at(n.step), i = s.indexOf(n), j = Math.max(0, Math.min(s.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))); CS.sel = s[j].id; renderStudio(); }
    else if (e.key === 'Enter') csAct('learn', CS.sel);
    else if (e.key === '+' || e.key === '=') csZoom(1.2); else if (e.key === '-') csZoom(1 / 1.2);
    else return;
    e.preventDefault();
  });
}
// any [data-csopen] button anywhere opens the studio
document.addEventListener('click', e => { const b = e.target.closest('[data-csopen]'); if (b) { e.stopPropagation(); openStudio(b.dataset.csopen); } }, true);

/* =====================================================================
   COMMANDER CREATOR — a development tool for adding commanders
   Define a name, culture, look, personality, roads and lore; the Creator previews the portrait,
   abilities, talent journeys and environments, and runs a balance check against the roster.
   Creations are kept in this browser (localStorage) and can be exported as roster rows for commanders.js.
   ===================================================================== */
const CUSTOM_KEY = 'emberveil.customCommanders';
const PERSONA = { steadfast: { name: 'Steadfast', expr: 'determined' }, fierce: { name: 'Fierce', expr: 'fierce' }, wry: { name: 'Wry', expr: 'smirk' }, serene: { name: 'Serene', expr: 'serene' }, warm: { name: 'Warm', expr: 'smile' }, grave: { name: 'Grave', expr: 'neutral' } };
const CR = { d: null, err: null, power: null };
function customList() { try { return JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]'); } catch (e) { return []; } }
function customDef(o) {
  return { id: o.id, name: o.name, title: o.title, faction: o.faction, rarity: o.rarity, spec: o.spec, trees: o.trees, glyph: o.glyph || 'star', color: o.color, light: lightenHex(o.color, .55),
    look: { skin: o.skin, hair: o.hair, hairCol: o.hairCol, face: o.face, age: 34, mark: o.mark }, lore: o.lore, unlock: 'altar', custom: true, persona: o.persona, art: o.art || null,
    bonus: `${{ spear: 'Infantry', archer: 'Archers', rider: 'Cavalry', siege: 'Siege' }[o.spec]} +${Math.round((.10 + .03 * o.rarity) * 100)}% atk/def` };
}
function loadCustom() { for (const o of customList()) if (!COMMANDERS.some(d => d.id === o.id)) COMMANDERS.push(customDef(o)); }
loadCustom();
{ // personality sets the portrait's expression
  const _look = cmdLook;
  cmdLook = function (d) {
    const p = _look(d); if (p._dressed) return p; p._dressed = true;
    if (d.persona && PERSONA[d.persona]) p.expr = PERSONA[d.persona].expr;
    if (d.custom) return p;
    const h = Portrait.hashStr(d.id + '#war'), roll = (h % 1000) / 1000, road = d.trees[0], keepHead = ['crown', 'circlet', 'hijab', 'turban', 'headwrap'].includes(p.head);
    if (d.faction === 'star') return p;   // the Star Frontier keeps its own look
    if ((road === 'skirmish' || (road === 'marksman' && roll > .55)) && !keepHead && roll < .85) { p.head = 'hood'; p.outer = 'cape'; }
    else if (d.spec === 'rider' && !keepHead && d.rarity >= 1 && roll < .6) p.head = 'warhelm';
    if (road === 'warlord' && (d.faction === 'vharr' || d.faction === 'iron') || (d.faction === 'iron' && roll > .7)) { p.outer = 'fur'; p.top = 'armor'; }
    else if (d.spec === 'spear' && d.rarity >= 2) { p.top = 'armor'; p.outer = road === 'vanguard' && d.faction === 'reach' && roll > .5 ? 'tabard' : 'warplate'; }
    else if (d.rarity >= 3 && (road === 'warlord' || road === 'vanguard' || d.spec === 'siege')) { p.top = 'armor'; p.outer = 'warplate'; }
    return p;
  };
}
function openCreator(fromId) {
  const base = fromId ? customList().find(o => o.id === fromId) : null;
  CR.d = base ? { ...base } : { id: '', name: 'Sigrun Emberfell', title: 'The Shieldmaiden of the Pass', faction: 'reach', rarity: 2, spec: 'spear', trees: ['vanguard', 'warlord'], color: '#e07a3a', skin: 2, hair: 'braid', hairCol: '#b0562a', face: 'f', mark: '', persona: 'steadfast', lore: 'She held the high pass for nine days with forty shields and a borrowed horn.', art: null };
  CR.power = null; CR.err = null;
  let el = document.getElementById('ccreator'); if (!el) { el = document.createElement('div'); el.id = 'ccreator'; document.body.appendChild(el); bindCreator(el); }
  renderCreator();
}
const CR_HAIR = ['short', 'long', 'braid', 'curls', 'tail', 'bun'], CR_HAIRCOL = ['#120d0a', '#3a2416', '#6e4224', '#a0652c', '#b0562a', '#c89a5a', '#e0c080', '#8a8a8a', '#e8e8ea'];
const crId = name => { let b = name.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').slice(0, 14) || 'commander'; let id = b, i = 2; while (COMMANDERS.some(d => d.id === id && !(d.custom && d.id === CR.d.id))) id = b + 'abcdefghij'[i++ % 10]; return id; };
function crPreviewDef() { const o = { ...CR.d, id: CR.d.id || '__preview' }; const d = customDef(o); if (!CR.d.id) d.unlock = 'dev'; return d; }
function renderCreator() {
  const el = document.getElementById('ccreator'); if (!el) return; const o = CR.d, d = crPreviewDef();
  // temporarily register the preview so the portrait and ability code can see it
  const idx = COMMANDERS.findIndex(x => x.id === d.id); if (idx >= 0) COMMANDERS[idx] = d; else COMMANDERS.push(d);
  _cmdLook.delete(d.id); for (const k of [..._faceURL.keys()]) if (k.startsWith(d.id + '|')) _faceURL.delete(k);
  const roadsN = RARITY[o.rarity].trees, abil = abilitiesOf(d);
  const opt = (list, v) => list.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('');
  const roadSel = i => `<select class="cs-sel" data-cr="tree${i}">${opt([['', '—'], ...Object.keys(JOURNEY).map(k => [k, `${ROLE[k] ? ROLE[k][0] : ''} ${JOURNEY[k].title}`])], o.trees[i] || '')}</select>`;
  const envs = d.trees.slice(0, roadsN).map(t => (JOURNEY[t].env || []).map(e => `<span class="cr-env" style="background:linear-gradient(${ENV[e].sky[0]},${ENV[e].sky[1]})" title="${e}"></span>`).join('')).join('<br>');
  const P = CR.power;
  el.className = 'ccreator';
  el.innerHTML = `<div class="cr-card glass"><div class="cs-top"><b class="h">✦ Commander Creator</b><span class="dim small">Saved in this browser. Export to share.</span><span class="grow"></span><button class="btn ghost sm" data-crb="close">✕</button></div>
    <div class="cr-grid">
      <div class="cr-form">
        <label>Name<input data-cr="name" value="${o.name.replace(/"/g, '&quot;')}" maxlength="32"></label>
        <label>Title<input data-cr="title" value="${o.title.replace(/"/g, '&quot;')}" maxlength="40"></label>
        <label>Culture<select class="cs-sel" data-cr="faction">${opt(Object.entries(FACTIONS).map(([k, f]) => [k, f.name]), o.faction)}</select></label>
        <label>Rarity<select class="cs-sel" data-cr="rarity">${opt(RARITY.map(r => [r.id, `${r.name} · ${r.skills} abilit${r.skills > 1 ? 'ies' : 'y'}, ${r.trees} road${r.trees > 1 ? 's' : ''}`]), o.rarity)}</select></label>
        <label>Troop line<select class="cs-sel" data-cr="spec">${opt([['spear', 'Infantry'], ['archer', 'Archers'], ['rider', 'Cavalry'], ['siege', 'Siege']], o.spec)}</select></label>
        <label>Roads (military specialisation)<span class="row" style="gap:4px">${[0, 1, 2].map(i => i < roadsN ? roadSel(i) : '').join('')}</span></label>
        <label>Personality<select class="cs-sel" data-cr="persona">${opt(Object.entries(PERSONA).map(([k, p]) => [k, p.name]), o.persona)}</select></label>
        <div class="sect">Appearance</div>
        <label>Skin tone<input type="range" min="0" max="9" value="${o.skin}" data-cr="skin"></label>
        <label>Face<select class="cs-sel" data-cr="face">${opt([['f', 'Feminine'], ['m', 'Masculine']], o.face)}</select></label>
        <label>Hair<select class="cs-sel" data-cr="hair">${opt(CR_HAIR.map(h => [h, h]), o.hair)}</select></label>
        <label>Hair colour<span class="row" style="gap:3px">${CR_HAIRCOL.map(c => `<button class="cr-sw ${o.hairCol === c ? 'on' : ''}" style="background:${c}" data-crb="haircol" data-id="${c}"></button>`).join('')}</span></label>
        <label>Mark<select class="cs-sel" data-cr="mark">${opt([['', 'None'], ['scar', 'Scar'], ['freckles', 'Freckles'], ['beard', 'Beard']], o.mark)}</select></label>
        <label>Banner colour<input type="color" value="${o.color}" data-cr="color"></label>
        <label>Lore<textarea data-cr="lore" rows="3" maxlength="200">${o.lore}</textarea></label>
        <label>Painted portrait (optional)<input type="file" accept="image/*" data-cr="art"> ${o.art ? '<button class="btn ghost sm" data-crb="noart">Remove art</button>' : ''}</label>
        <div class="dim small">Use art you made or have the rights to. It is resized to 512 px and kept in this browser.</div>
      </div>
      <div class="cr-prev">
        <div class="cs-portrait" style="--rc:${RARITY[o.rarity].col}">${face(d.id, 240, { cls: 'big' })}</div>
        <div class="h big" style="color:${RARITY[o.rarity].col}">${o.name}</div><div class="mute">${o.title} · ${FACTIONS[o.faction].name}</div><div class="lore">“${o.lore}”</div>
        <div class="dim small">Name roots for this culture: ${FACTIONS[o.faction].lang}.</div>
        <div class="sect">Abilities (generated from rarity and roads)</div>${abil.map(ab => `<div class="cs-ab"><b>${FX_ICON[ab.fx]} ${ab.name}</b> <span class="dim small">${FX_NAME[ab.fx]} · ${JOURNEY[ab.road].title}</span><div class="small">${abilityText(ab, .6 + .1)}</div><div class="dim small">${ab.fx === 'passive' ? 'Always on' : trigText(ab.trig)}</div></div>`).join('')}
        <div class="sect">Talent journeys and their landscapes</div><div class="small">${d.trees.slice(0, roadsN).map(t => `<b>${JOURNEY[t].title}</b>: ${JOURNEY[t].acts.join(' → ')} → ${JOURNEY[t].summitName}`).join('<br>')}</div><div style="margin-top:4px">${envs}</div>
        <div class="sect">Balance check</div>
        <button class="btn ghost sm" data-crb="balance">Simulate against the roster</button>
        ${P ? `<div class="small" style="margin-top:6px">Power index <b style="color:${P.idx > 1.15 || P.idx < .85 ? '#ff8f7a' : '#8fd6a4'}">${(P.idx * 100).toFixed(0)}</b> (100 = average ${RARITY[o.rarity].name} at level 30 with a full road; ${P.n} battles each). ${P.idx > 1.15 ? 'Stronger than its peers.' : P.idx < .85 ? 'Weaker than its peers.' : 'In line with its peers.'}</div>` : ''}
        ${CR.err ? `<div class="small" style="color:#ff8f7a;margin-top:8px">${CR.err}</div>` : ''}
        <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap"><button class="btn grn" data-crb="save">Save commander</button><button class="btn ghost" data-crb="recruit">Save and recruit (dev)</button><button class="btn ghost" data-crb="row">Export roster row</button></div>
        <div class="sect">Your creations</div><div class="small">${customList().map(c => `<div class="row sp"><span>${c.name}</span><span><button class="btn ghost sm" data-crb="edit" data-id="${c.id}">Edit</button><button class="btn ghost sm" data-crb="del" data-id="${c.id}">Delete</button></span></div>`).join('') || '<span class="dim">None yet.</span>'}</div>
      </div></div></div>`;
}
// greedy build for a road set: walk each road in order, take option a at every crossroads
function greedyBuild(id, points) { const d = cmdDef(id), tal = {}; for (const t of d.trees.slice(0, RARITY[d.rarity].trees)) for (const n of treeOf(id, t)) { if (n.fork && !n.id.endsWith('a')) continue; for (let i = 0; i < n.max && i < 3; i++) if (talentAddT(tal, id, t, n.id, points)) break; } return tal; }
// power index: win rate of a level-30 commander with a greedy build, against a fixed test opponent
function powerOf(id, n = 120) {
  const d = cmdDef(id); let c = cmdState(id), temp = false;
  if (!c) { c = { id, level: 30, xp: 0, busy: false, stars: 3, tal: {}, builds: [], asc: 0 }; G.cmds.push(c); temp = true; }
  const keep = { level: c.level, stars: c.stars, tal: c.tal, rec: c.rec }; c.level = 30; c.stars = 3; c.rec = null; c.tal = greedyBuild(id, 30 + RARITY_EDGE[d.rarity].start);
  try {
    const army = simArmy(id, 3000); let w = 0, s = 0;
    for (let i = 0; i < n; i++) { const A = marchSide('you', army, id, null, 'field', 'plains'); A.god = false; const D = makeSide('camp', Object.fromEntries(Object.entries(army).map(([k, v]) => [k, Math.round(v * 1.2)])), null); const r = battle(A, D); if (r.win) w++; s += (sum(r.a1) / sum(r.a0) - sum(r.d1) / sum(r.d0) + 1) / 2; }
    return (w / n) * .5 + (s / n) * .5;   // smooth: half win rate, half casualty exchange
  } finally { if (temp) G.cmds.splice(G.cmds.indexOf(c), 1); else Object.assign(c, keep); }
}
function bindCreator(el) {
  const upd = (k, v) => { const o = CR.d; if (k === 'rarity') o.rarity = +v; else if (k === 'skin') o.skin = +v; else if (k.startsWith('tree')) { o.trees[+k.slice(4)] = v; o.trees = o.trees.filter(Boolean); if (!o.trees.length) o.trees = ['vanguard']; } else o[k] = v; CR.power = null; };
  el.addEventListener('change', e => { const t = e.target, k = t.dataset.cr; if (!k) return;
    if (k === 'art') { const f = t.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'), s = 512, m = Math.min(img.width, img.height); cv.width = cv.height = s; cv.getContext('2d').drawImage(img, (img.width - m) / 2, 0, m, m, 0, 0, s, s); CR.d.art = cv.toDataURL('image/webp', .86); URL.revokeObjectURL(img.src); renderCreator(); }; img.src = URL.createObjectURL(f); return; }
    upd(k, t.value); if (k !== 'name' && k !== 'title' && k !== 'lore') renderCreator(); });
  el.addEventListener('input', e => { const k = e.target.dataset.cr; if (k === 'name' || k === 'title' || k === 'lore') upd(k, e.target.value); if (k === 'skin') { upd(k, e.target.value); renderCreator(); } });
  el.addEventListener('click', e => { const b = e.target.closest('[data-crb]'); if (!b) return; const a = b.dataset.crb, o = CR.d; CR.err = null;
    const valid = () => { if (!o.name.trim() || !o.title.trim()) return 'A commander needs a name and a title.'; const n = RARITY[o.rarity].trees; o.trees = [...new Set(o.trees)].slice(0, n); while (o.trees.length < n) o.trees.push(Object.keys(JOURNEY).find(k => !o.trees.includes(k))); return null; };
    const save = () => { const err = valid(); if (err) { CR.err = err; return false; } const prevId = o.id; if (!o.id) o.id = crId(o.name);
      const list = customList().filter(c => c.id !== o.id); list.push({ ...o }); try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(list)); } catch (e) { CR.err = 'Browser storage is full: try a smaller portrait.'; return false; }
      const i = COMMANDERS.findIndex(d => d.id === '__preview'); if (i >= 0) COMMANDERS.splice(i, 1);
      const j = COMMANDERS.findIndex(d => d.id === o.id), def = customDef(o); if (j >= 0) COMMANDERS[j] = def; else COMMANDERS.push(def); _cmdLook.delete(o.id); for (const k of [..._faceURL.keys()]) if (k.startsWith(o.id + '|')) _faceURL.delete(k);
      notify(`${o.name} saved${prevId ? '' : ' to your creations'}.`, 'good'); return true; };
    switch (a) {
      case 'close': { const i = COMMANDERS.findIndex(d => d.id === '__preview'); if (i >= 0) COMMANDERS.splice(i, 1); el.remove(); if (document.getElementById('cstudio')) renderStudio(); return; }
      case 'haircol': o.hairCol = b.dataset.id; break;
      case 'noart': o.art = null; break;
      case 'balance': { const err = valid(); if (err) { CR.err = err; break; } b.textContent = 'Simulating…'; b.disabled = true;
        setTimeout(() => { const d = crPreviewDef(); const peers = COMMANDERS.filter(x => x.rarity === o.rarity && !x.custom && x.id !== d.id).slice(0, 6); const n = 80;
          const peer = peers.reduce((s, x) => s + powerOf(x.id, n), 0) / Math.max(1, peers.length), me = powerOf(d.id, n); CR.power = { idx: me / Math.max(.01, peer), n }; renderCreator(); }, 30); return; }
      case 'save': save(); break;
      case 'recruit': if (save() && !cmdState(o.id)) { G.cmds.push({ id: o.id, level: 1, xp: 0, busy: false, stars: 1, tal: {}, builds: [], asc: 0, talV: TALENT_V }); notify(`${o.name} joins your roster (development).`, 'good'); } break;
      case 'row': { if (valid()) { CR.err = valid(); break; } const id = o.id || crId(o.name); const row = [id, o.name, o.title, o.faction, o.rarity, o.spec, o.trees.join(','), 'star', o.color, o.skin, o.hair, o.hairCol, o.face, 34, o.mark, o.lore.replace(/\|/g, '/'), 'altar'].join('|');
        try { navigator.clipboard.writeText(row); } catch (e) { } prompt('Roster row for commanders.js (copied):', row); return; }
      case 'edit': openCreator(b.dataset.id); return;
      case 'del': { const c = customList().find(x => x.id === b.dataset.id); if (!c || !confirm(`Delete ${c.name} from your creations? Recruited copies stay in saves but lose their entry.`)) return; localStorage.setItem(CUSTOM_KEY, JSON.stringify(customList().filter(x => x.id !== c.id))); break; }
    }
    renderCreator(); });
}

/* ---------------- balance harness: every road and rarity through the engine ---------------- */
function balanceReport(n = 60) {
  const rows = [];
  // the steward road is an economy road (gathering, carrying): it is measured by gathering, not here
  for (const d of COMMANDERS.filter(x => !x.custom && cmdState(x.id) && x.trees[0] !== 'steward')) rows.push({ id: d.id, name: d.name, rarity: d.rarity, road: d.trees[0], power: powerOf(d.id, n) });
  const byR = {}; for (const r of rows) (byR[r.rarity] ||= []).push(r.power);
  const avg = a => a.reduce((s, x) => s + x, 0) / a.length;
  for (const r of rows) r.idx = r.power / avg(byR[r.rarity]);
  const roads = {}; for (const r of rows) (roads[r.road] ||= []).push(r.idx);
  return { rows: rows.sort((a, b) => b.idx - a.idx), rarity: Object.fromEntries(Object.entries(byR).map(([k, v]) => [RARITY[k].name, +avg(v).toFixed(3)])), roads: Object.fromEntries(Object.entries(roads).map(([k, v]) => [k, +avg(v).toFixed(3)])), outliers: rows.filter(r => r.idx > 1.2 || r.idx < .8).map(r => r.name) };
}

/* ---------------- Studio: equipment and training panels ---------------- */
const statLine = st => Object.entries(st).map(([k, v]) => `${keyLabel(k)} ${fmtKey(k, v)}`).join(' · ');
function itemCard(it, cmp) {
  const st = itemStats(it), sc = it.set ? GSETS[it.set] : null, col = RARITY[it.rar].col;
  let delta = '';
  if (cmp !== undefined) { const old = cmp ? itemStats(cmp) : {}, keys = [...new Set([...Object.keys(st), ...Object.keys(old)])];
    delta = keys.map(k => { const d = (st[k] || 0) - (old[k] || 0); return Math.abs(d) < 1e-4 ? '' : `<span class="${d > 0 ? 'up' : 'dn'}">${keyLabel(k)} ${d > 0 ? '+' : '−'}${pct(Math.abs(d))}</span>`; }).filter(Boolean).join(' '); }
  return `<div class="gi ${CS.newItem === it.id ? 'new' : ''}" style="--gc:${col}"><div class="row sp"><b style="color:${col}">${GSLOT[it.slot].icon} ${it.name}${it.plus ? ` +${it.plus}` : ''}</b><span class="dim small">${RARITY[it.rar].name}</span></div>
    <div class="small">${statLine(st)}</div>${sc ? `<div class="small gset">Set · ${sc.name}: 2 pieces ${sc.text2}; 4 pieces ${sc.text4}</div>` : ''}
    ${delta && !(it.by && it.by !== CS.id) ? `<div class="small gdelta">vs equipped: ${delta}</div>` : ''}${it.by && it.by !== CS.id ? `<div class="dim small">Worn by ${cmdDef(it.by) ? cmdDef(it.by).name : it.by}</div>` : ''}
    <div class="row" style="gap:4px;margin-top:4px">${it.by === CS.id ? `<button class="btn ghost sm" data-cs="unequip" data-id="${it.slot}">Unequip</button>` : it.by ? '' : `<button class="btn sm" data-cs="equip" data-id="${it.id}">Equip</button>`}
      ${it.plus < 5 ? `<button class="btn ghost sm" data-cs="reforge" data-id="${it.id}" title="${Object.entries(reforgeCost(it)).map(([k, v]) => fmt(v) + ' ' + k).join(', ')}">Reforge +${it.plus + 1}</button>` : ''}
      ${!it.by ? `<button class="btn ghost sm" data-cs="salvage" data-id="${it.id}">Salvage</button>` : ''}${canUncraft(it) ? `<button class="btn ghost sm" data-cs="uncraft" data-id="${it.id}" title="Back into ${uncraftText(uncraftValue(it).mats, uncraftValue(it).res)}">⟲ Uncraft</button>` : ''}</div></div>`;
}
function gearPanel(id) {
  const c = cmdState(id), sets = setCounts(id);
  return `<div class="sect">Equipment <span style="float:right" class="row"><button class="btn ghost sm" data-cs="gauto" title="The best free pieces for ${cmdDef(id).name.split(' ')[0]}; full sets are preferred" ${gearState().items.length ? '' : 'disabled'}>Auto-equip</button><button class="btn ghost sm" data-cs="gnone" ${Object.keys(c.eq || {}).length ? '' : 'disabled'}>Unequip all</button><button class="btn ghost sm" data-cs="armory">Armory (${gearState().items.length})</button></span></div>
    <div class="gslots">${Object.entries(GSLOT).map(([s, S]) => { const it = itemById((c.eq || {})[s]); return `<button class="gslot ${it ? 'has' : ''} ${CS.pane === 'gear' && CS.gslot === s ? 'on' : ''}" data-cs="slot" data-id="${s}" style="--gc:${it ? RARITY[it.rar].col : '#555'}" title="${it ? it.name + ': ' + statLine(itemStats(it)) : 'Empty: ' + S.name}"><span>${S.icon}</span><small>${it ? (it.plus ? '+' + it.plus : RARITY[it.rar].name.slice(0, 3)) : S.name}</small></button>`; }).join('')}</div>
    ${Object.keys(sets).length ? `<div class="small dim">${Object.entries(sets).map(([s, n]) => `${GSETS[s].name} ${n}/4${n >= 2 ? ' ✓' : ''}${n >= 4 ? '✓' : ''}`).join(' · ')}</div>` : ''}`;
}
function trainPanel(id) {
  const c = cmdState(id), d = c.drill;
  if (d) { const host = d.kind === 'with' ? cmdState(d.of) : c, D = DRILLS[host.drill.kind], p = Math.min(1, (G.t - d.start) / (d.end - d.start));
    return `<div class="sect">Training</div><div class="gtrain"><div class="small">${D.icon} <b>${D.name}</b>${d.kind === 'with' ? ` with ${cmdDef(d.of).name.split(' ')[0]}` : host.drill.partner ? ` with ${cmdDef(host.drill.partner).name.split(' ')[0]}` : ''} · ${fmtDur(d.end - G.t)} left</div><div class="gbar"><i style="width:${p * 100}%"></i></div><button class="btn ghost sm" data-cs="drillstop">Stop early</button></div>`; }
  return `<div class="sect">Training</div><div class="row sp small"><span class="dim">${training().length}/${trainSlots()} training grounds in use</span><button class="btn ghost sm" data-cs="trainpane" ${c.busy ? 'disabled' : ''}>${c.busy ? 'In the field' : 'Send to train'}</button></div>`;
}
function armoryPane() {
  const c = cmdState(CS.id), slot = CS.gslot, items = gearState().items.filter(i => !slot || i.slot === slot).sort((a, b) => (b.by === CS.id) - (a.by === CS.id) || b.rar - a.rar || b.plus - a.plus);
  const cost = forgeCost(), shown = items.slice(0, CS.gshow || 40), nUn = items.filter(i => canUncraft(i) && !i.lock).length;
  return `<div class="cs-insp"><div class="h" style="font-size:17px">Armory${slot ? ' · ' + GSLOT[slot].name : ''} <span class="dim small">${fmt(items.length)} piece${items.length === 1 ? '' : 's'}</span></div>
    <div class="subnav" style="margin:6px 0"><button class="${!slot ? 'on' : ''}" data-cs="armory">All</button>${Object.entries(GSLOT).map(([s, S]) => `<button class="${slot === s ? 'on' : ''}" data-cs="armory" data-id="${s}">${S.icon} ${S.name}</button>`).join('')}</div>
    <div class="row" style="gap:4px;margin:4px 0 6px"><button class="btn sm grn" data-cs="gauto">Auto-equip ${cmdDef(CS.id).name.split(' ')[0]}</button><button class="btn ghost sm" data-cs="gall" title="Every commander at home picks from the whole armory, Legendary first">Auto-equip all heroes</button><button class="btn ghost sm" data-cs="gallnone">Unequip all heroes</button><button class="btn ghost sm" data-cs="fullarmory">⛨ Full Armory</button>${nUn ? `<button class="btn ghost sm" data-cs="uncraftall" data-id="${slot || ''}" title="Every crafted ${slot ? GSLOT[slot].name.toLowerCase() : 'piece'} nobody is wearing goes back into its materials and gold">⟲ Uncraft ${fmt(nUn)} crafted</button>` : ''}</div>
    <div class="gforge"><div class="small"><b>The Forge</b> · makes a random ${slot ? GSLOT[slot].name.toLowerCase() : 'piece'}${slot === 'weapon' ? ` for ${LINE_NAME[cmdDef(CS.id).spec]}` : ''}. Better odds at higher City Levels; every 10th piece is blessed. Or craft exactly what you want: <button class="btn ghost xs" data-cb2="open" data-v="${slot || 'armor'}">⚒ Crafting bench</button></div>${costHTML(cost)}
      <div class="row" style="gap:4px;flex-wrap:wrap">${(slot ? [slot] : Object.keys(GSLOT)).map(s => `<button class="btn sm" data-cs="forge" data-id="${s}" ${afford(cost) ? '' : 'disabled'}>Forge ${GSLOT[s].name.toLowerCase()}</button>`).join('')}</div></div>
    ${items.length ? shown.map(it => itemCard(it, it.by === CS.id ? undefined : itemById((c.eq || {})[it.slot]) || null)).join('') + (items.length > shown.length ? `<button class="btn ghost sm" style="width:100%;margin-top:6px" data-cs="gmore">Show ${Math.min(40, items.length - shown.length)} more (${fmt(items.length - shown.length)} left)</button>` : '') : '<div class="dim small" style="margin-top:8px">No equipment yet. Marauder camps drop pieces, and the Forge makes them.</div>'}
    <div class="sect">Sets</div>${Object.values(GSETS).map(S => `<div class="small"><b>${S.name}</b>: 2 · ${S.text2}; 4 · ${S.text4}</div>`).join('')}</div>`;
}
function trainPane() {
  const c = cmdState(CS.id); CS.drillOpt ||= { kind: 'drill', hours: 1, partner: null }; const o = CS.drillOpt, D = DRILLS[o.kind], cost = D.cost(o.hours);
  const mates = G.cmds.filter(x => x.id !== CS.id && !x.busy);
  const reward = o.kind === 'drill' ? `${fmt(drillXP(c, o.hours))} XP` : o.kind === 'spar' ? `${fmt(drillXP(c, o.hours) * .6)} XP each, ${2 * o.hours} battles of comradeship` : `${Math.min(4, o.hours)} battles of veterancy (max 4 a day), ${fmt(drillXP(c, o.hours) * .4)} XP`;
  return `<div class="cs-insp"><div class="h" style="font-size:17px">Training Grounds</div><div class="dim small">Training commanders can't march or defend. ${training().length}/${trainSlots()} grounds in use${G.b.keep < 18 ? ' · more at City Level 8 and 18' : ''}.</div>
    ${Object.entries(DRILLS).map(([k, X]) => `<button class="cs-altb ${o.kind === k ? 'on' : ''}" data-cs="drillkind" data-id="${k}"><b>${X.icon} ${X.name}</b><span class="dim small">${X.desc}</span></button>`).join('')}
    <div class="sect">Length</div><div class="row" style="gap:4px">${D.hours.map(h => `<button class="btn sm ${o.hours === h ? '' : 'ghost'}" data-cs="drillhours" data-id="${h}">${h} drill hour${h > 1 ? 's' : ''} · ${fmtDur(h * GAME_HOUR)}</button>`).join('')}</div>
    ${D.partner ? `<div class="sect">Partner</div><select class="cs-sel" data-cs-in="dpartner"><option value="">Choose…</option>${mates.map(x => `<option value="${x.id}" ${o.partner === x.id ? 'selected' : ''}>${cmdDef(x.id).name} · ${doctrineOf(CS.id, x.id).name}</option>`).join('')}</select>` : ''}
    <div class="sect">Reward</div><div class="small">${reward}</div>${costHTML(cost)}
    <button class="btn grn" style="width:100%;margin-top:8px" data-cs="drillgo" ${afford(cost) && !c.busy && training().length < trainSlots() && (!D.partner || o.partner) ? '' : 'disabled'}>Begin ${D.name}</button></div>`;
}
// keep the training bar moving while the Studio is open
setInterval(() => { const el = document.getElementById('cstudio'); if (!el || !cmdState(CS.id) || !cmdState(CS.id).drill) return; const g = el.querySelector('.gtrain'); if (g && typeof trainPanel === 'function') { const tmp = document.createElement('div'); tmp.innerHTML = trainPanel(CS.id); const n = tmp.querySelector('.gtrain'); if (n) g.replaceWith(n); else renderStudio(); } }, 1000);

/* ---------------- learning feedback ---------------- */
function masteryTitles(id) { const c = cmdState(id), out = []; for (const road in (c && c.tal) || {}) { const n = CMD_TREES[road] && CMD_TREES[road].find(x => x.mastery), r = n ? c.tal[road][n.id] || 0 : 0, t = masteryTitle(r); if (t) out.push({ road: JOURNEY[road].title, title: t, r }); } return out; }
function csFeedback(nodeId) {
  const n = treeOf(CS.id, CS.tree).find(x => x.id === nodeId), s = nodeStateT(csTal(), CS.tree, n, CS.id), big = n.cls === 'keystone' || n.cls === 'evolution' || n.summit;
  CS.just = nodeId; setTimeout(() => { if (CS.just === nodeId) CS.just = null; }, 900);
  if (window.Sound) Sound.play(big ? 'levelup' : 'good');
  let msg = null;
  if (n.cls === 'keystone') msg = ['Keystone awakened', n.name, KEYSTONE_TEXT[n.ks]];
  else if (n.cls === 'evolution') { const base = withTal(CS.id, {}, () => abilitiesFor(CS.id)).find(a => a.road === CS.tree && a.fx !== 'passive'); msg = ['Ability evolved', n.name, base ? `${base.name} becomes ${n.name}.` : 'Ability power +6%.']; }
  else if (n.summit) msg = ['Summit reached', n.name, n.flavor];
  else if (n.mastery && !CS.plan) { const t = masteryTitle(s.r), t0 = masteryTitle(s.r - 1); if (t && t !== t0) { msg = ['Mastery title', `${t} of ${JOURNEY[CS.tree].title}`, `${s.r} ranks beyond the summit.`]; if (typeof annal === 'function') annal(`${cmdDef(CS.id).name} became ${t} of ${JOURNEY[CS.tree].title}.`, '#c8a0ff'); } }
  if (msg && !CS.plan) setTimeout(() => { const el = document.getElementById('cstudio'); if (!el) return; const f = document.createElement('div'); f.className = 'cs-fanfare'; f.innerHTML = `<small>${msg[0]}</small><b>${msg[1]}</b><span>${msg[2]}</span>`; el.appendChild(f); setTimeout(() => f.remove(), 2600); }, 30);
}

/* ---------------- build library: ready-made builds for each road ---------------- */
function presetBuilds(id) {
  const c = cmdState(id), d = cmdDef(id), roads = d.trees.slice(0, RARITY[d.rarity].trees), pts = talentTotal(d.rarity) + (c.asc || 0), out = [];
  const STYLE = ['The Bold', 'The Steady', 'The Cunning'];
  for (const road of roads) for (let ch = 0; ch < 3; ch++) {
    const tal = {}, picks = [];
    const walk = (rd, choice, stop) => { for (let step = 0; step <= summitStepOf(id); step++) { if (step > stop) break; const opts = treeOf(id, rd).filter(n => n.step === step); const n = opts.length > 1 ? opts[Math.min(opts.length - 1, opts.length === 3 ? choice : choice % 2)] : opts[0]; for (let i = 0; i < n.max; i++) if (talentAddT(tal, id, rd, n.id, pts)) break; if (rd === road && opts.length > 1) picks.push(n.name); } };
    walk(road, ch, summitStepOf(id)); for (const r2 of roads) if (r2 !== road) walk(r2, 0, summitStepOf(id));
    const spent = csSpent(tal), ev = CMD_TREES[road].find(n => n.evo && (tal[road] || {})[n.id]), ks = CMD_TREES[road].find(n => n.cls === 'keystone' && (tal[road] || {})[n.id]);
    out.push({ name: `${STYLE[ch]}: ${ev ? ev.name : JOURNEY[road].title} · ${ks ? ks.name : 'no keystone'}`, road, tal, picks, level: (() => { let L = 1; while (L < RARITY_MAX[d.rarity] && talentPointsAt(d.rarity, L, c.asc || 0) < spent) L++; return L; })(), spent });
  }
  return out;
}
function libraryPane() {
  const P = presetBuilds(CS.id), c = cmdState(CS.id);
  return `<div class="cs-insp"><div class="h" style="font-size:17px">Build library</div><div class="dim small">Ready-made builds for ${cmdDef(CS.id).name.split(' ')[0]}'s roads. Each loads as a plan; nothing is spent until you apply it.</div>
    ${P.map((p, i) => `<div class="cs-ab"><div class="row sp"><b>${p.name}</b><span class="dim small">${JOURNEY[p.road].title}</span></div><div class="small">Crossroads: ${p.picks.join(' → ')}</div><div class="dim small">${p.spent} points · fully reachable at level ${Math.min(60, p.level)}${p.level > c.level ? ` (you are ${c.level}: it will load as a plan)` : ''}</div><button class="btn sm" style="margin-top:4px" data-cs="preset" data-id="${i}">Load into plan</button></div>`).join('')}</div>`;
}

/* ---------------- balance report (development) ---------------- */
function balancePane() {
  const B = CS.bal, bar = v => `<i style="display:inline-block;height:6px;border-radius:3px;width:${Math.max(2, Math.min(100, v * 60))}px;background:${v > 1.2 || v < .8 ? '#ff8f7a' : '#8fd6a4'}"></i>`;
  return `<div class="cs-insp"><div class="h" style="font-size:17px">Balance report</div><div class="dim small">Every owned combat commander at level 30, three stars and a full first road, against an army 20% larger. Score = half win rate, half casualty exchange; 1.00 is the rarity's average. Red marks anything outside ±20%.</div>
    <button class="btn grn" style="width:100%;margin:8px 0" data-cs="balrun">${B ? 'Run again' : 'Run the balance report'}</button>
    ${B ? `<div class="sect">Roads</div>${Object.entries(B.roads).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row sp small"><span>${JOURNEY[k].title}</span><span>${bar(v)} ${v.toFixed(2)}</span></div>`).join('')}
      <div class="sect">Rarities (raw score)</div>${Object.entries(B.rarity).map(([k, v]) => `<div class="row sp small"><span>${k}</span><span>${v.toFixed(2)}</span></div>`).join('')}
      <div class="sect">Strongest</div>${B.rows.slice(0, 5).map(r => `<div class="row sp small"><span>${r.name}</span><span>${bar(r.idx)} ${r.idx.toFixed(2)}</span></div>`).join('')}
      <div class="sect">Weakest</div>${B.rows.slice(-5).map(r => `<div class="row sp small"><span>${r.name}</span><span>${bar(r.idx)} ${r.idx.toFixed(2)}</span></div>`).join('')}
      <div class="small" style="margin-top:8px">${B.outliers.length ? `<b style="color:#ff8f7a">Outliers:</b> ${B.outliers.join(', ')}` : '<b style="color:#8fd6a4">No outliers.</b>'} <span class="dim">The steward road is an economy road and is not scored here.</span></div>` : ''}</div>`;
}

/* ---------------- the Saga: a chronicle written from the commander's own record ---------------- */
function epithet(id) {
  const r = recOf(id), d = cmdDef(id); if (!r || r.battles < 5) return null;
  if (r.defWins >= 5) return 'the Unyielding'; if (r.routs >= 10) return 'the Breaker'; if (r.giant >= 1) return 'Giant-Bane';
  if (r.bestStreak >= 8) return 'the Undefeated'; if (r.losses > r.wins) return 'the Stubborn'; if (r.campWins >= 15) return 'the Hunter of Camps';
  return { spear: 'the Steadfast', archer: 'Far-Eye', rider: 'the Swift', siege: 'the Wallbreaker' }[d.spec];
}
function sagaText(id) {
  const d = cmdDef(id), c = cmdState(id), r = recOf(id), first = d.name.split(' ')[0], ep = epithet(id), out = [];
  out.push(`${d.name}${ep ? ', called ' + ep : ''}, ${d.title.toLowerCase().startsWith('the ') ? 'known as the ' + d.title.slice(4) : 'the ' + d.title}, of ${FACTIONS[d.faction].name.replace(/^The /, 'the ')}. ${d.lore}`);
  if (!r.battles) { out.push(`${first}'s saga is not yet written. The bards are waiting.`); return out; }
  out.push(`${first} has fought ${r.battles} battle${r.battles > 1 ? 's' : ''} and won ${r.wins}${r.losses ? `, and lost ${r.losses} and lived to fight again` : ', and has never lost'}. ${r.largest ? `The greatest host ${first} ever broke numbered ${fmt(r.largest)}.` : ''} ${r.bestStreak >= 3 ? `Once ${first} won ${r.bestStreak} battles in a row.` : ''} ${r.routs ? `${r.routs} enemy armies have fled ${first}'s banner.` : ''}`);
  const pair = Object.entries(r.pairs).sort((a, b) => b[1] - a[1])[0];
  if (pair && cmdDef(pair[0])) out.push(`${first}'s truest companion is ${cmdDef(pair[0]).name}: they have stood together ${pair[1]} times, and fight as ${doctrineOf(id, pair[0]).name}.`);
  const sig = Object.entries(r.abil).sort((a, b) => b[1] - a[1])[0]; if (sig) out.push(`Soldiers still talk about ${first}'s ${sig[0]}, seen on the field ${sig[1]} times.`);
  const lines = [];
  for (const road in c.tal || {}) { if (!CMD_TREES[road]) continue; const ks = CMD_TREES[road].find(n => n.cls === 'keystone' && c.tal[road][n.id]); const ev = CMD_TREES[road].find(n => n.evo && c.tal[road][n.id]); if (ks) lines.push(`swore the oath of ${ks.name}`); if (ev) lines.push(`learned ${ev.name}`); if (CMD_TREES[road].some(n => n.summit && c.tal[road][n.id])) lines.push(`climbed to ${JOURNEY[road].summitName}`); }
  if (lines.length) out.push(`On the road of learning ${first} ${lines.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`);
  if (r.titles.length) out.push(`The realm has given ${first} the names ${r.titles.map(t => '“' + TITLES.find(x => x.id === t).name + '”').join(', ')}.`);
  const gear = Object.values(c.eq || {}).map(itemById).filter(Boolean); if (gear.length) out.push(`${first} goes to war with ${gear.map(g => g.name + (g.plus ? ' +' + g.plus : '')).join(', ')}.`);
  const last = r.hist.slice(0, 3).map(h => `${h.won ? 'a victory' : 'a defeat'} ${h.kind === 'defend' ? 'defending ' + CN() + '' : h.kind === 'camp' ? 'against marauders' : 'against a city'}${h.routed === 'them' ? ', with the enemy put to flight' : h.routed === 'us' ? ', ending in a retreat' : ''}`);
  if (last.length) out.push(`Most recently: ${last.join('; then ')}.`);
  out.push(`${VET_RANKS[vetRank(r)]} of the field.`);
  return out;
}
function sagaPane() {
  const t = sagaText(CS.id), ep = epithet(CS.id);
  return `<div class="cs-insp"><div class="saga"><div class="saga-h">The Saga of ${cmdDef(CS.id).name.split(' ')[0]}${ep ? ' ' + ep : ''}</div>${t.map((p, i) => `<p class="${i ? '' : 'first'}">${p}</p>`).join('')}<div class="saga-f">❦</div></div>
    <div class="dim small">Written from ${cmdDef(CS.id).name.split(' ')[0]}'s own record. It grows with every battle, title, oath and piece of equipment.</div><button class="btn ghost sm" data-cs="sagacopy">Copy saga</button></div>`;
}
