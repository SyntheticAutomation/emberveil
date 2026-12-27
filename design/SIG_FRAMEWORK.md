# Signature kits: design framework and engine reference

Internal design reference for Emberveil's commander signatures. Player-facing text lives in the kits
themselves (`name`, `short`, `tiers`) and must be terse, present tense, and describe what happens —
never history, never design intent.

## 1. Where signatures live

- `sigcore.js` — the engine. One controller per battle (`sigBattle`), one handle `K` per signature.
- `sigkits/<faction>.js` — the kits, one `defSig(id, kit)` per commander.
  Factions: `reach vharr sylvan dusk iron star wander`, plus `founders` (the 15 nation founders).
- `design/roster_src.json` — every commander: id, name, title, faction, rarity (0 Common … 4 Legendary),
  spec (troop line), trees (talent roads), duty, lore, and the old signature (`oldsig`).
- `design/kits_<faction>.md` — the design rows for that faction (format in §8).
- `design/baseline_old.json` — measured worth of every old signature (see §7).

## 2. How a battle runs (what your hooks see)

A battle is up to 60 rounds; most last 5–12 (a rout ends it early; even fights can run 20–30).
Each round, in order:

1. `round` — delayed effects that are due resolve first, then every kit's `round(K)` hook.
2. Ordinary abilities fire (commanders' talent-road moves, camp/warlord/city moves). Each fire emits
   `move` to every kit (`e.ally` tells you whose). Enemy moves can be **smothered** (`silence`) or
   **held captive** (`capture`).
3. Each side's kills on the other are computed; then `hit(K, e)` runs: `K.incoming(e)` /
   `K.outgoing(e)` are per-troop-type kill objects you may scale or move. Invulnerability applies here.
4. Losses land; temporary troops share their type's losses; pools whose time is up leave.
   `losses(K, e)` runs. `K.lost` / `K.foeLost` = this round's loss as a fraction of the starting host.
5. Morale moves (falls with losses). At 0 a side routs, unless a kit stops it (`noRout`, or a `rout`
   hook returning true).
6. The battle ends when a side routs, is at ≤6% (unless `holdOn` keeps it in), or a kit calls `win()`.

Side A is the attacker. Your kit is on side `K.side`. A pair = leader (`K.primary`) + second; both
commanders' kits run, the second at lower power (≈60%).

## 3. The handle `K`

Read-only state:
`K.r` round (0-based) · `K.stars` 1–6 · `K.at(n)` stars ≥ n · `K.pw` power (≈0.7–1.4 leader, ≈0.4–0.8 second)
`K.primary` · `K.by` first name · `K.def` commander row · `K.m` your private memory object
`K.n` / `K.foeN` troops now · `K.frac` / `K.foeFrac` share of starting host left
`K.mine` / `K.theirs` troop objects (by type) · `K.morale` / `K.foeMorale` (0–100)
`K.lost` / `K.foeLost` this round's loss fraction · `K.fallen` / `K.slain` cumulative
`K.moves` / `K.foeMoves` moves fired this battle (abilities + signature acts)
`K.marks` marks on the enemy · `K.pending` your delayed effects waiting · `K.temp` temporary troops
`K.partner` the other kit on your side (or null) · `K.foeKits` kits on the other side
`K.lines()` troop lines you field · `K.share(line)` / `K.foeShare(line)` (line: spear archer rider siege)
`K.foeNext()` the enemy's next timed move `{ab, at}` · `K.hexes()` debuffs on the enemy now
`K.foeS.abil` the enemy's ability list (camps, warlords, cities and enemy commanders all have one)

Acts (a move that counts):
`K.act(label, fn, text, o)` — runs `fn(K)`, logs `label: text` (text may be a function of fn's
return), counts as a move (other kits hear it), can be smothered by an enemy `silence`, at most 4
acts per kit per round. Options: `{ icon, echo, unstoppable, opening, quiet }`.
Put every signature moment that matters through `K.act` so it is logged, counted and can interact.
`K.log(icon, name, text)` logs without counting. `K.moment(text)` adds a line to the post-battle summary.

Force:
`K.strike(v)` +v attack this round · `K.rally(v, dur)` +v attack for dur rounds · `K.guard(v, dur)` −v damage taken
`K.hit(frac, {line, raw})` kill `frac` of the enemy host now (≤35% per call), spread over types (or one line)

Hexes (debuffs on the enemy, all counted by `K.hexes()`):
`K.weaken(v, dur)` enemy attack −v · `K.expose(v, dur)` enemy takes +v damage
`K.mark(n)` / `K.spendMarks(max)` shared marks · `K.silence(n)` smother the enemy's next n moves
`K.capture(label, rounds, freeFn, freeText, pick)` hold the enemy's strongest live move captive (or `pick(list)`'s choice); `freeFn(O)` may free it early
`K.steal()` take the enemy's best active boon · `K.cleanse(n)` drop hexes on you · `K.reflectHexes()` throw them back

