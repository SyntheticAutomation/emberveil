# The Living World: autonomous civilizations

Code: `world.js` (simulation) and `world_ui.js` (map layer, inspect panels, the Realms command centre and the balance harness). Saves keep everything in `G.world`, which is plain JSON. Old saves get a world generated on load.

## What was there before
Four rival realms, each a point on the map, with:
- one relations number with you;
- a random-walk relations number with each other;
- troops that grew forever with the clock, from no economy at all.

Wars between AI realms had no goals, territory or consequences.

## The map: provinces
- **Generation:** about 38 provinces from Poisson-disc seeds on land.
  - Every capital is a province seat.
  - Borders are smooth contours (marching squares over a 100×100 ownership grid with organic wobble).
- **Types:** farmland, woodland, hills, highland or coast, by elevation. Each has its own yields; hills and highlands are easier to defend.
- **Chokepoints:** articulation points of the land graph (provinces whose loss would split the land), plus narrow highland passes. They start fortified.
- **Three regional exchanges** (markets), placed far apart and preferring harbours.
- **Each province tracks** owner, original culture (core), development 1–5, fortifications 0–3, unrest, militia and siege state.
- **Your provinces** add production to Aurelholt. In the Court you can Develop, Fortify or Pacify them. March on a free or enemy province to take it; march on an enemy host to intercept it.

## Civilizations
Each realm has a culture, government, ethos and succession law:

| Realm | Government | Character |
|---|---|---|
| Vharr | Warhost Dominion | aggressive and ambitious |
| Sylvan | Merchant Concord | trade-minded and greedy |
| Duskmere | Seer Covenant | scheming |
| Ironhollow | Thanes' Moot | honourable and cautious |

**Rulers and heirs.** All are adults. Each has two traits (Bold, Cautious, Greedy, Just, Zealous, Scholarly, Cruel, Charismatic, Ambitious, Frugal) that shift the realm's personality. Rulers age, and they die, abdicate or are overthrown in coups. A succession with low legitimacy can start a **civil war** against a named claimant, fought by attrition. You may back either side.

**Economy.** Income comes from the province yields the realm holds, scaled by development, unrest and sieges, then modified by:
- trade partners;
- your embargoes;
- war;
- stability.

Upkeep feeds and pays the army. Recruitment costs food and gold and stops at a manpower cap set by the land the realm holds. **Famine** or empty coffers make soldiers desert. Overflowing storehouses become surplus that funds development.

**Foreign generals.** Each realm keeps 3 generals, each with a level, talents (Siegebreaker, Ambusher, Shieldwall, Quartermaster, Outrider, Old Campaigner, Inspiring, Raider), a war record and renown. They lead hosts and the marches against you, and their talents apply in battle. A general who fights you twice becomes your **rival**. Generals exiled by a new ruler, a usurper or a collapse can be **hired** as your own commanders.

## Strategic AI
Each realm holds a council every 35–75 s. It scores candidate goals by utility:

`personality × opportunity × motive × (1 − war-weariness) × (1 − overextension) + noise`

The candidate goals are:
- relieve a siege;
- settle free land;
- conquer a neighbour;
- develop a province;
- fortify;
- open trade;
- seek an alliance;
- seek peace;
- pacify;
- muster.

**Real constraints:**
- Hosts are real troops that leave home.
- Settling costs gold and has a cooldown.
- Conquest needs a 1.6× power edge over the defenders and a reason: grievance, border tension, an old claim, a chokepoint or an existing war.
- At most 2 hosts per realm are in the field at once.

**Standing.** Every pair of crowns, you included, has trust, respect, affinity, interdependence, border tension, grievance and shared enemies. These combine into a standing that:
- drives AI-to-AI treaties;
- nudges the relations number you already know.

## Wars, sieges, peace
- **Declaring war:** the attacker states a cause (“to reclaim Coldford”, “for the pass at …”). The defender's allies may join.
- **Sieges:**
  1. A host marches on a province.
  2. It fights the militia plus a share of the owner's army.
  3. If it wins, it besieges for 45 s plus up to 40 s per fortification level.
  4. The province falls unless the owner sends a relief host.
- **Peace:** a war ends by treaty, named after a border province. The winner keeps its conquests and the loser pays reparations. A truce follows.
- **Vassals:** a broken realm with 2 or fewer provinces may submit as a vassal. Vassals pay tribute and may later rise for independence.
- **Collapse:** a realm reduced to its capital collapses into a protected remnant (a long truce, a new ruler, rallying recruitment). Realms never disappear.

## Emergent history
Events include:
- successions, coups and civil wars;
- rebellions, where high unrest turns a province free or returns it to its old crown;
- plague, bandits and silver strikes;
- border incidents.

Everything lands in **the Chronicle**: up to 400 dated entries in a world calendar (Year N, Thaw, High Sun, Harvest, Deep Frost), filterable by category. Important entries also reach the World Annals.

