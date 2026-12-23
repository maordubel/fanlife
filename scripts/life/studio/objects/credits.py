"""LIFE · studio: every shipped model's makers into the asset register, which the credits page reads.
  python3 -I credits.py <credits.json> ...      (fetch.py writes one beside what it brings)
One row for each file under public/life/studio made from open models (CC BY 4.0: author, licence, address; `makers` holds the
rest where a scene is made of several), and one
for what the workshop made itself. Run again after a model is added or leaves: only the `life-studio-objects-` rows change."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f'{HERE}/../../../..'); REG = f'{ROOT}/content/manual/asset-provenance.json'; OUT = f'{ROOT}/public/life/studio'
who = {}
for f in sys.argv[1:]:
    for c in json.load(open(f)): who[c['id']] = c
shipped = {f[:-4]: k for k in ('vehicles', 'street', 'small') for f in os.listdir(f'{OUT}/{k}') if f.endswith('.glb') and not f.endswith(('-lod1.glb', '-m.glb'))}
# a file is claimed by one row: the models it is made from are that row's makers, each with its own address
groups, own = {}, set()
for r in [r for f in ('vehicles', 'street') for r in json.load(open(f'{HERE}/{f}.json'))['vehicles']]:
    if r['id'] not in shipped: continue
    refs = sorted({s['src'].split(':')[1] for s in r.get('sources') or [r] if not s['src'].startswith('own:')} | {w['src'].split(':')[1] for w in ([r['wheels']] if isinstance(r.get('wheels'), dict) else []) if 'src' in w})
    if refs: groups.setdefault(tuple(refs), []).append(r['id'])
    else: own.add(r['id'])
files = lambda ids: [f'{shipped[i]}/{i}{e}.glb' for i in sorted(ids) for e in ('', '-lod1', '-m')]
bad = {u for g in groups for u in g if u not in who}
if bad: raise SystemExit('no maker known for ' + ', '.join(sorted(bad)))
title = lambda u: f"{who[u]['name'].strip()} · {who[u]['author'].strip()} · {who[u]['licence']}"
rows = [{'key': f'life-studio-objects-{ids[0]}', 'kind': 'prop', 'origin': 'free-licence', 'folder': 'public/life/studio', 'match': files(ids), 'sourceUrl': who[g[0]]['url'], 'sourceTitle': title(g[0]),
         **({'makers': [{'title': title(u), 'url': who[u]['url']} for u in g[1:]]} if len(g) > 1 else {}),
         'treatment': ['simplify-mesh', 'bake', 'encode-webp', 'meshopt', 'de-yellow'], 'confidence': 2,
         'noteHe': 'מודל פתוח שעובד בבלנדר: גודל אמיתי, סמלים ולוחיות זרות הוסרו, צבע, אבק ובלאי של השנים, שלוש רמות פירוט.'} for g, ids in groups.items()]
rows.append({'key': 'life-studio-objects-own', 'kind': 'prop', 'origin': 'procedural', 'folder': 'public/life/studio', 'match': files(own) + ['vehicles/plates.webp', 'vehicles/plates-normal.webp'], 'sourceUrl': None,
             'sourceTitle': 'scripts/life/studio/objects/goods.py + prints.py + plates.py (Blender 4.2 LTS), 22.12.2026', 'treatment': ['bake', 'encode-webp', 'meshopt'], 'confidence': 2,
             'noteHe': 'סחורת הקיוסק, העיתונים, השולחנות, הכוסות, הדומינו ולוחיות הרישוי נבנו מקוד שבמאגר: בלי מותג, בלי מספר רכב אמיתי.'})
d = json.load(open(REG)); L = d['records']; at = next((i for i, r in enumerate(L) if r['key'].startswith('life-studio-objects-')), len(L)); L = [r for r in L if not r['key'].startswith('life-studio-objects-')]
d['records'] = L[:at] + rows + L[at:]; open(REG, 'w').write(json.dumps(d, ensure_ascii=False, indent=2) + '\n'); print(len(rows), 'rows')
