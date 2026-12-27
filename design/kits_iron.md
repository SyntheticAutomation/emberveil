# Ironhollow Holds: signature kits

Values: `tools/values.js n=30` (leader alone; 3★ against camp, then the range across camp, horde, archers, warlord and city; 6★ and 1★ against camp).

### thrainn — Thráinn Steinsson, Stonebreaker · Ironhollow Holds · Common
- Fantasy: Quarried half a mountain and wants the other half: a man who banks his strength for later.
- Old: Stonebreaker Blow: burst 0.7 on T.r(2) + weaken 0.1
- New: **The Other Half** (Banked blow) — his round-2 blow lands half; the other half becomes a stone that grows while it waits.
- Trigger: round 2; stone lands after 5 rounds or enemy <50% · Payoff: direct losses scaled by weight (grows each round and with enemy moves at 3★)
- Stars: 3★ enemy moves add weight · 5★ landing pins their strongest move 2 rounds · 6★ quarries a second stone
- Synergies: delay producer: hasteners (Brynja 6★, Stigandr) and amplifiers grow/spend it; enemy delayFoe pushes it back · Counterplay: smothering the act; killing fast so the stone lands on little; delayFoe
- Value: 3★ +5.5% vs camp (+3.7% … +5.5% across foes) · 6★ +8.4% · 1★ +4.1% · Status: implemented, checked

### ailsa — Ailsa Glencairn, Glen Scout · Ironhollow Holds · Common
- Fantasy: A shepherd-scout who has named every sheep path in the Holds.
- Old: Glen Ambush: burst 0.65 on T.open + guard 0.1
- New: **Every Path by Name** (Path-marker) — marks; 5 unspent marks spring the glen on their largest line
- Trigger: opening + each round the enemy fires no move · Payoff: marks; at 3★ 5 unspent marks spring the glen on their largest line
- Stars: 3★ sheepdog: lays a mark back when an ally spends marks · 5★ a sprung glen exposes the enemy · 6★ every enemy move is also marked
- Synergies: marks feeder for Hamish, Fergus-style spenders and cross-faction executioners; best vs passive camps · Counterplay: active enemies that fire every round give few marks; partners that spend marks stop the glen
- Value: 3★ +3.2% vs camp (+2.3% … +3.7% across foes) · 6★ +7.0% · 1★ +2.3% · Status: implemented, checked; redesigned after audit

### gunnar — Gunnar Peatcutter, Peat Cutter · Ironhollow Holds · Common
- Fantasy: The peat cutter who keeps the Holds warm through the long dark.
- Old: Peat Fires: mend 0.1 on T.low(.55) + rally 0.05
- New: **Turves for the Long Dark** (Early night) — no fatigue; turves burned for morale bring night sooner, and at night enemy moves are lost in the dark and they tire faster
- Trigger: morale under 45 or host below half (burn); round 10 minus turves burned (night) · Payoff: morale, fallen raised, enemy weakening and lost moves in the dark
- Stars: 2★ the dark stumbles them · 3★ peat warms the wounded · 5★ smoke hides the host the first night round · 6★ morale floor 30 at night
- Synergies: long fights; heals that keep him above half delay the night (a choice) · Counterplay: win fast before night; few-move enemies lose little to the dark
- Value: 3★ +11.9% vs camp (+10.9% … +16.0% across foes) · 6★ +20.8% · 1★ +2.3% · Status: implemented, checked; redesigned after audit

### solveig — Solveig Pickaxe, Mine Foreman · Ironhollow Holds · Common
- Fantasy: Mine foreman whose frown brings walls down.
- Old: Undermine: burst 0.48 on T.r(2) + weaken 0.06
- New: **Undermined** (Guard-breaker) — enemy damage reduction is inverted: the more they guard, the more they take.
- Trigger: from round 3, while the enemy holds guard boons (cities count) · Payoff: extra kills scaled by enemy guard; collapses at rounds 3 and 6
- Stars: 3★ props alight on every enemy guard move · 5★ The Frown: the wall falls on them (losses + expose) once at heavy guard · 6★ her own side's guards count double toward the wall
- Synergies: hard counter to turtles, cities and guard-heavy commanders; pairs with partners who guard (6★) · Counterplay: enemies that never guard; in the standard camp test she measures low (situational)
- Value: 3★ +2.7% vs camp (+2.7% … +11.9% across foes) · 6★ +3.2% · 1★ +2.3% · Status: implemented, checked; redesigned after audit

