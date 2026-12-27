# Duskmere Covenant — signature kits

Kits: `sigkits/dusk.js` (36 commanders). Shared helpers are block-scoped (`dk*`) at the top of the file.
Batch themes: usurpation and theft (Bardas, Farrokh, Theodora, Kaveh 5★), turncoats and ransom (Irene, Theodosia),
prophecy and prediction (Kassandra, Theodora, Eirene), poison over time (Shirin, Mahin), court ceremony (Anastasia,
Roshanak), Greek fire (Nikephoros, Nikandros, Zoe — three different fires: hazard, gamble, fire ships), epic heroes (Rostam, Arash, Simorgh).
Owner concepts used: **King's Ransom** → Theodosia (*Terms of Ransom*); **Usurper** → Bardas (*The Purple Cloak*).

## Commons

### darius — Darius Mehr, Gate Captain · dusk · Common
- Fantasy: never lost a gate, though he has lost several gatekeepers.
- Old: Bar the Gate: guard on a heavy hit, small weaken
- New: **Darvazeh** (Gate) — no round can cost his host more than 12%; the overflow is paid next round in gatekeepers, never all of it
- Trigger: any round whose incoming losses exceed 12% of the host · Payoff: excess held back, part repaid next round as a sacrifice (feeds fallen/sacrifice consumers)
- Stars: 3★ gatekeepers' fall triggers a spear counter-strike · 5★ once, a rout is refused at the cost of gatekeepers · 6★ when enemy morale < 40, everything held back pours into a killing ground (direct hit)
- Synergies: sacrifice/fallen consumers (Leon, Kourosh 5★), anti-burst; Counterplay: steady, even damage never trips the cap; long fights keep charging the gatekeepers' bill
- Value: see design/SIGNATURES.md · Status: implemented, checked

### eleni — Eleni Doukaina, Lamp Archer · dusk · Common
- Fantasy: shoots by lamplight in narrow city streets.
- Old: Lamplight Volley: burst + weaken
- New: **Lantern Alleys** (Spotter) — every enemy move marks them (more vs cities); at 3 marks a lamp volley spends them
- Trigger: enemy moves · Payoff: marks (shared currency) and an archer-line hit
- Stars: 3★ volley exposes · 5★ volley targets riders (alleys) · 6★ any smothered enemy move marks them 3×
- Synergies: mark spenders (Bahram 3★, Roshanak), silencers (Parisa, Theodora); Counterplay: enemies that fire few moves; other mark spenders compete for her marks
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: 6★ redesigned after audit: enemy troops that arrive (summon/raise/turn) are marked 3×; volley .045. 3★ .005–.089 (weak vs warlord/archers).

### farrokh — Farrokh Inkwell, Tax Scribe · dusk · Common
- Fantasy: never lost a coin of the tax; found a few the tax did not know about.
- Old: Ledger of Plenty: opening rally + mend
- New: **Tithe of the Field** (Tax) — every enemy boon is taxed: half its value is turned against them and added to his side; a side that raises nothing pays arrears in men
- Trigger: enemy boons appearing (any source, kits included) · Payoff: hex + mirrored boon; arrears hit after 3 quiet rounds
- Stars: 3★ every third tithe hires back fallen (raise) · 5★ enemy signature acts are taxed too · 6★ each tithe marks
- Synergies: hard counter to rally-heavy warlords and boon kits; Kaveh 5★ reforges taxed boons; Counterplay: enemies with bursts only (weak in the standard camp test — situational by design)
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: redesigned after audit: arrears hit .04.

### parisa — Parisa Lampwick, Lamplighter of the Old City · dusk · Common
- Fantasy: lights the 800 lamps of the old city alone, in an hour.
- Old: Lamplight: opening weaken + rally
- New: **Eight Hundred Lamps** (Lamplight) — opening act: the enemy's first move is smothered; re-fired whenever her side's openers fire again
- Trigger: battle start / opener re-fires · Payoff: anti-ambush (Ambush Pits, wall archers, war horns)
- Stars: 3★ every smothered enemy move (by anyone) is marked 2× · 5★ round 4: she relights (another smother) · 6★ each relight also re-fires her partner's opening signature
- Synergies: Anastasia (coronation relights the lamps), openers (Babak, Kassandra, Arash, Nikephoros); Counterplay: enemies without an opener lose only a later move
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: redesigned after audit: the Light Way fires at most once per round.

