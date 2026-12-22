"""ULTRAS series film generator: beat cues + scene specs -> one HyperFrames composition (index.html)."""
import json, html, sys, shutil
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.realpath(__file__)))
from devices import s_pitch, TEAR, bug_html
from devices2 import DEVICES
from transitions import TRANS, pick_trans, CHAPTERS
sys.path.insert(0, __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.realpath(__file__)), '..', 'directors_room'))
import looks as LOOKS
import os
from pathlib import Path

# Paths: the repository's own fonts; a cache for generated textures. Locally /home/claude/bi, in a runner the temp dir.
_HERE = Path(os.path.dirname(os.path.realpath(__file__)))
FONTS = Path(os.environ.get('FL_FONTS') or (_HERE.parents[2] / 'public' / 'fonts'))
if not FONTS.exists():
    FONTS = Path('/home/claude/fanlife/public/fonts')
CACHE = Path(os.environ.get('FL_CACHE') or ('/home/claude/bi' if Path('/home/claude/bi').exists() else os.environ.get('RUNNER_TEMP', '/tmp')))


def _grain_png():
    p = CACHE / 'grain.png'
    if not p.exists():
        import numpy as np, cv2
        g = np.random.default_rng(5).normal(128, 50, (1080, 1920)).clip(0, 255).astype(np.uint8)
        cv2.imwrite(str(p), g)
    return p

E = html.escape
XF = 0.8  # soft crossfade


