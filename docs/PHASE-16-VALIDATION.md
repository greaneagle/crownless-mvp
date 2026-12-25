# Crownless — Phase 16 validation, the same game at more frames

_Planned 2026-12-23. See [PHASE-16-PLAN.md](PHASE-16-PLAN.md), particularly §3. No new measurements or task tests have been run as part of this specification; all rows below are to be filled at merge. Historical numbers are in Phase 14 and 15 validation and MAP-LAB's record, not a 9.2.x baseline._

## P16-00 — Phone diagnostics and baseline (9.2.3, headless baseline and two phone reports)

**The owner's phone reports.** Paste each copied Debug → Performance report here as it arrives (build, date, device and settings are in its first lines), with the integrator's reading of where the time goes and the task order it sets.

| Date | Build | Suite | Device / settings | Top stages by time (battle, map, town) | Order set for P16-01 to P16-06 |
|---|---|---|---|---|---|
| 2026-12-24 21:13 | 9.2.3 | Full (6.9 min) | **A**: Android flagship (Asus Zenfone), Chrome 159, 8 cores, 8 GB, canvas 1306×734; Balanced, painted, weathered, 130, Large, Relaxed | Battle: live figures, heads, AI. Map: tile bakes, parties (mostly sight), sight. Town: heads, people | 00b, 03, 06, 02, 04, 01; 05 held |
| 2026-12-24 21:47 | 9.2.3 | Full (6.8 min) | **B**: entry level (a Motorola, the owner thinks a G37), Chrome 148, 8 cores, 4 GB, canvas 1440×810; Balanced, painted, weathered, 150, Large, Normal | The same, two to three times slower; its first half disturbed | the same |
| 2026-12-25 10:01 | 9.7.0 | Full (7.3 min) | **A**, as above, canvas 1392×783, 60 Hz | Battle: live figures, AI at 200. Map: tiles ahead, places. Town: people. 59 to 60 fps throughout | 07, 08, 09, T; 05 not needed |
| 2026-12-25 10:05 | 9.7.0 | Full (7.3 min) | **B**, as above, canvas 1277×718, 90 Hz | The same stages; about 89 fps, but 70 to 87 while the map moves and 50 on the Small field | the same |

Each cell: fps · frame p95 ms · simulation / draw ms a frame. Scenes in the order they ran. How to read them, and which are not reliable (B's first half, A's river, the stress scenes): [PHASE-16-PLAN.md](PHASE-16-PLAN.md) §1, "What the owner's phones showed".

| Scene | A | B |
|---|---|---|
| battle-open-40 | 59.6 · 16.8 · 1.08 / 5.15 | 49.3 · 33.5 · 2.71 / 9.83 |
| battle-small-40 | 55.9 · 33.5 · 1.07 / 10.47 | 22.1 · 67 · 5.27 / 30.23 |
| battle-mounted-40 | 59.4 · 16.8 · 1.07 / 5.12 | 51.8 · 33.4 · 1.95 / 8.27 |
| battle-open-200 | 59.3 · 16.8 · 3.85 / 4.69 | 39.4 · 55.6 · 9.21 / 7.97 |
| siege-60 | 59.2 · 16.8 · 1.07 / 9.05 | 9.4 · 289.1 · 10.61 / 36.93 |
| map-fit | 59.2 · 16.9 · 3.67 / 7.08 | 24.9 · 55.7 · 14.37 / 18.7 |
| map-2.4 | 33.9 · 100.6 · 0.01 / 14.6 | 24.1 · 199.3 · 0.27 / 29.88 |
| map-7 | 40.5 · 67.1 · 0.01 / 11.02 | 16.9 · 299.3 · 0.15 / 41.3 |
| map-cold | 59.5 · 16.8 · 5.44 / 5.46 | 40.4 · 33.6 · 0.07 / 17.93 |
| town-walk | 59.4 · 16.8 · 0.1 / 7.44 | 29.5 · 83.3 · 1.37 / 22.9 |
| battle-forest-40 | 59.4 · 16.8 · 0.88 / 5.26 | 39.2 · 50.2 · 3.53 / 11.78 |
| battle-river-40 | 24.4 · 16.8 · 1.16 / 5.5 | 50.3 · 33.4 · 2.14 / 10.34 |
| battle-village-40 | 59.5 · 16.8 · 0.81 / 5.1 | 54.2 · 33.4 · 1.9 / 10.38 |
| battle-archers-100 | 59.6 · 16.8 · 2.48 / 4.18 | 59 · 22.2 · 3.17 / 4.35 |
| battle-fixed-40 | 59.5 · 16.8 · 0.92 / 5.21 | 66.3 · 16.8 · 1.12 / 6.28 |
| battle-zoom-0.75 | 59.5 · 16.8 · 0.98 / 5.21 | 78.7 · 22.3 · 1.16 / 6.79 |
| battle-zoom-1.5 | 59.5 · 16.8 · 1.23 / 3.01 | 88.7 · 11.2 · 1.18 / 4.64 |
| map-4.2 | 59.6 · 16.8 · 0.02 / 6.48 | 71.4 · 22.3 · 2.32 / 7.98 |
| map-4.2-pan | 39.8 · 83.8 · 0.01 / 11.59 | 41.5 · 111.1 · 0.02 / 15.63 |
| map-parties-80 | 17.8 · 150.9 · 29.2 / 22.53 | 5.3 · 384.2 · 90.74 / 91.52 |
| map-parties-200 | 12.3 · 201 · 46.5 / 31.15 | 3.5 · 468.3 · 146.59 / 129.13 |
| map-armies | 15.9 · 167.6 · 34.35 / 24.24 | 6.7 · 284.3 · 64.55 / 76.11 |
| trip-battle-cold | 58.8 · 16.8 · 1.19 / 5.49 | 88.2 · 11.2 · 1.23 / 5.96 |
| trip-map | 35.2 · 100.6 · 0.01 / 14.76 | 43.9 · 122.2 · 0.02 / 14.94 |
| trip-town | 59.4 · 16.8 · 0.07 / 7.3 | 75.9 · 22.3 · 0.09 / 8.49 |
| trip-battle-warm | 59.5 · 16.9 · 1.14 / 5.57 | 89.3 · 11.2 · 1.1 / 5.19 |

