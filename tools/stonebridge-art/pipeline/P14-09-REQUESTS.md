# P14-09 · Study requests for the image maker

> **Updated face direction.** The next request is the first section below. Follow the [modular-face addendum](P14-09-MODULAR-FACES.md) for the pilot and pause the full-face culture queue below. The hair and headwear requests still apply.

## The next request (2026-12-17): eight pictures for the modular faces

This replaces the 18 faces further down. `hair/waves` and `gear/circlet` are done; `gear/veil-circlet` and `hair/double-braid` are still welcome, after these.

**Why.** With the parts we have, the painted faces can change, but they all read as the same young woman. Bending the parts covers round and wide-set eyes and every mouth well enough. It does not cover a long, arched or button nose, downturned eyes, a man's face, or age.

**Send the first three, then stop.** Claude fits them and shows them before the rest is painted. _(1 to 3 arrived and are fitted, 2026-12-17. The owner approved the result, and 4 to 8 arrived and are fitted too, 2026-12-17. Nothing is waiting.)_

| # | File under `art-work/p14-09/modular-face/` | What |
|---|---|---|
| 1 | `man-base-clean.png` | A man's bare head: heavier brow ridge, wider jaw and chin, thicker short neck. Skin only: the eye, brow, nose and mouth areas cleared, as in `oval-base-clean.png`. |
| 2 | `man-donor-a.png` | The same man with his features: almond eyes under heavier, level brows, a straight nose, natural closed lips. |
| 3 | `oval-feature-donor-c.png` | The oval woman's head with **downturned eyes** (outer corners clearly lower), a **long nose** (the tip well lower than in donor A) and a wide mouth. |
| 4 | `man-donor-b.png` | The man with hooded eyes, a broad nose and thin lips. |
| 5 | `oval-feature-donor-d.png` | The oval head with round open eyes, a small **button nose** (short, round tip) and full lips. |
| 6 | `oval-feature-donor-e.png` | The oval head with wide-set eyes, an **arched nose** (a visible bend in the bridge, lit from the side) and a narrow mouth. |
| 7 | `old-woman-base-clean.png` | The oval head at about 65: lined brow, hollow cheeks, a softer jaw. The feature areas cleared as in 1. |
| 8 | `old-man-base-clean.png` | The man's head at about 65, the same way. |

**For all eight:**
- Edit from the existing pictures, so the head does not move: 3, 5, 6 and 7 from `oval-base-clean.png`, 2, 4 and 8 from number 1. Keep 1278 x 1230 px, the same scale, and a transparent background. Claude can correct a small shift, not a different head.
- The eyes' line, the nose's root and the mouth's line stay at the heights they have in `faces/valedorn-woman.png`, except where the nose itself is longer or shorter.
- The same soft paint as `oval-base-clean.png` and the same light from the upper left. No ink outlines: the older studies have them, and their features do not mix with this plate.
- The same warm medium skin. The game recolours it.
- A straight front view, a relaxed closed mouth, level brows. No hair, beard, stubble, scars, moles or clothes.
- Add each file to `modular-face/SOURCES.md` with its tool, prompt, date and SHA-256.

**What it costs.** See the budget table in `docs/changes/p14-09.md`: all eight fit.

