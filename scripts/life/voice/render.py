"""LIFE · voice: render every line with Kokoro (free, open weights) into public/life/voice/<who>/<key>.ogg + voice-manifest.json.
Run by .github/workflows/life-voice.yml (espeak-ng, ffmpeg, kokoro). Lines come from scripts/life/voice/lines.ts on stdin."""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro import KPipeline

# the narrator is the studio's George, dry, close and deep: no echo, no exciter (rule life-narrator-george)
NARRATOR = ('aresample=48000,highpass=f=48,asubboost=dry=1:wet=.55:boost=2:decay=.25:feedback=.3:cutoff=115:slope=.5:delay=8,bass=g=5:f=135:w=.8,equalizer=f=360:t=q:w=1.2:g=-3,'
            'equalizer=f=2600:t=q:w=1.2:g=1.5,deesser=i=0.35:m=0.5:f=0.5:s=o,treble=g=-1.5:f=7500,acompressor=threshold=-22dB:ratio=3:attack=8:release=140:makeup=2')
FX = {True: NARRATOR, False: 'highpass=f=70,acompressor=threshold=-18dB:ratio=2.5'}

lines = json.load(sys.stdin)
pipes = {}
man_path = 'public/life/voice/voice-manifest.json'
man = set(json.load(open(man_path))) if os.path.exists(man_path) else set()
for L in lines:
    lang = 'b' if L['voice'].startswith('b') else 'a'
    p = pipes.setdefault(lang, KPipeline(lang_code=lang))
    # the narrator is a man telling it, not reading it: a touch slower, a breath between sentences
    text = L['text'].replace('. ', '. ... ')
    audio = np.concatenate([a for _, _, a in p(text, voice=L['voice'], speed=0.9)])
    d = f"public/life/voice/{L['who']}"; os.makedirs(d, exist_ok=True)
    sf.write('/tmp/line.wav', audio, 24000)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/line.wav', '-af', FX[L['who'] == 'narrator'] + ',loudnorm=I=-16:TP=-1.5', '-c:a', 'libopus', '-b:a', '40k', f"{d}/{L['key']}.ogg"], check=True)
    man.add(f"{L['who']}/{L['key']}")
json.dump(sorted(man), open(man_path, 'w'))
print(len(man), 'lines')
