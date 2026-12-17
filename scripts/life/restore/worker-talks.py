"""THE WORKER's whole conversation graph (lib/life/content DIALOGUE) → the hood's Worker talks.
Reads: work/worker-dialogue.json (DIALOGUE dump), work/worker-tags.json (module + figure eras), work/tr/en_*.json (English).
Writes: fanlife/lib/life/hood/story/drama/worker-talks.gen.ts (data, loaded lazily on THE WORKER's club only)."""
import json, re, glob, collections, hashlib
W = '/home/claude/work'
D = json.load(open(f'{W}/worker-dialogue.json'))['DIALOGUE']
T = json.load(open(f'{W}/worker-tags.json'))
EN = {}
for f in sorted(glob.glob(f'{W}/tr/en_[0-9][0-9].json')): EN.update(json.load(open(f)))
def curly(t):
    t = re.sub(r'"([^"]*)"', lambda m: '\u201c' + m.group(1) + '\u201d', t)
    return t.replace("'", '\u2019') if False else t
EN = {k: curly(v) for k, v in EN.items()}
tag = T['tag']; figs = T['figs']
fig_of = collections.defaultdict(list)
for f in figs:
    for k in ('talk', 'act'):
        if f.get(k) in D: fig_of[f[k]].append(f)
CB = dict((m.group(1), (int(m.group(2)), int(m.group(3)))) for m in re.finditer(r"\{id: '([a-z-]+)', [^\n]*?from: (\d+), to: (\d+)", open('/home/claude/fanlife/lib/life/hood/castBook.ts').read()))
CB_AT = dict(re.findall(r"\{id: '([a-z-]+)', [^\n]*?at: '([a-z]+)'", open('/home/claude/fanlife/lib/life/hood/castBook.ts').read()))
AT_PLACE = {'kitchen': 'home', 'corner': 'corner', 'kiosk': 'kiosk', 'yard': 'school', 'court': 'pitch', 'barrier': 'ground', 'cafe': 'corner', 'workshop': 'hall', 'ticket': 'ground', 'office': 'corner', 'media': 'hall', 'station': 'corner', 'business': 'corner', 'training': 'pitch', 'park': 'corner'}
STREET = {'dad', 'mate', 'kiosk', 'neighbour'}
BORN = 1978
# who a Hebrew name is in the hood
NAME = {'פוגי': 'hero', 'קובי': 'dad', 'רחל': 'rachel', 'אמא': 'rachel', 'אופיר': 'mate', 'עמית': 'amit', 'אפי': 'efi', 'קרן': 'keren', 'מתוקי': 'metuki', 'רומא': 'roma', 'יוסף': 'yosef',
        'שחור': 'shachor', 'הילד': 'child', 'ילד': 'child', 'אסף': 'asaf', 'פרדי': 'freddy', 'לינה': 'lina', 'PARTNER': 'partner', 'PARTNER_OR_KEREN': 'partner', 'שני': 'crowd-shani', 'אולי': 'uli', 'מיכל': 'michal',
        'תמר': 'tamar', 'אדם': 'adam', 'בתיה': 'neighbour', 'אילן': 'neighbour', 'אילן השכן': 'neighbour', 'דור': 'dor', 'לירון': 'liron', 'מאיה': 'crowd-maya', 'מלאני': 'melanie', 'אלכס': 'alex',
        'יבגני': 'yevgeny', 'רפי': 'kiosk', 'רפי מהקיוסק': 'kiosk', 'יונתן': 'yonatan', 'ענבל': 'crowd-inbal', 'מלמד': 'melamed', 'ניקו': 'nico', 'ירון': 'yaron', 'גור': 'gur-katamin', 'נטע': 'neta-katamin',
        'נועם': 'crowd-noam', 'סוקו': 'soko', 'שלומי': 'shlomi-tattoo', 'אזולאי': 'fan-azoulay', 'ארז': 'crowd-erez', 'בארי': 'barry', 'מישל': 'organiser', 'לימור': 'crowd-limor', 'דודו': 'crowd-dudu',
        'עומר': 'omer-hermesh', 'חרמש': 'omer-hermesh', 'המורה': 'teacher', 'סדרן': 'usher', 'הסדרן': 'usher', 'המוכר': 'vendor', 'אוהד ותיק': 'veteran', 'עליזה': 'crowd-aliza'}
