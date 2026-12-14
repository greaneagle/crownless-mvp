# Phase 14 graphics handoff

The reference describes what we would carry forward from the Stonebridge experiments. It preserves Crownless's readable tabletop play, with a more weathered medieval-fantasy setting and a separate, painted view of the same people when their faces matter. Phase 14 can use it to assess and integrate the art in stages.

| Surface | Retained treatment |
| --- | --- |
| Street, walking and combat figures | Original and Classic Tempera V02. V02 preserves the stock body, large head, short neck, facing, equipment, and poses. |
| Stonebridge environment | Original and Weathered Stonebridge. The examples share the same buildings, routes, collision, and interactable positions. |
| Party, Appearance and dialogue | Front-facing painted portraits for V02 with the same appearance and the appropriate headwear. Original mode uses the stock bust. |
| Workshop | Generate, alter, inspect, zoom and apply a temporary hero appearance. Compare a moving sprite and a front-facing portrait live. |
| Fixed auburn hero study | Approval target and hair-layer source. The Face study shows it at full detail. |

The branch is based on Crownless 7.6.0 at `a512397`. P13's changes in character creation and the opening story are present in that base. A newer `speakerLook()` fallback uses the starting realm for dialogue without a map place. The lab leaves that upstream fallback in its generated copy. The lab chooses a Stonebridge start so art reviewers can go straight to the street. Treat the production opening, rules, world data, and saves as outside the handoff's implementation scope.

## What the feedback changed

These are paraphrased decisions from the workshop iterations. The most useful checks pair a specific complaint with a visual outcome.

| Feedback and decision | What to keep or verify |
| --- | --- |
| The tabletop feel worked. Stonebridge was too happy and cartoony. Make it rougher and more medieval, with signs of use. | Keep the raised view and clear silhouettes. Look for varied mortar and paving, worn plaster, roof wear, road ruts, muted awnings, and practical clutter. Use marks where a person would walk, repair, store, or handle things. |
| The first character revisions looked like the same cartoon with smaller heads. The miniature and some sprite experiments lost the style. | Drop those modes. Keep the large head, neck-to-collar fit, original body and animation. Invest detail in feature shapes and material treatment. |
| Mud patches and a sad face did not amount to a new style. The whole face had to feel medieval-fantasy. | Judge the head outline, feature placement, hair masses, expression, and palette together. Avoid rings or accidental shapes around the head. |
| The later tempera experiments worked better in motion. Plain Classic Tempera looked too much like the original. V02 was the best playing figure. | Retain Original as a baseline and V02 as the playable art direction. The environment switch must stay independent. |
| Heads looked like variations on one muscular male face. Later exaggerated shapes looked misshapen. All faces seemed angry. | Natural proportions first. Review differences in jaw, cheek, and forehead with relaxed and gentle faces as well as focused, grim, wary, sneering, and scowling faces. Keep masculine and feminine presentations, including stronger features without forcing every jaw to be square. |
| The game can keep V02 while menus show a much better face. The auburn-haired reference was the target, with realistic structure in a painted cartoon style. | Front-only painted portraits. Use the fixed study as a quality bar for brows, eyelids, nose planes, divided hair masses and soft directional light. The adjustable rig needs recognisable identity across views. |
| Hairstyles should be checked one by one. The menu needed more everyday male cuts and equivalents of the V02 options. | Test short hero waves, crop, side part, straight fringe, receding, loose, bun, braid, tied and bald, plus the curls, crown braid, half-up, waves, and twin braids. Read the general shape before checking individual strands. |
| The hero should be generated live with any combination and visible in both modes. The first Try in Stonebridge flow broke and a later build showed no fancy portraits in menus. | Exercise apply, Party, Appearance and dialogue as separate routes. Verify an actual painted portrait appears after the load, then return to the street and keep the same hero. |
| The basic and fancy beards looked unrelated. Their division at the lip was harsh in the sprite. Pale portrait stubble disappeared. | Match the lip and jaw pieces. Use a softer transition on the sprite and visible directional texture in the portrait. Test all seven shapes, including clean-shaven. |
| Seed 9728740 put a side braid on the sprite and a crown braid on the face. | Use the canonical `braided-crown` for both. The lower-fidelity `braid` key is an Original fallback only. Preserve the blond hair and goatee in both views. |
| Even once hair matched, the eyes, nose and expressions made the painted faces look repeated. | Give the eyes, nose and mouth their own controls. Change one control at a time at the same seed. Review facial identity at menu size and at zoom. |
| Fair was too dark and the other painted skin tones leaned dark. The last review approved the corrected skin tones. | Preserve source pigments and calibrate the complexion around the approved target's midtone. Test the five workshop complexions under the same backdrop before modifying the mapping. |
| The upgraded hats still needed street/menu parity. Hilde wore a wrap only in the menu, as did some other women. Cloth should hide the ears. | Regenerate covering art at both levels and drive it from outfit data. Bare-headed Hilde, coif on Maren in V02, and ear occlusion for coif and kerchief are the reference cases. Check helmets, hoods, hats, plumes and circlets with varied hair. |
| Blond, black and silver were right on the figure and wrong in the portrait. Facial hair needed the same fix. | Use the swatch selected for the figure to derive the portrait hair and facial-hair ramps. Hold undertones and highlights within their swatch families. White/silver should stay cool, blonde should not become brown, and black should retain visible shading without going brown. |

