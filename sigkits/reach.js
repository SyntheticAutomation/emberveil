/* Ashen Reach signatures (see sigcore.js for the vocabulary) */
defSig('eadric', {
  name: 'Hold the Ford', icon: '⛨', tag: 'Chokepoint', tags: ['outnumbered', 'counter', 'delay'],
  short: 'While the ford holds, a bigger enemy fights as if it were his size. It breaks when he loses {.08} or more in a round; every round it held comes back as a counter-blow.',
  tiers: {
    1: 'The Ford: incoming losses shrink by how far the enemy outnumbers him. Breaks after a round costing {.08}+ of his host.',
    3: 'When the ford breaks, each round it held lands a counter-blow on the next round.',
    5: 'The farmer\'s son does not run: his host cannot rout while the ford holds.',
    6: 'Forty raiders: if the ford holds 4 rounds, it cannot break for the rest of the battle.',
  },
  start(K) { K.m.held = 0; K.m.open = true; K.log('⛨', 'The Ford', 'takes the crossing'); },
  round(K) { if (K.m.open && K.at(5)) K.B.noRout = Math.max(K.B.noRout, 1); },
  hit(K, e) {
    if (!K.m.open) return; const inc = K.side === 'A' ? e.ka : e.kd, ratio = K.foeN / Math.max(1, K.n);
    if (ratio <= 1) return; const f = Math.max(.45, 1 / Math.sqrt(ratio));
    for (const t in inc) inc[t] *= f;
  },
  losses(K) {
    if (!K.m.open) return; K.m.held++;
    if (K.at(6) && K.m.held >= 4) { if (!K.m.forever) { K.m.forever = true; K.log('⛨', 'Forty Raiders', 'the ford will not break today'); } return; }
    if (K.lost >= .07 * Math.max(.6, K.pw)) {
      K.m.open = false; K.B.noRout = 0;
      K.act('The Ford Breaks', K2 => { if (K2.at(3)) K2.later(1, K3 => K3.strike(.12 * K2.m.held), 'Counter-blow', `${K2.m.held} rounds of anger`); return K2.m.held; }, n => `the ford held ${n} round${n === 1 ? '' : 's'}`);
    }
  },
  sum: K => K.m.forever ? 'The ford never broke' : `Held the ford ${K.m.held} rounds`,
});