# a place the talk is THERE at, for a name that is a place, a thing, a crowd or a role with no body
PLACE = {'חנות האוהדים': 'club-store', 'המוכר בחנות האוהדים': 'club-store', 'המוכר בפינה': 'corner', 'הדוכן על הדרך': 'corner', 'הדוכן': 'corner', 'הארגז עם הצעיפים': 'corner', 'מוכר': 'corner', 'מוכר הגרעינים': 'corner',
         'הילדים במגרש': 'pitch', 'הגדולים במגרש': 'pitch', 'החבר׳ה במגרש': 'pitch', 'השוער': 'pitch', 'המאמן': 'pitch', 'קו העונשין': 'pitch', 'הטופס אצל רפי': 'kiosk', 'הגדולים בסמטה': 'corner',
         'החבר׳ה בחצר': 'school', 'הפח בפינה': 'corner', 'החניה מתחת לבניין': 'corner', 'השכנה מהקומה השלישית': 'corner', 'המלצר': 'hall', 'הקיוסק של האולם': 'hall', 'הכיסאות בקצה': 'hall',
         'הפרלמנט ליד הגדר': 'ground', 'אחרי השריקה': 'ground', 'הקופאי': 'ground', 'קופאית': 'ground', 'אוהד': 'ground', 'אוהד צעיר': 'ground', 'אוהד עם רדיו': 'ground', 'ילד מהשכונה': 'corner',
         'אבא עם ילד': 'ground', 'הגבר מהשולחן': 'hall', 'הגבר': 'hall', 'הבוס': 'corner', 'המנהל המקצועי': 'pitch', 'הטלפון': 'home', 'הרציף': 'corner', 'שלמה': 'corner', 'בני': 'corner', 'אורנה': 'corner',
         'המפקד': 'corner', 'נציג הבעלים': 'hall', 'מראיינת': 'corner', 'קול מהרדיו': 'home', 'שחור': 'hall', 'עומר': 'hall', 'חרמש': 'hall'}
MODULE_PLACE = {'chapter2011family': 'home', 'chapter2024home': 'home', 'chapter2021promises': 'home', 'chapter2026finale': 'ground', 'chapter1996army': 'ground', 'chapter1998laces': 'ground', 'chapter1999cup': 'ground', 'chapter1999basket': 'hall', 'chapter1997basket': 'hall', 'chapter2000double': 'ground', 'chapter2007founding': 'hall', 'chapter2012growth': 'hall', 'chapter2015newhall': 'hall', 'chapter1993cup': 'hall', 'chapter2006home': 'hall', 'routes': 'corner', 'dialoguePanoramas': 'ground', 'rooms2000Looks': 'home', 'dialogueBloomfield': 'ground', 'dialogueUssishkin': 'hall', 'dialogueAllenby': 'corner', 'dialogueMatch': 'ground'}
ROLE_EN = {'המוכר': 'The vendor', 'סדרן': 'The steward', 'הסדרן': 'The steward', 'אוהד': 'A fan', 'הקופאי': 'The cashier', 'קופאית': 'The cashier', 'אוהד צעיר': 'A young fan', 'המנהל המקצועי': 'The sporting director',
           'אוהד עם רדיו': 'A fan with a radio', 'מוכר': 'A seller', 'מוכר הגרעינים': 'The seed seller', 'מראיינת': 'The interviewer', 'אוהד ותיק': 'An old fan', 'ילד מהשכונה': 'A kid from the street', 'אבא עם ילד': 'A father with his kid',
           'הגבר': 'The man', 'המפקד': 'The commander', 'נציג הבעלים': 'The owners’ man', 'קול מהרדיו': 'The radio', 'הבוס': 'The boss', 'ילד': 'A kid', 'הילד': 'Your kid', 'שחור': 'Shachor', 'עומר': 'Omer Hermesh', 'חרמש': 'Omer Hermesh'}
