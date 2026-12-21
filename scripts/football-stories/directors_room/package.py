"""Upload package for a film: English SRT from the voice cues, a description with chapters, the CTA campaign block,
sources and picture credits — the same shape every time, so the upload never misses a piece.

    python3 package.py <cues.json> <package.json>   → <slug>.srt, <slug>_desc.txt

package.json: {slug, hook (first line of the description), about (2–3 lines), chapters: [[scene_id, label], ...],
               cta: {club, thing, hero, question}, sources: [...], credits: [...], tags: [...]}
"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cta as CTA


def ts(t, srt=True):
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int((s % 1) * 1000):03d}' if srt else (f'{h}:{m:02d}:{int(s):02d}' if h else f'{m}:{int(s):02d}')


def srt(cues):
    out = []; n = 1
    for c in cues:
        for ln in c['lines']:
            out.append(f"{n}\n{ts(ln['t'])} --> {ts(ln['t'] + ln['d'])}\n{ln['text']}\n"); n += 1
    return '\n'.join(out)


def description(cues, pk):
    at = {c['id']: c['t'] for c in cues}
    plan = CTA.plan(pk['slug'], pk['cta'])
    ch, last = [], None
    for i, (sid, label) in enumerate(pk['chapters']):     # YouTube drops all chapters if any is under 10 s
        if sid not in at:
            continue
        t = at[sid] if ch else 0
        if last is not None and t - last < 10:
            continue
        ch.append(f"{ts(t, False)} {label}"); last = t
    d = [pk['hook'], '', pk['about'], ''] + ch + [''] + plan['desc'] + ['']
    if pk.get('sources'):
        d.append('Sources: ' + '; '.join(pk['sources']) + '.')
    if pk.get('credits'):
        d.append('Pictures: ' + '; '.join(pk['credits']) + '. Music: LIFE soundtrack.')
    if pk.get('hashtags'):
        d += ['', ' '.join(pk['hashtags'])]
    return '\n'.join(d), plan


if __name__ == '__main__':
    cues = json.load(open(sys.argv[1])); pk = json.load(open(sys.argv[2]))
    open(f"{pk['slug']}.srt", 'w').write(srt(cues))
    desc, plan = description(cues, pk)
    open(f"{pk['slug']}_desc.txt", 'w').write(desc)
    print(desc); print('\nCTA plan:', json.dumps({k: plan[k] for k in ('mid_kind', 'end_kind')}))
