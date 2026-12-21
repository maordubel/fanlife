"""THE WALLCHART — a European Cup season told as a FAN LIFE magazine pull-out: every club stuck on as a sticker, a
felt-tip line for how far it went, a stamp for the score that ended it. One vertical Short per season; one landscape
film per decade that runs every season of it and closes on the decade's own table.

    python3 gen.py short 1955 <out dir>
    python3 gen.py film 1950 <out dir>

Writes a HyperFrames project (index.html + assets) and `cues.json` (the sound events for mix.py).
Reads seasons.json (build_data.py), facts.py, clubs.py; crests from public/universe-crests.
"""
import json, os, shutil, sys
from pathlib import Path

HERE = Path(os.path.realpath(__file__)).parent
sys.path.insert(0, str(HERE))
from clubs import club, initials  # noqa: E402
from facts import SEASONS, DECADES  # noqa: E402

REPO = HERE.parents[2]
CRESTS = REPO / 'public/universe-crests'
FONTS = REPO / 'public/fonts'
LOGO = REPO / 'public/brand/fanlife/logo-192.png'
GSAP = Path(os.environ.get('GSAP_JS', '/home/claude/bi/hf/assets/gsap.min.js'))
MONO_FONT = Path(os.environ.get('MONO_FONT', '/home/claude/bi/hf/assets/fonts/courier-prime-latin-700-normal.woff2'))
ARCH_FONTS = [Path(os.environ.get('ARCH_FONT_DIR', '/home/claude/bi/hf/assets/fonts')) / n
              for n in ('archivo-latin-800-normal.woff2', 'archivo-latin-ext-800-normal.woff2')]
DATA = Path(os.environ.get('SEASONS_JSON', str(Path(os.path.realpath(__file__)).parent / 'seasons.json')))

INK, PAPER, CARD, VER, NAVY, GREEN, SALMON, SKY = '#15130f', '#f4ecd8', '#fffbf2', '#d71920', '#233c8f', '#1f8a4c', '#f39a83', '#1b9ad6'
ACCENTS = [VER, NAVY, GREEN, SKY]   # magazine tokens; no yellow, gold or orange (design system)
COLS = ['LAST 16', 'QUARTERS', 'SEMIS', 'FINAL', 'CUP']
COLS8 = ['QUARTERS', 'SEMIS', 'FINAL', 'CUP']
X0, STEP = 360, 100            # chart box: bars start at X0, one column per STEP
ROW, GAP, TOP = 58, 10, 56