### kolbeinn — Kolbeinn Snowshoe, Mountain Runner · Ironhollow Holds · Common
- Fantasy: Mountain runner who carries word over passes no horse can.
- Old: Snowshoe Run: rally 0.13 on T.open + burst 0.25
- New: **Word Brings the Snow** (Avalanche timing) — an enemy move made in a round when one of his side's delayed effects lands is buried (losses, held 2 rounds)
- Trigger: enemy move in a round with an allied delayed effect landing · Payoff: burial: losses + capture of that exact move
- Stars: 3★ burial exposes · 5★ times a runner to land with their next timed move · 6★ each burial pushes back every pending enemy effect
- Synergies: any delayed-effect partner (Eiríkur thunder, Torvald, Ásvör) multiplies landing rounds · Counterplay: fire moves in rounds his effects are not due; few-move enemies
- Value: 3★ +3.2% vs camp (+2.3% … +8.4% across foes) · 6★ +8.9% · 1★ +1.8% · Status: implemented, checked; redesigned after audit

### morag — Morag Stonewall, Dyke Builder · Ironhollow Holds · Common
- Fantasy: Drystone dyker whose mortarless walls have stood two hundred years.
- Old: Drystone Dyke: guard 0.26 on T.open + mend 0.05
- New: **Every Stone Falls Somewhere** (Wearing wall) — a 5-stone dyke cuts losses; hard rounds knock stones loose onto the enemy.
- Trigger: opening; every 4% lost in a round drops a stone · Payoff: damage reduction that converts into counter-damage as it wears
- Stars: 3★ quiet rounds restack · 5★ standing at round 8 it never drops below 2 · 6★ every allied guard adds a stone (to 7)
- Synergies: opener for re-firers (a re-fired dyke rebuilds); guard partners at 6★ · Counterplay: burst damage strips several stones at once; long fights wear it down
- Value: 3★ +8.4% vs camp (+7.5% … +8.9% across foes) · 6★ +12.9% · 1★ +6.5% · Status: implemented, checked

### hamish — Hamish Glenbow, Deer Stalker · Ironhollow Holds · Common
- Fantasy: Deer stalker; marauders are bigger and slower than deer.
- Old: Stalk: burst 0.46 on T.open + rally 0.05
- New: **Stag at Bay** (Hunted line) — nothing rejoins the hunted line (raised, summoned and sent troops are shot on arrival); below half it is brought down
- Trigger: hunted line below half of its start · Payoff: most of what is left of that line dies
- Stars: 3★ marks raise the kill line · 5★ a fallen stag shakes and he hunts the line that counters his own · 6★ venison raises his fallen
- Synergies: mark producers (Ailsa, Fergus 3★); focused-fire partners · Counterplay: spread losses across lines; raise and summon on other lines
- Value: 3★ +4.1% vs camp (+4.1% … +6.5% across foes) · 6★ +4.6% · 1★ +3.7% · Status: implemented, checked; redesigned after audit

### hallveig — Hallveig Ormsdóttir, Forge Mother · Ironhollow Holds · Uncommon
- Fantasy: Forge Mother whose forge has not gone cold in thirty winters.
- Old: Forge Mother's Blessing: rally 0.16 on T.open + guard 0.1
- New: **Thirty Winters' Temper** (Line tempering) — heat from rounds and allied moves; every 4 heat tempers one of her lines for good (fewer losses, blows that bite through enemy guards)
- Trigger: 4 heat (+1 a round, +1 per allied move) · Payoff: permanent per-line toughness and anti-guard damage
- Stars: 3★ quench hexes · 5★ a tempered line cut below half is re-forged twice over · 6★ pours all heat into one strike below 40%
- Synergies: move-heavy partners (more heat); guard-heavy enemies and cities · Counterplay: spread damage evenly so no tempered line is re-forged; a hex-light, guard-light enemy blunts the anti-guard half
- Value: 3★ +3.7% vs camp (+3.2% … +5.1% across foes) · 6★ +5.1% · 1★ +3.2% · Status: implemented, checked; redesigned after audit

### duncan — Duncan MacTavish, Pike of the Glen · Ironhollow Holds · Uncommon
- Fantasy: Holds the glen road with a pike and a grudge.
- Old: Pike Hedge: guard 0.3 on T.r(1) + weaken 0.12
- New: **A Grudge on the Glen Road** (Grudge-line) — swears a grudge on the enemy's deadliest line and steers his side's kills onto it.
- Trigger: round 2; settled when that line is at 25% · Payoff: kill-steering + bonus on the grudge line; morale when settled
- Stars: 3★ swears the next grudge · 5★ pike hedge vs riders · 6★ wergild: each settled grudge makes part of their next line desert
- Synergies: counters single-line hordes (cavalry/archer armies); line-specific partners · Counterplay: mixed enemies dilute it; overkill on a nearly dead line is wasted
- Value: 3★ +5.5% vs camp (+5.1% … +7.9% across foes) · 6★ +11.4% · 1★ +3.2% · Status: implemented, checked; redesigned after audit

