'use strict';
/* =====================================================================
   EMBERVEIL — alliances & diplomacy
   ===================================================================== */
const STANCE = {
  war: { name: 'At War', col: '#ff6b5e', icon: '⚔' },
  neutral: { name: 'Neutral', col: '#bdb49e', icon: '◇' },
  pact: { name: 'Pact', col: '#7cc4ff', icon: '⛨' },
  alliance: { name: 'Allied', col: '#72e3a6', icon: '✦' },
};
const TRAITS = {
  warlike: { name: 'Warlike', desc: 'Respects strength, scorns gifts.', gift: .6, power: 1.6, base: -10 },
  mercantile: { name: 'Mercantile', desc: 'Prizes trade above all.', gift: 1.4, power: 1, base: 10, trade: 15 },
  honorable: { name: 'Honorable', desc: 'Keeps its word; despises oathbreakers.', gift: 1, power: 1, base: 0, honor: 2 },
  cunning: { name: 'Cunning', desc: 'Smiles today, schemes tomorrow.', gift: 1.1, power: 1, base: 0, alliance: -10 },
};
const RES_VALUE = { food: 1, wood: 1, stone: 1.5, gold: 4 };
const DIP_NEED = { trade: 15, pact: 30, alliance: 60, peace: -25, tribute: 15 };

const ais = () => G.kingdoms.filter(k => k.id !== 'you');
const allies = () => G.kingdoms.filter(k => k.stance === 'alliance');
const kingdomPower = k => troopPower(k.troops) + k.lvl * k.lvl * 40;
function addRel(k, v) { k.rel = clamp(k.rel + v, -100, 100); }
function aiRelOf(a, b) { return (kingdomById(a).aiRel || {})[b] || 0; }
function aiStance(a, b) { const r = aiRelOf(a, b); return r <= -50 ? 'war' : r >= 55 ? 'alliance' : 'neutral'; }
function setAiRel(a, b, v) { v = clamp(v, -100, 100); kingdomById(a).aiRel[b] = v; kingdomById(b).aiRel[a] = v; }
function powerTerm(k) { const r = Math.max(.05, realmPower() / Math.max(1, kingdomPower(k))); return clamp(12 * Math.log2(r), -25, 25) * TRAITS[k.trait].power; }
function dipScore(k, kind) {
  if (kind === 'tribute') return Math.round(powerTerm(k));
  const T = TRAITS[k.trait];
  let s = k.rel + powerTerm(k) + G.honor * .25 * (T.honor || 1);
  if (kind === 'trade') s += T.trade || 0;
  if (kind === 'alliance') s += T.alliance || 0;
  return Math.round(s);
}
const tributeNeed = k => k.trait === 'warlike' ? 20 : DIP_NEED.tribute;
const reparations = k => Math.round((600 + kingdomPower(k) * .15) / 50) * 50;
function honorTitle(h) { return h <= -40 ? 'Oathbreaker' : h < -10 ? 'Dubious' : h < 20 ? 'Untested' : h < 55 ? 'Respected' : 'Renowned'; }
function annal(msg, col = '#d9cfb8') { G.annals.unshift({ t: G.t, at: Date.now(), msg, col }); if (G.annals.length > 30) G.annals.pop(); }
function giftGain(k, res, amt) { return Math.min(25, amt * RES_VALUE[res] / 120 * TRAITS[k.trait].gift / (1 + k.gifts * .35)); }
const tradePartners = () => G.kingdoms.filter(k => k.trade).length;