def build(cues_path, specs, out_dir, vo_wav, music_mp3, meta):
    cues = json.load(open(cues_path))
    out = Path(out_dir); (out / 'assets').mkdir(parents=True, exist_ok=True)
    total = round(cues[-1]['end'] + 1.2, 2)
    shutil.copy(vo_wav, out / 'assets/vo.wav'); shutil.copy(music_mp3, out / 'assets/music.mp3')
    clips, tl, caps = [], [], []
    look = meta.get('look', 'gazette'); lk = LOOKS.L[look]; hist = []
    for f in LOOKS.fonts(look):
        (out / 'assets/fonts').mkdir(parents=True, exist_ok=True); shutil.copy(FONTS / f, out / 'assets/fonts' / f)
    starts = {c['id']: c['t'] for c in cues}
    order = [c['id'] for c in cues]
    for i, c in enumerate(cues):
        sid = c['id']; sp = specs.get(sid)
        if not sp:
            continue
        t0 = max(0, c['t'] - 0.1)
        # scene lasts until the next scene that has a spec starts, plus overlap
        nxt = next((cues[j]['t'] for j in range(i + 1, len(cues)) if cues[j]['id'] in specs), total)
        dur = round(nxt - t0 + XF, 2)
        z = 10 + i
        if sp['type'] == 'chapter':
            sp = dict(sp, _chapter=lk['chapter'])
        h, anim = SCENE[sp['type']](sid, sp, t0, dur, c)
        clips.append(f'<div id="{sid}" class="clip" data-start="{t0:.2f}" data-duration="{dur:.2f}" data-track-index="{i%6+1}" style="z-index:{z}">{h}</div>')
        tr = sp.get('in') or pick_trans(lk['trans'], hist, sp['type'])
        hist.append(tr)
        tl.append(TRANS[tr](sid, t0))
        tl.extend(anim)
        for k, ln in enumerate(c['lines']):
            cid = f'cap_{sid}_{k}'
            a, b = ln['t'], ln['t'] + ln['d'] + 0.2
            caps.append(f'<div id="{cid}" class="cap"><span class="k">{fmt_cap(ln["text"])}</span></div>')
            tl.append(f"tl.set('#{cid}',{{opacity:0}},0);tl.fromTo('#{cid}',{{opacity:0,y:14}},{{opacity:1,y:0,duration:0.3,ease:S}},{a:.2f});tl.to('#{cid}',{{opacity:0,duration:0.22}},{b-0.22:.2f});")
    # overlays
    for ov in meta.get('overlays', []):
        t = starts[ov['at']] + ov.get('offset', 0.5); d = ov.get('dur', 6)
        oid = 'ov_' + ov['at']
        clips.append(f'<div id="{oid}" class="clip" data-start="{t:.2f}" data-duration="{d:.2f}" data-track-index="8" style="z-index:300" data-layout-allow-overlap>{OVERLAY[ov["kind"]](ov)}</div>')
        tl.append(f"tl.from('#{oid} .ovb',{{y:90,opacity:0,duration:0.9,ease:S}},{t:.2f});tl.to('#{oid} .ovb',{{y:30,opacity:0,duration:0.7,ease:E}},{t+d-0.75:.2f});")
    chrome = f'''<div id="chrome" class="clip" data-start="0" data-duration="{total}" data-track-index="9" style="z-index:400">
  <div id="prog" style="position:absolute;left:0;top:0;height:6px;width:1920px;background:var(--red);transform-origin:0 50%"></div>
  <img src="assets/logo.png" style="position:absolute;left:36px;top:30px;width:78px;height:78px">
  <div class="chip" style="left:126px;top:44px">FANLIFE · FOOTBALL STORIES · {E(meta['series_tag'])}</div>
  <div class="chip" style="right:36px;top:44px">fanlife.dubelteam.com · @FanLifeFootballStories</div>
  %BUG%
</div>'''
    bh, bev = bug_html(meta)
    chrome = chrome.replace('%BUG%', bh)
    if bev:
        tl.append(f"tl.to('#bug',{{opacity:1,duration:0.6,ease:S}},{starts[bev[0][0]] + 0.3:.2f});")
        for ev in bev:
            sc_id, li, score, mn = ev[:4]
            cc = next(x for x in cues if x['id'] == sc_id); at = (cc['lines'][li]['t'] if li is not None else cc['t']) + (ev[4] if len(ev) > 4 else 0)
            tl.append(f"tl.set('#bugsc',{{textContent:{json.dumps(score)}}},{at:.2f});tl.fromTo('#bugsc',{{scale:1.35}},{{scale:1,duration:0.5,ease:S}},{at:.2f});tl.set('#bugmin',{{textContent:{json.dumps(mn)}}},{at:.2f});")
    if lk['overlay'] != 'grain' and meta.get('grain', True):
        LOOKS.overlay(lk['overlay'], CACHE / f"ov_{lk['overlay']}.png")
        shutil.copy(CACHE / f"ov_{lk['overlay']}.png", out / 'assets/ov.png')
        clips.append(f'<div id="ovl" class="clip" data-start="0" data-duration="{total}" data-track-index="7" style="z-index:391"><img src="assets/ov.png" style="position:absolute;left:0;top:0;width:1920px;height:1080px"></div>')
    if meta.get('grain', True):
        shutil.copy(_grain_png(), out / 'assets/grain.png')
        clips.append(f'<div id="grain" class="clip" data-start="0" data-duration="{total}" data-track-index="7" style="z-index:390"><img src="assets/grain.png" style="position:absolute;left:0;top:0;width:1920px;height:1080px;opacity:.08;mix-blend-mode:overlay"></div>')
    cd = meta.get('countdown')
    if cd:
        NS = list(range(cd.get('n', 5), 0, -1))
        boxes = ''.join(f'<div class="cdb" id="cd{n}">{"?" if n == 1 else f"0{n}"}</div>' for n in NS)
        chrome = chrome.replace('</div>\n</div>', '</div>\n</div>', 1)
        chrome = chrome[:-6] + f'<div id="cdhud" style="position:absolute;right:36px;top:96px;opacity:0;text-align:right"><div class="chip" style="position:static;display:inline-block;background:var(--red)">{E(cd["label"])}</div><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">{boxes}</div></div>\n</div>'
        t5 = starts[cd['at'][NS[0]]]
        tl.append(f"tl.to('#cdhud',{{opacity:1,duration:0.6,ease:S}},{t5:.2f});")
        for n in NS:
            t = starts[cd['at'][n]]
            if n == 1:
                tl.append(f"tl.set('#cd1',{{textContent:'01'}},{t:.2f});")
            tl.append(f"tl.to('#cd{n}',{{backgroundColor:'{meta.get('accent','#C8102E')}',color:'#fff',scale:1.18,duration:0.4,ease:S}},{t:.2f});")
            if n > 1:
                nxt = starts[cd['at'][n-1]]
                tl.append(f"tl.to('#cd{n}',{{backgroundColor:'rgba(12,12,12,.72)',color:'rgba(255,255,255,.35)',scale:1,duration:0.4,ease:S}},{nxt:.2f});")
    tl.insert(0, f"tl.fromTo('#prog',{{scaleX:0}},{{scaleX:1,duration:{total},ease:'none'}},0);")
    doc = TEMPLATE.replace(':root{--paper:#F4ECD8;--ink:#141414;--red:#C8102E;', meta.get('root', ':root{--paper:#F4ECD8;--ink:#141414;--red:#C8102E;')).replace('%TOTAL%', str(total)).replace('%CLIPS%', '\n'.join(clips)).replace('%CHROME%', chrome) \
        .replace('%CAPS%', '\n'.join(caps)).replace('%TL%', '\n'.join(tl)).replace('%VODUR%', str(round(cues[-1]['end'], 2)))
    if meta.get('gold'): doc = doc.replace('--gold:#E8B300', '--gold:' + meta['gold'])
    acc = meta.get('accent', '#C8102E').lstrip('#'); r_, g_, b_ = (int(acc[i:i+2], 16) for i in (0, 2, 4))
    on_acc = '#111111' if (0.299 * r_ + 0.587 * g_ + 0.114 * b_) > 150 else '#ffffff'
    doc = doc.replace('</style>', f':root{{--on-accent:{on_acc}}}' + LOOKS.css(look) + (f'.cap span.k{{color:{on_acc}}}' if lk['cap'].startswith('background:var(--red)') else '') + ('.paper .kick,.stamp,.ovb [style*="color:var(--red)"]{color:var(--ink)!important}' if on_acc == '#111111' else '') + ('' if lk['grade'] == 'bw' else '.bw{filter:none}') + '</style>', 1)
    if lk['grade'] != 'bw':
        grade_assets(out, specs, lk['grade'], meta.get('accent', '#C8102E'))
    (out / 'index.html').write_text(doc)
    return total


