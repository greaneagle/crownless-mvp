# Crownless — Phase 14 validation

_The measurements of Phase 14's tasks, from the Original baseline (P14-00) to the painted look's acceptance (P14-T, milestone M9). Plan: `docs/PHASE-14-PLAN.md`. Every task compares its surface against the baseline below, on desktop and `phone4x`._

## The baseline: Original (P14-00, 7.6.1)

Taken on 2026-12-14 on the P14-00 branch (7.6.0 code plus the lab), with nothing else running. Headless Chromium draws in software, so the numbers compare builds on this machine. Desktop frames are capped at 60 fps, so **draw ms** is the number to compare there. `phone4x` is 812×375 at device scale 3 with the CPU slowed 4×.

**Battles** (`node scripts/bench-browser.js 15 --sizes 40,100,150,200 --profiles desktop,phone4x --sharpness balanced --scenarios mixed,mounted,siege`): fps · draw ms · sim ms · frame p95 ms · bake cache entries.

| Scenario | Size | Desktop | Phone 4× |
|---|---|---|---|
| mixed | 40 | 60 · 1.1 · 0.4 · 16.7 · 158 | 40 · 5.4 · 1.6 · 33.4 · 155 |
| mixed | 100 | 60 · 0.8 · 0.7 · 16.8 · 196 | 39 · 3.7 · 3.2 · 33.4 · 189 |
| mixed | 150 | 60 · 0.8 · 0.9 · 16.8 · 217 | 34 · 3.9 · 4.2 · 33.4 · 214 |
| mixed | 200 | 60 · 1.0 · 1.3 · 16.7 · 375 | 26 · 5.5 · 7.1 · 50.0 · 360 |
| mounted | 40 | 60 · 1.0 · 0.3 · 16.7 · 152 | 39 · 5.4 · 1.7 · 33.4 · 160 |
| mounted | 100 | 60 · 0.7 · 0.6 · 16.8 · 189 | 38 · 3.7 · 3.2 · 33.4 · 189 |
| mounted | 150 | 60 · 0.8 · 0.9 · 16.8 · 209 | 33 · 4.0 · 4.5 · 33.4 · 215 |
| mounted | 200 | 60 · 1.1 · 1.3 · 16.7 · 364 | 26 · 5.6 · 7.3 · 50.0 · 364 |
| siege | 40 | 60 · 1.0 · 0.4 · 16.7 · 103 | 41 · 5.3 · 1.8 · 33.4 · 106 |
| siege | 100 | 60 · 0.7 · 0.7 · 16.7 · 170 | 41 · 3.8 · 3.7 · 33.4 · 167 |
| siege | 150 | 60 · 0.8 · 1.0 · 16.7 · 210 | 33 · 4.7 · 5.5 · 33.4 · 260 |
| siege | 200 | 60 · 1.0 · 1.5 · 16.7 · 267 | 27 · 5.2 · 7.7 · 50.0 · 317 |

Heap 15–21 MB throughout.

**Other surfaces** (`node scripts/bench-browser.js 10 --surfaces`): fps · draw ms (p95) · frame p95 ms · heap MB.

| Surface | Desktop | Phone 4× |
|---|---|---|
| Stonebridge's streets, by day | 60 · 1.35 (1.6) · 16.7 · 15 | 21 · 7.2 (8.8) · 50.1 · 17 |
| Hrothgard's streets | 60 · 1.17 (1.4) · 16.8 · 15 | 21 · 6.2 (7.5) · 50.1 · 17 |
| World map, fit zoom | 60 · 3.6 (3.9) · 16.7 · 13 | 25 · 17.4 (18.7) · 50.1 · 14 |
| World map, 2.4× | 60 · 3.6 (3.9) · 16.8 · 11 | 25 · 16.9 (18.3) · 50.1 · 14 |
| Open Party, 40 soldiers: cold / warm | 90 / 32 ms | 489 / 133 ms |

On the slowed phone the town's frames take about 50 ms while drawing takes about 7: most of the frame is outside `CL.render.draw` (the page's own work at device scale 3). P14-02 and P14-04 should compare both numbers.

