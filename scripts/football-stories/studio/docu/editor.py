"""The editor in DOCU (owner, 12.11.2026: "every film must be an experience"; earlier: a slideshow-looking film, rejected).

The adapter (docu/plan.py) gives one beat per narrated line. Left alone, a line with a picture under it was ONE still
with a slow push for as long as the line lasted — thirteen seconds in the pilot — joined to the next by an opacity fade.
This is the cut. It changes no time of the plan (the mix and the subtitles land where they did) and no fact:

  a  no still holds longer than MAX_STILL. A longer one is cut into looks at the same scene — wide → detail → reverse —
     and, past three, a related picture; the cuts land on a music beat when the film's beat grid is known, else on a word.
  b  a full-frame card (a chapter ticket, a quote, a table) leaves after MAX_CARD and the beat's picture carries the rest.
  c  every beat arrives by a transition chosen from what it is (build.Film.transition): never the same one three times.
  d  the editor rules of docs/fanlife/71 as VOX holds them: no picture treatment and no camera move three times running;
     a chapter ends on a turn (the last look pushes in, and the way out is the dive through the chapter card).

`errors()` says what is still wrong in plain words; the producer's gate (studio/qa.py) reads it before a frame is drawn.
"""
from __future__ import annotations

import math

from .. import camera as C

# A still held longer than this reads as a slide (measured on the pilot: stills of 8–13 s, 5.6 shots a minute; the
# hand-written films the owner approved change picture every 2–4 s).
LONG_HOLD = 12.0    # film mode: with no other picture that shows the line, one moving shot may run this long before the index must give one
MAX_STILL = 7.0     # owner 17.11.2026, "everything flickers … more movement, more film": a moving shot holds up to 7 s (was 4)
TARGET = 5.0        # owner 17.11.2026: 2.6 → 5.0 — the cut every 2.6 s into a closer look at the SAME picture read as flicker. Before: owner 14.11.2026, "more emphasis on editing": 3.4 → 2.6, towards the reference's ~45 changes a minute (editing-language). What a split aims for, so a cut can move to a beat or a word and still be under MAX_STILL
MIN_SUB = 2.4       # 17.11.2026: 1.4 → 2.4. Before: a look shorter than this is a flicker, not a look (rule 142)
MAX_CARD = 4.0      # a full-frame card is read in this time (owner 15.11.2026: 42% of the PAO film was type on a flat ground — 6 s → 4 s)
WORD_HOLD = 2.6     # a slammed word (the turn of the story) lands, is read, and gets out of the picture's way
BEAT_SNAP = 0.3     # a cut moves this far to sit on a music beat …
WORD_SNAP = 0.7     # … or this far to sit on the start of a word
PICTURES = ('image', 'tint')
FRAMES = ('detail', 'reverse', 'wide')                       # the looks after the first, in order
FOCUS = ('34% 40%', '66% 42%', '50% 30%', '40% 62%')         # where a detail looks: never the same corner twice running
MOVES = ('push', 'panl', 'pull', 'panr')
# What each beat is decides how it arrives. A hard cut for the moments that hit; a whip for travel and the next match;
# the scale match for centred heroes; the old fade only where the story slows down.
HARD = {'goal', 'trailer', 'turning', 'open'}
CENTRED = {'score', 'versus', 'stat', 'record'}
TRAVEL = {'matchday', 'map', 'race', 'ticket'}
SOFT = {'follow', 'end', 'quote'}
OTHER = {'cut': 'dissolve', 'whip': 'push', 'match': 'dissolve', 'fade': 'dissolve', 'tear': 'dissolve', 'dive': 'dissolve', 'slide': 'push',
         'zoom': 'dissolve', 'dissolve': 'push', 'push': 'ink', 'ink': 'dissolve'}
# Between the sentences of one line (docu/vox.py segments): the film moves on every sentence, never the same way twice
# running — a slide up, a whip, a zoom through, a hard cut, a match on scale, a whip back.
SEG_WAYS = ('dissolve', 'push', 'ink', 'dissolve', 'match', 'push', 'ink')   # 17.11.2026 film mode: soft, slow (0.7 s), one move each


