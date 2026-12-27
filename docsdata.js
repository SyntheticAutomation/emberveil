/* =====================================================================
   Data for the public player docs (docs/index.html), computed from the
   game's own formulas so the charts cannot drift. docs/data.json is a
   saved copy; a QA test fails if it no longer matches DocsData.build(),
   which is the cue to regenerate it (DocsData.download() in the console).
   Base values only: no realm, nation, research or event bonuses.
   ===================================================================== */
const DocsData = {
  build() {
    // deterministic: camp troops have random jitter, so average 8 rolls under a fixed seed
    const rnd0 = Math.random; let seed = 12345; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    try { return this._build(); } finally { Math.random = rnd0; }
  },
  _build() {
    const Ls = Array.from({ length: MAX_LV }, (_, i) => i);           // upgrade from level L to L+1
    const lv = Array.from({ length: 100 }, (_, i) => i + 1), lvC = lv.slice(0, MAX_CMD_LEVEL);
    const bld = {};
    for (const id of BIDS) {
      const B = BUILDINGS[id], cat = (typeof BCAT !== 'undefined' && BCAT[id]) || {};
      bld[id] = { name: B.name, cls: cat.cls || 'civic', desc: B.desc || '', open: id === 'spaceport' && typeof SPACEPORT_AT !== 'undefined' ? SPACEPORT_AT : typeof DISTRICTS !== 'undefined' && DISTRICTS[id] ? DISTRICTS[id].at : 1,
        cost: Object.fromEntries(RES.map(r => [r, Ls.map(L => Math.round(cityCostRaw(id, L)[r] || 0))])), time: Ls.map(L => Math.round(cityBuildTime(id, L))) };
    }
    return {
      v: 1,
      sigs: typeof SIG_KITS === 'undefined' ? [] : COMMANDERS.filter(d => SIG_KITS[d.id]).map(d => { const D = sigDescribe(d.id, 6, 1); return { id: d.id, name: d.name, faction: (FACTIONS[d.faction] || { name: d.faction }).name, rarity: d.rarity, line: d.spec, sig: D.name, icon: D.icon, tag: D.tag, short: D.short, tiers: D.tiers.map(t => [t.at, t.text]) }; }),
      res: RES.map(r => ({ id: r, name: RES_NAME[r] })),
      ages: AGES.map(a => ({ name: a.name, from: a.from, to: a.to, motto: a.motto, gate: a.gate.map(([id, n]) => [BUILDINGS[id].name, n]), deeds: (typeof AGE_DEEDS !== 'undefined' && AGE_DEEDS[a.id]) || null, opens: a.opens })),
      buildings: bld,
      troops: TT.map(t => { const u = { ...TROOPS[t], ...(typeof NU_BASE !== 'undefined' && NU_BASE[t] ? NU_BASE[t] : {}) }; return { id: t, name: u.name, line: u.line || t.replace(/\d/, ''), tier: u.tier || +t.slice(-1), opens: TIER_UNLOCK[(u.tier || +t.slice(-1)) - 1], atk: u.atk, def: u.def, hp: u.hp, load: u.load, spd: u.spd, cost: u.cost, time: u.time }; }),
      commanders: {
        rarity: RARITY.map((r, i) => ({ name: r.name, max: RARITY_MAX[i], start: RARITY_EDGE[i].start, lead: LEAD_RAR[i], trees: r.trees })),
        starFrac: STAR_FRAC, capFloor: CAP_FLOOR, roadCost: ROAD_COST,
        xp: lvC.map(L => xpNeed(L)),
        talent: RARITY.map((_, r) => lvC.map(L => L <= RARITY_MAX[r] ? talentPointsAt(r, L, 0) : null)),
        lead: RARITY.map((_, r) => lvC.map(L => L <= RARITY_MAX[r] ? Math.round((400 + 150 * L) * LEAD_RAR[r] / 10) * 10 : null)),
      },
      camps: {
        power: lv.map(L => { let p = 0; for (let i = 0; i < 8; i++) p += troopPower(campTroops(L)); return Math.round(p / 8); }),
        loot: lv.map(L => Math.round(campLoot(L))),
        xp: lv.map(L => 70 * L),
        chest: lv.filter(L => L === 1 || L % 10 === 0).map(L => ({ lvl: L, ...Object.fromEntries(Object.entries(chestOdds(L, {})).map(([k, v]) => [k, +v.toFixed(4)])) })),
        bands: Object.entries(BANDS).map(([k, b]) => ({ id: k, name: b.name, icon: b.icon, mix: b.mix, units: b.units, edge: b.edge, weak: b.weak, reward: b.rewardTxt, desc: b.desc, minLvl: b.minLvl || 1 })),
        xpHand: XP_HAND, xpAuto: XP_AUTO, surv: .85,
      },
      speedups: SPD_SIZES,
      nodes: typeof nodeAmount === 'function' ? { lv: [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], amount: Object.fromEntries(RES.map(r => [r, [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(L => nodeAmount(r, L))])), rate: [1, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(L => +nodeRateMul(L).toFixed(2)) } : null,
      crafting: typeof MATS === 'undefined' ? null : { mats: Object.entries(MATS).map(([k, m]) => ({ id: k, name: m.name, icon: m.icon, band: BANDS[m.band] ? BANDS[m.band].name : m.band, q: m.q, set: m.set ? GSETS[m.set].name : null })), max: CRAFT_MAX, master: MASTERWORK, rarities: GRAR.map(r => r.name),
        odds: [1, 3, 5, 10].flatMap(n => [['pelt', 'Common materials'], ['glass', 'Ashen Glass']].map(([k, label]) => ({ n, label, p: craftOdds({ [k]: n }, 1).map(v => +v.toFixed(4)) }))) },
    };
  },
  json() { return JSON.stringify(this.build()); },
  download() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([this.json()], { type: 'application/json' })); a.download = 'data.json'; a.click(); },
};
