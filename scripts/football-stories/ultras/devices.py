"""Story-film devices (20.12.2026): paper pitch reconstruction, torn paper band, live score bug."""
import html

E = html.escape
M = 17.6                                # px per metre
PX = lambda x: 1110 + x * M              # metres from the goal's centre line -> px
PY = lambda y: 280 + y * M              # metres out from the goal line -> px
EASE = 'sine.inOut'; OUT = 'power2.out'


def _pt(p):
    return f'{PX(p[0]):.0f},{PY(p[1]):.0f}'


def s_pitch(sid, sp, t0, dur, c):
    """Half pitch on paper, goal at the top. steps: dicts with at (line index), off (s),
    kind in path | dot | ring | tag | net. Always labelled RECONSTRUCTION: it draws what the narration says."""
    g = '#2b2b2b'
    lines = (f'<rect x="{PX(-34)}" y="{PY(0)}" width="{68*M}" height="{52*M}" fill="none" stroke="{g}" stroke-width="5"/>'
             f'<rect x="{PX(-20.15)}" y="{PY(0)}" width="{40.3*M}" height="{16.5*M}" fill="none" stroke="{g}" stroke-width="5"/>'
             f'<rect x="{PX(-9.16)}" y="{PY(0)}" width="{18.32*M}" height="{5.5*M}" fill="none" stroke="{g}" stroke-width="5"/>'
             f'<path d="M{PX(-7.3)},{PY(16.5)} A{9.15*M},{9.15*M} 0 0 0 {PX(7.3)},{PY(16.5)}" fill="none" stroke="{g}" stroke-width="5"/>'
             f'<circle cx="{PX(0)}" cy="{PY(11)}" r="7" fill="{g}"/>'
             f'<rect class="goal" x="{PX(-3.66)}" y="{PY(0)-46}" width="{7.32*M}" height="46" fill="url(#net_{sid})" stroke="{g}" stroke-width="6"/>')
    items = []; an = []
    for k, st in enumerate(sp['steps']):
        li = st.get('at')
        at = (c['lines'][li]['t'] if li is not None and li < len(c['lines']) else t0 + 0.5) + st.get('off', 0)
        col = st.get('col', 'var(--red)'); kind = st['kind']; cls = f's{k}'
        if kind == 'path':
            pts = st['pts']
            d = f'M{_pt(pts[0])} Q{_pt(pts[1])} {_pt(pts[2])}' if st.get('curve') and len(pts) == 3 else 'M' + ' L'.join(_pt(q) for q in pts)
            L = sum(((PX(pts[i+1][0]) - PX(pts[i][0])) ** 2 + (PY(pts[i+1][1]) - PY(pts[i][1])) ** 2) ** .5 for i in range(len(pts) - 1)) * 1.3
            dd = st.get('dur', 1.2)
            items.append(f'<path class="{cls}" d="{d}" fill="none" style="stroke:{col}" stroke-width="{st.get("w", 12)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="{L:.0f}" stroke-dashoffset="{L:.0f}"/>')
            an.append(f"tl.to('#{sid} .{cls}',{{strokeDashoffset:0,duration:{dd},ease:'power1.inOut'}},{at:.2f});")
            if st.get('ball', True):
                items.append(f'<circle class="{cls}b" cx="{PX(pts[-1][0]):.0f}" cy="{PY(pts[-1][1]):.0f}" r="14" fill="#fff" stroke="{g}" stroke-width="5" opacity="0"/>')
                an.append(f"tl.to('#{sid} .{cls}b',{{opacity:1,duration:0.3}},{at + dd - 0.15:.2f});")
        elif kind == 'dot':
            x, y = st['p']; lab = st.get('label', ''); r = st.get('side', 'r') == 'r'
            items.append(f'<g class="{cls}"><circle cx="{PX(x):.0f}" cy="{PY(y):.0f}" r="{st.get("r", 26)}" style="fill:{col}" stroke="#141414" stroke-width="5"/>'
                         f'<text x="{PX(x) + (40 if r else -40):.0f}" y="{PY(y) + 17:.0f}" text-anchor="{"start" if r else "end"}" font-family="Anton" font-size="{st.get("fs", 50)}" fill="#141414">{E(lab)}</text></g>')
            an.append(f"tl.from('#{sid} .{cls}',{{opacity:0,duration:0.6,ease:'{OUT}'}},{at:.2f});")
        elif kind == 'ring':
            x, y = st['p']
            items.append(f'<circle class="{cls}" cx="{PX(x):.0f}" cy="{PY(y):.0f}" r="70" fill="none" style="stroke:{col}" stroke-width="10"/>')
            an.append(f"tl.from('#{sid} .{cls}',{{opacity:0,scale:1.8,svgOrigin:'{PX(x):.0f} {PY(y):.0f}',duration:0.7,ease:'{OUT}'}},{at:.2f});")
        elif kind == 'net':
            an.append(f"tl.to('#{sid} .goal',{{fill:'{col}',duration:0.35,ease:'{OUT}'}},{at:.2f});")
        elif kind == 'tag':
            x, y = st['p']; w = int(len(st['text']) * 31 + 44)
            items.append(f'<g class="{cls}"><rect x="{PX(x) - 12:.0f}" y="{PY(y) - 64:.0f}" width="{w}" height="84" style="fill:{col}"/>'
                         f'<text x="{PX(x) + 10:.0f}" y="{PY(y):.0f}" font-family="Anton" font-size="62" fill="#fff">{E(st["text"])}</text></g>')
            an.append(f"tl.from('#{sid} .{cls}',{{opacity:0,x:-30,duration:0.6,ease:'{OUT}'}},{at:.2f});")
    title = f'<div class="stencil" style="font-size:{sp.get("size", 110)}px;color:var(--ink)">{sp["title"]}</div>' if sp.get('title') else ''
    h = (f'<div class="full paper" style="background-color:var(--paper)"><svg width="1920" height="1080" style="position:absolute;inset:0">'
         f'<defs><pattern id="net_{sid}" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 0L12 12M12 0L0 12" stroke="#777" stroke-width="1.5"/></pattern></defs>'
         f'<g class="pcam">{lines}{"".join(items)}</g></svg>'
         f'<div class="ptl" style="position:absolute;left:60px;top:250px;max-width:470px"><div class="kick" style="color:var(--red)">{E(sp.get("kicker", ""))}</div>{title}</div>'
         f'<div class="recon">RECONSTRUCTION · NOT MATCH FOOTAGE</div></div>')
    z = sp.get('zoom', 1.1); fx, fy = sp.get('focus', (0, 12))
    an.insert(0, f"tl.fromTo('#{sid} .pcam',{{scale:1,svgOrigin:'{PX(fx):.0f} {PY(fy):.0f}'}},{{scale:{z},svgOrigin:'{PX(fx):.0f} {PY(fy):.0f}',duration:{dur},ease:'{EASE}'}},{t0:.2f});")
    an.append(f"tl.from('#{sid} .ptl',{{x:-50,opacity:0,duration:0.8,ease:'{OUT}'}},{t0 + 0.3:.2f});")
    return h, an


