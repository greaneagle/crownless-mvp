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
