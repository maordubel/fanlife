"""ULTRAS FILES — native vertical Shorts (1080x1920). One HyperFrames page per short."""
import json, os, shutil, sys
from pathlib import Path
from PIL import Image

HF = Path('/home/claude/bi/hf/assets')
W, H = 1080, 1920

CSS = r"""
@font-face{font-family:Anton;src:url(assets/fonts/anton-latin-400-normal.woff2);unicode-range:U+0000-00FF,U+2000-206F,U+2190-21FF}
@font-face{font-family:Anton;src:url(assets/fonts/anton-latin-ext-400-normal.woff2);unicode-range:U+0100-024F}
@font-face{font-family:Arch;src:url(assets/fonts/archivo-latin-ext-800-normal.woff2);unicode-range:U+0100-024F}
@font-face{font-family:FiraGr;src:url(assets/fonts/fira-sans-extra-condensed-greek-900-normal.woff2)}
@font-face{font-family:Arch;src:url(assets/fonts/archivo-latin-800-normal.woff2)}
@font-face{font-family:Mono;src:url(assets/fonts/courier-prime-latin-700-normal.woff2)}
*{margin:0;padding:0;box-sizing:border-box}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;background:#0b0b0b;font-family:Anton,FiraGr,sans-serif;color:#f3eee4}
.scene{position:absolute;inset:0;overflow:hidden}
.ph{position:absolute;inset:-6%;background-size:cover;background-position:center;filter:grayscale(var(--g,0)) contrast(1.12) brightness(.78)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.72) 0%,rgba(0,0,0,.05) 30%,rgba(0,0,0,.1) 55%,rgba(0,0,0,.88) 100%)}
.grain{position:absolute;inset:0;opacity:.13;background-image:radial-gradient(#fff 1px,transparent 1px);background-size:3px 3px;mix-blend-mode:overlay;pointer-events:none}
.txt{position:absolute;left:70px;right:70px;bottom:330px}
.kick{display:inline-block;font-family:Mono,FiraGr,monospace;font-size:34px;letter-spacing:4px;background:var(--acc);color:#0b0b0b;padding:8px 16px;margin-bottom:22px}
.big{font-size:var(--bs,150px);line-height:.92;text-transform:uppercase;letter-spacing:1px;text-shadow:0 6px 0 rgba(0,0,0,.45)}
.big .ln{display:block;overflow:hidden}
.big .ln span{display:inline-block}
.small{font-family:Arch,FiraGr,sans-serif;font-size:44px;line-height:1.18;margin-top:26px;max-width:900px;text-shadow:0 2px 10px rgba(0,0,0,.8)}
.stamp{position:absolute;right:60px;top:300px;font-family:Mono,FiraGr,monospace;font-size:44px;color:var(--acc);border:6px solid var(--acc);padding:10px 22px;transform:rotate(-7deg);background:rgba(0,0,0,.35)}
.bars{position:absolute;top:70px;left:60px;right:60px;display:flex;gap:10px;z-index:20}
.bars i{flex:1;height:8px;background:rgba(255,255,255,.25);border-radius:4px;overflow:hidden;position:relative}
.bars i b{position:absolute;inset:0;background:#fff;transform-origin:left;transform:scaleX(0)}
.brand{position:absolute;top:110px;left:60px;z-index:20;display:flex;align-items:center;gap:18px;font-family:Mono,monospace;font-size:30px;letter-spacing:3px}
.brand img{width:74px;height:74px;border-radius:50%}
.brand em{font-style:normal;background:var(--acc);color:#0b0b0b;padding:4px 10px}
.credit{position:absolute;left:70px;right:70px;bottom:250px;font-family:Mono,monospace;font-size:20px;opacity:.6}
.end{position:absolute;inset:0;background:#0b0b0b;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.end .logo{width:240px;height:240px;border-radius:50%}
.end .t1{font-size:200px;line-height:.9;margin-top:40px;letter-spacing:4px}
.end .t2{font-family:Mono,FiraGr,monospace;font-size:40px;letter-spacing:3px;margin-top:24px;color:var(--acc)}
.end .sub{margin-top:70px;background:#e01e1e;color:#fff;font-family:Arch,sans-serif;font-size:58px;padding:26px 60px;border-radius:70px;letter-spacing:2px}
.end .site{margin-top:46px;font-family:Mono,monospace;font-size:34px;opacity:.85}
.end .hand{position:absolute;width:90px;height:90px;border-radius:50%;border:8px solid #fff;left:640px;top:1300px;opacity:0}
.tape{position:absolute;left:-40px;right:-40px;height:120px;background:var(--acc);color:#0b0b0b;font-size:64px;display:flex;align-items:center;justify-content:center;letter-spacing:6px;transform:rotate(-4deg)}
"""


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;')


