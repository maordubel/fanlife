#!/usr/bin/env python3 -I
"""Kit archive completion from a Football Kit Archive collection (28.11.2026).

Input: research-staging/kits-fka/<club>.json — one row per kit page, collected in the owner's browser (the page's own
fields: Design, Colors, Brand, Sponsor; season, type and id from the page address). Nothing is typed by hand.

Output, per club:
  club-packs/<club>/wave-kit-archive-fka-2026-11-28.json
    - a colour fill for every pack kit of the same season and type that names no colour (same id, mergeWave fills it), and the
      maker/sponsor where the pack names none (mergeWave, 28.11.2026);
    - a new kit for every outfield season/type/variant the pack does not hold at all.
  content/manual/kit-archive-<club>.json — maker and sponsor filled where the drawn archive kit names none (field by field,
    never overwritten; the source is added to the kit's sources).
  The goalkeeper, pre-season, training and concept shirts are left out (not match kits).

Approval: single publisher, under the owner's standing decision of 8.10.2026 that kit records need no second source
(the same footing as every wave-kit-archive-2026-11-15 file).

  python3 scripts/kits/import-fka-collection.py <club> <prefix> <Club display name> [--bw-suspect]
"""
import json, os, re, sys

DATE = '2026-11-28'
club, prefix, name = sys.argv[1:4]
# --bw-suspect: a club whose colours are not black/white/grey — an old picture that shows only those is a black-and-white photograph
BW = '--bw-suspect' in sys.argv[4:]
GREYS = {'white', 'off-white', 'black', 'gray', 'grey', 'silver', 'brown'}
rows = json.load(open(f'research-staging/kits-fka/{club}.json', encoding='utf-8'))
PATH = re.compile(r'^/(?P<slug>.+?)-(?P<season>\d{4}(?:-\d{2,4})?)-(?P<type>[a-z0-9-]+?)-kit-(?P<id>\d+)/?$')
SKIP_TYPE = re.compile(r'^(gk|goalkeeper|pre-?season|training|warm|concept|fan|prototype|leaked)', re.I)
MAIN = {'home', 'away', 'third', 'fourth'}


def season_of(raw):
    a, _, b = raw.partition('-')
    return f'{a}/{b[-2:] if len(b) == 4 and b[:2] == a[:2] else b}' if b else a


def type_of(raw):
    t = raw.replace('-', ' ').strip().lower()
    return re.sub(r'\s+', ' ', t)


def colours(raw):
    return '/'.join(c.strip().lower() for c in (raw or '').split('/') if c.strip())


def real(v):
    v = (v or '').strip()
    return None if not v or re.fullmatch(r'(?i)-|none|unknown|n/a|in[- ]?house|unbranded', v) else v


kits = []
for r in rows:
    m = PATH.match(r['path'])
    if not m:
        continue
    t = type_of(m['type'])
    if SKIP_TYPE.match(t):
        continue
    kits.append({'fka': m['id'], 'url': 'https://www.footballkitarchive.com' + r['path'], 'season': season_of(m['season']), 'type': t,
                 'design': (r.get('Design') or '').lower() or None, 'colors': colours(r.get('Colors')) or None,
                 'maker': real(r.get('Brand')), 'sponsor': real(r.get('Sponsor'))})
kits.sort(key=lambda k: (k['season'], k['type'], int(k['fka'])))

# every kit the club's pack files hold (core + every wave; this wave is merged last, so it fills any of them by id)
import glob
pack, seen_ids = {}, set()
for path in sorted(glob.glob(f'club-packs/{club}/*.json')):
    if 'wave-kit-archive-fka-' in path:
        continue
    try:
        doc = json.load(open(path, encoding='utf-8'))
    except Exception:
        continue
    for f in (doc.get('kits') or []) if isinstance(doc, dict) else []:
        v = f.get('value') or {}
        if f.get('id') in seen_ids or not v.get('season'):
            continue
        seen_ids.add(f['id'])
        pack.setdefault((v.get('season'), (v.get('type') or 'home').lower()), []).append(f)

src = lambda k: {'id': f'{prefix}-fka-s-{k["fka"]}', 'title': f'{name} {k["season"]} {k["type"]} kit — Football Kit Archive', 'url': k['url'],
                 'publisher': 'Football Kit Archive', 'language': 'en', 'checkedAt': DATE, 'access': 'available'}