### ragna — Ragna Bjarkadóttir, Ice Rider · Ironhollow Holds · Uncommon
- Fantasy: Rides the frozen lakes when no one else dares the ice.
- Old: Ice Ride: burst 0.6 on T.kill(.5) + weaken 0.15
- New: **Thin Ice** (Gamble) — rides the ice for strikes each round until it cracks: she loses riders, the enemy loses far more.
- Trigger: random crack, rising each round; 3★ she cracks it when enemy morale <50 · Payoff: strikes while riding, one big drowning
- Stars: 3★ chosen moment · 5★ chilled enemy (weaken 3) · 6★ costs nothing, rides twice
- Synergies: sacrifice consumers (Eilidh verses, Angus cairns, Ásdís stones); rider armies · Counterplay: an early crack wastes the build-up; non-rider armies pay from all lines
- Value: 3★ +6.0% vs camp (+5.5% … +6.5% across foes) · 6★ +13.4% · 1★ +4.1% · Status: implemented, checked

### ingrid — Ingrid Hearthkettle, Hold Cook · Ironhollow Holds · Uncommon
- Fantasy: Hold cook whose broth saves more soldiers than any surgeon.
- Old: Hot Broth: mend 0.12 on T.low(.6) + rally 0.06
- New: **Broth for Anyone** (Hungry foes) — raises her own fallen once, and lures a starving enemy across the lines for a bowl.
- Trigger: host <60%; 3★ enemy morale <40 · Payoff: raise; 3★ permanent deserters (turn + desert)
- Stars: 3★ broth across the lines · 5★ the simmering pot shakes the enemy · 6★ second helpings
- Synergies: morale shakers (Skarði, Kenneth) open the 3★ trigger; Vigdís-style turncoat lovers · Counterplay: an enemy whose morale never drops; quick wins leave the pot unladled
- Value: 3★ +2.7% vs camp (+1.4% … +3.2% across foes) · 6★ +5.1% · 1★ +1.8% · Status: implemented, checked; redesigned after audit

### torvald — Torvald Ironpike, Pikeman Sergeant · Ironhollow Holds · Uncommon
- Fantasy: Pike sergeant whose squares do not break.
- Old: Pike Square: guard 0.28 on T.open + weaken 0.08
- New: **The Square Does Not Break** (Formation) — while spears are 25%+ of his host, it cannot rout and its spears take fewer losses.
- Trigger: opening; dissolves when spears drop below the line · Payoff: rout immunity + spear protection
- Stars: 3★ step back and reform after a bad round · 5★ push of pike every 4th round · 6★ pikes for the bowmen: spends archers (a sacrifice) and the rest take up pikes, so the square holds
- Synergies: spear-heavy armies; morale-dependent partners (Ragnhild) love a rout-proof host · Counterplay: killing his spears dissolves it; archer-heavy enemies grind the spears
- Value: 3★ +16.0% vs camp (+9.9% … +16.5% across foes) · 6★ +19.2% · 1★ +3.7% · Status: implemented, checked; redesigned after audit

### eilidh — Eilidh Heatherbell, Piper of the Glens · Ironhollow Holds · Uncommon
- Fantasy: Piper of the glens: when her pipes play, the Holds do not retreat.
- Old: The Pipes: rally 0.16 on T.open + guard 0.06
- New: **The Pipes Play On** (Rout-breaker) — banks a verse each round; a rout costs 3 verses and does not happen.
- Trigger: every round; on rout · Payoff: marches (morale) and rout refusals
- Stars: 3★ heavy rounds, sacrifices and her side's strikes add verses (a strike counter) · 5★ each refusal shakes the enemy · 6★ Pibroch: enemy morale wears every round
- Synergies: long fights, sacrifice armies (Gríma, Bjarnólfur), low-morale engines (Ragnhild) · Counterplay: short battles bank no verses; measures low in winning tests (situational)
- Value: 3★ +4.1% vs camp (+3.2% … +4.1% across foes) · 6★ +12.9% · 1★ +2.3% (situational: rout-breaker) · Status: implemented, checked; redesigned after audit

### halldor — Halldór Smeltwater, Smelter · Ironhollow Holds · Uncommon
- Fantasy: Smelter with opinions on pouring iron on attackers.
- Old: Molten Pour: burst 0.62 on T.hit(.08) + weaken 0.08
- New: **Melt It Down** (Boon-smelter) — each round melts the enemy's best boon (gone) into a crucible poured onto them.
- Trigger: every round from round 2 · Payoff: enemy boons destroyed, direct losses on pours
- Stars: 3★ melted guards expose · 5★ when defending every melt pours · 6★ holds the pour until the enemy is below half
- Synergies: hard counter to rally/guard-heavy commanders and warlords; competes with thieves for the same boons · Counterplay: enemies with burst-only moves give scrap only
- Value: 3★ +7.0% vs camp (+3.2% … +11.4% across foes) · 6★ +6.0% · 1★ +6.0% · Status: implemented, checked

