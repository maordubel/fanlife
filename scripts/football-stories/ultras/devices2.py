"""Directors'-room devices (21.12.2026): split (two clocks), object (ticket / an object photo), quote (typewriter),
rewind (tape back), verdict (case card), number (a hero number that builds). All take the usual (sid, sp, t0, dur, c)
and return (html, [timeline lines]). Every word and number printed comes from the spec, which comes from the script."""
import html, json

E = html.escape
S, EASE = 'power2.out', 'sine.inOut'


def _at(c, li, t0, off=0.0):
    return (c['lines'][li]['t'] if li is not None and li < len(c['lines']) else t0 + 0.5) + off


def s_split(sid, sp, t0, dur, c):
    """Two frames side by side (or one above the other on a phone cut): A | B, each with its year and caption.
    sp: a={img,year,label}, b={...}, at_b (line where B arrives), rhyme (line where the seam closes into one picture)."""
    A, B = sp['a'], sp['b']

    def half(k, d, x):
        return (f'<div class="full sh{k}" style="left:{x}px;width:960px"><img class="kb" src="assets/{d["img"]}" style="object-position:{d.get("pos","50% 50%")}">'
                f'<div class="shade"></div><div style="position:absolute;left:50px;bottom:200px"><div class="kick" style="background:var(--ink);display:inline-block;padding:4px 10px">{E(d.get("label",""))}</div>'
                f'<div class="stencil" style="font-size:150px">{E(str(d["year"]))}</div></div></div>')
    h = (f'<div class="full" style="background:var(--ink)">{half("a", A, 0)}{half("b", B, 960)}'
         f'<div class="seam" style="position:absolute;left:954px;top:0;width:12px;height:1080px;background:var(--red)"></div></div>')
    an = [f"tl.fromTo('#{sid} .sha',{{xPercent:-30,opacity:0}},{{xPercent:0,opacity:1,duration:0.8,ease:S}},{t0 + 0.1:.2f});",
          f"tl.fromTo('#{sid} .shb',{{xPercent:30,opacity:0}},{{xPercent:0,opacity:1,duration:0.8,ease:S}},{_at(c, sp.get('at_b', 1), t0):.2f});",
          f"tl.from('#{sid} .seam',{{scaleY:0,duration:0.7,ease:S}},{_at(c, sp.get('at_b', 1), t0) + 0.2:.2f});",
          f"tl.fromTo('#{sid} .kb',{{scale:1.12}},{{scale:1.02,duration:{dur},ease:'none'}},{t0:.2f});"]
    if sp.get('rhyme') is not None:
        r = _at(c, sp['rhyme'], t0)
        an.append(f"tl.to('#{sid} .seam',{{scaleY:0,duration:0.6,ease:EASE}},{r:.2f});tl.to('#{sid} .sha',{{opacity:0.0,duration:0.9,ease:EASE}},{r:.2f});tl.to('#{sid} .shb',{{left:0,width:1920,duration:0.9,ease:EASE}},{r:.2f});")
    return h, an