def grade_assets(out, specs, kind, accent):
    """The look's photo grade, applied to the picture files the specs use (OpenCV, uint8), never a CSS filter."""
    import cv2
    names = set()
    for sp in specs.values():
        for k in ('img', 'bg'):
            if sp.get(k): names.add(sp[k])
        for k in ('a', 'b'):
            if isinstance(sp.get(k), dict) and sp[k].get('img'): names.add(sp[k]['img'])
        for t in sp.get('tiles', []):
            names.add(t['img'])
    h = accent.lstrip('#'); bgr = (int(h[4:6], 16), int(h[2:4], 16), int(h[0:2], 16))
    for n in names:
        f = out / 'assets' / n
        im = cv2.imread(str(f))
        if im is not None:
            cv2.imwrite(str(f), LOOKS.grade(im, kind, bgr), [cv2.IMWRITE_JPEG_QUALITY, 90])


def fmt_cap(t):
    return E(t)


def credit(sp):
    return f'<div class="credit" data-layout-ignore>{E(sp["credit"])}</div>' if sp.get('credit') else ''


KB = {'in': ('scale:1.04', 'scale:1.2'), 'out': ('scale:1.22', 'scale:1.04'), 'left': ('scale:1.15,xPercent:3', 'scale:1.15,xPercent:-3'),
      'right': ('scale:1.15,xPercent:-3', 'scale:1.15,xPercent:3'), 'up': ('scale:1.15,yPercent:3', 'scale:1.15,yPercent:-3')}


