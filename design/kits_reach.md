# Ashen Reach — signature kits

Batch: reach (40 commanders). Kits: `sigkits/reach.js`. All 40 implemented and passing `tools/kitcheck.js` (problems: []).

### eadric — Hold the Ford, Shield of the Hearth · reach · Common
- Fantasy: A farmer's son at a ford: the small man who makes a big enemy fight at his size.
- Old: Hearthward: guard 0.28 for 3r + mend 0.06 (T.open)
- New: **Hold the Ford** (Chokepoint) — incoming losses shrink by how far the enemy outnumbers him until a bad round breaks the ford
- Trigger: a 12%+ loss round breaks it · Payoff: a counter-blow per round held (core)
- Stars: 3★ retake the crossing once if the next round goes his way · 5★ sacrifice 3% of the host to keep the ford from breaking (twice) · 6★ 4 rounds held = unbreakable
- Synergies: Duration; outnumbered fights; a Common sacrifice producer (feeds aelfgifu 6★ and other sacrifice consumers) · Counterplay: even-size enemies; repeated burst rounds
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### wynn — The Last Arrow, Marsh Archer · reach · Common
- Fantasy: The reed-splitting marsh archer; one perfect shot.
- Old: Reedmarsh Volley: burst 0.55 + weaken 0.12 (T.r(1))
- New: **The Last Arrow** (One Shot) — one arrow held all battle, growing each round, loosed at the breaking point of either host
- Trigger: enemy <40% or wavering; or her own host about to rout · Payoff: direct kill + morale shake scaled by rounds held, or a stopped rout
- Stars: 3★ marks each round held · 5★ the arrow smothers their next move · 6★ a second arrow
- Synergies: Morale shakers trigger it early (hildegyth, brihtric's horns); marks feed cuthred. The faction's single Last Arrow; kept modest as the standard test partner · Counterplay: an enemy that never wavers; the rout-save spends it defensively
- Value: see design/SIGNATURES.md · Status: implemented, checked

### godric — Reeve's Torch, Siege Reeve · reach · Uncommon
- Fantasy: Siege reeve who rebuilds walls and burns the enemy's.
- Old: Reeve's Barrage: burst 0.55 + weaken 0.1 (T.every(3, 2))
- New: **Reeve's Torch** (Boon-burner) — the enemy's newest boon is cancelled by a matching hex and answered by a strike; city walls burn all battle
- Trigger: every 2 rounds with a live enemy boon · Payoff: cancelled guard/rally + strike; vs city a battle-long exposure
- Stars: 3★ rebuilt twice after heavy rounds · 5★ burned boons leave ash (exposure) · 6★ burns every live boon at once
- Synergies: Hexes producer; counters rally/guard warlords, Iron Horde, Desperate Stand, cities · Counterplay: enemies with no boons
- Value: see design/SIGNATURES.md · Status: implemented, checked

### hild — Ember Road, Hearthrider · reach · Uncommon
- Fantasy: Carries the Keep's ember to every new village.
- Old: Hearthfire Charge: burst 0.7 + rally 0.1 (T.open)
- New: **Ember Road** (Relighter) — each quarter of her host lost lights a hearth: a charge, and the latest ally move fires again
- Trigger: her host crossing 75/50/25% (3★ also the enemy's) · Payoff: a strike + re-fire of the latest ally move
- Stars: 3★ enemy thresholds · 5★ each lighting cheers · 6★ carries the last two moves
- Synergies: Moves: partners with one huge move; self-sufficient without them · Counterplay: fast wins cross few thresholds
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### ysolde — Out of the Burning, The Ember Warden · reach · Rare
- Fantasy: Walked out of the burning capital carrying its last ember.
- Old: Ember Vigil: guard 0.3 for 3r + rally 0.1 (T.open)
- New: **Out of the Burning** (Rekindling) — once, near annihilation, the freshly fallen rise and the host becomes Ember-Born and cannot be ended
- Trigger: host below 30% (6★ again below 12%) · Payoff: raise of the last 2 rounds' dead, 3 rounds holdOn, hexes burn off
- Stars: 3★ Ember-Born strike each round · 5★ enemy delays pushed back, enemy exposed · 6★ walks out twice
- Synergies: Fallen; avengers (cuthred, hildegyth), oswin · Counterplay: situational: never fires in comfortable wins; raise cap shared
- Value: see design/SIGNATURES.md · Status: implemented, checked

### corvin — Never Caught, The Stormrider · reach · Rare
- Fantasy: A rider nobody has ever caught.
- Old: Ride the Storm: burst 0.8 + rally 0.12 (T.r(1))
- New: **Never Caught** (Hit-and-run) — raid/regroup cadence: on raid rounds riders take no losses and cut the back line; regroup rounds riders take more
- Trigger: every other round · Payoff: back-line kills, rider immunity on raid rounds
- Stars: 3★ storm clouds → lightning · 5★ raid after an enemy move cuts twice · 6★ whole host hard to catch on raids
- Synergies: Rider armies; anti-archer/anti-siege · Counterplay: foot armies get half; regroup rounds are a window
- Value: see design/SIGNATURES.md · Status: implemented, checked

### maren — The Green Canopy, The Greenbow · reach · Rare
- Fantasy: The old forests keep her secrets, and her archers.
- Old: Greenwood Arrows: burst 0.55 + weaken 0.08 (T.every(2, 1))
- New: **The Green Canopy** (Canopy) — the wood covers the field: archers on both sides deal less, melee more; her own archers shoot through a gap
- Trigger: whole battle; thickens each round (3★) · Payoff: enemy archer fire blunted, her melee lifted
- Stars: 3★ the canopy thickens · 5★ when their archers outnumber hers, volleys through the gap · 6★ once, the canopy closes over her host (untouchable) when the front breaks
- Synergies: Melee-heavy armies; hard counter to archer foes (+23% vs archers) · Counterplay: weak vs pure-melee hordes; her own archer-heavy army gains least
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### oskar — Wall and Engine, The Iron Mason · reach · Rare
- Fantasy: Built the walls, then the engines to break them.
- Old: Mason's Bastion: guard 0.32 for 3r + burst 0.35 (T.open)
- New: **Wall and Engine** (Stance) — every enemy move flips him: attack moves raise the Mason's Wall, defensive moves bring the Engine Line
- Trigger: each enemy move · Payoff: wall (losses shrink) or engines (rally + exposure)
- Stars: 3★ each switch throws rubble · 5★ city: engines cut deeper · 6★ both stances a round per switch
- Synergies: Enemy moves; ability-heavy warlords/cities; with cyneric/ricola · Counterplay: an enemy that never moves
- Value: see design/SIGNATURES.md · Status: implemented, checked

### sigrun — Chosen of the Slain, Valkyrie of the Reach · reach · Epic
- Fantasy: Valkyrie who chooses who falls and who rises.
- Old: Valkyrie's Choice: burst 0.9 + mend 0.1 (T.kill(.5))
- New: **Chosen of the Slain** (Chooser) — after each bloody round she chooses: the enemy's slain ride for her, or her own kin rise
- Trigger: a round costing either side 5%+ · Payoff: temporary riders from their dead, or raise; 4 verses → victory song
- Stars: 3★ each verse marks · 5★ the chosen bring their banner: the enemy's last move fires once for her · 6★ she names their largest line: for 3 rounds its slain ride for her
- Synergies: Temps (eadgyth's torches, maren, aldwyn); marks; morale · Counterplay: quiet fights give nothing; raise cap shared
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### leofric — The King Under the Ember, The Undimmed Crown · reach · Legendary
- Fantasy: The first king, back from legend when the embers call.
- Old: The Undimmed Crown: rally 0.25 for 4r + guard 0.16 (T.open)
- New: **The King Under the Ember** (Return) — absent until summoned: ally moves, rounds and fallen fill the embers; on return every delayed effect lands at once, stronger
- Trigger: 10 embers or below half · Payoff: delays called in + amplified, rally, royal command strikes on later ally moves
- Stars: 3★ return shakes and marks the enemy · 5★ the fallen rise to greet him · 6★ delays come a round sooner all reign, commands strike harder
- Synergies: Delays (wulfgar, aelfgifu, saewynn) and move-heavy partners · Counterplay: a fast rout ends it before he arrives
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### aldwyn — Ferry Run, Ferryman of the Ash · reach · Common
- Fantasy: The ferryman who never lost a passenger.
- Old: Ferry Run: rally 0.14 for 2r + guard 0.08 (T.open)
- New: **Ferry Run** (Ferryman) — boatloads of temporary troops every 4 rounds; all temporaries on his side are spared their losses
- Trigger: every 4th round; passive protection · Payoff: temps, and protected temps (anyone's)
- Stars: 3★ boats bring the wounded back · 5★ below a fifth, a round out of reach · 6★ when the enemy moves, the ferry withdraws 15% of his host off the field for that round
- Synergies: Temporary troops: eadmund's levies, sigrun's chosen, ragnvald's thralls, osric's bog-bodies · Counterplay: temps still leave on schedule; withdrawn troops don't fight
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### hrefna — Net and Gaff, Fishwife of Embermouth · reach · Common
- Fantasy: A fishwife with a net and a temper.
- Old: Net and Gaff: weaken 0.16 for 2r + mend 0.05 (T.r(1))
- New: **Net and Gaff** (Netter) — enemy arrivals (summons, turncoats, raises) are netted off the field and the dying of heavy rounds are caught; a full net is hauled in to fight for her
- Trigger: any enemy arrival; any 4%+ enemy round; haul at 3% of her host · Payoff: removal of enemy arrivals; temporary troops for her
- Stars: 3★ each haul ends with the gaff · 5★ the catch is sold: cheer + shake · 6★ hauled troops stay all battle
- Synergies: Anti-summoner/anti-necromancer; temps for eadgyth and maren · Counterplay: no arrivals and no heavy rounds means a slow net
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### osric — The Ashfen, Bog Warden · reach · Common
- Fantasy: Knows every firm step in the Ashfen.
- Old: Firm Ground: guard 0.26 for 2r + rally 0.06 (T.low(.6))
- New: **The Ashfen** (Bog) — enemy riders and siege sink each round, twice after they charge; against foot he stands firm
- Trigger: every round; doubled after an enemy charge · Payoff: line kills, or a guard vs foot
- Stars: 3★ swallowings mark · 5★ shake · 6★ the drowned rise as bog-bodies
- Synergies: Hard counter to cavalry/siege; marks for cuthred; 6★ temps · Counterplay: foot-and-archer armies only face the guard
- Value: see design/SIGNATURES.md · Status: implemented, checked

### wulfgar — Smoulder Pits, Charcoal Burner · reach · Common
- Fantasy: Charcoal burner who knows how hot a gate gets.
- Old: Smoulder Pits: burst 0.5 + weaken 0.08 (T.r(2))
- New: **Smoulder Pits** (Slow Burn) — digs three pits in rounds 1-3, each erupting 3 rounds later
- Trigger: rounds 1-3 · Payoff: delayed kills (amplifiable, hastenable)
- Stars: 3★ pits flare after enemy moves · 5★ city: hotter, walls stripped · 6★ each eruption lights a new pit
- Synergies: Delays: leofric calls them in amplified; copiers re-dig · Counterplay: short battles end first
- Value: see design/SIGNATURES.md · Status: implemented, checked

### edda — Stone for the Bear, Shepherd of the Downs · reach · Common
- Fantasy: A shepherd who has slung stones at wolves and a bear.
- Old: Sling and Stone: burst 0.45 + rally 0.05 (T.every(3, 1))
- New: **Stone for the Bear** (Sling Duel) — periodic duels with the enemy leader: a hit smothers their next move, a miss steadies her aim
- Trigger: every 3 rounds · Payoff: silence + shake; misses improve odds
- Stars: 3★ stunned leader weakens · 5★ two hits capture their strongest move · 6★ the first hit takes the leader's opening move and fires it for her
- Synergies: Anti-warlord; smother stacking (hrefna, wynflaed) · Counterplay: strong leaders win duels
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### cyneric — Bridge Toll, Bridgekeeper · reach · Uncommon
- Fantasy: Bridgekeeper who held his bridge against floods and a tax collector.
- Old: None Shall Pass: guard 0.3 for 2r + weaken 0.1 (T.open)
- New: **Bridge Toll** (Toll) — every enemy move pays a toll in troops
- Trigger: each enemy move, ordinary or signature · Payoff: direct kills; coffers
- Stars: 3★ coffers pay out every 3 tolls · 5★ summons/turncoats pay double · 6★ an enemy that stops moving is held back
- Synergies: Anti-ability, anti-summoner; with oskar/ricola · Counterplay: enemies that rarely move
- Value: see design/SIGNATURES.md · Status: implemented, checked

### saewynn — Beacon Chain, Coast Watcher · reach · Uncommon
- Fantasy: Coast watcher whose beacon chain runs sixty leagues in an hour.
- Old: Signal Fires: rally 0.15 for 2r + burst 0.3 (T.open)
- New: **Beacon Chain** (Relay) — each ally move lights a beacon that sends a delayed volley; the fifth brings every waiting volley down together
- Trigger: ally moves (3★ enemy moves too) · Payoff: delayed volleys; completion = all at once + shake
- Stars: 3★ enemy moves light beacons · 5★ chain restarts · 6★ strike counter: every 4 ally strikes light a beacon
- Synergies: Moves + delays + strikes (one of the few strike consumers); leofric amplifies her volleys · Counterplay: quiet partners light few beacons
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### thurstan — Ride Them Down, Woodward of the Ash · reach · Uncommon
- Fantasy: Hunts marauders through forests they thought unrideable.
- Old: Ride the Thicket: burst 0.55 + guard 0.08 (T.r(1))
- New: **Ride Them Down** (Pursuit) — rides down the enemy after any round they lost about as much as him or more; chases in a row grow
- Trigger: a round the enemy lost ≥85% of his loss · Payoff: kills scaled by their loss, growing with the streak
- Stars: 3★ each chase marks once per chase in the streak · 5★ chases hit archers/engines first · 6★ ends the battle below 18%
- Synergies: Snowball; marks for cuthred; anti-synergy with stall kits (sigeweard) · Counterplay: a bad round resets the streak
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### aelfgifu — Every Wound Remembered, Healer of the Hundreds · reach · Uncommon
- Fantasy: Healer who remembers every wound she has stitched.
- Old: Wellspring: mend 0.12 + rally 0.06 (T.low(.55))
- New: **Every Wound Remembered** (Delayed Mending) — a fifth of every round's losses return 2 rounds later as delayed effects
- Trigger: each round with losses · Payoff: delayed raises (hastenable, amplifiable)
- Stars: 3★ the stitched strike · 5★ triage: a round sooner after bad rounds · 6★ half of every sacrifice comes back
- Synergies: Delays (leofric), sacrificers (eadgyth 6★, oswin's bleeding) · Counterplay: raise cap; battle ends before stitches land
- Value: see design/SIGNATURES.md · Status: implemented, checked

### beornwulf — The Ram Improves, Smith of the Hundred · reach · Uncommon
- Fantasy: Smith improving the same ram since he was twelve.
- Old: Ironhand Ram: burst 0.6 + weaken 0.08 (T.r(2))
- New: **The Ram Improves** (Escalation) — a ram blow every 2 rounds that gains a new trick each time; smashed siege resets it
- Trigger: every 2 rounds · Payoff: strike → exposure → engine kills → smother → split
- Stars: 3★ city: double improvement · 5★ broken rams keep half · 6★ every partner strike carries the ram's newest trick (once a round)
- Synergies: Strikes (a strike consumer at 6★); protect his siege (aldwyn) · Counterplay: losing a third of his siege resets it
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### godwine — The Long Hall Oath, Thane of the Long Hall · reach · Uncommon
- Fantasy: Thane whose hall has never broken an oath.
- Old: Mead-Hall Oath: rally 0.16 for 3r + guard 0.08 (T.open)
- New: **The Long Hall Oath** (Vows) — the host swears an oath: stands harder while sworn, rewarded if kept, shamed if broken
- Trigger: battle start; checked after 4 rounds · Payoff: rally + strike + morale, or morale loss
- Stars: 3★ second oath (no wavering) · 5★ broken oaths become fury · 6★ third oath sworn in blood: sacrifice 4%, win 2 of 3 rounds and twice as many stand again
- Synergies: Morale; Uncommon sacrifice producer; cheerers keep oath 2 · Counterplay: a bad start breaks the oath
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### leofwen — The King's Word, Messenger of the King's Road · reach · Rare
- Fantasy: The king's messenger: a day and a night across the Reach.
- Old: Swift as Starlings: rally 0.18 for 2r + burst 0.35 (T.open)
- New: **The King's Word** (Courier) — her partner's signature move is carried and fires again next round at 60%
- Trigger: partner signature move, every 3 rounds · Payoff: a delayed copy
- Stars: 3★ best ordinary move if no signature · 5★ deliveries smother their next move · 6★ while the horse rests, spend 2% of her host to carry an order anyway (twice)
- Synergies: Partners with big single acts; sacrifice producer at 6★ · Counterplay: smothering; partners without signatures
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### eadmund — Call the Fyrd, Captain of the Fyrd · reach · Rare
- Fantasy: Turns farmers into a shield wall in an afternoon.
- Old: Fyrd Muster: guard 0.3 for 3r + rally 0.1 (T.open)
- New: **Call the Fyrd** (Levy) — a levy each round for 6 rounds; three standing lock into a shield wall
- Trigger: rounds 1-6 · Payoff: temporary troops + shield wall
- Stars: 3★ departing levies loose a parting volley · 5★ great muster below half · 6★ levies come as the line that beats the enemy's largest line
- Synergies: Temps producer: eadgyth's torches, aldwyn's ferry, maren · Counterplay: levies leave on schedule
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### sunniva — Ebb and Flow, River Priestess · reach · Rare
- Fantasy: River priestess; the river answers her.
- Old: River Blessing: mend 0.13 + weaken 0.12 (T.low(.6))
- New: **Ebb and Flow** (Tide) — a two-round tide cycle: high tide shields and lifts ally moves, low tide drowns the enemy
- Trigger: fixed rhythm (6★ follows enemy moves) · Payoff: guard + move strikes / direct kills
- Stars: 3★ holds the tide high below half · 5★ each turn strands the enemy (exposed) and drags at their nerve · 6★ high tide whenever the enemy just moved
- Synergies: Timing with fixed-round partners; hexes · Counterplay: rhythm is known; low-tide moves gain nothing
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### hrothgar — Break the Pack, Hunter of the Grey Pack · reach · Rare
- Fantasy: Cleared the Grey Pack; hunts marauders the same way.
- Old: Wolf Trap: weaken 0.18 for 2r + burst 0.4 (T.r(1))
- New: **Break the Pack** (Pack Breaker) — when any enemy line drops below half, the pack springs on it, and for 3 rounds the enemy loses its troop-type edge over his host
- Trigger: an enemy line below half · Payoff: line hit + shake; counter-advantage removed
- Stars: 3★ wolf trap on their largest line · 5★ a wiped line removes their edge for the rest of the battle · 6★ wounded lines are marked every round
- Synergies: Composition; marks for cuthred; anti counter-picked armies · Counterplay: single-line enemies
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### ricola — Open the Sluices, Lady of the Moat · reach · Rare
- Fantasy: Designed moats that still stand.
- Old: Flood the Moat: guard 0.3 for 2r + weaken 0.12 (T.hit(.08))
- New: **Open the Sluices** (Reservoir) — the moat fills each round; on an enemy move she floods, blunting that round and drowning by how full it was
- Trigger: an enemy move with 2+ water · Payoff: round guard + kills
- Stars: 3★ mired enemy (weaken) · 5★ keeps a third of the water · 6★ breaks the dam below 40%
- Synergies: Enemy moves; anti-burst; with oskar · Counterplay: an enemy moving every round keeps it empty
- Value: see design/SIGNATURES.md · Status: implemented, checked · text trimmed after audit

### cuthred — Last Rites, Gravedigger Captain · reach · Rare
- Fantasy: Gravedigger who would rather do the killing.
- Old: Barrow Oath: rally 0.2 for 3r + guard 0.12 (T.low(.5))
- New: **Last Rites** (Executioner) — his losses mark the enemy; at 3+ marks (anyone's) he spends them all in a killing blow
- Trigger: losses → marks; 3 marks · Payoff: mark-scaled kills
- Stars: 3★ big rites cheer · 5★ below a quarter: double marks, 1-mark rites · 6★ rites leave exposure
- Synergies: Marks: wynn, osric, hrothgar, hildegyth, aelfric feed him · Counterplay: no marks, no rites
- Value: see design/SIGNATURES.md · Status: implemented, checked

### aethelwyn — Ring of Burhs, Lady of the Burhs · reach · Rare
- Fantasy: Built a ring of burhs the raiders never broke.
- Old: Raise the Burh: guard 0.32 for 3r + mend 0.06 (T.open)
- New: **Ring of Burhs** (Shelter) — each of her three largest lines has a burh: a sheltered line takes less than its share of each round, and the burh soaks the rest
- Trigger: any round the enemy focuses a line · Payoff: anti-focus: losses spread evenly; burhs absorb
- Stars: 3★ falling burhs send a garrison of that line · 5★ quiet rounds rebuild a burh · 6★ the most-hit burh never falls, and the enemy is exposed while it stands
- Synergies: Counters type-advantage armies and focus kits; garrisons feed temps · Counterplay: even attackers barely touch the burhs
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### wystan — The Poacher's Map, Poacher Turned Ranger · reach · Rare
- Fantasy: Poacher who knows where every store is hidden.
- Old: Poacher's Snare: burst 0.55 + rally 0.08 (T.open)
- New: **The Poacher's Map** (Stores) — their opening move is held before the battle; each quarter of their host lost raids a store
- Trigger: battle start; enemy crossing 75/50/25% · Payoff: a held opener; their best boon, or food that raises his fallen
- Stars: 3★ his host ignores fatigue · 5★ each raid leaves them weaker 2 rounds · 6★ below 10%, their last troops start to desert
- Synergies: Anti-opener; theft with a fallback; thresholds · Counterplay: no opener and no boons leaves only the food
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### brihtric — The Nine Halls, Lord of the Ninefold Hall · reach · Epic
- Fantasy: Lord of nine halls with a long grudge against the Vharr.
- Old: Ninefold Charge: burst 0.85 + rally 0.14 (T.open)
- New: **The Nine Halls** (Procession) — nine halls charge one per round in fixed order, each with its own trick; the ninth can end the battle
- Trigger: one per round; extra on enemy moves (3★) and partner signatures (5★) · Payoff: spears, horns, hounds, shields, axes, mead, smoke, wolves, kings
- Stars: 3★ enemy moves bring the next hall · 5★ partner signatures too; vs Vharr the king's hall needs 60% · 6★ the procession repeats
- Synergies: Timing builds around hall numbers; vs any Vharr commander every hall doubles · Counterplay: long battles outlast the procession before 6★
- Value: see design/SIGNATURES.md · Status: implemented, checked · text trimmed after audit

### eormen — The Hearth Undying, Keeper of the Ember Hearth · reach · Epic
- Fantasy: Keeper of the hearth that has never gone out.
- Old: Hearth Undying: mend 0.16 + guard 0.14 (T.low(.5))
- New: **The Hearth Undying** (Fuel) — ally moves fuel a hearth that shields the host; it burns down, and going out hurts
- Trigger: ally moves; burns 1 per round · Payoff: fuel-scaled guard
- Stars: 3★ heavy losses add fuel · 5★ bank at full: raise · 6★ never below 3; moves at full blaze strike
- Synergies: Move-spam partners (ealdred, saewynn, brihtric) · Counterplay: quiet partners let it go out
- Value: see design/SIGNATURES.md · Status: implemented, checked

### ragnvald — Two Coasts, Raider of the Grey Coast · reach · Epic
- Fantasy: Raided every coast, then came home to defend his own.
- Old: Longship Landing: burst 0.8 + weaken 0.14 (T.open)
- New: **Two Coasts** (Raider/Defender) — attacking he takes deserting thralls; defending he smothers their first moves and his first rounds cost less
- Trigger: side of the battle · Payoff: turncoats / smother + guard
- Stars: 3★ thralls sold off as they leave: his nerve up, theirs down · 5★ burn the longships below 40%: a last haul of thralls and a 3-round rally · 6★ raider's first round costs less; defender takes thralls too
- Synergies: Turncoats (eadgyth's torches, aldwyn's ferry); attack vs defense changes his job · Counterplay: turn cap shared
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### wynflaed — Agents in Every Hall, Spymistress of the Crown · reach · Epic
- Fantasy: Spymistress who knew their plan before they did.
- Old: Whispers at Court: weaken 0.24 for 3r + rally 0.12 (T.open)
- New: **Agents in Every Hall** (Sabotage) — enemy timed moves that come due are sabotaged and land on their own weakest line; the third lays their plan bare
- Trigger: an enemy timed move due (up to 6) · Payoff: self-inflicted kills; the third: marks + exposure
- Stars: 3★ each sabotage shakes · 5★ each leaves them weaker 2 rounds · 6★ the turned move also hits their strongest line
- Synergies: Anti-ability; marks for cuthred; composition · Counterplay: enemies with only threshold moves
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### oswin — Not One Step Back, Last of the Old Guard · reach · Epic
- Fantasy: Forty years without taking a step back.
- Old: The Old Guard: guard 0.36 for 3r + rally 0.14 (T.low(.6))
- New: **Not One Step Back** (Unbowed) — his host cannot rout: at broken morale it bleeds instead of fleeing; the old guard grows stronger each round
- Trigger: morale 0; round 4 onward · Payoff: no rout; veterancy strikes
- Stars: 3★ marks while outnumbered · 5★ bleeding rounds hit hard · 6★ below 15%, cannot be ended and keeps killing
- Synergies: Duration (wystan, sigeweard); anti-synergy with thurstan · Counterplay: bleeding kills him slowly
- Value: see design/SIGNATURES.md · Status: implemented, checked

### hildegyth — The Raven's Due, Shieldmaiden of the Fells · reach · Epic
- Fantasy: The ravens follow her; it is worth it to them.
- Old: Raven's Due: burst 0.7 + rally 0.16 (T.low(.5))
- New: **The Raven's Due** (Carrion) — ravens gather from every death on both sides and descend to harry a wavering enemy or to let her avenge
- Trigger: 6 ravens (6★ storm at 12) · Payoff: shake + marks, or a delayed avenging blow
- Stars: 3★ descents smother · 5★ faster below half · 6★ raven-storm
- Synergies: Fallen + morale; bloody pairs (oswin, eadgyth); marks for cuthred · Counterplay: bloodless fights
- Value: see design/SIGNATURES.md · Status: implemented, checked · text trimmed after audit

### ealdred — The Chronicle Read Aloud, Chronicler of the Reach · reach · Epic
- Fantasy: Chronicler whose commanders read his chronicle and learn.
- Old: The Chronicle: rally 0.18 for 3r + mend 0.08 (T.open)
- New: **The Chronicle Read Aloud** (Replay) — after enough ally moves, every different ordinary move his side made is done again
- Trigger: 4 ally moves (5★ again after 6) · Payoff: mass re-fire + last 2 signatures at half
- Stars: 3★ every deed retold marks the enemy · 5★ second reading · 6★ after a reading every ally move strikes
- Synergies: Talent-move-heavy partners; marks for cuthred · Counterplay: few-move partners never fill the page
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### aelfric — The First Spear, First Spear of the Reach · reach · Legendary
- Fantasy: The first spear raised in every battle the Reach has won.
- Old: First Light: burst 1.0 + guard 0.2 (T.open)
- New: **The First Spear** (Initiative) — a duel for the initiative; holding it, every ally move strikes harder and the enemy is marked; it can be lost and seized back
- Trigger: round 1 duel; lost on a worse round; re-duel every 2 rounds · Payoff: momentum strikes + marks
- Stars: 3★ seizing lands the spear (kill + shake) · 5★ 2 safe rounds after seizing · 6★ 5 rounds held breaks their nerve
- Synergies: Moves + marks (cuthred) · Counterplay: strong leaders; one bad round loses it
- Value: see design/SIGNATURES.md · Status: implemented, checked · redesigned after audit

### eadgyth — The Isle Still Burns, The Ember Queen · reach · Legendary
- Fantasy: Queen of an isle that burned; she carries the fire.
- Old: Queen's Pyre: burst 0.95 + weaken 0.2 (T.r(2))
- New: **The Isle Still Burns** (Mirror Fire) — her losses burn the enemy in turn; temporaries leaving her side go up as torches
- Trigger: each round's losses; departing pools · Payoff: mirror kills; Queen of Cinders below 40%
- Stars: 3★ hotter torches + marks · 5★ Queen of Cinders: double mirror + weaken · 6★ a tenth of her host to the pyre
- Synergies: Temps (eadmund, sigrun, aldwyn, ragnvald); sacrifice (aelfgifu 6★ returns half) · Counterplay: clean wins give her little to burn
- Value: see design/SIGNATURES.md · Status: implemented, checked · text trimmed after audit

### sigeweard — Thirty Winters, The Warden Who Stayed · reach · Legendary
- Fantasy: Kept the great gate shut for thirty winters.
- Old: The Gate That Stayed: guard 0.42 for 4r + rally 0.16 (T.open)
- New: **Thirty Winters** (Siege Arc) — the battle opens with the gate shut (stall) while winters wear the enemy down; then one great sally
- Trigger: shut from round 1; opens when their morale fails or after 6 winters · Payoff: stored winters as one strike + shake
- Stars: 3★ cannot be ended while shut, no fatigue · 5★ shuts again below 40% · 6★ every delayed effect comes out with the sally
- Synergies: Duration (wystan, oswin), delays (6★); anti-synergy with thurstan · Counterplay: burst through the stall
- Value: see design/SIGNATURES.md · Status: implemented, checked · text trimmed after audit

### aethelric — The Unmapped Road, Lord of the Long Roads · reach · Legendary
- Fantasy: Rode every road in the Reach, including the unmapped ones.
- Old: Long Roads: rally 0.24 for 3r + burst 0.5 (T.open)
- New: **The Unmapped Road** (Flank Arrival) — his riders leave the fight for 3 rounds (untouchable, not fighting) and come out of the enemy's rear
- Trigger: rounds 1-3 away, arrival round 4 · Payoff: rider-scaled kill, exposure, shake
- Stars: 3★ arrival smothers 2 · 5★ every ally delay arrives with him · 6★ rides the road twice
- Synergies: Delays (5★); rider armies; dodges burst openers · Counterplay: the front line carries rounds 1-3 alone
- Value: see design/SIGNATURES.md · Status: implemented, checked · text trimmed after audit

## Engine requests

- `tools/kitcheck.js`: the partner rotation `PARTNERS[battles % 5]` stalls when the kit under test is itself a partner (wynn, ysolde, corvin, oskar).
- `K.later` logging and capture targeting: solved by the engine changes.
- A way to tell which enemy line dealt a round's kills would let maren's canopy and hrothgar's lost edge be exact instead of approximated by the enemy's line shares.