function ensureDiplomacy() {
  G.honor ??= 0; G.annals ??= []; G.envoys ??= []; G.alliance ??= null;
  G.nextEnvoy ??= G.t + 75; G.nextPolitics ??= G.t + 40;
  for (const d of AI_DEFS) if (!kingdomById(d.id)) addKingdom(d);
  const list = ais();
  for (const k of list) {
    const d = AI_DEFS.find(x => x.id === k.id) || {};
    k.trait ??= d.trait || 'cunning'; k.short ??= d.short; k.stance ??= 'neutral'; k.rel ??= TRAITS[k.trait].base;
    k.trade ??= false; k.aiRel ??= {}; k.gifts ??= 0; k.armsCd ??= 0;
  }
  for (const a of list) for (const b of list) if (a !== b && a.aiRel[b.id] == null) setAiRel(a.id, b.id, Math.round(Math.random() * 60 - 30));
}
// a treaty means something: armies marching on Aurelholt turn back, and a truce holds for two days
const TRUCE = DAY * 2;
function setStance(k, s) {
  const was = k.stance; k.stance = s;
  if (s === 'war') { k.trade = false; delete G.intents[k.id]; return; }
  if (was === 'war' || s === 'pact' || s === 'alliance') {
    k.truce = Math.max(k.truce || 0, G.t + TRUCE);
    if (was === 'war' && typeof atWar === 'function' && G.world && atWar(k.id, 'you')) makePeace(k.id, 'you', '');   // the world chronicle ends the war too
    if (G.intents[k.id] && G.intents[k.id].tId === 'you') delete G.intents[k.id];
    for (const m of G.marches) if (m.owner === k.id && m.tId === 'you' && m.phase === 'out') m.phase = 'back';
  }
}
const inTruce = k => !!(k && k.truce && G.t < k.truce);
function joinAlliance(k) {
  setStance(k, 'alliance'); addRel(k, 10);
  if (!G.alliance) G.alliance = { name: 'The Ember Accord', founded: G.t };
  reveal(k.x, k.y, 150);
  annal(`${k.name} joins ${G.alliance.name}.`, '#72e3a6');
  notify(`${k.name} has joined ${G.alliance.name}!`, 'good');
}
function oathbreak(k) {
  G.honor = clamp(G.honor - 25, -100, 100);
  for (const o of ais()) if (o !== k) addRel(o, -(o.trait === 'honorable' ? 16 : 8));
  notify('Word of your broken oath spreads across the Reach.', 'bad');
}

/* ---------- player actions: return an error string, or null on success ---------- */
const DIP = {
  gift(id, res, amt) {
    const k = kingdomById(id); amt = Math.floor(amt);
    if (amt <= 0) return 'Choose an amount.';
    if (G.res[res] < amt) return `Not enough ${RES_NAME[res]}.`;
    const g = giftGain(k, res, amt);
    G.res[res] -= amt; k.res[res] += amt; addRel(k, g); k.gifts += 1;
    notify(`${k.name} accepts your gift (+${Math.round(g)} relations)`, 'good'); return null;
  },
  trade(id) {
    const k = kingdomById(id);
    if (k.trade) return 'Trade routes already open.'; if (k.stance === 'war') return 'Not while at war.';
    if (dipScore(k, 'trade') < DIP_NEED.trade) return `${k.short} declines. They need more trust.`;
    k.trade = true; addRel(k, 5); annal(`Aurelholt and ${k.name} open trade routes.`, '#ffd166'); notify(`Trade routes opened with ${k.name}`, 'good'); return null;
  },
  pact(id) {
    const k = kingdomById(id);
    if (k.stance !== 'neutral') return 'A pact requires neutral relations.';
    if (dipScore(k, 'pact') < DIP_NEED.pact) return `${k.short} declines the pact.`;
    setStance(k, 'pact'); addRel(k, 8); annal(`Aurelholt and ${k.name} swear a Non-Aggression Pact.`, '#7cc4ff'); notify(`Pact sworn with ${k.name}`, 'good'); return null;
  },
  alliance(id) {
    const k = kingdomById(id);
    if (k.stance !== 'pact') return 'Swear a pact before proposing alliance.';
    if (dipScore(k, 'alliance') < DIP_NEED.alliance) return `${k.short} is not ready to ally.`;
    joinAlliance(k); return null;
  },
  war(id) {
    const k = kingdomById(id); if (k.stance === 'war') return 'Already at war.';
    const was = k.stance; setStance(k, 'war'); addRel(k, -40); k.provoked = true; // ends Newcomer's Peace with this kingdom
    if (was === 'pact' || was === 'alliance') oathbreak(k);
    for (const a of allies()) if (aiStance(a.id, k.id) === 'alliance') addRel(a, -15);
    annal(`Aurelholt declares war on ${k.name}.`, '#ff6b5e'); notify(`War declared on ${k.name}`, 'bad'); return null;
  },
  peace(id) {
    const k = kingdomById(id); if (k.stance !== 'war') return 'You are not at war.';
    if (dipScore(k, 'peace') < DIP_NEED.peace) {
      const c = reparations(k); if (G.res.gold < c) return `${k.short} demands ${fmt(c)} Gold in reparations.`;
      G.res.gold -= c; k.res.gold += c;
    }
    setStance(k, 'neutral'); k.rel = Math.max(k.rel, -10);
    annal(`Aurelholt and ${k.name} make peace.`, '#bdb49e'); notify(`Peace with ${k.name}`, 'good'); return null;
  },
  tribute(id) {
    const k = kingdomById(id);
    if (k.stance === 'pact' || k.stance === 'alliance') return 'You cannot extort a sworn friend.';
    if (dipScore(k, 'tribute') < tributeNeed(k)) {
      addRel(k, -15);
      if (k.trait === 'warlike' && k.stance !== 'war') { setStance(k, 'war'); annal(`${k.name} answers your demand with war.`, '#ff6b5e'); return `${k.short} laughs, and declares war!`; }
      return `${k.short} refuses your demand.`;
    }
    const got = {}; for (const r of RES) { got[r] = Math.floor(k.res[r] * .1); k.res[r] -= got[r]; G.res[r] += got[r]; }
    addRel(k, -20); G.honor = clamp(G.honor - 3, -100, 100);
    notify(`${k.short} pays tribute: ${RES.map(r => fmt(got[r]) + ' ' + RES_NAME[r]).join(', ')}`, 'good'); return null;
  },
  breakPact(id) { const k = kingdomById(id); if (k.stance !== 'pact') return 'No pact to break.'; setStance(k, 'neutral'); addRel(k, -15); G.honor = clamp(G.honor - 8, -100, 100); annal(`Aurelholt dissolves its pact with ${k.name}.`); return null; },
  leave(id) { const k = kingdomById(id); if (k.stance !== 'alliance') return 'Not allied.'; setStance(k, 'pact'); addRel(k, -15); G.honor = clamp(G.honor - 5, -100, 100); annal(`${k.name} leaves ${G.alliance ? G.alliance.name : 'the alliance'}.`); return null; },
};

