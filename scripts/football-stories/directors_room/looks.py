"""The directors' room, part 3: looks. A look is the film's visual language — type, paper, grade, overlay,
transitions, chapter card and caption style. It never changes the club's colours (rule 95): the club accent
comes from META['root']/['accent']; a look decides how that colour is worn.

Each look's photo grade is applied to the picture files when they are copied in (spec_kit.grade), never as a CSS
filter on footage. Its overlay is a still texture generated once (overlay())."""
from pathlib import Path

FONTS = {
    'anton': ['anton-latin-400-normal.woff2', 'anton-latin-ext-400-normal.woff2'],
    'oswald': ['oswald-latin-700-normal.woff2', 'oswald-latin-ext-700-normal.woff2'],
    'frank': ['frank-ruhl-libre-latin-900-normal.woff2'],
    'bowlby': ['bowlby-one-latin-400-normal.woff2'],
    'ultra': ['ultra-latin-400-normal.woff2', 'ultra-latin-ext-400-normal.woff2'],
    'weekly': ['weekly-head-latin.woff2', 'weekly-head-latin-ext.woff2'],
}
FAMILY = {'anton': 'Anton', 'oswald': 'OswaldX', 'frank': 'FrankX', 'bowlby': 'BowlbyX', 'ultra': 'UltraX', 'weekly': 'WeeklyX'}

L = {
 'gazette': dict(name='THE FANLIFE GAZETTE', head='anton', case='uppercase', paper='#F4ECD8', ink='#141414',
                 grade='bw', overlay='grain', trans=['fade', 'push', 'wipe'], chapter='tear',
                 cap='background:rgba(12,12,12,.8)', mood='newsprint, stamps, ink'),
 'broadcast': dict(name='BROADCAST 1986', head='oswald', case='uppercase', paper='#E9EEF2', ink='#0C1522',
                   grade='vhs', overlay='scan', trans=['cut', 'slide', 'wipe'], chapter='slate',
                   cap='background:#0C1522;border-left:8px solid var(--red)', mood='TV graphics, timecode, scanlines'),
 'dossier': dict(name='THE DOSSIER', head='frank', case='none', paper='#E7D6A8', ink='#1E1A14',
                 grade='sepia', overlay='fibre', trans=['slide', 'fade', 'push'], chapter='tab',
                 cap='background:rgba(30,26,20,.86);font-family:Courier', mood='case file, typewriter, red string'),
 'terrace': dict(name='NIGHT TERRACE', head='bowlby', case='uppercase', paper='#EDE6DA', ink='#08080A',
                 grade='night', overlay='smoke', trans=['push', 'iris', 'cut'], chapter='spray',
                 cap='background:rgba(0,0,0,.78);border-bottom:6px solid var(--red)', mood='night, flares, stencil'),
 'poster': dict(name='MATCHDAY POSTER', head='ultra', case='uppercase', paper='#F2EEE3', ink='#111111',
                grade='duotone', overlay='halftone', trans=['wipe', 'cut', 'iris'], chapter='block',
                cap='background:var(--red)', mood='flat colour blocks, giant numerals'),
 'papercut': dict(name='PAPER THEATRE', head='bowlby', case='uppercase', paper='#EFE4CC', ink='#17150F',
                  grade='none', overlay='fibre', trans=['iris', 'slide', 'fade'], chapter='block',
                  cap='background:rgba(23,21,15,.86);border-left:8px solid var(--red)', mood='cut-paper dioramas rendered in 3D, ink lines, stage light'),
 'almanac': dict(name='THE ALMANAC', head='weekly', case='none', paper='#F1E7CF', ink='#2A2118',
                 grade='warm', overlay='grain', trans=['fade', 'slide', 'iris'], chapter='sticker',
                 cap='background:rgba(42,33,24,.85)', mood='sticker album, rounded frames, warm paper'),
}


def css(look):
    lk = L[look]; fam = FAMILY[lk['head']]
    faces = ''.join(f"@font-face{{font-family:{fam};src:url(assets/fonts/{f})}}" for f in FONTS[lk['head']] if lk['head'] != 'anton')
    return faces + (f":root{{--paper:{lk['paper']};--ink:{lk['ink']}}}"
                    f".stencil{{font-family:{fam},Anton;text-transform:{lk['case']}}}"
                    f".cap span.k{{{lk['cap']}}}")


def fonts(look):
    return FONTS[L[look]['head']]


