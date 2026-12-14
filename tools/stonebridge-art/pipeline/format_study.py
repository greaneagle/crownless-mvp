"""Shared writer. On each line, keep the pigment next to its traced shape."""
import json


def write_study(path, record):
    def compact(value):
        return json.dumps(value, separators=(',', ':'))

    fields = [f'{compact(key)}: {compact(value)}' for key, value in record.items()
              if key not in ('underpaint', 'layers')]
    for layer in ('underpaint', 'layers'):
        entries = ',\n    '.join(map(compact, record[layer]))
        fields.append(f'"{layer}": [\n    {entries}\n  ]')
    path.write_text('{\n  ' + ',\n  '.join(fields) + '\n}\n', encoding='utf-8', newline='\n')
