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

## Tests and balance tools
- **QA suite.** In the browser console, run `QA.run()`. It has 131 tests: gameplay, every tour forwards and backwards, and multi-year balance safeguards.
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
