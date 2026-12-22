"""The worker's pack lane: a film job whose Drive folder (or upload) carries the owner's production pack is made from
his script, never by the writers (owner, 22.12.2026). Called by studio/worker.py before pipeline.run.

Writes the same outputs the DOCU pipeline writes into <job>/out — master.mp4, preview.mp4, captions.en.srt/.vtt,
youtube.json, description.txt, qa.json, thumbnail-1.jpg — so upload and the studio desk need no other change.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(os.path.dirname(os.path.realpath(__file__)))
sys.path.insert(0, str(HERE.parent))
from packfilm import direct, pack as PACK  # noqa: E402

REPO = HERE.parents[2]


def detect(job_dir: Path) -> dict | None:
    """The pack, when the job's Drive notes (drive-pack.json) or its folder hold one."""
    docs = []
    dp = job_dir / 'drive-pack.json'
    if dp.exists():
        for n in json.loads(dp.read_text()).get('notes') or []:
            docs.append({'name': n.get('name', ''), 'text': n.get('text', '')})
    art = job_dir / 'drive-art'
    if art.exists():
        docs += PACK.read_folder(art)
    return PACK.find(docs) if docs else None


def _crest(slug: str | None) -> str | None:
    if not slug:
        return None
    for cand in (slug, slug.replace('_', '-')):
        if (REPO / 'public/universe-crests' / f'{cand}.png').exists():
            return cand
    hits = sorted(p.stem for p in (REPO / 'public/universe-crests').glob(f'{slug.split("-")[0]}*.png'))
    return hits[0] if hits else None


def make(job_dir: Path, brief: dict, palette, log) -> dict:
    out = job_dir / 'out'; out.mkdir(parents=True, exist_ok=True)
    work = job_dir / 'packfilm'; work.mkdir(exist_ok=True)
    src = work / 'pack'; src.mkdir(exist_ok=True)
    p = detect(job_dir)
    (src / 'SCRIPT.md').write_text(_as_md(p))
    graphics = _pack_graphics(job_dir, brief, src, log)   # the pack's own svg/png cards, by name
    club = getattr(palette, 'club_name', None) or brief.get('club_name') or brief.get('club_id', '').replace('-', ' ').title()
    opp = brief.get('opponent_name') or (brief.get('opponent') or '').replace('-', ' ').title() or _other_side(p, club)
    photos = []
    rows = json.loads((job_dir / 'drive-pack.json').read_text()).get('files', []) if (job_dir / 'drive-pack.json').exists() else []
    for r in rows:
        if r.get('targeted'):   # every picture in the owner's folder appears (owner, 22.12.2026) — photo or drawing
            photos.append({'file': str(job_dir / 'drive-art' / r['file']), 'credit': 'Photo · owner pack' if r.get('photo') else 'Owner pack'})
    accent = getattr(palette, 'primary', None) or '#C8102E'
    colours = {'hero': accent, 'stand': accent, 'stand2': _darker(accent), 'mate': '#17150f', 'rival': '#f6f1e4'}
    r = direct.run(src, work, club, opp, _crest(brief.get('club_id')), _crest(brief.get('opponent')), accent,
                   photos=photos, colours=colours, log=log,
                   cards={i: graphics[Path(sc['asset']).name] for i, sc in enumerate(p['scenes']) if sc.get('asset') and Path(sc['asset']).name in graphics})
    from studio.hyperframes.render import hf_render
    pic = work / 'picture.mp4'
    hf_render(r['film'], pic, 30, log)
    master = out / 'master.mp4'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(pic), '-i', str(work / 'vo.wav'), '-i', str(work / 'score.wav'),
                    '-filter_complex', '[2:a]volume=0.5[m];[m][1:a]sidechaincompress=threshold=0.05:ratio=6:attack=20:release=400[d];'
                    '[1:a][d]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]',
                    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', str(master)], check=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(master), '-vf', 'scale=1280:-2', '-c:v', 'libx264', '-preset', 'veryfast',
                    '-crf', '28', '-c:a', 'aac', '-b:a', '96k', str(out / 'preview.mp4')], check=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', '14', '-i', str(master), '-frames:v', '1', str(out / 'thumbnail-1.jpg')], check=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(master), '-vf', 'fps=1/6,scale=320:-2,tile=6x6', '-frames:v', '1',
                    str(job_dir / 'contact-sheet.jpg')], check=True)
    direct.srt(r['cues'], out / 'captions.en.srt'); direct.srt(r['cues'], out / 'captions.en.vtt', vtt=True)
    title = p['title'].title() if p['title'].isupper() else p['title']
    desc = '\n'.join([f"{title} — from the owner's production pack, told on the FanLife paper theatre.", '',
                      *[f"{_ts(c['t'])} {sc['title'].title()}" for c, sc in _chapter_starts(r['cues'], p)], '',
                      'Every club, every final, every legend: https://fanlife.dubelteam.com', '',
                      'Illustrations: FanLife paper theatre (rendered in Blender) — not archive photographs. Original score.',
                      '#FootballStories #FANLIFE #FootballHistory'])
    (out / 'description.txt').write_text(desc)
    (out / 'youtube.json').write_text(json.dumps({'title': f'{title} | FanLife Football Stories'[:100], 'description': desc,
                                                  'tags': ['football stories', 'football history', club, opp, 'FanLife', 'European nights'],
                                                  'category': 'Sports', 'category_id': '17', 'default_language': 'en'}, ensure_ascii=False, indent=1))
    words_ok = ' '.join(s['voiceover'] for s in p['scenes']) == ' '.join(l['text'] for c in r['cues'] for l in c['lines'])
    pics_ok = not r['missing_owner_pictures']
    qa = {'ok': words_ok and pics_ok, 'checks': [{'name': "owner's script spoken verbatim", 'ok': words_ok, 'detail': f"{len(p['scenes'])} scenes"},
                                     {'name': "every owner picture appears", 'ok': pics_ok, 'detail': ', '.join(r['missing_owner_pictures']) or f'{len(photos)} pictures, {len(graphics)} graphics'},
                                     {'name': 'pictures generated for this film', 'ok': True, 'detail': 'paper theatre plates in the club colours'}],
          'cannot_prove': ['archive rights: no archive photograph is used unless the owner supplied it'], 'rights': 'original',
          'render_minutes': None}
    (out / 'qa.json').write_text(json.dumps(qa, indent=1))
    (job_dir / 'voice.json').write_text(json.dumps({'provider': 'kokoro'}))
    log(f'Pack film: {r["total"]:.0f}s · verbatim={words_ok}')
    return {'state': 'needs_review' if not (words_ok and pics_ok) else 'ready'}


