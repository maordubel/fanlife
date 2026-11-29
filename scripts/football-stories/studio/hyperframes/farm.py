"""The render farm (owner, 29.11.2026: "a good studio with an organised, effective production crew"): a film's HyperFrames
page is cut into time segments rendered side by side on free GitHub runners (.github/workflows/stories-render-farm.yml),
then joined frame-exact. Measured before: one 4-core runner drew a 7-minute film in 66 minutes.

The worker's side (`render`): pack the page, hand it to the farm through a draft release of this repository (free on a
public repository, deleted when the film is joined), dispatch the farm, wait for every segment, join them. Anything that
goes wrong returns False, and the worker draws the film itself as before — the farm can make a film faster, never stop one.

The farm's side (`python -m studio.hyperframes.farm segment …`): one segment, with the same browser and the same encode.

    python -m studio.hyperframes.farm segment --project DIR --out seg.mp4 --start 0 --end 60 --fps 25
"""
from __future__ import annotations

import argparse
import json
import math
import os
import subprocess
import tarfile
import time
import urllib.error
import urllib.request
from pathlib import Path

API = 'https://api.github.com'
WORKFLOW = 'stories-render-farm.yml'
MIN_FILM_S = 150.0     # a film shorter than this is drawn faster at home than the farm can start
SEG_S = 55.0           # about a minute a runner: setup is ~3 minutes, a minute of film ~8 minutes to draw
MAX_SEGMENTS = 8       # two lanes x eight stays inside the 20 runners a free account runs at once
WAIT_S = 50 * 60       # the farm has this long; after it the worker draws the film itself


def plan_segments(duration: float, fps: int, n: int | None = None) -> list[tuple[float, float]]:
    """Whole-frame segments covering the film: [(start_s, end_s)], the last ending on the film's last frame."""
    frames = int(round(duration * fps))
    n = n or max(2, min(MAX_SEGMENTS, math.ceil(duration / SEG_S)))
    per = math.ceil(frames / n)
    out = []
    for i in range(n):
        a, z = i * per, min(frames, (i + 1) * per)
        if a < z:
            out.append((a / fps, z / fps))
    return out


def _req(method: str, url: str, token: str, data: bytes | None = None, ctype: str = 'application/json',
         accept: str = 'application/vnd.github+json', timeout: int = 120) -> tuple[int, bytes]:
    r = urllib.request.Request(url, data=data, method=method, headers={'Authorization': f'Bearer {token}', 'Accept': accept,
                                                                        'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': ctype})
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def enabled(duration: float) -> bool:
    return (os.environ.get('STORIES_FARM', '0') == '1' and bool(os.environ.get('GITHUB_TOKEN'))
            and bool(os.environ.get('GITHUB_REPOSITORY')) and duration >= MIN_FILM_S)


def render(project: Path, out: Path, fps: int, duration: float, log, quality: str = 'standard') -> bool:
    """The worker's side. True: `out` is the joined film. False: draw it at home."""
    token, repo = os.environ.get('GITHUB_TOKEN', ''), os.environ.get('GITHUB_REPOSITORY', '')
    segs = plan_segments(duration, fps)
    t0 = time.time()
    tag = f'farm-{os.environ.get("GITHUB_RUN_ID", "local")}-{int(t0)}'
    st, body = _req('POST', f'{API}/repos/{repo}/releases', token,
                    json.dumps({'tag_name': tag, 'name': tag, 'draft': True, 'body': 'Render farm segments (deleted when joined).'}).encode())
    if st != 201:
        log(f'Farm: no release ({st}) — drawing at home')
        return False
    rel = json.loads(body)
    rid = rel['id']
    try:
        pack = out.parent / 'farm-project.tar.gz'
        with tarfile.open(pack, 'w:gz') as tf:
            tf.add(project, arcname='project')
        up = rel['upload_url'].split('{')[0]
        st, _ = _req('POST', f'{up}?name=project.tar.gz', token, pack.read_bytes(), 'application/gzip', timeout=600)
        pack.unlink(missing_ok=True)
        if st != 201:
            log(f'Farm: the page did not upload ({st}) — drawing at home')
            return False
        st, _ = _req('POST', f'{API}/repos/{repo}/actions/workflows/{WORKFLOW}/dispatches', token, json.dumps({
            'ref': os.environ.get('GITHUB_HEAD_REF') or os.environ.get('GITHUB_REF_NAME') or 'main',   # a PR's own branch, not 697/merge
            'inputs': {'release': str(rid), 'segments': json.dumps([[i, round(a, 4), round(z, 4)] for i, (a, z) in enumerate(segs)]),
                       'fps': str(fps), 'quality': quality}}).encode())
        if st != 204:
            log(f'Farm: not dispatched ({st}) — drawing at home')
            return False
        log(f'Farm: {len(segs)} segments of {duration / 60:.1f} min sent to the runners')
        want = {f'seg-{i:03d}.mp4' for i in range(len(segs))}
        assets: dict[str, dict] = {}
        while time.time() - t0 < WAIT_S:
            time.sleep(20)
            st, body = _req('GET', f'{API}/repos/{repo}/releases/{rid}/assets?per_page=100', token)
            if st != 200:
                continue
            assets = {a['name']: a for a in json.loads(body)}
            failed = sorted(n for n in assets if n.endswith('.failed'))
            if failed:
                log(f'Farm: {failed[0]} could not be drawn — drawing at home')
                return False
            if want <= set(assets):
                break
        else:
            log(f'Farm: {len(want - set(assets))} segments still missing after {WAIT_S // 60} min — drawing at home')
            return False
        parts = []
        for i in range(len(segs)):
            a = assets[f'seg-{i:03d}.mp4']
            p = out.parent / f'farm-seg-{i:03d}.mp4'
            st, data = _req('GET', a['url'], token, accept='application/octet-stream', timeout=600)
            if st != 200:
                log(f'Farm: segment {i} did not download ({st}) — drawing at home')
                return False
            p.write_bytes(data)
            parts.append(p)
        lst = out.parent / 'farm-list.txt'
        lst.write_text(''.join(f"file '{p.name}'\n" for p in parts))
        r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', str(out)],
                           cwd=str(out.parent), capture_output=True, text=True)
        for p in [*parts, lst]:
            p.unlink(missing_ok=True)
        if r.returncode != 0 or not out.exists():
            log(f'Farm: the segments did not join ({r.stderr.strip()[:160]}) — drawing at home')
            out.unlink(missing_ok=True)
            return False
        got = _duration(out)
        if got is None or abs(got - duration) > 1.0:
            log(f'Farm: the joined film runs {got}s for {duration:.2f}s — drawing at home')
            out.unlink(missing_ok=True)
            return False
        log(f'Farm: {len(segs)} segments joined in {(time.time() - t0) / 60:.1f} min')
        return True
    finally:
        _req('DELETE', f'{API}/repos/{repo}/releases/{rid}', token)


