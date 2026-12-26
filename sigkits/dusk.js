/* Duskmere Covenant signatures (see sigcore.js for the vocabulary) */
defSig('anastasia', {
  name: 'Born in the Purple', icon: '♛', tag: 'Coronation', tags: ['opening', 'below-half', 'refire'],
  short: 'Begins as Empress in Waiting. The first time her host falls below half, she is crowned and every opening move on her side fires again.',
  tiers: {
    1: 'Crowned below half strength: every battle-opening move on her side, her partner\'s included, fires again.',
    3: 'The coronation sweeps the court clean: every hex on her host is thrown back at the enemy.',
    5: 'She claims the enemy\'s finest boon as her coronation gift.',
    6: 'Porphyrogenita: if the battle opens with her host outnumbered, she is crowned at once.',
  },
  start(K) { if (K.at(6) && K.foeN > K.n) K.m.early = true; },
  round(K) {
    if (K.m.crowned) return;
    if (!(K.m.early && K.r === 1) && K.frac >= .5) return;
    K.m.crowned = true;
    K.act('Coronation', K2 => {
      K2.form('Empress', `${K2.by} is crowned Empress`);
      const n = K2.refireOpeners(), back = K2.at(3) ? K2.reflectHexes() : 0, gift = K2.at(5) ? K2.steal() : null;
      return { n, back, gift };
    }, x => `every opening move fires again (${x ? x.n : 0})${x && x.back ? `, ${x.back} hex${x.back > 1 ? 'es' : ''} thrown back` : ''}${x && x.gift ? ', the enemy\'s boon is hers' : ''}`);
  },
  sum: K => K.form ? 'Crowned Empress' : 'Never crowned',
});
