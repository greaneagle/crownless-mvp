# Crownless — Phase 14 plan, the painted look

_Drafted 2026-12-14 at build 7.6.0, from the graphics handoff on `codex/p14-graphics-handover` (6879a42, the Stonebridge art lab) and the owner's answers the same day (D-P14a to D-P14h). The owner called the handoff "a great improvement" and asked for detailed planning. Phase 14 runs **before** the rest of Phase 13 (D-P14g)._

## 1. What the handoff gives

The branch adds only `tools/stonebridge-art/` and a change note. It touches no game file, rule or save. It builds a standalone lab: a copy of the 7.6.0 engine, patched by `engine_adapter.py`, with Stonebridge as the start.

| Piece | What it is | Size |
|---|---|---|
| **Classic Tempera V02 figures** (`runtime/stonebridge-classic-tempera.js`) | The playing figure redrawn: the stock body, big head, short neck, facings and poses kept; feature shapes, steel, cloth, hair and skin get a painted treatment; role palettes | 42 KB |
| **Sprite hair, beards and headwear** (`stonebridge-headgear.js`, `stonebridge-beards.js`) | 15 hairstyles, 7 beard styles and 15 headwear pieces in front, profile and back | 15 KB |
| **Weathered Stonebridge** (`runtime/stonebridge-art.js`) | Worn plaster, mortar, paving, roofs, ruts, stains and clutter over the same buildings, routes, collision and entrances | 8 KB |
| **Painted portraits** (`stonebridge-portrait-rig.js`, `-hair-colour.js`, `-face-features.js`, `-menu-hair.js`, `-reference-face.js`) | A front-facing painted face built from vector studies: aligned to shared bands, warped for eyes, nose, mouth and expression, hair and beard recoloured from the figure's swatch, headwear fitted with ears clipped | 37 KB |
| **Vector records** (`artwork/*.json`) | 10 face studies, the fixed auburn hero, 11 hair, 7 beard and 15 headwear records: SVG path strings in painting order, traced offline | **47.5 MiB** |
| **Workshop** (`stonebridge-workshop.*`) | Generate, alter, zoom and apply a hero; the sprite and the portrait side by side | 31 KB |
| **Pipeline** (`pipeline/*.py`) | Split a sheet, trace a study with Potrace, fit it to the portrait plane | offline only |
| **Guide** (`GRAPHICS-HANDOFF.md`) | The feedback that shaped it, the engine hooks, the appearance contract, loading, a suggested order and acceptance checks | |

Checked in the lab on 2026-12-14: the weathered town reads rougher and more used than the original at the same layout; the V02 figures keep the tabletop silhouettes; the painted portrait is far beyond today's bust. The lab's own checks pass at desktop and phone size, and it requests no raster image.

**What it does not cover.** Only Stonebridge and its people. Battle figures are hooked but not measured. No world map, no UI chrome, no other town, no companion, lord or troop portrait, no saved appearance. The adapter's text patches and the palette swap (`G.story.SPAL`) are shortcuts the handoff itself says to replace.

## 2. Decisions (owner, 2026-12-14)

1. **The art rule (D-P14a, amends D-P10k).** Approved painted studies may be made with any tool offline and traced into vector records. The game still ships and requests no raster image: `tests/assets.test.js` and `art.spec.js` keep guarding that. Source images stay in the local, ignored `art-work/`. AGENTS.md §2 and `docs/ART-STYLE.md` say so.
2. **The old art (D-P14b).** While Phase 14 runs, V02 and Weathered are the default wherever they are built, with a device setting (Settings → Art) to see Original. Original is removed at P14-T, once the owner accepts.
3. **Reach (D-P14c).** Everything: every walkable town and the villages' scenes; battle figures; painted portraits for everyone with a face (the hero, companions, named townsfolk, lords, troop leaders, soldiers' records); the world map and the UI.
4. **Size (D-P14d).** The vector records ship at full detail (about 48 MiB, more with new studies) and load lazily: only when a painted portrait is shown. The street, the battle and the map never fetch one.
5. **Appearance (D-P14e).** The new choices join the saved hero with stable ids, defaults through `sanitize`: hairstyle (15), beard (7), face shape, eyes, nose, mouth, expression and markings. Character creation and Party → Appearance get the controls and a live painted portrait.
6. **New studies (D-P14f).** The agent makes them with the offline tools (`tools/stonebridge-art/pipeline/`) and the owner reviews the finished records in the lab. If no image tool is on the machine, the task stops and asks.
7. **Order (D-P14g).** Phase 14 first; the rest of Phase 13 after 8.0.0 (`docs/PHASE-13-PLAN.md` §6).
8. **Gates (D-P14h).** One owner gate at the end: **M9**, at P14-T. Tasks merge when validated. The owner can always look earlier in the game or the lab.

**Versions.** P14-00 is a patch (7.6.1). P14-01 to P14-12 are minors in merge order (7.7.0 up). P14-T is **8.0.0**.

## 3. Rules for every Phase 14 task

- **Art and gameplay stay apart.** No art task changes a rule, timing, hitbox, layout or save. Two exceptions, each its own task and commit: P14-01 (the saved look) and P14-08 (the creation controls).
- **Render-only proof.** Each figure or battle task shows the simulation is untouched: the same seeds give the same battle results and campaign state with either art setting (a test runs both).
- **No adapter.** The lab's patches become real interfaces in `js/art/`. Variants are explicit arguments, never a swapped palette or a guess from a swatch.
- **Every look in data.** Who wears what (Maren's coif, a troop's helmet) is in data, resolved before the renderer.
- **Caches carry the style.** Every baked frame, bust and portrait key includes the art setting and the new look fields.
- **Performance against P14-00.** Each task reports its surface's frame times and memory against the baseline, desktop and a phone profile.
- **Tests by tier,** as always: `npm test`, lint, the task's browser specs at both sizes; the full browser suite when shared UI changes (P14-02, P14-08, P14-11, P14-T).

## 4. The tasks

Order: P14-00 → P14-01 → then two lanes that can run side by side, their files apart:
- **Figures and portraits:** P14-02 → P14-03 → P14-06 → P14-07 → P14-08 → P14-09 → P14-10.
- **Places:** P14-04 → P14-05 → P14-11 → P14-12.

Then P14-T.

---

### P14-00 · Baseline, the handoff landed, the rule amended (S) — 7.6.1; ✅ Done in 7.6.1

**Outcome.**
- The lab lands on `main` under `tools/stonebridge-art/` as the reference (merge `codex/p14-graphics-handover`, rebased on the current `main`). Its build and browser check still run.
- `docs/ART-STYLE.md` and the asset test follow D-P14a (AGENTS.md §2 already says it, from the planning): traced vector records are allowed; raster images stay forbidden; `tools/stonebridge-art/artwork/*.json` and later `art/vectors/*.json` are named as vector data.
- **A visual baseline** of Original: screenshots of every walkable town, three villages' scenes, the world map at three zooms, Party, Appearance, dialogue, the realm screens, and battles (a skirmish, 100, 200, mounted, a siege). Kept locally, listed in `docs/PHASE-14-VALIDATION.md`.
- **A performance baseline:** battle frame times in `docs/STORYBOOK-INTEGRATION.md`'s scenarios (40, 100, 150, 200), the town's frame time, the map's, and the time to open Party with 40 soldiers. Desktop and a 4× CPU-throttled phone profile.