/* ---------- alliance perks ---------- */
function requestHelp(qk) {
  const q = G.q[qk]; if (!q) return 'Nothing to help with.';
  const al = allies(); if (!al.length) return 'You have no allies yet.';
  if (q.helped) return 'Allies already helped with this.';
  let cut = 0; for (const a of al) { const c = Math.max(3, (q.end - G.t) * .06); q.end -= c; cut += c; }
  q.helped = true; notify(`${al.length} ${al.length > 1 ? 'allies' : 'ally'} lent a hand: −${fmtT(cut)}`, 'good'); return null;
}
function summonAllies(target) {
  const sent = [];
  for (const a of allies()) {
    if (G.t < a.armsCd) continue;
    if (target.kind === 'city' && (target.id === a.id || aiStance(a.id, target.id) === 'alliance')) continue;
    const tr = {}; for (const t of TT) { tr[t] = Math.floor(a.troops[t] * .3); a.troops[t] -= tr[t]; }
    if (sum(tr) <= 0) continue;
    createMarch(a.id, 'ai', tr, a, target, 'attack'); a.armsCd = G.t + 150; addRel(a, -4); sent.push(a.short);
  }
  return sent;
}

/* ---------- envoys (AI-initiated diplomacy) ---------- */
function spawnEnvoy(onlyFrom) {
  const opts = [];
  for (const k of ais()) {
    if (onlyFrom && k.id !== onlyFrom) continue;
    if (G.envoys.some(e => e.from === k.id)) continue;
    const pt = powerTerm(k);
    if (k.stance === 'neutral' && dipScore(k, 'pact') >= DIP_NEED.pact) opts.push([k, 'offerPact']);
    if (k.stance === 'pact' && dipScore(k, 'alliance') >= DIP_NEED.alliance) opts.push([k, 'offerAlliance']);
    if (!k.trade && k.stance !== 'war' && dipScore(k, 'trade') >= DIP_NEED.trade + 5) opts.push([k, 'offerTrade']);
    if (k.trait === 'warlike' && k.stance === 'neutral' && !inTruce(k) && pt <= -8) opts.push([k, 'demand']);   // a realm already at war with you takes, it does not ask
    if ((k.trait === 'mercantile' || k.trade) && k.stance !== 'war') opts.push([k, 'deal']);
    if (k.stance === 'war' && (k.rel > -55 || pt > 6)) opts.push([k, 'peace']);
    if (k.stance === 'alliance') {
      opts.push([k, 'aid']);
      const en = ais().find(o => o !== k && aiStance(k.id, o.id) === 'war' && o.stance !== 'alliance' && o.stance !== 'war');
      if (en) opts.push([k, 'arms', en]);
    }
  }
  if (!opts.length) return null;
  const [k, type, en] = pick(opts);
  const e = { id: G.nextId++, from: k.id, type, at: G.t + 90 };
  const richest = () => RES.slice().sort((a, b) => G.res[b] * RES_VALUE[b] - G.res[a] * RES_VALUE[a])[0];
  if (type === 'demand') { e.res = richest(); e.amt = Math.max(200, Math.round(G.res[e.res] * .25 / 50) * 50); }
  if (type === 'deal') { const r = RES.slice().sort(() => Math.random() - .5); e.giveRes = r[0]; e.getRes = r[1]; e.give = Math.round((600 + Math.random() * 1400) / RES_VALUE[e.giveRes] / 50) * 50; e.get = Math.round(e.give * RES_VALUE[e.giveRes] / RES_VALUE[e.getRes] * 1.3 / 50) * 50; }
  if (type === 'peace') e.amt = Math.round((300 + kingdomPower(k) * .05) / 50) * 50;
  if (type === 'aid') { e.res = pick(['food', 'wood', 'stone']); e.amt = Math.round((800 + G.t * .8) / 100) * 100; }
  if (type === 'arms') e.enemy = en.id;
  G.envoys.push(e);
  if (!(G.world && G.world.deleg && G.world.deleg.envoys)) notify(`An envoy from ${k.name} awaits you in Realms`, 'info');   // the steward handles it otherwise
  return e;
}
function envoyText(e) {
  const k = kingdomById(e.from);
  switch (e.type) {
    case 'offerPact': return `${k.warlord} proposes a Non-Aggression Pact. Neither realm will raise arms against the other.`;
    case 'offerAlliance': return `${k.warlord} offers to swear into your coalition — shared sight, reinforcements and aid.`;
    case 'offerTrade': return `${k.name} proposes open trade routes (+6% production).`;
    case 'demand': return `${k.warlord} demands ${fmt(e.amt)} ${RES_NAME[e.res]} as tribute. Refusal means war.`;
    case 'deal': return `Merchants of ${k.short} offer ${fmt(e.get)} ${RES_NAME[e.getRes]} for your ${fmt(e.give)} ${RES_NAME[e.giveRes]}.`;
    case 'peace': return `${k.warlord} sues for peace and offers ${fmt(e.amt)} Gold in reparations.`;
    case 'aid': return `Your ally ${k.name} asks for ${fmt(e.amt)} ${RES_NAME[e.res]} to weather hard times.`;
    case 'arms': return `${k.name} calls on the Accord: join their war against ${kingdomById(e.enemy).name}.`;
  }
  return '';
}
function resolveEnvoy(id, accept) {
  const i = G.envoys.findIndex(e => e.id === id); if (i < 0) return;
  const e = G.envoys[i]; G.envoys.splice(i, 1); emit('envoy', { accept });
  const k = kingdomById(e.from); if (!k) return;
  const refuseWar = () => { if (k.stance === 'war' || inTruce(k)) { addRel(k, -10); return; } setStance(k, 'war'); addRel(k, -20); annal(`${k.name} declares war after Aurelholt refused tribute.`, '#ff6b5e'); notify(`${k.name} declares war!`, 'bad'); };
  if (!accept) {
    if (e.type === 'demand') return refuseWar();
    addRel(k, { aid: -10, arms: -12 }[e.type] ?? -3); return;
  }
  switch (e.type) {
    case 'offerPact': setStance(k, 'pact'); addRel(k, 8); annal(`Aurelholt and ${k.name} swear a Non-Aggression Pact.`, '#7cc4ff'); notify(`Pact sworn with ${k.name}`, 'good'); break;
    case 'offerAlliance': joinAlliance(k); break;
    case 'offerTrade': k.trade = true; addRel(k, 6); annal(`Aurelholt and ${k.name} open trade routes.`, '#ffd166'); notify(`Trade routes opened with ${k.name}`, 'good'); break;
    case 'demand':
      if (G.res[e.res] < e.amt) { notify('You cannot pay. They take it as refusal.', 'bad'); return refuseWar(); }
      G.res[e.res] -= e.amt; k.res[e.res] += e.amt; addRel(k, 6); G.honor = clamp(G.honor - 2, -100, 100); notify(`Tribute paid to ${k.short}`); break;
    case 'deal':
      if (G.res[e.giveRes] < e.give) { notify('Not enough to complete the trade.', 'bad'); return; }
      G.res[e.giveRes] -= e.give; G.res[e.getRes] += e.get; addRel(k, 4); notify(`Trade complete: +${fmt(e.get)} ${RES_NAME[e.getRes]}`, 'good'); break;
    case 'peace': setStance(k, 'neutral'); k.rel = Math.max(k.rel, -10); G.res.gold += e.amt; annal(`Aurelholt and ${k.name} make peace.`, '#bdb49e'); notify(`Peace with ${k.name} (+${fmt(e.amt)} Gold)`, 'good'); break;
    case 'aid':
      if (G.res[e.res] < e.amt) { notify('Not enough to send.', 'bad'); return; }
      G.res[e.res] -= e.amt; k.res[e.res] += e.amt; addRel(k, 12); G.honor = clamp(G.honor + 2, -100, 100); notify(`Aid sent to ${k.short}`, 'good'); break;
    case 'arms': {
      const en = kingdomById(e.enemy); if (!en) return;
      if (en.stance === 'pact' || en.stance === 'alliance') oathbreak(en);
      setStance(en, 'war'); addRel(en, -25); addRel(k, 15); G.honor = clamp(G.honor + 3, -100, 100);
      annal(`Aurelholt joins ${k.short}'s war against ${en.name}.`, '#ff6b5e'); notify(`You march with ${k.short} against ${en.short}`, 'good'); break;
    }
  }
}