def s_object(sid, sp, t0, dur, c):
    """The object that saw it. kind 'ticket' draws a ticket from sourced fields; kind 'photo' shows an object photo
    on paper with a hand-drawn label. Returns on every appearance with the same id so it reads as one object."""
    if sp.get('kind') == 'ticket':
        f = sp['fields']
        obj = (f'<div class="obj" style="position:absolute;left:460px;top:250px;width:1000px;height:440px;background:var(--paper);border:4px solid var(--ink);'
               f'box-shadow:18px 18px 0 rgba(0,0,0,.45);display:flex;font-family:Courier;color:var(--ink)">'
               f'<div style="flex:1;padding:34px 40px;border-right:4px dashed var(--ink)"><div style="font-size:26px;letter-spacing:4px;color:var(--red)">{E(f.get("top",""))}</div>'
               f'<div class="stencil" style="font-size:96px;color:var(--ink);margin:14px 0">{E(f["match"])}</div>'
               f'<div style="font-size:32px">{E(f.get("ground",""))}</div><div style="font-size:32px;margin-top:6px">{E(f.get("date",""))}</div></div>'
               f'<div style="width:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">'
               f'<div style="font-size:22px;letter-spacing:3px">{E(f.get("stub_label","ENTRANCE"))}</div><div class="stencil" style="font-size:110px;color:var(--red)">{E(f.get("stub",""))}</div></div></div>')
    else:
        obj = (f'<div class="obj" style="position:absolute;left:560px;top:170px;width:800px;height:600px;background:var(--paper);padding:22px;box-shadow:18px 18px 0 rgba(0,0,0,.45)">'
               f'<img src="assets/{sp["img"]}" style="width:100%;height:100%;object-fit:contain;position:static"></div>')
    lab = f'<div class="olab stencil" style="position:absolute;left:0;right:0;top:{sp.get("labtop",760)}px;text-align:center"><span style="font-size:72px;color:var(--paper);background:var(--ink);padding:4px 26px">{E(sp.get("label",""))}</span></div>' if sp.get('label') else ''
    bg = f'<div class="full"><img class="kb" src="assets/{sp["bg"]}" style="opacity:.28"></div>' if sp.get('bg') else ''
    h = f'<div class="full" style="background:var(--ink)">{bg}{obj}{lab}{_credit(sp)}</div>'
    an = [f"tl.fromTo('#{sid} .obj',{{y:60,rotation:{sp.get('rot',-3)},opacity:0}},{{y:0,rotation:{sp.get('rot2',-1)},opacity:1,duration:1.0,ease:S}},{t0 + 0.2:.2f});",
          f"tl.fromTo('#{sid} .obj',{{scale:1}},{{scale:1.06,duration:{dur},ease:'none'}},{t0:.2f});"]
    if lab:
        an.append(f"tl.from('#{sid} .olab',{{opacity:0,y:20,duration:0.7,ease:S}},{_at(c, sp.get('lab_line', 0), t0, 0.4):.2f});")
    return h, an


def s_quote(sid, sp, t0, dur, c):
    """A sourced quote typed out letter by letter, timed to the spoken line, then signed."""
    q = sp['text']; who = sp.get('who', ''); li = sp.get('line', 0)
    a = _at(c, li, t0); d = c['lines'][li]['d'] if li < len(c['lines']) else 3
    chars = ''.join(f'<span class="ch" style="opacity:0">{E(ch)}</span>' for ch in q)
    h = (f'<div class="full paper" style="background-color:var(--paper)"><div style="position:absolute;left:220px;right:220px;top:{sp.get("top",260)}px;color:var(--ink)">'
         f'<div class="stencil" style="font-size:200px;color:var(--red);line-height:.6;height:90px">“</div>'
         f'<div class="qt" style="font-family:Courier;font-size:{sp.get("fs",64)}px;line-height:1.3">{chars}</div>'
         f'<div class="qw" style="font-family:Courier;font-size:30px;letter-spacing:3px;margin-top:30px;color:var(--red)">— {E(who)}</div></div>{_credit(sp)}</div>')
    an = [f"tl.to('#{sid} .ch',{{opacity:1,duration:0.01,stagger:{max(0.012, min(0.06, d * 0.9 / max(1, len(q)))):.3f}}},{a:.2f});",
          f"tl.from('#{sid} .qw',{{opacity:0,x:-20,duration:0.6,ease:S}},{a + d:.2f});"]
    return h, an


def s_rewind(sid, sp, t0, dur, c):
    """Tape goes back: a timecode/clock counting backwards from `from` to `to` with tape lines; ends on the label."""
    fr, to = sp['from'], sp['to']; unit = sp.get('unit', "'")
    bg = f'<div class="full"><img class="kb" src="assets/{sp["img"]}" style="opacity:.5"></div>' if sp.get('img') else ''
    h = (f'<div class="full" style="background:#05070a">{bg}<div class="full" style="background:repeating-linear-gradient(0deg,rgba(255,255,255,.06) 0 2px,transparent 2px 6px)"></div>'
         f'<div class="rwl" style="position:absolute;left:0;right:0;top:0;height:60px;background:rgba(255,255,255,.12)"></div>'
         f'<div style="position:absolute;left:90px;top:160px;font-family:Courier;font-size:46px;color:#fff;letter-spacing:4px">◀◀ {E(sp.get("label","REWIND"))}</div>'
         f'<div style="position:absolute;left:0;right:0;top:330px;text-align:center"><span class="rwn stencil" style="font-size:380px;color:#fff">{E(str(fr))}{E(unit)}</span></div>'
         f'<div class="rwt stencil" style="position:absolute;left:0;right:0;top:780px;text-align:center;font-size:80px;color:var(--paper);opacity:0">{E(sp.get("title",""))}</div>{_credit(sp)}</div>')
    run = sp.get('run', 2.2)
    an = [f"(function(){{var o={{v:{fr}}};tl.to(o,{{v:{to},duration:{run},ease:'power2.in',onUpdate:function(){{var e=document.querySelector('#{sid} .rwn');if(e)e.textContent=Math.round(o.v)+{json.dumps(unit)};}}}},{t0 + 0.3:.2f});}})();",
          f"tl.fromTo('#{sid} .rwl',{{y:-60}},{{y:1080,duration:0.5,repeat:{max(1, int(run / 0.5))},ease:'none'}},{t0 + 0.3:.2f});",
          f"tl.to('#{sid} .rwt',{{opacity:1,duration:0.6,ease:S}},{t0 + 0.4 + run:.2f});"]
    return h, an


