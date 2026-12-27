/* =====================================================================
   Ascendant and Mythic roads (talents.js has the data).
   - Ascension (end of Act V, Epic and Legendary): transforms the commander's
     own signature ability, the way an Evolution transforms a road ability.
   - Mythic (end of Act VI, Legendary only): a battle mechanic no other stop
     gives. Read here, round by round, on top of battle() in game.js.
   ===================================================================== */
const ascChoice = tal => { for (const road in tal || {}) { const T = CMD_TREES[road]; if (!T) continue; const n = T.find(x => x.asc && (tal[road] || {})[x.id]); if (n) return n; } return null; };
{ const _af = abilitiesFor; abilitiesFor = function (id, tal) {
    const list = _af(id, tal), c = cmdState(id), t = tal || (c && c.tal) || {}, n = ascChoice(t);
    if (!n) return list;
    return list.map(ab => { if (!ab.sig) return ab; const a = evolveAbility(ab, n); a.name = `${ab.name} · ${n.name}`; a.baseName = ab.name; a.asc = n.name; a.evo = null; return a; });
  }; }

// Mythic mechanics
{ const _fm = fieldMods; fieldMods = function (S, O, siege, attacker, terrain) {
    const r = _fm(S, O, siege, attacker, terrain); if (S.myth_conquest) r[0] += siege && attacker ? .35 : .12; return r;
  }; }
{ const _sr = stateRound; stateRound = function (S, B, r, me, them, start, log, side) {
    const o = _sr(S, B, r, me, them, start, log, side), n = sum(me), frac = n / Math.max(1, start);
    if (S.myth_tide) { if (r >= 10) o.atk += Math.min(.2, (r - 9) * .012); o.atk += Math.min(.45, .03 * r); if (r === 0) log.push({ r, side, by: 'Mythic', name: 'Rising Tide', fx: 'keystone', text: 'no fatigue, and every round they hit harder' }); }
    if (S.myth_echo && r % 3 === 2) { o.atk += .45; log.push({ r, side, by: 'Mythic', name: 'Echo', fx: 'keystone', text: 'the host strikes again (attack +45% this round)' }); }
    if (S.myth_aegis && frac > .75) { o.guard += .3; if (!B.aegisLog) { B.aegisLog = true; log.push({ r, side, by: 'Mythic', name: 'Aegis', fx: 'keystone', text: 'the first blows break on them (damage taken −30% above three quarters strength)' }); } }
    if (S.myth_dread) { o.guard += .08; if (B.other) B.other.morale -= 2.5; if (r === 0) log.push({ r, side, by: 'Mythic', name: 'Dread', fx: 'keystone', text: 'the enemy loses heart every round (and lands 8% softer)' }); }
    if (S.myth_phoenix && !B.phoenix && frac < .3 && B.t0) {
      B.phoenix = true; let k2 = 0; for (const k of TT) { const b = Math.floor(((B.t0[k] || 0) - (me[k] || 0) - (B.awayT && B.awayT[k] || 0)) * .2); if (b > 0) { me[k] += b; k2 += b; } }
      B.morale = Math.max(B.morale, 80); B.waver = false; log.push({ r, side, by: 'Mythic', name: 'Rise from the Ashes', fx: 'keystone', text: `${fmt(k2)} of the fallen rise again; morale returns` });
    }
    return o;
  }; }
