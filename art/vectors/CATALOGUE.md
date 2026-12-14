# Vector catalogue and provenance

The JSON records contain the accepted render data for the lab. They preserve the Canvas paths from the last workshop revisions, with one file per item. These records are the source of truth for reproducing the current look without the original cutouts. Raw AI studies, supplied reference images, and review screenshots belong in the repository's existing local-only `art-reference/` or `art-work/` folders.

## Faces

| Record | Purpose |
| --- | --- |
| `reference/hero` | Fixed full face from the owner's supplied auburn-haired portrait. The same record yields the clipped hero-wave layer for short hair. |
| `faces/man` | Main masculine base, used for oval and chiseled defaults. |
| `faces/roundMan`, `faces/squareMan`, `faces/longMan`, `faces/taperedMan` | Distinct further masculine studies; round, square/broad, long, tapered/heart default mapping. |
| `faces/woman`, `faces/elder`, `faces/scout`, `faces/veteran` | Alternate adult, elder, scout and veteran source faces. Review feminine and older roles with several hairstyles and in neutral expressions. |

The non-reference faces are isolated, traced painted studies. Their calibration anchors are in `runtime/stonebridge-portrait-rig.js`. An explicit Portrait face option is available for the five named role studies. The four additional masculine studies are selected by shape when the portrait face is set to Match Classic Tempera V02.

## Hair

| Workshop id | Portrait source | Original fallback |
| --- | --- | --- |
| `short` | Clipped hair from `reference/hero` | `short` |
| `crop` | `hair/crop` | `short` |
| `side-part` | `hair/side-part` | `short` |
| `fringe` | `hair/fringe` | `short` |
| `receding` | `hair/receding` | `short` |
| `court-curls` | `hair/court-curls` | `short` |
| `long` | `hair/long` | `long` |
| `bun` | `hair/bun` | `bun` |
| `braid` | `hair/braid` | `braid` |
| `tied` | `hair/tied` | `tied` |
| `braided-crown` | `hair/braided-crown` | `braid` |
| `half-up` | `hair/half-up` | `long` |
| `waves` | Canvas curves in `runtime/stonebridge-menu-hair.js` | `long` |
| `double-braid` | Canvas curves in `runtime/stonebridge-menu-hair.js` | `braid` |
| `bald` | No hair layer | `bald` |

Gameplay V02 uses the shared style id. Everyday front cuts and the crown braid can reuse the traced outer mask, with hand-built highlights. The other V02 views are fitted sprite shapes in `stonebridge-classic-tempera.js`.

## Beard

| Style | Painted layers and rendering |
| --- | --- |
| Clean | No layer |
| Stubble | Seeded strokes and underpainting in `stonebridge-beards.js` |
| Moustache | `lip-standalone` |
| Short | `short` and `lip-full` |
| Full | `full` and `lip-full` |
| Goatee | `goatee` and `lip-goatee` |
| Forked | `forked` and `lip-full` |

The isolated beard studies were traced separately from the face and hair. Their low-resolution alpha contours also drive the front sprite. Profile shapes and soft transitions are drawn in code.

## Headwear

- Metal and plume studies are `kettle`, `nasal`, `spangen`, `sallet`, `plumed`, `crest`, `great` and `bascinet`.
- Cloth and civilian studies are `hood`, `cap`, `coif`, `kerchief`, `brim`, and `furhat`. Hood fitting has vertical bands. Coif and kerchief require ear clipping.
- `crown` is the painted royal circlet with its own fixture. It can sit over another selected covering.
- Every headwear item has front/profile/rear gameplay paths in `stonebridge-headgear.js`. The detail records reproduce the approved front art. Test every new dye against the same material and art level.

## Record format

Each file has source `width` and `height`, an SVG-command `silhouette` string, and two arrays of `[colour, path]` in painting order. The portrait uses them as Canvas `Path2D` descriptions. Hair, beard and headwear generally carry `placement: [x,y,width,height]` in the shared portrait plane. Some also have `frame`, `id`, colour or band metadata. Beard records include `spriteSilhouette`, `spriteWidth` and `spriteHeight`. Source face landmark fits and skin reference values stay in the rig. The builder derives an ID index and the initial sprite-only data from this catalogue.
