"""THE ALBUM / LIFE — a face for every man of LIFE's season pages (owner, 24.12.2026: "no stickers without faces").

For each man of content/generated/album-life-men.json who has no card face in the roster:
  1. a free photograph of him, by the edition's own rules (stickers.choose_photo): saved for a reviewer, with its licence;
  2. else his painted portrait (faces.py), from the traits measured on his Wikipedia picture (never stored), or from his
     country and era (content/manual/album-life-looks.json). Not a likeness; never an ace.
Runs in GitHub Actions (album-faces.yml, input life); scripts/album/life-press.py presses what came back.

Usage: python3 scripts/album/life-faces.py --out DIR [--ids eid,...] [--shard i/n] [--paint-all] [--next-seed N]
"""
import argparse, io, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stickers as S  # noqa: E402
import faces as FC  # noqa: E402

ROOT = S.ROOT


def full(club, eid):
    return eid if eid.startswith(club + ':') else f'{club}:{eid}'


def everyone():
    """LIFE's men, and the few of the album a reviewer sent to the painter (content/manual/album-face-casting.json)"""
    return json.loads((ROOT / 'content/generated/album-life-men.json').read_text())['men'] + json.loads((ROOT / 'content/manual/album-face-casting.json').read_text())['paint']


def missing():
    men = json.loads((ROOT / 'content/generated/album-life-men.json').read_text())['men']
    have = {full(r['club'], r['eid']) for r in json.loads((ROOT / 'content/generated/album-roster.json').read_text())['stickers'].values()}
    return [m for m in men if m['eid'] not in have]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--ids')
    ap.add_argument('--shard')
    ap.add_argument('--paint-all', action='store_true', help='skip the photograph hunt (a reviewer refused the picture)')
    ap.add_argument('--next-seed', type=int, default=0)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    men = missing()
    if a.ids:
        want = set(a.ids.split(','))
        men = [m for m in everyone() if m['eid'] in want]
    if a.shard:
        i, n = map(int, a.shard.split('/'))
        men = men[i::n]
    links = json.loads((ROOT / 'content/manual/people-links.json').read_text())['links']
    qids = {}
    for l in links:
        if l['verdict'] == 'same' and l['basis'] == 'wikidata':
            qids[l['a']] = qids[l['b']] = l['evidence']
    club_q = json.loads((ROOT / 'content/manual/club-wikidata.json').read_text())['clubs']
    clubs = json.loads((ROOT / 'content/generated/album-clubs.json').read_text())
    looks = json.loads((ROOT / 'content/manual/album-life-looks.json').read_text())['looks']
    todo = []
    for m in men:
        club = m['club']
        stem = f"{club}__{m['key']}"
        q, t = None, None
        try:   # the network never stops the painter: a man it could not look up is painted by his era
            q = qids.get(m['eid']) or qids.get(f"{club}:{m['eid']}") or S.find_qid(m['name'], club_q.get(club), m['from'])
            if not a.paint_all:
                names = list(dict.fromkeys([m['name'], *m['aliases'], *(S.SRC.labels(S.get_json, q) if q else [])]))
                pick = S.choose_photo(q, m['name'], clubs[club]['name'], m['from'], m['to'], names=names, club_words=[clubs[club]['name']] + S.SRC.club_names(club))
                if pick:
                    meta, raw, _ = pick
                    (out / f'{stem}.photo').write_bytes(raw)
                    (out / f'{stem}.json').write_text(json.dumps({'eid': m['eid'], 'qid': q, 'photo': {k: meta.get(k) for k in ('title', 'page', 'artist', 'license', 'licenseUrl', 'date', 'via')}}, ensure_ascii=False))
                    print(m['eid'], 'photo', m['name'], meta.get('title'), flush=True)
                    continue
            ref = S.SRC.any_wiki_picture(S.get_json, S.get_bytes, q) if q else None
            t = S.SRC.traits(ref, S.face_of) if ref else None
            if t:
                t['measured'] = True
        except Exception as e:  # noqa: BLE001
            print(m['eid'], 'lookup failed', str(e)[:120], flush=True)
        look = looks.get(m['name'], {})
        if not t:
            t = S.SRC.era_default(m['from'])
            if 'skin' in look:
                t['skin'] = S.SRC.SKIN[look['skin']]
            if 'hair' in look:
                t['hairName'], t['hair'] = look['hair'], S.SRC.HAIR[look['hair']]
        todo.append((stem, {**m, 'nation': look.get('nation'), 'tone': None if t.get('measured') else look.get('skin')}, t, q))
    if not todo:
        return
    pipe, refine = FC.painter()
    for stem, m, t, q in todo:
        fig = FC.portrait_of(pipe, refine, m, t, clubs[m['club']]['primary'], m['club'], sid=m['eid'], first=a.next_seed)
        if fig is None:
            print(m['eid'], 'NO FACE', m['name'], flush=True)
            continue
        fig.save(out / f'{stem}.webp', 'WEBP', quality=90, method=6)
        (out / f'{stem}.json').write_text(json.dumps({'eid': m['eid'], 'qid': q, 'traits': t}, ensure_ascii=False))
        print(m['eid'], 'painted', m['name'], flush=True)


if __name__ == '__main__':
    main()
