# FIX-RIDER-BOX · Lances and spears no longer cut off — change note

_One file per task branch (docs/AGENTS-WORKFLOW.md §4). The integrator folds it into the shared files at merge, then deletes it._

## State
- Agent and branch: Claude, `claude/rider-box-uncut-lances`
- Done: a fighter's baked image (`js/art/battle.js` `baked`) grows on the sides where its pose reaches past the usual box (`reachOver`): the horse's muzzle, a rider's crest, a crossbow's arms, and a lance, spear, pike, two-handed sword or long axe wherever it is held. The extra is whole pixels of the image, so what was there stays in place. It is worked out once for each image, not each frame.
- Not one larger box for every rider: a thrust reaches 68 units from the centre and a long pike 81 (the box had 26 and 20), so a box for the longest pose would hold several times the pixels for every step and pose.
- Foot soldiers were cut too: every standing spear and pike lost its point (56 to 80 units up, the box had 50), and in big battles their thrusts, and wide swings, were cut at the sides.
- The fallen (`fallen`, its own 60×30 box) the same way, at the owner's word: every body's head was cut (35 to 40 units, the box had 30), and spears, pikes, two-handed swords and crossbows. Standing and fallen share one helper, `stamp`.
- Broken or open: nothing known.

## Release notes (player-facing, plain words)
### Changed
- Riders' lances and horses' heads, foot soldiers' spears and pikes, and the heads and weapons of the fallen are no longer cut off in battle.

## ROADMAP line
- ✅ (version at merge) FIX-RIDER-BOX Lances, muzzles, spears, pikes and the fallen drawn whole in battle.

## Measured
- Reach from the feet, in figure units, both arts alike: rider with a lance 53 to a side at rest and 68 striking; with a spear 42 and 56; foot spear 56 up, lance 68, pike 70, the Saltreach pike 80 up and 81 striking; two-handed sword 33 to a side.
- `node scripts/p16-capture.js` before (6f5b32c) and after, `--compare`, desktop and phone: `siege` identical; `heads-40`, `mounted`, `field-open`, `battle-200` differ only at riders and at foot soldiers with spears (2,000 to 6,300 px). More than half of those pixels (desktop) are 1–2 levels of 255 inside the same figures, from rounding when the image has another size; the larger ones are the missing points, pennons and muzzles.
- `node scripts/p16-memory.js` (phone, Balanced), the `battle` pool used by a scene: open-40 1.9 → 2.2 MB, mounted-40 1.9 → 2.2, open-200 3.2 → 3.7, zoom-1.5 4.5 → 5.1; siege-60 unchanged. Peak of all pools over the session 39.5 → 40.5 MB. No frame times were measured.
- The fallen: the five scenes are identical before and after that change (nobody has fallen in them, or none in view); a before/after picture of eight troops lying to both sides differs only at heads and weapons, but for rounding of 1–2 levels. An ordinary body's image holds 1.2 times the pixels, the longest pike's about 2.7 times; the memory script's scenes show few bodies, so their battle figures above did not move (peak of all pools 41.4 MB in that run).
- Checks: `npm test` 1474 passed; `npm run lint` no errors (its 2 warnings are in other files); browser specs battle, battle-share, battle-size, battle-zoom, mounted, art, head-cache, archery, tourney, p14-acceptance and the new `baked-reach.spec.js` on desktop and phone: 70 passed, 2 skipped (each made for the other project).

## Pending checks (for docs/PENDING-CHECKS.md)
| Run | What to look for |
|---|---|
| Any battle with riders and spearmen, on the phone | Whole lances and spears, whole heads on the fallen; nothing slower than before |