### sigrid — Sigrid Fjordfarer, Ferry Captain of the Fjords · Ironhollow Holds · Uncommon
- Fantasy: Ferry captain: nothing crosses the fjords without her.
- Old: Fjord Ferry: rally 0.14 on T.open + guard 0.08
- New: **The Last Ferry** (Evacuation) — after hard rounds a share of the fallen are ferried off alive; below 35% host they come back once
- Trigger: a round costing 5%+ (ferry); host below 35% (return) · Payoff: survivors, morale, a late reinforcement wave
- Stars: 3★ toll on enemy arrivals · 5★ oars hit the enemy on each crossing · 6★ the return lands at a run (strike)
- Synergies: heals that keep her above 35% bank the reserve longer; sacrifice kits · Counterplay: burst her below 35% early, before much is ferried
- Value: 3★ +7.9% vs camp (+6.5% … +7.9% across foes) · 6★ +16.0% · 1★ +5.5% · Status: implemented, checked; redesigned after audit

### angus — Angus Redcairn, Cairn Raiser · Ironhollow Holds · Uncommon
- Fantasy: Raises a cairn for every soldier he lost.
- Old: Raise the Cairn: rally 0.16 on T.low(.5) + guard 0.08
- New: **A Cairn for Every One** (Shades) — a shade per 5% of his host lost; shades wear enemy morale every round; at 4 the hillside walks
- Trigger: 5% losses (shade); 4 shades (form) · Payoff: stacking morale drain, weaken in form
- Stars: 3★ a sacrifice raises two shades · 5★ each shade marks · 6★ the walking hillside tramples their largest line
- Synergies: sacrifice kits (Stígandr, Torvald, Kenneth) feed shades fast · Counterplay: morale-proof enemies; a fast clean win before 4 shades
- Value: 3★ +16.5% vs camp (+16.5% … +18.1% across foes) · 6★ +22.4% · 1★ +11.4% · Status: implemented, checked; redesigned after audit

### brynja — Brynja Frostshield, Shield of the North Gate · Ironhollow Holds · Rare
- Fantasy: Shield of the North Gate for ten years.
- Old: North Gate: guard 0.32 on T.hit(.08) + rally 0.1
- New: **Let One In** (Cut-off trap) — every 4th round one named enemy line (their hardest-hitting) is let in alone: her side's blows all land on it, and only it strikes back
- Trigger: every 4th round · Payoff: concentrated damage on one line; its counterattack alone
- Stars: 3★ a line cut below half inside is penned and taken · 5★ losses inside cost enemy morale twice · 6★ all pending allied effects land inside
- Synergies: delayed-effect partners (6★), burst strikes timed to rounds 4, 8, 12 · Counterplay: balanced armies with no single hardest-hitting line; win before round 4
- Value: 3★ +13.4% vs camp (+7.5% … +13.9% across foes) · 6★ +13.9% · 1★ +9.9% · Status: implemented, checked; redesigned after audit

### fergus — Fergus Blackwatch, Captain of the Black Watch · Ironhollow Holds · Rare
- Fantasy: Captain of the Black Watch: sees everything, then shoots it.
- Old: Black Watch: burst 0.66 on T.open + weaken 0.1
- New: **Nothing Moves Unseen** (Spotters) — each round the enemy line his side has hit least is spotted and his blows on it land harder; arrivals are shot at once
- Trigger: every round; any enemy summon, raise or turn · Payoff: spread damage and anti-arrival fire
- Stars: 3★ spotted lines are marked · 5★ quiet rounds delay a pending enemy effect · 6★ crossfire on every line seen every 3rd round
- Synergies: mark spenders (Hamish, Ailsa); answers raise/summon enemies · Counterplay: single-line armies give the spotters nothing to choose
- Value: 3★ +3.7% vs camp (+3.7% … +6.5% across foes) · 6★ +8.9% · 1★ +2.7% · Status: implemented, checked; redesigned after audit

### thora — Thóra Runecarver, Rune Carver · Ironhollow Holds · Rare
- Fantasy: Rune carver whose runes break shields, gates and curses.
- Old: Carved Runes: weaken 0.2 on T.open + burst 0.4
- New: **Rune of Breaking** (Backfire rune) — the enemy's strongest move is runed: each time it fires, it hurts its makers.
- Trigger: opening; each time the runed move fires · Payoff: direct losses and weaken on their own moves
- Stars: 3★ second rune · 5★ curse-breaker (hexes on her cut away and expose them) · 6★ the third firing shatters that exact move (captive for the battle)
- Synergies: vs repeating moves (city archers, every-N abilities); hex-heavy enemy kits at 5★ · Counterplay: enemies whose best move is a below-threshold one that never fires
- Value: 3★ +7.0% vs camp (+6.0% … +9.4% across foes) · 6★ +8.4% · 1★ +4.6% · Status: implemented, checked; redesigned after audit