ERA_YEAR = {'a2-alley': 1984, 'a3-hall': 1984, 'a4-shirt': 1985, 'a5-first': 1985, 'a6-radio': 1986, 'a7-week': 1986, '1986': 1986, '1980s': 1986, '1990': 1990, '1991': 1991, '1990s': 1993,
            '1993-cup': 1993, '1993-galil': 1993, '1995-sinai': 1995, '1996-army': 1996, '1997-basket': 1997, '1998-laces': 1998, '1999-basket': 1999, '1999-cup': 1999, '2000-double': 2000, '2000-title': 2000,
            '2001-terrace': 2001, '2002-europe': 2002, '2006-home': 2006, '2010-teddy': 2010, '2010-friends': 2010, '2010-anthem': 2010, '2012-terrace': 2012, '2012-five': 2012, '2019-armchair': 2019,
            '2021-suitcase': 2021, '2025-owner': 2025, '2026-plan': 2026}
MOD_RANGE = {'chapterStageA': (1984, 1986), 'dialogue': (1984, 1987), 'routes': (1986, 1990), 'dialogue1990': (1990, 1990), 'dialogue1991': (1991, 1991), 'dialogueActivities': (1984, 1991), 'dialogueMissions': (1986, 1991),
             'dialoguePanoramas': (1986, 1991), 'dialogueMatch': (1986, 1991), 'dialogueUssishkin': (1991, 1993), 'dialogueAllenby': (1990, 1991), 'dialogueBloomfield': (1986, 1990), 'rooms2000Looks': (2000, 2004),
             'chapterCareer': (2001, 2025), 'chapterFriends': (2000, 2025), 'chapterAbroad': (2008, 2025), 'chapterOwner': (2025, 2025), 'chapterTeam': (2000, 2020), 'chapterWindows': (2000, 2024), 'chapterCombos': (2005, 2025),
             'chapter2011family': (2011, 2024), 'chapter2021promises': (2021, 2023), 'batya': (2000, 2024), 'threads': (2000, 2024)}
ACT = [('banner', 'banner-crew'), ('chairs', 'crate-shift'), ('crates', 'crate-shift'), ('move-', 'crate-shift'), ('sofa', 'crate-shift'), ('boxes', 'crate-shift'), ('errands', 'four-journeys'), ('shopping', 'four-journeys'),
       ('seeds', 'coin-count'), ('sell-', 'coin-count'), ('bottles', 'coin-count'), ('count', 'coin-count'), ('drinks', 'cup-table'), ('plates', 'cup-table'), ('kitchen', 'cuff-roll'), ('fold', 'cuff-roll'), ('wash', 'shirt-rescue'),
       ('board-class', 'chalk-goal'), ('board:court', 'chalk-goal'), ('homework', 'chalk-goal'), ('sweep', 'late-shift'), ('labels', 'late-shift'), ('orders', 'late-shift'), ('returns', 'late-shift'), ('shift', 'late-shift'),
       ('balls', 'penalty-wall'), ('qualify', 'penalty-wall'), ('football', 'first-touch'), ('onetwo', 'combo-two'), ('ride', 'platform-run'), ('platform', 'platform-run'), ('queue', 'concourse-walk'), ('papers', 'programme-hunt'),
       ('archive', 'programme-hunt'), ('heads', 'who-was-there'), ('list', 'who-was-there'), ('notebook', 'ticket-desk'), ('lists', 'ticket-desk'), ('kit', 'kit-detective'), ('shelf', 'keepsake-give'), ('scarf', 'lost-scarf'),
       ('grip', 'drawer-pull'), ('radio', 'radio-dial'), ('uss', 'concourse-walk')]
def act_of(mid):
    for k, a in ACT:
        if k in mid: return a
    return 'kit-detective'
