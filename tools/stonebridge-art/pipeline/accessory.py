"""P14-09: trace an isolated hairstyle or piece of headwear and place it on the portrait plane.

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
}


def record(root, piece):
    image = Image.open(root / piece['source']).convert('RGBA')
    box = image.getchannel('A').point(lambda a: 255 if a > 135 else 0).getbbox()
    image = image.crop((max(0, box[0] - 4), max(0, box[1] - 4), box[2] + 4, box[3] + 4))
    image.thumbnail(piece['bounds'], Image.Resampling.LANCZOS)
    rgba = np.asarray(image)
    alpha = rgba[:, :, 3] > 115
    width, height = image.size
    under, detail = layers_of(rgba, alpha, piece['colors'], 10, 8)
    x, y, w = piece['at']
    placed = [x, y, w, round(w * height / width)]
    return {'width': width, 'height': height, 'silhouette': trace(alpha, 8), 'placement': placed,
            'underpaint': under, 'layers': detail}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    for name, piece in PIECES.items():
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
