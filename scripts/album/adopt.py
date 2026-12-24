"""THE ALBUM — file what press.py pressed: the pictures into public/, the ledgers told which picture each face came from.

Usage: python3 scripts/album/adopt.py OUT [--keep key,key]     (--keep: a reviewer prefers the sticker already there)
Then: stamp-revs.py · page.py --revs
"""
import json, shutil, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stickers as S  # noqa: E402
import cards as C  # noqa: E402
from press import GEN, LIFE  # noqa: E402

ROOT = S.ROOT


def save(p, d):
    p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n')


def main():
    out = Path(sys.argv[1])
    keep = set((sys.argv[sys.argv.index('--keep') + 1] if '--keep' in sys.argv else '').split(','))
    rows = {}
    for f in sorted(out.glob('log-*.jsonl')):
        for line in f.read_text().splitlines():
            r = json.loads(line)
            if 'q' in r or r['key'] not in rows:
                rows[r['key']] = r
    ledger, roster, life = (json.loads(p.read_text()) for p in (S.LEDGER, C.ROSTER, LIFE))
    men = {m['eid']: m for m in json.loads((GEN / 'album-life-men.json').read_text())['men']}
    n = 0
    for key, r in rows.items():
        if 'q' not in r or key in keep:
            continue
        painted, pic = r['title'] == 'painted', Path(r['pic'])
        if key.startswith('life:'):
            m, info = men[key[5:]], r['info']
            ph = info.get('photo')
            row = {'club': m['club'], 'eid': m['eid'], 'person_id': m['person_id'], 'name': m['name'], 'from': m['from'], 'to': m['to'], 'pos': m['pos'], 'code': r['code'], 'kit': m['kit'],
                   'status': 'photo' if ph else 'silhouette', 'portrait': None if ph else 'painted', 'qid': info.get('qid'),
                   'source': {'file': ph['title'], 'page': ph['page'], 'author': ph['artist'], 'license': ph['license'], 'licenseUrl': ph['licenseUrl'], 'date': ph.get('date'), 'via': ph.get('via') or 'commons'} if ph else None,
                   'traits': info.get('traits'), 'file': f"/album/life/{m['club']}/{m['key']}.webp"}
            life['stickers'][m['eid']] = row
        else:
            row = ledger['stickers'].get(key) or roster['stickers'].get(key)
            if not row:
                continue                                  # a sticker the roster no longer holds
            if painted:
                if row.get('source'):
                    row.update(status='silhouette', portrait='painted', source=None, frame=None)
            elif r['title'] != 'photo':
                row['source'] = {'file': r['title'], 'via': 'card', 'image': 'cards/' + pic.name}
                if 'status' in row:                       # an edition man who had a painted portrait or a photograph
                    row.update(status='photo', portrait='card', frame='club')
        dest = ROOT / 'public' / row['file'].lstrip('/')
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(out / row['file'].lstrip('/'), dest)
        n += 1
    save(S.LEDGER, ledger); save(C.ROSTER, roster); save(LIFE, life)
    print('album:adopt —', n, 'stickers;', sum('q' not in r for r in rows.values()), 'without a new pressing')


if __name__ == '__main__':
    main()