Living and dead:
`K.raise(frac)` fallen get back up (battle cap: 50% of the starting host across all kits)
`K.summon(frac, rounds, label, {line, raw})` temporary troops (they leave after `rounds`, never count as survivors)
`K.turn(frac, rounds, label, {desert})` enemy troops fight for you, then go home (or desert); cap 25% of the enemy
`K.withdraw(frac, rounds, line)` troops leave the field (not a loss) and return after `rounds`; `K.recall()` brings them back now; `K.away` how many are out (call from `round`/`open`)
`K.sacrifice(frac, line)` spend your own troops (counts as fallen; emits `sacrifice`)

Morale and ending:
`K.cheer(v)` / `K.shake(v)` (shake is power-scaled) / `K.cheerFoe(v)` (raise enemy morale) · `K.noRout(n)` survive n routs · `K.holdOn(rounds)` can't be ended at ≤6%
`K.untouchable()` no losses this round (twice per side per battle) · `K.win()` the battle ends now in your favour
`K.rest()` your host ignores fatigue

Time and others:
`K.later(rounds, fn, label, text, icon)` delayed effect (returns the entry; `entry.amp` can be raised by others)
`K.hasten(n)` your pending effects come sooner · `K.amplify(v)` your pending effects grow (read `x.amp` in fn)
`K.delayFoe(n)` the enemy's pending effects wait longer
`K.copy(act, mult)` replay a signature act (`K.B.lastAct`, `K.O.lastAct`, `K.partner && K.partner.B.lastAct`)
`K.copyAbility(ab)` fire an ordinary ability again (your side) · `K.refireOpeners()` every opening move on your side again
`K.form(name, text)` a transformation (shown in the report and on the portrait); read it back as `K.formName` (never `K.form`, which is the function) · `K.duel(edge)` leader duel, true if won
`K.gauge(label, n, max)` a visible resource counter (shown in the report) · `K.once(key)` true the first time only
`K.rand()` the battle's random number (use it, never Math.random — battles can be seeded)

Hooks on the kit (all optional): `start(K)` · `open(K, echo)` a battle-opening act (fires at round 1 and
again whenever an ally re-fires openers; give it `openName`/`openText`) · `round(K)` · `move(K, e)`
(`e.ally, e.sig, e.label, e.echo, e.opening, e.fx`) · `strike(K, e)` · `hit(K, e)` · `losses(K, e)` ·
`rout(K, e)` (your side is about to rout; return true to stop it) · `hex(K, e)` · `mark` · `summon` ·
`sacrifice` · `raise` · `turn` · `smother` · `end(K)` · `sum(K)` one short line for the report.
Events reach both sides: always check `e.ally` (or `e.side === K.side`) before reacting.

Text tokens in `short` / `tiers`: `{.30}` shows 30% scaled by the commander's power; `{3}` a plain number.

## 4. What a signature must be

1. **A rule change, not a stat.** Remove every number: what is left must still be a distinctive thing
   the commander *does*. "+20% attack after 5 stacks" fails. "After 5 stacks, smother the enemy's next
   move and strike back" passes.
2. **A recognizable moment** — something the battle log announces that a player can point to.
3. **A trigger with tension** — timing, a condition, a risk, a choice the army composition makes.
4. **Counterplay or a limit** — it can fizzle, be smothered, be wasted, backfire, or need set-up.
5. **Character first** — start from the lore, title, faction and fighting style. The mechanic should be
   the character in motion. Names: original, evocative, fitting the faction's language roots.
6. **Star progression** (`tiers`): `1` = the full core identity. `3` = a new trigger, secondary effect or
   option. `5` = a meaningful twist (transformation, interaction with the partner, a way to spend a
   resource). `6` = a final evolution that changes how you'd build around them. Tiers 2/4 optional.
   Never just bigger numbers; power already scales numbers.
