"""European Cup / Champions League, season by season: the knockout road, the final, the top scorer and the season's
biggest night, from open data — for the "Where did your club finish?" Shorts and the decade films.

Sources (facts, cross-checked): engsoccerdata `champs.csv` (J. Curley, 1955–56 → 2016–17 matches), openfootball
`champions-league` (public domain, 2011–12 → 2025–26), RSSSF finals list and Wikipedia top scorers (both kept in
`facts.json`; a value the two disagree on is marked and not printed as certain).

    python3 build_data.py <engsoccerdata champs.csv> <openfootball dir> > seasons.json
"""
import csv, json, re, sys, collections
from pathlib import Path


def label(y):
    return f'{y}/{str(y + 1)[-2:]}'


# ---------- engsoccerdata (≤ 2010) ----------
def from_eng(path):
    rows = list(csv.DictReader(open(path)))
    out = {}
    by = collections.defaultdict(list)
    for r in rows:
        by[int(r['Season'])].append(r)
    for y, rs in by.items():
        if y > 2010:
            continue
        rounds = collections.defaultdict(list)
        for r in rs:
            rounds[r['round']].append(r)
        out[y] = rounds
    return out


def ties_eng(matches):
    """Group the matches of one round into ties (a pair of clubs), with aggregate, winner and how it was decided."""
    t = collections.OrderedDict()
    for m in sorted(matches, key=lambda r: r['Date']):
        key = frozenset((m['home'], m['visitor']))
        t.setdefault(key, []).append(m)
    res = []
    for key, ms in t.items():
        last = ms[-1]
        a, b = ms[0]['home'], ms[0]['visitor']
        ga = gb = 0
        for m in ms:
            hg, vg = int(m['hgoal']), int(m['vgoal'])
            if m.get('aethgoal') not in (None, '', 'NA'):
                hg, vg = int(m['aethgoal']), int(m['aetvgoal'])
            if m['home'] == a:
                ga += hg; gb += vg
            else:
                ga += vg; gb += hg
        how = []
        if any(m.get('aet') not in (None, '', 'NA') for m in ms): how.append('aet')
        if any(m.get('pens') not in (None, '', 'NA') for m in ms): how.append('pens')
        if len(ms) > 2 or (len(ms) == 2 and ms[0]['leg'] == 'NA'): how.append('replay')
        w = last['tiewinner']
        if w not in (a, b):
            w = a if ga > gb else b
        res.append(dict(a=a, b=b, ga=ga, gb=gb, w=w, how=how, legs=len(ms),
                        matches=[dict(d=m['Date'], h=m['home'], v=m['visitor'], ft=m['FT'], aet=m.get('aet'), pens=m.get('pens')) for m in ms]))
    return res


# ---------- openfootball (2011+) ----------
LINE = re.compile(r'^\s*(?:\d{1,2}:\d{2}\s+)?(.+?)\s+v\s+(.+?)\s+(\d+)-(\d+)(.*)$')


def clean(n):
    return re.sub(r'\s*\([A-Z]{3}\)\s*$', '', n).strip()


def from_of(d):
    out = {}
    for sd in sorted(Path(d).glob('20*')):
        y = int(sd.name[:4])
        f = sd / 'cl.txt'
        if y < 2011 or not f.exists():
            continue
        rounds = collections.defaultdict(list); cur = None
        for ln in f.read_text().splitlines():
            if ln.startswith('▪') or ln.startswith('»'):
                s = ln.lower().strip()
                cur = ('R16' if 'round of 16' in s else 'QF' if 'quarter' in s else 'SF' if 'semi' in s
                       else 'final' if re.search(r'\bfinal$', s) else 'PO' if 'playoff' in s else None)
                continue
            if not cur:
                continue
            m = LINE.match(ln)
            if m:
                h, v, x1, x2, rest = clean(m.group(1)), clean(m.group(2)), int(m.group(3)), int(m.group(4)), m.group(5)
                pens = None; aet = 'a.e.t' in rest
                if rest.strip().startswith('pen'):
                    sc = re.search(r'pen\.?\s*(\d+)-(\d+)', rest)
                    pens = (x1, x2); hg, vg = (int(sc.group(1)), int(sc.group(2))) if sc else (x1, x2)
                else:
                    hg, vg = x1, x2
                rounds[cur].append(dict(h=h, v=v, hg=hg, vg=vg, aet=aet, pens=pens))
        out[y] = rounds
    return out