def s_photo(sid, sp, t0, dur, c):
    a, b = KB[sp.get('kb', 'in')]
    tag = ''
    if sp.get('title'):
        tag = f'''<div class="ptag" style="{sp.get('tagpos','left:90px;top:200px')}"><div class="kick">{E(sp.get('kicker',''))}</div><div class="stencil" style="font-size:{sp.get('size',120)}px">{sp['title']}</div>{f'<div class="gr" style="font-size:52px;color:var(--paper)">{E(sp["gr"])}</div>' if sp.get('gr') else ''}</div>'''
    stamp = f'<div class="stamp" style="{sp.get("stamppos","right:140px;bottom:240px")}">{E(sp["stamp"])}</div>' if sp.get('stamp') else ''
    shade = '' if sp.get('noshade') else '<div class="shade"></div>'
    filt = ' bw' if sp.get('bw') else ''
    h = f'<div class="full"><img class="kb{filt}" src="assets/{sp["img"]}" style="object-position:{sp.get("pos","50% 50%")}"></div>{shade}{tag}{stamp}{credit(sp)}'
    an = [f"tl.fromTo('#{sid} .kb',{{{a}}},{{{b},duration:{dur},ease:'none'}},{t0:.2f});"]
    if tag:
        an.append(f"tl.from('#{sid} .ptag',{{x:-60,opacity:0,duration:0.9,ease:S}},{t0+0.5:.2f});")
    if stamp:
        at = c['lines'][sp.get('stamp_line', -1)]['t'] if c['lines'] else t0 + 1
        an.append(f"tl.from('#{sid} .stamp',{{scale:1.3,opacity:0,rotation:-14,duration:0.8,ease:S}},{at:.2f});")
    return h, an


def s_paper(sid, sp, t0, dur, c):
    """Big kinetic type on paper or ink. lines: list of (html, at_line_index, cls)."""
    bg = 'var(--ink)' if sp.get('dark') else 'var(--paper)'
    col = 'var(--paper)' if sp.get('dark') else 'var(--ink)'
    rows = []
    an = []
    for k, (txt, li, st) in enumerate(sp['rows']):
        rows.append(f'<div class="row r{k}" style="{st}">{txt}</div>')
        at = c['lines'][li]['t'] if li is not None and li < len(c['lines']) else t0 + 0.4 + k * 0.5
        an.append(f"tl.from('#{sid} .r{k}',{{y:50,opacity:0,duration:0.8,ease:S}},{max(at,t0+0.2):.2f});")
    an.append(f"tl.fromTo('#{sid} .pz',{{scale:1}},{{scale:1.06,duration:{dur},ease:'none'}},{t0:.2f});")
    bgimg = f'<div class="full"><img class="kb bw" src="assets/{sp["img"]}" style="opacity:{sp.get("imgop",0.18)}"></div>' if sp.get('img') else ''
    cls = '' if sp.get('dark') else ' paper'
    h = f'<div class="full{cls}" style="background-color:{bg}">{bgimg}<div class="pz" style="position:absolute;inset:0;color:{col};padding:{sp.get("pad","230px 140px")};box-sizing:border-box;text-align:{sp.get("align","left")}">{"".join(rows)}</div></div>'
    return h, an


def s_chapter(sid, sp, t0, dur, c):
    v = sp.get('_chapter', 'tear')
    if v != 'tear':
        return CHAPTERS[v](sid, sp, t0, dur, c)
    h = f'''<div class="full" style="background:var(--ink)"><div class="full"><img class="kb bw" src="assets/{sp['img']}" style="opacity:.35"></div>
<div class="tear" style="position:absolute;left:-40px;top:268px;width:1480px;height:430px;background:var(--paper);clip-path:{TEAR}"></div>
<div style="position:absolute;left:140px;top:300px;color:var(--ink)">
 <div class="kick" style="color:var(--red)">CHAPTER {E(sp['n'])}</div>
 <div class="stencil chT" style="font-size:190px;color:var(--ink)">{E(sp['title'])}</div>
 <div class="gr chG" style="font-size:60px;color:#3a3a3a">{E(sp.get('local',''))}</div>
 <div class="chL" style="height:10px;width:520px;background:var(--red);margin-top:26px;transform-origin:0 50%"></div>
</div>{credit(sp)}</div>'''
    an = [f"tl.fromTo('#{sid} .kb',{{scale:1.2}},{{scale:1.05,duration:{dur},ease:'none'}},{t0:.2f});",
          f"tl.fromTo('#{sid} .tear',{{xPercent:-105}},{{xPercent:0,duration:0.6,ease:S}},{max(0,t0-0.1):.2f});",
          f"tl.from('#{sid} .chT',{{y:60,opacity:0,duration:0.9,ease:S}},{t0+0.55:.2f});",
          f"tl.from('#{sid} .chG',{{opacity:0,duration:0.8,ease:S}},{t0+0.8:.2f});",
          f"tl.from('#{sid} .chL',{{scaleX:0,duration:1.0,ease:E}},{t0+0.6:.2f});"]
    return h, an


