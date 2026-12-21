"""The directors' room, part 4: the script doctor. Reads a SCENES script and refuses the "and then" film.

Owner, 21.12.2026: "every film must feel different, not 'AND THEN' all the time — boring and banal."
Checks (each a named constant with its reason):
- AND_THEN: chain connectors that turn a story into a calendar ("and then", "then", "after that", "next", "later").
- CALENDAR_RUN: three or more scenes in a row that each open on a date/time stamp.
- MONOTONY: sentence lengths that barely vary (a drone), measured as stdev of words per sentence.
- SAME_START: three sentences in a row starting with the same word.
- HOOK: the opening line by hooks.check_opening.
- LOOPS: questions/teases that open a loop, and whether the last third pays at least one off.
- CLICHE: TV phrases the street voice never says.
- DERBY: "derby" left to the derby checker (studio/derby.py), flagged here for review.
Usage: python3 script_doctor.py <script.py> [--strict]  → report + score /100; exit 1 under PASS in --strict.
"""
import re, sys, statistics, runpy

AND_THEN = r"(\band then\b|(^|[.!?…]\s+)then\b|\bafter that\b|\bafterwards\b|(^|[.!?…]\s+)next,|(^|[.!?…]\s+)later,|\band after\b)"
DATE = r"^(the )?(\w+ )?(\d{1,2}(st|nd|rd|th)? of )?(january|february|march|april|may|june|july|august|september|october|november|december|(19|20)\d\d|\d+ minutes|minute \d+|half-time|day \w+)\b"
CLICHES = ['writes his name into', 'the rest is history', 'etched', 'cemented his legacy', 'a game of two halves',
           'against all odds', 'little did they know', 'fairytale', 'when it mattered most', 'would go on to',
           'in the blink of an eye', 'a night to remember', 'the stage was set', 'needless to say', 'it goes without saying']
TEASE = r"(\?|but (that|this) (is|was) not|we keep|we\'ll come back|remember (that|the) name|it comes back|wait|not yet|number one|still|until)"
CALENDAR_RUN = 3
MONOTONY_MIN = 2.4
PASS = 80
TIME_LINK = r"^(\w+ (minutes|hours|days|weeks|months|years) (later|after|before|on)|(a|one|almost a) (year|day|week|month|season) later|hours before|the next (day|morning|season|year)|that (summer|night|season)|by (half-time|the break)|seven minutes after|five minutes later)"
TIME_LINK_MAX = 0.2
CHRONO_MIN_YEARS = 4


def sentences(text):
    return [s.strip() for s in re.split(r'(?<=[.!?…])\s+', text) if s.strip()]


