# Crownless — Phase 15 plan, fields from the land

_Drafted 2026-12-21 at build 8.12.0, from the owner's request the same day. Battlefields are built from the land around the fight, and drawn in the weathered town look. Defaults in §2 are the agent's, taken on the owner's "make it so"; the owner can change any of them before its task starts._

## 1. What the code gives today

| Piece | Where | What it does |
|---|---|---|
| **Field kinds** | `js/arena.js` | Four generators (`forest`, `field`, `ford`, `hills`) and the siege `assault`. Each uses a **fixed seed**, so every forest fight is on the same forest. |
| **The choice** | `js/world.js` `battleMapAt` | The ground under the fight picks one of the four by `world_map.battleMaps`. Near a fort, an open fight uses the Greywall courtyard. Marsh borrows the forest, mountains the hills. |
| **Rules a field can use** | `js/arena.js`, `js/combat.js` | `obstacles` (circle or box, `blocksArrows`), `slow` areas (the ford, half speed), `high` rises (archers shoot further), the `wall` with gaps and ladders, `bounds` and two spawns kept clear. |
| **Size** | `js/arena.js` `build` | A field grows with the battle size (3 screens, up to 4.2 at 200). "Battlefield: Small" swaps in a one-screen hand-made map. |
| **The world** | `data/world_map.js`, `js/world.js` `terrainOn` | Roads, rivers (lines with fords and bridges), forests (polygons), areas of hills, mountain and marsh, the coast, and the settlements (forts, towns, villages). |
| **The look** | `js/art/battle.js` `ground`, `obstacle` | Ground patches, water, trees, bushes, rocks, the wall, the wagon. Painted figures since P14-03. The **ground and pieces are still the P10-G2 kit**, not the weathered look of the towns (P14-04, P14-05, `js/art/story.js`). |

**What is missing.** The field does not read the land around the fight, only the point under it. It never changes between fights. Nothing built stands on it. It is not drawn in the town look.

## 2. Decisions (agent's defaults, 2026-12-21; the owner may change them)

1. **Where (D-P15a).** Every field fight on the world map gets a generated field: bands, lords, armies, patrols, caravans, ambushes, contract and event fights. Fights that name their field keep it: the opening's first fight (`tutorial.field`), story bands with a `map`, tournaments, the practice yard, the arena. An encounter's `map` in `data/encounters.js` becomes only a fallback.
2. **Never the same spot (D-P15b).** A field's seed comes from the exact place, the day and hour, and the foe. It is kept on the encounter, so the battle, Prepare and the report agree. A **siege** keeps one seed per settlement: the same fort looks the same each time (its gate and ladders still vary, as today).
3. **The land read, then turned (D-P15c).** The fight faces from your company toward the foe. The land around is turned to that line: your company stands on the left as today, a forest to your north-east is ahead and to the left. The field is the land around, zoomed in.
4. **Today's rules only (D-P15d).** A generated field uses only what fields already have: obstacles, `slow`, `high`, `blocksArrows`, bounds and clear spawns. A river stays crossable everywhere at the ford's half speed; a bridge or ford from the map is a full-speed strip. No deep water, no new movement rule. Deep rivers are backlog.
5. **Rare finds (D-P15e).** On open ground, about **one field in six** (provisional, Debug-tunable) gets one or two finds: a lone tree, a statue, a wayside shrine, a broken cart, a standing stone, an old well, a cairn, a stub of ruined wall. Most open fields are plain grass.
6. **Small fields too (D-P15f).** With "Battlefield: Small", the same reader builds a one-screen field. The hand-made small maps stay only for tests and Debug.
7. **The look (D-P15g).** Places → Weathered draws the field in the town look; Places → Original draws the same field in today's battle kit. The setting never changes the field itself.
8. **Measures and gates (D-P15h).** Fights must stay inside the parity bands of P12-24 to P12-26 across generated fields. Measurement scripts and tests keep the named fixed fields, so old numbers stay comparable. No live gate: the owner's plays go in `docs/PENDING-CHECKS.md` for the checks at the end. P15-00 is a patch; the rest are minors in merge order; P15-T is **9.0.0**.

## 3. Rules for every Phase 15 task