CSS = """
@font-face{font-family:Bowlby;src:url(assets/fonts/bowlby-one-latin-400-normal.woff2)}
@font-face{font-family:Kar;src:url(assets/fonts/karantina-latin-700-normal.woff2);unicode-range:U+0000-00FF,U+2000-206F}
@font-face{font-family:Kar;src:url(assets/fonts/karantina-latin-ext-700-normal.woff2);unicode-range:U+0100-024F}
@font-face{font-family:Arch;src:url(assets/fonts/archivo-latin-800-normal.woff2);unicode-range:U+0000-00FF,U+2000-206F}
@font-face{font-family:Arch;src:url(assets/fonts/archivo-latin-ext-800-normal.woff2);unicode-range:U+0100-024F}
@font-face{font-family:Mono;src:url(assets/fonts/courier-prime-latin-700-normal.woff2)}
*{box-sizing:border-box;margin:0;padding:0}
#root{position:relative;overflow:hidden;background:%(paper)s;color:%(ink)s;font-family:Arch,sans-serif}
.paperbg{position:absolute;inset:0;background:radial-gradient(circle at 1px 1px,rgba(21,19,15,.07) 1.2px,transparent 1.6px) 0 0/9px 9px,%(paper)s}
.grain{position:absolute;inset:0;background:url(assets/grain.png) 0 0/540px 540px;opacity:.22;mix-blend-mode:multiply;pointer-events:none;z-index:95}
.mast{position:absolute;left:0;right:0;background:%(ink)s;color:%(paper)s;display:flex;align-items:center;gap:18px;padding:0 44px;z-index:40}
.mast img{width:84px;height:84px}
.mast .fl{font-family:Bowlby;font-size:44px;letter-spacing:1px}
.mast .wc{margin-inline-start:auto;font-family:Mono;font-size:24px;letter-spacing:3px;text-align:end;line-height:1.25}
.strip{position:absolute;left:0;right:0;color:%(card)s;font-family:Mono;font-size:24px;letter-spacing:4px;display:flex;align-items:center;padding:0 44px;z-index:40;white-space:nowrap;overflow:hidden}
.season{position:absolute;font-family:Bowlby;line-height:.9;letter-spacing:-2px}
.season small{display:block;font-family:Mono;font-size:26px;letter-spacing:5px;margin-bottom:12px}
.counter{position:absolute;border-radius:50%%;border:7px solid %(ink)s;background:%(card)s;box-shadow:6px 8px 0 rgba(21,19,15,.85);display:flex;flex-direction:column;align-items:center;justify-content:center}
.counter .n{position:absolute;font-family:Bowlby;line-height:1;opacity:0}
.counter .l{position:absolute;font-family:Mono;letter-spacing:4px}
.chart{position:absolute;transform-origin:0 0}
.colh{position:absolute;top:0;font-family:Mono;font-size:19px;letter-spacing:2px;text-align:center;width:%(step)spx;opacity:.75}
.colrule{position:absolute;top:30px;width:0;border-inline-start:2px dashed rgba(21,19,15,.22)}
.row{position:absolute;left:0;height:52px;width:%(rowW)spx}
.stk{position:absolute;left:0;top:1px;width:50px;height:50px;border-radius:50%%;background:#fff;box-shadow:2px 3px 0 rgba(21,19,15,.55);display:flex;align-items:center;justify-content:center;overflow:hidden}
.stk img{max-width:38px;max-height:40px}
.tok{width:42px;height:42px;border-radius:50%%;display:flex;align-items:center;justify-content:center;font-family:Bowlby;font-size:15px;letter-spacing:-.5px}
.nm{position:absolute;left:62px;top:2px;width:%(nmW)spx;font-family:Kar;font-size:44px;line-height:48px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nm i{font-style:normal;font-family:Mono;font-size:16px;letter-spacing:2px;opacity:.55;margin-inline-start:8px;vertical-align:6px}
.strike{position:absolute;left:58px;top:26px;height:4px;background:%(ink)s;transform-origin:0 50%%}
.bar{position:absolute;left:%(x0)spx;top:11px;height:30px;border-radius:15px 6px 6px 15px;transform-origin:0 50%%}
.sc{position:absolute;top:11px;height:30px;width:92px;font-family:Mono;font-size:21px;line-height:30px;text-align:end;padding-inline-end:10px;color:#fff;opacity:0}
.cup{position:absolute}
.card{position:absolute;background:%(card)s;border:6px solid %(ink)s;box-shadow:12px 14px 0 %(ink)s;padding:46px 48px;opacity:0;z-index:60}
.kick{display:inline-block;font-family:Mono;font-size:28px;letter-spacing:5px;color:%(card)s;padding:8px 16px;margin-bottom:26px}
.big{font-family:Bowlby;line-height:.95}
.line{font-family:Arch;line-height:1.2}
.meta{font-family:Mono;letter-spacing:3px;opacity:.8}
.hook{position:absolute;background:%(ink)s;color:%(paper)s;padding:56px 56px 60px;z-index:70}
.dim{position:absolute;inset:0;background:%(paper)s;z-index:50}
.stamp{position:absolute;font-family:Mono;letter-spacing:3px;border:4px solid;padding:8px 14px;opacity:.75}
.end{position:absolute;inset:0;background:%(ink)s;color:%(paper)s;z-index:80;opacity:0}
.pill{display:inline-block;font-family:Mono;letter-spacing:3px;color:%(card)s;padding:12px 22px}
"""


def esc(s):
    return str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def dash(s):
    return s.replace('-', '–')


class Page:
    def __init__(self, W, H):
        self.W, self.H = W, H
        self.html, self.js, self.cues = [], [], []
        self.crests = set()

    def tw(self, sel, t, frm=None, **to):
        to = {k: v for k, v in to.items()}
        if frm is not None:
            self.js.append(f"tl.fromTo('{sel}',{json.dumps(frm)},{json.dumps(to)},{t:.3f});")
        else:
            self.js.append(f"tl.to('{sel}',{json.dumps(to)},{t:.3f});")

    def set(self, sel, t=0, **v):
        self.js.append(f"tl.set('{sel}',{json.dumps(v)},{t:.3f});")

    def cue(self, t, name, gain=1.0):
        self.cues.append(dict(t=round(t, 3), sfx=name, gain=gain))

    def sticker(self, name, size=50, img=38):
        printed, country, crest, colours = club(name)
        if crest and (CRESTS / f'{crest}.png').exists():
            self.crests.add(crest)
            inner = f'<img src="assets/crests/{crest}.png" alt="" style="max-width:{img}px;max-height:{img + 2}px">'
        else:
            bg, fg = colours or (INK, PAPER)
            ring = f'box-shadow:inset 0 0 0 {max(3, size // 16)}px {fg}' if colours else ''
            inner = (f'<div class="tok" style="width:{size - 8}px;height:{size - 8}px;background:{bg};color:{fg};'
                     f'font-size:{max(12, int(size * .3))}px;{ring}">{esc(initials(printed))}</div>')
        return (f'<div class="stk" style="width:{size}px;height:{size}px;position:relative;display:inline-flex">{inner}</div>')


