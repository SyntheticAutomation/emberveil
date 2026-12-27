# Emberveil: Crowns of the Ashen Reach

An original browser strategy game about growing a medieval fantasy city into a star-faring civilization. Everything runs in plain JavaScript and three.js, with no build step.

- **The city.** Grow your city through seven Ages to City Level 100, and beyond it with the Legacy and Ascension. Every building has an inspector, milestones and specializations. A construction planner and a royal administrator keep work going while you're away. You can also walk around the city in 3D and edit its layout.
- **The Research Atlas.** 88 technologies and 9 Masteries across 12 disciplines, with breakthroughs, path planning and parallel scholars.
- **A living world.** Four autonomous civilizations, each with its own economy, rulers, generals, wars, sieges, markets, caravans and a Chronicle. You lead through a national doctrine, Crown Decisions and intelligence.
- **Commanders.** 275 commanders (the first 60, 200 more in `roster2.js`, and the 15 nation founders) with duties, talent roads, leadership, abilities, gear and a full Commander Studio (planner, simulator, library and creator).
- **The stars.** From the Age of Discovery (City Level 41): a spaceport, fitted starships, a star map and expeditions.
- **Long-term play.** Chapters, events, the Legacy, Ascension, and offline catch-up that never punishes absence.
- **Tutorials.** Guided tours for every system. Every step can be skipped or reversed, and you can replay any tour from the Guide. A step that waits for an action checks that exact action (the Sunfields step waits for Sunfields, and points at the Keep first when the Keep holds Sunfields back). Steps that point into the side panel open the right sub-tab and keep the tour card clear of the panel. *First steps* watches the first battle land and opens its report before moving on to diplomacy.
- **Notifications.** Toasts are plain text; the same message again folds into one toast with a count; at most four show. The developer console button and hint show only with `?dev` in the address or after the console has been opened once with the backtick key.
- **Battle rounds.** A report's round count is the number of rounds fought; the replay has one point per round and ends on the report's survivors (a rout's pursuit belongs to the last round).
- **Oracle losses.** Under the odds, the Oracle gives expected losses with a likely range (10th to 90th percentile of its simulations), split into wounded (three quarters of the fallen, while Healing Hall beds last) and dead. *Costly victory* marks a march that should win (80% or better) but lose at least 35% of its troops.
- **Realm Power.** The ⚜ number in the top bar lists its sources when you hover it (troops at home, troops marching, buildings, commanders, fleet); click it for each source line by line. Buildings count level² × 25 each, commanders their level × 40 × (100 ÷ the top commander level).
- **Claim all.** The Guide's Tasks and Chapters lists collect every finished reward at once, with one summary toast.
- **Promotion.** Each troop line's card shows how many older troops can move up to its best open tier. Promoting one costs the difference plus 10% (about half a new troop) and takes 60% of its training time; the window compares both. Promotion keeps the army's size, while training adds troops, so promote to fill Leadership-capped marches with better troops, and train to grow. **Promote automatically** (in Auto-training) promotes the line with the most older troops whenever the War Hall is free, before any new batch, above the same reserve. Both keep going while the game is closed: each time the War Hall would have freed up, the next batch starts from that moment, for up to 12 hours.
- **Starborne Campaign** (`starborne.js`). Chapters 1–4 are missions with ships you assign: an escort (needs a cargo ship), a recon (one or two fast ships; reveals the boss's strong phase), a rescue (400 cargo) and the Rustwake Corsairs, a three-phase boss whose won phases persist and whose strong phase you can prepare for with a tactic. Sorties keep their ships until they return, damage hulls (repaired while docked or for starmetal), and each chapter ends with a lasting choice. From chapter 5, chapters count only ships docked at Aurel and need their region's system charted.

## Player guide

**[The player guide](https://syntheticautomation.github.io/emberveil/docs/)** has strategy for the opening, the Ages and what the Keep needs for each, and charts for every building's cost and build time from level 1 to 100, troops, commander talent points, Leadership and XP, camp power and spoils, bands, chests and speedups. Its numbers come from `docs/data.json`, built by `docsdata.js` from the game's own formulas; a QA test fails if they ever differ.

## Play it
**Play in any browser: https://syntheticautomation.github.io/emberveil/**

It works on any computer, network or browser with nothing to install.

**The welcome screen** (`welcome.js`) greets a new player before the First steps tour and asks how to keep the realm:
- **Sign in with Google**: the realm is kept in your own Google Drive and plays on any device. If your Drive already holds realms, you can continue one right there.
- **Create an account**: opens Google's sign-up in a new tab; come back and sign in.
- **Play without signing in**: the realm stays in this browser, including after you close it. The game asks the browser to treat its storage as persistent. Clearing the browser's *site data* still erases a game kept only in the browser (clearing just the cache does not), so in Chrome and Edge you can also **keep a save file on your computer** that the game updates as you play (`savefile.js`). It survives clearing the browser; **Returning? Open a save file** on the welcome screen brings the realm back.

Before the game begins, the game explains that **it saves itself** (on the "Just play" screen itself, or on one last card if you signed in): every 30 seconds, at each in-game dawn and when you leave the tab, to your Google Drive every 2 minutes if signed in, to your save file about once a minute if you linked one, plus rotating backups every 5 minutes, hourly and daily.

To play the same game everywhere later, open ☰ Menu and **Sign in with Google**: your games sync through your own Google Drive (see *Cloud saves* below). Without signing in, each browser keeps its own saves, and ☰ Menu → Export / Import moves a game by file.


**Your city's name.** Your city is founded under your nation's name (The Roman Republic founds "Roman Republic"). When the Ember Keep reaches **City Level 3** you are asked to name it yourself (or keep the current name), and you can rename it any time by tapping the name in the City tab. Every report, letter, notice and map label uses the current name.
## Running it locally
To run your own copy you need Python 3. Run:

```
python serve.py
```

Then open http://localhost:8793. Press the backtick key (`) for the developer console.

## Time, defence and automation
- **Real calendar.** The clock shows your local date and time. Day and night follow your local hour, and the seasons follow the real month (dev console: `time 14`, `season winter`, `time real`). Daily tasks reset at local midnight; weekly events and the Eternal Ladder close on Monday at local midnight. A realm founded less than two days before the week closes is not ranked for it. The living world's own simulation still runs at play speed; only its dates are shown on the real calendar.
- **Newcomer's Peace** lasts through the Founding Era (until City Level 11) and at least two real days after founding. You get a day's warning before it ends, and the City tab's Overview has a Lift early button.
- **Defenders who fall** all go to the Healing Halls while there are beds. Beyond that, the fallen die.
- **Raid protection.** Part of each resource can never be plundered. It comes from the Keep, from that resource's own building and from the **Royal Vault** (`defense.js`). The Vault also pays interest on the gold it guards. A winning siege damages it, and at 0% it is breached: raiders can reach its share until it seals again at 60% (+4%/h, or Repair now). Its specializations are Counting House, Deep Strongroom and Sealed Granaries.
- **Administrator never idles for long.** It prefers its three best picks, and waits for them only when the best will be affordable (above its reserve) within about 10 minutes; otherwise it starts the best upgrade it can afford now. The builders card says what it is saving for, or that the plan and administrator are paused.
- **Spare builders.** A plan often has only one step it can start at a time (a goal usually waits on the Keep, and a building takes one builder). Builders the plan can't use take the policy's best other upgrades, never the Keep, and only when the spending delays the plan's next waiting step by no more than 2 minutes (or a tenth of its wait). The Royal Log marks these *Spare builder*. An idle builder's line in the City tab says exactly why it waits (the step, the resource and the amount short). The **bottleneck** is the first planned step that has to wait for income, with that step's own wait; the treasury shows the full planned spending separately. Appoint the administrator to choose for them with its own policy and reserve.
- **Administrator.** *Never upgrade the Keep* applies to every policy, to a plan's prerequisites and to offline building. A plan you make for the Keep itself still runs. The *Max out this City Level* policy raises everything else to the Keep's level.
- **The city grows** by 4 tiles every 10 City Levels: 26×26 at founding, 66×66 at City 100.
- **Gathering deposits.** Every deposit has a level, 1 to 100, like the marauder camps, and richer ones lie farther from your city (`nodes.js`). A deposit holds `base × lvl^1.3` (base 7,000 grain or timber, 6,000 stone, 2,500 gold; ±15%) and gathers `1 + 0.03 × (lvl − 1)` times faster. You can gather deposits up to your City Level. **⛏ Find a deposit** (under the map lenses) picks a resource and level and flies to a free one, or your prospectors find one in the land you have explored (20 seconds between finds). **Auto-gathering** goes for your resource, or *whatever is lowest* (fewest hours of stock); it weighs every free deposit you can gather (finding a top-level one if none is near) against your three best gathering commanders, each with a second commander and the biggest march their Leadership allows (best carriers first, siege engines stay home), and sends the trip that brings home the most per second, travel included. Gathering marches take two commanders like attacks.
- **March slots.** How many of your armies can be out at once, by hand or on Auto-expeditions: 2 at the start, a 3rd at City Level 11 (the Age of Settlement), a 4th at 26 (Kingdoms), a 5th at 41 (Discovery) and a 6th at 56 (Empires). The Field Armies header shows slots in use and when the next opens.
- **Auto-expeditions** (`expeditions.js`, in the Army tab). Farm marauder camps or gather resources on a loop: number of marches, duration (up to unlimited), no camp level to set: **each launch goes for the highest camp the chosen commanders can beat**. The Oracle tests every level (binary search, 1-100) with the commander pair's fullest march and takes the top one it wins at your odds while bringing home at least your **Bring home** share of the march (85% by default, 60–95%), then sends the smallest force that does it, confirmed over 80 simulated battles (adding 10% at a time if the edge doesn't hold) to the nearest free camp of that level (or lower ones, when a camp's band turns out tougher than the estimate; if none is free, one rises near your city). The next-strongest of your picks rides along as second commander, victory odds, the share kept home, and a hold while enemies march on you. On Autopilot the Oracle picks troop mixes and the smallest winning force. You choose **which commanders** it may send (tap faces on or off; Clear empties the list and marches wait until you choose at least one; commanders who join later, from the Ember Altar or anywhere else, are added to your picks automatically) and **who it raises first**: *Raise my best* (default: highest rarity and stars first while below their level cap, so new Epics and Legendaries catch up), *Lowest level first* (evens out the roster) or *Strongest first* (fastest clears). **Every march takes two commanders**: the second is the next of your picks in that order (under *Strongest first*, the one with the most Leadership), so two of the commanders you're raising share each march's XP (the second earns about 65%). Under *Strongest first*, leaders and partners are ranked by simulated battles against a camp your army comfortably beats (`pairpick.js`), not by Leadership. If none of your picks is free, any idle commander rides along; with fewer than two commanders free, the march waits. The march log names both. It sends the first of your picks, in that order, that can beat a camp under those rules. You can also set each march by hand. If none of the first four in your focus order can win, your three strongest free picks are tried before a march waits, and a pair that just failed waits five minutes (or 10% more troops) before it is asked again. **Time away is played out**: when the page sleeps (a hidden tab, a sleeping computer) or the game was closed, your marches and the expedition loop are replayed over the time away, up to 12 hours, in short slices while the realm holds still behind a quiet *The Reach catches up* screen (time away, progress, marches sent/won/lost; no map drawing, battle sounds or per-battle popups until it's done). Time away beyond 12 hours isn't counted: the screen says how long you were really gone and how much of it was kept. Each log line keeps the time it really happened, and a *While you were away* line sums it up. Rival armies stay frozen, as before: nobody attacks you while you're away.
- **Resource bar.** Shows Grain, Timber, Stone, Gold, Starmetal and Ember Sigils. Hover any of them for its sources and uses. Grain, Timber, Stone and Gold also show their income per hour and raid protection; Starmetal and Ember Sigils arrive in batches, so they show no income.

## Difficulty and threats

- **Camps fit their lands** (`campscale.js`). Marauder camps run from **Lv 1 to 100**. A camp's level follows the realms around it: half from the average City Level, half from the army power nearby (the camp an army about twice its strength beats), with the nearest cities counting most. Most camps sit near their lands' level, some are easier, a few are a stretch.
- **Clear one, another rises.** When a camp falls (to you or a rival), a new one rises at once elsewhere in the same lands. On top of that, a new camp appears every 2 minutes while there are fewer than 700 on the map (and a deposit every 30 seconds while there are fewer than 780), and a fresh beatable camp near home at most every 4 minutes.
- **Camps grow bolder.** Every 90 seconds, the camp furthest below its lands' level gains 1–3 levels (never one under attack). Camps near your city never grow past what your army can beat.
- **Settlements** (`settlements.js`). Every province you hold is a settlement whose kind comes from its land and grows with Development 1–5: Farmland Steading → Farming Village → Granary Town → Market Town → Breadbasket Seat; Woodland Woodcutters' Camp → … → Forest March; Hills Quarry Camp → … → Hill Bastion; Highland Shepherds' Croft → … → Highland Hold; Coast Fishing Hamlet → … → Free Harbor. Walls go Open fields → Palisade → Stone walls → Fortress (Fortifications 0–3). Tap **Develop ›** or **Fortify ›** on a province to open its window: what the place is for, what it adds to your realm now (a share of every resource's production, its garrison, its defense and how long a siege lasts), and for the next level a now → after table with cost and time.
  - **Development** adds production (each level +0.25 × the land's yield × 3%), +350 garrison and pulls unrest down by 3. Takes 10 min, 20 min, 40 min, 1 h 20 min (levels 2–5).
  - **Fortifications** give defenders ×0.15 each, +400 garrison, +40 s to every siege and −2 unrest. Take 15 min, 45 min, 2 h (levels 1–3).
  - One project per settlement at a time, paid up front; cancel for a full refund. No new works during a siege; works are lost if the province falls.
- **⛺ Find a camp** (`campfinder.js`, under the map lenses). Slide to any level from 1 to 100 and the camera flies to a free camp of that level in the land you have explored. If there is none, one rises at a random explored spot (one every 20 seconds of play, up to 46 camps). The Skywatch Spire widens the land you have explored.
- **Fledgling camps.** Three camps of Lv 1–5 always stay on the map, in the weakest lands, so a brand-new realm, yours or a newcomer's, always has something to fight. A cleared fledgling is replaced by another.
- Marches move at 11 map units a second.
- **Attacks on your city are real fights at every stage.** A rival never sends its whole host: the Oracle sizes the attack against your garrison, walls, warden, allies and doctrine, so a neutral raid has a 25–40% chance to beat you and an attack at war 45–65%. Each rival attacks at most every 30 minutes at war, every hour otherwise.
- **Rivals keep pace.** They recruit the troop tier your City Level has opened.
- **The Oracle sees what a battle sees.** Estimates include the enemy general, your allies' help and your doctrine, so the garrison report's odds match real defences.

## Where rewards come from

Each part of the realm pays in its own coin:

| Activity | Gives |
|---|---|
| ⚔ Marauder camps | resources, commander XP, gear, crafting materials, relics, chests (Ember Sigils, commander fragments) |
| 🏗 Building, research, gathering, tasks | 🥾 Waystones: +1 per building, research and gathering trip; +2 a daily task, +5 a weekly task, +3 a chapter. Plus speedups from City Levels, tasks and chapters |
| 🥾 The Wayfarer's Road | speedups, shrine blessings, trades, encounters for XP; and only here: the Wayfarer set, road titles, Pilgrim's Crowns |

## The Wayfarer's Road

The 🥾 button under the map lenses opens a board-game road of **48 stops in four legs** (the Ember Fields, the Fenward Marches, the Greyspine Pass, the Ashen Reaches). Each step costs one **Waystone** (hold up to 40; you start with 5).

- **Crossroads** every fourth stop: the **High Road** (encounters, treasure, wayside tales) or the **Low Road** (shrines, traders, tales, treasure). You see the next three stops before you choose.
- **Encounters**: one commander against a foe, with the chance shown before you roll (level, rarity and stars raise it). A win pays resources and XP (sometimes treasure); another try costs a Waystone, or go around.
- **Shrines**: pick one of three blessings for an hour of play: construction or research +15%, gathering +20%, attack +8%, commander XP +25%.
- **Traders**: 5 common materials for an Ashen Glass, 12 Ember Sigils for a build speedup, or gold for 2 Waystones.
- **Wayside tales**: two choices; one is safe, one is a gamble.
- **Treasure**: speedups, Ember Sigils, resources or materials.
- **Landmarks** end each leg with a **Wayfarer** set piece (standard, helm, armor, weapon; Runed on the first walk, Emberforged and Crownforged later; 2 pieces: commander XP +10%, 4: XP +15% and march speed +6%) and a title. The Wayfarer set drops nowhere else.
- Finish all four legs for a **Pilgrim's Crown** (+1% production each, up to 5) and a new, harder and richer road.

The code is in `journey.js`.

## Speedups

Speedups cut time off **construction and research** (not training or the shipyard), in 12 sizes: 1m, 5m, 10m, 30m, 1h, 2h, 4h, 8h, 12h, 24h, 3d and 7d. **General** speedups work on both; **Building** and **Research** speedups only on their own. Every construction and research queue has a **Speed up** button: use them one at a time, or **Finish now**, which picks the fewest speedups that finish the queue and then drops any it doesn't need. They come from building up, not fighting: the Wayfarer's Road, daily and weekly tasks, chapters, event milestones and every City Level. Camps and chests don't drop them. Your stock is on the City tab's Overview. The code is in `speedups.js`.

## Leadership

Each commander can lead a limited number of troops: `(400 + 150 × level) × rarity (×1 Common … ×1.75 Legendary) × stars (+12% per star) × ascension (+5% each) × gear (+2% per equipped item per rarity tier) × realm 'lead' bonuses`. **No march sets out without two commanders** (attack or gather, by hand or on Auto-expeditions); the second adds half of their Leadership. The march screen (`marchui.js`) is one short sheet: two commander slots (March stays disabled until both are filled) (tap one for a single row of commanders, the best pick first, or ★ Best, which on a camp march weighs pairs by simulated battles: every free commander leads a few test battles, the best leader tries every partner, and the top 6 leaders × 8 partners fight 24 battles each; win chance first, then troops brought home, then how much more of your march than of theirs is left), sliders for the troops you have with Max / Half / Clear, a Leadership bar, a summary line with the Oracle's odds, the commander bonuses folded away, and the March button always in view. Its sliders stop at the Leadership limit; auto-expeditions size their armies within it. Rival realms and marauders are not limited. The code is in `leadership.js`.

## Gathering speeds

Resources gather at different speeds: grain ×1.3, timber ×1, stone ×0.75 and gold ×0.5. The deposit's info card and the gathering screen show it.

## Marauder bands

Every camp belongs to one of six bands (`marauders.js`). A band is as strong as any camp of its level, but shaped differently:

| Band | Troops | Edge | Weak to | Known for |
|---|---|---|---|---|
| 🐺 Wolf Den | Dire wolves (cavalry) 70% | attack ×1.12, defense ×0.9 | Infantry | Grain ×1.6 |
| 👺 Goblin Warren | Slingers (archers) 55%, spearlings 35% | ×0.95 / ×0.9 | Cavalry | Gold ×2, double Goblin Scrap |
| 👹 Orc Warband | Brutes (infantry) 65%, rams 20% | ×1.05 / ×1.15 | Archers | Stone ×1.7, gear odds ×1.5 |
| 🪓 Barbarian Clan | Axemen 40%, horse-lords 35%, skirmishers 25% | ×1.1 / ×0.95 | Archers | Timber ×1.7, commander XP +10% |
| 🏴 Raider Camp | Riders 45%, bowmen 45% | ×1.05 / ×1 | Infantry | All resources ×1.25, two chests |
| 💀 Ashen Cult (Lv 12+) | Ash-priests 40%, bone engines 30%, hollow knights 30% | ×1.1 / ×1.1 | Cavalry | Rare chests ×3, relics ×2 |

The map label shows the band's icon and **easy / risky / too strong** measured against your **best march**: your two idle commanders with the most Leadership, filled with your strongest troops at home (not your whole army, which a march can't carry). The camp card shows that number, the band's units, weakness, reward and chest odds, so the label agrees with the Oracle. Camp levels near your city also follow what you can actually send. Fledgling camps are only wolves or goblins.

**Chests.** Every victory opens one spoils chest (two for Raiders), rolled by camp level:

| Chest | Odds at Lv 10 | Inside |
|---|---|---|
| 📦 Wooden | ~66% | one resource (30% of a camp's spoils), 50% a crafting material |
| 🧰 Iron | ~26% | two resources (60%), 1-3 Ember Sigils, 2 crafting materials |
| 💰 Gold | ~5.8% | all resources (120%), 3-6 Ember Sigils, 3 fragments of a commander, 3 materials and an Ashen Glass |
| 🔥 Ember | ~0.5% | 10 fragments of an Epic or Legendary commander (or 25 Ember Sigils), 3 Ashen Glass |

Gold and Ember odds rise with camp level (and ×3 against the Ashen Cult). Everything a fight turns up (resources, chest, materials, gear, relics, sigil caches) is gathered into **one Spoils summary** on the toast and in the battle report; on Autopilot only Gold and Ember chests make a toast.

**Commander XP.** A camp victory gives the leading commander 70 × camp level XP (45 × for the second): **×1.15 when you send the march by hand, ×0.92 on Autopilot**.

## Camp spoils

A camp's spoils grow with level as `120 × lvl^1.75` of each resource (gold is 30% of that), a little faster than camp strength (about `lvl^1.6`), so a stronger camp is always worth more for the troops it costs: Lv 1 gives 120, Lv 10 about 6,700 and Lv 33 about 54,500. Commanders earn 70 XP per camp level on a win (45 for the second commander) and 15 on a loss. The camp's info card shows the expected spoils and its relic chance.

## Relics of the Reach

Marauders carry off more than grain. Every camp victory has a small chance (1.6% at Lv 1, about 3.5% at Lv 33, at most 6%) to turn up one of 24 relics, each with its own story from the history of the Reach, in four rarities: Curio, Relic, Heirloom (camps Lv 15+) and Mythic (camps Lv 30+). A relic is kept forever in the Reliquary (Annals) and adds a small permanent bonus (0.5% to 4%); a second copy melts into Ember Sigils. Camps sometimes hide a cache of Ember Sigils instead. Finds are marked on the fight in the War Ledger. The code is in `relics.js`.

## Realm Talents

Lore tab → **Realm Talents**. 3 Realm Points per City Level, plus chapters, events, the Ladder and Ascension. One full respec a day is free.

- **Five disciplines**, each a painted land with its own roads: Economy, Military, Construction, Diplomacy and Astral. Every discipline has minor (1 point a rank), major (3), keystone (5, at most two), legendary (8, one) and hidden (3) talents.
- **Depth.** A talent at depth *d* needs 3·*d* points in its discipline, plus the talents its road names.
- **The Crossroads.** Eighteen talents bridge two disciplines (4 points; 15 points in each parent). Three triune talents need 20 in each of three and must be found first.
- **Hidden talents** are found by playing. The **Journal** gives a clue once you're a third of the way and remembers finds across realms on this device.
- **Orders.** Some talents add buttons: ring the Golden Hours, escrow Ember Futures, let a resource lie fallow, call the Congress of Ash, temper troop lines with starmetal, call Starfall on a camp, and more.
- **The sky.** The Moon of Aurel (every 8 world days), the Ember Comet (every 20) and the Warden's Pulse (every 5) open windows that Astral talents use. All three meet once every 40 world days.
- **Plan mode** tries a build without spending, with undo, redo and a comparison, then commits it whole. Builds save and share as codes (`EV2:…`).
- **Take back** the last talent within 2 minutes if nothing was fought since. Respecs, take-backs and plans that drop talents wait while an attack is out, a Starborne sortie is under way or temporal debt is unpaid.
- **Titles** follow how your points are spread. Battle reports list the talents that fired; each talent shows what it has done for you so far.
- Saves from before Realm Talents get every earlier point back, free to spend, with the day's free respec restored.

## The City tab

The City tab has four sub-tabs, each with a badge when something needs you: **Overview** (your city's Age and progress, production per hour, the Age gate, Newcomer's Peace, your nation, builders and speedups), **Buildings** (every building in folding groups by class; a green number counts the ones you can upgrade now), **Plan** (the construction plan and the royal administrator, with its reserve and Keep options folded under *Options*) and **Defense** (raid protection, the Royal Vault and the Healing Halls, with a link to the Army tab's garrison report). Details live in tooltips: hover a card for its role, next milestone or the full rule. The layout lives in `citytabs.js`.

## A clean interface

Long tabs are split into sub-tabs, and long lists fold. Badges show where something needs you (a green number means something is ready to claim, build or upgrade), and the details live in tooltips.

- **Heroes:** the roster is a portrait grid, coloured by rarity, filterable by troop line and sortable (rarity, level, stars, Leadership, talent points to spend, ready first, name, newest; the choice is remembered). Badges on a portrait show unspent talent points (green), a star ready to raise (gold) and a commander in the field (⚔). Commanders not yet recruited sit below the roster, greyed (**Hide** folds them away); tapping one previews their line, duty, lore and signature, with how to recruit them and progress so far (fragments, questline steps, deed count or festival).
- **Guide:** four sub-tabs: **Now** (the Steward), **Tasks** (daily and weekly), **Chapters** and **Tours**.  A step about one commander (such as raising their stars) opens their window over the Guide.
- **Fleet:** the hull catalogues fold, and only open hulls plus the next one to unlock are listed.

## The Army tab

In the City tab's **Buildings** list, the **Ember Keep** is pinned at the top because it caps every other building's level. A building at the cap says which Keep level it needs, with a link straight to the Keep.

The Army tab has four sub-tabs, each with a badge when something is happening there: **Train** (auto-training, your troops at home, the training queue and training by line), **Healing** (the Healing Halls: wounded troops, beds, healing time and Heal all now; the badge counts the wounded), **Defend** (the garrison report, its strengths and weaknesses, and the Oracle's odds against every army marching on your city; a red badge counts them) and **Field** (the War Ledger summary, auto-expeditions and your armies in the field). The layout lives in `armytabs.js`.

## Buildings that open with City Level

Twelve more buildings open as the Keep rises: the Grand Market (City Level 5), Royal Stables (12), Archery Range (16), Masons' Guild (20), Veterans' Tavern (24), Siege Workshop (30), Temple of the Ember (36), Star Observatory (45), Caravanserai (52), Ember Foundry (62), Hanging Gardens (75) and The Colossus (88). Each works like the original buildings (Keep-capped levels, milestones at 10, 40 and 70, two specializations at 25, the planner and administrator, its own 3D model) and adds a steady bonus every level: gold, cavalry, archers, construction, commander XP, siege, troop health, research, carry load, attack and training, production. The City tab's Buildings sub-tab shows the next two locked buildings and the level they need; an unlock announces itself and puts an empty lot in the city. They live in `districts.js`.

## Equipment and crafting

Commanders wear four pieces (`gear.js`): a weapon (attack), armor (defense and health), a helm (health, morale, ability power) and a standard (march speed, load, XP). Rarities: Worn, Tempered, Runed, Emberforged, Crownforged; sets add bonuses at 2 and 4 pieces; reforging goes +1 to +5. A piece is worn by one commander at a time: pieces another commander wears show *Worn by* in the Armory with no Equip button, so to move one you unequip it from its wearer first. Pieces drop from camps and come from the Forge (a random piece for resources).

**Auto-equip.** Each commander's Equipment has **Auto-equip** (the best pieces nobody else wears) and **Unequip all**; the Heroes tab and the Armory have **Auto-equip all** and **Unequip all** for every commander at home. A piece's worth counts each stat against its base roll, weighted to the commander: their own troop line's attack most, other lines little, gathering stats only for gatherers. The best piece per slot is compared with each set's loadout (as many of that set's pieces as the armory holds, the best piece elsewhere), with set bonuses counted at 1.5×, so a set wins over loose pieces of about the same strength. Auto-equip all takes everyone's gear back and lets commanders choose in turn, Legendary first, then by level. Commanders who are away keep theirs.

**Crafting** (`crafting.js`, ⚒ on the Heroes tab and in the Studio's Armory). Each band leaves a material when beaten (`1 + level/15`, sometimes one more): 🐺 Wolf Pelt (steers Stormrider), ⚙ Goblin Scrap (Ironhollow Siegeworks), ⛓ Orc Iron (Ashen Warden), 🪓 Clan Leather (no set, 1.5× quality), 🧵 Raider Silk (Greenwood Hunter), 🔮 Ashen Glass (Ember Rite, 3× quality, from the Cult). Iron chests add 2 materials, Gold chests 3 and an Ashen Glass, Ember chests 3 Ashen Glass; salvaging gear returns 1 + rarity materials. At the bench pick a slot and up to 10 materials, for `200 + 50 × City Level` gold. Rarity bias = `0.03 × Σ(quality × count) + min(0.15, 0.004 × City Level)`, rolled like any drop; the bench shows the exact odds as you add. Three or more of one set material give that set with chance = its share of the load (Tempered or better). 5% of crafts are Masterworks (one rarity higher). **⚡ Craft all** crafts until materials or gold run out, ten materials at a time with the highest quality first (Ashen Glass, then Clan Leather, then the rest); fewer than ten left over stay in store unless nothing has been made yet. **✦ Any** crafts the slot the armory holds the fewest pieces for; the Craft all button names the slot it will make. The bench keeps its place as you click. **⟲ Uncraft** (on any crafted piece nobody wears, and **⟲ Uncraft N crafted** in the Armory for every unworn crafted piece of the slot being viewed) returns exactly what the piece cost: its materials, its crafting gold and the stone and gold of every reforge. Each crafted piece keeps its recipe; a crafted piece with no recipe on record returns a full load (ten of its set's material, or two of each common one) and today's crafting gold. Forged and dropped pieces are salvaged instead.

**Armory** (`armory.js`, **⛨ Armory** in the top bar, on the Heroes tab and in the Studio). Every piece in one screen: slot tabs with counts, a rarity bar (tap a colour to filter), spare/worn filter and three sorts (best, newest, most reforged), 60 pieces at a time. Each piece can be **🔒 locked**; locked pieces are skipped by every bulk action and by auto-salvage. **Salvage N** salvages every spare, unlocked, non-crafted piece shown; **⟲ Uncraft N** uncrafts every spare, unlocked crafted piece shown (both confirm first). **Auto-salvage**: tick any rarities, Legendary included, and each new camp drop or Forge piece of a ticked rarity is salvaged the moment it arrives (same return as salvaging by hand). Options: **Keep set pieces**, **Keep upgrades for any commander** (a piece worth more to someone than what they wear in that slot). Locked, worn, crafted and Road pieces are never auto-salvaged. Pieces that already match the rules are outlined, and one button salvages them. The Armory shows 40 pieces at a time (**Show more**). Auto-equip picks each slot's best piece and each set's best piece in a single pass over the armory.

## Keep prerequisites

Each new Age asks the Keep for building levels (shown on the City overview) and, since this update, three deeds as well (`keepreqs.js`):

| To enter | Army (troops at home and marching) | Research done (Atlas discoveries + tech levels) | Camps beaten |
|---|---|---|---|
| The Age of Settlement (City Level 11) | 1,500 | 4 | 10 |
| The Age of Kingdoms (26) | 10,000 | 15 | 50 |
| The Age of Discovery (41) | 40,000 | 35 | 150 |
| The Age of Empires (56) | 100,000 | 60 | 400 |
| The Age of Ascendancy (71) | 250,000 | 90 | 800 |
| The Age of Legacy (86) | 500,000 | 120 | 1,500 |

## Playing on a phone

`mobile.js` and the `body.mobile` rules in `style.css` take over on screens up to 760 px wide (or short touch screens held sideways). The side panel becomes a bottom sheet: its tab row is the bottom bar, a tab opens the sheet, and tapping the open tab or the map closes it. Windows rise from the bottom at full width, the top bar keeps only the resources, speed, Menu and ?, and everything clears the notch and the home indicator (`viewport-fit=cover` with `env(safe-area-inset-*)`). Held sideways, the sheet is a column on the right.

- **Gestures.** One finger pans. Two fingers pinch to zoom on the realm map, in the city and on the star map; in the city they also twist and tilt the camera, which stands in for right-drag. A double tap is a double click. A finger may wander 10 px and still count as a tap.
- **Map tools.** A ⌂ button flies home (the H key). The lens menu folds to the lens in use; tap it to unfold.
- **Wording.** Tour cards and hints written for a mouse and keyboard ("scroll to zoom", "hover", "Ctrl+Z") are said for touch (`Mobile.words`).
- **Talents.** A commander's window has a **✦ Talents** button (with the points left to spend). The Commander Studio opens with a switch at the top: **Road** (the talent tree fills the screen, the chosen talent and its Learn button sit beneath), the **commander** (portrait, signature, gear, record, titles) and **Builds** (plan, respec, saved builds, library, compare, simulator). Armory, Training, Library and the rest open full screen with **‹ Back**. Two fingers zoom the tree. The tree pans to keep the selected talent in view as you learn. After a free respec the road dims and the view glides back to the first stop (instantly with reduced motion). Once a commander has a point spent, **⚡ Quick spend** (beside Learn) puts every free point up the road you last learned on, stop by stop, taking the option that does best for that commander at each crossroads: a short run of the battle engine for combat roads, the bonus itself for gathering and fleet roads. In a plan it spends the plan's points.
- **Research Atlas.** A switch between **Atlas** (the tree, with the chosen research and a pinned **Research now** button beneath) and **Plan** (scholars, the queue, search and filters). Two fingers zoom.
- **Everything else.** The wardrobe puts the captain on top and the controls below. Ship fitting, the crafting bench and the Wayfarer's Road rise from the bottom at full width; two-pane windows stack. Steward tips are slim and wait while the sheet, a window or a full-screen page is open. Toasts wrap; only the newest two show. The Welcome back summary shows four events (the rest are in the Chronicle).
- **Memory.** Phones keep 120 terrain tiles cached instead of 240.
- **Tour.** *Playing on a phone* (4 steps) is offered on phones.

## The realm map

`bigworld.js`, `engine.js`. The map is **38,400 map units across**.

- **Seven factions, 27 rival cities.** The Vharr Dominion, Sylvan Concord, Duskmere Covenant, Ironhollow Holds, Star Frontier and the Wanderers hold four cities each; three rival houses hold the Ashen Reach. Every city is its own rival realm: its own name, ruler and house, nation of origin (which tilts how it first regards you: feared −8, trusted +8), army, treasury, diplomacy and province. Capitals stand at least about 27% of the map apart where the land allows; a faction's other cities stand 6–19% of the map from its first city and at least 8.5% from any other, and start as allies.
- **Camps and deposits:** 700 camps and 780 deposits. About 12% rise within 1,600 of your city, 63% within 1,150 of a rival city and the rest in the open wilds; no spot gets more than 6 within 260 map units.
- **Rival armies** recruit up to what their lands can muster, `(2200 + 8800 × economy) × (1 + days / 3)` (economy 0.12–3, relative to the start). Soldiers above 1.2 times that (hosts home from war, merged armies) drift away at 0.1% a second.
- **Long roads.** Past 600 map units a march moves `√(distance / 600)` times faster (`roadMul`), so speed-1 troops cross 3,000 map units in about 2 minutes. The same holds for rival hosts and caravans.
- **The Skywatch Spire:** sight `260 + 300 × Spire level + 120 × Starmap Cartography` map units, and a **watch range** of 2.5 times that: rival cities inside it are spotted, and their planned attacks show on the map.
- **The map.** Terrain is a 1,200-cell heightmap with mid-scale and fine noise on top, painted in 256-pixel tiles at 16, 4 and 1 map units a pixel (from zoom 0.04, 0.15 and 0.6); below 0.04 the whole-realm overview is shown. Zoom runs from 0.02 to 4. Below 0.3 camps and deposits become dots. The fog of war is a 1,200 × 1,200 grid, saved run-length encoded.
- **Saves from a smaller map** are moved out when loaded: cities, provinces and hosts with the map; camps and deposits keep their place around their nearest city. A city the new coastline puts in the water moves to the nearest dry land; missing cities, camps and deposits are then added.

## Scouting

With a Skywatch Spire, tap a rival city and **🔭 Scout** (`scout.js`): gold `150 + 40 × its Citadel level`, out and back in `2 × clamp(distance / 30 / road, 12, 300)` seconds (`road` is the long-road speed-up below). The report (kept per city, newest only) shows its troops by line and its thinnest line, its stores of each resource, and your best march against its garrison. It is a snapshot taken when the scouts arrive; after 30 minutes it is marked out of date. One scout party at a time, plus one per 10 Spire levels.

## Building inside the city

In the walled city, **🔨 Build** on the bottom bar (or **U**) opens the build dock (`citybuild.js`): a row of cards, one per open building, with its picture, level, what it does, cost and time, and one Upgrade/Build button. **Ready now** (the default) lists only what you can start this moment; chips filter All / Civic / Economy / Military / Science. Tap a card and the camera flies to the building and selects it; buildings under construction show their progress on the card.

## The War Ledger

Annals opens on the War Ledger: every fight against a marauder camp (the newest 250), by hand or on autopilot. Each fight shows one line, and opens to up to three notes on what decided it (a troop line bleeding against its counter, a rout, fatigue, being out-moved, going in too weak, terrain), each with the talent road, keystone or army change that would help. A trends card over the last 30 fights shows the win record, average losses, which commander pairs did best, and any problem that keeps repeating. The Army tab carries a one-line summary that opens it. The full round-by-round report and replay are still a click away for the 40 newest battles.

## Realm battles

Next to the War Ledger, **⚑ Realm battles** (`pvplog.js`) keeps every battle with another realm, the newest 500: rivals attacking your city or your provinces, your sieges of their cities and provinces, and field battles against their hosts. The top card shows your record attacking and defending, plunder taken and lost, and troops felled and lost. A table gives your record against each realm (tap one to see only those battles), and filters show Attacks, Defenses or Defeats. Each battle opens to both sides' troops by line, the plunder, the wounded and the full report. Every opponent is marked as an **AI realm** or a **Player**; today all rivals are AI, and player realms will be logged the same way.

**The first defeat at home** (`firstloss.js`). The first time a realm breaks through your city's defenses, a letter opens with a lament. It names the attacker and shows how many of their troops you felled and how many you lost, line by line, plus what they carried off. It explains how many of your fallen are only wounded and how long the Healing Halls take to heal them. It ends with up to five steps chosen from the battle, each with a Go button: the troop line that beats their main line, a bigger garrison, wall commanders, higher walls, a commander at home, an ally, a Skywatch Spire, and the 3-day shield. It shows once per game, and the Guide can open it again for your latest lost defense.

## Portraits

Every built-in commander's portrait is a public-domain (or CC0) painting, print, mosaic or photograph from Wikimedia Commons, cropped to the face: Rembrandt, Titian, Dürer, Rossetti, Sandys, Ravi Varma, Gallen-Kallela, Fayum mummy portraits, Yuan court albums, Beato's samurai photographs and more. The nation founders use historical likenesses where one exists. `portraits/CREDITS.md` credits every work. Custom commanders from the Creator keep their generated portrait.

## Nations

A new realm chooses one of fifteen historical nations (Joseon, the Mongol Empire, Byzantium, Mali, the Song, Kamakura Japan, the Roman Republic, England, France, Ethiopia, the Aztec Empire, the Ottoman Empire, the Norse kingdoms, Achaemenid Persia and the Inca). Older saves are asked once. Each nation brings:

- strengths and weaknesses drawn from the realm's real levers (production, walls, loot, terrain, morale, research…);
- a power curve: early, mid, late or steady, which scales its strengths by City Level stage;
- a reputation (feared, trusted or neutral) that sets rivals' starting relations;
- an exclusive Epic founding commander from its history (Yi Sun-sin, Subutai, Belisarius, Sundiata Keita, Yue Fei, Tomoe Gozen, Scipio Africanus, Henry V, Joan of Arc, Amda Seyon, Moctezuma I, Mehmed II, Harald Hardrada, Cyrus the Great, Pachacuti).

Balance: every effect has a price in one value table (`NV` in nations.js). Strengths are scaled so that strengths minus weaknesses equal the same budget for every nation, and every curve averages 1 across the four stages, so nations differ in shape and timing, not total worth. QA checks both.

## Commanders, training and the background
- **Talent roads** (`talents.js`, `talents2.js`). Nine roads, each with six Acts of ten stops, then the Summit and Mastery: 97 talents per road (873 in all). **A road's length depends on rarity:** Common 2 Acts (41 points to the Summit), Uncommon 3 (61), Rare 4 (81), Epic 5 (101), Legendary 6 (121); later Acts are stronger (×1, 1.1, 1.2, 1.3, 1.45, 1.6). **Every commander reaches the Summit of their own road by their top level**, and Rare and up also get the 20 points of a second road's first Act: a head start at Lv 1 (Common 8, Uncommon 6, Rare 4, Epic and Legendary 2), then the rest spread evenly to 41 / 61 / 101 / 121 / 141 at Lv 20 / 30 / 60 / 80 / 100. Each ascension adds one more, for Mastery. **A stop opens only once the stop below it is maxed out** (every rank). Each Act ends in a capstone: Evolution, Keystone, Doctrine, Legend, then **Ascension** (Act V, Epic and Legendary: pick 1 of 3; transforms the commander's own signature: stronger, twice, or sooner) and **Mythic** (Act VI, Legendary only: pick 1 of 3 battle mechanics nothing else gives: *Rise from the Ashes* (once, below 30%, a fifth of the fallen return and morale goes back to 80), *Dread* (the enemy loses 2.5 morale a round and lands 8% softer), *Echo* (attack +45% every third round), *Rising Tide* (no fatigue, attack +3% a round up to +45%), *Aegis* (damage taken −30% above three-quarters strength), *Conquest* (attack +35% against walls, +12% elsewhere)). Builds from before this change are kept if they still follow the rules, otherwise refunded. Every stop shows its effect on the map and says where it helps most, and each road has a guide card (what it is for, strong for, weaker for, and what it has given so far). **Legendary roads** (`legendroads.js`): a Legendary walks their own version of each of their roads, with its own name (Simurgh's Harvest Road is *The Nest of Plenty*), every stop ×1.5, and a Summit of their own: twice the usual Summit plus a gift of their own. On a Legendary's Harvest Road the battle stops (formations, morale, camp attack, last stands, the battle Mythics) become gathering stops (gathering, load and the Bonus haul). Stops, ranks and costs are unchanged, so builds carry over.
- **Duties** (`roster2.js`). Every commander has a duty: their job in one word, with a real effect, in full when they lead and at half as the second commander, scaled by rarity (×1, 1.15, 1.3, 1.5, 1.75). Forager (+10% gathering, +5% load), Quartermaster (+14% load, +4% march speed), Outrider (+12% march speed, +3% opening attack), Camp Hunter (+10% attack against camps, +6% spoils), Raider (+14% spoils, +4% opening attack), Field Surgeon (+10% of the fallen only wounded, +3% reinforcements), Warden (+10% defending your city, +6% wall fighting), Siegebreaker (+8% against cities, +6% wall fighting), Duelist (+10% leading alone), Tactician (+10% partner strength), Invoker (+8% ability power), Bulwark (+3% defense, +5% formation), Spearhead (+10% opening attack, +2% attack), Anchor (+8% second wind, +8% morale), Avenger (+10% last stand), Mentor (+15% XP, +4% partner strength), Admiral (+10% fleet, +4% march speed). The first 60 commanders' duties follow their first road. The auto-gatherer, wall picker and expeditions read these effects, so they pick the right commander for the job.
- **200 more commanders** (`roster2.js`): 35 Common, 43 Uncommon, 52 Rare, 44 Epic and 26 Legendary across all seven cultures, each with a duty, a signature, a look and a backstory. They join the Ember Altar pools. Their portraits are generated faces; the first 60 have painted portraits.
- **Wall commanders.** Two commanders can be appointed to the Bastion Walls (`wallcmd.js`; tap the Walls in the City). Each adds `(0.04 + 0.0042 × level) × (1 + 0.1 × (stars − 1)) × (1 + 0.1 × rarity) + 0.8 × (defense + 0.7 × health + warding + 0.5 × fortification + average line defense)` to your city's defense, where the bonuses come from their level, rarity, talents and passive abilities. The second post counts at 75%, and the total is at most +150%. It multiplies the walls' own bonus, so it reaches every attack on your city, the Oracle's odds and the garrison report. A commander away on a march leaves their post empty until they return. The picker stars the recommended commander (the most defense on the wall now), lists commanders on a wall road first (the Shieldbearer's and the Engineer's, marked ♖, whose talents add warding and fortification as they level), and **★ Appoint the best** fills both posts.
- **Warning of an attack.** While an enemy army marches on your city, the edges of the screen pulse red, fading toward the centre, and a tag at the top names who is coming and when they arrive (`raidglow.js`). Tap it for the Defend tab. The red fades once the last army arrives or turns back.
- **One attack at a time, then the 3-day shield.** While a realm's army is on its way to your city, no other realm launches at you. When that battle is over, a shield goes up for 3 days (of play), always counted from the last attack on your city, win or lose: every other army still on its way turns back (even one that set out before the shield, so you are never hit twice in a row), planned attacks are called off, and no realm plans or launches a new one until it ends. The garrison report shows "Under attack" while an army is coming and "Shield up" with the time left. Rivals also hold off after a treaty and during Newcomer's Peace.
- **City shields.** A rival city gets the same 3-day shield once a siege of yours on it is over, and your other armies on their way there turn back. **No march can be sent at a city with a shield up**: its card on the map shows "Shield up" and the time left, Lay Siege becomes "Shielded", and the march screen's March button is disabled. Rivals can't launch at it either. Player cities will follow the same rule.
- **Nation units.** Every nation has a signature unit (`nationunits.js`) that replaces the tier-1 troop of its line from the start: Joseon's Hwacha Batteries, the Mongols' Keshig Horse Archers, Byzantine Cataphracts, Mandinka Horsemen (Mali), Divine Arm Crossbows (Song), Samurai Bowmen (Kamakura), Legionaries (Rome), Yeoman Longbowmen (England), Gendarmes (France), Shotel Warriors (Ethiopia), Jaguar Warriors (Aztec), Janissaries (Ottoman), Huscarls (Norse), Immortals (Persia) and Huaraca Slingers (Inca). It grows with the Barracks: attack, defense and health are `1.15 × (1 + 3.3 × ((Barracks − 1) / 99)^1.1)` times the tier-1 troop, ×1.15 at Barracks 1 and about ×4.95 (tier-5 strength) at Barracks 100. Training cost and time rise by the square root of that, so the unit stays good value. Troops you already have become the nation unit and grow with it. Rivals and marauders field the plain troop.
- **Signatures** (`sigcore.js`, `sigkits/<faction>.js`, `sigui.js`). Every commander brings one signature to battle: a rule of combat of their own, built from who they are (Anastasia is crowned below half strength and every opening move on her side fires again; Eadric holds a ford that makes a bigger enemy fight at his size until it breaks). **1★** opens the core; **3★, 5★ and 6★** add new triggers, twists and final forms; the numbers grow with stars and Ability power, and an Ascension adds 25% power. Both commanders of a pair bring theirs (the second at lower power), and every signature acts on one shared battlefield: moves fired, opening moves, marks on the enemy, hexes (weakened, exposed, smothered or captive moves), the fallen and sacrificed, temporary troops and turncoats, delayed blows, morale, routs and wipe-outs, so pairs interact. Limits: raising at most half the starting host per battle, turncoats at most a quarter of the enemy, two untouchable rounds per side, four signature acts per commander per round, a side's opening moves re-fired at most twice, no effect pushed back more than 3 rounds in all, and an echoed act never echoed again; summoned troops and turncoats never count as survivors; battles can be seeded and replay identically. The battle log marks signature moments, the report has a **Signatures** card (what each did, forms such as a crowned portrait), and the replay marks the rounds they acted. The Studio and the commander sheet show the signature card with its star tiers. **Gatherers** (the Harvest Road on any of their roads, or duty Forager or Quartermaster: 71 commanders, `harvest.js`) also keep a **gathering signature** for gathering marches: a main effect and a follow-up among Gathering speed (base 14%), Carry load (16%) and **Bonus haul** (10%: the chance a gathering trip brings home half as much again, without emptying the deposit faster; capped at 75%), ×(1 + 8% per rarity step), growing with stars and Ability power, in full for the leader and at half for the second. The full list is in the player guide and `design/SIGNATURES.md`.
- **The Ember Altar.** A call (10 Ember Sigils, ×10 for 90) brings **fragments** of one commander (Epic and Legendary newcomers excepted, below): Common 5, Uncommon 4, Rare, Epic and Legendary 3. Ten fragments recruit a commander; after that, fragments raise stars (10, 20, 40, 80 and 120 for 2★ to 6★), so stars come slowly. An Epic is guaranteed within 30 calls and a Legendary within 90. **Any Epic or Legendary call of a commander you don't own yet recruits them outright** (guaranteed or not); after that their calls bring fragments for stars. Saves from before this rule recruit any Epic or Legendary they already hold fragments of, once. The Exchange still sells a met commander's fragments for Ember Sigils.
- **Commander growth.** Commander XP is scaled by `CMD_XP_RATE` (0.5). Rarity sets each commander's highest level: Common 15, Uncommon 20, Rare 30, Epic 40, Legendary 60. Stars open that height step by step (40/55/70/80/90/100% from 1★ to 6★, never below 10). Every commander earns enough talent points by their top level to finish their own road to its Summit. Level feeds battle on one scale (`LV_K` = 100/60): attack +1.67% and defense +1.33% a level, so a Lv 60 Legendary fights as the old Lv 100 did; XP per level is `100 × (1.67 L)^1.5 × 1.67`. Older saves keep 60% of each commander's level (up to the new top) and their talents are trimmed to match. Marauder camps go to Lv 100 (they follow City Level and army strength), with a warlord past Lv 15 and new camp abilities at Lv 20 and 35. Rival armies and the Rift grow with your strongest commander.
- **Auto-training** (`musters.js`, Army tab). Its settings fold away until you turn it on. Trains the best unlocked tier toward your mix, never spending below your reserve, and can shift toward troops that counter an army marching on you. The **garrison report** shows each troop line's share, strengths and weaknesses, and the Oracle's odds that the walls hold against each incoming army.
- **March details.** Click any march on the realm map to see its commanders, troops by line, cargo and gathering rate.
- **Background tabs.** A Web Worker heartbeat keeps the game running on real time while the tab is in the background. Gaps over two minutes (a sleeping computer) are settled like time away from the game.

## Your saves
Saves live in the browser, protected in layers (`saves.js`):

- **Checksums.** Each save starts with a header holding its format, schema version, build, length and a checksum. A save that is cut short or damaged is detected instead of loaded.
- **Two copies.** Each new save goes into a second copy and is read back before the older copy is removed, so a crash mid-save keeps the last good save.
- **Schema versions.** Old saves are upgraded step by step (`MIGRATIONS`). A save from a newer build is refused rather than overwritten.
- **Backups in IndexedDB** (gzip-compressed): every 5 minutes (12 kept), hourly (24), daily (30), manual saves (10), safety copies made before a restore, damaged copies, and the last state of deleted games. Open them from ☰ Menu → Backups….
- **Export and import.** ☰ Menu → Export downloads a `.emberveil.json` file. Import checks a file and adds it as a new game; it never overwrites one.
- **A save file on your computer** (`savefile.js`, Chrome and Edge on desktop). Pick a file once from the welcome screen or ☰ Menu → *Keep a save file…*; the game rewrites it at most once a minute, on Save now and when you leave. It is an ordinary export, so Import reads it too. After a browser restart the browser asks again before a page may write to a file: click **💾 Resume saving**.
- **Disk copies.** Only when you run `serve.py` on your own computer (not on the hosted site): saves are also written to `Documents/Emberveil Saves/<game>/`, outside this folder: `latest.json`, one file per day (30 kept) and manual saves (10 kept). Set `EMBERVEIL_SAVE_DIR` to choose another folder, or untick the box in the menu.
- **Cloud saves** (`cloud.js`). Sign in with Google from ☰ Menu to keep your games in your own Google Drive, in a hidden app folder that only Emberveil can see (the game asks for no other access to your Drive). There is no Emberveil server: the browser talks to Google directly.
  - The game you are playing uploads at most every 2 minutes, on Save now and when you leave.
  - On another computer or browser, sign in with the same account; your games appear under *In your Drive* with **Play here**. Both places then sync the same game.
  - If another device saved newer progress since this browser last synced, nothing is overwritten. You choose which version to keep, and the other goes to Backups as a safety copy.
  - A Google sign-in lasts about an hour and is kept across reloads. After that, your first click or key press asks Google again with no prompt (its window opens and closes by itself). Only if that fails does a small **☁ Reconnect** button appear. Sign out stops syncing and leaves every copy where it is.
- **Recovery screen.** If no good copy can be read at start-up, the game lists every backup it can find, newest first, and keeps the damaged copy for download.
- **One tab at a time.** Only one browser tab saves a given game, so a forgotten second tab cannot overwrite newer progress.

## Tests and balance tools
- **QA suite.** In the browser console, run `QA.run()`. It has 177 tests: gameplay, every tour forwards and backwards, and long-term balance safeguards.
- **Balance simulators:**
  - `citySim(profile, days)` simulates city growth for a player profile;
  - `worldReport(seconds, away)` runs the living world and reports on it;
  - `worldDeterminism(seconds)` checks that offline catch-up is repeatable;
  - `exhaustion()` estimates when each system would run out of content.

## Design notes
Development notes for each system are in [design/](design/README.md). They record decisions as they were made and are not a reference for current numbers.

## Originality
The setting, its realms, characters, lore and art are original, with two exceptions: the fifteen nations and their founding commanders are historical, and commander portraits are public-domain or CC0 works credited in `portraits/CREDITS.md`.
