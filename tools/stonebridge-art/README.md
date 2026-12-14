# Stonebridge art lab

Phase 14 reference branch. The lab runs Crownless's actual Stonebridge town and figures with the approved art choices from the hosted workshop. It is built against `a5123977b7c835c658d6a6a2fe6b9b123f0b91b3` (Crownless 7.6.0). The default game page does not load this lab.

## Run it

From the repository root, use Python 3.10+ and a new output directory. The lab has no Python or Node dependencies at runtime.

```sh
lab="$(mktemp -d)"
python3 tools/stonebridge-art/build.py --output "$lab/site"
python3 -m http.server 8124 --bind 127.0.0.1 --directory "$lab/site"
```

**From 7.8.0 the game carries the painted figures itself (P14-02), so the lab's hooks match an older engine:** build it against 7.7.0, with the records taken from `art/vectors/` (P14-06):

```sh
git archive 83b8b61 js data packs style.css index.html | tar -x -C "$lab/engine"   # mkdir "$lab/engine" first
python3 tools/stonebridge-art/build.py --engine "$lab/engine" --output "$lab/site"
```

Open [the Stonebridge lab](http://127.0.0.1:8124/). Use HTTP because the portrait loader fetches same-origin vector records. The output is disposable. Stop the server with Ctrl+C. Build into a fresh output directory each time. Use `--engine /path/to/checkout` to try a different game revision. If a checked hook moves, the builder stops and identifies the relevant engine file.

## Try these routes

- In the street, toggle **Figures** and **Setting** independently. Get closer with page zoom, reset with **100%**, and use **Pan** for the enlarged page. Compare the paving, roofs, timber, stalls and trees in the same scene.
- Open **Characters**. **Side by side** shows V02 and the painted menu portrait of the same appearance. **Full figure** and **Sprite close-up** also let you use Original. Rotate and animate the gameplay sprite. The painted portrait always faces front.
- Enter seed **9728740** and press **Generate** to reproduce the braided crown and goatee case. It is intended to be the same braid shape in both renderers. Change eye, nose and mouth shape without changing the seed.
- Pick a fair complexion, straight fringe, blond hair, and stubble. Try black and silver with the same face and compare hair and facial hair. The stubble should remain legible across skin tones.
- Try **Headwear** in the workshop. The dropdown is for inspecting the selected accessory in the previews. **Preview Party headwear** shows the portrait in the hero's actual gear or the lab's Party fallback.
- Press **Use as my hero** from Side by side. Check Party and Appearance, return to the street, and talk to Hilde at the inn or Elder Maren. Hilde's hair is visible in both contexts. Maren wears her coif in V02, including in dialogue, where the ear silhouettes sit beneath the cloth.
- Open **Face study** for the fixed, auburn-haired portrait used to judge the dynamic artwork. Use **Save comparison PNG** in the workshop for fresh review material.

The sample campaign is created in memory on a clean Stonebridge fixture. **Reset demo** resets that campaign and the temporary appearance. The local server's dedicated port also keeps device settings and content-pack selection separate from a game served on another origin. Using the reference page does not migrate real saves.

## Team references

- [Graphics handoff](GRAPHICS-HANDOFF.md) covers the design rationale, feedback, integration hooks, data and caches, rollout, and acceptance.
- [Art production pipeline](pipeline/README.md) covers cutouts, tracing, matching sprite shapes, fitting layered portraits, and art review.
- [Vector catalogue and provenance](../../art/vectors/CATALOGUE.md) names the included records and where their silhouettes or painted layers come from.
- `runtime/` holds the readable demo and painters. `engine_adapter.py` is the exact set of changes applied to the generated engine copy. `build.py` assembles an inspectable static site with no hosted template dependency.
- `tests/browser.cjs` exercises both viewport sizes and the shared-look path. Run `npm ci`, `npx playwright install chromium`, then `node tools/stonebridge-art/tests/browser.cjs http://127.0.0.1:8124` while the lab is served.