### duncanmor — Donnchadh Mòr, Big Duncan of the Hills · Ironhollow Holds · Rare
- Fantasy: The biggest, gentlest man in the hills, until someone starts a fight.
- Old: The Big Man's Challenge: burst 0.7 on T.open + rally 0.1
- New: **Who Started It** (Bare-knuckle) — gentle (both sides hit softer); every enemy move angers him and at 3 he brawls: 2 rounds of every enemy move held
- Trigger: third enemy move (3★ hexes count) · Payoff: mass move capture plus spear-scaled blows
- Stars: 3★ hexes anger him · 5★ calms down and can brawl again · 6★ a winning brawl lasts a third round
- Synergies: spear-heavy armies; partners that bait enemy moves · Counterplay: few-move enemies never anger him; starting fast while he is gentle
- Value: 3★ +5.1% vs camp (+4.1% … +6.5% across foes) · 6★ +6.5% · 1★ +5.1% · Status: implemented, checked; redesigned after audit

### ragnhild — Ragnhild Coldforge, Master of the Cold Forge · Ironhollow Holds · Rare
- Fantasy: Forges in the cold; says it makes the iron harder.
- Old: Cold Iron: burst 0.74 on T.r(2) + guard 0.1
- New: **Harder in the Cold** (Banked cold) — half her morale loss banked as cold; every 10 cold freezes their strongest move for 2 rounds
- Trigger: 10 cold banked · Payoff: repeating capture of their best move
- Stars: 3★ a freeze strikes its makers · 5★ Cold Forge at 30 cold: wavering costs nothing · 6★ a move frozen twice shatters (held for the battle)
- Synergies: morale-loss partners (sacrifice kits) bank cold fast · Counterplay: grind her slowly with few big losses; many small moves
- Value: 3★ +11.9% vs camp (+7.0% … +11.9% across foes) · 6★ +12.4% · 1★ +2.7% · Status: implemented, checked; redesigned after audit

### calum — Calum Stormpiper, Storm Piper · Ironhollow Holds · Rare
- Fantasy: Storm piper who rides with the charge he pipes.
- Old: Piper's Charge: burst 0.7 on T.open + rally 0.12
- New: **Tempo of the Charge** (Move-counter) — allied moves quicken the tune; at full tempo the riders charge.
- Trigger: tempo 5 (rounds + allied moves; 6★ enemy moves) · Payoff: direct losses + strike, rider-weighted
- Stars: 3★ second wave · 5★ rider-heavy charges shake · 6★ storm tempo
- Synergies: frequent-acting partners (Ailsa, Kolbeinn, Gríma); rider armies · Counterplay: partners that rarely act; smothers slow the tune
- Value: 3★ +4.1% vs camp (+3.7% … +4.6% across foes) · 6★ +7.5% · 1★ +2.3% · Status: implemented, checked

### vigdis — Vigdís Lighthouse, Keeper of the Long Light · Ironhollow Holds · Rare
- Fantasy: Keeper of the long light: guides her ships home, sends others astray.
- Old: The Long Light: rally 0.18 on T.open + weaken 0.1
- New: **Wrong Light, Wrong Shore** (Lure) — turned troops that desert instead of going home
- Trigger: every 3rd round · Payoff: turned troops that never return to the enemy
- Stars: 3★ dazzle delays enemy plans · 5★ lures shake · 6★ lured ships stay all battle
- Synergies: every cross-faction turner: their turncoats become permanent losses for the enemy · Counterplay: turn cap (25% of the enemy); short battles
- Value: 3★ +6.5% vs camp (+6.5% … +7.9% across foes) · 6★ +13.4% · 1★ +5.5% · Status: implemented, checked; redesigned after audit

### eirikur — Eiríkur Hammarsson, Thunder Mason · Ironhollow Holds · Rare
- Fantasy: Thunder Mason whose engines (and laugh) sound like thunder.
- Old: Thunder Mason: burst 0.75 on T.every(3, 1) + weaken 0.1
- New: **Flash, Then Thunder** (Echo chain) — every 3rd round a flash, thunder 2 rounds later, then echoes.
- Trigger: every 3rd round (2nd at 6★) · Payoff: layered delayed direct losses
- Stars: 3★ echoes echo · 5★ double thunder shakes · 6★ aimed echoes: each echo falls on the enemy line that lost least last round
- Synergies: hasteners/amplifiers (Stígandr, Brynja 6★); delay counters · Counterplay: delayFoe; quick battles end before the thunder
- Value: 3★ +5.5% vs camp (+5.5% … +7.0% across foes) · 6★ +7.0% · 1★ +4.6% · Status: implemented, checked; redesigned after audit

