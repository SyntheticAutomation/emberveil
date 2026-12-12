# Emberveil: Crowns of the Ashen Reach

An original browser strategy game about growing a medieval fantasy city into a star-faring civilization. Everything runs in plain JavaScript and three.js, with no build step.

- **The city.** Grow Aurelholt through seven Ages (about three years to City Level 100). Every building has an inspector, milestones and specializations. A construction planner and a royal administrator keep work going while you're away. You can also walk around the city in 3D and edit its layout.
- **The Research Atlas.** 88 technologies and 9 Masteries across 12 disciplines, with breakthroughs, path planning and parallel scholars.
- **A living world.** Four autonomous civilizations, each with its own economy, rulers, generals, wars, sieges, markets, caravans and a Chronicle. You lead through a national doctrine, Crown Decisions and intelligence.
- **Commanders.** 60 commanders with talent roads, abilities, gear and a full Commander Studio (planner, simulator, library and creator).
- **The stars.** A spaceport, fitted starships, a star map and expeditions.
- **Long-term play.** Chapters, events, the Legacy, Ascension, and offline catch-up that never punishes absence.
- **Tutorials.** Guided tours for every system. Every step can be skipped or reversed, and you can replay any tour from the Guide.

## Running it
You need Python 3. Run:

```
python serve.py
```

Then open http://localhost:8793. Press the backtick key (`) for the developer console.

## Time, defence and automation
- **Real calendar.** The clock shows your local date and time. Day and night follow your local hour, and the seasons follow the real month (dev console: `time 14`, `season winter`, `time real`). Daily tasks reset at local midnight; weekly events and the Eternal Ladder close on Monday at local midnight. A realm founded less than two days before the week closes is not ranked for it. The living world's own simulation still runs at play speed; only its dates are shown on the real calendar.
- **Newcomer's Peace** lasts through the Founding Era (until City Level 11) and at least three real days after founding. You get a day's warning before it ends, and the City tab has a Lift early button.
- **Defenders who fall** all go to the Healing Halls while there are beds. Beyond that, the fallen die.
- **Raid protection.** Part of each resource can never be plundered. It comes from the Keep, from that resource's own building and from the **Royal Vault** (`defense.js`). The Vault also pays interest on the gold it guards. A winning siege damages it, and at 0% it is breached: raiders can reach its share until it seals again at 60% (+4%/h, or Repair now). Its specializations are Counting House, Deep Strongroom and Sealed Granaries.
- **Administrator.** *Never upgrade the Keep* applies to every policy, to a plan's prerequisites and to offline building. A plan you make for the Keep itself still runs. The *Max out this City Level* policy raises everything else to the Keep's level.
- **The city grows** by 4 tiles every 10 City Levels: 26×26 at founding, 66×66 at City 100.
- **Auto-expeditions** (`expeditions.js`, in the Army tab). Farm marauder camps or gather resources on a loop: number of marches, duration (up to unlimited), camp levels, victory odds, the share kept home, and a hold while enemies march on you. On Autopilot the Oracle picks commanders, troop mixes and the smallest winning force (optionally one that brings about 85% home). You can also set each march by hand. It runs while the game is open.
- **Resource bar.** Shows Grain, Timber, Stone, Gold, Starmetal and Ember Sigils. Hover any of them for its sources, income per hour, uses and raid protection.

## Your saves
Saves live in the browser, protected in layers (`saves.js`):

- **Checksums.** Each save starts with a header holding its format, schema version, build, length and a checksum. A save that is cut short or damaged is detected instead of loaded.
- **Two copies.** Each new save goes into a second copy and is read back before the older copy is removed, so a crash mid-save keeps the last good save.
- **Schema versions.** Old saves are upgraded step by step (`MIGRATIONS`). A save from a newer build is refused rather than overwritten.
- **Backups in IndexedDB** (gzip-compressed): every 5 minutes (12 kept), hourly (24), daily (30), manual saves (10), safety copies made before a restore, damaged copies, and the last state of deleted games. Open them from ☰ Menu → Backups….
- **Export and import.** ☰ Menu → Export downloads a `.emberveil.json` file. Import checks a file and adds it as a new game; it never overwrites one.
- **Disk copies.** While `serve.py` runs, saves are also written to `Documents/Emberveil Saves/<game>/`, outside this folder: `latest.json`, one file per day (30 kept) and manual saves (10 kept). Set `EMBERVEIL_SAVE_DIR` to choose another folder, or untick the box in the menu.
- **Recovery screen.** If no good copy can be read at start-up, the game lists every backup it can find, newest first, and keeps the damaged copy for download.
- **One tab at a time.** Only one browser tab saves a given game, so a forgotten second tab cannot overwrite newer progress.

## Tests and balance tools
- **QA suite.** In the browser console, run `QA.run()`. It has 146 tests: gameplay, every tour forwards and backwards, and multi-year balance safeguards.
- **Balance simulators:**
  - `citySim(profile, days)` simulates city growth for a player profile;
  - `worldReport(seconds, away)` runs the living world and reports on it;
  - `worldDeterminism(seconds)` checks that offline catch-up is repeatable;
  - `exhaustion()` estimates when each system would run out of content.

## Design documents
| Document | Covers |
|---|---|
| [PROGRESSION.md](PROGRESSION.md) | The multi-year progression framework, audit, forecasts and roadmap |
| [CITY.md](CITY.md) | City development |
| [ATLAS.md](ATLAS.md) | The Research Atlas and the tutorial tours |
| [WORLD.md](WORLD.md) | Autonomous civilizations |
| [COMMANDERS.md](COMMANDERS.md) | Commanders and the Studio |
| [SPACE_PLAN.md](SPACE_PLAN.md), [DESTINATIONS.md](DESTINATIONS.md) | Space |

All characters, names, art and lore are original.