def opaque(dev: dict) -> bool:
    """A device that covers the whole frame with its own ground (paper or ink), so nothing under it is seen."""
    k = dev['kind']
    return (k in ('ledger', 'quote', 'rule', 'tally', 'form', 'table', 'press', 'chalk', 'cities', 'atlas', 'verdict', 'word', 'explain', 'locator', 'ident')
            or (k == 'ticket' and not dev.get('compact')) or (k == 'card' and bool(dev.get('paper'))))


def span(dev: dict, d: float) -> tuple[float, float]:
    dt = dev.get('dt', 0.0) + (dev.get('at', 0.0) if dev['kind'] == 'word' else 0.0)
    return dt, dev.get('d', d - dev.get('dt', 0.0))


COLD_OPEN_S = 12.0  # editing rule 2: the first ~12 s are a montage — every look a different picture of the story
OPENING = 2.6       # the film's first cut comes by here: the gate wants a change inside its first three seconds (qa.FIRST_CHANGE_S)
TIGHT = 3.4         # the re-plan's target for a shot the gate measured as too long or too still


# THE PACE FOLLOWS THE SCORE SHEET (studio/drama.py). What a look aims to last, by the beat's emotion and intensity:
BURST = 3.6         # a release or a joy at full intensity: a burst of quick cuts (never under MIN_SUB — rule 142: a look, not a flicker)
HELD = 6.5          # the held breath before a turn: the fewest cuts MAX_STILL allows


# The house editor cutting this film (studio/house.editor_profile: the Cutter, the Storyteller or the Montage), set by
# docu/plan around the cut. His tempo scales a look's length inside [MIN_SUB, MAX_STILL]; his card factor only ever
# shortens a card (MAX_CARD stays the ceiling). None: the rhythm of this file alone.
PROFILE: dict | None = None


def pace(meta: dict) -> float:
    from ..house import paced
    return paced(_pace(meta), meta.get('emotion'), PROFILE, MIN_SUB + 0.1, MAX_STILL)


def _pace(meta: dict) -> float:
    """The target length of a look in this beat: short as tension rises (TARGET down to TIGHT at full intensity), ONE
    long held look for the breath before the turn, a burst of quick cuts at the release, a little longer for grief,
    wonder and pride. A beat with no emotion on the sheet keeps TARGET."""
    emo, k = meta.get('emotion'), float(meta.get('intensity') or 0.5)
    if meta.get('breath'):
        return HELD
    if emo in ('release', 'joy'):
        return round(TARGET - (TARGET - BURST) * k, 2)
    if emo in ('tension', 'dread', 'defiance'):
        return round(TARGET - (TARGET - TIGHT) * k, 2)
    if emo in ('grief', 'wonder', 'pride'):
        return min(HELD, round(TARGET + 0.4 * (1 - k), 2))
    return TARGET


# The colour treatment a picture takes from the sheet (build.GRADES draws it): inside the brand, a slow grade, no flash.
GRADE = {'dread': 'cold', 'grief': 'grey', 'tension': 'cool', 'joy': 'bloom', 'release': 'bloom', 'pride': 'warm'}


def cut_points(t0: float, d: float, words: list[float], grid: list[float] | None, target: float = TARGET) -> list[float]:
    """Where a hold of `d` seconds starting at film time `t0` is cut, as offsets into it. As many looks as keep every one
    under MAX_STILL; each cut is moved to the nearest music beat (within BEAT_SNAP), else to the nearest word start
    (within WORD_SNAP), else left where the arithmetic put it — and never so far that a look breaks MIN_SUB or MAX_STILL."""
    if d <= (MAX_STILL if target >= TARGET else max(2 * MIN_SUB, target + MIN_SUB * 0.5)):
        return []
    n = max(2, math.ceil(d / target - 1e-6))
    out, last = [], 0.0
    for i in range(1, n):
        ideal = d * i / n
        pick = ideal
        for marks, reach in ((grid or [], BEAT_SNAP), (words or [], WORD_SNAP)):
            near = [m - t0 for m in marks if abs(m - t0 - ideal) <= reach]
            near = [x for x in near if x - last >= MIN_SUB and x - last <= MAX_STILL and d - x >= MIN_SUB and (d - x) / (n - i) <= MAX_STILL]
            if near:
                pick = min(near, key=lambda x: abs(x - ideal))
                break
        out.append(round(pick, 3))
        last = pick
    return out


