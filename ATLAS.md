# The Research Atlas and the tutorial tours

## The Research Atlas
Code: `atlas.js` (catalogue, rules, queue, pacing) and `atlas_ui.js` (the full-screen Atlas and the Academy panel).

### Content
- **88 technologies** in 12 disciplines × 7 Ages, plus **9 Masteries**: 133 ranks in all.

| Discipline | Technologies | Discipline | Technologies |
|---|---|---|---|
| Agriculture | 9 | Shipwrighting | 6 |
| Forestry | 9 | Commerce | 9 |
| Industry and Metallurgy | 9 | Governance | 7 |
| Civil Engineering | 9 | Exploration | 8 |
| Military Science | 10 | Medicine and Scholarship | 7 |
| Logistics | 8 | Astral Studies | 6 |

- **21 breakthroughs** (gold frames). Ten unlock capabilities rather than percentages:
  - a 2nd and 3rd scholar (Collegium of Scholars, University Charter);
  - the 3rd builder at City 26 and the 4th at City 52;
  - Tier II–V troops three levels early;
  - free retooling of building specializations;
  - specializations 25% stronger.
  - Three more grant one-time Realm Points.
- **Masteries.** The nine original studies (Iron Plows, Ribbon Saws and the rest) became five-rank Masteries whose ranks open one Age at a time. Old research levels carry over unchanged.
- **Cross-disciplinary prerequisites.** For example, the Heavy Plough needs Crop Rotation (Agriculture) and the Bloomery (Metallurgy). `atlasValidate()` checks that no technology has a missing prerequisite, a cycle, or a prerequisite from a later Age. A QA test runs it.

### Authoring
One line per technology in `TECH_TABLE`:

`id|Name|discipline|Age|prereq,prereq|key=value;cap=capability;rp=N|description`

- A leading `*` on the name marks a breakthrough.
- Effects use the shared modifier keys of `realmMod()` (see CITY.md).
- Capabilities are named in `CAPS` and checked with `atlasHas()`.

### Scholars, plans and policies
- **Scholar slots:** 1 at first, then 2 and 3 through technology. Each slot runs one project.
- **Plan path:** select any technology and its missing prerequisites are queued in order. The queue continues **while you're away**: projects finished offline are backdated, like the city planner.
- **When the plan is empty**, scholars follow a policy:
  - only my queue;
  - balanced;
  - economy;
  - military;
  - growth;
  - horizons.

### Pacing
- **Cost and time come from the Ages, not from hand-tuned rows.** A project from Age *a* takes:

  `that Age's length ÷ its project count × the scholars a steady player has by then`

  divided by your research speed (Academy level and modifiers). Costs follow the city formula: a share of nominal output over the project's time.
- **Result:** research spans the whole 3.3-year road instead of running out in days.
  - Founding Era projects take minutes.
  - Settlement projects take days.
  - Projects from the Age of Empires on take one to three months each, across three parallel scholars.
- **Known limitation:** those late projects are long because the catalogue is still small (133 ranks). PROGRESSION.md targets about 300 technologies. Adding rows to `TECH_TABLE` shortens each project automatically, because the per-Age time is shared among more projects.

### Interface
- **Layout:** columns are Ages and lanes are disciplines. Prerequisite lines highlight the full path to the selected technology.
- **Navigation:** pan, zoom, "Now" (jump to your current Age), search by name or effect, and a discipline filter.
- **Details panel:** effects, what the technology unlocks, the path, and its time and cost.
- **Left panel:** scholars, plan and recent discoveries.
- **Where to open it:** Research tab → Academy, or the Starglass Academy's inspector.

## Tutorial tours
Code: `tutorial.js`. Saved state: `G.tut.tours` (old saves are migrated).

| Tour | Steps | Offered when |
|---|---|---|
| First steps | 25 | a new game |
| Building a civilization | 9 | you open the City tab |
| The Research Atlas | 7 | you open the Atlas |
| The living Reach | 7 | you open the Realms tab |
| The Commander Studio | 6 | you open the Studio |
| Long-term progress | 4 | you open the Guide |

### How the tours behave
- **Every step can be reversed** (‹ Back) **and skipped:**
  - Next on ordinary steps;
  - "Skip step" on steps that wait for you to do something;
  - ✕ closes the tour, which remembers its place.
- **Offers:** each feature tour is offered once, the first time you reach that feature. You can choose "Take the tour", "Later" (asks again in an hour) or "Don't offer". Offers never appear over a different full-screen view.
- **Replay:** the Guide tab and the **?** menu list every tour with its progress, so any tour can be replayed.
- **Tests:** QA runs every tour forwards and backwards, and checks that the library lists each one.

**Rule from now on:** every new feature ships with its own tour in the same change, plus a QA entry.
