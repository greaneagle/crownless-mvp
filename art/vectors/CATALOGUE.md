# Vector catalogue and provenance

The JSON records contain the accepted render data for the lab. They preserve the Canvas paths from the last workshop revisions, with one file per item. These records are the source of truth for reproducing the current look without the original cutouts. Raw AI studies, supplied reference images, and review screenshots belong in the repository's existing local-only `art-reference/` or `art-work/` folders.

## Faces

| Record | Purpose |
| --- | --- |
| `reference/hero` | Fixed full face from the owner's supplied auburn-haired portrait. The same record yields the clipped hero-wave layer for short hair. |
| `faces/man` | Main masculine base, used for oval and chiseled defaults. |
| `faces/roundMan`, `faces/squareMan`, `faces/longMan`, `faces/taperedMan` | Distinct further masculine studies; round, square/broad, long, tapered/heart default mapping. |
| `faces/veteran` | The older man's face. |
| `faces/woman`, `faces/roundWoman`, `faces/taperedWoman`, `faces/squareWoman`, `faces/longWoman`, `faces/chiseledWoman` | P17-40: the six women, by shape: oval, round, tapered and heart, square and broad, long, chiselled. |
| `faces/scout` | P17-40: a weathered woman, about one in five of those you meet. |
| `faces/elder`, `faces/roundElder` | P17-40: two old women, narrow and full-faced. |

**Source of the nine women's faces (P17-40, 2027-01-02).** The game's own earlier `faces/woman`, `faces/elder` and `faces/scout` at full detail (commit `f15fb59`), drawn by `tools/stonebridge-art/pipeline/render_records.js`, reshaped and repainted in code by `womens_faces.py` with `brush.py`, and traced again. No new outside picture was used. Each record also holds its `eyes` and `lips` apart, its `irises`, and its `lobes` (where earrings hang, on the portrait plane).

The non-reference faces are isolated, traced painted studies. Their calibration anchors are in `runtime/stonebridge-portrait-rig.js`. An explicit Portrait face option is available for the five named role studies. The four additional masculine studies are selected by shape when the portrait face is set to Match Classic Tempera V02.

## Modular faces (P14-09 pilot)

Head plates and interchangeable parts, each under the appearance contract's id. Made by `tools/stonebridge-art/pipeline/modular_face.py` from the offline sources in `art-work/p14-09/` (`modular-face/oval-base-clean.png`, donor A `faces/valedorn-woman.png`, donors B to E `modular-face/oval-feature-donor-b.png` to `-e.png`, the man's `man-base-clean.png`, `man-donor-a.png`, `man-donor-b.png`, the old heads and their donors; ChatGPT ImageGen, 2026-12-14 and 2026-12-17; checksums in `tools/stonebridge-art/pipeline/P14-09-SOURCES.md`).

| Record | From | Purpose |
| --- | --- | --- |
| `heads/oval` | the clean plate | The oval head with its eyes, brows, nose and mouth cleared. |
| `heads/man` | the man's clean plate (`modular-face/man-base-clean.png`) | The man's head, at the oval's scale and on its lines; only his neck ends lower. |
| `heads/old-woman`, `heads/old-man` | `old-woman-base-clean.png`, `old-man-base-clean.png` | The woman and the man at about 65: lined brow, hollow cheeks, lined neck. |
| `heads/square` | the clean plate, fitted | The contract's `square` shape: the same plate with a square jaw (a smooth warp of the lower face's sides, `SQUARE` in the script). Nothing within the face's middle moves, so every part keeps one placement on both plates. |
| `eyes/almond`, `eyes/hooded`, `eyes/downturned`, `eyes/round`, `eyes/wide` | donors A to E | Both eyes with lids, lashes, sockets and brows. |
| `nose/straight`, `nose/broad`, `nose/long`, `nose/button`, `nose/arched` | donors A to D, and donor E repainted with an arch (`oval-feature-donor-e-arched.png`) | Bridge, tip and alae. |
| `mouth/natural`, `mouth/thin`, `mouth/wide`, `mouth/full`, `mouth/narrow` | donors A to E | Both lips and their corners. |
| `eyes/man-almond`, `nose/man-straight`, `mouth/man-natural` | the man's donor A | The man's own parts. |
| `eyes/man-hooded`, `nose/man-broad`, `mouth/man-thin` | the man's donor B | The man's second set. |
| `nose/man-long` | donor C | The long nose blended into the man's skin. |
| `old-woman-<id>` | `old-woman-donor-a.png`, `-b.png` | Her own old features: almond and hooded eyes, straight and broad noses, natural and thin mouths. |
| `old-man-<id>` | `old-man-donor-a.png`, `-b.png` | His, the same ids. |

