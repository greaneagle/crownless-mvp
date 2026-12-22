# map-lab · Approved procedural world map — change note

## State
- Agent and branch: Codex, `codex/map-lab-approved-world-art`, from 9.0.0 main.
- Done: ported the owner's approved World Map Graphics Lab v7 renderer into the live map, using the existing campaign, world package, input, fog, travel, labels and HUD. The owner asked for a review branch, not a merge.
- No new image assets, runtime dependency, save schema or world data. The original Places option remains available. The lab's independent travel simulator and sample roster are intentionally not part of the game.
- Broken or open: final full-suite/desktop-and-phone acceptance recorded in pending checks below; physical-device performance still needs owner playtesting.

## Release notes (player-facing, plain words)
### New
- A hand-painted-looking, fully code-drawn map across the realm, with woods, relief, coasts, bridges, ships, roads, clustered rural lanes, little houses, hedges and farm plots.
- Two closer zoom steps. The landscape gains finer details rather than stretching one low-resolution map image.
### Changed
- Your company is represented by your own hero, in their actual gear, on foot or on an equipped horse. Other travelling parties use a single representative, wagons or mounted riders; troop numbers and faction information still come from the campaign.
- People stay readable at travel zoom and stop growing disproportionately at detail zoom. Larger landmarks no longer swallow stopped parties at the closest zoom.
- Existing settlement and site interactions, siege and occupation marks, quest marks and fog still apply.
### Under the hood
- The approved lab uses two world pixels per original game pixel. Game zoom 7 corresponds to lab 3.5; the same approved soft party-size curve is applied in game coordinates.
- Seeded generator produces 29,417 trees, 612 farmsteads, 183 farm clusters, 186 lanes, 612 driveways and 165 groves on the built-in map. These are illustration, not new gameplay locations or passable paths.
- The cache bakes visible land tiles at effective device resolution and evicts old tiles above 26 million pixels; far zoom uses a lazy overview. Tile detail increases at the original lab thresholds. No edits to the real travel graph, terrain rules, battles, towns or menus.

## ROADMAP line
- ✅ (version at merge) map-lab — owner-approved procedural map and adaptive single-figure travel art.

## Measured
- Targeted art/map camera unit tests: 21 passed, including maximum zoom, scale curves, travel parity, and visible hit targets. New browser regression verifies exact farm/cluster/lane/grove counts, detail thresholds, cache bounds, backing resolution, and campaign immutability.
- Desktop and landscape-phone Chromium screenshots captured at travel and full detail zoom. Verified the same procedural ground, farms, paths, and smaller figure relative to the terrain.

## Pending checks
| Run | What to look for |
|---|---|
| Full unit suite and map browser suite | Complete validation before merging; concurrent browser runs initially collided in their temporary trace output directory, so those teardown failures are not gameplay assertions. |
| Owner playtest on a real phone | Panning and travelling through the high-detail tiles; hero readability, actual equipped mount and landmark separation. |
