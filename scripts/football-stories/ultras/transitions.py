"""Transitions and per-look chapter cards (directors' room, 21.12.2026).
Transitions come from the film's look, never the same one three times running, never a flash or a shake (rule 142)."""
import html

E = html.escape
XF = 0.8
S = 'power2.out'

TRANS = {
    'fade': lambda sid, t0: f"tl.fromTo('#{sid}',{{opacity:0}},{{opacity:1,duration:{XF},ease:E}},{t0:.2f});",
    'cut': lambda sid, t0: f"tl.fromTo('#{sid}',{{opacity:0}},{{opacity:1,duration:0.08,ease:'none'}},{t0 + 0.12:.2f});",
    'push': lambda sid, t0: f"tl.fromTo('#{sid}',{{opacity:0,xPercent:7}},{{opacity:1,xPercent:0,duration:0.65,ease:S}},{t0:.2f});",
    'slide': lambda sid, t0: f"tl.fromTo('#{sid}',{{opacity:1,yPercent:100}},{{yPercent:0,duration:0.6,ease:'power3.out'}},{t0:.2f});",
    'wipe': lambda sid, t0: f"tl.fromTo('#{sid}',{{opacity:1,clipPath:'inset(0% 0% 0% 100%)'}},{{clipPath:'inset(0% 0% 0% 0%)',duration:0.6,ease:'power2.inOut'}},{t0:.2f});",
    'iris': lambda sid, t0: f"tl.fromTo('#{sid}',{{opacity:1,clipPath:'circle(0% at 50% 50%)'}},{{clipPath:'circle(80% at 50% 50%)',duration:0.75,ease:'power2.inOut'}},{t0:.2f});",
}


def pick_trans(options, hist, kind):
    opts = [o for o in options if o != 'cut'] if kind == 'chapter' else list(options)
    opts = opts or list(options)
    k = len(hist)
    for j in range(len(opts)):
        o = opts[(k + j) % len(opts)]
        if hist[-2:] != [o, o]:
            return o
    return opts[0]


def _credit(sp):
    return f'<div class="credit" data-layout-ignore>{E(sp["credit"])}</div>' if sp.get('credit') else ''


def _ch_txt(sp, col='var(--ink)', sub='#3a3a3a', size=190):
    return (f'<div class="kick" style="color:var(--red)">CHAPTER {E(sp["n"])}</div>'
            f'<div class="stencil chT" style="font-size:{size}px;color:{col}">{E(sp["title"])}</div>'
            f'<div class="gr chG" style="font-size:60px;color:{sub}">{E(sp.get("local", ""))}</div>')


def ch_slate(sid, sp, t0, dur, c):
    h = (f'<div class="full" style="background:var(--ink)"><div class="full"><img class="kb" src="assets/{sp["img"]}" style="opacity:.4"></div>'
         f'<div class="band" style="position:absolute;left:0;top:300px;width:1920px;height:400px;background:rgba(12,21,34,.92);border-top:8px solid var(--red);border-bottom:8px solid var(--red)"></div>'
         f'<div style="position:absolute;left:140px;top:340px">{_ch_txt(sp, "var(--paper)", "#c8d2dc", 170)}</div>'
         f'<div style="position:absolute;right:120px;top:350px;font-family:Courier;font-size:40px;color:var(--paper);border:3px solid var(--paper);padding:8px 16px">CH {E(sp["n"])}</div>{_credit(sp)}</div>')
    an = [f"tl.fromTo('#{sid} .kb',{{scale:1.15}},{{scale:1.03,duration:{dur},ease:'none'}},{t0:.2f});",
          f"tl.from('#{sid} .band',{{scaleY:0,duration:0.5,ease:S}},{t0:.2f});",
          f"tl.from('#{sid} .chT',{{x:-80,opacity:0,duration:0.6,ease:S}},{t0 + 0.35:.2f});"]
    return h, an


