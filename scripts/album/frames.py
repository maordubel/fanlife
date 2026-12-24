"""THE ALBUM — every sticker's own frame, drawn again without its man.

The retro frame (cards.retro_svg) is deterministic, so a pressed sticker minus its empty frame is exactly the figure:
what is his, what is a stray smudge the cut left behind, and where a cropped picture ends in a straight line. mend.py
reads the difference; this module only draws.
"""
import base64, io, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stickers as S  # noqa: E402
import cards as C  # noqa: E402

ROOT = S.ROOT
GEN = ROOT / 'content/generated'
CLUBS = json.loads((GEN / 'album-clubs.json').read_text())


def rows():
    """every pressed sticker with what its frame says: {key, set, club, slot, name, from, to, pos, kit, file, status}"""
    ed = json.loads((GEN / 'album-edition-1.json').read_text())['wings']
    led = json.loads(S.LEDGER.read_text())['stickers']
    ros = json.loads(C.ROSTER.read_text())['stickers']
    for club, ws in ed.items():
        for w in ws:
            p = led.get(f"{club}:{w['slot']}")
            if p and p.get('file'):
                yield {**w, 'key': f"{club}:{w['slot']}", 'set': 'edition', 'club': club, 'file': p['file'], 'portrait': p.get('portrait'), 'status': p.get('status')}
    for k, r in ros.items():
        yield {**r, 'key': k, 'set': 'roster', 'slot': int(r['code'].split(S.DASH)[1]), 'portrait': 'card', 'status': 'photo'}


class Press:
    """one browser page that draws frames; photo = a PNG laid over the whole sticker in its own pixels (480 x 660)"""
    def __init__(self, br):
        from PIL import Image
        logo = Image.open(ROOT / 'public/brand/fanlife/logo-512.png').convert('RGBA').resize((160, 160), Image.LANCZOS)
        b = io.BytesIO(); logo.save(b, 'PNG'); self.logo = base64.b64encode(b.getvalue()).decode()
        self.pg = br.new_page(viewport={'width': 240, 'height': 330}, device_scale_factor=2)
        self.pg.set_content(f'<html><style>{C.retro_css()} body{{margin:0;background:transparent}} svg{{display:block}}</style><body></body></html>')
        self.fonts = False

    def draw(self, st, photo=None):
        from PIL import Image
        im = photo or Image.new('RGBA', (8, 11), (0, 0, 0, 0))
        b = io.BytesIO(); im.save(b, 'PNG')
        # the picture covers the sticker one to one: the face box that puts retro_svg's scale at 0.5 and its origin at 0,0
        k = .5 * (480 / im.width)
        fh = C.R_FACE * C.PANEL[3] / k
        cx, cy = C.PANEL[0] + C.PANEL[2] / 2, C.PANEL[1] + C.R_EYE * C.PANEL[3]
        svg = C.retro_svg(st, CLUBS[st['club']], base64.b64encode(b.getvalue()).decode(), (im.width, im.height, cx / k - fh / 2, cy / k - fh * .42, fh, fh), self.logo)
        self.pg.evaluate('async (s) => { document.body.innerHTML = s; await document.fonts.ready; await Promise.all([...document.querySelectorAll("image")].map((i) => i.decode ? i.decode().catch(() => 0) : 0)) }', svg)
        if not self.fonts:
            self.pg.wait_for_timeout(300); self.fonts = True
        return Image.open(io.BytesIO(self.pg.locator('body > svg').screenshot(omit_background=True))).convert('RGBA')


def launch(pw):
    """playwright's own browser, or the one ALBUM_CHROME names"""
    import os
    exe = os.environ.get('ALBUM_CHROME')
    return pw.chromium.launch(**({'executable_path': exe} if exe else {}))
