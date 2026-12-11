# Emberveil — Commander System

## Architecture

| File | Role |
|---|---|
| `commanders.js` | The roster (one row per commander), rarities, cultures. |
| `talents.js` | Data and rules for talent journeys: classes, keystones, environments, build validation, import/export strings, migration. |
| `abilities.js` | Ability library, evolutions, ability power, pairing doctrines, the per-round ability engine. |
| `game.js` | The battle engine: terrain, morale/rout, fatigue, keystones, reinforcements, supply. Battle records hook. |
| `progression.js` | `cmdKeys` (every stat a commander contributes) and how it reaches a battle side (`applyKeys`). |
| `studio.js` | Service records, titles, veterancy, portrait art pipeline, the Commander Studio, the simulator, the Commander Creator, the balance harness. |
| `gear.js` | Equipment (items, sets, drops, Forge, reforge, salvage) and the Training Grounds. |
| `audio.js` | The music composer (40 tracks, 8 moods). The Studio switches to the "Hall of Heroes" mood. |
| `qa.js` | In-game test suite (`QA.run()`). |

Everything is data-driven: a new road is a `JOURNEY` entry plus an `ABIL` list, a new keystone is a `TKEY` + `KEYSTONE_TEXT` + `KEYSTONE_DRAWBACK` entry and one branch in `stateRound`, a new doctrine is one `DOCTRINES` row.

### Save migration
- `TALENT_V = 3`. Any commander saved with an older talent version is refunded in full once (`migrateTalents`); the player gets a notice.
- Builds carry their version. Old builds are listed as “(old)” and cannot be loaded.
- Records (`c.rec`) are created on demand, so old saves need nothing.
- There is no server. Validation (`validateBuild`) runs in the client, so imported builds and plans cannot skip steps, take both sides of a crossroads, or exceed points. A determined player can still edit localStorage.

## Talent journeys

Every road has the same shape, so it only has to be learned once:

| Step | Class | Notes |
|---|---|---|
| 0, 1 | Attribute | 3 ranks each |
| 2 | Crossroads | pick 1 of 2: the other closes until respec |
| 3 | **Tactical** | 3 ranks of a battlefield mechanic: Formation (less damage taken while above 60% strength) or Counterattack (after an enemy move, the next round strikes harder). The Siege road uses walls, the Star Road keeps an attribute. |
| 4 | **Evolution** | pick 1 of 3: transforms this road's first active ability |
| 5 | Crossroads | |
| 6 | Attribute | 5 ranks |
| 7 | **Keystone** | build-defining mechanic, with a drawback |
| 8 | Crossroads | |
| 9 | Summit | big stat bonus plus +10% Ability power |
| 10 | Mastery | 99 ranks, diminishing (`base / (1 + i/25)`), titles at 10/25/50/99 |

Each act has its own landscape (`ENV`): sky gradient, ground, particle effect (snow, embers, rain, stars, mist…), and its own soundscape under the Hall of Heroes music: wind in the passes and steppes, rain in storms, crackling fire at the gates and forges, birdsong in meadows and forests, a deep hum among the stars. It follows whichever act is in the centre of the view.

### Evolutions
Options modify the ability: `pMul` (strength), `dur` (longer), `later`/`sooner` (trigger thresholds), `again` (echo N rounds later at half strength), `extra` (a second effect), `morale`.
Example, Shieldbearer's Road: **Hold the Line** → *Last Bastion* (fires later, 35% stronger), *Unyielding Formation* (sooner, longer, softer) or *Vengeful Guard* (adds a counter-strike).
If the commander has no ability on that road, an evolution gives +6% Ability power instead.

### Keystones
| Keystone | Effect | Drawback |
|---|---|---|
| The Unbroken Oath | once per battle, refuses to rout: morale to 50, −30% damage for 2 rounds | −6% attack |
| Immovable Fortress | −35% damage taken for 3 rounds | −20% attack in those rounds |
| The Long War | no fatigue; +2.5% attack per round from round 4 (max +30%) | −15% attack early |
| Hammerfall | round 1 at double force | −10% defense |
| Wallbreaker's Creed | +30% attack against cities | −15% attack in the field |
| The Vengeful Host | +5% attack per 10% of the host lost (max +40%) | −8% defense |
| Ghost Army | while outnumbered: −25% damage, morale losses halved | −10% attack while outnumbering |
| Supply Lines | no fatigue; 1.5% of the fallen rejoin each round | −10% attack |
| The Last Stand | below 25%: +60% attack, −30% damage taken | −8% attack above half strength |
| Tempo | abilities a round sooner and faster | −8% defense |

The Shieldbearer's Road offers a choice of two keystones: The Unbroken Oath or Immovable Fortress.

## The battlefield
- **Formation** and **Counterattack** come from Tactical talents (see above) and are logged in battle.
- **Terrain** comes from the target's elevation: open plains, rolling hills, highlands. Talents add attack and defense there.
- **Morale** starts at 100. It falls with each round's casualties (×135, reduced by Morale talents), recovers 1 per round, plus 1.5 when the enemy lost more. Below 40 the host wavers (−10% attack, +8% damage taken). At 0 it routs: the battle is lost and the pursuit costs 8% more.
- **Fatigue**: from round 10, attack falls 1.2% per round (max −20%).
- **Reinforcements** (talent): in round 5, a share of the fallen returns.
- **Flanking**: a talent bonus when your host fields more troop lines than the enemy.
- **Doctrines**: two commanders form a doctrine from their first roads, e.g. *Hammer and Anvil* (infantry + cavalry: when a guard holds, the cavalry strikes next round for +35%). Battles fought together build comradeship (+1% per 5, max +5%).
- The battle log records abilities, doctrines, keystones, morale and fatigue.