- **Gameplay and art stay apart.** P15-01 to P15-03 change layout (a gameplay change) and draw new pieces only in the plain kit. P15-04 is art only and changes no shape, place or rule. P15-05 is words and screens.
- **Seeded and repeatable.** The same encounter always builds the same field, on any machine. The generator draws from its own stream, never the campaign's.
- **Always fightable.** Both spawns clear, a way through for foot and horse, room for cavalry, the river crossable, no unit spawned inside anything. A test builds thousands of fields and checks each.
- **Fixed fields kept.** `forest_wilds`, `open_country`, `river_ford`, `hill_slopes`, the small maps and `assault` stay as named records for tests, benchmarks and Debug.
- **Performance against P15-00,** desktop and the 4× phone profile.
- **Tests by tier,** as always: `npm test`, lint, the task's browser specs at both sizes; the full browser suite at P15-02 and P15-T.

## 4. The tasks

Order: P15-00 → P15-01 → P15-02 → P15-03 → P15-04 → P15-05 → P15-T. P15-05 may run beside P15-04 (their files are apart: `js/prep.js`, `js/report.js`, `js/ui.js` against `js/art/`).

---

### P15-00 · Baseline (S) — 8.12.1; ✅ Done in 8.12.1

**Outcome.**
- Screenshots of today's fields: each kind at 40 and 150, Small, a siege, both Places settings. Kept locally, listed in `docs/PHASE-15-VALIDATION.md`.
- Battle frame times at 40, 100, 150 and 200 (mixed, mounted, siege), desktop and phone 4×, with the field's draw time alone.
- `battle-parity` short seeds on today's fields, as the yardstick for P15-02.
- A count of fights by ground over a campaign bot's year: how often each kind of land, and how often near a fort, town or village.

**Brief.** Start from `scripts/bench-browser.js`, `scripts/screens-storybook.js`, `scripts/parity.js`, `tests/helpers/campaign-bot.js`. Run `npm test`, lint.

**Done (2026-12-21; the numbers in `docs/PHASE-15-VALIDATION.md`).**
- **Screenshots:** 64, both Places settings, desktop and phone: each large field at 40 and 150 and whole (the MAP overview), the Small fields, the courtyard and a siege. Kept locally in `docs/graphics-demo/p15/`. The field is the P10-G2 kit in both settings.
- **Timings:** the P14-00 battle command, and a new field surface in `scripts/bench-browser.js` (`--surfaces field-<map>@<size>`) that also draws the same view with only the hero on it. The field's own cost today: about 2 ms a frame on the phone 4×, 0.4 ms on desktop, for every kind and size.
- **Parity on each field:** `scripts/parity.js` gained `--map <field>`. At 10 seeds the large fields agree with open country except the hills (veterans 60% against 90% odds) and the Small field (the lone hero 20% against 54%).
- **Where fights happen:** a new `scripts/field-sites.js`. Over four bots' year, 55% of fights are at camps and lairs, 45% against parties on the map. Of the parties' fights, 89% stand on open land all round and 2.5% within 3 map units of a settlement.
- **Found for later tasks:** Small fields run at 14 fps on the phone 4× at 40 (everyone in view); the fort courtyard is also a one-screen field; sites are half the fights and stand in fixed places; the bots only roam the Border March.

---

### P15-01 · Reading the land (M) — 8.13.0; ✅ Done in 8.13.0

**Outcome.**
- `CL.world.siteAt(x, y, facing)`: what lies around a fight, turned to its facing. It samples the ground on a grid over the field's footprint (about 3 map units across, provisional, Debug-tunable) and returns:
  - the ground under the fight and the grid of kinds (grass, forest, hills, mountain, marsh, river, road, ford, bridge, coast);
  - each river's line through the footprint, with its fords and bridges;
  - each road's line;
  - the nearest settlement within reach: its kind, name, culture and where it stands on the field's edge;
  - whether the fight is a siege.
- **The facing:** from your company toward the foe; if they stand on you, your heading on the map.
- **The seed** (D-P15b), made when the encounter starts and kept on it (`enc.field = { seed, site }`). A siege's seed is its settlement's.
- Nothing builds from it yet: `battleMapAt` is unchanged.

**Save.** None: an encounter is not saved mid-battle.

