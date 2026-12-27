# P17-07 · High ground helps archers again in small fights — change note

_One file per task branch (docs/AGENTS-WORKFLOW.md §4). The integrator folds it into the shared files at merge, then deletes it._

## State
- Agent and branch: Claude, `claude/p17-07-high-ground`
- Done: an archer on a rise shoots at the usual pace in a small fight; one number for it in Debug ("Archers on high ground wait ×")
- Next (if stopped mid-task): nothing
- Open: nothing

## Release notes (player-facing, plain words)
### Changed
- High ground helps archers in small fights again: from a rise they shoot at their usual pace. The last version had taken that advantage away by mistake. It counts for both sides.

## ROADMAP line
- ✅ (version at merge) P17-07 high ground: archers on a rise keep their usual pace in small fights

## Measured (for docs/PHASE-17-VALIDATION.md)
`scripts/extras.js`'s hill fight, 40 seeds, won on the knoll with its bonus against without:

| Enemy (crossbowmen, militia) | 9.16.0 | 9.16.1 |
|---|---:|---:|
| 5 and 4 | 73% against 83% | 98% against 83% |
| 6 and 4 | 48% against 48% | 88% against 48% |

- Before P17-07 the same bonus was worth about as much: 100% against 60% (4 and 3), 55% against 25% (5 and 4).
- Tried: half the extra time on a rise (58% against 48% at 6 and 4), too little to notice.

## Pending checks (for docs/PENDING-CHECKS.md)
| Run | What to look for |
|---|---|
| A small fight with archers on a hill, on a PC or a phone | Worth taking the rise, and not a sure win |