def coins(ag): c = round(ag / 1500); return c if c else (1 if ag > 0 else -1)
def year_of(cid):
    eras = [ERA_YEAR[e] for f in fig_of.get(cid, []) for e in (f.get('era') if isinstance(f.get('era'), list) else [f.get('era')]) if isinstance(e, str) and e in ERA_YEAR]
    mod = tag.get(cid, 'dialogue')
    if eras: return min(eras), max(eras) + 1
    m = re.match(r'chapter(\d{4})', mod)
    if m: y = int(m.group(1)); return y, y + 1
    return MOD_RANGE.get(mod, (1986, 1991))
TARGETS = set()
for _c in D.values():
    for _b in _c.get('branches', []):
        for _e in (_b.get('then') or []): 
            if _e.get('e') == 'goto': TARGETS.add(_e.get('node'))
        for _ch in _b.get('choices') or []:
            for _e in (_ch.get('then') or []):
                if _e.get('e') == 'goto': TARGETS.add(_e.get('node'))
def giver_of(cid, c, lo, hi):
    n = c.get('nameHe'); mod = tag.get(cid, 'dialogue')
    # a scene another conversation leads into is played only from there
    if n is None and cid in TARGETS: return 'chain', lo, hi
    if n is None:
        for b in c.get('branches', []):
            for l in b.get('lines', []):
                v = NAME.get(l.get('who') or '')
                if v and v != 'hero' and (v in STREET or (v in CB and CB[v][0] <= hi and CB[v][1] >= lo)): n = l.get('who'); break
            if n: break
    who = NAME.get(n) if n else None
    if who and who in STREET: return who, lo, hi
    if who and who in CB:
        f, t = CB[who]; a, b = max(lo, f), min(hi, t)
        if a <= b: return who, a, b
        return 'at:' + AT_PLACE.get(CB_AT.get(who, 'corner'), 'corner'), lo, hi
    if n in PLACE: return 'at:' + PLACE[n], lo, hi
    if who in ('child', 'partner'): return 'at:home', lo, hi
    if n is None: return 'at:' + MODULE_PLACE.get(mod, 'home' if mod in ('dialogue', 'chapterStageA') else 'corner'), lo, hi
    return 'at:corner', lo, hi
def spk(w):
    if w is None: return 'n'
    v = NAME.get(w)
    if v: return v
    return 'r:' + w
ROLE_WORDS = {}
def role_key(w):
    k = 'wr' + hashlib.md5(w.encode()).hexdigest()[:8]
    ROLE_WORDS[f'dr.who.{k}'] = ROLE_EN.get(w) or 'Someone'
    return k
def cond(c):
    """the Worker condition, kept as data the hood reads (worker.ts → wkHolds)"""
    return c
def effects(then, cid, key_prefix):
    fx = []; toasts = []; nxt = None; act = None; pres = None
    for i, e in enumerate(then or []):
        k = e.get('e')
        if k == 'flag': fx.append({'flag': 'wk:' + e['flag'], 'v': True})
        elif k == 'flagValue': fx.append({'flag': 'wk:' + e['flag'], 'v': e.get('value') if isinstance(e.get('value'), (str, int, bool)) else str(e.get('value'))})
        elif k in ('rel', 'bond'):
            who = NAME.get(e.get('who')) or {'kobi': 'dad', 'ofir': 'mate', 'rachel': 'rachel', 'rafi': 'kiosk', 'shopkeeper': 'kiosk', 'batya': 'neighbour', 'neighbour': 'neighbour', 'michel': 'organiser', 'omer-hermesh': 'omer-hermesh'}.get(e.get('who'), e.get('who'))
            d = e.get('delta', 0)
            if not d: continue
            ax = e.get('axis', 'bond')
            fx.append({'rel': who, 'axis': 'trust' if ax == 'trust' else ('cool' if ax == 'distance' else 'aff'), 'n': 1 if d > 0 else -1})
        elif k == 'money': fx.append({'money': coins(e.get('agorot', 0))})
        elif k == 'debt': fx.append({'flag': 'wk:debt:' + cid, 'v': coins(e.get('agorot', 0))})
        elif k == 'remember': fx.append({'flag': f"mem:{NAME.get(e.get('who'), e.get('who'))}:{e.get('eventId')}", 'v': True})
        elif k == 'keep': fx.append({'keep': 'w-' + re.sub(r'[^a-z0-9]+', '-', str(e.get('item', e.get('id', 'thing'))).lower()).strip('-')})
        elif k == 'presence': pres = e.get('mode')
        elif k == 'attend': fx.append({'flag': 'wk:attend:' + cid, 'v': str(e.get('mode', True))})
        elif k == 'proof': fx.append({'flag': 'proof:' + str(e.get('kind', 'done')), 'v': True})
        elif k == 'ending': fx.append({'flag': 'wk:ending:' + cid, 'v': str(e.get('id'))})
        elif k == 'redheart': fx.append({'rep': 1}) if e.get('delta', 0) >= 4 else None
        elif k == 'repLoss': fx.append({'rep': -1})
        elif k == 'goto': nxt = e.get('node')
        elif k == 'minigame': act = act_of(str(e.get('id', '')))
        elif k == 'toast' and f'{key_prefix}|e{i}.text' in EN: toasts.append(f'{key_prefix}|e{i}.text')
    return fx, toasts, nxt, act, pres