### theon — Theon Saltmarket, Market Watchman · dusk · Common
- Fantasy: keeps the busiest market in the Covenant with a stick and a bell.
- Old: Market Bell: guard on hit + rally
- New: **Hue and Cry** (Watch) — a heavy round rings the bell: temporary watchmen join for 3 rounds, fewer each ring
- Trigger: a round costing 6%+ (2-round rest) · Payoff: temporary troops
- Stars: 3★ each ring marks 2× · 5★ morale cannot waver while the watch is out · 6★ below half the bell never rests
- Synergies: temporary-troop consumers (Zoe burns them, Kourosh 6★ banks them); Counterplay: diminishing returns; one-sided wins never ring
- Value: see design/SIGNATURES.md · Status: implemented, checked

### mahin — Mahin Moonwell, Well Guardian · dusk · Common
- Fantasy: holds the caravan wells against bandits and worse.
- Old: Moonwell Shot: periodic burst
- New: **Water Skins** (Thirst) — the enemy carries 2 water skins; each enemy move drinks one. Dry: they are weakened 10% for the battle, and every further enemy move costs them men (.02)
- Trigger: enemy moves · Payoff: lasting weaken + a toll on every later move
- Stars: 3★ dry enemies are shaken each round · 5★ the last skin is poisoned (.04) · 6★ while they are dry, each round an ally moves raises .006
- Synergies: move-heavy enemies, Eleni/Parisa (punish moves too); Counterplay: an enemy with few moves stays wet
- Value (values.js n=30): 3★ .009–.06 (weak vs archers/warlord) · 6★ .094 · Status: implemented, kitcheck clean · redesigned after audit

### kyros — Kyros Wheelwright, Engine Mender · dusk · Common
- Fantasy: fixes anything with a hammer, rope and complaints.
- Old: Mended Wheels: burst + guard
- New: **Hammer, Rope and Complaints** (Mender) — every 3rd round his side's last ordinary move fires again; a smothered move is mended first
- Trigger: rhythm / own moves smothered · Payoff: ordinary-move echoes (moves currency), anti-silence
- Stars: 3★ moves captured by the enemy are rebuilt and fire · 5★ with siege, every 2nd round · 6★ salvage: enemy moves captured by his side fire for him, once each
- Synergies: talent-heavy partners; capturers (Bardas, Theodosia, Babak, Alexios) at 6★; Counterplay: partners with few ordinary moves
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: 5★ redesigned after audit: 'Aimed' — in a round he mends, 40% of outgoing losses shift onto their largest line; the every-2-rounds siege rule was removed.

## Uncommons

### roxana — Roxana Mehrzad, Silk Lancer · dusk · Uncommon
- Fantasy: silk banners hide where her lances will fall.
- Old: Silk Road Lance: opening burst + rally
- New: **Silk Veil** (Misdirection) — blows meant for her riders land on her other lines; hidden lances strike their archers every other round
- Trigger: veil holds while her non-rider lines stay above 45% · Payoff: protected cavalry, archer-line hits
- Stars: 3★ when the silk falls, revealed lances charge next round · 5★ lances hit their largest line and mark it · 6★ the veil is rewoven once (to 25%)
- Synergies: mixed armies with a spear screen; Sophia/Darius absorb the redirected blows; Counterplay: pure cavalry has nothing to hide behind
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: tier text trimmed after audit.