**Screenshots of Original** (`node scripts/screens-storybook.js p14-00-original --phase p14`): 49 scenes at desktop (960×540) and phone (812×375, scale 3), 98 PNGs, 32 MB, kept locally in `docs/graphics-demo/p14/p14-00-original/` (git-ignored): all eight walkable towns by day and night (Stonebridge also at dusk, talking and in dialogue), three villages (Oakford, Brindle, Marlow), the map at fit, 1.6× and 2.4×, Party, Appearance, the Realm screen, creation, battles (40, 100, 200, mounted, archer), a siege of 60, every battlefield, and the Art gallery's turns and poses.

**The lab** (`python -X utf8 tools/stonebridge-art/build.py --output <new dir>`, served on 8123, `node tools/stonebridge-art/tests/browser.cjs http://127.0.0.1:8123`): builds against the current engine (every adapter hook still matches); passes at desktop and landscape phone.

### Found while taking it (for the later tasks)

- **Villages have no scene of their own:** their menu sits over the world map. P14-05's "the villages' menu scenes weathered" therefore means the map behind them (P14-11).
- **The lab draws with `Path2D`** (`new Path2D(d)` on every draw in V02 and the portrait rig); the engine draws SVG-style paths through `trace()` in `js/art/figures.js` on purpose, and the Node art tests have no `Path2D`. P14-02 and P14-06 port through `trace()` or compiled, cached paths.
- **One shared bake cache:** `kit.js` `cached()` keeps every baked canvas in one map and takes its limit per call (battle 3,000, the rest 400), so a town draw after a battle trims it to 400. Two art styles double the keys. P14-03 should give battle its own cache or one limit.
- **Portrait data URLs:** `js/art/ui.js` `url()` keeps up to 400. At the painted sizes (144–192 px at scale 2–3) that could be 100 MB or more on a phone. P14-06 bounds it.
- The lab's README serves on 8124 (Codex's port); Claude serves it on 8123.

## P14-02 (7.8.0): painted figures in town

Town surfaces, `node scripts/bench-browser.js 10 --surfaces town,town-hrothgard` (Painted, the default) and the same with `--art original`, one run each on this machine, the same day: fps · draw ms (p95) · frame p95 ms · heap MB.

| Surface | Desktop painted | Desktop original | Phone 4× painted | Phone 4× original |
|---|---|---|---|---|
| Stonebridge | 60 · 1.81 (2.1) · 16.8 · 17 | 60 · 1.40 (1.7) · 16.8 · 16 | 18 · 10.2 (12.5) · 66.7 · 16 | 20 · 7.8 (10.3) · 66.7 · 17 |
| Hrothgard | 60 · 1.60 (1.9) · 16.8 · 18 | 60 · 1.21 (1.4) · 16.7 · 15 | 18 · 8.9 (10.7) · 66.7 · 16 | 20 · 6.7 (8.1) · 50.1 · 16 |

The painted heads and hair add about 30% to the town's drawing (+2.4 ms a frame on the slowed phone); Original matches the P14-00 baseline. Not tuned: baking each person's head per look is the step if the owner's phone shows it. Screenshots (local, git-ignored): `docs/graphics-demo/p14/p14-02-painted/` and `p14-02-original/`.

## P14-03 (7.9.0): painted figures in battle

The P14-00 command (`node scripts/bench-browser.js 15 --sizes 40,100,150,200 --profiles desktop,phone4x --sharpness balanced --scenarios mixed,mounted,siege`), Painted (the default) and `--art original`, one run each, the same day: fps · draw ms · frame p95 ms.

