"""THE ALBUM — the owner's Supergol cards: his sheets (Drive) cut into one picture a man, as a second card pack for press.py.

content/manual/album-supergol.json says which face on which sheet is which man (read from the name printed on the card).
Usage: python3 scripts/album/supergol.py OUT [--sheets DIR] [--squad]     then: press.py --pack PACK --supergol OUT …
"""
import argparse, csv, json, sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/football-stories/matchday'))


def scan(im, dots):
    """a sheet photographed in a dim room is brought back to paper: its whites white, its colour kept; coarse print dots melt"""
    import cv2
    import numpy as np
    a = np.asarray(im)
    if dots:
        a = cv2.resize(cv2.GaussianBlur(a, (0, 0), 1.7 * dots), None, fx=.6 / dots, fy=.6 / dots, interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(a, cv2.COLOR_RGB2LAB).astype(np.float32)
    lo, hi = np.percentile(lab[..., 0], [1, 97.5])
    if hi < 236:
        k = min(1.75, (242 - 6) / max(hi - lo * .6, 1))
        lab[..., 0] = np.clip((lab[..., 0] - lo * .6) * k + 6, 0, 255)
        lab[..., 1:] = 128 + (lab[..., 1:] - 128) * min(k, 1.2)
    return Image.fromarray(cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB))


def squad(book):
    """a man of LIFE's season pages with a Supergol card is a squad sticker like any other"""
    gen = ROOT / 'content/generated'
    p = gen / 'album-roster.json'
    roster = json.loads(p.read_text())
    code = json.loads((gen / 'album-clubs.json').read_text())
    have = {r['eid'] if r['eid'].startswith(r['club'] + ':') else f"{r['club']}:{r['eid']}" for r in roster['stickers'].values()}
    men = {m['eid']: m for m in json.loads((gen / 'album-life-men.json').read_text())['men']}
    new = 0
    for eid in dict.fromkeys(f['eid'] for f in book['faces']):
        m = men.get(eid)
        if not m or eid in have:
            continue
        c, pid = m['club'], m['person_id'] or m['key']
        n = max(int(r['code'].split('–')[1]) for r in roster['stickers'].values() if r['club'] == c) + 1
        roster['stickers'][f'{c}:{pid}'] = {'club': c, 'person_id': pid, 'eid': eid, 'name': m['name'], 'from': m['from'], 'to': m['to'], 'pos': m['pos'] or [], 'code': f"{code[c]['code']}–{n}", 'kit': m['kit'],
                                            'source': None, 'file': f'/album/roster/{c}/{pid}.webp'}
        new += 1
    p.write_text(json.dumps(roster, ensure_ascii=False, indent=1) + '\n')
    print('album:supergol —', new, 'new squad stickers')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--squad', action='store_true')
    ap.add_argument('out'); ap.add_argument('--sheets')
    a = ap.parse_args()
    out = Path(a.out); (out / 'cards').mkdir(parents=True, exist_ok=True)
    sheets = Path(a.sheets) if a.sheets else out / 'sheets'; sheets.mkdir(parents=True, exist_ok=True)
    book = json.loads((ROOT / 'content/manual/album-supergol.json').read_text())
    if a.squad:
        squad(book)
    ims = {}
    for k, s in book['sheets'].items():
        p = sheets / f'{k}.jpg'
        if not p.exists():
            import drive_fetch as d
            d.download(s['drive'], p)
        ims[k] = Image.open(p).convert('RGB')
    with open(out / 'index.csv', 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, ['image_file', 'card_title', 'club', 'player', 'database_ids']); w.writeheader()
        n = {}
        for r in book['faces']:
            im, i = ims[r['sheet']], n.setdefault(r['sheet'], [0])
            i[0] += 1
            if r.get('at'):
                x, y, bw, bh = r['at']
                im = im.crop((round(max(0, x - bw * .85)), round(max(0, y - bh * r.get('up', .75))), round(min(im.width, x + bw * 1.85)), round(min(im.height, y + bh * 1.9))))
            im = scan(im, book['sheets'][r['sheet']].get('dots'))
            if r.get('lift'):
                im = im.point([min(255, round(255 * (v / 255) ** (1 / r['lift']))) for v in range(256)] * 3)
            name = f"cards/sg-{r['sheet']}-{i[0]:02d}.jpg"
            im.save(out / name, quality=96)
            w.writerow({'image_file': name, 'card_title': f"{r['name']} Section: Hapoel Tel Aviv / owner's Supergol & album cards (סופרגול כללי/{book['sheets'][r['sheet']]['name']})",
                        'club': r['eid'].split(':')[0], 'player': r['name'], 'database_ids': r['eid']})
    print('album:supergol —', len(book['faces']), 'pictures,', len({r['eid'] for r in book['faces']}), 'men')


if __name__ == '__main__':
    main()
