# Sylvan Concord: signature kits

Kit file: `sigkits/sylvan.js` (37 kits). Values from `tools/kitcheck.js value=1` (leader at 3★ / 6★, level 30, partner Wynn, mixed army vs camp).
The faction's themes: prepared ground (hedges, thorns, rings, fords), beasts and spirits (summons), curses and poison (hexes),
bardic satire (morale), geasa (taboos with real downsides), seasons and regrowth (long battles, delays).

Currency spread: delays (caerwyn, bryn, bedwyr, dyfrig, emrys, blodwen, tegid, oisin, tadhg), openers (rhian, gwilym, niall, deirdre,
gruffydd, niamh, brannoc, cerys, gwenhwyfar), marks (tegid, seren, gwilym, gwenllian, rhian, cernach, brannoc, cerys, gruffydd, eithne),
hexes (eithne, blodwen, caerwyn, maelona, aranrhod, saoirse), fallen/sacrifice (caerwyn, branwen, emrhys, cadoc), temporary troops
(niamh, cernach, brannoc, aoife, ffion, gwenhwyfar; niall is anti-summon), moves (iolo, cadwgan, gwenhwyfar, cadoc), morale (iolo, brannoc,
cadwgan, aoife, cadoc), boons (saoirse, aranrhod, tadhg, niall), partner acts (morwen, branwen, gwenhwyfar).

## Commons

### rhian — Rhian Glas, Hedgewarden · sylvan · Common
- Fantasy: keeps the hedgerows, and everyone who hides behind them.
- Old: Hedge Snare: weaken + mend on round 2
- New: **Behind the Hedgerow** (Shelter) — an opening hedge swallows kills aimed at her archers and spills the rest onto her spears
- Trigger: opening; hedge has hit points (10% of host) · Payoff: archers survive; torn hedge springs snares
- Stars: 3★ torn hedge springs snares (losses + weaken) · 5★ hedge regrows once · 6★ every round it takes blows marks the enemy
- Synergies: archer armies, opener re-firers (re-laying refills the hedge), mark spenders · Counterplay: archer-light armies gain little; heavy burst tears it fast
- Value: 3★ +12.4% · 6★ +17.6% · fired in 100% · Status: implemented, checked

### cian — Cian Mac Dara, Oakspear · sylvan · Common
- Fantasy: carved his first spear from a lightning-split oak; stakes it on one round.
- Old: Oakroot Stand: guard + rally below 60%
- New: **Wager of Spears** (Wager) — round 2 is a wager: the side that kills more that round takes the other's best move (captured 3 rounds, fires once for the winner)
- Trigger: a one-round kill race · Payoff: move theft both ways; losing hands his best move to them
- Stars: 3★ double or nothing (a lost wager is re-staked next round for 6 rounds) · 5★ direct losses dealt in the wager round count toward the race (strike counter) · 6★ a won wager keeps their move for the battle
- Synergies: burst and direct-hit partners on round 2 · Counterplay: a strong enemy opening wins the race; foes with no moves only falter
- Value (values.js, n=30, partner sig off): 3★ camp +6.5% (horde +7.0, archers +5.5, warlord +7.9, city +6.5) · 6★ +8.4% · 1★ +6.0% · Status: redesigned after audit (was a captain duel, group E), implemented, checked
### bedwyr — Bedwyr Mossback, Hedge Layer · sylvan · Common
- Fantasy: hedges so thick that cattle, wolves and armies all go round.
- Old: Living Hedge: opening guard + weaken
- New: **All Go Round** (Deferral) — a third of each round's losses is held back and lands two rounds later; what's pending at the end never lands
- Trigger: every round · Payoff: short battles shed losses outright; morale damage is spread out
- Stars: 3★ late arrivals come tangled (enemy weakened that round) · 5★ late waves are lost while the enemy is below 40% · 6★ each arrival pushes the enemy's delays back
- Synergies: burst finishers that end fights early; delayFoe kits. Anti-synergy: hasteners (Bryn) and amplifiers on his side make the debt come sooner and bigger · Counterplay: long grinding fights collect the whole debt
- Value: 3★ +5.5% · 6★ +8.4% · fired in 100% · Status: implemented, checked

