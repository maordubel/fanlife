"""Turn an owner handoff pack (SCRIPT.md + scenes.json) into a countdown-film draft.

    python3 pack_import.py <pack-folder> <slug> [--steps 5]

Reads scenes.json in either shape the owner's packs use:
  - {start, end, title, voiceover, assets, direction, sound}   (Panathinaikos 1986 pack)
  - {id, time, voiceover, visual, audio_text}                  (Celtic 2017 pack)
and writes:
  <slug>.py          SCENES draft: cold-open countdown slots, question card, title, the pack's beats split into
                     short spoken lines, a "two steps left" card and a bookend — to be cut down by hand
  <slug>_CHECK.md    every number, name and date in the narration, to verify against two publishers before VO,
                     plus warnings (the word "derby", invented testimony, imagined details, rights notes)

The pack is the owner's brief, not the final text: the film is re-cut to the countdown method
(docs/rules/studio-story-films.md) and every printed fact is checked first. The 1986 pack, for example, named the
coach "Piotr Packert"; the season record says Petr Packert (after Kazimierz Górski).
"""
import json
import re
import sys
from pathlib import Path

WARN = {
    r'\bderby\b': 'the word "derby" — only for two clubs of one city (rule studio-street-voice)',
    r'\bimagine\b': 'an imagined detail — say it is illustrative, or cut it',
    r'\btestimon|\bquote': 'testimony or a quote — never invented; source it or cut it',
    r'\brights?\b|\blicen[cs]': 'a rights note in the pack — credit on screen, keep watermarks',
}
WORD = {3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six'}
NUM = re.compile(r"\b(\d[\d,.:'–+-]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|"
                 r"twenty[- ]?\w*|thirty[- ]?\w*|forty[- ]?\w*|fifty[- ]?\w*|sixty[- ]?\w*|seventy[- ]?\w*|"
                 r"eighty[- ]?\w*|ninety[- ]?\w*|hundred|thousand)\b", re.I)
NAME = re.compile(r"\b([A-Z][a-zà-ÿ]+(?:\s+[A-Z][a-zà-ÿ]+)+)\b")


def scenes(pack):
    raw = json.loads((pack / 'scenes.json').read_text())
    out = []
    for i, s in enumerate(raw):
        vo = s.get('voiceover', '').strip()
        title = s.get('title') or s.get('id') or f'beat{i + 1}'
        look = s.get('direction') or s.get('visual') or ''
        out.append({'title': title, 'vo': vo, 'look': look, 'assets': s.get('assets', [])})
    return out


def lines(vo, maxw=16):
    """Split narration into short spoken lines (street voice: one idea a line)."""
    parts = re.split(r'(?<=[.?!])\s+', vo)
    res = []
    for p in parts:
        w = p.split()
        while len(w) > maxw:
            cut = max((k for k, x in enumerate(w[:maxw]) if x.endswith(',')), default=maxw - 1) + 1
            res.append(' '.join(w[:cut])); w = w[cut:]
        if w:
            res.append(' '.join(w))
    return res


def slug(s):
    return re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_')[:18] or 'beat'


def main():
    pack, name = Path(sys.argv[1]), sys.argv[2]
    steps = int(sys.argv[sys.argv.index('--steps') + 1]) if '--steps' in sys.argv else 5
    sc = scenes(pack)
    body = [
        '# DRAFT from the owner pack — cut to the countdown method before VO (docs/rules/studio-story-films.md)',
        'SCENES = [',
        ' ("open_clock", ["<the record\'s own clock, one number a line — e.g. Ninety minutes.>", "<…>", "<freeze before the end>"]),',
        ' ("open_stop", ["<what happened at the freeze, in one line>", "<why it still matters>"]),',
        f' ("open_q", ["<the question card>", "{WORD.get(steps, steps)} steps, counted down. Number one, we keep till the end."]),',
        ' ("title", ["Football Stories. <title>."]),',
    ]
    # chapters spread evenly over the beats after the first; the halfway card sits before chapter 2
    at = {1 + round(k * (len(sc) - 1) / steps): steps - k for k in range(steps)}
    for i, s in enumerate(sc):
        if i in at:
            if at[i] == 2:
                body.append(' ("halfway", ["Two steps left. <re-open the loop>"]),')
            body.append(f' ("ch{at[i]}", ["Number {at[i]}. <chapter>."]),')
        body.append(f' ("{slug(s["title"])}", {json.dumps(lines(s["vo"]), ensure_ascii=False)}),  # look: {s["look"][:90]}')
    body += [' ("bookend", ["<return to the frozen number and answer the question>"]),',
             ' ("cta", ["Subscribe to Football Stories. And tell us: <a question the audience answers in one line>?"]),', ']']
    Path(f'{name}.py').write_text('\n'.join(body) + '\n')

    text = ' '.join(s['vo'] for s in sc)
    script = (pack / 'SCRIPT.md').read_text() if (pack / 'SCRIPT.md').exists() else ''
    chk = [f'# {name} — facts to verify (two publishers each) before VO', '']
    chk += ['## Numbers and dates'] + sorted({f'- [ ] {m.group(0)}' for m in NUM.finditer(text)})
    STOP = ('But ', 'Then ', 'The ', 'And ', 'Now ', 'For ', 'In ', 'At ', 'On ', 'Under ', 'Across ')
    nm = {re.sub('^(' + '|'.join(STOP) + ')', '', m.group(1)) for m in NAME.finditer(text)}
    chk += ['', '## Names'] + sorted(f'- [ ] {x}' for x in nm if ' ' in x)
    chk += ['', '## Warnings']
    for rx, why in WARN.items():
        hits = sorted({m.group(0) for m in re.finditer(rx, text + ' ' + script, re.I)})
        if hits:
            chk.append(f'- {why} — found: {", ".join(hits)}')
    Path(f'{name}_CHECK.md').write_text('\n'.join(chk) + '\n')
    print(f'{name}.py · {name}_CHECK.md · {len(sc)} pack beats')


if __name__ == '__main__':
    main()
