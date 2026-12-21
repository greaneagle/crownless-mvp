# Phase 14 fixes

Based on Crownless 8.10.0 (`2bb064f`). Ports the hosted Stonebridge demo through its sprite-beard fitting pass into the production renderers and editor.

## In the game

- **Debug → Inspect Stonebridge speakers** adds **Inspect appearance** to Stonebridge conversations. The inspector starts with the actual speaker, including their headwear, and reuses the appearance editor. It can change pose facing, face features, hairstyle, beard, colours, markings and headwear, and compare the fit with fixed placement. Closing discards the preview. Neither the speaker nor the hero is written to the campaign.
- **Debug → Menu portraits** compares Painted, Modular painted and Code-drawn. Painted remains the default. The inspector can select its own style without changing the rest of the game. The existing Original figures setting still uses the original busts in ordinary menus.
- Conversation portraits use the speaker's worn gear. Conversations reached from the settlement menu use the same Stonebridge street identity when they correspond to a street character. The hero keeps the existing bare-headed framing in dialogue. Delayed vector loads cannot overwrite a newer speaker's image.

## Renderer changes

| Surface | Implementation |
| --- | --- |
| Painted portraits | `js/art/portrait/rig.js` uses broader value groups on skin, hair and cloth and retains finer details in the eyes. `art/vectors/` continues to supply the traced studies. |
| Modular painted portraits | The existing clean heads and separately painted eye, nose and mouth records remain available. Exact pieces and their existing fallbacks keep the production selection rules. |
| Code-drawn portraits | `js/art/portrait/drawn.js` draws the skull, jaw, ears, eyes, nose, lips and shading independently from the appearance contract. It requests no painted face or feature records. Hair, beard and headwear still use the same accessory assets as the other modes. |
| Portrait attachments | `js/art/portrait/attachments.js` maps five authored points with a thin-plate spline. Beard anchors use the cheeks, the mouth corners and the chin. Hair and headwear use the crown, upper sides and temples. The coordinate mesh contains those anchors as vertices. Fixed placement uses the same layer order and occlusion. |
| Portrait coverage | Hair is composed below the opaque covering. Open brims expose hair below the band. Wraps expose hair inside the opening. The exterior of the fitted covering masks the scalp without cutting away skin within the opening. Open headwear also keeps enough space in the portrait for fitted braid ends. A closed great helm skips the hidden hair record. The production circlet and veil-circlet have seating points too. |
| Classic Tempera V02 sprites | Front-view beards use five points. The profiles use three and share the existing mirror transform. The rear remains the existing silhouette. Fitted beard layers are cached by appearance and facing. Stubble opacity is applied after fitting so overlapping mesh tiles do not double-darken it. Hats and helmets draw over exposed loose locks. Sprite hair and headwear keep authored geometry and do not yet use landmark morphing. |

Portrait finish, fit and guides are included in the finished portrait cache key. The portrait accessory layer cache holds at most ten layers and the sprite beard cache holds at most 96 layers. The original sprite assets and lazy portrait loading remain in place. Street, battle and map sprites do not fetch portrait records. There are no new raster assets, save fields, gameplay rules or changes to the hosted demo in this patch.

When adding an accessory, add its catalogue ID and its source landmarks together. A long beard's chin marker belongs at the chin attachment, above any decorative tail. A hat's top marker belongs on the fitted part of the hat, below a plume or ornament. Add an exposure shape for a new wrap or brim so its opening controls what hair shows. The appearance ID remains shared by the sprite and the portrait.

## Verification

- `tests/art-attachments.test.js` checks the production accessory catalogue, exact alignment at the five anchors and positive mapped mesh area across all face shapes.
- `tests/portrait.test.js` checks record planning for covered hair, a closed helmet, the crown/circlet combinations and a drawn face.
- `tests/browser/appearance-inspector.spec.js` exercises the debug gate, worn hat, changes to preview gear and facing, and discard on close. It also checks that different face parts change the drawn portrait without face record requests.
- The inspector and hero portrait specs passed in dedicated Chromium runs on desktop and landscape phone (eight cases). The focused asset, portrait, attachment and battle tests passed (23 cases). The render-only tests passed for the field battle, siege, tournament bout and town routes. Biome reported the existing warning and informational diagnostics. TypeScript reported no errors. Compared fixed and fitted cap portraits with long braids in the production renderer.
- The broader 490-case Playwright run hit the 45-second per-test timeout in several cases, including allegiance, adventures, archery and a parallel run of the inspector. It was stopped after those failures. The graphics run also hit the existing tournament fixture gate for Riding 7. The first full Node run had started before updating the old battle assertion to distinguish one fitted beard stamp from a baked body; the updated battle test passed in the focused rerun. A clean full Node and browser run remain to be recorded. Use the repository Chromium with `CROWNLESS_TEST_PORT=8133 npm run test:browser` for the full browser check. The focused run is `npx playwright test appearance-inspector.spec.js art.spec.js portrait.spec.js portraits.spec.js hero-portrait.spec.js`. The branch awaits wider validation before integration into `main`.
