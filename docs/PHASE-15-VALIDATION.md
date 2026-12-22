# Crownless — Phase 15 validation

_The measurements of Phase 15's tasks, from today's fixed fields (P15-00) to the generated fields' acceptance (P15-T). Plan: `docs/PHASE-15-PLAN.md`. Every task compares against the baseline below, on desktop and `phone4x`._

## The baseline: today's fields (P15-00, 8.12.0 code)

Taken on 2026-12-21 on the P15-00 branch, with nothing else running during the timings. Headless Chromium draws in software, so the numbers compare builds on this machine. Desktop frames are capped at 60 fps, so **draw ms** is the number to compare there. `phone4x` is 812×375 at device scale 3 with the CPU slowed 4×. Art: Painted figures, Weathered places (the defaults).

### Screenshots

`node scripts/screens-storybook.js weathered --phase p15 --scenes …` and the same with `original --art original`: 64 shots, kept locally in `docs/graphics-demo/p15/weathered/` and `docs/graphics-demo/p15/original/` (git-ignored), desktop and phone each:
- each large field at 40 (`field-forest_wilds`, `field-open_country`, `field-river_ford`, `field-hill_slopes`) and at 150 (`…-150`);
- each large field whole, as the battle's MAP overview shows it (`…-overview`);
- the one-screen Small fields (`field-grass_field`, `field-forest_clearing`), the Greywall courtyard and a siege of 60.

What they show: the field is the P10-G2 kit in both Places settings. The ground is one flat green with soft patches and tufts; trees are round crowns; the river is a straight blue band; the edge is a dark frame. Only the figures differ between the settings.

### Battles

`node scripts/bench-browser.js 15 --sizes 40,100,150,200 --profiles desktop,phone4x --sharpness balanced --scenarios mixed,mounted,siege` (on open country): fps · draw ms · sim ms · frame p95 ms · bake cache entries.

| Scenario | Size | Desktop | Phone 4× |
|---|---|---|---|
| mixed | 40 | 60 · 1.4 · 0.3 · 16.7 · 150 | 35 · 7.6 · 1.7 · 33.4 · 156 |
| mixed | 100 | 60 · 0.8 · 0.6 · 16.7 · 183 | 37 · 4.3 · 3.1 · 33.4 · 195 |
| mixed | 150 | 60 · 0.9 · 0.9 · 16.7 · 204 | 33 · 4.4 · 4.4 · 33.4 · 210 |
| mixed | 200 | 60 · 1.2 · 1.3 · 16.7 · 359 | 26 · 6.3 · 7.0 · 50.0 · 360 |
| mounted | 40 | 60 · 1.4 · 0.4 · 16.7 · 151 | 33 · 7.9 · 1.8 · 33.4 · 157 |
| mounted | 100 | 60 · 0.9 · 0.7 · 16.7 · 187 | 36 · 4.4 · 3.3 · 33.4 · 190 |
| mounted | 150 | 60 · 0.9 · 0.9 · 16.8 · 219 | 32 · 4.6 · 4.4 · 33.4 · 208 |
| mounted | 200 | 60 · 1.2 · 1.3 · 16.7 · 377 | 25 · 6.5 · 7.1 · 50.1 · 354 |
| siege | 40 | 60 · 1.3 · 0.4 · 16.8 · 101 | 36 · 7.3 · 1.9 · 33.4 · 105 |
| siege | 100 | 60 · 0.9 · 0.8 · 16.8 · 169 | 37 · 5.1 · 3.9 · 33.4 · 205 |
| siege | 150 | 60 · 0.9 · 1.1 · 16.7 · 199 | 32 · 5.1 · 5.4 · 33.4 · 252 |
| siege | 200 | 60 · 1.1 · 1.4 · 16.8 · 274 | 26 · 6.5 · 7.8 · 50.1 · 361 |

Heap 20–26 MB throughout. Against P14-00 (Original, 7.6.1), phone 4× at 40 is a few fps lower (35 against 40 mixed): the painted figures, as P14-03 recorded.

### Each field: its own draw cost

`node scripts/bench-browser.js 8 --surfaces field-<map>@<size>,… --profiles desktop,phone4x` (new in P15-00): the fight at that size with the company charging, then the same view drawn 60 times with only the hero on it. **field ms** is that last number: the ground, obstacles and decor alone. fps · draw ms · field ms · frame p95 ms.

