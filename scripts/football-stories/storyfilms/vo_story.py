"""Kokoro VO for a story film: python3 vo_story.py <module> → vo_<module>.wav + <module>_cues.json"""
import json, numpy as np, soundfile as sf, sys, importlib
sys.path.insert(0, '.')
mod = sys.argv[1]; SCENES = importlib.import_module(mod).SCENES
SAY = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
from kokoro_onnx import Kokoro
k = Kokoro('/root/models/kokoro-v1.0.onnx', '/root/models/voices-v1.0.bin')
out = []; t = 0.0; sc = []; sr = 24000
SLOW = ('open_stop', 'bookend', 'open_q', 'four', 'goal', 'strike', 'pen', 'rebound')
for sid, lines in SCENES:
    t0 = t; ls = []
    for i, l in enumerate(lines):
        s = l
        for a, b in SAY.items(): s = s.replace(a, b)
        a, sr = k.create(s, voice='bm_george', speed=1.06, lang='en-gb')
        ls.append({'t': round(t, 2), 'd': round(len(a) / sr, 2), 'text': l})
        gap = 0.35 if i < len(lines) - 1 else 0.75
        if sid in SLOW: gap += 0.45
        if sid == 'open_clock': gap = max(0.05, 1.05 - len(a) / sr) if i < len(lines) - 1 else 1.5
        if sid.startswith('ch'): gap = 0.6
        out.append(a); out.append(np.zeros(int(sr * gap), dtype=a.dtype)); t += len(a) / sr + gap
    sc.append({'id': sid, 't': round(t0, 2), 'end': round(t, 2), 'lines': ls})
sf.write(f'vo_{mod}.wav', np.concatenate(out), sr); json.dump(sc, open(f'{mod}_cues.json', 'w'), indent=1)
print(mod, round(t, 1))