## Progression layers
- **Levels** give talent points. **Rarity viability**: Common/Uncommon/Rare start with 8/6/4 points (Epic/Legendary 2), earn XP 45/30/15% faster, and gain 15/12/5% Ability power from focus.
- **Veterancy**: +1% attack, defense and health per 20 battles (max +5%).
- **Comradeship** (see above). **Ascension** and **stars** are unchanged.
- **Titles**: earned from service records (Ember Warden, Defender of the Pass, Bane of Marauders, Wallbreaker, The Unbroken, Giant-Slayer, Ironsides, Sworn Companion, Breaker of Hosts, Veteran of a Hundred Fields). One can be displayed.

## Equipment
- Four slots: Weapon (attack or a troop line's attack), Armor (defense/health), Helm (health, morale or ability power), Standard (march, load, gathering, pair strength or XP).
- Five rarities (Worn → Crownforged) multiply the main stat ×1–3.2 and add 0–3 random secondary stats (terrain, opener, last stand, loot…).
- Sets (Ashen Warden, Stormrider, Greenwood Hunter, Ironhollow Siegeworks, Ember Rite) give 2-piece and 4-piece bonuses. Epic and better pieces are often set pieces.
- Sources: marauder camps (18% + 2.5% per camp level; higher camps drop better), and the Forge (cost rises with City Level; odds improve with it; every 10th piece is blessed).
- Reforge up to +5 (+10% per step, stone and gold). Salvage returns wood, stone and gold.
- Equipment counts at 60% for a secondary commander, like everything else. It can only be changed while the commander is home.

## Training Grounds
- 1 ground, 2 at City Level 8, 3 at 18. A commander in training cannot march or defend.
- Field Drill (1/4/8 drill hours): XP. Sparring Partners (1/4): XP for both and 2 battles of comradeship per hour. War Games (2/4): veterancy, 1 battle per hour, at most 4 a day.
- One drill hour is ten minutes of play. Drills keep running while the game is closed (up to the usual 12-hour catch-up). Stopping early pays for the time spent.

## Feedback, mastery and the Saga
- Learning a stop pulses the node. Keystones, evolutions and summits play a fanfare and show a banner (both respect Reduce motion).
- Mastery titles (Adept, Master, Grandmaster, Legend of the Road) show on the profile and go into the Annals when earned.
- **The Saga** (Studio header): a chronicle written from the commander's own record: battles, greatest foe, companions, signature move, oaths, titles, equipment and recent battles, with an epithet earned from how they fight (“the Unyielding”, “Giant-Bane”…). It grows as the commander does.

## Portraits
Commanders now dress for their station: layered war plate with a gorget, fur mantles for steppe and hold warlords, pale surcoats for Reach shield-bearers, crested war helms for riders, and deep hoods for skirmishers and some archers. Commander portraits get a painterly pass: warm key light, cool shadow side, canvas grain.

## The Studio
Opens from the roster (click a commander) or “⤢ Studio” on a commander sheet.
- Left: portrait, service record, veterancy, titles, and every statistic with its sources (click a row).
- Centre: the journey canvas. Drag to pan, wheel or +/− to zoom, minimap, ←→ walk, ↑↓ switch option, Enter learn, Esc close. A reduce-motion toggle stops the particle effects; it follows the OS setting by default.
- Right: inspector (evolution before/after, keystone drawback, the other crossroads option), pairings, compare, simulator.
- Bottom: **Library** (three ready-made builds per road: The Bold, The Steady, The Cunning, each loaded as a plan), **Plan mode** (provisional points at any hypothetical level, undo/redo, apply), unlimited named builds, duplicate, delete, export/import strings (`EVB3.<id>.<base64>`).

### Simulator
Runs the real `battle()` N times (50/200/500), with an army built for the commander or your actual garrison, using the plan or live build, then again with no talents. It shows win rate with a 95% interval, casualties, rounds, rout rates, moves fired per battle, and the talent contribution (flagged when it is within the noise).

## Commander Creator (development tool)
From the Studio header. Define name, title, culture, rarity, troop line, roads, personality (sets the portrait's expression), appearance (skin, face, hair, hair colour, mark), banner colour, lore, and optionally a painted portrait (resized to 512 px).
It previews the portrait, the generated abilities, the talent journeys and their landscapes, and runs a **balance check** (power index against same-rarity peers). Creations are saved in this browser (localStorage), join the Altar pool, can be recruited for testing, and can be exported as a `commanders.js` roster row.
There is deliberately no age control and no body-shape control: every commander is an adult and portraits are head-and-shoulders.

## Portrait art pipeline
See `portraits/README.md`. Put `portraits/<id>.webp` and list it in `portraits/manifest.json`. Every face in the game then uses the painting. Without an entry, the generated SVG portrait is used.

## Balance harness
Studio header → **Balance report** (or `balanceReport(n)` in the console) simulates every owned combat commander at level 30 with a greedy build against a 20% larger army. Score = half win rate, half casualty exchange. It reports an index per commander (1 = rarity average), per road, and outliers outside ±20%.
Last run (60 battles each): no outliers; roads 0.96–1.05; rarity averages Common .85, Uncommon .88, Rare .89, Epic .91, Legendary .91.
The steward road is an economy road and is excluded.

## Limitations
- No painted portraits ship with the game: there is no image generator here, and outside art needs a licence. The pipeline is ready for them.
- No server-side validation: the game is fully client-side.