def looks(dev: dict, d: float, cuts: list[float], related, key, focus=None, every: int = 3) -> list[dict]:
    """One picture device over `d` seconds → its sub-shots. The first is the device as the adapter made it (its move, its
    tint, its tag — the tag and mini score stay for the whole hold); then detail → reverse → wide of the same picture;
    every fourth look is a related picture (`related(i)` → src or None), so a very long line still shows something new."""
    edges = [0.0, *cuts, d]
    base = dev.get('dt', 0.0)
    out, src = [], dev['src']
    for i in range(len(edges) - 1):
        a, z = edges[i], edges[i + 1]
        if i == 0:
            out.append({**dev, 'd': round(z - a, 3), 'hold': d})
            continue
        # FILM MODE (owner 17.11.2026, "everything flickers"): a cut goes to ANOTHER picture that shows the line, never to a
        # closer framing of the same one (that jump cut was the flicker). With nothing else to show, the picture runs on
        # under its one camera move.
        nxt = related(i) if related else None
        if (not nxt or nxt == src) and every != 1 and out[-1]['d'] + (z - a) > LONG_HOLD:
            nxt = related(-i) if related else None   # -i: the index may now give its best picture even if it names nothing the line says
        if (not nxt or nxt == src) and every != 1 and out[-1]['d'] + (z - a) <= LONG_HOLD:
            out[-1]['d'] = round(out[-1]['d'] + (z - a), 3)
            continue
        frame = None
        if not nxt or nxt == src:   # the cold open's montage only (editing rule 2): a new framing when no new picture exists
            frame = FRAMES[(i - 1) % 3]
        else:
            src = nxt
        out.append({'kind': 'image', 'src': src, 'dt': round(base + a, 3), 'd': round(z - a, 3), 'fade': False,
                    **({'frame': frame, 'focus': (focus(src) if focus else None) or FOCUS[(key + i) % len(FOCUS)]} if frame == 'detail' else {'frame': frame} if frame else {}),
                    **{k: dev[k] for k in ('veil', 'pos', 'z', 'recon') if k in dev}})
    for x in out:
        if x.get('focus') is None:
            x.pop('focus', None)
    return out


def transition(prev: dict | None, meta: dict, history: list[str]) -> str:
    """How this beat arrives, from what it is and what came before (see build.Film.transition for what each one does)."""
    t = meta.get('type')
    if prev is None:
        name = 'cut'            # the film opens on its first frame: nothing fades up from black
    elif meta.get('seg'):       # the next sentence of the same line (docu/vox.py)
        name = 'fade' if meta.get('emotion') in ('grief', 'dread') and meta.get('seg', 0) % 2 else SEG_WAYS[(meta.get('n', 0) + 2 * meta['seg']) % len(SEG_WAYS)]
    elif t == 'chapter':
        name = 'dive'
    elif prev.get('type') == 'chapter':
        name = 'tear'           # out of the chapter card through the paper
    elif t in SOFT or meta.get('outcome') == 'loss' or (meta.get('emotion') in ('grief', 'dread') and t not in HARD):
        name = 'fade'           # grief and dread arrive slowly (the score sheet, studio/drama.py)
    elif t in HARD or meta.get('emotion') == 'release':
        name = 'cut'            # the hit: the release is a hard cut on the moment
    elif t in CENTRED:
        name = 'match'
    elif t in TRAVEL or meta.get('camera') == 'whip':
        name = 'push'           # travel: the next picture pushes the last one out, slowly (the 0.3 s whip read as a flicker)
    else:
        name = ('dissolve', 'push', 'ink')[meta.get('n', 0) % 3]
    if history[-2:] == [name, name] and t != 'chapter':
        name = OTHER[name]      # never the same way in three times running
    return name