/* ---------- world politics between AI realms ---------- */
function worldPolitics() {
  const list = ais(); if (list.length < 2) return;
  const a = pick(list), b = pick(list.filter(x => x !== a));
  const before = aiStance(a.id, b.id);
  let d = Math.round(Math.random() * 30 - 14); if (before === 'war') d += 8; // feuds cool off over time
  if (a.stance === 'alliance' && b.stance === 'alliance') d += 12;
  if (a.trait === 'warlike' || b.trait === 'warlike') d -= 6;
  setAiRel(a.id, b.id, aiRelOf(a.id, b.id) + d);
  const after = aiStance(a.id, b.id);
  if (before !== after) {
    const msg = after === 'war' ? `${a.name} declares war on ${b.name}!` : after === 'alliance' ? `${a.name} and ${b.name} forge an alliance.` : before === 'war' ? `${a.name} and ${b.name} lay down arms.` : `The alliance of ${a.short} and ${b.short} dissolves.`;
    annal(msg, STANCE[after].col); if (allies().some(x => x === a || x === b)) notify(msg); // other realms' squabbles go to the Annals only
  }
  // the enemy of my friend
  for (const al of allies()) for (const o of list) if (o !== al && aiStance(al.id, o.id) === 'war') addRel(o, -3);
}

function dipUpdate(dt) {
  for (const k of ais()) {
    k.gifts = Math.max(0, k.gifts - dt / 120);
    const base = TRAITS[k.trait].base + (typeof nationRelBase === 'function' ? nationRelBase() : 0) + { alliance: 30, pact: 15, war: -30, neutral: 0 }[k.stance];
    k.rel += (base - k.rel) * Math.min(1, dt * .0025);
    if (k.stance === 'alliance' && ((G.t / 3) | 0) !== (((G.t - dt) / 3) | 0)) reveal(k.x, k.y, 150);
  }
  if (G.envoys.length) {
    for (const e of G.envoys.slice()) if (G.t >= e.at) { const k = kingdomById(e.from); resolveEnvoy(e.id, false); if (k) notify(`The envoy from ${k.short} departs, unanswered.`); }
  }
  if (G.t >= G.nextEnvoy) { G.nextEnvoy = G.t + 360 + Math.random() * 240; if (G.envoys.length < 2) spawnEnvoy(); }
  if (G.t >= G.nextPolitics) { G.nextPolitics = G.t + 240 + Math.random() * 180; worldPolitics(); }
}
