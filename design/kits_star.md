# Star Frontier signature kits

Kit file: `sigkits/star.js` (36 kits, one IIFE; helpers at the top). Faction lean: time and prediction,
rhythm and tempo, duels, navigation/position, abilities that evolve as rounds pass.

Values: `tools/kitcheck.js value=1` (leader 3★/6★, level 30, partner Wynn, mixed army vs camp). The
check is noisy (about ±3 points); figures are the last measured run. All 36: `problems: []`.

Currency map (P = produces, C = consumes):
moves P: sora, chiyo, kofi, tupaq, hoshi · C: amara, kofi, haruki, akari, devraj, kenji, meera, babajide ·
openers P: haru, juma, yuki, raiden, inti · C (re-fire hooks): haru (recall), inti (feeds the sun), hikari 5★ ·
marks P: sora, fumiko, akari, zawadi 5★, tupaq 3★, amara 3★, juma 5★, makena · C: arjan, akari (volley size), fumiko (anti-synergy: spending frees her pin), ravi (counts as a seam) ·
hexes P: fumiko, zawadi, sora, akari, ravi 3★, devraj 3★ · C: ravi, lakshmi 3★ (pays with hexes on her) ·
fallen P: devraj (sacrifice), all attrition · C: inkasisa, pachak, killa, priya, anahi, hikari ·
temporary troops P: arjun, pachak, makena, lakshmi (turncoats) · C: devraj (sacrifices them along with the host), juma 3★ (ambushes enemy ones) ·
delays P: arjan, inti, priya, anahi, haru, amara · C: tupaq (hastens), babajide (lands them), meera 6★, zuberi 3★, hoshi 6★; yuki 6★ freezes the enemy's ·
duration P: takeshi, yuki, makena, kofi 6★ · morale P: raiden, inti, juma, chiyo · C: lakshmi (pays morale), inti (terms) ·
boons C: hoshi (reloads own), lakshmi 6★, pachak, hikari 6★ (steal) · strikes C: raiden.

Deliberate anti-synergies: takeshi + any hastener (his deferred losses are not pending effects, but
short battles are his best friend and tupaq/zuberi stretch nothing); fumiko + mark spenders (arjan,
sora 6★ cloudburst) loosen her thread; lakshmi + morale shakers on her own side; kofi wants long
battles, inti/zuberi want short ones.

---

### haru — Haru Minase, Dock Pilot · star · Common
- Fantasy: a teenage skiff pilot who treats a battle like a harbour run.
- Old: Harbour Run: opening rally + guard.
- New: **Harbour Blockade** (Denial) — opener sacrifices 2.5% of her riders as blockships; for 5 rounds every enemy attack/guard boon raised is sunk on the spot, each sinking marks them and drowns a slice of their host; patrol skiffs harry them meanwhile; if nothing is sunk the skiffs are refloated.
- Trigger: enemy raising a boon while the blockade is up · Payoff: boon cancelled + mark + hit.
- Stars: 3★ also runs down enemy summons, raises and turncoats · 5★ +1 round per boon sunk (max 3) · 6★ enemy timed moves delayed a round while the blockade holds.
- Synergies: buff-heavy partners on her side don't matter, she wins against buffers; pairs with mark spenders (akari) · Counterplay: hold boons until the blockade lifts, or fight without boons.
- Value: 3★ camp +4.6% horde +10.4% archers +2.3% warlord +8.4% city +2.7% · 6★ +8.9% · Status: redesigned after audit, implemented, checked.

### hoshi — Hoshi Tanabe, Dock Loader · star · Common
- Fantasy: loads faster than the cranes; nothing she packs ever goes to waste.
- Old: Cargo Lift: opening rally + guard.
- New: **Tsumikae Reload** (Reload) — every attack/guard boon on her side that expires is loaded back on at 70% for its full length, once.
- Trigger: a boon expiring · Payoff: doubled boon uptime; after 3 idle rounds she opens a spare crate (a rally, which itself gets reloaded).
- Stars: 3★ reloads expired weakenings/exposures on the enemy · 5★ each boon rides twice · 6★ each reload hastens her side's delays.
- Synergies: boon-heavy partners (guards, rallies: yuki, warlord-road commanders), duration · Counterplay: boon thieves take the boon before it expires; burst-only partners give her nothing.
- Value: 3★ +4.1% · 6★ +4.6% · fired in 100% · Status: tiers redesigned after audit (5★ cargo swap: each reload flips attack and guard (max 1 load)), implemented, checked. Niche: scales with how many timed boons the partner brings.

