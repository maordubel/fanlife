"""Stamp every pressed sticker with the hash of its file (owner, 01.12.2026: "in my browser nothing looks changed").

Sticker images are cached a day by the browser and the CDN, keyed by ?v=<pressMark>. A re-press that changed the picture
but not the ledger row (a better crop, a whole shirt) kept the same key, so browsers kept the old picture. The file's
own hash, in the row, makes the key follow the picture. Run after every press, before the commit.
"""
import hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
for name in ('album-stickers.json', 'album-roster.json', 'album-life-faces.json'):
    p = ROOT / 'content/generated' / name
    if not p.exists():
        continue
    d = json.loads(p.read_text())
    n = 0
    for row in d.get('stickers', {}).values():
        f = ROOT / 'public' / str(row.get('file', '')).lstrip('/')
        if f.is_file():
            rev = hashlib.sha1(f.read_bytes()).hexdigest()[:10]
            if row.get('rev') != rev:
                row['rev'] = rev; n += 1
    p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
    print(f'album:revs — {name}: {n} stamped')
