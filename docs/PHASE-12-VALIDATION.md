# Phase 12 validation

## The 6.0.0 baseline

P12-00 records the starting point only. Its instruments observe existing state; they do not
change a rule, number, look, screen, save or pack.

### Battle timing

`g.timing` is created with each fought battle and is exposed by the tactics, parity and duel
labs. Debug builds add its compact line to the battle report's **More** section. It records:

- first contact, first casualty, decisive moment, first rout and end;
- each side's attempted, landed, blocked and geometry-missed attacks, damage per landed attack,
  and two- and three-target blows;
- casualties in their trailing ten-second window, morale-state changes, reserve or external-party
  arrivals, and the maximum active count against the configured cap.

An ended fight with no attack in reach keeps first contact and first casualty as `null`.

| Timing measurement | 6.0.0 observation |
|---|---|
| Seeded looter duel, masher, seed 1 | first contact 1.50 s; first casualty/end 2.86 s; 3 allied and 2 enemy attempts; peak 2/40 |
| Tactics, 10 seeds each, active Auto, open field | See cap matrix below. |
| Parity, 40 seeds | Lone hero through outnumbered: fought wins 97.5%, 100%, 100%, 100%, 65%; fought duration 14.8–26.0 s. |
| Parity big, 40 seeds | At cap 40: 34.4–39.0 s; at cap 100: 18.2–31.7 s. |
| Siege, 10 seeds | Attack: 37% odds, 40% fought, 32 s; defend: 62% odds, 80% fought, 52 s. |
| Duels, 40 seeds | 2.9–13.0 s for looter/footman; huscarl: masher 67.5% wins in 6.6 s, timer/turtle 100% in 7.6/6.1 s. |

| Per-side fighters | Cap | Contact s | Casualty s | Decisive s | End s | Attempts | Peak active |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 100 | 10.39 | 11.57 | 15.66 | 17.13 | 115.0 | 21 |
| 10 | 200 | 13.92 | 15.74 | 18.84 | 21.04 | 113.5 | 21 |
| 25 | 100 | 10.08 | 11.55 | 15.48 | 19.10 | 270.8 | 51 |
| 25 | 200 | 13.25 | 14.65 | 18.70 | 20.79 | 262.7 | 51 |
| 50 | 100 | 15.63 | 16.77 | 21.93 | 24.20 | 366.0 | 100 |
| 50 | 200 | 20.92 | 21.69 | 25.90 | 28.44 | 369.4 | 101 |
| 100 | 100 | 15.63 | 16.77 | 30.39 | 32.47 | 791.3 | 100 |
| 100 | 200 | 20.92 | 21.63 | 28.41 | 30.49 | 601.2 | 200 |

### Early game, travel and sight

| Instrument | Scope recorded |
|---|---|
| `npm run early-game` | Six kingdoms, five origins, casual and careful pilots, three seeds and 30 days by default. Rows give defeats by day 3/7/30 and enemy troops, retreats, gold, soldiers, first win and recovery days. |
| `npm run travel-lab` | Named settlement pairs at Normal and Fast, game hours, real seconds, food, wages, contacts and party-kind speeds on grass, forest and hills. |
| `npm run sight-lab` | Company radius at day/night, forest and hills, Pathfinding 0/5/10, Mara, scout and horse. |

Travel: Stonebridge → Eastwatch takes 3.06 game hours (3.10 s Normal, 0.80 s Fast);
Eastwatch → Hrothgard 12.24/12.00 hours (12.25/3.05 s); Hrothgard → Stonebridge
13.59/13.41 hours (13.60/3.40 s). Each trip met no contact in this seeded run. Base sight is
12 map units; night and sight into forest 7.2; hills 15.6; Pathfinding 5/10 14.4/16.8; Mara
13.8; scout 18; horse 13.2. Three 30-day seeded traffic runs first saw 43, 66 and 50 parties
at mean distances 9.851, 10.120 and 9.978 map units.

The 180 early-game campaigns averaged 16.58 casual defeats (2.23 by day 3, 5.60 by day 7)
against 7.80 careful defeats (1.13 by day 3, 2.24 by day 7). Casual runs made no retreats;
careful runs averaged 5.54. Looter, reaver and mercenary parties were the recorded opponents.

Progression, three 360-day seeds: hands-off reached levels 20/20/20; presets 18/20/20; expert
19/19/19. At day 360, XP was entirely from battles and contracts in this baseline. The 12
campaign, 60-day economy run produced daily income of 46.5 spoils and 30.7 contracts, against
32.0 training, 15.5 hiring, 10.8 wages, 7.5 food, 5.3 gear and 3.5 captor spending.

Campaign bots, 180 days, seeds 1–3: level 15/16/14, 171/180/157 wins, 27/21/26 losses, zero
starvation, desertions or stuck runs. Prototype G, three 180-day seeds per style: hands-off
ended with median 386 crowns, 21 soldiers and level 15; presets 1,234/50/14; expert
1,177/32/14. All 9 runs resumed after the halfway save and none stuck.

The three 360-day landed worlds held their invariants. They recorded 36/17/16 wars,
8/10/6 forts taken and 26/33/13 grants. Deployment snapshots used 200 soldiers per company:
infantry deployed 12/30/45/60 and archers 8/20/30/40 at caps 40/100/150/200; cavalry
6/15/23/30; the mixed company 19/49/74/99 plus the hero.

### Owner M0 — deferred

The owner has **not yet played 6.0.0**. Manual playtesting is deferred by owner direction
(2026-12-01) until explicitly resumed. This is not inferred from headless results and is not a
gate for ongoing development. The full route is in `docs/PENDING-CHECKS.md`.

When the owner does the phone and desktop M0 session, record observations for:

1. A contract battle, lair, big battle, siege, tournament and a week of travel.
2. Combat pace; travel pace; sight; night; map scale; clock; progression feel.
3. Command and personal-fighting balance, recovery after losses, and what was missed.

### Deferred night run

Run on 6.2.0 on the night of 2026-12-05 (the owner's yes with P12-03). The 80-seed `tactics-lab`: every battle ends. The three 30-year `long-run`s: only the half-the-land invariant (Aurelian 64%, Valedorn 71%, Hrothmark 74%; P12-16). The slow suite: 18 of 24; `phase8-exit` is new with P12-02 (the test's setup, not the game: redone in 6.3.1, P12-02b, and passing on 6.3.0 and 6.1.0), the rest also fail on 6.1.0. Details in `docs/PENDING-CHECKS.md` (Done and Still open).

### P12 task baseline review

P12-01 through P12-23 were read against the 6.0.0 baseline on 2026-12-01. Their stated
starting behavior remains the reference for their future work; no task Brief was changed during
this tools-only task.

## P12-02 (6.2.0): battle deployment and the global cap

Deployment at the start, shared battles, 6.1.0 against this branch (soldiers deployed / in reserve / active):

| Cap | Company | 6.1.0 | P12-02 |
|---|---|---|---|
| 40 | 18 foot v 19 (all fit) | 12 / 6 / 32 | 18 / 0 / 38 |
| 100 | 48 archers v 49 (all fit) | 20 / 28 / 70 | 48 / 0 / 98 |
| 200 | 98 horse v 99 (all fit) | 30 / 68 / 130 | 98 / 0 / 198 |
| 200 | 400 foot v 200 | 60 / 340 / 128 | 132 / 268 / 200 |
| 200 | 400 mixed v 200 | 130 / 270 / 198 | 132 / 268 / 200 |
| 100 | 149 mixed v 30 | 65 / 84 / 83 | 82 / 67 / 100 |

The rest are the same pattern at 40, 100, 150, 200 for each one-role company. Peak active after a party rides in on each side: 6.1.0 43 at 40, 109 at 100, 219 at 200; P12-02 40, 100, 200.

`parity.js 40 --big` (masher, balanced): fought win % and odds the same as 6.1.0 (close 100 against odds 78, veterans 100 against 90, at 40 and 100); fought losses at close@40 1.98 → 0.30; durations within a second. `npm run bench` at 200: 4.07 → 4.00 ms a frame (noise).

Golden battles: only `assault:attack` changed (its 13 footmen all deploy now) and is re-recorded. With the legacy switch on, all nine equal the old record frame for frame.

Sieges (`parity.js --siege 30`, size 150, the night run of 2026-12-05): storming 40% against odds 37% (+3), defending 87% against 62% (+25: over the 5–15 aim, as before P12-02).

## P12-03 (6.3.0): daylight by default