MAP = json.load(open(CACHE / 'map.json')) if (CACHE / 'map.json').exists() else {'W': 1920, 'H': 1080, 'cities': {}}


def s_map(sid, sp, t0, dur, c):
    W, H = MAP['W'], MAP['H']; C = MAP['cities']
    hl = set(sp.get('hl', []))
    paths = ''.join(f'<path d="{p["d"]}" fill="{"#d9c7a0" if p["name"] in hl else "#ebe0c6"}" stroke="#7a6a4f" stroke-width="2.5"/>' for p in MAP['countries'])
    arcs = ''; pins = ''; an = []
    for k, (a, b) in enumerate(sp.get('route', [])):
        (x1, y1), (x2, y2) = C[a], C[b]
        mx, my = (x1 + x2) / 2, min(y1, y2) - abs(x2 - x1) * 0.25 - 60
        L = int(((x2 - x1) ** 2 + (y2 - y1) ** 2) ** .5 * 1.35)
        arcs += f'<path class="arc a{k}" d="M{x1},{y1} Q{mx},{my} {x2},{y2}" fill="none" stroke="#C8102E" stroke-width="11" stroke-linecap="round" stroke-dasharray="{L}" stroke-dashoffset="{L}"/>'
        an.append(f"tl.to('#{sid} .a{k}',{{strokeDashoffset:0,duration:{sp.get('arcdur',2.2)},ease:E}},{t0+0.6+k*1.6:.2f});")
    for k, name in enumerate(sp.get('pins', [])):
        x, y = C[name]; lab = sp.get('labels', {}).get(name, name.upper())
        pins += f'<g class="pin p{k}"><circle cx="{x}" cy="{y}" r="20" fill="#141414"/><circle cx="{x}" cy="{y}" r="9" fill="#F4ECD8"/><text x="{x+34}" y="{y+18}" font-family="Anton" font-size="{sp.get("fs",64)}" fill="#141414">{E(lab)}</text></g>'
        an.append(f"tl.from('#{sid} .p{k}',{{opacity:0,duration:0.7,ease:S}},{t0+0.4+k*sp.get('pinstep',0.9):.2f});")
    # camera: view box centre/zoom from->to
    def tf(v):
        cx, cy, z = v
        return f"x:{960 - cx*z:.1f},y:{540 - cy*z:.1f},scale:{z},svgOrigin:'0 0'"
    v0 = sp['cam'][0]; v1 = sp['cam'][1]
    h = f'''<div class="full" style="background:#cfdfe3"><svg width="1920" height="1080" style="position:absolute;inset:0"><defs><pattern id="dots_{sid}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="rgba(20,20,20,.18)"/></pattern></defs><rect width="1920" height="1080" fill="url(#dots_{sid})"/><g class="cam">{paths}{arcs}{pins}</g></svg>
{f'<div class="maptitle" style="{sp.get('titlepos','')}"><div class="kick">{E(sp.get("kicker",""))}</div><div class="stencil" style="font-size:110px;color:var(--ink)">{E(sp["title"])}</div></div>' if sp.get('title') else ''}
<div class="credit" data-layout-ignore>Map: Natural Earth (public domain)</div></div>'''
    an.insert(0, f"tl.fromTo('#{sid} .cam',{{{tf(v0)}}},{{{tf(v1)},duration:{dur},ease:E}},{t0:.2f});")
    if sp.get('title'):
        an.append(f"tl.from('#{sid} .maptitle',{{x:-50,opacity:0,duration:0.8,ease:S}},{t0+0.4:.2f});")
    return h, an


