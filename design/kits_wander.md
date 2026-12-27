# Wanderers: signature kits

Kits: `sigkits/wander.js`.  Batch: 38 commanders, all implemented, all `problems: []`.
Values from `tools/values.js` (n=30, leader alone, partner Cian's kit off; 3★ = camp column): 3★ +2.3% … +15.5% (median +6.0%) · 6★ +3.2% … +24.7% (median +10.2%). Every kit is at least +2.3% against every foe type at 3★.

Faction identity: contracts and debts (pay now, collect later), copies and replicas, one currency
turned into another, loyalty bought with coin, tricks that punish the enemy's moves, songs that grow.

## Common

### cassia — Cassia Valeria, Road Centurion · wander · Common
- Fantasy: a mercenary who marches for whoever pays on time, and pays on time herself.
- Old: Road Discipline: opening rally + guard
- New: **Stipendium** (Payday) — every third round is payday; winning the stretch buys enemy soldiers
- Trigger: payday rounds (3, 6, 9…) if her side killed more than it lost since the last one; missed paydays roll over · Payback: {.06} of the enemy turn for 3 rounds (bigger after rollovers)
- Stars: 3★ hired for good: they leave the field instead of going home · 5★ emergency payday the first time she drops below half · 6★ advance pay: she spends 1% of her own host (sacrifice) and hires half as many again
- Synergies: turncoat producer → Tapio (keeps departing temp troops), sacrificers who spend temp troops, numbers-lovers · Counterplay: a strong enemy opening denies paydays; turncoat caps (25%)
- Value: 3★ +7.5% · 6★ +13.9% · 1★ +4.1% · worst foe +4.6% · Status: implemented, checked; redesigned after audit

### marcus — Marcus Viator, Road Mender · wander · Common
- Fantasy: the man who paves the road under everyone else's plans.
- Old: Paved Road: opening rally + guard
- New: **Via Strata** (Hastener) — every second round his side's delayed effects come a round sooner; an empty road gets a supply cart
- Trigger: rounds 2, 4, 6… · Payoff: hasten 1 (or a 3-round cart: fallen back + morale)
- Stars: 3★ hastened effects also grow (amplify) · 5★ each mile delays the enemy's pending effects · 6★ an early cart is sent out again
- Synergies: the delay consumers' best friend — Adebayo debts, Helmi river, Aatu traps, Cassius eagle, Lumi thaw, any faction's delayed strikes · Counterplay: nothing to hasten vs short fights; anti-synergy with Lumi, who wants delays to sit and grow
- Value: 3★ +5.1% · 6★ +5.5% · 1★ +4.1% · worst foe +5.1% · Status: implemented, checked

### ayo — Ayo Olorun, Market Drummer · wander · Common
- Fantasy: a drum that can say anything, mostly "keep going".
- Old: Talking Drum: opening rally + mend
- New: **Call and Response** (Chain) — a move on her side calls; a move the very next round answers, and the drum repeats both at half; each answer is a link; a silent round breaks the chain
- Trigger: allied moves in consecutive rounds · Payoff: both ordinary moves again at half + a drum strike; an unanswered call gets a lone drum strike
- Stars: 3★ "Keep going": first time morale < 40 the drum steadies the host · 5★ enemy moves can answer her calls (only her side's moves repeat) · 6★ from the third link, repeats fire at full strength
- Synergies: partners whose moves land on alternating/consecutive rounds; Janus (acts every round); Valeria volleys · Counterplay: smother one link and the chain breaks
- Value: 3★ +2.7% · 6★ +3.2% · 1★ +0.9% · worst foe +2.3% · Status: implemented, checked; redesigned after audit

### aino — Aino Lakeside, Ice Fisher · wander · Common
- Fantasy: patience at a hole in the ice; never comes home empty.
- Old: Through the Ice: mend below 55%
- New: **Hole in the Ice** (Patience) — quiet rounds put fish on the line; a bad round hauls the catch
- Trigger: rounds where she loses little (or less than the enemy) add fish (max 5); a round costing {.06}+ hauls · Payoff: fallen return, more per fish
- Stars: 3★ the haul cracks the ice under the enemy (weaken) · 5★ a heavy enemy round hooks two fish · 6★ the first haul counts at least 3 fish
- Synergies: guards and damage-reduction partners (Oduya, Romulia walls, Folake) keep rounds quiet; Kayode turns each haul into a homecoming · Counterplay: a fast, brutal opener hits before any fish bite
- Value: 3★ +9.4% · 6★ +15.0% · 1★ +3.2% · worst foe +7.9% · Status: implemented, checked; redesigned after audit

### flavia — Flavia Nightwatch, Watch Captain · wander · Common
- Fantasy: the city sleeps soundly because she does not.
- Old: Night Watch: guard after a hit
- New: **Curfew Bell** (Curfew) — the bell rings at the enemy's first move; for 2 rounds after any enemy move, their due moves are held indoors (a timed move held at its hour is lost)
- Trigger: any enemy move · Payoff: up to 2 due moves held per curfew round; a quiet curfew round sends out patrols (strike + mark)
- Stars: 3★ each held move pays her watch a strike · 5★ each held move costs them morale and leaves a mark · 6★ opener: their strongest move is held 2 rounds at the start
- Synergies: forces enemies to alternate; strong vs warlords and timed-move kits; marks for spenders · Counterplay: spread moves 3 rounds apart; conditional moves fired outside curfew
- Value: 3★ +4.6% · 6★ +9.4% · 1★ +2.7% · worst foe +2.3% · Status: implemented, checked; redesigned after audit

### tunde — Tunde Ironsmith, Village Smith · wander · Common
- Fantasy: shoes horses, mends ploughs, builds a ram when the village needs one.
- Old: Smith's Ram: burst at round 2
- New: **The Village Ram** (Salvage) — the fallen become planks; four planks swing a ram
- Trigger: every 3.5% of his host fallen = a plank · Payoff: ram kills {.04} of the enemy, double vs a city
- Stars: 3★ siege in the host adds a plank every 2 rounds · 5★ each ram leaves a frame (next needs one fewer) · 6★ vs a city, the first ram holds the garrison's best move for the battle
- Synergies: fallen producers — Kullervo's sacrifices, any blood-pact kit; city sieges · Counterplay: a host that does not bleed builds nothing; raises don't refund planks
- Value: 3★ +10.9% · 6★ +17.0% · 1★ +7.5% · worst foe +9.9% · Status: implemented, checked

## Uncommon

### adebayo — Adebayo Adeyemi, Caravan Master · wander · Uncommon
- Fantasy: his ledgers cross every lie. Every soldier taken from him is a debt, and he collects. (The faction's one Unpaid Debt.)
- Old: Caravan Circle: guard + mend below half
- New: **Owed in Full** (Debt) — each bleeding round is written as a debt and collected 3 rounds later
- Trigger: a round costing 1.5%+ of his host · Payoff: 3 rounds later the enemy loses a share of what it took
- Stars: 3★ interest: unpaid debts grow every round · 5★ creditors' protection: about to rout with debts open, he holds and every debt falls due at once · 6★ foreclosure: debts collected from an enemy below 40% also take soldiers
- Synergies: Marcus (hastens collection), Lumi (debts grow under snow, all land at the thaw), any amplifier; Janus 6★ makes them land at once · Counterplay: a clean rout before debts mature; enemy delayers push collection past the end
- Value: 3★ +7.9% · 6★ +19.7% · 1★ +5.1% · worst foe +7.9% · Status: implemented, checked

### lucia — Lucia Lanterna, Lantern Bearer · wander · Uncommon
- Fantasy: a lantern that has never gone out; ghosts and marauders avoid it.
- Old: Lantern Light: opening weaken + rally
- New: **The Lantern Never Fails** (Ward) — enemy moves made in her light leave them exposed; borrowed soldiers wither in it
- Trigger: each enemy move (once a round); enemy temporary troops on the field · Payoff: expose 2 rounds; a quarter of enemy temp troops killed each round
- Stars: 3★ each revealed move costs its owners a little morale · 5★ each revealed move leaves a mark · 6★ the withered come back as her ghosts for 2 rounds
- Synergies: hard counter to summoners, turncoat makers and necromancers in PvP; feeds expose-lovers and mark spenders · Counterplay: enemies with few moves and no summons barely notice her
- Value: 3★ +3.7% · 6★ +5.1% · 1★ +2.7% · worst foe +2.3% · Status: implemented, checked; redesigned after audit

### kalle — Kalle Birchbark, Woodsman of the North Lakes · wander · Uncommon
- Fantasy: misses about as often as the sun does.
- Old: Birchbark Bow: opening burst
- New: **Sunrise Notches** (Marks) — a mark every round; a follow-up shot whenever anyone spends marks
- Trigger: every round; marks dropping (spent by any kit) · Payoff: follow-up shot sized to the spend; at 6 unspent marks his own volley
- Stars: 3★ enemy-move rounds notch twice · 5★ a 3+ mark follow-up also hits their largest line · 6★ every strike his side lands notches a mark (2 a round)
- Synergies: the mark battery for executioners (Yewande, Oyelaran, other factions' spenders) — and he rewards them for spending · Counterplay: none of his own, but the volley is slow without a spender
- Value: 3★ +3.2% · 6★ +3.7% · 1★ +1.4% · worst foe +2.3% · Status: implemented, checked; redesigned after audit

### adaeze — Adaeze Kolawole, Caravan Captain · wander · Uncommon
- Fantasy: turns the caravan into a cavalry charge.
- Old: Caravan Gallop: opening rally + burst
- New: **Wagons to Lances** (Laager) — opens circled (less damage); when the circle breaks, the wagons charge, harder per round it held
- Trigger: opener; breaks after 3 rounds or on an enemy move · Payoff: strike scaled by rounds held
- Stars: 3★ the charge rides down their bows first · 5★ her side's guard moves hold the circle longer (to 5) · 6★ burn the wagons: the charge spends 2% of her host (sacrifice) and lands twice as hard
- Synergies: opener for re-firers (Anastasia re-circles her); guard-move partners · Counterplay: an early enemy move cuts the circle short (the charge is small)
- Value: 3★ +5.1% · 6★ +7.0% · 1★ +3.7% · worst foe +5.1% · Status: implemented, checked; redesigned after audit

### gaius — Gaius Ferrum, Retired Centurion · wander · Uncommon
- Fantasy: retired three times; keeps being asked back.
- Old: Testudo: opening guard
- New: **Asked Back Again** (Comeback) — starts retired; trouble calls him back for 2 rounds of tortoise, then he retires again
- Trigger: a round costing {.07}+ or morale below 55; at most 3 returns · Payoff: guard 2 rounds, morale up
- Stars: 3★ old comrades come too (temp spears) · 5★ the third return is final: he stays, and every heavy round after is answered by a tortoise counter-blow · 6★ while back, the enemy's strongest move is held
- Synergies: a natural fit for swingy, losing-early kits (Anastasia's below-half, Dayo's stake); morale-break partners · Counterplay: a slow grind that never trips the alarm gets no Gaius
- Value: 3★ +10.4% · 6★ +16.0% · 1★ +6.0% · worst foe +9.9% · Status: implemented, checked; redesigned after audit

### yemisi — Yemisi Adebola, Herb Seller · wander · Uncommon
- Fantasy: bitter leaf tastes awful and works every time.
- Old: Bitter Leaf: mend below 60%
- New: **Ewuro Draught** (Morale) — a sharp morale drop is dosed: half of it comes back, a few wounded return, but the host fights worse that round
- Trigger: morale drop of 12+ in a round · Payoff: half the drop restored, small raise; attack −6% that round
- Stars: 3★ each dose is thrown at the enemy too (their attack falls a round) · 5★ the enemy loses the morale she restores · 6★ once, a dose at the brink stops a rout
- Synergies: morale-sacrifice kits (Ayomide spending morale, Cassius's falling eagle), hexed armies · Counterplay: steady, small losses never trigger her; the attack penalty can cost a close round
- Value: 3★ +7.0% · 6★ +20.8% · 1★ +4.6% · worst foe +3.2% · Status: implemented, checked; redesigned after audit

### aatu — Aatu Snowfox, Trapper · wander · Uncommon
- Fantasy: a trap line a hundred miles long; marauders keep walking into it.
- Old: Snare Line: weaken + burst at round 1
- New: **Hundred-Mile Trapline** (Traps) — snares laid every 2 rounds (3 max); each springs late on its own, or next round whenever the enemy has a good round
- Trigger: the enemy out-kills him in a round · Payoff: losses + snare (attack down)
- Stars: 3★ sprung traps mark twice · 5★ enemy moves spring traps too · 6★ a sprung trap holds the enemy's strongest move 2 rounds
- Synergies: traps are real pending effects — Marcus hastens, amplifiers grow them; anti-momentum vs burst enemies · Counterplay: an enemy that never wins a round never trips them before round 7
- Value: 3★ +7.5% · 6★ +12.9% · 1★ +5.5% · worst foe +3.7% · Status: implemented, checked

### cassius — Cassius Aquila, Eagle Bearer · wander · Uncommon
- Fantasy: lost the eagle once; went back for it alone.
- Old: The Eagle: opening rally + guard
- New: **The Eagle Falls** (Standard) — a heavy round drops the eagle (morale falls); two rounds later he brings it back (morale surges, strike, no rout once)
- Trigger: a round costing {.06}+ · Payoff: −12 morale, then +35, a strike and a rout guard
- Stars: 3★ fallen rise around the recovered eagle · 5★ never fallen by round 6: planted (no rout once) · 6★ every strike his side lands while the eagle is down adds 5 morale to the recovery
- Synergies: the recovery is a pending effect (Marcus hastens it); morale consumers (Ayomide) feast on the surge; Yemisi doses the fall · Counterplay: the 2-round gap is a window to push a rout
- Value: 3★ +5.1% · 6★ +5.5% · 1★ +2.7% · worst foe +5.1% · Status: implemented, checked; redesigned after audit

## Rare

### tiberius — Tiberius Marcellus, Legion Marshal · wander · Rare
- Fantasy: commanded a legion that no longer exists; remembers every name.
- Old: Legion Wedge: opening rally + guard
- New: **Roll of the Lost Legion** (Names) — every 15% of his host fallen, the roll is called and the lost legion stands in the line for 2 rounds
- Trigger: cumulative fallen · Payoff: temp troops ({.04})
- Stars: 3★ the dead answering shakes the enemy · 5★ sacrifices on his side are remembered twice · 6★ the roll completes at 30%: the legion stays (fallen return)
- Synergies: fallen/sacrifice producers (Kullervo), temp-troop consumers (Tapio keeps half of every departing ghost) · Counterplay: a clean, low-loss fight never calls the roll
- Value: 3★ +7.0% · 6★ +16.0% · 1★ +2.7% · worst foe +5.1% · Status: implemented, checked

### folake — Folake Ogunleye, Iron Priestess · wander · Rare
- Fantasy: shields she blesses do not crack.
- Old: Iron Oath: opening guard + burst
- New: **Iron Does Not Bend** (Spear ward) — her spear line takes every blow as if the enemy had no attack boosts; what it ignores heats the iron, and the quench returns it as losses
- Trigger: any enemy attack boost (rallies, bursts, signature strikes) · Payoff: spear losses as if unboosted; quench at 2% of her host stored
- Stars: 3★ the blessing also covers the line that lost most last round · 5★ each quench raises fallen spearmen (a third of the heat) · 6★ an enemy move fired while the iron glows fires for her side too, at half
- Synergies: spear-heavy armies; the hard counter to rally/burst-stacking enemies · Counterplay: hexes and plain numbers, not boosts; archer-heavy foes hit other lines
- Value: 3★ +8.9% · 6★ +11.4% · 1★ +5.1% · worst foe +3.2% · Status: implemented, checked; redesigned after audit

### ilmari — Ilmari Forgeborn, Smith of the Sky Lid · wander · Rare
- Fantasy: says he forged the lid of the sky; nobody can prove he did not.
- Old: Hammered Sky: burst at round 2
- New: **The Bronze Company** (Forge) — two rounds at the anvil, then a bronze company of the line that beats the enemy's largest line; it never leaves, it stands until broken
- Trigger: round 3 · Payoff: a permanent summoned company ({.06}) countering their main line (spears if he fields none of it)
- Stars: 3★ recast: when their largest line changes, a second company · 5★ every enemy move while the forge burns adds metal · 6★ the Sky Lid: after the bronze stands 3 rounds, their two strongest moves are held 3 rounds
- Synergies: Tapio (keeps what falls of it), sacrificers who spend temp troops, mixed armies that field every line · Counterplay: kill the bronze; balanced enemies blunt the counter
- Value: 3★ +3.2% · 6★ +5.5% · 1★ +2.7% · worst foe +2.7% · Status: implemented, checked; redesigned after audit

### valeria — Valeria Swiftstep, Skirmish Tribune · wander · Rare
- Fantasy: every javelin thrown before the enemy draws a sword.
- Old: Javelin Storm: opening burst + rally
- New: **Pila Before Swords** (Openers) — every opening move on her side, hers or anyone's, fired first time or again, is followed by a javelin volley
- Trigger: allied opening moves · Payoff: direct losses per volley
- Stars: 3★ no enemy move by round 2: another volley · 5★ enemy below 60%: her opener fires again · 6★ each volley leaves them exposed
- Synergies: Anastasia (re-fired openers = 9 volleys in one test battle), Lavinia/Adaeze/Romulia openers, opener-heavy talent builds · Counterplay: opener smothers; volleys stop mattering after round 2
- Value: 3★ +5.5% · 6★ +10.9% · 1★ +4.1% · worst foe +5.1% · Status: implemented, checked

### dayo — Dayo Akinola, Merchant Prince · wander · Rare
- Fantasy: turned one donkey into the biggest trading house in the south.
- Old: Merchant's Train: opening rally + mend
- New: **One Donkey** (Investment) — stakes the opening (weaker 2 rounds); the trade doubles each round; cashes out when the battle turns
- Trigger: cash-out at his host below half, enemy below 45%, or 16 donkeys · Payoff: a strike sized to the house
- Stars: 3★ cashing out while behind: half buys back the fallen · 5★ his partner's signature moves buy donkeys · 6★ always reinvests half the house
- Synergies: guard partners who survive the weak opening (Oduya, Gaius); long fights; Kullervo's fury pairs with a late cash-out · Counterplay: a crushing opener exploits the stake; an early cash-out is small
- Value: 3★ +2.7% · 6★ +12.4% · 1★ +0.5% · worst foe +2.7% · Status: implemented, checked; redesigned after audit

### kaija — Kaija Northwind, Reindeer Rider · wander · Rare
- Fantasy: rides a reindeer faster than most riders ride horses.
- Old: North Wind: opening rally + burst
- New: **Running with the Herd** (Strikes) — every strike her side lands and every won round draws a reindeer; at 4 the herd stampedes through their bows
- Trigger: allied strikes, burst moves, rounds won · Payoff: losses on their archers (or biggest line)
- Stars: 3★ half the herd stays after a stampede · 5★ a bad round scatters 2 reindeer into a guard · 6★ the herd splits: each stampede also runs through a second line (strike-fed herd capped at 2 a round)
- Synergies: strike producers (Janus faces forward, Valeria volleys, Kullervo's sword); anti-archer · Counterplay: a losing stretch with no strikes starves the herd
- Value: 3★ +2.7% · 6★ +7.0% · 1★ +1.4% · worst foe +2.7% · Status: implemented, checked; redesigned after audit

### septimus — Septimus Lex, Military Jurist · wander · Rare
- Fantasy: wrote the rules of war; has amended them only twice.
- Old: By the Book: opening rally + guard
- New: **Articles of War** (Ruling) — outlaws the enemy's favourite kind of move; every one fired is undone by its opposite
- Trigger: enemy move of the outlawed kind · Payoff: rally→weaken, guard→expose, burst→its dead rise, curse→cleanse + curse back
- Stars: 3★ each violation fined (mark, a little nerve) · 5★ sentenced: the third violation holds the guilty move for the battle · 6★ every ruling also lands as losses 2 rounds later (the verdict)
- Synergies: hard counter to warlords and players with move-heavy kits; marks for spenders · Counterplay: varied enemies spread their moves across kinds; amendments only follow kinds used twice
- Value: 3★ +3.7% · 6★ +5.5% · 1★ +2.3% · worst foe +3.2% · Status: implemented, checked; redesigned after audit

### oyelaran — Oyelaran Ironhorn, Hunter of the Great Herd · wander · Rare
- Fantasy: hunts the great herds; camps are smaller and slower when he is done.
- Old: Ironhorn: opening burst + weaken
- New: **Stampede of the Great Herd** (Spill) — every second round the enemy's largest line stampedes through their own next-largest line; the bigger the gap, the worse the trampling
- Trigger: every 2 rounds (every round at 5★ if the herd is twice the next line) · Payoff: losses on the second line × size ratio (to 3×), +marks spent
- Stars: 3★ the trampled line falls into disorder (weaken) · 5★ a herd twice the next line stampedes every round · 6★ a line below 20% of its start is driven off
- Synergies: horde counter; Kalle's marks; Octavia (stampedes carve provinces) · Counterplay: balanced armies keep the ratio near 1
- Value: 3★ +7.9% · 6★ +10.4% · 1★ +2.7% · worst foe +7.9% · Status: implemented, checked; redesigned after audit

### helmi — Helmi Pearlriver, River Healer · wander · Rare
- Fantasy: the river carries her song to every wounded soldier.
- Old: River Song: mend below 55%
- New: **The River Takes Their Dead** (Current) — every 5% of the enemy fallen becomes a current: their delayed effects drift a round downstream, or the current drags at their feet; each current grows her song
- Trigger: enemy fallen · Payoff: delayFoe 1, else weaken (growing with the song)
- Stars: 3★ every third current: morale and a few wounded back · 5★ undertow: currents pull under some enemy temporary troops · 6★ flood at the sixth current: losses and their waiting effects pushed 2
- Synergies: damage dealers feed her; anti-delay vs Adebayo-like enemies; long fights · Counterplay: delayFoe cap (3 per effect); a host that never kills never flows
- Value: 3★ +12.9% · 6★ +18.1% · 1★ +3.7% · worst foe +11.9% · Status: implemented, checked; redesigned after audit

### tapio — Tapio Mossbeard, Warden of the Deep Forest · wander · Rare
- Fantasy: the forest feeds whoever he says; nothing hides in it from him.
- Old: Forest's Bounty: mend below 55%
- New: **The Forest Keeps** (Keep) — temporary soldiers who leave or fall on his side are half kept (fallen return); forest folk arrive every 4th round
- Trigger: temp troops dropping · Payoff: permanent fallen back equal to half
- Stars: 3★ forest folk at the opening · 5★ when anyone on his side summons or hires, forest folk come too (half as many) · 6★ also keeps half the enemy's departing temp troops
- Synergies: converts every summoner/turncoat kit into permanent value — Cassia, Tiberius, Romulia's wolves · Counterplay: raise cap; nothing temporary, nothing kept
- Value: 3★ +5.5% · 6★ +6.0% · 1★ +1.8% · worst foe +4.1% · Status: implemented, checked; redesigned after audit

## Epic

### lumi — Lumi Aaltonen, First Snow · wander · Epic
- Fantasy: arrives with the first snow and leaves only after the thaw.
- Old: First Snow: opening weaken + guard
- New: **First Snow, Last Thaw** (Winter clock) — snow deepens each round: the enemy slows, their delays wait, hers grow; the thaw releases everything at once
- Trigger: opener; thaw when ahead, at depth 6, or hard-pressed · Payoff: all her side's pending land now + meltwater losses
- Stars: 3★ second winter after the thaw · 5★ meltwater: the thaw shakes their morale per round of snow · 6★ at depth 4 their strongest move is buried until the thaw
- Synergies: the delay amplifier: Adebayo's debts, Aatu's traps, Helmi's river all grow under snow · Counterplay: anti-synergy with Marcus (he spends delays early); a fast rout ends winter before the thaw
- Value: 3★ +7.0% · 6★ +9.9% · 1★ +4.6% · worst foe +6.0% · Status: implemented, checked; redesigned after audit

### aurelius — Aurelius Severus, Legate of the Wandering Legion · wander · Epic
- Fantasy: gives one order, and the legion moves as one.
- Old: The Legate's Order: opening rally + guard
- New: **One Order** (Unison) — writes down his side's moves for three rounds; on the fourth they all fire again together
- Trigger: round 4 · Payoff: every recorded ordinary move fires again, plus a strike per move
- Stars: 3★ one enemy move held 2 rounds per two in the Order · 5★ an Order of 4+ moves is given again 2 rounds later · 6★ partner signature moves are written in too
- Synergies: move-heavy partners and talent builds; Anastasia-style re-firers before round 4 · Counterplay: smother early moves, or end the battle before round 4
- Value: 3★ +2.3% · 6★ +3.2% · 1★ +1.8% · worst foe +2.3% · Status: implemented, checked; redesigned after audit

### yewande — Yewande Thunderqueen, Priestess of the Storm God · wander · Epic
- Fantasy: the storm god speaks through her; he says things like "now".
- Old: Storm God's Wrath: burst at round 1
- New: **He Says Now** (Storm) — charge builds each round; the instant the enemy moves under a charged sky, lightning answers
- Trigger: any enemy move at charge 2+; at charge 6 it breaks anyway · Payoff: losses scaled by charge
- Stars: 3★ bolts spend marks and leave one · 5★ partner signature moves call the bolt · 6★ half the charge survives a bolt
- Synergies: Kalle's marks; enemies with many moves; partners who act at the right moment · Counterplay: the enemy can bait an early, small bolt
- Value: 3★ +4.1% · 6★ +6.0% · 1★ +3.2% · worst foe +2.3% · Status: implemented, checked; redesigned after audit

### vaino — Väinö Runesinger, Eternal Singer · wander · Epic
- Fantasy: sang the world into being, he says; sings his enemies into the swamp.
- Old: Sung into the Ground: opening weaken + rally
- New: **Sung into the Swamp** (Verses) — a verse every round, each stronger; the seventh sings them into the swamp; a smothered verse breaks the song
- Trigger: every round · Payoff: growing weaken, then expose; verse 7 losses + morale
- Stars: 3★ partner signature moves add a verse · 5★ past verse 4 the song cannot be smothered · 6★ the drowned turn to his side for 3 rounds
- Synergies: long battles, partners who act often (verses skip ahead) · Counterplay: any smother resets the song to verse 1
- Value: 3★ +6.5% · 6★ +8.9% · 1★ +5.5% · worst foe +6.5% · Status: implemented, checked

### lavinia — Lavinia Corvina, Raven of the Legion · wander · Epic
- Fantasy: the enemy finds the stores gone before the alarm.
- Old: Raven's Raid: opening burst + weaken
- New: **Raid on the Supply Train** (Stores) — her riders take the enemy's next timed move (or, every 3rd round, their best) and hold it up to 3 rounds; each round in her stores the enemy goes hungrier
- Trigger: a foreseen move or the 3-round raid · Payoff: the move held; growing enemy attack loss while held. A round where they kill twice what she does lets them retake it
- Stars: 3★ the stores feed her riders (a few fallen back each round) · 5★ before the alarm: their opening move is taken at the start · 6★ a move held the full 3 rounds is burned for the battle
- Synergies: Valeria (her opener), Flavia (both choke enemy tempo), long fights · Counterplay: one crushing round frees the stores
- Value: 3★ +7.5% · 6★ +13.9% · 1★ +4.6% · worst foe +5.1% · Status: implemented, checked; redesigned after audit

### oduya — Oduya Gatekeeper, Keeper of the Seven Gates · wander · Epic
- Fantasy: keeps the seven gates of the wandering city; all seven have held.
- Old: Seven Gates: guard after a hit
- New: **Keeper's Seven** (Layers) — the enemy fights through gates one at a time; broken gates take a toll, held gates are sealed for good
- Trigger: a round of {.05}+ breaks the current gate; 3 quiet rounds seal it · Payoff: tolls — Bronze weaken, Thorns expose, Silence smother, Chains capture, Echoes their own move back, Bones raise, Last Gate no rout + hold
- Stars: 3★ gates of Echoes and Bones · 5★ the seventh gate · 6★ sealed gates pay their toll too
- Synergies: Aino (quiet rounds), Dayo (survive the stake), Ayomide (morale safe behind gates) · Counterplay: steady small damage seals gates without tolls; burst breaks them in order
- Value: 3★ +10.9% · 6★ +12.9% · 1★ +7.0% · worst foe +9.9% · Status: implemented, checked; redesigned after audit

### louhi — Louhi Frostmother, Mistress of the Northland · wander · Epic
- Fantasy: her winters have broken more sieges than any army.
- Old: Northland Frost: opening weaken + burst
- New: **The Long Winter** (Attrition) — her host never tires; from round 4 the cold bites the enemy harder every round
- Trigger: round 4 onward · Payoff: growing enemy attack loss
- Stars: 3★ every enemy move adds frost · 5★ from round 8 no rout once · 6★ below 35% the frost shatters (losses per frost)
- Synergies: long-battle kits (Helmi, Vaino, Oduya, Kullervo); deliberate anti-synergy with burst-and-done partners · Counterplay: short, sharp fights
- Value: 3★ +5.1% · 6★ +7.5% · 1★ +3.2% · worst foe +4.1% · Status: implemented, checked

### kayode — Kayode Joybringer, Hero of the Returning Road · wander · Epic
- Fantasy: "he brings joy home" — and soldiers.
- Old: Joy Returns: mend below 55%
- New: **Joy Comes Home** (Homecoming) — every return of the fallen on his side (any kit, any mend) becomes a homecoming: morale up, attack up
- Trigger: allied raise events / mend moves; his own ride-back below 70% · Payoff: +6 morale, attack up 2 rounds
- Stars: 3★ homecomings shake the enemy · 5★ enemy raises/mends: some of the returned come to him instead · 6★ full morale vs a broken, halved enemy: they yield
- Synergies: the raise consumer — Helmi, Aino, Yemisi, Ayomide (gold→raise→joy→gold loop), any healer · Counterplay: no healers, few homecomings
- Value: 3★ +6.0% · 6★ +7.5% · 1★ +5.1% · worst foe +5.1% · Status: implemented, checked

## Legendary

### octavia — Octavia Aureliana, The Last Empress · wander · Legendary
- Fantasy: empress of an empire that fell; she intends to found another.
- Old: Empire Reborn: opening rally + mend
- New: **The Second Empire** (Conquest) — every enemy troop line driven below 55% becomes a province paying a lasting tribute, different per line
- Trigger: each enemy line below 55% of its start · Payoff: spears → guard, bows → weaken, horse → rally, engines → expose, for the rest of the battle
- Stars: 3★ each province levies turncoats · 5★ below half, the old legions answer, provinces fall at 65% · 6★ after 3 provinces she is crowned again; every enemy move then fires for her too at half
- Synergies: line hunters (Oyelaran, Kaija) carve provinces; Anastasia-style coronation contrast · Counterplay: one-line armies give one province; spreading losses delays conquest
- Value: 3★ +8.4% · 6★ +13.4% · 1★ +3.7% · worst foe +2.3% · Status: implemented, checked

### romulia — Romulia Wolfnursed, Founder of the Wandering City · wander · Legendary
- Fantasy: raised by wolves; founded a city on a hill; the wolves still visit.
- Old: The Founding: opening rally + guard
- New: **The Furrow and the Wolves** (Founding) — ploughs the wall line; steady rounds add courses (less damage); breaches bring the wolves; the first to leap a finished wall dies for it
- Trigger: opener; steady rounds vs rounds of {.045}+ · Payoff: walls, wolf packs (temp riders), punishment of the first enemy move after 3 courses
- Stars: 3★ packs shake and mark · 5★ City on the Hill at 6 courses (breaches cost 1; the founding round takes no losses) · 6★ wolves carry the wounded home
- Synergies: Tapio keeps the wolves; Aino's quiet rounds; Kalle/Yewande use the marks · Counterplay: alternating heavy rounds keep the walls low
- Value: 3★ +15.5% · 6★ +24.7% · 1★ +4.6% · worst foe +15.5% · Status: implemented, checked; redesigned after audit

### adigun — Adigun Ironway, Clearer of the Road · wander · Legendary
- Fantasy: clears roads through forests, mountains and walls, especially walls.
- Old: The Road Through: burst at round 1
- New: **Ironway** (Breach) — the road advances every round; every enemy guard is torn down and paves it; at 6 the road is through and splits their line
- Trigger: road progress (+1, +1 with engines, +2 per guard torn) · Payoff: losses + morale blow; vs cities walls fall a course a round (expose)
- Stars: 3★ split line (expose 3 rounds) · 5★ riders down the road (strike by horse share) · 6★ every new guard torn down the round it rises; a second road
- Synergies: hard counter to guard-heavy enemies and cities; siege armies · Counterplay: enemies without guards give him only the slow road
- Value: 3★ +5.5% · 6★ +13.4% · 1★ +3.2% · worst foe +5.5% · Status: implemented, checked; redesigned after audit

### kullervo — Kullervo Stormborn, The Unbound Sword · wander · Legendary
- Fantasy: born in a storm, raised in a war, very hard to stop. (An original character.)
- Old: Unbound: burst below half
- New: **Stormborn Fury** (Fury) — heavy rounds, enemy moves and hexes feed fury; at 3 he is Unbound: hexes thrown back, then he spends his own soldiers each round for an ever-bigger strike
- Trigger: fury 3 · Payoff: reflect hexes, no rout once, growing strike with a 0.8% sacrifice every round
- Stars: 3★ unstoppable acts, reflects every round · 5★ partner moves goad him, sacrifices mark · 6★ cannot be wiped out; once, at the rout, he takes some of them and keeps fighting
- Synergies: fallen consumers (Tunde, Tiberius) love his sacrifices; hexers on the other side feed him · Counterplay: short fights, and his own bleeding
- Value: 3★ +6.0% · 6★ +9.4% · 1★ +4.6% · worst foe +6.0% · Status: implemented, checked; redesigned after audit

### ayomide — Ayomide Goldriver, Lady of the Sweet Waters · wander · Legendary
- Fantasy: where she walks the rivers run sweet and the fields grow gold.
- Old: Sweet Waters: mend below 60%
- New: **Goldriver** (Conversion) — hexes on her host become boons; morale above 70 is spent each round to buy back the fallen
- Trigger: every round · Payoff: cleanse→rally; morale→raise; +3 morale a round
- Stars: 3★ every enemy move pays 4 morale · 5★ gold buys enemy soldiers when they waver · 6★ heavy enemy rounds pay her 10 morale
- Synergies: cheerers (Kayode, Cassius's recovery, Yemisi) become troops; Kayode loop: raise → joy → gold → raise · Counterplay: spending morale lowers her rout margin
- Value: 3★ +3.7% · 6★ +9.9% · 1★ +2.7% · worst foe +3.2% · Status: implemented, checked; redesigned after audit

### janus — Janus Twofold, Keeper of Doors and Roads · wander · Legendary
- Fantasy: watches every door and road; never caught looking the wrong way.
- Old: Two Faces: opening guard + burst
- New: **Both Faces** (Two-faced time) — each round he faces forward (no enemy timed move due: a strike, his side's delays come sooner) or back (one due: it is turned away at the door, his own delays wait)
- Trigger: enemy move timing, every round · Payoff: timed enemy moves turned away; delays hastened or held
- Stars: 3★ doors swing both ways: a turned-away move fires for him on his next forward round, at half · 5★ forward rounds also push their delays a round · 6★ facing back also turns away their conditional moves
- Synergies: delay kits (Adebayo, Aatu, Lumi) love forward rounds and pay for back rounds; strong vs warlords, cities and timed-move commanders · Counterplay: conditional moves (before 6★); his own delays stall vs move-heavy foes
- Value: 3★ +12.9% · 6★ +14.4% · 1★ +9.9% · worst foe +7.9% · Status: implemented, checked; redesigned after audit

## Batch review
- Redesigned after the originality audit: ayo (relay → call-and-response chain), flavia (brace on foresight → curfew), folake (damage reduction with a meter → spears ignore enemy boosts), ilmari (copy enemy moves → permanent bronze counter-company), helmi (fallen return later → enemy dead push their delays), oyelaran (cull largest line → largest line tramples the next), lavinia (smother and fire the timed move → hold it in her stores while they starve), janus (state swap → two faces of time). Tier/text fixes on cassia, kalle, adaeze, gaius, yemisi, cassius, kaija, septimus, tapio, lumi, aurelius, romulia, kullervo, lucia; value fixes on aino (measured 0: quiet rounds compared shares, not soldiers), yewande, ayo, flavia, folake, septimus.
- Crutches thinned: boon theft removed from cassia, ilmari, lavinia, janus; partner-signature replay removed from ayo and cassius; rout refusal removed from gaius, septimus, tapio, aurelius, romulia, kullervo's Unbound; hex cleansing removed from lucia, yemisi, lumi. Sacrifice added at Common/Uncommon (cassia 6★, adaeze 6★); strike counters added (kalle 6★, cassius 6★; kaija's strike-fed herd capped at 2 a round).
- Weakest in the standard test (niche kits): ayo, flavia, lucia, kalle, aurelius, yewande, ilmari (about +2–4%). All fire and all have a clear niche.

## Engine requests
- A read-only `K.foeTemp` (enemy temporary troops); Lucia, Tapio and Helmi read `K.O.pools` directly.
- A read of "enemy moves due this round" (Flavia and Janus compute it from `K.O.used` and triggers).
