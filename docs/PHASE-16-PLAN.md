# Crownless — Phase 16 plan, the same game at more frames

_Planned 2026-12-23 at 9.2.0, main de0f153ca3df8847d4520d76a5f7099c8a62af06, from the owner's FPS audit and selection of five high-impact improvements. **Revised the same day (owner):** P16-00 is now phone diagnostics the owner runs from Debug, to find where to optimize before anything is changed, and a sixth task, P16-06, speeds up the world map's drawing. This is a specification, not an implementation or a benchmark result. The choices of order, quantitative working targets and implementation alternatives below are the agent's proposals; measure before setting defaults. **Revised again 2026-12-24** from the owner's two phone reports (9.2.3): the findings are in §1, the new order in §4._

## 1. Purpose and the code today

Make the current Crownless faster on phones and desktops without making the picture, animation or game worse. Keep the approved painted figures, roster faces, weathered landscape, existing Sharpness settings, both Art settings, field sizes, number of fighters, camera, animations, effects and controls. The benchmark of interest is the same fight, picture and campaign on the same machine.

| Selected area | Start at (9.2.0) | Why it matters |
|---|---|---|
| Painted heads | `js/art/figures.js` figure/head; `js/art/figures-v02.js` head, eyes, mouth, fitBeard, headgear; `js/art/battle.js` unit/baked | Figures standing/walking already have whole-pose bakes. In smaller battles, active poses and the hero paint detailed heads live; mounted fighters are particularly costly. P14-T explicitly identifies baking each head per look and facing as its next step. |
| Map sight | `js/sight.js` rules, factor, sources, reach, playerSees, look, shown; `js/render.js` drawWorld, drawFog, drawEdgeMarkers; `js/world.js` terrainOn | For each party, sources(c) scans holdings/all parties and company modifiers; reach rebuilds rules and reads terrain repeatedly. A party can be evaluated again for edge markers. The same issue exists during the simulation's sightings. |
| Combat spatial queries | `js/combat.js` opponentsOf, nearestAlive, resolveSwing, enemyTarget, ai/cavalryAi; `js/groups.js` shouldGuard, coverFor, braceAgainst; `js/units.js` separate/proximity | Several opponent/friend searches still scan whole lists. The existing separation, arrows and proximity grids are useful precedents but do not have the same ordering or freshness requirements. AI moves in sequence, and strikes, guards, routes and deaths can happen within the step. |
| Static field rendering | `js/art/field.js` prep, paintGround, tileOf, ground; `js/art/battle.js` ground, obstacle, draw | P15-04 added on-demand ground tiles, but left field.bakeGround off after software benchmarks showed worse performance. Current tile contexts request willReadFrequently even though the tile is painted and copied. Static geometry is redrawn in the default path. |
| World map drawing | `js/art/map-landscape.js` createLandscape, tile, drawTerrain, overview; `js/art/worldmap.js` settlement/site bodies; `js/render.js` drawWorld, placeLabels, drawFog | MAP-LAB (9.1.0) generates the whole landscape on first open (about 1.3 s on phone 4×) and paints device-resolution tiles mid-frame when the view reaches new ground; settlements, sites, labels and fog are redrawn as vectors every frame. Phone 4×: 19 fps at every zoom against 24 before (D-ML: accepted, to optimize later). |
| Memory-aware graphics caches | `js/art/kit.js` cached/dropCaches/cacheStats; `js/art/battle.js` BAKE_MAX; `js/art/field.js` tiles; `js/art/map-landscape.js` tiles/overview; `js/render.js` terrainLayers | Entry limits alone do not account for different canvas scales and sizes. The map landscape has a 26e6-pixel tile cap, portraits already use a 24 MiB final-canvas cap; the common art cache is count-only. High DPR, changes of zoom/art and many faces can increase allocation and eviction cost. |

### What the owner's phones showed (2026-12-24, build 9.2.3, Full suite)