| Scenario | Size | Desktop painted | Desktop original | Phone 4× painted | Phone 4× original |
|---|---|---|---|---|---|
| mixed | 40 | 60 · 1.3 · 16.7 | 60 · 1.1 · 16.7 | 37 · 6.6 · 33.4 | 41 · 5.4 · 33.4 |
| mixed | 100 | 60 · 0.8 · 16.8 | 60 · 0.8 · 16.8 | 39 · 4 · 33.4 | 40 · 3.6 · 33.4 |
| mixed | 150 | 60 · 0.9 · 16.7 | 60 · 0.8 · 16.8 | 33 · 4.3 · 33.4 | 35 · 3.8 · 33.4 |
| mixed | 200 | 60 · 1.1 · 16.7 | 60 · 1 · 16.7 | 26 · 6.1 · 50 | 26 · 5.4 · 50 |
| mounted | 40 | 60 · 1.3 · 16.8 | 60 · 1 · 16.7 | 36 · 6.7 · 33.4 | 38 · 5.8 · 33.4 |
| mounted | 100 | 60 · 0.8 · 16.7 | 60 · 0.7 · 16.7 | 37 · 4.1 · 33.4 | 34 · 4.3 · 49.9 |
| mounted | 150 | 60 · 0.9 · 16.8 | 60 · 0.8 · 16.7 | 32 · 4.4 · 33.4 | 33 · 4.2 · 33.4 |
| mounted | 200 | 60 · 1.2 · 16.7 | 60 · 1 · 16.8 | 25 · 6.2 · 50.1 | 26 · 5.6 · 50 |
| siege | 40 | 60 · 1.2 · 16.7 | 60 · 1 · 16.7 | 37 · 6.5 · 33.4 | 42 · 5.3 · 33.4 |
| siege | 100 | 60 · 0.8 · 16.7 | 60 · 0.8 · 16.8 | 40 · 4.3 · 33.4 | 42 · 3.8 · 33.4 |
| siege | 150 | 60 · 1 · 16.7 | 60 · 0.9 · 16.7 | 32 · 5 · 33.4 | 34 · 4.5 · 33.4 |
| siege | 200 | 60 · 1 · 16.7 | 60 · 1 · 16.8 | 27 · 5.4 · 50 | 29 · 5 · 50 |

Desktop holds 60 fps everywhere. On the slowed phone every row is within 10% of the P14-00 baseline (the worst a siege of 40: 37 fps against 41). Against the same day's Original, sizes 100–200 are within 0–8% (their action frames are baked); size 40 costs 5–13% in frame time, where fighting soldiers are drawn live with their painted heads. Recorded for M9; the step if it matters is baking each painted head per look and facing. The bake pools: about 100–370 battle frames per battle, as before.

## P14-06 (7.10.0): the portrait engine

A 192 px painted portrait of three different looks (`G.portrait.canvas`), headless Chromium, the same machine:

| | Desktop | Phone 4× |
|---|---|---|
| First open (fetch, parse, paint of four records) | 280–310 ms | 1.4–1.8 s |
| Second open (cached) | 0.1 ms | 0.1 ms |
| A new size from loaded records | 40 ms | about 200 ms |

JS heap about +8 MB for 11 MB of records (CDP `Runtime.getHeapUsage` after a collection); finished portraits 5 MB of pixels at the phone's scale 3; three face bases 7.6 MB. The street, a battle and the map fetch no record (`tests/browser/portrait.spec.js`).

## P14-07 (7.11.0): the hero's painted portrait

The hero's portrait in Party's sheet, Appearance (gear on and off), a conversation and the Journal, painted by Settings → Art, the bust while its records load; the creator keeps the bust until P14-08. `tests/browser/hero-portrait.spec.js` (desktop and phone): the lab's seed 9728740 (braided crown, blond, goatee) painted in all four, the gear toggle the same face study with the nasal helm and plume worn or none, the street's hero unchanged and no record asked for there; Figures Original keeps the bust and fetches nothing. Screenshots (local): `docs/graphics-demo/p14/p14-07/`.

## P14-08 (7.12.0): creation and Appearance controls

Every id of the appearance contract is offered in the creator and Appearance (a Node test of the data), Randomise reaches all of them (600 draws), and `tests/browser/look.spec.js` builds the lab's seed 9728740 part by part at desktop and phone size, with the painted portrait and the V02 figure in the preview, kept after Begin and changed again on the sheet. Full browser suite: 415 passed, 12 skipped; failures only those that fail on `main` (gear ×2, surgeon, the art tournament test), the P14-02 town test fixed (it counted the creator's records) and `text-size` once under load (passes alone). Screenshots (local): `docs/graphics-demo/p14/p14-08/`, including a 667×375 phone at Larger text.

## P14-04 (7.13.0): Weathered Stonebridge

| Stonebridge, `G.town.draw` | Original warm | Original cold | Weathered warm | Weathered cold |
|---|---|---|---|---|
| Desktop 1280×720 | 5.08 ms | 19 ms | 4.64 ms | 32 ms |
| Phone profile 812×375 at 3×, CPU 4× | 27.95 ms | 97 ms | 25.22 ms | 173 ms |