## Engine hooks and approach

All example hooks are in [engine_adapter.py](engine_adapter.py) and apply only to the engine copied by the builder. Read the small demo files next to the upstream implementations. The adapter's checked text replacements are a way to reproduce the lab. Phase 14 should move agreed interfaces into the engine with the team rather than maintain patch strings as the game's integration.

| Upstream touchpoint | What the reference does |
| --- | --- |
| `js/art/story.js` and `js/art/town.js` | Keeps the storybook kit's geometry and depth order. Wraps ground, building and prop draws with the weathered palette in `runtime/stonebridge-art.js`. Adds worn roof planes, façade dressing, uneven stone and trees. Palette overrides are synchronous and restored in `finally`. Ground and building stamps include the weathered variant. |
| `data/town_hubs.js` and `G.town.personLook()` | Adds Maren's coif in the generated fixture and reads it in the shared V02 street look. `G.ui.speakerLook()` already reads this same town look, so it can feed the dialogue portrait. NPC gender alone never supplies a head covering. |
| `js/art/figures.js` and `G.fig.figure()` | Hooks local drawing functions for head, cloak and cloth. `stonebridgeClassicTempera.lookOf()` adds a role palette and V02 metadata, then uses the stock figure. V02 draws all facings with the original rig's scale. Steel, hair, cloth, and skin have local pigment treatment. |
| `js/art/battle.js` | Shows where to select the figure renderer when drawing a unit, including a mounted rider. Demonstrates the V02 discriminator in baked unit keys. The adapter wraps drawing only. The lab does not claim encounter parity or campaign-wide performance. |
| `js/art/ui.js` and `js/ui.js` | Routes hero, marked Party list faces, and dialogue through the portrait renderer in V02. The Appearance gear toggle requests the same identity with or without headwear. It paints into stock menu canvases and a generated data URL for small lists. |
| `js/character.js` and `data/character.js` | Standard `Look` and appearance palette are upstream. The workshop builds an extended render look in memory, and applies appearance only. Production sanitizing and save behaviour are untouched. |
| `runtime/stonebridge-portrait-rig.js` | Chooses and recolours a front-facing study. Aligns the base face to shared eye, nose, jaw and neck bands. Warps a local mesh around selected features and expression. Places hair and gear at fitted anchors, clipping cloth over ears. |

### Environment rules

- Keep the grass, road and stone values close enough to feel worn and separated enough to show navigation. Test at gameplay zoom as well as up close.
- Put wear across material boundaries at plausible scales. The scene uses broad stains and ruts, then smaller seeded marks. Use broad bands before speckle so the weathering reads on a phone.
- Current dressing consists of drawing-only details. If another settlement gets a doorway, market stall, barrel or tree that needs interaction, agree its data and testing separately.
- The prototype uses Stonebridge's 960 × 540 staging and known front looks. Port the palette and material functions first, then make the dressing seeds and placement rules reusable across hubs. Check timber, stone, slate, tile and thatch independently.
- For production, make weathered variants explicit in calls. The reference temporarily swaps `G.story.SPAL` and some copied painter conditions identify the weathered palette by stone swatch. Those are implementation shortcuts to remove in the shared renderer.

### Appearance contract

The stock `Look` has the selected skin, hair, `hairStyle`, beard colour and `beardKind`, eyes, cloak, and `face.{shape,brow,nose,mouth}`. The following fields are part of the example's view-model, in addition to the upstream equipment and pose fields.