### morwen — Morwen Hazelcroft, Hazel Gatherer · sylvan · Common
- Fantasy: knows every mushroom ring for twenty miles, and what the fair folk will pay.
- Old: Hazel Wands: mend + rally below 55%
- New: **The Mushroom Ring** (Bargain) — every third round she gives a few of her own to a fairy ring; four times as many enemies are led astray and fight for her for 2 rounds
- Trigger: rounds 3, 6, 9 · Payoff: a sacrifice-for-turncoats bargain (a Common sacrifice producer)
- Stars: 3★ the led-astray desert rather than go home · 5★ any sacrifice on her side is paid for too (sacrifice consumer) · 6★ turncoats on her side are offered before her own
- Synergies: sacrifice consumers (Emrhys 5★ refill, other factions' blood kits), Niamh roots the strays, Cernach 5★ counts them as herd. Anti-synergy: Niall · Counterplay: Cadoc-style turn-back counters
- Value (values.js): 3★ camp +5.1% (horde +4.1, archers +5.5, warlord +6.0, city +6.5) · 6★ +5.5% · 1★ +0.9% · Status: redesigned after audit (was partner re-fire, group T), implemented, checked
### tegid — Tegid Otterbank, River Scout · sylvan · Common
- Fantasy: swims the rivers behind the lines and finds the ones nobody has touched.
- Old: Otter Path: opening rally + burst
- New: **The Otter Finds the Quiet Ones** (Seeker) — each round the enemy line that lost the smallest share is found, and next round her side's kills on it are a third larger
- Trigger: uneven damage across enemy lines · Payoff: rewards spreading blows; evens out lopsided fights
- Stars: 3★ each new find marks · 5★ a second otter finds the second-quietest line · 6★ a line found 3 rounds running is flooded (line losses)
- Synergies: Seren's spill, Cerys's focus (they pull opposite ways: a deliberate tension), mark spenders · Counterplay: one-line armies
- Value (values.js): 3★ camp +3.2% (horde +5.1, archers +4.1, warlord +3.2, city +3.2) · 6★ +4.6% · 1★ +4.1% · Status: redesigned after audit (was foresee-and-brace, group D), implemented, checked
### eithne — Eithne Bramblewick, Thornwitch's Apprentice · sylvan · Common
- Fantasy: only an apprentice; the brambles do not seem to know that.
- Old: Bramble Curse: weaken + burst
- New: **Brambles Answer** (Echo-hex) — every hex her side lays brings a second, longer bramble hex of the same kind
- Trigger: allied hexes (kits and weaken abilities), once a round; own curse every other round · Payoff: hex counts double for hex-feeders
- Stars: 3★ brambles mark · 5★ 3+ hexes on the enemy draws blood · 6★ curses on her side are thrown back
- Synergies: hexers and hex consumers (Caerwyn's frost harvest, Blodwen's 6★ sickness feeds her) · Counterplay: cleansers; alone she is a small curser
- Value: 3★ +4.6% · 6★ +6.0% · fired in 100% · partner-dependent · Status: implemented, checked

### cadoc — Cadoc Barrowsong, Barrow Watcher · sylvan · Common
- Fantasy: watches the barrows so the dead stay down and the living stay out.
- Old: Barrow Ward: guard + mend on a heavy round
- New: **The Dead Stay Down** (Warden) — enemy raises and summons are struck back down; turned troops are turned back; past 15% enemy losses every enemy move costs them morale
- Trigger: enemy raise/summon/turn events; enemy losses · Payoff: hard counter to necromancers, summoners and turncoat kits
- Stars: 3★ enemy healing moves answered too · 5★ each laying-to-rest shakes them · 6★ grave-goods: each rising laid down makes his host strike harder next round (redesigned after audit: off the rout crutch; barrow-fear also bleeds morale each round: 3★ camp +6.0%, 6★ +9.4%)
- Synergies: morale breakers · Counterplay: plain armies only feel the barrow-fear
- Value: 3★ +3.2% · 6★ +11.9% · fired in 100% · niche counter (vs summon/raise kits far higher) · Status: implemented, checked

## Uncommons

### caerwyn — Caerwyn Dôl, Spring Warden · sylvan · Uncommon
- Fantasy: speaks to the first buds of spring; they answer in harvests.
- Old: Spring Rain: mend + guard below 50%
- New: **Sown in Spring** (Harvest) — part of every round's losses is sown; the harvest on round 6 raises them (a pending effect)
- Trigger: losses sow; round 6 reaps · Payoff: a big rising mid-battle; if the battle ends first, nothing
- Stars: 3★ each enemy hex at harvest grows the crop · 5★ a second sowing · 6★ cuttings: temporary troops on her side that leave are sown too (redesigned after audit: off the rout crutch; measures like 3★ without summons)
- Synergies: hasteners (Bryn brings harvest early), amplifiers, hexers (Eithne) · Counterplay: quick routs; delayFoe can't touch it but smothers on the reap can
- Value: 3★ +13.9% · 6★ +19.7% · fired in 62% · Status: implemented, checked

### aoife — Aoife Ní Cheallaigh, Harvest Keeper · sylvan · Uncommon
- Fantasy: counts the Concord's granaries the way others count blessings, and takes the tithe.
- Old: Harvest Home: mend + rally below 60%
- New: **The Tithe Barn** (Tally) — tallies every strike by her side (her own aside) and every round her side kills more; each third tally lands again as losses on their largest line
- Trigger: strike events (a strike counter) · Payoff: rhythmic line hits that scale with how often her side strikes
- Stars: 3★ a lean year (2 rounds with no tally) she gives a few of her own to the barn for two tallies (Uncommon sacrifice producer) · 5★ tithes cost them morale · 6★ the ninth tally hits every line
- Synergies: strike-heavy partners (Gruffydd, Cernach, Fionn, any burst kit), sacrifice consumers · Counterplay: a partner who never strikes
- Value (values.js, partner sig off): 3★ camp +3.7% (horde +3.2, archers +3.7, warlord +3.7, city +2.3) · 6★ +4.6% · 1★ +2.3% · far higher with a striking partner · Status: redesigned after audit (§2 stat-in-costume; the suggested lend-and-collect was too close to wander's Unpaid Debt), implemented, checked
### bryn — Bryn Llewellyn, Hillrunner · sylvan · Uncommon
- Fantasy: outran a storm across the hills, then raced it back.
- Old: Hillrunner's Flank: burst + weaken on round 3
- New: **Storm Over the Proud** (Storm) — every 4th round a storm breaks on whichever side has higher morale; the round before, she gives up morale so it finds them
- Trigger: the morale race before each storm · Payoff: losses and fear on the enemy, at a morale cost to her
- Stars: 3★ the storm grows each round her morale sits below theirs · 5★ the morale she gave up returns after it passes · 6★ a storm that would hit her lands on them at half
- Synergies: tension with morale kits: her own cheerers (Iolo) make her pay more; enemy shakers (Brannoc, Cadoc) can turn the storm onto her · Counterplay: drop your own morale before the storm
- Value (values.js): 3★ camp +6.5% (horde +8.9, archers +6.5, warlord +2.3, city +8.4) · 6★ +7.0% · 1★ +3.7% · Status: redesigned after audit (was a haste kit, group I), implemented, checked
### gwenllian — Gwenllian Ferncloak, Fern Ranger · sylvan · Uncommon
- Fantasy: lies hidden in the ferns for days to catch a marauder band.
- Old: Fern Cloak Ambush: opening burst
- New: **Days in the Ferns** (Ambush) — hidden until the enemy commits a move; the longer she waits, the bigger the ambush
- Trigger: the round after an enemy move (or round 6) · Payoff: losses + fear scaled by rounds waited
- Stars: 3★ the ambushed are marked per round waited · 5★ hides again once · 6★ each enemy move seen while hidden marks them (redesigned after audit: off the cleanse crutch)
- Synergies: mark spenders; enemies that move early are punished · Counterplay: foes that move at once spring her early and small
- Value: 3★ +6.0% · 6★ +11.4% · fired in 100% · Status: implemented, checked

### iolo — Iolo Harpstring, War Bard · sylvan · Uncommon
- Fantasy: his harp has been heard over the noise of eleven battles.
- Old: Song of the Long Fight: opening rally + mend
- New: **Song of Eleven Battles** (Verses) — verses from rounds and allied moves; refrains cheer when behind in morale and turn to satire (enemy morale) when ahead
- Trigger: 4 / 8 / 11 verses · Payoff: morale swings; at 11 the host cannot rout once
- Stars: 3★ satire captures their strongest move for 2 rounds (redesigned after audit: off the smother crutch) · 5★ enemy moves add verses · 6★ endless refrains past 11
- Synergies: move-heavy partners (Eithne, Gwilym's thorns, Emrys' seeds), rout-pressure kits (Brannoc) · Counterplay: quiet sides sing slowly
- Value: 3★ +6.0% · 6★ +11.9% · fired in 100% · Status: implemented, checked

### niall — Niall Stagrunner, Stag Rider · sylvan · Uncommon
- Fantasy: rides a white stag that will not let anyone else near.
- Old: Stag Leap: opening burst + rally
- New: **Over Their Shields** (Shieldbreaker) — after every enemy guard move, the stag leaps: their guard counts for nothing for a round. Taboo: no leap while temporary troops stand with him
- Trigger: enemy guard moves; opening · Payoff: hard counter to shieldwall foes
- Stars: 3★ leaps every third round anyway · 5★ leaps spend marks · 6★ curses slide off while alone
- Synergies: mark producers. Anti-synergy: every summoner (Niamh, Cernach, Brannoc) · Counterplay: summon onto his side; foes without guards
- Value: 3★ +7.5% · 6★ +10.9% · fired in 100% · Status: implemented, checked

### ffion — Ffion Honeycomb, Beekeeper of the Concord · sylvan · Uncommon
- Fantasy: her honey heals wounds; her bees cause them.
- Old: Honey Salve: mend + weaken below 55%
- New: **Kick the Hive** (Swarm) — the hive fills each round; a heavy round kicks it (swarm: losses + exposure by hive size); a full hive pours honey (heal)
- Trigger: heavy round vs patience · Payoff: the enemy chooses between stinging and healing her
- Stars: 3★ swarm marks · 5★ honey cleanses and cheers · 6★ a kicked hive leaves a swarm (summon)
- Synergies: expose consumers, burst partners striking into exposure · Counterplay: steady small damage feeds honey, not bees
- Value: 3★ +5.1% · 6★ +11.9% · fired in 74% · Status: implemented, checked

### dyfrig — Dyfrig Oakenshaw, Woodcutter Engineer · sylvan · Uncommon
- Fantasy: drops a tree exactly where he wants it; usually on a gate.
- Old: Felled Oak: burst + weaken on round 3
- New: **Timber!** (Felling) — three trees, each felled over 3 rounds onto the enemy's largest line; against a city the first breaks the gate (lasting exposure)
- Trigger: pending fellings · Payoff: line hits; anti-city
- Stars: 3★ the trunk weakens them · 5★ a heavy round drops the tree at once · 6★ two trees at a time
- Synergies: hasteners, amplifiers, city assaults · Counterplay: quick routs before trees land; delayFoe
- Value: 3★ +7.9% · 6★ +20.8% · fired in 96% · Status: implemented, checked

### saoirlaith — Saorlaith Riverlark, Ford Warden · sylvan · Uncommon
- Fantasy: held the ford at Afon Llwyd for a day and a night; no horse reaches her spears in the water. (The id is spelled `saoirlaith`; renaming ids would break saves.)
- Old: Hold the Ford: opening guard + rally
- New: **Ford Spears** (Anti-cavalry) — enemy riders cannot hit her spears: those kills go to her other lines, each turned charge costs them riders, and with only spears the charge is wasted
- Trigger: enemy rider share · Payoff: a rule change for spear armies vs cavalry
- Stars: 3★ riders that miss tire their whole host for a round · 5★ siege can't reach the ford either · 6★ a day and a night: at round 12 with 40% left, the enemy yields
- Synergies: spear-heavy armies, long fights for the 6★ dawn · Counterplay: no riders, no effect (archer foes: 0%)
- Value (values.js): 3★ camp +8.4% (horde +10.4, archers 0, warlord +7.5, city +7.9) · 6★ +11.9% · 1★ +1.8% · Status: redesigned after audit (was a slowing current, group AE and §2), implemented, checked
## Rares

### saoirse — Saoirse Mac Brannagh, Free Arrow · sylvan · Rare
- Fantasy: refused three crowns; kept one bow.
- Old: Free Arrow: burst + guard on a kill
- New: **Three Crowns Refused** (Refusal) — the first three boons laid on her host are refused and loosed as arrows worth what they would have given
- Trigger: any boon on her side, partner's included · Payoff: boons converted to direct losses; anti-synergy with buffers by design
- Stars: 3★ each arrow (into their largest line) marks twice · 5★ unbound after three: later boons are kept and still loose a small arrow · 6★ a refused crown also lends her partner strength for 2 rounds (redesigned after audit: tiers off the steal/cleanse/smother crutches) · 3★ value camp +3.7%
- Synergies: partners whose boons are small but frequent; vs buff-heavy enemies · Counterplay: partners with one huge timed buff lose it
- Value: 3★ +7.5% · 6★ +9.9% · fired in 100% · Status: implemented, checked

### gwilym — Gwilym ap Rhys, Thornwall · sylvan · Rare
- Fantasy: grew a wall of thorn around a village in a single night.
- Old: Thornwall: opening guard + weaken
- New: **Thornwall Overnight** (Thorns) — an opening wall grows a layer a round; enemy losses each round mirror his own, more per layer
- Trigger: his losses × layers · Payoff: reflected damage; rider-heavy foes strip layers
- Stars: 3★ marks · 5★ full wall closes on riders · 6★ enemy moves against a full wall bleed them
- Synergies: tanks and duration (Cadwgan, Tadhg), marks spenders, opener re-firers · Counterplay: cavalry; burst-first-then-stop
- Value: 3★ +12.4% · 6★ +17.6% · fired in 100% · Status: implemented, checked

### cadwgan — Cadwgan Ironbark, Chief of the Oak Clans · sylvan · Rare
- Fantasy: tough as ironbark and about as easy to move; a slow oak that grows rings.
- Old: Ironbark: opening guard + rally
- New: **Growth Rings** (Slow Oak) — he moves only on even rounds; odd rounds are bark (both sides' blows on him 15% softer); each ring (enemy moves, curses, time) makes his move strike every enemy line harder
- Trigger: alternating rounds; rings from what he weathers · Payoff: an all-line blow that grows through the battle
- Stars: 3★ a hard round grows two rings · 5★ bark rounds stop slowing his own blows · 6★ at 12 rings each strike round captures their best move for 2 rounds
- Synergies: long fights, move-heavy enemies (more rings) · Counterplay: quick routs; quiet foes
- Value (values.js): 3★ camp +10.4% (horde +5.5, archers +4.6, warlord +10.4, city +8.4) · 6★ +18.1% · 1★ +3.7% · Status: redesigned after audit (was fear banked into a strike, group AC), implemented, checked
### blodwen — Blodwen Foxglove, Herbalist of the Deep Wood · sylvan · Rare
- Fantasy: every remedy in the Deep Wood is hers; so is every poison.
- Old: Foxglove Draught: mend + weaken
- New: **Foxglove** (Poison) — a slow dose grows each round it waits, then lands; curses on her host are cured into risings
- Trigger: dose cycle (3 rounds); hexes on her side · Payoff: delayed growing damage; hex counter
- Stars: 3★ overdose doubles on exposed foes · 5★ cured curses go into the dose · 6★ the waiting dose weakens them (feeds Eithne)
- Synergies: exposers (Ffion, Cernach's boar, Maelona's autumn), amplifiers · Counterplay: short battles; enemy delayFoe
- Value: 3★ +5.1% · 6★ +5.5% · fired in 100% · Status: implemented, checked

### fionn — Fionn Swiftwater, Salmon Leap Skirmisher · sylvan · Rare
- Fantasy: leaps the waterfalls like the salmon he is named for.
- Old: Salmon Leap: opening burst + rally
- New: **Against the Current** (Comeback) — gathers leaps in losing rounds; the first winning round he leaps behind them
- Trigger: momentum turning · Payoff: losses scaled by bad rounds gathered
- Stars: 3★ the leap lands on their larger rear line, archers or engines (redesigned after audit: off the smother crutch) · 5★ tastes the enemy's best move and fires it as his own (replication) · 6★ big leaps land twice
- Synergies: tanks that turn a fight; anti-synergy with stompers · Counterplay: never let the current turn
- Value: 3★ +6.0% · 6★ +11.9% · fired in 25% (comeback niche) · Status: implemented, checked

### deirdre — Deirdre Mistveil, Mist Caller · sylvan · Rare
- Fantasy: calls the mist; it has never failed to come.
- Old: Calling the Mist: opening guard + weaken
- New: **Grey Confusion** (Mist) — four rounds of mist; each enemy move fired in it has an even chance to go astray: a burst hits less, a boon lands on her host, a curse on theirs
- Trigger: enemy moves inside the mist · Payoff: their moves misfire; the lifting brings a strike
- Stars: 3★ stray moves also turn a few enemies around for a round · 5★ her side's delays grow when it lifts · 6★ the mist returns below 40%
- Synergies: opener re-firers (another mist), delay kits · Counterplay: hold moves until the mist lifts
- Value (values.js): 3★ camp +8.9% (horde +9.4, archers +6.0, warlord +5.1, city +5.1) · 6★ +9.9% · 1★ +7.5% · Status: redesigned after audit (was hide-the-host mist, group X), implemented, checked
### gruffydd — Gruffydd Hillhammer, Lord of the High Cantref · sylvan · Rare
- Fantasy: his riders come down the mountain faster than water.
- Old: Down from the Hills: opening burst + rally
- New: **Down Like Water** (Cascade) — mounted openings smother the enemy's first move; then the flood strikes each enemy line in turn
- Trigger: opening (needs 25% riders); rounds 2-5 · Payoff: anti-opener plus a four-round cascade
- Stars: 3★ marks each line · 5★ second cascade below 50 enemy morale · 6★ outnumbered lines struck twice
- Synergies: rider armies; counter to opener kits (Anastasia, camps' pits) · Counterplay: few lines on the foe shorten the cascade
- Value: 3★ +13.9% · 6★ +17.6% · fired in 100% · Status: implemented, checked

### seren — Seren Starfall, Night Archer · sylvan · Rare
- Fantasy: shoots by starlight; has never needed more.
- Old: Falling Star: periodic burst + weaken
- New: **Named by the Stars** (Stars) — a star each round on their largest unnamed line; at 3 stars the line is named, and half of every kill it takes spills onto its neighbours
- Trigger: stars pinned per line · Payoff: lasting splash damage from round 3
- Stars: 3★ the naming star falls (line losses) · 5★ each naming marks twice · 6★ with two lines named, spill reaches every line
- Synergies: Cerys and Gruffydd line kits, mixed enemy armies · Counterplay: few-line armies (horde with two lines measures low)
- Value (values.js): 3★ camp +8.9% (horde +2.3, archers +13.4, warlord +8.9, city +8.9) · 6★ +10.4% · 1★ +6.0% · Status: redesigned after audit (was banked volley on a beat, group J), implemented, checked
### emrhys — Emrhys Wellkeeper, Keeper of the Sacred Well · sylvan · Rare
- Fantasy: the sacred well has never run dry; he makes sure of it.
- Old: Sacred Well: mend + guard
- New: **The Well That Never Runs Dry** (Offering) — three draws heal heavy rounds; when dry he sacrifices his own to refill it; hexes foul the water
- Trigger: heavy rounds; dry well · Payoff: steady healing; sacrifice events for blood-pact partners
- Stars: 3★ offerings shake the enemy · 5★ partner sacrifices refill · 6★ each offering wakes well-wardens, twice as many as were offered, for 2 rounds (redesigned after audit: off the rout crutch; 6★ +14.4%)
- Synergies: sacrifice consumers (other factions), sacrificers on his side · Counterplay: hexers poison the well
- Value: 3★ +10.9% · 6★ +18.6% · fired in 97% · Status: implemented, checked

## Epics

### niamh — Niamh of the Thousand Oaks, Forest Queen · sylvan · Epic
- Fantasy: every oak in the Concord answers to her.
- Old: Thousand Oaks: opening guard + burst
- New: **Every Oak Answers** (Grove) — opening oak-guards; any summoned company on her side takes root and stays 2 rounds longer
- Trigger: pools about to leave · Payoff: extends every summoner's troops
- Stars: 3★ rooted troops fall on the enemy as they go · 5★ the Thousand Oaks below half · 6★ partner summons are echoed at half
- Synergies: summoners (Cernach, Brannoc, Ffion 6★, other factions) · Counterplay: Niall hates her; anti-summon (Cadoc) punishes
- Value: 3★ +7.9% · 6★ +12.4% · fired in 100% · Status: implemented, checked

### emrys — Emrys Tanglewood, Root Sage · sylvan · Epic
- Fantasy: his engines are grown, not built; he roots them in whatever the enemy raises.
- Old: Root and Branch: weaken + burst
- New: **Seeds in Their Boons** (Rooting) — every enemy boon is rooted, and when it ends or is taken it sprouts as losses for them; against boonless foes he plants seed engines
- Trigger: enemy boons expiring · Payoff: their buffs become his damage
- Stars: 3★ while 2+ of their boons are rooted, their strongest move is captured · 5★ his own side's boons root and sprout at half · 6★ a sprout on a twice-hexed enemy plants a new seed
- Synergies: thieves on his side end boons early (sprout sooner), hexers (6★) · Counterplay: boonless foes reduce him to slow seeds
- Value (values.js): 3★ camp +3.2% (horde +5.5, archers +2.3, warlord +4.6, city +2.7) · 6★ +5.1% · 1★ +2.3% · Status: redesigned after audit (was periodic delayed strikes, group AF; 3★ text no longer repeats the base), implemented, checked
### maelona — Maelona Greenmantle, High Druid of the Concord · sylvan · Epic
- Fantasy: the oldest druid; the forest leans toward her.
- Old: Green Mantle: mend + rally
- New: **The Turning Year** (Seasons) — three-round seasons: spring raises, summer strikes, autumn exposes, winter shields/tires/rests; the forest leans once (summer lingers if ahead, spring returns if behind)
- Trigger: the calendar · Payoff: a battle with a rhythm both sides can read
- Stars: 3★ curses fall like leaves at each turning · 5★ hibernation: in winter part of her host withdraws, safe, and returns in spring (redesigned after audit; short text shortened; summer and spring raised: 3★ camp +2.3%) · 6★ each spring raises more
- Synergies: long-battle kits, delay kits · Counterplay: finish before summer, or ride out winter
- Value: 3★ +8.9% · 6★ +10.4% · fired in 100% · Status: implemented, checked

### brannoc — Brannoc Wildhunt, Master of the Wild Hunt · sylvan · Epic
- Fantasy: leads the Wild Hunt on stormy nights; marauders hear the horns and run.
- Old: The Wild Hunt: opening burst + weaken
- New: **The Wild Hunt** (Hunt) — opening horns (camps most); below 55 enemy morale the Hunt rides (summon) and runs down stragglers each round
- Trigger: enemy morale · Payoff: pursuit damage while they waver
- Stars: 3★ quarry marks · 5★ run-down join the Hunt · 6★ no morale rest while it rides
- Synergies: morale breakers (Iolo satire, Cadoc fear), Niamh roots the Hunt · Counterplay: morale-steady foes; Cadoc-like anti-summon
- Value: 3★ +11.4% · 6★ +22.4% · fired in 100% · Status: implemented, checked

### aranrhod — Aranrhod Silverwheel, Lady of the Silver Wheel · sylvan · Epic
- Fantasy: her silver wheel turns the fates of battles.
- Old: Silver Wheel: opening weaken + rally
- New: **The Silver Wheel Turns** (Reversal) — when behind (or on round 4) the enemy's boons become hers and her curses become theirs; fortune sours on them
- Trigger: falling behind · Payoff: a reversal moment
- Stars: 3★ morale swaps if hers is lower · 5★ the wheel turns again (she may hold it once if ahead) · 6★ pins their best move until the next turn
- Synergies: hex-heavy enemies, buff-heavy enemies; Iolo/Brannoc on the swapped morale · Counterplay: foes without boons; leading early so the wheel turns late
- Value: 3★ +6.0% · 6★ +11.4% · fired in 90% · Status: implemented, checked

### tadhg — Tadhg Stonecircle, Builder of the Stone Rings · sylvan · Epic
- Fantasy: raised the stone rings; nobody knows how.
- Old: Stone Ring: opening guard + weaken
- New: **Inside the Ring** (Timeless) — a stone a round; at 3 the ring closes and time stops inside: softer blows, no curses, boons held, no fatigue, enemy delays wait; crushing rounds topple stones
- Trigger: rounds without crushing losses · Payoff: frozen boons and a sanctuary
- Stars: 3★ a falling stone takes part of the blow · 5★ his side's delays grow inside · 6★ untouchable round at closing
- Synergies: boon makers, delay kits (5★), long fights (Aoife, Saorlaith dawn) · Counterplay: crush him early before the ring closes
- Value: 3★ +7.5% · 6★ +16.5% · fired in 75% · Status: implemented, checked

### cerys — Cerys Hawkwing, Falconer of the High Woods · sylvan · Epic
- Fantasy: her falcons see the battlefield; she sees through them.
- Old: Falcon's Eye: opening rally + burst
- New: **The Falcon's Stoop** (Focus) — half her side's kills shift to the enemy line nearest breaking; each broken line shakes the host
- Trigger: every round (kill redirection) · Payoff: lines wiped out (flank, composition)
- Stars: 3★ falcons stoop themselves · 5★ a broken line blinds their best move · 6★ instant stoop on the next line
- Synergies: Gruffydd's line cascade, Dyfrig's line trees, line-count kits · Counterplay: one-line armies
- Value: 3★ +5.1% · 6★ +11.4% · fired in 100% · Status: implemented, checked

### oisin — Oisín Evergreen, Ageless Wanderer · sylvan · Epic
- Fantasy: three hundred years in the young land; must never touch the ground.
- Old: Tales of the Young Land: opening rally + mend
- New: **Never Touch the Ground** (Geas) — ever-young: no fatigue, rising strength; a heavy round breaks the geas and every round of youth lands on the enemy as lasting weakness
- Trigger: geas break · Payoff: a transformation with a choice of timing
- Stars: 3★ he can step down below 35% · 5★ the years fall on their captain: their strongest move is captured until he is young again (redesigned after audit: was 'longer delays') · 6★ young again three rounds later
- Synergies: guards that keep him young longer; then burst on the weakened enemy · Counterplay: break him early before youth accumulates
- Value: 3★ +4.1% · 6★ +6.0% · fired in 75% · Status: implemented, checked

## Legendaries

### branwen — Branwen Silverbough, The White Bough · sylvan · Legendary
- Fantasy: a silver tree grows wherever she stands for an hour.
- Old: White Bough: mend + burst below 50%
- New: **The Silver Tree** (Otherworld) — every round her side kills as many as it loses the tree grows: sapling (rally), bough (the kept fallen rise), tree (form; the fallen rise every round); worse rounds wither it
- Trigger: holding ground · Payoff: a three-stage spectacle
- Stars: 3★ silver leaves as arrows at each stage · 5★ the full tree replays her partner's act · 6★ the Otherworld gate: enemies sit under the boughs and fight for her
- Synergies: tanks and guards (Cadwgan, Tadhg, Rhiannon), any strong partner act · Counterplay: win the exchange early
- Value: 3★ +13.4% · 6★ +11.4% · fired in 97% · Status: implemented, checked

### gwenhwyfar — Gwenhwyfar Oakcrown, The Green Queen · sylvan · Legendary
- Fantasy: the Concord crowns no kings; it made an exception for her, bound by geasa.
- Old: Crown of Oak: opening rally + mend
- New: **Geasa of Sovereignty** (Geasa) — three geasa, each with a rule while kept: answer every challenge (answers strike back; unsmotherable), never bleed twice running (no rout), never fall behind (curses return). Two kept at round 3: crowned (captures their best move, the Concord answers)
- Trigger: what her side and the enemy do · Payoff: a coronation; broken geasa cost nerve
- Stars: 3★ a geas on the enemy (never move twice running) · 5★ broken geasa bind the enemy · 6★ kept geasa replay the partner's act at the crowning
- Synergies: move-heavy partners keep the challenge geas; opener re-firers re-lay all three · Counterplay: force heavy rounds; out-move her side
- Value: 3★ +11.4% · 6★ +20.2% · fired in 100% · Status: implemented, checked

### cernach — Cernach Antlerborn, The Horned One · sylvan · Legendary
- Fantasy: born in the deep forest to a stag, some say.
- Old: The Antlered Charge: opening burst + weaken
- New: **Lord of Beasts** (Beasts) — every other round the beast the moment calls for answers: bear, wolves, boar, ravens or stags; four beasts and he takes the antlered form
- Trigger: battle state picks the beast · Payoff: varied, readable moments
- Stars: 3★ the Horned One's hour (a beast every round for three rounds) · 5★ others' summons count as his herd · 6★ every beast at once stops a rout
- Synergies: marks (wolves hunt them), summoners (5★), Niamh roots his wolves · Counterplay: Niall; anti-summon
- Value: 3★ +10.4% · 6★ +29.2% · fired in 100% · Status: implemented, checked

### rhiannon — Rhiannon Windmare, Rider of the White Mare · sylvan · Legendary
- Fantasy: her white mare never seems to hurry, and is never caught.
- Old: The White Mare: opening rally + burst
- New: **The Mare No One Catches** (Pursuit) — losses beyond the enemy's own share each round are cut; the distance kept becomes a gap that tires the chasers
- Trigger: rounds where she would fall behind · Payoff: she cannot be out-traded; the enemy weakens
- Stars: 3★ the mare turns and spends the gap in one charge · 5★ curses can't keep up · 6★ unroutable while the gap is open
- Synergies: burst partners (the cap reads the enemy's losses: more kills, more cover) · Counterplay: when she's winning anyway it does nothing
- Value: 3★ +14.4% · 6★ +28.6% · fired in 40% · Status: implemented, checked

## Batch summary
- 37 designed, 37 implemented, 37 checked clean (`problems: []`).
- First-round values (kitcheck, partner Wynn): 3★ median +7.5%, 6★ median +11.9%. Audit-round values for changed kits are in their rows (values.js, partner signature off).

## Audit round
- Redesigned (§1/§2): cian, tegid, bryn, seren, morwen, deirdre, cadwgan, saoirlaith, emrys, aoife. Keepers untouched: rhian, bedwyr, aranrhod, cerys (numbers raised slightly: focus share 60%), branwen.
- Tier fixes (§3): saoirse, iolo, fionn, maelona, oisin, caerwyn, cadoc, emrhys, gwenllian.
- Text fixes (§4): short texts of branwen, maelona, tadhg, cernach and gwenhwyfar (no vague payoffs); every tier at most 150 characters, every short at most 220.
- Partner re-fire is left on the two Legendaries (branwen 5★, gwenhwyfar 6★). Rout refusal remains on iolo (11 verses), cernach 6★, rhiannon 6★ and gwenhwyfar's bleed geas.

## Engine requests
- `K.dropBoon(b)` / `K.holdBoon(b, n)` / `K.moveBoon(b)`: Deirdre moves fresh enemy boons and hexes to the other side; Saoirse expires boons on her own side and Tadhg extends them by writing `b.until` directly.
- `K.wound(kills)`: Bedwyr and Bryn (a storm on her own host) lands deferred losses on his own host by writing `B.me` / `B.fallen` / `O.slain` directly.
- `K.root(pool, n)`: Niamh extends her side's summon pools by writing `pool.until`.
- Cian puts his own lost move in his side's captive map and pushes it onto the enemy's refire queue; a `K.giveMove(ab, rounds)` verb would be cleaner.
- Morwen 6★ spends turncoats out of her side's pools directly.
- Gwenhwyfar clears her own side's smother counter (`B.silence = 0`); a `K.unsmotherable()` verb would make it explicit.
- A `pool` leave event would let Niamh's felled oaks fire at the moment of leaving rather than a round-hook check.
- Note: strikes queued from a `move` hook during the other side's ability phase land a round late; reactive kits here use `rally(v, 2)` or direct hits.
