"""Shared writer. On each line, keep the pigment next to its traced shape, its path in the short form."""
import json

from compact_paths import compact_record


LISTS = ('eyes', 'lips', 'underpaint', 'layers')  # the eyes and lips by themselves: P17-40's faces only


def write_study(path, record):
    record = compact_record(record)

    def compact(value):
        return json.dumps(value, separators=(',', ':'))

    fields = [f'{compact(key)}: {compact(value)}' for key, value in record.items()
              if key not in LISTS or not value]
    for layer in LISTS:
        if not record.get(layer):
            continue
        entries = ',\n    '.join(map(compact, record[layer]))
        fields.append(f'"{layer}": [\n    {entries}\n  ]')
    path.write_text('{\n  ' + ',\n  '.join(fields) + '\n}\n', encoding='utf-8', newline='\n')
