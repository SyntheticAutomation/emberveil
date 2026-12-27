# Signature overhaul: progress tracker

Resume here. Framework: `design/SIG_FRAMEWORK.md`. Kits: `sigkits/<faction>.js`. Rows: `design/kits_<faction>.md`.

| Batch | Commanders | Designed | Implemented | Checked | Valued |
|---|---|---|---|---|---|
| reach | 40 | 40 | 40 | 40 | 40 |
| vharr | 36 | 36 | 36 | 36 | 36 |
| sylvan | 37 | 37 | 37 | 37 | 37 |
| dusk | 36 | 36 | 36 | 36 | 36 |
| iron | 37 | 37 | 37 | 37 | 37 |
| star | 36 | 36 | 36 | 36 | 36 |
| wander | 38 | 38 | 38 | 38 | 38 |
| founders | 15 | 15 | 15 | 15 | 15 |

Total: 275 commanders: 275 designed, 275 implemented, 275 checked (kitcheck + QA Signatures), 275 valued (`design/values_new.json`). Second round after the originality audit: done.

## Engine (sigcore.js)
- [x] controller, handle K, shared currencies, caps, seeded RNG
- [x] battle() hooks: round, hit, after, rout, holds, forced win, end summary
- [x] abilityRound: smother, capture, refire, expose
- [x] presentation: battle log icons, report signature card, timeline markers, portrait forms
- [x] Studio: identity card, tiers, details
- [x] QA: kit validator over the whole roster, behaviour tests
- [x] balance: full roster values, pair screening
- [x] originality audit
- [x] docs: README, docs/index.html, reference document

## Notes
