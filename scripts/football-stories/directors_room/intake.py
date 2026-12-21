"""Pack intake: read any owner production folder (a Google Drive folder downloaded by the connector, or a ZIP) and
normalise it for the directors' room.

    python3 intake.py <pack-folder> <slug>      → <slug>_pack.json, <slug>_brief.json, <slug>_CHECK.md, png/ renders

What a pack may hold (all optional except a script or scenes):
  SCRIPT.md          the owner's director's cut — a table (time | voice-over | picture | sound) or prose
  scenes.json        any of the shapes seen so far: {start,end,title,voiceover,assets,direction,sound},
                     {id,time,voiceover,visual,audio_text}, {id,time,voiceover,visual,sound}
  RESEARCH.md / SOURCES.md   sources S01… (https) and archive requests A01… (not media, leads)
  SHORT.md           vertical cut plan;  assets.json  asset manifest;  graphics/*.svg  original cards (→ png)
  media files        jpg/png/webp/mp4 the owner supplied (his own file: credited "FanLife file")
The pack is a brief: its facts are checked against two publishers (CHECK.md), its order of telling is the
directors' room's, its lines are kept where they pass the script doctor. "Read verbatim" in a pack is honoured only
for lines that pass; the rest are re-cut and the report says which.
"""
import json, re, subprocess, sys
from pathlib import Path

MEDIA = ('.jpg', '.jpeg', '.png', '.webp')
VIDEO = ('.mp4', '.mov', '.webm')


def _scenes(pack):
    f = pack / 'scenes.json'
    if not f.exists():
        return []
    raw = json.loads(f.read_text())
    if isinstance(raw, dict):
        raw = raw.get('scenes') or raw.get('beats') or list(raw.values())[0]
    out = []
    for i, s in enumerate(raw):
        out.append({'n': i + 1, 'time': s.get('time') or (f"{s.get('start','')}–{s.get('end','')}" if s.get('start') is not None else ''),
                    'title': s.get('title') or '', 'vo': (s.get('voiceover') or s.get('vo') or '').strip(),
                    'visual': s.get('visual') or s.get('direction') or '', 'sound': s.get('sound') or s.get('audio_text') or '',
                    'assets': s.get('assets', [])})
    return out


def _script_table(pack):
    f = pack / 'SCRIPT.md'
    if not f.exists():
        return [], ''
    txt = f.read_text(); rows = []
    for ln in txt.splitlines():
        cells = [c.strip() for c in ln.strip().strip('|').split('|')]
        if len(cells) >= 2 and re.match(r'^\d{1,2}:\d{2}', cells[0]):
            rows.append({'time': cells[0], 'vo': cells[1], 'visual': cells[2] if len(cells) > 2 else '', 'sound': cells[3] if len(cells) > 3 else ''})
    return rows, txt


def _sources(pack):
    src, req = [], []
    for name in ('RESEARCH.md', 'SOURCES.md'):
        f = pack / name
        if f.exists():
            for ln in f.read_text().splitlines():
                m = re.match(r'^-?\s*(S\d+)\s+(https?://\S+)\s*[—-]?\s*(.*)', ln.strip())
                if m:
                    src.append({'id': m.group(1), 'url': m.group(2), 'note': m.group(3)})
                elif re.match(r'^-?\s*https?://', ln.strip()):
                    src.append({'id': f'S{len(src)+1:02d}', 'url': ln.strip('- ').split()[0], 'note': ''})
                m = re.match(r'^(A\d+):\s*(.*)', ln.strip())
                if m:
                    req.append({'id': m.group(1), 'want': m.group(2)})
    return src, req


def _graphics(pack, out):
    pngs = []
    for svg in sorted(pack.rglob('*.svg')):
        o = out / 'png' / (svg.stem + '.png'); o.parent.mkdir(parents=True, exist_ok=True)
        r = subprocess.run(['rsvg-convert', '-w', '1920', str(svg), '-o', str(o)], capture_output=True)
        if r.returncode == 0:
            pngs.append(str(o))
    return pngs