Two phones: **A**, an Android flagship (Asus Zenfone, 8 GB), and **B**, an entry-level one (a Motorola, the owner thinks a G37, 4 GB). The table is in [PHASE-16-VALIDATION.md](PHASE-16-VALIDATION.md). The causes below come from the code and a function-level CPU profile in headless Chromium on 2026-12-24 (the work, not the phone's speed).

1. **The map is the problem on both phones; most fights are already smooth on A** (about 59 fps in every fight but Small, 55.9; the river scene is explained below).
2. **Sight is worked out again for every party, several times over, every frame.** `playerSees` rebuilds the sources (`sources`), and `reach` rebuilds all the rules (`rules`, twelve tuning reads and object copies, up to three times a check). It runs in the simulation (`map.sight`) and again in drawing (`shown`, counted under `map.parties`). `map.parties` costs 3–5 ms on A and 5–10 on B even at 7×, where hardly any party is on screen. A trial that works the rules, sources and night out once a pass gave **the same answer for all 76 parties and took 0.08 ms instead of 1.72** (one campaign, one moment, by day or night as it stood: a lead, not the proof P16-03 needs).
3. **A new map tile costs about 33–40 ms on A, and about 40 ms or more on B, in the middle of a frame.** That is the stutter when panning (p95 67–101 ms on A). At 7× only 9 tiles fit the 26e6-pixel cap, so ground just seen is painted again. In the profile about two thirds of a 2.4× tile is `detailedGround`, noise worked out pixel by pixel in JavaScript.
4. **The first map open is one frame of 3.0 s on A and 6.0 s on B.** Building the landscape is 2.8 s and 4.3 s of it. More than half of the build in the profile is `inside`, a point-in-polygon test with no bounding-box check first. The whole-map overview adds 0.5 s (A) and 1.6 s (B) when first needed.
5. **Fighters painted live lead every fight of 40, the siege and the town:** on A 0.24 ms a body and 0.2 ms a head. The bodies cost as much as the heads, and no task covered them. Path strings are parsed again on every paint: `parse` keeps only its first 4,000 strings, and strings made for moving limbs can fill it. `tone` builds a text key for every shade.
6. **At 200, AI and separation lead** (A: 3.9 ms simulation, smooth; B: 9.2). Separation keys its grid with text, `"x,y"`, nine lookups a fighter.
7. **Ground is small** (0.2–1.4 ms) and **the art pools rarely evict** (at most 92 MB on A and 73 MB on B). B evicted nothing. A evicted 136 pictures, all from the `shared` pool once it reached its 400-entry limit. The map's tiles are the largest cache (98 MB).

**How far to trust the numbers.**
- **B's first half was disturbed.** The same town walk drew in 22.9 ms early and 8.5 ms near the end, and single steps stalled for 200–1,400 ms. Its later scenes are the fair ones: a 40 fight at 66–89 fps (its display goes to 90 Hz), town 76. Its Small (22 fps) and siege (9 fps) were measured only in the disturbed half and must be repeated.
- **The scenes with 80 and 200 parties and the armies overstate the cost.** They run 24 game hours a second; Fast, the quickest map speed, runs 4. A slow frame then has to run up to ten steps. In real play a frame runs one: about 3 ms of sight and 3 ms of party simulation at 200 parties on A, about 9 and 5 on B, plus the drawing's own sight checks.
- **Some map scenes had the campaign clock running and some did not** (`map-fit` and `map-cold`), probably from taps on the screen. A's river scene has a 17 s gap with no long frame, probably the screen going off: its 24.4 fps is not real (its frames were 16.8 ms).
- `counts` are averaged over the warm-up as well as the measured part.

### Recorded yardsticks (not Phase 16 measurements)

Phase 15 acceptance (8.17.0 code, 9.0.0 merge, 2026-12-22; see [PHASE-15-VALIDATION.md](PHASE-15-VALIDATION.md) P15-T) on the headless phone4x profile:

| Surface | Size | FPS | Draw ms | Field ms |
|---|---:|---:|---:|---:|
| Fixed open | 40 | 38.9 | 6.00 | 1.98 |
| Generated open | 40 | 33.4 | 6.51 | 2.28 |
| Generated forest | 40 | 28.1 | 6.76 | 2.38 |
| Generated river | 40 | 33.5 | 6.98 | 2.82 |
| Generated open | 200 | 26.1 | 5.76 | 2.20 |
| Generated river | 200 | 26.1 | 6.20 | 2.89 |
| Generated Small | 40 | 12.1–12.4 | not given | 2.7–3.7 |
| Siege | 60 | 23.4 | not given | not given |

P15-00's mixed 200 had 7.0 ms simulation and 6.3 ms JS draw on the slowed phone. Small is slow even on fixed fields because all fighters are in view. P14-T records the painted mounted 40 battle as 19–22% slower than Original and identifies live heads; see [PHASE-14-VALIDATION.md](PHASE-14-VALIDATION.md). P15-04 land open/forest live ground: 31.3/27.1 FPS; tiles on: 23.9/21.5 FPS, with forced painting 30 ms live versus 54 ms baked for open ground. Do not ignore that result or treat a different Canvas backend as measured yet. MAP-LAB (9.1.0; NEXT-PLAN D-ML and PENDING-CHECKS) records 19 FPS on phone4x across zooms, about 1.3 s first map open, and about twice the memory of the prior map.

Headless Chromium's software painting and the synthetic 4× CPU slowdown (812×375, DPR 3) are comparative tools, not the owner's phone. JS draw timings can miss deferred raster/compositor work. Start with a new P16-00 baseline; never compare different art, camera, density, battle cap, elapsed game time or workload as an optimization.

### The owner's phones at 9.7.0 (2026-12-25)

Both ran the Full test, not interrupted and steady from start to end.
- **A (Zenfone, 60 Hz):** 59 to 60 fps in every scene. Panning the map went from 34 fps to 59.5, 200 parties from 12 to 59. No kept picture was let go (136 before); 422 map pictures were held, past the old limit of 400.
- **B (Motorola, 90 Hz):** about 89 fps in most scenes. Two are left. While the map moves it runs at 70 to 87 fps, with 4 to 28% of frames late (P16-07). The Small field with 40 fighters runs at 50 fps; every part of it took about twice A's time, so the phone may have slowed itself. Repeat that scene twice with the phone cool before changing anything.
- B's gains are flattered: its 9.2.3 run was disturbed at first, and its canvas now has about 21% fewer pixels.
- **Ground** takes 0.2 to 0.9 ms a frame on both, so P16-05 stays held, and P16-T records it as not needed.

## 2. Decisions and boundaries (D-P16)

- **D-P16a — scope (owner, 2026-12-23; revised the same day):** only the six areas in §1 (the five first chosen and world map drawing). P16-00 is diagnostics the owner can run on the phone (Debug → Performance) with a report to send back; it and final acceptance are supporting work, not game features. The phone results set the order of P16-01 to P16-06.
- **D-P16h — the phone reports' revision (owner, 2026-12-24):** the game should run smoothly on both a flagship and an entry-level phone, with no loss of quality or simulation. The owner asked the agent to work out where and how, and to adapt this phase. So the order changed, P16-00b was added, P16-02 covers the live body as well as the head, P16-03 the party simulation, P16-04 separation, and P16-06 may use a worker for the map's own painting. D-P16b, c and d are unchanged.
- **D-P16i — a smoother start and zoom (owner, 2026-12-25):** three tasks added after the 9.7.0 phone reports. Zooming the world map must stop stuttering (P16-07). The game opens on a clean main menu of its own, with one menu and not two (P16-08). A loading screen prepares the map and most faces, so faces do not first show as the basic ones and change a second later (P16-09). These are an addition to D-P16a's scope: P16-08 and P16-09 change menus on purpose. Everything else in D-P16b to f still holds: no art, rule, timing or save change.
- **D-P16j — soft while zooming (owner, 2026-12-25: yes):** the map may look slightly soft for a moment while it is being zoomed, and sharpens as its tiles are ready. The picture at rest stays exactly today's. This is the one exception to D-P16b, for the world map only.
- **D-P16g — phone results first (owner, 2026-12-23):** where the phone and headless numbers disagree, the phone wins. Each optimization task adds a session-only A/B switch so the owner can compare old and new on the phone. Phone runs stay the owner's, deferred per PENDING-CHECKS, and are never claimed by an agent.
- **D-P16b — no loss (owner):** no lower backing scale/DPR, texture size, art detail, animation cadence, number of units, effects, sight rules, timing, AI behaviour, hitboxes, physics, layouts or camera. No reducing effects or using Busy's existing reduced/quantized drawing in additional cases. Do not remove Original or change any player's settings. Runtime canvases and paths generated by the existing art are allowed; no new shipped raster assets.
- **D-P16c — exact gameplay (implementation contract):** for identical starting state, simulation dt sequence, inputs, and RNG seed, simulation state, target/tie decisions, RNG consumption, events and outcomes agree frame by frame. Render-only work must not touch gameplay state. No change to MAX_DT, retarget clocks, campaign tick schedule, battle caps, spawn placement, save schema or balances. A genuine separate bug is recorded, not silently fixed here.
- **D-P16d — exact art intent:** same vectors, palette, composition, geometry, occlusion, layering and animated states. Pixel comparisons use deterministic draw time, backing and camera. Minor platform-only antialias variation with no perceptible change is documented and independently reviewed; missing details, clipping, seams, frozen blinks/talk/current, visible softness or altered depth are failures. If an exact cache cannot draw a particular pose or transform, use the existing painter for it.
- **D-P16e — evidence before default:** alternatives can remain Debug-only or be rejected if slower or less faithful. No shader/engine migration, worker rewrite (except P16-06 step 5, D-P16h), global simulation rewrite or new player options. No fixed FPS guarantee; see §3. No new graphics gate against the owner's deferred manual playtesting (PENDING-CHECKS), but automated fidelity and deterministic checks are mandatory. Record actual phone checks as pending, never claim them done.
- **D-P16f — no saves/content changes:** caches, indexes, counters and comparison switches are runtime/session-only; no migration, fixture updates to legitimize altered gameplay, asset pipeline changes or gameplay-data tuning.
- **Out (except what P16-07 to P16-09 name, D-P16i):** HUD/DOM, menu/portrait responsiveness, generalized map terrain indexing, autosave, WebGL/WebGPU conversion and any other audit suggestions. A small supporting refactor within one of the six (e.g. separating sight's existing terrain modifiers or caching field paths) is allowed, but not a separate optimization project. Existing portraits' cache is a reference, not a portrait redesign.

## 3. Measurement and acceptance contract (every task)

1. Read AGENTS.md and AGENTS-WORKFLOW.md. Claim a branch/worktree, create the change note, run `npm run agents`. Do not modify shared readiness/validation tables on a task branch; the integrator folds the note into this plan, NEXT-TASKS, NEXT-PLAN, ROADMAP, RELEASE-NOTES, PHASE-16-VALIDATION and PENDING-CHECKS on merge. No push unless the owner explicitly asks for it. No task runs longer than 20 minutes or overnight without the owner's yes.
2. Compare the parent's unchanged implementation and the candidate on the same machine/profile/browser, with no other heavy run. Use the same seed, scenario, actual count of live/visible units, loadouts, battlefield, zoom, resolution, settings and input trace. Record cold and warm runs separately; report at least three paired short samples when feasible (alternate order A/B, B/A; fresh context for cold). Record median and spread, not the best run. Headless may be capped at 60 FPS; use frame time and work counters there. Record frame p50/p95/p99, FPS, frames over 16.7/33 ms, sim and draw mean/p95, visible fighters, cache hits/misses/evictions/estimated bytes and cold bake spikes where applicable. Use actual elapsed measurement time. Distinguish JS heap from estimated canvas pixels/native/GPU memory. Do not use frequent synchronous getImageData in the FPS measurement; a forced-paint/readback microbench is diagnostic and separate.
3. Preserve existing benchmark CLI and default profiles. Any new Debug/reference toggle must be explicit, off in the shipped production path except for the validated optimization, resettable and session-only; do not instrument every call in production or keep an unbounded frame log. P16-00 establishes the benchmark hooks; per-task additional counters should be local and cheap, enabled only for the run, then cleaned up.
4. Compare screenshots under frozen time/animation phase and the same camera/scale. Include direct original painter vs optimized path in the same browser and deterministic pose, not just Painted vs Original. Use pixel diff (difference count/extent and annotated diff when nonzero) plus inspection at full screen and enlarged relevant region. Capture cold, warm and after invalidation. Do not accept a missing detail on an average similarity score. Use the existing screenshots scripts, mock canvas tests, and Playwright's browser canvas; keep screenshots/trace dumps locally (git-ignored) and the reproducible commands + summaries in validation. Avoid changing screenshot baselines to conceal a regression.
5. For gameplay, the existing `tests/golden-battles.test.js` and `tests/helpers/golden.js` are already a frame-by-frame contract. Keep golden fixtures unchanged. Add focused A/B tests against the reference algorithm, including candidate order, ties and RNG counts. Extended golden comparisons should include target IDs, guards, threatSince, swing contacts, formation slot, arrows, HP, positions, routing and results where existing digest omits them. Same seed and exact dt and input, not a real-time rendered run. If a collision or AI answer differs, stop and diagnose before benchmarking.
6. Required: `npm test`, `npm run lint`, task browser specs (both desktop and phone). Shared render/cache/UI infrastructure changes also require the full relevant browser suite under AGENTS.md. Run required checks again at merge. Run slow cases that are touched; if a run exceeds the owner's time budget, record the exact deferred command and question, not a pass. Existing failures tested once alone and recorded per AGENTS.md.
7. **Working performance gates (provisional, not claims):** at least a repeatable reduction of the task's isolated cost (aim 15% for head rendering, map sight, map drawing, combat queries or field ground; cache task targets bounded memory and no recurring thrash, not a fixed FPS gain). Aim for no >5% regression in median active-frame time or >10% in frame p95 on any matched representative scene outside measurement noise. If spread hides an effect, more controlled short samples or report inconclusive. Require no new visible regression or deterministic divergence regardless of speed. If target missed but a smaller repeatable win is safe, record the result for integrator; if neutral/worse, keep the old default and record why. Never win by dropping visual/gameplay work.
8. **Working targets on the phones (D-P16h; aims, not promises), in the P16-00b suite after it settles:** A (flagship) holds its 60 Hz in every scene, with frame p95 under 17 ms, panning included. B (entry level) keeps frame p95 under 33 ms in every scene and under 17 ms where it already manages 60. No frame over 100 ms on either after the first map open. The first map open takes under 0.5 s on A and 1 s on B when the build had time to run ahead. **Headless targets, for comparing builds only:** phone4x, 40 small field about 25 FPS, 40 open about 45, 40 forest about 40, 200 open about 35, siege 60 about 35 are aspirational relative to historical numbers; rebase to P16-00's measured baseline. Spend effort on frame p95/p99 and stutter under dense crowds, panning/zooming, cold cache and long sessions. No target overrides fidelity or real hardware evidence.

## 4. Tasks, readiness and merge order

No fixed versions on branches. Follow D-AG1 at merge; P16-00 is a baseline/tools patch; implementation tasks take the next minor in merge order. The documentation-only specification takes the next patch; no performance release is claimed. Final version is assigned by the integrator, not pre-announced.

| ID | Task | Size | Needs | Readiness |
|---|---|---|---|---|
| P16-00 | Phone diagnostics: find where the time goes | M–L | none | Done (9.2.3) |
| P16-00b | Trustworthy phone runs; the save protected during tests | S | P16-00 | Done (9.2.5) |
| P16-01 | Byte-aware graphics caches | M | P16-02, P16-06 | Done (9.7.0) |
| P16-02 | Live figures: less repeated work, then the head cache | M–L | P16-00b | Done (9.5.0) |
| P16-03 | Sight once a pass, and the party simulation | M | P16-00b | Done (9.3.0) |
| P16-04 | Separation, then exact spatial queries for combat AI | L | P16-00b | Done (9.6.0) |
| P16-05 | Static battlefield ground and paths | M–L | P16-01 | Held: only if ground leads after the rest |
| P16-06 | The world map: first open and tiles | L | P16-03 | Done (9.4.0) |
| P16-07 | Smooth map zoom, and painting ahead at the screen's own rate | M | P16-01, P16-06 | Done (9.8.0) |
| P16-08 | One clean main menu | M | none | Done (9.9.0) |
| P16-09 | A loading screen: the map and the faces made ready | M–L | P16-07, P16-08 | Done (9.10.0) |
| P16-T | Integrated speed and equivalence | M | P16-00b to P16-04, P16-06 to P16-09 (P16-05 if done) | Ready |

**Order, set by the phone reports (D-P16g, D-P16h): 00b → 03 → 06 → 02 → 04 → 01 → 07 → 08 → 09 → T; 05 held.**

| # | Task | Why here |
|---|---|---|
| 1 | P16-00b | It protects the owner's save during a test and makes the next reports comparable. Small. |
| 2 | P16-03 | The largest steady cost on the map on both phones, every frame, at every zoom. The trial was about 20 times faster with the same answers. Low risk. |
| 3 | P16-06 | The worst stutters on both phones: panning, and 3–6 s for the first map open. |
| 4 | P16-02 | Leads small fights, sieges and towns; matters most on B. |
| 5 | P16-04 | Leads at 200; A is smooth already, B is not. The highest risk to the simulation, so it goes after the easy wins. |
| 6 | P16-01 | Bounds memory once the new caches exist. |
| 7 | P16-07 | The last stutter on the map, and the owner notices it (2026-12-25). |
| 8 | P16-08 | The loading screen needs a menu to follow. It shares no file with P16-07, so the two may run side by side. |
| 9 | P16-09 | Uses P16-07's painting ahead and P16-08's menu. Shares `index.html`, `js/main.js` and `js/ui.js` with P16-08: after it. |

**The owner's phones between tasks (short, not a gate):** after 00b, one scene each on B, Small 40 and Siege 60; after 06 and after 04, the Quick test on both. P16-T asks for the Full test on both. P16-03 and P16-04 touch different files and may run side by side, and so may P16-02 and P16-06, subject to `npm run agents`; do not run heavy benchmarks at the same time. P16-03 and P16-06 both edit render.js: one after the other.

---

### P16-00 · Phone diagnostics: find where the time goes (M–L) — Done (9.2.3)

**Outcome.** A Debug → **Performance** section the owner can run on a real phone in a few taps. It plays short fixed scenes, measures where each frame's time goes, and gives one report to copy or download and send back. The same suite runs headless from a script, so the agent's numbers and the phone's line up. No optimization ships in this task. The phone results decide the order of P16-01 to P16-06 (§4).

**Build.**
- **Stage profiler.** Cheap begin/end marks around the big stages of a frame, active only while a Performance test runs (one flag; no cost in normal play, no unbounded logs). Battle: simulation split into AI and targeting, separation, projectiles, morale and the rest; drawing split into ground, obstacles and scenery, figures (bodies, and live heads apart from baked poses), effects and arrows, the minimap and overlays, and the HUD. World map: simulation split into parties and sight; drawing split into landscape tiles (with cold tile bakes counted and timed apart), the Original terrain layer, fog, settlements and sites, parties and last-seen marks, labels, edge markers and the map HUD. Town: streets and people. Stages that are not measured are shown as "not measured", never guessed. The marks must not change gameplay state, timing or what is drawn.
- **Counters per scene:** visible and live fighters; live head paints and baked-pose hits; art cache entries, hits, misses and evictions per pool with estimated bytes (width × height × 4); landscape tiles held, baked and their pixels; frames over 16.7, 33 and 100 ms; the slowest frame and what stage it was in; JS heap where the browser gives it.
- **The phone suite.** Buttons in Debug → Performance:
  - **Quick test (about 3 min):** battle 40 mixed (Large, generated open), battle 40 mixed (Small), battle 40 mounted hero, battle 200 mixed, siege 60, map at fit, 2.4× and 7× (panning), the first map open (cold, timed), a town street walk.
  - **Full test (about 12 min):** the Quick test plus generated forest, river and village fields at 40, archers 100, a fixed field as control, 0.75× and 1.5× battle zoom, map 4.2× idle and panning, map with 80 parties and with 200, map with the four armies, battle → map → town → battle round trip (cold vs warm and cache growth).
  - **One-scene buttons** for each scene above, for repeats.
  - Each scene: a fixed seed, a warm-up the report marks apart, 10–15 s measured, the camera scripted (not free play), the campaign put back exactly after (as the map stress test does today). The hero cannot fall. The scene's settings, battle cap, live and visible counts and actual camera are recorded.
- **The report.** On screen: one line a scene (fps, p50/p95/p99, long frames, the top three stages by time). **Copy results** puts a compact text report on the clipboard to paste into chat; **Download results** saves the full JSON. The last five reports are kept on the device (not in the save) to look at again. Every report starts with the build, date, device (user agent, screen, DPR, backing scale, canvas size) and every setting that matters (Sharpness, Figures, Places, battle size, Battlefield, text size, Reduced effects, map speed). Copy and download need no account, network or permission beyond the browser's own.
- **A/B switches (session-only).** A Debug list of performance switches, empty in P16-00 except the existing `field.bakeGround`. Every later task adds its own switch (new path on, old path off), so the owner can run the same scene both ways on the phone. Switches are never saved and reset on reload.
- **Headless runner.** `scripts/phone-suite.js` runs the same Quick/Full suite in headless Chromium (`--profiles desktop,phone4x`, `--scenes` to pick) and writes the same report format, so headless and phone numbers can sit side by side. Keep the existing `bench-browser.js`, `bench-battle.js` and `bench-map.js` commands working; fix `bench-browser.js`'s surface isolation (it adds hero-only draw samples while the live draw wrapper still records, and lets the battle advance between field samples): take live statistics first, freeze the scene during field-only samples, restore in `finally`, and compute fps from the real elapsed time.
- **Exact references for later tasks:** a seeded battle trace (targets, positions, HP, guards, hits, RNG count per frame) and frozen-time art captures of heads, fields and the map, made now so P16-02 to P16-06 can compare against them. Golden fixtures stay unchanged.

**Owner step (not a gate on the code, but on the order).** After P16-00 merges, the owner runs Quick (and Full if time allows) on the phone and pastes the copied report. The integrator records it in PHASE-16-VALIDATION and sets the order of the following tasks from it. Until a report arrives, the order in §4 stands.

**Tests.** `tests/perf-suite.test.js`: the profiler adds nothing when off; marks are balanced; a scene restores the campaign, settings, battle cap, equipment, camera and zoom exactly; the report has every field and parses; the stored reports stay at five and are not in the save. Browser `tests/browser/perf-suite.spec.js` (desktop and phone): the Performance section opens, one short scene runs and the copy and download buttons produce a report; the map stress, map drawing and battle benchmark buttons still work. `npm test`, `npm run lint`, the Debug-related browser specs; the full browser suite (it changes the main loop and Debug, shared code).

**Save.** None.

**Brief.** Own `js/debug.js` (the new Performance section can be a new `js/perf.js` if cleaner, added to `index.html`, the Node loader and types), the timing hooks in `js/main.js`, thin stage marks in `js/render.js`, `js/combat.js`, `js/art/battle.js`, `js/art/map-landscape.js` and `js/town.js` (marks only, no logic change), the benchmark scripts and their tests. Do not optimize anything here.

**Done (branch `claude/p16-00-phone-diagnostics`).**
- Debug → Performance (`js/perf.js`):
  - Quick (10 scenes, about 2–3 min) and Full (26 scenes, about 7 min) suites, and one button per scene. Each scene has a fixed seed, a 3 s warm-up reported apart, 10 s measured (12 s in Full) and a scripted camera or walk. The hero can't fall, and the campaign, game fields, battle size, Math.random and map camera are put back exactly.
  - The stage profiler is on only while a test measures a frame, with marks only in the Brief's files plus `parties.js` (map simulation and sight) and `art/figures.js` (every head). It records counters (live and baked figures, heads, tile bakes, visible and live fighters), per-pool cache entries, estimated bytes, hits, misses and evictions, landscape tiles and pixels, long frames, the slowest frame's stage, the heap, and the cold map open's first frame.
  - Copy results gives text and Download results gives JSON. The last five reports are kept on the device. One A/B switch is listed (`field.bakeGround`).
- `scripts/phone-suite.js` runs the same suite headless. `bench-browser.js` has its isolation fixed.
- Exact references: `scripts/p16-trace.js` with `tests/fixtures/p16/trace.json` (four seeded battles), and `scripts/p16-capture.js` (frozen-time captures and diffs).
- Tests: `tests/perf-suite.test.js`, `tests/p16-trace.test.js` and `tests/browser/perf-suite.spec.js`. The headless Quick baseline is in `docs/changes/p16-00.md`.
- No optimization. The full browser suite is waiting for the owner's yes (over 20 minutes). The owner's phone report is pending.

---

### P16-00b · Trustworthy phone runs (S) — Needs P16-00

**Outcome.** A phone test cannot touch the owner's save, and two runs on the same phone agree.

**Build.**
- **Protect the save (first).** `input.js` saves the campaign when the page is hidden (`onHidden` → `CL.save.write`), and `autosave` runs as days pass. During a map or town test that writes the *test's* campaign over the real save. While a test runs, no save is written from it: `CL.save.write` skips, as it does while the Art gallery is open, and the real campaign is restored before anything can be saved again.
- **Hidden or interrupted.** If the page is hidden during a scene, mark the scene "interrupted", leave it out of the comparisons and run it once more when the page is back. Ask for a screen wake lock while a test runs, where the browser has one.
- **Same work every time.** Ignore taps, keys and the stick on the game while a scene runs (Stop still works). Map scenes say whether the campaign clock runs: "still" scenes keep it stopped, "travel" scenes run it at Fast.
- **Real travel scenes.** Add the map at 2.4× with 80 and with 200 parties at Fast (4 hours a second). Keep the 24-hour stress scenes under the name "stress".
- **Settling.** Repeat the first scene at the end of each suite and print both. If they differ by more than 20%, the report says so at the top. Warm-up counts are kept apart from measured ones.
- Report the display's refresh rate (the median frame of an idle second), so 60 and 90 Hz phones are read correctly.

**Tests.** `tests/perf-suite.test.js`: hiding the page during a map, town and battle scene leaves the stored save byte for byte the same; an interrupted scene is marked and repeated; input is ignored; the clock is still in still scenes; counts exclude the warm-up. Browser `perf-suite.spec.js`, both projects.

**Save.** None (it stops a wrong write).

**Brief.** Own `js/perf.js`, the guard in `js/save.js`, small hooks in `js/input.js`, and their tests. No optimization.

**Done (9.2.5).**
- **The save.** Starting a test saves the campaign as it stands. Until the test is over, `CL.save.write` and `autosave` refuse. The older Debug map stress test had the same fault and is covered too.
- **Interruptions.** A hidden page or an upright phone marks the scene, which is played once more; a second interruption is only marked. The screen is asked to stay on where the browser allows it.
- **Input.** The player's own taps and keys never reach the game during a test. The Debug button, its panel (Stop test) and Escape still work.
- **The clock** stands still in still map scenes. `map-travel-80` (also in Quick) and `map-travel-200` move the parties at Fast, 4 hours a second; they run the parties' simulation and sight, not the daily upkeep. The older crowded scenes are labelled as a stress.
- **Settling.** Quick and Full end with their first scene again. The report's second line says Steady, or NOT STEADY when the work a frame differs by more than 20%.
- **Counts** leave the warm-up out. A pause no longer counts against a scene's fps (the likely cause of phone A's 24 fps on the river).
- **The display's rate** is each scene's shortest frames (the 5th percentile), not an idle second as planned: phone B changed its rate during the run.

---

### P16-01 · Byte-aware graphics caches (M) — Needs P16-02 and P16-06

**Moved later (2026-12-24).** The art pools held at most 92 MB on phone A and 73 MB on B. B evicted nothing; A evicted 136 pictures, all from the `shared` pool at its 400-entry limit. So this is mainly a safeguard for long sessions. Check the `shared` limit first: a count that evicts small map pictures is the one place it may also save time. It comes after the head cache and the tile cap exist, and sets the budget for all of them together.

**Outcome.** Cache the same art at the same effective resolution, within measured pixel-memory budgets. Avoid repeated recreation of expensive canvases and unbounded growth across zooms, hero looks, fields and modes.

**Build.**
- Audit all relevant runtime raster caches: G.cached pools (shared/battle/field-pieces), field ground tiles, Original terrain layers, Weathered landscape tiles/overview and any new head bakes. Note separate portrait FINAL_BYTES (already byte-capped), vector records/Path2D and beard bakes; do not redesign portraits. Report what is in/out of estimated raster accounting. Watch legacy consumers of G.cached(max,pool), dropCaches, cacheStats.
- Extend the existing G.cached API compatibly: on allocation compute actual width × height × 4; maintain entry and byte limits, hit/miss/evict counts, live/peak estimated bytes, per-pool counts/bytes and total for managed caches. Use O(1) accounting on get/set/delete/clear (no per-frame full recount). Keep existing LRU behavior and legacy stats compatibility. Explicit named budgets/policies with measured rationale; an individual oversized image can be drawn uncached or protected for the immediate use without leaving a permanent over-budget cache. Never silently downsample, shrink a canvas that is still in use, or alter the key's art semantics.
- Pools should not trim each other accidentally. Separate new head pool and field ground from whole-pose and scenery pools; protect current scene working set where justified, prevent a previous battle/scale from evicting all current poses, and bound total managed pixel memory (document estimates, including landscape tile cache which already has its own cap). Account for old Original terrain layers, large overview and field ground; preserve invalidation on content/map/style/resolution changes. Prefer one shared budget mechanism or documented coordinated budgets, not independent unbounded caps. If a cache is deliberately outside the manager, report its separate cap.
- Keep cache keys complete: style, full appearance/equipment/pose where relevant, real scale, content revision, dimensions or variant if existing callers require it. No new quantization of art or zoom. Reuse existing scale steps; do not make a lower-resolution substitute look like a hit. For new keys, verify exact identity. Clean up obsolete render caches on safe lifecycle boundaries, not in every frame or through forced GPU readback. Weak object associations must not retain old campaigns/battlefields; don't zero an in-use canvas. Do not casually clear on camera motion.
- Choose provisional byte limits from baseline working set and memory tests, not the theoretical 3,000 × one maximum-size canvas. Existing cap is 3,000 battle entries, shared 400, field pieces 260, field ground tiles 30; many differ in width/height. World landscape uses 26e6 pixels (about 99 MiB raw RGBA), portraits' final canvas cap 24 MiB. Keep track of those systems rather than claim device memory from these estimates. Record high DPR/Sharp + zoom stress and warm reuse; if lower memory makes p95 worse by thrashing, adjust or retain old behavior per §3.
- Instrument per pool and peak; `cacheStats(reset)` should reset counters, not lose current-byte accounting. No new player configuration. Debug-only bounded budget comparison if useful; no settings/save change.

**Tests and acceptance.**
- New `tests/art-cache.test.js`: same key/scale hit; changed scale/style miss; LRU/count/byte eviction deterministic; uneven size, oversized image, zero/empty, drop/reset, multiple pools; bytes equal dimensions of held images; no stale art; no eviction destroys a returned/in-use image. Test mock/Node no-document paths and repeated lifecycle transitions.
- Browser `art.spec.js`, `battle-zoom.spec.js`, `map-camera.spec.js`, `look.spec.js`, `portraits.spec.js`, `appearance-inspector.spec.js`, `startup.spec.js` and full browser suite for shared art; run memory/cold/warm matrix per P16-00. At identical settings compare picture before/after; two battles and several zoom/style changes do not leave growing caches. Hit rate and p95 must not regress due to constant eviction; do not accept a memory saving at visible-quality or sustained FPS cost.
- Report total and per-pool peak estimate, size/rebuild frequency, cold and warm p95, and genuine heap/native memory if measurable. Document chosen caps, alternate attempts and trade-offs; no claim of actual GPU bytes from estimates.

**Save.** None.

**Brief.** Own `js/art/kit.js`, the budget/lifecycle portions of `js/art/field.js`, `js/art/map-landscape.js`, `js/render.js`, `js/art/battle.js` only if needed, and new cache tests. Coordinate with P16-03 on render.js if needed; if overlapping, serialize. P16-02/05 build atop this cache API; no later task may change P16-01's caps without measuring the integrated set.

**Done (9.7.0).**
- `js/art/kit.js` counts each pool's pixels as pictures come and go. Each pool has a budget and all together 192 MB (`BUDGET`). Over a pool's budget its longest unused picture goes; over the total, the longest unused of any pool. The newest always stays, even alone over its budget, until the next one.
- The `shared` limit of 400 pictures is gone: bytes (128 MB) are its limit. A guard of 3,000 stays on the count.
- `G.pool(name)` lets other files keep ground pictures under the same count: the field's baked tiles (30 at most) and the Original map's layers (6 at most) moved there. The heads' own byte sum is now the pool's.
- Reported apart, with their own caps: the Weathered map's tiles, base picture and overview; portraits.
- Debug → Performance shows the memory held, its peak and the pictures let go. `scripts/p16-memory.js` measures the working set.
- Budgets come from measured scenes: a phone at Sharp uses at most 18 MB in a scene and kept 86 MB over a long session, so it never lets anything go. A 1920×1080 screen at twice the pixels kept 290 MB and now stops at 192.
- Same pictures (46 of 46 frozen scenes), same speed headless. The gain on phone A needs its report.

---

### P16-02 · Live figures: less repeated work, then the head cache (M–L) — Needs P16-00b

**Outcome.** Use the exact same painted head in live figures, especially in the 40-fighter and Small fields where active attacks are drawn live. Same blinking, talk, accessories, face fit and body weapon animation. Original and high-detail portrait routes remain unchanged.

**Added from the phone reports (2026-12-24): bodies as well as heads.** The live body costs as much as the head, so this task covers the whole live figure. Build in this order, measuring after each:
1. **Less repeated work, same drawing calls.** Keep every *authored* path parsed: today `parse` stops keeping paths after 4,000 strings, and strings built for moving limbs can fill that. Give built strings their own small store, or build their commands directly without text. Make `tone` find a shade without building a text key. Count what else is rebuilt each paint (gradients, look objects) and reuse it where its inputs are the same. A counting canvas must see exactly the same calls and values in the same order, so the picture cannot change.
2. **The head cache** as specified below.
3. **Rigid body parts** (helmet, torso, shield, weapon) only if 1 and 2 leave live figures leading, and only where a part's drawing depends on nothing but its look and direction. Limbs stay drawn live. No pose is rounded and no frame is dropped: every swing stays as smooth as now.

**Build.**
- `figures.js` figure sets scale, facing mirror, hit/stagger transform, body bob/seat, then the storybook body coordinate transform; `head` calls V02 head in that local coordinate space. Cache the *head painter output* (not a whole unit or a new low-res sprite) around its existing anchor. Preserve original z-order with neck, body, limbs and weapon; ensure back/side/left (mirrored) geometry and mounted transforms match. Measure effective device scale using the current transform incl. K/KY, figure scale, device backing and zoom; production cache must not undersample either axis, and must preserve smoothing/compositing. Use safe padding/bounds for tall plumes/crowns, long hair, helmets, hoods/beards and masks. Where an exact transform/alpha/composite or box cannot be handled safely, use direct painter.
- Split static head work and dynamic parts based on actual dependencies rather than guesses. V02 eyes compute blink from !P.reduced and sin(P.t*1.3 + seed)>0.985; mouth reads P.talk or L.talk >0.15; anchor/debug flags and fit toggles affect the painting. Cache exact finite states (open/closed eye, talking/non-talking etc., or compose dynamic overlays in the original order); retain the very same predicate/timing and phase. Check every time-dependent component, including any hair/headgear/plume/marking animation. Never disable a blink or smooth an attack by introducing more quantization; keep the existing whole-pose bake when it already applies.
- Key by all visually significant values consumed by head/design/features: full normalized appearance (identity alone is not enough), skin/hair/beard/eyes, facial proportions/expression, gender/age/seed as relevant, equipment/helmet/headwear/crown/realm dyes, direction, art and any dynamic state + effective bake resolution and fit options. Use one canonical signature derived from actual appearance; do not base it only on troop ID/seed or assume mutable look objects never change. Avoid heavy JSON hashing per unit per frame; memoize only with tested invalidation/revision. Hero swapping loadout, roster portrait (P14-FIXES), named lord/companion, tournament kit, and Debug inspector changes must redraw immediately. Preserve differing faces and heading.
- Use a pool of its own with an entry limit and counted bytes (P16-01 comes later and takes it into the shared budget); lazy first appearance, optionally budgeted prewarm common faces if it improves cold frame p95 without forcing lower resolution or blocking battle start. Track independent head cache hit/miss and direct fallback counts in the benchmark. Keep the original live painter callable as a test oracle/unsupported-context fallback including Node mock canvas, and for inspect/debug anchor overlays if safer.
- Restrict production change to head component use. Do not alter whole-pose discretization (WALK_FRAMES 6, ACT_FRAMES 3/Busy) or expand Busy. No art-file changes or new sprite assets.

**Tests and acceptance.**
- New `tests/art-head-cache.test.js`: all facing/role variants, hero/roster/named lord and companion, multiple distinct hair/eye/skin/beard/face IDs, headwear and masks, blink open/closed at boundary, talk state, equipment/portrait changes, fit/anchor/Debug, paint-style switches, scale/DPR and mounted placement; cache rejects stale keys and every affected state paints. Check mock/Node fallback and exact anchor bounds.
- Existing `tests/art-v02.test.js`, `art-battle-v02.test.js`, `art-battle.test.js`, `art-style.test.js`, `art-gear.test.js`, `art-attachments.test.js`, `sharpness-parity.test.js`, golden battles. Browser `art.spec.js`, `appearance-inspector.spec.js`, `look.spec.js`, `hero-portrait.spec.js`, `mounted.spec.js`, `battle-zoom.spec.js`, `battle.spec.js` and shared art suite as required. Compare cached/direct screenshots cropped and full scene with deterministic t, poses and transforms: front/back/both sides, all key headwear, standing, walking, wind-up/active/recovery, block/broken, bow, hit, stagger, mounted, idle blinking and talking in towns. Include sharp settings, 0.75/1/1.5 zoom, portrait roster face and masks; no clipping/softness. No changes to battle results or fixtures.
- Measure P16-00 mixed/mounted/archers 40 and 200, fixed and generated Small 40, siege 60, and town where the same painter is used at both profiles. Compare warm head cost and whole-frame p95; cold first-use bake cost and memory separately. No regressions in Original and existing full-pose cache path. Record reference/candidate frames and actual gain; fall back for any failed pose instead of accepting an appearance difference.

**Save.** None.

**Brief.** Own `js/art/figures-v02.js`, `js/art/figures.js`, limited `js/art/battle.js`/town callers if needed, and head cache tests. Read P14-03, P14-FIXES, P14-T in Phase 14 plan/validation. Use the existing `G.cached` API; do not redesign portrait system or tune animations.

**Done (9.5.0).**
- **Step 1, less repeated work:** authored paths stay parsed (two generations of 2,000, so strings built for moving limbs no longer push them out), `tone` builds no text key, and a cloth, cloak or steel paint is made once per colour. A listening canvas saw the same 4,038,504 calls and values for 8,320 figures before and after.
- **Step 2, the head cache:** a live figure in a battle or a town (`P.keep`) draws its head from an image that `head` itself painted at twice the screen's pixels. The key is everything `head` reads: face, hair, beard, colours, headwear, view, blink and talk. A pool of its own, `heads`, at most about 24 MB. A staggered, see-through or debugging head is painted straight, and so is everything outside live battles and towns.
- **Step 3, rigid body parts:** not done, though live figures still lead on the Small field. The helmet is already in the head. The torso breathes and the weapon turns, so an image of either would be rounded or soft. Only the shield qualifies, and it is a few shapes.
- **Counters** `heads.kept`, `heads.direct`; **switch** "Painted heads kept as images".

---

### P16-03 · Sight once a pass, and the party simulation (M) — Needs P16-00b

**Outcome.** Stop rebuilding visibility sources/rules and terrain modifier inputs for every party while keeping the exact current sight and last-seen behaviour. Improve idle/travel and late campaign with many detachments and holdings. Same fog paint, markers, scout warnings and encounters.

**Added from the phone reports (2026-12-24).** Build in this order, one commit each:
1. **Rules and sources once a pass** (`rules`, `sources`, `isNight`, the source's ground), as the Build below says. This is where nearly all the time is.
2. **The drawing uses it too.** `shown` for the parties, the edge markers and the fog in one `drawWorld` share one context. It replaces most of what the report calls `map.parties`. Mark sight apart in the drawing (`map.shown`), so the phone report shows what is left.
3. **Look up a party's ground only when it can matter.** Check the distance first against the source's largest possible radius; read `terrainAt` only for a party inside it. The answer is the same because the forest factor is then applied exactly as today (when a tuned factor is above 1, take it into the largest radius).
4. **Party simulation** (`map.partiesSim`, 1.5–2.3 ms a step on A): profile `runSteps`, `chooseTarget` and `spatial.near`, and remove repeated table reads and allocations only. The order parties act in, the steps, the RNG calls and every choice stay the same. A seeded trace of 30 days at 10, 80 and 200 parties (positions, targets, `seenAt`, contacts and RNG count each step) must match the reference exactly; record it before changing anything.

**Build.**
- A render-pass or stable simulation-pass scoped, read-only visibility context built from the full current campaign, day, rules/tuning and source objects. Build sources once per stable pass (company, each qualifying holding, own detachment), evaluate rules once, company range once; precompute source terrain/high ground and night modifier, and target terrain when read for a given party. Keep the company cap after all modifiers (not after a partial product), multiplication order and exact inclusive distance rules with map aspect. Preserve the NPC-specific night/forest defaults separately; don't conflate player range vs NPC detection or player hiding/visibility. No coordinate rounding or fixed fog approximation.
- Start at `sight.js` sources → playerSees → reach/factor → capped, and `look(c, day)` (writes seenAt), `shown(c,p,day)`. Add optional context to internal or public routines without breaking existing calls; standalone calls compute fresh data as today. For drawWorld, prepare one context after simulation, obtain visibility results for parties using it and reuse where drawEdgeMarkers needs the same answer; drawFog can reuse sources and rules with its existing visual-specific radius against the source itself. Preserve special questTag/escortTo/detachment, hidden/rules=false, contract markers never expire, memory day cutoff, armies and current/last seen location; never reorder or skip shown solely because the live position is outside view (its remembered position may be visible).
- Simulation: `sight.look` can reuse a pass context only when its input sources stay fixed during that pass; do not use draw's context for game decisions. Review `parties.js`, `world.js`, `scout.js` and input readers; share only where state is known stable and day is the same. Invalidate/rebuild on movement/day changes, ownership, detachment/roster/equipment changes, tuning overrides, content/world replacement, load/new game, and any source changes. Prefer per-pass lexical lifetime over cross-frame global caching. If a call mutates source positions during iteration, keep live calculation there or prove invalidation; a cache must not expose enemies or defer detection. No cache fields in campaign/saves. Preserve map camera, labels, fog compositing and geometry exactly.
- Avoid full list scans inside a per-party loop even for companyRange and terrain classification. No generalized terrain grid or fog texture cache (outside scope). Count context constructions, rules/source enumeration, terrain lookups and party/source checks in opt-in metrics; report before/after at 10/80/200 parties, holdings and detachments. Complexity target: source enumeration O(P+H) once per pass instead of repeated O(P·(P+H)), exact party/source checks still required.

**Tests and acceptance.**
- Extend `tests/sight.test.js` or new `tests/sight-context.test.js`: oracle comparisons for rules/tuning overrides, day/night boundaries, hills/mountains, forest entry on a road, asymmetric map aspect, horse/scout/skill/companion, capped sight, held fort/town, patrol crossing boundary, hidden hero, NPC visibility distinct, quest/escort/self detachment (always visible), contract memory, non-contract expiry, exactly at radius, zero/empty sources, map/content replacement; same ordered shown records and seenAt snapshots. Multiple seeds/days and changed campaign state within the same frame/pass (fresh standalone call must see it). Assert context construction and terrain-call counts scale correctly, not just time.
- Run `tests/sight.test.js`, `world.test.js`, `world-sim.test.js`, `parties.test.js`, `scout.test.js`, `armies.test.js`, `detachments.test.js`, `mapview.test.js`, `map-speed.test.js`, run `node --test tests/golden-battles.test.js` for no cross-effect. Browser `sight.spec.js`, `scout.spec.js`, `world-map.spec.js`, `map-camera.spec.js`, `lords.spec.js`, `detachments.spec.js`, `realm.spec.js`; compare fog and markers while stationary, moving, pan/zoom, night, sight disabled. Full browser suite if render.js changes shared surface.
- Benchmark map fit/2.4/4.2/7 idle and moving, seeded 10/80/200 party variants, holdings/army/detachments, both profiles, `bench-map` with and without armies; verify actual world hours/steps and saved sightings/contacts match. CPU/total frame p95 should improve without changing render style; if GPU is primary bottleneck report the isolated CPU win honestly.

**Save.** None.

**Brief.** Own `js/sight.js`, the map drawing call sites in `js/render.js`, limited sight-related callers in `js/parties.js`/`world.js`/`scout.js` only if sharing a stable pass; tests above. P16-01 owns render.js lifecycle/cache edits; if it edits the same file, serialize. Do not alter world movement or story.

**Done (9.3.0).**
- **`CL.sight.view(c, day)`** is one pass's sight: the numbers, the sources and the ground under each are read once, and `sees(p)` answers as before, to the bit. It is made for one simulation step (the look and the scout's warning) or one drawn frame (fog, parties, edge arrows) or one tap, and never kept. Standalone calls make a fresh one.
- **Ground only when it matters:** a party's ground is read only where the forest decides. A party looking for you is first ruled out by distance.
- **Simulation:** grid cells have number keys, the kingdom check builds no lists, and the distance is checked before the list searches. Order, steps, dice and choices are unchanged.
- **Proof:** `scripts/p16-map-trace.js` recorded 30 days at 10, 80 and 200 parties before the change (chases, contacts, a held fort, two patrols, the four armies). All 30 days are identical after it. `npm test` replays the first four.
- **New marks:** `map.shown` (sight while drawing), `sight.views`, `sight.ground`.
- **No A/B switch:** the answers are equal, so there is nothing to compare by eye.

---

### P16-04 · Separation, then exact spatial queries for combat AI (L) — Needs P16-00b

**Outcome.** Faster large fights, especially dense melee, archers and cavalry, without altering who's chosen, who reacts or who is hit. Existing simulation timing and exact seeded outcomes remain unchanged.

**Added from the phone reports (2026-12-24): separation first.** `units.separate` leads the profile at 200 and is the easiest to prove. Before the queries below:
- Give its grid number keys (or reused arrays) instead of text, and work out `bounds()` and masses once a step. Keep the same cells, the same visiting order and the same arithmetic, because units move during the pass and a different order gives a different fight.
- `scripts/p16-trace.js` must match on all four battles. This replaces the line below that leaves separation unchanged.

**Build order inside this task (commit and test each):**
1. **Allocation/search pass:** `opponentsOf` frequently builds hero/allies/wagon arrays; remove unnecessary spreads, filter/map/min transient arrays from hot searches, and repeated distance computations in `enemyTarget`. Preserve exact selection, target eligibility, hero-alone test at current positions, nearest overall (wagon included as today) and nearest non-wagon for wagon's pull (Infinity when none). Candidate score remains distance minus preference; preserve strictly-less tie checks, screening, wounds, archers, isolated hero and wagon exceptions. Cache distances in one search only; no approximation or altering RNG order. Measure this pass before adding an index.
2. **Exact local queries:** first target the bounded searches `resolveSwing` (range + arc + nearest-first stable order), `groups.shouldGuard` (range uses opponent reach × SHIELD_LOOKOUT; maximum reach conservative, exact phase/arc tests), `braceAgainst` (BRACE.reach with first qualifying original order), `coverFor` (formation-dependent reach must have proven conservative bound; first blocker order). Reuse existing `units.proximity`/spatial helpers as precedents, not a blindly shared snapshot. Query candidates with conservative cell bounds; narrow phase is identical distance, arc, alive, routing, formation, swing, shield and wagon checks. No coarser radius or replacing exact floats with approximate distances.
3. **Nearest/weighted targeting** (only after the previous part passes): exact nearest-neighbour with expanding cell rings and a proven lower bound for all unseen cells, or indexed local candidate search bounded by the exact nearest + current preferenceRange (wagon special-case considered irrespective of radius). Always return same first-of-equals list order; preserve trait filtering, focus points, objective.pick, riderTarget and special siege/contest cases. If exact pruning cannot be proved for weighted or special targets, retain full linear scan for that call. No need to index every search for task completion if profiling shows no benefit.
- Choose numeric or collision-safe cell keys over repeated string allocation if beneficial; use a separate battle index with stable insertion/list ordinal, not world map's aspect grid. Cell boundaries include exact query edge when narrow phase needs it; handle negative/edge coordinates, equal distances, large radius and no candidates. Reuse scratch storage only when non-reentrant and preserve caller iteration; no shared scratch corruption when hit triggers another scan.
- **Sequential update contract:** `combat.update` updates hero, marks line, then ally/enemy AI in order, separates units, updates projectiles, then morale, reinforcement, etc. During AI a fighter can move, be pushed/knocked by a strike, change guard/routing/target/die, dismount, be touched by a special mechanic; the next query sees live state. The grid must be kept synchronized at every position mutation (including direct writes outside units.move), insertion/reinforcement, death/removal and any state used as an indexed filter, or scope/rebuild only at places with proven immutable positions, or fall back to reference. Do not change simulation order, move all AIs simultaneously, update guards/targets less often, or rely on an index built once at start of frame. Keep the arrow grid unchanged unless required and equivalence is separately proved (separation: see the step added above). Death can be filtered live; prefer spatial-only membership with current narrow-phase state reads. Avoid stale cached heroAlone, foe lists or distances across calls.
- Tests: implement simple full-list oracle in test harness, reference/optimized paths behind a session-only comparison control if helpful (production opt-in only after exact test). No new gameplay tuning knobs; no changes to data/save.
- Keep reference behavior under empty list, no hero, routing enemies, multiple waves/reserves, changing lists, wagon/escort, reinforcements, shared battles, sieges, horse charge and braced squares, drill/tournament targets, formation frontage and shield pressure. Compare RNG calls including guard reactions/accuracy; a different tie or visitation order can change later combat even if current win rate is similar.

**Tests and acceptance.**
- New `tests/combat-spatial.test.js`: seeded randomized differential checks vs full scan, positions exactly on cell and radius boundaries and same-distance ties in different cells, allies/enemies/wagon/hero ordering, stale-grid motion/knock/push across cell before later fighter query, casualty mid-loop, reinforcement/wave, movement/leash/climbing/dismount, mixed reach, guard/wagon nearest logic, horseback/bracing, multiple melee contacts and same-tick order. Assert exact candidate answers/order, target/hit IDs, RNG calls and unchanged state incl. no extra roll.
- Extend P16-00 exact trace: each frame state (target IDs, positions, alive/HP, guard and threatSince, attack phase, contact/hit order, orders/formation, pressure, morale/routing, arrow positions/targets, reserves/events) and outcome for same fixed steps/input seed. Run `tests/golden-battles.test.js` unchanged, `tests/isolation.test.js`, `combat.test.js`, `melee.test.js`, `groups.test.js`, `cavalry.test.js`, `mounted.test.js`, `archery.test.js`, `formations.test.js`, `ai-styles.test.js`, `spacing.test.js`, `morale.test.js`, `assault.test.js`, `reinforce.test.js`, `battle-share.test.js`, `battle-cap.test.js`, `battle-size.test.js`, `tactics.test.js`, `report.test.js`. Include fixed/generated Small and large field, 40/100/150/200, mixed/archers/cavalry/siege/escort, varied dt sequences and exact same inputs. `node scripts/parity.js 40` and land/small representative sweeps, `tests/slow/battle-parity.test.js`, `tests/slow/battle-extras.test.js` when within time budget; parity percentages are secondary, not a substitute for exact frame results. Never re-record golden fixtures.
- Browser `battle.spec.js`, `battle-size.spec.js`, `battle-share.spec.js`, `battle-zoom.spec.js`, `mounted.spec.js`, `archery.spec.js`, `assault.spec.js`, `divisions.spec.js`, `tourney.spec.js`. Run node bench-battle at 40/100/150/200 plus --archers, browser mixed/mounted/archers/siege both profiles, dense small/large. Measure simulation and candidate search count separately; record index build/update cost, allocations, p95; exact same live unit counts/step count. Target ~15% isolated query work/time win and measurable large-battle sim reduction, no regression at small counts; adaptive full scan for small lists if proven identical and faster.
- If any exact equality fails, retain original path for that case; don't tune gameplay or relax golden tests. If an intended fix is found, make it a separate later owner decision.

**Save.** None.

**Brief.** Own `js/combat.js`, `js/groups.js`, `js/units.js` (new distinct battle-spatial helper if needed, index.html/types and Node loader only if adding a script; coordinate if overlapping), new combat-query tests and exact trace helpers. Read `js/formations.js`, `js/styles.js`, `js/objective.js`, `js/morale.js`, `js/assault.js` to identify mutable callers; avoid changing them unless needed for correctness and listed in change note. This task must not be mixed with a combat balance change.

**Done (9.6.0).**
- **Separation.** Its grid is kept from step to step and uses number keys. Same squares, same order of visits, same arithmetic. Units spread very wide use the old way.
- **Walls.** An obstacle too far off on one axis is passed over before any distance is worked out, and a unit that touched nothing is not checked again. This was most of the siege's cost, for every step a fighter takes, so it is done here with separation.
- **Searches (step 1).** The company's side is one shared list, not a copy for every enemy that looks. An enemy works out each distance once a search. A fighter's distance to its target is worked out once before it moves. Places on Follow are counted once for the company, dropped the moment a soldier falls, and asked for only by those who go to them.
- **Bounded searches (step 2).** `resolveSwing`, `shouldGuard` and `braceAgainst` have a cheap test on the squared distance before the exact one, with a margin, so no answer changes. No live index: after step 1 these searches are a few percent of the step, and an index would have to follow every move, push and death.
- **Nearest-target index (step 3): not done**, for the same reason. Full scans stay.
- **Proof.** Ten recorded battles (P16-00's four and six new ones), and the plain versions beside the new ones in `tests/combat-spatial.test.js`.

---

### P16-05 · Static battlefield ground and paths (M–L) — Held

**Held (2026-12-24).** Ground takes 0.2–1.4 ms a frame on both phones. Start this only if the phone report after P16-04 shows ground among the top stages; otherwise P16-T records it as not needed.

**Outcome.** Render the entire weathered/generated field and the fixed/Original fields at current quality, with less repeated static drawing where measured. Preserve every flower, brush mark, bank, water animation, prop, obstacle and depth rule. No field geometry or rules change.

**Build.**
- Read P15-04 and P15-T: the default field.bakeGround=false, the tileOf implementation requests willReadFrequently and copies each tile, and software timings show tiles slower. Reproduce both modes on P16-00 harness before changing defaults.
- First remove unnecessary work without touching pixels: precompute static path geometry (e.g. track offsets presently mapped per draw, patch kinds, road/rise/decor bounds), cache immutable Path2D/command lists or map-local prep values, keep exact paint order, fills/strokes, opacity, seeded geometry and culling margins. Use WeakMap keyed by map identity or appropriate revision; invalidate when actual art geometry changes. Support Node mock canvas/direct path; don't use gameplay geometry as a lossy substitute for decor. Measure geometry-only alternative.
- Evaluate alternative raster paths one at a time: (a) current tiles with willReadFrequently omitted (no pixel reads in the production tile path); (b) same effective resolution with measured tile sizes/gutters and native compositor-friendly copies, reusing P16-01 byte caps; (c) a viewport-sized static buffer for stationary/Small fields, invalidated on camera/backing/map/style/light/static-state changes; (d) retained paths only if raster copy remains slower. Never select lower resolution than current direct painter; existing bakeScale clamps/quantizes, so don't ship that mode as a quality win if it undersamples Sharp/zoom. Use actual camera transform and fractional placement, correct gutters and source/dest cropping, no tile seams/doubled translucent overlap; scale/rotation and antialias must match reference. No per-frame readbacks in real play.
- Strip static vs dynamic only with proof of original ordering. Live river current uses t and lineDashOffset, incl. reduced-effect setting as existing; keep the exact order, motion, and lighting as before. In the Original painter some water and other marks may be interleaved with later roads/decor: retain ordered layers or direct draw wherever splitting would change occlusion. Separate depth-sorted obstacles from ground; no flattening trees/props over/under units, corpses, arrows, flag indicators, siegeworks, gate state, wagons. Preserve all obstacles/field generation/collision (maps, slow, high, bounds, spawn untouched). If static vs live cannot be separated equivalently for a scene, preserve painter.
- Existing `field.bakeGround` Debug switch remains useful for exact A/B, may have documented comparison modes solely in Debug. Do not enable a globally slower or blurry path: if real GPU evidence is pending, keep best proven equivalent direct/path default and record the tile alternative as pending for the owner. Cache budget via P16-01, map/scale invalidation and no global map retention.
- Cold tile creation/viewport resize must not cause visible missing terrain: draw fallback directly until cache is ready, if incremental prewarm is chosen. No new image files, reduced decor density, shadow/river quality decrease, or extra procedural variation.

**Tests and acceptance.**
- New `tests/art-field-cache.test.js`: static/dynamic path ordering, render calls and original seed/geometry immutable, same tile/viewport cache hit and invalidation on map/camera/scale/style; seams/gutters and near edges, dynamic water at different t, no inherited canvas state, fallback with no document or unsupported transform. Existing `tests/art-field.test.js`, `art-battle.test.js`, `battlemaps.test.js`, `terrain.test.js`, `camera.test.js`, `site.test.js`, `sharpness-parity.test.js`, golden battles.
- Browser `art.spec.js`, `battle-zoom.spec.js`, `battle.spec.js`, `assault.spec.js`, `sieges.spec.js`, `prep.spec.js` at desktop/phone. Paired frozen-time pictures: open, forest edge, dense forest, river (crossings/bridge/current), marsh, hill, village/fort, coast, Small, fixed fields, siege (gate and ladder, living soldiers passing behind/in front), both Art settings; Sharp/Balanced/Fast unchanged, multiple backing scales and zooms, fractional pans and tile seams. Water differences at two timestamps must match corresponding reference; verify no extra or missing geometry. Test cold/warm + resize/art change, return to old map.
- Bench P16-00 hero-only fixed/generated field and live 40/150/200 fights; field JS/forced-paint diagnostic and actual frame p95 separately; static camera and pan/zoom; compare baseline direct, existing --bake and candidates with identical quality. On both headless profiles, no regression beyond §3; on real device ask owner to compare Debug modes in PENDING-CHECKS before switching a disputed backend. Record rejected alternatives and reason. No false claim that a faster draw call is a faster frame.
- Preserve Minimap/Prepare representation and any existing cache behavior, no new field layouts.

**Save.** None.

**Brief.** Own `js/art/field.js` ground/prep/tile renderer, `js/art/battle.js` ground paths and any limited graphics-only callers, new field cache tests. Use the measured P16-01 budget. Read Phase 15 plan (P15-04) and validation; coordinate P16-02 if battle.js overlap. Do not touch arena, units, combat or data rules.

**Done.** Not started.

---

### P16-06 · The world map: first open and tiles (L) — Needs P16-03

**Outcome.** The Weathered (MAP-LAB) world map opens faster and pans, zooms and travels more smoothly on a phone, with the same picture. Original places keep their own path. MAP-LAB recorded 19 fps on phone 4× at every zoom (24 before), about 1.3 s the first time the map opens, and about twice the memory; the owner accepted that for later (D-ML). This task is that later.

**Build** (rewritten from the phone reports, 2026-12-24; one commit each, each measured, only what is faster and identical kept):
1. **Cheaper first open, same landscape.** Give each forest, area and field a bounding box and test it before `inside`; do the same for roads and rivers in `distLine`; stop building small arrays for every pixel in `baseColor`. The random calls stay in the same order. A hash of the base's pixels and of every tree, farm, lane, grove and relief record must equal today's.
2. **Cheaper tiles, same pixels.** `detailedGround` works out its noise for every pixel: reuse the lattice values along a row and drop the per-pixel closures. Sort the trees, fields and marks into map squares once, so `paint` looks at the tile's own instead of filtering whole lists; keep their order. Every tile's pixels must equal today's.
3. **Build it before it is needed.** Run the landscape's build and the overview in small slices while the title, new-game, load or town screen is up (at most about 4 ms a frame), and finish it at once if the map opens first. The result must be the same as in one go.
4. **Paint tiles ahead of the camera.** In spare frame time, paint the next ring in the direction of travel or panning, visible ones first. A tile that is not ready is painted at once, as today: never a blurrier stand-in.
5. **Away from the main thread, if 1 to 4 are not enough.** One tile is one piece of work, so spare time alone cannot hide 30 ms on a phone. Two ways, in this order: split a tile's painting into rows and layers over several frames; or build the landscape and paint tiles in a worker with `OffscreenCanvas`, falling back to today's path where the browser lacks it. This changes D-P16e's "no worker rewrite" for this one file only. The worker must give pixels equal to the main thread's in the same browser, or it does not ship.
6. **The tile cache.** Size it to what is seen: at least the visible tiles and one ring at every zoom. Today 7× keeps 9. Try smaller tiles at high zoom before raising the 26e6-pixel cap, because B has 4 GB; record the bytes. This task owns the tile cap (P16-01 then takes it into its totals).
7. **What is drawn over the land every frame.** `map.places` is 2 ms on A and 5 on B at fit: keep the static bodies of settlements and sites per zoom step and scale. Flags, smoke, siege and quest marks and the holder's colours stay live and in the same order. Labels and fog are 0.1–0.6 ms: leave them alone.
- **Original places:** measure its terrain layer in the same scenes; touch it only if a step above applies unchanged.
- An A/B switch in Debug → Performance turns each new map path off for the phone comparison.

**Tests and acceptance.**
- New `tests/map-draw.test.js`: the split generation gives the same trees, farms, lanes and stats as one-go generation for several seeds and maps; tile keys, scales and eviction; the body cache keys on zoom step, scale, holder, siege and quest state; label placement reuse is dropped on any camera or label change.
- Frozen-time captures (same camera, scale and time) of the map at fit, 2.4×, 4.2× and 7×, at day and night, with fog, labels, parties, sieges and quest marks: the new path against the old path, pixel diff with every difference shown and explained; cold, warm and after a resize or art change.
- Browser `world-map.spec.js`, `map-camera.spec.js`, `sight.spec.js`, `layout.spec.js`, `text-size.spec.js`, `art.spec.js`, and the full browser suite (shared drawing).
- P16-00 map scenes on both headless profiles and the owner's phone: first open time, fps and frame p95/p99 when panning and zooming, long frames, tile bake spikes, memory. Aim: first open well under the 1.3 s recorded, fewer long frames when panning, back to at least the 24 fps the old map had on phone 4×. These are aims, not claims.

**Save.** None.

**Brief.** Own `js/art/map-landscape.js`, the map parts of `js/art/worldmap.js` and `js/render.js` (drawWorld, labels, fog drawing), map-draw tests. Serialize with P16-03 (sight) and P16-01 (render.js lifecycle) where they share `render.js`. Do not change the travel graph, terrain rules, parties or the generated landscape itself.

**Done (9.4.0).**
- **Step 1, the build:** boxes round every forest, area, road and river; noise worked out a row at a time. The base picture and every record equal those recorded before the change (`scripts/p16-map-land.js`).
- **Step 2, the tiles:** the ground texture reuses each row's noise, and a tile looks only at the marks in its own squares, in the same order.
- **Step 3, before it is needed:** the build and the tiles run in slices. While the title, new game, a settlement or a town is up, at most about 4 ms a frame goes to the land, then to the tiles the map will open on. If the map opens first, the rest is finished at once.
- **Step 4, ahead of the camera:** the ring round the view, in the direction it moves first, in 2 to 6 ms of what a frame has left. A tile that is not ready is painted at once, as before.
- **Step 5, a worker:** not done. The phone report decides whether it is worth it.
- **Step 6, the tiles kept:** the cap stays at 26e6 pixels. When a tile would be 5 or more pixels to a land pixel (7×, and lower zooms on sharp screens), it is a quarter of the size, so 7× keeps 50 tiles, not 14. Ahead of the camera only as many are painted as fit beside those in view.
- **Step 7, bodies:** already kept by `G.cached` before this task (`mset:`, `msite:`). What is left in `map.places` is flags, smoke and stamps. Left alone.
- **Switches** in Debug → Performance: "Map land painted before it is needed" and "Smaller map tiles when zoomed far in".

---

### P16-07 · Smooth map zoom, and painting ahead at the screen's own rate (M) — Needs P16-01 and P16-06

**Why.** The owner (2026-12-25): zooming the map in and out is choppy. No Performance scene zooms, so no report shows it yet. From the code (9.7.0) and the phone reports:
- **Land tiles.** `plan()` in `js/art/map-landscape.js` picks a level of detail and a whole-number tile scale from the zoom. Whenever a pinch crosses into another one, every tile in view is a new tile, and `drawTerrain` paints all that are missing inside that one frame. The first frame at a new zoom took 40 to 290 ms on the phones (`map-2.4`, `map-4.2`, `map-7`).
- **Towns, peaks, trees and parties.** `js/art/worldmap.js` keeps their pictures by the exact scale they are drawn at. A pinch gives a new scale almost every frame, so they are likely painted again and again. The reports show 37 to 50 new pictures at one change of zoom. Measure this first.
- **Painting ahead.** `idle()` allows up to 12 ms of work a frame, 2 to 6 ms of it for tiles ahead. That suits 60 Hz (16.7 ms). Phone B runs at 90 Hz (11.1 ms) and showed 4 to 28% late frames while the map moved. The likely cause, not yet proved.
- It also prepares tiles only at the present zoom, never at the next one.

**Outcome.** Pinch, wheel and the + and − buttons zoom without a visible stall on both phones. The resting picture at any zoom is the same as today, pixel for pixel.

**Build, in this order, measuring after each.**
1. **Measure.** Add Performance scenes that zoom steadily in and out (fit → 2.4× → 7× → fit), once cold and once warm, over land with towns, plus counts of tiles and pictures painted a frame. The headless runner gets them too. Record 9.7.0 first.
2. **Painting ahead at the screen's rate.** Work out the display's frame time from real frames (60, 90, 120 Hz) and give tiles ahead only what is left of it. A slow scene must not be mistaken for a slow screen.
3. **During a zoom, never paint all tiles in one frame (D-P16j).** Draw the tiles already kept, of the nearest level, stretched to the new zoom, and paint the right ones within the frame's allowance, the middle of the view first. When all are ready the picture is today's exactly.
4. **Small pictures.** While the zoom is changing, draw the kept picture of a town, peak, tree or party at the size needed; paint it at its exact scale once the zoom rests, a few a frame. D-P16j covers this too.
5. **The next zoom ahead.** At rest, once the ring round the view is ready, prepare the next step in and out within the tile cap. The cap does not grow; the tiles on screen are never dropped for it.
- A session-only switch in Debug → Performance compares old and new.

**Tests and acceptance.**
- Node: the frame allowance at 60, 90 and 120 Hz and with slow frames; which kept tile stands in for a missing one; no hole in the land at any zoom; the painting queue ends, and drops tiles no longer wanted; the caps hold.
- The settled picture equals 9.7.0's at every zoom step, both arts, desktop and phone (`scripts/p16-capture.js`). Frames in the middle of a zoom are looked at by eye: no gaps, no seams, no jumping towns, labels in place.
- Zoom scenes, headless old against new: no frame paints more than its allowance after the first map open. Phone aims: no frame over 50 ms on either phone while zooming; map panning on B with at most 5% of frames late.
- `map-draw`, `art-map`, `art-cache` and `perf-suite` Node tests; `map-camera`, `map-draw`, `world-map`, `perf-suite` and `art` browser specs; tier rules in §3.

**Save.** None.

**Brief.** Own `js/art/map-landscape.js`, the picture scales in `js/art/worldmap.js`, the map part of `js/render.js`, the one `idle` line in `js/main.js`, the new scenes in `js/perf.js`, and tests. Read P16-06's and P16-01's Done paragraphs first. Do not change the camera, the gestures, the zoom steps, or which places and parties show.

**Done (9.8.0).**
- Two Performance scenes zoom fit → 2.4× → 7× → fit over Stonebridge, `map-zoom-cold` and `map-zoom`; reports count `softFrames`.
- While the zoom changes, no land tile is painted inside the frame. The nearest kept tiles stand in, over the overview, and the true ones are painted in the spare time, middle first. Only tiles a zoom left missing may have a stand-in: what a pan brings in is painted in full, as before.
- The overview (134 ms of work, about 4.5 MB) is now painted early: after the opening view in a town, first of all on the map. Without it the first zoom out showed flat land.
- Towns, camps and parties: `kept` in `js/art/worldmap.js`. The guess in "Why" was partly wrong: pictures are kept at four scale steps, and only beyond the last one does each zoom need its own. Peaks and trees (Original map) are inside a kept layer, so nothing was needed there.
- `framePace` finds the screen's frame time from real frames; tiles ahead get what is left of it. At rest the next zoom steps in and out are prepared within the same tile cap.
- Switch: "Map zoom from the pictures kept, sharpened after (P16-07)".
- Results are in the change note. The phone aims are not checked: that needs the phones.
- Left open: panning far in on a slow device still paints new tiles in the frame. Letting them be soft too would cure it, but D-P16j allows softness only while zooming.

---

### P16-08 · One clean main menu (M) — Needs none

**Why.** The owner (2026-12-25): the game opens straight into itself with a menu on top, and two menus show one after the other. The first, with a "Prepare Party" button, is old text written into `index.html` ("The Captain's Trial · A party-battle prototype."). It shows until the game's 135 scripts have loaded and `changeMode('title')` replaces it.

**Outcome.** The game opens on one simple main menu on a page of its own. No game HUD, map or town shows behind it, and nothing flashes before it.

**Build.**
1. **Remove the first menu.** Take the old text and button label out of `index.html`. From the first paint until the scripts are ready the page shows only the name and a quiet "Loading", drawn with plain HTML and CSS, in the same place the menu then appears.
2. **The main menu**, in this order:
   - **Continue**, only with a saved game; under it the hero's name, the day and the place. It is the main button then.
   - **New game**. Over a saved game it still asks first, as now.
   - **Load game**: today's Save & export screen, where a save file is opened. The game keeps one campaign; more save slots are not part of this task.
   - **Settings** and **How to play**.
   - The version, small, in a corner.
3. **Its look.** A full-screen background drawn in code in the storybook look (D-P11m, D-P10k; no image file), still or barely moving, and cheap enough to leave time for loading behind it. Large, clear buttons; keyboard, touch and screen reader as in other menus.
4. **Back to it.** A "Main menu" button in Settings during a campaign, which saves first by the game's normal rules. Not during a battle.
5. Problems the title reports today (a damaged save, a pack left out) still show there.

**Tests and acceptance.**
- Browser, desktop and phone: with scripts held back, the first paint has no "Prepare Party" and no buttons that do nothing; one menu only; each button with and without a save; New game's question; back from Settings, Load and the creator; the HUD and dock never show behind it; keyboard order; nothing cut off at large text or 812×375.
- Many specs start through `#primaryBtn` on the title. Keep that id on the main button, or change the shared helper once, not each spec.
- The full browser suite (shared UI). Screenshots of the menu with and without a save, for the owner to look at.

**Save.** None. The save is only read, to name the hero, day and place.

**Brief.** Own the title parts of `index.html`, its styles, `screenFor`/`changeMode` for the title in `js/ui.js`, the title's buttons in `js/input.js`, `js/menu-nav.js`, a new code-drawn background, and tests. Read `docs/ART-STYLE.md` and the UX-DOCK entry. No change to the creator, the town or the dock.

**Done (9.9.0).** Until the scripts are ready `index.html` shows only the name and "Loading…" (`data-loading` on `#stage`), where the menu then opens. The menu is one list in `#titleExtras`; `changeMode` puts `#primaryBtn`, the save's line (`#titleSave`) and `#secondaryBtn` at its head, so the ids and what they do are as before. `CL.ui.front()` is true on the menu, and on the creator and Load game opened from it: there the HUD's panel is hidden and `render.draw` paints only `js/art/menu.js`, a picture drawn once and kept (3.8 MB), with banners, smoke and gulls that stop with Reduced effects. "Main menu" in Settings is `CL.ui.toMainMenu()`: it saves first and stays if the save can't be stored. **Decision:** it is hidden in battles, and also on the encounter, ransom, conquest, grant and ending screens, so that leaving is no way out of a choice. Load game keeps today's Save & export screen under the title "Load game". A menu frame on the 4× slowed phone profile: 13.9 → 0.2 ms.

---

### P16-09 · A loading screen: the map and the faces made ready (M–L) — Needs P16-07 and P16-08

**Why.** The first map open still takes 0.9 s on phone A and 1.4 s on B. The owner (2026-12-25) also sees faces come up as the basic ones and change to the painted ones a second or two later. `faceImg` in `js/ui.js` shows the basic face at once and swaps it when its parts have loaded.

**Outcome.** After Continue, New game or Load, a short loading screen makes the map and most faces ready. The map then opens at once, and the usual menus show painted faces from the first moment.

**Build.**
1. **Work while the menu is up.** The land already starts building behind the title (P16-06). Keep that, and add the faces a saved game will need, without making the menu slow.
2. **The loading screen** follows Continue, New game (after the creator) and Load. It has a progress bar of real work and a short plain line for each part. It closes as soon as the work is done; there is no least time.
3. **The map.** Finish the land and the overview, then the tiles, towns and parties of the view the map will open on, at the zoom kept in Settings.
4. **The faces**, in this order: the hero and companions, the company's soldiers, the people of the present town, then the lords and other known people. Prepare each at the sizes its menus use.
5. **Mind the memory.** The painted parts are 44 MB of files, and at most 24 parts (10 MB) are kept at a time. So load the parts person by person, keep only finished faces, and measure how many fit the 24 MB for finished faces before any change to that number. Never load all 44 MB at start.
6. **A time limit.** The game opens after a set time even if some faces are not ready (start with 6 s; two tries at the number). The rest go on quietly during play and stop when a battle starts. A slow or missing connection never blocks the game: the basic face stays as the fallback.
7. **Later faces.** For someone met later whose face is not ready, show an empty portrait frame for a moment, then the painted face. The basic face shows only if the painted one fails or is slow to come. When a town is entered, its people's faces are prepared first.
8. With Original art chosen, only what that art needs is prepared.

**Tests and acceptance.**
- Node: the order of the work, its time limit, stopping and going on, a failed part, no face prepared twice, the memory caps held with the largest company.
- Browser, desktop and phone: Continue, New game and Load each pass through the screen once; the bar only moves forward; with files held back or failing the game still opens; the first map open paints no land in its frame; Company, Hero, Soldiers, Journal and a town talk show no basic face first after a normal load.
- Measured, old against new, cold and warm: time from tapping Continue to play, time of the first map open, faces ready on opening each menu, memory and bytes downloaded. Phone aims: under 3 s on A and 5 s on B with the files already on the phone; the first map open under 100 ms.
- The finished faces and the map are the same pictures as before. The full browser suite (shared UI). The benchmark and Performance runs still start without waiting on it.

**Save.** None.

**Brief.** Own a new `js/loading.js`, its markup and styles, the calls into it from the title, `js/art/portrait/loader.js` and the finished-face part of `js/art/portrait/rig.js`, `faceImg` in `js/ui.js`, `idle` in `js/art/map-landscape.js`, and tests. Read P14-06, P14-07 and P14-10 on portraits and P16-06 on the map. Do not redesign portraits or change a face.

**Done (9.10.0).** `js/loading.js`. Continue, New game and Load set the game up as before, then `CL.loading.open()` covers it: `#stage[data-preparing]` hides everything of the HUD, keys are ignored, and `js/main.js` calls `loading.frame()` instead of the game's own frame, over the main menu's picture held still. The order: the map (`mapLandscape.prepare`: land, the opening view's tiles, the overview), one hidden drawing of the map and of the screen behind (`render.warm`), then the faces in `CL.ui.facesNeeded`: the hero and companions, the four on the town's screen, the first six soldiers with whoever can be talked to, then the other soldiers and the lords. Call sites and the list share one table of sizes (`FACE` in `js/ui.js`). **Decisions:** the town's faces come before the soldiers, because its screen is the first one seen; the screen waits for the first three groups, goes on with the rest until 3 s, and never passes 6 s (the first try at the number; the second waits for the phones); inside a group, faces with the same parts follow each other, which halved the fetches. A screen with nothing to do is not shown, and a script or Debug test that moves on ends it. What is left goes on in the menus and on the main menu, about a seventh of the time. An empty frame shows while a face loads, the bust after 1.5 s or a failure. The budgets did not change: a face of 64 px takes 0.14 MB at 3×, so about 160 fit the 24 MB; quiet painting stops at 85%. **Measured:** almost all of a face's time is rasterising its paths (about 230 ms a face and skin headless, plus 140 ms of shaping), not fetching (56 ms for nine records). The tests' shared `open()` leaves the screen off unless `loading: true`.

---

### P16-T · Integrated speed and equivalence (M) — Needs P16-00b to P16-04 and P16-06 to P16-09

**Outcome.** All retained optimizations validated together on the same live build. A short owner-readable comparison of gains and remaining costs; no claim of actual-device improvement until owner tests. No extra optimization scope.

**Acceptance.**
- Repeat the P16-00 Quick and Full suites headless (bounded batches) and ask the owner for a phone run of both on the integrated build, then repeat the matrix, with the original 9.2.x reference worktree and final integrated build, plus each retained optimization's diagnostic A/B comparisons. Include cold vs warm, device profiles, Sharpness, both Art settings, all six areas' scenario coverage and repeated map/battle/town transitions. Read per-task notes and compare cumulative memory budget and eviction/rebuild pressure (head and field caches may compete with map/poses).
- All gameplay regression checks; unchanged golden digests, exact extended reference traces (same inputs/seeds/dt), `npm test`, lint, full desktop/phone browser suite, `node scripts/parity.js 40` and selected land/small scenario checks. `node scripts/render-only.js --seeds 10` is a useful additional art-only proof, not a substitute for exact direct vs optimized comparisons; do not run any >20 minute check without owner approval. Record pending long tests and their exact commands.
- Compare seeded/reference screenshots/diffs from P16-00/02/03/05/06. Capture integrated full-size phone and desktop, both art modes, all relevant animation states, siege occlusion, fog and remembered markers, map pan/zoom and DPI changes. No change to art, settings, battle cap or save/gameplay rules.
- In validation record baseline and after per scene, actual delta and confidence, counters, cache budgets, any regressions/noise/rejected candidates, commands, environment, commits, failure/deferred lists, screenshots locations. Mark task outcomes only for evidence actually run. Any unresolved fidelity/gameplay issue blocks enabling its path. No new features in this task.
- Add short real-phone comparison routes to PENDING-CHECKS at the shipped build using Debug → Battle benchmark and Map stress; ask to compare same Sharpness/Art/size, on stationary and moving camera, open/forest/river small and siege, 40 and 200, map holdings/patrols zoom 4.2/7, repeated map/battle/town transitions and rotation/backing changes. Ask what to observe: frame pacing and stalls, heat/memory over repeated battles, no face/pose/terrain/fog changes. Deferred under existing owner policy, not approval of any visual difference.

**Save.** None.

**Brief.** Integration, measurement and documentation only. Bring main in, run required checks, record validation and remaining bottlenecks; only fix regressions directly caused by Phase 16 on the appropriate branch. Integrator assigns version and folds change note. No engine migration or new art gate.

**Done (version at merge; the phones pending).** 9.10.0 against 9.2.5, the last build before any optimization. The game is the same: 96 random battles and 12 weeks on the map frame by frame (`scripts/p16-exact.js`), 40 seeds of each encounter, and whole campaigns in both arts. So are the pictures, apart from the kept heads, the smaller map tiles at 7× and one pixel of the soft zoom, all accepted in their own tasks. Headless, every scene is as fast or faster once settled: battles by about 10 to 35%, map panning two to five times on the slowed profile. The one cost is painting ahead in the first seconds after the map opens, in place of a stall of about 3 seconds. Pictures kept: at most 39 MB on the phone profile, 192 MB on a large screen. P16-05 is not needed. No game code changed; one test that P16-09's timing had made unsteady was corrected. The full tables are in PHASE-16-VALIDATION. What remains is the owner's Full test on both phones.

## 5. Risks and what we will not do

| Risk | Mitigation |
|---|---|
| Cache loses fine strokes or clips hair/helmet | Effective scale, padded bounds, transform-aware key, direct fallback, frozen screenshot diffs. |
| Head cache freezes blink or speech | Same per-frame state predicate and live transforms; exact finite state/overlays, explicit tests. |
| Spatial query changes AI tie/order/RNG | Ordered conservative candidate search, live mutation synchronization, frame-by-frame oracle and untouched golden files. |
| Stale sight shows or hides an enemy wrongly | Pass-scoped context, exact day/terrain/cap, fresh context for mutations, full original special cases. |
| Map first open or tile prewarm changes the picture or the landscape | Same seed and generation checked against one-go generation; same tile keys and scales; direct painting when a tile is not ready; fallbacks only with the owner's yes. |
| A phone run is disturbed (other apps, the screen, taps) | P16-00b: input ignored, interruptions marked, the first scene repeated at the end. |
| A zoom shows holes or soft land that stays soft | Kept tiles always cover the view; the queue ends in today's exact tiles; settled pictures compared; soft only while zooming (D-P16j). |
| The loading screen makes the start slower | Real work only, no least time, a time limit, the rest during play; the time from Continue to play measured old against new. |
| Preparing faces uses too much memory or data | Person by person, finished faces only, today's caps, bytes downloaded recorded. |
| A worker paints the map differently | Pixels compared in the same browser; today's path stays as the fallback and the default if they differ. |
| Phone and headless disagree | The phone report wins (D-P16g); A/B switches let the owner compare on the device. |
| Tiles are slower or create seams | P15-04 comparison retained; profile real frames; preserve direct mode; never lower density to make tiles fast. |
| Cache limit increases stutter or exceeds memory | Account actual pixel dimensions, bounded pools, lifecycle releases, cold/warm hit/miss/eviction and peak stats. |
| Benchmark improves because fewer units are visible | Record same seed, actual live/visible count, camera, input, dt, zoom, effects and resolution; compare isolated cost and integrated frame. |
| Test wall time/parallel workloads skew data | Agent ports; exclusive benchmark slot; short paired batches and owner approval for longer runs. |

P16 deliberately does not implement other optimization ideas from the audit. If the phone report shows the time going somewhere none of the six tasks covers, the integrator records it and asks the owner before adding scope. After acceptance, the owner can choose the next phase; no automatic rewrite or reduction in quality.