# ---------------------------------------------------------------- the season's numbers

def team_score(t, team):
    """Tie score from `team`'s side: aggregate, or 'legs R replay' when a play-off decided it."""
    a_side = t['a'] == team
    if 'replay' in t['how'] and t['legs'] >= 2:
        la = lb = 0
        for m in t['matches'][:-1]:
            h, v = [int(x) for x in m['ft'].split('-')[:2]]
            if m['h'] == t['a']:
                la += h; lb += v
            else:
                la += v; lb += h
        mine, theirs = (la, lb) if a_side else (lb, la)
        return f'{mine}–{theirs} R'
    mine, theirs = (t['ga'], t['gb']) if a_side else (t['gb'], t['ga'])
    s = f'{mine}–{theirs}'
    if 'pens' in t['how']:
        s += ' p'
    elif 'away goals' in t['how']:
        s += ' a'
    return s


def season_rounds(s):
    """Rows (teams in bracket order) and, per team, how far it went and the score that ended it."""
    first = s['r16'] or s['qf']
    rounds = [r for r in (s['r16'], s['qf'], s['sf']) if r]
    fin = s['final']
    rows = []
    for t in first:
        rows += [t['a'], t['b']]
    reach = {n: 1 for n in rows}
    out = {}
    stages = rounds + [[fin]]
    for k, rnd in enumerate(stages):
        for t in rnd:
            lo = t['b'] if t['w'] == t['a'] else t['a']
            out[lo] = (k, team_score(t, lo))
            reach[t['w']] = k + 2
    return rows, reach, out, stages


def final_line(s):
    f = s['final']
    lo = f['b'] if f['w'] == f['a'] else f['a']
    sc = team_score(f, f['w']).replace(' R', '')
    extra = ' (aet)' if 'aet' in f['how'] and 'pens' not in f['how'] else (' (pens)' if 'pens' in f['how'] else '')
    return f"{sc}{extra} v {club(lo)[0]}"


# ---------------------------------------------------------------- the chart