def s_score(sid, sp, t0, dur, c):
    at = c['lines'][sp.get('line', -1)]['t']
    h = f'''<div class="full" style="background:var(--ink)"><div class="full"><img class="kb bw" src="assets/{sp['img']}" style="opacity:.3"></div>
<div style="position:absolute;left:0;right:0;top:220px;text-align:center;color:var(--paper)">
 <div class="kick" style="color:var(--gold)">{E(sp['kicker'])}</div>
 <div style="display:flex;justify-content:center;align-items:center;gap:60px;margin-top:30px">
  <div style="text-align:center">{f'<img src="assets/{sp["ca"]}" class="cr">' if sp.get('ca') else ''}<div class="stencil" style="font-size:64px">{E(sp['a'])}</div></div>
  <div class="stencil sc" style="font-size:{sp.get('scfs',300)}px;background:var(--paper);color:var(--ink);padding:0 50px">{sp['score']}</div>
  <div style="text-align:center">{f'<img src="assets/{sp["cb"]}" class="cr">' if sp.get('cb') else ''}<div class="stencil" style="font-size:64px">{E(sp['b'])}</div></div>
 </div>
 <div class="gr" style="font-size:44px;margin-top:30px;color:#ddd">{E(sp.get('sub',''))}</div>
</div>{credit(sp)}</div>'''
    an = [f"tl.fromTo('#{sid} .kb',{{scale:1.15}},{{scale:1.03,duration:{dur},ease:'none'}},{t0:.2f});",
          f"tl.from('#{sid} .sc',{{scale:0.6,opacity:0,duration:0.9,ease:S}},{at:.2f});"]
    return h, an


