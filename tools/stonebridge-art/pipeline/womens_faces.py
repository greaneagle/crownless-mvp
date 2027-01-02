"""P17-40: the women's faces, painted offline from the game's own full traces and traced again.

The owner's pick (2027-01-02): direction A (today's painting, eased) with C's narrower jaw, fuller lips and a
gentler brow. Each face below is one of the three older studies (woman, scout, elder at commit f15fb59),
reshaped and repainted with brush.py: no outside picture is used. First render the sources (render_records.js),
then:

  python tools/stonebridge-art/pipeline/womens_faces.py SOURCES art/vectors/faces [--only id] [--look DIR]

--look writes the paintings as PNGs for the eye, and traces nothing.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from format_study import write_study
from modular_face import layers_of
from trace_study import trace
from brush import Warp, area, brow, brush, curve, eye, glow, heal, lashes, load, mask, P, SS, sides, smooth_lines

SKIN = (225, 149, 98)   # the studies' midtone: the rig carries it to the look's skin
INK = (60, 31, 23)
SHADE = (160, 96, 66)
LIP = (184, 88, 74)
BLUSH = (216, 112, 82)
IRIS = (92, 72, 46)     # a middle tone: the rig gives it the look's eye colour
WHITE = (226, 212, 194)
BROWN, GREY = (84, 50, 33), (156, 108, 76)

# src: the study it starts from. jaw/cheek: widths; chin: where the chin (800) lands. eye: size; open: height; tilt:
# the outer corner's move; gap: the eyes' move out. nose: width, length. lips: height, width. brow: points from the middle
# out (distance, y, half thickness).
FACES = {
    'woman': dict(src='woman', jaw=.875, cheek=1.005, chin=772, eye=1.12, open=1, tilt=0, gap=0, nose=(.74, .96), lips=(1.55, .90),
                  brow=[(46, 367, 4.6), (80, 357, 5.0), (122, 349, 3.9), (152, 353, 2.4), (174, 365, .8)]),
    'roundWoman': dict(src='scout', jaw=1.01, cheek=1.10, chin=752, eye=1.17, open=3.5, tilt=1, gap=1, nose=(.70, .84), lips=(1.14, .86),
                       brow=[(48, 363, 4.2), (80, 352, 4.5), (118, 347, 3.8), (150, 353, 2.4), (170, 365, .8)], freckles=True, soft=.75),
    'taperedWoman': dict(src='woman', jaw=.825, cheek=1.02, chin=776, eye=1.15, open=2, tilt=-7, gap=0, nose=(.66, .94), lips=(1.78, .82),
                         brow=[(46, 362, 4.1), (80, 352, 4.5), (120, 344, 3.6), (152, 348, 2.2), (175, 361, .7)]),
    'squareWoman': dict(src='scout', jaw=1.075, cheek=1.035, chin=770, eye=1.06, open=-1, tilt=2, gap=2, nose=(.86, .98), lips=(1.12, 1.04),
                        brow=[(46, 366, 5.4), (82, 358, 5.6), (122, 353, 4.4), (152, 357, 2.7), (173, 367, .9)]),
    'longWoman': dict(src='woman', jaw=.865, cheek=.955, chin=798, eye=1.07, open=-1.5, tilt=3, gap=-3, nose=(.72, 1.13), lips=(1.34, .88),
                      brow=[(42, 363, 4.0), (78, 354, 4.3), (118, 346, 3.4), (150, 351, 2.1), (172, 363, .7)]),
    'chiseledWoman': dict(src='woman', jaw=.895, cheek=1.045, chin=785, eye=1.10, open=0, tilt=-9, gap=2, nose=(.80, 1.02), lips=(1.92, .96),
                          brow=[(46, 362, 5.0), (82, 351, 5.5), (124, 342, 4.3), (156, 347, 2.6), (177, 361, .9)], mole=(452, 604)),
    'scout': dict(src='scout', jaw=.90, cheek=.985, chin=784, eye=1.05, open=-2.5, tilt=2, gap=0, nose=(.82, 1.03), lips=(1.05, 1.0),
                  brow=[(45, 367, 4.8), (80, 359, 5.1), (120, 351, 4.0), (152, 356, 2.4), (174, 368, .8)], freckles=True, worn=True),
    'elder': dict(src='elder', jaw=.90, cheek=.985, chin=782, eye=1.05, open=-4, tilt=3, gap=0, nose=(.82, 1.0), lips=(1.24, .92),
                  brow=[(48, 364, 3.8), (82, 356, 4.1), (120, 349, 3.3), (150, 353, 2.0), (170, 364, .7)], old=True),
    'roundElder': dict(src='elder', jaw=.975, cheek=1.05, chin=768, eye=1.10, open=-3, tilt=6, gap=2, nose=(.86, .90), lips=(1.30, .84),
                       brow=[(50, 360, 3.6), (82, 350, 3.9), (118, 345, 3.1), (148, 351, 1.9), (168, 364, .7)], old=True, kind=True, soft=.45),
}


def shape(f, a):
    """The study in its new proportions."""
    w = Warp()
    j, c, chin = a['jaw'], a['cheek'], a['chin']
    w.width([0, 400, 520, 690, 770, 830, 940], [1, 1, c, j, j * .965, .82, .80])
    w.tall([0, 690, 800, 960], [0, 690, chin, 950])
    lift = (a['eye'] - 1) * 16 + a['open']
    for s in (-1, 1):
        # The socket opens, and the old brow thins to a strip that the new one covers.
        w.bands(355 + s * 104, 150, [290, 350, 389, 403, 416, 446, 478, 510], [290, 342, 362, 398 - lift, 413 - lift, 447 + lift, 479 + lift * .4, 510])
    w.both('scale', 100, 431, a['eye'], 1, 80, 60)
    nw, nl = a['nose']
    w.grow(355, 560, nw, .95, 75, 70)
    w.scale(355, 490, .84, 1, 45, 88)
    w.shift(355, 575, 0, (nl - 1) * 110, 120, 105)
    lh, lw = a['lips']
    w.grow(355, 642, lw, lh, 112, 48)
    return w(f)


def eyes_of(a):
    """The eye's upper and lower lines (distance from the middle, y), its iris (distance, y, radius)."""
    o, t, g = a['open'], a['tilt'], a['gap']
    k = (a['eye'] - 1.1) * 60
    up = [(45 + g, 437), (61 + g, 420), (84 + g, 403.5 - o), (109 + g, 397 - o), (138 + g + k * .5, 402 - o * .6 + t * .5), (165 + g + k, 416 + t)]
    lo = [(165 + g + k, 416 + t), (142 + g + k * .5, 432 + t * .4), (111 + g, 439 + o * .6), (79 + g, 440 + o * .4), (45 + g, 437)]
    r = 24 + k * .35 - (2 if a.get('old') else 0)
    return up, lo, (105 + g, 416, r)


