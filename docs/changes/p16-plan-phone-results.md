# P16-PLAN · Phase 16 adapted to the phone reports — change note

_One file per task branch (docs/AGENTS-WORKFLOW.md §4). The integrator folds it into the shared files at merge, then deletes it._

## State
- Agent and branch: Claude, `claude/p16-plan-phone-results`. Documents only; no game code changed.
- Done: the findings, the new order, P16-00b and the revised task sections; both reports in PHASE-16-VALIDATION.
- Next: merge, then P16-00b.

## Release notes
### Under the hood
- Planning only. The owner's reports from a flagship and an entry-level phone set the order of the Phase 16 work: the map first (sight, first open, tiles), then live figures, then large battles. A small new task, P16-00b, protects the save during a performance test and makes phone runs comparable. No game changes.

## ROADMAP lines
- Add `⬜ P16-00b Trustworthy phone runs, the save protected during tests` after P16-00.
- Reword P16-02 "Live figures: less repeated work, then the head cache", P16-03 "Sight once a pass, and the party simulation", P16-04 "Separation, then exact spatial combat queries", P16-05 "(held)", P16-06 "The world map: first open and tiles".

## Pending checks (for docs/PENDING-CHECKS.md)
| Run | What to look for |
|---|---|
| Replace the P16-00 row (done 2026-12-24 on two phones) with: after P16-00b, on the entry-level phone, Debug → Performance → Run one scene: Battle 40 Small, then Siege 60 | Their numbers in 9.2.3 came from the disturbed half of the run. The two runs at the start and end should agree. |
