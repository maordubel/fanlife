"""DERBY means one city (owner, 6.12.2026: "the system must stop calling a big rivalry a 'derby' when the rivals are not
from the same city — I can't upload a film whose talk doesn't match how football is really spoken").

A derby is two clubs of the same city (its metropolitan area: Piraeus and Nea Filadelfeia are Athens, Kadıköy and
Galata are Istanbul). Two clubs from different cities are a RIVALRY — "the rivalry", "the big one", "the clash" —
however fierce: PAOK–Olympiacos, Atalanta–Brescia, Celtic–Aberdeen are not derbies; Olympiacos–Panathinaikos,
Celtic–Rangers, Partizan–Red Star, Hapoel–Maccabi Tel Aviv are.

`same_city(a, b)` decides it from METRO (the city of every club this studio films and of their rivals). When a club is
not in the table the studio does NOT call the match a derby: the safe word is "rivalry". `clean()` rewrites every
printed or spoken line of a film (narration, cards, thumbnails, titles) so the word only survives where it is true.
"""
from __future__ import annotations

import re
import unicodedata

# city (metro area) -> the clubs of that city, in folded spellings (no accents, lower case, generic words dropped)
METRO: dict[str, list[str]] = {
    'athens': ['panathinaikos', 'olympiacos', 'olympiakos', 'aek', 'aek athens', 'panionios', 'atromitos', 'apollon smyrnis',
               'ethnikos piraeus', 'proodeftiki', 'egaleo', 'kallithea', 'ionikos', 'akratitos', 'thrasyvoulos', 'chalkidona'],
    'thessaloniki': ['paok', 'aris', 'aris thessaloniki', 'iraklis', 'apollon kalamarias', 'makedonikos'],
    'tel aviv': ['hapoel tel aviv', 'maccabi tel aviv', 'bnei yehuda', 'hapoel jaffa', 'maccabi jaffa', 'shimshon tel aviv',
                 'beitar tel aviv', 'maccabi yafo'],
    'petah tikva': ['hapoel petah tikva', 'maccabi petah tikva'],
    'haifa': ['maccabi haifa', 'hapoel haifa'],
    'jerusalem': ['beitar jerusalem', 'hapoel jerusalem', 'hapoel katamon'],
    'beersheba': ['hapoel beer sheva', 'hapoel be er sheva'],
    'belgrade': ['partizan', 'partizan belgrade', 'red star', 'red star belgrade', 'crvena zvezda', 'ofk beograd', 'rad', 'cukaricki',
                 'vozdovac'],
    'zagreb': ['dinamo zagreb', 'lokomotiva zagreb', 'nk zagreb'],
    'split': ['hajduk', 'hajduk split', 'rnk split'],
    'mostar': ['zrinjski', 'zrinjski mostar', 'velez', 'velez mostar'],
    'sarajevo': ['fk sarajevo', 'sarajevo', 'zeljeznicar', 'zeljeznicar sarajevo'],
    'glasgow': ['celtic', 'rangers', 'partick thistle', 'queens park', 'clyde'],
    'edinburgh': ['hearts', 'heart of midlothian', 'hibernian', 'hibs'],
    'hamburg': ['st pauli', 'hamburger sv', 'hamburg', 'hsv'],
    'istanbul': ['fenerbahce', 'galatasaray', 'besiktas', 'istanbul basaksehir', 'kasimpasa'],
    'casablanca': ['raja', 'raja casablanca', 'wydad', 'wydad casablanca', 'wydad ac'],
    'cairo': ['al ahly', 'ahly', 'zamalek'],
    'milan': ['ac milan', 'milan', 'inter', 'internazionale', 'inter milan'],
    'rome': ['roma', 'as roma', 'lazio', 'ss lazio'],
    'turin': ['juventus', 'torino'],
    'genoa': ['genoa', 'sampdoria'],
    'bergamo': ['atalanta'],
    'brescia': ['brescia', 'brescia calcio'],
    'madrid': ['real madrid', 'atletico madrid', 'atletico', 'rayo vallecano', 'getafe'],
    'barcelona': ['barcelona', 'espanyol'],
    'seville': ['sevilla', 'real betis', 'betis'],
    'manchester': ['manchester united', 'manchester city'],
    'liverpool': ['liverpool', 'everton'],
    'london': ['arsenal', 'tottenham', 'tottenham hotspur', 'chelsea', 'west ham', 'west ham united', 'fulham', 'crystal palace',
               'millwall', 'qpr', 'queens park rangers', 'brentford', 'charlton'],
    'lisbon': ['benfica', 'sporting', 'sporting cp', 'belenenses'],
    'porto': ['porto', 'fc porto', 'boavista'],
    'buenos aires': ['boca juniors', 'river plate', 'independiente', 'racing club', 'san lorenzo', 'huracan'],
    'vienna': ['rapid wien', 'rapid vienna', 'austria wien', 'austria vienna'],
    'sofia': ['cska sofia', 'levski sofia'],
    'bucharest': ['steaua', 'fcsb', 'dinamo bucuresti', 'rapid bucuresti'],
    'moscow': ['spartak moscow', 'cska moscow', 'dynamo moscow', 'lokomotiv moscow', 'torpedo moscow'],
    'nicosia': ['apoel', 'omonia', 'olympiakos nicosia'],
    'volos': ['olympiacos volou', 'olympiakos volou', 'volos'],
    'larnaca': ['aek larnaca', 'anorthosis'],
}