PRES = {'inside': 'inside', 'late': 'late', 'radio': 'radio', 'tv': 'home', 'home': 'home', 'outside': 'outside'}
out = {}; words = {}; missing = 0; tmpl = {}
# ── every club: THE WORKER's conversation, with the club's own people and places, when nothing in it is Hapoel's alone ──
HTA_ONLY = re.compile(r"Hapoel|HAPOEL|MACCABI|Maccabi|Ussishkin|Bloomfield|Gate ?[0-9]|Jaffa|Allenby|Tel Aviv|Israel|Teddy|Kiryat|Eliezer|Galil|Sinai|Gershon|Elimelech|Haifa|Beitar|Jerusalem|Petah|Tikva|Nicosia|Chelsea|Milan|Lisbon|Lyon|Gelsenkirchen|Schalke|Salzburg|Botevgrad|Feyenoord|Toto|Supergol|Shachor|Michel|Hermesh|Omer|Tabib|Yannay|Eisenberg|Shavit|Dudu|Yevgeny|Melamed|Asaf|Freddy|Yosef|Metuki|Roma|Lina|Nico|Shani|Inbal|Erez|Uli|Yaron|Liron|Limor|Aliza|Soko|Barry|Abutbul|Passover|Shabbat|kibbutz|Kibbutz|army|soldier|commander|base\b|IDF|Rosh|Hanukkah|Purim|Yom|Bnei|Sakhnin|Ashdod|Netanya|Rishon|Holon|Ramat|Herzliya|Hatikva|Menora|Arena|Stars|Tamar|Michal|Adam|Alex|Melanie|Dor|Yonatan|Neta|Gur|Noam|Maya|[0-9]{4}|[’']9[0-9]|[’']8[0-9]|[’']0[0-9]|[’']1[0-9]|[’']2[0-9]|Euro|Champions League|UEFA|basket|hall|court|parquet")
SUB = [(r"\bPogi\b", '{hero}'), (r"\bKobi\b", '{dad}'), (r"\bRachel\b", '{mum}'), (r"\bOfir\b", '{mate}'), (r"\bRafi\b", '{kiosk}'), (r"\bBatya\b", '{neighbour}'), (r"\bIlan\b", '{neighbour}'),
       (r"\bAmit\b", '{amit}'), (r"\bEfi\b", '{efi}'), (r"\bKeren\b", '{keren}'), (r"(\d+) shekels?", lambda m: (lambda n: f"{n} coin" + ('' if n == 1 else 's'))(max(1, round(int(m.group(1)) * 100 / 1500)))), (r"\bshekels?\b", 'coins')]
def port(t):
    for a, b in SUB: t = re.sub(a, b, t)
    return t
def W_(k):
    global missing
    if k not in EN: missing += 1; return None
    wk = 'wk.' + k
    words[wk] = re.sub(r'\b[Rr]ed box\b', 'Box', EN[k]); return wk
