#!/usr/bin/env python3
"""The owner's Football Manager 2024 faces, brought from his library for a press run.

  python3 scripts/album/fm-pack.py OUT          # OUT/index.csv + OUT/cards/fm<id>.png, a pack press.py reads (--fm OUT)

A sticker whose source is `cards/fm<id>.jpg` was pressed from a file that lives in the owner's library and not
in this repository. Without it the press finds no picture and the man keeps an old sticker, so this reads the
library's own inventory and fetches exactly the faces the album uses. The files stay outside the repository.
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/football-stories/matchday'))
import drive_fetch  # noqa: E402

GEN = ROOT / 'content/generated'


def wanted():
    out = {}
    for f in ('album-roster.json', 'album-stickers.json'):
        for k, v in json.loads((GEN / f).read_text())['stickers'].items():
            m = re.fullmatch(r'cards/fm(\d+)\.\w+', ((v.get('source') or {}).get('image') or ''))
            if m and not (ROOT / 'content/manual/face-pack/cards' / f'fm{m[1]}.png').exists():
                out[m[1]] = (k, v)
    return out


def library(want):
    ids = {}

    def walk(x):
        if isinstance(x, dict):
            vals = list(x.values())
        elif isinstance(x, list):
            vals = x
        else:
            return
        text = [a for a in vals if isinstance(a, str)] if len(vals) < 14 else []
        name = next((m[1] for a in text if (m := re.fullmatch(r'(?:.*/)?(\d+)\.png', a)) and m[1] in want), None)
        fid = next((a for a in text if re.fullmatch(r'[\w-]{25,44}', a)), None)
        if name and fid:
            ids.setdefault(name, fid)
        for v in vals:
            walk(v)
    walk(json.loads((ROOT / 'docs/fanlife/drive-library/inventory.json').read_text()))
    return ids


def main():
    out = Path(sys.argv[1])
    (out / 'cards').mkdir(parents=True, exist_ok=True)
    want = wanted()
    ids = library(want)
    ed = {f"{q}:{e['slot']}": str(e['record_id']) for q, l in json.loads((GEN / 'album-edition-1.json').read_text())['wings'].items() for e in l}
    with open(out / 'index.csv', 'w', encoding='utf-8', newline='') as fh:
        w = csv.writer(fh)
        w.writerow('record_id club player status database_ids image_file card_title'.split())
        for n, (key, v) in want.items():
            p = out / 'cards' / f'fm{n}.png'
            if n not in ids:
                print('not in the library:', key, v['name'])
                continue
            if not p.exists():
                drive_fetch.download(ids[n], p)
            w.writerow([f'fm{n}', key.split(':')[0], v['name'], 'downloaded', v.get('eid') or ed.get(key, ''), f'cards/fm{n}.png', v['source']['file']])
    print(len(ids), 'of', len(want))


main()
