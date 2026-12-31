#!/usr/bin/env python3
"""Where a track is quiet and where it lands. python drops.py [track-name|file ...]   (no name: every track of the owner's)
Prints, per track: length, the landings (second, how many dB it jumps, how loud it then is) and the level every 8 s. Needs ffmpeg, numpy."""
import glob, os, subprocess, sys
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
KNOWN = {os.path.basename(f).rsplit('.', 1)[0]: f for p in ('public/life/music/*.m4a', 'scripts/football-stories/studio/kit/music/dubelteam/*.mp3') for f in sorted(glob.glob(os.path.join(ROOT, p)))}
def look(f, sr=12000, hop=.05):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); h = int(sr * hop)
    d = 20 * np.log10(np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)]) + 1e-5)
    j = np.array([np.median(d[i:i + 50]) - np.median(d[i - 30:i]) for i in range(40, max(41, len(d) - 60))]); out = []
    for _ in range(5):
        i = int(j.argmax())
        if j[i] < 6: break
        out.append((round((i + 40) * hop, 2), round(float(j[i]), 1), round(float(np.median(d[i + 40:i + 100])), 1))); j[max(0, i - 100):i + 100] = -99
    return len(x) / sr, sorted(out), [round(float(d[i:i + 160].mean())) for i in range(0, len(d), 160)]
for n in sys.argv[1:] or KNOWN:
    f = n if os.path.exists(n) else KNOWN.get(n)
    if not f: print(n, 'is not one of the owner\'s tracks:', ', '.join(KNOWN)); continue
    s, hits, level = look(f); print(f'{os.path.basename(f)}  {s:.1f} s\n  lands: ' + ('; '.join(f'{t} s (+{a} dB, {b} dBFS)' for t, a, b in hits) or 'nowhere, it is one level') + f'\n  level: {" ".join(map(str, level))}')
