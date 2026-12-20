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
| `gate-d-campaigns` | passes in the night run (below): 42 campaigns, 7 a kingdom, every ending reached, no soft-lock |

The full browser suite: 401 passed, 12 skipped, 5 failed. Run alone, `battle-size` passes. Four fail on `main` too, outside this task: `gear`'s sheet text (desktop and phone), `surgeon` on the phone, and `art`'s tournament loaner kit on desktop (the bout's buttons time out; it passed in P13-05's run).

### The night run (2026-12-14, build 13d75dc; asked for by the owner)

The whole slow suite, the three 30-year world runs side by side, the 360-day XP pace, Prototype G in full (60 days, 6 seeds), then the full browser suite. Every failure was run alone once, and compared with the last night run (2026-12-09, 7.0.x).

| Run | Result |
|---|---|
| Whole slow suite (24 tests, 86 min) | 16 pass. Both opening tests pass: `gate-d-campaigns` (42 campaigns, every ending) and `origins` (5 × 6 through the rescue to the delivery). The 8 failures all failed on 2026-12-09 too, for the same reasons: `battle-extras` (the shield wall against crossbows, 0% against 0%); `battle-parity`'s Auto outnumbered row (0% against 11%) and siege attack (0% against 18%); `happenings-bots` (its time guard under the run's load; passes alone); `long-run.test` (half the land); the Phase 8 exit (Ulfstead granted to a lord, not the player); Prototype D (retaken for Hrothmark); Prototype F (the stale "2 days" text). Five that failed on 2026-12-09 now pass: fought battles, big battles, new campaigns, the Phase 7 exit seeds 1 and 2 |
| 30-year world runs, seeds 1–3 (103–117 min each) | Only the half-the-land invariant, inherited: seed 1 Hrothmark 57% (Aurelian 52% on day 1,685), seed 2 Valedorn 71%, seed 3 Hrothmark 69%. Seed 3 was clean on 2026-12-09. Saves 181–195 KB; 444–508 ms a day |
| XP pace, `progression.js 360 3` (165 min) | No style stalls. Level 20 by day 140–244 for every style and seed; level 25 by day 218–322 for presets, expert and landed; level 30 only for landed (day 308–323); level 40 for none. Hands-off and ruler end the year at 23–24 |
| Prototype G in full, 60 days, 6 seeds (66 min) | 0.00 forced screens per 10 days for every style. Every style resumes 6 of 6. Warnings: landed 9 (22 on 2026-12-09), presets 5, expert 3, fighter 3, merchant 18. The fighting styles now end with 24–41 soldiers (2–7 on 2026-12-09). The landed style is sworn in all 6 but holds no land in 60 days, as before |
| Full browser suite (8 min, port 8131) | 402 passed, 12 skipped, 4 failed. `archery`'s out of arrows (desktop) passes alone. `gear` (desktop and phone) and `surgeon` (phone) fail on `main` too. `art`'s loaner kit passed this time |

Nothing in the night run touches the opening. What stays open is the inherited world balance and test text listed in `docs/PENDING-CHECKS.md`.

### Open

- **The owner's new-player play (M8)**, written in `docs/PENDING-CHECKS.md`. Whether two robbers is right for a first-timer is part of it.

## P13-06 (8.1.0): the opening's loose ends

Taken on 2026-12-18 on the P13-06 branch.

| Check | Result |
|---|---|
| `opening-validation.test.js`, every start realm (6): ten days halfway to the hideout, a band of 60 a troop beside the company, less than a day's food | no world encounter, no hostile party formed near the way, food untouched, nobody hungry, no wage, no low-food card; after the handoff food is eaten and the first wage paid a week on |
| The same with the guard switched off | fails at the first quarter day (the band catches the company) |
| `slow/origins.test.js`, 5 origins × 6 realms | 30 starts through the rescue, no world encounter before the handoff, all within the band (28 s) |
| `opening-play.spec.js`, `opening.spec.js` | 16 passed, desktop and phone |
| `npm test` | 1,302 pass |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-07 (8.2.0): the small words and the remarks table

Taken on 2026-12-18 on the P13-07 branch.

| Check | Result |
|---|---|
| `story.test.js`, five new tests | each condition word, each placeholder, a remark chosen with its message and chronicle line, the rest, one a day for a speaker, the save; the retinue's events, a fallen soldier and a tournament; the content checks' twelve errors |
| `remarks.spec.js` (new), desktop and phone | Sigrun's words in the message line after raiders are beaten, and in the Journal's chronicle, inside the screen |
| `happenings.spec.js`, `layout.spec.js` | pass, desktop and phone |
| No random draw | a remark is chosen by when each line was last said, then the table's order: the simulation's streams are untouched |
| `npm test` | 1,307 pass |
| Slow: `campaign-bots`, `origins`, `test-world`, `second-world` | all 6 pass (3 min 39 s): the campaign bots and Prototype G as before, 30 starts of the rescue, the coast, the test world |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-08 (8.3.0): companions on what happens

Taken on 2026-12-18 on the P13-08 branch.