def chart(pg, s, p, t0, box, accent, rnd_gap=2.3, t_stick=None):
    """Draw the wallchart for season s at box=(x, y, scale); animate from t0. Returns the time the final is decided."""
    rows, reach, out, stages = season_rounds(s)
    cols = COLS if s['r16'] else COLS8
    n = len(rows)
    row_h = ROW if n == 16 else 112
    gap = GAP if n == 16 else 20
    x, y, sc = box
    H = []
    rowW = X0 + STEP * len(cols)
    H.append(f'<div class="chart" id="{p}ch" style="left:{x}px;top:{y}px;width:{rowW}px;height:{TOP + n * row_h + (n // 2) * gap}px;transform:scale({sc})">')
    for k, c in enumerate(cols):
        cx = X0 + STEP * k
        H.append(f'<div class="colh" style="left:{cx}px">{c}</div>')
        H.append(f'<div class="colrule" style="left:{cx}px;height:{n * row_h + (n // 2) * gap}px"></div>')
    H.append(f'<svg class="cup" style="left:{X0 + STEP * (len(cols) - 1) + 22}px;top:-78px" width="58" height="70" viewBox="0 0 58 70">'
             f'<path d="M14 4h30v16c0 12-7 20-15 20S14 32 14 20z" fill="{INK}"/><path d="M14 9H5c0 10 5 15 10 15M44 9h9c0 10-5 15-10 15" stroke="{INK}" stroke-width="4" fill="none"/>'
             f'<rect x="25" y="40" width="8" height="14" fill="{INK}"/><rect x="15" y="54" width="28" height="9" fill="{INK}"/></svg>')
    ys = {}
    for i, name in enumerate(rows):
        ry = TOP + i * row_h + (i // 2) * gap
        ys[name] = ry
        printed, country = club(name)[:2]
        H.append(f'<div class="row" id="{p}r{i}" style="top:{ry}px">'
                 f'<div style="position:absolute;left:0;top:1px">{pg.sticker(name)}</div>'
                 f'<div class="nm" style="width:{X0 - 70}px">{esc(printed)}<i>{esc(country)}</i></div>'
                 f'<div class="strike" id="{p}k{i}" style="width:{X0 - 72}px"></div>'
                 f'<div class="bar" id="{p}b{i}" style="width:{STEP * len(cols)}px;background:{accent}"></div>'
                 f'<div class="sc" id="{p}s{i}"></div></div>')
    H.append('</div>')
    pg.html += H
    full = STEP * len(cols)
    ts = t0 if t_stick is None else t_stick
    # stickers on, bars to the first column
    for i in range(n):
        pg.set(f'#{p}b{i}', 0, scaleX=0)
        pg.set(f'#{p}k{i}', 0, scaleX=0)
        pg.tw(f'#{p}r{i}', ts + i * 0.035, {'opacity': 0, 'x': -26}, opacity=1, x=0, duration=0.35, ease='power2.out')
        pg.tw(f'#{p}b{i}', ts + 0.55 + i * 0.02, None, scaleX=STEP / full, duration=0.5, ease='power2.inOut')
    t = t0 + 1.4
    idx = {nm: i for i, nm in enumerate(rows)}
    alive = n
    marks = []
    for k, rnd in enumerate(stages):
        pg.cue(t, 'whoosh-short', 0.5)
        winners = [tt['w'] for tt in rnd]
        for w in winners:
            i = idx.get(w)
            if i is None:
                continue
            pg.tw(f'#{p}b{i}', t, None, scaleX=STEP * (k + 2) / full, duration=0.7, ease='power2.inOut')
        for j, tt in enumerate(rnd):
            lo = tt['b'] if tt['w'] == tt['a'] else tt['a']
            i = idx.get(lo)
            if i is None:
                continue
            tl_ = t + 0.75 + j * 0.06
            pg.tw(f'#{p}b{i}', tl_, None, backgroundColor='#8f877a', duration=0.35)
            pg.tw(f'#{p}k{i}', tl_, None, scaleX=1, duration=0.3, ease='power1.out')
            pg.tw(f'#{p}r{i} .nm', tl_, None, opacity=0.45, duration=0.3)
            end = X0 + STEP * (k + 1)
            pg.js.append(f"document.querySelector('#{p}s{i}').textContent={json.dumps(out[lo][1])};"
                         f"document.querySelector('#{p}s{i}').style.left='{end - 92}px';")
            pg.tw(f'#{p}s{i}', tl_ + 0.1, {'opacity': 0, 'scale': 1.6}, opacity=1, scale=1, duration=0.3, ease='power2.out')
        alive //= 2
        pg.cue(t + 0.8, 'click', 0.7)
        marks.append((t + 0.85, max(alive, 1)))
        t += rnd_gap if k < len(stages) - 1 else 0
    # champion: the line runs into the cup
    w = s['final']['w']
    i = idx[w]
    tc = t + 1.1
    pg.tw(f'#{p}b{i}', tc, None, scaleX=1, duration=0.6, ease='power2.inOut')
    pg.tw(f'#{p}r{i}', tc + 0.5, None, scale=1.04, duration=0.3, ease='power1.out')
    pg.cue(tc + 0.5, 'impact-bass-2', 0.8)
    return tc + 0.9, marks, w


def counter_html(pg, p, x, y, d, accent, nums):
    h = [f'<div class="counter" id="{p}ct" style="left:{x}px;top:{y}px;width:{d}px;height:{d}px">']
    for k, nval in enumerate(nums):
        h.append(f'<div class="n" id="{p}n{k}" style="font-size:{int(d * .5)}px;top:{int(d * .12)}px;color:{accent if nval == 1 else INK}">{nval}</div>')
    h.append(f'<div class="l" id="{p}cl" style="font-size:{int(d * .11)}px;bottom:{int(d * .14)}px">LEFT</div></div>')
    pg.html.append(''.join(h))


def counter_anim(pg, p, t_start, marks, total_nums):
    pg.tw(f'#{p}n0', t_start, {'opacity': 0}, opacity=1, duration=0.3)
    for k, (tm, _) in enumerate(marks, start=1):
        if k >= total_nums:
            break
        pg.tw(f'#{p}n{k - 1}', tm, None, opacity=0, y=-30, duration=0.25)
        pg.tw(f'#{p}n{k}', tm, {'opacity': 0, 'y': 30}, opacity=1, y=0, duration=0.3, ease='power2.out')
        pg.tw(f'#{p}ct', tm, {'rotation': -8}, rotation=0, duration=0.4, ease='power2.out')


def card(pg, cid, box, kicker, body, accent, rot=-1.5):
    x, y, w = box
    pg.html.append(f'<div class="card" id="{cid}" style="left:{x}px;top:{y}px;width:{w}px">'
                   f'<div class="kick" style="background:{accent}">{esc(kicker)}</div>{body}</div>')
    return cid


def show(pg, cid, t_in, t_out, rot=-1.5, cue='whoosh'):
    pg.tw(f'#{cid}', t_in, {'opacity': 0, 'y': 60, 'rotation': rot - 3}, opacity=1, y=0, rotation=rot, duration=0.45, ease='power2.out')
    pg.tw(f'#{cid}', t_out, None, opacity=0, y=-40, duration=0.35, ease='power2.in')
    pg.cue(t_in, cue, 0.45)


def crest_big(pg, name, d):
    return pg.sticker(name, size=d, img=int(d * .74))


# ---------------------------------------------------------------- the season Short

def build_short(year, outdir):
    S = {s['year']: s for s in json.load(open(DATA))}
    s = S[year]
    F = SEASONS[year]
    acc = ACCENTS[(year - 1955) % len(ACCENTS)]
    pg = Page(1080, 1920)
    label = s['season']
    num = year - 1954
    pg.html.append('<div class="paperbg"></div>')
    pg.html.append(f'<div class="mast" style="top:0;height:150px;padding-top:30px"><img src="assets/logo.png" alt="">'
                   f'<div class="fl">FAN LIFE</div><div class="wc">THE WALLCHART<br>EUROPEAN CUP</div></div>')
    pg.html.append(f'<div class="strip" style="top:150px;height:46px;background:{acc}">SEASON {num:02d} OF 71 · {label} · '
                   f'EVERY CLUB · EVERY ROUND · SEASON {num:02d} OF 71 · {label} · EVERY CLUB</div>')
    pg.html.append(f'<div class="season" style="left:44px;top:236px;font-size:132px"><small>THE EUROPEAN CUP</small>{label}</div>')
    nums = [16, 8, 4, 2, 1] if s['r16'] else [8, 4, 2, 1]
    counter_html(pg, 'm', 790, 216, 196, acc, nums)
    # stickers are on from frame one; the hook sits over them, the rounds start when it leaves
    T0 = 2.7
    t_final, marks, champ = chart(pg, s, 'm', T0 - 1.4, (34, 462, 1.07), acc, t_stick=0.0)
    counter_anim(pg, 'm', 0.0, marks, len(nums))
    k1, k2 = F['hook']
    pg.html.append(f'<div class="stamp" id="arch" style="left:52px;top:1612px;font-size:20px;color:{NAVY};transform:rotate(-3deg)">'
                   f'FROM THE FAN LIFE ARCHIVE · FANLIFE.DUBELTEAM.COM</div>')
    pg.html.append(f'<div class="hook" id="hook" style="left:40px;width:880px;top:700px"><div class="kick" style="background:{acc}">'
                   f'{label} · PAUSE &amp; PICK A WINNER</div><div class="big" style="font-size:80px">{esc(k1)}</div>'
                   f'<div class="line" style="font-size:46px;margin-top:26px;color:{SALMON}">{esc(k2)}</div></div>')
    pg.tw('#hook', 0.0, {'scale': 1.0}, scale=1.03, duration=2.4, ease='none')
    pg.tw('#hook', T0 - 0.3, None, x=-1100, rotation=-6, duration=0.45, ease='power2.in')
    pg.cue(T0 - 0.3, 'whoosh-cinematic', 0.5)
    # champions card
    f = F['final']
    place = ' · '.join(x for x in (f['city'].upper(), f['ground'].upper(), f['crowd']) if x)
    t = t_final + 0.6
    body = (f'<div style="display:flex;align-items:center;gap:34px">{crest_big(pg, champ, 220)}'
            f'<div><div class="big" style="font-size:84px">{esc(club(champ)[0])}</div>'
            f'<div class="line" style="font-size:44px;margin-top:16px">{esc(final_line(s))}</div></div></div>'
            f'<div class="meta" style="font-size:24px;margin-top:30px">{esc(place)} · {esc(f["date"].upper())}</div>')
    card(pg, 'c1', (40, 560, 880), f'CHAMPIONS {label}', body, acc)
    show(pg, 'c1', t, t + 3.6)
    pg.cue(t + 0.1, 'sparkle', 0.6)
    t += 3.9
    sc = F['scorer']
    body = (f'<div style="display:flex;align-items:center;gap:30px">{crest_big(pg, scorer_key(sc["club"]), 150)}'
            f'<div style="flex:1"><div style="font-family:Kar;font-size:92px;line-height:.95">{esc(sc["name"])}</div>'
            f'<div class="line" style="font-size:38px;margin-top:10px">{esc(sc["club"])}</div></div>'
            f'<div style="text-align:center"><div class="big" style="font-size:150px;color:{acc}">{sc["goals"]}</div>'
            f'<div class="meta" style="font-size:22px">GOALS</div></div></div>')
    card(pg, 'c2', (40, 600, 880), 'TOP SCORER', body, NAVY if acc != NAVY else VER, rot=1.2)
    show(pg, 'c2', t, t + 3.3, rot=1.2)
    t += 3.6
    b = s['biggest']
    body = (f'<div style="display:flex;align-items:center;justify-content:space-between">{crest_big(pg, b["h"], 150)}'
            f'<div class="big" style="font-size:150px">{b["hg"]}–{b["vg"]}</div>{crest_big(pg, b["v"], 150)}</div>'
            f'<div class="line" style="font-size:40px;margin-top:22px;text-align:center">{esc(club(b["h"])[0])} v {esc(club(b["v"])[0])}</div>'
            f'<div class="meta" style="font-size:22px;margin-top:12px;text-align:center">{esc(datefmt(b.get("d")))}</div>')
    card(pg, 'c3', (40, 600, 880), 'BIGGEST NIGHT OF THE SEASON', body, GREEN if acc != GREEN else VER, rot=-1)
    show(pg, 'c3', t, t + 3.3, rot=-1)
    t += 3.6
    kick, line = F['story']
    body = f'<div class="big" style="font-size:66px;line-height:1.05">{esc(line)}</div>'
    card(pg, 'c4', (40, 560, 880), kick, body, acc, rot=1)
    show(pg, 'c4', t, t + 4.4, rot=1)
    t += 4.7
    # end: the question, the next season, the door
    nxt = f'{year + 1}/{str(year + 2)[-2:]}'
    pg.html.append(f'<div class="end" id="end"><div style="position:absolute;left:60px;right:150px;top:330px">'
                   f'<div class="pill" style="background:{acc}">{label} · {esc(club(champ)[0]).upper()}</div>'
                   f'<div class="big" style="font-size:108px;margin-top:40px">WHERE DID YOUR CLUB FINISH?</div>'
                   f'<div class="line" style="font-size:46px;margin-top:34px;color:{SALMON}">Tell us in the comments.</div>'
                   f'<div style="margin-top:70px;border-top:3px dashed rgba(244,236,216,.4);padding-top:44px">'
                   f'<div class="meta" style="font-size:28px">NEXT ON THE WALLCHART</div>'
                   f'<div class="big" style="font-size:96px;margin-top:10px">{nxt} →</div>'
                   f'<div class="line" style="font-size:36px;margin-top:20px">Follow for all 71 seasons.</div></div>'
                   f'<div class="meta" style="font-size:26px;margin-top:70px;opacity:.9">EVERY CLUB\'S STORY · FANLIFE.DUBELTEAM.COM</div>'
                   f'</div></div>')
    pg.tw('#end', t, {'opacity': 0}, opacity=1, duration=0.4)
    pg.tw('#end .big', t + 0.1, {'y': 40, 'opacity': 0}, y=0, opacity=1, duration=0.45, stagger=0.25, ease='power2.out')
    pg.cue(t, 'chime', 0.5)
    total = round(t + 4.6, 2)
    return finish(pg, outdir, total, music=('hustle.mp3', (year % 3) * 9))


def scorer_key(printed):
    for k, v in __import__('clubs').CLUBS.items():
        if v[0] == printed or k == printed:
            return k
    return printed


def datefmt(d):
    if not d:
        return ''
    import datetime
    x = datetime.date.fromisoformat(d)
    return x.strftime('%-d %B %Y').upper()


def shift_js(j, dt):
    """Move a tween line's position argument by dt (the last ',<number>);' of the line)."""
    head, _, tail = j.rpartition(',')
    try:
        v = float(tail.rstrip(');'))
    except ValueError:
        return j
    if j.startswith("tl.set(") and v == 0:
        return j
    return f'{head},{max(v + dt, 0):.3f});'


# ---------------------------------------------------------------- the decade film

def build_film(decade, outdir):
    S = {s['year']: s for s in json.load(open(DATA))}
    years = [y for y in range(decade + 5 if decade == 1950 else decade, decade + 10) if y in S and y in SEASONS]
    D = DECADES[decade]
    pg = Page(1920, 1080)
    pg.html.append('<div class="paperbg"></div>')
    pg.html.append(f'<div class="mast" style="top:0;height:96px"><img src="assets/logo.png" alt="" style="width:66px;height:66px">'
                   f'<div class="fl" style="font-size:36px">FAN LIFE</div><div class="wc" style="font-size:20px">THE WALLCHART · EUROPEAN CUP<br>{D["title"]}</div></div>')
    # intro
    k1, k2 = D['hook']
    pg.html.append(f'<div class="hook" id="ih" style="left:160px;top:250px;width:1600px">'
                   f'<div class="kick" style="background:{VER}">{D["title"]} · {len(years)} SEASONS · EVERY CLUB</div>'
                   f'<div class="big" style="font-size:120px">{esc(k1)}</div><div class="big" style="font-size:96px;color:{SALMON};margin-top:12px">{esc(k2)}</div></div>')
    pg.tw('#ih', 0.2, {'opacity': 0, 'y': 40}, opacity=1, y=0, duration=0.6, ease='power2.out')
    pg.tw('#ih', 5.4, None, opacity=0, x=-200, duration=0.5, ease='power2.in')
    pg.cue(0.2, 'riser', 0.4)
    t = 6.0
    champs = []
    for n, y in enumerate(years):
        s = S[y]
        F = SEASONS[y]
        acc = ACCENTS[(y - 1955) % len(ACCENTS)]
        p = f'y{y}'
        seg_start = t
        pg.html.append(f'<div class="clip" id="{p}" data-start="{seg_start:.2f}" data-duration="20.5" data-track-index="2" '
                       f'style="position:absolute;inset:0">')
        pg.html.append(f'<div class="season" style="left:900px;top:150px;font-size:128px"><small>SEASON {y - 1954:02d} OF 71</small>{s["season"]}</div>')
        nums = [16, 8, 4, 2, 1] if s['r16'] else [8, 4, 2, 1]
        counter_html(pg, p, 1660, 120, 200, acc, nums)
        js_before = len(pg.js)
        cue_before = len(pg.cues)
        t_final, marks, champ = chart(pg, s, p, 0.3, (60, 190, 0.83), acc, rnd_gap=2.1)
        counter_anim(pg, p, 0.3, marks, len(nums))
        f = F['final']
        place = ' · '.join(x for x in (f['city'].upper(), f['crowd']) if x)
        body = (f'<div style="display:flex;align-items:center;gap:24px">{crest_big(pg, champ, 170)}'
                f'<div><div class="big" style="font-size:72px">{esc(club(champ)[0])}</div>'
                f'<div class="line" style="font-size:30px;margin-top:8px">{esc(final_line(s))}</div>'
                f'<div class="meta" style="font-size:18px;margin-top:10px">{esc(place)}</div></div></div>')
        card(pg, f'{p}c1', (900, 430, 920), f'CHAMPIONS {s["season"]}', body, acc)
        show(pg, f'{p}c1', t_final + 0.4, t_final + 4.2)
        sc = F['scorer']
        kick, line = F['story']
        body = (f'<div class="meta" style="font-size:20px">TOP SCORER</div><div class="big" style="font-size:44px;margin-top:6px">'
                f'{esc(sc["name"])} · <span style="color:{acc}">{sc["goals"]}</span></div>'
                f'<div class="line" style="font-size:40px;margin-top:22px">{esc(line)}</div>')
        card(pg, f'{p}c2', (900, 430, 920), kick, body, NAVY if acc != NAVY else VER, rot=1)
        show(pg, f'{p}c2', t_final + 4.4, min(t_final + 9.0, 20.2), rot=1)
        pg.html.append('</div>')
        # this season's tweens run on the season clip's own clock
        for k in range(js_before, len(pg.js)):
            pg.js[k] = shift_js(pg.js[k], seg_start)
        for k in range(cue_before, len(pg.cues)):
            pg.cues[k]['t'] = round(pg.cues[k]['t'] + seg_start, 3)
        champs.append((y, champ))
        t = seg_start + 20.5
    # outro 1: the roll of honour
    pg.html.append(f'<div class="clip" id="roll" data-start="{t:.2f}" data-duration="9" data-track-index="2" style="position:absolute;inset:0">'
                   f'<div class="season" style="left:120px;top:150px;font-size:96px"><small>ROLL OF HONOUR · {D["title"]}</small>{len(champs)} FINALS</div>'
                   + ''.join(f'<div class="rh" id="rh{k}" style="position:absolute;left:{120 + k * 340}px;top:430px;width:300px;text-align:center">'
                             f'{crest_big(pg, c, 200)}<div class="big" style="font-size:44px;margin-top:20px">{y + 1}</div>'
                             f'<div class="line" style="font-size:26px">{esc(club(c)[0])}</div></div>' for k, (y, c) in enumerate(champs))
                   + '</div>')
    for k in range(len(champs)):
        pg.tw(f'#rh{k}', t + 0.3 + k * 0.35, {'opacity': 0, 'y': 50}, opacity=1, y=0, duration=0.45, ease='power2.out')
        pg.cue(t + 0.3 + k * 0.35, 'pop', 0.4)
    t += 9
    # outro 2: the decade's scorers and records
    rows = ''.join(f'<div style="display:flex;gap:24px;align-items:center;font-size:34px;margin-top:16px"><span class="meta" style="width:150px">{y}/{str(y + 1)[-2:]}</span>'
                   f'<span style="font-family:Kar;font-size:52px;flex:1">{esc(SEASONS[y]["scorer"]["name"])}</span><span class="big" style="font-size:40px;color:{VER}">{SEASONS[y]["scorer"]["goals"]}</span></div>'
                   for y in years)
    recs = ''.join(f'<div class="line" style="font-size:36px;margin-top:22px">— {esc(r)}</div>' for r, _ in D['records'])
    pg.html.append(f'<div class="clip" id="tab" data-start="{t:.2f}" data-duration="10" data-track-index="2" style="position:absolute;inset:0">'
                   f'<div class="card" id="tb1" style="left:100px;top:170px;width:820px"><div class="kick" style="background:{NAVY}">TOP SCORERS</div>{rows}</div>'
                   f'<div class="card" id="tb2" style="left:1000px;top:170px;width:820px"><div class="kick" style="background:{GREEN}">RECORDS OF THE DECADE</div>{recs}</div></div>')
    show(pg, 'tb1', t + 0.3, t + 9.6, rot=-1)
    show(pg, 'tb2', t + 1.0, t + 9.6, rot=1)
    t += 10
    pg.html.append(f'<div class="end" id="end"><div style="position:absolute;left:160px;right:160px;top:220px">'
                   f'<div class="big" style="font-size:110px">WHERE DID YOUR CLUB FINISH?</div>'
                   f'<div class="line" style="font-size:44px;margin-top:30px;color:{SALMON}">Every season has its own Short on this channel. Next decade: the 1960s.</div>'
                   f'<div class="pill" style="background:{VER};margin-top:60px;font-size:30px">SUBSCRIBE · ONE SEASON A DAY</div>'
                   f'<div class="meta" style="font-size:28px;margin-top:50px">EVERY CLUB\'S STORY · FANLIFE.DUBELTEAM.COM</div></div></div>')
    pg.tw('#end', t, {'opacity': 0}, opacity=1, duration=0.5)
    pg.cue(t, 'chime', 0.5)
    total = round(t + 7, 2)
    return finish(pg, outdir, total, music=('cobblestone.mp3', 0))


# ---------------------------------------------------------------- write

def finish(pg, outdir, total, music):
    out = Path(outdir)
    if out.exists():
        shutil.rmtree(out)
    (out / 'assets/fonts').mkdir(parents=True)
    (out / 'assets/crests').mkdir()
    for f in ('bowlby-one-latin-400-normal.woff2', 'karantina-latin-700-normal.woff2', 'karantina-latin-ext-700-normal.woff2'):
        shutil.copy(FONTS / f, out / 'assets/fonts' / f)
    shutil.copy(MONO_FONT, out / 'assets/fonts' / MONO_FONT.name)
    for f in ARCH_FONTS:
        shutil.copy(f, out / 'assets/fonts' / f.name)
    shutil.copy(LOGO, out / 'assets/logo.png')
    shutil.copy(GSAP, out / 'assets/gsap.min.js')
    for c in pg.crests:
        shutil.copy(CRESTS / f'{c}.png', out / 'assets/crests' / f'{c}.png')
    grain(out / 'assets/grain.png')
    css = CSS % dict(paper=PAPER, ink=INK, card=CARD, step=STEP, x0=X0, rowW=X0 + STEP * 5, nmW=X0 - 70)
    page = (f'<!DOCTYPE html><html><head><meta charset="utf-8"><style>{css}</style></head><body>'
            f'<div id="root" data-composition-id="main" data-width="{pg.W}" data-height="{pg.H}" data-start="0" data-duration="{total}" '
            f'style="width:{pg.W}px;height:{pg.H}px">'
            f'<div class="clip" id="all" data-start="0" data-duration="{total}" data-track-index="1" style="position:absolute;inset:0">'
            + '\n'.join(pg.html) +
            '</div><div class="grain"></div></div>'
            '<script src="assets/gsap.min.js"></script><script>const tl=gsap.timeline({paused:true});\n'
            + '\n'.join(pg.js) +
            f"\ntl.set({{}},{{}},{total});window.__timelines=window.__timelines||{{}};window.__timelines['main']=tl;</script></body></html>")
    (out / 'index.html').write_text(page)
    json.dump(dict(total=total, music=music, cues=sorted(pg.cues, key=lambda c: c['t'])), open(out / 'cues.json', 'w'), indent=1)
    return total


def grain(path):
    import numpy as np
    from PIL import Image
    rng = np.random.default_rng(7)
    a = rng.normal(200, 40, (540, 540)).clip(0, 255).astype('uint8')
    Image.fromarray(a, 'L').save(path)


if __name__ == '__main__':
    kind, key, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    print(build_short(key, out) if kind == 'short' else build_film(key, out))