def paint(name, sources):
    a = FACES[name]
    old, worn = a.get('old'), a.get('worn')
    f = load(Path(sources) / f"{a['src']}.png")
    if not old:
        heal(f, [(285, 232), (355, 222), (448, 228), (452, 262), (400, 292), (355, 298), (300, 290), (280, 262)], 9)
        smooth_lines(f, (190, 240, 530, 345), 5)
        if not a.get('freckles'):
            smooth_lines(f, (205, 455, 505, 552), 9)
    elif a.get('kind'):
        smooth_lines(f, (215, 560, 285, 745), 10)
        smooth_lines(f, (430, 560, 500, 745), 10)
    f = shape(f, a)
    for s in (-1, 1):
        # The old brow goes; the frown between the brows with it, but for the old.
        heal(f, sides([(34, 366), (40, 346), (90, 332), (140, 328), (186, 346), (190, 364), (150, 367), (110, 368), (70, 371)], s), 5)
        if not old:
            area(f, sides([(6, 388), (8, 336), (30, 326), (54, 338), (56, 362), (40, 384), (24, 398)], s), [v * (1 if s < 0 else .96) for v in SKIN], .8, 8)
        if a['src'] == 'scout':   # its lower lids sit lower than the new eye
            heal(f, sides([(38, 436), (70, 430), (112, 432), (172, 414), (184, 424), (160, 446), (114, 461), (66, 461), (42, 450)], s), 6)
        if a.get('soft'):         # a full cheek: the hollow filled, the light carried down it
            area(f, sides([(96, 500), (150, 486), (184, 520), (172, 600), (140, 668), (104, 690), (112, 610)], s), [v * (1 if s < 0 else .93) for v in SKIN], a['soft'], 16)
    up, lo, (ix, iy, r) = eyes_of(a)
    ink = tuple(v * 1.25 for v in INK) if old else INK
    for s in (-1, 1):
        glow(f, 355 + s * 108, 386, 74, 20, (236, 166, 118), .35 if not old else .2)
        eye(f, s, up, lo, IRIS, r, ix, iy, ink, SHADE, lash=2.9 if not old else 2.0, white=WHITE, shade=.5)
        if not old:
            lashes(f, s, up, ink, 5, 9 if not worn else 6)
        glow(f, 355 + s * 116, 528, 64, 44, BLUSH, .30 if not old else .18)
        # Gentle: the inner end lifts a little, so the brow never frowns by itself.
        pts = [(d, y - (0 if old else 5 * max(0, 1 - (d - 42) / 50)), w) for d, y, w in a['brow']]
        col = GREY if old else BROWN
        brush(f, sides([(d, y, w * .74) for d, y, w in pts], s), col, .8, soft=.9)
        brow(f, s, pts, col, .62, 42, seed=len(name) + 3, w=1.05)
    lips(f, a, ink)
    if a.get('mole'):
        x, y = a['mole']
        brush(f, [(x - .5, y, 2), (x + .5, y + .4, 2)], (96, 52, 38), .9)
    return f