### grimur — Grímur Frostbeard, Hold Defender · Ironhollow Holds · Epic
- Fantasy: Hold defender of forty winters and every siege.
- Old: Hold the Hold: guard 0.36 on T.low(.6) + mend 0.1
- New: **Forty Winters** (Siege clock) — winters fall on the besiegers on a clock, freezing them and delaying their plans.
- Trigger: every 4th round (3rd below 60%); harsher defending · Payoff: direct losses + delayFoe
- Stars: 3★ cannot be finished for 3 rounds after a winter · 5★ enemy hexes deepen it · 6★ the hungry winter: when behind, he gives 2% of his host to the cold (a sacrifice) and the winter falls twice as hard
- Synergies: long sieges, defence, hexers (5★), anti-delay vs enemy delayed kits · Counterplay: fast battles see one winter or none
- Value: 3★ +6.5% vs camp (+5.5% … +6.5% across foes) · 6★ +8.9% · 1★ +4.1% · Status: implemented, checked; redesigned after audit

### isla — Isla Strathmore, Mist Archer · Ironhollow Holds · Epic
- Fantasy: Mist archer, gone before the mist clears.
- Old: Mistcloak: guard 0.3 on T.open + burst 0.55
- New: **Gone Before It Clears** (Hide and loose) — her archers vanish in mist for 2 rounds, then loose and stand exposed for 1.
- Trigger: opening; 3-round cycle · Payoff: archer protection + volleys
- Stars: 3★ each rising mist wastes an enemy move · 5★ the whole host vanishes once after a hard round · 6★ ghost archers in each mist
- Synergies: archer armies; silence/smother synergies; Isla + archer partners · Counterplay: the exposed round; non-archer armies get little
- Value: 3★ +13.9% vs camp (+9.4% … +19.2% across foes) · 6★ +28.6% · 1★ +4.6% · Status: implemented, checked; redesigned after audit

### skardi — Skarði Axegrin, Laughing Axeman · Ironhollow Holds · Epic
- Fantasy: The laughing axeman; the enemy finds it deeply worrying.
- Old: The Laughing Axe: burst 0.85 on T.low(.55) + rally 0.16
- New: **The Laughing Axe** (Fear transfer) — a heavy round makes him laugh: his side gets morale back, the enemy loses it.
- Trigger: a round costing 6%+ (not two in a row) · Payoff: morale swing
- Stars: 3★ below half laughs drive the host forward · 5★ once, fleeing deserters · 6★ the last laugh: once, in a round costing 10%+, the enemy pays the morale instead
- Synergies: attrition armies, sacrificers, Ingrid 3★ (morale <40), anti-synergy with Ragnhild · Counterplay: an enemy that doesn't hurt him gets no laughs
- Value: 3★ +8.4% vs camp (+2.3% … +8.4% across foes) · 6★ +18.1% · 1★ +3.2% · Status: implemented, checked; redesigned after audit

### asvor — Ásvör Ravenwise, Wise Woman of the Holds · Ironhollow Holds · Epic
- Fantasy: Wise woman: the ravens tell her everything; she tells the jarls only what they need.
- Old: Ravens' Counsel: rally 0.2 on T.open + mend 0.1
- New: **Only What They Need** (Boon bank) — keeps her side's boons off the field, growing, and releases them all at the crisis.
- Trigger: banks from round 2; releases under 65%, enemy morale <50 or round 6 · Payoff: burst of grown boons + smother + expose
- Stars: 3★ ravens delay enemy plans · 5★ every strike on her side while she holds counsel grows the bank (a strike counter) · 6★ steals enemy boons into the bank
- Synergies: boon-heavy partners; counters thieves; Hallveig keeps released boons burning · Counterplay: few boons = little banked (measures low in the standard test; situational)
- Value: 3★ +1.8% vs camp (+1.4% … +2.7% across foes) · 6★ +5.5% · 1★ +1.8% (situational: needs boon-raising partners) · Status: implemented, checked; redesigned after audit

### kenneth — Coinneach Seer, The Seer of the Glen · Ironhollow Holds · Epic
- Fantasy: The seer who has seen how this battle ends, and smiles.
- Old: Second Sight: weaken 0.26 on T.open + guard 0.14
- New: **He Has Seen the Ending** (Doomed line) — his smallest line is doomed: it burns itself out every round while his blows grow heavier the more of it stands; when it falls their best move breaks for the battle
- Trigger: battle start (doom); doomed line below 25% (fall) · Payoff: heavy damage, a permanent capture
- Stars: 3★ his calm shakes the enemy · 5★ its last blow kills as many as the line began with · 6★ he names a second doom
- Synergies: raise/summon partners refilling the doomed line extend the fury · Counterplay: kill the doomed line fast to cut the bonus short (it still breaks a move)
- Value: 3★ +16.0% vs camp (+12.9% … +17.0% across foes) · 6★ +24.7% · 1★ +9.9% · Status: implemented, checked; redesigned after audit