Warm: 60 calls with the stamps baked. Cold: one call at a fresh scale (ground, buildings and trees baked). Screen frames (rAF) were the same in both settings: desktop p50 16.8–16.9 ms, p95 17.9–18.1 ms. `tests/browser/art.spec.js` (desktop and phone) checks that both settings keep the same obstacles, exit, spawn, people and a scripted walk through the collision, that talking to the innkeeper works in both, and that no image is asked for. `npm test` 1,288 pass; browser art, settlement, layout, opening-play and controls specs 104 passed, the 1 failure the art tournament test that fails on `main`. Screenshots (local): `docs/graphics-demo/p14/p14-04/`, with the lab's for comparison.

## P14-05 (7.14.0): every walkable town weathered

| `G.town.draw` | Original warm | Original cold | Weathered warm | Weathered cold |
|---|---|---|---|---|
| Desktop 1280×720, the eight towns | 0.9–5.2 ms | 10–24 ms | 0.9–4.9 ms | 21–34 ms |
| Phone profile 812×375 at 3×, CPU 4× | 5.1–28.6 ms | 60–124 ms | 5.2–26.2 ms | 116–187 ms |

Warm: 30 calls with the stamps baked. Cold: one call at a fresh scale. Per town (desktop cold, Original → Weathered): Stonebridge 21→30, Eastwatch 22→27, Hrothgard 11→24, Vessara 24→32, Merrow 23→34, Gullhaven 10→21, Harrowgate 15→21, Calder 13→22 ms; phone: 115→153, 124→149, 75→116, 122→158, 114→187, 60→128, 81→130, 66→118 ms.

Screenshots (local): `<town>-weathered-desktop.png`, `<town>-original-desktop.png` and the same `-phone`, for all eight towns.

`tests/browser/art.spec.js` (desktop and phone) runs every town in both settings: the same obstacles, exit, spawn, people and a scripted walk, each setting drawing its own stamps, the innkeeper's talk in both, no image asked for. `settlement.spec.js` walks all eight towns by real taps; Vessara on a phone is marked `fixme` (the tap-walk to the innkeeper stops short in both settings, not the drawing's). `npm test` 1,289 pass; browser art, settlement, layout, opening-play and controls specs 116 passed, 4 skipped, none failed.

## P14-11 (7.15.0): the world map

`node scripts/bench-browser.js 8 --surfaces map-fit,map-2.4 --profiles desktop,phone4x`: fps · draw ms (p95) · frame p95 ms · heap MB.

| Surface | Painted and Weathered | Original |
|---|---|---|
| Fit zoom, desktop | 60 · 3.61 (4.4) · 16.8 · 21 | 60 · 3.75 (4.9) · 16.7 · 14 |
| 2.4×, desktop | 60 · 3.78 (4.6) · 16.8 · 25 | 60 · 3.65 (4.1) · 16.8 · 14 |
| Fit zoom, phone 4× | 25 · 17.3 (19.5) · 50.1 · 22 | 24 · 17.4 (19.1) · 50.1 · 11 |
| 2.4×, phone 4× | 24 · 17.8 (19.9) · 50.1 · 20 | 23 · 18.8 (22.7) · 50.1 · 11 |

The heap is 7 to 11 MB larger with the new look. The baseline (P14-00) was 3.6 ms on the desktop and 17 ms on the phone.

The land's bake, once per zoom step (median of 5): desktop 12 → 25 ms at 0.4×, 26 → 58 ms at 1.29× (Original → Weathered); phone 4× 58 → 112 ms and 123 → 252 ms.

- `tests/art-map.test.js` +2: the weathered palette is its own and the original's is the kit's; a road's contrast with the grass is at least the original's, far out and close in; in all four pairs of settings the same trees, peaks, stamp sizes, company box and tap targets, and the campaign untouched; Places changes only the places' stamps, Figures only the people's.
- `tests/browser/art.spec.js` +1 (desktop and phone): at fit, 1× and 2.4× the land is redrawn in each look, 120 taps across the screen land on the same things, no image asked for, no errors.
- `npm test`: 1,291 pass. Lint clean (the 2 old warnings). Full browser suite (10.6 min): 432 passed, 13 skipped, 5 failed: gear ×2, surgeon (phone) and the P11-04 tournament test, which fail on `main` too, and `text-size` at larger text (desktop) once under load, on the passing message (alone it passes 3 of 3).

