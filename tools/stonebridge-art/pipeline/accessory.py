"""P14-09: trace an isolated hairstyle or piece of headwear and place it on the portrait plane.

Pieces painted worn on the clean oval head (the veil circlet, the double braid) are cut from the head by
comparing the two pictures, then carried into the portrait plane through the oval head's own bands (the
rig's HEADS.oval and SHARED_Y), so they sit on the painted face exactly.

Uses the modular faces' tracer (modular_face.layers_of): a patch too small to trace takes its neighbour's
pigment, so the OpenCV fallback leaves no gaps. The height follows the picture unless it is given.

  python tools/stonebridge-art/pipeline/accessory.py art-work/p14-09 art/vectors
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image

from format_study import write_study
from modular_face import layers_of
from trace_study import trace

# group/id: the source, the native size it is traced at, its pigments, and [x, y, width] on the 712 x 912 plane.
PIECES = {
    'hair/waves': {'source': 'hair/waves.png', 'bounds': (516, 600), 'colors': 72, 'at': (-46, 34, 804)},
    'gear/circlet': {'source': 'gear/circlet.png', 'bounds': (560, 560), 'colors': 48, 'at': (96, 234, 520)},
    'gear/veil-circlet': {'source': 'gear/veil-circlet.png', 'worn': True, 'bounds': (560, 680), 'colors': 64},
    'hair/double-braid': {'source': 'hair/double-braid.png', 'worn': True, 'bounds': (516, 640), 'colors': 72},
}
PLATE = 'modular-face/oval-base-clean.png'
# The oval head in the plane (js/art/portrait/rig.js): its native frame (modular_face.Native), its width
# there, and its bands: native y in guide units (760 = the record's height) to plane y.
NATIVE = {'x0': 224, 'y0': 32, 's': 0.63003663, 'width': 516, 'height': 710}
PLANE_WIDTH = 532
GUIDE = [0, 338.6, 553, 683, 760]
SHARED_Y = [79, 425, 644, 790, 884]


def plane_to_source(xp, yp):
    """Source px of the oval picture for plane points (the inverse of the rig's bands; past the last band,
    its slope goes on)."""
    n = NATIVE
    xn = (xp - (712 - PLANE_WIDTH) / 2) * n['width'] / PLANE_WIDTH
    g = np.interp(yp, SHARED_Y, GUIDE)
    below = yp > SHARED_Y[-1]
    g = np.where(below, GUIDE[-1] + (yp - SHARED_Y[-1]) * (GUIDE[-1] - GUIDE[-2]) / (SHARED_Y[-1] - SHARED_Y[-2]), g)
    above = yp < SHARED_Y[0]
    g = np.where(above, (yp - SHARED_Y[0]) * (GUIDE[1] - GUIDE[0]) / (SHARED_Y[1] - SHARED_Y[0]), g)
    yn = g * n['height'] / 760
    return n['x0'] + xn / n['s'], n['y0'] + yn / n['s']


def worn(root, source):
    """The piece alone, in plane px: what differs from the clean head, or lies off it."""
    import cv2
    from scipy import ndimage
    image = np.asarray(Image.open(root / source).convert('RGBA')).astype(np.float32)
    plate = np.asarray(Image.open(root / PLATE).convert('RGBA')).astype(np.float32)
    off = (image[:, :, 3] > 135) & (plate[:, :, 3] < 135)
    changed = (np.abs(image - plate).max(2) > 10) & (image[:, :, 3] > 135)
    piece = ndimage.binary_opening(off | changed, iterations=2)
    piece = ndimage.binary_closing(piece, iterations=3)
    piece = ndimage.binary_fill_holes(piece)
    labels, count = ndimage.label(piece)
    sizes = ndimage.sum(piece, labels, range(1, count + 1))
    piece = np.isin(labels, 1 + np.nonzero(sizes > 2000)[0])
    rgba = image.copy()
    rgba[:, :, 3] = np.where(piece, image[:, :, 3], 0)
    # Into the plane: every plane px takes the source px it comes from.
    ys, xs = np.nonzero(piece)
    yy, xx = np.mgrid[-120:1060, -120:840].astype(np.float32)
    sx, sy = plane_to_source(xx, yy)
    out = np.dstack([cv2.remap(rgba[:, :, c], sx.astype(np.float32), sy.astype(np.float32), cv2.INTER_LINEAR,
                               borderMode=cv2.BORDER_CONSTANT, borderValue=0) for c in range(4)])
    a = out[:, :, 3] > 135
    py, px = np.nonzero(a)
    x0, y0, x1, y1 = px.min() - 2, py.min() - 2, px.max() + 3, py.max() + 3
    crop = Image.fromarray(np.clip(out[y0:y1, x0:x1], 0, 255).astype(np.uint8))
    return crop, (int(x0) - 120, int(y0) - 120, int(x1 - x0))


def record(root, piece):
    if piece.get('worn'):
        image, at = worn(root, piece['source'])
    else:
        image = Image.open(root / piece['source']).convert('RGBA')
        box = image.getchannel('A').point(lambda a: 255 if a > 135 else 0).getbbox()
        image = image.crop((max(0, box[0] - 4), max(0, box[1] - 4), box[2] + 4, box[3] + 4))
        at = piece['at']
    image.thumbnail(piece['bounds'], Image.Resampling.LANCZOS)
    rgba = np.asarray(image)
    alpha = rgba[:, :, 3] > 115
    width, height = image.size
    under, detail = layers_of(rgba, alpha, piece['colors'], 10, 8)
    x, y, w = at
    placed = [x, y, w, round(w * height / width)]
    return {'width': width, 'height': height, 'silhouette': trace(alpha, 8), 'placement': placed,
            'underpaint': under, 'layers': detail}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('--only', help='one group/id')
    args = parser.parse_args()
    for name, piece in PIECES.items():
        if args.only and name != args.only:
            continue
        rec = record(args.source, piece)
        if name.startswith('hair/'):  # what the portrait's framing must keep in view
            x, y, w, h = rec['placement']
            rec['frame'] = [min(0, x), min(42, y), max(712, x + w), max(890, y + h)]
        else:
            rec['baseColor'] = rec['underpaint'][0][0]
        path = args.out / f'{name}.json'
        write_study(path, rec)
        print(name, rec['width'], rec['height'], rec['placement'], path.stat().st_size)


if __name__ == '__main__':
    main()