### nikephoros — Nikephoros Argyros, Fire Engineer · dusk · Uncommon
- Fantasy: keeps the recipe for Duskmere fire in his head and nowhere else.
- Old: Sea Fire: burst + weaken
- New: **The Burning Line** (Hazard) — opening: liquid fire between the hosts; melee on both sides burns, the enemy far worse
- Trigger: opening (re-fireable) · Payoff: battlefield hazard that rewards ranged/siege armies
- Stars: 3★ while his engines stand, enemy moves extend the fire · 5★ embers flare under their largest melee line later · 6★ below 30% he burns the whole field, his own lines too
- Synergies: archer/siege armies, opener re-firers (Anastasia, Parisa 6★); Counterplay: an all-ranged enemy is untouched; it hurts his own melee
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: redesigned after audit: own melee burn 1.08.

### shirin — Shirin Rosewater, Perfumer of the Bazaar · dusk · Uncommon
- Fantasy: her perfumes sell for gold; her rosewater heals for free.
- Old: Rosewater: mend when low + rally
- New: **Attar and Rosewater** (Scent) — every enemy boon leaves a scent: when it expires (bursts a round later) she makes it hurt, hitting for up to .07 scaled by the boon's strength
- Trigger: enemy boon expiry · Payoff: damage scaled by their own buffs
- Stars: 3★ a guard's scent also lays them open · 5★ held boons sharpen the scent · 6★ each scent marks 2; her own expiring boons raise a few men
- Synergies: pairs with smother/delay kits that make boons sit and rot; Counterplay: buff-less enemies give her nothing
- Value (values.js n=30): 3★ .014–.07 · 6★ .065 · Status: implemented, kitcheck clean · redesigned after audit

### bardas — Bardas Purplecloak, Palace Guardsman · dusk · Uncommon
- Fantasy: thirty years in the palace guard; he has always worn a little purple.
- Old: Purple Line: opening guard + weaken
- New: **The Purple Cloak** (Usurper) — he claims their victories: four times a battle, a round the enemy wins returns up to 9 morale to his host and drains most of it from theirs; the first time his host would rout, it holds at 40 and theirs loses half plus 20
- Trigger: rounds lost on the exchange / his own rout · Payoff: morale swing + rout transfer
- Stars: 3★ the usurped rout holds their strongest move 2 rounds · 5★ as second commander below half he takes command (his own power rises to the leader's; the partner's pw is never written) · 6★ for 3 rounds after the rout his morale cannot sit below theirs
- Synergies: morale shakers (Babak, Kassandra), Anastasia 'two claimants'; Counterplay: never let him lose a round, or out-shake his refund
- Value (values.js n=30): 3★ .032–.041 · 6★ .046 · Status: implemented, kitcheck clean · redesigned after audit

### darya — Darya Sandstrider, Desert Guide · dusk · Uncommon
- Fantasy: crosses the desert by roads only she can see.
- Old: Sand Strider: opening rally + burst
- New: **Dune Skip** (Vanish) — after a round lost on the exchange, a third of her host withdraws into the dunes for a round (no losses, no blows), and each skip tires the enemy 8% for the battle
- Trigger: losing a round · Payoff: dodge + stacking weaken
- Stars: 3★ the returners strike (.3) · 5★ each skip delays their scheduled effects 1 round · 6★ four skips, 8.5% each
- Synergies: rider armies, Arash (delay stacking), Kourosh refills; Counterplay: never out-trade her and she never vanishes
- Value (values.js n=30): 3★ .055–.07 · 6★ .114 (was .395 before the cap fix) · Status: implemented, kitcheck clean · redesigned after audit

### nikandros — Nikandros Fireflask, Alchemist of the Arsenal · dusk · Uncommon
- Fantasy: keeps the secret of liquid fire; keeps his eyebrows, mostly.
- Old: Liquid Fire: burst + weaken
- New: **Unstable Flasks** (Gamble) — a flask every other round: usually hits, sometimes perfect (expose), ~1 in 6 bursts in his own lines
- Trigger: rhythm + random · Payoff: direct hits; backfires are sacrifices (fallen currency)
- Stars: 3★ after a backfire the next flask is perfect · 5★ below half, a flask every round · 6★ backfires splash the enemy too
- Synergies: sacrifice consumers (Leon, Kourosh 5★); Counterplay: variance; backfires hurt
- Value: see design/SIGNATURES.md · Status: implemented, checked

