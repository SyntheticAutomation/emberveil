# Brief for a faction signature batch

You are the lead designer and engineer for one faction's commander signature abilities in Emberveil,
an original browser strategy game (plain JS, no build step). The repo root is your working directory.
Read `design/SIG_FRAMEWORK.md` first, completely; it is the engine reference and the rules. Look at
`sigcore.js` (engine) and the two finished examples in `sigkits/reach.js` (eadric) and
`sigkits/dusk.js` (anastasia) to see the style.

## Your job
Design and implement a brand-new signature kit for EVERY commander in your batch (ids below), in your
kit file only (`sigkits/<batch>.js`), and write one design row per commander in
`design/kits_<batch>.md` (format in the framework §8). Read each commander's row in
`design/roster_src.json` (lore, title, rarity, troop line, roads, duty, old signature) and build the
mechanic from who they are. The old signatures are plain stat bursts; throw them away.

The owner's bar, in their words: signatures should "change the rules of combat"; players should think
"wait, what happens if I pair these two together?" and "I need to unlock her just to try this
strategy". Every commander needs a distinct mechanical identity, a recognizable moment in battle, a
meaningful trigger, a satisfying payoff, synergy hooks, limits/counterplay, and star tiers that add
new mechanics (3★, 5★, 6★), not bigger numbers. Apply the originality test: strip the numbers — is it
still interesting, does it change army/partner choice, could it make a battle story? If not, redo it.
Be bold; a fun mechanic that needs tuning beats a forgettable balanced one.

Within your batch no two commanders may share a mechanical identity (shared engine verbs are fine;
recycled ideas are not). Spread your batch across the shared currencies (§5) as both producers and
consumers, so your commanders pair interestingly with each other AND with other factions. Lower
rarities get one clean clever idea with a real niche; Legendaries get spectacle.

## Process
1. Read the framework, the engine, the examples, and your commanders' rows.
2. Write all kits (work in chunks of ~8, run the checker after each chunk):
   `python tools/cdp.py file tools/kitcheck.js ids=<comma list>`   (problems must be [])
   `python tools/cdp.py file tools/kitcheck.js ids=<list> value=1 log=1`   (value and sample log)
   `python tools/cdp.py file tools/probe.js args=<lead>,<second> stars=6 k=1.4`   (one full battle)
   The game server on localhost:8793 is already running; never start or stop servers or kill processes.
3. Tune: values per framework §7. Fix anything that never fires, errors, or prints undefined/NaN.
4. Write the design rows with measured values and "implemented, checked".
5. Review your whole batch once more for repeated ideas and weak (stat-only) designs; redo those.

## Rules
- Edit ONLY `sigkits/<batch>.js` and `design/kits_<batch>.md`. Do not touch any other file, do not
  commit, do not run git commands that change anything.
- Player-facing text (name, short, tiers, act labels/text, sum) is terse, present tense, describes
  what happens. Never mention changes, history, "now", "new", or design intent. `short` ≤ ~200 chars;
  each tier ≤ ~140 chars. Names are original and fit the faction's language roots.
- Historical/real people: original characters only, except the nation founders (historical figures
  already approved for nations) — depict them respectfully; no real religions' deities as mechanics.
- Use `K.rand()`, never Math.random. Keep hooks cheap. Don't throw.
- If you need an engine feature you can't express in a kit, write it inside your kit if possible and
  list it under "## Engine requests" at the end of your design file.
- The owner's six example concepts may inspire at most ONE commander each across the whole roster, and
  only in the batch noted: False Retreat (vharr), King's Ransom (dusk), Last Arrow (reach),
  Unpaid Debt (wander), Usurper (dusk), Pyrrhic Victor (iron). If you use one, rename and improve it.
  Anastasia's coronation already exists (dusk) — keep or improve it; eadric's ford (reach) likewise.

## Report back (final message, concise)
Counts (designed / implemented / checked-clean), the value range and median at 3★ and 6★, the 5 most
exciting kits and 5 cross-faction pair ideas you expect to be strong or surprising, anything still
weak or uncertain, and engine requests.