### grima — Gríma Lavaborn, Warden of the Fire Mountain · Ironhollow Holds · Epic
- Fantasy: Warden of the Fire Mountain; the lava only ever goes out.
- Old: Fire Mountain: guard 0.34 on T.open + burst 0.6
- New: **Lava Has to Go Somewhere** (Steered hazard) — a growing lava flow hits the enemy only if her side moved last round; otherwise it burns her own host.
- Trigger: every round, steered by allied moves · Payoff: growing direct losses; 5★ eruption
- Stars: 3★ never turns when defending · 5★ eruption at flow 5 · 6★ obsidian walls after an eruption
- Synergies: frequent actors (Kolbeinn, Ailsa, Calum); her own sacrifices feed Eilidh, Angus, Ásdís · Counterplay: smothers and silent partners turn the lava home
- Value: 3★ +6.0% vs camp (+5.5% … +6.0% across foes) · 6★ +7.5% · 1★ +3.7% · Status: implemented, checked

### ewan — Ewan Glenshield, Chief of the Nine Glens · Ironhollow Holds · Epic
- Fantasy: Chief of the Nine Glens; they have never failed to come.
- Old: Nine Glens Muster: guard 0.32 on T.open + rally 0.16
- New: **Nine Glens Answer** (Muster waves) — one glen of temporary troops arrives each round, nine in all; enemy moves hold them up.
- Trigger: every round from round 2 · Payoff: waves of summons
- Stars: 3★ morale when 3 glens fight together · 5★ the ninth glen makes all stay to the end · 6★ each glen arrives as the line that counters the enemy's largest
- Synergies: summon spenders and numbers-lovers; Bjarnólfur-style sacrificers can spend glens · Counterplay: move-heavy enemies delay every glen
- Value: 3★ +6.0% vs camp (+5.5% … +7.0% across foes) · 6★ +7.0% · 1★ +3.2% · Status: implemented, checked; redesigned after audit

### fridgerd — Friðgerður Farshore, Explorer of the Western Sea · Ironhollow Holds · Epic
- Fantasy: Explorer who sailed past the edge of the maps.
- Old: Farshore Landing: burst 0.75 on T.open + rally 0.14
- New: **Past the Last Map** (Discovery) — every landfall finds a random shore: allies, rocks, fog, a running start, black sand, hot springs.
- Trigger: opening (an opener) and every 3rd round · Payoff: one of six effects
- Stars: 3★ charted deck, no repeats · 5★ the shore no one has seen: all six at once · 6★ sights two shores, takes the one needed
- Synergies: opener re-firers (Anastasia) give extra landfalls; Ásdís collects her variety · Counterplay: randomness; fast battles find 1-2 shores
- Value: 3★ +7.0% vs camp (+6.5% … +7.5% across foes) · 6★ +8.4% · 1★ +5.5% · Status: implemented, checked

### asdis — Ásdís Mountainheart, Heart of the Holds · Ironhollow Holds · Legendary
- Fantasy: Carries a stone from every hold; together they make a mountain.
- Old: Mountainheart: guard 0.38 on T.hit(.08) + burst 0.7
- New: **A Stone from Every Hold** (Collection) — collects a stone for every distinct kind of event on her side; five make her the Mountain.
- Trigger: each new event kind (opening, move, mark, hex, fallen, sacrifice, summon, raise, delay, strike, enemy move, long fight) · Payoff: The Mountain: no rout, guard all battle, avalanche each round
- Stars: 3★ each stone is thrown · 5★ thrown stones deny the enemy that kind for 2 rounds (moves held, curses shed, arrivals struck) · 6★ next 3 new kinds trigger great avalanches
- Synergies: rewards diverse cross-faction partners: any producer of marks, hexes, delays, summons, sacrifices · Counterplay: a narrow single-mechanic partner; quick routs before 5 kinds
- Value: 3★ +6.5% vs camp (+6.5% … +7.0% across foes) · 6★ +24.1% · 1★ +1.8% · Status: implemented, checked; redesigned after audit

### hrafnhildur — Hrafnhildur Allfather's Eye, Oracle of the Deep Holds · Ironhollow Holds · Legendary
- Fantasy: Oracle who gave one eye for wisdom, and calls it a bargain.
- Old: The All-Seeing Eye: weaken 0.32 on T.open + rally 0.2
- New: **The Bargain of the Eye** (Paid sight) — three times, when her side has a timed move due, she pays soldiers for sight: every allied move that round fires twice
- Trigger: an allied timed move due this round · Payoff: doubled ability round
- Stars: 3★ each sight marks twice · 5★ sight free below half · 6★ the partner's signature acts fire twice in sighted rounds
- Synergies: partners with big timed moves; ability-heavy gear · Counterplay: hold her below half late (5★ makes it free); silence their timed moves
- Value: 3★ +18.6% vs camp (+16.5% … +19.2% across foes) · 6★ +31.6% · 1★ +16.0% · Status: implemented, checked; redesigned after audit