| Field | Size | Desktop | Phone 4× |
|---|---|---|---|
| forest_wilds | 40 | 60 · 1.28 · 0.35 · 16.7 | 35 · 6.25 · 2.36 · 33.4 |
| open_country | 40 | 60 · 1.22 · 0.36 · 16.7 | 39 · 5.92 · 1.99 · 33.4 |
| river_ford | 40 | 60 · 1.23 · 0.34 · 16.7 | 37 · 6.28 · 1.98 · 33.4 |
| hill_slopes | 40 | 60 · 1.32 · 0.37 · 16.8 | 33 · 6.39 · 2.08 · 33.4 |
| forest_wilds | 150 | 60 · 1.05 · 0.40 · 16.7 | 31 · 5.21 · 2.16 · 49.9 |
| open_country | 150 | 60 · 1.03 · 0.34 · 16.8 | 33 · 4.84 · 1.98 · 33.4 |
| river_ford | 150 | 60 · 1.13 · 0.39 · 16.8 | 33 · 5.01 · 2.03 · 33.4 |
| hill_slopes | 150 | 60 · 1.12 · 0.37 · 16.7 | 30 · 5.49 · 2.33 · 50.0 |
| grass_field (Small) | 40 | 59 · 4.28 · 0.41 · 16.8 | 14 · 23.47 · 1.73 · 100 |
| forest_clearing (Small) | 40 | 59 · 4.24 · 0.37 · 16.8 | 14 · 23.24 · 1.91 · 100 |
| assault (siege) | 60 | 60 · 2.57 · 0.39 · 16.7 | 24 · 13.13 · 2.06 · 50.1 |

**The field's own budget today: about 2 ms a frame on the phone 4×, 0.4 ms on desktop**, whatever the kind and size. That is what P15-04's painted ground is measured against.

### Found while taking it (for the later tasks)

- **Small fields are slow on the phone:** 14 fps at 40 on phone 4×, against 35–39 on the large fields. The field itself costs the same (1.7–1.9 ms); the rest is every soldier being in view at once on one screen. P15-02 builds Small fields from the land too (D-P15f), so this matters there; it is not new.
- The siege at 60 is 24 fps on phone 4× (13 ms of drawing): the wall's blocks and the climbers.
- The Greywall courtyard is the field for any open fight within 6 map units of a fort (`world.js` `FORT_RADIUS`); it is one screen, so it has the Small fields' cost.

### Fought against simulated, on each field

`node scripts/parity.js 10 --map <field>` (new in P15-00: every scenario fought on that field; 10 seeds, so one fight is 10 points). fought win % (over the stated odds).

| Scenario | Odds | Open country | Forest wilds | River ford | Hill slopes | Grass field (Small) |
|---|---|---|---|---|---|---|
| lone hero 1v3 | 54 | 60 (+6) | 60 (+6) | 80 (+26) | 50 (−4) | 20 (−34) |
| small 6v6 | 90 | 100 (+10) | 100 (+10) | 100 (+10) | 100 (+10) | 100 (+10) |
| close 7v8 | 82 | 100 (+18) | 100 (+18) | 100 (+18) | 100 (+18) | 100 (+18) |
| veterans 10v10 | 90 | 100 (+10) | 100 (+10) | 100 (+10) | 60 (−30) | 100 (+10) |
| outnumbered 6v11 | 11 | 20 (+9) | 10 (−1) | 20 (+9) | 0 (−11) | 0 (−11) |

Simulated, the same on every field (it does not read the field): 60, 100, 80, 100, 0. Fought seconds: 17–33 on the large fields, 9–16 on the Small one.

What it says for Phase 15: the field already moves fought results. The hills cost the veterans and the Small field the lone hero; why is not yet looked at. These are pointers at 10 seeds, not findings; P15-02's sample and P15-T's 30 seeds measure the generated fields against this table.

### Where fights happen

`node scripts/field-sites.js 360 1 <style>` (new in P15-00): a bot plays a year from the farmhand's start, and every fight it starts, fought or simulated, is recorded with the land there. Four styles, one seed each, 7–14 minutes a style: presets, expert, fighter (each fights in person) and hands-off (simulates).

| | presets | expert | fighter | hands-off | all |
|---|---|---|---|---|---|
| fights in the year | 355 | 352 | 356 | 413 | 1,476 |

**Two kinds of fight.**
- **Sites** (a camp or lair on the map, its encounter in `data/encounters.js`): **805 (55%)**. 368 take the field their data names (`forest_wilds`), the rest the land's. A site is always in the same place, so its land is the same each time; only P15-02's seed varies it.
- **Parties on the map** (bands, lords, patrols): **671 (45%)**. These are the fights Phase 15 reads the land for.

