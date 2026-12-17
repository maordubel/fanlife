"""Shared helpers for ULTRAS episode specs (multi-folder pictures, owner pack, type)."""
import json, shutil
from pathlib import Path
from PIL import Image

BI = Path('/home/claude/bi')
F = Path('/home/claude/fanlife/public/fonts')
_C = {}


def setup(out):
    A = Path(out) / 'assets'; (A / 'fonts').mkdir(parents=True, exist_ok=True)
    for f in ['anton-latin-400-normal.woff2', 'fira-sans-extra-condensed-greek-900-normal.woff2', 'courier-prime-latin-700-normal.woff2', 'archivo-latin-800-normal.woff2', 'anton-latin-ext-400-normal.woff2', 'courier-prime-latin-ext-700-normal.woff2', 'archivo-latin-ext-800-normal.woff2']:
        shutil.copy(F / f, A / 'fonts' / f)
    shutil.copy(BI / 'hf/assets/gsap.min.js', A); shutil.copy('/home/claude/fanlife/public/brand/fanlife/logo-192.png', A / 'logo.png')
    return A


def crest(A, name):
    shutil.copy(f'/home/claude/fanlife/public/universe-crests/{name}.png', A / f'{name}.png'); return f'{name}.png'


def P(A, src, i=None):
    """src='m4' with index i (Commons), or 'own:o01' (owner's Maksimir pack)."""
    if src.startswith('own:'):
        k = src[4:]; name = f'{k}.jpg'
        im = Image.open(BI / 'm6' / f'{k}.jpg').convert('RGB'); im.save(A / name, quality=90)
        return name, 'Archive photo · Maksimir, 13 May 1990 · FanLife Maksimir file'
    if src not in _C:
        _C[src] = json.load(open(BI / src / 'credits.json'))
    x = _C[src][i]; name = f'{src}_{i}.jpg'
    im = Image.open(BI / src / x['file']).convert('RGB'); im.thumbnail((2300, 2300)); im.save(A / name, quality=87)
    au = x['author'].split('\n')[0].replace('Unknown authorUnknown author', 'Unknown author')[:40]
    yr = x['date'][:4] if x['date'][:4].isdigit() else ''
    return name, f'Photo: {au}{" · " + yr if yr else ""} · {x["license"]} · Wikimedia Commons'


def T(s, size=150, col='inherit', extra=''):
    return f'<div class="stencil" style="font-size:{size}px;color:{col};{extra}">{s}</div>'


def K(s, col='var(--red)'):
    return f'<div class="kick" style="color:{col}">{s}</div>'


def TW(s, size=40):
    return f'<div style="font-family:Courier;font-size:{size}px;line-height:1.3">{s}</div>'


def CD(active, total=5, size=120):
    """Countdown strip as type: 05 04 03 02 [01]; active is highlighted, 1 shows '?' unless revealed."""
    out = []
    for n in range(total, 0, -1):
        lab = '?' if (n == 1 and active != 1) else f'0{n}'
        on = n == active
        st = f'display:inline-block;margin:0 10px;padding:0 22px;border:8px solid var(--paper);{"background:var(--red);color:#fff" if on else "color:var(--paper)"};{"opacity:.35" if (active and n > active) else ""}'
        out.append(f'<span class="stencil" style="font-size:{size}px;{st}">{lab}</span>')
    return '<div>' + ''.join(out) + '</div>'
