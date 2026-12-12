# City development

Code: `city.js` (data, rules, planner, simulator) and `city_ui.js` (City tab, inspector, roadmap, treasury). `city3d.js` gains `City3D.snapshot(id, level)`. Pacing and costs now live in `cityBuildTime` and `cityCostRaw`; `bTime` and `bCost` in game.js delegate to them.

## Authoring
Everything is a row in a table.

| To add or change | Edit |
|---|---|
| An Age | `AGES`: levels, target day, gate, what it opens |
| A building's identity | `BCAT[id]`: role, class, purpose, supports, `look[5]` (architecture per tier) |
| A milestone | `BCAT[id].ms`: `[level, name, flavour, mods]` |
| A specialization | `BCAT[id].spec`: `{ id, name, tag, desc, mods, neg, cons }` |
| A city identity | `IDENTITY[tag]`, granted when 3 or more chosen specializations share that tag and make up at least 45% of them; `balanced` needs 6 mixed |
| An administrator policy | `POLICIES[key].w`: weight per building |

`mods` use the shared modifier keys read by `realmMod()`: `prod`, `prod_food`/`wood`/`stone`/`gold`, `bspeed`, `bcost`, `rspeed`, `tspeed`, `atk`/`def`/`hp`, `<line>_atk`/`def`, `gather`, `load`, `march`, `trade`, `gift`, `fleet`, `metal`, `shipspeed`, `shipcargo`, and `intel` (points added to intelligence on every realm).

## Rules
- **Keep gates.** To enter an Age, the Keep needs that Age's gate buildings. Between gates the only tether is that the Keep may not get more than 12 levels ahead of the War Hall and the Walls. Other buildings remain capped at the Keep's level.
- **Specialization** opens at building level 25. Choosing is free; retooling costs half the building's next upgrade and is allowed once a day.
- **Planner.** `planSteps` expands a target into ordered single-level steps, prerequisites first (Keep caps, Age gates, the tether).
  - `cityTick` (every 2 s) starts steps on free builders in plan order.
  - When the plan has nothing ready, the administrator scores buildings by policy weight × lag behind the Keep × gate urgency, respecting the reserve.
- **Offline.** After the normal catch-up, each builder that came free during the absence picks up the next project, backdated to the moment it was free. Several projects can complete back to back.
- **Forecast.** `planForecast` runs a serial simulation of the plan with current income to give ETAs and resource waits. The treasury and bottleneck advice use it.

## Testing and balancing
- **QA, group "City":**
  - Age pacing totals and monotonicity;
  - simulated targets for idle and military profiles;
  - prerequisite resolution;
  - planner and administrator starting work;
  - offline continuation;
  - specialization effects, drawbacks and identity reachability;
  - every inspector, the roadmap and the treasury render without undefined or NaN.
- **In the console:**
  - `citySim('idle'|'casual'|'engaged'|'economic'|'military'|'explorer', days)`
  - `exhaustion()`
- `citySim` is a tuning tool: it checks that later Ages stay long and that specialists trade construction speed for power. It is not a published schedule.
