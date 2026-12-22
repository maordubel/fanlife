"""LIFE · studio: bring source models and materials into $SRC, with who made them and under what licence.

  python3 fetch.py objaverse:<uid> ...          a Sketchfab model from the open Objaverse set (CC0 and CC BY only)
  python3 fetch.py polyhaven:<asset>[@1k|2k] ...  a Poly Haven model, texture set or sky (CC0)
  python3 fetch.py ambientcg:<asset>[@1K-JPG] ...  an ambientCG material (CC0)

Every file is followed by a line in $SRC/credits.json {id, name, author, licence, url}; a licence that is not CC0 or CC BY
stops the job. A model that ships in the game copies its line into content/manual/asset-provenance.json.
"""
import gzip, io, json, os, sys, time, urllib.request, zipfile

SRC = os.environ.get('SRC', '/tmp/src'); os.makedirs(SRC, exist_ok=True)
HF = 'https://huggingface.co/datasets/allenai/objaverse/resolve/main/'
OK = {'cc0': 'CC0 1.0', 'by': 'CC BY 4.0'}


def get(url):
    for wait in (5, 20, 60, 0):   # a machine's network can be slow to answer: four tries, then the real error
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'asset-fetch/1.0'}), timeout=180).read()
        except OSError:
            if not wait: raise
            time.sleep(wait)


def objaverse(uid):
    global PATHS
    if 'PATHS' not in globals(): PATHS = json.loads(gzip.decompress(get(HF + 'object-paths.json.gz')))
    p = PATHS[uid]; meta = json.loads(gzip.decompress(get(HF + f"metadata/{p.split('/')[1]}.json.gz")))[uid]
    if meta['license'] not in OK: raise SystemExit(f"{uid}: licence {meta['license']} may not ship")
    out = f'{SRC}/{uid}.glb'; open(out, 'wb').write(get(HF + p))
    return {'id': uid, 'file': out, 'name': meta['name'], 'author': meta['user']['displayName'], 'licence': OK[meta['license']], 'url': meta['viewerUrl']}


def polyhaven(ref):
    a, _, res = ref.partition('@'); res = res or '1k'
    info, files = json.loads(get(f'https://api.polyhaven.com/info/{a}')), json.loads(get(f'https://api.polyhaven.com/files/{a}'))
    d = f'{SRC}/{a}'; os.makedirs(d, exist_ok=True)
    if 'gltf' in files:
        g = files['gltf'][res]['gltf']; todo = {os.path.basename(g['url']): g['url'], **{k: v['url'] for k, v in g.get('include', {}).items()}}
    elif 'hdri' in files: todo = {f'{a}.hdr': files['hdri'][res]['hdr']['url']}
    else: todo = {os.path.basename(v[res]['jpg']['url']): v[res]['jpg']['url'] for k, v in files.items() if k in ('Diffuse', 'nor_gl', 'arm', 'Rough', 'Displacement', 'AO') and 'jpg' in v.get(res, {})}
    for k, u in todo.items():
        os.makedirs(os.path.dirname(f'{d}/{k}'), exist_ok=True); open(f'{d}/{k}', 'wb').write(get(u))
    return {'id': a, 'file': d, 'name': info['name'], 'author': ', '.join(info.get('authors', {})), 'licence': OK['cc0'], 'url': f'https://polyhaven.com/a/{a}'}


def ambientcg(ref):
    a, _, res = ref.partition('@'); d = f'{SRC}/{a}'
    zipfile.ZipFile(io.BytesIO(get(f"https://ambientcg.com/get?file={a}_{res or '1K-JPG'}.zip"))).extractall(d)
    return {'id': a, 'file': d, 'name': a, 'author': 'ambientCG', 'licence': OK['cc0'], 'url': f'https://ambientcg.com/a/{a}'}


if __name__ == '__main__':
    f = f'{SRC}/credits.json'; had = json.load(open(f)) if os.path.exists(f) else []
    for ref in sys.argv[1:]:
        kind, _, rest = ref.partition(':'); row = {'objaverse': objaverse, 'polyhaven': polyhaven, 'ambientcg': ambientcg}[kind](rest)
        had = [r for r in had if r['id'] != row['id']] + [row]; print(row['name'], '|', row['author'], '|', row['licence'], flush=True)
    json.dump(had, open(f, 'w'), indent=1, ensure_ascii=False)
    out = os.environ.get('OUT')
    if out: json.dump(had, open(f'{out}/credits.json', 'w'), indent=1, ensure_ascii=False)