def s_verdict(sid, sp, t0, dur, c):
    """Case card: rows FOR and AGAINST appear on their lines; the verdict stamp lands on its line."""
    rows = ''; an = []
    for side, x in (('for', 140), ('against', 1000)):
        items = sp.get(side, [])
        rows += f'<div style="position:absolute;left:{x}px;top:260px;width:780px"><div class="kick" style="color:var(--red)">{E(sp.get(side + "_label", side.upper()))}</div>'
        for k, (txt, li) in enumerate(items):
            rows += f'<div class="vr v{side}{k}" style="font-family:Courier;font-size:38px;color:var(--ink);border-top:3px solid var(--ink);padding:14px 0">{E(txt)}</div>'
            an.append(f"tl.from('#{sid} .v{side}{k}',{{opacity:0,x:-24,duration:0.6,ease:S}},{_at(c, li, t0):.2f});")
        rows += '</div>'
    st = f'<div class="vst stamp" style="left:50%;top:740px;transform:translateX(-50%) rotate(-5deg);white-space:nowrap">{E(sp["stamp"])}</div>' if sp.get('stamp') else ''
    if st:
        an.append(f"tl.from('#{sid} .vst',{{opacity:0,scale:1.4,duration:0.7,ease:S}},{_at(c, sp.get('stamp_line', -1), t0):.2f});")
    title = f'<div class="stencil" style="position:absolute;left:140px;top:140px;font-size:90px;color:var(--ink)">{E(sp.get("title",""))}</div>'
    return f'<div class="full paper" style="background-color:var(--paper)">{title}{rows}{st}</div>', an


def s_number(sid, sp, t0, dur, c):
    """One number is the hero: it builds from `from` to `value` on its line and holds, with a label under it."""
    v = sp['value']; fr = sp.get('from', 0); li = sp.get('line', 0); a = _at(c, li, t0)
    bg = 'var(--red)' if sp.get('flood') else 'var(--ink)'
    fg = 'var(--on-accent)' if sp.get('flood') else 'var(--paper)'
    h = (f'<div class="full" style="background:{bg}"><div style="position:absolute;left:0;right:0;top:{sp.get("top",170)}px;text-align:center">'
         f'<div class="kick" style="color:{fg};font-size:34px">{E(sp.get("kicker",""))}</div>'
         f'<div class="nv stencil" style="font-size:{sp.get("fs",460)}px;color:{fg}">{E(sp.get("prefix",""))}{fr}{E(sp.get("suffix",""))}</div>'
         f'<div class="nl stencil" style="font-size:80px;color:{fg};opacity:0">{E(sp.get("label",""))}</div></div>{_credit(sp)}</div>')
    run = sp.get('run', 1.6)
    an = [f"(function(){{var o={{v:{fr}}};tl.to(o,{{v:{v},duration:{run},ease:'power1.out',onUpdate:function(){{var e=document.querySelector('#{sid} .nv');if(e)e.textContent={json.dumps(sp.get('prefix',''))}+Math.round(o.v).toLocaleString('en-GB')+{json.dumps(sp.get('suffix',''))};}}}},{a:.2f});}})();",
          f"tl.to('#{sid} .nl',{{opacity:1,duration:0.6,ease:S}},{a + run:.2f});",
          f"tl.fromTo('#{sid} .nv',{{scale:0.92}},{{scale:1.0,duration:{dur},ease:'none'}},{t0:.2f});"]
    return h, an


