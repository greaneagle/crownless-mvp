# Crownless — Plan after 2.0: zoom and a bigger world, then Phases 7–9

_Written 2026-11-18 at build 2.0.0 (commit 0415109); **reviewed and corrected the same day against commit c66d94c** (see §11, "Review log"); **Phase 8 re-specified 2026-11-20 at build 2.23.0** (§5; review log items 21–36); **Phase 11 specified and Phase 12 outlined 2026-11-26 at 5.0.0** (§6c, §6d, §8; review log item 50; `docs/PHASE-11-PLAN.md`, `docs/PHASE-12-ROADMAP.md`). This is the working plan for everything after v2.0. It replaces the outlines in `docs/V2-PLAN.md` §6–§8; V2-PLAN stays the record of how v2.0 was built. Each task's specification is in [`NEXT-TASKS.md`](NEXT-TASKS.md). Sources: the owner's direction (2026-11-18), the v2 design documents (`Crownless_v2_0_Feature_and_Systems_Design_Part_1.md` and `_Part_2.md`, chiefly §11–§24, §26–§28) and the code._

## 0. The owner's direction (2026-11-18)

- **Focus:** zooming, then Phases 7, 8 and 9, and **make the game bigger**. Most later features (officers, nobles, holdings, sieges, diplomacy, kingdoms) can't be tested properly in a world of ten settlements and two kingdoms.
- **Deferred:**
  - Art: a separate team is working on it (ART-01 and asset work are off this plan, except the asset request lists below).
  - Commercial readiness, packaging, demo and storefront (R-01–R-03): after the art.
  - The battle balance pass: Simulate only slightly worse than fighting; a strong fighter able to turn a close battle. Scheduled as B-01.
- **Plan review instructions (2026-11-18):**
  - Keep the plan and the product vision.
  - Correct gaps, risky sequencing, optimistic sizes and missing requirements.
  - Keep task IDs.
  - Keep the development principles: simple defaults, optional depth, no unnecessary micromanagement, campaign continuity.
  - Keep the testing rules and add tests.
  - Leave design decisions to the owner as proposed defaults.
  - Mark which tasks are ready and which are provisional.
  - Add **W-00, browser regression testing**, before W-01 and W-02.
  - Strengthen W-01's accessibility and layout requirements.
  - Make W-02's input and camera model explicit.

**What this plan does with that:** a **testing and world-scale foundation first** (browser tests, zoom, a data-driven world with no hard-coded map size, a bigger map, saves moved safely into it, a world simulation that scales). Then Phases 7–9 in a world large enough to show them working.

## 1. Where the game stands (2.0.0)

### What is built
- **The world:**
  - The Border March: 10 settlements (2 towns, 2 forts, 6 villages), two kingdoms (the Valedorn Crown, the Aurelian Remnant) and the Road Reavers.
  - 3 name cultures, 16 troop types, 28 items, 6 trade goods.
  - Two roads, a river, forests and hills.
  - 9 roaming parties.
  - Regional news and frontier clashes. Forts can change owner.
- **The story:** four quests with three endings, and five errands.
- **The company:**
  - Named soldiers with service records.
  - A discovered troop tree, the chronicle and roll of honour.
  - Accounts and a ledger.
  - The quartermaster and the merchant.
  - Mara, the companion.
- **Battles:**
  - Large arenas with a following camera, a minimap and a tactical overview.
  - Battle preparation with presets and Custom placement.
  - Group AI, morale and rally.
  - Nearby reinforcements.
  - A fixed 4 hours of map time per battle.
- **Foundations:**
  - Save schema v9, with migrations from every old build and fixtures from real builds.
  - One commit path for results; domain events.
  - Seeded random streams; one campaign clock.
  - A JSDoc type check on the core modules.
- **Tests and tools:**
  - **528 Node logic tests**, about 21 s for `npm test` (533 at 2.1.0, plus 86 browser tests from W-00; from 2.1.1, 531 fast tests in about 8 s and 4 slow ones under `npm run test:slow`).
  - Bots: campaign, story, Prototype G, an economy report, a battle benchmark.
- **CI:** `.github/workflows/deploy.yml` runs `npm test` and `npm run lint` on every push and pull request, then deploys `main` to GitHub Pages.
- **No dependencies, not even for development:** Biome, TypeScript and http-server run through `npx`; there is no `package-lock.json`.
- **Evidence:** `docs/V2-VALIDATION.md`, `docs/RELEASE-NOTES.md`.

### Still open from v2.0
| Item | Who | Note |
|---|---|---|
| SC-34 phone run | Owner | Debug → **Big battle 40 + help** on the Zenfone; target 60 fps under about 2 ms per frame |
| Feel check of the v2 battles | Owner | New Balanced, hero-down charge, morale, reinforcements, the Rally and Accounts screens |
| SC-37 battle balance | ✅ B-01 (2.11.0); the owner's feel check on the phone to come | Fought company battles were far easier than Simulate's odds; now a few points over them |
| Push and (optionally) tag 2.0.0 | Owner | Nothing is pushed or tagged by the assistant |

### Limits that block a bigger game (verified in the code at c66d94c)
- **The world map can't grow:**
  - It is a fixed 0–100 space drawn to fill the 960×540 canvas (`js/world.js` `VIEW`: 8.8 px per map unit across, 4.96 down). There is no map camera, pan or zoom.
  - `mapDist` takes its vertical aspect from that view (`Y_ASPECT = VIEW.sy / VIEW.sx`), so gameplay distance is tied to the drawing constants.
- **The 0–100 map size is hard-coded beyond the view.** About 15 places clamp to it:
  - `js/parties.js`: party destinations to 2–98 (lines 144–209 and 440), saved positions and anchors to 0–100 (583–597);
  - `js/world.js`: tap targets (134) and the saved position (335–336);
  - `js/contracts.js`: saved contract targets to 0–100, with a fallback of 50, 50 (332);
  - `js/story.js`: quest band spots capped at 98 (272);
  - `js/parties.js`: new parties are created at 50, 50 before placement (47).
  
  A larger map would silently squash positions back into the old square.
- **One world is hard-wired:**
  - `MAP_ID = 'border_march'` in `js/world.js`.
  - The kingdom ids in `FACTION_EMBLEM` (`js/render.js`), `FACTION_ORDER` (`js/troops.js`) and the debug fort switch (`js/debug.js`).
  - The campaign bot's contract boards (`tests/helpers/campaign-bot.js:134`: Stonebridge and Eastwatch).
- **Map input starts travel on pointer-down** (`js/input.js` ~224 calls `CL.world.click` at once). Drag-to-pan and pinch-to-zoom need a gesture-aware handler first.
- **Travel and party movement are straight lines** with terrain speed factors (`world.update`, `parties.move`). Impassable terrain (for example "rivers crossed only at fords") would leave the player and parties stuck without route planning.
- **The world simulation was sized for nine parties:**
  - every party is stepped every 15 game minutes;
  - contacts are checked pair by pair (`resolveContacts`, `frontierClash`);
  - detection is a distance test;
  - `reinforce.plan` scans all parties.
- **No zoom anywhere:**
  - the page blocks pinch-zoom (`user-scalable=no`, and `touch-action:none` on the body);
  - there is no text size setting;
  - battles have one fixed scale.
- **The canvas is a fixed 960×540 backing store** (`index.html`, `CL.W`), stretched to the screen with `image-rendering: pixelated` and no `devicePixelRatio` scaling. On a phone with a device pixel ratio of 3, every canvas pixel covers about 2.5 screen pixels, so canvas text that W-01 enlarges, and a map that W-02 zooms, stay at that resolution (blocky rather than sharper). Decision D-R1.
- **The world map is redrawn whole every frame** (`drawWorld` in `js/render.js`): grass, forest polygons with tree dots found by calling `terrainAt` per dot, hills, roads and rivers. Its cost grows with the map's area. The grass mottling is placed in screen coordinates, so it would slide under a moving camera. There's no cached terrain layer for the world map (the battle minimap has one: `terrainImage`), and no measurement of map drawing (`npm run bench` measures battles only).
- **Randomness:**
  - The world simulation uses the campaign's seeded stream (`rngSeed`) and named streams for casualties, loot, upkeep and names (`js/autoresolve.js`), so the same seed gives the same world.
  - Battles use `Math.random` (`CL.rand`, `js/combat.js`), so browser and Node tests pin `Math.random` to make battles repeatable.
- **No duel or one-on-one mode exists.** The tournament (P7-09) has no "duel mechanics" to reuse. It needs a one-on-one arena mode built on the battle engine.
- **Politics is a single owner per fort** (`c.owners`), with reputation as one number per kingdom. That's enough for two kingdoms, too thin for holdings and nobles.
- **Rendering of new troops:** soldiers are drawn by role (`allyArt.infantry` / `allyArt.archer`; cavalry by `troopArt`), so new troop types render with existing sprites until the art team delivers. That's a cosmetic gap, not a blocker.
- **Testing gaps:**
  - Rendering, input, gestures and layout are only checked by hand in a browser.
  - Test games in one Node process can leak state into each other (seen in V2-T2: results depended on run order).
  - Bot-heavy tests will slow `npm test` as the world grows.
- **Hygiene:**
  - `js/ui.js` is about 1,800 lines.
  - Line-ending warnings on every commit (LF in the repository, CRLF on Windows checkout).

## 2. The plan at a glance

```text
Phase W   "A Bigger World"      — browser regression tests, test hygiene, text size, map and battle zoom,
                                  a data-driven world with no hard-coded map size, the bigger region with
                                  saves moved into it, a world simulation that scales, tuning
Phase 7   "The Living Company"  — the balance pass, followers, pursuit, officers and detached patrols,
                                  companions, traits, world events, tournament, a mill, battle extras
Phase 8   "The Landed World"    — lords, holdings, permissions, allegiance, castellans, sieges, nobles;
                                  acceptance: Prototype D, "The Dispossessed Lord"
Phase 9   "Kingdoms & Houses"   — battles and the company at a bigger scale with command in layers,
                                  realms, diplomacy, founding a kingdom, rebellion, armies, houses,
                                  the lords' loose ends, modding and a second world
Phase 10  "Ways In"             — map speed and a Wait screen, one world (the coast joins the map), walkable
                                  capitals, a kingdom to start in, five origins with their own opening quests
                                  into one common quest, the main story from anywhere, onboarding, the UI
                                  toward the references, women soldiers; the whole game re-drawn in code
                                  (the art kit, battles, towns, the map, the UI) and the old sprites removed
Phase 11  "The Art of War"      — (planned, 6.0.0) one combat profile, loadouts and requirements, the gear you
                                  see, a melee rhythm, armour weight, bows and horses for the hero, AI styles,
                                  troops by their weapons, formations and combined arms that measurably matter,
                                  regional arms and masters, sieges, tournament formats, auto-resolve
Phase 12  "The Living World"    — (preliminary, 7.0.0) manpower, trade, businesses, contracts, events,
                                  companions, politics, relationships and courtship, regions, history,
                                  returning players, system links
```

Each phase ends playable, measured and documented. The order follows the design's dependency map (Part 2 §26.6) with one change: **the world grows first**, at the owner's request.

## 3. Phase W — "A Bigger World"

**Readiness labels:**
- **Ready:** specified enough to implement now.
- **Ready after decision:** waits on an owner decision in §8.
- **Specified:** detailed, re-checked when the task starts.
- **Provisional:** an outline that will be specified when its phase starts.

