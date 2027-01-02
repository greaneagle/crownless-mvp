"""P17-40: four more hairstyles, made from strands the game already has.

Each is put together in the portrait plane from the full traces at commit f15fb59 (render_records.js draws them),
then traced again. No outside picture is used.

  python tools/stonebridge-art/pipeline/womens_hair.py SOURCES art/vectors/hair [--only id] [--look DIR]
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from brush import P, Warp, curve, load, over
from format_study import write_study
from modular_face import layers_of
from trace_study import trace


def cut(img, pts):
    """What lies inside a closed line of plane points."""
    m = np.zeros(img.shape[:2], np.uint8)
    line = curve(list(pts) + [pts[0]], 24)
    cv2.fillPoly(m, [np.array([P(x, y) for x, y in line], np.int32)], 255)
    return img * (cv2.GaussianBlur(m, (0, 0), 1)[..., None].astype(np.float32) / 255)


def placed(img, at, to, scale=(1, 1), turn=0):
    """A piece moved so that the plane point `at` lands on `to`, scaled and turned (degrees) round it."""
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    m = np.array([[c * scale[0], -s * scale[1]], [s * scale[0], c * scale[1]]])
    a, b = np.array(P(*at)), np.array(P(*to))
    return cv2.warpAffine(img, np.column_stack([m, b - m @ a]).astype(np.float32), img.shape[1::-1], flags=cv2.INTER_AREA)


def mirrored(img):
    """Left for right about the face's middle (355)."""
    m = np.array([[-1, 0, 2 * P(355, 0)[0]], [0, 1, 0]], np.float32)
    return cv2.warpAffine(img, m, img.shape[1::-1])


def cap(src):
    """Hair drawn back over the head, its tail cut away behind the ear."""
    f = load(src / 'tied.png')
    return cut(f, [(-60, -60), (800, -60), (800, 380), (660, 462), (610, 462), (572, 452), (545, 462), (500, 440), (440, 560), (-60, 620)])


def bob(src):
    f = mirrored(load(src / 'long.png'))
    w = Warp()
    w.tall([-120, 230, 420, 790, 1030], [-120, 230, 395, 668, 900])
    for s in (-1, 1):
        w.shift(355 + s * 240, 650, -s * 34, -6, 190, 210)   # the ends turn in under the jaw
        w.shift(355 + s * 262, 480, s * 10, 0, 120, 150)
    return w(f)


def over_shoulder(src):
    lock = cut(load(src / 'half-up.png'), [(560, 330), (720, 300), (760, 600), (740, 930), (440, 930), (440, 640), (490, 500), (530, 420)])
    lock = placed(lock, (560, 330), (566, 356), (1.06, .98), 2)
    return over(lock, cap(src))


def low_knot(src):
    knot = cut(load(src / 'bun.png'), [(232, 20), (262, -40), (370, -50), (462, -6), (476, 50), (440, 74), (350, 66), (262, 78), (236, 56)])
    # Two turns of it, back to back, make the knot round.
    low = placed(knot, (350, 62), (596, 650), (.72, .94), 205)
    high = placed(knot, (350, 62), (596, 654), (.72, 1.0), 25)
    # It sits at the nape: the jaw hides its near edge.
    seen = cut(over(low, high), [(566, 540), (556, 610), (540, 680), (516, 760), (760, 780), (760, 540)])
    return over(seen, cap(src))


def wrapped_braid(src):
    """A braid laid over the crown from ear to ear: the plait's own stretch, bent along a line."""
    img = load(src / 'braid.png')
    top, bottom, wide = 500, 648, 41   # one turn of the plait, which narrows as it hangs; its half width on the head
    line = curve([(108, 372), (104, 268), (150, 158), (246, 84), (355, 60), (466, 84), (562, 158), (610, 268), (606, 372)], 60)
    step = np.hypot(*np.diff(line, axis=0).T)
    length = np.concatenate([[0], np.cumsum(step)])
    h, w = img.shape[:2]
    xs, ys = (np.mgrid[0:w, 0:h].astype(np.float32).transpose(0, 2, 1) / 2 - 120)
    # The nearest point of the line: how far along it, and how far to its side.
    from scipy.spatial import cKDTree
    dist, k = cKDTree(line).query(np.stack([xs.ravel(), ys.ravel()], 1), distance_upper_bound=90)
    good = np.isfinite(dist)
    i = k[good]
    tangent = np.gradient(line, axis=0)[i]
    tangent /= np.hypot(*tangent.T)[:, None]
    d = np.stack([xs.ravel()[good], ys.ravel()[good]], 1) - line[i]
    side = d[:, 0] * tangent[:, 1] - d[:, 1] * tangent[:, 0]
    along = length[i] + (d * tangent).sum(1)
    total = length[-1]
    thin = np.clip(np.minimum(along, total - along) / 90, 0, 1) ** .5 * .35 + .65
    run = bottom - top
    t = (along / (run * .74)) % 1
    sy = top + t * run
    middle, half = 586 + (568 - 586) * t, 73 + (52 - 73) * t
    across = side / (wide * thin)
    sx = middle + across * half
    inside = (np.abs(across) < 1.04) & (along > 0) & (along < total)
    maps = np.full((2, h * w), -1, np.float32)
    maps[0, np.nonzero(good)[0][inside]] = (sx[inside] + 120) * 2
    maps[1, np.nonzero(good)[0][inside]] = (sy[inside] + 120) * 2
    out = cv2.remap(img, maps[0].reshape(h, w), maps[1].reshape(h, w), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    return over(cap(src), out)


STYLES = {'bob': bob, 'over-shoulder': over_shoulder, 'low-knot': low_knot, 'wrapped-braid': wrapped_braid}
COLOURS = 48


def record(job):
    name, src, out, look = job
    f = STYLES[name](Path(src))
    solid = f[..., 3] > 135
    ys, xs = np.nonzero(solid)
    x0, y0, x1, y1 = xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5
    f = f[y0:y1, x0:x1]
    if look:
        rgb = np.clip(f[..., :3] + np.array((222, 226, 216)) * (1 - f[..., 3:] / 255), 0, 255).astype(np.uint8)
        Image.fromarray(rgb).save(Path(look) / f'{name}.png')
        return name, 0
    k = min(516 / f.shape[1], 600 / f.shape[0])
    f = cv2.resize(f, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    alpha = np.clip(f[..., 3], 0, 255)
    rgba = np.dstack([np.clip(f[..., :3] * 255 / np.maximum(alpha, 1)[..., None], 0, 255), alpha]).astype(np.uint8)
    solid = alpha > 115
    under, detail = layers_of(rgba, solid, COLOURS, 8, 7, 5)
    at = [round(x0 / 2 - 120), round(y0 / 2 - 120), round((x1 - x0) / 2), round((y1 - y0) / 2)]
    frame = [min(0, at[0]), min(42, at[1]), max(712, at[0] + at[2]), max(890, at[1] + at[3])]
    rec = {'width': f.shape[1], 'height': f.shape[0], 'silhouette': trace(solid, 8), 'placement': at, 'frame': frame,
           'underpaint': under, 'layers': detail}
    write_study(Path(out) / f'{name}.json', rec)
    return name, at, frame


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('sources', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--only', nargs='*', default=list(STYLES))
    parser.add_argument('--look', type=Path)
    args = parser.parse_args()
    if args.look:
        args.look.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as pool:
        for done in pool.map(record, [(n, args.sources, args.output, args.look) for n in args.only]):
            print(*done)


if __name__ == '__main__':
    main()
