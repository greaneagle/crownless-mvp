"""P14-09: clean head plates and interchangeable facial features, traced into Canvas vector records.

Inputs (offline, art-work/p14-09/): the clean plates (an oval woman, a man) and feature donors painted on them.
1. Register each donor onto its plate (an affine fit of the silhouettes).
2. For each feature group (eyes with brows, nose, mouth) cut an anatomical mask, shared by the donors,
   and blend the donor's paint into the plate across it (Poisson blending), so the skin at the mask's edge
   is the plate's own and the part sits on any plate of the same base without a seam.
3. Trace the plate and each part with the same native frame and scale. A part keeps its placement on the
   plate, its mask (for the soft edge drawn in Canvas) and, for the eyes, the irises' centres.

  python tools/stonebridge-art/pipeline/modular_face.py art-work/p14-09 art/vectors [--proof DIR]
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from format_study import write_study
from trace_study import paint_layers, trace

FRAME = (516, 730)  # the face profile's bounds: the same native size as the other face studies
FEATHER = 9  # source px: the soft edge each part is drawn with (Canvas shadowBlur at native scale)

# Each donor is registered onto the plate it was painted on. The ids are the appearance contract's.
PLATES = {'oval': 'modular-face/oval-base-clean.png', 'man': 'modular-face/man-base-clean.png',
          'old-woman': 'modular-face/old-woman-base-clean.png', 'old-man': 'modular-face/old-man-base-clean.png'}
DONORS = {
    'a': ('oval', 'faces/valedorn-woman.png'),
    'b': ('oval', 'modular-face/oval-feature-donor-b.png'),
    'c': ('oval', 'modular-face/oval-feature-donor-c.png'),
    'd': ('oval', 'modular-face/oval-feature-donor-d.png'),
    'e': ('oval', 'modular-face/oval-feature-donor-e.png'),
    'man-a': ('man', 'modular-face/man-donor-a.png'),
    'man-b': ('man', 'modular-face/man-donor-b.png'),
}
# A base's parts: group -> {id: donor}. The oval's are named by the id alone; another base's carry its
# name ('man-almond'), because a part's edge is the skin of the plate it was blended into. A base may
# borrow a donor painted on another plate (the man's long nose): the heads share their landmarks.
PARTS = {
    'oval': {
        'eyes': {'almond': 'a', 'hooded': 'b', 'downturned': 'c', 'round': 'd', 'wide': 'e'},
        'nose': {'straight': 'a', 'broad': 'b', 'long': 'c', 'button': 'd', 'arched': 'e'},
        'mouth': {'natural': 'a', 'thin': 'b', 'wide': 'c', 'full': 'd', 'narrow': 'e'},
    },
    'man': {
        'eyes': {'almond': 'man-a', 'hooded': 'man-b'},
        'nose': {'straight': 'man-a', 'broad': 'man-b', 'long': 'c'},
        'mouth': {'natural': 'man-a', 'thin': 'man-b'},
    },
    # The old heads take the young donors' parts, their wrinkles kept around them (AGED).
    'old-woman': {
        'eyes': {'almond': 'a', 'hooded': 'b', 'downturned': 'c'},
        'nose': {'straight': 'a', 'broad': 'b', 'long': 'c'},
        'mouth': {'natural': 'a', 'thin': 'b', 'wide': 'c'},
    },
    'old-man': {
        'eyes': {'almond': 'man-a', 'hooded': 'man-b'},
        'nose': {'straight': 'man-a', 'broad': 'man-b', 'long': 'c'},
        'mouth': {'natural': 'man-a', 'thin': 'man-b'},
    },
}
AGED = ('old-woman', 'old-man')
# Small corrections that put a donor's features on the shared lines (source px): y' = about + (y - about) *
# scale + shift. Donor C's eyes and mouth sit lower than the others', and its nose reached the lips of
# every other mouth; at 94% it still ends 25 px below donor A's.
ADJUST = {
    ('c', 'eyes'): (0, 1, -9),
    ('c', 'nose'): (560, 0.94, 0),
    ('c', 'mouth'): (0, 1, -20),
    ('d', 'eyes'): (0, 1, -12),
    ('d', 'mouth'): (0, 1, 10),
    ('e', 'eyes'): (0, 1, -10),
    ('man-b', 'mouth'): (0, 1, 22),
}


# P14-09 review: a second head shape, fitted from the clean plate (the contract's 'square'): the sides
# held straight from the cheekbones (y 775) down to a jaw angle (y 905), then a rounded corner into the
# neck (y 1040), at this half-width (source px). Nothing moves within 180 px of the face's centre line, so
# the eyes, nose and mouth keep their place and every part sits on both plates at one placement.
SQUARE = {'half': 294, 'top': 775, 'angle': 905, 'neck': 1040, 'centre': 633, 'keep': 180, 'ramp': 90}


def square_plate(plate):
    """The clean oval plate with a square jaw (a smooth outward warp of the lower face's sides)."""
    q = SQUARE
    h, w = plate.shape[:2]
    inside = plate[:, :, 3] > 0.5
    half = np.zeros(h)
    for y in range(h):
        row = np.nonzero(inside[y])[0]
        if len(row):
            half[y] = (row.max() - row.min()) / 2
    target = half.copy()
    neck = half[q['neck']]
    for y in range(q['top'], q['neck'] + 1):
        u = max(0, (y - q['angle']) / (q['neck'] - q['angle']))
        target[y] = max(half[y], neck + (q['half'] - neck) * np.sqrt(max(0, 1 - u * u)))
    push = cv2.GaussianBlur(np.clip(target - half, 0, None).reshape(-1, 1).astype(np.float32), (1, 0), sigmaX=0.1, sigmaY=10)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

    def ease(t):
        t = np.clip(t, 0, 1)
        return t * t * (3 - 2 * t)

    sx = xx.copy()
    for _ in range(4):  # the inverse map, by fixed-point steps (the field is smooth)
        d = sx - q['centre']
        sx = xx - np.sign(d) * push * ease((np.abs(d) - q['keep']) / q['ramp'])
    return cv2.remap(plate, sx, yy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def load(root, rel):
    return np.asarray(Image.open(root / rel).convert('RGBA')).astype(np.float32) / 255


def register(donor, plate):
    """The donor warped into the plate's pixels (affine, from the blurred silhouettes)."""
    s = cv2.GaussianBlur(donor[:, :, 3], (0, 0), 3)
    d = cv2.GaussianBlur(plate[:, :, 3], (0, 0), 3)
    warp = np.eye(2, 3, dtype=np.float32)
    _, warp = cv2.findTransformECC(d, s, warp, cv2.MOTION_AFFINE,
                                   (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
    h, w = plate.shape[:2]
    return cv2.warpAffine(donor, warp, (w, h), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP,
                          borderMode=cv2.BORDER_CONSTANT, borderValue=0), warp


def blob(points, size):
    """A smooth closed mask through control points (source px)."""
    pts = np.array(points, np.float32)
    # Chaikin twice for a soft anatomical outline.
    for _ in range(3):
        nxt = np.roll(pts, -1, 0)
        pts = np.concatenate([pts * 0.75 + nxt * 0.25, pts * 0.25 + nxt * 0.75], 1).reshape(-1, 2)
    m = np.zeros(size, np.uint8)
    cv2.fillPoly(m, [np.round(pts).astype(np.int32)], 255)
    return m


def masks(size):
    """The feature zones on the shared head (source px of the 1278 × 1230 plates).

    Eyes: each eye with its lids, lashes, the socket's shadow and the brow, clear of the bridge.
    Nose: the bridge below the inner corners to under the alae, wide enough for the broad nose.
    Mouth: both lips and their corners, clear of the nose.
    """
    eyes = np.maximum(
        blob([(338, 452), (420, 408), (540, 412), (608, 470), (612, 540), (590, 600), (470, 622), (360, 596), (318, 530)], size),
        blob([(940, 452), (858, 408), (738, 412), (670, 470), (666, 540), (688, 600), (808, 622), (918, 596), (960, 530)], size))
    nose = blob([(600, 560), (678, 560), (700, 640), (762, 690), (772, 750), (720, 786), (639, 792), (558, 786),
                 (506, 750), (516, 690), (578, 640)], size)
    mouth = blob([(486, 852), (548, 806), (639, 798), (730, 806), (792, 852), (744, 902), (639, 918), (534, 902)], size)
    return {'eyes': eyes, 'nose': nose, 'mouth': mouth}


def zone(zones, key, group):
    """The feature zone a donor's part is cut with: the shared one, or a wider one its paint needs."""
    size = zones[group].shape
    if (key, group) == ('c', 'mouth'):  # the wide mouth's corners
        return blob([(450, 852), (530, 806), (639, 798), (748, 806), (828, 852), (760, 902), (639, 922), (518, 902)], size)
    if (key, group) == ('d', 'mouth'):  # the full lips reach higher and lower
        return blob([(486, 852), (548, 792), (639, 784), (730, 792), (792, 852), (744, 912), (639, 934), (534, 912)], size)
    if (key, group) == ('man-b', 'nose'):  # the broad nose's alae
        return blob([(600, 560), (678, 560), (704, 640), (772, 690), (786, 750), (726, 788), (639, 794), (552, 788),
                     (492, 750), (506, 690), (574, 640)], size)
    if key in ('man-a', 'man-b') and group == 'eyes':  # the man's heavier, longer brows
        return np.maximum(
            blob([(314, 462), (410, 408), (540, 412), (612, 470), (616, 540), (590, 600), (470, 622), (352, 596), (300, 530)], size),
            blob([(964, 462), (868, 408), (738, 412), (666, 470), (662, 540), (688, 600), (808, 622), (926, 596), (978, 530)], size))
    return zones[group]


def adjusted(donor, key, group):
    """The donor with its group moved onto the shared lines (ADJUST)."""
    if (key, group) not in ADJUST:
        return donor
    about, scale, shift = ADJUST[key, group]
    h, w = donor.shape[:2]
    m = np.array([[1, 0, 0], [0, scale, about * (1 - scale) + shift]], np.float32)
    return cv2.warpAffine(donor, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def aged(painted, donor, plate, mask):
    """An old plate's wrinkles kept where the donor's part is plain skin: its fine detail (the plate less
    its blur) added back, fading out where the donor has its own structure (lids, brows, lips, nostrils)."""
    detail = plate[:, :, :3] - cv2.GaussianBlur(plate[:, :, :3], (0, 0), 7)
    grey = donor[:, :, :3].mean(2)
    mean = cv2.GaussianBlur(grey, (0, 0), 6)
    structure = np.sqrt(np.clip(cv2.GaussianBlur(grey * grey, (0, 0), 6) - mean * mean, 0, None))
    keep = np.clip(1 - (structure - 0.02) / 0.04, 0, 1)[..., None]
    # A little stronger than the plate's own: the young lids and lips around them read smoother still.
    out = painted + detail * keep * 1.4
    out[mask == 0] = plate[:, :, :3][mask == 0]
    return out


def blend(donor, plate, mask):
    """The donor's paint inside the mask, carried onto the plate's skin at the edge.

    The donor plus a harmonic correction (Laplace's equation inside the mask, equal to plate − donor on
    its edge): every detail of the donor stays, and its skin meets the plate's exactly at the edge.
    """
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import splu
    inside = mask > 0
    ys, xs = np.where(inside)
    index = -np.ones(mask.shape, np.int64)
    index[ys, xs] = np.arange(len(ys))
    rows, cols, vals = [], [], []
    rhs = np.zeros((len(ys), 3))
    diff = plate[:, :, :3] - donor[:, :, :3]
    rows.append(np.arange(len(ys))); cols.append(np.arange(len(ys))); vals.append(np.full(len(ys), 4.0))
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = ys + dy, xs + dx
        n = index[ny, nx]
        on = n >= 0
        rows.append(np.where(on)[0]); cols.append(n[on]); vals.append(np.full(on.sum(), -1.0))
        rhs[~on] += diff[ny[~on], nx[~on]]
    A = coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(len(ys),) * 2).tocsc()
    lu = splu(A)
    out = donor[:, :, :3].copy()
    for c in range(3):
        out[ys, xs, c] += lu.solve(rhs[:, c])
    out[~inside] = plate[:, :, :3][~inside]
    return out


# Landmarks marked by hand on the registered donors (source px): each iris's centre and radius.
# The dark flecks (review of 1b798e4): pigment islands under this many native px merge into their
# surroundings before tracing. The eyes keep theirs (the lashes are fine strokes), and the mouth nearly
# all: at 40 the line between the lips, two pixels thick, broke into steps.
ISLANDS = {'plate': 30, 'eyes': 0, 'nose': 40, 'mouth': 12}
# The last number is the upper lid's edge over the iris: no eye colour goes above it.
IRISES = {'a': [(479, 534, 29, 516), (787, 533, 29, 516)], 'b': [(477, 537, 28, 523), (787, 537, 28, 523)],
          'c': [(475, 536, 30, 518), (793, 536, 30, 518)], 'man-a': [(480, 533, 28, 514), (784, 533, 28, 514)],
          'd': [(480, 538, 32, 510), (790, 538, 32, 510)], 'e': [(460, 535, 30, 511), (810, 535, 30, 511)],
          'man-b': [(475, 533, 26, 516), (790, 533, 26, 516)]}


class Native:
    """The crop and scale shared by the plate and its parts (the plate's silhouette, fitted to FRAME)."""

    def __init__(self, plate, like=None):
        a = plate[:, :, 3] > 135 / 255
        ys, xs = np.where(a)
        self.x0, self.y0 = max(0, xs.min() - 4), max(0, ys.min() - 4)
        self.x1, self.y1 = xs.max() + 5, ys.max() + 5
        w, h = self.x1 - self.x0, self.y1 - self.y0
        self.s = min(FRAME[0] / w, FRAME[1] / h)
        if like:
            # Another base at the first one's scale, top and middle, as wide and as tall as it needs: its
            # features land where the first one's do, and only its neck ends lower.
            self.s, self.y0 = like.s, like.y0
            middle = (like.x0 + like.x1) / 2
            side = max(middle - self.x0, self.x1 - middle)
            self.x0, self.x1 = int(np.floor(middle - side)), int(np.ceil(middle + side))
            w, h = self.x1 - self.x0, self.y1 - self.y0
        self.size = (int(w * self.s), int(h * self.s))

    def box(self, x0, y0, x1, y1):
        """A source box in native px (rounded out)."""
        return (int(np.floor((x0 - self.x0) * self.s)), int(np.floor((y0 - self.y0) * self.s)),
                int(np.ceil((x1 - self.x0) * self.s)), int(np.ceil((y1 - self.y0) * self.s)))

    def image(self, rgba, box=None):
        """A source RGBA (0–1) region resampled to native px."""
        bx = box or (0, 0, *self.size)
        sx0 = self.x0 + bx[0] / self.s
        sy0 = self.y0 + bx[1] / self.s
        m = np.array([[1 / self.s, 0, sx0], [0, 1 / self.s, sy0]], np.float32)
        w, h = bx[2] - bx[0], bx[3] - bx[1]
        img = (np.clip(rgba, 0, 1) * 255).astype(np.uint8)
        return cv2.warpAffine(img, m, (w, h), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP)


def layers_of(rgba, alpha, colors, minimum, speckle, islands=0):
    """The tracer's two passes (a coarse underpaint, then the detailed pigments) over an RGBA region.

    islands: a pigment's patches smaller than this (px) take the colour around them first. The canvas
    texture in the paint quantizes into scattered dots of the darkest pigments, which read as dark
    flecks on fair skin; merging them keeps every larger shape (nostrils, the lips' line, lids)."""
    from scipy import ndimage
    from PIL import ImageFilter
    nearest = ndimage.distance_transform_edt(~alpha, return_distances=False, return_indices=True)
    pixels = rgba[nearest[0], nearest[1], :3]
    smooth = Image.fromarray(pixels).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.35))
    inside = np.asarray(smooth)[alpha]
    width = rgba.shape[1]
    training = Image.fromarray(np.pad(inside, ((0, (-len(inside)) % width), (0, 0)), mode='edge').reshape(-1, width, 3))
    # Label every pixel of the smoothed region, not only the training rows.
    under = paint_layers_full(np.asarray(smooth), training, 18, alpha, 1, 6, 2)
    detail = paint_layers_full(np.asarray(smooth), training, colors, alpha, minimum, speckle, 3, islands)
    return under, detail


def merge_islands(labels, alpha, size, lum=None, darker=14):
    """Give each patch of one pigment under size px the commonest pigment on its rim: every patch (lum
    None), or only the dark flecks (darker than that rim pigment by more than darker)."""
    from scipy import ndimage
    ring = np.ones((3, 3), bool)
    for index in np.unique(labels[alpha]):
        parts, count = ndimage.label(labels == index)
        if not count:
            continue
        sizes = np.bincount(parts.ravel())[1:]
        boxes = ndimage.find_objects(parts)
        for k in np.nonzero(sizes < size)[0]:
            sl = tuple(slice(max(0, a.start - 1), a.stop + 1) for a in boxes[k])
            local = parts[sl] == k + 1
            rim = ndimage.binary_dilation(local, ring) & ~local & alpha[sl]
            around = labels[sl][rim]
            around = around[around >= 0]
            if len(around):
                host = np.bincount(around).argmax()
                if lum is None or lum[host] - lum[index] > darker:
                    labels[sl][local] = host
    return labels


def paint_layers_full(pixels, training, colors, alpha, minimum, speckle, iterations, islands=0):
    """paint_layers, but labelling the region's pixels where they are (not the training strip's order)."""
    quantized = training.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, kmeans=iterations,
                                  dither=Image.Dither.NONE)
    full = Image.fromarray(pixels).quantize(palette=quantized, dither=Image.Dither.NONE)
    palette = quantized.getpalette()
    labels = np.full(alpha.shape, -1, dtype=np.int16)
    labels[alpha] = np.asarray(full)[alpha]
    # Every patch the tracer would drop as a speckle takes its neighbour's pigment first. Dropped, it
    # left a gap (and an island inside a dropped hole lost its fill), and the record's dark base fill
    # showed through: the dark flecks of the review of 1b798e4.
    labels = merge_islands(labels, alpha, speckle + 1)
    if islands:
        rgb = np.array(palette[:3 * 256], float).reshape(-1, 3)
        labels = merge_islands(labels, alpha, islands, rgb @ [0.3, 0.59, 0.11])
    counts = np.bincount(labels[alpha])
    output = []
    for index in np.argsort(counts)[::-1]:
        if counts[index] >= minimum:
            commands = trace(labels == index, 0)  # the speckles are merged above: drop nothing
            if commands:
                output.append(('#%02x%02x%02x' % tuple(palette[3 * index:3 * index + 3]), commands))
    return output


def midtone(rgba, alpha):
    """The plate's representative skin (the median of its lit cheeks)."""
    px = rgba[:, :, :3][alpha]
    lum = px.mean(1)
    mid = px[(lum > np.percentile(lum, 35)) & (lum < np.percentile(lum, 65))]
    return '#%02x%02x%02x' % tuple(int(v) for v in np.median(mid, 0))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='art-work/p14-09')
    parser.add_argument('out', type=Path, help='art/vectors')
    parser.add_argument('--proof', type=Path, help='write blended raster proofs here (local review only)')
    args = parser.parse_args()

    plates = {k: load(args.source, rel) for k, rel in PLATES.items()}
    donors = {k: register(load(args.source, rel), plates[base]) for k, (base, rel) in DONORS.items()}
    size = plates['oval'].shape[:2]
    zones = masks(size)
    natives = {'oval': Native(plates['oval'])}
    for base in plates:
        if base != 'oval':
            natives[base] = Native(plates[base], natives['oval'])
    meta = {'plate': {}, 'parts': {}}

    def proof(name, rgba):
        if args.proof:
            args.proof.mkdir(parents=True, exist_ok=True)
            Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8)).save(args.proof / f'{name}.png')

    # The plates: the clean oval, the square jaw fitted from it (in the oval's frame) and the man.
    (args.out / 'heads').mkdir(parents=True, exist_ok=True)
    heads = (('oval', 'oval', plates['oval']), ('square', 'oval', square_plate(plates['oval'])), ('man', 'man', plates['man']),
             ('old-woman', 'old-woman', plates['old-woman']), ('old-man', 'old-man', plates['old-man']))
    for name, base, source in heads:
        native = natives[base]
        rgba = native.image(source)
        alpha = rgba[:, :, 3] > 115
        record = {'width': native.size[0], 'height': native.size[1], 'silhouette': trace(alpha, 8)}
        record['underpaint'], record['layers'] = layers_of(rgba, alpha, 80, 14, 12, ISLANDS['plate'])
        write_study(args.out / 'heads' / f'{name}.json', record)
        meta['plate'][name] = {'midtone': midtone(rgba, alpha), 'size': native.size, 'scale': native.s, 'origin': (int(native.x0), int(native.y0))}
        proof(f'head-{name}', source)

    for base, groups in PARTS.items():
        plate, native = plates[base], natives[base]
        for group, ids in groups.items():
            (args.out / group).mkdir(parents=True, exist_ok=True)
            for pid, key in ids.items():
                mask = zone(zones, key, group)
                reach = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * FEATHER + 5, 2 * FEATHER + 5)))
                ys, xs = np.where(reach > 0)
                box = native.box(xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
                donor, warp = donors[key]
                source = adjusted(donor, key, group)
                painted = blend(source, plate, mask)
                if base in AGED:
                    painted = aged(painted, source, plate, mask)
                full = np.dstack([painted, plate[:, :, 3:4]])
                region = native.image(full, box)
                hard = native.image(np.dstack([np.zeros(size + (3,), np.float32), (reach > 0).astype(np.float32)[..., None]]), box)[:, :, 3] > 127
                soft = native.image(np.dstack([np.zeros(size + (3,), np.float32), (mask > 0).astype(np.float32)[..., None]]), box)[:, :, 3] > 127
                hard &= region[:, :, 3] > 115
                rec = {'id': pid, 'width': int(box[2] - box[0]), 'height': int(box[3] - box[1]),
                       'placement': [int(box[0]), int(box[1]), int(box[2] - box[0]), int(box[3] - box[1])],
                       'feather': round(FEATHER * native.s, 2), 'mask': trace(soft, 4), 'silhouette': trace(hard, 4)}
                if group == 'eyes':
                    rec['irises'] = [[round((x - native.x0) * native.s - box[0], 1), round((y - native.y0) * native.s - box[1], 1),
                                      round(r * native.s, 1), round((lid - native.y0) * native.s - box[1], 1)] for x, y, r, lid in IRISES[key]]
                rec['underpaint'], rec['layers'] = layers_of(region, hard, 64, 12, 10, ISLANDS[group])
                name = pid if base == 'oval' else f'{base}-{pid}'
                write_study(args.out / group / f'{name}.json', rec)
                meta['parts'][f'{group}/{name}'] = {'donor': key, 'placement': rec['placement'], 'warp': np.round(warp, 4).tolist()}
                proof(f'{group}-{name}', full)
    print(json.dumps(meta, indent=1))


if __name__ == '__main__':
    main()
