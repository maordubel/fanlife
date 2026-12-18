"""LIFE · CINEMA — the voices. Makes public/life/vo/<id>.webm (Opus) and .m4a (AAC) for every line in lines.json that has
no file yet, and writes manifest.json ({id: seconds}). Free and local: Kokoro-82M (Apache-2.0) through kokoro-onnx.

Run (cloud workspace or the Actions job): pip install kokoro-onnx soundfile; fetch kokoro-v1.0.onnx and voices-v1.0.bin
from github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0); python3 scripts/life/vo/build.py <model dir>
"""
import json, os, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', 'public', 'life', 'vo')
model_dir = sys.argv[1] if len(sys.argv) > 1 else '.'
# a shard of the work (the Actions job runs several side by side): --shard i/n, and the shard's manifest is its own file
shard = next((a.split('=', 1)[1] for a in sys.argv[2:] if a.startswith('--shard=')), None)
si, sn = (int(shard.split('/')[0]), int(shard.split('/')[1])) if shard else (0, 1)
k = Kokoro(os.path.join(model_dir, 'kokoro-v1.0.onnx'), os.path.join(model_dir, 'voices-v1.0.bin'))
rows = json.load(open(os.path.join(HERE, 'lines.json')))
os.makedirs(OUT, exist_ok=True)
base_man = os.path.join(OUT, 'manifest.json')
man_path = base_man if sn == 1 else os.path.join(OUT, f'manifest.shard-{si}.json')
man = json.load(open(base_man)) if os.path.exists(base_man) else {}
live = {r['id'] for r in rows}
done = 0
for n, r in enumerate(rows):
    if n % sn != si:
        continue
    if r['id'] in man and os.path.exists(os.path.join(OUT, r['id'] + '.m4a')):
        continue
    lang = 'en-us' if r['voice'].startswith('a') else 'en-gb'
    samples, sr = k.create(r['text'], voice=r['voice'], speed=r['speed'], lang=lang)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, samples, sr)
        base = os.path.join(OUT, r['id'])
        # a breath of silence either side, loudness evened out under the score
        af = 'adelay=120|120,apad=pad_dur=0.25,loudnorm=I=-18:TP=-2:LRA=7'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-af', af, '-ac', '1', '-c:a', 'libopus', '-b:a', '24k', base + '.webm'], check=True)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w.name, '-af', af, '-ac', '1', '-c:a', 'aac', '-b:a', '40k', '-movflags', '+faststart', base + '.m4a'], check=True)
    man[r['id']] = round(len(samples) / sr + 0.37, 2)
    done += 1
    if done % 25 == 0:
        json.dump(man, open(man_path, 'w'), separators=(',', ':'), sort_keys=True)
        print(done, 'made', flush=True)
# a line the game no longer says loses its file (the whole run only: a shard sees part of the list)
for stale in ([i for i in man if i not in live] if sn == 1 else []):
    man.pop(stale)
    for ext in ('.webm', '.m4a'):
        p = os.path.join(OUT, stale + ext)
        if os.path.exists(p): os.remove(p)
json.dump(man, open(man_path, 'w'), separators=(',', ':'), sort_keys=True)
print('total', len(man), 'made now', done)
