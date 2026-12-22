"""The pack director: an owner's production pack → a finished film, with no model in the loop and no rewrite.

The owner's voiceover is spoken verbatim, scene by scene, in his order (pack.py). The director only decides pictures,
devices, pace and sound:
  · each scene is cut into shots of one or two sentences (owner, 22.12.2026: "slow and boring" — about 20 cuts a minute);
  · a number said aloud becomes a number device, a score becomes a scoreboard with both crests, the pack's last line
    becomes the bookend card, a short line becomes kinetic type;
  · every other shot is a picture: the owner's own photos when the pack has them, otherwise a PAPER THEATRE plate
    rendered for this film in the club's colours (plates.py, Blender) — "generate pictures", no stock, no fakes;
  · an original score (score.py): felt piano, a pulse where the story turns, every ball strike echoing round the ground.
The look is the directors' room PAPER THEATRE (directors_room/looks.py 'papercut'), the structure THE OWNER'S CUT.

    python3 -m packfilm.direct <pack dir> <out dir> --club "Atalanta" --opponent "Valencia" \
        --crest atalanta-bc --opp-crest valencia-cf --accent "#2F6FE0" [--plates <dir with rendered plates>]
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(os.path.dirname(os.path.realpath(__file__)))
FS = HERE.parent
REPO = FS.parents[1]
sys.path.insert(0, str(FS / 'ultras'))
sys.path.insert(0, str(FS / 'directors_room'))
sys.path.insert(0, str(HERE.parent))

from packfilm import pack as PACK  # noqa: E402

NUMW = {'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9,
        'ten': 10, 'eleven': 11, 'twelve': 12}
ORD = {'first': 1, 'second': 2, 'third': 3, 'fourth': 4, 'fifth': 5, 'sixth': 6, 'seventh': 7}
SCORE = re.compile(r'\b(\d{1,2}|' + '|'.join(NUMW) + r')\s*[–-]\s*(\d{1,2}|' + '|'.join(NUMW) + r')\b', re.I)
LEAD_NUM = re.compile(r'^\s*(\d{1,3}|' + '|'.join(NUMW) + r')\b\s+(\w+)', re.I)
ORDGOAL = re.compile(r'\b(' + '|'.join(ORD) + r')\b\s+(?:goal|time|penalty)|\b(hat-trick)\b|\bscored again\b', re.I)
MONTHS = {'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'}
STOP = {'The', 'A', 'An', 'And', 'But', 'Then', 'One', 'Two', 'Three', 'Four', 'Still', 'Some', 'This', 'Every', 'Another',
        'Not', 'There', 'He', 'She', 'They', 'It', 'In', 'On', 'At', 'Football', 'Being', 'Seven', 'Zero'}

# picture keywords → plate (plates.py shot names); first match wins
PLATE_RULES = [
    (r'penalt|spot\b|goalkeeper', 'penalty'),
    (r'head(ed|er)?\b', 'header'),
    (r'\bnet\b|into the net|lifted|lob|struck|strike|scored|equali[sz]er', 'net_goal'),
    (r'ball\b.*(donat|hospital|gift)|match ball|donat', 'matchball'),
    (r'hospital|city|town|bergamo|emergenc|people caring', 'bergamo'),
    (r'tunnel|return leg|changed|closed doors|behind closed|turnstile', 'tunnel'),
    (r'empty|silence|supporters?|stands|seats|terraces|roar|applaud|nobody', 'seats_close'),
    (r'drove|shot\b|kick|answered|finished|player|performance', 'kick'),
]
PLATES = ['empty_wide', 'kick', 'penalty', 'net_goal', 'header', 'matchball', 'bergamo', 'tunnel', 'empty_dark', 'seats_close', 'celebrate']


def num(x: str) -> int:
    return int(x) if x.isdigit() else NUMW[x.lower()]


def sentences(text: str) -> list[str]:
    parts = re.split(r'(?<=[.!?])\s+(?=[A-Z0-9“"‘\'])', text.strip())
    return [p.strip() for p in parts if p.strip()]


def shots_of(scene: dict) -> list[list[str]]:
    """One or two sentences per shot; a fragment under five words rides with its neighbour ("One strike. One goal.")."""
    ss, out = sentences(scene['voiceover']), []
    for s in ss:
        if out and (len(s.split()) < 5 or len(out[-1][-1].split()) < 4) and len(out[-1]) < 2 and sum(len(x.split()) for x in out[-1]) < 12:
            out[-1].append(s)
        else:
            out.append([s])
    return out


def proper(text: str) -> str:
    """The name a shot is about: the longest run of capitalised words not at the sentence start."""
    words = re.findall(r"[A-ZÀ-Ž][\wÀ-ž'’.-]+", text)
    toks = text.replace('—', ' ').split()
    best, cur = '', []
    for i, t in enumerate(toks):
        w = t.strip('.,;:!?“”"()')
        if w and w[0].isupper() and w not in MONTHS and not (i == 0 and w in STOP) and w not in STOP:
            cur.append(w)
        else:
            if len(' '.join(cur)) > len(best):
                best = ' '.join(cur)
            cur = []
    if len(' '.join(cur)) > len(best):
        best = ' '.join(cur)
    return best if best and words else ''


def plate_for(text: str, last: str | None) -> str:
    low = text.lower()
    for rx, name in PLATE_RULES:
        if re.search(rx, low) and name != last:
            return name
    for name in ('empty_wide', 'empty_dark', 'seats_close', 'kick'):
        if name != last:
            return name
    return 'empty_wide'


def E(s: str) -> str:
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def T(s, size=150, col='inherit', extra=''):
    return f'<div class="stencil" style="font-size:{size}px;color:{col};{extra}">{s}</div>'


def K(s, col='var(--red)'):
    return f'<div class="kick" style="color:{col}">{s}</div>'


def plan(p: dict, club: str, opp: str, crest: str | None, opp_crest: str | None, photos: list[dict], cards: dict | None = None) -> tuple[list, dict, dict]:
    """→ SCENES [(id, [lines])], specs {id: spec}, notes for the score (hits)."""
    scenes, specs, hits = [], {}, []
    last_pic = None
    n_scene = len(p['scenes'])
    flood = True
    used_photos = set()
    k = 0
    for si, sc in enumerate(p['scenes']):
        shots = shots_of(sc)
        for hi, lines in enumerate(shots):
            k += 1
            sid = f's{k:02d}'
            text = ' '.join(lines)
            scenes.append((sid, lines))
            kicker = sc['title'].upper() if hi == 0 else (p['title'].upper()[:60])
            m_score = SCORE.search(text)
            m_lead = LEAD_NUM.match(text)
            m_ord = ORDGOAL.search(text)
            if re.search(r'goal|scored|strike|struck|net|equali|header|headed|lifted|lob', text, re.I):
                hits.append(sid)
            # the owner's graphic for this scene opens it, then lifts off as a card over the scene's moving picture
            if hi == 0 and cards and si in cards:
                specs[sid] = {'type': 'card', 'card': '__file:' + cards[si], 'img': '__plate:' + plate_for(text, last_pic),
                              'credit': "Graphic: the owner's production pack", 'hold': 1.4 if k > 1 else 2.2, 'rot': -4 if k % 2 else 3,
                              'origin': '86% 78%' if k % 2 else '14% 78%'}
                last_pic = specs[sid]['img'][8:]
                continue
            if si == n_scene - 1 and hi == len(shots) - 1:
                last_line = lines[-1]
                specs[sid] = {'type': 'paper', 'dark': True, 'img': '__plate:empty_wide', 'imgop': .25, 'align': 'center', 'pad': '240px 90px',
                              'rows': [(T(E(last_line).upper(), 110 if len(last_line) < 70 else 84), 0, '')]}
                continue
            if k == 1 and m_lead:
                v = num(m_lead.group(1))
                specs[sid] = {'type': 'number', 'value': v, 'from': 0, 'line': 0, 'run': 0.9, 'flood': True,
                              'kicker': p['title'].upper()[:64], 'label': E(lines[0].rstrip('.').upper())[:30], 'fs': 680}
                continue
            if m_score:
                a, b = num(m_score.group(1)), num(m_score.group(2))
                lo = text.lower()
                ia, ib = lo.find(club.lower()), lo.find(opp.lower())
                left, right, lc, rc = (club, opp, crest, opp_crest) if (ia != -1 and (ib == -1 or ia < ib)) or ia == ib == -1 else (opp, club, opp_crest, crest)
                specs[sid] = {'type': 'score', 'img': '__plate:' + plate_for(text, last_pic), 'credit': '', 'kicker': kicker,
                              'a': left.upper(), 'b': right.upper(), 'ca': lc, 'cb': rc, 'score': f'{a}–{b}', 'sub': sc['title'].upper(), 'line': -1}
                continue
            if m_ord:
                v = ORD.get((m_ord.group(1) or '').lower()) or (3 if m_ord.group(2) else 2)
                who = proper(text) or sc['title']
                specs[sid] = {'type': 'number', 'value': v, 'from': max(0, v - 1), 'line': 0, 'run': 0.7, 'flood': flood,
                              'kicker': kicker, 'label': E(who.upper())[:40], 'fs': 620}
                flood = not flood
                continue
            words = len(text.split())
            if words <= 6 and hi > 0:
                specs[sid] = {'type': 'paper', 'dark': bool(k % 2), 'img': '__plate:' + plate_for(text, last_pic), 'imgop': .3,
                              'align': 'center', 'pad': '300px 90px', 'rows': [(K(E(kicker)), 0, ''), (T(E(text).upper(), 150 if words < 6 else 120), 0, '')]}
                continue
            # a picture shot: the owner's own photo when one names this line, else a paper-theatre plate
            title = proper(text) or sc['title']
            pic = None
            for ph in photos:
                if ph['file'] in used_photos:
                    continue
                stem = re.sub(r'[^a-z]+', ' ', Path(ph['file']).stem.lower())
                if any(w.lower() in stem for w in title.split() if len(w) > 3):
                    pic = ph; break
            if pic:
                used_photos.add(pic['file'])
                specs[sid] = {'type': 'photo', 'img': '__file:' + pic['file'], 'credit': pic.get('credit') or 'Archive photo · owner pack',
                              'kb': ['in', 'left', 'up', 'right', 'out'][k % 5], 'title': E(title.upper()), 'kicker': E(kicker), 'size': 220 if len(title) < 12 else 160}
                continue
            plate = plate_for(text, last_pic)
            last_pic = plate
            specs[sid] = {'type': 'photo', 'img': '__plate:' + plate, 'credit': 'Illustration: FanLife paper theatre (Blender) · not an archive photograph',
                          'kb': ['in', 'left', 'up', 'right', 'out'][k % 5], 'title': E(title.upper()).replace(' ', '<br>', 1) if len(title) > 14 else E(title.upper()),
                          'kicker': E(kicker), 'size': 240 if len(title) < 10 else (180 if len(title) < 18 else 140)}
    unused = [ph for ph in photos if ph['file'] not in used_photos]
    slots = [sid for sid, _ in scenes if specs[sid]['type'] == 'photo' and str(specs[sid]['img']).startswith('__plate:')] + \
            [sid for sid, _ in scenes if specs[sid]['type'] == 'paper' and sid != scenes[-1][0]]
    for ph, sid in zip(unused, slots):
        sp = specs[sid]
        title = sp.get('title') or (proper(' '.join(dict(scenes)[sid])) or '').upper()
        specs[sid] = {'type': 'photo', 'img': '__file:' + ph['file'], 'credit': ph.get('credit') or 'Photo · owner pack', 'kb': 'in',
                      'title': title, 'kicker': sp.get('kicker', ''), 'size': sp.get('size', 180), 'pos': ph.get('pos', '50% 40%')}
        used_photos.add(ph['file'])
    notes_missing = [ph['file'] for ph in photos if ph['file'] not in used_photos]
    specs['cta'] = {'type': 'paper', 'align': 'center', 'pad': '230px 100px', 'rows': [
        (K('SHARE · COMMENT · SUBSCRIBE'), 0, ''), (T('SEND IT TO THE ONE<br>WHO REMEMBERS<br>THIS NIGHT', 120, 'var(--ink)'), 0, ''),
        (T('WHICH NIGHT DOES YOUR CLUB STILL TALK ABOUT? 👇', 52, 'var(--paper)', 'background:var(--red);display:inline-block;padding:8px 22px'), 0, 'margin-top:30px')]}
    return scenes, specs, {'hits': hits, 'missing_owner_pictures': notes_missing}


def voice(scenes, out: Path, say: dict, pace: dict, slow_after: set) -> tuple[Path, Path]:
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    kdir = Path(os.environ.get('KOKORO_DIR', '/root/models'))
    k = Kokoro(str(kdir / 'kokoro-v1.0.onnx'), str(kdir / 'voices-v1.0.bin'))
    audio, cues, t, sr = [], [], 0.0, 24000
    for sid, lines in scenes:
        t0, ls = t, []
        for i, l in enumerate(lines):
            s = l
            for a, b in say.items():
                s = s.replace(a, b)
            a, sr = k.create(s, voice='bm_george', speed=pace['speed'], lang='en-gb')
            ls.append({'t': round(t, 2), 'd': round(len(a) / sr, 2), 'text': l})
            gap = pace['gap'] if i < len(lines) - 1 else pace['scene_gap']
            if i == len(lines) - 1 and sid in slow_after:
                gap += 0.9
            audio += [a, np.zeros(int(sr * gap), dtype=a.dtype)]
            t += len(a) / sr + gap
        cues.append({'id': sid, 't': round(t0, 2), 'end': round(t, 2), 'lines': ls})
    cues.append({'id': 'cta', 't': round(t, 2), 'end': round(t + 7.5, 2), 'lines': []})
    sf.write(out / 'vo.wav', np.concatenate(audio), sr)
    (out / 'cues.json').write_text(json.dumps(cues, indent=1))
    return out / 'vo.wav', out / 'cues.json'


SAY = {'Iličić': 'Ilichich', 'Ferrán': 'Ferran', 'Duván': 'Doovan', 'Gameiro': 'Gamayro', 'XXIII': 'the twenty-third',
       '–': '-'}


def srt(cues, path: Path, vtt=False):
    def ts(x):
        h, r = divmod(x, 3600); m, s = divmod(r, 60)
        return f'{int(h):02d}:{int(m):02d}:{int(s):02d}{"." if vtt else ","}{int(round((s - int(s)) * 1000)):03d}'
    rows, n = (['WEBVTT', ''] if vtt else []), 0
    for c in cues:
        for l in c['lines']:
            n += 1
            rows += ([] if vtt else [str(n)]) + [f"{ts(l['t'])} --> {ts(l['t'] + l['d'])}", l['text'], '']
    path.write_text('\n'.join(rows))


def run(pack_dir: Path, out: Path, club: str, opp: str, crest: str | None, opp_crest: str | None, accent: str,
        plates_dir: Path | None = None, photos: list[dict] | None = None, colours: dict | None = None, log=print,
        cards: dict | None = None) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    p = PACK.find(PACK.read_folder(pack_dir))
    if not p:
        raise ValueError('No production pack (SCRIPT.md with **Voiceover:** or scenes.json) in ' + str(pack_dir))
    log(f'Pack: "{p["title"]}" · {len(p["scenes"])} scenes · {sum(len(s["voiceover"].split()) for s in p["scenes"])} words, spoken verbatim')
    if cards is None:   # the pack's own graphics, by each scene's "Graphic:" line (svg/png beside the script)
        cards = {}
        for i, sc in enumerate(p['scenes']):
            a = sc.get('asset')
            if a and (Path(pack_dir) / a).exists():
                cards[i] = str(Path(pack_dir) / a)
    scenes, specs, notes = plan(p, club, opp, crest, opp_crest, photos or [], cards)
    if notes['missing_owner_pictures']:
        log('Owner pictures without a shot: ' + ', '.join(notes['missing_owner_pictures']))
    from structures import PACE
    pace = PACE['owner_cut']
    first_of_scene = set()
    # a breath after the opening, at each scene's end, longer before the last line
    ends = []
    k = 0
    for sc in p['scenes']:
        k += len(shots_of(sc)); ends.append(f's{k:02d}')
    slow = {scenes[0][0], *ends}
    vo, cues_p = voice(scenes, out, SAY, pace, slow)
    cues = json.loads(cues_p.read_text())
    log(f'Voice: {len(scenes)} shots · {cues[-1]["end"]:.0f}s')
    # plates: render the ones the cut uses (Blender, club colours), unless supplied
    need = sorted({v['img'][8:] for v in specs.values() if str(v.get('img', '')).startswith('__plate:')} | {'empty_wide'})
    pdir = plates_dir or (out / 'plates')
    render_plates(need, pdir, colours or {}, log)
    hero, seen = [], set()
    for sid, _ in scenes:
        v = specs.get(sid, {})
        if v.get('type') in ('photo', 'card') and str(v.get('img', '')).startswith('__plate:') and v['img'][8:] not in seen:
            seen.add(v['img'][8:]); hero.append(v['img'][8:])
    clips = render_clips(hero[:int(os.environ.get('PACK_CLIPS', '3'))], pdir, colours or {}, log)
    for sid, v in specs.items():
        n = str(v.get('img', ''))[8:] if str(v.get('img', '')).startswith('__plate:') else None
        if n in clips:
            v['clip'] = '__clip:' + n
            if v['type'] == 'photo':
                v['type'] = 'film'
    film = out / 'film'
    if film.exists():
        shutil.rmtree(film)
    A = film / 'assets'; (A / 'fonts').mkdir(parents=True)
    for f in ['anton-latin-400-normal.woff2', 'courier-prime-latin-700-normal.woff2', 'archivo-latin-800-normal.woff2',
              'anton-latin-ext-400-normal.woff2', 'courier-prime-latin-ext-700-normal.woff2', 'archivo-latin-ext-800-normal.woff2']:
        if (REPO / 'public/fonts' / f).exists():
            shutil.copy(REPO / 'public/fonts' / f, A / 'fonts' / f)
    shutil.copy(REPO / 'public/brand/fanlife/logo-192.png', A / 'logo.png')
    gs = REPO / 'scripts/football-stories/studio/hyperframes/node_modules/gsap/dist/gsap.min.js'
    shutil.copy(gs if gs.exists() else Path('/home/claude/bi/hf/assets/gsap.min.js'), A / 'gsap.min.js')
    for c in (crest, opp_crest):
        if c and (REPO / 'public/universe-crests' / f'{c}.png').exists():
            shutil.copy(REPO / 'public/universe-crests' / f'{c}.png', A / f'{c}.png')
    for sid, sp in specs.items():
        for key in ('img', 'card'):
            v = sp.get(key)
            if isinstance(v, str) and v.startswith('__plate:'):
                name = v[8:] + '.jpg'
                if not (A / name).exists():
                    _jpg(pdir / 'post' / (v[8:] + '.png'), A / name)
                sp[key] = name
            elif isinstance(v, str) and v.startswith('__file:'):
                src = Path(v[7:])
                if src.suffix.lower() == '.svg':
                    name = 'g_' + re.sub(r'[^A-Za-z0-9]+', '', src.stem)[:24] + '.svg'; shutil.copy(src, A / name)
                else:
                    name = 'p_' + re.sub(r'[^A-Za-z0-9]+', '', src.stem)[:24] + '.jpg'; _jpg(src, A / name)
                sp[key] = name
        if str(sp.get('clip', '')).startswith('__clip:'):
            n = sp['clip'][7:]
            shutil.copy(clips[n][0], A / f'{n}.mp4'); _jpg(clips[n][1], A / f'{n}_last.jpg')
            sp['clip'] = f'{n}.mp4'; sp['img'] = f'{n}_last.jpg'
        for key in ('ca', 'cb'):
            if sp.get(key):
                sp[key] = sp[key] + '.png'
    import gen
    meta = {'series_tag': 'EUROPEAN NIGHTS', 'accent': accent, 'gold': '#A9C6FF', 'look': 'papercut',
            'root': ':root{--paper:#EFE4CC;--ink:#17150F;--red:' + accent + ';',
            'overlays': [
                {'at': scenes[min(4, len(scenes) - 1)][0], 'kind': 'sub', 'offset': 0.8, 'dur': 5.0, 'text': 'FanLife · Football Stories · a new night every week'},
                {'at': scenes[int(len(scenes) * .6)][0], 'kind': 'share', 'offset': 0.6, 'dur': 6.0, 'kicker': 'SEND IT TO', 'title': 'THE MATE WHO WATCHED IT', 'text': 'One tap · they will thank you'},
                {'at': scenes[int(len(scenes) * .78)][0], 'kind': 'link', 'offset': 0.6, 'dur': 6.0, 'kicker': 'FANLIFE.DUBELTEAM.COM', 'title': f'{club.upper()} ARCHIVE', 'text': 'Every final · every kit · every legend.'}]}
    total = cues[-1]['end'] + 1.2
    # score: hits where a goal is told, a pulse from the middle, whistles at the start of the second half of the story
    starts = {c['id']: c for c in cues}
    hit_t = [starts[h]['lines'][-1]['t'] + 0.6 for h in notes['hits'] if h in starts and starts[h]['lines']]
    mc = {'total': total, 'pulse_in': total * 0.42, 'hits': [0.05] + hit_t, 'nets': [h + 0.35 for h in hit_t],
          'whistles': [starts[scenes[min(7, len(scenes) - 1)][0]]['t'] - 0.4, cues[-2]['end'] - 1.0]}
    (out / 'mcues.json').write_text(json.dumps(mc))
    subprocess.run([sys.executable, str(HERE / 'score.py'), str(out), str(out / 'mcues.json')], check=True)
    gen.build(str(cues_p), specs, str(film), str(vo), str(out / 'score.wav'), meta)
    log('Edit: ' + str(film / 'index.html'))
    return {'pack': p, 'cues': cues, 'total': total, 'film': film, 'missing_owner_pictures': notes['missing_owner_pictures']}


def _jpg(src: Path, dst: Path):
    from PIL import Image
    im = Image.open(src).convert('RGB'); im.thumbnail((2300, 2300)); im.save(dst, quality=90)


def render_plates(names, pdir: Path, colours: dict, log):
    pdir.mkdir(parents=True, exist_ok=True); (pdir / 'post').mkdir(exist_ok=True)
    py = os.environ.get('BLENDER_PY') or _blender_python(log)
    env = {**os.environ, 'PLATES_COLOURS': json.dumps(colours)}
    W, H, S = os.environ.get('PLATES_SIZE', '1920x1080x20').split('x')
    for n in names:
        if (pdir / f'{n}.png').exists():
            continue
        r = subprocess.run([py, str(HERE / 'stage.py'), n, str(pdir / f'{n}.png'), W, H, S], env=env, capture_output=True, text=True)
        if r.returncode or not (pdir / f'{n}.png').exists():
            raise RuntimeError(f'plate {n} did not render: {r.stderr[-400:]}')
        log(f'Plate: {n}')
    subprocess.run([sys.executable, str(HERE / 'post.py'), str(pdir), str(pdir / 'post')], check=True)


def render_clips(names, pdir: Path, colours: dict, log, frames=64):
    """Moving cameras for the hero shots (stage.py, 1280x720, 3.2 s): the clip plays, its last frame holds."""
    py = os.environ.get('BLENDER_PY') or _blender_python(log)
    env = {**os.environ, 'PLATES_COLOURS': json.dumps(colours)}
    done = {}
    for n in names:
        mp4 = pdir / f'{n}.mp4'
        if not mp4.exists():
            fr = pdir / f'frames_{n}'
            r = subprocess.run([py, str(HERE / 'stage.py'), n, str(fr), '1280', '720', '6', f'--frames={frames}'], env=env, capture_output=True, text=True)
            if r.returncode:
                log(f'Clip {n} did not render; the still holds'); continue
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', '30', '-i', str(fr / '%04d.png'), '-c:v', 'libx264', '-crf', '17',
                            '-pix_fmt', 'yuv420p', str(mp4)], check=True)
            shutil.rmtree(fr, ignore_errors=True)
        last = pdir / f'{n}_last.jpg'
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-sseof', '-0.1', '-i', str(mp4), '-frames:v', '1', '-vf', 'scale=1920:1080', str(last)], check=True)
        done[n] = (mp4, last)
        log(f'Clip: {n}')
    return done


def _blender_python(log) -> str:
    """An interpreter that imports bpy: this one, else python3.13 (pip bpy installed on first use)."""
    for py in (sys.executable, shutil.which('python3.13')):
        if py and subprocess.run([py, '-c', 'import bpy'], capture_output=True).returncode == 0:
            return py
    py = shutil.which('python3.13')
    if not py:
        raise RuntimeError('The paper theatre needs Python 3.13 with bpy (pip install bpy)')
    log('Plates: installing Blender (bpy) for Python 3.13')
    subprocess.run([py, '-m', 'pip', 'install', '-q', 'bpy'], check=True)
    return py


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pack'); ap.add_argument('out')
    ap.add_argument('--club', required=True); ap.add_argument('--opponent', required=True)
    ap.add_argument('--crest'); ap.add_argument('--opp-crest'); ap.add_argument('--accent', default='#C8102E')
    ap.add_argument('--plates'); ap.add_argument('--colours', default='{}')
    a = ap.parse_args()
    r = run(Path(a.pack), Path(a.out), a.club, a.opponent, a.crest, a.opp_crest, a.accent,
            Path(a.plates) if a.plates else None, [], json.loads(a.colours))
    print(json.dumps({'total': r['total'], 'film': str(r['film'])}))


if __name__ == '__main__':
    main()