def overlay(kind, out):
    """Still texture for the whole frame, generated once (uint8, OpenCV)."""
    import numpy as np, cv2
    out = Path(out)
    if out.exists():
        return out
    rng = np.random.default_rng(11)
    if kind == 'scan':
        img = np.full((1080, 1920, 4), 0, np.uint8); img[::4, :, 3] = 70; img[1::4, :, 3] = 30
    elif kind == 'fibre':
        n = rng.normal(0, 1, (270, 480)).astype(np.float32); n = cv2.GaussianBlur(n, (0, 0), 0.8)
        n = cv2.resize(n, (1920, 1080), interpolation=cv2.INTER_CUBIC)
        a = np.clip(np.abs(n) * 40, 0, 90).astype(np.uint8)
        img = np.zeros((1080, 1920, 4), np.uint8); img[..., :3] = (40, 60, 80); img[..., 3] = a
    elif kind == 'smoke':
        n = rng.normal(0, 1, (34, 60)).astype(np.float32); n = cv2.resize(n, (1920, 1080), interpolation=cv2.INTER_CUBIC)
        a = np.clip((n + 1.2) * 38, 0, 110).astype(np.uint8)
        img = np.zeros((1080, 1920, 4), np.uint8); img[..., :3] = 20; img[..., 3] = a
        y, x = np.ogrid[:1080, :1920]; v = (((x - 960) / 1100.) ** 2 + ((y - 540) / 700.) ** 2)
        img[..., 3] = np.clip(img[..., 3] + np.clip(v * 160, 0, 170), 0, 230).astype(np.uint8)
    elif kind == 'halftone':
        img = np.zeros((1080, 1920, 4), np.uint8)
        for yy in range(0, 1080, 12):
            for xx in range(0, 1920, 12):
                cv2.circle(img, (xx + (6 if (yy // 12) % 2 else 0), yy), 2, (0, 0, 0, 40), -1, cv2.LINE_AA)
    else:  # grain
        g = rng.normal(128, 40, (540, 960)).clip(0, 255).astype(np.uint8)
        g = cv2.resize(g, (1920, 1080)); img = np.dstack([g, g, g, np.full_like(g, 22)])
    cv2.imwrite(str(out), img)
    return out


def grade(img_bgr, kind, accent=(46, 16, 200)):
    """Photo grade per look on a uint8 BGR image (OpenCV LUTs, no float frames)."""
    import numpy as np, cv2
    g = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    if kind == 'bw':
        g = cv2.convertScaleAbs(g, alpha=1.1, beta=-8); return cv2.cvtColor(g, cv2.COLOR_GRAY2BGR)
    if kind == 'sepia':
        lut = np.dstack([np.clip(np.arange(256) * .78 + 12, 0, 255), np.clip(np.arange(256) * .9 + 10, 0, 255), np.clip(np.arange(256) * 1.0 + 14, 0, 255)]).astype(np.uint8)
        return cv2.LUT(cv2.cvtColor(g, cv2.COLOR_GRAY2BGR), lut)
    if kind == 'warm':
        lut = np.dstack([np.clip(np.arange(256) * .86, 0, 255), np.clip(np.arange(256) * .96 + 4, 0, 255), np.clip(np.arange(256) * 1.04 + 8, 0, 255)]).astype(np.uint8)
        return cv2.LUT(img_bgr, lut)
    if kind == 'night':
        d = cv2.convertScaleAbs(img_bgr, alpha=0.72, beta=-18)
        lut = np.dstack([np.clip(np.arange(256) * 1.06, 0, 255), np.arange(256) * .92, np.arange(256) * .86]).astype(np.uint8)
        return cv2.LUT(d, lut)
    if kind == 'vhs':
        b, gch, r = cv2.split(img_bgr)
        r = np.roll(r, 3, axis=1); b = np.roll(b, -2, axis=1)
        o = cv2.merge([b, gch, r]); o = cv2.convertScaleAbs(o, alpha=0.95, beta=6)
        small = cv2.resize(o, (o.shape[1] // 2, o.shape[0] // 2), interpolation=cv2.INTER_AREA)
        return cv2.resize(small, (o.shape[1], o.shape[0]), interpolation=cv2.INTER_LINEAR)
    if kind == 'duotone':
        t = g.astype(np.uint16)
        dark = np.array([20, 18, 17], np.uint16); acc = np.array(accent, np.uint16)
        o = (dark[None, None, :] * (255 - t[..., None]) + acc[None, None, :] * t[..., None]) // 255
        return o.astype(np.uint8)
    return img_bgr