def ties_of(ms):
    t = collections.OrderedDict()
    for m in ms:
        t.setdefault(frozenset((m['h'], m['v'])), []).append(m)
    res = []
    for key, xs in t.items():
        a, b = xs[0]['h'], xs[0]['v']; ga = gb = 0; how = []
        for m in xs:
            if m['h'] == a: ga += m['hg']; gb += m['vg']
            else: ga += m['vg']; gb += m['hg']
            if m['aet']: how.append('aet')
            if m['pens']: how.append('pens')
        last = xs[-1]
        if last['pens']:
            ph, pv = last['pens']; w = last['h'] if ph > pv else last['v']
        elif ga != gb:
            w = a if ga > gb else b
        else:  # away goals (until 2020–21)
            aw_a = sum(m['vg'] for m in xs if m['v'] == a); aw_b = sum(m['vg'] for m in xs if m['v'] == b)
            w = a if aw_a > aw_b else b; how.append('away goals')
        res.append(dict(a=a, b=b, ga=ga, gb=gb, w=w, how=sorted(set(how)), legs=len(xs),
                        matches=[dict(h=m['h'], v=m['v'], ft=f"{m['hg']}-{m['vg']}", pens=m['pens']) for m in xs]))
    return res


def order_bracket(r16, qf, sf, fin):
    """Order the ties so the bracket reads as a tree: SF pairs feed the final, QF pairs feed each SF, R16 pairs feed each QF."""
    def winners(ts): return {t['w']: t for t in ts}
    fo = [fin[0]['a'], fin[0]['b']] if fin else []
    sfo = sorted(sf, key=lambda t: fo.index(t['w']) if t['w'] in fo else 9)
    qfo = []
    for s in sfo:
        for team in (s['a'], s['b']):
            q = next((t for t in qf if t['w'] == team), None)
            if q and q not in qfo: qfo.append(q)
    qfo += [t for t in qf if t not in qfo]
    r16o = []
    for q in qfo:
        for team in (q['a'], q['b']):
            r = next((t for t in r16 if t['w'] == team), None)
            if r and r not in r16o: r16o.append(r)
    r16o += [t for t in r16 if t not in r16o]
    return r16o, qfo, sfo


def biggest(all_matches):
    best = None
    for m in all_matches:
        hg, vg = map(int, re.findall(r'\d+', m['ft'])[:2])
        key = (abs(hg - vg), hg + vg)
        if best is None or key > best[0]:
            best = (key, m, hg, vg)
    if not best:
        return None
    _, m, hg, vg = best
    return dict(h=m['h'], v=m['v'], hg=hg, vg=vg, d=m.get('d'))


def build(eng, of):
    seasons = []
    for y in sorted(set(eng) | set(of)):
        src = 'engsoccerdata' if y in eng else 'openfootball'
        R = eng.get(y) or of.get(y)
        T = ties_eng if y in eng else ties_of
        fin = T(R.get('final', []))
        sf = T(R.get('SF', []))
        qf = T(R.get('QF', []))
        pre = None
        for k in ('R16', 'Round2', 'Round1'):
            ts = T(R.get(k, [])) if R.get(k) else []
            if len(ts) == 8 and qf and {t['w'] for t in ts} >= {x for t in qf for x in (t['a'], t['b'])}:
                pre = ts; break
        groups = sorted(k for k in R if k.lower().startswith('group'))
        fmt = 'knockout16' if pre else ('groups→qf' if qf else 'groups→final' if not sf else 'groups→sf')
        r16o, qfo, sfo = order_bracket(pre or [], qf, sf, fin)
        main = {k: ms for k, ms in R.items() if not re.match(r'(?i)(q-|prelim|po$)', k)}
        if src == 'openfootball':
            allm = [dict(h=m['h'], v=m['v'], ft=f"{m['hg']}-{m['vg']}") for k, ms in main.items() for m in ms]
        else:
            allm = [dict(h=x['home'], v=x['visitor'], ft=x['FT'], d=x['Date']) for k, ms in main.items() for x in ms]
        seasons.append(dict(year=y, season=label(y), source=src, format=fmt, r16=r16o, qf=qfo, sf=sfo, final=fin[0] if fin else None,
                            groups=groups, biggest=biggest(allm)))
    return seasons


if __name__ == '__main__':
    eng = from_eng(sys.argv[1]); of = from_of(sys.argv[2])
    json.dump(build(eng, of), sys.stdout, ensure_ascii=False, indent=1)