NOTE = ('Season, type, design, colours, maker and sponsor as Football Kit Archive lists them on the kit\'s own page, collected '
        f'{DATE}. Single publisher, approved under the owner\'s standing decision of 8.10.2026 that kit records need no second source.')
rec = lambda kid, k, value: {'id': kid, 'value': value, 'sources': [f'{prefix}-fka-s-{k["fka"]}'], 'confidence': 2, 'status': 'approved',
                             'researchedAt': DATE, 'parserCertainty': 'high', 'conflictFree': True, 'approvedAt': DATE,
                             'approvedBy': f'editorial:{DATE}', 'notes': NOTE}
value = lambda k: {k2: v for k2, v in {'name': f'{name} {k["season"]} {k["type"]}', 'season': k['season'], 'type': k['type'],
                                       'manufacturer': k['maker'], 'sponsor': k['sponsor'],
                                       'construction': {'colors': k['colors'], 'design': k['design']} if k['colors'] else None,
                                       'reference': k['url']}.items() if v}

out_kits, out_src, fills, added, skipped = [], [], 0, 0, []
seen = set()
for k in kits:
    key = (k['season'], k['type'])
    first = key not in seen
    seen.add(key)
    if BW and k['season'] < '1980' and k['colors'] and set(k['colors'].split('/')) <= GREYS:
        skipped.append({'what': f'{name} {k["season"]} {k["type"]} (Football Kit Archive {k["fka"]})', 'url': k['url'],
                        'reason': 'Left out, not drawn: colours read from a black-and-white photograph (not the club\'s colours).'})
        continue
    if not k['colors']:
        skipped.append({'what': f'{name} {k["season"]} {k["type"]} (Football Kit Archive {k["fka"]})', 'url': k['url'],
                        'reason': 'Left out, not drawn: the page names no colours.'})
        continue
    have = pack.get(key, [])
    if first and have:
        # fill the pack's own record(s) of this season and type: same id → mergeWave fills colours (and maker/sponsor) it lacks
        for f in have:
            out_kits.append(rec(f['id'], k, value(k)))
            fills += 1
    else:
        out_kits.append(rec(f'{prefix}-fka-{k["fka"]}', k, value(k)))
        added += 1
    out_src.append(src(k))

wave = {'schemaVersion': 1, 'clubId': club, 'contentLocale': 'en',
        'note': f'Kit archive completion ({DATE}): every outfield kit Football Kit Archive lists for the club. Same season and type as a '
                'pack kit → fills that kit\'s missing colours, maker and sponsor (same id); otherwise a new kit. Goalkeeper, '
                'pre-season and training shirts left out.',
        'sources': out_src, 'kits': out_kits, 'skipped': skipped}
json.dump(wave, open(f'club-packs/{club}/wave-kit-archive-fka-{DATE}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# the drawn archive: maker/sponsor where it names none, from the first FKA variant of the same season and type
arch_path = f'content/manual/kit-archive-{club}.json'
filled_arch = 0
if os.path.exists(arch_path):
    arch = json.load(open(arch_path, encoding='utf-8'))
    first = {}
    for k in kits:
        first.setdefault((k['season'], 'goalkeeper' if k['type'] == 'gk' else k['type']), k)
    for a in arch['kits']:
        k = first.get((a['season'], a['type']))
        if not k:
            continue
        changed = False
        for fld, val in (('maker', k['maker']), ('sponsor', k['sponsor'])):
            if not a.get(fld) and val:
                a[fld] = val
                changed = True
        if not a.get('reference') and k['url']:
            a['reference'] = k['url']
        if changed:
            a.setdefault('sources', [])
            if f'{prefix}-fka-s-{k["fka"]}' not in a['sources']:
                a['sources'].append(f'{prefix}-fka-s-{k["fka"]}')
            filled_arch += 1
    json.dump(arch, open(arch_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open(arch_path, 'a').write('\n')

print(f'{club}: {len(kits)} outfield kits on FKA · {fills} pack kits filled · {added} new kits · {len(skipped)} skipped · '
      f'{filled_arch} drawn archive kits got maker/sponsor')
