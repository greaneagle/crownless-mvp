# From approved study to Canvas

The conversation established a repeatable workflow. Generate and review one paint treatment first. Split it into layers and convert the accepted studies into shapes the Crownless renderer can combine. Leave the source cutouts and proof images in an art working directory. Commit the paths, fitting metadata and code.

## 1. Art direction and approval

Use the fixed Face study as the style anchor. The target is a painted medieval-fantasy portrait with natural bones, strong readable eyes and nose, a restrained outline, and neighbouring hair masses picked out by directional light. The study should read at a Party portrait's small size as well as at zoom.

Use a neutral front view on a transparent ground. Collect clean edges and the whole object. Avoid a camera tilt and props at the cutout boundary. Keep the light consistent with the fixed hero study. Record the approved reference, the variant ID, the source file checksum, and who approved it in the local working notes. Compare approved previews against the matching V02 silhouette before vectorizing.

| Study kind | Starting brief |
| --- | --- |
| Face and neck | An isolated bare face, front-facing, hairline clear, full jaw and short neck, relaxed natural expression. More than one real skull/face silhouette for each presentation. Do not bake default hair, eyebrows that read angry at rest, beard or clothes into a new base study. |
| Hair | A self-contained front hairstyle on a transparent opening. Provide enough forehead and temple clearance for the face to change below it. Show a natural falloff from light to shadow. For a braid, identify exactly where the braid runs. Produce individual cuts at similar apparent scale, preferably a single cutout or a clean grid. |
| Beard | A front jaw piece and separate upper-lip piece with an open mouth and no skin or painted background. Preserve a clear silhouette for gameplay. Good short/full/goatee/forked variants read differently even without strand texture. Make the dark, mid and light hair masses legible enough to recolour. |
| Headwear | A front-only fitted piece with its face opening on transparency. Keep ears occluded for fitted linen wraps. Give steel rim, holes, fastenings and plume separate material readability. Design the small sprite based on the same headwear silhouette. |
| Environment | Use a concept to approve the value hierarchy and placements. Rebuild the scene as seeded roofs, material strokes, trim, pavers, stains and props inside the existing renderer's geometry. |

For a sheet, `split_sheet.py` extracts the largest alpha component from each equally spaced cell. It assumes the accepted cutouts already have transparent backgrounds. Use `-` for unused cells. Manually check long braids, neck edges and disconnected plume or cloth pieces after cropping. A disconnected piece far from the main body may need a manually fitted crop.

## 2. Trace the approved art

The offline tool needs Python 3.10+, Pillow, NumPy, SciPy, and the system Potrace shared library. On Debian/Ubuntu the library package is `libpotrace0`. Use a separate environment for the art tools. The game and scene build require none of these tracing dependencies.

```sh
lab=tools/stonebridge-art
python3 -m pip install -r "$lab/pipeline/requirements.txt"
python3 "$lab/pipeline/split_sheet.py" art-work/beard-sheet.png art-work/beards short full goatee forked
python3 "$lab/pipeline/trace_study.py" beard art-work/beards/goatee.png art-work/goatee.trace.json
python3 "$lab/pipeline/fit_study.py" art-work/goatee.trace.json "$lab/../../art/vectors/beard/goatee.json" art-work/goatee.fitted.json
```

The example extraction assumes two columns and four visually separated studies. For a known source cutout, start at `trace_study.py`. The tracer crops to the alpha bounds, carries nearby opaque colour into the cutout edge before filtering, quantizes a broad underpaint and detailed pigment passes, then traces separate masks with Potrace. The coarse fill limits gaps between later details. Beard mode emits a simplified front mask at sprite scale. The included trace and fitting tools reproduced the checked-in goatee record field for field from the approved local cutout `goatee-gear-source.png`.

Without the Potrace library (Windows has none by default), `trace_study.py` traces with OpenCV instead: pixel-edge contours, simplified, as quadratic curves. `modular_face.py` builds the P14-09 modular head and its parts (see `P14-09-MODULAR-FACES.md`), and `accessory.py` the waves and the circlet.

Every record is written in the short form: `write_study` passes it through `compact_paths.py`, which writes each point as a step from the last one, in whole tenths, and checks that the points are the same ones.

Supported trace profiles are `face`, `hair`, `beard`, `gear`, and `reference`. The already accepted fixed hero includes a hand-drawn front hair clip. Retracing a new reference portrait does not produce that clip or exact historical paint parameters. Use the checked-in record to reproduce the current fixed hero.

## 3. Fit it and compare both art levels

- Use an existing JSON record as a fitting template or supply `fit_study.py --placement X Y WIDTH HEIGHT`. The shared coordinates are 712 × 912, with eyes around y=425 and mouth around y=645. Placement scale depends on the traced image's own width and height. For hair, recalculate the crop frame so a long braid remains visible.
- Fit a new face by adding its measured source landmarks and midtone to `stonebridge-portrait-rig.js`. Preserve the centre of the eyes and position of nose, mouth and jaw. Fit one neutral face first, then test the deformations.
- Fit beard layers separately at the jaw and upper lip. Start with `beard/goatee.json` for the chin and `beard/lip-goatee.json` for its lip. Adjust the placement prior to tweaking pigment. Make sure a scowl or pout carries the beard and that the sprite still shows the lip line.
- Fit headwear to the head through its opening. Run a front, profile and rear pass using the same catalogue ID for gameplay. For coif and kerchief, test the ear mask with different face widths. For a tall or otherwise distorted hood, compare part-by-part vertical bands before changing the fit of the complete silhouette.
- Derive a luminance ramp from the accepted hair swatch. Try blond, black, silver and auburn, each on at least two skin tones. Bright trim can survive a dark swatch, but it should not tint black hair brown. Beards may use slightly different contrast at the skin edge, while keeping compatible undertones.
- Replace a record only after seeing the candidate in the lab. Keep the fixture seed and colour held constant for review. In V02 compare Front, Right, Back and Left in the workshop. In the portrait review minimum menu size first and zoom next. Save a comparison from the workshop to the local review folder.

Most new painted assets require a corresponding sprite, cache-key review, fallback, and check in a real menu. A traced study alone is not a customisation option. Read [the catalogue](../../../art/vectors/CATALOGUE.md) for what is currently paired and which hairstyles are drawn directly in code.
