# Crownless — Phase 13 validation

_The measurements of Phase 13's tasks, from the baseline (P13-00) to the guided opening's acceptance (P13-T, milestone M8). Plan: `docs/PHASE-13-PLAN.md`._

## The baseline: today's openings (P13-00, 7.0.1)

`node scripts/opening-baseline.js 3`. For each origin in Valedorn and Aurelian, 3 seeds, the story bot follows the origin's opening quest the way a new player would. If that quest ends without a fight (the peddler's, one scout's), it goes on into the common quest, Q1. The bot wins every fight and never reloads. The run stops when the first fight is over.

- **Hours:** game hours from creation to the first fight (median).
- **Screens:** every change of screen except to the map (median). Conversations happen inside a screen and are counted apart.
- **Cards:** the beginner guide's cards shown.

| Realm | Origin | Fought | Hours | Screens | Cards | Talks | Choices | Rides |
|---|---|---|---|---|---|---|---|---|
| Valedorn | traveller | 3/3 | 6.8 | 1 | 2 | 1 | 1 | 1 |
| Valedorn | noble | 3/3 | 8.8 | 1 | 2 | 1 | 1 | 1 |
| Valedorn | farmhand | 3/3 | 4.8 | 2 | 3 | 1 | 1 | 2 |
| Valedorn | scout | 2/3 | 11.0 | 2 | 4 | 1 | 1 | 2 |
| Valedorn | peddler | 3/3 (through Q1) | 18.2 | 3 | 5 | 7 | 13 | 3 |
| Aurelian | traveller | 3/3 | 6.4 | 1 | 2 | 1 | 1 | 1 |
| Aurelian | noble | 3/3 | 14.0 | 1 | 2 | 1 | 1 | 1 |
| Aurelian | farmhand | 3/3 | 4.4 | 2 | 3 | 1 | 1 | 2 |
| Aurelian | scout | 2/3 | 13.9 | 2 | 4 | 1 | 1 | 2 |
| Aurelian | peddler | 3/3 (through Q1) | 20.8 | 3 | 5 | 7 | 13 | 4 |

- **The first fight comes after 4–21 game hours,** depending on the origin. The farmhand is quickest (its men come at the start). The peddler is slowest: its quest has no fight, so its first fight is in Q1.
- **Screens:** the screens entered are the encounter and the settlement. Conversations are 1 for most origins, and 7 talks with 13 choices for the peddler.
- **Cards:** 2–5 of the beginner guide's cards before the first fight.
- **One scout start in three** (seed 3 in both realms) ended its quest with no fight and then reached none in Q1 within the bot's 300 steps.
- **P13-T compares the guided opening against this table,** with Prototype G's forced screens for the first 10 days (plan §3, P13-T).

## The guided opening's acceptance (P13-T, 7.6.0)

Run on 7.5.0 plus P13-T's fixes, 2026-12-14. The roadmap's §3.4 checks, each with where it is kept.

### Every realm and origin, headless

`tests/slow/origins.test.js`: all 30 combinations (5 origins × 6 realms) are played by the story bot from creation through the rescue to the handoff. Every one finishes with one sealed letter, Q1 begun and the end state within `origin_rules.band`: gold 81–126, 3 soldiers, gear 42–77, level 1, renown 5. It passes in 13 s. The `plain` start for bots and scripts is kept: it begins right after the rescue with the letter, no men and no edges (`js/story.js` `opening`, `tests/origins.test.js`).

### The opening against the P13-00 baseline

`node scripts/opening-baseline.js 3` (now also timing the handoff), same seeds and method as the baseline above:

| | Baseline (7.0.1) | Guided opening |
|---|---|---|
| Game hours to the first fight | 4.4–20.8, by origin | 4.8 for every origin and both realms |
| Fought within the bot's 300 steps | 28 of 30 | 30 of 30 |
| Screens before the first fight | 1–3 | 1 (the encounter) |
| Guide cards before the first fight | 2–5 | 1 (the giver's card; the rest are the fight's own steps) |
| Conversations / choices | 1–7 / 1–13 | 1 / 2 |
| Rides | 1–4 | 1 |
| To the handoff | — | 4.8 hours, 1 screen, 2 cards |

The first fight now comes at the same moment for everyone, and sooner for every origin but the farmhand.

### Prototype G's forced screens, the first 10 days

`node scripts/prototype-g.js 10 6` on 7.0.1 and on 7.5.0: **0.00 forced screens per 10 days in every style on both**, and the same outcomes throughout (money, soldiers, renown, wins). Prototype G starts plain, so it begins after the opening on both builds: the opening adds nothing to its forced screens. The opening's own screens are in the table above. The budget is the owner's.

### By real input, desktop and landscape phone

`tests/browser/opening-play.spec.js`: a real new game (the scout, Valedorn), from the creation screen:
- Leave is refused with Edda's words and the card;
- the page is reloaded halfway through gathering men (Continue: the same stage, men and volunteers);
- a wrong road gets Tam's line, and the corrected tap rides to the robbers;
- a loss sets the company back at Oakford with nothing taken. The loss is set up (the hero falls at once), as in P13-03's test; the retry is fought by hand;
- Hob's letter and the scout's Agility;
- a reload after the rescue, and the Journal showing the delivery.

It passed 4 times in a row at each size. `tests/browser/opening.spec.js` keeps P13-01 to P13-04's checks, among them the whole opening fought by hand.

### Save and reload, and after the rescue

`tests/opening-validation.test.js`:
- **A reload at every beat.** Each beat resumes its stage. The card is not shown twice for one stage, the witness joins once, the volunteers are counted across reloads, and a stray once told stays told. The robbers stand on the hideout, and come back there if lost. The driver's scene comes back, and the scout's edge is given once. After the rescue, no hold, route or scene is left.
- **After the rescue.** Ride to Stonebridge, deliver a letter to Highmere for a contract, reload, and the Journal still reads "Take the sealed letter to Elder Maren in Stonebridge. Marked on the map: Stonebridge." Back in Stonebridge the elder takes the letter, and Q2 can be taken in Eastwatch.

### Found and fixed in P13-T

- **A patrol standing on the hideout took the tap.** A tap on the old mill's mark could pick a passing patrol rather than the robbers. A story band now wins a tap over other parties at the same spot (`js/world.js` `targetAt`).

### Slow suites

| Suite | Result |
|---|---|
| `origins` | passes (13 s) |
| `campaign-bots` | passes (4 min 45 s) |
| Prototype G (10 days, 6 seeds) | runs clean on both builds (above) |
| `gate-d-campaigns` | not run: about 41 minutes, waiting for the owner's yes (`docs/PENDING-CHECKS.md`) |

The full browser suite: 401 passed, 12 skipped, 5 failed. Run alone, `battle-size` passes. Four fail on `main` too, outside this task: `gear`'s sheet text (desktop and phone), `surgeon` on the phone, and `art`'s tournament loaner kit on desktop (the bout's buttons time out; it passed in P13-05's run).

### Open

- **The owner's new-player play (M8)**, written in `docs/PENDING-CHECKS.md`. Whether two robbers is right for a first-timer is part of it.