def cut(beats: list[dict], grid: list[float] | None = None, related=None, backdrop=None, fixes: dict | None = None, focus=None) -> list[dict]:
    """The edit of a film's beats (each with `meta`: n, type, chapter, words, …). `related(n, i)` → another picture's src
    for a long hold; `backdrop(n)` → a picture device for a beat whose card leaves and has nothing under it. `fixes` is
    the producer's one re-plan ({shot n: reasons}, studio/qa.experience): `long` cuts that shot tighter and lets its card
    go sooner; `flash` or `shake` brings it in on a plain cut and keeps its looks to the calm ones."""
    out, history, prev = [], [], None
    cams: list[str] = []   # the camera moves so far, film-wide (direct(): never the same one three times running)
    for b in beats:
        m, d = b.get('meta') or {}, b['d']
        fix = set((fixes or {}).get(m.get('n')) or [])
        tight, calm = 'long' in fix, bool(fix & {'flash', 'shake'})
        shots = [dict(x) for x in b['shots']]
        if m.get('type') not in ('end', 'follow'):
            # b · a card that outstays its reading leaves; the picture under it (or one fetched for it) carries the rest
            for dev in shots:
                if not opaque(dev) or dev['kind'] == 'atlas':   # a map flight is a moving shot, not a card to read: it holds its line
                    continue
                at, hold = span(dev, d)
                limit = WORD_HOLD if dev['kind'] == 'word' else MAX_CARD * (0.6 if tight else 1) * min(1.0, (PROFILE or {}).get('card', 1.0))
                rest = d - (at + limit)
                if hold <= limit or rest < MIN_SUB:
                    continue
                under = any(x['kind'] in PICTURES or x['kind'] == 'video' for x in shots)
                pic = None if under else (backdrop(m.get('n')) if backdrop else None)
                if not under and not pic:
                    continue   # nothing to show in its place: the card stays rather than leave an empty frame
                dev['d'] = round(limit + (dev.get('at', 0.0) if dev['kind'] == 'word' else 0.0), 3)   # word() counts its `at` inside d
                if pic:
                    shots.insert(0, {**pic, 'dt': round(at + limit, 3), 'd': round(rest, 3), **({'fade': False} if pic['kind'] == 'image' else {})})
        # a · no still longer than MAX_STILL
        cutup = []
        for dev in shots:
            dt, hold = span(dev, d) if dev['kind'] != 'word' else (0, 0)
            pts = cut_points(b['t'] + dt, hold, m.get('words') or [], grid, TIGHT if tight or prev is None else pace(m)) if dev['kind'] in PICTURES else []
            if prev is None and dev['kind'] in PICTURES and dt == 0 and hold >= OPENING + MIN_SUB:
                pts = [min((pts or [OPENING])[0], OPENING), *pts[1:]]   # the opening: its first look is over inside three seconds
            if pts:
                cold = (b['t'] + dt < COLD_OPEN_S and m.get('type') not in ('chapter', 'open')) or prev is None   # the film's first shot is the montage too
                cutup += looks(dev, hold, pts, (lambda i, n=m.get('n'): related(n, i)) if related else None, m.get('n') or 0, focus, 1 if cold else 3)
            else:
                cutup.append(dev)
        # a figure in front of a picture belongs to the look it rose over: it leaves at the first cut behind it that gives it time to be seen
        ends = sorted(x.get('dt', 0.0) + x['d'] for x in cutup if x['kind'] in PICTURES and 'd' in x)[:-1]
        for x in cutup:
            leave = next((e for e in ends if e - x.get('dt', 0.0) >= MIN_SUB), None) if x['kind'] == 'cutout' and not x.get('stay') else None   # `stay`: a print laid on the desk for the whole line (a hand-written storyboard's choice)
            if leave is not None:
                x['d'] = round(leave - x.get('dt', 0.0), 3)
        # a scoreline that changes ON the cut: the mini score's flip moves to the look boundary nearest the word that tells the goal
        edges = sorted({round(x.get('dt', 0.0), 3) for x in cutup if x['kind'] in PICTURES and x.get('dt', 0.0) > 0})
        for x in cutup:
            fl = (x.get('mini') or {}).get('flip')
            if fl and edges:
                near = min(edges, key=lambda e_: abs(e_ - fl['at']))
                if abs(near - fl['at']) <= 1.2:
                    x['mini'] = {**x['mini'], 'flip': {**fl, 'at': near, 'on_cut': True}}
        name = 'cut' if calm and prev is not None else transition(prev, m, history)
        if calm:   # no slam, no pan back the other way: every look of this shot glides one way
            for x in cutup:
                if x['kind'] in PICTURES:
                    x.update({'frame': 'wide'} if x.get('frame') in ('reverse', 'turn') else {'move': 'push'} if x.get('move') in ('slam', 'pull') else {})
        direct(cutup, m, cams, calm)
        history.append(name)
        for x in cutup:   # the transition is the entrance now: the picture's own fade would be a second one
            if x['kind'] == 'image' and x.get('dt', 0) == 0:
                x['fade'] = False
        out.append({**b, 'shots': cutup, 'in': name})
        prev = m
    rules(out)
    ground(out, backdrop, fixes)
    return out