def build(name, short, out_root='/home/claude/bi/vs'):
    out = Path(out_root) / name
    if out.exists():
        shutil.rmtree(out)
    (out / 'assets').mkdir(parents=True)
    shutil.copytree(HF / 'fonts', out / 'assets/fonts')
    shutil.copy(HF / 'gsap.min.js', out / 'assets/gsap.min.js')
    shutil.copy(HF / 'logo.png', out / 'assets/logo.png')
    acc = short.get('acc', '#e8c547')
    beats = short['beats']
    end_d = short.get('end', 4.0)
    total = round(sum(b['d'] for b in beats) + end_d, 2)
    html, tl = [], []
    t = 0.0
    for i, b in enumerate(beats):
        src = Path(b['img'])
        dst = f'assets/p{i}.jpg'
        im = Image.open(src).convert('RGB')
        im.thumbnail((2400, 2400))
        im.save(out / dst, quality=88)
        if b.get('count'):
            step = b.get('step', 1.0)
            lines = '<span class="ln" style="position:relative;height:1em">' + ''.join(f'<span class="cn" id="cn{i}_{k}" style="position:absolute;left:0;top:0;opacity:0">{esc(str(v))}</span>' for k, v in enumerate(b['count'])) + '</span>'
            for k in range(len(b['count'])):
                ct = b.get('ctimes') or [k2*step for k2 in range(len(b['count']))]
                tl.append(f"tl.set('#cn{i}_{k}',{{opacity:1}},{t+ct[k]:.2f});tl.fromTo('#cn{i}_{k}',{{scale:1.15}},{{scale:1,duration:.4,ease:'power3.out'}},{t+ct[k]:.2f});")
                if k < len(b['count'])-1:
                    tl.append(f"tl.set('#cn{i}_{k}',{{opacity:0}},{t+ct[k+1]:.2f});")
        else:
            lines = ''.join(f'<span class="ln"><span>{esc(l)}</span></span>' for l in b['big'])
        kick = f'<div class="kick">{esc(b["kick"])}</div><br>' if b.get('kick') else ''
        small = f'<div class="small">{esc(b["small"])}</div>' if b.get('small') else ''
        stamp = f'<div class="stamp" id="st{i}">{esc(b["stamp"])}</div>' if b.get('stamp') else ''
        cred = f'<div class="credit">{esc(b["credit"])}</div>' if b.get('credit') else ''
        g = 1 if b.get('bw') else 0
        pos = b.get('pos', 'center')
        html.append(f'''<div class="scene clip" id="s{i}" data-start="{t:.2f}" data-duration="{b['d']+0.5:.2f}" data-track-index="1" style="z-index:{10+i}">
  <div class="ph" id="ph{i}" style="background-image:url({dst});--g:{g};background-position:{pos}"></div><div class="shade"></div><div class="grain"></div>
  {stamp}<div class="txt" style="--bs:{b.get('bs',150)}px">{kick}<div class="big" id="bg{i}">{lines}</div>{small}</div>{cred}
</div>''')
        kb = b.get('kb', 'in')
        sx, ex = (1.0, 1.12) if kb == 'in' else (1.12, 1.0)
        tl.append(f"tl.fromTo('#ph{i}',{{scale:{sx},x:{b.get('dx',0)}}},{{scale:{ex},x:{-b.get('dx',0)},duration:{b['d']+0.4:.2f},ease:'none'}},{t:.2f});")
        if i == 0 and not b.get('count'):
            # the hook is on screen from frame 0; only a punch
            tl.append(f"tl.fromTo('#bg0',{{scale:1.08}},{{scale:1,duration:0.5,ease:'power3.out'}},0);")
        else:
            tl.append(f"tl.fromTo('#s{i}',{{opacity:0}},{{opacity:1,duration:0.35,ease:'power1.inOut'}},{t:.2f});")
            if not b.get('count'): tl.append(f"tl.from('#bg{i} .ln span',{{yPercent:105,duration:0.45,stagger:0.12,ease:'power3.out'}},{t+0.1:.2f});")
        tl.append(f"tl.from('#s{i} .small',{{opacity:0,y:20,duration:0.4}},{t+(0.5 if i==0 else 0.6):.2f});")
        if i: tl.append(f"tl.from('#s{i} .kick',{{opacity:0,y:20,duration:0.4}},{t+0.3:.2f});")
        if b.get('stamp'):
            sat = t + (b.get('stamp_at') if b.get('stamp_at') is not None else b['d']*0.45)
            tl.append(f"tl.from('#st{i}',{{scale:1.6,opacity:0,duration:0.35,ease:'back.out(2)'}},{sat:.2f});")
        t += b['d']
    # end card
    tape = short.get('tape', 'ULTRAS')
    html.append(f'''<div class="scene clip" id="end" data-start="{t:.2f}" data-duration="{end_d:.2f}" data-track-index="1" style="z-index:90">
 <div class="end"><img class="logo" src="assets/logo.png"><div class="t1" style="font-size:{short.get('t1fs',200)}px">{esc(short.get('t1','ULTRAS'))}</div><div class="t2">{esc(short['cta1'])}</div>
 <div class="sub" id="subb">{esc(short.get('subtxt','SUBSCRIBE'))}</div><div class="site">fanlife.dubelteam.com</div><div class="hand" id="hand"></div></div>
</div>''')
    tl.append(f"tl.fromTo('#end',{{opacity:0}},{{opacity:1,duration:0.3}},{t:.2f});")
    tl.append(f"tl.from('#end .logo',{{scale:.6,opacity:0,duration:.45,ease:'back.out(1.7)'}},{t+0.1:.2f});")
    tl.append(f"tl.from('#end .t1, #end .t2',{{y:40,opacity:0,duration:.4,stagger:.15}},{t+0.3:.2f});")
    tl.append(f"tl.from('#subb',{{scale:.5,opacity:0,duration:.4,ease:'back.out(2)'}},{t+0.9:.2f});")
    tl.append(f"tl.fromTo('#hand',{{opacity:0,x:120,y:120}},{{opacity:1,x:0,y:0,duration:.5}},{t+1.5:.2f});")
    tl.append(f"tl.to('#subb',{{scale:.92,background:'#333',duration:.12,yoyo:true,repeat:1}},{t+2.05:.2f});")
    tl.append(f"tl.to('#subb',{{scale:1.06,duration:.5,yoyo:true,repeat:1,ease:'sine.inOut'}},{t+2.4:.2f});")
    # progress bars (story style), brand
    nb = len(beats)
    bars = ''.join(f'<i><b id="pb{i}"></b></i>' for i in range(nb))
    t2 = 0.0
    for i, b in enumerate(beats):
        tl.append(f"tl.to('#pb{i}',{{scaleX:1,duration:{b['d']:.2f},ease:'none'}},{t2:.2f});")
        t2 += b['d']
    page = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div id="root" data-composition-id="main" data-width="{W}" data-height="{H}" data-start="0" data-duration="{total}" style="--acc:{acc}">
{''.join(html)}
<div class="clip" id="chrome" data-start="0" data-duration="{t:.2f}" data-track-index="2" style="position:absolute;inset:0;z-index:80;pointer-events:none">
 <div class="bars">{bars}</div>
 <div class="brand"><img src="assets/logo.png"><span>FANLIFE</span><em>{esc(short.get('series','ULTRAS FILES'))}</em></div>
</div>
</div>
<script src="assets/gsap.min.js"></script>
<script>const tl=gsap.timeline({{paused:true}});
{chr(10).join(tl)}
window.__timelines=window.__timelines||{{}};window.__timelines['main']=tl;</script>
</body></html>'''
    (out / 'index.html').write_text(page)
    return out, total


if __name__ == '__main__':
    import importlib; SHORTS = importlib.import_module(os.environ.get('VS','vshorts')).SHORTS
    names = sys.argv[1:] or list(SHORTS)
    for n in names:
        o, tot = build(n, SHORTS[n])
        print(n, tot, o)
