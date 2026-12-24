#!/usr/bin/env python3
"""THE ALBUM's later pages (page 7 and on), written from the stickers already pressed for every squad.

  python3 scripts/album/page.py 8 2027-01-15 "New in January" picks.json     # picks: {club: [person_id × 6]}
  python3 scripts/album/page.py --revs                                       # after a re-press: every later page takes the new marks

Writes content/manual/album-page-<n>.json and prints the migration's rows. Each man keeps the number printed on him.
"""
import glob, json, re, sys

ROSTER = json.load(open('content/generated/album-roster.json'))['stickers']


def write(path, d): open(path, 'w').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')


def revs():
    for path in sorted(glob.glob('content/manual/album-page-*.json')):
        d = json.load(open(path)); n = 0
        for club, rows in d['clubs'].items():
            for r in rows:
                live = ROSTER.get(f"{club}:{r['person_id']}")
                if live and live['file'] == r['file'] and (live.get('rev'), live.get('source')) != (r.get('rev'), r.get('source')):
                    r['rev'], r['source'] = live['rev'], live['source']; n += 1
                    if live.get('portrait') == 'painted': r['portrait'] = 'painted'
        write(path, d); print(path, n, 'marks')


def page(n, opens, era, picks):
    clubs = {}
    for club, ids in picks.items():
        rows = []
        for pid in ids:
            r = ROSTER[f'{club}:{pid}']; slot = int(re.search(r'(\d+)$', r['code']).group(1))
            rows.append({'slot': slot, 'person_id': pid, 'record_id': r['eid'], 'name': r['name'], 'from': r['from'], 'to': r['to'], 'pos': r['pos'] if isinstance(r['pos'], list) else [r['pos']], 'kit': r['kit'], 'file': r['file'], 'rev': r['rev'], 'source': r['source']})
        clubs[club] = sorted(rows, key=lambda x: x['slot'])
    write(f'content/manual/album-page-{n}.json', {'note': f"THE ALBUM's page {n}: six more men a club, from the stickers already pressed for every squad (content/generated/album-roster.json — real faces from cards), chosen by eye. Each keeps the number printed on him. The page opens on its date: the database switches the rows on at midnight Athens time (marketing:album-pages-open) and the site shows the page from that day.", 'opens': opens, 'page': n, 'era': era, 'clubs': clubs})
    q = lambda s: "'" + str(s).replace("'", "''") + "'"
    print(',\n'.join(f"  ({q(f'{c}:{r['slot']}')},{q(c)},{n - 5},{r['slot']},{n},{q(r['person_id'])},{q(r['record_id'])},{q(r['name'])},false,false,date {q(opens)},now())" for c, rows in clubs.items() for r in rows))


if __name__ == '__main__':
    if sys.argv[1:] == ['--revs']: revs()
    else: page(int(sys.argv[1]), sys.argv[2], sys.argv[3], json.load(open(sys.argv[4])))