TEAR = ('polygon(0% 8%,4% 0%,9% 6%,15% 1%,21% 7%,28% 2%,34% 9%,41% 3%,47% 8%,53% 1%,60% 7%,66% 2%,72% 9%,79% 3%,85% 8%,91% 1%,'
        '96% 7%,100% 3%,100% 93%,95% 100%,89% 94%,83% 99%,77% 92%,70% 98%,64% 93%,58% 100%,51% 94%,45% 99%,38% 92%,32% 98%,26% 93%,'
        '19% 100%,13% 94%,7% 99%,0% 92%)')


def bug_html(meta):
    """Live score bug under the logo: appears at the first event, updates on the spoken line. Never shows a score early."""
    b = meta.get('bug')
    if not b:
        return '', []
    h = (f'<div id="bug" style="position:absolute;left:36px;top:124px;display:flex;opacity:0;font-family:Anton;font-size:40px;line-height:54px;color:#fff">'
         f'<div style="background:var(--red);padding:0 16px">{E(b["a"])}</div>'
         f'<div id="bugsc" style="background:var(--paper);color:var(--ink);padding:0 18px;min-width:76px;text-align:center">0–0</div>'
         f'<div style="background:#141414;padding:0 16px">{E(b["b"])}</div>'
         f'<div id="bugmin" style="background:rgba(12,12,12,.72);padding:0 14px;font-family:Courier;font-size:30px"></div></div>')
    return h, b['events']
