# Crownless — Phase 16 plan, the same game at more frames

_Planned 2026-12-23 at 9.2.0, main de0f153ca3df8847d4520d76a5f7099c8a62af06, from the owner's FPS audit and selection of five high-impact improvements. This is a specification, not an implementation or a benchmark result. The choices of order, quantitative working targets and implementation alternatives below are the agent's proposals; measure before setting defaults._

## 1. Purpose and the code today

Make the current Crownless faster on phones and desktops without making the picture, animation or game worse. Keep the approved painted figures, roster faces, weathered landscape, existing Sharpness settings, both Art settings, field sizes, number of fighters, camera, animations, effects and controls. The benchmark of interest is the same fight, picture and campaign on the same machine.

| Selected area | Start at (9.2.0) | Why it matters |
|---|---|---|
| Painted heads | `js/art/figures.js` figure/head; `js/art/figures-v02.js` head, eyes, mouth, fitBeard, headgear; `js/art/battle.js` unit/baked | Figures standing/walking already have whole-pose bakes. In smaller battles, active poses and the hero paint detailed heads live; mounted fighters are particularly costly. P14-T explicitly identifies baking each head per look and facing as its next step. |
| Map sight | `js/sight.js` rules, factor, sources, reach, playerSees, look, shown; `js/render.js` drawWorld, drawFog, drawEdgeMarkers; `js/world.js` terrainOn | For each party, sources(c) scans holdings/all parties and company modifiers; reach rebuilds rules and reads terrain repeatedly. A party can be evaluated again for edge markers. The same issue exists during the simulation's sightings. |
| Combat spatial queries | `js/combat.js` opponentsOf, nearestAlive, resolveSwing, enemyTarget, ai/cavalryAi; `js/groups.js` shouldGuard, coverFor, braceAgainst; `js/units.js` separate/proximity | Several opponent/friend searches still scan whole lists. The existing separation, arrows and proximity grids are useful precedents but do not have the same ordering or freshness requirements. AI moves in sequence, and strikes, guards, routes and deaths can happen within the step. |
| Static field rendering | `js/art/field.js` prep, paintGround, tileOf, ground; `js/art/battle.js` ground, obstacle, draw | P15-04 added on-demand ground tiles, but left field.bakeGround off after software benchmarks showed worse performance. Current tile contexts request willReadFrequently even though the tile is painted and copied. Static geometry is redrawn in the default path. |
| Memory-aware graphics caches | `js/art/kit.js` cached/dropCaches/cacheStats; `js/art/battle.js` BAKE_MAX; `js/art/field.js` tiles; `js/art/map-landscape.js` tiles/overview; `js/render.js` terrainLayers | Entry limits alone do not account for different canvas scales and sizes. The map landscape has a 26e6-pixel tile cap, portraits already use a 24 MiB final-canvas cap; the common art cache is count-only. High DPR, changes of zoom/art and many faces can increase allocation and eviction cost. |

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

## 2. Decisions and boundaries (D-P16)

