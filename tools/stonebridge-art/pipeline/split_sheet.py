"""Extract the largest isolated alpha component in each cell of a cleared art sheet."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sheet', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('ids', nargs='+', help='row-major names for the cells, use "-" for unused cells')
    parser.add_argument('--columns', type=int, default=2)
    args = parser.parse_args()
    if args.columns < 1:
        parser.error('columns must be positive')
    if any(not name.replace('-', '').replace('_', '').isalnum() for name in args.ids if name != '-'):
        parser.error('cell names must use letters, numbers, hyphens or underscores')
    source = Image.open(args.sheet).convert('RGBA')
    rows = (len(args.ids) + args.columns - 1) // args.columns
    args.output.mkdir(parents=True, exist_ok=True)
    for index, name in enumerate(args.ids):
        if name == '-':
            continue
        row, col = divmod(index, args.columns)
        cell = source.crop((source.width*col//args.columns, source.height*row//rows,
                            source.width*(col+1)//args.columns, source.height*(row+1)//rows))
        labels, count = ndimage.label(np.asarray(cell.getchannel('A')) > 140)
        if not count:
            parser.error(f'no opaque component in cell {name}')
        sizes = np.bincount(labels.ravel())[1:]
        y, x = ndimage.find_objects(labels)[int(sizes.argmax())]
        cell.crop((max(0, x.start-6), max(0, y.start-6), x.stop+6, y.stop+6)).save(args.output / f'{name}.png')


if __name__ == '__main__':
    main()
