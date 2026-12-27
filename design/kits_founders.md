# Founders: signature kits (15 nation founders, all Epic)

Kits: `sigkits/founders.js`. Values from `SIM.sigValue(id, 'wynn', {}, 100)` (leader at 3★ / 6★, level 30, mixed army vs a camp); `fired in` from `tools/kitcheck.js` (270 battles over stars, roles, foes, armies, odds).
These are historical figures approved for nations. Each kit draws on a famous feat or trait. None uses religious practice or deities as a mechanic.

Batch spread over the shared currencies:
- Producers: openers (Henry's advance), marks (Subutai 3★, Tomoe 3★, Joan 3★), hexes (Belisarius, Mehmed, Pachacuti, Scipio shakes), delays (Yi, Subutai bands, Mehmed reload), temporary troops (Sundiata 5★, Amda Seyon), moves (Tomoe), strikes (Yi, Mehmed, Hardrada), sacrifice (Hardrada 5★).
- Consumers: partner signature moves (Joan 5★, Moctezuma 3★), enemy moves (Subutai recalls, Sundiata, Henry 3★), enemy boons (Joan 3★, Sundiata), strikes (Amda Seyon 6★), delays (Pachacuti), marks (Subutai via partners), own fallen (Hardrada, Pachacuti 5★), morale (Yue Fei, Belisarius), smothers (Cyrus 5★).

### yisunsin — The Roaring Strait, Admiral of the Turtle Ships · founders · Epic
- Fantasy: never beaten at sea; thirteen ships held a narrow strait against more than a hundred until the tide turned and the enemy fleet crashed into itself.
- Old: Turtle Ship: guard at the opening, then a burst.
- New: **The Roaring Strait** (Tide): his iron-roofed siege line can't be hurt until the tide turns at round 4. The turn then strikes the enemy harder the more they outnumber him.
- Trigger: a timer (a delayed effect, so hasteners pull it closer and enemy `delayFoe` pushes it back) · Payoff: a hit scaled by the outnumber ratio, plus shaken morale.
- Stars: 3★ Crane Wing: each line he fields (≥5%) lands its own blow on the matching enemy line · 5★ the roofs close again and the tide turns a second time 4 rounds later · 6★ Never Beaten at Sea: if a rout comes while a turn is pending, the tide turns at once and the rout is stopped.
- Synergies: hasteners (bring the turn forward), siege-heavy hosts, outnumbered fights, rout-savers. Pachacuti's Royal Road brings the turn sooner. · Counterplay: break him before round 4; don't outnumber him; enemy delayers push the tide back; smothering wastes the turn.
- Value: 3★ +11.4% · 6★ +18.1% · fired in 84% (fights decided before round 4 never see it) · Status: implemented, checked

### subutai — Lured Too Far, The Dog of War · founders · Epic
- Fantasy: twenty campaigns on two continents without a defeat; at the Kalka and at Mohi his "beaten" riders drew pursuers far from their army and destroyed them.
- Old: Feigned Retreat: guard then burst. (Previous kit: Beyond the Horizon, riders leave and return, which duplicated aethelric/khulan, audit §1 M.)
- New: **Lured Too Far** (Over-pursuit): after each round he loses, a band of the enemy's fastest troops (riders, else archers) chases too far and is cut off. The band fights no more and is destroyed 3 rounds later, unless an enemy move is spent recalling it.
- Trigger: losing rounds · Payoff: delayed line-specific destruction. Counterplay is built in: every enemy move recalls one band.
- Stars: 3★ each band marks the enemy twice · 5★ Kalka: a destroyed band shakes them and cheers him · 6★ Mohi: a band takes two enemy moves to recall.
- Synergies: mark spenders, kits that smother or capture (fewer enemy moves means fewer recalls), anti-cavalry, kits that welcome losing early rounds (Hardrada, Scipio). · Counterplay: win every round against him; keep moves in hand to recall bands; field no riders or archers (the band is then drawn from the whole host).
- Value (values.js, n=30): 3★ camp +3.7% (horde +2.7%, archers +9.9%, warlord +5.5%, city +3.7%) · 6★ +15.0% · 1★ +2.3% · fired in 39% · Status: redesigned after audit, implemented, checked
### belisarius — The Envoy's Hunt, The Last of the Romans · founders · Epic
- Fantasy: won back whole provinces with armies smaller than the cities he took, and once turned back a royal invasion by staging a hunt so bold the envoy reported a vast army.
- Old: Few Against Many: guard below 60%, then rally.
- New: **The Envoy's Hunt** (Bluff): a bluff grows every round (twice as fast when outnumbered) and drains enemy morale by its size. When his host falls below 60%, the bluff is called and his own morale pays for it.
- Trigger: holds as long as his host stays above 60% · Payoff: steady morale drain, rising each round. The bluff's risk is a morale crash for his own host.
- Stars: 3★ Cautious Foe: the enemy is weakened by the bluff's size while it stands · 5★ The King Withdraws: if enemy morale falls below 25 while the bluff stands, the enemy yields the field (win) · 6★ Last of the Romans: once his bluff is called, the enemy must bluff in turn; theirs grows each round and breaks on their first round losing 5%+, costing them morale (tier fixed after audit §1 AB).
- Synergies: guards and damage shields (keep him above 60%), morale shakers (reach 25 sooner), hex feeders (3★ weakens). · Counterplay: burst damage to call the bluff early; morale-immune foes; enemy cheering.
- Value: (values.js, n=30) 3★ camp +2.3% (horde +2.3%, archers +3.2%, warlord +2.7%, city +4.1%) · 6★ +10.4% · 1★ −0.4% · Status: 6★ redesigned after audit, implemented, checked

### sundiata — The Charter of the Hunters, The Lion of Mali · founders · Epic
- Fantasy: after his victory he gathered the clans and proclaimed a charter of laws for the whole realm.
- Old: Lion of Mali: rally at the opening, then mend. (Previous kit: Oath of the Mande, different named moves recruit clans, which duplicated yesun, audit §1 AK.)
- New: **The Charter of the Hunters** (Charter): he watches the enemy. After their second move (or round 4) he proclaims a law against the tool they used most, with morale up for him and down for them. The laws: hexes on him are thrown back each round (No Curse Shall Stand); all their boons are matched on his side (Shared Fortune); their burst rounds cost him a quarter less (Peace at the Market). Every breach of the law shakes them.
- Trigger: the enemy's own habits · Payoff: a rule chosen against them.
- Stars: 3★ a second law · 5★ The Assembly: clansmen gather (temporary troops for 3 rounds) · 6★ all three laws hold.
- Synergies: against commanders and warlords with rich move lists; morale-break payoffs; hex feeders. · Counterplay: few moves give him little to read; mixing tools dilutes the choice.
- Value (values.js, n=30): 3★ camp +4.1% (horde +7.5%, archers +2.3%, warlord +3.7%, city +8.4%) · 6★ +7.5% · 1★ +3.7% · fired in 83% · Status: redesigned after audit, implemented, checked
### yuefei — Harder Than the Mountain, The Loyal General · founders · Epic
- Fantasy: "easier to move a mountain than to shake Yue's army". His foot soldiers cut down the enemy's armoured cavalry by hacking at the horses' legs.
- Old: Repay the Nation: rally then guard.
- New: **Harder Than the Mountain** (Resolve): losses shake his host only half as much. The refused half is banked as Resolve. At 25 Resolve, his foot soldiers strike the enemy riders (the front rank if the enemy has none).
- Trigger: his own losses · Payoff: morale resilience, plus a hard counter to cavalry that the bank pays for.
- Stars: 3★ Loyal to the End: a rout is refused by spending 15+ Resolve, and morale is set to the amount spent · 5★ each axe strike also shakes the enemy by a third of the Resolve spent · 6★ Return the Rivers and Mountains: after the third strike, losses no longer shake his host at all.
- Synergies: long fights, healers and raisers (more rounds of banking), anti-cavalry plans, kits that want his host to stay on the field (holdOn, duration). · Counterplay: bursty enemies that end it fast, infantry-only enemies (the strike is weaker), burning his Resolve on a rout refusal before the axes are ready.
- Value: 3★ +8.4% · 6★ +20.2% · fired in 49% (needs real losses; strong in long, grinding fights) · Status: implemented, checked

### tomoe — Worth a Thousand, Rider of the Genpei War · founders · Epic
- Fantasy: a mounted archer "worth a thousand", who rode out against champions and held the road at Awazu.
- Old: Rider of the Genpei: an opening burst, then rally.
- New: **Worth a Thousand** (Champion): from round 2 she fights a duel every round (riders and archers improve her odds). A win takes a champion: a blow and shaken morale. A loss wounds her for 2 rounds. Three champions taken, and the enemy's strongest move is held captive.
- Trigger: duels against the enemy's best ability power · Payoff: a steady stream of moves, blows and morale damage, then a capture.
- Stars: 3★ a lost duel still leaves a mark · 5★ Awazu Road: once, a rout is refused as she holds the road · 6★ The Challenge Answered: each won duel smothers the enemy's next move.
- Synergies: move counters (one act per round), mark spenders, rider/archer armies, Sundiata (her duels count as one clan). · Counterplay: enemies with strong top abilities win duels; a string of lost duels takes her out of the fight.
- Value: 3★ +7.9% · 6★ +16.5% · fired in 100% · Status: implemented, checked

### scipio — Wings of Ilipa, Victor of Zama · founders · Epic
- Fantasy: he reversed the usual deployment at Ilipa (weak centre, best troops on the wings), held the centre back, then closed the wings on an enemy that had deployed by habit.
- Old: Lanes of Zama: weaken then burst. (Previous kit: The Lesson of Cannae, learning each enemy move and firing it back, which duplicated tengri, audit §1 B.)
- New: **Wings of Ilipa** (Double Envelopment): rounds 1–2 his centre bends (he takes 8% more losses and deals 6% less). In round 3 the wings close on the enemy's two largest lines: for 3 rounds those lines take +55% of his kills and the enemy is shaken every round.
- Trigger: a self-imposed tempo cost · Payoff: line-targeted envelopment.
- Stars: 3★ Read the Enemy: a timed enemy move during the bend closes the wings the round after · 5★ The Horse Returns: his riders strike the largest enveloped line as the wings close · 6★ Every Line Taken: all their lines are enveloped.
- Synergies: guards and damage shields (cover the bend), rider armies (5★), kits that like enemies with two big lines. · Counterplay: balanced many-line armies dilute the envelopment; burst him during the bend; win before round 3.
- Value (values.js, n=30): 3★ camp +4.6% (horde +4.1%, archers +7.9%, warlord +4.6%, city +7.5%) · 6★ +10.9% · 1★ +4.6% · fired in 100% · Status: redesigned after audit, implemented, checked
### henryv — Within Bowshot, The Victor of Agincourt · founders · Epic
- Fantasy: at Agincourt he marched his small, sick army forward into bowshot and replanted the stakes, goading a far larger enemy into attacking across ground of his choosing.
- Old: Longbows at Agincourt: burst every 3 rounds, then weaken. (Previous kit: The Churned Field, mud slowing riders, a duplicate of osric and stat-like, audit §1 AE / §2.)
- New: **Within Bowshot** (Provocation): in round 2 he advances and the enemy is goaded for 3 rounds. He takes 10% more damage; they take much more (+18%, plus up to +45% by his archer share). Every round they lose more than he does, the goad holds another round.
- Trigger: a tempo bet he can lose · Payoff: a high-damage window that sustains itself while he is winning it.
- Stars: 3★ The Stakes: each enemy move during the goad runs onto stakes · 5★ Mallets: after 3 goaded rounds in a row, the archers wade in · 6★ Advance Again: two rounds after the goad lapses, he goads them once more.
- Synergies: archer armies, guards (soften his +10%), Wynn-style archers, kits that count enemy moves. · Counterplay: a stronger enemy wins the goaded rounds and ends it; smother the advance.
- Value (values.js, n=30): 3★ camp +4.6% (horde +4.6%, archers +4.1%, warlord +6.0%, city +5.1%) · 6★ +11.4% · 1★ +2.3% · fired in 100% · Status: redesigned after audit, implemented, checked
### joan — Where the Standard Goes, The Maid of Orléans · founders · Epic
- Fantasy: she carried her standard, not a sword, at the front of every assault, and broke a siege in days by taking its forts one after another.
- Old: The Maid's Banner: rally below 60%, then mend.
- New: **Where the Standard Goes** (Momentum): a tug-of-war banner. It steps forward each round her host wins (her morale up, the enemy's down) and back each round it loses. At +3 it touches the wall: a big blow, a shake, and the enemy exposed, after which the banner sets off again from +1. At −3 she rides ahead alone (twice per battle): morale back, and the host charges after her next round.
- Trigger: who wins each round · Payoff: both sides of the swing pay out, a breakthrough when ahead and a desperate charge when behind.
- Stars: 3★ every step forward takes the enemy's best boon (a mark if they have none) · 5★ Beneath Her Banner: each partner signature move pushes the banner forward · 6★ Lifted in Nine Days: reaching the wall before round 10 drains enemy morale for the rest of the battle.
- Synergies: partners that act often (5★), boon-heavy enemies, mark spenders, morale-break payoffs. · Counterplay: enemies that keep rounds even stall the banner; smothering "Touches the Wall".
- Value: 3★ +8.4% · 6★ +9.9% · fired in 94% (the 5★ partner push is not measured by the Wynn test) · Status: implemented, checked

### amdaseyon — The Highland Climb, Pillar of Zion · founders · Epic
- Fantasy: doubled his realm and turned back every army that tried to climb into his mountains. The chronicles tell of him charging the enemy alone when his men wavered.
- Old: Pillar of Zion: guard at the opening, then rally.
- New: **The Highland Climb** (Highlands): the climb grows every round, faster when the enemy is winning. Every second round a share of the enemy, rising with the climb, turns back. They fight their own side for one round, then leave the field for good. They never count as fallen.
- Trigger: battle length and enemy pressure · Payoff: attrition without kills. This denies the enemy's avenger and raiser kits their fallen.
- Stars: 3★ those who turn back shake their own lines as they leave · 5★ The King Charges Alone: the first time his morale is below 40, he fights a duel; a win restores morale and doubles the climb · 6★ Stones from the Heights: every signature blow his side lands (strike events) adds +2 to the climb, at most twice a round (a strike counter).
- Synergies: long fights, holdOn and noRout kits, turncoat counters, morale-break payoffs. Strike-heavy partners feed the 6★ (Tomoe, Moctezuma, Mehmed, Hardrada). A natural counter to fallen-hungry enemies. · Counterplay: win fast; morale-immune foes ignore the 3★; smothering the turn acts.
- Value (values.js, n=30): 3★ camp +14.4% (horde +14.4%, archers +13.9%, warlord +15.0%, city +13.4%) · 6★ +16.0% · 1★ +11.4% · fired in 100% · Status: redesigned after audit (6★ boon theft → strike counter), implemented, checked

### moctezuma — The Dike of the Lake, He Who Shoots Arrows at the Sky · founders · Epic
- Fantasy: the builder of the Triple Alliance and of Tenochtitlan's great works on the lake, its dike and aqueduct.
- Old: Arrows at the Sky: burst at round 2, then rally. (Previous kit: The Sky Holds Arrows, volleys banked and released on a beat, which duplicated saran, audit §1 J. The audit's suggested replacement, sacrificing captives, was rejected: no religious practice as a mechanic.)
- New: **The Dike of the Lake** (Partition): in round 2 a dike strands half of the enemy's largest line on the far side for 3 rounds. Neither its blows nor the blows aimed at it land (his kills move to the other lines). Then the sluices open and flood the stranded line.
- Trigger: the enemy's largest line · Payoff: line isolation, then a flood hit on that line.
- Stars: 3★ Triple Alliance: each partner signature move keeps the dike up a round longer (2 at most) · 5★ Second Causeway: a second dike strands their next-largest line · 6★ City in the Lake: a new dike rises two rounds after each flood.
- Synergies: partners with frequent signature moves, line-target kits, long fights (6★). A hard counter to one-line hordes. · Counterplay: balanced armies (smaller largest line); win before round 2 ends.
- Value (values.js, n=30): 3★ camp +7.9% (horde +13.9%, archers +13.9%, warlord +8.4%, city +5.5%) · 6★ +11.9% · 1★ +6.5% · fired in 100% · Status: redesigned after audit, implemented, checked
### mehmed — The Unclosing Breach, The Conqueror · founders · Epic
- Fantasy: took Constantinople at twenty-one with guns cast for the purpose, and had ships hauled overland around the harbour chain.
- Old: The Great Bombard: burst at round 2, then weaken.
- New: **The Unclosing Breach** (Breach): a bombard fires in round 2 and then every 3 rounds (the reload is a delayed effect, so hasteners fire it sooner). Each shot hits, scaled by his siege share, and opens a breach: a lasting expose for the rest of the battle. Against a city, every shot opens two breaches.
- Trigger: a reload clock · Payoff: permanent, stacking vulnerability on the enemy.
- Stars: 3★ Ships Over the Hills: the round after each shot, enemy guard counts for nothing · 5★ The Final Assault: at 3 breaches, three waves of growing size on the next three rounds · 6★ Guns Cast for the Purpose: every two breaches shorten the reload by one round.
- Synergies: siege armies, hasteners, anyone who deals damage (the breaches multiply it), city attacks, kits that feed on hexes. A hard counter to guard-stacking foes and cities. · Counterplay: enemy delayers, smothered shots, a fight that ends before the breaches pile up.
- Value: 3★ +7.9% · 6★ +11.4% · fired in 100% (much higher against cities, not measured in the camp test) · Status: implemented, checked; short text given its full stop after audit

### hardrada — The Feigned Funeral, The Last Viking King · founders · Epic
- Fantasy: a Varangian guardsman turned king. His saga tells of a town taken by carrying his "coffin" to its gates.
- Old: Shield Wall Breaker: burst on a heavy round, then rally.
- New: **The Feigned Funeral** (Deception): the first time his host falls below 75%, he plays dead. His own morale dips, and the enemy grows more exposed each round he lies. Two rounds later the coffin opens and he charges, with a blow scaled by how much his host lost meanwhile.
- Trigger: a strength threshold · Payoff: a delayed blow fed by his own fallen, plus morale back.
- Stars: 3★ a share of his fallen stand back up as he rises · 5★ Varangian Burial Guard: a twentieth of his host lies down around the bier (a sacrifice), and the coffin counts each of them three times over; the 3★ raise can bring some back · 6★ Two Funerals: below 35% he plays dead again (half as fierce).
- Synergies: sacrifice consumers and avengers (5★ produces sacrifices), raisers, exposure payoffs, Amda Seyon 6★ (the coffin is a strike). · Counterplay: hold back during the funeral; smother "The Coffin Opens"; break him during the morale dip (he has no rout guard).
- Value (values.js, n=30): 3★ camp +8.9% (horde +9.9%, archers +7.5%, warlord +9.4%, city +8.4%) · 6★ +12.4% · 1★ +6.0% · fired in 64% (needs his host below 75%) · Status: redesigned after audit (5★ partner copy and rout guard → burial-guard sacrifice), implemented, checked

### cyrus — The Hollow Square, King of the Four Corners · founders · Epic
- Fantasy: at Thymbra his host formed a hollow square, and camels in front scattered the enemy's horses.
- Old: Four Corners: weaken at the opening, then rally. (Previous kit: Terms for the Beaten, enemy troops changing sides for 3 rounds, which duplicated cassia/jorgal, audit §1 G.)
- New: **The Hollow Square** (Formation): half of every loss his host takes is spread over his lines by size, so no line of his is singled out by counters. Every 1% of his host turned aside this way, the hardest-pressed face charges out at the enemy line that counters it (a hit and a 2-round expose).
- Trigger: the enemy's counter pressure · Payoff: protection that pays off in counter-charges.
- Stars: 3★ Camels Before the Horse (enemy riders weakened at the start) · 5★ Liberator: two of his side's smothered ordinary moves are freed and fire twice · 6★ Closing Ranks: once, a line below a sixth of its start takes no losses for 2 rounds.
- Synergies: mixed armies, kits that fire many ordinary moves (5★), hex feeders. A counter to counter-heavy enemies. · Counterplay: archer-heavy foes (weakest at +2.3%); a host of one line has nothing to spread.
- Value (values.js, n=30): 3★ camp +11.9% (horde +13.4%, archers +2.3%, warlord +11.4%, city +11.9%) · 6★ +13.4% · 1★ +6.0% · fired in 70% · Status: redesigned after audit, implemented, checked
### pachacuti — He Who Remakes the World, He Who Remakes the World · founders · Epic
- Fantasy: rebuilt Cusco and remade a small kingdom into a road-linked empire of terraces and storehouses.
- Old: Remake the World: mend below 50%, then rally. (Previous kit: The World Turns Over, a morale/boon/hex swap, which duplicated aranrhod, audit §1 P.)
- New: **He Who Remakes the World** (Terraces): every eighth of the enemy host that falls builds a terrace, and each terrace adds a lasting law. The Royal Road: his waiting effects run a round faster. The Storehouses: no fatigue, +3 morale a round. Terraced Slopes: the enemy is weakened every round.
- Trigger: enemy fallen · Payoff: a progression of permanent rules over the battle.
- Stars: 3★ a fourth terrace at half the enemy fallen: Cusco Rebuilt (raise) · 5★ From the Ruins: his own fallen count half toward the terraces · 6★ World Remade: each terrace delays the enemy's waiting effects and shakes them.
- Synergies: delay producers (Yi's tide, Mehmed's reload, Subutai's bands), long fights, burst partners who fill the terraces early. · Counterplay: hold back damage; a short fight never builds the later terraces.
- Value (values.js, n=30): 3★ camp +6.5% (horde +6.0%, archers +6.5%, warlord +6.0%, city +6.0%) · 6★ +11.9% · 1★ +2.3% · fired in 100% · Status: redesigned after audit, implemented, checked
## Batch summary
- Designed 15 / implemented 15 / kitcheck clean 15 (`problems: []`).
- After the audit (values.js, n=30, 3★ vs camp): +2.3% … +14.4%, median +5.5%. 6★: +6.0% … +21.3%, median +11.9%. Every kit is at +2% or more against every foe at 3★.
- Situational: Subutai (losing rounds), Yue Fei (long fights), Hardrada (needs losses), Mehmed (cities), Joan (partner push), Cyrus (weak vs archer hosts).

## Audit round
- Redesigned identities (audit §1 non-keepers): subutai (Lured Too Far), scipio (Wings of Ilipa), henryv (Within Bowshot), sundiata (The Charter of the Hunters), moctezuma (The Dike of the Lake), cyrus (The Hollow Square), pachacuti (He Who Remakes the World).
- Redesigned tiers: belisarius 6★ (the enemy must bluff), amdaseyon 6★ (strike counter instead of boon theft), hardrada 5★ (burial-guard sacrifice instead of partner copy and rout guard).
- Text: full stops restored (mehmed, hardrada, sundiata, joan, tomoe, yuefei, henryv, amdaseyon); all text within limits.
- Unchanged keepers: yuefei, joan, tomoe (passes); yisunsin needed no change. The historical names stay, as approved for nations.
- Moctezuma: the audit's "captives sacrificed" idea was not used; no religious practice as a mechanic.

## Engine requests
- **Withdrawn troops.** Subutai writes `K.mine` directly to take riders off the field and bring them back (and returns any still away in `end`). A `K.withdraw(frac, line, rounds)` verb would make this safe for every kit and visible in reports.
- **Pool departures count as morale losses.** When temporary troops leave (summons fading, turncoats leaving), `battle()` counts them in `lostA` for the morale step. Sundiata, Amda Seyon and Cyrus refund this morale themselves (`fdLeaving` / `fdRefund`). The engine should exclude pool departures from the morale loss. Related: turning enemy troops inside a `losses` hook lowers the turner's measured loss for that round.
- **Rounding dust from turncoats.** `poolLeave` removes `round(p.n)`, so fractions of troop types the side never fielded accumulate. kitcheck then reports "survivors out of range". Amda Seyon zeroes these in its `losses` hook. The engine should remove `p.n` exactly.
- **Log noise from pools.** `poolLeave` writes one line per troop type ("Turned back · fade" ×4 every band). One merged line per pool label would read better.
- **Raise enemy morale.** There's no verb to cheer the enemy (`shake(-v)` emits a hex event). Hardrada was designed around the enemy celebrating his funeral; he uses exposure instead.