### roxane — Roxane Silkroad, Caravan Mistress · dusk · Uncommon
- Fantasy: runs the longest caravan in the Covenant; never robbed twice.
- Old: Laden Camels: opening rally + guard
- New: **Never Robbed Twice** (Toll) — after a round that costs her 5%+, their strongest line pays a toll each round (.012 of it) transferred into her worst-hit line, until it is beaten to half; each line pays once
- Trigger: heavy losses · Payoff: lasting drain + reinforcements
- Stars: 3★ each toll marks them · 5★ arrears (.03) when a toll settles · 6★ the first toll is owed from the start
- Synergies: mark spenders (Roshanak), Kourosh counter-lines; Counterplay: spread attack over lines so no strong line exists
- Value (values.js n=30): 3★ .046–.07 · 6★ .124 · Status: implemented, kitcheck clean · redesigned after audit

### babak — Babak Lionheart, Arena Champion · dusk · Uncommon
- Fantasy: three hundred arena bouts before his first real battle.
- Old: Arena Roar: opening burst + rally
- New: **Three Hundred Bouts** (Streak) — opening challenge, then a duel every round until he loses (or retires after five wins)
- Trigger: duels · Payoff: per-win hit + shake; 3 in a row holds their strongest move; a loss shakes his own host
- Stars: 3★ wins lift his morale · 5★ the first loss is forgiven · 6★ five straight: their strongest move is held for the battle
- Synergies: opener re-firers start new streaks (Anastasia, Parisa 6★); morale payoffs (Bardas); Counterplay: strong enemy champions (high ability power) win duels
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: tier text trimmed after audit.

## Rares

### theodora — Theodora Kallistrate, The Quiet Blade · dusk · Rare
- Fantasy: spymistress who reads letters before they are written.
- Old: The Quiet Blade: weaken + burst
- New: **Letters Before They Are Written** (Intercept) — the round an enemy timed move is due, it is smothered and her side fires it instead
- Trigger: enemy timed moves (predicted a round ahead) · Payoff: silence + copy; 3-round rest
- Stars: 3★ each interception marks 2× · 5★ forgery: the following move is smothered too · 6★ intercepts their opener as well, rests 2 rounds
- Synergies: Eleni 6★ (smothers mark), Kyros; vs warlords/cities; Counterplay: enemies whose moves trigger on conditions, not timers
- Value: see design/SIGNATURES.md · Status: implemented, checked

### kaveh — Kaveh Azar, Smith of Embers · dusk · Rare
- Fantasy: forged the Covenant's lances in fires he claims never die.
- Old: Ember Smithing: rally + guard
- New: **Five Blows to a Blade** (Anvil) — the forge rings each round, and every ally move or strike is another hammer stroke; four strokes forge a blade that cancels their strongest guard or, with none, cuts their largest line (.03)
- Trigger: rounds, ally moves and strikes · Payoff: guard-break / damage
- Stars: 3★ a smothered ally move is reforged into a boon of its strength · 5★ blades that cut men are also kept (one) for the next guard · 6★ enemy moves and strikes ring on his anvil too
- Synergies: move-dense pairs (Eirene, Irene), guard-heavy foes; Counterplay: few guards and a short battle
- Value (values.js n=30): 3★ .027–.051 · 6★ .065 · Status: implemented, kitcheck clean · redesigned after audit

### eirene — Eirene Mosaic, Keeper of the Archives · dusk · Rare
- Fantasy: every battle ever fought is in her archives.
- Old: The Archives: rally + weaken
- New: **The Archive Answers** (Precedent) — the archive starts with bursts and rallies on file and files every move kind either side uses; any filed enemy move is answered (blunted to .6, boons cancelled, a .08 strike)
- Trigger: repeated move kinds · Payoff: progressive counterplay
- Stars: 3★/5★ wider answers (see kit) · 6★ chronicle: every 6 ally strikes pre-answer the next unknown enemy move
- Synergies: Basil, Kaveh; Counterplay: varied, novel moves
- Value (values.js n=30): 3★ .037–.219 · 6★ .186 (partner re-fire removed) · Status: implemented, kitcheck clean · redesigned after audit

