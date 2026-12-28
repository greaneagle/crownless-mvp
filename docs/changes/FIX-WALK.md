# FIX-WALK · A tap in town walks you there — change note

_One file per task branch (docs/AGENTS-WORKFLOW.md §4). The integrator folds it into the shared files at merge, then deletes it._

## State
- Agent and branch: Claude, `claude/fix-town-walk`. Asked for by the owner, 2026-12-28.
- Done: all of it. No gate.
- Next: merge as a patch version. After it, GitHub's `browser (3 of 6)` should no longer fail on `settlement.spec.js`, "walk vessara's streets".
- Broken or open: nothing known.

## Release notes (player-facing, plain words)
### Changed
- In towns and villages, a tap on a person or a spot now takes you all the way. Your hero finds the way round houses, and no longer stops half way or gets caught on a corner.
- A tap's walk no longer takes you out through the gate by accident. Tap the gate to leave.

## ROADMAP line
- ✅ (version at merge) FIX-WALK a tap in town walks you there: the way round the houses, at any frame rate

## What was wrong
1. **In every town and village:** a frame that moved the hero less than 0.2 px counted as "stuck" and ended the walk. One short frame (about 1.4 ms) was enough.
2. **In Vessara:** the walk aimed 24 px below the person, which for the innkeeper is inside the house opposite. The hero turned this way and that at its corner until a short frame came. This is the fault P14-05 had left open on phones; the skipped test is on again.
3. Elsewhere, from some places, steering round the nearest wall alone led into a dead end.

## What it does now (`js/town.js`, `wayTo` and `walkOn`)
- Straight there when the way is clear, as before. Else the shortest way round on 8 px squares, to within talking range. A walk gives up after half a second without getting on, not after one frame.
- Only a tap's walk in a town. Keys, the stick, battles, soldiers' steering (`js/units.js`) and the art are not touched.

## Measured
- 12,858 walks in the 14 towns and villages, to every person from random places, at five frame rates: 3,205 missed before, 0 now. (The two columns' starting places differ a little: the first run also began some walks outside the area one can stand in.)
- `settlement.spec.js`, Vessara: before, 3 of 16 failed on the desktop, the same in 9.16.1 and 9.17.0. Now 32 of 32, desktop and phone.
- The search for a way, Chromium slowed four times: 39 ms at the most, once a walk; most take none.
- Checks run: `npm test`, all files in two halves: 1540 of 1540; lint 0 errors, the 2 old warnings; types clean. The 21 browser specs that enter a town, both screens: 226 passed, 2 skipped, none failed. The other browser specs were not run: nothing they show has changed. No real phone.

## Pending checks (for docs/PENDING-CHECKS.md)
| Run | What to look for |
|---|---|
| FIX-WALK · On a phone, walk Vessara and Merrow by tapping people | You always arrive, and the way taken looks natural |