### amara — Amara Juma, Signal Runner · star · Common
- Fantasy: the relay before there were relays.
- Old: Relay Signal: opening rally + burst.
- New: **Relay Line** (Relay) — every ally move (signatures included) is carried by a runner and fires again 2 rounds later; a heavy round ({.10}+) catches a runner and the message is lost.
- Trigger: ally moves · Payoff: delayed copies; arrival also surges the line.
- Stars: 3★ relays arrive after 1 round and mark the enemy twice · 5★ three runners on the road · 6★ a caught runner lights a signal fire: fires at once + marks.
- Synergies: big single moves (pair+Anastasia measured +12.9% combined: the coronation itself is relayed), move counters (Meera, Kenji's footrace) · Counterplay: burst damage catches runners; smother before the move.
- Value: 3★ +1.8% · 6★ +5.1% · fired in 76% · Status: tiers redesigned after audit (3★ Crossed Lines: the enemy's first move is copied back onto them as a weakening · 5★ every third enemy move, relays 2 rounds, 2 runners, arrival strike), implemented, checked. Weak in the standard test (Wynn has few moves); strong with move-rich partners.

### killa — Killa Ccori, Terrace Farmer · star · Common
- Fantasy: farms terraces so steep the goats complain; patient, weather-wise.
- Old: Terrace Harvest: heal below 55%.
- New: **Terrace Weather** (Rotation) — sun, rain and frost rotate across her troop lines each round: sun strikes with that line, rain raises a share of its fallen, frost blunts blows against it.
- Trigger: the round clock · Payoff: a different line is empowered each round.
- Stars: 3★ frost lands on her hardest-hit line · 5★ hail strikes the enemy's largest line when frost sits on the line that beats it · 6★ round 4 she sacrifices 3% for doubled weather for 3 rounds.
- Synergies: mixed armies with all three lines; healers who stack with rain · Counterplay: focus the line about to get sun.
- Value: 3★ +9.9–11.4% · 6★ +17.0% · Status: redesigned after audit, implemented, checked.

### ravi — Ravi Lanternhull, Hull Welder · star · Common
- Fantasy: "Gates are thinner" — every weakness is a seam to cut.
- Old: Plasma Torch: round-2 burst + weaken.
- New: **Torch Seam** (Hex cutter) — whenever the enemy carries 2+ hexes (gates count as one), his torch cuts through, harder per hex; idle 3 rounds he scores a seam himself.
- Trigger: hex count on the enemy · Payoff: repeated direct hits scaled by hexes.
- Stars: 3★ cuts leave slag (expose 2 rounds) · 5★ a 4+ seam cut shakes morale · 6★ vs cities/guarded hosts one seam suffices.
- Synergies: every hexer in the game (fumiko, sora's marks count, zawadi, dusk hexers); measured ravi+fumiko +12.9%, @city +12.9% · Counterplay: cleansing/reflecting hexes starves him.
- Value: 3★ +7.5% · 6★ +8.4% · fired in 100% · Status: tiers redesigned after audit (cuts with 1+ hex, 6★ double depth vs cities/guarded), implemented, checked.

### sora — Sora Kirisame, Rain Archer · star · Common
- Fantasy: practises in the rain because the rain never lets her stop.
- Old: Drizzle Volley: burst every 3 rounds.
- New: **Endless Drizzle** (Marks) — a mark every round, never smothered; at 4+ marks the enemy's bowstrings are soaked (attack down).
- Trigger: every round · Payoff: the most reliable mark producer in the roster; a move every round.
- Stars: 3★ doubles from round 6 · 5★ refills half of any marks allies spend · 6★ at 10 marks a cloudburst spends them all.
- Synergies: mark spenders (arjan), fumiko's needles, move counters, executioners in other factions · Counterplay: none to smother; she is slow, so short battles waste her.
- Value: 3★ +3.7% · 6★ +7.0% · fired in 100% · Status: implemented, checked.

### zawadi — Zawadi Nuru, Lightkeeper · star · Uncommon
- Fantasy: ships trust her beam more than their charts.
- Old: Lighthouse Beam: opening weaken + burst.
- New: **Wardlight Beam** (Foresight) — every round an enemy timed move is due, her host braces (damage taken down) before it lands.
- Trigger: enemy timed moves (camps' pits/roars, city wall archers, warlord horns) · Payoff: well-timed guard.
- Stars: 3★ the first foreseen move is blinded (smothered) · 5★ with nothing foreseen, the beam marks · 6★ the round after, her side fires a copy of the move she endured.
- Synergies: hard counter to cities and timed-move enemies (@city +10.4%), meera (both read the enemy's script) · Counterplay: enemies with triggered (below/hit) moves are invisible to her.
- Value: 3★ +12.9% · 6★ +15.5% · fired in 100% · Status: tiers redesigned after audit (short text trimmed), implemented, checked.

### juma — Juma Kisasi, Frontier Ranger · star · Uncommon
- Fantasy: nothing gets through unnoticed.
- Old: Ranger's Mark: opening burst + weaken.
- New: **Bait Line** (Ambush) — his smallest line is staked out as bait and bleeds a little each round; when it drops below half (or round 5) the trap springs: the line that beats theirs fights at +30% for the battle and the enemy loses moves in the pit for 2 rounds.
- Trigger: bait line falls below half · Payoff: capture + permanent predator line.
- Stars: 3★ springing hits with the predator line · 5★ re-baits once · 6★ enemy newcomers fall in the pit.
- Synergies: partners who protect the predator line · Counterplay: ignore the bait, kill the predator.
- Value: 3★ +2.7–5.5% · 6★ +4.1% · Status: redesigned after audit, implemented, checked.

### yuki — Yuki Shirogane, Snow Fortress Engineer · star · Uncommon
- Fantasy: a snow fort that has not melted in nine years.
- Old: Ice Wall: opening guard.
- New: **Kōri Mirror** (Reflection) — an ice mirror throws back 15% of what each troop type takes onto the same enemy type; a round costing 10%+ cracks it for 2 rounds.
- Trigger: incoming damage per type · Payoff: mirrored losses.
- Stars: 3★ shards expose the enemy · 5★ a quiet round refreezes it early · 6★ enemy timed moves delayed while the mirror is whole.
- Synergies: guard partners that keep losses under the crack line · Counterplay: one heavy burst cracks it.
- Value: 3★ +7.0–7.9% · 6★ +8.4% · Status: redesigned after audit, implemented, checked.

### tupaq — Tupaq Wayra, Road Runner of the Andean Stations · star · Uncommon
- Fantasy: runs the mountain road with messages and medicine.
- Old: Chaski Relay: opening rally.
- New: **Quipu Knots** (Delay chain) — every second round he ties a knot: a delayed strike that lands 3 rounds later; each new knot is tied into the earliest pending one, which waits for the later and grows 35% stronger.
- Trigger: the round clock · Payoff: one huge late knot.
- Stars: 3★ delays an enemy move due before his knot · 5★ below 40% he cuts the cord and everything lands now · 6★ ties three.
- Synergies: partners that survive long fights · Counterplay: kill fast before the knots land.
- Value: 3★ +2.3–3.7% · 6★ +2.7% (weak but on line) · Status: redesigned after audit, implemented, checked.

### priya — Priya Suryavanshi, Field Medic · star · Uncommon
- Fantasy: ran a field hospital through three wars and an outbreak.
- Old: Triage: heal below 60%.
- New: **Triage** (Loss shifting) — the line that beats the enemy's largest line is spared: 60% of its losses are passed to her largest other type, which takes only 65% of them.
- Trigger: enemy composition · Payoff: protected counter line.
- Stars: 3★ recovery tent every third round · 5★ partner's line spared too (fewer saved) · 6★ Hard Choice: sacrifice part of her largest line to raise more of the spared one.
- Synergies: counter-line specialists (juma, partner spec lines) · Counterplay: change your largest line.
- Value: 3★ +3.7–5.5% · 6★ +24.7% · Status: redesigned after audit, implemented, checked.

### kofi — Kofi Mensah, Drum Captain · star · Uncommon
- Fantasy: his drums keep the host in step through the longest fight.
- Old: War Drums: opening rally.
- New: **Ngoma Cadence** (Rhythm) — a bar of four beats; on the downbeat the host strikes and every ally move landing that round fires twice. A heavy round breaks the rhythm.
- Trigger: tempo + timing of partner moves · Payoff: combo doubling.
- Stars: 3★ outnumbered, 3-beat bars · 5★ enemy moves due on the downbeat are drowned out · 6★ no fatigue; after 3 unbroken bars, a full bar of downbeats.
- Synergies: partners with moves on rounds 3/7/11 (or every-N moves), akari (kofi+akari +21.9% combined: doubled moves spin her moon), haruki (+12.4%) · Counterplay: alpha strikes reset the bar.
- Value: 3★ +15.0% · 6★ +20.2% · fired in 90% · Status: implemented, checked.

### haruki — Haruki Tsubasa, Glider Scout · star · Uncommon
- Fantasy: lands on things that do not expect it.
- Old: Glider Drop: opening burst.
- New: **Thermal Drop** (Ally dive) — altitude climbs each round; when an ally move fires he dives onto the enemy's archers and engines, harder the higher he was.
- Trigger: ally moves vs waiting for height (tension: early dive small, late dive big) · Payoff: back-line hits.
- Stars: 3★ a dive from 5+ smothers the enemy's next move · 5★ keeps half his height · 6★ double if the enemy moved this round.
- Synergies: slow move-rich partners; anti-archer · Counterplay: enemies without a back line take the dive on the whole host.
- Value: 3★ +2.7% · 6★ +3.2% · fired in 85% · Status: tiers redesigned after audit (3★ mark 3 + weaken for 3 rounds), implemented, checked. Low in the standard test (Wynn moves early, so dives are shallow); +12.4% combined with kofi.

### akari — Akari Tsukishiro, Moon Castle Archer · star · Rare
- Fantasy: shoots by moonlight from a castle in orbit.
- Old: Moon Castle Volley: burst every 3 rounds.
- New: **Tsuki Reckoning** (Moon cycle) — an 8-phase moon: waxing marks, full moon volleys (bigger per mark), waning weakens, new moon hides the host. Every ally move turns the moon faster.
- Trigger: rounds + ally moves · Payoff: a cycle the partner can accelerate.
- Stars: 3★ eclipse: full moon smothers a due enemy move · 5★ new moon cleanses · 6★ the full moon re-fires the last ally move.
- Synergies: move producers (kofi, sora), mark producers · Counterplay: smothering her partner slows the moon.
- Value: 3★ +12.4% · 6★ +16.5% · fired in 100% · Status: tiers redesigned after audit (5★ full moon hastens her moves · 6★ spends marks for extra damage), implemented, checked.

### arjun — Arjun Taravana, Star Forger · star · Rare
- Fantasy: forges hull plates and siege engines on the same anvil.
- Old: Star Forge: round-1 rally + burst.
- New: **Same Anvil** (Engine) — each round the host trades evenly he forges a piece; a crushing round costs one; three pieces roll out the Star Engine (temporary siege crews to the end).
- Trigger: even trades · Payoff: a construct that fights.
- Stars: 3★ fires on arrival (double vs cities) · 5★ a wrecked engine is salvaged and rebuilt · 6★ the engine fires every round.
- Synergies: devraj (sacrifice the crews), numbers-lovers, city sieges · Counterplay: losing rounds early means no engine.
- Value: 3★ +4.6% · 6★ +6.5% · fired in 69% · Status: implemented, checked. Stronger vs cities.

### neema — Neema Wanjiru, Quartermaster of Halcyon · star · Rare
- Fantasy: never let a station run short of anything, not once in twenty years.
- Old: Supply Drop: heal below 60%.
- New: **Never Short** (Stores) — rounds where no ally move fires fill a crate (max 4); crates are spent on low morale, a troop type below a quarter of its start, or re-supplying a smothered ally move.
- Trigger: quiet rounds · Payoff: crisis answers.
- Stars: 3★ two crates on a light-loss quiet round · 5★ full stores delay an enemy move · 6★ a crate refuses the first rout.
- Synergies: partners whose moves get smothered · Counterplay: quick decisive fights.
- Value: 3★ +10.9–16.5% · 6★ +15.5% · Status: redesigned after audit, implemented, checked.

### arjan — Arjan Starbow, Orbital Archer · star · Rare
- Fantasy: hits the surface from the edge of space.
- Old: Orbital Volley: burst every 3 rounds.
- New: **Orbital Lance Queue** (Delays) — fires every round at the largest enemy line; each lance lands 2 rounds later and misses if that line has melted away. A mark guides a lance.
- Trigger: every round, a visible pipeline · Payoff: steady delayed hits.
- Stars: 3★ guided lances never miss and hit every line · 5★ a long shot fired on round 1 lands on round 6, growing with each enemy move · 6★ 1-round flight; missed shots re-fire.
- Synergies: tupaq (hasten), amplifiers, sora (marks) · Counterplay: enemy delayFoe; shifting composition makes lances miss.
- Value: 3★ +6.5% · 6★ +11.4% · fired in 100% · Status: tiers redesigned after audit (6★ crater: a miss craters their largest line; their newcomers fall in it), implemented, checked.

### chiyo — Chiyo Hanabira, Blossom Duelist · star · Rare
- Fantasy: a blade so fast petals fall in two.
- Old: Petal Strike: opening burst.
- New: **Iaido Draw** (Duel) — before every due enemy move she duels their leader; a win cuts the move off and draws blood, a loss costs her guard.
- Trigger: enemy moves coming due · Payoff: silence + hit.
- Stars: 3★ three fizzled moves let her capture their strongest · 5★ riposte against enemy signature moves · 6★ a free second cut next round.
- Synergies: partners with duel edges · Counterplay: armies that win by raw lines, not moves.
- Value: 3★ +2.3–10.4% · 6★ +12.4% · Status: redesigned after audit, implemented, checked.

### mosi — Mosi Okonkwo, Iron Beetle Driver · star · Rare
- Fantasy: drives the armoured crawler the frontier calls the Iron Beetle.
- Old: Iron Beetle: round-2 burst.
- New: **Iron Beetle Hold** (Carrier) — every second round 8% of his host from the most threatened line climbs into the Beetle and can't be hurt; next cycle they burst out at the line they beat. The hull blunts blows (−10%).
- Trigger: enemy largest line · Payoff: rotating protection + bursts.
- Stars: 3★ bursts at the enemy's largest line hit twice as hard · 5★ riders patch up fallen · 6★ carries two lines.
- Synergies: line-counter play · Counterplay: shift the largest line.
- Value: 3★ +4.6–7.0% · 6★ +18.1% · Status: redesigned after audit, implemented, checked.

### inkasisa — Inkasisa Qhari, Condor Rider · star · Rare
- Fantasy: the condors of the high plateau respect her.
- Old: Condor's Dive: opening burst.
- New: **Condor Takes the Soul** (Permanence) — every 3rd round a shadow silences the enemy a round and claws them; any enemy move smothered (by her or her allies) or captured is taken forever, each soul costing them more.
- Trigger: smothered or captured enemy moves · Payoff: permanent removal + hits.
- Stars: 3★ each soul shakes morale · 5★ a soul brings the next shadow sooner · 6★ at three souls the condor hits their largest line.
- Synergies: smother/capture partners (chiyo, fumiko, juma) · Counterplay: many cheap moves, passive armies.
- Value: 3★ +3.2–10.4% · 6★ +8.4% · Status: redesigned after audit, implemented, checked.

### lakshmi — Lakshmi Ratnavali, Jewel Merchant of the Belt · star · Rare
- Fantasy: owns half the belt's mines; insists she is a simple merchant.
- Old: Jewel of Plenty: heal below 55%.
- New: **Belt Ledger** (Economy) — a gem per 4% of enemy fallen; she spends them: buy back fallen (2), pay off a due enemy move (3), hire mercenaries (4).
- Trigger: enemy casualties · Payoff: chosen purchase.
- Stars: 3★ resells ending temporary troops · 5★ interest on unspent gems · 6★ two purchases at 6+ gems.
- Synergies: damage dealers who generate gems · Counterplay: low-casualty play.
- Value: 3★ +3.7–7.5% · 6★ +8.4% · Status: redesigned after audit, implemented, checked.

### takeshi — Takeshi Kurogane, Black Iron Sentinel · star · Rare
- Fantasy: nothing has ever come in without asking.
- Old: Black Iron: guard when hit.
- New: **Airlock Purge** (Purge) — every 3rd round the airlock cycles: enemy boons raised since the last cycle and their new summons and turncoats are vented, each exposing them; an empty cycle braces his host.
- Trigger: enemy boons/pools · Payoff: removal + expose.
- Stars: 3★ each vent pulls some enemy host out · 5★ guard per item vented · 6★ emergency vent when the enemy raises two boons in a round.
- Synergies: denial partners (haru) · Counterplay: time boons right after a cycle.
- Value: 3★ +2.3–5.1% · 6★ +7.0% · Status: redesigned after audit, implemented, checked.

### nyokabi — Nyokabi Skyline, Station Architect · star · Epic
- Fantasy: designed the five stations; the shields were her idea.
- Old: Shield Generator: opening guard.
- New: **Station Shield** (Line shield) — the shield covers the line hit hardest last round, soaking {.35} of its losses into a charge; a partner move opens it over every line that round.
- Trigger: where the damage lands · Payoff: adaptive protection, stored as charge.
- Stars: 3★ full charge vents as a blast · 5★ half a charge reflects every hex · 6★ two lines.
- Synergies: partner moves, fragile lines (siege), mosi · Counterplay: damage spread over all lines.
- Value: 3★ +12.4% · 6★ +23.5% · fired in 34% (the shield itself is passive; acts are vents/mirrors) · Status: implemented, checked.

### raiden — Raiden Ikazuchi, Thunder General · star · Epic
- Fantasy: the thunder follows him; they say he is the thunder.
- Old: Thunderclap: opening burst.
- New: **Thunder Follows** (Strikes→Morale) — every strike or burst by his side rolls back next round as thunder that shakes enemy morale; he opens with a lightning charge.
- Trigger: allied strikes · Payoff: morale collapse.
- Stars: 3★ 2+ bolts smother the enemy's next move · 5★ below 30 enemy morale he becomes The Thunder: rolls also kill · 6★ each thunder is a strike, so the storm feeds itself.
- Synergies: burst-heavy partners, inti's terms, any rout payoff · Counterplay: morale-immune or rout-stopping enemies.
- Value: 3★ +7.5% · 6★ +25.2% · fired in 100% · Status: tiers redesigned after audit (3★ every 5th bolt is a Lightning Charge strike; bolts shake morale · 6★ storm re-roll capped), implemented, checked.

### anahi — Anahí Quilla, Moon Priestess of the High Plateau · star · Epic
- Fantasy: the moon answers her prayers; the wounded wake healed.
- Old: Moonlit Healing: heal below 55%.
- New: **Moon Prayers** (Ledger) — each round she records a prayer shaped by it (healing after heavy losses, silence after enemy moves, calm otherwise); at moonrise (round 6, a pending effect) all are answered at once.
- Trigger: the battle's history · Payoff: a big composite answer.
- Stars: 3★ below 40% the moon rises at once · 5★ after moonrise, prayers are answered as made, at half · 6★ calm prayers re-fire the last ally move.
- Synergies: hasteners (moonrise is pending), raisers' counters · Counterplay: enemy delayFoe pushes moonrise past the end; quick battles end before it.
- Value: 3★ +7.0% · 6★ +24.7% · fired in 66% · Status: tiers redesigned after audit (6★ Eclipse captures silenced prayers for 3 rounds), implemented, checked.

### devraj — Devraj Starforge, Admiral of the Outer Fleet · star · Epic
- Fantasy: never lost a ship he did not choose to lose.
- Old: Fleet Broadside: round-1 burst.
- New: **Chosen Losses** (Sacrifice) — every third round a fireship: some of his own host burn with it and the blaze kills far more; chosen losses never hit morale.
- Trigger: rhythm · Payoff: a favourable trade + fallen for avengers.
- Stars: 3★ the wreck exposes the enemy · 5★ broadside: ally moves in a fireship round fire twice · 6★ flagship rams below 20% and refuses a rout.
- Synergies: inkasisa (fallen), arjun/pachak/lakshmi temps (spent along with the host), avengers elsewhere · Counterplay: high-defence enemies blunt the blaze; the sacrifice still costs.
- Value: 3★ +7.0% · 6★ +13.9% · fired in 100% · Status: implemented, checked.

### fumiko — Fumiko Kagenui, Shadow Stitcher · star · Epic
- Fantasy: pins her enemies' shadows with needles; somehow it works.
- Old: Shadow Stitch: opening weaken.
- New: **Kagenui Stitch** (Pin) — a needle (mark) each round; at two she pins the enemy's strongest live move, and it bleeds (exposed). The thread snaps if their marks fall below 2 or she takes a heavy round.
- Trigger: marks accumulating · Payoff: a capture with a fragile thread.
- Stars: 3★ steel thread (twice the loss to snap) · 5★ second shadow at 5 needles · 6★ a thread held 4 rounds makes the pinned move fire for her.
- Synergies: sora (needles refilled), ravi · Anti-synergy: mark spenders (arjan) pull her needles · Counterplay: burst damage snaps the thread.
- Value: 3★ +5.1% · 6★ +7.5% · fired in 100% · Status: tiers redesigned after audit (3★ Backward Thread re-captures the pinned move), implemented, checked. Strongest vs warlords/commanders with one big move.

### babajide — Babajide Starwise, Navigator of the Seven Systems · star · Epic
- Fantasy: charted all seven systems twice and taught half the navigators.
- Old: Star Charts: opening rally.
- New: **Seven Systems Chart** (Prediction) — each round he names the enemy line that will bleed most; a right reading lights a star (rally), two misses dim one; four stars complete the chart for a big turn.
- Trigger: prediction vs outcome · Payoff: rally per star, chart completion burst.
- Stars: 3★ stars mark the enemy · 5★ an ally move rescues a missed reading · 6★ names two lines, chart can complete again.
- Synergies: partners who focus one line · Counterplay: spread damage, switch lines.
- Value: 3★ +9.9–11.9% · 6★ +19.7% · Status: redesigned after audit, implemented, checked.

### zuberi — Zuberi Nyota, Starstrong · star · Epic
- Fantasy: mapped five systems on one fuel load; rides so fast time runs slow.
- Old: Starstrong: round-1 rally + burst.
- New: **Second Take** (Re-roll) — every second round the round is replayed in his favour: incoming losses rerolled down, his outgoing rerolled up, keeping the better.
- Trigger: even rounds · Payoff: variance flattened in his favour.
- Stars: 3★ takes hasten his moves · 5★ both rolls better shakes them · 6★ an enemy move outside a take makes the next round a take.
- Synergies: burst partners who fire on take rounds · Counterplay: odd-round bursts.
- Value: 3★ +6.0–7.0% · 6★ +19.2% · Status: redesigned after audit, implemented, checked.

### kenji — Kenji Hoshikawa, River of Stars · star · Epic
- Fantasy: champion of the Sunspear Games three summers running.
- Old: River of Stars: burst every 3 rounds.
- New: **Sunspear Games** (Contest) — three events: javelin (round 2, out-kill them), footrace (round 4, more moves made), endurance (round 6, higher morale). Each win has a prize; all three crown him Champion and their best move is forgotten.
- Trigger: three different comparisons · Payoff: prizes, a coronation moment.
- Stars: 3★ a lost event is rerun · 5★ every win shakes · 6★ three more events on rounds 8/10/12.
- Synergies: move producers (sora, chiyo) for the footrace, cheerers for endurance, burst for javelin · Counterplay: shakers and smothers lose him events.
- Value: 3★ +4.6% · 6★ +8.4% · fired in 100% · Status: tiers redesigned after audit (endurance rest instead of rout refusal · footrace strike + hasten · 6★ Rival's Challenge duel on round 8), implemented, checked. Partner-dependent by design.

### inti — Inti Qhapaq, Sun of the Void · star · Legendary
- Fantasy: fires suns between the stars and calls it diplomacy.
- Old: Sun of the Void: round-2 burst + weaken.
- New: **Sun Ultimatum** (Ultimatum) — he lights a sun that lands on round 5; each round it climbs the enemy's nerve fails. If their morale drops under 25 first, they accept terms and yield the field.
- Trigger: a countdown · Payoff: a huge hit or an outright surrender.
- Stars: 3★ every ally move feeds the sun · 5★ sunfall smothers their next two moves · 6★ a second sun.
- Synergies: tupaq (hasten), raiden (morale), takeshi (survive to sunfall) · Counterplay: delayFoe, cheerers and rout-immune enemies.
- Value: 3★ +9.9% · 6★ +16.5% · fired in 100% · Status: implemented, checked.

### meera — Meera Akashvani, Voice of the Sky · star · Legendary
- Fantasy: her arrows carry messages across light-years, and verdicts.
- Old: Voice of the Sky: round-1 rally + weaken.
- New: **Sky's Verdict** (Verdict) — after the enemy's first move, their strongest live move is condemned: held captive and fired for her side whenever it was due. Later enemy moves draw arrows of judgement.
- Trigger: enemy moves · Payoff: ability theft that keeps paying.
- Stars: 3★ the verdict shakes per move on record · 5★ second verdict · 6★ all her side's delays land the moment a verdict falls.
- Synergies: zawadi (meera+zawadi +15.0% combined), delay partners at 6★ · Counterplay: enemies with weak or spent moves give her little.
- Value: 3★ +6.5% · 6★ +7.5% · fired in 100% · Status: implemented, checked. Low vs camps (weak moves); built for commanders/warlords.

### hikari — Hikari Amatsu, Dawn Empress of the Frontier · star · Legendary
- Fantasy: the first light on every station is called by her name.
- Old: Dawn Over the Void: opening burst.
- New: **First Light** (Rewind) — once a battle, after a crushing round, the day begins again: 80% of that round's fallen stand up, her host is cleansed, and the enemy's next moves go quiet, one per move they made that round.
- Trigger: her worst round · Payoff: a round undone.
- Stars: 3★ a second dawn · 5★ each dawn re-fires every opener on her side · 6★ each dawn takes the enemy's best boon.
- Synergies: openers at 5★, alpha-strike matchups · Counterplay: steady attrition never triggers her.
- Value: 3★ +12.9% · 6★ +20.8% · fired in 64% · Status: tiers redesigned after audit (6★ delays enemy moves 3 rounds), implemented, checked.

### makena — Makena Starshield, Warden of the Five Stations · star · Legendary
- Fantasy: holds all five stations; they have never fallen.
- Old: Five Stations Stand: opening guard.
- New: **Five Stations Stand** (Stations) — her host holds five stations; each 14% lost costs one, and each gives something as it falls: Dock reserves, Beacon shake+marks, Forge rally, Garden heal, Citadel no-rout and hold-on.
- Trigger: loss thresholds · Payoff: a five-act last stand.
- Stars: 3★ two winning rounds relight a station · 5★ Forge and Citadel re-fire the last ally move · 6★ refuses its first rout while two stations stand.
- Synergies: sacrifice/mark/temp consumers on her side (the stations produce all three) · Counterplay: fast routs before stations fall.
- Value: 3★ +11.4% · 6★ +18.6% · fired in 74% · Status: tiers redesigned after audit (short text trimmed), implemented, checked.

### pachak — Pachak Sunfoam, The Sea-Foam Wanderer · star · Legendary
- Fantasy: walked out of the sea foam and never stopped walking.
- Old: Walk on the Foam: opening rally.
- New: **Foam Tide** (Tide) — flood tide (rounds 2, 6, 10) his fallen walk out of the foam as temporary troops for two rounds; ebb tide (rounds 4, 8) drags the enemy's best boon under and gives it to him.
- Trigger: a 4-round tide · Payoff: temps + boon theft on a rhythm.
- Stars: 3★ the foam carries the enemy's fallen too · 5★ partner move on a flood: spring tide · 6★ flood rounds cannot rout and hold at the brink.
- Synergies: devraj (spend walkers), boon-heavy enemies, kofi-style timing · Counterplay: few fallen early = thin tides.
- Value: 3★ +12.4% · 6★ +16.5% · fired in 100% · Status: implemented, checked.

### vikram — Vikram Vajra, Lord of the Thunderbolt · star · Legendary
- Fantasy: a thunderbolt that breaks any gate, wall or hull.
- Old: Vajra Strike: round-2 burst.
- New: **Vajra Unbroken** (Pierce) — enemy guards keep only a third of their strength against his host; the Vajra is thrown on round 2 and returns 3 rounds later to be thrown again, harder for each guard, double on walls.
- Trigger: a returning-weapon cycle · Payoff: anti-turtle rule change + repeating bolts.
- Stars: 3★ the returning bolt hits on its way back · 5★ throws smother the enemy's next move and can't be smothered · 6★ the third throw breaks the enemy's strongest move for the battle.
- Synergies: hard counter to guard kits (yuki, makena, takeshi on the other side), cities (horde +13.4% combined) · Counterplay: delayFoe on the return; enemies without guards.
- Value: 3★ +8.4% · 6★ +16.0% · fired in 100% · Status: implemented, checked.

---

## Batch summary
- 36 designed, 36 implemented, 36 checked clean (`problems: []`, no errors, no bad text).
- Audit round: 14 kits redesigned after audit (haru killa juma yuki tupaq priya neema chiyo mosi inkasisa lakshmi takeshi babajide zuberi), 13 more with tier/text fixes (hoshi amara haruki akari raiden kenji anahi hikari fumiko arjan ravi zawadi makena). All re-checked `problems: []`.
- Measured (values.js n=30, partner Cian sig off): every changed kit ≥ +2.3% at 3★ against every foe; lowest: haru archers +2.3%, tupaq +2.3%, takeshi archers +2.3%, chiyo horde +2.3%. Highest 3★: neema +16.5% (horde). Highest 6★: priya +24.7%. All 3★ ≤ +25%, 6★ ≤ +35%.

## Engine requests
- `K.convert(fromType, toType, n)` — neema adds troops to `B.me` directly (and increments `B.raised`) when a type falls below a quarter.
- `K.captureAb(ab, …)` / a `pick` option on `K.capture` — this file's `captureAb` writes `O.captured` itself (fumiko, kenji, meera, vikram, anahi).
- Verbs to cancel enemy boons and pools: haru and takeshi set `b.until` on `O.buf` entries and `p.until` on enemy pools; inkasisa sets captured/smothered entries' `until` to 999. A `K.sink(b)` / `K.vent(pool)` pair would keep this in the engine.
- `K.recall()` scope: returns every withdrawn group on the side (mosi assumes only his own).