_Written 2026-12-14 by Claude on `claude/p14-09-studies`. The owner chose this split: an agent with an image tool (ChatGPT/Codex, who made the handoff's studies) paints the images; Claude traces, fits and wires them into the game._

## What the game already has

All troop helmets and caps are covered: `cap`, `nasal`, `great`, `hood`, `kettle`, `crest`, `spangen`, `furhat`, `kerchief`, `sallet`, `brim`, `bascinet`, `plumed`, `coif`, and the `crown`. Twelve hairstyles and six beards are traced. Nine face studies exist: seven men, `woman` and `scout`. So every woman in the game shares two faces, and every old woman shares `elder`.

## What is needed: 22 images

### Faces (18)

One man and one woman for each of the seven name cultures, then four by age. The cultures are invented; give each pair its own bone structure, not a skin colour.

| File | Who | Build of the face |
|---|---|---|
| `faces/valedorn-man.png` | Valedorn, 30s | Square jaw, straight strong nose, level brows |
| `faces/valedorn-woman.png` | Valedorn, 30s | Oval, high cheekbones, straight nose |
| `faces/aurelian-man.png` | Aurelian, 40s | Long face, aquiline nose, deep nasolabial lines |
| `faces/aurelian-woman.png` | Aurelian, 30s | Long oval, strong brow ridge, aquiline nose |
| `faces/hrothmark-man.png` | Hrothmark, 30s | Broad face, heavy brow, wide jaw, broad nose |
| `faces/hrothmark-woman.png` | Hrothmark, 30s | Broad cheekbones, strong square jaw |
| `faces/vessaro-man.png` | Vessaro, 30s | Narrow face, long thin nose, hollow cheeks |
| `faces/vessaro-woman.png` | Vessaro, 20s | Heart-shaped, large eyes, small chin |
| `faces/ostrand-man.png` | Ostrand, 40s | Long face, deep-set eyes, high hard cheekbones |
| `faces/ostrand-woman.png` | Ostrand, 30s | Long narrow face, deep-set eyes, thin lips |
| `faces/saltreach-man.png` | Saltreach, 40s | Round face, full cheeks, sun creases at the eyes |
| `faces/saltreach-woman.png` | Saltreach, 30s | Round face, full cheeks, small nose |
| `faces/border-man.png` | Border, 30s | Lean and hard, once-broken nose, tapered jaw |
| `faces/border-woman.png` | Border, 30s | Angular, tapered jaw, sharp cheekbones |
| `faces/young-man.png` | Any, about 18 | Soft jaw, smooth skin, no lines |
| `faces/young-woman.png` | Any, about 18 | Soft round cheeks, smooth skin |
| `faces/old-man.png` | Any, about 65 | Lined, thinner face, sagging jaw (not the battered `veteran`) |
| `faces/old-woman.png` | Any, about 65 | Lined, hollowed cheeks (a second to `elder`) |

For every face:
- A bare head seen straight from the front, no tilt, eyes looking at the viewer.
- **No hair at all, no eyebrows that read angry, no beard or stubble, no clothes, no jewellery.** The hairline must be clear: the game lays its own hair and headwear over it. Paint the scalp as skin, as the existing `faces/*` studies do.
- Both ears visible. Full jaw. A short neck, cut off just below the jaw (the owner wants short necks).
- Neutral, relaxed expression, mouth closed. The game moves the brows, eyes and mouth itself.
- **The same warm medium skin on every face** (a midtone near `#e5935f`, like the existing studies). The game recolours skin to the player's complexion. Do not paint other skin tones.
- Soft light from the upper left, the same as the existing studies.

### Headwear (2)

| File | What |
|---|---|
| `gear/circlet.png` | A lord's circlet: a plain gold band with a small set stone at the front, worn across the brow. Thinner and plainer than the `crown`. |
| `gear/veil-circlet.png` | A lady's circlet over a light linen veil that falls behind and covers the ears. |

For headwear: the piece alone, straight from the front, with the face opening empty (transparent), as if worn on an invisible head. No head, hair or face.

### Hair (2)

| File | What |
|---|---|
| `hair/waves.png` | Shoulder-length loose waves, parted in the middle. Today drawn as plain curves in code. |
| `hair/double-braid.png` | Two braids, one falling in front of each shoulder, parted in the middle. Today drawn as plain curves in code. |

For hair: the hairstyle alone, straight from the front, with the face area empty (transparent). Leave clear room at the forehead and temples. **A medium brown**, with clear light, middle and dark masses: the game recolours it to the player's hair colour from its brightness. Show the full length of each braid.

## How every image is made

- **Style:** match the handoff's own painted studies (`art/vectors/*`, seen in the lab at `tools/stonebridge-art/`): painted medieval-fantasy portrait, natural bones, strong readable eyes and nose, a restrained outline. It must read at a small Party portrait size.
- **PNG with a transparent background**, one subject per file, the whole subject inside the frame with a small margin and nothing cut off at the edge. At least 1024 px on the long side.
- No text, frame, signature or props.

## Where to put them, and what not to do

- Save the files under `D:\Crownless-MVP\crownless-mvp\art-work\p14-09\` in the folders named above (`faces/`, `gear/`, `hair/`). `art-work/` is ignored by git: these images stay on this machine and are never committed (D-P14a).
- Add `art-work\p14-09\SOURCES.md`: for each file, the tool and model used, the prompt, the date, and its SHA-256.
- Do not change any file in the repository and do not commit. Claude traces the images into vector records on its branch.

## Order

1. **A test batch first:** `faces/valedorn-woman.png`, `gear/circlet.png` and `hair/waves.png`. Claude traces and fits them and shows them in the lab, so the owner can judge the style before the rest is made.
2. Then the other 19.