def _facts(text):
    """Guess which directors'-room facts the narration can honestly carry; the producer confirms them."""
    t = text.lower(); f = {}
    scores = re.findall(r'\b(\d{1,2})\s*[–-]\s*(\d{1,2})\b', text) + re.findall(r'\b(one|two|three|four|five|six|seven)[–-](nil|one|two|three|four|five)\b', t)
    f['countable'] = len(scores) >= 3 or bool(re.search(r'\b(three|four|five|six) goals\b', t))
    f['hero_number'] = bool(re.search(r'\b(six|seven|eight|nine|ten|\d{2,})\b.*\b(goals|matches|unbeaten|years|thousand)\b', t))
    f['decisive_moment'] = bool(re.search(r'\b(winner|penalty|stoppage|last minute|header|strike|scores|scored)\b', t))
    f['minute'] = bool(re.search(r"\b\d{1,3}(st|nd|rd|th)? minute|\bminutes?\b", t))
    f['aftermath'] = bool(re.search(r'\b(gone|demolish|empty|grown older|today|now)\b', t))
    f['two_sides'] = ' against ' in t or ' versus ' in t or ' v ' in t
    f['route'] = bool(re.search(r'\b(travelled|trip|kilomet|flight|train|journey|away leg|return leg)\b', t))
    f['two_eras'] = len(set(re.findall(r'\b(19\d\d|20\d\d)\b', text))) >= 2 and bool(re.search(r'\b(years later|decades|generation)\b', t))
    f['object'] = bool(re.search(r'\b(ticket|shirt|banner|scarf|ball|programme)\b', t))
    f['contested'] = bool(re.search(r'\b(sources differ|disputed|claim|myth|some say)\b', t))
    f['myth'] = 'myth' in t
    f['fan_voice'] = bool(re.search(r'\b(dear|i was|my father|my son)\b', t))
    return f


def main():
    pack, slug = Path(sys.argv[1]), sys.argv[2]
    out = Path('.')
    sc = _scenes(pack); table, script = _script_table(pack)
    beats = sc or table
    src, req = _sources(pack)
    media = [str(p) for p in sorted(pack.rglob('*')) if p.suffix.lower() in MEDIA and 'graphics' not in p.parts and p.parent.name != 'png']
    video = [str(p) for p in sorted(pack.rglob('*')) if p.suffix.lower() in VIDEO]
    pngs = _graphics(pack, out)
    title = (re.search(r'^#\s+(.+)$', script, re.M) or [None, slug])[1] if script else slug
    verbatim = bool(re.search(r'verbatim', script, re.I))
    text = ' '.join(b['vo'] for b in beats)
    short = (pack / 'SHORT.md').read_text() if (pack / 'SHORT.md').exists() else ''
    year = re.search(r'\b(19\d\d|20[0-4]\d)\b', title + ' ' + text)
    data = dict(slug=slug, title=title, verbatim=verbatim, beats=beats, sources=src, archive_requests=req,
                media=media, video=video, graphics=pngs, short=short, words=len(text.split()))
    Path(f'{slug}_pack.json').write_text(json.dumps(data, ensure_ascii=False, indent=1))
    brief = dict(slug=slug, title=title, year=int(year.group(1)) if year else 0, kind='', facts=_facts(text), minutes=round(len(text.split()) / 145, 1))
    Path(f'{slug}_brief.json').write_text(json.dumps(brief, indent=1))
    # the fact list to verify (reuses the countdown importer's extractor)
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'storyfilms'))
    import pack_import as pi
    chk = [f'# {slug} — facts to verify (two publishers each) before the voice', '']
    chk += ['## Numbers and dates'] + sorted({f'- [ ] {m.group(0)}' for m in pi.NUM.finditer(text)})
    chk += ['', '## Names'] + sorted({f'- [ ] {m.group(1)}' for m in pi.NAME.finditer(text)})
    chk += ['', '## Warnings'] + [f'- {why} — found: {", ".join(sorted(set(re.findall(rx, text + script, re.I))))}' for rx, why in pi.WARN.items() if re.search(rx, text + script, re.I)]
    chk += ['', f'## Pack: {len(beats)} beats · {len(src)} sources · {len(req)} archive requests · {len(media)} pictures · {len(video)} videos · {len(pngs)} graphics · verbatim={verbatim}']
    Path(f'{slug}_CHECK.md').write_text('\n'.join(chk) + '\n')
    print(json.dumps({k: (len(v) if isinstance(v, list) else v) for k, v in data.items() if k != 'short'}, ensure_ascii=False))
    print('facts:', {k: v for k, v in brief['facts'].items() if v})


if __name__ == '__main__':
    main()