# ── no slide (owner, 15.11.2026: "it is still not a film") ──────────────────────────────────────────────────────────
# A card is read OVER the story's picture, never on an empty ground: every full-frame card and every slammed word gets
# the beat's picture moving under it and turns to glass (build: the ground thins towards the edges, so the picture is
# seen around the type). The film's cards together may take CARD_SHARE of its running time; past that, the latest-
# placed cards are cut to WORD_HOLD.
CARD_SHARE = 0.15
BUDGET_FROM_S = 60.0
TYPE_KINDS = ('word', 'question', 'stat', 'lead')


def shown(dev: dict, d: float) -> tuple[float, float]:
    """When a device is on screen inside its beat, exactly: (start, length). A word's `at` is inside its own `d`."""
    at, hold = span(dev, d)
    return at, max(0.0, hold - (dev.get('at', 0.0) if dev['kind'] == 'word' else 0.0))


def covered(dev: dict) -> bool:
    """A device that would leave the frame as type on a plain ground if nothing moved under it."""
    return opaque(dev) or dev['kind'] in TYPE_KINDS


def ground(beats: list[dict], backdrop=None, fixes: dict | None = None) -> None:
    """In place: a picture under every card, every card glass, and the film's card time inside CARD_SHARE."""
    total = sum(b['d'] for b in beats) or 1.0
    cards: list[tuple[float, dict, dict]] = []
    for b in beats:
        m = b.get('meta') or {}
        if m.get('type') in ('end', 'follow'):
            continue
        flat_fix = 'flat' in set((fixes or {}).get(m.get('n')) or [])
        for dev in [x for x in b['shots'] if covered(x)]:
            at, hold = shown(dev, b['d'])
            if flat_fix and hold > WORD_HOLD:
                dev['d'] = round(WORD_HOLD + (dev.get('at', 0.0) if dev['kind'] == 'word' else 0.0), 3)
                at, hold = shown(dev, b['d'])
            under = [x for x in b['shots'] if x['kind'] in PICTURES + ('video',) and x.get('dt', 0.0) <= at + 0.05
                     and x.get('dt', 0.0) + x.get('d', b['d'] - x.get('dt', 0.0)) >= at + hold - 0.05]
            if not under and backdrop:
                pic = backdrop(m.get('n'))
                if pic:
                    alone = not any(x['kind'] in PICTURES + ('video',) for x in b['shots'])   # nothing else in the beat: the picture runs its whole length
                    a0, h0 = (0.0, b['d']) if alone else (at, hold)
                    b['shots'].insert(0, {**pic, 'dt': round(a0, 3), 'd': round(h0, 3), 'z': 2, 'under': True,
                                          **({'fade': False, 'move': 'push'} if pic['kind'] == 'image' else {})})
                    under = [pic]
            if under:
                dev['glass'] = True
            if (opaque(dev) or dev['kind'] == 'word') and dev['kind'] != 'atlas':   # a map flight is a moving shot, not a card
                cards.append((b['t'] + at, dev, b))
    if total < BUDGET_FROM_S:   # a teaser or a single passage is not a film: its card is its point
        return
    used = sum(shown(d_, b_['d'])[1] for _, d_, b_ in cards)
    for _, dev, b in sorted(cards, key=lambda x: -x[0]):   # the latest cards give way first: the opening's question keeps its time
        if used <= CARD_SHARE * total:
            break
        at, hold = shown(dev, b['d'])
        if hold > WORD_HOLD:
            dev['d'] = round(WORD_HOLD + (dev.get('at', 0.0) if dev['kind'] == 'word' else 0.0), 3)
            used -= hold - WORD_HOLD


def card_share(beats: list[dict]) -> float:
    """The share of the film's running time that full-frame cards and slammed words take."""
    total = sum(b['d'] for b in beats) or 1.0
    return round(sum(shown(x, b['d'])[1] for b in beats for x in b['shots'] if opaque(x) or x['kind'] == 'word') / total, 3)