**Tests.** `tests/assets.test.js` allows the vector folders and still refuses images. Run `npm test` and lint.

**Brief.** Start from the branch's `GRAPHICS-HANDOFF.md`, `tests/assets.test.js`, `scripts/` benchmarks (port 8139), `docs/STORYBOOK-INTEGRATION.md`.

**Done (7.6.1, 2026-12-14).**
- The handoff is merged (`--no-ff`, Codex's commit kept); its note is folded into P14-00's. The lab builds against the current engine and its browser check passes at desktop and phone size.
- `tests/assets.test.js` checks every vector record: JSON with a path silhouette and `[colour, path]` layers only, no embedded image or link, at most 8 MiB a record and 56 MiB in all (47.3 MiB today; raising it is a deliberate change). `docs/ART-STYLE.md` states D-P14a.
- `scripts/screens-storybook.js` gained the missing scenes and `--phase`; 98 screenshots of Original are kept locally in `docs/graphics-demo/p14/p14-00-original/`.
- `scripts/bench-browser.js` gained `phone4x` (the phone with its CPU slowed 4×) and `--surfaces` (town, map, opening Party with 40 soldiers). The numbers are in `docs/PHASE-14-VALIDATION.md`.
- Found for later tasks: villages have no scene of their own (their menu sits over the map, so P14-05's village item belongs to P14-11); the lab draws with `Path2D`, which the engine and its Node tests avoid (`trace()`); the bake cache is one map with a limit per call; the portrait data-URL cache can hold 400 large images.
- `npm test` 1,263 pass; lint clean (the 2 old warnings, the lab's 16 infos); `art.spec.js` 18 pass.

---

### P14-01 · The appearance contract and the art setting (M) — 7.7.0 (data and save, not art); ✅ Done in 7.7.0

**Outcome.**
- **The look** (`js/character.js`, `data/character.js`) gains, with stable ids and defaults through `sanitizeLook`:
  - `hairStyle`: the 15 canonical ids (`short`, `crop`, `side-part`, `fringe`, `receding`, `court-curls`, `long`, `bun`, `braid`, `tied`, `braided-crown`, `half-up`, `waves`, `double-braid`, `bald`). Today's six map onto them.
  - `beardStyle`: `clean`, `stubble`, `moustache`, `short`, `full`, `goatee`, `forked`. Today's `beardKind` maps onto it and is retired.
  - `face`: `shape` (oval, chiseled, round, square, long, tapered), `eyes`, `nose`, `mouth`, `expression`; today's `brow`, `nose` and `mouth` map onto them.
  - `markings`: none or a short list (scar, freckles, weathered).
- `lookSig` includes them; companions', troops' and townsfolk's looks resolve to the same contract (seeded where not set).
- **The art setting** (Settings → Art: Figures Original / Painted, Setting Original / Weathered), kept on the device beside Sharpness, never in the save. One resolver, `G.art.style()`, that every renderer asks.
- Nothing is drawn differently yet: the new fields only map to today's art.

**Save.** The look's new fields, defaults through `sanitize`. Old saves are ignored (D-P10g).

**Tests.** `tests/character.test.js`: every id round-trips, bad ids fall back, `lookSig` changes with each field; `tests/art.test.js` or a new `tests/art-style.test.js`: the resolver and its device key.

**Brief.** Start from `js/character.js` (`sanitizeLook`, `lookSig`, `randomLook`), `data/character.js`, `js/art/figures.js` (`heroFrom`, `lookOf`), the handoff's "Appearance contract". Run `npm test`, lint, `startup.spec.js`, `look.spec.js`.

**Done (7.7.0, 2026-12-14).**
- The look keeps `hairStyle` (15), `beardStyle` (7; `beardKind` is no longer written), `face { shape, eyes, nose, mouth, expression }` and `markings` (up to two of freckles, brow-scar, cheek-scar, beauty-mark, sun-lines), the lab's ids, defaults through `sanitizeLook`; a caller's `beardKind` and today's face numbers are read as their ids. `lookSig` covers every field.
- **Face shapes are eight, not six:** the plan's six plus `heart` and `broad`. The lab draws all eight, and today's "broad" face needs `broad` to come back unchanged.
- **Today's brow became the expression:** stern → `focused`, soft → `easy`, heavy → `grim` (the lab's expressions move the brows). Nose: button, broad, long; mouth: level → `natural`, wide, small → `narrow`. `face.eyes` is the eyes' shape; their colour stays the look's `eyes`.
- `CL.character.originalOf(look)` gives today's art its parts (the lab's fallbacks); a test walks all 81 faces × the four beards × the six cuts there and back. `heroFrom` draws through it and carries the chosen ids as `L.contract`; `G.fig.contractOf(L)` gives anyone's ids (companions, troops, townsfolk, soldiers, seeded eyes).
- The appearance presets (`data/character.js`) are the same ten faces in ids; the beards are style ids. The editor keeps its 81 faces and writes `beardStyle`. Randomise picks among all 15 cuts and 7 beards (drawn as their nearest classic ones until P14-02).
- **Settings → Art:** Figures (Painted, Original) and Places (Weathered, Original), device settings `artFigures` and `artSetting`, defaults painted and weathered (D-P14b), never in the save. `CL.gfx.art.style()` gives `{ figures, setting, key }`; nothing reads it yet.
- Tests: `tests/art-style.test.js` (6) and the updated look tests; `npm test` 1,269 pass; lint clean; the browser specs that touch the look or Settings (startup, look, art, battle-size, battle-zoom, controls, ford, layout, map-camera, packs, text-size, world-map) 172 pass, 12 skipped, at both sizes.

---

### P14-02 · Painted figures in town (M) — 7.8.0; ✅ Done in 7.8.0

**Outcome.**
- `js/art/figures-v02.js` (from `stonebridge-classic-tempera.js`, `-headgear.js`, `-beards.js`): the V02 figure in all four facings, idle and walking, with every hairstyle, beard and headwear piece, the role palettes, and the soft lip transition. It reads the P14-01 look.
- Chosen per figure by `G.art.style()`; Original stays as it is.
- Every person in every walkable town and every village scene: townsfolk, guards, the hero, companions following. Headwear comes from data (`data/town_hubs.js` people get a `look` where they wear something: Maren's coif; Hilde bare-headed). Gender alone never adds a covering.
- The small sprite catalogue (front hair and beard masks) is generated from the records into a small JS data file at build time and committed; the street fetches nothing.

**Tests.** A figure test draws every style, beard and headwear in four facings without error and with the style in the key. `art.spec.js`: the town in both settings, no image request. Positions, collision and the Talk targets are identical in both settings (a test compares them).

**Brief.** Start from `js/art/figures.js`, `js/art/town.js`, the lab's `runtime/` files and `engine_adapter.py` `figures()`. Run `npm test`, lint, `art.spec.js`, `settlement.spec.js`, `look.spec.js`, the full browser suite.

**Done (7.8.0, 2026-12-14).**
- `js/art/figures-v02.js` is the lab's V02 figure (classic-tempera, headgear, beards, face features) as a real interface: `G.fig.figure(ctx, x, y, L, { …pose, art: 'v02', role })` paints the head, hair, beard, headwear, coat cut, costume and cloth, cloak and steel paint over the stock body; with no `art` it draws Original as before. No palette swap and no guessing: the role is an argument (`G.v02.ROLES`), the face, hair and beard come from `G.fig.contractOf`, the colours stay the look's (the realm's tabard, the hero's cloak). That differs from the lab, which recoloured everyone to Stonebridge's palette. Paths go through `G.fig.trace` (no `Path2D`).
- Every walkable town draws its townsfolk, guards, the child at the well and the hero painted when Settings → Art → Figures is Painted (the default), by their painted role (`G.town.PAINTED_ROLE`). `npcs[].look` gives what a person wears (Maren's coif; Hilde bare-headed), for the painted figures only, so Original stays as it was. Names sit 6 px higher in painted. Villages have no scene of their own (P14-00) and the town has no following companions: companions there are townsfolk with their own look, and they are painted too.
- `js/art/sprites-v02.js` (79 KB, made by `node scripts/make-v02-sprites.js`) keeps the front hair and beard masks from the records; a test checks it is current. The street fetches nothing.
- Town figures are drawn live, not baked, so no cache key changes here; the battle's baked frames take the style in P14-03.
- Tests: `tests/art-v02.test.js` (5): every contract id is drawn; every hair style, beard, headwear piece and face in four facings and every role, with no image; the catalogue current; each town walked for 240 frames in both settings gives the same positions, collision, Talk targets and tap targets; the town picks the style by the setting, with Maren's coif. `art.spec.js`: a town in each setting asks for no image and draws in that style. `npm test` 1,274 pass; lint clean (the old 2 warnings, 16 infos); full browser suite 405 of 422, 12 skipped: the 5 failures are `gear` ×2 and `surgeon` (phone), which also fail on `main`, and `archery` and `art`'s tournament bout, which pass alone.
- **Performance** (`bench-browser.js 10 --surfaces town,town-hrothgard`, same machine, same run, Painted vs `--art original`): desktop 60 fps either way, draw 1.81 vs 1.40 ms (Stonebridge) and 1.60 vs 1.21 (Hrothgard); phone 4× 17.8 vs 19.7 fps, draw 10.2 vs 7.8 ms and 8.9 vs 6.7; heap the same (16–18 MB). About +30% of the town's draw time, from the painted heads and hair; recorded, not tuned (a bake of the heads per look is the obvious step if the owner's phone shows it).
- **Open:** the creator, Appearance and the portraits still draw Original, so a crop or a moustache shows painted in town but as its nearest classic in the editor until P14-07 and P14-08. Markings are not drawn on the figure (too small; the portrait will). A chance moustache that Original gave some townsmen without a beard is not in the contract, so the painted figure leaves it out.

---

### P14-03 · Painted figures in battle (M–L) — 7.9.0; ✅ Done in 7.9.0

**Outcome.**
- The battle draws V02 for every unit: foot, mounted riders and their horses, every weapon grip, shields, polearms, bows; attack, block, hit, draw, fall and routing poses.
- Baked frames (`js/art/battle.js` `baked`) carry the style in their key; a big battle's action frames are baked too.
- Tournaments, sieges and the practice yard use the same.
- **Performance:** within 10% of the P14-00 baseline's frame time in every scenario on both profiles, or the task records what costs more and the owner decides at M9.

**Tests.** The render-only proof: `battle-timing`, `battle-parity`'s short seeds and a battle test give identical results with either setting. `battle.spec.js`, `battle-size.spec.js`, `art.spec.js`.

**Brief.** Start from `js/art/battle.js`, `js/art/figures.js` `mounted`, the lab's battle hook. Benchmarks on port 8139.

**Done (7.9.0, 2026-12-14).**
- Every unit in a battle is the painted figure when Settings → Art → Figures is Painted: the hero, companions, soldiers on foot and mounted (the horse stays the stock one, as in the lab), lords in person, tournament fighters, archers with the bow drawn, every weapon grip, shield and polearm, and the blow, guard, struck, shot, stagger, routing and fallen poses. Each unit's painted role comes from the unit (`paintedRole`: the hero; a lord as a sergeant; a tabard as a guard; anyone else local). Tournaments, sieges and the practice yard draw through the same code.
- Every baked frame's key begins with the style (`u:v02|…`, `u:o|…`; the fallen's `f:` too). A big battle already baked its action frames (P11-00); they carry the style the same way.
- **The cache found at P14-00 is fixed:** `G.cached` takes a pool; the battle's frames, fallen and trees keep their own ('battle', 3,000), the towns' and map's the shared one (400). `cacheStats()` gives each pool's size.
- **Render-only proof** (`tests/art-battle-v02.test.js`): a field battle with riders and archers, a siege of 30 and a tournament bout, each played to its end undrawn, drawn painted every frame and drawn original every frame, end the same: every unit's life, health and place, the result and the timing report. `battle-timing` and the other battle tests simulate without drawing and pass unchanged.
- **Performance** (the P14-00 command, `bench-browser.js 15 --sizes 40,100,150,200 --profiles desktop,phone4x --sharpness balanced --scenarios mixed,mounted,siege`, Painted and `--art original` the same day; `docs/PHASE-14-VALIDATION.md`): desktop 60 fps everywhere, drawing +0–0.3 ms. Phone 4×, against the P14-00 baseline, within 10% in every row (the worst a siege of 40: 37 fps against 41). Against the same day's Original, sizes 100–200 are within 0–8%; size 40 costs 5–13% in frame time (mixed 37 vs 41 fps, siege 37 vs 42), where the fighting soldiers are drawn live with their painted heads. Recorded for M9, not tuned; the step if it matters is baking the painted head per look and facing.
- Tests: `tests/art-battle-v02.test.js` (5); the fake contexts in `art-battle`, `art-gear`, `art` and `storybook` tests gained `createLinearGradient`. `npm test` 1,279 pass; lint clean (the old 2 warnings, 16 infos). `battle`, `battle-size`, `battle-zoom`, `art`, `tourney`, `siege` specs at both sizes: 59 pass, 2 skipped, 1 fails: `art.spec`'s tournament-bout test on phone, which fails on `main` too (the entry needs Riding 7 that day).
- **Open:** the Art gallery (Debug), the map's parties and the portraits stay original until P14-11, P14-07 and P14-12.

---

### P14-04 · Weathered materials (M) — 7.10.0

**Outcome.**
- The weathered palette and material painters (from `runtime/stonebridge-art.js`) move into `js/art/story.js` and `js/art/town.js` as an explicit variant: ground, paving, mortar, plaster, timber, stone, slate, tile, thatch, roof wear, ruts and stains, each its own function.
- Wear in broad bands first, then seeded small marks, so it reads on a phone.
- Stonebridge fully weathered, matching the lab, with the same buildings, routes, collision and entrances.
- No palette swap: every call names its variant.

**Tests.** Stonebridge's interactable positions and collision identical in both settings; `art.spec.js` the town at phone size in both settings; screenshots against the baseline in the validation doc.

**Brief.** Start from `js/art/story.js` (`SPAL`, the stamps), `js/art/town.js`, the lab's `town_renderer` and `story_renderer` patches.

**Done (7.13.0, 2026-12-15).**
- **The variant, named** (`js/art/story.js`): `WEATHERED`, the lab's palette as its own object beside `SPAL`, and `palOf(variant)`. Every painter that draws a place takes a trailing `variant` ('weathered' or 'original'): `building` (from `b.variant`), `tower`, `masonry`, `window4`, `door`, `cover`, `barrel`, `crate`, `well`, `stall`, `bush`, `plaza`, `paving`. Nothing is swapped; the original palette never changes (a test checks it), and every original call draws as before.
- **The materials, each its own painter:** `wornCourses` (tile, slate and shingle in uneven courses), `wornThatch`, `roofWear` (moss and lichen), `wornPlaster` (fallen patches and damp streaks), `wornStone` (rough blocks in masonry and paving, the mortar showing), `wornCloth` (a faded awning), `wornTree` (the lab's bare tree, a still stamp). The weathered walls, roofs, door and awning colours are `WEATHERED_BUILDING`.
- **The ground** (`js/art/town.js`): `weatheredGround` draws the storybook ground in the weathered palette, then broad wear first (`wearBands`: a darker trodden middle to each road, dusty sides, a worn ring round the square, wide soft mottles in the grass), then the lab's small marks: `stains`, `ruts`, `puddles`, `verges` (loose stones and grass on the road edges). Barrels, crates and grass at the inn's and the hall's fronts (`frontDressing`).
- **Stonebridge's dressing is data** (`data/town_hubs.js` `weathered`: its seed, its meadow's base, its puddles), drawing only. `G.town.variantOf(hub)`: 'weathered' when Settings → Art (Places) says so and the town has the dressing, else 'original'. Only Stonebridge has it until P14-05. Every stamp's cache key carries the variant (`:w`).
- **Unchanged:** the hub's geometry (the 5.11 fingerprint test still passes), collision, entrances, people and talk. The Places setting (from P14-01) switches it live, apart from the Figures setting.
- **Measured** (the town's draw, `G.town.draw`, 60 warm calls; and one cold call, a fresh bake): desktop 5.08 ms warm and 19 ms cold (Original), 4.64 ms and 32 ms (Weathered); a phone profile (812×375 at 3×, CPU throttled 4×) 27.95 and 97 ms (Original), 25.22 and 173 ms (Weathered). The warm frame is no dearer (the still trees are stamped); the bake on entering the town costs more, once.

---

### P14-05 · Every walkable town and the villages (M–L) — 7.11.0

**Outcome.**
- The dressing's seeds and placement rules become reusable from hub data: every capital and free city weathered, with materials by culture (Hrothmark timber and thatch, Vessaro tile and plaster, and so on, from `data/town_hubs.js` and the culture sets).
- The villages' menu scenes weathered.
- Dressing is drawing only. Anything a player could touch needs its own task.

**Tests.** For every hub: positions, collision and entrances identical in both settings; `settlement.spec.js` and `art.spec.js` over every hub at both sizes.

**Brief.** Start from P14-04's functions, `data/town_hubs.js`, `js/art/town.js`.

**Done (7.14.0, 2026-12-16).**
- **Every walkable town is weathered** (the eight hubs: Stonebridge, Eastwatch, Hrothgard, Vessara, Merrow, Gullhaven, Harrowgate, Calder), each from its own data: `weathered: { seed, ground, puddles }` in `data/town_hubs.js`. `puddles` is a list of spots (Stonebridge's, from the lab) or a count: `G.town.puddleSpots` places that many on the town's roads and paving by its seed, off the square and the water, clear of every footprint and of each other.
- **Materials by culture** (`js/art/story.js` `WEATHERED_CULTURES`): a weathered set of walls, roofs, door and awning for each culture: Valedorn's is Stonebridge's (unchanged), Aurelian aged whitewash and tile, Hrothmark dark timber, shingle and turf, Vessaro sun-bleached ochre and tile, the border's thatch and plaster, Ostrand sea-grey stone and slate, Saltreach salt-white with slate. A building with its town's own colours (`colors` in the data) keeps them, dulled toward old dirt (`soil`), never replaced. The market stall's cloth is each culture's colour, faded.
- **The wear stays off the water** and off the piers' and bridges' planks (a clip round the wear passes), so Vessara's quay, Merrow's bridge and the harbours stay clean.
- **The villages:** they have no scene of their own (their menu sits over the world map, found by P14-00), so their weathered look belongs with the map's places in P14-11. Nothing here.
- **Unchanged:** every hub's geometry (the 5.11 fingerprint test), collision, entrances, people and talk, in both settings (tests below).
- **Measured** (`G.town.draw`, warm: 30 calls, cold: one call at a fresh scale): desktop warm 0.9–5.2 ms in either setting, the weathered no dearer; cold 10–24 ms (Original), 21–34 ms (Weathered). Phone profile (812×375 at 3×, CPU 4×): warm 5–29 ms either way; cold 60–124 ms (Original), 116–187 ms (Weathered, Merrow the most). The bake on entering a town costs more, once, as in P14-04.
- **Found, not fixed** (outside the task): on a phone, the tap-walk to Vessara's innkeeper stops short at the inn's corner and the talk never opens, the same in both Places settings. `settlement.spec.js` marks that one case `fixme`. (Mended in 9.17.1, FIX-WALK.)

---

### P14-06 · The portrait engine and loading (L) — 7.12.0; ✅ Done in 7.10.0

**Outcome.**
- `js/art/portrait/` (from the lab's rig, hair colour, face features, menu hair and reference face): the painted portrait of any P14-01 look in a given context (menu, dialogue, list), with a headwear policy.
- **The records** move to `art/vectors/` (faces, hair, beard, headwear), served as they are (D-P14d), with an id index generated at build time.
- **Loading:** a record is fetched the first time a painted surface needs it; requests in flight are shared; a failure leaves today's bust and retries on the next open. A settle event redraws only the portraits waiting for it.
- **Caches, bounded:** base face canvases (16), compiled paths, and final portraits keyed by look, context, headwear, size and device scale; a cap on loaded records with least-recently-used eviction, measured on the phone profile.
- The street, the battle and the map make **zero** record requests (a test).

**Tests.** Node: the loader's sharing, failure and eviction with a fake fetch. Browser: first open fetches, the second reuses; offline falls back to the bust; no image request.

**Brief.** Start from the lab's `artwork-loader.js` and `stonebridge-portrait-rig.js`, `js/art/ui.js` `portrait`. Measure the first-open latency and memory on the phone profile and record them.

**Done (7.10.0, 2026-12-14; merged third in the lane, so 7.10.0, not the plan's 7.12.0).**
- `js/art/portrait/`: `loader.js` (`G.vectors`), `hair.js` (the lab's hair colour and the hair drawn in code), `rig.js` (`G.portrait`: the lab's rig, the beards' portrait half and the reference face), and `index.js`, the records' id index with each file's size, made by `node scripts/make-vector-index.js` and checked by a test.
- **The portrait of any look:** the face study by sex, age and role (else by the face's shape), in the look's skin and eyes, fitted and warped for the contract's shape, eyes, nose, mouth and expression; the beard's studies (stubble painted in code); the hair's study, the short cut from the reference hero, or waves and the double braid drawn in code; up to two markings; headwear by a policy: `worn` (the look's own helmet or hat, from data) or `bare` (a crown stays). Unlike the lab, no covering is added by role or gender, and the role is an argument. Contexts: `menu`, `dialogue`, `list` (the face close).
- `G.portrait.draw(ctx, x, y, w, L, opts)` is `G.ui.portrait`'s painted twin: the painted face on the realm's backdrop when its records are in, the bust otherwise; `canvas` and `url` give a finished portrait or null while loading. Nothing in the game calls them yet: the hero's portrait is P14-07, everyone's P14-10.
- **The records moved** to `art/vectors/` (git renames; the lab's build, pipeline, README and the asset test follow). Deployed as they are.
- **Loading:** a record is fetched the first time a portrait asks; requests in flight are shared; a failure leaves the bust and is asked for again on a later open (after 5 s, so the redraw on settling never loops); when the last request ends, only the callers waiting are called, once, then a `crownless-portraits-settled` event.
- **Caches, bounded:** loaded records 16 MB of files and 24 records, least recently used first, never one asked for since the last settle (a portrait waiting for its other parts keeps them), what is compiled from a record dropped with it; face bases 16; compiled code-drawn paths 600; finished portraits 24 MB of pixels, keyed by the whole look, context, headwear, role, size and device scale; `ui.js`'s data URLs now 400 and 24 MB of text (it held 400 of any size).
- **The warp's seams:** the lab's fixed overlap between triangles shows a grid at portrait sizes; the overlap now follows the scale, over an underlay of the same warp row by row. None visible at 180 px or full size.
- **Measured** (headless Chromium, a 192 px portrait, three different looks): desktop first open 280–310 ms, phone 4× 1.4–1.8 s (fetch, parse and paint of four records); a second open from the cache 0.1 ms; a new size from loaded records 40 ms desktop, about 200 ms phone 4×. JS heap about +8 MB for 11 MB of records (CDP `Runtime.getHeapUsage` after a collection); the finished portraits 5 MB of pixels at the phone's scale 3, three face bases 7.6 MB.
- Tests: `tests/portrait.test.js` (6): the index; one request per record, shared, callers once; a failure, no loop, a later retry; the budget, recency and the wanted batch; the plan's parts, headwear policy, studies, no covering by role or gender, every game look's records exist; the caches bounded. `tests/browser/portrait.spec.js` (3, both sizes): the street, a battle and the map ask for no record; the first open fetches exactly its four records and the second none; offline, the bust and no error, a later open loads. `npm test` 1,285 pass; lint clean (the old 2 warnings, 16 infos); `art`, `startup` and `portrait` specs 50 pass.
- **The lab** now builds against 7.7.0 (`--engine`, README): its hooks match the engine before P14-02. Built and its browser check passed at desktop and landscape phone, with the records from `art/vectors/`.
- **Open:** a screen that asks for many different portraits at once (Party's 40 soldiers, P14-10) holds all their records until they settle, past the 16 MB budget for that moment; P14-10 measures it.

---

### P14-07 · The hero's painted portrait (M) — 7.13.0

**Outcome.**
- The hero's portrait in Party, dialogue (as the speaker's partner), the Journal and the sheet is painted when the setting says so, the bust otherwise.
- The Appearance gear toggle shows the same face with or without headwear.
- Identity holds: the lab's seed 9728740 (braided crown, blond, goatee) reads as the same person in street, battle, menu and dialogue.

**Tests.** Browser: open Party, Appearance and a conversation; the painted portrait appears after the load; back in the street the hero is unchanged.

**Brief.** Start from `js/art/ui.js`, `js/ui.js` (Party, the sheet), the lab's `menus()` patch.

**Done (7.11.0, 2026-12-14; merged fourth in the lane, so 7.11.0, not the plan's 7.13.0).**
- `G.ui.heroPortrait(ctx, x, y, w, L, { headwear, context, onSettle })` (`js/art/ui.js`): by Settings → Art, the painted face in the hero's role (`G.portrait.draw`, the bust while its records load) or the bust; it says what it drew.
- `js/ui.js`: one helper draws a portrait into a canvas and, when its records are still loading, redraws only that canvas once they settle, if it is still on screen (`data-portrait`: painted, loading, error or bust, a test hook). Used by Party's sheet (the kit's helmet worn, as before), Appearance on the sheet (Show my gear: the same face, the helmet worn or bare), a conversation (the hero bare-headed, floated across from the speaker's portrait, `#talkHero`) and the Journal (the hero beside "Where you stand", which stays first, P12-22).
- **The creator keeps the bust** (it shares the Appearance editor): painting it would fetch records at the start of every game, and creation's painted preview is P14-08.
- **Identity:** the lab's seed 9728740 (braided crown, blond, goatee) shows the same face in the sheet, Appearance, dialogue and the Journal; the street's painted figure is unchanged (its look signature before and after).
- Tests: `tests/browser/hero-portrait.spec.js` (2, both sizes): Party, Appearance with the gear toggle (a nasal helm with the hero's plume worn, none bare, the same face study, the bare face restored exactly), a conversation and the Journal paint the hero after the load; the street keeps the same hero and asks for no record; Figures Original keeps the bust everywhere and asks for none. `npm test` 1,285 pass; lint clean (the old 2 warnings, 16 infos); the hero-portrait, portrait, layout, art, look, startup, text-size and opening specs 106 pass, 5 skipped; the art tournament test fails as on `main` (the entry needs Riding 7); `text-size` failed 3 tests once under the full parallel load and passes 17 of 17 alone.
- Screenshots (local): `docs/graphics-demo/p14/p14-07/` (desktop and phone, Painted and Original).
- **Open:** the speaker across from the hero is still the bust until P14-10; Appearance's figure beside the face stays original until P14-08.

---

### P14-08 · Creation and Appearance controls (M) — 7.14.0 (UI, not art)

**Outcome.**
- Character creation and Party → Appearance offer the P14-01 choices: hairstyle, beard, face shape, eyes, nose, mouth, expression, markings, beside the existing skin, hair, eye and cloth colours, with the V02 figure and the painted portrait side by side, live.
- Phone layout at every text size; the existing Randomize covers the new fields.

**Tests.** `startup.spec.js` and `look.spec.js` at both sizes; `layout.spec.js`; the full browser suite.

**Brief.** Start from `js/ui.js` (creation, `lookEditor`), `index.html` `#lookEditor`, the lab's workshop for the controls.

**Done (7.12.0, 2026-12-14; merged fifth in the lane, so 7.12.0, not the plan's 7.14.0).**
- **The choices** (`data/character.js` `appearance`): all 15 hair styles and 7 beards, named; `faceParts`, a row each for the face's shape (8), eyes (6), nose (6), mouth (5) and expression (10); `markings` (5). A test checks they list every id of the contract once, each with a name.
- **The editor** (`js/ui.js` `lookEditor`, the creator's and Appearance's): the named faces stay as quick picks (and Other through the 81), then the face's rows, the markings (up to two, on and off; when two are chosen the rest are disabled with a reason), then the colours, hair style and beard as before. A choice whose words another row also uses is named with its row for the screen reader ("Nose: Long", as the colours are "Hair: Red"); the visible words stay short. Every row has an id (`look-shape`, `sheetlook-markings`, …).
- **Side by side, live:** the painted portrait and the V02 figure (`art: 'v02', role: 'hero'`) by Settings → Art, or the bust and the original figure; each choice redraws both. The creator's preview now paints (P14-07 kept it on the bust), so a new game fetches the records of the face it begins with; the street, battle and map still fetch none (the P14-02 and P14-06 tests now count from the street).
- **Randomise** (`CL.character.randomLook`): every hair style (a woman's without bald or receding, as before) and beard (a woman none, as before), every part of the face, and no marking half the time, one most of the rest, two now and then. A test of 600 draws reaches every id and 0, 1 and 2 markings, each look valid.
- **A fix in P14-06's engine:** `G.portrait.draw` said 'loading' after a recent failed download when the records were in the index, so a caller waiting to redraw waited for ever. It now reports what the loader found: 'loading' only with a request in flight, 'error' otherwise (the bust stays; a later open asks again after the retry delay). The offline test now accepts the error at once (the creator may have asked first).
- Tests: `tests/character.test.js` (+2: the choices, Randomise); `tests/browser/look.spec.js` (+1, both sizes: every row and its count in the creator; the lab's seed 9728740 and a full face chosen, two markings and the third disabled; the painted portrait and V02 figure in the preview; Randomise changes only the look; Reset; kept and saved after Begin; Appearance on the sheet changes the expression and a marking, the sheet's portrait follows). `npm test` 1,287 pass; lint clean (the old 2 warnings, 16 infos); the full browser suite 415 passed, 12 skipped, 7 failed: the gear ×2, surgeon and art tournament tests that fail on `main` too, the P14-02 town test (fixed above: it counted the creator's records; passes), and `text-size` larger on desktop once (passes alone with the art spec, 38 of 39 with the tournament test the one).
- Screenshots (local): `docs/graphics-demo/p14/p14-08/` (desktop, phone, a 667×375 phone at Larger, Original).
- **Open:** the named faces still map to the original art's 81; a face built part by part selects none of them (as Randomise's could before).

---

### P14-09 · New studies for regional coverage (L) — 7.15.0 (art data)

**Outcome.** The agent makes new studies with the offline pipeline (D-P14f), each traced and fitted like the handoff's:
- **Faces:** more feminine, older and younger faces, and enough variety that a list of 20 soldiers does not repeat; at least two per culture.
- **Headwear:** every troop helmet and cap in `data/troops.js` and the culture sets, lords' circlets, a crown.
- **Hair and beards:** the cultures' common cuts not yet covered.

Each batch is shown in the lab (front, profile, back for the sprite) and listed in `artwork/CATALOGUE.md` with its source and checksum; the source images stay in `art-work/`. The owner reviews them at M9 (or earlier if they wish).

**Tests.** Every record parses and fits; the id index covers every look the game can produce (a test walks the troops, companions and townsfolk).

**Brief.** Start from `tools/stonebridge-art/pipeline/README.md`. If no image tool is available, stop and ask the owner.

**Done (7.17.0, 2026-12-18; merged after P14-11 and -12, so 7.17.0, not the plan's 7.15.0).**
- **The way changed:** after the first culture face (2026-12-14) the owner chose modular faces over 18 whole culture faces (`tools/stonebridge-art/pipeline/P14-09-MODULAR-FACES.md`): head plates, and eyes, noses and mouths that swap on them. Claude has no image tool, so ChatGPT painted the pictures (15 in all, `P14-09-REQUESTS.md`) and Claude traced, fitted and wired them (`modular_face.py`, `accessory.py`). The pictures stay in the local, ignored `art-work/p14-09/`; their prompts and checksums are in `tools/stonebridge-art/pipeline/P14-09-SOURCES.md`.
- **Four heads:** a woman (`heads/oval`, and `heads/square` fitted from it), a man, an old woman and an old man. A look takes the head of its sex; an elder or grey hair takes the old one.
- **Their parts:** the woman has every eye, nose and mouth id the contract has; the man and each old head two sets of their own (`<base>-<id>`). An id a head has no part for takes its default part, shaped by the warp.
- **Face shapes from code:** the cheekbones, the jaw's corner, the chin and the neck move on any plate (`SHAPE_JAW`, `jawAt` in `rig.js`); the eyes, nose and mouth stay. All eight shapes read apart at 110 px with no more records.
- **Eye colour:** a part's irises take the look's eye colour, light and dark from the paint, and stop at the lid.
- **New pieces:** `hair/waves`, `hair/double-braid` (both replace the hair drawn in code in every painted portrait, today's included), `gear/circlet` and `gear/veil-circlet` (a lady's circlet over a veil that hides the hair; under a helmet only its band shows). The V02 figure and the original figures draw the circlet and the veil's band too. Nobody wears them until P14-10.
- **Both renderers:** every part id is a contract id with a V02 counterpart (a test); V02's relaxed mouth is now a level closed line and every V02 mouth has a lip body.
- **Smaller records:** points are now steps from the last point (`compact_paths.py`): the same 51 records went from 53.0 to 32.8 MiB. Now 86 records, 43.7 MiB (the cap 56).
- **Still opt-in:** the game's portraits are the whole studies (`G.portrait.faces` is `'studies'`); `tools/modular-faces.html` shows every head, part, shape and piece. Making modular the default is the owner's call (P14-10 or M9).
- **Culture as a leaning:** troops and townsfolk carry their realm's culture, and their seeded face leans toward its ids; every id stays possible.
- **Open:** the man's and old heads' other ids are their default parts, warped; the veil's lower edge is a straight cut; the outcome's 20 different soldiers is P14-10's test.

---

### P14-10 · Portraits for everyone (L) — 7.16.0

**Outcome.**
- Painted portraits for companions (Mara, Sigrun, Iacopo, Livia), the story's cast (giver, witness, driver, elders, the caravan master, agents), named townsfolk, lords and ladies (Realm, houses, dialogue), and soldiers' records (their seeded `portrait` id mapped to a look).
- Lists (Party's troops, the realm's lords) use small cached portraits; a long list draws its visible rows first.
- Every face in a list of 20 soldiers is different.

**Tests.** Browser: Party with 40 soldiers, the Realm screen, a lord's dialogue; time to open each against P14-00's baseline.

**Brief.** Start from `js/art/ui.js` (`soldierLook`, `portrait`), `js/ui.js` lists, `js/nobles.js` and `js/houses.js` looks.

**Done (7.18.0, 2026-12-18; merged last in its lane, so 7.18.0, not the plan's 7.16.0).**
- **One way to show anyone:** `G.ui.portraitFor(L, size, { role, headwear, context })` gives the painted face (P14-06's engine) when Settings → Art → Figures is Painted and its records are in, the bust otherwise; `faceImg` in `js/ui.js` puts it in an image and repaints it once the records come. Original draws the busts as before and asks for nothing.
- **Who:** soldiers in Party's list and on their card, companions, lords and ladies (the Realm screen's lords and the Ask card, which now shows whom you ask), and whoever you talk to: the story's cast, townsfolk and companions. Each speaker takes the painted role of their street role (`speakerRole`: an innkeeper, an elder, a merchant); a line your town's own elder speaks shows the elder (portrait only: the story's data, which also drives the streets' menus, is unchanged).
- **Lists:** a row asks for its painted face only when it comes into view (an `IntersectionObserver`), a few paintings a frame; until then, the bust. Party's 40 soldiers hold 10 records (9.4 of the loader's 10 MB) and 26 finished portraits (0.5 MB on the desktop, 4.3 MB at a phone's scale, of 24): P14-06's open item, measured.
- **Lords' headwear:** a ruler the crown, every other lord a circlet, a lady sometimes the veil circlet (P14-09's pieces, now worn). The original busts show the band too.
- **Soldiers' faces** lean toward their own culture's ids (P14-09), else their troop's.
- **Different faces:** a company of 20 soldiers has 20 different painted faces (a Node test by plan, a browser test by pixels).
- **Measured:** opening Party with 40 soldiers costs the same as 7.17.0 (desktop 146 / 31 ms cold / warm against 140 / 34; the throttled phone 919 / 139 against 902 / 140). P14-00's baseline (90 / 32, 489 / 133) came before the hero's painted portrait (P14-07), which the cold open now includes.
- **Open:** soldiers and lords take the whole studies; modular faces stay opt-in until the owner chooses (M9).

---

### P14-11 · The world map (M–L) — 7.17.0

**Outcome.**
- The map in the weathered look: terrain, roads, rivers, forests and hills; towns, forts and villages; the party miniatures in V02 at their scale; night and the fog of sight.
- Readability first: roads, borders and marks (the gold ring, the edge arrow) as clear as before at every zoom on a phone.
- Map scale, hitboxes and the travel rules untouched.

**Tests.** `world-map.spec.js`, `map-camera.spec.js`, `art.spec.js`; the map's frame time against the baseline.

**Brief.** Start from `js/art/worldmap.js`, `js/mapview.js`. Make a concept in the lab first, then build it.

**Done (7.15.0, 2026-12-17).**
- **The weathered land** (`js/art/worldmap.js`): `WORN`, a palette of the map's own beside the original's, and `palOf(variant)`; `variantOf()` is Settings → Art (Places). The variant is an argument, never a swapped palette. Dry grass with worn patches, flecks and tufts (`landWear`); roads with broken ruts and loose stones, their edges clean (`roadWear`); slow ripples in the rivers; the woods' floor broken up along its edge, its trees dulled (`G.tree` takes a variant); worn strokes on the hills, cracks and scree on the mountains; trampled fields.
- **The places:** towns and villages in their culture's weathered materials (P14-05's `materialsOf`), forts in old stone, patched tents at the camps. The kit's `cityWall`, `tower`, `fence` and `wagon` take a palette, the kit's own by default.
- **The villages** have no scene of their own: their menu sits over this map, so they are weathered with it (P14-05's open item).
- **The party miniatures** are the painted figures (V02) at the same scale, by the Figures setting, apart from Places: the hero, soldiers in a side's tabard as guards, lords as sergeants, the caravan's merchant. Banners, rings, badges, labels, the gold ring, the edge arrow and the fog are untouched.
- **Readability first:** the grass is lighter than a town's, as the fog lies over most of the map, and a road stands out from it at least as much as the original's, far out and close in (a Node test measures it).
- **Unchanged:** scale, anchors, tap targets, sight and travel. Original draws as before: the whole terrain, every settlement, both sites and every party kind (78 drawings) match 7.14.0 pixel for pixel.
- **Caches carry the style;** the renderer keeps one look's terrain layers at a time (they are large) and redraws them when Places changes.
- **The concept** was the first build itself, seen beside Original at every zoom behind the Places setting, not a separate page in the lab: the lab has no map. One tuning pass followed (lighter grass and roads).
- **Measured:** the map's frame costs the same in either look, desktop and phone; the land's one-off bake takes about twice as long (below, `docs/PHASE-14-VALIDATION.md`).

---

### P14-12 · The UI (M) — 7.18.0

**Outcome.**
- Panels, buttons, cards and the HUD in the weathered look: colours, borders and textures in CSS and canvas, never images.
- Layout, sizes, touch targets and text sizes untouched (`layout.spec.js` stays green as it is).

**Tests.** `layout.spec.js`, `text-size.spec.js`, `art.spec.js`; the full browser suite.

**Brief.** Start from `style.css`, `js/art/ui.js`, `docs/ART-STYLE.md`.

**Done (7.16.0, 2026-12-17).**
- **The look:** the approved navy and gold (D-P11m), gone old. Panels of faded slate hide, stained and scuffed, darker toward the edges, with two brass studs; a tarnished rim, rubbed unevenly; buttons of worn painted board, each with its own stretch of grain; rusty wine for ATTACK and the open tab; cards and fields sunk into the panel.
- **It follows Settings → Art → Places**, not a setting of its own; the note under Places says so. `CL.settings.apply` calls `G.ui.applyLook`, which sets `data-ui` on the page.
- **The CSS is one block at the end of `style.css`**, every rule under `:where(:root[data-ui="weathered"])`. It sets only colours, backgrounds and shadows. `:where()` adds no weight, so the rules for chosen, warned and pointed-at things still win.
- **The textures** are two tiles the art kit draws on a canvas once (`hideTile`, `boardTile`), handed to the CSS as variables that hold a blob's short address. No image file. (The first build put the pictures' own text in the variables. Every element inherits them, so a style pass went from 0.6 to 64 ms and the browser suite slowed by half; a test now keeps them short.)
- **On the canvas** (`G.ui.chrome`, `G.ui.frame`): the frames of the minimap, the tactical map and Prepare, the approaching banners, the pause veil and a town's labels. Colours that tell you something (sides, divisions, threats, quests) are the same in both looks.
- **Unchanged:** layout, sizes, touch targets, text sizes, and Original.
- **Measured** (`docs/PHASE-14-VALIDATION.md`): canvas frames cost the same as 7.15.0; scrolling a menu is about 5% slower on the throttled phone profile; the textures take 14 ms once at start-up on the desktop and 64 ms on that profile.

---

### P14-T · Acceptance (M) — 8.0.0, milestone M9; ✅ Done in 8.0.0 (M9 deferred)

**Outcome.**
- The handoff's acceptance checks across the whole game (`docs/PHASE-14-VALIDATION.md`): the two settings independent until removal; all four facings and every pose; identity across street, battle, menu and dialogue; colour at five complexions; features and expressions; headwear; loading on a phone, cold and warm.
- Performance against P14-00 on every surface.
- The render-only proof over the slow suites that touch battle (`battle-parity` short, `campaign-bots`).
- **M9, the owner's art gate**, written in `docs/PENDING-CHECKS.md`: the whole game on desktop and phone.
- **After the owner accepts:** Original and the Settings → Art switch are removed, `docs/ART-STYLE.md` rewritten for the painted look, the Art gallery updated. The removal is the last commit before the merge.

**Tests.** The full browser suite; slow suites as above.

**Done (8.0.0, 2026-12-18; M9 deferred to the owner's checks at the end, by the owner's direction of 2026-12-18).**
- **The acceptance checks** are each guarded by a test (`docs/PHASE-14-VALIDATION.md`, P14-T): a new `tests/browser/p14-acceptance.spec.js` checks the two Art settings in all four pairs, one hero and one companion across the street, a battle, the menus and a conversation, five complexions in order, every expression its own, and a portrait cold (281–322 ms) then warm (4 ms); facings, poses and headwear were already covered by the tasks' own tests.
- **The render-only proof:** `node scripts/render-only.js` runs the parity fights, a siege, the eight campaign bots and Prototype G once per art setting (`CROWNLESS_ART` in the test loader) and finds identical results.
- **Performance against P14-00:** desktop 60 fps on every surface. On the throttled phone, sieges and mixed battles match Original; a mounted fight of 40 is 19–22% slower painted (live painted heads), listed for M9 with its fix (bake the heads).
- **Waits for the owner's M9:** removing Original and the switch, `docs/ART-STYLE.md` rewritten, the Art gallery updated (listed in `docs/PENDING-CHECKS.md`).

## 5. Risks

- **Size on a phone.** 48 MiB of records, more after P14-09. The cap and eviction (P14-06) keep memory bounded; the first open of a new face costs a fetch. Measured, not guessed.
- **Battle performance.** V02 costs more per figure. Baked frames carry most of it; P14-03's 10% budget is the check.
- **Repetition.** Ten face studies across hundreds of soldiers. P14-09 adds studies; the warps add variety; the test for 20 different faces guards it.
- **Two art paths at once.** Until P14-T, every change is drawn twice. The removal is planned, not left open.
- **Study production.** P14-09 depends on image tools on the machine; if they are missing it stops and asks.

## 6. Not in Phase 14

No gameplay change, no new interactable in towns, no new animation timings, no rebalancing. The narrative (the rest of Phase 13) waits for 8.0.0.

## 7. After Phase 14: P14-FIXES (8.11.0)

The Stonebridge demo's fixes, brought into the game (Codex, merged 2026-12-21). Validation in `docs/PHASE-14-VALIDATION.md`.

### In the game

- **Debug → Inspect characters** enables **Browse characters** and adds **Inspect appearance** to conversations throughout the game. Search the browser by name, role or town, or filter by group. It covers the hero, companions, the company and its detachments, nobles, townspeople, story speakers, instructors and individual units in the current battle. Battle entries use each spawned unit's battle look and equipment. World parties that are just troop counts get individual entries when their units spawn.
- The inspector reuses the appearance editor with the character's own starting look and headwear. It supports pose facing, face features, hairstyle, beard, colours, markings, headwear and attachment fit. Reset restores the opening look. Closing discards the preview. In battle, opening the browser pauses the fight and closing it restores the prior pause state. The toggle lasts until reload, and changing a preview never updates a character or writes a save.
- **Debug → Menu portraits** compares Painted, Modular painted and Code-drawn. Painted remains the default. The inspector can select its own style without changing the rest of the game. The existing Original figures setting still uses the original busts in ordinary menus.
- Conversation portraits use the speaker's worn gear. Conversations reached from a settlement menu use the street identity when they correspond to a street character. Painted dialogue portraits also honour explicit street headwear such as Maren's coif. The hero keeps the existing bare-headed framing in dialogue. Delayed vector loads cannot overwrite a newer speaker's image.

### Renderer changes

| Surface | Implementation |
| --- | --- |
| Painted portraits | `js/art/portrait/rig.js` uses broader value groups on skin, hair and cloth and retains finer details in the eyes. `art/vectors/` continues to supply the traced studies. |
| Modular painted portraits | The existing clean heads and separately painted eye, nose and mouth records remain available. Exact pieces and their existing fallbacks keep the production selection rules. |
| Code-drawn portraits | `js/art/portrait/drawn.js` draws the skull, jaw, ears, eyes, nose, lips and shading independently from the appearance contract. It requests no painted face or feature records. Hair, beard and headwear still use the same accessory assets as the other modes. |
| Portrait attachments | `js/art/portrait/attachments.js` maps five authored points with a thin-plate spline. Beard anchors use the cheeks, the mouth corners and the chin. Hair and headwear use the crown, upper sides and temples. The coordinate mesh contains those anchors as vertices. Fixed placement uses the same layer order and occlusion. |
| Portrait coverage | Hair is composed below the opaque covering. Open brims expose hair below the band. Wraps expose hair inside the opening. The exterior of the fitted covering masks the scalp without cutting away skin within the opening. Open headwear also keeps enough space in the portrait for fitted braid ends. A closed great helm skips the hidden hair record. The production circlet and veil-circlet have seating points too. |
| Classic Tempera V02 sprites | Front-view beards use five points and the profiles use three. Fitted beard layers are cached by appearance and facing. Hair, headwear, and the hair clips use the same five scalp landmarks across all eight head shapes. Front and back share a skull, and the side view mirrors for left-facing figures. The renderer maps the authored vector paths and caches them by shape and view. The fit eases out below the temples so braid ends keep their shape. Open hats and helmets leave exposed locks visible, cloth wraps show hair inside their openings, and great helms fully cover it. The front and profile brims and the sallet opening give the eyes more room. |

Portrait finish, fit and guides are included in the finished portrait cache key. The portrait accessory layer cache holds at most ten layers and the sprite beard cache holds at most 96 layers. The original sprite assets and lazy portrait loading remain in place. Street, battle and map sprites do not fetch portrait records. There are no new raster assets, save fields, gameplay rules or changes to the hosted demo in this patch.

When adding an accessory, add its catalogue ID and its source landmarks together. A long beard's chin marker belongs at the chin attachment, above any decorative tail. A hat's top marker belongs on the fitted part of the hat, below a plume or ornament. Add an exposure shape for a new wrap or brim so its opening controls what hair shows. The appearance ID remains shared by the sprite and the portrait.

For V02 sprite art, design new hair and gear on the oval scalp for the corresponding view. Use the same path for a wrap's opening and hair clip when they share an edge. In the Debug inspector, **Attachment fit** switches between landmarks and fixed placement on both previews. **Attachment guides** shows the beard, hair, or headwear markers.

### Character identity

- Painted and modular portraits use the same seeded eye colour as the sprite and the code-drawn portrait. The iris palette retains the chosen hue through the painted light and shadow.
- Sprite and portrait cloth use the same gear dye, including the default linen for Maren's coif. Ottmar keeps his red cap and Hilde keeps her uncovered bun.
- The sprite and portrait use the same beard pigment and contrast adjustment for stubble. The portrait uses coloured strands, and applies its stubble opacity after fitting so overlapping mesh tiles keep an even tone. Painted smiles and scowls lift or lower the mouth corners more clearly.
- A named company soldier in a painted battle uses the face and colours from their roster portrait. Generic enemies and troops without a roster portrait keep their seeded looks. The Original figures setting still uses its existing battle looks.
