"""Merge the shards' manifests (build.py --shard) into public/life/vo/manifest.json, keeping only lines whose two files exist
and that lines.json still lists. Run after the shards' files are in public/life/vo."""
import glob, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', 'public', 'life', 'vo')
live = {r['id'] for r in json.load(open(os.path.join(HERE, 'lines.json')))}
man = {}
for p in [os.path.join(OUT, 'manifest.json')] + sorted(glob.glob(os.path.join(OUT, 'manifest.shard-*.json'))):
    if os.path.exists(p):
        man.update(json.load(open(p)))
for p in glob.glob(os.path.join(OUT, 'manifest.shard-*.json')):
    os.remove(p)
man = {k: v for k, v in man.items() if k in live and os.path.exists(os.path.join(OUT, k + '.webm')) and os.path.exists(os.path.join(OUT, k + '.m4a'))}
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), separators=(',', ':'), sort_keys=True)
print(len(man), 'voiced of', len(live))
