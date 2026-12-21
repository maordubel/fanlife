"""Kokoro VO for a story film: python3 vo_story.py <module> → vo_<module>.wav + <module>_cues.json"""
import json, numpy as np, soundfile as sf, sys, importlib
sys.path.insert(0, '.')
mod = sys.argv[1]; SCENES = importlib.import_module(mod).SCENES
SAY = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
# pace from the film's structure (directors_room.structures.PACE), so two films never sound alike
_mod = importlib.import_module(mod)
sys.path.insert(0, '/home/claude/fl-st/scripts/football-stories/directors_room')
from structures import PACE
PC = PACE.get(getattr(_mod, 'STRUCTURE', 'countdown'), PACE['countdown'])
SLOW = tuple(getattr(_mod, 'SLOW', ('open_stop', 'bookend', 'open_q', 'four', 'goal', 'strike', 'pen', 'rebound')))
from kokoro_onnx import Kokoro
k = Kokoro('/root/models/kokoro-v1.0.onnx', '/root/models/voices-v1.0.bin')
out = []; t = 0.0; sc = []; sr = 24000
for sid, lines in SCENES:
    t0 = t; ls = []
    for i, l in enumerate(lines):
        s = l
        for a, b in SAY.items(): s = s.replace(a, b)
        a, sr = k.create(s, voice='bm_george', speed=PC['speed'], lang='en-gb')
        ls.append({'t': round(t, 2), 'd': round(len(a) / sr, 2), 'text': l})
        gap = PC['gap'] if i < len(lines) - 1 else PC['scene_gap']
        if sid in SLOW: gap += 0.45
        if sid == 'open_clock': gap = max(0.05, 1.05 - len(a) / sr) if i < len(lines) - 1 else 1.5
        if sid.startswith('ch'): gap = 0.6
        out.append(a); out.append(np.zeros(int(sr * gap), dtype=a.dtype)); t += len(a) / sr + gap
    sc.append({'id': sid, 't': round(t0, 2), 'end': round(t, 2), 'lines': ls})
sf.write(f'vo_{mod}.wav', np.concatenate(out), sr); json.dump(sc, open(f'{mod}_cues.json', 'w'), indent=1)
print(mod, round(t, 1))