| Check | Result |
|---|---|
| `slow/remarks-bots.test.js` (new): the campaign bot, 90 days, all four companions | 136 remarks (soldiers 35, Sigrun 32, Iacopo 31, Livia 21, Mara 17; 52 different lines; by event: battle won 75, lost 10, a soldier fallen 10, a place reached 17, raiders beaten 15, paid 7, unpaid 2); never the same line twice in a row; one a day for each speaker; every line after its rest; no placeholder left unfilled (1 min 30 s) |
| Before one remark a moment | 223 remarks in the same 90 days (a battle often drew two): too many, so one a moment |
| `story.test.js` | one remark a moment; a raiders' win answered once; the companion's own tournament line first |
| `remarks.spec.js`, desktop and phone | Sigrun's words in the message line and the chronicle; a message just after a remark shows with it |
| `npm test` | 1,307 pass |
| Slow: `campaign-bots`, `origins`, `test-world`, `second-world` | all 6 pass (3 min 44 s) |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-09 (8.4.0): companions' conversations and requests

Taken on 2026-12-19 on the P13-09 branch.

| Check | Result |
|---|---|
| `companions-story.test.js` (new, 11) | each conversation opens on its day and loyalty, in order, once; each request by every choice completes and pays once, worth no more than a small bandit hunt; a fight without the companion does not count; one who leaves ends their request; days together survive a save; the content checks' errors |
| `companion-talk.spec.js` (new), desktop and phone | the Talk button, a conversation, a request taken, her scene opening by itself after the fight; Donna Orsola and Tribune Varro in their places; the Sigrun test 24 times in a row |
| `npm test` | 1,318 pass |
| Slow: `campaign-bots`, `origins`, `remarks-bots`, `test-world`, `second-world` | all 7 pass (3 min 47 s); the remarks as in P13-08 (136) |
| Related browser specs, desktop and phone | 113 passed, 5 skipped, 2 failed: `gear.spec.js`, a requirement on the sheet (desktop and phone), which already failed on `main` (P14-T); the full suite was not run |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-10 (8.5.0): nobles' voices

Taken on 2026-12-19 on the P13-10 branch.

| Check | Result |
|---|---|
| `nobles.test.js` (6 new) | every motive has every kind of line, none twice; every lord speaks from each of their motives in turn; the answer and its reasons unchanged; greeting, cold word, farewell, none from a captive; met on the road; a step up or down said once, one lord a day, kept in the chronicle and the save; the content checks' errors |
| `nobles.spec.js`, desktop and phone | the greeting, the answer's line beside its reasons, the farewell in the lord's row |
| `npm test` | 1,324 pass |
| Slow: `campaign-bots`, `remarks-bots`, `second-world`, `test-world` | all 6 pass (3 min 40 s); the companions' remarks as in P13-09 (136) |
| Slow: `prototype-f` | fails, the same on `main` before this task (Lord Hamon refuses where the test expects a price) |
| Related browser specs, desktop and phone | 66 pass (nobles, lords, realm, sieges, remarks, companion talk, startup); nobles, lords and realm run again after the last changes, all pass; the full suite was not run |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-11 (8.6.0): regional lore and town voices

Taken on 2026-12-19 on the P13-11 branch.

| Check | Result |
|---|---|
| `lore.test.js` (new, 5) | every kingdom and free city has its entry, in its own words; a land opens once you have been to any place in it; every townsperson greets once a visit, both greetings used in every town; the news's turns, not repeated while still on the page, kept in the save; the content checks' errors |
| `lore.spec.js` (new), desktop and phone | the Lore page, its lands, the unseen ones named, Back to the Journal and then the map; a greeting in Hrothgard's streets |
| `npm test` | 1,329 pass |
| Slow: `campaign-bots`, `remarks-bots`, `second-world`, `test-world`, `happenings-bots` | all 7 pass (3 min 43 s); the companions' remarks as before (136) |
| Related browser specs, desktop and phone | 117 passed, 1 skipped (lore, layout, settlement, town, hero portrait, world map, training, opening, realm); the full suite was not run |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-12 (8.7.0): short adventures

Taken on 2026-12-20 on the P13-12 branch.

| Check | Result |
|---|---|
| `adventures.test.js` (new, 8) | each adventure walked to its end three ways, every line shown, paid once; refused and asked again; given up with no loss; hidden during the opening; the innkeeper's word until it is taken; speech marked apart from telling, every quote closed; the content checks' errors |
| `adventures.spec.js` (new), desktop and phone | *Someone Answers* from Harrowgate to its end, and *The Late Gaius Pollo* given up |
| `npm test` | 1,337 pass |
| Slow: `campaign-bots`, `remarks-bots`, `second-world`, `test-world`, `happenings-bots` | all 7 pass (3 min 40 s), run before the last change to the quote marks |
| The story bot against 8.6.0 | the same on six seeds of up to 90 steps (same days, same last 40 moves): the main story's play does not change |
| `gate-d-campaigns` | not run: about 41 minutes, needs the owner's yes; P13-V runs it |
| Related browser specs, desktop and phone | 119 passed, 1 skipped (adventures, lore, settlement, layout, world map, companion talk, retinue, opening, remarks, training, happenings); the full suite was not run |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-13 (8.8.0): tournament scenes

