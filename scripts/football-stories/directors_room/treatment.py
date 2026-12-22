"""The directors' room, part 5: the treatment. From a story brief to a director's treatment and a script skeleton.

    python3 treatment.py brief.json            → <slug>_TREATMENT.md + <slug>.py (skeleton with STRUCTURE/LOOK/BEATS)

The brief is facts only (every value sourced elsewhere): slug, title, year, kind, and the FACT_KEYS it can honestly
fill. The picker never chooses a structure whose needs are empty, never repeats the last two films' structure or look
(ledger.json), and offers three hooks of three different kinds — the first opens the film, the other two open Shorts.
"""
import json, sys, os, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from structures import S, available
from looks import L
from hooks import H

FACT_KEYS = {
    'countable': 'a sequence the record can count (goals, days, matches)',
    'decisive_moment': 'one second that decided it (a goal, a save, a red card)',
    'minute': 'the minute of that second',
    'object': 'a real object with a story (ticket, shirt, banner, ball) — with its source',
    'two_eras': 'two nights, years apart, that rhyme',
    'contested': 'a claim people argue about, with sources on both sides',
    'two_sides': 'two men/clubs/ideas to set against each other',
    'myth': 'a story everyone tells that the record contradicts',
    'route': 'a journey with cities and distances',
    'fan_voice': 'a supporter\'s own words, sourced',
    'hero_number': 'one number at the centre (unbeaten run, crowd, years)',
    'aftermath': 'a strong image of what came after',
}
LOOK_FIT = {'broadcast': lambda b: 1975 <= b.get('year', 0) <= 1999, 'almanac': lambda b: b.get('year', 0) < 1990,
            'dossier': lambda b: b['facts'].get('contested') or b['facts'].get('myth'),
            'terrace': lambda b: b.get('kind') in ('ultras', 'rivalry', 'away_days'),
            'poster': lambda b: b['facts'].get('hero_number') or b.get('kind') in ('final', 'record'),
            'papercut': lambda b: bool(b.get('owner_pack')) or b['facts'].get('no_archive'),
            'gazette': lambda b: True}


def ledger():
    return json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ledger.json')))['films']


def pick(brief, seed=None):
    rnd = random.Random(seed or brief['slug'])
    recent = ledger()[-2:]
    used_s = {f['structure'] for f in recent}; used_l = {f['look'] for f in recent}
    cands = [s for s in available(brief['facts']) if s['id'] not in used_s]
    if not cands:
        raise SystemExit('No structure fits these facts without repeating the last films — find one more fact (see FACT_KEYS).')
    cands.sort(key=lambda s: (-(brief.get('kind') in s['fits']), -len(s['needs']), rnd.random()))
    st = next((s for s in cands if s['id'] == brief.get('structure')), cands[0])
    looks = [k for k in L if k not in used_l and LOOK_FIT[k](brief)] or [k for k in L if k not in used_l]
    rnd.shuffle(looks)
    looks.sort(key=lambda k: k == 'gazette')
    lk = brief.get('look') if brief.get('look') in L else looks[0]
    hk = list(dict.fromkeys(st['hooks'] + [h for h in H if h not in st['hooks']]))
    hooks = [hk[0], hk[1]] + [rnd.choice([h for h in hk[2:] if h not in hk[:2]])]
    return st, lk, hooks


def write(brief, st, lk, hooks, mins=3.0):
    slug = brief['slug']; T = mins * 60
    md = [f"# Treatment — {brief['title']}", '',
          f"**Structure:** {st['name']} (`{st['id']}`) — {st['promise']}",
          f"**Look:** {L[lk]['name']} (`{lk}`) — {L[lk]['mood']}; transitions {', '.join(L[lk]['trans'])}; chapter card `{L[lk]['chapter']}`.",
          f"**Ending:** {st['ending']}. **Open loops to keep:** {st['loops']}.", '',
          '## Hooks (three kinds; #1 opens the film, #2 and #3 open Shorts)']
    for i, h in enumerate(hooks, 1):
        md.append(f"{i}. `{h}` — {H[h][0]} Shape: {H[h][1]}")
    md += ['', '## Beat sheet', '| Beat | Time | Job |', '|---|---|---|']
    t = 0
    for b, share, job in st['beats']:
        md.append(f"| {b} | {int(t//60)}:{int(t%60):02d}–{int((t+share*T)//60)}:{int((t+share*T)%60):02d} | {job} |"); t += share * T
    md += ['', '## Devices', ', '.join(st['devices']),
           '', '## Laws for the writer',
           '- No "and then", no "X minutes later" chains: each scene starts on a turn, a question or an image.',
           '- Break the calendar: the order of telling is the structure\'s, never the order of events.',
           '- One 2–4 word punch for every long sentence; a question every 40 seconds that the film answers later.',
           '- Every number and name from the sources; a reconstruction is labelled; "derby" only for one city.',
           '- Run `python3 script_doctor.py <slug>.py --strict` before the voice. Under 80 = rewrite.']
    open(f'{slug}_TREATMENT.md', 'w').write('\n'.join(md) + '\n')
    sk = [f"# {brief['title']} — skeleton from the directors' room", f"SLUG = '{slug}'", f"STRUCTURE = '{st['id']}'", f"LOOK = '{lk}'",
          'BEATS = {' + ', '.join(f"'{b}': '{b}'" for b, _, _ in st['beats']) + '}', 'SCENES = [']
    for b, _, job in st['beats']:
        sk.append(f" ('{b}', ['TODO: {job}']),")
    sk.append(']')
    open(f'{slug}.py', 'w').write('\n'.join(sk) + '\n')
    return f'{slug}_TREATMENT.md', f'{slug}.py'


def record(slug, structure, look, hook, date):
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ledger.json')
    d = json.load(open(p)); d['films'] = [f for f in d['films'] if f['slug'] != slug] + [dict(slug=slug, date=date, structure=structure, look=look, hook=hook)]
    json.dump(d, open(p, 'w'), indent=1)


if __name__ == '__main__':
    b = json.load(open(sys.argv[1]))
    st, lk, hooks = pick(b)
    print(*write(b, st, lk, hooks, b.get('minutes', 3.0)), sep='\n')
