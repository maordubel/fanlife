"""The directors' room, PRE-GAME desk: four directors pitch a film for a match that has not been played yet.

Owner, 22.12.2026: "upgrade our studio's 'introductions to upcoming matches' and make directors who pitch to me and
prepare, smartly, beautifully and impressively, PRE GAME films — smart, accurate and fun."

    python3 pregame.py fixture.json [--now 2026-12-22T12:00] [--out DIR]   → <slug>_PITCH.md  (three pitches + the plan)
    python3 pregame.py fixture.json --pick 2 [--out DIR]                     → <slug>_TREATMENT.md + <slug>.py (skeleton)

A fixture is the match plus sourced facts. Every fact is a dict {kind, text, date?, sources:[url…], official?}; a fact
reaches a pitch only when it is checked: two independent sources (two hosts), or one official source (the club, the
league, the federation, the police) marked `official`. A fact that fails the gate is listed for research, never used.

Why a desk of its own: a pre-game film has a deadline the history films do not (the kick-off), a question the
viewer cannot know the answer to (who wins), and a second job (send the supporter to the match day and back to the
hub). Every pitch therefore (1) ends on the open question, never on a predicted result; (2) is published by a plan
measured back from the kick-off; (3) carries the hub moment it fires (`before_round`, `kickoff_live`, `derby_only`).
"""
from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
from hooks import H  # noqa: E402
from looks import L  # noqa: E402

try:
    from studio.derby import same_city  # noqa: E402
except Exception:  # the desk must still pitch where the studio package is not importable
    def same_city(a, b):
        return False

ATHENS = timezone(timedelta(hours=2))   # every schedule is Europe/Athens (winter); the fixture may carry its own offset

# The fact kinds a pre-game film is built from. A pitch names the kinds it needs.
KINDS = {
    'kickoff': 'date, time and ground of the match (official)',
    'stakes': 'what the match decides (round, trophy, table)',
    'form': 'where each side arrives from (table, recent results)',
    'last_meeting': 'the last time they met, with the score',
    'meetings': 'earlier meetings with dates and scores (three or more make a history)',
    'decider': 'a past meeting settled by one disputed moment (VAR, a hand, a penalty)',
    'streak': 'a run (years without a win, unbeaten run) with its start date',
    'hero_number': 'one number at the centre (crowd, years, goals)',
    'terrace': 'the stands: gates, groups, displays, the walk in',
    'crossing': 'a man who stood on both sides (player for one, coach of the other)',
    'context': 'something off the pitch that changed the match (moved date, closed doors)',
}

# Four house directors. Each has a temperament, a look they lean to, and the pitches they make.
DIRECTORS = {
    'archivist': dict(name='THE ARCHIVIST', temper='slow push-ins on archive paper, the past speaking to Sunday', look='almanac'),
    'terrace': dict(name='THE TERRACE', temper='crowd first, drums under the voice, red and yellow never mixed', look='terrace'),
    'analyst': dict(name='THE ANALYST', temper='numbers that move, a tale of the tape, the question in the last frame', look='poster'),
    'clockmaker': dict(name='THE CLOCKMAKER', temper='a clock counts down to the kick-off; every chapter is a time on that clock', look='broadcast'),
}