for cid, c in D.items():
    y0, y1 = year_of(cid)
    lo, hi = max(6, y0 - BORN), min(48, y1 - BORN)
    if lo > hi: hi = lo
    giver, lo, hi = giver_of(cid, c, lo, hi)
    br = []
    for bi, b in enumerate(c.get('branches', [])):
        ls = []
        for li, l in enumerate(b.get('lines', [])):
            k = W_(f'{cid}|b{bi}|l{li}')
            if not k: continue
            s = spk(l.get('who'))
            if s.startswith('r:'): s = role_key(s[2:])
            ls.append([s, k])
        bfx, btoasts, bnext, bact, bpres = effects(b.get('then'), cid, f'{cid}|b{bi}')
        chs = []
        for ch in b.get('choices') or []:
            if ch.get('hidden'): continue
            p = f"{cid}|b{bi}|c:{ch.get('id')}"
            lab = W_(p)
            if not lab: continue
            fx, toasts, nxt, act, pres = effects(ch.get('then'), cid, p)
            note = W_(p + '|note') if f'{p}|note' in EN else None
            chs.append({k: v for k, v in {'id': str(ch.get('id')), 'key': lab, 'when': ch.get('when'), 'note': note, 'fx': fx, 'toasts': [W_(t) for t in toasts], 'next': nxt if nxt in D else None, 'act': act, 'pres': PRES.get(pres) if pres else None}.items() if v not in (None, [], {})})
        if not ls and not chs: continue
        br.append({k: v for k, v in {'when': b.get('when'), 'lines': ls, 'fx': bfx, 'toasts': [W_(t) for t in btoasts], 'next': bnext if bnext in D else None, 'act': bact, 'pres': PRES.get(bpres) if bpres else None, 'choices': chs}.items() if v not in (None, [], {})})
    if not br: continue
    name = EN.get(f'{cid}|name')
    keys = [k for b in br for k in [x[1] for x in b.get('lines', [])] + b.get('toasts', []) + [c['key'] for c in b.get('choices', [])] + [t for c in b.get('choices', []) for t in c.get('toasts', [])]]
    if name: keys.append(f'wk.{cid}|name')
    texts = {k: words[k] if k in words else name for k in keys}
    portable = giver not in ('shachor', 'omer-hermesh', 'organiser', 'barry', 'soko', 'liron', 'crowd-limor', 'crowd-aliza', 'melamed', 'crowd-dudu', 'asaf', 'yevgeny') and all(v and not HTA_ONLY.search(v) for v in texts.values())
    out[cid] = {'giver': giver, 'from': lo, 'to': hi, 'src': tag.get(cid, 'dialogue'), 'b': br, **({'port': True} if portable else {})}
    if portable:
        for k, v in texts.items():
            pv = port(v)
            if pv != v: tmpl[k] = pv
    if name: words[f'wk.{cid}|name'] = name
words.update(ROLE_WORDS)
ts = ['/**', ' * LIFE · the hood — THE WORKER’s whole conversation graph (lib/life/content DIALOGUE: 1983–2026), in English, as the hood reads it.',
      ' * GENERATED by the restoration tool from THE WORKER at edeab59 and its English adaptation; do not edit by hand. THE WORKER’s own canon:',
      ' * loaded on THE WORKER’s club only, lazily (story/drama/worker.ts), so no other club downloads a line of it.', ' */',
      "import type {WorkerData} from './worker'", '',
      'export const DATA: WorkerData = ' + json.dumps({'talks': out, 'words': words, 'ported': tmpl}, ensure_ascii=False, separators=(',', ':')), '']
open('/home/claude/fanlife/lib/life/hood/story/drama/worker-talks.gen.ts', 'w').write('\n'.join(ts))
print('portable', sum(1 for v in out.values() if v.get('port')), 'templated words', len(tmpl)); print('talks', len(out), 'words', len(words), 'missing', missing, 'givers', collections.Counter(v['giver'] for v in out.values()).most_common(40))