def ch_tab(sid, sp, t0, dur, c):
    h = (f'<div class="full paper" style="background-color:var(--paper)">'
         f'<div class="tab" style="position:absolute;left:120px;top:250px;width:1680px;height:620px;background:#d9c38a;border-radius:0 24px 24px 24px;box-shadow:12px 12px 0 rgba(0,0,0,.25)">'
         f'<div style="position:absolute;left:0;top:-70px;width:420px;height:72px;background:#d9c38a;border-radius:18px 18px 0 0;font-family:Courier;font-size:30px;line-height:72px;padding-left:30px;color:var(--ink)">FILE {E(sp["n"])}</div>'
         f'<div style="position:absolute;left:80px;top:110px">{_ch_txt(sp)}</div>'
         f'<div class="tst stamp" style="right:90px;bottom:70px;font-size:60px;transform:rotate(-7deg)">{E(sp.get("stamp", "EVIDENCE"))}</div></div>{_credit(sp)}</div>')
    an = [f"tl.from('#{sid} .tab',{{y:120,opacity:0,duration:0.7,ease:S}},{t0:.2f});",
          f"tl.from('#{sid} .chT',{{opacity:0,duration:0.6,ease:S}},{t0 + 0.5:.2f});",
          f"tl.from('#{sid} .tst',{{opacity:0,scale:1.4,duration:0.5,ease:S}},{t0 + 1.0:.2f});"]
    return h, an


def ch_spray(sid, sp, t0, dur, c):
    h = (f'<div class="full" style="background:var(--ink)"><div class="full"><img class="kb" src="assets/{sp["img"]}" style="opacity:.45"></div><div class="shade"></div>'
         f'<div class="spr" style="position:absolute;left:120px;top:330px;clip-path:inset(0% 100% 0% 0%)">{_ch_txt(sp, "var(--paper)", "#ddd", 210)}</div>{_credit(sp)}</div>')
    an = [f"tl.fromTo('#{sid} .kb',{{scale:1.2}},{{scale:1.05,duration:{dur},ease:'none'}},{t0:.2f});",
          f"tl.to('#{sid} .spr',{{clipPath:'inset(0% 0% 0% 0%)',duration:1.1,ease:'power1.inOut'}},{t0 + 0.2:.2f});"]
    return h, an


def ch_block(sid, sp, t0, dur, c):
    h = (f'<div class="full" style="background:var(--paper)"><div class="blk" style="position:absolute;left:0;top:0;width:1920px;height:1080px;background:var(--red)"></div>'
         f'<div class="stencil bn" style="position:absolute;right:60px;top:40px;font-size:900px;line-height:.85;color:rgba(0,0,0,.12)">{E(sp["n"])}</div>'
         f'<div style="position:absolute;left:140px;top:330px">{_ch_txt(sp, "var(--on-accent)", "var(--on-accent)", 200)}</div></div>')
    an = [f"tl.fromTo('#{sid} .blk',{{clipPath:'inset(0% 100% 0% 0%)'}},{{clipPath:'inset(0% 0% 0% 0%)',duration:0.6,ease:'power2.inOut'}},{t0:.2f});",
          f"tl.from('#{sid} .bn',{{yPercent:20,opacity:0,duration:0.9,ease:S}},{t0 + 0.2:.2f});",
          f"tl.from('#{sid} .chT',{{y:50,opacity:0,duration:0.6,ease:S}},{t0 + 0.4:.2f});"]
    return h, an


def ch_sticker(sid, sp, t0, dur, c):
    h = (f'<div class="full paper" style="background-color:var(--paper)">'
         f'<div class="stk" style="position:absolute;left:260px;top:180px;width:1400px;height:720px;background:#fff;border-radius:36px;box-shadow:0 18px 0 rgba(0,0,0,.18);overflow:hidden">'
         f'<img src="assets/{sp["img"]}" style="position:absolute;right:0;top:0;width:640px;height:720px;object-fit:cover">'
         f'<div style="position:absolute;left:70px;top:160px;width:640px">{_ch_txt(sp, "var(--ink)", "#555", 150)}</div></div>{_credit(sp)}</div>')
    an = [f"tl.from('#{sid} .stk',{{scale:0.86,rotation:-3,opacity:0,duration:0.8,ease:S}},{t0:.2f});"]
    return h, an


CHAPTERS = {'slate': ch_slate, 'tab': ch_tab, 'spray': ch_spray, 'block': ch_block, 'sticker': ch_sticker}