- **D-P16a — scope (owner, 2026-12-23):** only the five areas in §1. Baseline/measurement and final acceptance are supporting work, not more game features.
- **D-P16b — no loss (owner):** no lower backing scale/DPR, texture size, art detail, animation cadence, number of units, effects, sight rules, timing, AI behaviour, hitboxes, physics, layouts or camera. No reducing effects or using Busy's existing reduced/quantized drawing in additional cases. Do not remove Original or change any player's settings. Runtime canvases and paths generated by the existing art are allowed; no new shipped raster assets.
- **D-P16c — exact gameplay (implementation contract):** for identical starting state, simulation dt sequence, inputs, and RNG seed, simulation state, target/tie decisions, RNG consumption, events and outcomes agree frame by frame. Render-only work must not touch gameplay state. No change to MAX_DT, retarget clocks, campaign tick schedule, battle caps, spawn placement, save schema or balances. A genuine separate bug is recorded, not silently fixed here.
- **D-P16d — exact art intent:** same vectors, palette, composition, geometry, occlusion, layering and animated states. Pixel comparisons use deterministic draw time, backing and camera. Minor platform-only antialias variation with no perceptible change is documented and independently reviewed; missing details, clipping, seams, frozen blinks/talk/current, visible softness or altered depth are failures. If an exact cache cannot draw a particular pose or transform, use the existing painter for it.
- **D-P16e — evidence before default:** alternatives can remain Debug-only or be rejected if slower or less faithful. No shader/engine migration, worker rewrite, global simulation rewrite or new player options. No fixed FPS guarantee; see §3. No new graphics gate against the owner's deferred manual playtesting (PENDING-CHECKS), but automated fidelity and deterministic checks are mandatory. Record actual phone checks as pending, never claim them done.
- **D-P16f — no saves/content changes:** caches, indexes, counters and comparison switches are runtime/session-only; no migration, fixture updates to legitimize altered gameplay, asset pipeline changes or gameplay-data tuning.
- **Out:** HUD/DOM, menu/portrait responsiveness, map label/fog raster caching, generalized map terrain indexing, autosave, WebGL/WebGPU conversion and any other audit suggestions. A small supporting refactor within one of the five (e.g. separating sight's existing terrain modifiers or caching field paths) is allowed, but not a separate optimization project. Existing portraits' cache is a reference, not a portrait redesign.

## 3. Measurement and acceptance contract (every task)

1. Read AGENTS.md and AGENTS-WORKFLOW.md. Claim a branch/worktree, create the change note, run `npm run agents`. Do not modify shared readiness/validation tables on a task branch; the integrator folds the note into this plan, NEXT-TASKS, NEXT-PLAN, ROADMAP, RELEASE-NOTES, PHASE-16-VALIDATION and PENDING-CHECKS on merge. No push unless the owner explicitly asks for it. No task runs longer than 20 minutes or overnight without the owner's yes.
2. Compare the parent's unchanged implementation and the candidate on the same machine/profile/browser, with no other heavy run. Use the same seed, scenario, actual count of live/visible units, loadouts, battlefield, zoom, resolution, settings and input trace. Record cold and warm runs separately; report at least three paired short samples when feasible (alternate order A/B, B/A; fresh context for cold). Record median and spread, not the best run. Headless may be capped at 60 FPS; use frame time and work counters there. Record frame p50/p95/p99, FPS, frames over 16.7/33 ms, sim and draw mean/p95, visible fighters, cache hits/misses/evictions/estimated bytes and cold bake spikes where applicable. Use actual elapsed measurement time. Distinguish JS heap from estimated canvas pixels/native/GPU memory. Do not use frequent synchronous getImageData in the FPS measurement; a forced-paint/readback microbench is diagnostic and separate.
3. Preserve existing benchmark CLI and default profiles. Any new Debug/reference toggle must be explicit, off in the shipped production path except for the validated optimization, resettable and session-only; do not instrument every call in production or keep an unbounded frame log. P16-00 establishes the benchmark hooks; per-task additional counters should be local and cheap, enabled only for the run, then cleaned up.
4. Compare screenshots under frozen time/animation phase and the same camera/scale. Include direct original painter vs optimized path in the same browser and deterministic pose, not just Painted vs Original. Use pixel diff (difference count/extent and annotated diff when nonzero) plus inspection at full screen and enlarged relevant region. Capture cold, warm and after invalidation. Do not accept a missing detail on an average similarity score. Use the existing screenshots scripts, mock canvas tests, and Playwright's browser canvas; keep screenshots/trace dumps locally (git-ignored) and the reproducible commands + summaries in validation. Avoid changing screenshot baselines to conceal a regression.
5. For gameplay, the existing `tests/golden-battles.test.js` and `tests/helpers/golden.js` are already a frame-by-frame contract. Keep golden fixtures unchanged. Add focused A/B tests against the reference algorithm, including candidate order, ties and RNG counts. Extended golden comparisons should include target IDs, guards, threatSince, swing contacts, formation slot, arrows, HP, positions, routing and results where existing digest omits them. Same seed and exact dt and input, not a real-time rendered run. If a collision or AI answer differs, stop and diagnose before benchmarking.
6. Required: `npm test`, `npm run lint`, task browser specs (both desktop and phone). Shared render/cache/UI infrastructure changes also require the full relevant browser suite under AGENTS.md. Run required checks again at merge. Run slow cases that are touched; if a run exceeds the owner's time budget, record the exact deferred command and question, not a pass. Existing failures tested once alone and recorded per AGENTS.md.
7. **Working performance gates (provisional, not claims):** at least a repeatable reduction of the task's isolated cost (aim 15% for head rendering, map sight, combat queries or field ground; cache task targets bounded memory and no recurring thrash, not a fixed FPS gain). Aim for no >5% regression in median active-frame time or >10% in frame p95 on any matched representative scene outside measurement noise. If spread hides an effect, more controlled short samples or report inconclusive. Require no new visible regression or deterministic divergence regardless of speed. If target missed but a smaller repeatable win is safe, record the result for integrator; if neutral/worse, keep the old default and record why. Never win by dropping visual/gameplay work.
8. **Integrated working targets:** phone4x, 40 small field about 25 FPS, 40 open about 45, 40 forest about 40, 200 open about 35, siege 60 about 35 are aspirational relative to historical numbers; rebase to P16-00's measured baseline. Spend effort on frame p95/p99 and stutter under dense crowds, panning/zooming, cold cache and long sessions. No target overrides fidelity or real hardware evidence.

## 4. Tasks, readiness and merge order

No fixed versions on branches. Follow D-AG1 at merge; P16-00 is a baseline/tools patch; implementation tasks take the next minor in merge order. The documentation-only specification takes the next patch; no performance release is claimed. Final version is assigned by the integrator, not pre-announced.

| ID | Task | Size | Needs | Readiness |
|---|---|---|---|---|
| P16-00 | Same-scene baseline and A/B harness | M | none | Ready |
| P16-01 | Byte-aware graphics caches | M | P16-00 | Ready after P16-00 |
| P16-02 | The painted head, cached independently | M–L | P16-01 | Ready after dependencies |
| P16-03 | Sight context, one pass for the map | M | P16-00 | Ready after P16-00 |
| P16-04 | Exact spatial queries for combat AI | L | P16-00 | Ready after P16-00 |
| P16-05 | Static battlefield ground and paths | M–L | P16-01 | Ready after dependencies |
| P16-T | Integrated speed and equivalence | M | P16-01 through P16-05 | Ready after dependencies |

Suggested merge order: 00 → 01 → 02 → 03 → 04 → 05 → T. P16-01 is early to give new head/ground caches a budget and instrumentation, not because it has the highest predicted gain. P16-03 and P16-04 can work in separate lanes after 00 subject to `npm run agents` and exact file ownership; do not run heavy benchmarks concurrently. P16-02 and P16-05 must not overlap if they both edit battle.js/kit.js. The integrator may move a ready independent task earlier. See each Brief and AGENTS-WORKFLOW §3, no unrestricted parallelism.

---

### P16-00 · Same-scene baseline and A/B harness (M) — Ready

**Outcome.** Repeatable numbers for 9.2.x before the five optimizations. Add only measurement tools/tests; no production optimization. Collect real frame interval and sim/draw times, cold bake cost, per-pool entries and estimated bytes where known; mark unknown measurements rather than fabricate.

**Build.**
- Start from the existing `scripts/bench-browser.js`, `bench-battle.js`, `bench-map.js`, `screens-storybook.js`, `tests/helpers/golden.js`, `js/debug.js` bench/stress and `js/main.js` diagnostic timings. Extend CLI compatibly, do not remove the old commands. Put new comparable scenarios in a small dedicated helper or script if easier.
- Include battle cap 40, 100, 150, 200: mixed, mounted, archers, siege; large and Small generated open, forest, river, marsh, village; named fixed fields as control; hero-only field, moving camera, static camera, zoom levels 0.75/1/1.5 where supported. Include active/live/visible counts and a scene with all 40 alive in view, plus enough combat to exercise active poses. Record actual camera and cap.
- Map: idle, travel, pan/zoom (fit, 2.4, 4.2, 7), with 10/80/200 parties and own holdings/detachments/armies, day/night, current and last-seen parties. Existing `bench:map` is simulation-only; add a browser visibility-specific workload driven by fixed seeded campaign positions and scripted inputs, not arbitrary viewport contents. Include both map art choices.
- Cache measurement: cold vs warm scene, repeat scene, zoom/resize/art changes, visit town/map/battle and return to same scene; log estimated pixels/bytes per cache (canvas width × height × 4 as RGBA estimate), eviction and rebuild frequency. Do not conflate GPU memory with JS heap. Instrumentation must not mutate gameplay state or count a cold setup as warm FPS.
- Fix surface benchmarking isolation: currently `bench-browser.js` appends extra hero-only draw samples while the regular draw wrapper is still recording and awaits live rAF between field samples; take live draw statistics before field-only work, use a frozen scene/time or isolated page, prevent simulated state advances during field-only samples, restore in finally; compute FPS using actual elapsed interval, report warm-up and measurement duration. The field-only measurement includes hero/HUD unless separately measuring ground/obstacles; label it honestly. No permanent gameplay pause/clock change.
- Reference harnesses: snapshot exact gameplay trace/state/RNG for selected deterministic fights before a query change, retain a simple full-scan oracle in tests. Take painted head and field reference captures at controlled timestamps/poses (not only screenshots of random fights). Allow test-only direct vs optimized selection later. Inputs/seed and data version recorded. The performance diagnostics should not run in regular play unless Debug/bench enabled.
- Record baseline in PHASE-16-VALIDATION at merge; raw JSON local/ignored, command and summary committed. If all rows exceed 20 minutes, run small per-surface batches without other heavy processes or ask the owner before the full matrix.

**Existing commands (validate flags against the checked-out script):**
```sh
node scripts/bench-browser.js 8 --sizes 40,200 --profiles desktop,phone4x --sharpness balanced --scenarios mixed,mounted --zoom 1 --json
node scripts/bench-browser.js 8 --profiles desktop,phone4x --surfaces field-land-small-open@40,field-land-open@40,field-land-forest@40,field-land-river@40,field-assault@60 --json
node scripts/bench-browser.js 8 --surfaces map-fit,map-2.4,map-4.2,map-7,town --profiles desktop,phone4x --json
node scripts/bench-battle.js 20 --sizes 40,100,150,200 --json
node scripts/bench-battle.js 20 --sizes 40,100,150,200 --archers --json
node scripts/bench-map.js 24 --parties 10,80,200 --json
node scripts/bench-map.js 24 --parties 10,80,200 --armies --json
node --test tests/golden-battles.test.js tests/bench.test.js tests/isolation.test.js
```
For the full matrix, divide by scenario/profile and include `--sharpness sharp` and `--art original` (where supported; surface runner currently fixes Balanced, extend its CLI for matched sharpness). Keep settings, CPU throttle and target scene identical for comparisons. Use existing agent-specific ports.

**Save.** None.

**Brief.** Start from the scripts, debug diagnostics and test helpers named above. Own benchmark scripts/helpers, `tests/bench.test.js` and dedicated new benchmark tests. If main/debug instrumentation is essential, finish it in 00 before other tasks; do not refactor rendering or gameplay. Run required tests and the small matrix; add a browser harness test for restoring state and excluding field-only samples. No fixture rewrites.

**Done.** Not started.

---

### P16-01 · Byte-aware graphics caches (M) — Needs P16-00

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

**Done.** Not started.

---

### P16-02 · The painted head, cached independently (M–L) — Needs P16-01

**Outcome.** Use the exact same painted head in live figures, especially in the 40-fighter and Small fields where active attacks are drawn live. Same blinking, talk, accessories, face fit and body weapon animation. Original and high-detail portrait routes remain unchanged.

**Build.**
- `figures.js` figure sets scale, facing mirror, hit/stagger transform, body bob/seat, then the storybook body coordinate transform; `head` calls V02 head in that local coordinate space. Cache the *head painter output* (not a whole unit or a new low-res sprite) around its existing anchor. Preserve original z-order with neck, body, limbs and weapon; ensure back/side/left (mirrored) geometry and mounted transforms match. Measure effective device scale using the current transform incl. K/KY, figure scale, device backing and zoom; production cache must not undersample either axis, and must preserve smoothing/compositing. Use safe padding/bounds for tall plumes/crowns, long hair, helmets, hoods/beards and masks. Where an exact transform/alpha/composite or box cannot be handled safely, use direct painter.
- Split static head work and dynamic parts based on actual dependencies rather than guesses. V02 eyes compute blink from !P.reduced and sin(P.t*1.3 + seed)>0.985; mouth reads P.talk or L.talk >0.15; anchor/debug flags and fit toggles affect the painting. Cache exact finite states (open/closed eye, talking/non-talking etc., or compose dynamic overlays in the original order); retain the very same predicate/timing and phase. Check every time-dependent component, including any hair/headgear/plume/marking animation. Never disable a blink or smooth an attack by introducing more quantization; keep the existing whole-pose bake when it already applies.
- Key by all visually significant values consumed by head/design/features: full normalized appearance (identity alone is not enough), skin/hair/beard/eyes, facial proportions/expression, gender/age/seed as relevant, equipment/helmet/headwear/crown/realm dyes, direction, art and any dynamic state + effective bake resolution and fit options. Use one canonical signature derived from actual appearance; do not base it only on troop ID/seed or assume mutable look objects never change. Avoid heavy JSON hashing per unit per frame; memoize only with tested invalidation/revision. Hero swapping loadout, roster portrait (P14-FIXES), named lord/companion, tournament kit, and Debug inspector changes must redraw immediately. Preserve differing faces and heading.
- Reuse P16-01's dedicated budget pool; lazy first appearance, optionally budgeted prewarm common faces if it improves cold frame p95 without forcing lower resolution or blocking battle start. Track independent head cache hit/miss and direct fallback counts in the benchmark. Keep the original live painter callable as a test oracle/unsupported-context fallback including Node mock canvas, and for inspect/debug anchor overlays if safer.
- Restrict production change to head component use. Do not alter whole-pose discretization (WALK_FRAMES 6, ACT_FRAMES 3/Busy) or expand Busy. No art-file changes or new sprite assets.

**Tests and acceptance.**
- New `tests/art-head-cache.test.js`: all facing/role variants, hero/roster/named lord and companion, multiple distinct hair/eye/skin/beard/face IDs, headwear and masks, blink open/closed at boundary, talk state, equipment/portrait changes, fit/anchor/Debug, paint-style switches, scale/DPR and mounted placement; cache rejects stale keys and every affected state paints. Check mock/Node fallback and exact anchor bounds.
- Existing `tests/art-v02.test.js`, `art-battle-v02.test.js`, `art-battle.test.js`, `art-style.test.js`, `art-gear.test.js`, `art-attachments.test.js`, `sharpness-parity.test.js`, golden battles. Browser `art.spec.js`, `appearance-inspector.spec.js`, `look.spec.js`, `hero-portrait.spec.js`, `mounted.spec.js`, `battle-zoom.spec.js`, `battle.spec.js` and shared art suite as required. Compare cached/direct screenshots cropped and full scene with deterministic t, poses and transforms: front/back/both sides, all key headwear, standing, walking, wind-up/active/recovery, block/broken, bow, hit, stagger, mounted, idle blinking and talking in towns. Include sharp settings, 0.75/1/1.5 zoom, portrait roster face and masks; no clipping/softness. No changes to battle results or fixtures.
- Measure P16-00 mixed/mounted/archers 40 and 200, fixed and generated Small 40, siege 60, and town where the same painter is used at both profiles. Compare warm head cost and whole-frame p95; cold first-use bake cost and memory separately. No regressions in Original and existing full-pose cache path. Record reference/candidate frames and actual gain; fall back for any failed pose instead of accepting an appearance difference.

**Save.** None.

**Brief.** Own `js/art/figures-v02.js`, `js/art/figures.js`, limited `js/art/battle.js`/town callers if needed, and head cache tests. Read P14-03, P14-FIXES, P14-T in Phase 14 plan/validation. Use P16-01 API; do not redesign portrait system or tune animations.

**Done.** Not started.

---

### P16-03 · Sight context, one pass for the map (M) — Needs P16-00

**Outcome.** Stop rebuilding visibility sources/rules and terrain modifier inputs for every party while keeping the exact current sight and last-seen behaviour. Improve idle/travel and late campaign with many detachments and holdings. Same fog paint, markers, scout warnings and encounters.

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

**Done.** Not started.

---

### P16-04 · Exact spatial queries for combat AI (L) — Needs P16-00

**Outcome.** Faster large fights, especially dense melee, archers and cavalry, without altering who's chosen, who reacts or who is hit. Existing simulation timing and exact seeded outcomes remain unchanged.

**Build order inside this task (commit and test each):**
1. **Allocation/search pass:** `opponentsOf` frequently builds hero/allies/wagon arrays; remove unnecessary spreads, filter/map/min transient arrays from hot searches, and repeated distance computations in `enemyTarget`. Preserve exact selection, target eligibility, hero-alone test at current positions, nearest overall (wagon included as today) and nearest non-wagon for wagon's pull (Infinity when none). Candidate score remains distance minus preference; preserve strictly-less tie checks, screening, wounds, archers, isolated hero and wagon exceptions. Cache distances in one search only; no approximation or altering RNG order. Measure this pass before adding an index.
2. **Exact local queries:** first target the bounded searches `resolveSwing` (range + arc + nearest-first stable order), `groups.shouldGuard` (range uses opponent reach × SHIELD_LOOKOUT; maximum reach conservative, exact phase/arc tests), `braceAgainst` (BRACE.reach with first qualifying original order), `coverFor` (formation-dependent reach must have proven conservative bound; first blocker order). Reuse existing `units.proximity`/spatial helpers as precedents, not a blindly shared snapshot. Query candidates with conservative cell bounds; narrow phase is identical distance, arc, alive, routing, formation, swing, shield and wagon checks. No coarser radius or replacing exact floats with approximate distances.
3. **Nearest/weighted targeting** (only after the previous part passes): exact nearest-neighbour with expanding cell rings and a proven lower bound for all unseen cells, or indexed local candidate search bounded by the exact nearest + current preferenceRange (wagon special-case considered irrespective of radius). Always return same first-of-equals list order; preserve trait filtering, focus points, objective.pick, riderTarget and special siege/contest cases. If exact pruning cannot be proved for weighted or special targets, retain full linear scan for that call. No need to index every search for task completion if profiling shows no benefit.
- Choose numeric or collision-safe cell keys over repeated string allocation if beneficial; use a separate battle index with stable insertion/list ordinal, not world map's aspect grid. Cell boundaries include exact query edge when narrow phase needs it; handle negative/edge coordinates, equal distances, large radius and no candidates. Reuse scratch storage only when non-reentrant and preserve caller iteration; no shared scratch corruption when hit triggers another scan.
- **Sequential update contract:** `combat.update` updates hero, marks line, then ally/enemy AI in order, separates units, updates projectiles, then morale, reinforcement, etc. During AI a fighter can move, be pushed/knocked by a strike, change guard/routing/target/die, dismount, be touched by a special mechanic; the next query sees live state. The grid must be kept synchronized at every position mutation (including direct writes outside units.move), insertion/reinforcement, death/removal and any state used as an indexed filter, or scope/rebuild only at places with proven immutable positions, or fall back to reference. Do not change simulation order, move all AIs simultaneously, update guards/targets less often, or rely on an index built once at start of frame. Keep arrow grid and separation unchanged unless required and equivalence is separately proved. Death can be filtered live; prefer spatial-only membership with current narrow-phase state reads. Avoid stale cached heroAlone, foe lists or distances across calls.
- Tests: implement simple full-list oracle in test harness, reference/optimized paths behind a session-only comparison control if helpful (production opt-in only after exact test). No new gameplay tuning knobs; no changes to data/save.
- Keep reference behavior under empty list, no hero, routing enemies, multiple waves/reserves, changing lists, wagon/escort, reinforcements, shared battles, sieges, horse charge and braced squares, drill/tournament targets, formation frontage and shield pressure. Compare RNG calls including guard reactions/accuracy; a different tie or visitation order can change later combat even if current win rate is similar.

**Tests and acceptance.**
- New `tests/combat-spatial.test.js`: seeded randomized differential checks vs full scan, positions exactly on cell and radius boundaries and same-distance ties in different cells, allies/enemies/wagon/hero ordering, stale-grid motion/knock/push across cell before later fighter query, casualty mid-loop, reinforcement/wave, movement/leash/climbing/dismount, mixed reach, guard/wagon nearest logic, horseback/bracing, multiple melee contacts and same-tick order. Assert exact candidate answers/order, target/hit IDs, RNG calls and unchanged state incl. no extra roll.
- Extend P16-00 exact trace: each frame state (target IDs, positions, alive/HP, guard and threatSince, attack phase, contact/hit order, orders/formation, pressure, morale/routing, arrow positions/targets, reserves/events) and outcome for same fixed steps/input seed. Run `tests/golden-battles.test.js` unchanged, `tests/isolation.test.js`, `combat.test.js`, `melee.test.js`, `groups.test.js`, `cavalry.test.js`, `mounted.test.js`, `archery.test.js`, `formations.test.js`, `ai-styles.test.js`, `spacing.test.js`, `morale.test.js`, `assault.test.js`, `reinforce.test.js`, `battle-share.test.js`, `battle-cap.test.js`, `battle-size.test.js`, `tactics.test.js`, `report.test.js`. Include fixed/generated Small and large field, 40/100/150/200, mixed/archers/cavalry/siege/escort, varied dt sequences and exact same inputs. `node scripts/parity.js 40` and land/small representative sweeps, `tests/slow/battle-parity.test.js`, `tests/slow/battle-extras.test.js` when within time budget; parity percentages are secondary, not a substitute for exact frame results. Never re-record golden fixtures.
- Browser `battle.spec.js`, `battle-size.spec.js`, `battle-share.spec.js`, `battle-zoom.spec.js`, `mounted.spec.js`, `archery.spec.js`, `assault.spec.js`, `divisions.spec.js`, `tourney.spec.js`. Run node bench-battle at 40/100/150/200 plus --archers, browser mixed/mounted/archers/siege both profiles, dense small/large. Measure simulation and candidate search count separately; record index build/update cost, allocations, p95; exact same live unit counts/step count. Target ~15% isolated query work/time win and measurable large-battle sim reduction, no regression at small counts; adaptive full scan for small lists if proven identical and faster.
- If any exact equality fails, retain original path for that case; don't tune gameplay or relax golden tests. If an intended fix is found, make it a separate later owner decision.

**Save.** None.

**Brief.** Own `js/combat.js`, `js/groups.js`, `js/units.js` (new distinct battle-spatial helper if needed, index.html/types and Node loader only if adding a script; coordinate if overlapping), new combat-query tests and exact trace helpers. Read `js/formations.js`, `js/styles.js`, `js/objective.js`, `js/morale.js`, `js/assault.js` to identify mutable callers; avoid changing them unless needed for correctness and listed in change note. This task must not be mixed with a combat balance change.

**Done.** Not started.

---

### P16-05 · Static battlefield ground and paths (M–L) — Needs P16-01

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

### P16-T · Integrated speed and equivalence (M) — Needs P16-01 to P16-05

**Outcome.** All retained optimizations validated together on the same live build. A short owner-readable comparison of gains and remaining costs; no claim of actual-device improvement until owner tests. No extra optimization scope.

**Acceptance.**
- Repeat the P16-00 matrix (bounded batches), with the original 9.2.x reference worktree and final integrated build, plus each retained optimization's diagnostic A/B comparisons. Include cold vs warm, device profiles, Sharpness, both Art settings, all five areas' scenario coverage and repeated map/battle/town transitions. Read per-task notes and compare cumulative memory budget and eviction/rebuild pressure (head and field caches may compete with map/poses).
- All gameplay regression checks; unchanged golden digests, exact extended reference traces (same inputs/seeds/dt), `npm test`, lint, full desktop/phone browser suite, `node scripts/parity.js 40` and selected land/small scenario checks. `node scripts/render-only.js --seeds 10` is a useful additional art-only proof, not a substitute for exact direct vs optimized comparisons; do not run any >20 minute check without owner approval. Record pending long tests and their exact commands.
- Compare seeded/reference screenshots/diffs from P16-00/02/03/05. Capture integrated full-size phone and desktop, both art modes, all relevant animation states, siege occlusion, fog and remembered markers, map pan/zoom and DPI changes. No change to art, settings, battle cap or save/gameplay rules.
- In validation record baseline and after per scene, actual delta and confidence, counters, cache budgets, any regressions/noise/rejected candidates, commands, environment, commits, failure/deferred lists, screenshots locations. Mark task outcomes only for evidence actually run. Any unresolved fidelity/gameplay issue blocks enabling its path. No new features in this task.
- Add short real-phone comparison routes to PENDING-CHECKS at the shipped build using Debug → Battle benchmark and Map stress; ask to compare same Sharpness/Art/size, on stationary and moving camera, open/forest/river small and siege, 40 and 200, map holdings/patrols zoom 4.2/7, repeated map/battle/town transitions and rotation/backing changes. Ask what to observe: frame pacing and stalls, heat/memory over repeated battles, no face/pose/terrain/fog changes. Deferred under existing owner policy, not approval of any visual difference.

**Save.** None.

**Brief.** Integration, measurement and documentation only. Bring main in, run required checks, record validation and remaining bottlenecks; only fix regressions directly caused by Phase 16 on the appropriate branch. Integrator assigns version and folds change note. No engine migration or new art gate.

**Done.** Not started.

## 5. Risks and what we will not do

| Risk | Mitigation |
|---|---|
| Cache loses fine strokes or clips hair/helmet | Effective scale, padded bounds, transform-aware key, direct fallback, frozen screenshot diffs. |
| Head cache freezes blink or speech | Same per-frame state predicate and live transforms; exact finite state/overlays, explicit tests. |
| Spatial query changes AI tie/order/RNG | Ordered conservative candidate search, live mutation synchronization, frame-by-frame oracle and untouched golden files. |
| Stale sight shows or hides an enemy wrongly | Pass-scoped context, exact day/terrain/cap, fresh context for mutations, full original special cases. |
| Tiles are slower or create seams | P15-04 comparison retained; profile real frames; preserve direct mode; never lower density to make tiles fast. |
| Cache limit increases stutter or exceeds memory | Account actual pixel dimensions, bounded pools, lifecycle releases, cold/warm hit/miss/eviction and peak stats. |
| Benchmark improves because fewer units are visible | Record same seed, actual live/visible count, camera, input, dt, zoom, effects and resolution; compare isolated cost and integrated frame. |
| Test wall time/parallel workloads skew data | Agent ports; exclusive benchmark slot; short paired batches and owner approval for longer runs. |

P16 deliberately does not implement other optimization ideas from the audit. After acceptance, the owner can choose the next phase; no automatic rewrite or reduction in quality.
