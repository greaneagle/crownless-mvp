# Crownless — Phase 16 validation, the same game at more frames

_Planned 2026-12-23. See [PHASE-16-PLAN.md](PHASE-16-PLAN.md), particularly §3. No new measurements or task tests have been run as part of this specification; all rows below are to be filled at merge. Historical numbers are in Phase 14 and 15 validation and MAP-LAB's record, not a 9.2.x baseline._

## P16-00 — Phone diagnostics and baseline (not run)

**The owner's phone reports.** Paste each copied Debug → Performance report here as it arrives (build, date, device and settings are in its first lines), with the integrator's reading of where the time goes and the task order it sets.

| Date | Build | Suite | Device / settings | Top stages by time (battle, map, town) | Order set for P16-01 to P16-06 |
|---|---|---|---|---|---|
| Pending | — | — | — | — | — |

**Headless, the same suite** (`scripts/phone-suite.js`):

Record reference commit/build, test date, OS/CPU/GPU/browser/version, profile (viewport/DPR/throttle), Sharpness, art and effects settings, battle cap/actual visible and live counts, seed, camera/zoom, input and fixed-dt trace where applicable, route/day and number of parties/holdings/detachments, warm-up, sample duration and count, instrumentation status, run order and other load. Record headless software/compositor limitations. Save raw JSON, frozen screenshots and traces locally in ignored locations (give commands, paths and reproduction instructions below); do not ship raster assets.

| Surface/scenario | Settings/size/zoom | Profile | FPS | Frame p50/p95/p99 ms | >16.7/>33 ms | Sim avg/p95 ms | JS draw avg/p95 ms | Cold time ms | Notes/commit |
|---|---|---|---|---|---|---|---|---|---|
| Baseline pending | — | — | — | — | — | — | — | — | — |

| Cache/pool | Scene/profile | Entries | Raw pixel bytes est. current/peak | Hits/misses/evictions | Warm/cold/rebuild ms | JS heap (separate) |
|---|---|---|---|---|---|---|
| Baseline pending | — | — | — | — | — | — |

| Equivalence reference | Seeds/steps/scene | Command or capture recipe | Expected digest/capture location |
|---|---|---|---|
| Golden battles unchanged; additional references pending | — | — | — |

Record exact scenario/command and the implementation of new harness flags. Start from the commands in P16-00; do not claim a result for a matrix row that was not run.

## Per-task measurements

For P16-01 to P16-06, the integrator copies the task's change note into its section. Keep the parent and candidate run in each row; include repeat count/spread, not just fastest sample. Record cold and warm separately. For any proposed path that loses fidelity, is slower or inconclusive, record which fallback/default was kept and why. Preserve the baseline; never overwrite it with candidate results.

### P16-01 — Byte-aware graphics caches (not run)

- Budget rationale / per-pool cap and scope:
- Peak estimated pixel bytes, hit/miss/eviction and rebuild before/after:
- Cold, warm and repeated-scene frame times:
- Screenshot equivalence and commands:
- Tests, failures, open items and pending owner checks:

### P16-02 — Painted head caching (not run)

- Head cache signatures, states, resolution, fallback cases:
- Direct vs optimized masks and pose/scale screenshots; differences:
- Cold bake / warm head hit cost; live unit count, head hits and misses; whole-frame p95:
- Exact gameplay/golden checks:
- Tests, failures, open items and pending owner checks:

### P16-03 — Sight context (not run)

- Sight source/rule/terrain call counts and stable context lifetime:
- Direct vs shared-context shown/seenAt and NPC detection equality:
- Map idle/travel, party counts, holdings/army/patrol, pan/zoom and stress measurements:
- Fog/marker screenshots:
- Tests, failures, open items and pending owner checks:

### P16-04 — Exact combat spatial queries (not run)

- Allocation-only vs indexed search, chosen thresholds and full-scan fallback:
- Query/index costs, candidate counts, sim and frame p95:
- Golden digests, exact state/input/dt/RNG trace and differential oracle results:
- Tests, failures, open items and pending owner checks:

### P16-06 — The world map, drawn faster (not run)

- First open time (cold) and how the generation was split; same landscape stats as one-go generation:
- Tile prewarm budget, tile size/scale review, bake spikes and long frames when panning/zooming:
- Cached settlement/site bodies, label and fog reuse; direct vs new frozen captures and differences:
- Map fps and frame p95/p99 at fit/2.4/4.2/7, idle and panning, both profiles; the owner's phone A/B:
- Memory (tiles, overview, bodies) against P16-01's budgets:
- Tests, failures, open items and pending owner checks:

### P16-05 — Static battlefield rendering (not run)

- Direct painter, old tile path, new alternatives and default/fallback choice:
- Static geometry, river current, masks, seams and depth capture differences:
- Field-only JS and separate forced-paint measures; actual live frame times:
- Cache memory, cold/warm, motion, resize and zoom:
- Tests, failures, open items and pending owner checks:

## P16-T — Integrated acceptance (not run)

| Scene/profile | Baseline commit and frame p95 / FPS | Integrated commit and frame p95 / FPS | Delta & repeat spread | Same workload, picture and gameplay? |
|---|---|---|---|---|
| Pending | — | — | — | — |

- Exact seeded gameplay, RNG and golden fixture evidence:
- Visual parity (settings, timestamps, camera, scale, screenshot diff/inspection):
- Full suite, lint, browser desktop/phone result:
- Rejected alternatives/regressions and rationale:
- Real-device measurements: **pending, not inferred**. Owner routes go in PENDING-CHECKS after implementation, with actual candidate build/commands.
- Deferred >20-minute checks: exact command, reason and what to inspect:
- Final disposition (implemented/partial/rejected per task); version assigned at merge:

Do not use the aspirational FPS targets in the plan as test results. A faster frame with fewer visible units, fewer effects or lower resolution is not an accepted optimization.
