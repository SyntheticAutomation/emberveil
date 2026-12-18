/* =====================================================================
   Camps that fit their land.
   - A camp's level (1-100) follows the strength of the realms around it:
     the City Level and army power of nearby cities, the nearest counting most.
   - Clear a camp and another rises elsewhere in the same lands at once.
   - Camps left far below their lands grow bolder over time.
   - A few fledgling camps (Lv 1-5) always stay on the map, in the weakest
     lands, so a brand-new realm always has something it can beat.
   ===================================================================== */
const CAMP_AREA = 550;          // how far a city's strength reaches (map units)
const FLEDGLING = { n: 3, max: 5 };
const CAMP_GROW_EVERY = 90;     // seconds of play between bolder camps

const _asYou = { t: -1, v: 0 };   // your army power, worked out once a tick (hundreds of camps ask for it)
// the realms around a point, weighted by distance: average City Level and army power
function areaStrength(x, y) {
  let w = 0, keep = 0, pow = 0;
  for (const k of G.kingdoms) {
    if (k.kind !== 'city' || k.fallen) continue;
    const mine = k.id === 'you', d = dist(x, y, k.x, k.y), ww = 1 / (1 + (d / CAMP_AREA) ** 2);
    const kl = mine ? G.b.keep : (k.lvl || 1);
    const pw = mine ? (_asYou.t === G.t ? _asYou.v : (_asYou.t = G.t, _asYou.v = Math.min(troopPower(G.troops) + G.marches.filter(m => m.owner === 'you').reduce((a, m) => a + troopPower(m.troops), 0), typeof bestMarchPower === 'function' ? bestMarchPower() * 1.3 : Infinity))) : troopPower(k.troops || {});
    w += ww; keep += ww * kl; pow += ww * pw;
  }
  return w ? { keep: keep / w, power: pow / w } : { keep: 1, power: 0 };
}
// the highest camp level an army of this power beats comfortably (about half its power)
function campLvlForPower(p) { let L = 1; for (let l = 2; l <= CAMP_MAX; l++) { if (troopPower(campTroops(l)) > p * .5) break; L = l; } return L; }
// the level a camp at this point should be: half from City Level, half from power
function areaCampLvl(x, y) { const s = areaStrength(x, y); return clamp(Math.round((s.keep + campLvlForPower(s.power)) / 2), 1, CAMP_MAX); }
// most camps sit near their lands' level; some are easier, a few are a stretch
function rollCampLvl(L) {
  const r = Math.random();
  const l = r < .6 ? L + Math.round(Math.random() * 3 - 2) : r < .85 ? Math.round(L * (.5 + .4 * Math.random())) : L + 2 + Math.floor(Math.random() * 4);
  return clamp(l, 1, CAMP_MAX);
}

// a camp spawned without a set level takes its level from its lands
{ const _sc = spawnCamp; spawnCamp = function (lvl, at) {
    if (lvl) return _sc.call(this, lvl, at);
    const p = at || wildSpot(); if (!p) return null;
    return _sc.call(this, rollCampLvl(areaCampLvl(p.x, p.y)), p);
  };
}

// clear a camp and another rises in the same lands (not on the same spot)
function campReplaced(old) {
  if (!old || old.wonder || old.rift || old.lantern) return null;
  const p = findLand((x, y) => clearOf(x, y, 40, 60) && dist(x, y, old.x, old.y) > 60, { cx: old.x, cy: old.y, rad: 260 }) || findLand((x, y) => clearOf(x, y));
  if (!p) return null;
  const c = old.fledgling ? spawnCamp(1 + Math.floor(Math.random() * FLEDGLING.max), p) : spawnCamp(0, p);
  if (c && old.fledgling) { c.fledgling = true; c.label = 'Fledgling Camp'; }
  return c;
}

// keep a few fledgling camps, in the weakest lands on the map
function keepFledglings() {
  const have = G.camps.filter(c => c.fledgling);
  if (have.length >= FLEDGLING.n) return;
  let best = null, bl = 1e9;
  for (let i = 0; i < 14; i++) { const p = findLand((x, y) => clearOf(x, y)); if (!p) continue; const L = areaCampLvl(p.x, p.y) + (dist(p.x, p.y, player().x, player().y) < 200 ? 50 : 0); if (L < bl) { bl = L; best = p; } }
  if (!best) return;
  const c = spawnCamp(1 + Math.floor(Math.random() * FLEDGLING.max), best);
  if (c) { c.fledgling = true; c.label = 'Fledgling Camp'; }
}

// camps far below their lands grow bolder, one at a time; never one under attack, never a fledgling
function growCamps() {
  const me = player(), fair = fairCampLvl();
  const targeted = new Set(G.marches.filter(m => m.tKind === 'camp' && m.phase === 'out').map(m => m.tId));
  let pick = null, gap = 0;
  for (const c of G.camps) {
    if (c.fledgling || c.wonder || c.rift || c.lantern || targeted.has(c.id)) continue;
    let L = areaCampLvl(c.x, c.y); if (dist(c.x, c.y, me.x, me.y) < 260) L = Math.min(L, fair);   // near home, stay beatable
    const low = Math.round(L * .6); if (c.lvl < low && low - c.lvl > gap) { gap = low - c.lvl; pick = [c, low]; }
  }
  if (!pick) return null;
  const [c, low] = pick, to = Math.min(low, c.lvl + 1 + Math.floor(Math.random() * 3));
  c.lvl = to; c.troops = typeof campTroopsFor === 'function' ? campTroopsFor(c, to) : campTroops(to); return c;
}

function campTick() {
  if (G.t < (G.nextCampScale || 0)) return; G.nextCampScale = G.t + CAMP_GROW_EVERY;
  keepFledglings(); growCamps();
}

// a camp in the level range you asked for (Auto-expeditions): rises near Aurelholt when the map has none free
function campOnDemand(lo, hi) {
  if (G.t < (G.nextDemandCamp || 0) || G.camps.length >= CAMP_N + 30) return null;
  const me = player(), p = findLand((x, y) => clearOf(x, y, 40, 60), { cx: me.x, cy: me.y, rad: 300 }) || findLand((x, y) => clearOf(x, y)); if (!p) return null;
  G.nextDemandCamp = G.t + 10;
  return spawnCamp(clamp(lo + Math.floor(Math.random() * (hi - lo + 1)), 1, CAMP_MAX), p);
}