Taken on 2026-12-20 on the P13-13 branch.

| Check | Result |
|---|---|
| `tourney.test.js` (4 new) | a tournament played to its end: rival, lord and companion, each once; a rival made and met again, the lines in turn; no speech when you give up; the lord is really there; every line there and its own; the content checks' errors |
| `tourney.spec.js` (1 new), desktop and phone | the rival's word on the board; rival, lord and companion on the result screen |
| `npm test` | 1,341 pass |
| Slow: `campaign-bots`, `remarks-bots`, `second-world`, `test-world`, `happenings-bots` | all 7 pass (3 min 40 s); the companions' remarks as before (136) |
| Related browser specs, desktop and phone | 117 passed, 6 skipped, 1 failed (tourney, remarks, companion talk, lore, layout, settlement, training, nobles, archery, mounted, text size, retinue): `archery.spec.js:63`, out of arrows, desktop, known from P14-T, passed when run alone. The full suite was not run |
| `npm run lint` | the 2 old warnings, 16 infos |

## P13-V (8.9.0): the voices' validation

Taken on 2026-12-20 on the P13-V branch; the story runs on `main` at 8.8.0 (the branch changes only how long twelve remarks rest).

| Check | Result |
|---|---|
| `voices.test.js` (new, 3) | 861 lines: remarks 115, nobles 77, lore 64, the lists 35, talks 419, quests 47, towns 104; all known, cast and closed |
| `gate-d-campaigns` (42 campaigns) and `origins` (5 × 6) | all 3 pass: every ending, stage and branch reached; 74 min, with other runs beside it (about 41 alone) |
| Slow: `voices-bots` (new, 8 styles × 20 days), `remarks-bots`, `campaign-bots`, `second-world`, `test-world`, `happenings-bots` | all 15 pass (7 min 10 s) |
| `npm test` | 1,344 pass |
| Full browser suite (12.5 min) | 465 passed, 13 skipped, 6 failed. Gear ×2 and surgeon (phone) are the known ones. The battle benchmark (phone) passed alone. Fiefs ×2 was an old expectation: since P13-10 a lord passed over has a word after the grant's message; the test was updated and passes |
| `npm run lint` | the 2 old warnings, 16 infos |

180 days in each career style, seed 1, all four companions from the first day (`node scripts/voices.js`):

| Style | Remarks | A week | Busiest day | Different lines | Save, KB | Voices, KB | Remarks in the chronicle (of 80) |
|---|---|---|---|---|---|---|---|
| hands-off | 279 | 10.8 | 4 | 53 | 176 | 7.6 | 38 |
| presets | 210 | 8.2 | 3 | 40 | 194 | 7.9 | 43 |
| expert | 273 | 10.6 | 4 | 54 | 218 | 9.0 | 49 |
| landed | 221 | 8.6 | 3 | 40 | 205 | 7.3 | 41 |
| ruler | 271 | 10.5 | 4 | 46 | 186 | 6.0 | 30 |
| merchant | 43 | 1.7 | 2 | 6 | 143 | 6.5 | 43 (of 48) |
| fighter | 246 | 9.6 | 3 | 53 | 203 | 7.4 | 39 |
| noble | 280 | 10.9 | 4 | 57 | 213 | 7.8 | 39 |

In every style: no speaker twice on a day, no line twice in a week, no word unfilled, never stuck, the save resumed. A lord spoke of the player's deeds at most once in a run. 16 to 25 of 90 news lines ended with a local turn of phrase.

## P13-14 (8.10.0): voices of trade, and a quieter chronicle

Taken on 2026-12-20 on the P13-14 branch.

| Check | Result |
|---|---|
| `npm test` | 1,348 pass |
| Slow: `voices-bots` (8 styles × 20 days), `remarks-bots` | all 9 pass |
| Browser: remarks, business, tourney (desktop and phone) | 20 pass |
| `npm run lint` | the 2 old warnings, 16 infos |

180 days, seed 1. The merchant with four companions, by the crowns given at the start:

| Career | Own sales | Remarks a week | Different lines | Said most |
|---|---|---|---|---|
| merchant, +0 | 130 | 5.7 | 41 | 8 times |
| merchant, +500 | 118 | 5.9 | 37 | 9 times |
| merchant, +1,500 | 88 | 5.7 | 42 | 8 times |
| merchant, no companions | 124 | 2.8 | 12 | 7 times |
| expert | | 11.2 | 61 | 12 times |
| hands-off | | 11.4 | 57 | 12 times |
| noble | | 11.5 | 62 | 12 times |

The chronicle held 15 remarks in each of the last three (38 to 49 before), and the voices took 4.3 to 4.4 KB of the save (7.6 to 9.0 before). `gate-d-campaigns` and the full browser suite were not run again: only remarks and the chronicle's list change.