# The adapter's old one-layer tweens, as the camera moves that mean the same (a plan with no score sheet — an older
# job, a hand-made plan — is still filmed with the camera, by what each beat's type always asked for).
OLD_MOVE = {'push': 'dolly', 'pull': 'pull', 'panl': 'track', 'panr': 'track', 'slam': 'snap'}
UNDER = 0.45        # a veil this dark means a card or a board is read over the picture: it only breathes


def direct(shots: list[dict], meta: dict, cams: list[str], calm: bool = False) -> None:
    """e · the camera (studio/camera.py), in place: every full-frame still of the beat gets a named move — chosen by the
    beat's emotion on the score sheet and by what the picture shows, `breath` under a card, the turn's push for a
    chapter's last look — how far it travels (`ci`, the sheet's intensity) and which way a lateral move runs. A print on
    the desk and the tinted hero keep their own entrances. `cams` is the film's run of moves so far."""
    emo, inten = meta.get('emotion'), meta.get('intensity')
    subj = meta.get('subjects') or ()
    k = 0
    for x in shots:
        if x['kind'] != 'image' or x.get('as') == 'print' or x.get('fit') == 'contain':
            continue
        under = x.get('veil', 0.3) >= UNDER
        if calm:
            mv = 'dolly'
        elif x.get('frame') == 'turn':
            mv = 'dolly'            # the chapter's last look: the push that leaves a question (rules() sets the frame after; see there)
        elif under:
            mv = 'breath' if cams[-2:] != ['breath', 'breath'] else 'dolly'
        elif emo is None and not x.get('frame') and cams[-2:] != [OLD_MOVE.get(x.get('move', 'push'))] * 2:
            mv = OLD_MOVE.get(x.get('move', 'push'), 'dolly')
        else:
            mv = C.choose(emo, cams, subj if k == 0 else (), key=(meta.get('n') or 0) + k)
            if cams[-2:] == [mv, mv]:
                mv = next(c for c in C.MOVES[:-1] if c != mv)
        x['cam'] = mv
        if GRADE.get(emo) and float(inten or 0) >= 0.5 and not under:
            x['grade'] = GRADE[emo]
        x['ci'] = 0.0 if (calm or (under and mv == 'dolly')) else round(0.5 if inten is None else float(inten), 2)
        x['way'] = -1 if (x.get('move') == 'panl' or ((meta.get('n') or 0) + k) % 2) else 1
        cams.append(mv)
        k += 1


def pictures(b: dict) -> list[dict]:
    return [x for x in b['shots'] if x['kind'] in PICTURES]


def treatment(b: dict) -> str | None:
    """What a beat looks like when it is only a picture: 'image', 'print', 'tint' — None when a card or a graphic leads it."""
    if any(x['kind'] not in PICTURES for x in b['shots']):
        return None
    p = pictures(b)
    return (p[0].get('as') or p[0]['kind']) if p else None


def motion(x: dict) -> str:
    return x.get('cam') or x.get('frame') or x.get('move') or 'push'


def rules(beats: list[dict]) -> None:
    """d · the editor rules, applied (in place). A third plain still in a row becomes a print on the desk; a third identical
    camera move in a row takes the next move; the last look of every chapter but the last is the turn."""
    for i in range(2, len(beats)):
        if treatment(beats[i]) == treatment(beats[i - 1]) == treatment(beats[i - 2]) == 'image':
            beats[i]['shots'][0]['as'] = 'print'
    for i, b in enumerate(beats[:-1]):
        nxt = beats[i + 1]
        if (b.get('meta') or {}).get('chapter') != (nxt.get('meta') or {}).get('chapter') or (nxt.get('meta') or {}).get('type') == 'chapter':
            p = pictures(b)
            if p and p[-1]['kind'] == 'image' and not p[-1].get('tag'):
                p[-1]['frame'] = 'turn'
                p[-1].pop('focus', None)
                if p[-1].get('cam'):    # the push that leaves a question: the dolly, as far as it goes
                    p[-1].update({'cam': 'dolly', 'ci': 1.0})
    vary_moves(beats)