| Selection | Current reference fields | Phase 14 integration |
| --- | --- | --- |
| Figure presentation and seed | `female`, `seed` | Derive default study, role and repeatable character features. Document seed stability if the ordered catalogue changes. |
| Hair style | `portraitHairStyle` canonical, `hairStyle` fallback | Both V02 and the painted rig prefer the canonical id. Keep a single persisted id plus a renderer mapping for Original. Distinguish side braid from braided crown. |
| Facial hair | `workshopBeard`, `beardKind`, `beard` | Prefer an explicit style id in the new appearance schema. Use the stock beard kind only to map existing looks to stable defaults. Hair-linked colour is the workshop default. |
| Face and expression | `workshopFace`, `workshopFeatures`, `workshopExpression`, `workshopEyes`, `workshopNose`, `workshopLips` | Map stock face presets to defaults; make face shape, eye, nose and mouth geometry independent. Expression is allowed to be a pose-driven override if the same policy goes to both views. |
| Painted detail | `portraitBase`, `portraitMarking`, `portraitRole` | Auto study follows the same identity. Explicit study is for controlled art review. Markings must stay deterministic. |
| Gear and wardrobe | `helmet`, `hat`, `crown`, dye, plume; `portraitHeadwear` in workshop preview | Resolve equipment and wardrobe upstream, before choosing a renderer. The reference Party fallback can show a travel hood for a bare hero and other role-specific pieces. Dialogue uses the street wardrobe. The preview selector never equips real gear. |

When wiring persistence later, agree which new choices are part of the saved look, validate stable IDs, and define output defaults for incomplete appearance fields through `sanitizeLook()`. See `CL.character.lookSig()`, `heroFrom()`, `dress()`, regional troop and companion look resolution, and every baked-frame key. Avoid deriving equipment from a portrait style. If a workshop selection can change an overflow, facing, or backdrop, account for it in the relevant cache key.

### Painted portrait anatomy

1. Select the base vector study by presentation, shape, role or explicit workshop study. Preserve the same hair, facial hair, eyes and skin swatches from the sprite-facing look.
2. On the study, trace the silhouette, a coarse underpaint and fine colour-separated shapes. Compile `Path2D` on first draw, clip to the silhouette, and recolour eyes within the iris mask. Cache up to 16 base face canvases keyed by study, skin and eyes.
3. Align source bands to the shared 712 × 912 portrait plane. `sharedY` sets the target bands at 79, 425, 644, 790 and 884. The per-study guide includes the source midtone, face width, vertical bands and iris centres. Fine paths stay intact while eye and mouth regions move.
4. Compose markings and beard onto the aligned face. Beard lips and jaw warp with the face so the mouth remains readable. Stubble uses a soft underlying shadow and thousands of seeded short strokes assembled into a few paths. The sprite uses simpler masks and a small set of highlights, with a soft transition at the upper lip.
5. Warp the face with the local mesh. Use the offsets in `stonebridge-face-features.js` for eye spacing/tilt, nose width/curve and mouth width/fullness. Expressions vary brow tension and mouth corners. Unchanged hair and headwear get their own layers instead of stretching with an expression.
6. Recolour hair and facial hair with the calibrated luminance ramp and per-study anchors in `stonebridge-hair-colour.js`. Apply a different palette function to cloth, steel and plume. Clip ears before painting close-fitting coif or kerchief over the face.
7. Draw together on Canvas. The on-screen bitmap caches, workshop PNG export and the locally generated menu data URL are outputs of Canvas. The scene uses no pre-rendered raster graphics at runtime.

### Loading and scale

The committed vectors preserve the approved detail and total about 48 MiB on disk. A small generated sprite catalogue keeps the front hair and beard masks available on the street. The browser requests individual face, hair, beard and headwear records only when a painted surface needs them. Concurrent requests for a record share one entry. Workshop redraws when requests settle, and the engine's menu routes refresh from the same look. A failed portrait request leaves the original bust usable in menus and prints a visible status in the workshop or fixed study. This is a local HTTP lab with a reload-to-retry policy.

For production, measure first-open latency and memory after visiting many faces on a real phone. Use compressed static responses and stable content keys. Consider a decoded-layer/compiled-path eviction policy for larger catalogues and a bounded final composite cache keyed by appearance, context, headwear, resolution and device scale. The reference bounds the base canvases and reuses compiled paths, but holds loaded vector records for the page lifetime. Replace the broad menu redraw with a targeted portrait update if profiling shows it disrupts focus or has a noticeable cost. Keep large painted layers out of the street and per-frame battle paths.

