'use strict';
/* =====================================================================
   EMBERVEIL — defending Aurelholt
   - Raid protection: part of every resource can never be plundered.
     It comes from the Keep, from that resource's own building, and from
     the Royal Vault.
   - The Royal Vault: protects stores, pays interest on the gold it guards,
     and has an integrity. A winning siege damages it; at zero it is breached,
     and until it is repaired raiders can reach what it sheltered.
   - Newcomer's Peace notices, and the city growing every 10 City Levels.
   ===================================================================== */
const PROT_F = { food: 1, wood: 1, stone: .7, gold: .25 };      // gold is scarcer, so less of it is sheltered
const PROD_BLD = { food: 'farm', wood: 'mill', stone: 'quarry', gold: 'mint' };
const vaultSpec = () => (G.city && G.city.spec && G.city.spec.vault) || null;
function ensureVault() { G.vault ||= { integrity: 100, breached: false, at: 0, interest: 0, earned: 0 }; return G.vault; }

// what a raid can never take, per resource
function protectedRes(r) {
  const V = ensureVault(), f = PROT_F[r], sp = vaultSpec(), vL = G.b.vault || 0;
  const keep = Math.round(4000 * Math.pow(G.b.keep, 1.7) * f);
  const bid = PROD_BLD[r], bL = G.b[bid] || 0;
  let building = bL > 0 ? Math.round((BUILDINGS[bid].rate * Math.pow(bL, 1.25) + 1) * 3600 * 2) : 0;   // two hours of that building's own output
  let vault = vL > 0 ? 6000 * Math.pow(vL, 1.8) * f : 0;
  if (sp === 'strongroom') vault *= 1.5; else if (sp === 'counting') vault *= .75;
  else if (sp === 'granary') vault *= r === 'food' || r === 'wood' ? 2 : r === 'gold' ? .5 : 1;
  if (V.breached) { vault = 0; building = Math.round(building / 2); }
  vault = Math.round(vault);
  const pf = 1 + (typeof RM === 'function' ? RM('protect') : 0);   // raid-protection bonuses (nations) widen every shelter
  return { keep: Math.round(keep * pf), building: Math.round(building * pf), vault: Math.round(vault * pf), total: Math.round((keep + building + vault) * pf), breached: V.breached };
}
// rival cities shelter stores the same way, by their level
const protectedAI = (k, r) => Math.round(4000 * Math.pow(Math.max(1, k.lvl || 1), 1.7) * PROT_F[r] * 2);

// a raid that beats Aurelholt's defenders strikes the Vault; siege engines do real damage
function vaultSiege(m, res) {
  const V = ensureVault(), vL = G.b.vault || 0; if (!vL || V.breached) return null;
  const siege = (res.a1 && res.a1.siege) || 0;
  let dmg = siege > 0 ? clamp(20 + 60 * siege / (siege + 40 * vL), 15, 80) : 8;
  if (vaultSpec() === 'strongroom') dmg /= 2;
  V.integrity = Math.max(0, V.integrity - dmg);
  if (V.integrity <= 0) {
    V.breached = true; V.at = Date.now();
    notify('The Royal Vault has been breached! Its stores are exposed until it is repaired.', 'bad');
    annal(`Raiders broke into the Royal Vault of ${player().name}.`, '#ff6b5a');
  }
  return { dmg: Math.round(dmg), breached: V.breached };
}
const vaultRepairCost = () => { const L = Math.max(1, G.b.vault || 1), miss = (100 - ensureVault().integrity) / 100; return { stone: Math.round(900 * Math.pow(L, 1.6) * miss), gold: Math.round(300 * Math.pow(L, 1.6) * miss) }; };
function vaultRepair() {
  const V = ensureVault(); if (V.integrity >= 100) return 'The Vault is whole.';
  const c = vaultRepairCost(); if (!afford(c)) return 'Not enough Stone and Gold.';
  pay(c); V.integrity = 100; V.breached = false; return null;
}
// interest on the gold the Vault guards, per hour
const vaultInterestRate = () => { const vL = G.b.vault || 0, sp = vaultSpec(); if (!vL || ensureVault().breached || sp === 'strongroom') return 0; return .002 * (1 + vL / 25) * (sp === 'counting' ? 2 : 1); };
const vaultInterestPerHour = () => Math.min(G.res.gold, protectedRes('gold').vault) * vaultInterestRate();
function vaultEffects(L) {
  const s = G.b.vault; G.b.vault = L; const p = RES.map(r => protectedRes(r)), rate = vaultInterestRate(); G.b.vault = s;
  return [{ k: 'Grain sheltered', v: p[0].vault, f: fmt }, { k: 'Gold sheltered', v: p[3].vault, f: fmt }, { k: 'Interest on guarded gold', v: rate * 100, f: v => v.toFixed(2) + '% / hour' }];
}