def _credit(sp):
    return f'<div class="credit" data-layout-ignore>{E(sp["credit"])}</div>' if sp.get('credit') else ''


def _bg(sid, sp, t0, dur):
    """A background that moves: a rendered clip (its last frame held underneath) or a still with a slow push."""
    if sp.get('clip'):
        cl = min(dur, sp.get('clip_s', 3.2))
        return (f'<div class="full"><img class="kb" src="assets/{sp["img"]}"></div>'
                f'<div class="full vw"><video class="clip" id="{sid}_v" src="assets/{sp["clip"]}" muted playsinline '
                f'data-start="{t0:.2f}" data-duration="{cl:.2f}" style="width:1920px;height:1080px;object-fit:cover"></video></div>',
                [f"tl.fromTo('#{sid} .vw',{{scale:1.0}},{{scale:1.06,duration:{dur},ease:'none'}},{t0:.2f});",
                 f"tl.fromTo('#{sid} .kb',{{scale:1.0}},{{scale:1.06,duration:{dur},ease:'none'}},{t0:.2f});"])
    return (f'<div class="full"><img class="kb" src="assets/{sp["img"]}" style="object-position:{sp.get("pos","50% 50%")}"></div>',
            [f"tl.fromTo('#{sid} .kb',{{scale:1.04}},{{scale:1.16,duration:{dur},ease:'none'}},{t0:.2f});"])


def s_film(sid, sp, t0, dur, c):
    """A paper-theatre clip (or still) with the line's name over it — the moving counterpart of photo."""
    bg, an = _bg(sid, sp, t0, dur)
    tag = ''
    if sp.get('title'):
        tag = (f'<div class="ptag" style="{sp.get("tagpos", "left:90px;top:200px")}"><div class="kick">{E(sp.get("kicker", ""))}</div>'
               f'<div class="stencil" style="font-size:{sp.get("size", 160)}px">{sp["title"]}</div></div>')
        an.append(f"tl.from('#{sid} .ptag',{{x:-60,opacity:0,duration:0.8,ease:S}},{t0 + 0.4:.2f});")
    cr = f'<div class="credit" data-layout-ignore>{E(sp["credit"])}</div>' if sp.get('credit') else ''
    return bg + '<div class="shade"></div>' + tag + cr, an


def s_card(sid, sp, t0, dur, c):
    """The owner's own graphic for this scene (owner, 22.12.2026: every picture he supplies appears). It opens the
    scene full frame, then lifts off as a printed card — tilted, shadowed, drifting — over the scene's moving picture,
    so his card and the animation share the frame instead of taking turns."""
    bg, an = _bg(sid, sp, t0, dur)
    lift = t0 + sp.get('hold', 1.6)
    card = (f'<div class="full ocard" style="transform-origin:{sp.get("origin", "86% 78%")}">'
            f'<img src="assets/{sp["card"]}" style="width:1920px;height:1080px;display:block;box-shadow:0 30px 80px rgba(0,0,0,.55)">'
            f'<div style="position:absolute;inset:0;border:10px solid var(--paper)"></div></div>')
    cr = f'<div class="credit" data-layout-ignore>{E(sp["credit"])}</div>' if sp.get('credit') else ''
    an += [f"tl.fromTo('#{sid} .ocard',{{scale:1.08,opacity:0}},{{scale:1.0,opacity:1,duration:0.5,ease:S}},{t0:.2f});",
           f"tl.to('#{sid} .ocard',{{scale:0.36,rotation:{sp.get('rot', -4)},x:{sp.get('dx', 30)},y:{sp.get('dy', -20)},duration:1.1,ease:'power3.inOut'}},{lift:.2f});",
           f"tl.to('#{sid} .ocard',{{y:'-=18',rotation:'+=1.5',duration:{max(1.0, dur - (lift - t0) - 1.1):.2f},ease:'sine.inOut'}},{lift + 1.1:.2f});"]
    return bg + '<div class="shade" style="opacity:.6"></div>' + card + cr, an


DEVICES = {'film': s_film, 'card': s_card, 'split': s_split, 'object': s_object, 'quote': s_quote, 'rewind': s_rewind, 'verdict': s_verdict, 'number': s_number}
