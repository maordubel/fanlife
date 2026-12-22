"""Read an owner's production pack: the script he wrote is the film (owner, 22.12.2026 — the studio had ignored it).

A pack is any folder (Drive or uploaded) holding SCRIPT.md with **Voiceover:** blocks, or scenes.json with
"voiceover" fields. Its words are spoken verbatim and in his order; nothing here rewrites them.
"""
from __future__ import annotations

import json
import re

HEAD = re.compile(r'^##\s*(?:(?P<a>[\d:]+)\s*[–-]\s*(?P<b>[\d:]+)\s*\|\s*)?(?P<title>.+?)\s*$', re.M)
FIELD = re.compile(r'^\*\*(?P<k>Voiceover|Picture\s*/\s*sound|Graphic|Direction|Title)\s*:\*\*\s*(?P<v>.+?)\s*$', re.M | re.I)


def _secs(x: str | None) -> float | None:
    if not x:
        return None
    parts = [float(p) for p in x.split(':')]
    return parts[0] * 60 + parts[1] if len(parts) == 2 else parts[0]


def from_script_md(text: str) -> dict | None:
    """SCRIPT.md → {'title', 'notes', 'scenes': [{title, start, end, voiceover, direction, asset}]} or None."""
    if '**Voiceover' not in text and '**voiceover' not in text.lower():
        return None
    h1 = re.search(r'^#\s+(.+?)\s*$', text, re.M)
    heads = list(HEAD.finditer(text))
    scenes = []
    for i, m in enumerate(heads):
        body = text[m.end(): heads[i + 1].start() if i + 1 < len(heads) else len(text)]
        f = {x.group('k').lower().split('/')[0].strip(): x.group('v').strip() for x in FIELD.finditer(body)}
        vo = f.get('voiceover')
        if not vo:
            continue
        scenes.append({'title': m.group('title').strip(), 'start': _secs(m.group('a')), 'end': _secs(m.group('b')),
                       'voiceover': vo, 'direction': f.get('picture') or f.get('direction') or '',
                       'asset': (f.get('graphic') or '').strip('` ')})
    if not scenes:
        return None
    intro = text[:heads[0].start()] if heads else ''
    notes = ' '.join(l.strip() for l in intro.splitlines()[1:] if l.strip())
    return {'title': h1.group(1).strip() if h1 else scenes[0]['title'], 'notes': notes, 'scenes': scenes}


def from_scenes_json(text: str, title: str = '') -> dict | None:
    try:
        rows = json.loads(text)
    except ValueError:
        return None
    if not isinstance(rows, list) or not rows or not all(isinstance(r, dict) and r.get('voiceover') for r in rows):
        return None
    return {'title': title or rows[0].get('title', ''), 'notes': '', 'scenes': [
        {'title': r.get('title', ''), 'start': r.get('start'), 'end': r.get('end'), 'voiceover': r['voiceover'],
         'direction': r.get('direction', ''), 'asset': r.get('asset', '')} for r in rows]}


def find(docs: list[dict]) -> dict | None:
    """docs: [{'name', 'text'}] (Drive pack notes, or files read from a folder). SCRIPT.md wins over scenes.json;
    the SHORT.md vertical cut rides along when present."""
    by = {d['name'].lower(): d['text'] for d in docs if d.get('text')}
    pack = None
    for name, text in by.items():
        if name.endswith('.md') and 'short' not in name:
            pack = from_script_md(text)
            if pack:
                break
    if not pack:
        for name, text in by.items():
            if name.endswith('scenes.json'):
                pack = from_scenes_json(text)
                if pack:
                    break
    if not pack:
        return None
    short = next((t for n, t in by.items() if 'short' in n and n.endswith('.md')), None)
    if short:
        pack['short'] = [re.sub(r'^\s*[\d–\-:s ]+:\s*', '', l).strip() for l in short.splitlines()
                         if re.match(r'^\s*\d+\s*[–-]\s*\d+s?\s*:', l)]
    research = next((t for n, t in by.items() if 'research' in n), None)
    if research:
        pack['research'] = research[:4000]
    return pack


def read_folder(path) -> list[dict]:
    from pathlib import Path
    docs = []
    for p in sorted(Path(path).rglob('*')):
        if p.suffix.lower() in ('.md', '.txt', '.json') and p.stat().st_size < 400_000:
            docs.append({'name': p.name, 'text': p.read_text(errors='replace')})
    return docs