PITCHES = [
    dict(id='ghosts', director='archivist', name='The ghosts come back',
         logline='Every final these two have played walks back into the ground on Sunday.',
         needs=['meetings', 'kickoff'], hooks=['match_cut', 'two_numbers', 'mystery'],
         beats=[('cold_open', .08, 'the ground tonight, empty, the two ends lit'), ('summons', .06, 'the fixture card: date, time, stake'),
                ('ghosts', .46, 'three to five meetings, each a scorecard and one human detail, told by what they left, not in order'),
                ('wound', .16, 'the meeting still argued about — both sides, sourced'), ('now', .14, 'where each side arrives from'),
                ('question', .10, 'the open question; the date on screen; the call to comment')],
         devices=['score', 'split', 'number', 'photo'], minutes=4.5),
    dict(id='two_ends', director='terrace', name='Two ends, one city',
         logline='The match told from behind the goals: two stands, two walks in, one kick-off.',
         needs=['terrace', 'kickoff'], hooks=['tiny_door', 'second_person', 'two_numbers'],
         beats=[('noise', .10, 'crowd before picture: drums, then the two ends'), ('walk', .18, 'the walk to the ground from both sides'),
                ('history', .30, 'the meetings the stands still sing about'), ('display', .20, 'the displays: weeks of work, seconds on show; the consequences, plainly'),
                ('sunday', .14, 'the fixture and the stake'), ('your_end', .08, 'which end is yours? — the comment line')],
         devices=['split', 'photo', 'number', 'score'], minutes=3.5),
    dict(id='tale_of_tape', director='analyst', name='The tale of the tape',
         logline='Weigh the two sides like a boxing card, round by round, and leave the verdict to Sunday.',
         needs=['form', 'stakes', 'last_meeting'], hooks=['tale_of_tape', 'impossible_stat', 'wrong_answer'],
         beats=[('bell', .06, 'the two crests, the date, the stake in one line'), ('round1', .18, 'form: where each arrives from'),
                ('round2', .18, 'the last meeting, the score, the one moment'), ('round3', .22, 'the record between them: numbers that move'),
                ('round4', .18, 'the men to watch, the man who crossed over'), ('card', .18, 'the scorecard is level: the open question')],
         devices=['number', 'score', 'split', 'verdict'], minutes=3.0),
    dict(id='countdown_kickoff', director='clockmaker', name='Countdown to kick-off',
         logline='A clock runs down to the real kick-off; every chapter is a time on it and a story from the past.',
         needs=['kickoff', 'meetings'], hooks=['unfinished_count', 'slow_clock', 'frozen_frame'],
         beats=[('clock', .06, 'the clock: T-minus, the ground, the date'), ('t72', .20, 'three days out: why this match matters'),
                ('t24', .24, 'one day out: the night that still hurts one side'), ('t3', .22, 'three hours out: the stands fill — the terrace'),
                ('t1', .18, 'one hour out: the last meeting'), ('zero', .10, 'the clock stops at kick-off — the open question')],
         devices=['clock', 'score', 'photo', 'number'], minutes=4.0),
    dict(id='the_streak', director='analyst', name='The number that hangs over it',
         logline='One number sits on top of this match. The film is the story of that number and Sunday\'s chance to change it.',
         needs=['streak', 'kickoff'], hooks=['impossible_stat', 'two_numbers', 'cold_verdict'],
         beats=[('number', .10, 'the number, alone, full frame'), ('how', .30, 'how it was built: the meetings that made it'),
                ('break', .22, 'the night it was broken — or nearly'), ('since', .18, 'what happened since'),
                ('sunday', .12, 'Sunday: the number on the line'), ('ask', .08, 'what is the number after Sunday? — comment')],
         devices=['number', 'score', 'photo'], minutes=3.0),
    dict(id='rematch', director='archivist', name='The rematch',
         logline='The last time ended in an argument. Sunday is the reply.',
         needs=['decider', 'kickoff'], hooks=['cold_verdict', 'the_charge', 'frozen_frame'],
         beats=[('freeze', .10, 'the disputed second, frozen, the decision withheld'), ('charge', .20, 'what each side says, with its source'),
                ('verdict', .14, 'what the record decided'), ('since', .24, 'what each side did with it'),
                ('sunday', .20, 'the rematch: date, ground, stake'), ('reply', .12, 'who replies on Sunday? — comment')],
         devices=['verdict', 'rewind', 'score', 'photo'], minutes=3.5),
]
PIT = {p['id']: p for p in PITCHES}

# The release plan, measured back from the kick-off (hours). Shorts open with hooks #2 and #3, the match-day Short
# with the fixture card. The hub moment a link fires is named, so the funnel can see it.
PLAN = [
    (-72, 'film', 'the film (premieres best at 20:00 Athens)', 'before_round'),
    (-48, 'short', 'Short 1 — hook #2', 'before_round'),
    (-24, 'short', 'Short 2 — hook #3', 'before_round'),
    (-6, 'short', 'match-day Short — the fixture card and the open question', 'derby_only'),
    (0, 'hub', 'kick-off: the hub offers the live arena (OFFSIDES) if one is open', 'kickoff_live'),
    (2, 'hub', 'full time: Final Whistle and the way back into the archive', 'go_deeper'),
]


