# Phase 14 graphics handoff

## State

- Branch `codex/p14-graphics-handover`, based on Crownless 7.6.0 at `a512397`.
- Demo source, vector records, regression checks, conversion tools, and the [handoff guide](../../tools/stonebridge-art/GRAPHICS-HANDOFF.md) are ready for Phase 14 review.
- Run the standalone scene from the [lab README](../../tools/stonebridge-art/README.md). The regular game, save schema, and production configuration are untouched.
- Land the production hooks and agree acceptance criteria in a later Phase 14 implementation task. This branch is a reference.

## Scope for Phase 14

- Compare Original and Classic Tempera V02 figures and Original and Weathered Stonebridge environments.
- Match character appearance and wardrobe to front-facing painted menu portraits.
- Reuse the same Canvas engine and layer pipeline, and measure menu and battle performance separately.

## Pending production checks

| Run | What to look for |
| --- | --- |
| [Visual acceptance checks](../../tools/stonebridge-art/GRAPHICS-HANDOFF.md#acceptance-checks) on a real phone and desktop browser | Consistent features, clean masks, legible skin and hair swatches, responsive controls and menu paint. |
| Latest production battle and campaign suites after real integration | Render-only behaviour, stable caches, correct equipment and unchanged simulation. |

## Verification

- All 1,262 upstream Node tests passed on the 7.6.0 base. The lab copies the engine at build time.
- The lab's Chromium checks passed at desktop and landscape-phone dimensions. They covered both art switches, zoom, the shared seed, all implemented sprite hairstyles, beards and headwear in all four facings, hero apply and menu routing, and the Stonebridge wardrobe. The browser made no raster-image requests.
- The offline trace and fit tools reproduced the approved goatee's vector record, including its smaller gameplay mask, from the local cutout.