### kourosh — Kourosh Sunblade, Immortal Captain · dusk · Rare
- Fantasy: when an Immortal falls, another steps in; the line never shortens.
- Old: The Immortals: guard + mend
- New: **The Line Never Shortens** (Immortals) — a reserve of .16 of his host fills 60% of each round's gaps, not like for like but as the troop type that counters their strongest line
- Trigger: own losses · Payoff: refill + composition shift
- Stars: 3★ when the reserve runs out, no losses the next round · 5★ sacrificed troops refill half to the reserve · 6★ ally summons add half to it
- Synergies: sacrifice kits, summoners, Roxane; Counterplay: balanced enemy lines blunt the counter
- Value (values.js n=30): 3★ .15–.21 · 6★ .208 · Status: implemented, kitcheck clean · redesigned after audit

### zoe — Zoe Greekfire, Admiral of the Fire Ships · dusk · Rare
- Fantasy: burned a fleet in a night and was home for breakfast.
- Old: Fire Ships: burst + weaken
- New: **A Single Night** (Fire Ships) — any temporary company on her side about to leave burns into the enemy; opens with fire ships of her own
- Trigger: temporary troops leaving (anyone's: watchmen, escorts, turncoats going home) · Payoff: direct hits
- Stars: 3★ burning hulls expose · 5★ enemy temporary troops burn as they arrive · 6★ below 70%, the whole fleet is sent in
- Synergies: Theon, Irene (sleepers burned on the way home), Roxane 3★, Alexios reserve, any summoner; Counterplay: armies with no temporary troops
- Value: see design/SIGNATURES.md · Status: implemented, checked

### arash — Arash Farshot, The Archer of the Border · dusk · Rare
- Fantasy: once shot an arrow that set a kingdom's border.
- Old: Border Arrow: opening burst + rally
- New: **The Border Arrow** (One Arrow) — one arrow, 4 rounds in flight, stronger every round; where it lands, 3 rounds of border (his losses capped at theirs)
- Trigger: opening; a delayed effect · Payoff: big hit + loss parity window
- Stars: 3★ enemy moves during flight strengthen it · 5★ lands twice if his host is below half · 6★ a second arrow after the border fades
- Synergies: amplifiers; hasteners trade power for speed (Darya); Counterplay: battle ends before it lands
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: tier text trimmed after audit.

### theodosia — Theodosia Silvertongue, Envoy of the Covenant · dusk · Rare
- Fantasy: has ended more wars with words than most generals with swords.
- Old: Silver Tongue: weaken + rally
- New: **Terms of Ransom** (King's Ransom) — round 2: their strongest move is taken hostage for 4 rounds, their morale bleeds; then the ransom is paid in men who desert to her for good
- Trigger: round 2; rescue if her host falls below 45% · Payoff: capture + turncoats
- Stars: 3★ morale below 40: they pay at once, double · 5★ two hostages · 6★ ransom paid below 30 morale: they yield (win)
- Synergies: morale shakers, Zoe (ransomed troops), Kyros 6★; Counterplay: pressure her host to force a rescue
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: text trimmed after audit.

### mitra — Mitra Dawnfire, Priest of the Morning Fire · dusk · Rare
- Fantasy: tends the fire that has greeted every dawn for a thousand years.
- Old: Morning Fire: mend + rally
- New: **Ordeal by Fire** (Ordeal) — in round 2 she seizes their strongest move for 3 rounds and burns them while it is held; any enemy move that is smothered or captured by her side burns too
- Trigger: round 2 + smother/capture events · Payoff: capture + burn
- Stars: 3★ the ordeal ends in a .03 blaze · 5★ burns cheer her host · 6★ a second ordeal in round 6
- Synergies: Theodora/Eleni smothers, Bardas captures; Counterplay: weak best moves make the seizure cheap
- Value (values.js n=30): 3★ .03–.046 · 6★ .109 · Status: implemented, kitcheck clean · redesigned after audit

### leon — Leon Doubleaxe, Varangian Captain · dusk · Rare
- Fantasy: northern mercenary paid in gold who fights for them anyway.
- Old: Twin Axes: burst when low + rally
- New: **Paid by the Round** (Mercenary) — each round his morale leads, two axe blows (.015 each, largest and smallest lines); otherwise his host pays 6 morale for them (not below 20)
- Trigger: morale lead each round · Payoff: steady damage, morale as currency
- Stars: 3★ blows lay them open · 5★ when broke, he pays in men (.01) instead · 6★ swings twice when their morale is below half his
- Synergies: cheerers (Anastasia), shakers (Bardas, Babak); Counterplay: shake his host early
- Value (values.js n=30): 3★ ~.07 · 6★ .124 · Status: implemented, kitcheck clean · redesigned after audit

## Epics

### anahita — Anahita Shabnam, Dew of Dawn · dusk · Epic
- Fantasy: her volleys fall like morning dew: quietly, and everywhere.
- Old: Dew of Dawn: mend when low + guard
- New: **Dew of Dawn** (Condense) — 35% of her side's kills are held as dew and fall at round 4, nearly doubled
- Trigger: a delayed effect fed by her side's hits · Payoff: one huge spread hit (lost if the battle ends first)
- Stars: 3★ the dew also raises some wounded · 5★ a new night gathers after each dawn · 6★ the dawn smothers their next two moves
- Synergies: Darya (hasten), amplifiers; Counterplay: quick routs waste the dew
- Value: see design/SIGNATURES.md · Status: implemented, checked

### basil — Basil Phokas, The Purple Wall · dusk · Epic
- Fantasy: a wall of purple shields that has never broken.
- Old: The Purple Wall: guard on hit + rally
- New: **The Purple Wall** (Rebound) — enemy bursts break on the wall (up to 50% less) and are stored; with 2 stored the wall advances and throws them back as copies under his name
- Trigger: enemy bursts · Payoff: damage cut + returned abilities
- Stars: 3★ signature strikes are caught too (thrown as strikes) · 5★ the advance lays them open · 6★ advances with one stored while above half
- Synergies: Eirene (answers), Kaveh blades; Counterplay: armies without bursts (warlord) leave the wall idle
- Value (values.js n=30): 3★ 0 (warlord)–.114 (city) · 6★ .114 · Status: implemented, kitcheck clean · redesigned after audit

### anastasia — Anastasia Porphyra, Empress in Waiting · dusk · Epic
- Fantasy: born in the purple room; intends to die on its throne.
- Old: Born in the Purple: opening rally + guard
- New: **Born in the Purple** (Coronation) — below half, crowned: every opening move on her side fires again (kept from the owner's benchmark)
- Trigger: host below half · Payoff: opener re-fire
- Stars: 3★ hexes thrown back · 5★ steals the enemy's best boon · 6★ crowned at once when outnumbered
- Synergies: every opener kit (Parisa, Babak, Kassandra, Arash, Nikephoros, Sophia, Kaveh, Zoe, Bahram, Roshanak); Counterplay: never falling below half
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: 5★ redesigned after audit: Acclamation — each re-fired opener cheers her host (8, up to 24) and shakes theirs (6, up to 18), replacing 'takes the best boon'. Sum uses the formation name.

### rostam — Rostam Lionmane, Hero of the Seven Labours · dusk · Epic
- Fantasy: fought a lion, a dragon, a witch and four more on one long road.
- Old: Seven Labours: opening burst + rally
- New: **The Seven Labours** (Labours) — six battle feats (duel, bitter round, their burst, morale < 60, 25% of them down, a bloody round), each with its own gift; the seventh, the White Div, shatters them
- Trigger: a visible checklist · Payoff: gifts, then form "Legend": hit, big shake, their best move held for the battle
- Stars: 3★ Rakhsh kills the lion before battle · 5★ partner signature acts complete labours (twice) · 6★ after the seventh, every enemy move is answered with a blow
- Synergies: partners with many signature acts, burst-provoking fights; Counterplay: short fights end before seven
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: text trimmed after audit.

### sophia — Sophia Domeweaver, Architect of the Great Dome · dusk · Epic
- Fantasy: a dome that has stood through ninety earthquakes.
- Old: The Great Dome: opening guard + rally
- New: **The Great Dome** (Dome) — opening: an absorb pool sized by troop lines fielded; takes half of each round's losses until spent
- Trigger: opening (re-fire adds) · Payoff: shield HP rewarding four-line armies
- Stars: 3★ burst rounds wear it half as fast · 5★ rebuilt once with siege · 6★ the first fall drops half of all it held on the enemy
- Synergies: mixed armies, Anastasia re-fire, Roxana's redirected blows; Counterplay: single-line armies get a small dome
- Value: see design/SIGNATURES.md · Status: implemented, checked

### bahram — Bahram Wildass, The Hunter King · dusk · Epic
- Fantasy: hunts wild asses at the gallop; marauders are slower.
- Old: The King's Hunt: opening burst + weaken
- New: **The King's Hunt** (Chase) — the hunt chases their riders (or else their hardest-hitting line): that line's share of their attack is cut by up to 70%; below 15% it is run down and the hunt moves on
- Trigger: opening + line strength · Payoff: suppress one line at a time
- Stars: 3★ marks are spent for .015 on the quarry · 5★ a run-down line partly turns (.1, deserts) · 6★ a third of the damage spills onto the next line
- Synergies: mark setters (Roshanak, Roxane), rider counters; Counterplay: even line weights
- Value (values.js n=30): 3★ .075–.20 · 6★ .16 · Status: implemented, kitcheck clean · redesigned after audit

### irene — Irene Nightlamp, Mistress of Spies · dusk · Epic
- Fantasy: a lamp burns in every enemy camp; none of them know which.
- Old: Night Lamp: weaken + burst
- New: **A Lamp in Every Camp** (Sleepers) — two sleeper lamps lit at hidden rounds (2–5): a share of their host turns for 3 rounds
- Trigger: random delayed effects · Payoff: turncoats
- Stars: 3★ a lit lamp smothers their next move · 5★ sleepers desert for good · 6★ a third lamp; enemy moves bring the lamps closer
- Synergies: Zoe (burns returning turncoats), Darya (hasten), amplifiers; Counterplay: randomness; turncoats go home at base
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: 5★ text redesigned after audit (sleepers desert).

### manuchehr — Manuchehr Ironwall, Lord of the Marches · dusk · Epic
- Fantasy: has held the eastern march for forty years.
- Old: The March Holds: guard on hit + rally
- New: **The Scorched March** (Fall Back) — at 85/70/55/40% strength he falls back and burns the land: their live boons are cancelled by equal hexes
- Trigger: own losses at thresholds · Payoff: boon denial
- Stars: 3★ each fallback leaves a fort that strikes 2 rounds later · 5★ after the third, 4 rounds of holdOn + one refused rout · 6★ fallbacks throw his hexes back
- Synergies: hard counter to warlords/rally camps; Mahin (long fights); Counterplay: burst-only enemies have nothing to burn
- Value: see design/SIGNATURES.md · Status: implemented, checked

## Legendaries

### kassandra — Kassandra Lykaina, She Who Foresaw · dusk · Legendary
- Fantasy: foresaw the fall of three cities, and arranged two of them.
- Old: Foretold: opening weaken + guard
- New: **Foretold** (Prophecy) — opening: a named prophecy with a 4-round deadline (courage fails / half fall / a bloody round); she nudges fate each round
- Trigger: the prophecy's condition · Payoff: fulfilled = smother + expose + shake and a new prophecy; failed = her own morale drops
- Stars: 3★ a failed prophecy lands late as a blow · 5★ she arranges a near miss · 6★ the third fulfilled prophecy wins the battle
- Synergies: morale/damage partners; Anastasia re-fire speaks a new prophecy; Counterplay: stalling defenders make her doubted
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: tier text trimmed after audit.

### simorgh — Simurgh Featherlight, The Many-Coloured Sage · dusk · Legendary
- Fantasy: raised in the nest of the great bird; her feathers heal any wound.
- Old: Healing Feather: mend when low + guard
- New: **Three Feathers** (Undo) — after a bad round a feather burns and nearly half of that round's fallen rise
- Trigger: a round costing 9%+ (at most every other round) · Payoff: round undo (raise)
- Stars: 3★ the smoke shakes them · 5★ the last feather calls the Simurgh: untouchable round + carry-off hit · 6★ rebirth: remaining feathers refuse a rout
- Synergies: fallen-based kits may lose fuel (anti-synergy with Leon); Counterplay: steady chip damage under 9%
- Value: see design/SIGNATURES.md (5★/6★ measured high in tuning; watch it) · Status: implemented, checked

### alexios — Alexios Thunderhelm, Strategos of the Covenant · dusk · Legendary
- Fantasy: never lost a battle he chose to fight; he chooses carefully.
- Old: The Strategos: opening rally + guard
- New: **Strategikon** (Battle Plan) — opening: reads the enemy and picks one of five plans (Through the Arrows, Anvil and Hammer, Strike the Head, Siege Lines, The Reserve)
- Trigger: enemy composition · Payoff: a different rule set per matchup (line hits, delayed hammer, capture+duel, mines, a reserve that lands where the first blow falls)
- Stars: 3★ badly outnumbered: the first round's blows fall short · 5★ Plan B at round 4 if losing · 6★ the last reserve refuses a rout
- Synergies: Zoe/Kourosh (the reserve is temporary troops), Darya (plans are delays), Kyros 6★ (captures); Counterplay: mixed, even enemies get only the reserve
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: text trimmed after audit.

### roshanak — Roshanak Brightstar, Daughter of the Sun Throne · dusk · Legendary
- Fantasy: the sun throne chose her before her brothers; they are still angry.
- Old: Sun Throne: burst + rally
- New: **The Sun Throne** (Day and Night) — the battle runs on her day: dawn marks every enemy move and burns hexes off; noon spends marks as blows with no shade; sunset strikes and takes their best boon
- Trigger: round phases · Payoff: phase-changing rules
- Stars: 3★ her side's moves at dawn mark too · 5★ at noon she re-fires her partner's signature acts at half ("before her brothers") · 6★ Brightstar: at night, every 2 rounds a smother + marks
- Synergies: move-heavy partners, mark producers; Counterplay: long fights outlast the day before 6★
- Value: see design/SIGNATURES.md · Status: implemented, checked
- Audit: redesigned after audit: 5★ sunspots (ally strikes at noon feed the sunset strike); sunset is 'Sunset in Their Eyes' (strike + their plans wait 1 round); steal and partner copy removed; tier text trimmed.

## Review notes
- Within-batch originality pass done: Parisa 6★ (was "fire smothered moves for her side") and Kyros 6★ (was "re-fire all openers in round 4") were redesigned because they duplicated Theodora's interception and Anastasia's coronation.
- Three defensive kits are deliberately separated by trigger: Darius (per-round cap), Sophia (absorb pool), Basil (burst rounds only).
- Copied enemy moves are cloned with the copier's name so the log shows who fires them.

## Engine requests
- `capture` always takes the strongest move, even a spent opener. Bardas/Theodosia would read better with an option to prefer moves that can still fire (e.g. `capture(label, rounds, free, text, { live: true })`).
- Bardas 5★ raises only his own `K.pw` to the leader's; the partner's `pw` is never written. A sanctioned `K.swapPower()` would still allow a true swap.
- `smother` now fires for ordinary moves; Mitra uses it. Older kits still read `dkSmothered` from the log and could migrate.
- `foeNext()` only sees moves strictly after this round, so Theodora predicts one round ahead and stores it.