7. **Rarity**: Common/Uncommon = one clean, clever idea with a clear niche (never obsolete — give them a
   job no Legendary does as well). Rare/Epic = an idea plus an interaction. Legendary = spectacle,
   complexity, battle-defining moments.

## 5. The shared currencies (this is how synergies happen)

Pairings work because kits read and write the same things. Every faction must include both producers
and consumers of several of these, so cross-faction pairs discover each other:

| Currency | Producers | Consumers |
|---|---|---|
| **Moves** (activations) | anything that acts often; copies; re-fires | kits that count/answer moves |
| **Openers** | kits with `open`; round-1 abilities | re-firers (Anastasia), opener-amplifiers |
| **Marks** on the enemy | hunters, scouts | executioners, spenders |
| **Hexes** on the enemy | weaken/expose/silence/capture/marks | kits that feed on enemy debuffs |
| **Fallen / sacrifice** | sacrificers, attrition, last stands | avengers, raisers, blood-pact kits |
| **Temporary troops** | summoners, turncoats | numbers-lovers, sacrificers (spend summons!) |
| **Delays** (pending) | delayed strikes, traps, debts | hasteners, amplifiers, timekeepers |
| **Duration** | rest, holdOn, noRout, guards | kits that grow over rounds |
| **Morale** | shakers, cheerers | morale-break payoffs, rout-stoppers |
| **Boons** (enemy buffs) | the enemy | thieves, copiers |
| **Strikes** (hit/strike events) | burst kits | kits that count strikes |

Design deliberate **anti-synergies** too (a kit that wants a short battle next to one that wants a long
one), and **hard counters** to enemy archetypes (horde, archers, warlord, city).

## 6. Engineering rules

- Never use `Math.random`; use `K.rand()`.
- Keep per-round work tiny (no loops over all commanders; troop-type loops are fine).
- Respect the caps; never loop acts from inside your own `move` hook on your own acts
  (check `e.sig && e.by === K.id`) — the engine also caps depth and acts per round.
- Use `K.once()` / `K.m` flags for once-per-battle effects. Delays must use `K.later`.
- Hooks must not throw; the engine swallows errors but the checker reports them.
- Bespoke logic is welcome inside hooks; touch `K.B` / `K.O` internals only for reading.
- Don't edit `sigcore.js`, `game.js` or other kits' files. If you need an engine feature, write it
  in your kit if possible, and list it under "Engine requests" in your design file.

## 7. Balance target

`tools/kitcheck.js` measures a kit's **value**: how much larger an enemy the pair beats at even odds
with the signature than without it (leader at 3★ / 6★, level 30, partner Wynn, mixed army vs a camp).
The old signatures: median **+10%** (10th–90th percentile +4% … +18%, max +27%); by rarity
Common +8%, Uncommon +10%, Rare +11%, Epic +11%, Legendary +13%.

Targets for the new kits at 3★: roughly +4% … +20%, rarity-graded like the old ones. 6★ may reach
+30%. Situational kits may measure low in the standard test **if** they are strong in their niche —
say so in the design row. Anything above +35% at 3★ needs rethinking. A kit that never fires is a bug.

Run (from the repo root; the game server on :8793 is already running):

```
python tools/cdp.py file tools/kitcheck.js ids=eadric,anastasia            # checks only (~10 s)
python tools/cdp.py file tools/kitcheck.js ids=eadric value=1 log=1        # + value and sample log lines
python tools/cdp.py file tools/probe.js args=anastasia,eadric stars=6 k=1.6   # one battle, full log
```

`problems: []` is required. `firedIn` = share of test battles in which the kit acted at least once.

## 8. Design rows (`design/kits_<faction>.md`)

One block per commander:

```
### <id> — <Name>, <title> · <faction> · <Rarity>
- Fantasy: <what makes them fascinating, one or two lines>
- Old: <old signature name>: <one-line summary>
- New: **<Signature name>** (<tag>) — <one-line hook>
- Trigger: … · Payoff: …
- Stars: 3★ … · 5★ … · 6★ …
- Synergies: <currencies / kinds of partner> · Counterplay: …
- Value: 3★ +x% · 6★ +y% · fired in z% · Status: implemented, checked
```