Each part is the donor's paint blended into the plate's skin at its edge (a harmonic correction), traced in the plate's frame and scale: `placement` on the plate, `mask` and `feather` for the soft edge drawn in Canvas, and the eyes' `irises` (centre, radius, the upper lid's edge) for the eye colour. The rig uses them when `faces` is `'modular'` (the pilot page `tools/modular-faces.html`): a man's or a woman's plate, young or old (an elder, or grey hair), (the woman's own for a shape that has one; the jaw's warp gives the rest), and that base's parts for the eye, nose and mouth ids (another base's are named `<base>-<id>`); an id with no part takes the base's default part, shaped by the warp. Before tracing, every patch of one pigment smaller than the tracer's speckle size takes its neighbour's pigment, so nothing is dropped and no gap shows the record's dark base fill. The V02 figure draws the same ids (`G.v02.EYES`, `NOSES`, `LIPS`).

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
| `waves` | `hair/waves` (P14-09) | `long` |
| `double-braid` | `hair/double-braid` (P14-09) | `braid` |
| `bob` | `hair/bob` (P17-40) | `long` |
| `over-shoulder` | `hair/over-shoulder` (P17-40) | `long` |
| `low-knot` | `hair/low-knot` (P17-40) | `bun` |
| `wrapped-braid` | `hair/wrapped-braid` (P17-40) | `bun` |
| `bald` | No hair layer | `bald` |

**Source of the four women's styles (P17-40, 2027-01-02).** Strands of the game's own hair at full detail (commit `f15fb59`), put together and traced again by `tools/stonebridge-art/pipeline/womens_hair.py`: `bob` from `long`; `over-shoulder` from `tied` and `half-up`; `low-knot` from `tied` and `bun`; `wrapped-braid` from `tied` and `braid`. No new outside picture was used. The earrings, ribbon and comb are drawn in code (`js/art/portrait/rig.js`, `js/art/figures-v02.js`), not records.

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
- `circlet` (P14-09) is a lord's plain gold band with a green stone, worn like the crown over hair or another covering: a look with `crown: 'circlet'`.
- `hair/waves` and `gear/circlet` are made by `tools/stonebridge-art/pipeline/accessory.py` from `art-work/p14-09/` (ChatGPT ImageGen, 2026-12-14; checksums in `tools/stonebridge-art/pipeline/P14-09-SOURCES.md`).
- `hair/double-braid` and `gear/veil-circlet` (a lady's circlet over a linen veil, `crown: 'veil-circlet'`) by the same script, from pictures painted worn on the clean oval head (2026-12-18): the piece is what differs from the head, carried into the portrait plane through the oval's own bands, so it sits on the painted faces exactly.
- Every headwear item has front/profile/rear gameplay paths in `stonebridge-headgear.js`. The detail records reproduce the approved front art. Test every new dye against the same material and art level.

## Full detail and shipped detail (P17-31)

The records here are written by `node scripts/lighten-vectors.js` at the detail a portrait can show: the same shapes, colours and order, with outlines within 0.35 px of the traced ones on a half-pixel grid, and specks under 1.5 px left out. `reference/hero` keeps only the shapes the short hair's clip lets through, so it no longer draws the whole face.

The full traces are in git at commit `f15fb59` (9.26.0): `git show f15fb59:art/vectors/<group>/<id>.json`. The script always starts from them. Never edit a record by hand. For a new study: commit its full trace, name that commit in the script's `FROM`, run the script, then `node scripts/make-vector-index.js`, and compare with `node scripts/portrait-compare.js f15fb59 .`.

## Record format

Each file has source `width` and `height`, an SVG-command `silhouette` string, and two arrays of `[colour, path]` in painting order. The portrait uses them as Canvas `Path2D` descriptions. From P14-09 the paths in those arrays (and `mask`) are written as steps from the last point, each shape starting at an absolute `M`; the silhouettes stay absolute, for the figures' own path reader. `pipeline/compact_paths.py` does this for every record `write_study` writes. Hair, beard and headwear generally carry `placement: [x,y,width,height]` in the shared portrait plane. Some also have `frame`, `id`, colour or band metadata. Beard records include `spriteSilhouette`, `spriteWidth` and `spriteHeight`. Source face landmark fits and skin reference values stay in the rig. The builder derives an ID index and the initial sprite-only data from this catalogue.