def lip_line(a):
    lh, lw = a['lips']
    k, wd, my = lh / 1.5, 64 * lw, 642
    up = [(355 - wd, my), (331, my - 15 * k), (355, my - 11 * k), (379, my - 15 * k), (355 + wd, my)]
    lo = [(355 + wd, my), (384, my + 19 * k), (355, my + 25 * k), (326, my + 19 * k), (355 - wd, my)]
    return up, lo


def lips(f, a, ink):
    up, lo = lip_line(a)
    op = .30 if a.get('old') else .52
    area(f, up + lo[1:-1], LIP, op, soft=1.8)
    area(f, up, tuple(v * .62 for v in LIP), .22 if not a.get('old') else .1, soft=1.5)
    k = a['lips'][0] / 1.5
    brush(f, [(339, 642 + 11 * k, .4), (354, 642 + 13 * k, 2.2), (368, 642 + 11 * k, .4)], (246, 196, 168), .34, soft=1.5)
    return f


# The record's frame on the plane: x, y, width, height (the rig's STUDY: width 534, straight bands from 79 to 884).
FRAME = (88, 79, 534, 805)
NATIVE = (484, 730)
COLOURS = 56


def record(job):
    name, sources, out = job
    a = FACES[name]
    f = paint(name, sources)
    x, y, w, h = FRAME
    x0, y0 = (x + 120) * 2, (y + 120) * 2
    small = cv2.resize(f[y0:y0 + 2 * h, x0:x0 + 2 * w], NATIVE, interpolation=cv2.INTER_AREA)
    alpha = np.clip(small[..., 3], 0, 255)
    rgb = np.clip(small[..., :3] * 255 / np.maximum(alpha, 1)[..., None], 0, 255)
    rgba = np.dstack([rgb, alpha]).astype(np.uint8)
    solid = alpha > 115
    k = NATIVE[0] / w
    native = lambda px, py: [round((px - x) * k, 1), round((py - y) * k, 1)]

    def region(outlines, grow):
        m = np.zeros(solid.shape, np.uint8)
        for line in outlines:
            pts = np.array([native(px, py) for px, py in curve(line)[:, :2]])
            cv2.fillPoly(m, [np.round(pts * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
        return (cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=grow) if grow else m) > 0

    up, lo, (ix, iy, r) = eyes_of(a)
    detail = layers_of(rgba, solid, COLOURS, 5, 5, 10)[1]
    # The underpaint shows through by a tenth: broad patches do, at half the bytes.
    broad = np.dstack([cv2.GaussianBlur(rgba[..., :3], (0, 0), 1.6), rgba[..., 3]])
    under = layers_of(broad, solid, 12, 6, 6, 80)[1]
    opening = region([sides(up + lo[1:-1], s) for s in (-1, 1)], 0)
    mouth = region([lip_line(a)[0] + lip_line(a)[1][1:-1]], 0)
    lid = min(p[1] for p in up) + 2.5
    rec = {
        'width': NATIVE[0], 'height': NATIVE[1], 'silhouette': trace(solid, 8),
        'irises': [[*native(355 + s * ix - s * 1.5, iy), round(r * k, 1), native(0, lid)[1], 1] for s in (-1, 1)],
        # Where the ears' lobes hang, on the plane: for earrings.
        'lobes': [[round(355 + s * 199 * np.interp(576, [520, 690], [a['cheek'], a['jaw']])), 578] for s in (-1, 1)],
        # The eyes and the lips once more by themselves: the rig gives them their own colour on every skin.
        'eyes': layers_of(rgba, opening, 14, 2, 2)[1], 'lips': layers_of(rgba, mouth, 8, 3, 3)[1],
        'underpaint': under, 'layers': detail,
    }
    write_study(Path(out) / f'{name}.json', rec)
    return name, (Path(out) / f'{name}.json').stat().st_size


def look(job):
    name, sources, out = job
    f = paint(name, sources)
    rgb = np.clip(f[..., :3] + np.array((25, 45, 70)) * (1 - f[..., 3:] / 255), 0, 255).astype(np.uint8)
    Image.fromarray(rgb[380:2000, 400:1500]).save(Path(out) / f'{name}.png')
    return name


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('sources', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--only', nargs='*', default=list(FACES))
    parser.add_argument('--look', type=Path)
    args = parser.parse_args()
    if args.look:
        args.look.mkdir(parents=True, exist_ok=True)
        with ProcessPoolExecutor(5) as pool:
            list(pool.map(look, [(n, args.sources, args.look) for n in args.only]))
        return
    with ProcessPoolExecutor(5) as pool:
        for name, size in pool.map(record, [(n, args.sources, args.output) for n in args.only]):
            print(name, size)


if __name__ == '__main__':
    main()
