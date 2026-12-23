#!/usr/bin/env python3
"""LIFE · the city — the buildings OpenStreetMap does not have in Athens' quarters, from Overture Maps (Microsoft and
Google footprints), straight from the public bucket: content/life/city/athens/<quarter>.ml.json in the extract's own
metres. Licence: ODbL 1.0 / CDLA-Permissive-2.0. Run: python3 scripts/life/city/athens-ml.py  (duckdb with spatial)"""
import json, math, sys, duckdb
RELEASE = '2026-12-16.0'
con = duckdb.connect(); con.execute("install httpfs; load httpfs; install spatial; load spatial; set s3_region='us-west-2'")
only = sys.argv[1:]
for q in ['exarchia', 'kentro', 'kypseli', 'nea-filadelfeia', 'piraeus']:
  if only and q not in only: continue
  osm = json.load(open(f'content/life/city/athens/{q}.osm.json')); b = osm['bbox']; lat0, lon0 = osm['origin']
  kx = 111320 * math.cos(math.radians(lat0)); kz = 110540
  rows = con.execute(f"""select st_asgeojson(geometry), height, num_floors, sources[1].dataset, sources[1].confidence
    from read_parquet('s3://overturemaps-us-west-2/release/{RELEASE}/theme=buildings/type=building/*', hive_partitioning=1)
    where bbox.xmin between {b['w']} and {b['e']} and bbox.ymin between {b['s']} and {b['n']}""").fetchall()
  out, tall = [], 0
  for g, h, f, ds, c in rows:
    if h or f: tall += 1
    if ds == 'OpenStreetMap': continue
    g = json.loads(g)
    if g['type'] != 'Polygon': continue
    out.append({'p': [[round((lo - lon0) * kx * 2) / 2, round((lat0 - la) * kz * 2) / 2] for lo, la in g['coordinates'][0]], 'h': h, 'f': f, 'c': round(c or 0, 2)})
  json.dump({'club': f'athens-{q}', 'source': 'Overture Maps (Microsoft, Google footprints)', 'licence': 'ODbL 1.0 / CDLA-Permissive-2.0, © Overture Maps Foundation', 'release': RELEASE, 'buildings': out}, open(f'content/life/city/athens/{q}.ml.json', 'w'), separators=(',', ':'))
  print(q, 'overture', len(rows), 'with height or floors', tall, 'not in OSM', len(out), flush=True)