The `layout.spec.js` test "world map, with the message line showing" fails now and then on `main` too: it checks the passing message after six buttons, and the message's own timer sometimes runs out first. Noted, not fixed.

## P14-12 (7.16.0): the interface

`node scripts/bench-browser.js 8 --surfaces map-fit,town --profiles desktop,phone4x`, two runs each, 7.15.0 and this branch in turn, both Weathered: draw ms.

| Surface | 7.15.0 | P14-12 |
|---|---|---|
| Map, fit zoom, desktop | 4.01, 3.77 | 3.82, 3.90 |
| Stonebridge, desktop | 1.96, 1.95 | 2.17, 2.12 |
| Map, fit zoom, phone 4× | 19.7, 18.5 | 18.8, 19.0 |
| Stonebridge, phone 4× | 11.1, 10.7 | 11.2, 11.5 |
| Battle of 100, desktop | 1.1 | 1.2 |
| Battle of 100, phone 4× | 6.3 | 6.2 |

Frame times (p50, p95) were the same in both. The two textures are drawn once, at start-up (or when Places is first set to Weathered): 14 ms of work on the desktop, 64 ms on the phone 4×. The browser encodes them in the background and they show after about 0.2 s and 1.3 s; until then the panels are plain.

Phone 4×, the HUD and an open menu repainted every frame (two runs, 7.15.0's look as Original, then Weathered): scrolling a menu 42.9, 43.4 → 40.9, 40.8 fps; the map's HUD 39.0, 39.1 → 40.5, 39.4 fps.

Found and fixed on the branch: with the textures as `data:` text in the variables, a full style pass took 64 ms (0.6 in Original, 1.0 now), and the browser suite took 18 minutes with 20 failures.

Original against 7.15.0 with the canvas hidden: 24 screens (12 at each size), the same pixels wherever the text was the same. The settlement, contracts and Journal screens list random offers, and differ between two runs of 7.15.0 in the same way.

The draw times and this comparison were taken before the textures became `blob:` addresses, and not repeated after it.

- `tests/ui-look.test.js` (new, 3): the block sets only colours, backgrounds and shadows, always under the look's attribute; every text colour in the sheet reads at 4.5:1 on the weathered panels, and the ink on the buttons; the look follows Places and not Figures, and the canvas frames keep their box.
- `tests/browser/art.spec.js` +1 (desktop and phone): 20 key screens, each measured in both looks in the same frame: every element's box, scroll size, text size, padding and border width are equal, and no image is asked for.
- The "no image asked for" guards (`art.spec.js`, `portrait.spec.js`) pass over `blob:` as they did `data:`: both are drawn in the page. Anything fetched still fails them.
- `npm test`: 1,294 pass. Lint clean (the 2 old warnings). Full browser suite (11.6 min): 434 passed, 13 skipped, 5 failed. Gear ×2, surgeon (phone) and archery's "out of arrows" (desktop) fail on `main` too. `opening.spec.js` "a wrong road" (desktop) failed once; repeated, 16 of 16 pass on the branch and on `main`.
- `text-size`, `map-camera` and `mounted`, three runs each in turn, fail now and then on both sides (the message line's own timer, the saddle bow): 3 failures on the branch, 4 on `main`.

## P14-09 (7.17.0): modular faces and new studies

- Records: 86, 43.7 MiB (the cap 56); the same 51 records as steps 32.8 MiB, from 53.0.
- `npm test` 1,298 pass; lint the 2 old warnings.
- Portrait, look, hero-portrait, art and settlement specs, desktop and phone: 91 passed, 1 skipped, 2 failed, both failing on `main` too (art's tournament bout, about half the time; settlement's Vessara walk on desktop). The full browser suite was not run.

## P14-10 (7.18.0): portraits for everyone

- `node scripts/bench-browser.js 5 --surfaces party` (40 soldiers, cold / warm ms): desktop 146 / 31, phone 4× 919 / 139; 7.17.0 on the same machine 140 / 34 and 902 / 140. P14-00's 90 / 32 and 489 / 133 predate the hero's painted portrait (P14-07).
- After Party's list of 40: 10 records, 9.4 MB of the loader's 10, no evictions; 26 finished portraits, 0.5 MB on the desktop, 4.3 MB on the phone, of 24.
- `tests/portraits-everyone.test.js` (new, 3): the lords' crowns, circlets and veils, and the plans that wear them; the speakers' roles; 20 soldiers, 20 different painted faces. `tests/browser/portraits.spec.js` (new, 3, desktop and phone): Party's rows painted as they come into view, 20 faces by pixels; the Realm's lords and the Ask card; the elder's conversation; Original's busts with no record asked for. `art.spec.js`: the town walk now lets the speakers' vector records through (still no image).
- `npm test` 1,301 pass; lint the 2 old warnings. Full browser suite (11.7 min): 442 passed, 13 skipped, 5 failed, all five failing on `main` too (archery's out of arrows, the art tournament bout, gear ×2, surgeon on the phone).

## P14-T (8.0.0): acceptance, milestone M9

Taken on 2026-12-18 on the P14-T branch (7.18.0 code plus the acceptance checks), with nothing else running.

**The handoff's acceptance checks**, where each is now guarded:

| Check | Where |
|---|---|
| The two settings independent | `p14-acceptance.spec.js`: all four pairs of Figures and Places, each draws its own figures and places (desktop and phone) |
| Four facings and every pose | `art-v02.test.js` (every hair, beard, headwear and face in four facings and seven roles); `art-battle-v02.test.js` (every unit in battle, painted, in its role, riders too) |
| Identity across street, battle, menu and dialogue | `p14-acceptance.spec.js`: the hero's look and painted plan are the same in the street, a battle, the menus and a conversation; Mara's in a battle and her menu portrait; `hero-portrait.spec.js` the hero on screen |
| Colour at five complexions | `p14-acceptance.spec.js`: the face's luminance falls in order, each its own: 178, 159, 127, 95, 71 (from Fair to Dark) |
| Features and expressions | `p14-acceptance.spec.js`: every expression paints its own portrait; `portrait.test.js` the plans for features |
| Headwear | `portrait.test.js` (worn, bare, the crown, circlet and veil); `portraits-everyone.test.js` (lords) |
| Loading on a phone, cold and warm | `p14-acceptance.spec.js`: a portrait's first open 281 ms on the phone project (322 desktop), the second 4 ms |

**The render-only proof over the slow suites** (`node scripts/render-only.js --seeds 10`, each setting in its own process): the parity fights and their Simulate (five scenarios, 10 seeds), a siege at 40, the eight 15-day campaign bots and Prototype G in four styles to day 8 give **identical** results with Painted and Weathered and with Original. (The suites do not draw; the drawing itself is proved by `art-battle-v02.test.js`, which draws every frame of a field fight, a siege and a bout.)

**Battles** (the P14-00 command), fps on `phone4x`, P14-00 → today; desktop holds 60 everywhere:

| Scenario | 40 | 100 | 150 | 200 |
|---|---|---|---|---|
| mixed | 40 → 37 | 39 → 39 | 34 → 32 | 26 → 25 |
| mounted | 39 → 31 | 38 → 32 | 33 → 27 | 26 → 21 |
| siege | 41 → 34 | 41 → 38 | 33 → 28 | 27 → 24 |

The simulation's own time rose as well (mounted 200: 7.3 → 8.3 ms), which the art does not touch: part of the drop is the machine today. A second run, Painted and Original back to back: mounted 29 / 37, 34 / 37, 30 / 32, 21 / 24; siege 37 / 36, 35 / 39, 29 / 28, 26 / 25. **Sieges match Original. Mounted 100–200 are within 3–12%; a mounted fight of 40 is 19–22% slower painted**: there riders fight with their painted heads drawn live (P14-03's open item, larger with horses). The step if it matters on the owner's phone: bake each painted head per look and facing.

**Other surfaces** (`--surfaces`), desktop · phone4x:

| Surface | P14-00 | Today |
|---|---|---|
| Stonebridge's streets (draw ms) | 1.35 · 7.2 | 1.99 · 10.5 (Original today: 8.1) |
| Hrothgard's streets (draw ms) | 1.17 · 6.2 | 1.79 · 9.3 (Original today: 7.2) |
| World map, fit (draw ms) | 3.6 · 17.4 | 3.8 · 17.7 |
| World map, 2.4× (draw ms) | 3.6 · 16.9 | 3.7 · 19.8 |
| Party, 40 soldiers, cold / warm ms | 90 / 32 · 489 / 133 | 178 / 34 · 934 / 145 |

Desktop holds 60 fps on every surface. The towns' frames on the slowed phone are 50 ms at p50 painted and Original alike today; drawing costs 2–2.5 ms more painted. Party's cold open includes the painted portraits (P14-07, P14-10; 7.18.0 measured 146 / 31 and 919 / 139).

**The full browser suite:** 447 passed, 13 skipped, 6 failed (13.0 min). Five fail on `main` as well (archery's out of arrows and the P11-04 tournament bout on desktop, gear's requirement on both, surgeon on the phone: listed since 7.0.0). The sixth, `text-size` at a 150% desktop zoom, passed when run alone: a timing flake under the suite's load.

**Found:** soldiers in battle are drawn by their troop and one of four seeds, while Party's list paints each soldier's own face (P14-10): the same soldier can look different in the two. By design until now (hundreds of soldiers in battle); listed for M9.

**Not done here, by the owner's direction (2026-12-18, the checks at the end):** M9 itself, and what follows the owner's acceptance: removing Original and the Settings → Art switch, `docs/ART-STYLE.md` rewritten for the painted look, the Art gallery updated.

## P14-FIXES (8.11.0): graphics fixes

Codex built the branch (`codex/p14-fixes`, four commits ending `3e9f880`) on 8.10.0. Its own runs: the focused Node tests, lint, and 28 browser portrait cases passed; its last full Node run stopped at the 20-minute limit after 1,024 passes with no failures. Claude reviewed it and took these on the branch on 2026-12-21, before the merge:

| Check | Result |
|---|---|
| `npm test` | 1,353 pass |
| `npm run lint` | the 2 old warnings, 16 infos; no type errors |
| Browser: appearance-inspector, art, portrait, portraits, hero-portrait, companion-talk, look, p14-acceptance (desktop and phone) | 77 of 78 pass; the P11-04 tournament bout (desktop) failed on the Riding 7 gate of a random format and passed alone |
| The full browser suite | 477 passed, 13 skipped, 6 failed (13.2 min). Four fail on `main` as well (archery's out of arrows on desktop, gear's requirement on both, the surgeon on the phone). The map camera's P12-04 and text size small (desktop) failed under load and passed alone. |

Review: the art is apart from play (no rule, timing, hitbox or save changes; the inspector edits a copy and writes nothing). Two small notes, left as they are: a conversation outside Stonebridge whose speaker has no role still shows no portrait, while in Stonebridge (or with the inspector on) it falls back to a townsman's; and a named lord in battle can look like a soldier in the same gear, which the owner accepts, since the lord's name label tells them apart.

Codex's own record of its runs on the branch:

- The character identity pass compared Ottmar, Maren, Hilde and fair, black, silver and brown hero examples at gameplay and dialogue sizes across the three portrait modes. Nineteen focused Node tests and lint passed. All 28 browser portrait checks passed across the parallel run and the isolated rerun of the 40-soldier list. The full Node run logged 1,024 passes with no reported failures before the 20-minute limit. A complete `npm test` run remains pending.
- The sprite fitting follow-up passed 16 inspector and town browser checks on desktop Chromium and the landscape phone project. The cover test compares fixed and fitted placement for each piece, draws every hairstyle in every facing, and checks that braids show under a kettle helm while closed helms and the backs of wraps hide them. The 13 focused Node tests passed, including exact seating and non-folding checks for the sprite scalp.
- All 1,351 Node cases passed across two runs. The workspace restarted after 1,022 passes, and the remaining 329 cases passed afterward. Lint and type checking also passed.
- `tests/art-attachments.test.js` checks the production accessory catalogue, exact alignment at the five anchors and positive mapped mesh area across all face shapes.
- `tests/portrait.test.js` checks record planning for covered hair, a closed helmet, the crown/circlet combinations and a drawn face.
- `tests/browser/appearance-inspector.spec.js` exercises the debug gate, worn hat, changes to preview gear and facing, and discard on close. It covers another town's dialogue, searching and opening remote characters, inspecting a spawned enemy and preserving the campaign while resolving looks. It also checks that different face parts change the drawn portrait without face record requests.
- The game-wide inspector passed all six checks on desktop Chromium and the landscape phone project. Six existing dialogue and appearance regressions passed on the same projects, including the Original figures setting. `npm run lint` completed with the existing Biome diagnostics and no type errors.
- The game-wide follow-up ran all 1,350 Node cases. The single failing assertion was the stylesheet ordering guard. Moving the inspector rules above the final Weathered block fixed it, and all three assertions in `tests/ui-look.test.js` passed on rerun. The four-minute browser run passed 77 cases before reaching its time limit. The full browser suite still needs a complete run.
- The inspector and hero portrait specs passed in dedicated Chromium runs on desktop and landscape phone (eight cases). The focused asset, portrait, attachment and battle tests passed (23 cases). The render-only tests passed for the field battle, siege, tournament bout and town routes. Biome reported the existing warning and informational diagnostics. TypeScript reported no errors. Compared fixed and fitted cap portraits with long braids in the production renderer.
- The broader 490-case Playwright run hit the 45-second per-test timeout in several cases, including allegiance, adventures, archery and a parallel run of the inspector. It was stopped after those failures. The graphics run also hit the existing tournament fixture gate for Riding 7. The first full Node run had started before updating the old battle assertion to distinguish one fitted beard stamp from a baked body; the updated battle test passed in the focused rerun. A clean full Node and browser run remain to be recorded. Use the repository Chromium with `CROWNLESS_TEST_PORT=8133 npm run test:browser` for the full browser check. The focused run is `npx playwright test appearance-inspector.spec.js art.spec.js portrait.spec.js portraits.spec.js hero-portrait.spec.js`. The branch awaits wider validation before integration into `main`.

## UX-PIXEL (8.12.0): Pixel Keep Fine

Codex built the branch (`codex/ux-pixel-keep-fine`, ending `0f2ca62`) on 8.11.0, from the approved menu lab. It replaces P14-12's weathered menus (D-P14b) with one navy and gold look; the Places setting now chooses only the scenery. It ships one font, Pixelify Sans, from the game's own folder under the SIL Open Font License (`fonts/`); no image is added and nothing loads from another site.

Claude integrated it on 2026-12-21:

| Check | Result |
|---|---|
| `npm test` (branch) | 1,352 pass (one weathered-only style test removed with the weathered menus) |
| `npm run lint` | the 2 old warnings, 16 infos; no type errors |
| The full browser suite (branch, before the fix) | 477 passed, 13 skipped, 8 failed (12.7 min) |

Of the eight, four fail on `main` too (archery's out of arrows on desktop, gear's requirement on both, the surgeon on the phone). Text size small and the 150% zoom (desktop) failed under load and passed alone; text size large failed once alone and passed on the next run. Two were the branch's own and passed on 8.11.0:
- On a phone, tapping your company beside a town opened the town screen and the same tap then pressed a contact button under the finger (the recruiter's conversation). Fixed on the branch (7991c4a): a finger's tap that opens a screen from the map drops the click that follows it.
- The surgeon test (desktop) wanted the town's Accounts button on screen without scrolling; the new town screen puts services lower down, so the test now scrolls them into view as `layout.spec.js` does.

After the fix: surgeon, map-camera, text-size and settlement (desktop and phone) 76 passed, 8 skipped; layout and world map 36 passed.

Codex's own record of its runs on the branch:

- The targeted town flow passes in desktop Chromium and simulated landscape phones at 812×375 and 667×375. It covers the live streets, preserved position, local dialogue, the provisions shortcut, Company, the tournament shortcut, and a settlement without streets.
- The shared style test passes on desktop and phone across Art settings. It covers the title, Settings, Help, creator, town, trade, contracts, accounts, Journal, saves, party, dialogue, map, battle orders and results.
- The 667×375 phone run passes the encounter-to-battle flow. Larger text passes the key-screen checks at 667×375, 740×360, 844×390 and 915×412.
- All 1,352 Node tests and lint passed.
- The full browser run was stopped before completion. The separate layout and settlement run passed 69 tests, skipped six and reported seven map-message visibility failures. The map-message failure and the out-of-arrows message failure both reproduced on unmodified main in this environment.
