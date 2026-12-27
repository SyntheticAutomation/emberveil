# Redesign round (after the originality audit)

Read `design/AUDIT.md`. For YOUR faction's commanders only:

1. **§1 duplicates:** where the audit names a keeper, leave the keeper alone. Redesign every other kit in the group so it has a mechanically different identity (different trigger *and* payoff shape). The audit's direction is a suggestion, not an order.
2. **§2 stat-in-a-costume:** redesign each one into a rule change.
3. **§3 weak tiers:** replace number-only tiers with new mechanics. Use the crutches sparingly: rout refusal, "smother their next move", "takes their best boon" and "partner's last signature fires again". Prefer verbs and currencies the roster under-uses (§5: sacrifice at Common/Uncommon, strike counters, etc.).
4. **§4 text:** fix every listed problem. Keep `short` ≤ 220 chars and each tier ≤ 150. No "now", no history, no design intent.
5. **Engine changes since you started:**
   - `K.capture(label, rounds, free, freeText, pick)` skips spent and passive moves and accepts an optional chooser.
   - Withdrawn troops are no longer counted as fallen.
   - `K.later` logs only when its effect did not act.
   - A `smother` event fires for ordinary moves too.
   - `delayFoe` pushes any effect at most 3 rounds in total.
   - Echoes are never echoed again.
   - `refireOpeners` works at most twice per side per battle.
   - Departures don't cost morale.
6. **Values:** measured centrally in `design/values_new.json` (`camp` = 3★, `six` = 6★, `one` = 1★; leader with partner Cian's signature off). Raise any of your kits under +2% at 3★ against every foe. Keep 3★ ≤ +25% and 6★ ≤ +35%. Re-measure what you change with
   `python tools/cdp.py file tools/values.js ids=a,b n=30`
   (the scratchpad is shared, so use a subfolder of your own).
7. Run `python tools/cdp.py file tools/kitcheck.js ids=...` on everything you changed: `problems` must be `[]`.
8. Update your rows in `design/kits_<faction>.md` (mark each changed row "redesigned after audit").

Edit only `sigkits/<faction>.js` and `design/kits_<faction>.md`. Run no git commands. Final message: the list of changed ids (one line each: old identity → new identity), plus anything still weak.