def _host(u: str) -> str:
    h = urlparse(u).netloc.lower()
    return h[4:] if h.startswith('www.') else h


def checked(fact: dict) -> bool:
    """Two sources on two different hosts, or one official source."""
    hosts = {_host(u) for u in fact.get('sources', []) if u}
    return len(hosts) >= 2 or (fact.get('official') and len(hosts) >= 1)


def facts_by_kind(fx: dict):
    ok, todo = {}, []
    for f in fx.get('facts', []):
        (ok.setdefault(f['kind'], []).append(f) if checked(f) else todo.append(f))
    return ok, todo


def kickoff(fx: dict) -> datetime:
    k = datetime.fromisoformat(fx['kickoff'])
    return k if k.tzinfo else k.replace(tzinfo=ATHENS)


def fits(p: dict, have: dict) -> bool:
    need_meetings = 3 if 'meetings' in p['needs'] else 0
    for n in p['needs']:
        if n == 'kickoff':
            continue
        if n not in have:
            return False
    return len(have.get('meetings', [])) >= need_meetings


def score(p: dict, have: dict, derby: bool, recent: set) -> float:
    s = sum(len(have.get(n, [])) for n in p['needs'] if n != 'kickoff')
    s += 1.5 * sum(1 for k in ('terrace', 'decider', 'streak', 'crossing') if k in have and k not in p['needs'])
    if derby and p['id'] in ('two_ends', 'ghosts'):
        s += 3
    if p['id'] in recent:
        s -= 6           # never the same pre-game shape twice running
    return s


def recent_pitches() -> set:
    try:
        d = json.load(open(os.path.join(HERE, 'ledger.json')))
        return {f.get('pregame') for f in d['films'][-2:] if f.get('pregame')}
    except Exception:
        return set()


def plan(fx: dict, now: datetime) -> list[dict]:
    k = kickoff(fx); out = []
    for h, kind, what, moment in PLAN:
        at = k + timedelta(hours=h)
        if kind == 'film' and at.hour != 20:
            at = at.replace(hour=20, minute=0) if at.replace(hour=20, minute=0) < k else at
        late = at < now
        if late and kind in ('film', 'short'):
            at = max(now + timedelta(hours=1), at)
        out.append(dict(at=at, kind=kind, what=what, moment=moment, moved=late))
    return out


def pitches(fx: dict, now: datetime | None = None, n: int = 3):
    have, todo = facts_by_kind(fx)
    derby = bool(fx.get('derby')) and same_city(fx['home'], fx['away'])
    rec = recent_pitches()
    cands = [p for p in PITCHES if fits(p, have)]
    cands.sort(key=lambda p: -score(p, have, derby, rec))
    chosen, seen_dir = [], set()
    for p in cands:                       # three different directors where possible
        if p['director'] in seen_dir and len(cands) > n:
            continue
        chosen.append(p); seen_dir.add(p['director'])
        if len(chosen) == n:
            break
    return chosen, have, todo, derby


def word(fx: dict, derby: bool) -> str:
    return 'derby' if derby else 'rivalry'