**Headless, the same suite** (`scripts/phone-suite.js`), recorded at merge from the change note:
- **Headless baseline (Quick suite).**
  - Command: `node scripts/phone-suite.js --suite quick --profiles desktop,phone4x`.
  - Run 2026-12-23 at the branch's head (9.2.2 code plus P16-00), Windows 10, 12 cores, headless Chromium 156. Settings: Balanced, painted, weathered, battle size 150, Large, map speed Fast. Each scene was warmed 3 s, then measured 10 s, one sample each.
  - The raw reports are in `docs/graphics-demo/p16/baseline/` (git-ignored).
  - Phone4x is the phone profile (812×375, DPR 3, canvas 1325×745) with the CPU slowed 4×:

  | Scene (phone4x) | FPS | Frame p50/p95/p99 ms | Sim / draw ms | Top stages (ms a frame) |
  |---|---:|---|---|---|
  | Battle 40, open (Large) | 30.8 | 33/50/50 | 2.0 / 7.3 | live figures 2.8, heads 1.5, ground 1.1 |
  | Battle 40, Small | 11.5 | 100/117/133 | 3.5 / 26.5 | live figures 10.2, heads 8.9, baked 2.5 (17 live heads a frame) |
  | Battle 40, mounted hero | 29.3 | 33/50/50 | 2.2 / 7.4 | live figures 2.8, heads 1.6, ground 1.0 |
  | Battle 200, open | 23.1 | 50/50/50 | 6.9 / 6.6 | AI 3.7, separation 2.2, baked 1.7 |
  | Siege 60 | 25.4 | 33/50/50 | 2.9 / 10.0 | heads 3.5, live figures 3.5, AI 1.4 |
  | Map at fit | 26.9 | 33/50/50 | 0.0 / 17.0 | map parties 8.5, places 3.6, fog 3.0 |
  | Map 2.4×, panning | 2.0 | 600/1317/1317 | 0.0 / 477 | tile bakes 297 (5 a frame), land 158 |
  | Map 7×, panning | 1.3 | 950/1100/1100 | 0.0 / 757 | land 504, tile bakes 236 |
  | First map open (cold) | 19.7 after | 50/50/67 | — | first frame 7,056 ms draw: build 4,643, land 1,669, tile bakes 728 |
  | Town walk | 17.2 | 50/67/67 | 0.2 / 11.3 | heads 4.2, people 4.0, streets 2.2 |

  - Desktop (1280×720) holds 60 fps on every battle and on map fit, cold and town. The panning map drops to 50.7 fps (p99 83 ms) at 2.4× and 46.4 (p99 117 ms) at 7×. The cold open's first frame takes 1,612 ms.