### bjarnolf — Bjarnólfur Bearheart, Lord of the High Holds · Ironhollow Holds · Legendary
- Fantasy: Lord of the High Holds with a bear's heart and, on bad days, its temper. The Pyrrhic Victor.
- Old: Bear's Heart: guard 0.42 on T.low(.6) + burst 0.6
- New: **The Dear-Bought Field** (Pyrrhic) — below 60% the Bear wakes: no rout, and every round he spends his own troops to kill nearly twice as many.
- Trigger: host <60% (6★: first 10% round) · Payoff: sacrifice-for-kills each round; 3★ mirrored losses; 5★ wins outright at the brink
- Stars: 3★ losses mirrored · 5★ takes the field below 20% if the enemy is under 35% · 6★ born angry
- Synergies: sacrifice consumers (Angus cairns, Eilidh verses, Ásdís stones); raisers refill what he spends · Counterplay: he bleeds his own host; a fast enemy finishes the Bear before the trade pays
- Value: 3★ +7.5% vs camp (+6.0% … +8.4% across foes) · 6★ +27.5% · 1★ +0.9% · Status: implemented, checked

### mairi — Màiri Thunderglen, Queen of the Highland Storm · Ironhollow Holds · Legendary
- Fantasy: Queen of the Highland Storm, which follows her and sometimes is led.
- Old: Highland Storm: burst 1.05 on T.open + weaken 0.18
- New: **The Storm Follows Her** (Storm engine) — every move on the field, either side, calls lightning on the enemy and feeds the storm; at full, the eye.
- Trigger: any move; eye at 7 storm (5★ early on their strongest move) · Payoff: lightning each round; eye: 2 smothers + charge
- Stars: 3★ enemy moves draw double lightning · 5★ leads the eye onto their best move · 6★ Thunderhead: each eye detonates every pending enemy effect on its owner, or holds their next timed move
- Synergies: move-heavy everything: both her partner's acts and the enemy's feed her · Counterplay: silent battles; enemy smothers on the eye
- Value: 3★ +6.0% vs camp (+4.1% … +6.5% across foes) · 6★ +6.5% · 1★ +3.7% · Status: implemented, checked; redesigned after audit

### stigandr — Stígandr Deepdelver, King Under the Holds · Ironhollow Holds · Legendary
- Fantasy: King under the Holds; the mountain gives him whatever he asks.
- Old: The Deep Veins: mend 0.18 on T.low(.55) + burst 0.8
- New: **The Mountain Gives** (Ore economy) — mines ore and buys whatever the battle needs most, at rising prices.
- Trigger: ore at the price (+1/round, +1 with siege) · Payoff: adaptive gifts: raise, reflect hexes, morale, steal, hasten+amplify, ore-fall
- Stars: 3★ two gifts at once · 5★ mother lode below 30% · 6★ blood for ore: short of ore for a real need, he pays in his own soldiers (a sacrifice)
- Synergies: delay kits (hasten/amplify gift), siege armies, hexed fights · Counterplay: slow ramp; rising prices
- Value: 3★ +6.0% vs camp (+5.5% … +8.9% across foes) · 6★ +11.9% · 1★ +5.5% · Status: implemented, checked; redesigned after audit

## Engine requests
- **Boon verbs**: Ásvör (bank and release a boon) and Halldór (destroy a stolen boon) edit their own side's `K.B.buf` entries directly. A `K.boons()` / `K.bankBoon(b)` / `K.destroyBoon()` set would make this explicit.
- **Pool control**: Ewan sets `until` on his own summon pools (5★ glens stay) and Vigdís clears `home` on her side's turncoat pools (they desert). `K.extendPool(label, rounds)` / `K.keepTurncoats()` would be cleaner.
- **Enemy pending effects**: Máiri 6★ clears the enemy's `K.O.later` queue (detonation); Ragnhild 6★ sets a capture's `until` via `K.O.captured`. A `K.detonateFoe()` and a `rounds=99` capture convention would make these explicit.
- **Own due moves**: Hrafnhildur uses a local `ownDue()` (allied timed moves firing this round); Máiri a local `dueNow()` for enemy ones because `K.foeNext()` skips moves due this round and at round 0. An engine `K.due(side)` would share it.
- **Arrival hooks**: Fergus and Sigrid shoot enemy summons/raises/turns via the `summon`/`raise`/`turn` hooks; an "arrived on line X" field would let Hamish's no-rejoin rule use it instead of counting heads.