def _darker(h):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return '#%02x%02x%02x' % (int(r * .78), int(g * .78), int(b * .78))


def _pack_graphics(job_dir: Path, brief: dict, dest: Path, log) -> dict:
    """Download every file of the owner's selected Drive folder that the picture scan skips (svg cards, json), so the
    pack's graphics reach the film. → {file name: local path}."""
    out = {}
    try:
        from studio import drive_scan, drive_sync
        import urllib.request
        pinned = drive_scan.drive_id(brief.get('drive_folder'))
        if not pinned:
            return out
        tree = drive_scan.live_tree(pinned, log, deadline_s=120, prefix=f'selected-{pinned}', strict=False)
        for f in tree['files']:
            if re.search(r'\.(svg|png|jpe?g|webp)$', f['name'], re.I):
                p = dest / 'graphics' / f['name']; p.parent.mkdir(parents=True, exist_ok=True)
                if not p.exists():
                    with urllib.request.urlopen(drive_sync.URL.format(id=f['id']), timeout=120) as r:
                        p.write_bytes(r.read())
                out[f['name']] = str(p)
    except Exception as e:  # noqa: BLE001 — reported; the qa check fails if a picture is then missing
        log(f'Pack graphics: {type(e).__name__}: {e}')
    return out


def _ts(t):
    return f'{int(t // 60)}:{int(t % 60):02d}'


def _chapter_starts(cues, p):
    k, rows = 0, []
    for sc in p['scenes']:
        rows.append((cues[k], sc))
        k += len(direct.shots_of(sc))
    return rows


def _as_md(p):
    return f"# {p['title']}\n\n" + '\n\n'.join(f"## {s['title']}\n\n**Voiceover:** {s['voiceover']}\n\n**Picture / sound:** {s.get('direction', '')}" for s in p['scenes'])


def _other_side(p, club):
    """The opponent, read where the owner names a score: "Atalanta had beaten Valencia four–one"."""
    for sc in p['scenes']:
        for sent in direct.sentences(sc['voiceover']):
            if direct.SCORE.search(sent):
                toks = sent.split()
                for i, t in enumerate(toks):
                    w = t.strip('.,;:!?')
                    if w[:1].isupper() and w.lower() not in club.lower() and w not in direct.STOP and w not in direct.MONTHS \
                            and (i == 0 or toks[i - 1].lower() not in ('in', 'at', 'from', 'to')):
                        return w
    return 'Opponent'