## Suggested Phase 14 sequence

1. **Approve a Stonebridge baseline.** Review the two environment and two figure choices independently in colour, at phone scale, in front/profile/back, and with zoom. Compare the fixed study with the dynamic portrait at the same framing. Keep decisions and full-sized proofs together.
2. **Integrate appearance resolution.** Give street, battle, Party, dialogue, companions, the creator and Appearance one contract. Define defaults, appearance signatures, actual equipment precedence, artwork loading contracts and fixtures before adding large catalogues.
3. **Land the small figures and materials separately.** First change the drawing hooks without touching animation or player rules. Compare fixed character poses, cloaks, weapon grip and collision, mounts, shields and fixtures. Then port environment materials using existing scene positions.
4. **Wire painted menus.** Start with hero, Hilde and Maren. Check one identity across a street figure, workshop, menu and dialogue. Add companions, troops and leaders after loading and layering are stable.
5. **Expand regional coverage.** Review hair and beard cuts, weathering, headgear variations, ages, dyes, different complexions, and terrain and building materials for the cultures the team wants to ship. Check battle bakes and cold/warm portrait load sizes before raising the asset ceiling.

## Acceptance checks

| Area | Inspect |
| --- | --- |
| Four art combinations | Switching environment never changes character style. Switching character style never changes the environment. Compare positions, collision and readable entrances. |
| Body and pose | Check all four facings, idle and walking, weapon grips, shield, hat and hair silhouettes. In production, add attack, block, hit, mounted and dense frames. |
| Dynamic identity | Seed 9728740. Randomize a second hero, apply it, open Party and Appearance and return to the street. Verify Painted and V02 still read as that character. |
| Colour | Five complexions in fixed lighting. Blond/black/silver in the same haircut and beard. Stubble on fair and deep skin with matching visible shadow. Portrait's natural value range may differ at the highlights. |
| Features and shape | Test each face shape at neutral expression, then independently move eyes, nose, mouth and expression. Check for crooked landmark joins and overly sharp warp transitions. |
| Headwear | Hilde bare, Maren coif, hood over ears where appropriate, kerchief and coif hide ear silhouettes. Verify helmets, plume, crown alone and crown overlay. Check visible hair at opening and clipping near neck. |
| Loading and small screens | Fresh street makes zero portrait vector requests. First menu loads requested components, subsequent visit reuses them. Check offline/missing assets fallback, menu contrast, controls, zoom and pan on a phone. |

The lab is a reference for handoff. Art direction for the whole game, balancing additional studies, production save persistence, and performance budgets are Phase 14 decisions.

## Minimal renderer examples

The lab exposes these calls after the demo scripts are loaded. The engine adapter is still needed for the low-level V02 draw hooks.

```js
const CL = window.Crownless;
const G = CL.gfx;
const base = G.fig.heroFrom(CL.campaign.character, CL.campaign.equipment, {
  campaign: CL.campaign,
});
const look = window.stonebridgeWorkshop.heroLook(base);
const pose = { face: 'right', scale: 1.25, move: 1, walk: 1.6 };

G.fig.figure(ctx, 96, 142, base, pose); // Original
window.stonebridgeClassicTempera.figureV02(ctx, 96, 142, look, pose, 'hero');
```

For a painted menu, prepare the same look, a distinct view context, and an explicit covering policy. The direct call returns `ready`, `loading`, or `error`. While waiting, paint the upstream bust or a loading state. On `stonebridge-portraits-settled`, redraw the current view from its current look. The game adapter uses exactly that pattern.

```js
const menuLook = { ...look, stonebridgeHero: true };
const rig = window.stonebridgePortraitRig;
const cover = showingGear ? rig.coveringOf(menuLook, true) : null;
const state = rig.paint(portraitCtx, 192, 192, menuLook, cover);
```

For a dialogue portrait, get the speaker from `G.ui.speakerLook(npc, CL.campaign)` and pass their actual dialogue role with `stonebridgeDialogue: true`. For an unadorned portrait, pass `null` explicitly. The default `coveringOf(look)` respects the equipped or explicit item. Its second argument enables the lab's automatic Party fallback only for contexts that allow it.
