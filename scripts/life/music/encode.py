"""LIFE music: the owner's own tracks (Drive folder 1ef4Pra2AL7vulTKsDxYDpuHB9ua-2vak, shared by link) into small
background files the game streams. Runs in GitHub Actions (life-music.yml), never on the owner's machine.

Each track becomes <id>.webm (Opus ~64 kbps stereo) and <id>.m4a (AAC fallback for Safari), loudness-normalised to
about -20 LUFS integrated (two-pass loudnorm), with a 1.5 s fade at both ends so a loop or crossfade never clicks.
public/life/music/manifest.json lists id, title, seconds, BPM estimate, measured loudness and mood tags.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

URL = 'https://drive.usercontent.google.com/download?id={id}&export=download&confirm=t'
FOLDER = '1ef4Pra2AL7vulTKsDxYDpuHB9ua-2vak'
TARGET_LUFS = -20.0

# id, Drive file id, Drive title, mood tags (the director reads tags, never titles)
TRACKS = [
    ('cobblestone-pursuit', '1E3e5WrBa93pEwCAPerMwxd2mOIciTqYu', 'Fanlife_cobblestone_pursuit', ['urgent', 'chase', 'street']),
    ('daysounds', '1xDoCo0eOn4cTjISWNFm3LEi4qceBDlJe', 'Fanlife daysounds', ['roam', 'day', 'light']),
    ('third-table', '1xZRkSJ2DbPnhLiJgQ-TVTFxOkn-3HkZ0', 'Fanlife third_table_from_the_left', ['slow', 'indoor', 'kiosk', 'talk']),
    ('way-to-syntagma', '1lOT6NY02JE-1TnMPcj5yvRn_ggJ39XuI', 'Fanlife way to syntgama', ['travel', 'away', 'greek', 'rhythmic']),
    ('hustle', '1ZUl4Bnq3x8AEI-Z0LO8jnnNFjZtggToX', 'Fanlife_hustle', ['urgent', 'rhythmic', 'preparation']),
    ('vocal-background', '1-LqFKKuJuEAW-ImGtSZYNEZb0jeEelRJ', 'Fanlife vocal background', ['talk', 'under', 'slow']),
    ('street-match-point', '1EYs03x3KD5YT2eYVBIncOdV3TVJCoGMS', 'Fanlife street_match_point', ['urgent', 'match', 'crowd', 'rhythmic']),
    ('greek-vibe', '13xoq4b-etOuq8Gb4vp9RaBVY-K5xNpuN', 'Fanlife greek vibe', ['greek', 'roam', 'town']),
    ('daybyday', '1xXRDda-PlO4v80n4lnJ_0RkGehk6R01y', 'Fanlife daybyday', ['roam', 'day', 'reflective', 'home']),
    # the second album (18.12.2026): uploaded by the owner into the session, not on Drive; encode with --src <dir of id.mp3>
    ('maps-of-copper-and-clay', None, 'Maps of Copper and Clay', ['map', 'memory', 'travel']),
    ('steps-to-the-terrace', None, 'Steps to the Terrace', ['payoff', 'matchday', 'ending']),
    ('cobblestones-and-saltwater', None, 'Cobblestones and Saltwater', ['urgent', 'chase', 'away', 'coast']),
    ('against-the-concrete-wall', None, 'Against the Concrete Wall', ['drama', 'choice', 'miss', 'hall']),
]


def fetch(file_id: str, dst: Path) -> None:
    last = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(URL.format(id=file_id), headers={'User-Agent': 'fanlife-studio/1.0'})
            with urllib.request.urlopen(req, timeout=300) as r:
                data = r.read()
            if data[:15].lower().startswith(b'<!doctype html') or data[:5].lower() == b'<html':
                raise OSError('Drive answered with a web page, not the file (is it still shared by link?)')
            if len(data) < 10_000:
                raise OSError(f'only {len(data)} bytes')
            dst.write_bytes(data)
            return
        except OSError as e:
            last = e
            print(f'  retry {file_id}: {e}', file=sys.stderr)
            time.sleep(4 * (attempt + 1))
    raise OSError(str(last))


def run(cmd: list[str]) -> str:
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(p.stderr[-2000:])
    return p.stderr


def seconds(src: Path) -> float:
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(src)],
                         capture_output=True, text=True).stdout.strip()
    return float(out)


def measure(src: Path) -> dict:
    err = run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(src), '-af',
               f'loudnorm=I={TARGET_LUFS}:TP=-2:LRA=11:print_format=json', '-f', 'null', '-'])
    block = err[err.rindex('{'):err.rindex('}') + 1]
    return json.loads(block)


def bpm(src: Path) -> int | None:
    try:
        import librosa  # noqa: WPS433
        y, sr = librosa.load(str(src), sr=22050, mono=True, duration=90)
        tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
        t = float(tempo[0] if hasattr(tempo, '__len__') else tempo)
        return int(round(t)) if t > 0 else None
    except Exception as e:  # tempo is a hint, never a blocker
        print(f'  bpm skipped: {e}', file=sys.stderr)
        return None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='public/life/music')
    ap.add_argument('--work', default='/tmp/life-music')
    ap.add_argument('--src', default=None, help='a folder of <id>.mp3 for tracks with no Drive id (or to skip Drive)')
    ap.add_argument('--only', default=None, help='comma-separated ids; the rest of the manifest is kept as it is')
    a = ap.parse_args()
    only = set(a.only.split(',')) if a.only else None
    out, work = Path(a.out), Path(a.work)
    out.mkdir(parents=True, exist_ok=True)
    work.mkdir(parents=True, exist_ok=True)
    tracks, failed = [], []
    for tid, fid, title, tags in TRACKS:
        if only and tid not in only:
            continue
        src = work / f'{tid}.mp3'
        local = Path(a.src) / f'{tid}.mp3' if a.src else None
        try:
            if local and local.exists():
                src = local
            elif fid is None:
                raise OSError('no Drive id: pass --src with the uploaded file')
            else:
                print(f'{tid}: download {fid}')
                fetch(fid, src)
        except OSError as e:
            failed.append({'id': tid, 'drive': fid, 'title': title, 'error': str(e)})
            continue
        dur = seconds(src)
        m = measure(src)
        fade = 1.5
        norm = (f"loudnorm=I={TARGET_LUFS}:TP=-2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
                f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,"
                f"afade=t=in:d={fade},afade=t=out:st={max(0.0, dur - fade):.2f}:d={fade},aresample=48000")
        run(['ffmpeg', '-y', '-hide_banner', '-i', str(src), '-af', norm, '-ac', '2', '-c:a', 'libopus', '-b:a', '64k',
             '-vbr', 'on', '-map_metadata', '-1', str(out / f'{tid}.webm')])
        run(['ffmpeg', '-y', '-hide_banner', '-i', str(src), '-af', norm.replace('aresample=48000', 'aresample=44100'),
             '-ac', '2', '-c:a', 'aac', '-b:a', '80k', '-movflags', '+faststart', '-map_metadata', '-1',
             str(out / f'{tid}.m4a')])
        after = measure(out / f'{tid}.webm')
        tracks.append({
            'id': tid, 'title': title, 'seconds': round(dur, 2), 'bpm': bpm(src),
            'lufs': round(float(after['input_i']), 1), 'sourceLufs': round(float(m['input_i']), 1),
            'tags': tags, 'drive': fid,
            'bytes': {'webm': (out / f'{tid}.webm').stat().st_size, 'm4a': (out / f'{tid}.m4a').stat().st_size},
        })
        print(f'  {dur:.0f}s  {m["input_i"]} -> {after["input_i"]} LUFS')
    if only and (out / 'manifest.json').exists():
        prev = json.loads((out / 'manifest.json').read_text())
        done = {t['id'] for t in tracks}
        order = [t[0] for t in TRACKS]
        kept = [t for t in prev.get('tracks', []) if t['id'] not in done]
        tracks = sorted(kept + tracks, key=lambda t: order.index(t['id']) if t['id'] in order else len(order))
        failed = [f for f in prev.get('failed', []) if f['id'] not in done] + failed
    manifest = {
        'provenance': {'owner': 'owner-composed', 'driveFolder': FOLDER, 'licence': "the owner's own music, used with his instruction"},
        'targetLufs': TARGET_LUFS, 'formats': ['webm', 'm4a'], 'tracks': tracks, 'failed': failed,
    }
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    for f in failed:
        print(f'FAILED {f["id"]} ({f["drive"]}): {f["error"]}', file=sys.stderr)
    return 0 if tracks else 1


if __name__ == '__main__':
    sys.exit(main())