def vary_moves(beats: list[dict]) -> None:
    """No camera move three times running, film-wide. Run again after every pass that adds pictures (the press kit, the
    owner's reveals, LIFE): the Celtic film of 28.11.2026 failed "the same camera move (breath) three times in a row"
    twice, because the press pass came after the editor's rules."""
    seq = [x for b in beats for x in pictures(b)]
    for _ in range(3):   # a fix can make a new run with its neighbours: settle it (three passes are always enough here)
        again = False
        for i in range(2, len(seq)):
            if motion(seq[i]) == motion(seq[i - 1]) == motion(seq[i - 2]):
                x = seq[i - 1] if seq[i].get('frame') == 'turn' else seq[i]   # the chapter's turn keeps its push; its neighbour gives way
                if x.get('cam'):   # the camera's own run: the next move of the grammar that neither neighbour makes
                    near = {motion(seq[j]) for j in (i - 2, i - 1, i, min(i + 1, len(seq) - 1)) if seq[j] is not x}
                    x['cam'] = next(c for c in C.MOVES[:-1] if c not in near)
                elif x.get('frame'):
                    x['frame'] = FRAMES[(FRAMES.index(x['frame']) + 1) % 3] if x['frame'] in FRAMES else 'wide'
                else:
                    x['move'] = MOVES[(MOVES.index(motion(x)) + 1) % 4] if motion(x) in MOVES else 'push'
                again = True
        if not again:
            break


def errors(beats: list[dict]) -> list[str]:
    """What the cut still gets wrong, in plain English (empty when it holds). The producer's gate reads this."""
    errs = []
    for b in beats:
        n = (b.get('meta') or {}).get('n')
        if (b.get('meta') or {}).get('type') in ('end', 'follow'):
            continue
        for x in pictures(b):
            hold = x.get('d', b['d'] - x.get('dt', 0))
            if hold > LONG_HOLD + 0.01:
                errs.append(f'shot {n}: a still holds {hold:.1f}s (at most {LONG_HOLD:.0f}s)')
    for i in range(2, len(beats)):
        if treatment(beats[i]) is not None and treatment(beats[i]) == treatment(beats[i - 1]) == treatment(beats[i - 2]):
            errs.append(f'shot {(beats[i].get("meta") or {}).get("n")}: the same picture treatment three times in a row')
        if beats[i].get('in') == beats[i - 1].get('in') == beats[i - 2].get('in') and (beats[i].get('meta') or {}).get('type') != 'chapter':
            errs.append(f'shot {(beats[i].get("meta") or {}).get("n")}: the same transition ({beats[i].get("in")}) three times in a row')
    seq = [x for b in beats for x in pictures(b)]
    for i in range(2, len(seq)):
        if motion(seq[i]) == motion(seq[i - 1]) == motion(seq[i - 2]):
            errs.append(f'the same camera move ({motion(seq[i])}) three times in a row')
    for i, b in enumerate(beats[:-1]):
        nm = beats[i + 1].get('meta') or {}
        if nm.get('type') == 'chapter' and beats[i + 1].get('in') != 'dive':
            errs.append(f'chapter {(b.get("meta") or {}).get("chapter")}: it does not end on a turn')
    return errs


def shot_list(beats: list[dict]) -> list[dict]:
    """The cut as data (job/docu-shots.json): every beat, how it arrives, its devices and each look at its pictures — what
    the desk can show and what the experience gate measures before and after the render."""
    out = []
    for b in beats:
        m = b.get('meta') or {}
        subs = [{'kind': x['kind'], 'at': round(b['t'] + x.get('dt', 0), 2), 'd': round(x.get('d', b['d'] - x.get('dt', 0)), 2),
                 'look': x.get('as') or x.get('frame') or x.get('move') or 'push', 'src': x.get('src'), **({'camera': x['cam']} if x.get('cam') else {})}
                for x in b['shots'] if x['kind'] in (*PICTURES, 'video', 'cutout')]
        out.append({'n': m.get('n'), 'type': m.get('type'), 'chapter': m.get('chapter'), 't': round(b['t'], 2), 'd': round(b['d'], 2),
                    'in': b.get('in'), 'devices': [x['kind'] for x in b['shots']], 'pictures': subs,
                    **{k: b[k] for k in ('lang', 'language') if k in b}, **{k: m[k] for k in ('emotion', 'intensity') if m.get(k) is not None}})
    return out