**Tests.** `tests/site.test.js`: a point in a forest's middle, at its edge (the forest on the right side once turned), on a river (its line through the middle), beside a fort (the fort on the right edge), on open grass; the same encounter gives the same seed; two fights a day apart differ.

**Brief.** Start from `js/world.js` (`terrainOn`, `battleMapAt`, `nearLine`, `inPolygon`), `js/parties.js` (where an encounter takes its map, line 730), `data/world_map.js`. Run `npm test`, lint.

**Done (2026-12-21).**
- **`js/site.js`** (`CL.site`, and `CL.world.siteAt` as the plan names it). `at(x, y, facing)` reads a 9 × 5 grid over the footprint, turned to the facing: `u` from your side (−1) to the foe's (+1), `v` from the facing's left (−1, the screen's top) to its right. The footprint is `reach` either side along the facing and `reach × 9/16` across (a battle screen). It returns the ground, the grid and its counts, rivers and roads as lines in field units (with fords and bridges), the map's drawn hills (`knolls`), the nearest settlement (kind, name, realm, culture, place and side), and the siege.
- **Off the map**, cells are `sea` on a coast side, else `edge`.
- **The March's river** is drawn on the map but does not slow travel (W-05a), so `terrainAt` never sees it. The player does, so it is read as a river marked `drawn`.
- **The facing:** from your company toward the band or camp; if it stands on you, the way you were heading; otherwise east.
- **The seed** (FNV-1a): the place to 0.01 of a map unit, the hour, and the foe (`party:<id>`, `site:<id>`); a siege's is `siege:<settlement>` alone.
- **Kept on the encounter:** `parties.open` and a camp's arrival set `CL.game.field = { foe, seed, site }`. `parties.current()` gives it as `def.field` only when its `foe` matches the open encounter, so a debug path that sets `partyId` by hand never carries an old one. `assault.encounter` gives a siege its `field`. Nothing reads it yet: `battleMapAt` and every battle are unchanged.
- **Debug → Tuning → Battlefields:** `field.reach` (1.5 map units) and `field.settlementReach` (3), provisional.
- **Tests:** `tests/site.test.js` (12): the forest's middle, its edge turning with the facing, the March's river across and along, the Vess and its ford, roads, a fort ahead and on the right, none in open country, the sea, the facing rules, the seeds, and the encounter, camp and siege wiring.
- **Found for P15-02:** the map's road width (1.6 either side) is travel's and generous: beside a road most of the grid reads `road`. The field should lay a track along the road's line, not fill the width. Reading the drawn river means more fights by water in the March than P15-00 counted.
- `npm test` 1,364 pass; lint clean (the 2 old warnings, 16 infos); startup, battle, sieges, assault, world-map and opening specs: 88 pass at both sizes.

---

### P15-02 · Fields from the land (L) — 8.14.0; ✅ Done in 8.14.0

**Outcome.**
- `CL.arena.fromSite(site, seed, size)` builds a field in layers, each from the site:
  - **Ground:** grass, heath, rough mountain grass or marsh, with patches.
  - **Forest:** woods where the grid has forest, thinning toward the open. A forest on one side is a band along that edge with glades; a fight inside a forest is a clearing ringed by trees. Never a wall: gaps every so often.
  - **River:** along its real line, turned. Through the middle when it runs between the armies, along a side when it runs beside them. Banks clear of trees. Fords and bridges where the map has them.
  - **Hills:** rises where the grid has hills, as `high`; mountains add rocks and steeper, smaller rises.
  - **Marsh:** pools and reeds as `slow` patches, a few dry hummocks.
  - **Road:** a track across the field. Open ground, nothing placed on it.
- Hooked in: a world-map field fight takes `fromSite`; sieges keep `assault`; fights that name a field keep it (D-P15a). With "Battlefield: Small", a one-screen version (D-P15f).
- Growth with the battle size as today (`GROW`).
- **Debug → Battlefields:** pick a spot on the map or a random one, see its field from above, re-roll the seed, start a test fight there.

**Rules.** Today's only (D-P15d). Spawns kept clear as `frame` does now.

**Tests.** `tests/arena-site.test.js`: each layer appears where the site says; the same seed gives the same field; 2,000 random sites at three sizes each pass the "always fightable" checks (clear spawns, a path for foot and horse by a grid fill, open share above a floor, the river crossable, nothing outside bounds). `battle-parity` short seeds on a sample of generated fields, against P15-00. Browser: `battle.spec.js`, `battle-size.spec.js`, a new `fields.spec.js` (a forest-edge and a river fight start and play), at both sizes; the full browser suite.

**Brief.** Start from `js/arena.js` (`frame`, `place`, `finish`, the four generators), `js/combat.js` line 261, `js/prep.js` (`plan` reads `high`), `js/debug.js`. Build order: the seed and hook → ground → forest → river → hills and marsh → road → the checks → Debug → parity. Run `npm test`, lint, the specs above, `parity.js` short.

**Done (2026-12-22).**
- **The generator:** `js/fields.js`, `CL.arena.fromSite(site, seed, size, { small })`. It builds in the Brief's layers from P15-01's reading:
  - **Ground:** a tint for heath, rough mountain grass or marsh, and patches.
  - **Forest:** trees where the grid has forest, thinning with seeded noise. The spacing is the fixed forest's (about 9 trees and 4 bushes a screen). A fight inside a forest has a clearing between the armies.
  - **River:** one river, smoothed and turned, at the ford's half speed. A river along the facing is moved to a side, clear of both spawns. A river across it is kept between them (within a third of the middle). The map's fords and bridges, and a road meeting the river, are full-speed strips across it.
  - **Hills:** rises from the grid, the map's knolls, and one under the company when it stands on a hill. Mountains give smaller rises and rocks.
  - **Marsh:** pools that slow (to 0.6) with reeds round them.
  - **Roads:** tracks along their lines, kept open.
  - **Coast:** the sea beyond an edge where the land meets it, outside the bounds.
- **The rule it needed:** `slow` zones may now be ellipses, or a line with a half-width and crossing strips (`js/units.js` `groundFactor`). The factor is today's; no new rule.
- **Hooked in:** `CL.arena.forEncounter(def)` is how every battle, Prepare screen and remembered loadout gets its map:
  - a ready map (sieges, tests);
  - else the land's field when the encounter carries one;
  - else the named map.
  - Story bands with a `map` and the opening's first fight keep theirs. A camp's encounter map is now only a fallback (D-P15a). With "Battlefield: Small" the same land builds one screen. Fields are kept by seed and size, so Prepare and the battle share one.
- **Names and kinds:** `land_open`, `land_forest`, `land_river`, `land_hills`, `land_marsh`. Remembered loadouts are kept per kind.
- **Always fightable:** `CL.arena.check(map)` tests that the spawns are clear, there is a way through on foot and on horseback (grid fills), at least 70% of the field is open to riders, nothing lies outside the field and the river is crossable. If no way through is found, a lane is cleared between the armies.
  - `tests/arena-site.test.js` sweeps 150 sites at 40, 100, 200 and Small.
  - The full sweep (2,000 sites at three sizes, and Small) is `tests/slow/arena-site-sweep.test.js`. It takes about a minute, so it is in the slow tier.
  - Every built field passed; the least open was 88%.
- **Debug → Battlefields:** the field at your spot or a random one, from above, with Turn, Re-roll and Fight here 30.
- **Measures keep the fixed fields (D-P15h):** `CL.arena.fixed.on` pins the named map. It is used by `parity.js` (unless `--land`), `extras.js`, `tactics-lab.js` and the golden battles.
  - `parity.js --land` fights each seed at its own spot, in turn open, forest, river, hills and marsh.
  - At 30 seeds the generated fields are 13, 10, 14, 7 and −4 points over the odds, against 6, 10, 18, 10 and −4 on the fixed open field. Both are inside B-01's band but for outnumbered, as before.
- **Cost:** a field's own draw on the phone 4× is 1.8–2.2 ms at 40, against 1.9–2.0 for the fixed fields. A river at 150 costs 2.6 ms, against 2.0.
- **Screenshots:** the land scenes (`land-<spot>`, `land-<spot>-overview`) in `scripts/screens-storybook.js`; the shots are local in `docs/graphics-demo/p15-02/`.
- **Left for P15-03:** settlements at the edge, bridges as built pieces, and the rare finds.

---

### P15-03 · What people built, and the rare finds (M) — 8.15.0; ✅ Done in 8.15.0

**Outcome.**
- **Near a settlement** (within the site's reach), its edge stands on the matching side of the field, outside the fighting area or along its edge:
  - a **fort:** a stretch of curtain wall and a tower, solid and arrow-blocking;
  - a **town:** its wall and a gatehouse, or its outer houses and gardens;
  - a **village:** a few houses, fences, a haystack, a well, a cart.
  The settlement's culture picks its walls and roofs, as in its own town.
- **Bridges** become pieces: a span with low parapets on a full-speed strip.
- **Rare finds** on open ground (D-P15e): lone tree, statue, wayside shrine, broken cart, standing stone, old well, cairn, ruined wall stub. One field in six on average, one or two finds, never on a spawn or a road.
- Each new piece has an obstacle shape and a look name. P15-04 paints them; until then they draw in the plain kit.

**Tests.** In `tests/arena-site.test.js`: a field beside each settlement kind shows its pieces on the right side; the finds' rate over 5,000 open fields is within 2 points of the setting; the "always fightable" checks still pass.

**Brief.** Start from P15-02's generator, `js/art/town.js` (how a town names its buildings and culture), `data/settlements.js`. Run `npm test`, lint, `fields.spec.js`, `battle.spec.js`.

**Done (2026-12-22).**
- **The edge:** a fort, town or village in reach stands along the field's edge on its side, in `js/fields.js`:
  - left on the top edge, right on the bottom;
  - ahead or behind at that end, on the top or bottom as it lies.
  - Its pieces stand on the edge, clear of both spawns, the roads and the river. Where those take the stretch, the settlement slides along the edge to where most of it fits.
  - Each piece carries its settlement's culture and realm.
- **The pieces:**
  - **Fort:** curtain wall and towers.
  - **Town:** either its wall and gatehouse, or its outer houses with fences and gardens.
  - **Village:** houses, fences, a haystack, a well and a cart.
- **Bridges:** a map's bridge is now a deck with low parapets (small obstacles that stop feet, not arrows) on both sides of its full-speed strip.
- **Rare finds (D-P15e):** `findsFor(seed, kind)` gives open fields one or two finds, about one field in six. It draws from its own stream of the seed. The rate is Debug → Tuning → Battlefields "Open fields with a rare find".
  - The eight finds: lone tree, statue, wayside shrine, broken cart, standing stone, old well, cairn, ruined wall.
  - They stand in the middle of the field, never on a spawn, a road or the water.
  - Over 5,000 open fields the rate is within 2 points of the setting.
- **Looks:** each piece has a shape and a look name. They are drawn in the plain kit with the kit's own painters: `cityWall`, `tower` with the realm's banner, `building` in the culture's walls and roofs, `well`, `wagon`, `stoneWall`, `rock`. P15-04 paints them in the town look.
- **Checks:** the fightable checks now count rectangles too. The 2,000-site slow sweep and the 150-site fast sweep pass. `parity.js 30 --land` gives the same results as P15-02.
- **Screenshots:** `land-fort`, `land-town`, `land-village`, `land-bridge` and `land-finds`, each with `-near` and `-overview` scenes, in `scripts/screens-storybook.js`. The shots are local in `docs/graphics-demo/p15-03/`.
- **Open for P15-04:** the houses are drawn live each frame, as the town's are, not baked; their cost near a village is not measured yet.

---

### P15-04 · The field in the town look (L) — 8.16.0; ✅ Done in 8.16.0

**Outcome.**
- With Places → Weathered, the whole field is drawn in the weathered town look (`js/art/story.js`'s palette and painters):
  - **Grass** in broad tonal bands first, then seeded small marks: tufts, flowers, worn earth, stones. It reads on a phone.
  - **Tracks** with ruts and puddles where a road runs.
  - **Rivers** with cut banks, reeds, stones in the shallows and a slow current; fords paler and broken; bridges in masonry or timber by culture.
  - **Forest** in layers: worn trees and broad trees in the town's weathered colours, undergrowth, leaf litter, shade under the crowns.
  - **Hills** shaded from the same light as the towns; mountain rocks; marsh pools and reeds.
  - **Settlement edges** with the town's own painters: masonry, plaster, timber, roofs, towers, fences, wells, carts, in the settlement's culture.
  - **Finds:** statue, shrine, standing stone, cart, well, cairn, ruined wall, lone tree, each its own painter.
  - **The field's edge** reads as land going on: hedges, trees, the river leaving, never a hard box. The bounds do not change.
- The ground is baked once per field into tiles, drawn as seen.
- Places → Original draws the same field in today's kit.

**Tests.** The render-only proof: a forest-edge, a river and a fort-side fight played undrawn, drawn Weathered and drawn Original end the same. `art.spec.js`: each field kind in both settings, no image request. Performance against P15-00, desktop and phone 4×, within 10% or recorded for the owner.

**Brief.** Start from `js/art/battle.js` (`ground`, `water`, `obstacle`), `js/art/story.js` (`PALETTES`, `masonry`, `wornTree`, `tree`, `bush`, `well`, `crate`, `barrel`, `building`, `tower`), `js/art/town.js`. Run `npm test`, lint, `art.spec.js`, `battle.spec.js`, `battle-zoom.spec.js`, `fields.spec.js`, the benchmark (port 8139).

**Done (2026-12-22).**
- **The town look:** `js/art/field.js` draws a field from the land with Places → Weathered, in the weathered palette and painters of `js/art/story.js`:
  - grass in broad tonal bands under seeded tufts, dull flowers, worn earth and stones;
  - tracks with a trodden middle, two ruts and puddles;
  - rivers with cut mud banks, a grass lip, a deeper middle, stones in the shallows, reeds and a slow drifting current;
  - fords paler and broken, with stepping stones; bridges in masonry, or timber for Hrothmark and the border;
  - shade under the trees; rises lit from the towns' upper-left light; marsh pools with reeds; the coast's shore and foam;
  - the field's edge as a hedgerow with gaps, broken where a road or the river leaves. The bounds do not change.
- **Pieces:**
  - **Trees and bushes:** the weathered `tree` (one broad tree in five a `wornTree`) and `bush`. Rocks are weathered stones.
  - **Built pieces, from the town painters in the settlement's culture:** `masonry` walls and gatehouse, `tower` with the realm's banner, `building` houses, `well`, `fence`, `wagon`.
  - **The finds:** each its own painter, with moss and lichen.
  - Every piece is baked once per look and device scale, in its own pool.
- **Places → Original** draws the same field in today's kit. The named fixed fields and sieges keep the kit in both settings.
- **Not as planned:** the ground is painted in view each frame, not baked into tiles.
  - On the 4× phone profile in headless Chromium (software drawing), copying the baked tiles cost more than painting the ground. With the browser's painting included, the ground took 54 ms a frame baked, against 30 ms painted and 23 ms in the kit.
  - The tiles are kept behind Debug → Tuning → Battlefields "Bake the weathered ground into tiles", for the owner's phone, where a real GPU may reverse it.
- **Cost:** on desktop all fields stay at 60 fps (draw 1.3–1.5 ms against 1.3).
  - On the phone 4× profile, Weathered generated fields run at 27–31 fps (25.6 for a river at 150). Original runs at 35–40 and the fixed open field at 37.
  - That is about 20% slower: over the 10% the plan allows, so recorded for the owner's phone check (`docs/PENDING-CHECKS.md`).
- **Tests:**
  - `tests/art-field.test.js`: the render-only proof (a forest-edge, a river and a fort-side fight end the same undrawn, drawn Weathered and drawn Original); every piece's painter; the ground painted, or baked once with the switch.
  - `art.spec.js`: six kinds of field in both settings, the same field, their own grass, no image asked for.
- **Screenshots:** both settings, desktop and phone, in `docs/graphics-demo/p15-04/` (local).
- **Open:**
  - The forest costs about 3 fps more than open land on the phone profile; the trees' baked size is the likeliest cause.
  - The minimap and overview still use the kit's colours.

---

### P15-05 · Telling the field (S) — 8.17.0; ✅ Done in 8.17.0

**Outcome.**
- The battle card and Prepare say where you fight, in one plain line: "At the edge of the Ashwood." "The Vess runs between you." "Below the walls of Greywall." "Open grass. A broken cart lies abandoned."
- Prepare's small map shows the real field.
- The battle report names the place.

**Tests.** `tests/site-words.test.js`: a line for each layer and settlement kind, no empty line; `prep.spec.js` and `battle.spec.js` (the report) at both sizes.

**Brief.** Start from `js/prep.js`, `js/report.js`, `js/ui.js` (the battle card), `js/art/battle.js` `miniature`. Run `npm test`, lint, those specs.

**Done (2026-12-22).**
- **Names:** the world map names its rivers (`waters[].name`: the Vess, the Greyrun; `riverName`: the March's Ashwater) and forests (`forestNames`, in `forests`' order: the Ashwood, the Dunwood and six more). `CL.site.at` reads them, the forest by the one most of the field's forest cells lie in (`site.forest`). The built field keeps what its words need on `map.land`: river (name, along, crossings), forest (name, inside), ground, coast.
- **The line:** `CL.arena.describe(def, map)` gives one plain line, never empty, of at most two sentences:
  - a settlement at the edge ("Below the walls of Greywall." "At the edge of Stonebridge." "Beside the houses of Highmere.");
  - a river ("The Vess runs between you. A ford crosses it." "… runs beside you.");
  - a forest ("Deep in the Ashwood." "At the edge of the Ashwood.");
  - or the ground ("On the hills." "On the mountain slopes." "In the marshes." "By the sea." "Open grass.");
  - then a rare find ("A broken cart lies abandoned.").
  - A siege is "Below the walls of …". The named fixed fields have their own lines.
- **Where it shows:** the encounter card of a hostile party; Prepare's field note, before what the field means; the battle report, above the summary (`report.place`, kept as `CL.game.place` when the battle starts).
- **Prepare's small map:** it draws the real field. With Places → Weathered, a field from the land is drawn in the town look's colours.
- **Tests:** `tests/site-words.test.js` (every layer and settlement kind, a siege, the finds, 400 random fields never empty, and the card, battle and report agreeing). `fields.spec.js` checks the card, Prepare and the report in a river fight, desktop and phone.

---

### P15-T · Balance and acceptance (M) — 9.0.0; ✅ Done in 9.0.0

**Outcome.**
- `battle-parity` (30 seeds, about 15 minutes: ask) across a spread of generated fields: inside the bands of P12-24 to P12-26, or the field rules tuned (two tries) and the rest recorded.
- Prototype G and the campaign bots on generated fields: no stall, no stuck unit, no fight that cannot end.
- Performance against P15-00 on every size and both profiles.
- The owner's plays written in `docs/PENDING-CHECKS.md`: a forest-edge fight, a river fight, a fight below a fort, a fight beside a village, open fields until a rare find shows, a siege twice at the same fort, the same spot fought twice on different days, Small, both Places settings, on desktop and phone.

**Tests.** The full browser suite; the slow suites that touch battle.

**Done (2026-12-22).** Measured on the P15-T branch (8.17.0 code), with nothing else running during the timings.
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
- **The owner's plays** are in `docs/PENDING-CHECKS.md`: a forest's edge, a river, below a fort, beside a village, open fields until a rare find, a siege twice at the same fort, the same spot on two days, Small, both Places settings, desktop and phone.
- **Also:** `scripts/parity.js --small` fights every scenario on Small fields; `bench-browser.js` measures Small fields from the land (`field-land-small-<spot>@<size>`). The sample pack's engine range is raised to `<10.0.0`.

---

## 5. Risks

- **Fights that break.** Dense woods or a river where the armies meet could trap the AI or formations. The "always fightable" checks and the parity sample catch it; the generator thins woods near the spawns and the middle.
- **Balance drift.** Fields now differ, so some fights get easier or harder. That is intended within the bands; P15-T measures it.
- **Draw cost.** A painted ground over a 4.2-screen field is large. Baked tiles drawn as seen keep it bounded; P15-04 measures it on the phone.
- **Reading the map.** Some places are crowded (a river, a road and a fort at once). The layers have an order and the checks hold whatever comes.

## 6. Not in Phase 15

No new movement or combat rule. No deep rivers, weather or seasons on the field. Auto-resolve does not read the field. The siege's wall, gate and ladders are unchanged.