GENERIC = {'fc', 'f c', 'cf', 'afc', 'sc', 'ac', 'fk', 'nk', 'hnk', 'sk', 'cfp', 'pae', 'bc', 'calcio', 'club', 'the', 'football',
           'sportclub', 'sv', 'kv', 'sfp', '1926', '1924', '1908', '1925', 'f.c.', 'a.c.'}


def fold(s: str | None) -> str:
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r"[^a-z0-9 ]+", ' ', s)
    return ' '.join(t for t in s.split() if t not in GENERIC)


_INDEX = {fold(n): city for city, names in METRO.items() for n in names}


def city_of(club: str | None) -> str | None:
    """The metro city of a club, or None when this studio does not know it (then it is never called a derby)."""
    f = fold(club)
    if not f:
        return None
    if f in _INDEX:
        return _INDEX[f]
    # "Olympiacos CFP Piraeus" -> the longest known spelling the name starts with; never a longer name inside a shorter one
    best = None
    for name, city in _INDEX.items():
        if (f == name or f.startswith(name + ' ')) and (best is None or len(name) > len(best[0])):
            best = (name, city)
    return best[1] if best else None


def same_city(a: str | None, b: str | None) -> bool:
    ca, cb = city_of(a), city_of(b)
    return bool(ca and cb and ca == cb)


def word(club: str | None, opponent: str | None, form: str = 'the') -> str:
    """The right word for the match: 'the derby' / 'the rivalry' (form 'the'), 'DERBY' / 'RIVALRY' (form 'stamp')."""
    d = same_city(club, opponent)
    if form == 'stamp':
        return 'DERBY' if d else 'RIVALRY'
    if form == 'a':
        return 'a derby' if d else 'a big rivalry game'
    return 'the derby' if d else 'the rivalry'


# whole template lines written by the house writers for a derby, and their rivalry version
PHRASES = {
    'It was the derby, the match nobody in this city forgets.': 'It was the big one, the match nobody on either side forgets.',
    'By the end of that road there was a derby, the match nobody in the city forgets.':
        'By the end of that road there was the big one, the match nobody on either side forgets.',
    'One city.': 'Two clubs.',
    'DERBY DAY': 'BIG-MATCH DAY', 'DERBY HEARTBREAK': 'RIVALRY HEARTBREAK', 'THE DERBY': 'THE BIG ONE',
    'WHO WON THE DERBY?': 'WHO WON THE BIG ONE?', 'Who Really Owns This Derby?': 'Who Really Owns This Rivalry?',
    'The Derby History': 'The Rivalry History',
}

