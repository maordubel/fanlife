"""LIFE · the city — the buildings OpenStreetMap does not have, from Overture Maps' Microsoft ML footprints (ODbL-1.0,
© Overture Maps Foundation, Microsoft). Overture's OpenStreetMap buildings are the same buildings (and heights) the
district already reads, so only the ML footprints are kept. Input: an `overturemaps download --type=building` GeoJSON
for the club's box; output: content/life/city/<club>.ml.json in the OSM extract's own metres.
Run: python3 scripts/life/city/overture-ml.py <club> <overture.geojson>"""
import json, math, sys
club, src = sys.argv[1], sys.argv[2]
osm = json.load(open(f'content/life/city/{club}.osm.json'))
lat0, lon0 = osm['origin']; kx = 111320 * math.cos(math.radians(lat0)); kz = 110540
out = []
for f in json.load(open(src))['features']:
    s = (f['properties'].get('sources') or [{}])[0]
    if s.get('dataset') == 'OpenStreetMap' or f['geometry']['type'] != 'Polygon': continue
    ring = f['geometry']['coordinates'][0]
    out.append({'p': [[round((lo - lon0) * kx * 2) / 2, round((lat0 - la) * kz * 2) / 2] for lo, la in ring],
                'h': f['properties'].get('height'), 'f': f['properties'].get('num_floors'), 'c': round(s.get('confidence') or 0, 2)})
json.dump({'club': club, 'source': 'Overture Maps (Microsoft ML Buildings)', 'licence': 'ODbL 1.0, © Overture Maps Foundation, Microsoft', 'release': s.get('version'), 'buildings': out}, open(f'content/life/city/{club}.ml.json', 'w'))
print(club, 'ml buildings', len(out))
