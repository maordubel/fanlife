"""THE ALBUM — a position or a year missing on a sticker, filled from Wikidata (CC0), never guessed.

For every man of the edition, the later pages and the roster whose sticker has no position or an open year: the item whose
club membership (P54) is this very club and whose English label or alias is his full name — one item only, or nothing. The
position is his P413; a year is taken only where ours is empty and only if it agrees with the one we do have.
Writes content/manual/album-facts-gap.json {key: {pos?, from?, to?, qid}} — the source of each filled fact — and fills the
empty places of the edition, the later pages and the roster (never a place that already says something). After it:
mend.py --facts prints them on the stickers.

Usage: python3 scripts/album/facts-gap.py
"""
import json, sys, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'content/manual/album-facts-gap.json'
CLUBS = json.loads((ROOT / 'content/manual/club-wikidata.json').read_text())['clubs']
POS = {'Q201330': 'GK', 'Q336286': 'DF', 'Q193592': 'MF', 'Q280658': 'FW',   # goalkeeper, defender, midfielder, forward
       'Q6087242': 'DF', 'Q17351861': 'FW', 'Q8025128': 'MF', 'Q61905150': 'DF', 'Q5276904': 'MF', 'Q2060796': 'MF'}
QUERY = '''SELECT ?p ?en ?alt ?pos ?s ?e WHERE {{
 ?p p:P54 ?m . ?m ps:P54 wd:{q} . ?p wdt:P31 wd:Q5 .
 OPTIONAL {{ ?m pq:P580 ?s }} OPTIONAL {{ ?m pq:P582 ?e }} OPTIONAL {{ ?p wdt:P413 ?pos }}
 OPTIONAL {{ ?p rdfs:label ?en FILTER(lang(?en)="en") }} OPTIONAL {{ ?p skos:altLabel ?alt FILTER(lang(?alt)="en") }} }}'''


def fold(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()
    return ' '.join(s.replace('-', ' ').replace("'", '').replace('ı', 'i').split())


def ask(q):
    u = 'https://query.wikidata.org/sparql?' + urllib.parse.urlencode({'format': 'json', 'query': QUERY.format(q=q)})
    for i in range(4):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'album-research/1.0'}), timeout=60))['results']['bindings']
        except Exception as e:  # noqa: BLE001
            print('retry', q, str(e)[:80], file=sys.stderr); time.sleep(4 * (i + 1))
    return []


def men(rows):
    out = {}
    for r in rows:
        m = out.setdefault(r['p']['value'].rsplit('/', 1)[1], {'names': set(), 'pos': [], 's': set(), 'e': set(), 'open': False})
        for k in ('en', 'alt'):
            if k in r:
                m['names'].add(fold(r[k]['value']))
        p = POS.get(r['pos']['value'].rsplit('/', 1)[1]) if 'pos' in r else None
        if p and p not in m['pos']:
            m['pos'].append(p)
        for k in ('s', 'e'):
            if k in r and r[k]['value'][:4].isdigit():
                m[k].add(int(r[k]['value'][:4]))
        m['open'] |= 's' in r and 'e' not in r
    return out


def fill(facts):
    def put(row, g):
        for k in ('pos', 'from', 'to'):
            if g.get(k) and not row.get(k):
                row[k] = g[k]
    def each(p, indent, rows):
        d = json.loads(p.read_text())
        for key, row in rows(d):
            if key in facts:
                put(row, facts[key])
        p.write_text(json.dumps(d, ensure_ascii=False, indent=indent) + '\n')
    each(ROOT / 'content/generated/album-edition-1.json', 1, lambda d: [(f"{c}:{s['slot']}", s) for c, ws in d['wings'].items() for s in ws])
    each(ROOT / 'content/generated/album-roster.json', 1, lambda d: list(d['stickers'].items()))
    for p in sorted((ROOT / 'content/manual').glob('album-page-*.json')):
        each(p, 1, lambda d: [(f"{c}:{s['person_id']}", s) for c, ws in d['clubs'].items() for s in ws])


def main():
    ed = json.loads((ROOT / 'content/generated/album-edition-1.json').read_text())['wings']
    todo = [(f"{c}:{s['slot']}", c, s) for c, ws in ed.items() for s in ws]
    todo += [(k, r['club'], r) for k, r in json.loads((ROOT / 'content/generated/album-roster.json').read_text())['stickers'].items()]
    todo = [t for t in todo if not t[2].get('pos') or not t[2].get('from') or not t[2].get('to')]
    with ThreadPoolExecutor(3) as ex:
        wd = dict(zip(CLUBS, ex.map(lambda q: men(ask(q)), CLUBS.values())))
    print({c: len(v) for c, v in wd.items()})
    old = json.loads(OUT.read_text())['facts'] if OUT.exists() else {}
    out = {}
    for key, club, s in todo:
        hits = [(q, m) for q, m in wd[club].items() if fold(s['name']) in m['names']]
        if len(hits) != 1:
            continue
        q, m = hits[0]
        g = {}
        if not s.get('pos') and len(m['pos']) == 1:
            g['pos'] = m['pos']
        f, t = s.get('from'), s.get('to')
        a, b = (min(m['s']) if m['s'] else None), (max(m['e']) if m['e'] and not m['open'] else None)
        if a and b and a > b or (f and b and b < f) or (t and a and a > t):
            a = b = None
        if not f and a and (t or b):
            g['from'] = a
        if not t and b and (f or a):
            g['to'] = b
        if g:
            out[key] = {'name': s['name'], **g, 'qid': q}
    OUT.write_text(json.dumps({'note': 'Positions and years missing on THE ALBUM\'s stickers, from Wikidata (CC0) by full name and club membership, one item only (scripts/album/facts-gap.py). The archive\'s own facts always win.', 'facts': dict(sorted({**old, **out}.items()))}, ensure_ascii=False, indent=1) + '\n')
    fill({**old, **out})
    print(f'album:facts — {len(todo)} open, {len(out)} filled ({sum("pos" in v for v in out.values())} positions, {sum("from" in v or "to" in v for v in out.values())} years)')


if __name__ == '__main__':
    main()