def _duration(p: Path) -> float | None:
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)],
                           capture_output=True, text=True, check=True)
        return float(r.stdout.strip())
    except (OSError, ValueError, subprocess.CalledProcessError):
        return None


def segment(project: Path, out: Path, start: float, end: float, fps: int, quality: str, log=print) -> None:
    """The farm's side: one segment, with the worker's own browser and encode settings."""
    from .render import cli, env
    cmd = cli() + ['render', str(project), '-o', str(out), '--fps', str(fps), '--quality', quality,
                   '--start', f'{start:.4f}', '--end', f'{end:.4f}', '--keyframe-interval', '2']
    t0 = time.time()
    r = subprocess.run(cmd, env=env(), capture_output=True, text=True, timeout=3 * 3600)
    for ln in (r.stdout + r.stderr).strip().splitlines()[-8:]:
        log(f'HyperFrames: {ln}')
    if r.returncode != 0 or not out.exists():
        raise SystemExit(f'segment {start}-{end} failed ({r.returncode})')
    log(f'Segment {start:.2f}–{end:.2f}s drawn in {(time.time() - t0) / 60:.1f} min')


TEST_PAGE = """<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:1920px;height:1080px;background:#123}
#b{position:absolute;width:200px;height:200px;background:#e33;top:440px;left:0}</style></head><body>
<div id="root" data-composition-id="main" data-width="1920" data-height="1080" data-duration="DUR" data-fps="25">
<div id="b" class="clip" data-start="0" data-duration="DUR"></div></div><script src="gsap.min.js"></script>
<script>window.__timelines=window.__timelines||{};const tl=gsap.timeline({paused:true});
tl.to('#b',{x:1700,duration:DUR,ease:'none'});window.__timelines['main']=tl;</script></body></html>"""


def selftest(log=print) -> None:
    """End to end on the runners: a moving box, drawn by the farm and at home; the joined film must match frame for frame."""
    import shutil
    import tempfile
    from .build import HERE
    from .render import hf_render
    dur = 12.0
    root = Path(tempfile.mkdtemp())
    proj = root / 'proj'
    proj.mkdir()
    (proj / 'index.html').write_text(TEST_PAGE.replace('DUR', str(int(dur))))
    shutil.copyfile(HERE / 'node_modules' / 'gsap' / 'dist' / 'gsap.min.js', proj / 'gsap.min.js')
    global MIN_FILM_S, SEG_S
    MIN_FILM_S, SEG_S = 0.0, 4.0
    farmed = root / 'farm.mp4'
    if not render(proj, farmed, 25, dur, log):
        raise SystemExit('the farm did not draw the test page')
    home = root / 'home.mp4'
    hf_render(proj, home, 25, log)
    def xs(p: Path) -> list[float]:
        r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-vf', 'scale=192:108', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                           capture_output=True, check=True).stdout
        n, out = len(r) // (192 * 108 * 3), []
        for f in range(n):
            d = r[f * 192 * 108 * 3:(f + 1) * 192 * 108 * 3]
            red = [(i // 3) % 192 for i in range(0, len(d), 3) if d[i] > 180 and d[i + 1] < 100]
            out.append(round(sum(red) / len(red), 1) if red else -1)
        return out
    a, b = xs(farmed), xs(home)
    log(f'Farm self-test: {len(a)} frames farmed, {len(b)} at home; first difference at '
        f'{next((i for i, (x, y) in enumerate(zip(a, b)) if abs(x - y) > 0.6), None)}')
    if len(a) != len(b) or any(abs(x - y) > 0.6 for x, y in zip(a, b)):
        raise SystemExit('the farmed film differs from the film drawn at home')
    log('Farm self-test: identical, frame for frame')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('segment')
    s.add_argument('--project', required=True)
    s.add_argument('--out', required=True)
    s.add_argument('--start', type=float, required=True)
    s.add_argument('--end', type=float, required=True)
    s.add_argument('--fps', type=int, default=25)
    s.add_argument('--quality', default='standard')
    sub.add_parser('selftest')
    a = ap.parse_args()
    if a.cmd == 'selftest':
        selftest()
        raise SystemExit(0)
    segment(Path(a.project), Path(a.out), a.start, a.end, a.fps, a.quality)