_WORDS = [
    (re.compile(r"\bderby day\b", re.I), 'big-match day'),
    (re.compile(r"\bderby week\b", re.I), 'rivalry week'),
    (re.compile(r"\bderby night\b", re.I), 'big-match night'),
    (re.compile(r"\b(an?) derby\b", re.I), r'\1 big rivalry game'),
    (re.compile(r"\bderbies\b", re.I), 'rivalry games'),
    (re.compile(r"\bderby\b", re.I), 'rivalry'),
    (re.compile(r"\bντέρμπι\b", re.I), 'μεγάλη αναμέτρηση'),
]


def _fix_case(new: str, old: str) -> str:
    if old.isupper():
        return new.upper()
    if old[:1].isupper():
        return new[:1].upper() + new[1:]
    return new


def rewrite(text: str) -> str:
    """The text with every derby word turned into the rivalry wording (case kept; 'a derby' -> 'a big rivalry game')."""
    if not text or not re.search(r'derb|ντέρμπι', text, re.I):
        return text
    out = text
    for a, b in PHRASES.items():
        out = out.replace(a, b)
    for rx, rep in _WORDS:
        out = rx.sub(lambda m: _fix_case(m.expand(rep), m.group(0)), out)
    return out


def allowed(text: str, club: str | None, opponents: list[str]) -> bool:
    """May this text say 'derby'? Only when every opponent it is about is from the club's city. A line that names a club
    from another city never may; a line that names nobody follows the film's opponents; no known opponent -> no."""
    named = [o for o in opponents if o and fold(o) and fold(o) in fold(text)]
    pool = named or [o for o in opponents if o]
    return bool(pool) and all(same_city(club, o) for o in pool)


def clean(text: str, club: str | None, opponents: list[str]) -> str:
    if not text or not re.search(r'derb|ντέρμπι', text, re.I):
        return text
    return text if allowed(text, club, opponents) else rewrite(text)


def clean_script(s: dict, ledger: dict, log=print) -> int:
    """Rewrite every narrated and printed line of a script whose 'derby' is not a same-city match. Returns the count."""
    club = ledger.get('club_name') or ledger.get('club') or ''
    claims = {c.get('id'): (c.get('fact') or {}) for c in ledger.get('claims') or []}
    film_opps = [ledger.get('opponent')] if ledger.get('opponent') else []
    film_opps += sorted({f.get('opponent') for f in claims.values() if f.get('kind') == 'match' and f.get('opponent')})
    n = 0

    def fix(text, opps):
        nonlocal n
        new = clean(text, club, opps)
        if new != text:
            n += 1
        return new

    for k in ('title', 'motif', 'hook'):
        if isinstance(s.get(k), str):
            s[k] = fix(s[k], film_opps)
    for ch in s.get('chapters') or []:
        if isinstance(ch.get('title'), str):
            ch['title'] = fix(ch['title'], film_opps)
        for b in ch.get('beats') or []:
            v = b.get('visual') or {}
            ids = list(b.get('claim_ids') or []) + ([v['claim']] if isinstance(v.get('claim'), str) else []) + list(v.get('claims') or [])
            opps = [claims[i].get('opponent') for i in ids if i in claims and claims[i].get('opponent')] or film_opps
            if isinstance(b.get('narration'), str):
                b['narration'] = fix(b['narration'], opps)
            for key, val in list(v.items()):
                if isinstance(val, str) and key not in ('type', 'claim', 'asset', 'kind', 'look', 'id'):
                    v[key] = fix(val, opps)
            if isinstance(v.get('lines'), list):
                v['lines'] = [fix(x, opps) if isinstance(x, str) else x for x in v['lines']]
    for t in s.get('title_candidates') or []:
        if isinstance(t, dict) and isinstance(t.get('title'), str):
            t['title'] = fix(t['title'], film_opps)
    if n:
        log(f'Derby check: {n} line(s) said "derby" about clubs from different cities — rewritten as a rivalry')
    return n