def check(scenes):
    issues = []; score = 100
    lines = [(sid, ln) for sid, ls in scenes for ln in ls]
    from hooks import check_opening
    first = lines[0][1] if lines else ''
    for p in check_opening(first):
        issues.append(('HOOK', lines[0][0], p)); score -= 8
    n_and = 0
    for sid, ln in lines:
        for m in re.finditer(AND_THEN, ln, re.I):
            n_and += 1; issues.append(('AND_THEN', sid, f'"{m.group(0)}" in: {ln[:70]}'))
    score -= min(30, n_and * 6)
    run = 0; worst = 0
    for sid, ls in scenes:
        if ls and re.match(DATE, ls[0].lower()):
            run += 1; worst = max(worst, run)
            if run >= CALENDAR_RUN:
                issues.append(('CALENDAR_RUN', sid, f'{run} scenes in a row open on the calendar — the film is a timeline'))
        else:
            run = 0
    if worst >= CALENDAR_RUN:
        score -= 10 + 3 * (worst - CALENDAR_RUN)
    openers = [ls[0].lower() for _, ls in scenes if ls]
    tl = [o for o in openers if re.match(TIME_LINK, o)]
    if openers and len(tl) / len(openers) > TIME_LINK_MAX:
        issues.append(('TIME_CHAIN', '-', f'{len(tl)} of {len(openers)} scenes open on "X later/after" — a chain of time, not a story')); score -= 10
    years = [int(y) for _, ln in lines for y in re.findall(r'\b(19[0-9]{2}|20[0-4][0-9])\b', ln)]
    if len(set(years)) >= CHRONO_MIN_YEARS:
        ups = sum(1 for a, b in zip(years, years[1:]) if b >= a)
        if ups / (len(years) - 1) >= 0.85:
            issues.append(('CHRONOLOGICAL', '-', f'years told in order ({years[0]}→{years[-1]}) — break the order: start at the peak, cut back, rhyme two eras')); score -= 10
    sents = [s for _, ln in lines for s in sentences(ln)]
    lens = [len(s.split()) for s in sents]
    if len(lens) > 6:
        sd = statistics.pstdev(lens)
        if sd < MONOTONY_MIN:
            issues.append(('MONOTONY', '-', f'sentence length stdev {sd:.1f} words — a drone; mix 2-word punches with long runs'))
            score -= 8
    starts = [s.split()[0].lower().strip(',.') for s in sents if s.split()]
    for i in range(len(starts) - 2):
        if starts[i] == starts[i + 1] == starts[i + 2] and starts[i] not in ('number',):
            issues.append(('SAME_START', '-', f'three sentences in a row start with "{starts[i]}"')); score -= 3
    text = ' '.join(ln for _, ln in lines).lower()
    for c in CLICHES:
        if c in text:
            issues.append(('CLICHE', '-', f'"{c}"')); score -= 4
    if re.search(r'\bderby\b', text):
        issues.append(('DERBY', '-', '"derby" — only for two clubs of one city (studio/derby.py)'))
    third = len(lines) // 3
    opened = sum(1 for _, ln in lines[:third] if re.search(TEASE, ln, re.I))
    if opened == 0:
        issues.append(('LOOPS', '-', 'no open loop in the first third — the viewer has no reason to stay')); score -= 10
    paid = sum(1 for _, ln in lines[-third:] if re.search(r'(number one|that\'s why|now you know|the answer|again|back to|this time)', ln, re.I))
    if opened and paid == 0:
        issues.append(('LOOPS', '-', 'loops opened, none visibly paid off in the last third')); score -= 6
    return max(0, score), issues, dict(and_then=n_and, calendar_run=worst, sentences=len(sents),
                                       stdev=round(statistics.pstdev(lens), 1) if lens else 0, loops_opened=opened)


RECENT = 2          # a structure or a look used by either of the last two films is refused


def check_direction(mod, slug=None):
    """The script must declare its STRUCTURE and LOOK from the directors' room, map scenes to every beat of the
    structure in order (BEATS), and not repeat the last films' structure or look (ledger.json)."""
    import json, os
    from structures import S
    from looks import L
    issues = []; score = 0
    st, lk, beats = mod.get('STRUCTURE'), mod.get('LOOK'), mod.get('BEATS', {})
    if st not in S:
        return -25, [('DIRECTION', '-', 'no STRUCTURE declared from directors_room/structures.py — the film has no shape but the calendar')]
    if lk not in L:
        issues.append(('DIRECTION', '-', 'no LOOK declared from directors_room/looks.py')); score -= 10
    want = [b[0] for b in S[st]['beats']]
    order = [s for s, _ in mod['SCENES']]
    pos = []
    for b in want:
        sc = beats.get(b)
        if not sc or sc not in order:
            issues.append(('BEATS', b, f'beat "{b}" of {st} has no scene')); score -= 6
        else:
            pos.append(order.index(sc))
    if pos != sorted(pos):
        issues.append(('BEATS', '-', f'beats of {st} are out of order')); score -= 6
    led = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ledger.json')))['films']
    prev = [f for f in led if f['slug'] != slug][-RECENT:]
    if any(f['structure'] == st for f in prev):
        issues.append(('VARIETY', '-', f'structure "{st}" was used by one of the last {RECENT} films')); score -= 12
    if any(f['look'] == lk for f in prev):
        issues.append(('VARIETY', '-', f'look "{lk}" was used by one of the last {RECENT} films')); score -= 8
    return score, issues


def main():
    path = sys.argv[1]; strict = '--strict' in sys.argv
    mod = runpy.run_path(path); scenes = mod['SCENES']
    score, issues, stats = check(scenes)
    ds, di = check_direction(mod, mod.get('SLUG'))
    score = max(0, score + ds); issues += di
    print(f'SCRIPT DOCTOR · {path} · {score}/100 · {"PASS" if score >= PASS else "REWRITE"} · {stats}')
    for k, sid, msg in issues:
        print(f'  [{k}] {sid}: {msg}')
    if strict and score < PASS:
        sys.exit(1)


if __name__ == '__main__':
    sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
    main()
