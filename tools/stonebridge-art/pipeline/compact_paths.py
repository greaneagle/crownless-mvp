"""P14-09: a record's paths in their shortest form, with nothing lost.

Every coordinate in a record is a whole number of tenths. Written as the step from the last point
(l, q, c) instead of an absolute position, most take two or three characters instead of five. The
arithmetic is done in whole tenths, so the points are exactly the same ones. Each shape still starts at
an absolute M: the browser adds the steps up in floats, and this keeps that error inside one shape.

The silhouettes stay as traced: they are short, and the figures' own path reader (G.fig.trace, through
scripts/make-v02-sprites.js) knows absolute commands only.

write_study() uses this for every new record. To compact the records already in the catalogue:

  python tools/stonebridge-art/pipeline/compact_paths.py art/vectors
"""
import json
import re
import sys
from pathlib import Path

TOKEN = re.compile(r'[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)')
COUNT = {'M': 2, 'L': 2, 'Q': 4, 'C': 6}


def tenths(text):
    value = float(text) * 10
    whole = round(value)
    if abs(value - whole) > 1e-6:
        raise ValueError(f'{text} is finer than a tenth')
    return whole


def short(n):
    sign = '-' if n < 0 else ''
    whole, part = divmod(abs(n), 10)
    return sign + (f'{whole or ""}.{part}' if part else str(whole))


def points(d):
    """The path as [(command, absolute tenths)], from absolute or relative commands."""
    tokens = TOKEN.findall(d)
    if ''.join(tokens) != re.sub(r'[\s,]', '', d):
        raise ValueError('a path command this tool does not know')
    out = []
    i = x = y = sx = sy = 0
    command = None
    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
            if command in 'Zz':
                out.append(('Z', ()))
                x, y = sx, sy
                continue
        kind = command.upper()
        n = COUNT[kind]
        v = [tenths(t) for t in tokens[i:i + n]]
        i += n
        if command.islower():
            v = [a + (x if k % 2 == 0 else y) for k, a in enumerate(v)]
        x, y = v[-2:]
        if kind == 'M':
            sx, sy = x, y
        out.append((kind, tuple(v)))
    return out


def compact(d):
    out = []
    x = y = sx = sy = 0
    last = tail = ''
    for kind, v in points(d):
        if kind == 'Z':
            out.append('z')
            last = tail = 'z'
            x, y = sx, sy
            continue
        command = 'M' if kind == 'M' else kind.lower()
        if command != last or command == 'M':
            out.append(command)
            tail = ''  # a number may follow a letter at once
        for k, a in enumerate(v):
            n = short(a if kind == 'M' else a - (x if k % 2 == 0 else y))
            if tail and n[0] != '-' and not (n[0] == '.' and '.' in tail):
                out.append(' ')
            out.append(n)
            tail = n
        last = command
        x, y = v[-2:]
        if kind == 'M':
            sx, sy = x, y
    short_path = ''.join(out)
    if points(short_path) != points(d):
        raise AssertionError('the compact path is not the same path')
    return short_path


def compact_record(record):
    out = {}
    for key, value in record.items():
        if key == 'mask':
            value = compact(value)
        elif key in ('eyes', 'lips', 'underpaint', 'layers'):
            value = [[colour, compact(d)] for colour, d in value]
        out[key] = value
    return out


def main():
    from format_study import write_study
    before = after = 0
    for path in sorted(Path(sys.argv[1]).glob('*/*.json')):
        before += path.stat().st_size
        write_study(path, json.loads(path.read_text(encoding='utf-8')))
        after += path.stat().st_size
    print(f'{before / 2 ** 20:.2f} MiB -> {after / 2 ** 20:.2f} MiB')


if __name__ == '__main__':
    main()