Play check by screenshots (960 × 540, Stonebridge's streets and the map around it, mean brightness of the middle band):

| Hour | Town | Map |
|---|---|---|
| 13:00 | 147 | 107 |
| 19:00 | 147 | 107 |
| 23:00 | 147 | 105 (the fog of sight is wider at night: night sight unchanged) |
| 06:00 | 147 | 107 |
| 23:00, legacy switch on | 66 | 84 |

The HUD shows each hour. `tests/clock.test.js` and `tests/sight.test.js` pass unchanged.

## P12-04 (6.4.0): world-map miniatures to scale

Drawing time, the Debug Map stress test with 80 parties (desktop Chromium, three runs each; the first run of each warms the caches):

| | "fit" (0.30×) | 2.4× |
|---|---|---|
| 6.3.1 (`main`) | 2.48, 1.84, 1.74 ms | 1.57, 1.06, 1.04 ms |
| P12-04 | 2.70, 1.90, 1.83 ms | 1.74, 1.08, 1.05 ms |

At "fit", warm, about 3–5% more (the limit is 10%); at 2.4× the same. `npm run bench:map` times only the world simulation, which this task does not touch.

Drawn widths (the art's box) by kind, 1 map unit = 8.8 px across at 1×: town 29 / 97 / 232 px at "fit" / 1× / 2.4×; village 23 / 77 / 184; party 20 / 65 / 156; a lair 14 (the minimum) / 40 / 97. Play check by screenshots on the phone profile at the three zooms, with the legacy switch beside: at "fit" the towns, villages and lairs are small and apart, parties small with their count badges; at 2.4× they grow with the land, names below them.

## P12-05 (6.5.0): the Relaxed map speed

`scripts/travel-lab.js --world` (three journeys at Relaxed, Normal and Fast, alone and through the moving world on seeds 1–3; frames of 0.05 s):

| Journey | Game hours (Relaxed / Normal / Fast) | Real seconds | Food |
|---|---|---|---|
| Stonebridge → Eastwatch | 3.06 / 3.06 / 3.06 | 12.3 / 3.1 / 0.8 | 0.25 each |
| Eastwatch → Hrothgard | 12.26 / 12.24 / 12.00 | 49.1 / 12.3 / 3.1 | 1.02 / 1.02 / 1.00 |
| Hrothgard → Stonebridge | 13.60 / 13.59 / 13.41 | 54.4 / 13.6 / 3.4 | 1.13 / 1.13 / 1.12 |

On seeds 1–3 the same, every journey arriving, no contact on these roads at any speed. Fast's small difference is its coarser step (a fifth of an hour a frame, the terrain read once a step); with the same game step a frame, the world is identical at every speed (`tests/world-sim.test.js`).

Tedium check, real seconds at Relaxed: Stonebridge → Oakford (village) 13 s, → Brackenfield (village) 20 s, → Eastwatch 12 s, → Hrothgard 54 s, → Harrowgate 141 s. A town-to-village trip stays well under a minute; the long ride across the March to Harrowgate takes over two minutes (Q-1, for the owner: Normal or Fast for long journeys).

## P12-06 (6.6.0): times of day on the HUD

Play check in the browser at 13:00: the HUD reads "Day 1, Afternoon"; its title "Day 1, 13:00 (tap for the exact time)"; a click on the panel says "It is Day 1, 13:00." on the message line and starts no journey. `text-size` passes at every size (its walk sees the label of its own hour, not "Late evening"; the longest label at Larger is for the owner's M2 view).

## P12-07 (6.7.0): your look

The creator's editor: 24 changes (faces, colours, beard), each redrawing the editor, the face and the figure: 7.8 ms median, 22 ms at most (desktop Chromium; the phone profile emulates a phone's screen, not its processor). The bake cache: the hero's figure is keyed by its look's signature, so a change replaces its entry; the portrait images are cached by the whole look (the existing 400-entry cap).

## P12-08 (6.8.0): progression to 99

`node scripts/progression.js 180 3`, one style a process (8–15 minutes each). Day of each level, seeds 1/2/3:

| Style | L5 | L10 | L15 | L20 | Level at 60 / 120 / 180 |
|---|---|---|---|---|---|
| hands-off | 17/13/36 | 67/54/81 | 127/123/145 | 178/–/– | 9,10,7 / 14,14,12 / 20,19,18 |
| presets | 32/26/25 | 78/67/62 | 138/123/115 | –/171/171 | 8,9,9 / 13,14,15 / 18,20,20 |
| expert | 27/27/32 | 66/78/71 | 124/131/125 | 174/–/176 | 9,8,8 / 14,13,14 / 20,19,20 |
| ruler | the same numbers as hands-off on these seeds, to the day (not looked into here) | | | | |

Level 10 comes on day 54–81, as at 6.0.0 (P11-00: day 49–55 for the quicker seeds); past 10 a level every 10–12 days (the provisional growth matches the curve's doubling), so level 20 by about day 175 (6.0.0's bots: level 15/16/14 at day 180). XP at day 180: 25,400–30,100 before Intelligence and the growth, all from battles and contracts. By the same pace (extrapolated, not measured): level 25 about day 230, 40 about day 400, 60 about day 620, 99 about day 1,050.

**Q-6, proposed (provisional until the owner confirms):** level 10 in the first two months (day 50–80, unchanged); 25 within the first year's second season (about day 200–250); 40 about a year (day 360–420); 60 about two years (day 600–700); 99 after about three years of campaign (day 1,000–1,100): at Relaxed speed about 28 hours on the map alone, so perhaps 60–100 hours of play for a committed player. `S` 11 is kept for this; P12-23 replaces the provisional growth with XP from what you do and re-measures.

## P12-09 (6.9.0): attributes and skills across their new ranges

The effects (`max` × curve; the curve's rank 1, 5, 10, 20, 25):

| Effect | Reads | Curve | 1 | 5 | 10 | 20 | 25 (most) |
|---|---|---|---|---|---|---|---|
| Health | Strength | sturdy | 78 | 90 | 105 | 135 | 150 |
| Carry | base Strength | build | 12.2 | 16.2 | 21.2 | 31.1 | 36 |
| Walking pace | Agility | easing | +2% | +9% | +15% | +19% | +20% |
| Load relief | Agility | easing | 6% | 28% | 44% | 57% | 60% |
| Experience | Intelligence | easing | +2% | +9% | +15% | +19% | +20% |
| Bargains | Charisma | easing | 2% | 9% | 15% | 19% | 20% |
| Crossbow loading | base Strength | easing | 4% | 19% | 29% | 38% | 40% |
| Weapon damage | its skill | easing | +3% | +15% | +23% | +31% | +32% |
| Weapon recovery | its skill (× the family's share) | steady | 1% | 6% | 12% | 24% | 30% |
| Shield hold and recovery | Shield | easing | +8% | +37% | +58% | +77% | +80% |
| Shield arc | Shield | easing | 2° | 9° | 15° | 19° | 20° |
| Bow draw | Archery | easing | 4% | 19% | 29% | 38% | 40% |
| Horse turning | Riding | easing | +8% | +37% | +58% | +77% | +80% |
| Horse gathering | Riding | easing | +5% | +23% | +36% | +48% | +50% |
| Saddle penalty relief | Riding | easing | 8% | 37% | 58% | 77% | 80% |
| Company places | Leadership | steady | 3 | 16 | 31 | 63 | 80 |
| Simulated strength | Tactics | easing | +3% | +14% | +22% | +29% | +30% |
| Prices | Trade | steady | 0.8% | 4% | 8% | 16% | 20% |

Duels (`duel-lab`'s duels, 40 seeds, the Worn Sword and the light set, each hero as created: origin +1 and its suggested five; `main` 6.8.0's hero as 6.7.0's, which plays as 6.0.0's). Win rate, masher / timer:

| Hero | Looter | Footman | Huscarl |
|---|---|---|---|
| 6.0.0 (6.7.0's Farmhand, 90 health) | 100 / 100 | 100 / 100 | 15 / 100 |
| Farmhand (Strength 5, 90 health) | 100 / 100 | 100 / 100 | 38 / 100 |
| Traveller, Noble, Scout, Peddler (84 health) | 100 / 100 | 100 / 100 | 0 / 100 |
| Level-40 sword-and-shield specialist (Strength 16, One-Handed 20, Shield 16) | 100 / 100 | 100 / 100 | 100 / 100 (41% health left; 57% at 6.8.0's runaway numbers) |

The opening fights are won as at 6.0.0; the huscarl is a veteran's opponent, beaten by a beginner only with timing, by a level-40 specialist every time.

`parity.js 40` (masher, balanced): fought over the stated odds 9 / 10 / 21 / 17 / 11 points (lone hero, small, close, veterans, outnumbered), 6.8.0's 8 / 10 / 21 / 17 / 4: the same within the seeds' spread.

The campaign bot (20 days, 20 seeds, the acceptance loop): 5.1 contracts, 15.1 wins, level 5.4 on average (6.8.0: 5.4, 16.6, 5.5); one seed with no contract either way (seed 3 here, so the acceptance test uses seed 5).

The bots' company places from Leadership (the bot raises Leadership first, now to 20): level 10, 31 (6.8.0: 45); level 25 and 40, 63 (6.8.0: 50, the bot stopping at 11 then).

`npm run economy` (`economy-report.js 60 12`, the campaign bot): income a campaign-day 91.7 crowns (6.8.0: 87.6), spending 88.6 (84.4: hiring 16.5 either way, food 10.4 against 8.7, wages 14.7 against 14.3); median money 244 at day 60 (185), level 10 either way, 19 soldiers (17); wins 53.6, losses 8.6 (52.5, 9.8). Trade's bound holds: no buy-and-sell round trip in one town gains, to Trade 20 (`tests/trade.test.js`). P12-18 re-measures Trade with the markets.

## P12-10 (6.10.0): sight on the map, rebalanced

`node scripts/sight-lab.js` (the company's radius toward a band, map units; Pathfinding by rank; 6.9.0 in brackets where it differs):

| Condition | Radius |
|---|---|
| Day, grass, Pathfinding 1 | 17.0 (12) |
| Night | 13.6 (7.2) |
| Into a forest | 12.7 (7.2) |
| From hills | 22.0 (15.6) |
| Pathfinding 10 / 20 | 23.0 / 25.2 (16.3 / 21.1) |
| Mara / a scout / a horse | 20.4 / 25.4 / 18.7 |
| The floor case: night, into a forest, low ground, nothing helping | 10.2 (9.6 with Pathfinding's share off; 6.9.0: 4.3) |
| A careful company at night into a forest (Pathfinding 10, a scout) | 20.7 |
| The ceiling case: Pathfinding 20, Mara, a scout, a horse, noon, from a hill | 40 (2.5 × base; 66 uncapped) |

`node scripts/sight-lab.js --traffic` (the campaign bot's travel, 30 days, seeds 1–3): parties first seen 70 / 69 / 65 times at 12.9 / 12.8 / 12.7 on average (6.9.0: 66 / 65 / 54 at 10.5 / 9.8 / 9.2); the company first seen by 26 / 29 / 21 parties from 6.3 / 7.7 / 6.2 (6.9.0: 23 / 24 / 8 from 7.0 / 7.6 / 3.5): NPC detection unchanged by design (their numbers move with the bot's different routes). A band's detection (7–9 × your visibility, 0.7–1.3) by day is about 5–12: the floor case's 9.6–10.2 sees it about as far. The early warning time (P12-12) is the real target.

## P12-11 (6.11.0): movement, the hierarchy and a party's size

`node scripts/travel-lab.js` (game hours on the Normal clock; at Relaxed a game hour is 4 real seconds). Alone, a starting hero (Pathfinding 1) moves at 3.3 an hour on open ground (6.10.0: 4.0):

| Journey | 6.10.0 alone | Alone | With 20 | With 50 | With 100 |
|---|---|---|---|---|---|
| Stonebridge → Eastwatch | 3.1 | 3.7 | 3.9 | 4.3 | 4.9 |
| Eastwatch → Hrothgard | 12.2 | 14.8 | 15.5 | 17.1 | 19.7 |
| Hrothgard → Stonebridge | 13.6 | 16.4 | 17.2 | 19.0 | 21.8 |
| Stonebridge → Castra Nova | 18.5 | 22.2 | 23.3 | 25.8 | 29.6 |
| Eastwatch → Merrow | 19.9 | 24.0 | 25.2 | 27.8 | 32.0 |

Real seconds at Relaxed, alone and with 100: Stonebridge → Eastwatch 14.8 and 19.7; Eastwatch → Merrow 95.9 and 127.9. Alone, travel is about 21% slower than at 6.10.0; with 100 soldiers, about 60% slower.

The size factor (`sizeFactor`; the plan's reference in brackets): 10 0.98 (0.97), 25 0.94 (0.93), 50 0.87 (0.86), 100 0.75 (0.77), 150 0.69 (0.70), 200 0.64 (0.65), 400 0.56 (0.55); the floor is 0.5. Mounted soldiers count half.

Parties on open ground at 10 / 50 / 100 fighters: bands 2.95 / 2.60 / 2.26; the fast band 3.44 / 3.03 / 2.63; kingdom patrols 2.85 / 2.51 / 2.18; lords 2.75 / 2.42 / 2.11; caravans 2.16 / 1.90 / 1.65. The hierarchy holds by measurement. A starting hero alone (3.3) outpaces every ordinary band. With 100 soldiers the hero drops to 2.5, and the fast band (3.4) catches them. Large bands are slower than small ones.

Retreat: odds = 0.5 + 0.4 × (your speed ÷ theirs − 1), between 0.15 and 0.85. Alone against an ordinary band on grass this gives about 0.53, as before (6.10.0: 0.52). Slowing everyone alike leaves the odds unchanged (tested).

Reinforcements ride in later in battle time because patrols are slower: the Border Watch arrives in about 21 s (17 s before). Lords' days of riding grow: Castra Nova is 3 days from Lord Hamon's lands (2 before).

`node scripts/landed.js 180 3` (the world alone, seeds 1–3; 6.10.0 in brackets):

| Seed | Armies raised | Sieges laid | Army battles | Forts taken | Relieved |
|---|---|---|---|---|---|
| 1 | 10 (7) | 4 (5) | 4 (2) | 3 (1) | 1 (1) |
| 2 | 19 (11) | 9 (8) | 8 (4) | 2 (1) | 1 (1) |
| 3 | 12 (12) | 4 (5) | 3 (3) | 1 (3) | 0 (0) |

Armies, sieges and relief still happen. `npm run bench:map` (ms of simulation a real second of travel, at 10 / 50 / 100 / 200 parties): 131 / 160 / 241 / 458 against 6.10.0's 132 / 168 / 244 / 480, the same within 10%.

`npm test`: 1,184 passed; lint: the 2 old warnings. Browser: `world-map`, `scout` and `look` pass, desktop and phone. The full suite: 367 passed, 12 skipped, 3 failed under its load (`archery` draw and out-of-arrows, desktop; `art` tournament loaner kit, phone); each passes alone, as on `main`.

Slow suites: `campaign-bots`, `origins` and `world-sim` pass. `landed` fails on one seed: a newly founded realm keeps 1 riding lord, where the test wants 3. It fails the same way on `main` at 6.10.0 (seed 3, 0 riding lords), so it is not this task's: noted, not fixed. `gate-d-campaigns` (about 41 minutes) was not run: it waits for the owner's yes (below).

## P12-12 (6.12.0): a safe opening, and what slower travel changes

**The target** (owner, 2026-12-07; provisional): in the first 7 days, a *forced* defeat (a band reached you and beat you, or caught you when you tried to slip away) in under 5% of the careful pilot's starts and under 20% of the casual pilot's. Defeats in fights the pilot rode to (a lair, a contract's target) are chosen, and reported beside.

`node scripts/early-game.js 7 5 --jobs=11` (6 kingdoms × 5 origins × 5 seeds = 150 starts a pilot). `early-game.js` now labels each defeat: caught (a failed retreat), met (a band reached you and you fought), contract, lair.

| | 6.11.0 | Try 1 (chase 1.2, retreat 2.0, trail 1 day) | Shipped (chase 1.3, retreat 2.5, trail 1 day) |
|---|---|---|---|
| Careful: forced in week 1 | 29% (caught 10%, met 19%) | 5.3% | **2%** |
| Casual: forced in week 1 | 34% (met; it never flees) | 8% | **8%** |
| Careful / casual: any defeat in week 1 | 83% / 100% | 85% / 99% | 83% / 97% |
| Defeats a start in week 1, careful / casual | 2.03 / 4.93 | 1.93 / 4.89 | 1.87 / 4.73 |

By kingdom (forced, shipped; careful / casual): Valedorn 0 / 20%, Aurelian 12% / 4%, Hrothmark 0 / 24%, Vessaro 0 / 0, Ostrand 0 / 0, Saltreach 0 / 0 (it was 64% careful, from the deserters' mercenaries). By origin, careful: 0–3%; casual: 3–13%. The spread between kingdoms for the casual pilot is wider than the rest: open.

Most defeats in the first week are now chosen: the bots ride to lairs and contract targets at 50–60% odds and lose some. That is the pilots' play, not the opening's danger, and stays as it is.

Who catches a new character (6.11.0, careful pilot): ordinary bands of 7–14 at about even odds, and the Moor Deserters near Saltreach (1–3 mercenaries). Alone the hero escaped only 55% of the time (speeds 3.3 against 3.0 gave +5%), and the same band caught them again a quarter of a day later; a band of about the hero's strength (0.5× was enough) came hunting.

The 30-day picture (`early-game.js 30 5`, shipped; P12-00's 6.0.0 baseline on 3 seeds in brackets): defeats a start in 30 days, casual 14.35 (16.58), careful 6.58 (7.80); the careful pilot slips away 10.7 times a start (5.5). After its last defeat a pilot wins again in a median 0.3 days; the first win comes at about day 1. A defeat is a setback: at day 30 the pilots hold a mean 164–168 crowns and 13–16 soldiers.

**Contract deadlines** (`node scripts/travel-lab.js --deadlines`; the longest journey each kind can ask for, game days at 6.12.0):

| Contract | Longest | Limit | Alone | With 100 |
|---|---|---|---|---|
| Bandit hunt | 17 units from Stonebridge | 4 | 0.20 | 0.27 |
| Escort | Eastwatch → Saltmere, 31.5 (the caravan 0.58) | 4 | 0.38 | 0.50 |
| Delivery | Harrowgate → Calder, 39.2 | 5 | 0.41 | 0.55 |
| Envoy | Hrothgard → Calder, 168.4 | 6 | 2.52 | 3.36 |

Every deadline fits, with 100 soldiers too (the envoy is the tightest, at 56% of its days): no formula from journey time is needed; `tests/contracts.test.js` guards it below 75%.

**The economy** (`npm run economy`, 12 campaigns × 60 days; 6.11.0 → 6.12.0): wins 56.0 → 53.8, losses 10.3 → 11.3; income a day: spoils 55.8 → 55.9, contracts 43.5 → 44.5; median money at day 60 318 → 401; renown at day 30 121 → 98, day 60 263 → 250; ran out of food 0.0 → 0.2 a campaign. Fewer weak bands walk into the company to be beaten, so early renown comes a little slower: for P12-16 (world balance) and P12-18 (economy).

**The landed world** (`node scripts/landed.js 180 3`): the same as 6.11.0 (armies 10 / 19 / 12, sieges laid 4 / 9 / 4, army battles 4 / 8 / 3, relieved 1 / 1 / 0): only how bands treat you changed.

`npm test`: 1,187 passed; lint: the 2 old warnings. Slow `campaign-bots` and `origins` pass. Browser: `layout`, `settlement` and `world-map` pass, desktop and phone (the world-map wait test's band is now fixed at one that outmatches a lone hero: a random one could be too small to give chase).

Journey times, food and wages on the road, caravans, army marches, siege relief and reinforcements are P12-11's (unchanged here): the travel-lab and reinforcement numbers in its section stand.

## P12-13 (6.13.0): melee targets and accuracy

**What changed.** `data/weapons.js`: `maxTargets` sword 3 → 1, greatsword 3 → 2, the bows' and the lance's 5.0.0 default (every one in reach) → 1; axe, mace, spear, pike 1 and greataxe 2 as before; a family `aim` (axe −0.02, mace −0.03, greatsword −0.02, greataxe −0.05, spear +0.03, pike +0.02). `data/items.js`: the Hrothmark Longaxe `combat.maxTargets: 3`. `js/combat.js` `MELEE`: second 0.3 (0.7), third 0.2, a later target's chance × 0.8, accuracy T1 0.65, T2 0.75, T3 0.85, a companion 0.8, the hero 0.72 + `rankEffects.weaponAim` (steady, up to 0.18: rank 1 0.727, rank 20 0.90), bounded 0.4–0.95. One roll for each foe the first frame it is in reach and arc in the active window; the first foe missed ends the blow.

**Accuracy over 5,000 seeded rolls a tier** (`tests/melee.test.js`): each within 2.5 points of its chance (levy 62%, footman 75%, guard 85%). The same seed gives the same outcomes at 30 and 60 frames a second.

**Parity** (`parity.js 40`, masher, balanced; fought win % minus the stated odds, B-01 aims for 5–15):

| Scenario | 6.12.0 | 6.13.0 |
|---|---|---|
| Lone hero (1 v 3 looters) | +9 | **−21** (fought 68%) |
| Small (6 v 6) | +10 | +10 |
| Close (7 v 8) | +21 | +18 |
| Veterans (10 v 10) | +17 | +17 |
| Outnumbered (6 v 11) | +11 | **−56** (fought 5%) |
| Close ×8 at 40 / at 100 (`--big`) | +20 / +20 | +20 / **−55** (fought 25%) |
| Veterans ×6 at 40 / at 100 | +10 / +10 | +10 / +10 |

Why: the company's swords cleaved (blows landed per attempt 1.40 in close ×8 at 100 on 6.12.0, 0.67 now) while the bands' maces and axes already struck one. With misses switched off the outnumbered fight still wins 5% and the lone hero 65%; with the old targets and misses on, 25% and 80%. Equal rules, fairly fought: the outnumbered side now loses. The stated odds are re-anchored in P12-14 (owner, 2026-12-07).

**Duels** (`duel-lab.js 40`, the Arming Sword, medium armour; win %, masher / timer / turtle): looter 100 / 100 / 100, footman 100 / 100 / 100, huscarl 65 / 100 / 100 (6.12.0: 68 / 100 / 100). The timer keeps its edge; each duel about a second longer.

**Durations** (equal mixed armies, the tactics lab's mix scaled, an active hero on Auto, open field, 10 seeds; end in seconds, 6.12.0 → 6.13.0; blows landed per attempt in brackets):

| Per side | Size 100 | Size 200 |
|---:|---|---|
| 10 | 19.9 → 21.4 (0.81 → 0.59) | 24.4 → 24.9 (0.84 → 0.60) |
| 25 | 32.5 → 33.3 (0.97 → 0.61) | 38.4 → 47.0 (0.95 → 0.59) |
| 50 | 38.4 → 35.9 (1.04 → 0.59) | 41.3 → 46.7 (1.07 → 0.59) |
| 100 | 43.2 → 50.5 (1.29 → 0.62) | 41.6 → 43.1 (1.23 → 0.62) |

First contact unchanged; the decisive moment 1–7 s later. Even battles last a little longer; the slower tempo itself is P12-14's.

**The tactics lab's brace** (20 seeds): braced spears against loose ones score +11 (6.12.0: +71); both now win, the loose ones with more losses.

**Golden battles** re-recorded (`node tests/helpers/golden.js --write`): the parity fights end later (lone hero 14.2 → 18.6 s; outnumbered now a loss, as parity says); the tournament bout unchanged.

`npm test`: 1,195 passed; lint: the 2 old warnings. Browser: `battle` (a miss's mark and words), `tourney`, `mounted`, `archery`, `battle-size`, `battle-share`, `divisions`, `assault`, `controls`, `training` pass, desktop and phone (`battle-size`'s benchmark failed once under the batch's load and passes alone). Slow: `campaign-bots` and `origins` pass.

## P12-14 (6.14.0): battle tempo, morale and durations

| Battle (10 seeds, active hero) | 6.13.0 end | Branch end | Plan §11 |
|---|---|---|---|
| 10 v 10 | 23.0 s | 31.4 s (contact to decisive 16.2 s) | 30–60 s |
| 25 v 25 | 40.2 s | 43.2 s | 45–90 s |
| 50 v 50 | 47.0 s | 46.6 s | 1–2 min |
| 100 v 100 | 38.2 s | 80.3 s (won 60%, hero down 8 of 10) | 2–4 min |

- Each experiment alone (health, cooldown, damage, morale 15 → 8, nearby routs, conceded) moved the ends 1–3 s; the passive hero's 45 s idle tail at 100 v 100 led to `lineGone`. Archers' shots left at full pace made them dominant (close ×8 at 100 won 100%, not 25%): hence the shot ×1.5.
- The hero's weight, two tries. 0.3: parity (40 seeds, odds → fought, points over) lone hero 46 → 48 (+1; 6.13.0 −21), small +16, close +21, veterans +2, outnumbered −41; but a new lone hero's small fights were quoted far under how they go (20 seeds: one reaver 54% → won 100%, two looters 66% → 95%), and the campaign bot, which fights at 55%, never got going: `economy` 6 × 30 days, 2.5 wins (6.13.0 23.8), renown 7 (123), no soldiers. 0.6 (shipped): lone hero 78 → 48 (−30), small 88 → 100 (+12), close 74 → 90 (+16), veterans 82 → 83 (0), outnumbered 52 → 3 (−49); big: close ×8 at 40 +16, veterans ×6 at 40 +10, close ×8 at 100 −74 (fought 3%), veterans ×6 at 100 +10. The quote falls away far more slowly than the fought result as a lone hero's foes grow (one to four looters: fought 100, 95, 60, 0; quoted at 0.6 90, 89, 78, 66), so no single weight fits small and big fights; no weight with any company weight and exponent fits outnumbered and close together.
- Economy (`npm run economy`, 12 × 60 days), 6.13.0 → branch at 0.6: wins 53.8 → 41.8, losses 11.3 → 9.3, soldiers fallen 34.3 → 29.1; money at day 60 401 → 273; renown 250 → 254; level 10 → 10; soldiers 21 → 15; spoils 55.9 → 40.1 and contracts 44.5 → 33.3 a day. Slower, not stalled.
- Early game (`early-game.js 7 5`, 150 starts): the careful pilot forced in week 1: 6.13.0 2%; with the hero at 0.3 and the chase at 1.3 16%, 2 14.7%, 3 5.3%; with the hero at 0.6 the chase at 3 2% (shipped), at 2 7.3%. The casual pilot's week-1 defeats 4.7 → 5.3.
- Siege (`parity.js --siege`): a fought attack 0% on 6.13.0 and the branch (as before); a fought defence 80% → 0% with the ram at 25 s, 15% at 37 s, 35% at 50 s (shipped, 20 seeds); the courtyard hold had no effect.
- Duels (`duel-lab.js`): the masher against the huscarl 65% → 48%; the timer still wins everything; longer (the footman, timer 10.9 → 36.0 s).
- Tactics lab, 20 seeds (won): open country, active, line plan 100% → 60% (lost 29% → 40%); passive auto 100 → 90; hills passive auto 100 → 85; hills active line 95 → 80; a charge 100 → 100. Brace +11 → +6 (the hit 1.6 gave −28, 2.4 −9, 3.2 +6).
- Bench at 200 (`npm run bench -- 200`, frame ms): mean 5.68, p95 8.84, max 20.3, 2 frames over 16.7 (6.13.0: 5.11, 9.02, 18.7, 6); battles run longer (9345 frames, 7521); at 150 3.60 mean (3.46). Within budget.

## P12-15 (6.15.0): archery, the aiming area and its dispersion

`node scripts/archery-lab.js 2000` (the game's own spread; 2,000 seeded shots a case; hit % on a standing foe / one crossing at a walk, led / a group of five abreast). Shortbow, still, at its effective range 225 px, by Archery 1, 5, 10, 15, 20, 25: 72/71/100, 79/78/100, 86/86/100, 97/96/100, 100, 100 (6.14.0: 78% at 1, 95% from 7 on, a miss always off the target). At its far end (297 px): 44, 49, 57, 68, 85, 86. Walking at 225: 56, 58, 66, 73, 80, 81. From the saddle at 225, a gallop: Riding 4 41–54%, Riding 10 51–71%, Riding 20 58–86%; a trot with Riding 4 54–76%. Longbow at 270: 62, 69, 78, 89, 100; crossbow at 260: 70, 75, 85, 95, 100. A group: 100% from rank 1 within the effective range, 85–100% at the far end. A crossing foe is hit as often as a standing one (the lead). Archery past 20 adds nothing (the contract's ceiling). The hero's bow in Simulate's odds counts the still shot's chance at the effective range (`ranged.hits`: 0.72 at rank 1, was 0.78). NPC archery unchanged. The area is one path a frame (not in the bench's battle, where the hero has no bow).

## P12-16 (6.16.0): world balance and the system links

**The world on 6.15.0** (before this task). `long-run.js 5` on seeds 1–3 side by side (22–24 min): every invariant every day except one (seed 3, day 195: a lord's party did not know its army); the most land one realm held 24% (Vessaro), 36% (Hrothmark), 36% (Vessaro): no runaway in 5 years (on 6.2.0 a realm passed half by day 661; P12-11/P12-12's slower world damped it). `landed.js 360`: wars on 10%, 18%, 35% of days (target 20–50%); risings 1, 1, 2 (target 1–3); lords' deaths 2, 1, 2 (target 2–6); every realm kept a fort.

**Wars** (`landed.js 360`, three seeds; the two tries):

| `coolDays` | Wars (% of days) | Risings | Deaths | Forts taken | A realm without a fort |
|---|---|---|---|---|---|
| 8 (6.15.0) | 10, 18, 35 | 1, 1, 2 | 2, 1, 3 | 2, 1, 5 | none |
| **12 (shipped)** | 28, 19, 41 | 2, 1, 2 | 6, 3, 6 | 5, 2, 7 | none |
| 15 | 24, 20, 44 | 1, 1, 1 | 6, 4, 4 | 5, 6, 14 | Saltreach (seed 1) |
| `warHeat` 3 (not 4) | 34, 14, 24 | 1, 1, 1 | 4, 1, 3 | 5, 2, 8 | Saltreach (seed 1) |

Seed 2 at 19% is just under the band. **With 12:** `long-run.js 4` (16–17 min): every invariant every day on all three seeds; the most land one realm held 43% (Aurelian, day 1,213), 26% (Ostrand), 38% (Vessaro).

### The links map (P12-16, area P)

Each link the roadmap names: where it lives, how strong it is now (from `landed.js 360`, three seeds, unless said), and any loop, runaway, duplicate reward or unrecoverable cascade. "Missing" links are assigned, not built here (no new mechanics, D-P12 area P).

| Link | Where | Strength now | Loops and risks | Status |
|---|---|---|---|---|
| Raids → prosperity → tax | `js/armies.js` `raid` (−20 prosperity, a week's tax as spoils, the lord −20 opinion), `forage` (−2 a day); `js/fiefs.js` tax = base × prosperity / 50 × stance; drift by stance | 5–10 raids a year a world; a raided village pays 40% less until the stance's drift (+1 a day light, 0 normal) brings it back | None: prosperity is bounded 0–100, drift restores it, raids need an army at war. A light stance recovers it in about 20 days | Holds |
| Prosperity → recruitment | `js/fiefs.js` garrison refill (three a week, paid; nothing over 80 unrest); `CL.party.recruitsHere` (towns' pools by data) | Unrest stops a fief's recruits and pay; prosperity itself does not change who or how many you can hire | — | **Missing**: recruitment does not read prosperity or war → P12-17 |
| Raids and war → protection work | `js/contracts.js` (hunt, escort, delivery, envoy, by distance and board) | The boards do not read raids, unrest or war | — | **Missing** → P12-19 (contracts and world events) |
| War → trade disruption → supply work | `js/parties.js` caravans (prices shift as they arrive; Reavers prey on them), `js/trade.js` restock; `js/business.js` a hostile realm seizes a mill | War between realms does not stop caravans or move prices; only a hostile standing toward you seizes your mill | — | **Missing** → P12-18 (trade) and P12-19 |
| Wealth → access | `js/rights.js` (rights by allegiance and standing, not gold), `js/training.js` (paid), `js/tourney.js` (a fee rising with renown) | Gold buys training and entry; it does not buy rights or offices | Tourney fees rise with renown and wins in one town fade, so repeated wins stop paying (no runaway) | Holds; offices for gold → P12-21 if wanted |
| Tournament wins → renown, rivals | `js/tourney.js`: crowns, renown, standing with the host, a named rival (the one who beat you, or the finalist you beat) | A cooldown per town; prizes fall with each earlier win there | Renown raises the fee: bounded | Holds; introductions to lords are **missing** → P12-22 |
| Friendships → grants and claims | `js/fiefs.js` the court weighs opinions (friends back, rivals oppose); `js/claims.js` a claim needs the ruler's opinion over the grudge line; `js/nobles.js` opinions from deeds | 3–21 grants a year a world; claims pressed 0–3 | A favoured lord can gather land, but the realm's fief cap (`realm.fiefCap`) and P8-T's "most of a realm one lord holds" (29–60%) bound it | Holds; the 60% (seed 3) is high but recovers as lords die and land is regranted |
| Marriage → houses → claims and alliances | `js/houses.js`: married houses share claims and are allied; heirs by law; claims pass to the heir or house | 2 marriages a year a world (of 12–16 sought); 1–2 deaths without heir | Shared claims can chain wars, but a war still needs heat and no truce (`js/realm.js`) | Holds |
| Ownership changes → taxes, rights, security | `js/realm.js` `transfer` (the old holder keeps a claim; fief cap), `js/sieges.js` a fort taken (walls −40, half garrison, unrest 60 for 30 days), `js/fiefs.js` (tax follows the controller), `js/rights.js` (rights follow the holder) | 1–7 forts change hands a year a world (12-day cooling, this task) | A freshly taken fort is weak for a month: retaken easily, never a snowball (anti-snowball, `takenWeakDays`) | Holds |
| Veterans' deaths → capability, morale, history | `js/soldiers.js` (ranks and kills per soldier; the fallen to the roll of honour), `js/morale.js` (veterans steady a group: T2 +6, T3 +14 cohesion), `js/chronicle.js` | A lost veteran takes their rank's numbers and steadiness; the roll of honour keeps them | No loop: losses cost strength, recruits rebuild (slowly: P12-17) | Holds; recovery speed → P12-17 |
| Powerful realms → reactions | `js/sieges.js` overstretch (past a quarter of the land: sieges need up to ×4 the power, no surrender for hopeless odds), `js/armies.js` (one army a realm, a week's rest), `js/diplomacy.js` (a realm twice as strong as you: you seek an alliance against it; allies join the defender), `js/rebellion.js` | No realm past 36% in 5 years (seeds 1–3, 6.15.0); before 6.12.0 one passed half by day 661 | The levers bound the runaway; the 30-year check is the owner's night run | Holds in 5 years; 30 years pending |
| Lords beaten → captives → ransom → treasury | `js/lords.js` `beaten`, ransoms by their own (3–23 a year a world) | Treasuries end the year at 2,800–20,000 from 800 | Ransoms are paid from the realm's treasury: a beaten realm pays more, and falls poorer (a mild cascade); but a poor realm seeks a truce (`diplomacy.nextOffer`) | Holds |

Duplicate rewards: none found. A raid pays its army a week's tax and the village keeps paying its owner less (two sides of one loss, not one reward twice). Unrecoverable cascades: none found in a year, and none in 5 years: no realm lost its last fort (`lastFortRatio` 3), none was gone, and the fix to the army's records (below) removed the one invariant the long run broke.

**Recovery and the slow suites** (six side by side, 9 min): `landed`, `phase9-exit` (losing a crown: deposed, refuge, a claim kept) and `world-sim` (2) pass. `phase8-exit`, `prototype-d` and `prototype-f` fail, the same way on 6.15.0 run alone: each stops at a scripted step before its recovery is reached (`phase8-exit`: "You are already sworn to the Valedorn Crown" when it swears; `prototype-d`: "Aurelian is not at war with Valedorn" when it besieges; `prototype-f`: a lord's reasons read differently from the test's). The first two were on "Still open" since 6.2.0. Recovery after losing land is therefore not re-checked by these three; it needs their setup redone (not this task's: noted).

## P12-17 (6.17.0): recruitment, replenishment and recovery

`scripts/recruit-lab.js` (new): a rich company (gold and room for 200) rebuilds from nothing, hiring all a place has and riding to the place that gives men soonest; then it loses every man (recovery); and the landed world for 180 days (lords' men against their full strength, monthly). `--open` restores the old unlimited hiring.

| | Rebuild 50 | Rebuild 150 | Recovery after a total loss | Lords' strength (mean of the months, three seeds) | Lowest | Men a fort |
|---|---|---|---|---|---|---|
| Before (open) | 1 place, 0 days, 750 crowns | 1 place, 0 days, 2,550 crowns | at once | 91%, 92%, 91% | 78%, 83%, 78% | 64–66 |
| 60/40/20 (try 1) | 1 place | 3 places, 0.5 days | at once | — | — | — |
| **30/20/10 (shipped)** | 2 places, 0.2 days | 7 places, 1.9 days | 0.2 days to five men | 84%, 79%, 79% | 71%, 69%, 68% | 62–66 |

Three seeds give the same rebuild (the March's places sit 0.2 days apart). The lords keep their armies: no realm's riders emptied, thin households at most 4 at once (seed 1, month 1), garrisons unchanged. **Veterans:** 150 new men are 150 recruits (T1) at about 2,550 crowns; a veteran T3 costs its upgrades (25 + 60 crowns) and the battles to earn them, which no visit replaces: after P12-14's longer battles losing veterans now also costs days. **Slow:** `landed` passes (6:46). `campaign-bots`: the stall test fails on seed 3 (no win in 15 days: the bot lost its first men and went broke; it never reached a recruiter); on `main` the same test fails on seed 6 the same way. Over 16 seeds the bot wins 76 (branch) and 94 (`main`), with two and three seeds without a win: one unlucky seed in eight fails the test either way. The other two `campaign-bots` tests pass.

The links map's "Prosperity → recruitment" link (P12-16) is now built: a place's men come back by its prosperity, its realm's wars and raids.

## P12-18 (6.18.0): trade, the merchant and the mill

**Routes** (`scripts/trade-routes.js`, a company of 10 levies, wagons 120, upkeep 25–28 crowns a day; crowns a day after food and wages). "Touring": a trader who sells all at each market and rides to the best next market and good, knowing every price (an upper bound). "Merchant": the follower (Basic) with 1,000 crowns on a circuit of the March or of the south-west, Cautious/Bold.

| Selling at | Trade rank | One-way routes that pay (of 992) | Touring trader | Merchant (March; south-west) | One loop kept up 30 days (best of four) | Same-town flip |
|---|---|---|---|---|---|---|
| 0.75 (before) | 0 | 183 | 16 | 15/20; 26/31 | −7 | loses |
| | 10 | 579 | 121 | 85/73; 78/98 | 43 | loses |
| | 20 | 698 | 290 | 142/99; 126/140 | 79 | loses |
| **0.8 (shipped)** | 0 | 378 | 49 | 43/42; 47/58 | 11 | loses |
| | 5 | 552 | 127 | 74/68; 74/83 | 39 | loses |
| | 10 | 688 | 227 | 127/93; 122/154 | 79 | loses |
| | 20 | 698 | 290 | 142/99; 126/140 | 79 | loses |
| 0.85 (try 2) | 0 | 535 | 107 | 80/71; 71/73 | 37 | loses |
| | 10 | 720 | 354 | 123/103; 146/169 | 94 | loses |

At 0.85 a rank-10 trader out-earned rank 20 (the same-town guard caps the sale at the top ranks), so Trade lost its meaning: 0.8 shipped. For scale, the campaign bot (a fighting company of about 9) takes in 45 crowns a day from spoils and contracts (`economy-report.js 30 6`). A single route worked again and again tires both markets (prices come back a tenth of the way a day): the endless loop stays poor. Same-market flipping loses at every rank (`tests/trade.test.js`).

**The mill** (`scripts/mill-lab.js`, 26 weeks at each of the places that sell one, 300 crowns in, the market recovering between paydays):

| | Median a week | Payback (median) | Worst places |
|---|---|---|---|
| Village miller, 0.75 (before) | 20.5 | 22 weeks | three villages never pay (grain dear, flour cheap) |
| **Village miller, 0.8** | 31.6 | 14 weeks | 27–43 weeks (Saltmere, Thornvik, Eldmoor, Dunmarsh, Birkholm) |
| **Master miller, 0.8** | 63.7 | 6 weeks (plus 60 to hire) | — |

Sending its earnings home keeps the weekly figure: with the 300 reserve the medians are the same as with no sending at all (a first try at 150 left too little for a week's 20 sacks of grain; 300 covers a master's 30).

**Slow:** `phase7-exit` seed 1 passes; seed 2 ends with 1 soldier, the same on `main` (on "Still open" since 5.10.0). `campaign-bots`: the stall test fails on seed 3 as recorded at P12-17's merge; Prototype G (hands-off, presets, expert with a merchant, landed) and the ruler pass.

## P12-19 (6.19.0): contracts and world events

**Contracts** (`scripts/contract-lab.js 12`: 12 seeds × every board × each kind, as the board rolls them; a careful player takes a fight at 50% odds or better; losses are the soldiers expected to die, at what they cost to hire and train again; net is after food and wages for the ride). Before → after, for three companies: a beginner's (6 levies), a middling (20: levies, footmen, hunters), a veteran (40, half tier 3).

| Company, kind | Taken | Odds | Pay | Days | Net | Losing offers | Time limit used (worst) |
|---|---|---|---|---|---|---|---|
| Beginner hunt | 43% → 47% | 56% | 83 → 97 | 0.28 | 33 → 39 | 0% | 9% → 18% |
| Beginner escort | 99% → 91% | 65% → 64% | 104 → 118 | 0.47 | 51 → 60 | 0% | 15% → 38% |
| Beginner delivery | 100% | — | 77 → 59 | 0.30 | 72 → 54 | 0% | 8% → 30% |
| Middling hunt | 100% | 89% | 124 → 152 | 0.29 | 74 → 99 | 0% | 9% → 19% |
| Middling escort | 100% | 90% | 108 → 125 | 0.47 | 55 → 71 | 0% | 15% → 38% |
| Middling delivery | 100% | — | 76 → 59 | 0.31 | 59 → 42 | 0% | 9% → 32% |
| Veteran hunt | 100% | 90% | 160 → 200 | 0.31 | 35 → 70 | 0% | 10% → 20% |
| Veteran escort | 100% | 90% | 149 → 245 | 0.47 | 5 → 93 | 29% → 0% | 15% → 38% |
| Veteran delivery | 100% | — | 76 → 60 | 0.33 | 36 → 20 | 0% | 9% → 32% |

The bands: a fight a careful player takes is won 56–90% of the time; no kind loses money on average for any company and no taken offer is expected to lose; risky work pays more than a delivery for a middling and a veteran company (2–5×), within a tenth of it for a beginner (a beginner's hunt, 39 against 54, has the better XP: 147 a day). Every job is a few hours' ride, so the old 4–5 day limits went 85–90% unused; now 2–4 days (a rush 1–2), and the limit never asks more than 0.7 of itself in riding, with 100 soldiers too (`tests/contracts.test.js`). Before: hunts paid 6 a head, escorts by the square root of the company's size, deliveries 20 + 2 a league.

**Tuning tries.** Hunt bands at 0.6–1.1 and 0.5–1.0 of your strength (0.7–1.2 kept): more hunts a beginner could take (61%, 89%), but the early-game careful pilot then rode to many more and lost a fight in its first week in 77% of starts (`main`: 43%), all of them contract fights it chose. Kept 0.7–1.2.

**Shaped by the world** (`contract-lab.js --world`, a living world for 90 days, every board's offers every 3 days, 720 offers): rush 15.4%, short 9.6%, raids 2.8%, war 1.7%: about three offers in ten carry a reason.

**The first week** (`early-game.js 7 5 --jobs=11`, 150 starts a pilot), `main` → branch: careful lost a fight in the first week in 42.7% → 22.7% of starts, defeats 0.66 → 0.34 a start, forced 0.007 → 0; casual (takes every offer) 96.7% → 100%, contract defeats 155 → 178.

**The economy** (`economy-report.js 60 12`, the campaign bot, 12 campaigns × 60 days), `main` → branch: contract income 32.0 → 43.5 crowns a day, spoils 39.9 → 43.8; money at day 60 (median) 250 → 372; renown at day 60 200 → 228; level 9 → 10; soldiers 17 → 20; wins 41.9 → 44.2, losses 10.4 → 12.5, soldiers fallen 27.3 → 30.0; wages short 1.5 → 0.8.

**The Phase 7 exit** (`prototype-g.js`, the expert bot for 100 days; the test asks for 10 soldiers, 6 hardship warnings at most and 500 crowns). Seed 1 passed on `main` and now fails (13 soldiers, 10 warnings, 189 crowns; `main` 25, 2, 839); seed 2 fails on both (0 soldiers here, 1 on `main`). Undoing one change at a time on seed 1 (the old time limits; the old pay; the old event pick; no scout's word) gave 3, 3, 7 and 13 soldiers: each change to the world's rolls sends the run elsewhere, none brings it back. Over seeds 1–8 the bar is met on 3 of 8 on `main` (1, 4, 7) and 1 of 8 here (3); mean soldiers at day 100 10.9 and 7.4; losses 40 and 42. The 12-campaign economy above is the steadier measure.

**World events** (`scripts/events-lab.js 90 1,2,3`, the living world for 90 days, a company standing aside). Before → after (kind first, then place):

| | Before | After |
|---|---|---|
| Events in 90 days | 38, 38, 36 | 33, 32, 34 |
| Every 10 days | 4.0–4.2 | 3.6–3.8 |
| Infestation + militia share | 79%, 55%, 75% | 52%, 38%, 62% |
| Food shortage, courier, refugees | 8, 17, 9 | 16, 20, 13 |
| Regions reached (of 10) | 9, 10, 9 | 9, 10, 10 |
| Places with one; most at one place | 23–25; 3 | 20; 3–4 |
| Time with none / one / two / three open | 5–11% / 17–35% / 29–42% / 20–41% | 5–12% / 17–29% / 27–38% / 32–39% |

Every region sees an event about every 25–30 days; the cooldowns (12–18 days a kind a region) hold (`happenings-bots`). Refugees stay rare: they need a war or a clash nearby.

## P12-20 (6.20.0): the company's people shown

Presentation only: no rule, timing, roll or save changed. A veteran is 8 battles with the company (the Steadfast milestone); a captain is as before (tier 3, 10 battles; `js/detachments.js`). The result screen's milestones are at most 5 lines; the rest are counted ("And 12 more: see the Party screen."). Tests: `tests/soldiers.test.js` 3 new, `tests/chronicle.test.js` 2 new, `tests/report.test.js` 2 new; browser `company.spec.js` 1 new, `detachments.spec.js` 1 new and 1 extended, desktop and phone.

## P12-21 (6.21.0): politics, fiefs and delegation made clear

One rule changed: on the normal tax a holding's prosperity mends 1 a week up to its starting level (`fiefs.RULES.mend`), for every holding, the lords' too. Before, raids and foraging took prosperity away and nothing gave it back on the normal tax. `landed` and `world-sim` pass with it. The Ask card's forecast uses `nobles.consider`, the same model as the answer.

| Measured | Result |
|---|---|
| Hands-off fiefs on the defaults, 26 weeks (Greywall Fort, Highmere, Ulfstead Hold, Birkholm) | A fort +9 to +10 a week with its garrison full, a village +22; no alerts, no unpaid wages, unrest 20 |
| A raided, emptied fort (Greywall) | Before: prosperity 10, garrison 11 of 66 for 26 weeks. After: from prosperity 20, walls 30, 10 men, back to 50 and walls 100, garrison full in 34 weeks |
| Prototype G, `node scripts/prototype-g.js 30 2 landed`, 6.20.0 against 6.21.0 | Forced screens 0.00 against 0.00 a 10 days; extra screens 15 against 14; warnings 7 against 6. The landed bot held no land in 30 days on either. The full run is on the night run |

Slow suites: `phase8-exit`, `phase9-exit`, `landed`, `world-sim` pass; `prototype-d` and `prototype-f` fail as before (`docs/PENDING-CHECKS.md`). Tests: `nobles` 2 new, `houses` 1, `fiefs` 3 new and 2 updated, `realm` 2; browser `nobles`, `realm`, `fiefs` extended, desktop and phone.

## P12-22 (6.22.0): tournaments, the Journal and coming back

The field and the stakes follow the hero's level (`data/tournaments.js` `field`, `stakes`): from level 1 to 50 the fighters grow to 1.7 times their health and 1.35 times their blows, the archery contest's scores to 1.2 times; the mounted riders 1.25 and 1.15. Prizes grow to 5 times their crowns and twice their renown at level 99 (150 crowns at level 1, 389 at 40, 750 at 99; the fee stays 20–150 by renown). Heavy weapons' fighters 1.3–1.6 health, the mounted riders 2.0–2.6; archery scores 22/28/35 (24/31/38).

Champion %, `node scripts/duel-lab.js 24 --tourney --town-wins 0 --pilots masher --level 1,10,25,50,99` (`--level` new), by level 1 / 10 / 25 / 50 / 99:

| Format (pilot) | 6.21.0 (12–16 seeds) | 6.22.0 (24 seeds) |
|---|---|---|
| Standard lists (masher) | 8 / 83 / 100 / 100 / 100 | 17 / 58 / 42 / 17 / 29 |
| Own arms (masher) | 25 / 75 / 100 / 100 / 100 | 29 / 88 / 63 / 33 / 46 |
| Heavy weapons (masher) | 100 at every level | 63 / 54 / 63 / 50 / 38 |
| Archery (archer) | 0 / 25 / 92 / 92 / 92 | 0 / 21 / 96 / 67 / 67 |
| Mounted lists (rider) | 100 at every level | 75 / 79 / 63 / 79 / 79 |

The timer and turtle pilots still win nearly always. Tuning: the field's growth two tries (hp 1.2, damage 0.6, score 0.5 to level 60 left the masher 0–8% from 50); the archery base scores two; the mounted riders two, then their own field growth.

Notifications: 9 bot campaigns (3 styles × 3 seeds, 30 days) saw 1,668 messages, 865 of them the bot's own taps on the map; the rest about 3 a day, mostly in battle. The trait message was the one duplicate (the result screen says it). The chronicle keeps up to 40 milestones of its 80 lines.

## P12-23 (6.23.0): XP that grows with your deeds

- **The curve:** `S` 5. From level 10 a level costs the larger of the GDD's `100 × L^1.35` and `S × (L + 300 × 2^(L/7)) / 4`, so no level costs less than the one before.

  | Level | 10 | 25 | 40 | 60 | 99 |
  |---|---|---|---|---|---|
  | Total XP (S 5) | 8,428 | 78,225 | 249,075 | 1,431,675 | 65,235,135 |
  | Total XP (6.22.0, S 11) | 8,428 | 82,017 | 405,234 | 3,006,952 | 143,374,569 |

- **The bots** (`node scripts/progression.js 180 2`, each style, run side by side, about 11 minutes). Their level at day 60 / 120 / 180, on the new curve:

  | Style | Seed 1 | Seed 2 |
  |---|---|---|
  | hands-off | 10 / 13 / 16 | 11 / 14 / 17 |
  | presets | 6 / 11 / 16 | 4 / 6 / 7 |
  | expert | 6 / 11 / 14 | 4 / 6 / 7 |
  | landed | 6 / 12 / 16 | 7 / 12 / 16 |

  - The ruler style plays as hands-off on these seeds.
  - Level 10 comes on day 39–57 for hands-off and day 87–110 for the styles that fight in person.
  - Seed 2 of presets and expert stalls: it loses again and again, the known `campaign-bots` stall. The in-person bot won 18 of 46 battles; the auto-resolving one 47 of 59.
  - The bots' XP is 27,000–34,000 by day 180, about 180 a day from day 120 to 180. It hardly grows, because their companies stay small, so they can't show the late game.
- **A committed career** (`node scripts/xp-estimate.js`, new). It applies the award rules to a stated path: the company growing from 5 to 220 men, fiefs from day 240, a realm of 18 then 30 holdings from day 650, and armies beside you in the late stages.
  - Levels: 10 on day 46, 25 on day 129, 40 on day 210, 60 on day 441, 80 on day 735, 99 on day 1,134. Q-6's proposed days: 50–80, 200–250, 360–420, 600–700, 1,000–1,100.
  - XP by source over the whole career: battle 35%, ruling 60%, holdings 4%, conquest 1%. Contracts and trade are under 1%.
  - At S 11 the same path reaches 99 on day 1,609.
- **Tuning tries:**
  - `S` 5, then the same with the GDD floor. Without the floor, 10 → 11 cost less than 9 → 10.
  - The late weights, two tries: the first put 99 on day 1,056 with ruling at 69%; the second, kept, on day 1,134 with ruling at 60%.
  - The lair window: 30 days took a beginner's nearest lair to 7 XP by the fifth clear. It is now two of the lair's respawns.
- **Why late sources dominate the total:** the curve doubles every 7 levels, so most of a career's XP comes in its last stretch, whichever source gives it there. Battle XP grows with the company, which stops growing. A realm's ruling grows with the square of its size, the late game's deed.
- **Tests:**
  - `tests/progression.test.js` 7 new: the tag, the cap at 99 and Intelligence; battles (strength, a crushing win, the floor and ceiling, a lord, a loss, a lair cleared again); the hero's own blows; trade (profit, selling back, free goods, the save); the daily cap; holdings and ruling; quests and the mill.
  - `tests/progression.test.js` 3 updated: battle XP, the debug grant and weights, the curve.
  - `tests/sieges.test.js` 1 new: conquest once, none on a quick retake.
  - `tests/tourney.test.js`: two crowns tests hold tournament XP at 0 (its levels would raise P12-22's prizes).
  - `tests/content.test.js` and `js/packs.js` know the `experience` table.

Slow suites, run once on the branch:
- Pass: `campaign-bots` Prototype G (short) and the ruler; the 180 days of the world; `origins` (every origin from every kingdom, within the band).
- Fail, the same as on `main`:
  - the `campaign-bots` stall test ("seed 4 never won"), run alone on `main` with the same result;
  - `phase7-exit` seed 1 (10 hardship warnings) and seed 2 (no soldiers at day 100), already on Still open.

## P12-24 (6.24.0): battle balance after accuracy and tempo

- **The assault's trace:** 6.12.0 won 4 of 10 (30.6 defenders killed a battle), 6.23.0 none (7.2). Undone alone, misses off 7.4, the cleave 7.9, P12-14's tempo 14.5, morale's fall at 15 5.2; misses, cleave and tempo together 23.9.
- **Each lever alone** (16, through Debug, every parity row; fought/odds): none passes alone. Tempo off mends the siege defence (60/62) and helps the lone hero (65) and close×8@100 (45); the sword's 3 foes mends the lone hero (73) and close×8@100 (55) but halves the siege defence (15); misses, aim, morale's fall and the ram move little. The full table: `git show 3c76c47:docs/changes/p12-24.md`.
- **The tries:** 1, tempo 1, hero 0.3, company 1.2: four rows fail; 2, the same with the skirmish power 3: three fail. The hero at 0.3 left the Gate C bot fighting nothing in 7 of 12 openings (0.45: 4; 0.6: none), so the owner kept 0.6: four rows fail (the lone hero 65/87, close 100/74, outnumbered 5/41, the siege attack 0/25).
- **Why the rest won't close:** at tempo 1 fought fights are near certain (the side ahead wins about every time); the odds are a slope; weights shift or steepen it but cannot make it a step.
- **Reviews** (6.24.0 / 6.23.0): duel-lab 80, the timer wins every duel; masher against a huscarl 63 / 46%. Tactics lab 20, equal armies at 60, win %: passive hero, open: charge 20/100, Auto 55/90, line 100/100; hill: charge 15/100, Auto 0/85, line 100/100; active: Auto 100/100 open, 25/95 hill. Economy (12 × 60 days): wins 42.3/44.1, money day 60 209/372. Prototype G 60 × 3: presets 648 crowns and 22 soldiers, expert 233 and 16 (6.23.0's night run: 45 and 2, 18 and 2). Early game (90 starts a pilot: 6 realms × 5 origins × 3 seeds; first written as 30, corrected at P12-25): forced in week 1 0%; the careful start beaten 47/23%. `campaign-bots`: seed 4 never wins on both.

## P12-25 (6.25.0): fought fights against the odds

- **The code:** fights are near certain because a blow's damage is fixed (the only draws are misses, arrow cover, start timers and spawn spots). Auto's even fights are a mirror: both sides are quoted between Auto's thresholds and choose Balanced, so the map's small edge decides. The walls' odds moved with `ODDS_POWER` since P12-24.
- **Each lever alone** (through Debug, fought/odds; small fights 40 seeds, big and siege 20): no lever mends the lone hero (65), outnumbered (5) or the siege attack (0). The power 5–6 mends close (100/85–89). The fortune of the day at 15% lifts the lone hero to 78 and outnumbered to 13 but drops close×8@100 to 35/57; a blow's spread does little; the company at 1.0 and the hero at 0.45 break more than they mend; the careful week stays 40–48%. The full table: `git show 8b1e2cb:docs/changes/p12-25.md`.
- **The tries** (6.24.0 power 3 / power 6 / power 4): close 100/74, 89, 80; outnumbered 5/41, 32, 38; careful week 1 beaten 42%, 43%, 33%; economy wins/losses in 60 days 42.3/13.0, 52.3/8.1, 50.7/8.5; Prototype G presets 648 crowns and 22 soldiers, 32 and 2, 150 and 18; expert 233 and 16, 42 and 5, 82 and 6 (3 campaigns a style). Steeper odds send players who fight in person into near-even fights they do not win, against B-01; the owner kept 3.
- **Checks:** `npm test` 1246/1246, lint clean; browser battle and sieges pass. Open for P12-26: the four parity rows, the careful week, Auto in even fights.

## P12-26 (6.26.0): strength sums against fought fights

- **The trace:** the sums add each fighter's strength, so one fighter worth three counts as three; in a melee numbers count too (Lanchester's square law). Outnumbered (6 against 11) and the lone hero (1 against 3) are where the numbers differ most.
- **Fighters counted** (`n1`: fighters 1, power 4, hero 1.0) put every small row in its band (the lone hero 65/54, close 100/82, outnumbered 5/11, close×8@100 45/33) and the careful week falls to 17% beaten, with contract bands sized by the counted strength. But a new lone hero is then quoted honestly and the Gate C bot hardly fights: 1 pass of 12, 1.2 wins (6.25.0: 12 and 8.6). The hero at 1.2: 0 and 0. The siege attack stays 0 of 20 (the fight's own). The full table: the P12-26 merge's change note (`git show 07ad565:docs/changes/p12-26.md`).
- **The owner's choice** (2026-12-12): keep 6.25.0's odds; ship the levers off, the AI's own plan odds (before, a quote lever moved the enemy and Auto too) and the bot reading the player's odds.
- **Checks:** `npm test` 1247/1247, lint clean (2 old warnings); browser battle, sieges, settlement and assault 60/60. Open: the opening under honest odds, the siege attack, Auto in even fights.

## P12-27 (6.27.0): the opening under honest odds

- **The change:** Simulate counts the fighters (fighters 1, power 4, hero 1.0); contract bands of two at least, sized at 0.7 of the templates' strength (the owner's c1, 2026-12-12). The world keeps its own judgements: the hero at 0.6 in chases, intimidation, armies and XP (`WORLD_HERO`); the world's own fights by 6.26.0's odds (`worldOdds`); walls uncounted (`odds.wallsNumbers` 0). The campaign bot reads the odds Simulate shows, with the bands that would ride in.
- **Measured:** parity lone hero 65/54, close 100/82, outnumbered 5/11, close×8@100 45/33, veterans×6@100 95/77; siege attack 0/18 (open), defence 60/60. Gate C 12 of 12, 10.9 wins; economy 51.3 wins, 10.0 losses; Prototype G presets 1295 crowns, 35 soldiers; expert 782, 29. The careful first week beaten in 60% of starts (target 23%, not met: the bot fights twice as often and loses about as quoted). The full tables: the P12-27 merge's change note (`git show 4d1ce87:docs/changes/p12-27.md`).
- **Checks:** `npm test` 1248/1248, lint clean (2 old warnings); browser battle, sieges, settlement, assault and extras 64/64; slow campaign-bots, phase7-exit, phase9-exit, second-world, test-world pass. phase8-exit fails, also on `main` before the task (not investigated). Open: the siege attack, the careful week, Auto in even fights.

## Phase 12 acceptance (7.0.0, P12-T)

Measured on 6.23.0 (`e6467dc`) plus this branch's bot styles, 2026-12-09. Every run here was under 20 minutes; the night run follows in its own section, and the owner's sessions are deferred (`docs/PENDING-CHECKS.md`, "For 7.0.0"). 7.0.0 was merged on the owner's word without them (2026-12-13).

### The decisions (plan §3)

| ID | Met by | Status |
|---|---|---|
| D-P12a no new systems | Every task improved what was there; no new screen family or system | Met |
| D-P12b narrative to Phase 13 | No authored narrative in Phase 12; Phase 13 planned (`docs/PHASE-13-PLAN.md`) | Met |
| D-P12c deployment and the cap | P12-02: deployment by the field's room, one active count for both sides; role limits a legacy switch | Met |
| D-P12d daylight | P12-03: `G.lightOf`, the old picture a legacy switch; time rules unchanged | Met |
| D-P12e miniatures to scale | P12-04: sizes in map units × zoom, labels and taps screen-sized; the old icons a legacy switch | Met |
| D-P12f sight | P12-10: base 16, night 0.8, forest 0.75, the parties' own 0.6, Pathfinding on the rank contract | Met; values provisional |
| D-P12g Relaxed speed | P12-05: Relaxed 0.25 the default, Normal 1 and Fast 4 kept, outcomes the same at every speed | Met; 0.25 and the name provisional (Q-1) |
| D-P12h times of day | P12-06: six periods, the exact hour on a tap or hover; the clock untouched | Met; labels provisional (Q-2, Q-3) |
| D-P12i movement | P12-11: the hierarchy, one size factor, the horse fading with size, Debug speeds | Met; values provisional (Q-4, Q-5) |
| D-P12j a safe opening | P12-12: chase only at 1.3 to 1, retreat by speed; the careful pilot forced into a lost fight in week 1 in 2% of starts (29% before) | Met; see the early game below |
| D-P12k progression's frame | P12-08: caps 99/20/20, starts at 1, five points at creation, a skill point a level and an attribute point every second | Met |
| D-P12l the curve | P12-08, P12-23: RuneScape's shape from 10, S 5 with the GDD's floor | Met; scale provisional (Q-6) |
| D-P12m effects across ranges | P12-09: every effect on the rank contract, Leadership 63 at 20 under the 200 ceiling, requirements re-set | Met; Q-8, Q-9 provisional |
| D-P12n appearance | P12-07: the look in the creator and the sheet, one look everywhere | Met; Q-12, Q-15 open |
| D-P12o battle pacing | P12-13, P12-14: one target a blow (two for great weapons), 30%/20% for later targets, a seeded accuracy, ×1.5 health and time between blows | Met; values provisional (Q-10, Q-13) |
| D-P12p archery aiming | P12-15: one spread for the picture and the shot, no second roll | Met; Q-14 open |
| D-P12q debug policy | P12-01: `CL.tuning`, session-only, never saved; three legacy switches off by default | Met (Q-11: no persistence) |
| D-P12r saves | `sanitize` defaults for new state (P12-17's offers, P12-23's `xpLog`, `cargoPaid`); every Prototype G campaign resumed from its halfway save | Met |
| D-P12s versions | 6.0.1, then 6.1.0 to 6.23.0 in merge order; P12-T 7.0.0 at merge | Met at merge |
| D-P12t XP by deeds | P12-23: every source through one award, with guards | Met; weights provisional (Q-17) |

No decision was changed. None is recorded as met by play: the owner has not played Phase 12 yet (M0 to M7 deferred, 2026-12-01).

### The open numbers

Every value below shipped, but none of them has been confirmed by play. They stay provisional until the owner's sessions:
- **Sight** (P12-10): base 16, night 0.8, forest 0.75, the parties' 0.6, the ceiling 2.5 × base.
- **Map speed** (P12-05, Q-1): Relaxed 0.25.
- **Times of day** (P12-06, Q-2, Q-3): the six names and where the exact hour shows.
- **Movement** (P12-11, Q-4, Q-5): you 3.2, bands 3.0, fast 3.5, patrols 2.9, lords 2.8, caravans 2.2; the size factor's floor 0.5 at half 100; the horse gone by 50.
- **The opening** (P12-12): the chase at 1.3 to 1, retreat 2.5 a unit of ratio.
- **The curve** (P12-08, P12-23, Q-6): S 5 and the GDD floor.
- **XP weights** (P12-23, Q-17): every source's.
- **Effects** (P12-09, Q-7, Q-8, Q-9): the rank contract's scales, Charisma's bargains, Leadership's slope.
- **Melee** (P12-13, P12-14, Q-10, Q-13): 30%/20% for later targets, T1 65%, T2 75%, T3 85%, the hero 73–90%; health and time between blows ×1.5; morale 8 a second; the hero's weight 0.6.
- **Archery** (P12-15, Q-14): the spread's base and scales.
- **World** (P12-16): `coolDays` 12.
- **Recruitment** (P12-17): town 30, fort 20, village 10, back in about 10 days.
- **Trade** (P12-18): selling at 0.8.
- **Contracts** (P12-19): time limits by the ride, hunts 8 a head.
- **Tournaments** (P12-22): the field to level 50, prizes to 99.
- **Prosperity** (P12-21): +1 a week on the normal tax.

Still open with the owner: Q-1 to Q-17 as listed in `docs/PHASE-12-ROADMAP.md` §12. Q-11 was settled as no persistence by P12-01's build (the default the Brief named).

### Integrated measurements against 6.0.0

| Measure | 6.0.0 (P12-00) | 7.0.0 candidate (6.23.0 + branch) |
|---|---|---|
| Travel, Stonebridge → Eastwatch (`travel-lab`) | 3.06 game hours; 3.10 s Normal, 0.80 s Fast | 3.7 game hours; 14.85 s Relaxed (the default), 3.75 s Normal, 0.95 s Fast |
| Eastwatch → Hrothgard | 12.24 hours | 14.85 hours (59.4 s Relaxed) |
| Hrothgard → Stonebridge | 13.59 hours | 16.48 hours (65.95 s Relaxed) |
| Stonebridge → Eastwatch with 100 soldiers | — | 4.9 hours (the size factor) |
| Journeys at each speed | — | the same game hours (within 0.2) at Relaxed, Normal and Fast |
| Sight, base (`sight-lab`) | 12 | 16.96 (Pathfinding 1) |
| Sight at night / into forest | 7.2 / 7.2 | 13.57 / 12.72 |
| Sight, the worst case (night into forest) | 4.3 | 10.18 |
| Sight, the best case | — | 40 (the 2.5 × base ceiling) |
| Parties first seen in 30 days (3 seeds) | 43 / 66 / 50, at 9.85–10.12 | 68 / 67 / 67, at 13.5–13.8 |
| Economy (`economy-report 60 12`): income a day | spoils 46.5, contracts 30.7 | spoils 43.5, contracts 42.8 |
| Spending a day | training 32.0, hiring 15.5, wages 10.8, food 7.5, gear 5.3, captors 3.5 | training 31.9, hiring 16.5, wages 12.3, food 9.4, gear 8.0, captors 4.1 |
| At day 60 (median) | — | 313 crowns, level 10, 20 soldiers (75% T3); 43.9 wins, 12.5 losses, 30.5 fallen a campaign |
| Parity, fought wins (`parity.js 40`, masher) | lone 97.5, small 100, close 100, veterans 100, outnumbered 65 | lone 48, small 100, close 90, veterans 83, outnumbered 3 |
| Parity, fought duration | 14.8–26.0 s | 19–37 s |
| Battle durations (P12-14, 10 seeds) | 10 v 10 17 s, 100 v 100 32 s | 10 v 10 31 s, 100 v 100 80 s (targets 30–60 s, 2–4 min) |
| Kingdom balance (P12-16, `long-run 4`) | a realm past half by day 661 (6.2.0) | every invariant; the most land 43% / 26% / 38% in 4 years; the 30-year run waits for the night run |
| XP by career | battles and contracts only | see Prototype G below; a committed career's estimate (P12-23): level 99 on day 1,134 |
| Save continuity | 9 of 9 resumed | 21 of 21 resumed (7 styles × 3 seeds) |

The parity's lone hero (−30 against the odds) and outnumbered (−49) are out of B-01's band of +5 to +15. P12-14 recorded the outnumbered fight as open. The lone hero fell in P12-13 and P12-14: their notes give 6.13.0 −21 and P12-14's branch +1 at 20 seeds, and today's 40 seeds give −30. One bot hero against three looters now wins half its fights, while the odds still promise 78%.

### Prototype G: seven styles (`prototype-g.js 180`, seeds 1–3, one seed a process)

| Style | Money | Soldiers | Level | Won/lost | Fiefs | XP by source |
|---|---|---|---|---|---|---|
| hands-off | median 675 | 25 | 17 | 550/68 | 0 | battle 71, contract 29 |
| presets | 1,995 / 0 / 16 | 83 / 0 / 0 | 16 / 7 / 7 | 191/246 | 0 | battle 56, contract 26, personal 19 |
| expert | 37 / 0 / 1,355 | 1 / 0 / 25 | 11 / 7 / 13 | 177/272 | 0 | battle 51, personal 28, contract 20, trade 1 |
| landed | 1,041 / 362 / 1,749 | 75 / 90 / 71 | 16 / 18 / 18 | 443/53 | 1 / 1 / 1 (days 135, 114, 107) | battle 50, contract 26, holdings 21, personal 3 |
| **merchant** (new; never fights) | 724 / 784 / 806 | 10 / 10 / 10 | 9 / 9 / 9 | 0/0 | 0 | trade 100 |
| **fighter** (new; never trades) | 37 / 0 / 1,266 | 1 / 0 / 26 | 11 / 7 / 13 | 180/272 | 0 | battle 52, personal 28, contract 20 |
| **noble** (new; delegates) | 732 / 657 / 604 | 29 / 21 / 20 | 20 / 21 / 20 | 560/74 | 1 / 1 / 1 (days 80, 80, 79) | battle 52, holdings 25, contract 20, trade 2, business 1 |

- **Held everywhere:** every campaign resumed after its halfway save. No invariant broke, and no campaign got stuck.
- **Forced screens:** 3 in each of the landed and noble styles, the grants.
- **Warnings:**
  - presets 24, expert 20, fighter 20, landed 16, noble 9, hands-off 8;
  - the merchant had none.
- **The merchant** (a peddler, from 60 crowns): 370 sales and 17,277 crowns over cost in three campaigns, about 32 a day. It was never caught, kept a guard of 10, and reached level 9 by day 180 on trade XP alone.
- **The fighter** matches the expert, whose merchant gave it 1% of its XP.
- **The noble** levels fastest: 20–21 by day 180. It swore on days 34–36 and held its fief from day 80, so holdings gave a quarter of its XP.
- **Every career levels by its own activity** (D-P12t). Fighting is the only source that dominates the early game, because it is the early game's work.
- **Against 6.0.0's Prototype G:**
  - hands-off: 386 crowns, 21 soldiers, level 15 → 675 / 25 / 17;
  - presets: 1,234 / 50 / 14 → a median of 16 / 0 / 7;
  - expert: 1,177 / 32 / 14 → 37 / 1 / 11.
- **The in-person bots stall:** seed 2 of presets, expert and fighter, and seed 3 of presets, loses again and again and ends broke with no soldiers. Its hero went down 262–296 times. This is the `campaign-bots` stall on Still open since P12-17, measured whole.
- **The bot's pilot is simple:** it walks at the nearest foe and swings. A real player does better. But the same slowing that took the parity's lone hero from 97.5% to 48% hurts every player who fights alone early.
- **The owner's call:** whether a new fighter's opening is too hard is for the owner's M7 play, against the parity above. Retuning is not P12-T's work.

### The early game (first week)

`early-game.js 7 5 --summary` gave 150 starts per pilot: six kingdoms, five origins, five seeds. The full 30-day matrix (`30 3`) runs past 20 minutes and goes to the night run.

| Pilot | Forced into a lost fight in week 1 | Starts with a defeat by day 3 / 7 | Defeats a start in week 1 | Retreats | 6.0.0 defeats by day 7 |
|---|---|---|---|---|---|
| casual (accepts every offer) | 0% (P12-12: 8%; before it 34%) | 100% / 100% | 5.87: 691 at lairs it rode to, 183 contracts, 7 met | 0 | 5.60 |
| careful | 0% (P12-12: 2%; before it 29%) | 11% / 23% | 0.35: 41 contracts, 11 lairs | 0.59 | 2.24 |

- **D-P12j holds:** no pilot was caught and beaten in its first week. Every defeat was a fight it chose.
- **The careful pilot's week-1 defeats** fell to a sixth of 6.0.0's.
- **The casual pilot** loses the lairs it rides to, the same as before. Its fights against the odds are its own choice.
- **By origin (careful):** a week-1 defeat in 50% of farmhand starts, 37% traveller, 17% scout, and 7% each noble and peddler.
- **By kingdom (careful):** 12% (Saltreach) to 36% (Hrothmark).

### Scenario matrix (SC-74 to SC-96)

| ID | Area | Evidence |
|---|---|---|
| SC-74 | Deployment and the global cap | `tests/battle-cap.test.js`, `battle-size`, `reinforce`; browser `battle-size.spec` |
| SC-75 | Daylight by default | `tests/art-map.test.js`, `art-town`; the legacy switch in `debug` |
| SC-76 | World-map miniatures to scale | `tests/art-map.test.js`, `mapview`; browser `world-map.spec`, `map-camera.spec` |
| SC-77 | Sight | `tests/sight.test.js`, `scout`; `sight-lab`; browser `sight.spec` |
| SC-78 | Map speed and the clock | `tests/map-speed.test.js`, `clock`; `travel-lab` at each speed |
| SC-79 | Movement | `tests/world.test.js`, `parties`, `armies`; `travel-lab` speeds and sizes |
| SC-80 | The opening | `tests/early-game.test.js`; `early-game.js 7 5` |
| SC-81 | Appearance | `tests/character.test.js`, `storybook`; browser `look.spec` |
| SC-82 | Progression to 99 | `tests/progression.test.js`, `character`, `requirements` |
| SC-83 | Effects across the ranges | `tests/rank-contract.test.js`, `requirements`, `training` |
| SC-84 | Melee targets and accuracy | `tests/melee.test.js`, `combat`, golden battles; `duel-lab` |
| SC-85 | Battle tempo and morale | `tests/battle-timing.test.js`, `morale`; `parity`, `tactics-lab` |
| SC-86 | Archery's aiming area | `tests/archery.test.js`; `archery-lab 2000`; browser `archery.spec` |
| SC-87 | World balance and the links | `tests/world-sim.test.js`, `realm-world`; `landed`, `long-run` (night run) |
| SC-88 | Recruitment and replenishment | `tests/party.test.js`, `lords`, `fiefs` |
| SC-89 | Trade and the mill | `tests/trade.test.js`, `merchant`, `business`; Prototype G's merchant |
| SC-90 | Contracts and world events | `tests/contracts.test.js`, `happenings`, `escort-delivery` |
| SC-91 | The company's people | `tests/soldiers.test.js`, `traits`, `company`; browser `company.spec`, `traits.spec` |
| SC-92 | Politics and fiefs | `tests/fiefs.test.js`, `nobles`, `allegiance`, `rights`; browser `fiefs.spec`, `nobles.spec` |
| SC-93 | Tournaments and the Journal | `tests/tourney.test.js`, `journal`, `chronicle`; browser `tourney.spec` |
| SC-94 | XP by deeds | `tests/progression.test.js`, `sieges`; `xp-estimate`; Prototype G's XP by source |
| SC-95 | Debug defaults | `tests/tuning.test.js`, `debug`: the defaults equal production, nothing saved |
| SC-96 | Saves and packs | `tests/save.test.js`, `portable`, `packs`; Prototype G's resumes; the sample pack's range `<8.0.0` |

### The night run (2026-12-09/10)

On `d9b25a4` (6.23.0 plus this branch, whose only game-side changes are the bots, Prototype G and a help line), asked by the owner. Everything side by side on the 12-core PC from 20:04 to 23:32: the three 30-year long runs; the slow suite four files at a time, then the full browser suite (4 workers, port 8131); the labs at 80 seeds, then `progression.js 360 3`; `prototype-g.js 60 6`, then `early-game.js 30 3`. Each failure was then run once alone, one after another.

| Run | Result |
|---|---|
| 30-year `long-run.js`, seeds 1–3 (150–157 min each) | **Seed 3: every invariant held, every day** (the most land 38%). **Seed 2:** only half the land, and only at the end (Hrothmark 52% on day 10,329). **Seed 1:** Aurelian past half from day 2,879, 69% at most (day 4,097), the old runaway: P12-16's levers did not stop it on this seed. Saves 165–182 KB |
| `duel-lab 80` | Every duel ends; the arming sword beats looters and footmen every time, a huscarl 46% when mashing, every time when timing or guarding |
| `tactics-lab 80` | Every battle ends (equal armies, 74–100% won) |
| `parity.js 80` | lone hero 53% against odds of 78 (−25); small +12; close +18; veterans +7; outnumbered 1% against 52 (−50). As at 40 seeds: the lone hero and the outnumbered side fight far under the odds |
| `progression.js 360 3` | Level 22–23 on day 360 for hands-off and the ruler, 28–29 for the landed bot. The in-person bots stall on seed 2 (presets and expert level 9) |
| `prototype-g.js 60 6` | Every campaign resumed after its reload; no invariant broke; nothing stuck; no screen forced. Medians: hands-off 340 crowns, 21 soldiers, level 10; noble 665, 21, level 11 (sworn on days 31–37 on five seeds); merchant 135 crowns, 10 soldiers, level 7, trade 100% of its XP (320 sales, 11,382 profit), never in a battle it chose; presets 45, 2 soldiers; expert and fighter 18, 2 soldiers (55 won, 130 lost); landed 97, 7 |
| `early-game.js 30 3` (90 starts a pilot) | **forced7 0% for both pilots.** Casual: every start lost a fight in week 1 (5.84 defeats, mostly lairs), 23.8 defeats in 30 days. Careful: 23% lost one in week 1 (0.34 defeats), 3.67 in 30 days |
| Slow suite (24 tests, 112 min under load) | 11 of 24 passed, `gate-d-campaigns` among them (42 campaigns, no soft-lock, every ending reached). Run alone: `happenings-bots` passes (its time guard tripped under load); the rest fail alone too (below) |
| Browser suite (both projects) | 382 passed, 6 failed, 12 skipped. Alone: `art`'s tourney kit and `tourney`'s archery contest pass; four fail alone (below) |

**Failing alone, not fixed (honest list):**
- `battle-parity` (28 min alone): lone hero 43% against 78, with and without Auto; **a siege assault 0% against the odds 35**; **close×8 at size 100, 5% against 77**. The lone hero is the known parity gap above; the siege and the big close battle are far worse than at the 6.2.0 night run (storming 40% against 37). This branch changes no battle code, so they came with Phase 12's battle work on `main` (not bisected). For the owner: the fighting side of Phase 12 needs a look before 7.0.0.
- **Traced (2026-12-10, asked by the owner).** `parity.js`'s close×8 at 100 and the siege, 10 seeds each, on each Phase 12 merge (each checkout's own script):

  | Version | close×8@100 (odds) | siege assault (odds) | siege defence (odds) |
  |---|---|---|---|
  | 6.0.0, 6.2.0 | 100 (78) | 40 (37) | 80 (62) |
  | 6.9.0, 6.11.0, 6.12.0 | 100 (80) | 40 (38) | 70 (63) |
  | **6.13.0 (P12-13)** | **20** (80) | **0** (38) | 80 (63) |
  | **6.14.0 (P12-14)** to 6.23.0 | 10 (77) | 0 (35) | **30** (62) |

  Then on this branch, with Debug's tunings undoing one part at a time (10 seeds; the lone hero and outnumbered at 20):

  | Undone | close×8@100 | lone hero | outnumbered | siege assault | siege defence |
  |---|---|---|---|---|---|
  | nothing | 10 | 35 | 5 | 0 | 30 |
  | misses (P12-13) | 0 | 40 | 0 | 0 | 40 |
  | the cleave (P12-13: three foes, 0.7) | 20 | **75** | 5 | 0 | 60 |
  | both | 60 | 95 | 25 | 0 | 90 |
  | both, and the tempo ×1.5 (P12-14) | **100** | – | 40 | 10 | 80 |
  | both, and the ram 25 s (P12-14) | 60 | – | 25 | 0 | 90 |

  **What it shows:**
  - The lone hero lost its cleave: the sword striking one foe, not three (D-P12o), takes it from 75% to 35%.
  - The big close battle and the outnumbered side need all three back: no misses, the old cleave, and P12-14's tempo. With misses alone or the cleave alone they stay far under the odds.
  - The fought siege defence fell with P12-14 (80 → 30). Its own Done paragraph recorded the ram's 50 s as the partial fix (25 s lost every time).
  - The siege assault fell with P12-13 (40 → 0). Undoing the cleave, the misses, the tempo and the ram together brings back only 10%. The rest is elsewhere in P12-13 and P12-14 (morale's faster fall, or the probe's cleave not matching the old one family by family), not traced further.
  - P12-13 and P12-14 measured and recorded all of this as open (their Done paragraphs: "the swords' cleave carried those fights"; the owner's decision of 2026-12-07 to re-anchor the odds in P12-14, which could not fit both small and big fights). Nothing came in by accident; the balance was left open.
  - **For the owner:** the levers are the sword's targets (D-P12o), the soldiers' chance to land, the tempo, the stated odds (`js/autoresolve.js`, Debug: Odds) and the assault's rules. Each one changes balance and needs the owner's word; none is changed here.
- `battle-extras`: archers on the knoll beat crossbows 7.5% against 12.5% without it (the knoll should help).
- `campaign-bots` stall test: seed 4 never won (the known stall, "Still open").
- `long-run.test.js` (10 years): 772 problems, a realm past half the land (inherited).
- `phase7-exit` seed 1 (10 hardship warnings) and seed 2 (0 soldiers); `phase8-exit` (the siege lost); `prototype-d` ("Aurelian is not at war with Valedorn"): "Still open", as before.
- `prototype-f`: stale text, not a fault: it expects Castra Nova "2 days" from the lord's lands, and on the slower Phase 12 map it is "3 days". Update the spec's text.
- Browser: `gear.spec` on both projects (the One-Handed line now has "+8.6% blows land", known since P12-20: update the text); `archery` "out of arrows" on the desktop (the message read "Missed", not "Out of arrows": this time it fails alone too); `surgeon` on the phone (the Rest button at 468,380 is pushed out of the 812×375 view).

### Re-measured on 6.27.0 (2026-12-13)

`main` at 6.27.0 (P12-24 to P12-27: battle balance, the odds measured, the strength sums, the opening under honest odds) brought in, then the parity, the early game, the economy and Prototype G run again. Every run was under 20 minutes. `npm test` 1248/1248, lint clean.

**Parity** (`parity.js 40`, masher): fought / auto / odds.

| Scenario | 6.23.0 | 6.27.0 |
|---|---|---|
| lone hero 1v3 | 48 / · / 78 (−30) | 65 / 60 / 54 (+11) |
| small 6v6 | 100 | 100 / 88 / 90 (+10) |
| close 7v8 | 90 | 100 / 78 / 82 (+18) |
| veterans 10v10 | 83 | 100 / 88 / 90 (+10) |
| outnumbered 6v11 | 3 / · / 52 (−49) | 5 / 15 / 11 (−6) |

The lone hero is now inside B-01's band of +5 to +15, and outnumbered is 6 under. Close is 3 over the band. Simulate now quotes them about as they go when fought.

**The early game** (`early-game.js 7 5 --summary`, 150 starts a pilot):

| Pilot | Forced into a lost fight in week 1 | A defeat by day 3 / 7 | Defeats in week 1 | Retreats |
|---|---|---|---|---|
| casual | 0% (6.23.0: 0%) | 71% / 90% (100% / 100%) | 2.13: 299 contracts, 20 lairs (5.87, mostly lairs) | 12.0 (0) |
| careful | 2%, all in Hrothmark (0%) | 23% / 50% (11% / 23%) | 0.78: 95 contracts, 19 lairs, 3 caught (0.35) | 1.77 (0.59) |

- **D-P12j holds at P12-12's level:** 2% of careful starts were forced into a lost fight.
- **The casual pilot** loses far less often, since it now sees the bands that would ride in.
- **The careful pilot** takes more contracts and loses one in half its starts. P12-27 recorded this (60% in its own measure) as open.

**The economy** (`economy-report 60 12`):
- Income a day: contracts 52.4, spoils 49.2 (6.23.0: 42.8, 43.5).
- At day 60 (median): 270 crowns, level 10, 21 soldiers (73% T3). A campaign averages 51.3 wins, 10.0 losses and 36.7 fallen (6.23.0: 313 crowns, 43.9 wins, 12.5 losses, 30.5 fallen).
- Wages short 1.2 times a campaign, no desertions.

**Prototype G** (`prototype-g.js` styles, 180 days, seeds 1–3, one campaign a process):

| Style | Money | Soldiers | Level | Won/lost | Fiefs (day) | XP by source |
|---|---|---|---|---|---|---|
| hands-off | 414 / 75 / 283 | 21 / 31 / 26 | 17 | 551/88 | 0 | battle 72, contract 28 |
| presets | 1,867 / 1,119 / 521 | 100 / 73 / 98 | 20 / 19 / 19 | 573/5 | 0 | battle 67, contract 31, personal 2 |
| expert | 2,959 / 1,513 / 3,147 | 82 / 71 / 87 | 20 / 19 / 20 | 576/7 | 0 | battle 63, contract 29, business 5, personal 2, trade 2 |
| landed | 1,985 / 668 / 1,408 | 95 / 80 / 72 | 21 / 22 / 20 | 551/2 | 1 / 1 / 1 (72, 66, 79) | battle 51, holdings 24, contract 23, personal 1 |
| merchant | 741 / 753 / 6 | 10 / 10 / 0 | 9 / 9 / 3 | 0/0 | 0 | trade 100 |
| fighter | 1,839 / 2,484 / 1,344 | 69 / 68 / 67 | 19 / 18 / 18 | 575/7 | 0 | battle 67, contract 31, personal 2 |
| noble | 703 / 687 / 843 | 27 / 20 / 25 | 19 / 21 / 21 | 559/67 | 1 / 1 / 1 (101, 72, 79) | battle 53, holdings 24, contract 21, trade 2 |

- **Held everywhere:** every campaign resumed after its halfway save. No invariant broke, and nothing got stuck. The only forced screens were the grants, 3 each in the landed and noble styles.
- **The in-person bots' stall is gone.** Presets, expert and fighter now win 573–576 fights and lose 5–7, and end with 67–100 soldiers at level 18–20. On 6.23.0 they lost more than they won, and one or two seeds in three ended broke. The hero went down 14–16 times in three campaigns, against 262–296. The reason is that the bot now reads Simulate's odds with the bands that would join, and those odds are honest.
- **Now on the easy side:** in-person play may have become easy by day 180. This is for the owner's M7 play to judge, not to retune here.
- **The merchant's third campaign ends broke.** With the world playing out differently (Coldkeep falls early), its purse drops below the reserve it keeps for a week's wages. After that it cannot afford a load and rides back and forth between Saltmere and Redfield until its food runs out and its guard deserts. On 6.26.0 the same seed ends with 764 crowns, so the cause is a weak spot in the bot, not the game. Two tries to mend the bot did no better (it kept 2 healthy campaigns of 3 at most, with lower purses), so the bot is kept as it was and this stays open.

### How to Play

Read whole against Phase 12's changes: map speed and the clock, sight, movement and the horse, melee targets and accuracy, archery's area, the company's limit, traits, the mill, trade's dear goods, the chronicle and the XP sources are all current. One line was missing and is added: the men each place has to offer and how they come back (P12-17).
