# FIX-RECRUIT-PAGE · The recruit page in wide lettering — change note

## State
- Agent and branch: Claude, `claude/fix-p17-13-recruit-page`
- Done: the one failure left in GitHub's run of 9.19.1 (`dock` on the phone, at the recruit page).

## Measured
- The cause: GitHub's letters are wider than Windows'. With DejaVu Sans the page was 397 high in 290 here too, the same number as GitHub's.
- After: it fits at 667 × 375 with larger text in all four kingdoms' first towns, and no button is cut off. `recruits.spec.js` now checks this in wide lettering.
- `npm test` in two halves: 1564 pass; lint 0 errors; types clean.
- Browser, with `--ui-reading` set to DejaVu Sans for the run: dock, recruits, rights, layout, text-size, settlement: 90 pass.
- Browser, as shipped: those and packs, portrait, village, look, words, startup: 148 pass.

## Release notes (player-facing, plain words)
### Changed
- The recruit page fits a small phone with larger text, whatever lettering the phone uses. Its words are shorter.
### Under the hood
- `recruits.spec.js` measures the page in wide lettering, as GitHub's machines have.
