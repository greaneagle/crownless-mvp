"""Fit retraced art at the approved placement of an existing component."""
import argparse
import json
from pathlib import Path

from format_study import write_study


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('trace', type=Path)
    parser.add_argument('template', type=Path, help='an accepted study of the same family and shape')
    parser.add_argument('output', type=Path)
    parser.add_argument('--placement', nargs=4, type=int, metavar=('X', 'Y', 'WIDTH', 'HEIGHT'))
    args = parser.parse_args()
    trace = json.loads(args.trace.read_text(encoding="utf-8"))
    template = json.loads(args.template.read_text(encoding="utf-8"))
    for key in ('id', 'placement', 'bands'):
        if key in template:
            trace[key] = template[key]
    if args.placement:
        trace['placement'] = args.placement
    if 'frame' in template:
        x, y, width, height = trace['placement']
        trace['frame'] = [min(0, x), min(42, y), max(712, x + width), max(890, y + height)]
    if 'baseColor' in template:
        trace['baseColor'] = trace['underpaint'][0][0]
    write_study(args.output, trace)


if __name__ == '__main__':
    main()