def s_grid(sid, sp, t0, dur, c):
    tiles = ''; an = []
    for k, t in enumerate(sp['tiles']):
        x = (k % 2) * 962; y = (k // 2) * 542
        tiles += f'<div class="full tl{k}" style="left:{x}px;top:{y}px;width:958px;height:538px"><img src="assets/{t["img"]}" class="kb"><div class="stencil" style="position:absolute;left:30px;bottom:14px;font-size:{t.get("fs",120)}px">{E(t["label"])}</div></div>'
        li = t.get('line'); at = c['lines'][li]['t'] if li is not None else t0 + 0.2 + k * 0.45
        an.append(f"tl.from('#{sid} .tl{k}',{{opacity:0,scale:1.06,duration:0.8,ease:S}},{at:.2f});")
    an.append(f"tl.fromTo('#{sid} .kb',{{scale:1.12}},{{scale:1.02,duration:{dur},ease:'none'}},{t0:.2f});")
    return f'<div class="full" style="background:var(--ink)">{tiles}{credit(sp)}</div>', an


def s_clock(sid, sp, t0, dur, c):
    """Unfinished countdown: one big number per spoken line, freezes on the last with a stamp."""
    vals = sp['vals']; nums = ''; an = []
    for k, v in enumerate(vals):
        nums += f'<div class="cnum n{k}" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0"><div class="stencil" style="font-size:{sp.get('fs',520)}px;color:var(--paper);text-shadow:0 14px 0 #000">{E(str(v))}</div></div>'
        at = c['lines'][k]['t'] if k < len(c['lines']) else t0 + k
        an.append(f"tl.set('#{sid} .n{k}',{{opacity:1}},{at:.2f});tl.fromTo('#{sid} .n{k} .stencil',{{scale:1.12}},{{scale:1,duration:0.45,ease:S}},{at:.2f});")
        if k < len(vals) - 1:
            nx = c['lines'][k+1]['t'] if k + 1 < len(c['lines']) else at + 1
            an.append(f"tl.set('#{sid} .n{k}',{{opacity:0}},{nx:.2f});")
    last = c['lines'][-1]['t'] + c['lines'][-1]['d'] + 0.15
    bg = f'<div class="full"><img class="kb bw" src="assets/{sp["img"]}" style="opacity:{sp.get("imgop",.32)}"></div>' if sp.get('img') else ''
    h = f'''<div class="full" style="background:var(--ink)">{bg}<div class="shade"></div>
<div style="position:absolute;left:0;right:0;top:150px;text-align:center"><div class="kick" style="font-size:40px;background:var(--ink);display:inline-block;padding:6px 18px">{E(sp['kicker'])}</div></div>
{nums}<div class="frz stamp" style="left:50%;top:640px;transform:translateX(-50%) rotate(-6deg);opacity:0;white-space:nowrap">{E(sp['stamp'])}</div>
<div class="cbar" style="position:absolute;left:360px;right:360px;bottom:250px;height:14px;background:rgba(244,236,216,.25)"><div class="cfill" style="height:100%;background:var(--red);transform-origin:0 50%"></div></div>{credit(sp)}</div>'''
    first = c['lines'][0]['t']
    an.append(f"tl.fromTo('#{sid} .cfill',{{scaleX:1}},{{scaleX:{sp.get('stopat',0.3)},duration:{max(0.5,last-first):.2f},ease:'none'}},{first:.2f});")
    an.append(f"tl.fromTo('#{sid} .kb',{{scale:1.08}},{{scale:1.2,duration:{dur},ease:'none'}},{t0:.2f});")
    an.append(f"tl.to('#{sid} .frz',{{opacity:1,duration:0.6,ease:S}},{last:.2f});")
    return h, an


SCENE = {'photo': s_photo, 'paper': s_paper, 'chapter': s_chapter, 'map': s_map, 'score': s_score, 'grid': s_grid, 'clock': s_clock, 'pitch': s_pitch}
SCENE.update(DEVICES)


def o_link(ov):
    return f'''<div class="ovb" style="position:absolute;right:70px;bottom:200px;width:660px;background:var(--paper);border:5px solid var(--ink);box-shadow:10px 10px 0 var(--red);padding:20px 24px;box-sizing:border-box">
<div style="font-family:Courier;font-size:22px;letter-spacing:3px;color:var(--red)">{E(ov['kicker'])}</div>
<div class="stencil" style="font-size:54px;color:var(--ink);margin-top:6px">{E(ov['title'])}</div>
<div style="font-family:Courier;font-size:24px;color:var(--ink);margin-top:6px">{E(ov['text'])}</div></div>'''


def o_sub(ov):
    return f'''<div class="ovb" style="position:absolute;left:90px;bottom:200px;display:flex;align-items:center;gap:22px;background:var(--ink);border:4px solid var(--paper);padding:16px 26px">
<div style="background:var(--red);color:#fff;font-family:Anton;font-size:44px;padding:4px 22px">SUBSCRIBE</div>
<div style="font-family:Courier;font-size:28px;color:var(--paper)">{E(ov.get('text','New episode every night · 21:00 Athens'))}</div></div>'''


def o_share(ov):
    return f'''<div class="ovb" style="position:absolute;left:90px;bottom:200px;width:760px;background:var(--red);border:5px solid var(--ink);box-shadow:10px 10px 0 var(--ink);padding:20px 26px;box-sizing:border-box">
<div style="font-family:Courier;font-size:24px;letter-spacing:4px;color:var(--on-accent)">SHARE · {E(ov['kicker'])}</div>
<div class="stencil" style="font-size:58px;color:var(--on-accent);margin-top:6px">{E(ov['title'])}</div>
<div style="font-family:Courier;font-size:24px;color:var(--on-accent);margin-top:8px">{E(ov['text'])}</div></div>'''


OVERLAY = {'link': o_link, 'sub': o_sub, 'share': o_share}

TEMPLATE = '''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Anton;src:url(assets/fonts/anton-latin-400-normal.woff2);unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2190-21FF}
@font-face{font-family:Anton;src:url(assets/fonts/anton-latin-ext-400-normal.woff2);unicode-range:U+0100-024F,U+1E00-1EFF}
@font-face{font-family:Courier;src:url(assets/fonts/courier-prime-latin-ext-700-normal.woff2);unicode-range:U+0100-024F}
@font-face{font-family:Archivo;src:url(assets/fonts/archivo-latin-ext-800-normal.woff2);unicode-range:U+0100-024F}
@font-face{font-family:FiraGr;src:url(assets/fonts/fira-sans-extra-condensed-greek-900-normal.woff2)}
@font-face{font-family:Courier;src:url(assets/fonts/courier-prime-latin-700-normal.woff2)}
@font-face{font-family:Archivo;src:url(assets/fonts/archivo-latin-800-normal.woff2)}
:root{--paper:#F4ECD8;--ink:#141414;--red:#C8102E;--green:#0B7A3B;--gold:#E8B300}
body{margin:0;background:#000}
#root{position:relative;width:1920px;height:1080px;overflow:hidden;background:#0c0c0c;font-family:Archivo,sans-serif}
.clip{position:absolute;inset:0}
.full{position:absolute;inset:0;overflow:hidden}
.full img{position:absolute;width:100%;height:100%;object-fit:cover}
.bw{filter:grayscale(1) contrast(1.1)}
.paper{background-image:radial-gradient(rgba(0,0,0,.07) 1px,transparent 1.4px);background-size:9px 9px}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,0) 38%,rgba(0,0,0,0) 55%,rgba(0,0,0,.72))}
.stencil{font-family:Anton;text-transform:uppercase;line-height:.92;color:var(--paper)}
.gr{font-family:FiraGr,Archivo;letter-spacing:1px}
.ptag{position:absolute}
.full img.cr{position:static;width:170px;height:170px;object-fit:contain}
.kick{font-family:Courier;font-size:28px;letter-spacing:5px;color:var(--gold);margin-bottom:8px}
.ptag .kick{background:rgba(12,12,12,.7);display:inline-block;padding:4px 10px}
.stamp{position:absolute;border:8px solid var(--red);color:var(--red);font-family:Anton;font-size:96px;padding:2px 28px;background:rgba(244,236,216,.94)}
.credit{position:absolute;right:30px;bottom:150px;font-family:Courier;font-size:17px;color:rgba(244,236,216,.9);background:rgba(0,0,0,.5);padding:3px 9px}
.chip{position:absolute;font-family:Courier;font-size:20px;letter-spacing:2px;color:#fff;background:rgba(12,12,12,.72);padding:4px 10px}
.maptitle{position:absolute;left:90px;top:130px}
.maptitle .kick{background:var(--ink);display:inline-block;padding:4px 10px}
.row{margin-bottom:18px}
.cdb{font-family:Anton;font-size:40px;width:70px;height:62px;line-height:62px;text-align:center;background:rgba(12,12,12,.72);color:#fff;border:3px solid rgba(244,236,216,.6)}
#cd1{background:var(--paper);color:var(--red);border-color:var(--red)}
.recon{position:absolute;right:40px;top:190px;font-family:Courier;font-size:24px;letter-spacing:3px;color:var(--ink);border:3px solid var(--ink);padding:6px 12px;background:rgba(244,236,216,.92)}
.cap{position:absolute;left:0;right:0;bottom:56px;text-align:center;font-family:Archivo;font-size:40px;line-height:1.25;color:#fff;padding:0 220px}
.cap span.k{background:rgba(12,12,12,.8);padding:6px 18px;box-decoration-break:clone;-webkit-box-decoration-break:clone}
</style></head><body>
<div id="root" data-composition-id="main" data-width="1920" data-height="1080" data-duration="%TOTAL%" data-start="0">
%CLIPS%
%CHROME%
<div id="caps" class="clip" data-start="0" data-duration="%TOTAL%" data-track-index="10" data-track-kind="captions" style="z-index:500">
%CAPS%
</div>
<audio id="vo" src="assets/vo.wav" data-start="0" data-duration="%VODUR%" data-track-index="11"></audio>
<script src="assets/gsap.min.js"></script>
<script>
const tl=gsap.timeline({paused:true});const E='sine.inOut',S='power2.out';
%TL%
window.__timelines=window.__timelines||{};window.__timelines['main']=tl;
</script></div></body></html>'''
