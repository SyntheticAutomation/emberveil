# Emberveil: the multi-year progression framework

This document reconciles three briefs: the City Development overhaul, the Multi-Year Progression overhaul, and the earlier Autonomous Civilizations overhaul (WORLD.md). They overlap heavily, so they are treated as one programme:

**one shared progression framework, delivered in increments**, each simulated and tested before content volume grows.

- **Increment 1 (this build):** the framework itself (Ages, pacing, simulator) and the City.
- **Later increments:** the rest, in the order given at the end.

---

## 1. Audit: what the code actually does (measured in the running game)

| System | Reality in code | Exhausted after (steady player) | Verdict |
|---|---|---|---|
| City / buildings | Max level **100** (confirmed). Before this build, the Keep needed 463 days of construction in total, but City 41 arrived by **day 11** | Day 1 ≈ City 20, day 11 ≈ City 41, ~15 months to 100 | Front half far too fast, back half a wall of timers |
| Building costs | `base × (L+1)^2.45`, unrelated to production. At City 100, production covers the whole 1–100 bill in ~68 days | Resources stop mattering by the middle Ages | Replace: costs must track the economy |
| Keep prerequisites | Wall L−1, War Hall L−1, Sunfields L−3, Academy L−6 | n/a | Lockstep; hides *why* |
| Research (Academy) | 9 projects × 5 ranks = **45 levels**, all flat +% stats | **Hours to a few days** | Most premature exhaustion in the game |
| Realm talents | 5 trees × 60 nodes = 540 ranks; 3 points per City Level = **297** by City 100 (+ chapters, Ladder, Ascension) | Budget is fine (55% of ranks) | Content is repeated stat rows: needs identity, not more rows |
| Commanders | Level cap by stars: **20 / 30 / 40 / 50 / 60 / 70** (the brief's "20" is the 1★ cap). 9 roads × ~124 talent ranks. Points = level + ascension + rarity start (≤ ~78) | Months for one commander; 60 commanders in the roster | Structurally sound. Roads need more acts and mechanics beyond the cap, not just more levels |
| Troops | 4 lines × 5 tiers; tiers open at City 21/41/61/81; **no upkeep** | Never (but no sink) | Needs upkeep or supply: food and gold pile up |
| Equipment (gear.js) | Forged sets and slots | Medium | Should come from industry (increment 4) |
| Fleet / space | Spaceport hulls by level, modules, trips | Medium | Fine; join it to exploration discoveries |
| Legacy | Rift Sieges, Wonders, Starborne Campaign at City 60; Ascension at 100 | Long | Good endgame skeleton |
| Chapters | 154 | Weeks | Good onboarding spine |
| Offline | 12 h cap; production and queues advance; the world catches up deterministically | — | Builders sat idle once a queue ended (fixed in this build) |

**Why the city felt dry.** It was a list of identical rows (cost, timer, button). Buildings had one-line descriptions and no milestones or choices. The only long-term goal was "the next number". Timers were the only pacing tool.

**Architectural dependencies found:**
- The Keep level gates everything: building caps, troop tiers, builders, Realm Points, Legacy, Ascension.
- `realmMod()` is the single modifier bus that production, battle, building and research all read.

This build plugs into that bus rather than adding a parallel one.

---

## 2. The progression horizon: seven Ages, about 3.3 years to City 100

The pacing targets the steady player: administrator on, builders kept busy, normal spending. Beyond City 100 the game opens horizontal progression (Wonders, Rifts, Ascension, commander mastery), so the game does not end there.

| Ages | City | Steady player reaches the end of the Age by | What genuinely changes |
|---|---|---|---|
| The Founding Era | 1–10 | end of day 1 (levels take minutes) | Producers, War Hall, first commanders, Newcomer's Peace |
| The Age of Settlement | 11–25 | ~day 30 | Tier II troops; **building specializations at 25**; provinces and exchanges |
| The Age of Kingdoms | 26–40 | ~day 100 | 3rd builder; **city identity**; alliances, vassals and coalitions take notice |
| The Age of Discovery | 41–55 | ~month 8 | Tier III; second milestone works (40); deep exploration and hulls |
| The Age of Empires | 56–70 | ~month 16 | 4th builder; the Legacy opens; Tier IV |
| The Age of Ascendancy | 71–85 | ~month 26 | Third milestone works (70); Tier V |
| The Age of Legacy | 86–100 | ~month 40 | Crowning works (90); Ascension at 100 |

### I challenged the brief's table in two places
1. **The Founding Era should take one evening, not 1–3 days.** The first session must deliver a dozen visible upgrades. Levels 1–10 take 1 to 240 minutes each.
2. **Construction pace is deliberately almost independent of engagement.** Idle and engaged players reach City 100 at nearly the same time, because builders are time-gated and the administrator keeps them busy. Engagement instead buys power and breadth: troops, commanders, research, markets, provinces and Legacy content.
   - This is the EVE principle (training runs whether you log in or not).
   - It is what makes "years of play" compatible with "no chores".
   - Specialists do pay a price: a military specialist spending 45% of income on troops reaches City 89, not 100, by day 1,200.

### Simulated forecasts
From `citySim(profile)` in city.js, using the real cost and time curves and the real administrator weights.

| Day | 1 | 7 | 30 | 90 | 180 | 365 | 730 | 1095 | 1200 |
|---|---|---|---|---|---|---|---|---|---|
| Mostly idle: City Level | 12 | 18 | 27 | 40 | 51 | 64 | 83 | 97 | 100 |
| Highly engaged | 12 | 18 | 27 | 40 | 51 | 65 | 83 | 98 | 100 |
| Economic specialist | 12 | 18 | 27 | 39 | 50 | 64 | 83 | — | 100 |
| Military specialist | 11 | 16 | 23 | 33 | — | 57 | 73 | — | 89 |

Other buildings average 1–7 levels behind the Keep, so the city can't keep everything at the Keep's level and priorities matter.

**Binding resource:** timber for most profiles, stone and timber for military profiles. Builders are idle 0–4% of the time (up to 38% on day 1 for military, which then recovers).

### Remaining imbalance (flagged, not hidden)
Grain and gold accumulate in a construction-only economy, because troops cost nothing to keep and research is cheap. Increment 4 (industry and upkeep) adds the sinks: army provisions, equipment, Wonders and research materials. Until then, the markets and troop training are the outlets.

---

## 3. The unified architecture: one job per system

| System | Its job | Feeds | Fed by |
|---|---|---|---|
| City (built) | Physical capacity: production, builders, caps, Age gates | Everything | Resources, research (speed and cost) |
| Research (the Research Atlas, see ATLAS.md) | **Capabilities**: new recipes, units, formations, building works, policies | City milestones, units, industry, doctrines | Academy, gold, discoveries, foreign knowledge |
| Civilization Doctrines (planned, replacing realm talents) | **Identity**: civilization-wide specialization with crossroads and keystones | Building specializations, AI foreign policy, research focus | Realm Points (City levels, chapters, Ladder, Ascension) |
| Commanders | **Individual battlefield roles** | Battles, sieges, foreign rivalries | XP, talents, equipment, rarity, ascension |
| Industry (planned) | **Manufacturing**: equipment, provisions, siege and naval stock | Commanders' gear, troop upkeep, Wonders | Producers, research, rare materials |
| Exploration (fleet) | **Discoveries**: knowledge, rare materials, ancient manuscripts | Research breakthroughs, industry | Spaceport, ships, expeditions |
| Geopolitics (built, WORLD.md) | **External pressure and opportunity** | Markets, wars, recruitable generals, tech diffusion | Doctrine, diplomacy, military |
| Legacy | **Persistent accomplishment** | Prestige, cosmetics, horizontal power | Everything at the top end |

**Dependency rule:** every cross-system requirement must be *explainable in one sentence* and *must not form a cycle*.

> Professional heavy infantry need Tempered Steel (research), a Foundry at 40 (city), iron from a province or market (world), and a War Hall specialized for veterans (city).

The planner resolves such chains automatically. The city already does this for Keep gates (see §5).

### Shared modifier bus
Every system contributes to `realmMod(key)`:
- realm talents;
- Wonders;
- city milestones, specializations and identity (new);
- later, doctrines and research.

Keys are documented in `RKEY` (progression.js). New systems add keys rather than new plumbing.

---

## 4. Recommended caps and curves

- **City:** keep 100. Pacing comes from the `AGES` table (data). Keep durations are interpolated log-linearly through each Age's average, then normalised to the target. Change one number per Age to re-pace the game.
- **Construction cost:** about U × the nominal output of a city at that level over the build's duration, split by the building's materials (U = 1, calibrated). The old hand-tuned prices remain as a floor for the early levels. **This keeps resources meaningful at every Age without hand-tuning 1,100 rows.**
- **Research:** target about 300 technologies in 12 disciplines over the 7 Ages (≈ 40 per Age), of which at most a third are repeatable ranks. The brief floated 400–800 technologies. I recommend fewer but meaningful ones: at about 300, every technology can unlock something concrete. Repeatables fill the long tail.
- **Realm / Doctrines:** the budget (297 + bonuses by City 100) is right. Change the content, not the numbers: 6 doctrine families × (12 minor + 3 crossroads + 2 keystones), with ~45% of all ranks affordable, so identities stay distinct.
- **Commanders:** keep the star-based caps (20→70) and add a **Mastery track** past each road's cap (levels 71–100 earned at 6★ through ascension). Grow roads from ~124 ranks to 8–10 acts each, with mechanics rather than stat rows.

---

## 5. What this build delivers (Increment 1: the city)

See CITY.md for details.
- **Ages** with clear gates instead of lockstep prerequisites. A light tether keeps the Keep within 12 levels of its War Hall and Walls.
- **Building catalogue** (`BCAT`):
  - a functional class, purpose and supported systems for every building;
  - 4 milestone works with real effects;
  - 5 architectural tiers;
  - **3 specializations** at level 25, each with a drawback.
- **City identity** from 3 or more specializations in one direction. Eight identities, all reachable, none free.
- **Building inspector:**
  - a real render of the building's 3D model;
  - current versus next level, with percentage, per hour and per day;
  - payback time;
  - what the upgrade unlocks;
  - prerequisites and which Age gates need this building;
  - a production breakdown;
  - milestones and specializations.
- **Construction planner:** multi-level targets, automatic prerequisites, forecasts, reorder, pause, and "make this Age my objective".
- **Royal administrator:** 7 policies, a resource reserve, Keep-first. Plans and the administrator continue **while you're away** (backdated, deterministic).
- **Treasury:** production, the next 24 h of planned spending, projected balance, trends, bottleneck detection with advice, best-payback ranking and regional prices.
- **Foreign capitals:** each civilization now has a capital level and an industrial identity, shown in its dossier.
- **Simulator** (`citySim`, `exhaustion`) and **7 new QA tests**. QA: 125/125.

---

## 6. Gameplay timescales

| Session | What there is to do |
|---|---|
| 5 minutes | Read the Court's "since you looked", answer a Crown Decision, adjust the plan, spend talent points |
| 30 minutes | A campaign or Rift, the Commander Studio simulator, market trades, a specialization choice |
| Hours | Optimise builds and plans, run an expedition, fight a war in the living world |
| Daily | One or two Keep levels early, then milestone works |
| Weekly | A new Age gate, a specialization, a commander act |
| Monthly | An Age, a doctrine keystone, a Wonder |
| Yearly | Ages of Empires and Ascendancy, commander mastery |
| Multi-year | The Age of Legacy, Ascension, the Chronicle of your realm |

**No daily chores:** nothing expires, the administrator and steward cover routine work, offline time is never punished, and notifications are configurable (Court → Dispatches).

---

## 7. Next increments (proposed order)

1. ~~**Research Atlas.**~~ **Delivered** (increment 2; see ATLAS.md): 88 technologies and 9 Masteries across 12 disciplines, scholar slots, path planning, research policies, offline continuation, and the full-screen Atlas. Next for research: grow the catalogue toward about 300 entries.
2. **Civilization Doctrines**, replacing realm-talent rows: six families, crossroads and keystones. Refund and migrate existing Realm Points.
3. **Commander acts and mastery:** 8–10 acts per road with act environments, mastery levels 71–100, a road overview at three zoom levels, and search.
4. **Industry and supply:** intermediate goods (planks, cut stone, ingots, provisions, cloth), upkeep sinks, equipment from recipes, and resource-flow visuals.
5. **Technological competition:** foreign civilizations research by priority, diffusion through trade and espionage.
6. **Endgame:** Grand Wonders per Age, legendary campaigns, prestige.

Each increment ships with its simulator profile, QA tests and a document section.

---

## 8. Saves and migration
- **Old saves load unchanged.** Levels, queues and resources are kept. New fields (`G.city.plan`, `admin`, `spec`) are created on load. City layout data shares `G.city` and is untouched.
- **Only future build times and costs follow the new curves.** A save past City 40 that was reached on the old fast curve simply finds the later Ages slower.
- **Realm talents, commanders and research are untouched in this increment.** Their migrations are planned with their own increments.

## 9. Assumptions and limitations
- **Simulator approximations:** it uses average-season production, flat research bonuses and profile multipliers for engagement. It does not model combat losses, markets or Legacy rewards.
- **Engagement multipliers are assumptions:** 1.12 to 1.3 times income, 10–45% spent on troops.
- **Building portraits** are live renders of the existing procedural 3D models. There is no external art and no licensing concerns. A curated painted set would be a later art pass.
- **Offline continuation** credits resources for the whole absence before starting backdated projects. This is slightly lenient, and it ignores production gained from upgrades finished while away.
