#!/usr/bin/env python3 -I
"""Maker and sponsor for kits that name none, from the club's supply table (28.11.2026).

content/manual/kit-supply-tables.json holds each club's 'Kit manufacturers and shirt sponsors' table. This script:
  - fills content/manual/kit-archive-<club>.json (the drawn archive) field by field, never over a named value.
The pack kits get the same fill at load time (lib/clubs/fka-wave.ts withKitSupply, same rules), so every feature sees it.
Rules (see the table file's note): 'A–B' → seasons A/A+1 … (B-1)/B; 'A–' → A/A+1 only; '—' and two-sponsor cells give nothing;
a season two rows disagree on gets nothing. Goalkeeper kits are included (the shirt sponsor is the club's).

  python3 scripts/kits/fill-from-supply-table.py <club> [<club> ...]
"""
import json, os, re, sys

DATE = '2026-11-28'
T = json.load(open('content/manual/kit-supply-tables.json', encoding='utf-8'))['clubs']


def seasons(period):
    m = re.fullmatch(r'(\d{4})[–-](\d{4})?', period)
    if not m:
        return []
    a = int(m[1])
    b = int(m[2]) if m[2] else a + 1
    # before 1975 makers' marks were not printed on shirts: a table maker there would draw a logo the shirt never had
    return [f'{y}/{str(y + 1)[-2:]}' for y in range(max(a, 1975), b)]


def table(club):
    got = {'maker': {}, 'sponsor': {}}
    for period, maker, sponsor in T[club]['rows']:
        for s in seasons(period):
            for fld, val in (('maker', maker), ('sponsor', sponsor)):
                if not val or val in '—–-' or ' / ' in val:
                    continue
                prev = got[fld].get(s)
                got[fld][s] = val if prev in (None, val) else False   # False = rows disagree → nothing
    return {f: {s: v for s, v in d.items() if v} for f, d in got.items()}


for club in sys.argv[1:]:
    tab, url = table(club), T[club]['url']
    sid = f'{club}-wiki-kit-supply'
    arch_path = next((p for p in (f'content/manual/kit-archive-{club}.json', f'content/manual/kit-{club}.json') if os.path.exists(p)), '')
    n_arch = 0
    if arch_path:
        arch = json.load(open(arch_path, encoding='utf-8'))
        for a in arch['kits']:
            hit = False
            for fld in ('maker', 'sponsor'):
                if not a.get(fld) and tab[fld].get(a['season']):
                    a[fld] = tab[fld][a['season']]
                    hit = True
            if hit:
                a.setdefault('sources', [])
                if sid not in a['sources']:
                    a['sources'].append(sid)
                n_arch += 1
        with open(arch_path, 'w', encoding='utf-8') as fh:
            json.dump(arch, fh, ensure_ascii=False, indent=1)
            fh.write('\n')
    print(f'{club}: {n_arch} drawn archive kits filled')