def write_pitch(fx: dict, now: datetime, out: str = '.') -> str:
    ch, have, todo, derby = pitches(fx, now)
    if not ch:
        raise SystemExit('No pitch fits the checked facts. Research: ' + ', '.join(sorted(set(KINDS) - set(have))))
    k = kickoff(fx); left = k - now
    md = [f"# PRE-GAME — {fx['home']} v {fx['away']} · {fx.get('competition', '')}", '',
          f"**Kick-off:** {k.strftime('%a %d.%m.%Y %H:%M')} (Athens) · {fx.get('venue', '')} · **{int(left.total_seconds() // 3600)} hours from now**.",
          f"**Word:** the {word(fx, derby)} (studio/derby.py: one city or not).",
          f"**Checked facts:** {sum(len(v) for v in have.values())} in {len(have)} kinds · **to research:** {len(todo)}.", '']
    for i, p in enumerate(ch, 1):
        d = DIRECTORS[p['director']]
        md += [f"## Pitch {i} — {p['name']} · {d['name']}", '',
               f"*{p['logline']}*", '',
               f"- **Director's hand:** {d['temper']}. Look: {L[d['look']]['name'] if d['look'] in L else d['look']}.",
               f"- **Length:** {p['minutes']} min · **hooks:** " + ' / '.join(f"`{h}` ({H[h][0]})" for h in p['hooks']),
               f"- **Built on:** " + '; '.join(f"{n}: {len(have.get(n, [])) or 'the fixture'}" for n in p['needs']),
               '', '| Beat | Time | Job |', '|---|---|---|']
        T = p['minutes'] * 60; t = 0.0
        for b, share, job in p['beats']:
            e = t + share * T
            md.append(f"| {b} | {int(t // 60)}:{int(t % 60):02d}–{int(e // 60)}:{int(e % 60):02d} | {job} |"); t = e
        md.append('')
    md += ['## Release plan (Athens time, measured from the kick-off)', '', '| When | What | Hub moment |', '|---|---|---|']
    for r in plan(fx, now):
        md.append(f"| {r['at'].strftime('%a %d.%m %H:%M')}{' (moved: the slot had passed)' if r['moved'] else ''} | {r['what']} | `{r['moment']}` |")
    md += ['', '## Laws for every pitch',
           '- The film ends on the open question. No predicted score, no "will win"; a poll or a comment line instead.',
           '- Every date, score and name is a checked fact below; a reconstruction is labelled as animation.',
           '- Each club in its own colours, never mixed; no yellow on Hapoel Tel Aviv\'s own surfaces (rule yellow-hapoel-only).',
           '- League meetings are labelled league, cup meetings cup: a crowd picture is never passed off as another match.',
           '- Pyrotechnics are shown as part of the story with their consequences, never as instruction or celebration.',
           '', '## Checked facts']
    for kd, fs in sorted(have.items()):
        for f in fs:
            md.append(f"- **{kd}** — {f['text']} ({', '.join(_host(u) for u in f['sources'])})")
    if todo:
        md += ['', '## Not yet checked (kept out of every pitch)']
        md += [f"- {f['kind']} — {f['text']} ({len(f.get('sources', []))} source)" for f in todo]
    path = os.path.join(out, f"{fx['slug']}_PITCH.md")
    open(path, 'w').write('\n'.join(md) + '\n')
    return path


def pick(fx: dict, i: int, now: datetime, out: str = '.'):
    ch, have, todo, derby = pitches(fx, now)
    p = ch[i - 1]; d = DIRECTORS[p['director']]
    from treatment import write
    brief = dict(slug=fx['slug'], title=f"{fx['home']} v {fx['away']} — {p['name']}")
    st = dict(id='pregame_' + p['id'], name=p['name'], promise=p['logline'], ending='the open question before kick-off', loops=2,
              beats=p['beats'], devices=p['devices'])
    cwd = os.getcwd(); os.chdir(out)
    try:
        files = write(brief, st, d['look'] if d['look'] in L else 'gazette', p['hooks'], p['minutes'])
    finally:
        os.chdir(cwd)
    return [os.path.join(out, f) for f in files]


def main(argv):
    fx = json.load(open(argv[0]))
    now = datetime.now(ATHENS)
    out = '.'
    if '--now' in argv:
        now = datetime.fromisoformat(argv[argv.index('--now') + 1]).replace(tzinfo=ATHENS)
    if '--out' in argv:
        out = argv[argv.index('--out') + 1]
    if '--pick' in argv:
        print(*pick(fx, int(argv[argv.index('--pick') + 1]), now, out), sep='\n')
    else:
        print(write_pitch(fx, now, out))


if __name__ == '__main__':
    main(sys.argv[1:])