let _dt = 0;
function defenseTick(dt) {
  _dt += dt; if (_dt < 2) return; const span = _dt; _dt = 0;
  const V = ensureVault();
  // repair: integrity returns at 4 points an hour; a breached vault seals again at 60
  if (V.integrity < 100) { V.integrity = Math.min(100, V.integrity + 4 * span / 3600); if (V.breached && V.integrity >= 60) { V.breached = false; notify('The Royal Vault is sealed again.', 'good'); } }
  const gain = vaultInterestPerHour() * span / 3600; if (gain > 0) { V.interest += gain; if (V.interest >= 1) { const n = Math.floor(V.interest); V.interest -= n; G.res.gold += n; V.earned += n; } }
  // Newcomer's Peace: a day's warning, then the end
  if (peaceActive()) { const left = Math.max(peaceEndsAt() - Date.now(), 0); if (!G.peaceWarned && G.b.keep >= PEACE_KEEP - 1 && left < 864e5) { G.peaceWarned = true; notify("Newcomer's Peace ends soon. Raise your walls, fill the Healing Halls and train while you can.", 'season'); } }
  else if (!G.peaceOver) { G.peaceOver = true; if (G.t > 60) { notify("Newcomer's Peace has ended. Rival kingdoms may now march on Aurelholt.", 'bad'); annal("Newcomer's Peace ends. The Reach now sees Aurelholt as a rival.", '#ff9a3d'); } }
  // the city grows every 10 City Levels
  if (typeof ensureCityGrid === 'function' && ensureCityGrid()) notify(`Aurelholt's walls move outward: the city now spans ${cityGrid()} × ${cityGrid()} tiles, with room for more.`, 'good');
}
{ const _s = step; step = function (dt) { _s(dt); defenseTick(dt); }; }
{ const _ep = ensureProgression; ensureProgression = function () { _ep(); ensureVault(); if (!peaceActive()) G.peaceOver = true; ensureCityGrid(); }; }

// the Vault and protection in the City tab
function vaultCardHTML() {
  const V = ensureVault(), vL = G.b.vault || 0;
  const rows = RES.map(r => { const p = protectedRes(r); return `<div title="Keep ${fmt(p.keep)} · ${BUILDINGS[PROD_BLD[r]].name} ${fmt(p.building)} · Vault ${fmt(p.vault)}">${ic(r)} <b>${fmt(p.total)}</b></div>`; }).join('');
  const c = vaultRepairCost();
  return `<div class="sect">Defences and the Royal Vault</div><div class="card cvault">
    <div class="small">Raiders can never take these amounts:</div><div class="prodgrid">${rows}</div>
    <div class="row sp small mt"><span>${vL ? `⛁ Royal Vault Lv ${vL} · integrity <b style="color:${V.breached ? '#ff7a6a' : V.integrity < 60 ? 'var(--gold2)' : '#8fd6a4'}">${Math.round(V.integrity)}%</b>${V.breached ? ' · <b style="color:#ff7a6a">BREACHED</b>' : ''}` : '⛁ Build the <b>Royal Vault</b> to shelter far more and earn interest on gold.'}</span>
      ${vL && V.integrity < 100 ? `<button class="btn sm" data-vault="repair" title="${costStr(c)}">Repair now</button>` : ''}</div>
    ${vL ? `<div class="dim small">Interest: ${fmt(vaultInterestPerHour())} gold per hour (${fmt(V.earned)} earned so far). A siege that beats your defenders damages the Vault; at 0% it is breached and its stores can be plundered until it seals again at 60% (+4% per hour).</div>` : ''}
    <div class="dim small mt">⚕ Every defender who falls is carried to the Healing Halls while beds last (${fmt(woundedTotal())} / ${fmt(woundCap())}). Beyond that, the fallen die.</div></div>`;
}
{ const _ct = TABS.city; TABS.city = function () { let h = _ct(); const at = h.indexOf('<div class="sect">Builders'); return at > 0 ? h.slice(0, at) + vaultCardHTML() + h.slice(at) : h + vaultCardHTML(); }; }
document.addEventListener('click', e => {
  const v = e.target.closest('[data-vault]'); if (v) { const err = vaultRepair(); notify(err || 'The Royal Vault is repaired.', err ? 'bad' : 'good'); renderPanel(true); return; }
  const p = e.target.closest('[data-peace]'); if (p && confirm("Lift Newcomer's Peace now? Rival kingdoms may attack Aurelholt and raider waves begin. This cannot be undone.")) { G.peaceLifted = true; renderPanel(true); }
});