## Markets and caravans
Each exchange has its own food, wood and stone prices. Prices react to:
- nearby wars;
- famine;
- the seasons;
- bandit disruption;
- your trades.

They revert slowly towards normal and are clamped between 0.5× and 2.6× base, so there is no inflation spiral.

Caravans visibly travel between trading partners and between exchanges, and their deliveries pull exchange prices towards each other. Hosts at war with a caravan's owner, or bandits, can raid it. Your trade partners' caravans bring you gold.

**Contracts:** realms post supply requests at a premium. **Embargoes:** cutting a realm off from your trade hurts its income and creates grievance.

## Intelligence
Your intelligence on each realm, from 0 to 100%, comes from:
- the Skywatch Spire;
- treaties and trade;
- your doctrine;
- vassalage;
- agents you buy, up to 3 levels (agents may be unmasked).

What you see depends on that level:

| Intelligence | You see |
|---|---|
| ≥ 70% | confirmed figures (✓) |
| 35–69% | estimates (est.) |
| 15–34% | rough ranges |
| below 15% | unknown |

Ruler traits, heirs, generals, talents and current ambitions unlock at increasing levels.

## Your doctrine and delegated authority
**National doctrine.** You can change it once per day.

| Doctrine | Effect |
|---|---|
| Isolationism | rarely targeted, fewer envoys, less trade and intel |
| Armed Neutrality | default; +8% defence, respected |
| Commercial Expansion | +50% caravan value, lower market fees, more intel |
| Collective Security | faster trust, joins coalitions and answers calls |
| Imperial Expansion | more respect and cheaper claims, but more border tension and more threats |

**The steward** handles routine business by doctrine:
- answers routine envoys (tribute demands only at the last moment);
- fulfils contracts when stores are ample;
- settles lapsed **Crown Decisions**.

**Crown Decisions** are the only interruptions:
- a siege of your province;
- an ally's call to arms;
- a coalition invitation;
- an offer of vassalage;
- rebels asking to join you;
- a masterless general;
- a civil war you can influence.

Each shows what happens if you leave it unanswered.

**Dispatches.** Each news category can be set to pop-up, Annals only or Chronicle only. Threats to you always pop up.

## Map lenses and the command centre
**Lenses** (bar at the top left of the map): sovereignty, diplomacy, military, economy, trade (corridors), culture, disputes and intelligence. Hosts, sieges and caravans are drawn live on the map.

**Realms tab:**
- **Court:** summary, decisions, envoys, doctrine, steward, your provinces, dispatches.
- **Realms:** rich dossiers.
- **Intel:** the Web of Crowns drawn on real geography (war, alliance, pact, trade with moving caravans, vassal links and tension glow), your agents, hosts in the field, and the generals register.
- **Markets.**
- **Chronicle.**

## Absence and fairness safeguards
- **Deterministic catch-up.** On load, up to 8 hours of world time are replayed with the world's own seeded generator, so the same save and the same absence always give the same history. A QA test checks this.
- **While you are away:**
  - no host attacks your provinces, and existing sieges of yours pause;
  - the steward never spends gold, hires or starts a war;
  - decisions resolve to their safest option.
- **No piling on.** At most 1 realm actively threatens you at a time if you have been peaceful for 2 days (2 otherwise). Newcomer's Peace and your doctrine also apply.
- **No world conquest.** Overextension and distance raise unrest. Expansion stops at 36% of the Reach. A coalition forms against any crown holding 34% or more, and declares war together when strong enough.
- **No forever wars.** War-weariness builds; wars end by exhaustion after 5 days, or after 2 days without fighting.
- **No stagnation.** A lull of 1.5 days produces a border incident.
- **No runaway armies or inflation.** Manpower caps, upkeep, famine and clamped prices prevent them.

## Balance results
Fresh game, all crowns live (`worldReport(secs, away)` in the console). Each run works on a copy and restores everything afterwards.

| Run | Max share | Longest war | Longest lull | Prices | Threats to you | Your provinces |
|---|---|---|---|---|---|---|
| 1 day | 0.14 | 0.4 d | 0.5 d | 0.96–1.19 | 0 | kept |
| 1 year | 0.19 | 1.2 d | 1.6 d | 0.94–1.34 | 0 | kept |
| 5 years × 5 seeds | 0.30–0.41 | 1.9–2.7 d | 1.6–1.9 d | 0.85–1.60 | 0 | kept |

Across the five long runs:
- a different crown leads each time;
- 44–75 provinces change hands;
- 3–8 rebellions, 0–7 successions and 0–2 civil wars occur;
- wars are active about 33–47% of the time.

A 5-year simulation takes about 0.2 s.

## Known limitations
- AI-versus-AI battles use the same engine as yours but have no replay.
- Province ownership does not yet change the 3D walk-in city.
- The player's border provinces are rarely targeted early on: Newcomer's Peace and the threat limits are deliberately protective. Raise `DOCTRINE.*.threat` for a harsher world.
- The province grid is 100×100, so borders are smooth at normal zoom but soft when zoomed far in.