**Parties' fights by the ground under them:** grass 525 (78%), road 97 (14%), marsh 20 (3%), mountain 10, hills 10, forest 7 (1%), river 2. Today's fields for them: open country 618, hill slopes 20, forest wilds 27, the courtyard 4, river ford 2.

**The land within 1.5 map units** (a ring read around the fight, about the field's footprint): 595 of 671 (89%) are open all round (grass or road only). Within 3 map units of a settlement: 17 (2.5%): 1 fort, 10 towns, 6 villages.

What it says for Phase 15:
- **Most fields will be open grass.** The rare finds (D-P15e) and the ground's own variety carry most fields. The forest, river and settlement layers are seen in a few fights in a hundred.
- **The bots start in one place.** All four begin as the farmhand in the Border March and roam its roads; a player who travels further sees more forest, hills and coast. P15-01 should read the land across the whole map, not only along these routes.
- **Sites are half the fights.** D-P15a's rule (a data map is only a fallback) gives them generated fields too; a site's seed must include the day, or its field never changes.

## P15-02: fields from the land (8.14.0, 2026-12-22)

**Parity on generated fields** (`node scripts/parity.js 30 --land`, six spots each of open, forest, river, hills and marsh; the fixed open field the same day for comparison). Fought win % (over the odds):

| Scenario | Odds | Generated fields | Fixed open field |
|---|---|---|---|
| lone hero | 54 | 67 (+13) | 60 (+6) |
| small | 90 | 100 (+10) | 100 (+10) |
| close | 82 | 97 (+14) | 100 (+18) |
| veterans | 90 | 97 (+7) | 100 (+10) |
| outnumbered | 11 | 7 (−4) | 7 (−4) |

**Draw cost** (`node scripts/bench-browser.js 8 --surfaces field-land-<spot>@40,…`). fps · draw ms · field ms:

| Field | Desktop | Phone 4× |
|---|---|---|
| open_country (fixed) | 60 · 1.27 · 0.36 | 37 · 6.20 · 1.93 |
| river_ford (fixed) | 60 · 1.23 · 0.34 | 36 · 6.28 · 1.90 |
| land open | 60 · 1.30 · 0.37 | 34 · 6.65 · 1.95 |
| land forest | 60 · 1.28 · 0.36 | 32 · 6.67 · 2.00 |
| land edge | 60 · 1.26 · 0.36 | 35 · 6.41 · 1.92 |
| land river | 60 · 1.27 · 0.42 | 35 · 6.45 · 2.22 |
| land hills | 60 · 1.20 · 0.34 | 34 · 6.16 · 1.81 |
| land marsh | 60 · 1.31 · 0.39 | 32 · 6.73 · 2.03 |
| land river @150 | 60 · 1.13 · 0.48 | 29 · 5.93 · 2.61 |

**Fightable:** 2,000 random sites at 40, 100 and 200 and Small (8,000 fields): all pass; the least open to riders was 88%.

## P15-03: what people built, and the rare finds (8.15.0, 2026-12-22)

- Rare finds over 5,000 open fields: within 2 points of the setting (1 in 6).
- Fightable: 2,000 random sites at 40, 100 and 200 and Small, all pass.
- `parity.js 30 --land`: 13, 10, 14, 7 and −4 over the odds, as P15-02.

## P15-04: the field in the town look (8.16.0, 2026-12-22)

`node scripts/bench-browser.js 8 --surfaces field-land-<spot>@40,… --profiles desktop,phone4x` (Weathered, the default). fps · draw ms · field ms:

| Field | Desktop | Phone 4× | Phone 4×, Original |
|---|---|---|---|
| open_country (fixed, the kit) | 60 · 1.28 · 0.38 | 37.4 · 6.12 · 1.89 | — |
| land open | 60 · 1.38 · 0.43 | 31.3 · 6.82 · 2.61 | 39.6 · 4.71 · 1.73 |
| land forest | 60 · 1.42 · 0.44 | 27.1 · 6.88 · 2.57 | 35.5 · 5.20 · 1.86 |
| land edge | 60 · 1.37 · 0.41 | 30.9 · 6.69 · 2.29 | — |
| land river | 60 · 1.43 · 0.51 | 31.3 · 7.37 · 2.71 | 40.5 · 4.75 · 1.87 |
| land marsh | 60 · 1.50 · 0.50 | 27.6 · 7.58 · 2.75 | — |
| land village | 60 · 1.31 · 0.47 | 30.5 · 7.16 · 2.47 | — |
| land river @150 | 60 · 1.18 · 0.53 | 25.6 · 6.10 · 2.72 | — |

With the ground baked into tiles (`--bake`): land open 23.9 fps, land forest 21.5 fps on the phone 4× profile. With the browser's painting forced inside the timing, the ground costs 54 ms a frame baked, 30 ms painted, 23 ms in the kit (land open, phone 4×). So painting is the default.

## P15-T: acceptance (9.0.0, 2026-12-22)

Measured on the P15-T branch (8.17.0 code), with nothing else running during the timings.
- **Speed against P15-00** (`bench-browser.js 8 --surfaces field-land-<spot>@<size>`; fps · draw ms · field ms). Desktop: 60 fps on every field and size, draw 0.85–1.35 ms, the field 0.32–0.52 ms (P15-00: 1.0–1.3 and 0.34–0.40). Phone 4×:

  | Size | Fixed open country | Land: open | Land: river | Land: forest |
  |---|---|---|---|---|
  | 40 | 38.9 · 6.00 · 1.98 | 33.4 · 6.51 · 2.28 | 33.5 · 6.98 · 2.82 | 28.1 · 6.76 · 2.38 |
  | 100 | 38.5 · 4.42 · 1.87 | 36.1 · 4.46 · 1.97 | 34.0 · 5.24 · 2.45 | |
  | 150 | 34.9 · 4.59 · 1.91 | 29.0 · 5.35 · 2.29 | 27.3 · 5.80 · 2.78 | |
  | 200 | 28.1 · 5.36 · 1.85 | 26.1 · 5.76 · 2.20 | 26.1 · 6.20 · 2.89 | |

  A field from the land costs 0.1–1.0 ms more a frame on the phone than the fixed field: the weathered painting and the river. The siege at 60: 23.4 fps on phone 4× (P15-00: 24). Small at 40 (the new `field-land-small-<spot>`): desktop 58.4–58.6 fps from the land against 60 on the fixed grass field (draw 4.1–4.3 ms against 4.0); phone 4× 12.1–12.4 fps against 13.4 (P15-00: 14), the field 2.7–3.7 ms against 1.9. Small was already the slowest field on the phone before Phase 15 (every soldier in view at once); the land adds about a frame in ten. Recorded, not tuned.
- **Parity, 30 seeds** (`parity.js 30 --land`, the new `--small`, and both). Fought win % (over the odds):

  | Scenario | Odds | Land, large | Land, Small | Fixed Small |
  |---|---|---|---|---|
  | lone hero 1v3 | 54 | 67 (+13) | 37 (−17) | 27 (−27) |
  | small 6v6 | 90 | 100 (+10) | 100 (+10) | 100 (+10) |
  | close 7v8 | 82 | 97 (+14) | 97 (+14) | 90 (+8) |
  | veterans 10v10 | 90 | 97 (+7) | 93 (+3) | 100 (+10) |
  | outnumbered 6v11 | 11 | 7 (−4) | 0 (−11) | 0 (−11) |

  On large fields from the land the fights are 8 points over the odds on average: inside the band (5–15 over, B-01 and P12-24 to P12-26), and every fight ended. On Small the lone hero falls short, but less than on the fixed Small field before Phase 15, so nothing was tuned; it stays open, with the outnumbered fight at 0.
- **Prototype G** (`prototype-g.js 10 6`, 9 minutes): every style gets through 10 days on fields from the land. The fighting styles fought 43–53 battles; nobody stuck, every style resumes 6 of 6, no broken invariant, 0.00 forced screens. The slow suite's short Prototype G, the ruler run, the campaign bots (eight seeds, the coast, the test world, 42 quest campaigns), every phase exit and the 2,000-site sweep all pass.
- **The browser suite:** 491 passed, 13 skipped, 2 failed. Both failures are `gear.spec.js:106` "a requirement on the sheet" (desktop and phone), which fails the same way on `main` before this task.
- **Older slow failures, the same on 8.12.0 or 8.13.0, before the fields changed** (each run alone on both):
  - `battle-extras`: the shield wall against crossbows (0% and 0%);
  - `battle-parity`: outnumbered fought 0% against odds of 11%; the siege attack 0% against 18%;
  - `long-run`: ten years of the world, 224 problems (a realm holding over half the land);
  - `prototype-d`: the fort retaken for Hrothmark, not Aurelia;
  - `prototype-f`: the vassal refuses where the test expects him to negotiate.

  `happenings-bots` ran out of time in the full slow run only (several files at once); alone it passes.