- **What the baseline points at (provisional; the owner's phone report decides, D-P16g):**
  - The panning map is by far the worst. Tiles are painted mid-frame, and at 7× the 26e6-pixel cap holds only 14 tiles, so a circle re-paints them. The first open takes about 7 s on phone4x. Both are P16-06, with the cap under P16-01.
  - Live heads dominate the Small field, sieges and towns (P16-02).
  - AI and separation lead at 200 (P16-04).
  - The parties layer leads the map at fit (part sight, P16-03).
  - The scene pans about a screen a second at 7×, faster than most play: a stress, not typical.
- Equivalence references:
  - `node scripts/p16-trace.js` checks four battles against `tests/fixtures/p16/trace.json`, recorded on this branch from 9.2.2 gameplay. The battles, each 1/60 s a step:

    | Battle | Frames | Seed |
    |---|---|---|
    | mixed 40 | 1,800 | 1640 |
    | mixed 200 | 2,400 | 16200 |
    | archers 100 | 1,800 | 16100 |
    | siege 60 (charging) | 1,800 | 1660 |

  - `tests/p16-trace.test.js` checks them, and that the battle with the profiler on is the same.
  - `node scripts/p16-capture.js <label>` takes 11 scenes × desktop and phone into `docs/graphics-demo/p16/<label>/` (git-ignored):

    | Group | Scenes |
    |---|---|
    | Heads at 1.5× | `heads-40`, `mounted` |
    | Fields | `field-open`, `field-forest`, `field-small`, `battle-200`, `siege` |
    | Map | `map-fit`, `map-2.4`, `map-7` |
    | Town | `town` |

  - `--compare <a> <b>` lists the pixel differences and writes diff images. Two runs of this branch: 22 of 22 identical.
- Checks: listed under Validation.

**Cache pools, phone4x Quick run** (estimated raw pixel MB at the end of each scene; the pools accumulate across the run; JS heap 61 MB throughout):

| Scene | Entries | shared MB | battle MB | field-pieces MB | Map tiles (MB) | Hits/misses/evictions in the scene |
|---|---:|---:|---:|---:|---|---|
| Battle 40, open | 117 | 1.6 | 1.9 | 0.3 | 23 (24.5) | battle 4,336/4/0 |
| Battle 40, Small | 246 | 1.6 | 4.8 | 0.9 | 23 (24.5) | battle 2,002/95/0 |
| Battle 200 | 372 | 1.6 | 7.7 | 1.4 | 23 (24.5) | battle 21,812/1/0 |
| Siege 60 | 396 | 1.6 | 8.2 | 1.4 | 23 (24.5) | battle 5,120/0/0 |
| Map 2.4×, panning | 480 | 10.6 | 8.2 | 1.4 | 87 (98.2) | shared 76/12/0 |
| Map 7×, panning | 485 | 14.1 | 8.2 | 1.4 | 14 (98.8) | shared 17/1/0 |
| Town walk | 494 | 20.4 | 8.2 | 1.4 | 20 (21.3) | shared 1,566/0/0 |

No pool evicted anything in the run. Map tiles have their own 26e6-pixel cap, outside the shared pools.

**Checks at merge**
- `npm test`: 1,410 of 1,410 passed (1,398 before, plus 12 new). `npm run lint`: main's 2 old warnings, 16 infos, no new ones. The type check is clean.
- The Debug-related browser specs passed, 66 of 66 on desktop and phone: perf-suite, battle-size, layout, appearance-inspector, p14-acceptance, dock and startup.
- The full browser suite (owner's yes, 2026-12-24): 500 passed, 13 skipped, 3 failed in 21.4 min. Each failure was run once alone:
  - `archery.spec.js:63` (desktop) passed alone: flaky under load.
  - `gear.spec.js:106` (desktop and phone) fails alone on `main` too. The stat help now adds "+8.6% blows land", which the test's expected text lacks. It was already there before P16-00; noted, not fixed.
- `tests/perf-suite.test.js` (6 tests):
  - Off, the profiler reads no clock and keeps nothing.
  - The marks balance.
  - A whole Full suite in Node puts back exactly the campaign, the game fields, the battle size, Math.random, the settings and the map camera.
  - The report has every field and its text one line a scene.
  - Five reports are kept, none in the save.
  - Stop works. Tests start only from the map or a town.
- `tests/p16-trace.test.js` (6 tests).
- `tests/browser/perf-suite.spec.js`, desktop and phone, 4 of 4 passed:
  - A scene runs from the button, everything comes back, and the panel reopens on the report.
  - Copy and Download give the report.
  - The map drawing test, map stress and the battle benchmark still work.

## P16-00b — Trustworthy phone runs (9.2.5, 2026-12-25)

- `npm test`: 1,416 of 1,416 (1,410 before, plus 6 new). `npm run lint`: the 2 old warnings only; types clean.
- Browser, desktop and phone: perf-suite, controls, load-save, save-export, battle-size, startup, dock, layout, map-camera, world-map, portrait and battle. 173 passed, 5 skipped, 4 failed while the Node suite of another checkout ran on the same machine. Re-run without the other browser specs: all four passed (the new test's scene was also lengthened from 4 to 8 seconds). In that re-run `battle-size.spec.js:37` (desktop) failed once, then passed 3 of 3 alone.
- `scripts/phone-suite.js --suite quick` (shortened, desktop): 12 rows, steady line shown.
- Full browser suite on the branch: 500 passed, 13 skipped, 5 failed (23.4 min, with other work on the machine). Alone, `archery.spec.js:63`, `tourney.spec.js:113` and `portrait.spec.js:58` passed. `gear.spec.js:106` (both sizes) fails on `main` 9.2.4 too (the stat help's "+8.6% blows land", known since P16-00); noted, not fixed.

## Per-task measurements

For P16-01 to P16-06, the integrator copies the task's change note into its section. Keep the parent and candidate run in each row; include repeat count/spread, not just fastest sample. Record cold and warm separately. For any proposed path that loses fidelity, is slower or inconclusive, record which fallback/default was kept and why. Preserve the baseline; never overwrite it with candidate results.

### P16-01 — Byte-aware graphics caches (9.7.0, 2026-12-25)

- Budgets, in MB: total 192; shared (map pictures, towns) 128; battle 64; field ground 64 (only with Debug's baked ground); Original map layers 64; field pieces 24; heads 24.
- `scripts/p16-memory.js`, 20 scenes in a row (battles of several sizes, fields and zooms, maps, towns, and back), headless. "Before" is the same route with no limits:

| Screen | Largest scene uses | Kept at most, no limits | Kept at most now | Let go |
|---|---|---|---|---|
| Phone, Balanced | 7.9 | 38.9 | the same: under every budget | 0 |
| Phone, Sharp | 18.0 | 84.5 | 86.1 | 0 |
| 1920×1080 at 2×, Sharp | 65.5 | 290.1 | 192.0 | 507 |
| 1920×1080 at 2×, Sharp, Original art | 77.9 | not run | 191.9 | 487 |

- The phone Sharp run was made with a 128 MB total; it reached 86, so 192 changes nothing for it. The Balanced run was not repeated with limits.
- Two tries at the total. At 128 MB the large screen repainted about 14 pictures at every change between town and map; at 192 MB (shared 128) it repaints 0 to 5.
- The trade-off on that large screen: a place not seen for a long while is painted again once on return (the Small battle after 11 other scenes: 123 pictures against 58 with no limits). Within one scene nothing is painted twice, as the largest scene is well under the total.
- Outside this count, each with its own cap: Weathered map tiles 26e6 pixels (99 MB) and its base picture and overview (about 18 MB), finished portraits 24 MB, portrait records 10 MB, portrait image texts 24 MB; also one screen-sized fog canvas and a miniature per battlefield, kept only as long as its field. All are estimates from sizes, not the device's own count.
- Pictures: `scripts/p16-capture.js`, 18 frozen scenes on desktop and phone, and 5 with Original art on both: 46 of 46 identical to 9.6.0.
- Speed, `scripts/phone-suite.js --profiles phone4x`, 5 seconds a scene, two runs each, alternating (headless, comparative only): no difference beyond the spread.

| Scene | p95 ms before | p95 ms after | draw ms before | draw ms after |
|---|---|---|---|---|
| Battle 40, open field | 50, 50 | 50, 50 | 7.9, 8.4 | 8.4, 8.0 |
| Battle 40, Small field | 83.4, 83.4 | 83.3, 83.4 | 14.8, 14.6 | 15.5, 14.8 |
| Map 4.2×, panning | 650, 633 | 633, 600 | 287, 338 | 310, 313 |
| Town walk | 50.1, 50.1 | 50.1, 50.1 | 7.5, 7.4 | 7.7, 7.8 |

- The 400-picture limit is not reached headless (126 at most in the full suite), so its gain is not measured here. The evidence is the owner's phone A report: 136 pictures repainted, all from that pool. A test holds 900 of them.
- `tests/art-cache.test.js`: 11 tests. `npm test`'s files, run in two groups on the final code: 1,456 of 1,456; `npm run lint`: the 2 old warnings only, types clean.
- The full browser suite, desktop and phone, in two halves at once: 505 passed, 13 skipped, 8 failed. Run one at a time, six of the eight pass (`archery.spec.js:34` and `:63`, `mounted.spec.js:54`, `look.spec.js:146`, `portrait.spec.js:58`, `scout.spec.js:5`). The other two are `gear.spec.js:106` on both sizes: its expected text lacks "blows land", as already noted on `main`. Not fixed here.
- Not run: `tests/slow/battle-parity.test.js` (needs the owner's yes; no battle rule changed). No real phone, no device memory measured.

### P16-02 — Live figures: less repeated work, then the head cache (9.5.0, 2026-12-25)

- Step 1: 8,320 figures (40 troops, two looks each, four views, 13 poses, both arts) made exactly the same 4,038,504 drawing calls and values.
- Step 2 is not pixel-identical: the image is scaled to the screen. At three scales the change is smaller than what a quarter of a pixel of movement makes, and the picture is as sharp (`tests/browser/head-cache.spec.js`). Frozen captures of five battles and Stonebridge, desktop and phone: only heads differ, and the two crops looked at (the 40-fighter battle and the town, desktop, enlarged three times) look the same.
- No head, hair, beard or headwear reaches the edge of its box (browser spec). Every look, face and state in the test that shares a key is painted the same (`tests/art-head-cache.test.js`).
- `scripts/phone-suite.js --profiles phone4x`, 7 seconds a scene, against P16-06, alternating (headless, comparative only):

| Scene | Runs each | fps before | fps after |
|---|---|---|---|
| Battle 40, open field | 3 | 29.4–29.8 | 32.5–33.5 |
| Battle 40, Small field | 3 | 14.0–14.2 | 16.3–16.6 |
| Battle 40, mounted | 3 | 30.4–31.3 | 34.5–34.6 |
| Town walk | 2 | 14.7 and 16.4 | 17.6 and 19.9 |

- In the first two sets the mounted battle, run third, was slower with the change (27.9 and 29.4 before, 24.2 and 24.6 after). It did not happen again in nine later pairs (three alone, three after the Small battle, three in the same order), where it was faster each time. Taken as noise; the phone report should confirm it.
- With P16-03 and P16-06 underneath: `npm test` 1,431 of 1,431; lint clean; the full browser suite 511 passed, 13 skipped, 2 failed (18.5 min). Both failures are `gear.spec.js:106` (desktop and phone), which also fails on plain `main`: its expected text lacks "+8.6% blows land". Noted, not fixed.

### P16-03 — Sight once a pass, and the party simulation (9.3.0, 2026-12-25)

- Thirty days at 10, 80 and 200 parties: identical to the recording made before the change.
- Frozen captures of the map at fit, 2.4× and 7×, desktop and phone: identical.
- `scripts/phone-suite.js --profiles phone4x` against `main` 9.2.5, two runs each, one after the other (headless, comparative only):

| Scene | Measure | Before | After |
|---|---|---|---|
| Map at fit | fps | 21.9, 21.6 | 26.6, 27.4 |
| Map at fit | parties, ms a frame | 10.5, 10.5 | 1.0, about 1 |
| 200 parties at Fast | simulation, ms a frame | 70.5, 73.6 | 10.6, 14.9 |
| 200 parties at Fast | fps | 4.9, 4.4 | 13, 10.6 |
| 80 parties at Fast | fps | 0.6, 0.7 | 0.7, 0.7 (tile painting fills it: P16-06) |

- `npm test`: 1,422 tests; three failed at first, because the new recording held the build number of the save. The number is left out now, the recording was made again from `main`'s old code, and the three pass.
- `npm run lint`: the 2 old warnings only; types clean.
- Browser, desktop and phone: sight, scout, world-map, map-camera, lords, detachments, realm and perf-suite: 70 passed, 2 skipped.

### P16-04 — Separation, then exact spatial queries for combat AI (9.6.0, 2026-12-25)

- Ten recorded battles, frame by frame: identical. The six new ones were recorded from 9.5.0's code before anything changed.
- Sixty more random battles (20 to 200 fighters, foot, archers, horse, sieges, wagons, five formations, four land fields, even and uneven frames, with and without a fighting hero), 9.5.0 against this branch: 41,954 frames, 2,909 fallen, all identical, the dice included.
- `tests/combat-spatial.test.js`: the plain versions written out and run beside the new ones, on random crowds, exact edges and shared spots, and in the middle of live battles.
- `scripts/phone-suite.js --profiles phone4x`, 7 seconds a scene, against 9.5.0, two runs each, alternating (headless, comparative only):

| Scene | Simulation, ms a frame, before | After | fps before | fps after |
|---|---|---|---|---|
| Battle 40, open field | 2.24, 2.21 | 1.31, 1.47 | 33, 32.4 | 34.4, 32.7 |
| Battle 100, archers | 3.8, 4.32 | 1.93, 2 | 37.1, 32 | 40, 38.3 |
| Battle 200, open field | 6.73, 8.02 | 3.65, 4.45 | 24.5, 20.4 | 27, 24.1 |
| Siege 60 | 2.56, 3.2 | 1.46, 1.76 | 34.2, 28.7 | 35.2, 32 |

- `npm test`'s files, run in two groups: 1,445 of 1,445; `npm run lint`: the 2 old warnings only, types clean.
- Browser, desktop and phone: battle, battle-size, battle-share, battle-zoom, mounted, archery, assault, divisions and tourney: 63 passed, 2 skipped, 3 failed. The three (`archery.spec.js:63`, `battle-size.spec.js:37` and `:62`, desktop) wait on the clock and failed with many tests running at once; one at a time they pass, here and on `main`.
- `tests/slow/battle-extras.test.js` fails ("the shield wall stands up to crossbows (0% vs 0%)"). It fails with the same message on `main` 9.5.0. Noted, not fixed.
- Not run: `tests/slow/battle-parity.test.js` (26 to 45 minutes, needs the owner's yes). It compares win rates; the exact battles above are the stronger check.

### P16-06 — The world map: first open and tiles (9.4.0, 2026-12-25)

- The base picture, 32 ground textures and all ten kinds of record equal those recorded before the change.
- Frozen captures against the old code, ten views, desktop and phone: identical at fit, 1.6×, 2.4× and 4.2×. At 7× between 0.1% and 1.5% of the pixels differ, about four in five of them by 1 of 255 and the most by 15. They lie along curve edges: the browser rounds its edge smoothing differently when the same marks are painted on a smaller tile. The switch "Smaller map tiles" turns that off.
- `scripts/phone-suite.js --profiles phone4x`, 8 seconds a scene, against P16-03, two runs each, one after the other (headless, comparative only):

| Scene | Measure | Before | After |
|---|---|---|---|
| First open, nothing prepared | ms | 7,223 and 7,099 | 3,562 and 3,588 |
| First open, nothing prepared | the build, ms | 4,870 and 4,634 | 1,301 and 1,324 |
| 2.4×, panning | fps | 2.7 and 3.5 | 6.3 and 6.4 |
| 7×, panning | fps | 1.1 and 1.1 | 2.8 and 2.5 |
| 80 parties at Fast | fps | 1.9 and 1.9 | 4.8 and 5.0 |

- The first open in real play is prepared beforehand: `tests/browser/map-draw.spec.js` waits in the settlement, opens the map, and no build or tile is painted.
- Memory: the same cap on tiles. The land is now in memory from the title screen on, not from the first map open.
- `npm test` 1,426 of 1,426; lint clean. Browser specs map-draw, perf-suite, world-map, map-camera, sight, layout, text-size, art and startup: 132 passed, 7 skipped, 1 failed (`text-size.spec.js:183`, a timeout opening the page while other work ran); alone it passes on both sizes.

### P16-05 — Static battlefield rendering (not needed)

- Never started. Ground takes 0.2 to 0.9 ms a frame on both phones at 9.7.0 (P16-T).

### P16-07 — Smooth map zoom (9.8.0, 2026-12-25)

- Headless, `scripts/phone-suite.js`, 16 seconds a scene, one run each of old and new (comparative only; the browser draws in software):

| Profile, scene | fps old → new | p95 ms | p99 ms | slowest ms | frames over 100 ms |
|---|---|---|---|---|---|
| 4× slowed, zooming, first time | 6.9 → 16.4 | 883 → 83 | 1650 → 100 | 1650 → 117 | 14 → 4 |
| 4× slowed, zooming again | 9.1 → 19.8 | 700 → 67 | 1617 → 83 | 2317 → 117 | 12 → 1 |
| Not slowed, zooming, first time | 42.4 → 49.4 | 33 → 33 | 283 → 50 | 367 → 83 | 19 → 0 |
| Not slowed, zooming again | 44.6 → 50.0 | 33 → 33 | 217 → 50 | 367 → 67 | 16 → 0 |

- Panning at 2.4× and 7× is unchanged within the spread (4× slowed: 6.7 → 7.9 and 3.5 → 3.7 fps; not slowed: the same).
- Pictures kept in those scenes on the unslowed profile: 128 MB with 57 to 265 let go before, 14 to 16 MB with none let go now.
- Single painting steps: none over 10 ms. The headless aim of 50 ms a frame while zooming is met at p99, not by the slowest frame (67 and 83 ms, unslowed).
- The resting picture: `scripts/p16-capture.js --zoomed` reaches each of 9 map views by zooming, rests, and takes the live frame. Weathered and Original, desktop and phone: 36 of 36 identical to 9.7.1.
- Frames in the middle of a zoom, looked at by the agent on the 4× slowed phone profile: no holes, towns and labels in place. Farms come in from the middle after a zoom far in, there about a second after it rests; until then a tile's edge can be seen.
- `tests/map-zoom.test.js`: 10 tests. All Node tests in two groups: 1,466 of 1,466. `npm run lint`: the 2 old warnings only.
- Browser specs, desktop and phone: `map-camera`, `map-draw`, `world-map`, `startup`, `perf-suite`, `art`: 100 passed, 2 skipped.
- `map-draw.spec.js` "ready before the map opens" was changed. It took 1.5 s without a new tile as the end of painting, and failed about 1 time in 30 under heavy load on this branch (none in 80 on `main`). The time until the opening view is ready was measured the same on both (73 to 77 frames). It now waits for the overview, which comes only after that view, and still allows no late tile: 60 of 60 under the same kind of load.
- Not run: the full browser suite (no shared UI changed), `tests/slow/battle-parity.test.js` (no battle rule changed), a real phone or a real 90 Hz screen.

### P16-08 — One clean main menu (9.9.0, 2026-12-25)

- `tests/browser/main-menu.spec.js`: 7 tests on desktop and phone: scripts held back, each button with and without a save, New game's question, keyboard order, Main menu and Continue, a save that can't be stored, a damaged save at the largest text, and the picture.
- All Node tests in two groups: 1,466 of 1,466. `npm run lint`: the 2 old warnings only.
- Full browser suite in two halves at once: 512 passed, 13 skipped, 15 failed. `gear.spec.js:106` failed at both sizes, a known old failure. The other 13 passed alone with one worker, on this branch and on `main`.
- One of those was more than load: "a town in the painted figures asks for no image" (`art.spec.js`) failed 20 of 32 times under load here and 0 of 32 on `main`. The game asks for the same faces at the same moment on both, as the settlement screen opens; the test forgot earlier requests before that screen had ended its own, and the slower old menu hid it. The test now waits for them to end, and still allows none from the town: 60 of 60 under load.
- A menu frame, headless phone profile slowed 4×: 13.9 → 0.2 ms median, 153 → 0.6 ms p95. The picture takes 95 ms once and 3.8 MB.
- Looked at by the agent at 1280×720 and 812×375 (normal and largest text), with and without a save: nothing cut off or overlapping.
- Not run: `tests/slow/battle-parity.test.js` (no battle rule changed), a real phone.

### P16-09 — A loading screen (9.10.0, 2026-12-25)

- `tests/loading.test.js`: 8 tests (the order, the time limit, records that fail or never come, no face twice, the memory budget with 305 faces, resting and going on). `tests/browser/loading.spec.js`: 5 tests on desktop and phone (New game, Continue, Load, files failing, files held back).
- All Node tests in two groups: 1,474 of 1,474. `npm run lint`: the 2 old warnings only.
- Full browser suite in two halves at once: 523 passed, 13 skipped, 14 failed. `gear.spec.js:106` failed at both sizes, a known old failure. One was this task's own test, too strict about the loader's retry; corrected. The other 11 passed alone with one worker, here and on `main`, in the same times.
- Two of those failed at both sizes, so they were repeated under load on both. `portraits.spec.js:33` runs into its 45 s limit on `main` as well (8 of 8 here, 7 of 8 there). `perf-suite.spec.js:64` with a 90 s limit, 16 runs each in turn: all passed, 33 to 42 s here and 36 to 49 s on `main`.
- The same pictures as 9.9.0: 8 lords, 8 soldiers and the town's people at their menu sizes, and the map at three zooms: 25 of 25 identical.
- Headless, 812×375 at 2×, one run each (comparative only; the browser paints in software, about 0.25 s a face):

| | 9.9.0 | with the loading screen |
|---|---|---|
| New game, from the tap to play | 0.7 s | 4.3 s |
| Continue with 40 soldiers | 0.8 s | 6.2 s (the limit) |
| The same, 4× slowed: New game, Continue | not run | 6.6 s, 6.6 s (the limit) |
| Opening the map for the first time | 25 and 86 ms | 16 ms (4× slowed: 75 to 78 ms) |
| Town faces painted in its first frame | 0 of 4 | 4 of 4 |
| Party, Company, Hero, Journal | the simple face or a painted one | painted |
| The soldiers in view | 0 of 3 | 3 of 3 |
| Finished faces kept | 0.7 MB | 1.5 MB |
| Face records read | 8 to 9 MB | 14 MB |

- At 4× slowed the map takes nearly all of the 6 seconds, so few faces are ready and frames show first.
- Not run: a real phone (the aims of 3 and 5 seconds are open until then), `tests/slow/battle-parity.test.js` (no battle rule changed).

## P16-T — Integrated acceptance (9.10.1, 2026-12-25)

Reference: 9.2.5 (`198741f`), the last build before any optimization, with the same Debug → Performance suite. Candidate: 9.10.0 (`6f5b32c`). Same computer, headless Chromium (it draws in software: comparative numbers, never the phones'). Old and new in turn, only while no other tests ran; a run that anything disturbed was thrown away and repeated.

**The same game**
- `node scripts/p16-exact.js <9.2.5 checkout>` (new): 96 random battles (20 to 200 fighters, sieges, wagons, horse, formations, lands, uneven frames, a fighting hero), 67,140 frames, 4,991 fallen: all identical, frame by frame, the dice included. 12 random weeks on the map with 10 to 140 parties, armies in half of them: all identical.
- `scripts/parity.js 40` on both builds: byte for byte the same.
- `scripts/render-only.js`'s parts (10 seeds of each fight, sieges, eight 15-day campaigns, four styles of play to day 8): 9.2.5 = 9.10.0, and Painted = Original.
- The golden battles and the older recorded traces pass; no fixture was changed.

**The same pictures** (`scripts/p16-capture.js`, 18 frozen scenes, desktop and phone)

| Compared with 9.2.5 | Identical | The rest |
|---|---|---|
| Original art | 36 of 36 | |
| Painted, with kept heads and smaller map tiles switched off (`--off`, new) | 35 of 36 | one pixel of the whole map by 1 of 255 (the soft zoom, P16-07) |
| Painted, as shipped | 11 of 36 | heads (P16-02: up to 0.9% of the pixels) and the map at 7× (P16-06: at most 15 of 255 along curve edges), both as accepted then; no difference seen side by side at 3× |

- Reached by zooming and left to rest, nine map views on both screens: land, towns and labels are the same as when opened there. Some standing parties face the other way, because a party faces where it last moved on the screen, and the two ways of taking the picture draw a different number of frames. The old build has no such mode to compare with.

**Speed, phone profile with the processor slowed 4×** (two or three clean pairs each; the ranges are the runs)

| Scene | fps 9.2.5 | fps 9.10.0 | p95 ms | p99 ms |
|---|---|---|---|---|
| Battle 40, open field | 27.7–28 | 32.7–33.1 | 50 → 50 | 67 → 67 |
| Battle 40, Small field | 15.4–15.5 | 17.9–18 | 100 → 83 | 100 → 100 |
| Battle 40, mounted | 28.9–29.6 | 34.2–34.8 | 50 → 33 | 50 → 50 |
| Battle 200, open field | 23.5–24 | 26.6–26.9 | 50 → 50 | 50–67 → 50 |
| Siege 60 | 25.3–25.6 | 34.4–34.6 | 50 → 33 | 50–67 → 50 |
| Battle 40, forest | 23.3–23.5 | 25.9–26.5 | 67 → 50 | 83–100 → 67 |
| Battle 40, river | 30.3–31.1 | 35–35.1 | 33 → 33 | 50 → 50 |
| Battle 40, village | 29.2–29.4 | 33.7–33.8 | 50 → 33 | 50 → 50 |
| Battle 100, archers | 34.5–34.8 | 37.4–38.4 | 33 → 33 | 33 → 33 |
| Town walk | 17–17.1 | 20.4–20.8 | 67 → 50 | 83 → 67 |
| Whole map, settled | 24.3–24.5 | 28.5–28.9 | 50 → 50 | 50 → 50–67 |
| Map 4.2×, still, settled | 25–25.1 | 27.7–27.8 | 50 → 50 | 50 → 67 |
| Map 2.4×, panning | 0.8–0.9 | 4.4–4.9 | 1,400 → 533–550 | the same |
| Map 7×, panning | 1–1.1 | 2–2.6 | 1,100–2,067 → 583–633 | the same |
| First map open (cold) | 9.6–9.7 | 19.4–20.1 | 67 → 50–67 | 67 → 67–83 |
| 200 parties at Fast | 0.7–0.8 | 2.8–3.4 | 1,450–1,500 → 717–833 | the same |

- The simulation takes 35 to 50% less time in most battles, 20% less on the Small field; with 200 parties on the map about 75% less (74 → 17–22 ms).
- **Desktop, not slowed** (two pairs): battles, the whole map and the town hold 60 fps on both. Map 2.4× panning 51 → 58 fps, p99 83 → 33 ms; 7× panning 46 → 52, p99 133–150 → 33; 200 parties 41 → 57, p99 117–133 → 33.
- **Sharp** (two pairs, slowed): battle 40 19 → 22 fps, battle 200 15 → 16, siege 17 → 22, town 9.5 → 11.4.
- **Original art** (slowed): the whole map 36 → 51 fps, map 2.4× 27 → 35 (one pair); battles and the town are level (town: three pairs, 20 → 20.2).
- **Round trip** battle, map, town, battle (two pairs): each stop faster, the last battle as fast as the first (36).
- **One cost:** in the first few seconds after the map opens, painting ahead takes about 6 ms a frame on the slowed profile: the whole map 23 → 21 fps, 4.2× 14.4 → 13.2 for that time. In exchange the old build's stall of about 3 seconds on that first open is gone. After it both views are faster than before.
- What is left, by share: figures drawn live in small fights; places and fog on the map; painting new land while panning on a slow processor.

**Memory** (`scripts/p16-memory.js`, 20 scenes in a row): phone, Balanced: 38.6 MB of pictures at most, none let go; 1920×1080 at 2×, Sharp: 192 MB, its limit. Map land beside that: up to 117 MB, under its own cap.

**P16-05 (static battle ground): not needed.** Ground was 0.2 to 0.9 ms a frame on both phones at 9.7.0, 1.2 ms here on the slowed profile. It stays a Debug switch, off.

**Checks**
- All Node tests in two groups: 1,474 of 1,474. `npm run lint`: the 2 old warnings only.
- Full browser suite in two halves at once: 528 passed, 13 skipped, 9 failed. `gear.spec.js:106` (both sizes) is the known old failure. `archery.spec.js:34` and `:63`, `opening.spec.js:188`, `portraits.spec.js:33` and `text-size.spec.js:164` passed alone.
- `portrait.spec.js:58` (both sizes) was not load: alone it failed 7 of 10 times here and 0 of 10 on 9.2.5. The test took a quiet 0.75 seconds for the end of the town's faces while they were still being painted; its own portrait then pushed a record out of the cache, which was fetched again. P16-09's timing brought it out. In the game as played the four faces are painted when the loading screen closes. The test now waits for the painted faces: 68 of 68, alone and under load.
- Not run: `tests/slow/battle-parity.test.js` (26 to 45 minutes, needs the owner's yes; the exact battles above are the stronger check); a real phone; rotating the screen or changing its density during a run; `scripts/bench-browser.js` on the phone profiles, whose click on Leave is covered by the Logs button on both builds.
- **Found, not from Phase 16:** riders' lances and horses' heads are cut off in battle at 9.2.5 too (`js/art/battle.js`, the box in `baked()`). Fixed apart in 9.10.2, below.

## FIX-RIDER-BOX — Lances, spears and the fallen drawn whole (9.10.2, 2026-12-25)

Not a Phase 16 task: an older fault found in P16-T. A fighter's kept image (`js/art/battle.js`) grows only on the sides where its pose needs room, worked out once an image.

- Pictures against 9.10.1, eight frozen scenes, both arts, desktop and phone: `siege` and `town` identical; the others differ at riders and spearmen (points, pennons, muzzles) and by rounding of 1 to 2 of 255 inside figures whose image has another size.
- `tests/browser/baked-reach.spec.js`: every troop and weapon, facing, step and pose, standing and fallen, in both arts: no paint on an image's edge.
- Speed on the phone profile slowed 4×, three clean pairs: battle 40 32.5 → 31.9 fps, mounted 32.2 → 31.5, battle 200 25.2 → 24.5, archers 100 36.8 → 36.5; p95 the same (33 and 50 ms).
- The worst case, 149 fallen in view, forced painting: 33 → 37 ms a frame (two runs each).
- Memory, phone: the battle pictures of a scene 1.9 → 2.2 MB at 40 and 3.2 → 3.7 at 200; at most 41.4 MB of pictures over the session (39.5 before).
- All Node tests 1,474 of 1,474; lint: the 2 old warnings. Battle, art and performance browser specs, desktop and phone: 121 passed, 2 skipped, 1 failed (`archery.spec.js:63`, under load only: 6 of 6 alone). Not run: the full browser suite (no shared UI changed), a real phone.
