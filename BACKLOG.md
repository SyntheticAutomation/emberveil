# Emberveil development backlog

From the build 20261223a playtest. **Defect** = observed and reproduced. **Design** = a proposed enhancement.
Order follows the brief: correctness, save safety, onboarding, quality of life, combat, Starborne, interconnection, balance.

Legend: severity S1 (blocks play) – S3 (cosmetic) · impact H/M/L · complexity H/M/L.

## Milestone 1: Phase 1 defects (done, build 20261224a)

| # | Item | Type | Cause found | Fix |
|---|---|---|---|---|
| 1 | Tutorial step 4 advanced on any construction | Defect S1 | `wait` accepted any build; the target button could not be revealed because `revealCity` searched sub-tab HTML for a `#tabBody` selector that never appears inside it | Step names its prerequisite (the Keep) and waits for Sunfields itself; `revealCity` strips the `#tabBody` prefix; tour card stays clear of the side panel; Keep upgrades hurried during the step |
| 2 | Raw SVG in reward toasts | Defect S2 | Chest items stored with `ic()` SVG; `notify` writes text | Rewards stored as plain text; icons added only when the report draws HTML (old reports keep theirs); `notify` strips any markup; repeated toasts fold into one with a count, max 4 |
| 3 | Commander bonuses said 0 archers/cavalry sent | Defect S2, display only | Slider input refreshed the Oracle summary but not the bonuses panel, which kept the counts from Clear/Half/Max | Panel redraws from `UI.march.troops` after the Leadership cap is applied (one source for panel, Oracle and march) |
| 4 | Replay disagreed with report (rounds, survivors) | Defect S2 | `rounds` was the last round's index; a rout's pursuit added an extra timeline point; replay showed unrounded counts | `rounds` = rounds fought; pursuit folded into the last round; final point = rounded survivors; all consumers updated; old reports read through `roundsOf` |
| 5 | Planner: idle builders, 8 h "wait" | Defect S2 | Bottleneck summed the next 8 steps' costs; spare builders reserved the next step of every goal at once | Bottleneck = first step that must wait, with its own wait; spare builders may spend if the plan's next blocked step slips ≤ 2 min (or 10% of its wait); idle line names step, resource and shortfall |
| 6a | Top bar overlap at 1363×936 | Defect S3 | Resource bar shrank below its content | Resource bar keeps its width; weather, season, power, then the logo hide in turn until the bar fits |
| 6b | "Subutai's own undefined" | Defect S3 | Every road has a `legend` data field, so the Legendary-road note showed for non-Legendaries | Flag renamed `legendary` |
| 6c | "1 rounds" | Defect S3 | No pluralisation | `plural()` in reports, list and first-loss card |
| 6d | Dev console prominent | Defect S3 | Always shown | Hidden unless `?dev`/`?qa` or opened once with the backtick key |

Regression tests: QA group **Fixes** (6 tests, 400 simulated battles covering wins, losses, routs and one-round fights). Testing aid: `?nosave&fresh` opens a new unsaved realm.

Not reproduced: the tester's exact City Level 8 planner state (their save is not available). The fix addresses the two mechanisms that match their numbers (514K planned spend, 8 h 14 m wait).

## Milestone 2: onboarding and quality of life (next)

| Item | Type | Impact | Complexity | Notes / dependencies |
|---|---|---|---|---|
| ~~Claim All for chapter and task rewards (15 clicks → 1)~~ | Design | H | L | **Done, 20261224b**: button on both Guide lists, one summary toast, tour step, QA test |
| Opening order: Keep → economy → troops → commander → scout → army → battle → review → first reward equip → diplomacy | Design | H | M | Partly done (battle and review now precede diplomacy). Add scout and equip-reward steps |
| Persistent "current priorities" card (top 3 actionable goals with Go buttons) | Design | H | M | `progression.js` already ranks advice (`add(75, 'hero', …)`); surface it |
| Nation recommendation by playstyle (3 questions → 2 suggestions) | Design | M | L | Nation data has curve/rep/fx tags to score against |
| Progressive disclosure: hide tabs/sub-views until first relevant milestone | Design | M | M | Needs a list of unlock moments; must not hide anything saves already use |
| Aggregated notifications for repetitive events (auto-expeditions, gathering returns) | Design | M | L | Toast folding done; add a per-minute digest for Autopilot |

## Milestone 3: combat decisions

Existing systems to strengthen first (already in code): troop counters, terrain (`terrainAt`, plains/hills talents), doctrines (`doctrineOf`), morale and rout (`moraleStep`), reinforcements (`S.reinforce`), band weaknesses (`BANDS.*.weak`), wounded vs dead (`woundTroops`), weather.

| Item | Type | Impact | Complexity |
|---|---|---|---|
| ~~Oracle: expected losses, wounded, dead, with a range (10th–90th percentile)~~ | Design | H | **Done, 20261224b** |
| ~~"Costly victory" label when win ≥ 80% but expected losses ≥ 35%~~ | Design | H | **Done, 20261224b** |
| "Why": top 3 advantages/disadvantages (counter matchups, band weakness, terrain, doctrine) | Design | H | M |
| Suggested composition (re-run Oracle on 3 alternative mixes within Leadership) | Design | H | M |
| Compare two saved army presets side by side | Design | M | M |
| Strategic cost of heavy casualties (morale debuff on next march, Healing Hall overflow already exists) | Design | M | M |
| Scouting reveals band edge/weakness before attack (scout.js exists) | Design | M | L |

## Milestone 4: Starborne campaign prototype (chapters 1–4)

**Done, 20261226a** (`starborne.js`): all five rows below, for chapters 1–4. Chapters 5–40 keep the one-step launch, now with docked ships only and the charting gate. Open: real-time pacing of 8–20 min sorties, boss tuning against mid-game fleets, missions for chapters 5+.

| Item | Type | Notes |
|---|---|---|
| Ships on missions are unavailable for mining (explicit assignment, shown on the fleet list) | Defect-like design gap | Tester: ships mined while campaigning |
| Chapter objectives: escort, blockade, recon, rescue instead of "Clear the sector" | Design | Prototype 4 chapters, one mechanic each |
| Boss with phases and a weakness revealed by a recon mission; relaunching unchanged costs hull damage that persists | Design | Removes "click Launch until it wins" |
| A branching choice per chapter (Wayfarer's Road style) with a lasting galaxy effect (trade route, liberated system, blueprint) | Design | Uses journey.js choice pattern |
| Campaign gated by charting: chapter N needs system N charted | Design | Tester finished 40 chapters with 1 of 7 systems charted |

## Milestone 5: interconnected systems

Candidate links (each a decision with a cost): war weariness lowers production while marches are out vs rivals; alliances unlock a rare-resource trade route; space discoveries add a terrestrial building specialization; commander governance of a province (duty already exists) trades their march availability for a regional bonus; ascension keeps one defining trait of the previous realm. Audit which systems a player can ignore entirely before adding any.

## Milestone 6: balance, performance, longevity

Organic late-game pacing (the tester used dev controls), the waiting-heavy stretch around City Level 8–20, repeatable camp farming vs variety, Starborne rewards beyond Ascension Shards.