| ID | Task | Readiness | Size | Needs | Save |
|---|---|---|---|---|---|
| **W-00** | ✅ **Done in 2.1.0.** **Browser regression testing** (new): Playwright on the static game; smoke and flow tests for startup, creation, loading a fixture save, map, settlement, battle, save/export/import, layouts; screenshots of key screens; a CI job. W-01 and W-02 add their own tests to it | Done (D-T1: yes) | **M–L** (5–8 days) | — | — |
| **H-01** | ✅ **Done in 2.1.1.** **Test and measurement hygiene** (new): isolate test games from each other; split fast and slow tests; `scripts/parity.js` (fought versus auto-resolve); a map-simulation benchmark; `.gitattributes` for line endings | Done | S | — | — |
| **W-01** | ✅ **Done in 2.2.0.** **Text size and UI scale:** four sizes; all HTML and canvas text, buttons, menus, overlays, tips and dynamic content; no reload; layout and touch-target rules; automated tests at all four sizes | Done (D-R1 phone numbers pending) | M | W-00 | — |
| **W-02** | ✅ **Done in 2.3.0.** **World-map camera and gestures:** a gesture-aware map input (tap, drag, pinch; no travel from a drag or pinch); a reusable camera transform kept apart from gameplay distance; zoom from "fit the map" to 2.4×; follow, pan, clamp, edge markers, hit-testing | Done (owner's phone check pending) | **M–L** | W-00 | — |
| **W-03** | ✅ **Done in 2.4.0.** **Battle zoom:** 0.75×–1.5× on the field and in the overview, with the same gesture handling | Done (phone numbers pending) | S–M | W-02 | — |
| **W-04** | ✅ **Done in 2.5.0.** **A data-driven world:** no kingdom ids, world id or 0–100 bounds in code; map bounds, start and kingdoms from the world package; a three-kingdom test world in the tests | Done | M | — | — |
| **W-05a** | ✅ **Done in 2.6.0.** **World geometry and terrain** (split from W-05): map bounds over 100; new terrain kinds (mountain, marsh, coast, ford, bridge) as passable terrain with costs; battle maps for each; a ford battle map | Done (D-W1, D-W4: defaults) | M | W-02, W-04 | — |
| **W-05b** | ✅ **Done in 2.7.0.** **The bigger region's content** (split from W-05): kingdoms, cultures, troop trees, settlements, parties, markets, garrisons, news and contracts; the asset request list for the art team; bots that read the world's boards. Old saves refused and kept (D-W2) | Done (D-W1, D-W3: defaults; D-W2: refuse old saves) | L | W-05a | — (world id) |
| **W-05c** | ✅ **Done in 2.8.0.** **New-region errands and help** (split from W-05): two or three errands outside the March; How to Play and tips for the bigger map | Done | S | W-05b | — |
| **W-06** | ✖ **Not needed** (D-W2, owner 2026-11-19: old saves are refused, not moved in). Was: saves move into the bigger world by a v10 migration | Dropped | — | — | — |
| **W-07** | ✅ **Done in 2.9.0.** **A world simulation that scales:** spatial grid, swept contacts for coarse steps, step budgets, map culling, war and peace between kingdoms (the March pair kept as the story needs) | Done (D-W5: default) | M–L | W-05b, H-01 | v10 |
| **W-08** | ✅ **Done in 2.10.0** (the owner's phone session still to come). **Tuning and acceptance** of the bigger world, with a validation section (below) | Done | S–M | W-00–W-07 | — |
| **W-09** | **Route planning** (new, optional in Phase W): a terrain-cost route planner for the player's travel and for parties; required before any impassable terrain and before P7-04's "Avoid danger" | Ready after decision D-W4 | M | W-05a | — |

**Proposed size of the world (owner decision D-W1):**
- **Area:** about four times today's, on a 200 × 200 map-unit grid at the same travel scale.
- **Kingdoms:** four (Valedorn and Aurelia as now, a northern kingdom, a southern or coastal league), plus the Reavers and a free city.
- **Settlements:** about 32.
- **The Border March** stays whole in the middle, so its story, errands and tests stay valid.

### Phase W validation (W-08, build 2.10.0, 2026-11-19)

How the bigger world was checked, as `docs/V2-VALIDATION.md` did for 2.0. Every run is headless on the real game logic; "local" is the campaign bot working where it is, "roaming" (`--roam`, new) is the same bot touring every capital's contract board and taking on lairs up to two days away.

**What was found and changed**
- **The bot, not the economy, had broken.** The economy report at 2.7–2.9 looked like a collapse next to 2.6: contracts 9–11 crowns a day against 40, 3–4 soldiers at day 60 against 17, renown halved. The cause was the campaign bot: since 2.7 it took on the nearest beatable lair *anywhere*, so it crossed the realm for one fight and spent days riding. It now takes lairs within about a day's ride (30 map units; 60 when roaming), as a player would. Nothing in the game changed for this.
- **Food follows the grain.** Rations cost 8 everywhere. They now follow the local grain price at half strength: 7 among the western farms (Oakford, Redfield, Ashby, Fernley), 8 at most markets, 9 in the highlands and the eastern March, moving with the market.
- **Checked and kept:**
  - contract pay (already per league of distance, and the bot's contract income is as before);
  - patrol and band density (about 0.4–0.8 parties per 1,000 square map units in every region; the March a little thinner than in 2.6.0, about 7 parties in it against 9);
  - road and open-ground speeds (the farthest capitals are about 1.3 days apart);
  - caravans' effect on the markets they reach.

**Economy (12 campaigns × 60 days, `npm run economy`), against V2-T1's measures**

| | 2.6.0 (the March alone) | 2.10.0 local | 2.10.0 roaming |
|---|---|---|---|
| Income per day: spoils / contracts | 44.2 / 39.5 | 47.4 / 43.8 | 54.6 / 30.7 |
| Spending per day: training, hiring, wages, food, captors, gear | 32.7, 19.0, 10.7, 7.3, 6.7, 4.7 | 37.7, 19.3, 12.0, 7.2, 6.8, 5.2 | 24.8, 20.1, 9.0, 4.8, 11.1, 11.8 |
| Money (median) at days 15 / 30 / 60 | 85 / 60 / 221 | 74 / 157 / 244 | 86 / 137 / 245 |
| Renown at days 30 / 60; level | 82 / 216; 9 | 110 / 236; 9 | 103 / 220; 9 |
| Soldiers at day 60 (T3 share) | 17 (67%) | 18 (72%) | 13 (40%) |
| Per campaign: wages short, out of food, desertions | 1.6, 0.3, 0 | 1.3, 0.5, 0.2 | 0.3, 0, 0 |

Healthy by V2-T1's measures: money grows without hoarding, and hardship is rare. A roaming company earns less from contracts (more of its time is riding between capitals), is captured more often (harder lairs and bands away from the March) and spends more on gear, but ends as rich.

**Campaign bot (8 × 60 days, `npm run simulate`):** local 418 wins, 154 losses, 182 contracts; roaming 369 wins, 207 losses, 117 contracts. **No run stuck** in either.

**Story (`npm run simulate:story`, 200 runs):** all 200 reach an ending (85 Valedorn, 98 Aurelian, 17 compromise; 2.0.0: 85 / 87 / 28). Every Q1, Q2 and Q3 branch comes up, both mirror-image Q3 sales included (7 and 6). Mara saved 135 times, lost 65. Days to an ending: median 33.8 (2.0.0: 11.7), from 8.3 to 103.1. The story bot now wanders only the March's regions, and a busier world (war and peace, more parties) slows it down; that is worth watching in the phone session, not a soft-lock.

**Prototype G (6 campaigns × 60 days, each saved at day 30, reloaded and played on):**

| Style | Money (median) | Soldiers | Won / lost | Hero down | Extra screens | Warnings | Stuck | Resumed |
|---|---|---|---|---|---|---|---|---|
| Hands-off | 229 | 17 | 358 / 117 | – | 0 | 7 | 0 | 6/6 |
| Presets | 1,893 | 20 | 434 / 10 | 55 | 38 | 3 | 0 | 6/6 |
| Expert | 1,192 | 20 | 417 / 14 | 54 | 362 | 2 | 0 | 6/6 |

All three styles are viable over 60 days and every run resumed exactly. The gap between auto-resolving and fighting in person is still wide: that is B-01's.

**Tests:** fast, slow and browser suites green at 2.10.0 (counts in the release notes).

**Waiting on the owner's phone** (W-08's acceptance, and W-02, W-03, W-05b and W-07's):
1. text sizes on the map and in battle;
2. map gestures: drag, pinch and Centre on the bigger map, at "fit" and at 2.4×;
3. battle zoom: Big battle 40 at 0.75×;
4. Debug → **Map stress 80**: fps, simulation and drawing ms and the slowest frame at both zooms (target: no slowdown spikes);
5. a look at the whole realm: labels, the lands' errands, the Beyond the March tip.

## 4. Phase 7 — "The Living Company" (independent captain)

**Exit (design §26.3):** an independent player builds a lasting company with non-combat roles, delegates, earns through trade or property, and meets dynamic consequences, without needing a title.

| ID | Task | Readiness | Size | Needs | Save |
|---|---|---|---|---|---|
| **B-01** | ✅ **Done in 2.11.0** (phone check to come). **Battle balance pass** (owner, deferred): make fought company battles harder (enemy cover and ranks, steadier enemy morale, smarter targeting) rather than inflating Simulate; target 5–15 points over the stated odds | Done | M | H-01 (parity script) | — |
| **P7-01** | ✅ **Done in 2.12.0.** Surgeon (fewer deaths, faster healing, medicine) | Done | S–M | V2-11 | v11 |
| **P7-02** | ✅ **Done in 2.15.0.** Scout (detection, pursuit warnings, route estimates) | Done | S–M | P7-04 | v13 |
| **P7-03** | ✅ **Done in 2.13.0.** Blacksmith (capped, targeted upgrades; no durability) | Done | S | V2-11 | v12 |
| **P7-04** | ✅ **Done in 2.14.0** ("Avoid danger" routes wait for W-09). Pursuit and detection (vision, night, last-seen, search, hiding; "Avoid danger" routes) | Done | **L** (was M) | W-07; W-09 for routes | v12 (optional fields) |
| **P7-05** | ✅ **Done in 2.16.0.** Officers and detached patrols (SC-17, SC-18) | Done | L | W-07 | v14 |
| **P7-06** | ✅ **Done in 2.17.0.** More companions | Done | M | P7-05 | v15 |
| **P7-07** | ✅ **Done in 2.18.0.** Soldier traits | Done | S | — | optional field |
| **P7-08** | ✅ **Done in 2.19.0.** Dynamic world events | Done | M | W-07 | v16 |
| **P7-09** | ✅ **Done in 2.20.0.** Tournament (foot-melee duels in a new one-on-one arena mode) | Done | **M–L** | — | v17 |
| **P7-10** | ✅ **Done in 2.21.0.** First business: a mill | Done | M | V2-11, W-05b | v18 |
| **P7-11** | ✅ **Done in 2.22.0.** Battle extras (formations, an objective, terrain) | Done | M | B-01, W-05a | — |
| **P7-T** | ✅ **Done in 2.23.0** (owner's play to come). Tuning and acceptance: [PHASE-7-VALIDATION](PHASE-7-VALIDATION.md) | Done | S | all above | — |

## 5. Phase 8 — "The Landed World"

**Exit (design §26.4, Prototype D):** acquire a holding, lose it, return to a landless captain's life, change allegiance and retake it, all in one save and without losing personal campaign continuity.

_Re-specified 2026-11-20 at build 2.23.0 (commit 09176e8), against the code and the design (Part 1 §4, §16, §17; Part 2 §18.4, §20, §22.5, §24.2, §25.3, §27.1–27.2, §28.1). The full specifications are in [`NEXT-TASKS.md`](NEXT-TASKS.md#phase-8--the-landed-world)._

### What Phase 8 starts from (verified at 09176e8)
- **Land never changes hands in play.** `c.owners` holds the eight forts' kingdoms; the other 23 settlements take their owner from content. Only the story (Q4 sets Greywall) and the Debug panel call `realm.setOwner`. W-07's wars bring clashes and exhaustion, never a siege, so Prototype D's "lost while away" can't happen until P8-06a.
- **Nobody in the world is a person.** Kingdoms have no rulers or lords; parties are templates (`bandit`, `patrol`, `caravan`, `detachment`). The only people are the company: soldiers, companions, followers and the hero.
- **Politics is one number per kingdom:** reputation in −100…100 shown as Friendly, Neutral or Hostile. `realm.welcomes` (no recruiting or contracts where Hostile) and the mill's owner's law are the only rights checks.
- **Garrisons are fixed content.** `realm.garrison` reads a fort's troops from data; nothing tracks losses, wages or food.
- **Captivity runs one way.** A beaten player is held, robbed and released (`time.capture`); the company never holds anyone.
- **What Phase 7 gives Phase 8:**
  - captains and the companion leading parties (P7-05), the pattern for castellans;
  - the mill with its own budget account and owner's law (P7-10), which becomes real when villages change hands;
  - the rise and archers' range (P7-11), reused on the walls;
  - the Greywall Courtyard battle map (Q4), the one walled map;
  - pursuit (`wantsPlayer`, P7-04), reused for lords who hunt a defector;
  - the expert bot and Prototype G (P7-T).
- **Save schema v18.** No fixtures exist after 2.7.0's; v19 (holdings) is the largest step since v2.

### Corrections in this re-specification
1. **P8-02 no longer needs W-06** (dropped by D-W2). Holdings migrate from v18's `c.owners`, with fixtures from 2.23.0.
2. **Holdings come first.** The order follows the design's dependency map ("explicit ownership / claims → loss / retake → fiefs → politics"): P8-02 holdings, P8-03 permissions, then P8-01 lords. P8-02 brings the rulers and lords as **people** (data, no parties); P8-01 puts the lords on the map.
3. **P8-06 is split** into **P8-06a, sieges on the map** (encirclement, preparation, starvation, surrender, relief, the AI's own sieges at war) and **P8-06b, the assault battle**. Without 06a no fort is ever lost while the player is away.
4. **Rebel, sovereign and deposed move to Phase 9** (P9-03, P9-04). P8-04 builds independent, mercenary and sworn vassal, with release, defection and expulsion.
5. **P8-07's nobles are P8-01's lords,** given needs, motives and opinions of each other. Phase 8's player is never a ruler, so Prototype F's "order" is a request: the player asks two lords for help, and the ruler's summons go through the same model.
6. **Lords don't die in Phase 8** (captured, ransomed, wounded). Succession and heirs belong to houses (P9-06).
7. **Story safety:** Greywall and Ashgate are story forts. They can't be besieged by the AI or granted until Q4 ends (as D-W5 keeps the March pair in tension), so the story's `owner` conditions keep their meaning.
8. **Readiness labels added,** with three blocking decisions (D-P8a–D-P8c) and two with defaults (D-P8d, D-P8e).
9. **Every settlement is a holding, and lords vary** (owner, 2026-11-20). Villages, forts and towns each have their own holder: a lord or the ruler. A lord may hold one place, several, or none: some lords only campaign, often a landed lord's kin. Villages are each a fief of their own, tied to a **seat** (a fort or a town) whose controller they follow in war. The first grant a player is likely to get is a village.
10. **No vacant fiefs; men and women** (owner, 2026-11-20; D-P8f, D-P8g). A conquered fief goes to its conqueror or the ruler, by the conqueror's choice (ask, suggest someone, hand it over, or keep it and risk expulsion). People have a gender; noblewomen are lords in full, and regular soldiers are men.

### The tasks, in build order
| ID | Task | Readiness | Size | Needs | Save |
|---|---|---|---|---|---|
| **P8-02** | ✅ **Done in 2.24.0.** **Holdings model:** every settlement a holding with a sovereign, legal holder (a lord or the ruler), controller, administrator, claims and seat, replacing `c.owners`; rulers and lords (landed, landless, holding several) as people with kin; the story's owner conditions kept; a read-only Realm screen | Done | **L** | W-04, W-07 | v19 |
| **P8-03** | ✅ **Done in 2.25.0.** **Permissions:** `CL.rights.may(c, who, action, place)` with readable reasons, replacing the scattered checks | Done | S | P8-02 | — |
| **P8-01** | ✅ **Done in 2.26.0.** **Lords on the map:** a `lord` party per lord, landed or landless, with intentions shown on tap; handled by encounters, auto-resolve, reinforcements, contracts, news and the battle lock; lords captured and ransomed both ways | Done | M–L | P8-02, W-07 | v20 |
| **P8-04** | ✅ **Done in 2.27.0.** **Allegiance:** independent, mercenary contract, sworn vassal; release, defection, expulsion; a consequence preview; obligations | Done | M | P8-01, P8-03 | v21 |
| **P8-05** | ✅ **Done in 2.28.0.** **Fiefs and castellans:** grants; a castellan or the default steward; policies (garrison, tax, reserves, repairs); the holding's own budget and weekly report; garrisons tracked | Done | M | P8-04, P7-05, P7-10 | v22 |
| **P8-06a** | ✅ **Done in 2.29.0.** **Sieges on the map:** encirclement, preparation, starvation, surrender, relief and resolution; the AI's lords besiege at war; warnings; anti-snowball | Done | M–L | P8-01, P8-05, V2-09 | v23 |
| **P8-06b** | ✅ **Done in 2.30.0.** **The assault battle:** a generated walled map (wall, gate, ladders, courtyard), attack and defence, Simulate's wall bonus, a Debug-panel phone test | Done | M–L | P8-06a, P7-11 | — |
| **P8-07** | ✅ **Done in 2.31.0.** **Named nobles: needs, opinions and rivalries (Prototype F):** lords' needs (land, coin, men, safety, standing); relationship, interest, obligation and fear toward the player, their ruler and each other; friends, rivals and feuds; obey, negotiate, delay or refuse with reasons; the ruler's summons; grants weighed by opinion; AI lords changing realm by the player's rules; the lords' own petitions | Done | **M–L** | P8-01, P8-04, P8-06a | v24 |
| **P8-08** | ✅ **Done in 2.32.0.** **Losing and retaking land (Prototype D):** every loss path, the landless view, claims that persist, retaking by siege or petition; Prototype D as a scripted scenario and a Debug start | Done | M | P8-02–P8-07 | optional fields |
| **P8-T** | ✅ **Done in 3.0.0.** **Tuning and acceptance:** revenue and war pace, anti-snowball runs, a landed bot in Prototype G, Prototype D and F as slow tests, a validation document | Done | S–M | all above | — |

**Version:** each task a minor version (2.24.0 on); **P8-T ships 3.0.0** (D-V1).

### Phase 8's testing additions (on top of the per-task contract, §7)
- **A scripted scenario per design acceptance:** SC-19 to SC-24 and SC-44 each become a Node test on the real campaign; Prototype D (P8-08) and Prototype F (P8-07) become slow tests.
- **Invariants checked after every world day in the bots** (design §25.3): one controller and at most one legal holder per holding; no person holding a holding of a realm they aren't sworn to; no duplicate troops, money or holdings across a change of hands; a claim never pays revenue.
- **A no-player world run** (`npm run landed`, added in P8-06a): 180 days of the world alone, reporting forts taken, sieges started, lifted and won, and each kingdom's forts.
- **Phone:** P8-06b's assault map gets a Debug-panel test like Big battle 40.
- **The bots:** a "landed" campaign style (P8-05) that swears, takes a fief and keeps the default steward; Prototype G runs it from P8-T.
- **Test tiers (§7):** the whole slow suite runs at the checkpoints after P8-01, P8-05, P8-06b and P8-T; in between, each task runs only the slow files its code reaches. Prototypes D and F join the slow suite as files of their own, so they can run alone.

## 6. Phase 9 — "Kingdoms & Houses"

Every Phase 9 task is **Specified** (2026-11-22; NEXT-TASKS has each in full). The four battle-scale tasks at its head come first (owner, 2026-11-22): armies (P9-05) need them. Each task is checked against the code when it starts.

| ID | Task | Size | Needs |
|---|---|---|---|
| **P9-B1** | ✅ **Done in 3.1.0**; the owner's phone benchmark in 3.1.1 (150 at 60 fps; the size up to 200). **Battle size, measured and raised:** a phone benchmark at 40, 60, 80, 100, 120 and 150 fighters; the performance work it shows is needed (cheaper thinking and drawing for far and idle fighters); the battle size adjustable in Settings from 20 to 150, with a default chosen by the measurement | M–L | B-01, P7-11 |
| **P9-B2** | ✅ **Done in 3.2.0.** **Proportional battles, reserves on both sides:** the field shared by army size (300 against 200 at a size of 100 fights 60 against 40), both sides feeding in reserves as their men fall, and nearby parties joining a side's reserve; waves kept only for fixed encounters | M | P9-B1, V2-09 |
| **P9-B3** | ✅ **Done in 3.3.0.** **A bigger company:** no hard cap of 20; a limit up to 200 grown by Leadership, renown, companions as officers and land; wages, food, recruits, the Party screen and the world's other parties scaled to match | M–L | P9-B2, P8-05 |
| **P9-B4** | ✅ **Done in 3.4.0** (big battles' parity to P9-T). **Command in layers:** divisions you name and fill, formations per division, and four depths of command, each optional: none (a good plan chosen for you), orders by troop type, captains and placing each division, and live command on the field (timed flanks, falling back before a volley) | L | P9-B2 |
| **P9-B5** | ✅ **Done in 3.5.0** (balance at a battle size of 40 to P9-T). **The walls at the world's scale** (owner, 2026-11-22: a small task before P9-L1). P9-B3 made the garrisons three times bigger, but the walls' assault still fed them in waves of 8, so storming a fort became easy. The assault re-fitted for armies: one army a side sharing the field, the part of the garrison on the stretch under assault, ladders that take two at a time, and a stalled army withdrawing whole | S–M | P9-B3, P9-B4 |
| **P9-01** | ✅ **Done in 3.7.0** (the league's council at war, and the treasuries' growth, to P9-T). **Realms as organisations:** a treasury per realm (the crown's tenth, its own land, tolls; mercenaries, garrisons, ransoms paid from it), the ruler's purse separate, laws (a crown or a league, the crown's share, succession, the cap of fiefs, who declares war), offices (marshal, steward, chancellor) | M–L | P8-05, V2-11 |
| **P9-02** | ✅ **Done in 3.8.0** (trade and access with no effect yet; how often pacts break, to P9-T). **Diplomacy and treaties:** peace, truce, nonaggression, alliance, military access, trade and tribute, with dates, terms and breach; trust between realms; the AI treating by its interests; a Diplomacy tab | M | W-07, P9-01 |
| **P9-03** | ✅ **Done in 3.9.0** (no AI realm founded in the 180-day runs, to P9-T; your own treaty offers later). **Founding or taking a kingdom:** realms founded in play (D-P9f), independent holdings, recognition, vassals, ruling delegated to officers by policy (SC-41), by the player or an AI lord | L | P8-04, P8-08, P9-01, P9-02 |
| **P9-04** | ✅ **Done in 3.10.0** (no rising in a year of the world alone, to P9-T). **Rebellion and deposition:** grievances into factions around a claimant, warnings, the ruler's responses, demands, civil war and its outcomes; the deposed play on (SC-26, SC-27) | L | P8-07, P9-03 |
| **P9-05** | ✅ **Done in 3.11.0** (armies often go home with nothing to do; no capital fell in five worlds of 180 days; to P9-T). **Armies and campaigns:** armies of several parties under a commander, raised by summons, with objectives (besiege, relieve, raid, pursue, defend) and supply; battles of armies; capitals that can fall (D-P9h) | L | P8-06a, P8-06b, P9-B4, P9-01 |
| **P9-06** | ✅ **Done in 3.12.0** (open for P9-T: few marriages; Valedorn lost every fort on one landed seed; Phase 8 exit, Prototypes D and F fail since 3.11.0). **Houses, marriage and claims:** houses as entities, marriage with agency (the player too), deaths (D-P9g), succession by the realm's law, claims that outlive their holder; no generations by default | M–L | P8-07, P9-01, P9-04 |
| **P9-L1** | ✅ **Done in 3.6.0.** **The living lords' loose ends** (from P8-07 and P8-08): lords ransoming each other's kin, asking each other for men, the land-hungry seeking sieges beyond the summons, the "escort my caravan" petition, and getting a lost fort back for service as well as for a price | M | P8-07, P8-08 |
| **P9-07** | ✅ **Done in 3.13.0** (open for P9-T: packs tried in the desktop pane only; the official world stays in data/*.js). **Modding:** the world package as a documented JSON format, namespaced ids, data-only packs in IndexedDB with precise errors, saves tied to their packs (SC-33) | M–L | W-04 |
| **P9-08** | ✅ **Done in 3.14.0** (open for P9-T: the coast's wars end in a truce within days and seldom return; played in the desktop pane only). **Creator tools and a second world:** a pack checker, a map preview, a smaller second official world the bots play | L | P9-07 |
| **P9-T** | ✅ **Done in 4.0.0** (open for P10-00: wars on 9–18% of days, few risings, a realm can lose its last fort). **Tuning and acceptance:** (no run over 20 minutes; the long runs and the checkpoint moved to P10-00, owner 2026-11-24) a ruler style in Prototype G, design §18.9 as a scripted campaign, SC-01–44 accounted for, `docs/PHASE-9-VALIDATION.md` | M | all above |

## 6b. Phase 10 — "Ways In"

**Specified 2026-11-24 with the owner, and re-ordered the same day.** You choose a kingdom and one of five origins. Each origin's opening quest is a small tutorial that leads to the same common quest. After it the world is open, as in Mount & Blade: the main story can be followed, or the world played as a sandbox. The owner may add tasks from play. The full specifications are in NEXT-TASKS.

| ID | Task | Size | Needs |
|---|---|---|---|
| **P10-00** | ✅ **Done in 4.3.1.** **Phase 9's long runs and checkpoint** (moved from P9-T): the 10- and 30-year tools, built on short slices the evening of the night run; then the night run (the long runs, the whole slow suite, the full browser suite, `docs/PENDING-CHECKS.md`). Runs only when the owner asks for the night run; the next task fixes what it found | M | — |
| **P10-01** | ✅ **Done in 4.1.0.** **Map speed and the Wait screen:** Normal (1 game hour a second, the new default) and Fast (4, today's), a HUD button and a setting, and a hint; a Wait screen of days and hours that fades out and back, runs the world on, and stops for an encounter | M | P9-T |
| **P10-02** | ✅ **Done in 4.2.0.** **One world:** the Sundered Coast joins the map as a region; the world chooser and the second official world go; older saves refused | M–L | P10-01 |
| **P10-03** | ✅ **Done in 4.3.0.** **Walkable towns:** every capital and free city, each with its own layout and people | L | P10-02 |
| **P10-04** | ✅ **Done in 4.4.0.** **Choose your kingdom, and the main story from anywhere:** a start town per realm; the story's people and places by role; Q1 becomes the common quest | L | P10-03 |
| **P10-05** | ✅ **Done in 4.5.0.** **Origins, the frame and the first three:** the unhorsed traveller, the impoverished noble, the farmhand; every origin ends in about the same state, with one small edge | L | P10-04 |
| **P10-06** | ✅ **Done in 4.6.0.** **Origins, the scout and the peddler,** and the balance check over all five | M | P10-05 |
| **P10-07** | ✅ **Done in 4.7.0.** **Onboarding and hints:** a guide for the main beginner steps with any origin, hints for the rest, one setting to turn them off, How to Play by stage | M | P10-06 |
| **P10-08** | ✅ **Done in 4.8.0** (in part, as planned). **UI and menus** toward the references (renderer changes allowed; partial is fine); seeing further on the map and a light fog of sight (owner, 2026-11-25); quest bands named on the map | L | P10-07 |
| **P10-09** | ✅ **Done in 4.9.0.** **Women soldiers** in two realms and one bandit type (15% of recruits, their own lines), and a few placeholder portraits | M | P9-T |
| **P10-G1** | ✅ **Done in 4.10.0.** **The art kit in the game** (D-P10k, owner 2026-11-25): the demo's code-drawn kit as production modules, the canvas at the screen's real pixels with a Sharpness setting, a look for every troop and companion, culture sets, `docs/ART-STYLE.md`, the Art gallery | M–L | P10-09 |
| **P10-G2** | ✅ **Done in 4.11.0.** **Battles in the new art:** every unit, map, the assault, overlays and effects; big-battle simplification; the battle sprites removed | L | P10-G1 |
| **P10-G3** | ✅ **Done in 4.12.0.** **Towns in the new art:** all eight walkable towns from building specs, by culture, with life and night; the town sprites removed | L | P10-G1 |
| **P10-G4** | ✅ **Done in 4.13.0.** **The world map in the new art:** terrain, settlements and parties as miniatures, siege camps; the fog, labels and taps kept | L | P10-G3 |
| **P10-G5** | ✅ **Done in 4.14.0.** **The UI and portraits in the new art:** portraits from the figure parts, the hero, troops, house arms and banners, vector icons, the battle HUD and Prepare in the frame, home-screen icons | M–L | P10-G2 |
| **P10-G6** | ✅ **Done in 4.15.0.** **The old graphics removed:** every sprite, the manifest, `js/assets.js`, the Graphics Demo and the `crownless-art` skill; the asset guard and visual baselines re-made | M | P10-G1–G5 |
| **P10-T** | ✅ **Done in 5.0.0.** **Tuning and acceptance:** the world's open tuning (wars, risings, deaths), the old failures, the origins' balance, `docs/PHASE-10-VALIDATION.md`; ships 5.0.0 | M | all above |

## 6c. Phase 11 — "The Art of War" (planned for 6.0.0)

**Specified 2026-11-26 at 5.0.0 (commit 4c0a044); started the same day: P11-00 done in 5.0.1 (the 5.0.0 baseline in `docs/PHASE-11-VALIDATION.md`), P11-01 in 5.1.0 (one combat profile, battles identical), P11-02 in 5.2.0 (two weapons, one gear check), P11-03 in 5.3.0 (level 20, two skills, requirements), P11-04 in 5.4.0 (the equipment you see), P11-05 in 5.5.0 (melee rhythm and defence: milestone M1, played and approved), P11-06 in 5.6.0 (armour, weight and movement), P11-07 in 5.7.0 (bows and crossbows), P11-08 in 5.8.0 (fighting from the saddle); every later task waits for the owner's word.** Easy to fight, rewarding to fight well, meaningful to command. The design, the 5.0.0 assessment (why holding Attack wins), the progression budget, the art plan, the controls, the tournament framework, the balance, save, performance and playtest strategies, the acceptance criteria, the risks and the decisions are in [`PHASE-11-PLAN.md`](PHASE-11-PLAN.md); each task's specification and Brief in NEXT-TASKS ("Phase 11"). Six milestones the owner plays (M0–M6, plan §5).

| ID | Task | Size | Needs |
|---|---|---|---|
| **P11-00** | **Baseline, measuring tools and the inherited checkpoint:** duel and tactics labs, frame-time percentiles, XP pace, the owner's 5.0.0 phone session (the pending night-run checks come whenever the night run does); `docs/PHASE-11-VALIDATION.md`. 5.0.1 | M | — |
| **P11-01** | **One combat profile for every fighter,** read by combat, AI, art, auto-resolve and previews; identical battles to 5.0.0 (golden tests) | L | P11-00 |
| **P11-02** | **Carried and wielded:** a second weapon and a quiver slot, the shield stowed for two-handed and ranged weapons, kept preferences, one gear check with findings in words everywhere, the one-place invariant | M–L | P11-01 |
| **P11-03** | **The progression budget and requirements:** the cap and curve (D-P11b), Two-Handed and Polearm (D-P11c), Agility's job, requirements by a budget rule on base values | M–L | P11-02 (D-P11b, D-P11c decided) |
| **P11-04** | **The equipment you see:** the hero, companions and tournament fighters drawn in their real gear and mount; mounted as a state not a role; item looks and icons; cache signatures | M–L | P11-02 |
| **P11-05** | **Melee rhythm and defence** (M1): the hero on everyone's rules (D-P11d), timing per family, costly whiffs, target caps, capped stagger, shield pressure and the Shield skill, weapon guard, honest guard reactions, the first new weapons | L | P11-01, P11-04 (D-P11d decided) |
| **P11-06** | **Armour, weight and movement:** personal load, Agility and Riding mitigation, armour pierce, seven viable styles | M | P11-05 |
| **P11-07** | **Bows and crossbows in your hands:** hold to draw, assisted aim, range in the flight, swept collision, a quiver per battle, the Archery skill | L | P11-05, P11-06 |
| **P11-08** | **Fighting from the saddle:** horses in battle, the lance, Riding, field rules, unhorsing, dismount, mounted archery with weaknesses | L | P11-06, P11-07 |
| **P11-09** | **Controls, feedback and teaching** (M2): one switch control, context icons, every stuck-input case, the hints and How to Play | M | P11-05, P11-07, P11-08 |
| **P11-10** | **Fighters who think:** AI styles in data, reaction delays, spacing, opportunism, archers and riders that behave, tournament styles, detail by distance | L | P11-05, P11-07, P11-08 |
| **P11-11** | **Troops by their weapons:** profiles authoritative, tiers by kit and style, cultures distinct in battle, fine kit, companions and lords on profiles; trees and women's lines kept | M–L | P11-10 |
| **P11-12a** | **The storybook look: baseline and integration analysis** (D-P11m): the original P11-12 scenarios measured at 5.11.0 (40, 100, 150, 200; mixed, mounted and archer heroes, cavalry, archers, a siege, reinforcements; zooms; every Sharpness), the Sharpness parity guard, the visual baseline, `docs/STORYBOOK-INTEGRATION.md`. 5.11.1 | M | P11-11 |
| **P11-12b** | **The Stonebridge vertical slice:** the v0.7 character system in the native rig (every look part, item and pose from the game's own timing, mounted, portraits from the same features) and Stonebridge in the approved look; **the owner accepts the slice**. 5.12.0 | L–XL | P11-12a |
| **P11-12c** | **The environments:** the other seven towns, every battlefield and siege, the world map and its miniatures, layouts and collision unchanged. 5.12.1 | XL | P11-12b accepted |
| **P11-12d** | **One UI language** across every existing screen, icons by item look, landscape phones first; Prepare and the report stay for P11-15. 5.12.2 | L | P11-12b |
| **P11-12e** | **Performance, caches, visual regression and acceptance** (M3): the original P11-12's budget (60 fps at 40 at Balanced, 30 at 200 on the phone, or the owner accepts the measured size), bounded caches, identical results at every Sharpness; **the owner accepts the graphics and the phone**. 5.12.3 | M–L | P11-12c, P11-12d |
| **P11-13** ✅ | **Formations and orders that hold:** slots and leash, frontage, flanks, each formation's character, cohesion, order states on the field | L | P11-11 |
| **P11-14** ✅ | **Combined arms and the tactics lab:** terrain, screens, counters, Auto and presets, the enemy's plan; seven controlled comparisons | M–L | P11-13 |
| **P11-15** ✅ | **Prepare and the battle report** (M4): the hero's loadout and mount, known enemy information, terrain notes, a one-screen report with more on request | M | P11-14 |
| **P11-16** ✅ | **Regional arms:** six to eight pieces from the realms' identities (D-P11g for the horse bow) | M | P11-11, P11-03 |
| **P11-17** ✅ | **Masters at arms:** instructors, short practical training on the duel engine, permanent unlocks, paid retraining, the practice yard | L | P11-16 |
| **P11-18** ✅ | **The walls and other special fields:** no horses on walls, long weapons on ladders, archers and shields on the walkway; siege parity re-measured | M | P11-13, P11-08 |
| **P11-19** ✅ | **The lists** (M5): tournament formats as data, traditions by host (D-P11h), the standard lists, own-arms duels and an archery contest required; announced before the fee | L | P11-10, P11-17 |
| **P11-20** ✅ | **Auto-resolve, military balance and the world:** troop power from profiles, measured composition effects, honest odds in words, parity, `landed`, the economy | M–L | P11-14, P11-18, P11-19 |
| **P11-T** ✅ | **Tuning and acceptance** (M6): plan §19's criteria, SC-53 onward, the night run, the owner's sessions, the sample pack's range; shipped **6.0.0** | M | all above |

## 6d. Phase 12 — "The Living World" (shipped in 7.0.0, 2026-12-13) ✅

**Specified 2026-11-28 at 5.19.0 (commit ae80c6d), from the owner's Phase 12 assignment; planning only, nothing built.** It starts after 6.0.0, with the baseline P12-00. The aim: make the existing game enjoyable, understandable, responsive, rewarding, balanced and worth returning to, **without new independent systems** (D-P12a). The design, the verified starting points (with the places where the assignment's figures differ from the code), the provisional numbers, the debug policy, the boundary with Phases 11 and 13, the open questions and what became of the preliminary roadmap's areas are in [`PHASE-12-ROADMAP.md`](PHASE-12-ROADMAP.md) (the preliminary roadmap of 2026-11-26 kept there as Appendix A); each task's specification and Brief in NEXT-TASKS ("Phase 12"). Authored narrative is Phase 13's, preliminary ([`PHASE-13-ROADMAP.md`](PHASE-13-ROADMAP.md), D-P12b). Seven milestones the owner plays (M0–M7, plan §6). The numbers in the tasks are the owner's provisional starting values unless marked decided.

| ID | Task | Size | Needs |
|---|---|---|---|
| **P12-00** | **The 6.0.0 baseline:** battle timing (first contact, decisive moment, attacks landed and missed), early-game defeats by kingdom and origin, travel and sight labs, XP by career, economy, world health; the owner's M0 notes; `docs/PHASE-12-VALIDATION.md`. 6.0.1 | M | 6.0.0 |
| **P12-01** | **Debug tuning:** `CL.tuning`, one registry over the production defaults with ranges, help and reset; session-only, never saved; the home of the three legacy switches | S–M | P12-00 |
| **P12-02** | **Battle deployment and the global cap** (D-P12c): role caps off (legacy switch), the battle size a real cap on active fighters for both sides, arrivals that never break it | M | P12-01 |
| **P12-03** | **Daylight by default** (D-P12d): no automatic darkening on the map or in towns (legacy switch); every time rule unchanged | S | P12-01 |
| **P12-04** | **World-map miniatures to scale** (D-P12e): settlements and parties scale with the terrain; labels and tap areas stay screen-sized (legacy switch). **M1** | M | P12-01 |
| **P12-05** | **The Relaxed map speed** (D-P12g): Relaxed 0.25 (provisional) the default, Normal 1 and Fast 4 kept; outcomes independent of the speed | S–M | P12-01 |
| **P12-06** | **Times of day on the HUD** (D-P12h): "Day 14, Afternoon", the exact time on request; the clock untouched. **M2** | S | P12-05 |
| **P12-07** | **Your look** (D-P12n): skin, hair, hairstyle, facial hair, eyes, cloak and face presets, Custom colours, a large live preview, Randomise and Reset, changeable from the sheet; one look everywhere | M–L | P12-01 |
| **P12-08** | **Progression to 99** (D-P12k, D-P12l): caps 99 / 20 / 20, starts at 1, five points at creation, the exponential curve, the rank contract | L | P12-07 |
| **P12-09** | **Attributes and skills across their new ranges** (D-P12m): every effect on the contract, rank 1 a capable beginner, requirements re-set, Charisma's value. **M3** | L | P12-08 |
| **P12-10** | **Sight rebalanced** (D-P12f): base 16, night 0.8, forest 0.75 and the rest provisional; NPC detection balanced on purpose | M | P12-09 |
| **P12-11** | **Movement** (D-P12i): the hierarchy, one size factor for all, armies by effective pace (yours too), the horse fading with size, one effective speed everywhere, debug base speeds | L | P12-09 |
| **P12-12** | **A safe opening, and what slower travel changes** (D-P12j): early-game risk by existing levers; deadlines, food, wages, caravans, sieges measured and fixed or handed on. **M4** | M | P12-05, P12-10, P12-11 |
| **P12-13** | **Melee targets and accuracy** (D-P12o): one target for ordinary blows, two for great weapons, 30% secondary (provisional), a seeded accuracy once per opportunity | M–L | P12-02, P12-09 |
| **P12-14** | **Battle tempo, morale and durations** (D-P12o): separate experiments then combined, toward the duration targets; auto-resolve and the economy reviewed | L | P12-13 |
| **P12-15** | **Archery's aiming area** (D-P12p): one dispersion model for the picture and the shot, no second roll, satisfying to Archery 20. **M5** | L | P12-09 |
| **P12-16** | **World balance and the system links:** the inherited runaway realm, wars, risings, survival; the links map | M–L | P12-12 |
| **P12-17** | **Recruitment, replenishment and recovery** (narrowed: no manpower pool) | M | P12-14, P12-16 |
| **P12-18** | **Trade, the merchant and the mill** (narrowed: no new enterprises) | M–L | P12-12, P12-16 |
| **P12-19** | **Contracts and world events** (narrowed: existing kinds) | M | P12-12, P12-14 |
| **P12-20** | **The company's people shown** (presentation only) | M | P12-14 |
| **P12-21** | **Politics, fiefs and delegation made clear** (courtship deferred) | M–L | P12-16 |
| **P12-22** | **Tournaments, the Journal and coming back** (no recap subsystem) | M | P12-09, P12-14 |
| **P12-23** | **XP that grows with your deeds** (D-P12t): battle victories by the enemy defeated, trade by profit, conquest chunks, weekly XP for holdings and more for a monarch, quests, contracts and tournaments by scale; the final tuning on the final game. **M6** | M–L | P12-14, P12-17, P12-18, P12-19, P12-21 |
| **P12-24** | **Battle balance after accuracy and tempo** (opened 2026-12-10 from P12-T's night run): fought battles back near the stated odds alone, outnumbered, in big battles and at a fort; the owner chooses the levers | M–L | P12-23 |
| **P12-25** | **Fought fights against the odds: the open rows** (opened 2026-12-11 from P12-24): `battle-parity`'s four open rows, the careful first week, Auto in even fights | M–L | P12-24 |
| **P12-26** | **Strength sums against fought fights** (opened 2026-12-12 from P12-25): the lone hero, close, outnumbered and the siege attack valued as they fight; the careful first week; Auto in even fights | M–L | P12-25 |
| **P12-27** | **The opening under honest odds** (opened 2026-12-12 from P12-26): fighters counted in the odds, with the opening's bands, first contract and recruits tuned so a lone new hero has fights they can win; the careful first week; the Gate C bot | M–L | P12-26 |
| **P12-T** ✅ | **Integrated validation and acceptance** (M7): the whole game against the baseline, the night run, the owner's sessions (M7 deferred, 2026-12-13); shipped **7.0.0** | M–L | all above |

## 7. Order, versions, saves and the per-task contract

### Order
1. **W-00, then H-01.** Browser tests and test hygiene come first, so every later task can add tests and measure reliably.
2. **W-01 and W-02,** each extending W-00's browser tests. Then **W-03**.
3. **W-04** (data-driven world, no hard-coded bounds). It can run in parallel with W-01–W-03, since it touches different files.
4. **W-06's fixtures:** generated from the real 2.0.0 build **before** any content changes (as for every earlier schema step).
5. **W-05a,** then **W-05b + W-06 together in one build,** then **W-05c**. (2026-11-19: W-06 dropped by decision D-W2; W-05b refuses old saves instead, in 2.7.0.)
   
   **Why together:** a build with the bigger map but no migration would load 2.0 saves with unshifted coordinates; with `main` deployed to Pages, that would hit real players.
6. **W-07,** then **W-08.** **W-09** if the owner chooses impassable terrain (D-W4), or before P7-04's "Avoid danger" routes.
7. **B-01** early in Phase 7, then Phase 7 roughly in table order (P7-04 before P7-02; P7-05 before P7-06).
8. **Phase 8** in the build order of §5 (re-specified 2026-11-20): P8-02, P8-03, P8-01, P8-04, P8-05, P8-06a, P8-06b, P8-07, P8-08, P8-T. W-09 is not needed: sieges and lords move on passable terrain.
9. **Phase 9** (specified 2026-11-22): **P9-B1, P9-B2, P9-B3, P9-B4, P9-B5**, then **P9-L1**, **P9-01, P9-02, P9-03, P9-04, P9-05, P9-06, P9-07, P9-08**, **P9-T**. P9-B1's phone measurement decides how far P9-B2 and P9-B3 can go. Each task is a minor version from 3.1.0; P9-T ships 4.0.0. Whole-suite checkpoints after P9-B2, P9-B4, P9-04 and P9-06; P9-T's moved to P10-00 (owner, 2026-11-24).
10. **Phase 10** (specified 2026-11-24, re-ordered the same day): **P10-01** to **P10-09**, then **P10-T**. **P10-00** runs on the owner's night run, whenever asked. Then the art, in order (D-P10k, owner 2026-11-25): **P10-G1** to **P10-G6**, then **P10-T**. Each task is a minor version in build order from 4.1.0 (the art 4.10.0 to 4.15.0); P10-00 is a patch; P10-T ships 5.0.0. No fixed whole-suite checkpoints: a task that needs a long run asks "now, or the next run?", and deferred checks go in `docs/PENDING-CHECKS.md`.
11. **Phase 11** (specified 2026-11-26, not started): **P11-00** (5.0.1; its short measurements only), then **P11-01** to **P11-20** in table order (P11-03 and P11-04 may run side by side), then **P11-T** (6.0.0). The owner plays each milestone (M1 after P11-05, M2 after P11-09, M3 after P11-12e (and the Stonebridge slice accepted after P11-12b), M4 after P11-15, M5 after P11-19, M6 at P11-T) before the next task starts. Long runs as Phase 10 (D-P10a, D-P10f); **the night run comes whenever the owner chooses during Phase 11, not necessarily at its start** (owner, 2026-11-26), and runs `docs/PENDING-CHECKS.md` on the build current then.
12. **Phase 12** (specified 2026-11-28, not started; it waits for 6.0.0): **P12-00** (6.0.1), **P12-01**, then **P12-02** beside **P12-03**, **P12-04** (M1); **P12-05**, **P12-06** (M2); **P12-07**, **P12-08**, **P12-09** (M3); **P12-10** beside **P12-11**, then **P12-12** (M4); **P12-13**, then **P12-14** beside **P12-15** (M5); **P12-16**, then **P12-17** to **P12-22** in the pairs of PHASE-12-ROADMAP §6, then **P12-23** (M6); **P12-T** (M7, 7.0.0). The owner plays each milestone before the next task starts. Long runs as Phase 10 and 11 (D-P10a, D-P10f).
13. **Phase 13** (preliminary, D-P12b): authored narrative after 7.0.0. **The guided opening started 2026-12-13** with P13-00 (7.0.1), P13-01 (7.1.0), P13-02 (7.2.0), P13-03 (7.3.0), P13-04 (7.4.0), P13-05 (7.5.0) and P13-T (7.6.0; M8, the owner's play, deferred), in `docs/PHASE-13-PLAN.md`'s order. The rest of Phase 13 (P13-06 to P13-V, `docs/PHASE-13-PLAN.md` §6, planned 2026-12-14) comes after Phase 14, from 8.1.0, milestone M10. Started 2026-12-18: P13-06 (8.1.0, ✅ done 2026-12-18), P13-07 (8.2.0, ✅ done 2026-12-18; the remarks table confirmed by the owner, D-P13m), P13-08 (8.3.0, ✅ done 2026-12-19), P13-09 (8.4.0, ✅ done 2026-12-19), P13-10 (8.5.0, ✅ done 2026-12-19), P13-11 (8.6.0, ✅ done 2026-12-20), P13-12 (8.7.0, ✅ done 2026-12-20), P13-13 (8.8.0, ✅ done 2026-12-20), P13-V (8.9.0, ✅ done 2026-12-20; M10, the owner's play, deferred), P13-14 (8.10.0, ✅ done 2026-12-20).
14. **Phase 14, the painted look** (planned 2026-12-14 from `codex/p14-graphics-handover`): P14-00 (7.6.1, ✅ done 2026-12-14), P14-01 (7.7.0, ✅ done 2026-12-14), P14-02 (7.8.0, ✅ done 2026-12-14), P14-03 (7.9.0, ✅ done 2026-12-14), P14-06 (7.10.0, ✅ done 2026-12-14), P14-07 (7.11.0, ✅ done 2026-12-14), P14-08 (7.12.0, ✅ done 2026-12-14), P14-04 (7.13.0, ✅ done 2026-12-15), P14-05 (7.14.0, ✅ done 2026-12-16), P14-11 (7.15.0, ✅ done 2026-12-17), P14-12 (7.16.0, ✅ done 2026-12-17), P14-09 (7.17.0, ✅ done 2026-12-18), P14-10 (7.18.0, ✅ done 2026-12-18), P14-T (8.0.0, ✅ done 2026-12-18; M9, the owner's art gate, deferred to the owner's checks at the end), then two lanes side by side (figures and portraits: P14-02, -03, -06 to -10; places: P14-04, -05, -11, -12), then P14-T (8.0.0, M9, the owner's only art gate). `docs/PHASE-14-PLAN.md` After it, P14-FIXES (8.11.0, ✅ done 2026-12-21): the graphics fixes from the Stonebridge demo. Then UX-PIXEL (8.12.0, ✅ done 2026-12-21): the Pixel Keep Fine interface, which replaces the weathered menus of P14-12 (D-P14b); the Places setting now chooses only the scenery.
15. **Phase 15, fields from the land** (planned 2026-12-21): P15-00 (8.12.1, ✅ done 2026-12-21), P15-01 (8.13.0, ✅ done 2026-12-21), P15-02 (8.14.0, ✅ done 2026-12-22), P15-03 (8.15.0, ✅ done 2026-12-22), P15-04 (8.16.0, ✅ done 2026-12-22), P15-05 (8.17.0, ✅ done 2026-12-22), P15-T (9.0.0, ✅ done 2026-12-22). Phase 15 complete in 9.0.0. After it, MAP-LAB (9.1.0, ✅ done 2026-12-22; Codex's `codex/map-lab-approved-world-art`, its map tests steadied by Claude): the approved procedural world map (D-ML). Then UX-DOCK (9.2.0, ✅ done 2026-12-22; Codex's `codex/ux-dock-town-navigation`, its browser tests brought up to date by Claude): the campaign dock and compact town menus. No live gate: the plays go in `docs/PENDING-CHECKS.md`. `docs/PHASE-15-PLAN.md`.
16. **Phase 16, the same game at more frames** (specified 2026-12-23, owner D-P16): P16-00 phone diagnostics (Debug → Performance: quick and full test suites with a stage profiler and a report to copy or download; the headless runner uses the same suite); P16-01 byte-aware graphics caches; P16-02 painted head caching; P16-03 shared map visibility context; P16-04 exact combat spatial queries; P16-05 static battlefield rendering; P16-06 world map drawing; P16-T integrated acceptance. Done: P16-00 (9.2.3), P16-00b (9.2.5), P16-03 (9.3.0), P16-06 (9.4.0), P16-02 (9.5.0), P16-04 (9.6.0), P16-01 (9.7.0), P16-07 (9.8.0), P16-08 (9.9.0), P16-09 (9.10.0), P16-T (9.10.1). P16-05 is not needed. The owner's Full test on both phones is what remains. Added by the owner on 2026-12-25 (D-P16i): P16-07 smooth map zoom, P16-08 one clean main menu, P16-09 a loading screen for the map and the faces; then P16-T. The owner's two phone reports (2026-12-24) set the order: P16-00b (trustworthy phone runs, new) → P16-03 → P16-06 → P16-02 → P16-04 → P16-01 → P16-T, with P16-05 held (D-P16g, D-P16h). Only these six optimizations, D-P16i's three tasks, baseline and acceptance; no reduction in graphics, animations or gameplay quality. Exact seeded frame/RNG parity, frozen reference/candidate art checks and paired measurements. Plan/Briefs/needs: `docs/PHASE-16-PLAN.md`; results: `docs/PHASE-16-VALIDATION.md`. Readiness and parallel file ownership in the phase plan; versions assigned at merge, no new live owner gate.
17. **Phase 17, the first hour** (planned 2026-12-25, owner D-P17a and D-P17b; under way, P17-00 done in 9.10.3, P17-01 in 9.17.2, P17-02 in 9.11.0, P17-03 in 9.12.0, P17-04 in 9.13.0, P17-05 in 9.14.0, P17-06 in 9.15.0, P17-07 in 9.16.0, P17-08 in 9.17.0, P17-09 in 9.20.0, P17-10 in 9.21.0, P17-11 in 9.22.0, P17-15 in 9.23.0, P17-14 in 9.24.0, the measured half of P17-16 in 9.24.2, P17-18 in 9.25.0, P17-19 in 9.26.0, P17-31 in 9.27.0, P17-32 in 9.28.0, P17-29 in 9.29.0, P17-24 in 9.30.0, P17-26 in 9.31.0, P17-22 in 9.32.0, P17-23 in 9.33.0, P17-28 in 9.34.0, P17-17 in 9.35.0, P17-37, P17-38 and P17-39 in 9.36.0, P17-40 in 9.37.0, P17-41 in 9.38.0, P17-12 in 9.18.0, P17-13 in 9.19.0): **Part A** P17-00 to P17-15 rebuild the first hour, a first quest that guides the player into the game and the world by doing and can be skipped, then P17-16 at milestone **M11** (the owner's play and five newcomers) and P17-17 (an opening for each kingdom). **Part B** P17-18 to P17-21 battles, sieges, odds, difficulty and sound; **Part C** P17-22 to P17-26 screens and controls; **Part D** P17-27 to P17-30 land, realm screens, the ending and ambitions; **Part E** P17-31 to P17-36 downloads, offline play, credits, testers' saves, browsers and watched plays; **Part F** P17-37 to P17-42 the first tester's points (2027-01-01): tap to walk in the drill, no selected text, the iPhone's colour picker, women's faces, a man or a woman, women in the world; **P17-T** at milestone **M12**. Order for Part A: 00, 01, 02, 03, 04, 05, 06, 07, 08, 12, 13, 09, 10, 11, 14, 15, 16. Plan, Briefs, needs and pairs: `docs/PHASE-17-PLAN.md`; results: `docs/PHASE-17-VALIDATION.md`. Versions assigned at merge.

### Versions (owner decision D-V1)
- **From D-AG1 (2026-11-27):** a version is given when a task's branch is merged into `main`, the next minor in merge order (the plan's numbers are only the expected order); branches never bump it.
- Proposed: each finished task bumps the minor version (2.1.0, 2.2.0, …); fixes bump the patch.
- The end of Phase 8 shipped **3.0.0**, the end of Phase 9 **4.0.0**, the end of Phase 10 **5.0.0**, the end of Phase 11 **6.0.0** (P11-00 5.0.1, then 5.1.0 to 5.20.0; D-P11l), and the end of Phase 12 **7.0.0** (P12-00 6.0.1, then 6.1.0 to 6.27.0; D-P12s). Phase 13 has no version.
- H-01 and documentation-only work bump the patch.

### Save schema steps (each with a migration, fixtures from the build before it, and SAVE-FORMAT updated)
| Schema | Task | Change |
|---|---|---|
| — | W-05b | No schema step: the world id changed (`sundered_realm`), so saves of the old March are refused and kept (D-W2). v10 is free for the next change |
| v10 | W-07 (2.9.0) | Relations between kingdoms (war, peace) |
| v12+ | Phase 7 tasks with "Save: yes", in the order they ship | One step per task, never two tasks in one step |
| v19 | P8-02 | Holdings and people: `c.owners` → `c.holdings`, rulers and lords in `c.people`. Fixtures from 2.23.0 first (`tests/fixtures/saves-2.23/`) |
| v20 | P8-01 | Lords' parties, prisoners (`c.prisoners`) |
| v21 | P8-04 | Allegiance (`c.allegiance`) |
| v22 | P8-05 | Fief administration: garrisons, policies, prosperity, the holding's book |
| v23 | P8-06a | Sieges (`c.sieges`) |
| v24 | P8-07 | Nobles' opinions (of the player, the ruler and each other), debts, petitions and history |
| v25 | P9-01 | Realm treasuries and books, offices, laws where they differ from the data |
| v26 | P9-02 | Treaties, trust between realms |
| v27 | P9-03 | Realms founded in play, the player's realm and policies, independent holdings |
| v28 | P9-04 | Factions, demands, rebellions |
| v29 | P9-05 | Armies, raids' effects |
| v30 | P9-06 | Houses, marriages, deaths, heirs |
| (none) | P9-07 | A save's packs: an optional `packs` field, so no schema step (3.13.0) |
| (none) | P9-08 | A save's world was already recorded (`worldId`); a save of the other official world opens that world (3.14.0) |
| later | Phase 9 | Re-specified at its start |
| (none) | Phase 10 | Old saves ignored (D-P10g): new state by `sanitize` defaults; the world's edition 2 refuses saves from before 4.2.0. The code is at **v30** |
| (none) | P11-02 | `equipment.weapon2`, `equipment.ammo`, `loadout` by `sanitize` defaults (D-P11a: old saves ignored, no migration or fixtures) |
| (none) | P11-03 | `character.spent`, `character.training`, the skills `two_handed` and `polearm`, `level` to 20, by `sanitize` defaults |
| (none) | P11-03 | Two new skills, `character.training` (defaults) |
| (none) | P11-17 | Training progress and unlocks (defaults) |
| (none) | P11-19 | Tournament formats per host, the bracket's format and loaned kit (defaults) |

**Device settings** (text size, zoom levels) need no schema step. They live in `crownless_settings`, whose loader already fills missing keys with defaults.

### The per-task contract (from v2, `docs/V2-PLAN.md` §5, with additions)
- **Green:** `npm test` and `npm run lint` pass. From W-00 on, the browser tests pass too. From P8-01 on, the longer suites run where a task needs them and at checkpoints (owner, 2026-11-20; "The test tiers" below).
- **Tested:** new logic gets Node tests. New screens, controls or gestures get browser tests (W-00). New saved state gets a migration, fixtures and a save round-trip test.
- **Played:** checked in a real browser at desktop and phone landscape size (812×375). Performance-sensitive tasks (W-03, W-05, W-07, P8-06, P9-05) add or extend a Debug-panel test for the owner's phone, as PROTO-A and SC-34 did.
- **Explained:** How to Play and the first-time tips cover new player-facing systems. Debug tools cover new state, so testers can reach it.
- **Art:** tasks that add places, troops or icons write an **asset request list** for the art team (`docs/ASSETS.md`) and ship with placeholders. Art never blocks a task.
- **Versioned:** the version in its five places; ROADMAP, this plan, NEXT-TASKS (marked done), README and the v1 documentation updated; SAVE-FORMAT for schema steps.
- **Owner-gated:** never push, tag, open pull requests or publish releases. From D-AG1 (2026-11-27): an agent commits its own validated work on its own branch and merges it into `main` by `docs/AGENTS-WORKFLOW.md` once the owner has accepted what needs accepting; before that, commits only when the owner asked.

### The test tiers (owner, 2026-11-20)
The slow suite takes about 28 minutes, nearly all of it the 60-campaign story check (`tests/slow/gate-d-campaigns.test.js`, about 27 minutes; the other eleven take 1–2½ minutes each and run beside it). The full browser suite takes about 3 minutes. So, from P8-01 on:

| Tier | What | When |
|---|---|---|
| **Every task** | `npm test` and `npm run lint`; the task's own browser specs, desktop and phone; `layout`, `text-size` and `settlement` specs when the task changes a screen, the HUD, `index.html` or `style.css` | Always |
| **Full browser suite** | `npx playwright test` | When a task changes shared UI (the HUD, the settlement menu, the overlay, `style.css`, `index.html`), and at every checkpoint |
| **The slow files the task touches** | `node --test tests/slow/<file>` for each one the task's code reaches (table below) | When the task changes what they exercise |
| **The whole slow suite** | `npm run test:slow` | At the checkpoints: after **P8-01**, **P8-05**, **P8-06b** and **P8-T** (every two or three tasks), and before any build the owner plays on the phone |

| Slow file | Exercises | Run it when a task changes |
|---|---|---|
| `gate-d-campaigns` | Every quest and ending from a fresh start (P10-04: 7 campaigns in each of the six kingdoms, 42), and the sandbox after the ending | The story, quests, dialogue, the story's cast, its forts or their villages, anything that can move a story fort, or travel between the story's places |
| `battle-parity`, `battle-extras` | Fought against simulated odds; formations, high ground, the wagon | Combat, units, auto-resolve, reinforcements, battle maps (P8-06b's assault) |
| `campaign-bots` | No stalls over eight seeds; a short Prototype G | The campaign loop: money, wages, recruiting, contracts, encounters, the bots' styles |
| `world-sim` | 80 parties over 90 days, save size, long rests | World parties, their counts and budgets (P8-01's lords), anything new in the save that grows with time |
| `happenings-bots` | World events over 90 days | World events, or what they depend on (owners, parties) |
| `phase7-exit` | Followers, detachments, the mill and events over 90 days | Followers, detachments, businesses, the accounts |
| `test-world` | The three-kingdom test world plays and reloads | The world package, its data rules (seats, nobles), anything that might assume the Sundered Realm |

Each task's report says which tiers ran, and which slow files were skipped and why. A checkpoint that fails is fixed before the next task starts.

### From P9-L1: one task, one section (owner, 2026-11-23)
Each remaining Phase 9 task in `docs/NEXT-TASKS.md` ends with a **Brief**: where to start in the code, the defaults already decided, the save step, the build order, the tests to write, the exact checks to run, what to play and what to leave out. The way of working that goes with it is in NEXT-TASKS ("How each task runs from P9-L1"). In short: read only the task's section; run each check once (the task's own Node files while building; `npm test` and lint at the end; only the named browser specs and slow files); tune a number at most twice and leave the rest to P9-T; note failures outside the task and don't fix them there; play only what the Brief names; keep the Done paragraph to eight bullets. The tiers above still hold at the checkpoints (after P9-04, P9-06 and P9-T).

## 8. Decisions for the owner

Decisions marked **blocking** must be made before the named task starts. The others have a working default.

| ID | Question | Proposed default | Blocks |
|---|---|---|---|
| **D-AG1** | Several agents at once (Claude Code and OpenAI Codex, interchangeable) | **Decided (owner, 2026-11-27):** one rulebook for all agents (`AGENTS.md`; `CLAUDE.md` imports it); one task a branch (`<agent>/<task-id>-<slug>`) in its own worktree, the branch being the claim; parallel only for tasks whose Needs are on `main` and whose files don't overlap; shared files (versions, release notes, ROADMAP, readiness tables, pending checks) written once at merge from a per-task change note (`docs/changes/`); versions given in merge order; any agent may merge a validated, accepted branch with `--no-ff`; still never push. `docs/AGENTS-WORKFLOW.md` | all tasks from P11-13 |
| **D-T1** | Add Playwright as the project's first **development** dependency (with a `package-lock.json`)? | **Decided yes (owner, 2026-11-18):** `@playwright/test` 1.64.1, pinned, Chromium only; the game itself stays dependency-free | W-00 (done) |
| **D-W1** | How big should the world be? | About 4× today's area (200 × 200 map units), four kingdoms plus the Reavers and a free city, about 32 settlements. **Owner, 2026-11-18: the default.** | **W-05a, W-05b (blocking)** |
| **D-W2** | Keep the Border March inside the bigger world, and move existing saves in? | Yes and yes: the March whole in the middle at a fixed offset; every save migrates (W-06). **Owner, 2026-11-19: keep the March, but refuse old saves (kept safe, not migrated); W-06 dropped.** | W-05b, W-06 |
| **D-W3** | New kingdoms' names, cultures and feel? | Placeholder names fitting each culture, data-driven and renameable later; troop lines with a distinct style each (northern heavy infantry, southern crossbows and light horse). **Owner, 2026-11-19: the default.** | W-05b |
| **D-W4** | Impassable terrain (rivers crossed only at fords and bridges, mountains)? | **No in Phase W:** all terrain passable at a cost (rivers very slow except at fords and bridges); impassable terrain only after W-09 route planning. **Owner, 2026-11-18: the default.** | W-05a |
| **D-W5** | The two March kingdoms in W-07's war and peace | Valedorn and Aurelia stay at "tension" (frontier clashes, as now) until Q4 ends; the endings set peace (road peace) or war (one side holds Greywall). **Taken as the default in 2.9.0 (not blocking).** | W-07 |
| **D-Z1** | Zoom range | Map: from "fit the whole map" to 2.4× (on today's 100 × 100 map that means no zoom-out below 1×); battle: 0.75×–1.5×; text size: four steps | W-02, W-03 |
| **D-R1** | Sharper canvas: draw the canvas at the screen's pixel density instead of a fixed 960×540? | **Not in Phase W by default.** W-01 and W-02 work at 960×540. W-01 measures a backing store at `min(devicePixelRatio, 2)` × 960×540 with the Debug-panel battle and map tests on the Zenfone. It's adopted only if the frame budget holds (60 fps, about 2 ms of drawing); otherwise it goes to the backlog. **2.2.0:** the switch is in (Debug → Sharp canvas; the practice result names the canvas mode); waiting on the owner's phone numbers | W-01 (measurement only) |
| **D-V1** | Version numbering after 2.0 | Minor per task; 3.0.0 at Prototype D; 4.0.0 at the end of Phase 9 | — |
| D-P7a | First follower in Phase 7 | Surgeon | P7 order |
| D-P7b | First business | A mill, then an inn | P7-10 |
| D-P7c | Tournament format | Foot-melee duels in a capital | P7-09 |
| **D-P8a** | How deep sieges go at first | One generated assault map (a wall with a gate and ladder points, a courtyard to fall back to); preparation as ladders (1 day) and a ram (3 days); a starvation track of the fort's food days; surrender when food runs out or the odds are hopeless. No towers, engines or second walls **Owner, 2026-11-20: the default.** | P8-06a, P8-06b |
| **D-P8b** | Which settlements are holdings? | **Every settlement of a kingdom** (villages, forts and towns), each with its own holder, a lord or the ruler; villages tied to a seat (details below the table) **Owner, 2026-11-20: the default.** | P8-02 |
| **D-P8c** | Who are the people of the realms? | **One ruler and about six lords per kingdom:** great lords with a fort, lesser lords with a village, and landless lords who only campaign, with kin ties; about 24 lord parties; lords never die in Phase 8 (details below the table) **Owner, 2026-11-20: the default.** | P8-02, P8-01 |
| D-P8d | How does a player first get a holding? | **Granted by the liege** to a sworn vassal when the crown has a holding to give (one handed to it after a conquest, D-P8f; one taken back from a lord held unransomed for 30 days; one left by a lord who left the realm), or from the crown's own villages after long service. A holding is never vacant: until the ruler grants it, the ruler holds it. The liege weighs the vassals who did most in its taking, the landless lords, service days and renown, so **AI lords compete** for grants. A player's first grant is most likely a **village**; a fort comes with more renown and service. A lord may hold up to three fiefs (tuned in P8-T). An independent who takes a fort must hand it to a kingdom (a reward, or swear and hold it); holding land as an independent is sovereignty (P9-03) | P8-05 |
| D-P8e | What survives a loss or a change of allegiance? | **Always kept:** the person, the warband, money, followers, companions and businesses (under the local law). **A claim persists** after a fort is taken, until renounced; it gives no income or control (§25.3). **Released** from an oath: the fief goes back to the crown, no claim. **Defected or expelled:** the fief is lost but the claim travels with you, and a new liege may back it | P8-04, P8-08 |
| **D-P8f** | Who holds a fief after a conquest? | **Never vacant** (owner, 2026-11-20). It goes to whoever took it, or to the ruler. The conqueror (an AI lord or the player, if not the ruler) chooses one: **ask the liege for it** (the liege decides), **suggest someone** they like (their relationship grows), **hand it to the ruler outright** (relationship and influence with the ruler grow) or **keep it** without asking (the ruler may accept, or expel them and send lords to retake it). When the ruler took it, or it was taken in the ruler's name, the ruler decides who gets it, the player included once they can be a ruler (Phase 9). The same choices and rules for AI lords and the player. **Owner, 2026-11-20: decided.** | P8-02 (no vacant holder), P8-05, P8-06a, P8-07 |
| **D-P8g** | Men and women | **Owner, 2026-11-20: decided.** People of the realms have a `gender`. Noblewomen are lords in full: they hold fiefs, lead parties and can be rulers (queens); followers can be women too. **Regular soldiers (levies and every troop line) are men.** Women soldiers come later as their own troop types. The hero keeps the gender chosen at character creation | P8-02 |
| D-A1 | When art, commercial, packaging and demo come back | After the art team delivers; an art-integration task then | — |
| **D-P9a** | How large may a battle be, and who sets it? | **Owner, 2026-11-22:** adjustable in Settings, from 20 up to **150** fighters on the field at once; the default is the largest size the owner's phone holds at 30 fps or better in P9-B1's benchmark (100 is the hope). Battles of 200 at once are not a goal. **Owner, 2026-11-22, at P9-B1's start (the defaults):** the deployment grows with the size; the benchmark runs on an open field that grows with the size; a device still on the old default moves to the new one (once: a device that never chose follows the default); 60 fps stays the target at 40, 30 fps applies to the larger sizes. **3.1.0:** a provisional default of 100 on a computer and 60 on a phone, until the owner's benchmark. **Owner's phone, 2026-11-22 (3.1.1):** every size from 40 to 150 at 60 fps (at 150, 2.4 ms of simulation and 2.6 of drawing a frame); "smooth and playable; we could even go bigger". The default is now 150 everywhere, and the size goes up to **200** (a choice, not the default, until a benchmark shows 200 holds) | P9-B1 |
| **D-P9b** | How large may the company be? | **Owner, 2026-11-22:** up to **150–200**, not 20; it grows with Leadership, renown, companions (as officers) and land, with a hard ceiling (200 proposed). Those beyond the field come in as reserves | P9-B3 |
| **D-P9c** | How are big armies shared on the field? | **Owner, 2026-11-22: as in Mount & Blade.** Each side's share of the field is its share of the fighters (300 against 200 at a size of 100: 60 against 40, never fewer than 10 a side); both sides send reserves in as men fall, keeping that share; a fixed encounter (a lair, a story fight) keeps its waves | P9-B2 |
| **D-P9d** | How large may a save be? | **Owner, 2026-11-22: up to 10 MB; never optimise for size.** The world-sim test's limit is 4 MB (from 100 KB), because the browser's `localStorage` holds about 5 MB; past that the save moves to IndexedDB (a task when a save nears 4 MB) | — |
| **D-P9e** | How deep is command in battle? | **Owner, 2026-11-22: in layers, every one optional.** 1: no orders, a good plan chosen for you from your soldiers and the field; 2: orders by troop type (cavalry follow me, infantry charge, archers hold); 3: captains and placing each division; 4: live command on the field (positions, coordinated flanks, falling back before your archers loose). Defaults must make the first layer fun | P9-B4 |
| **D-P9f** | Can realms that aren't in the data appear in play? | **Owner, 2026-11-22: the default. Yes.** A realm founded by the player or an AI lord (P9-03) or by rebels (P9-04) is a realm like the data's, with a name its founder chooses, a banner colour from a palette, its capital's culture and troops, and P9-01's laws; every "is this a realm?" asks `realm.realms(c)` | P9-03 |
| **D-P9g** | Do people die? | **Owner, 2026-11-22: the default.** Lords may die rarely, of wounds after a lost battle; of old age only with a setting on (off by default); the player never dies unless a later setting says so (permadeath is in the backlog). No births or ageing (the founding-house model, design §19.3) | P9-06 |
| **D-P9h** | Can capitals fall, and realms end? | **Owner, 2026-11-22: the default. Yes, from P9-05.** A capital besieged by an army is the hardest siege; taken, its ruler moves the seat; a realm with no holdings left is gone, and its lords seek service elsewhere | P9-05 |
| **D-P9i** | How long are the long runs? | **Owner, 2026-11-22: the default.** 20 simulated years in the slow suite, 100 years in an overnight script (`npm run long-run`), both with delegated rulers and no player. **Owner, 2026-11-24:** moved to P10-00. **Owner, 2026-11-25:** 30 years, not 100 ("100 years doesn't make sense"); the slow-suite run 10 years; `battle-parity` 30 seeds a scenario, `gate-d-campaigns` 40 | P10-00 |
| **D-P10a** | Long runs in Phase 10 | **Owner, 2026-11-24: decided.** A run over 20 minutes or overnight is suggested with its length, and runs only on the owner's explicit yes. The owner may ask for a full overnight run at any time; it then does every pending check | all of Phase 10 |
| **D-P10b** | How does a game begin? | **Owner, 2026-11-24: decided.** There is no default start. You choose a kingdom and an origin (five: today's three backgrounds rewritten, the unhorsed traveller and the impoverished noble). Each origin's opening quest ends in the same common quest and about the same state (one small, balanced edge each). The main story is playable from any kingdom and origin, and optional. No start inside politics | P10-04 to P10-06 |
| **D-P10c** | Onboarding | **Owner, 2026-11-24: decided.** A guide for the main beginner steps only, with any origin; hints for everything deeper; one setting turns them off | P10-07 |
| **D-P10d** | Women soldiers | **Owner, 2026-11-24: decided.** In a couple of realms and one bandit type, not more. Mixed into the normal recruits at 15% (85% men), with their own progression. A few generic portraits with varied hair and beards, not one each | P10-09 |
| **D-P10e** | Map speed and art | **Owner, 2026-11-24: decided.** The map starts slow, and today's speed stays available with a toggle and a hint. An art pass toward the references, partial updates allowed. **Later the same day:** split into the UI and menus (P10-08, the priority) and graphics (P10-G1, P10-G2, whenever they fit). **2026-11-25:** the sprite art pass is replaced by D-P10k | P10-01, P10-08 |
| **D-P10f** | Long runs, step by step | **Owner, 2026-11-24: decided.** No environment-variable gates. After a task that needs a long or night run, ask: now, or the next run? Deferred checks are written in `docs/PENDING-CHECKS.md`. The night run does them all, with P10-00; the next task fixes what it found | all of Phase 10 |
| **D-P10g** | Old saves | **Owner, 2026-11-24: decided.** Ignored completely: no migrations, fixtures or old-save tests. New state gets defaults; a changed world refuses older saves | all of Phase 10 |
| **D-P10h** | One world | **Owner, 2026-11-24: decided.** No separate sandbox world: the whole game is a sandbox with a minor story. The coast joins the main map; its realms may be reworked. The world-package loader stays for packs | P10-02 |
| **D-P10i** | Wait | **Owner, 2026-11-24: decided.** A Wait screen with days and hours: the screen fades out, the world moves on as it would, it fades back and says how long passed. A band or lord reaching you stops the wait, says so, and opens the encounter | P10-01 |
| **D-P10j** | Towns and the story | **Owner, 2026-11-24: decided.** Every capital and free city is walkable, none alike, before the story task. The story is cast to fit each kingdom, with characters added as needed; every origin's tutorial leads into the common quest (Q1, which keeps its ending), then the open world; the end is the same for every start. `gate-d-campaigns` splits and reduces its seeds | P10-03, P10-04 |
| **D-P10k** | The art direction | **Owner, 2026-11-25: decided** (after playing the graphics demo, `docs/GRAPHICS-DEMO.md`). The code-drawn style becomes the game's art and replaces the sprite approach completely: no image files, no Sprite Studio or image generation; looks and specs in data, built from one kit; the drawing only reads the game. The whole of Phase 10's graphics and UI convert to it and the old graphics are removed before 5.0.0, in six tasks in order (P10-G1 to P10-G6) **Amended 2026-12-14 by D-P14a:** painted studies may be made offline and traced into vector records; nothing raster ships or is requested | P10-G1 to P10-G6, P10-T |
| **D-P11a** | Save compatibility in Phase 11 | **Owner, 2026-11-26: decided.** "Ignore old saves! no migration needed, old saves don't need to work!" D-P10g stays: no migrations, fixtures or old-save tests; new state by `sanitize` defaults | — |
| **D-P11b** | The progression budget | **Owner, 2026-11-26: decided.** Raise the level cap so the budget fits D-P11c's skills (20 proposed; P11-03 confirms the value with the budget rule, PHASE-11-PLAN §7.3); levels 1–10 unchanged, a measured flatter curve after 10; training unlocks (a capped +1 from a few masters); no skill growth from use | P11-03 |
| **D-P11c** | The combat skills | **Owner, 2026-11-26: decided.** keep One-Handed, Shield, Archery, Riding; add Two-Handed and Polearm; crossbows by Strength, Archery only for their accuracy | P11-03 |
| **D-P11d** | The hero's body | **Owner, 2026-11-26: decided.** reach, timing and attack rate from the active weapon; speed from a base walk, load and Agility; the `hero` troop's speed 142 and reach 67 retired; the hero stays stronger by HP, gear, skills and the player's timing | P11-05 |
| D-P11e | Ammunition | A quiver of shots per battle, refilled free after it; quiver items raise it; no arrows to buy | P11-07 |
| D-P11f | The hero's horse in battle | Has HP in battle; when it falls the hero is unhorsed; never lost or lamed afterwards | P11-08 |
| D-P11g | Mounted archery's home | A compact horse bow taught by a foreign master in the free ports; no realm or troop line changes | P11-16, P11-17 |
| D-P11h | Tournament traditions | Valedorn the mounted and standard lists; Aurelian standard and own-arms duels; Hrothmark heavy weapons; the Vessaro League and Saltreach crossbow and archery contests; Ostrand archery; the free ports open own-arms | P11-19 |
| D-P11i | Retraining | For crowns at a master (no free retraining: old saves are ignored, D-P11a) | P11-17 |
| D-P11j | Timed parry | An experiment in P11-05, kept only if the owner likes it at M1; never required. **M1 (owner, 2026-11-26): "everything is good"**; the parry stays as built (a setting, off by default) until the owner says otherwise. **Owner, 2026-12-27: it is taught, as the hero's skill move** (D-P17k) | P11-05, P17-08 |
| D-P11k | Remounting | No remount in a battle in the first version | P11-08 |
| D-P11l | Versions | P11-00 5.0.1; then a minor version a task in build order from 5.1.0; P11-T 6.0.0 | all of Phase 11 |
| **D-P12a** | Phase 12's scope | **Owner, 2026-11-28: decided.** No new independent gameplay systems: improve, fix, balance, connect and expose what exists; refinements to mechanics, configuration, character creation, presentation and progression allowed. No new skill categories, perk trees, personality or population simulation, separate scouting systems, extensive crafting, new business simulations, new combat subsystems or needless micromanagement. The preliminary roadmap's new enterprises, courtship subsystem, new relationship machinery and extensive authored adventures are narrowed or deferred (PHASE-12-ROADMAP §14); deferred systems are not moved to Phase 13 automatically | all of Phase 12 |
| **D-P12b** | Narrative | **Owner, 2026-11-28: decided.** Authored personalities, companion conversations, noble dialogue, regional stories, traditions, lore, history, humour and authored adventures belong to Phase 13 (preliminary, `docs/PHASE-13-ROADMAP.md`), on existing infrastructure, with no personality simulation or AI dialogue. Phase 12 may fix unclear text, wrong descriptions and broken dialogue conditions and keeps the main story working | Phase 13 |
| **D-P12c** | Deployment | **Owner, 2026-11-28: decided.** Role-based deployment limits off by default; any composition deploys by the field's capacity and fair share. The old limits only as a debug switch, "a legacy experiment kept for comparison", with no dedicated regression tests. The battle size is a real global cap on active fighters (alive, not routing) for both sides, arrivals included; nobody living is removed to restore a share | P12-02 |
| **D-P12d** | The day-and-night picture | **Owner, 2026-11-28: decided.** Ordinary play looks like day at every hour, on the map and in towns; the old picture only as a legacy debug switch with no dedicated tests. The clock, night sight and every time-driven system unchanged; the fog of sight separate and kept | P12-03 |
| **D-P12e** | Map scale | **Owner, 2026-11-28: decided.** Physical miniatures scale with the terrain and zoom; labels, UI marks and invisible tap areas may stay screen-sized; the old constant-size compensation only as a legacy debug switch with no dedicated tests; no change to the controls | P12-04 |
| **D-P12f** | Sight | **Owner, 2026-11-28: the direction decided, the values provisional.** Base 12 → 16, night 0.6 → 0.8, Pathfinding 4% → about 6% a point, Mara 15% → about 20%, scout ×1.5 kept, horse 10% and high ground 1.3 kept, forest 0.6 → 0.75, forts 10 → 15, towns and your patrols 8 → 12. NPC detection not raised in proportion; existing means only (no scouting skill or units) | P12-10 |
| **D-P12g** | Map speed | **Owner, 2026-11-28: decided.** A third, slower speed, the default for new players (provisional name Relaxed, 0.25 game hours a second: a day in 96 s); Normal 1 and Fast 4 kept; the speed scales the whole world alike. **The suggested travel-control changes rejected:** stopping, chasing, selection, shortcuts, mobile input, movement commands, the camera and automatic pauses stay as they are. 0.33 and 0.5 to be tried | P12-05 |
| **D-P12h** | The clock on the HUD | **Owner, 2026-11-28: decided.** Broad times of day ("Day 14, Afternoon") instead of the running hour; the exact time on request on desktop and phone; the fractional-day clock and every calculation untouched. Six provisional periods (Night 00–04, Dawn 04–08, Morning 08–12, Afternoon 12–16, Evening 16–20, Late evening 20–24) | P12-06 |
| **D-P12i** | Movement | **Owner, 2026-11-28: decided direction, provisional values.** A balance pass replaces the earlier flat −25% proposal: player 3.2, bands and Reavers 3.0, your patrols 3.0, kingdom patrols 2.9, lords 2.8, caravans 2.2, fast light forces about 3.5 from existing parties; one continuous, bounded party-size factor for the player and NPCs (100% at 1, 97% at 10, 93% at 25, 86% at 50, 77% at 100, 70% at 150, 65% at 200, about 55% at 400); armies by members' effective pace without a double penalty (the player's too); the horse fading with company size; Pathfinding bounded on the new ranks; one effective speed in every calculation; **base speeds adjustable in Debug** (required) | P12-11 |
| **D-P12j** | The opening | **Owner, 2026-11-28: decided.** Unavoidable early defeat must be uncommon; tuned by existing movement, sight, spawns, threat placement, cargo, pursuit, retreat and surrender; no invulnerability, tutorial protection or difficulty system; tested across every kingdom and origin with inexperienced play | P12-12 |
| **D-P12k** | Progression's frame | **Owner, 2026-11-28: decided.** Level cap 99; the ten skills' caps 20; attributes' cap 20; all four attributes and ten skills start at 1; origin bonuses kept; five free attribute points at creation, which may be kept for later; a skill point every level and an attribute point every second level kept. No new skills, attributes, trees, perks, classes, prestige or growth by use (D-P11b's no-proficiency rule kept) | P12-08 |
| **D-P12l** | The XP curve | **Owner, 2026-11-28: the shape decided, the scale open.** RuneScape-inspired: cumulative XP about doubling every 7 levels after the early levels, early levels quick, 99 a long-term achievement and never a gate to any system or career; the scale set by Crownless measurements (RuneScape's totals are references, not targets); debug XP controls | P12-08, P12-23 |
| **D-P12m** | Effects across the ranges | **Owner, 2026-11-28: decided.** Every attribute and skill effect, requirement, reward and comparison reviewed, not only the caps; rank 1 a functional beginner; no excessive compounding; hard safety limits kept; effective ranks above 20 bounded; no circular equipment qualification; the company limit not raised silently by Leadership 20; Charisma given value through existing mechanics; Intelligence useful but not mandatory | P12-09 |
| **D-P12n** | Appearance | **Owner, 2026-11-28: decided.** Skin, hair colour, hairstyle, facial hair style and colour, eye colour, cloak colour and a few face presets from the existing kit; storybook palettes each ending in Custom (validated colours); a large live preview without a helmet; Randomise and Reset touch the look only; changed freely from the character sheet at any time (no barber, cost or timer); cosmetic only; consistent in every representation | P12-07 |
| **D-P12o** | Battle pacing | **Owner, 2026-11-28: decided direction, provisional values; after 6.0.0 and the owner's own play of it.** Ordinary swords, axes, maces, spears and pikes strike one foe; greatswords and greataxes about two for ordinary soldiers; exceptional player weapons up to three where justified; secondary damage about 70% → 30%; a bounded melee accuracy (about 60/70/80/90% as reference points on the existing tiers), rolled once per opportunity; slower ordinary troop combat by measured experiments (cooldowns ×1.3–1.5, HP ×1.25–1.5, morale decline 15 → 7–10, nearby routs 24 → 12–18); duration targets for play, never enforced; the skilled, equipped hero still makes a significant difference; equal rules for allied and enemy soldiers | P12-13, P12-14 |
| **D-P12p** | Archery aiming | **Owner, 2026-11-28: decided.** A separate task; a dynamic dispersion area from skill, motion, the saddle, Riding, distance, draw and the weapon; the same authoritative model samples the shot at release; no second roll; projectiles decide hits; no Crossbow skill; satisfying across Archery 1 to 20; NPC archery unchanged unless the pacing task needs it | P12-15 |
| **D-P12q** | Debug policy | **Owner, 2026-11-28: decided.** Practical tuning in the Debug panel from one central store, organised, bounded, explained and resettable, never leaking into production defaults or saves. Three legacy switches, all off: role-based deployment, the day-and-night picture, constant-size map miniatures; no dedicated regression suites for their legacy behaviour (shared safety checks and production tests stay). Debug base movement speed required. Not a second settings screen | P12-01 and every task with a value |
| **D-P12r** | Saves in Phase 12 | **Owner, 2026-11-28: decided (D-P11a kept).** Old saves ignored; no migration project; new fields get valid defaults through `sanitize`; current-format saves round-trip | all of Phase 12 |
| D-P12s | Versions | P12-00 6.0.1; then a minor version a task in merge order (D-AG1); P12-T 7.0.0. No Phase 13 version | all of Phase 12 |
| **D-P12t** | XP that grows with your deeds | **Owner, 2026-11-28: the direction decided, the values provisional** (after reviewing the plan). As in RuneScape, XP grows as you progress, so level 99 is hard but not impossible: a battle victory gives XP by the strength of the enemy defeated, on top of the hero's own fighting XP; trade gives XP by profit (bigger trades and profits, more XP); taking a fort or a town gives a chunk, and holding it gives XP every week, a monarch more; quests, contracts and tournaments by their scale. Through the one `gainXp`; guards against farming (lopsided battles, repeated targets, losses); passive XP on the campaign clock only, never while away. Weights open (Q-17) | P12-08, P12-23 |
| **D-P14a–h** | Phase 14, the painted look | **Owner, 2026-12-14: decided.** Traced vector records allowed (amends D-P10k); V02 and Weathered the default with a device switch, Original removed at P14-T; every surface (towns, battle, portraits for everyone, the world map, the UI); records shipped at full detail and loaded lazily; the new appearance choices saved; new studies made by the agent and reviewed by the owner; Phase 14 before the rest of Phase 13; one gate, M9. In full: `docs/PHASE-14-PLAN.md` §2. With them, D-P13k–o for the rest of Phase 13 (`docs/PHASE-13-PLAN.md` §6.2) | P14-00 to P14-T The weathered menus (D-P14b) were replaced by the Pixel Keep Fine interface in 8.12.0 (UX-PIXEL, owner-approved 2026-12-21); Weathered remains for the scenery. |
| **D-P15a–h** | Phase 15, fields from the land | **Agent's defaults on the owner's request, 2026-12-21; the owner may change them.** Every world-map field fight generated from the land around it, turned to face the foe; a new seed each fight, one per settlement for a siege; today's field rules only (a river crossable at the ford's pace); rare finds on one open field in six; Small fields generated too; Weathered draws the town look, Original today's kit; parity bands kept, no live gate, P15-T 9.0.0. In full: `docs/PHASE-15-PLAN.md` §2 | P15-00 to P15-T |
| **D-ML** | The approved world map | **Owner, 2026-12-22: decided.** The World Map Graphics Lab v7 map replaces P14-11's weathered map under Places → Weathered (Original unchanged); your company on the map is one hero (mounted with a horse) with a "Your company · N" label, not the hero with two soldiers and a banner; the slower phone map (19 against 24 fps on the headless phone 4×, about 1.3 s the first time the map opens, about twice the memory) is accepted for now and optimised later | MAP-LAB |
| **D-P16** | FPS without quality loss | **Owner, 2026-12-23: decided scope.** Painted head caching, map visibility calculations, spatial combat AI queries, static battlefield rendering and memory-aware graphics caches only. Keep the existing art, resolution, effects, animation, unit counts and rules exactly; no altered timing or save. The agent's provisional benchmark targets/implementation choices and acceptance rules are in `docs/PHASE-16-PLAN.md` §§2–3; real-phone observations deferred under existing policy. **Revised by the owner the same day:** P16-00 becomes phone diagnostics the owner runs from Debug and sends back; a sixth task, P16-06, speeds up world map drawing (MAP-LAB's slower phone map, D-ML's "later"); map label and fog reuse move into scope under P16-06. | P16-00–06, P16-T |
| **D-P16g** | Phone results first | **Owner, 2026-12-23: decided.** P16-00 adds simple Debug tests the owner runs on the phone, with results to copy and send; where phone and headless numbers disagree, the phone wins; every optimization adds a session-only A/B switch for the phone comparison; the phone report sets the order of P16-01 to P16-06. | P16-00–06, P16-T |
| **D-P16h** | Smooth on a flagship and an entry-level phone | **Owner, 2026-12-24, with two phone reports:** the game should run smoothly on both, without losing quality or simulation; work out where and how, and adapt Phase 16. The order and scope changes are the agent's, from the reports and a profile: map sight first, then the map's first open and tiles, live figures (bodies too), separation and AI, memory last, field ground held; a worker allowed for the map's painting only. | P16-00b–06, P16-T |
| **D-P16i** | A smoother start and zoom | **Owner, 2026-12-25: decided.** Zooming the map must not stutter; one clean main menu instead of two; a loading screen that prepares the map and most faces. The details in the plan are the agent's. | P16-07–09 |
| **D-P16j** | Soft while zooming | **Owner, 2026-12-25: yes.** The map may look slightly soft for a moment while it is zoomed, then sharpens; at rest it is exactly as today. | P16-07 |
| **D-P17a** | Phase 17's scope | **Owner, 2026-12-25: decided.** Improve the first hour, and write a task for every issue of the playtest review; the game's name is left as it is for now and has no task. Planning only: nothing is fixed yet | all of Phase 17 |
| **D-P17b** | The first quest | **Owner, 2026-12-25: decided.** More intuitive and better guided; it guides the player into the game and the world, and has a way to skip | P17-02 to P17-11 |
| D-P17c–j | How | **Agent's defaults, 2026-12-25; the owner may change them.** The skip offered to everyone at any point of the opening (replaces D-P13i's "only a device that finished it"); lessons that wait until they are done; three chapters (the rescue, the first day in town, the first week), only the first holding the player; a first fight of three robbers in two steps after a harmless drill; no pay for ticking steps; Phase 16's speed kept; no new systems; Part A first. In full: `docs/PHASE-17-PLAN.md` §2.1 | P17-00–T |
| **D-P17k** | The timed parry | **Owner, 2026-12-27: decided.** Taught as the hero's skill move, in P17-08, built in 9.17.0. In full: `docs/PHASE-17-PLAN.md`, P17-08 | P17-08 |
| **D-P17l** | A quicker map on an empty road | **Owner, 2026-12-28: not at all.** The map never changes speed by itself | P17-12 |
| **D-P17m** | The lettering | **Owner, 2026-12-30: Alegreya** for titles and the map, Alegreya Sans for reading (sample A of three) | P17-14 |
| **D-P17n** | Hand play in this phase | **Owner, 2026-12-30: later,** and nothing is changed because of it this time. M11 stays open; the play is written out in `docs/PENDING-CHECKS.md` | P17-16 |
| **D-P17o** | Storming a fort until it works | **Owner, 2026-12-30: keep both** fighting it and *Simulate* on offer; no stopgap | P17-18 |
| **D-P17p** | Difficulty choices | **Owner, 2026-12-30: no.** D-P12j stands; P17-20 is not built | P17-20 |
| **Phase 17's questions** | Open | **For the owner:** (1) ~~three difficulty choices~~ answered, D-P17p: no; (2) ~~the lettering~~ answered, D-P17m; (3) recorded sounds; (4) ~~the timed parry~~ answered, D-P17k; (5) ~~Simulate only for storming~~ answered, D-P17o; (6) what land gives; (7) an end to a sandbox campaign; (8) how AI-made sources are told and redrawn; (9) from which build saves are kept; (10) ~~hand play resumed for M11~~ answered, D-P17n: later; (11) ~~a quicker map when the road is empty~~ answered, D-P17l. The agent's recommendations: `docs/PHASE-17-PLAN.md` §2.2 | the tasks named there |

### D-P8b and D-P8c in full (owner, 2026-11-20: the defaults, accepted)

**D-P8b, holdings.** Every settlement of a kingdom is a holding, with its holder set in the world data at the start:
- **Villages** are fiefs of their own: revenue, a militia, no walls. Each is tied to a **seat**, a fort or town of the same kingdom, and follows the seat's controller in war. When the seat falls, its villages pass to the conqueror, who grants them anew, and their holders keep claims.
- **Forts** have walls and a garrison, and can be besieged (P8-06a).
- **Towns:** in this world, the four capitals and Merrow. Each capital is its ruler's own holding and isn't besieged in Phase 8 (P9-05). The model lets a town be held by a lord, for later worlds or a ruler's grant.
- **Merrow,** the free city, has no fiefs.

**D-P8c, people.** Per kingdom, one ruler and about six lords, each lord with a party on the map:

| Who | Holds | Per kingdom |
|---|---|---|
| **The ruler** | The capital and a village; stays at the capital (not on the map in Phase 8) | 1 |
| **Great lords** | A fort, usually with a village | 2 |
| **Lesser lords** | A village | 1–2 |
| **Landless lords** | Nothing; they campaign. A landed lord's son, daughter, brother or cousin, or a household knight of the ruler | 2 |

- That is about 4 rulers and 24 lords, with culture names.
- **Kin ties** (`kin`) link lords to each other and to rulers. They feed opinions (P8-07: what you do to one, their kin remember) and grants (a landless lord is first in line for a fief the ruler gives).
- **Men and women** (D-P8g): each person has a `gender`; lords and rulers are of either, and so are their parties' leaders. Regular soldiers are men.
- **No holding is ever vacant** (D-P8f): every holding has a holder at all times, a lord or the ruler.
- **No fixed classes** (owner, 2026-11-20). Rank is never stored: it is what a person holds and which office they have now, and the same rules apply to every lord and the player. The ruler is an **office** (`c.rulers`), not a kind of person: it doesn't move in Phase 8, but in Phase 9 a lord can become a ruler, and a ruler can be deposed and ride on as a lord.
- **Holdings move between lords in play:** a landless lord granted a village becomes a lesser lord; a lord who loses their only fief becomes landless and campaigns on. No lord holds more than three fiefs (tuned in P8-T). The ruler's office isn't capped: what the crown holds until it grants it counts as the ruler's, so a ruler may hold more.
- Merrow is ruled by a council (no person).
- Lords are captured, ransomed and wounded but **never die in Phase 8**; heirs come with houses (P9-06).

## 9. Risks

| Risk | Guard |
|---|---|
| Map gestures set off travel by accident | W-02's gesture state machine; Node tests of it and W-00 browser tests that drag and pinch without travelling |
| A bigger world slows the phone | W-07 grid, swept contacts and budgets; H-01's map benchmark; W-02's cached terrain layer and culling; a Debug-panel map test for the Zenfone that reports drawing and simulation ms |
| Saves grow too large for `localStorage` or too slow to write on the phone | Owner, 2026-11-22 (D-P9d): up to 10 MB is fine; nothing is optimised for size. The browser's `localStorage` holds about 5 MB, so the world-sim test fails past 4 MB, and the save moves to IndexedDB before it gets there. W-07 measured a save write on the phone |
| An old migration changes meaning when content changes later | Migrations stay pure: W-06's offset is a constant written into the migration, never read from the current world data |
| Saves broken between builds | W-05b and W-06 ship together; fixtures from 2.0.0 before content changes; the pre-migration copy; SC-33's protections |
| Hidden 0–100 assumptions | W-04 removes every hard-coded bound, with a test that the literals are gone and a test world bigger than 100 |
| Coarse world steps miss contacts or change outcomes | Swept (segment) contact tests; bots re-baselined and the change documented; determinism tests |
| Scope creep (the design is huge) | Each phase has a stated exit; ideas failing the design's prioritisation rule (Part 2 §26.7) go to the backlog |
| Management fatigue as holdings and nobles arrive | Defaults that work hands-off; Prototype G repeated each phase; "forced screens" counted |
| One kingdom swallows the others once sieges exist | Design §20.7: one siege per realm at a time; sieges only at war, and wars end by exhaustion (W-07, now counting siege losses); a taken fort starts with half a garrison and 30 days of unrest; lords go home to refill after a siege; no free armies. `npm run landed` runs 180 days of the world alone (P8-06a, P8-T) |
| The holdings migration breaks the story or old saves | Fixtures from 2.23.0 before any change (P8-02); a test that every story `owner` condition reads the same before and after migration; story forts locked until Q4 ends |
| Land brings chores | A default steward and balanced policies (P8-05); one weekly holding report folded into the week's log; a landless player sees a short claims view, never an empty chores screen (SC-21); forced screens counted in Prototype G (P8-T) |
| Balance drifts as features stack | A tuning task closes every phase, with the bots, the parity script and the owner's phone |

## 10. Backlog (not scheduled)

- **A-01, keyboard and screen-reader accessibility review** (separate from W-01's text scaling): focus order, visible focus, labels on icon buttons, live regions for the message line, and what a canvas game can offer screen-reader users.
- Other languages (English only for now).
- Generational play (heirs), permadeath and ironman settings.
- Follower capture and rescue; parties that raid baggage or shadow survivors (V2-09 "not done").
- The merchant choosing its own routes; per-good quartermaster rules beyond P7-01's medicine.
- Waypoints and target priorities in battle.
- Splitting `js/ui.js`. Do it when a task touches a part anyway, never as a standalone rewrite.
- **Deferred from Phase 12 by D-P12a (2026-11-28), each waiting on a separate owner decision, not assigned to a phase:** a courtship subsystem (the preliminary roadmap's area J); new enterprises (an inn, a smithy, weaving, a warehouse, stables); new contract kinds with branches and alternative solutions; new mini-quest kinds; a recap screen beyond the Journal; a manpower pool or population model; tournament team melee and the mounted archery course (engine work); a line's equipment emphasis at upgrade (P11-11's finding).

## 11. Review log

**2026-11-18, review of commit c66d94c (owner's review instructions).** IDs kept; nothing removed from the vision.

1. **Added W-00, browser regression testing,** before W-01 and W-02 (owner). Playwright needs the owner's yes as the first development dependency (D-T1).
2. **Added H-01, test and measurement hygiene.** The test-game state leak, fast and slow test split, the parity script and a map benchmark were in the backlog, but B-01, W-07 and W-08 depend on reliable measurements.
3. **W-01 strengthened (owner):**
   - everything that shows text, no reload, the realistic phone sizes;
   - touch targets of at least 44 CSS px;
   - no information lost to truncation;
   - zoom limits documented;
   - tests at all four sizes.
   
   Screen-reader and keyboard work moved to its own backlog item (A-01).
4. **W-02 made explicit (owner):**
   - a gesture state machine replacing travel on pointer-down;
   - a reusable camera transform separate from gameplay distance;
   - zoom never affecting rules;
   - the behaviour below "fit" defined;
   - tests that drag and pinch never travel.
5. **W-04 now removes every hard-coded 0–100 bound** (about 15 places, listed in §1). Namespaced ids moved to P9-07 (they'd ripple through validators for no Phase W gain).
6. **W-05 split into W-05a, W-05b and W-05c.** It was one "L" covering terrain, four kingdoms of content, text and errands.
7. **W-05b and W-06 must ship in one build,** and W-06's fixtures must be made before content changes. In separate builds, 2.0 saves would load with unshifted coordinates.
8. **W-09, route planning, added.** Impassable terrain needs it; by default Phase W keeps every terrain passable at a cost (D-W4). P7-04's "Avoid danger" routes depend on it.
9. **W-07 gains swept contacts.** A coarse one-hour step can carry two parties past each other, since a party moves about 3.6 map units per hour against a contact distance of 1.6. It also gains a rule that keeps the March kingdoms' story relationship (D-W5) and an explicit schema step (v11).
10. **Sizes corrected:** W-00 M–L, W-02 M–L, W-07 M–L, W-08 S–M, P7-04 L, P8-01 M–L, P8-02 L, P9-07 M–L.
11. **Readiness labels added,** plus a schema-step table, blocking decisions, and per-task contract additions (browser tests, help text, debug tools, phone tests, asset request lists).
12. **Not received:** the owner's message was cut off after W-02's zoom range (the rest arrived scrambled). The owner couldn't resend it and asked for an independent check instead (items 13–20).
13. **Canvas resolution (new decision D-R1).** The canvas is a fixed 960×540 drawn with `image-rendering: pixelated`, so W-01's larger canvas text and W-02's zoom-in stay at that resolution on a phone. W-01 measures a denser backing store; the default keeps 960×540.
14. **W-02 gains a cached terrain layer.** `drawWorld` redraws all terrain every frame (with a `terrainAt` call per tree dot), so culling alone doesn't keep "fit the whole map" cheap on a 200 × 200 world. The grass mottling moves from screen to map coordinates, and W-02 adds a Debug-panel map drawing test. Desktop keyboard pan and zoom were also added.
15. **W-00 setup details:** fixture settings turn off tips and full screen (`js/fullscreen.js` requests full screen on any touch `pointerup`), and Playwright's output folders are ignored by git.
16. **W-04:** one more hard-coded position, new parties created at 50, 50 (`js/parties.js:47`).
17. **W-06:** migrations stay pure, so the offset is a constant in the migration, never read from the current world data.
18. **W-07:** a save size budget and a phone save-write measurement.
19. **P7-09 re-sized to M–L.** No duel mode exists in the code; the tournament needs a one-on-one arena mode on the battle engine.
20. **P7-01:** the surgeon changes the death threshold but keeps one casualty roll per soldier, so the seeded `casualties` stream and the existing tests stay aligned.

**2026-11-20, re-specification of Phase 8 at build 2.23.0 (commit 09176e8; owner: "do the improved plan and task instructions for phase 8").** IDs kept, with P8-06 split into P8-06a and P8-06b as W-05 was.

21. **P8-02's dependency on W-06 removed** (dropped by D-W2); it migrates from v18 with fixtures from 2.23.0.
22. **Build order changed:** holdings (P8-02) and permissions (P8-03) before lords (P8-01). P8-02 brings rulers and lords as people; P8-01 their parties.
23. **P8-06 split:** sieges on the map (P8-06a) and the assault battle (P8-06b). Nothing in the code takes a fort today, so 06a is what makes "lost while away" possible.
24. **Scope moved to Phase 9:** rebel, sovereign and deposed allegiance (P9-03, P9-04); holding land as an independent (P9-03); towns changing hands (P9-05); lords' deaths and heirs (P9-06).
25. **P8-07 reframed:** its nobles are P8-01's lords; Prototype F's order is a request from the player and the ruler's summons.
26. **Story forts locked** (Greywall, Ashgate) until Q4 ends, so the story's owner conditions keep their meaning.
27. **Decisions:** D-P8a made concrete; D-P8b (which places are holdings), D-P8c (the realms' people) added as blocking; D-P8d (first holding) and D-P8e (what survives a loss) with defaults.
28. **Testing:** the design's SC-19–SC-24 and SC-44 as scripted tests, the §25.3 invariants checked daily in the bots, a no-player world run (`npm run landed`), a landed bot style, and Prototypes D and F as slow tests.
29. **Owner, 2026-11-20: lords as in a feudal sandbox.** Every settlement is a holding (villages, forts and towns) held by a lord or the ruler. Lords may hold nothing (campaigning kin and household knights), one place or several, with kin ties. Villages are fiefs tied to a seat. D-P8b, D-P8c and D-P8d rewritten; P8-02, P8-01, P8-05, P8-06a, P8-07 and P8-08 follow. About 24 lord parties instead of 8, inside W-07's budgets (checked with Map stress 80 in P8-01).
30. **Owner, 2026-11-20: no fixed classes.** Rank is what a person holds and their office now, never stored; the same rules for every lord and the player. The ruler becomes an office (`c.rulers`, P8-02) so Phase 9 can move it: AI lords and the player may become rulers (P9-03, P9-04, succession in P9-06), and a deposed ruler rides on as a lord. P8-07 grows to needs (land, coin, men, safety, standing), lord-to-lord opinions, friends, rivals and feuds, grants weighed by opinion, and AI lords changing realm and losing fiefs by the player's rules (size M → M–L).
31. **Owner, 2026-11-20: D-P8a, D-P8b and D-P8c taken as their defaults.** P8-02, P8-06a and P8-06b are Ready; nothing blocks the start of Phase 8. D-P8d and D-P8e keep their working defaults.

**2026-11-20, orientation check of the Phase 8 specs against the code at 9826a3e (before P8-02).**

32. **"Now" corrected in P8-02:** Q4's owner effect is in `data/dialogue.js` (the `greywall_parley` choices), not `data/quests.js`; and the callers of `realm.owner` also include `js/contracts.js`, `js/happenings.js`, `js/parties.js` (with `realm.holdings`), `js/render.js`, `js/tourney.js`, `js/ui.js`, `js/world.js`, `js/save.js`'s required fields, `scripts/make-save-fixtures.js` and `types/crownless.d.ts`.
33. **Owner, 2026-11-20: Greywall's villages follow it.** Seats are the nearest fort or town of the same kingdom; Greywall's are Highmere and Brackenfield, so the Aurelian Q4 ending (and a migrated save of it) hands them to Aurelia too ("it's just a quest").
34. **Owner, 2026-11-20: no vacant fiefs (D-P8f).** A fief goes to its conqueror or the ruler; the conqueror asks for it, suggests someone, hands it to the ruler or keeps it (and may be expelled for it). P8-02's holder is never null; P8-05, P8-06a and P8-07 follow.
35. **Owner, 2026-11-20: men and women (D-P8g).** People have a gender; noblewomen hold land, lead parties and rule. Regular soldiers are men, so P8-02 splits each name culture's given names and soldiers draw only men's names; women soldiers come later as their own troop types.
36. **P8-02 details settled at the check:** the domain event is `HoldingChanged` (the events are PascalCase, and nothing listens yet); the story lock is enforced in grants, sieges and the Debug panel, not in `setOwner`, so the existing tests that move Greywall before Q4 stay as they are; a village may have no seat only when its kingdom holds no fort or town (the W-04 test world's Iron Reach); the v19 migration's constants are for `sundered_realm`, and other worlds' saves keep only their owner overrides for `sanitize` to complete.
37. **Owner, 2026-11-22: battles and the company at Mount & Blade's scale.** The company limit of 20 and the battle size of 40 are too small: the company should reach 150–200 (D-P9b) and a battle 100–150 at once, adjustable (D-P9a), with big armies sharing the field by size and both sides reinforcing from reserves (D-P9c). Three tasks open Phase 9, P9-B1 (measure on the phone and raise the battle size), P9-B2 (proportional battles) and P9-B3 (the bigger company), before armies (P9-05), which now needs them.
38. **Owner, 2026-11-22: what else Phase 9 needs, and Phase 10.** The save budget goes: up to 10 MB is fine (D-P9d), the world-sim test now fails past 4 MB, where `localStorage` (about 5 MB) would force a move to IndexedDB. Command comes in four optional layers, from none to live command, with divisions and formations (D-P9e, P9-B4). The Phase 8 loose ends go to Phase 9 as P9-L1, for a living world. Onboarding, origin stories with their own opening quests, more origins and women soldiers go to a new Phase 10, "Ways In", which the owner will add to after testing.
39. **Phase 9 specified (2026-11-22, the owner's request).** Every Phase 9 task now has a full specification in NEXT-TASKS (problem, build, layers, save, edges, out, tests, acceptance), from design §18–§20 and §23: realms with treasuries, laws and offices (P9-01), treaties and trust (P9-02), founding or taking a kingdom with ruling delegated (P9-03), rebellion and deposition (P9-04), armies with supply and capitals that can fall (P9-05), houses, marriage, deaths and succession (P9-06), modding (P9-07), creator tools and a second world (P9-08), and the acceptance with long runs (P9-T). Save steps v25–v30. Four proposed defaults for the owner: D-P9f (realms founded in play), D-P9g (deaths), D-P9h (capitals fall), D-P9i (the long runs). The slow files per task and five whole-suite checkpoints are in NEXT-TASKS's Phase 9 introduction.

**2026-11-22, orientation check of the Phase 9 specs against the code at d343553 (before P9-B1).**

40. **Owner, 2026-11-22: D-P9f to D-P9i taken as their defaults,** and four points of P9-B1 settled (D-P9a's row): the deployment grows with the size (it was capped at 12 foot, 8 archers and 6 riders, so a battle of 150 would have started with about 26 of the company on the field); the benchmark is an open field grown for the size; a device on the old default moves to the new one; 60 fps stays the target at 40.
41. **Found at the check, for later tasks:** fighters running from the field hold no place, so reserves step in while they are still on it and drawn (the benchmark saw up to 193 on the field at a size of 150): P9-B2's share should count them. B-01's parity "at 100" means nothing until P9-B2 and P9-B3 bring battles bigger than 40, so P9-B1 tests big battles by the same rules (the stronger side wins at 40, 100 and 150) and P9-B2 re-measures parity at 100. Every realm is looked up from the content (about 50 places ask for a faction, about 65 for the list of kingdoms), none with the campaign: P9-01's treasuries are the moment to make that lookup campaign-aware, before P9-03's founded realms.
42. **Owner's phone benchmark, 2026-11-22 (3.1.1):** 40 to 150 all at 60 fps, the slowest frame 17 ms; at 150, 2.4 ms of simulation and 2.6 of drawing, about a third of a 60 fps frame. The phone is about as fast as the development machine in Node. The default becomes 150 (D-P9a's rule: the largest size measured), and the owner's "we could even go bigger" raises the ceiling to 200 (fields grow to 4.2 screens; 200 joins the benchmark). This changes nothing in P9-B2 or P9-B3's specifications: the share of the field is a fraction of whatever the size is, and a company of 150–200 now fits on the field at once.
43. **P9-B2 (3.2.0): fighting a band as one army changed B-01's balance.** A band on the map came in waves of 8, which had quietly helped the company (it fought them a few at a time). As one army, the equal fight (10 against 10) fell to 35% fought against odds of 79%, and the outnumbered one rose to 88% against 61% (the enemy swarmed when it had the numbers). B-01's line is now looser (175 px of slack, from 55) and always kept: parity at 40 is again 5–15 points over the odds on average. **Open for P9-B4 and P9-T:** in big battles a company with many archers wins far above the odds Simulate states (close ×8: +37 at 40 and 100), because Simulate values an archer like any soldier of its tier; a company of foot is near the odds (veterans ×6 at 100: −6).
44. **P9-B3 (3.3.0): the limit is no longer what holds a company back; its pay is.** With room for 200, the bots grow to about 55–60 soldiers in 180 days and stay near 60 over a year, spending the 10,000–12,000 crowns they used to hoard at 20. A hundred soldiers cost about 700 crowns a week, more than a captain earns in the March. **For the owner:** should a company of 100+ be within a captain's means (more income: bigger fights beyond the March, contracts paying by the company's size, land), or should armies that big belong to lords and realms (P9-01's treasuries, P9-05's armies)? The world's armies are data (`armies` in the world package): households and garrisons three times the data's at the same cost, parties beyond the March 2.5 times.
45. **Owner, 2026-11-22: raise the income** (on item 44). Contracts fit the company (a hunt's band and an escort's ambush, matched to its strength, may grow past 14 with the square root of its size over 20, and pay for it), and mercenary service pays the company's wages and a tenth more. The bots, as careful captains (three weeks' wages in hand past 20, property before growing past 20), reach 85–95 soldiers by day 180 and 109–116 at a year, on about 2,000–2,500 crowns and 2–3 warnings.
46. **P9-B4 (3.4.0): command in layers.** Six division slots over the roles (a company that never changes them fights as before), formations per division with line, column and square, Auto as layer 1 (and the enemy's plan by the same rules, for armies of more than 20 only: given to every band, it took the small fights to 100% fought), captains and plans of your own as layer 3, and live, timed orders on the tactical map as layer 4. **Open for P9-05 and P9-T:** fought big battles stay far over Simulate's odds (+29 to +37 at 40 and at 100); a company wins every fair big fight with no orders. **Found at the checkpoint, from P9-B3:** the slow siege test fails since 3.3.0. The garrisons grew three times and the test's company did not, so the odds of storming fell to 10%, while the fight still wins 58%: the walls' garrison comes in waves of 8. Scaled to the world (a company of 48), the odds are Phase 8's again (41%) but the fight wins every time; as one army sharing the field it wins none and some fights never end. The assault needs re-fitting for armies: **owner, 2026-11-22: a task of its own before P9-L1, P9-B5.**
47. **P9-B5 (3.5.0): the walls at the world's scale.** The assault fights as one army a side, against the part of the garrison on the stretch of wall under attack (58% storming, 90% beside you defending); a ladder takes two at a time, slowly, and nobody strikes from one; a stalled shared battle now ends, its reserves withdrawing too. At a battle size of 150 storming is +19 over the odds and defending +1. **Open for P9-T:** at 40 storming is far easier and defending harder, as big battles are there; and the balance is steep (one defender more or less on the wall moves storming by 20 points).
48. **Owner, 2026-11-23: the tasks take too long.** Most of each battle task's effort went around it: reading the whole plan, running suites again, tuning loops (P9-B5's third to fifth tries). From P9-L1 every task has a Brief in NEXT-TASKS with the code to start from, decided defaults, the save step, the build order and its exact checks, and a lean way of working: each check once, tuning time-boxed to two tries, failures outside the task noted rather than fixed, play only where there is a screen. No task was split; P9-03 and P9-05 got a build order in steps instead (P9-05 in two halves).
49. **Owner, 2026-11-24: Phase 10 re-ordered** (after the orientation check). P10-00 leaves the order and runs on the night run. The Wait screen joins map speed (P10-01). Two tasks are new: one world, the coast joining the map (P10-02), and walkable capitals and free cities (P10-03), before the story. The art pass is split into the UI and menus (P10-08) and graphics (P10-G1, P10-G2, whenever they fit). Old saves are ignored. Tasks renumbered in build order (D-P10f to D-P10j).
50. **Owner, 2026-11-25: the art drawn in code** (D-P10k). After playing the graphics demo (commit e5bae98), the owner chose its approach as the game's art and asked for Phase 10 to convert fully and remove the old graphics. P10-G1 and P10-G2 are re-specified as six tasks in order: the art kit in the game, battles, towns, the map, the UI and portraits, and the removal (P10-G1 to P10-G6), before P10-T.
50. **2026-11-26, Phase 11 specified and Phase 12 outlined at 5.0.0 (commit 4c0a044, no later commits; the owner's planning instructions, planning only).** Phase 11, "The Art of War", is 22 tasks (P11-00 to P11-20 and P11-T) in six playable milestones, specified in NEXT-TASKS with Briefs; the design and strategies are a new document, `docs/PHASE-11-PLAN.md`. Found in the code: every melee attack shares one timing and hits every opponent in its arc; the hero's body comes from the `hero` troop row (speed 142, reach 67) and attacks 1.65 times as often as any soldier; a raised shield stops every frontal blow indefinitely; Shield, Archery, Riding and Agility do nothing; items' weight is unread in combat; the art reads the shared swing timing and mounts only the cavalry role; the parity bot holds Attack. Twelve decisions D-P11a to D-P11l, four blocking: **D-P11a** proposes reversing D-P10g (migrating saves from 5.0.0), **D-P11b** the progression budget, **D-P11c** the combat skills, **D-P11d** the hero's body. Phase 12, "The Living World", is a preliminary roadmap only (`docs/PHASE-12-ROADMAP.md`). Stale documents found: SAVE-FORMAT's header (v28; corrected to v30), ROADMAP's §1 (0.3-era; header corrected), the retired world chooser still in `js/worlds.js` and `index.html` (code: P11-02 removes it), the sample pack's engine range `<6.0.0` (P11-T).
51. **Owner, 2026-11-26: the four blocking Phase 11 decisions.** D-P11a: old saves ignored, no migration (D-P10g kept; no `saves-5.0` fixtures, no schema migrations; the free retraining dropped, D-P11i reduced to paid retraining at a master). D-P11b: the level cap raised so the budget fits D-P11c's skills (20 proposed, confirmed by P11-03). D-P11c and D-P11d: as proposed. Nothing blocks Phase 11. **Owner, the same day: the night run comes at some point during Phase 11, not necessarily at the start**, so P11-00's 5.0.0 reference is its short runs (parity at 40 seeds, the duel and tactics labs), the inherited checks run on whatever build is current then, and 5.0.0's own numbers, if needed, come from a worktree of 4c0a044.

**2026-11-28, Phase 12 specified at 5.19.0 (commit ae80c6d; the owner's Phase 12 assignment, planning only: no code, data, tests or versions changed).**

52. **Phase 12, "The Living World", is 25 tasks** (P12-00 to P12-23 and P12-T) in seven playable milestones (M0–M7), specified in NEXT-TASKS with Briefs; the design in `PHASE-12-ROADMAP.md`, which keeps the preliminary roadmap of 2026-11-26 whole as its Appendix A and records what became of each of its areas (narrowed, deferred, moved to Phase 13) and why. The owner's decisions D-P12a to D-P12r are in §8 (and D-P12t, added the same day); D-P12s proposes the versions. Phase 13 has a preliminary roadmap (`PHASE-13-ROADMAP.md`).
53. **Found while specifying (read-only, at 5.19.0), recorded in PHASE-12-ROADMAP §4:** the role caps limit only your side's initial placement and also size the formation blocks; a party arriving in a shared battle re-shares both caps so the active total can pass the battle size (`js/reinforce.js` `arriveShared`); an army the player commands gets no pace from its members; retreat odds use an absolute speed difference; the horse's travel bonus is the item's own (10% to 35%) while its sight bonus is a flat 10%; the hero's face follows the name and the hero never has a beard; the hero's archery accuracy reaches its 95% cap at Archery 7 and the 0.75 floor hides the families' own accuracy; `ch.xp` is progress to the next level. **Not confirmed in the record:** the assignment's "about 15.3 seconds at 5.15.0" (the validation records 15.3 as the close fights' points over the odds) and a "49 against 64 at 100, about 16 s" battle; P12-00 measures durations afresh.
54. **The XP curve's shape and the measured pace pull against each other:** a curve doubling about every 7 levels makes level 99 cost about 11,300 times level 10; scaled to today's level 10, that is about 95 million XP, unreachable at 5.0.0's late XP rate. P12-08 proposes campaign-time targets to the owner before setting the scale (open question Q-6), and P12-23 tunes the rewards on the final game.
55. **Owner, 2026-11-28 (after reading the plan): XP grows with what you do (D-P12t).** The answer to item 54: as in RuneScape, rewards scale with the deeds, so the steep curve stays reachable. Today the hero earns XP only from battles (25 a win plus 8 a kill, `js/party.js:12`), contracts and quests; P12-23 adds victories by the enemy defeated, trade by profit, conquest, weekly XP for holdings and a crown, and scales quests, contracts and tournaments. P12-23 now also needs P12-21 (fiefs), as it adds XP where holdings are run.

**2026-12-23, Phase 16 specified (9.2.0 source audit; documentation-only patch).**

56. The owner selected five performance improvements from the FPS audit. The complete plan and seven task Briefs are in `docs/PHASE-16-PLAN.md`. Exact game-state and RNG parity, no new graphics degradation, and measured frame-time improvements (not claimed until tested) govern the work. P15-04's slower software tile result is retained; measure before setting a new default. The validation template contains no new results. No game implementation or save changes in the specification.
57. **Owner, 2026-12-23 (after reading the plan): phone diagnostics first, and the map.** P16-00 is now a Debug → Performance section with quick (about 3 min) and full (about 12 min) suites, a stage profiler and a report to copy or download and send back; a headless runner uses the same suite. A sixth task, P16-06, speeds up the world map's drawing (first open, tile baking, settlement bodies, labels, fog), MAP-LAB's slower phone map that D-ML left for later. The order after P16-00 comes from the owner's phone report (D-P16g).
58. **Owner, 2026-12-24: two phone reports, and Phase 16 adapted (D-P16h).** Fights of 40 are already smooth on the flagship; the map is slow on both. Sight is worked out again for every party every frame, new tiles are painted in the middle of a frame, and the first open is one frame of 3 to 6 seconds. Findings, their reliability and the new order are in `docs/PHASE-16-PLAN.md` §1 and §4.

**2026-12-25, Phase 17 planned (9.10.2, main 6e8627b; the owner's request after the playtest review, planning only: no code, data, tests or versions changed).**

59. **Phase 17, "the first hour", is 38 tasks** (P17-00 to P17-36 and P17-T) in five parts, from `docs/PLAYTEST-REVIEW-2026-12-25.md`; the plan's §11 gives each issue its task. **Found while planning:** villages cannot be walked (only the eight capitals and free cities have streets), so today the first quest begins in a menu and the first thing a player ever moves is a fighter in a fight (P17-05); the map's camera knows nothing about the panels over it (P17-03); the guide's card has one fixed place a screen (P17-02); and after the rescue nothing guides the player but hint cards (P17-09, P17-10).
60. **P17-16 (M11) also covers M8,** the owner's new-player play of Phase 13's opening, which was deferred and would now test an opening about to be replaced.
