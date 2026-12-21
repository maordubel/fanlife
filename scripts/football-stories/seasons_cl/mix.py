"""Mix a rendered wallchart: music bed (faded, ducked under nothing — the chart is the voice) plus the sound cues.

    python3 mix.py <project dir> <silent.mp4> <out.mp4>
"""
import json, os, subprocess, sys
from pathlib import Path

MUSIC = Path(os.environ.get('MUSIC_DIR', '/home/claude/bi/m1/drive'))
SFX = Path(os.environ.get('SFX_DIR', str(Path(os.path.realpath(__file__)).parents[3] / '.claude/skills/media-use/audio/assets/sfx')))


def mix(proj, video, out):
    c = json.load(open(Path(proj) / 'cues.json'))
    total = c['total']
    mname, off = c['music']
    ins = ['-i', video, '-ss', str(off), '-i', str(MUSIC / mname)]
    fl = [f"[1:a]atrim=0:{total},asetpts=PTS-STARTPTS,volume=0.5,afade=t=in:d=0.6,afade=t=out:st={total - 2.2}:d=2.2[m]"]
    labels = ['[m]']
    for k, cue in enumerate(c['cues']):
        ins += ['-i', str(SFX / f"{cue['sfx']}.mp3")]
        ms = int(cue['t'] * 1000)
        fl.append(f"[{k + 2}:a]adelay={ms}|{ms},volume={cue['gain'] * 0.55}[s{k}]")
        labels.append(f'[s{k}]')
    fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0,alimiter=limit=0.9,atrim=0:{total}[a]")
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *ins, '-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[a]',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', out], check=True)


if __name__ == '__main__':
    mix(*sys.argv[1:4])
