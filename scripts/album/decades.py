"""LIFE — one man, a sticker for every decade (owner, 27.12.2026).

The approved face is never touched: it is taken off the man's own pressed sticker (the sticker minus its empty frame, the shirt
found where he wears it, mend.py), dressed in the club's measured shirt of that decade, and pressed again on that decade's own
field: its numerals behind him and its pattern in the club's colours. Names, codes and places stay as the album has them.

Usage: python3 scripts/album/decades.py [--ids a,b] [--jobs 3] [--sheet out.jpg] [--redo]     (after scripts/album/decades.ts)
Writes public/album/decades/<club>/*.webp and content/generated/album-decades.json (the prints LIFE deals).
"""
import argparse, hashlib, json, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frames as F  # noqa: E402
import mend as M  # noqa: E402

LIST = F.GEN / 'album-decade-list.json'
OUT = F.GEN / 'album-decades.json'
W, H = M.W, M.H
FACE, JAW = 136, 296   # a face's height on every sticker, and the row under his chin
HALO = 7           # the ivory cut round a figure, in sticker pixels


def field(st, svg):
    """the decade's own field: its numerals behind the man and the pattern of its years, in the club's two darks"""
    import math
    x, y, w, h = F.C.PANEL
    c = F.CLUBS[st['club']]['primary']
    dark, light, deep = F.C.shade(c, .72), F.C.shade(c, 1.22), F.C.shade(c, .5)
    cx, cy = x + w / 2, y + F.C.R_EYE * h
    d = st['decade']
    if d <= 1980:        # broad stripes across the field, as on the shirts and the record sleeves
        art = ''.join(f'<path d="M{x-90+i*46} {y+h} L{x+90+i*46} {y} L{x+90+i*46+(26 if i % 2 else 12)} {y} L{x-90+i*46+(26 if i % 2 else 12)} {y+h} Z" fill="{dark if i % 2 else light}" opacity="{.6 if i % 2 else .55}"/>' for i in range(-1, 7))
    elif d == 1990:      # the broken triangles of the nineties
        art = ''.join(f'<path d="M{x+i*36+(j%2)*18} {y+j*32} l22 {6+(i*7+j*5)%9} l-{12+(i*3+j)%7} 19 Z" fill="{[dark, light, deep][(i*2+j)%3]}" opacity="{[.7, .6, .45][(i+j)%3]}"/>' for i in range(-1, 7) for j in range(9))
    elif d == 2000:      # rings running out from him
        art = ''.join(f'<circle cx="{cx+64}" cy="{cy+150}" r="{r}" fill="none" stroke="{dark if k % 2 else light}" stroke-width="{13-k*.6:.1f}" opacity="{.62 if k % 2 else .4}"/>' for k, r in enumerate(range(26, 330, 24)))
    elif d == 2010:      # flat facets
        art = ''
        for j in range(6):
            for i in range(5):
                a, b, t = x + i * 53 - 8, y + j * 46 - 8, 53
                art += f'<path d="M{a} {b} l{t} 0 l-{t} 46 Z" fill="{[dark, light, deep, c][(i*3+j*2) % 4]}" opacity=".5"/><path d="M{a+t} {b} l0 46 l-{t} 0 Z" fill="{[light, dark, c, deep][(i+j*3) % 4]}" opacity=".38"/>'
    else:                # fine lines bent into a wave
        art = ''.join('<path d="M' + ' L'.join(f'{x+q*8:.0f} {y+k*8+7*math.sin(q*.42+k*.21):.1f}' for q in range(28)) + f'" fill="none" stroke="{light if k % 3 else deep}" stroke-width="1.5" opacity=".75"/>' for k in range(34))
    num = f"{d % 100:02d}"
    big = (f'<g transform="translate({cx+15} {y+118}) rotate(-4)"><text text-anchor="middle" font-family="Anton" font-size="150" letter-spacing="-2" fill="{deep}" opacity=".9" transform="translate(4 4)">{num}</text>'
           f'<text text-anchor="middle" font-family="Anton" font-size="150" letter-spacing="-2" fill="{light}" stroke="{F.C.IVORY}" stroke-width="2.2">{num}</text></g>')
    # the rays and their halftone make way
    a = svg.index('<path d="M', svg.index('<g clip-path="url(#field)">'))
    b = svg.index('<image href', a)
    glow = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="url(#floor2)"/>'
    grad = f'<linearGradient id="floor2" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="{deep}" stop-opacity="0"/><stop offset="1" stop-color="{deep}" stop-opacity=".85"/></linearGradient></defs>'
    svg = svg[:a] + art + glow + big + svg[b:]
    return svg.replace('</defs>', grad, 1).replace('FANLIFE · THE ALBUM', f'FANLIFE · THE {d}s')


class Printer(M.Mender):
    drops = {}

    def figure(self, st):
        """him without his shirt: head and neck off his own sticker, the ivory cut taken away, and where the shirt sat"""
        import cv2
        np, Image = self.np, self.Image
        old = Image.open(F.ROOT / 'public' / st['file'].lstrip('/')).convert('RGBA')
        see, empty = self.sight(st), self.press.draw(st)
        a, e = self.rgb(old), self.rgb(empty)
        # his outline is closed: the field reached from the top corners is not him
        m = ((np.abs(a - e).sum(-1) > 40) & (see > .9)).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
        m[430:, 40:440] = 1
        flood = m.copy(); mask = np.zeros((H + 2, W + 2), np.uint8)
        flood[:30] = 0; flood[:, :30] = 0; flood[:, 452:] = 0; flood[534:] = 0
        cv2.floodFill(flood, mask, (0, 0), 2)
        him = (flood != 2).astype(np.uint8)
        n, lab, stt, _ = cv2.connectedComponentsWithStats(him)
        him = (lab == 1 + int(np.argmax(stt[1:, 4]))).astype(np.uint8)
        at, score = self.place(st, old)
        return a, him, at, score

    def drop(self, kit, sc):
        """how far under the shirt's top its collar's front edge lies"""
        k = (kit, round(sc, 3))
        if k not in self.drops:
            w = self.wear(kit, sc, M.CX, 340)
            self.drops[k] = w[3] - w[2] if w else 60
        return self.drops[k]

    def wear(self, kit, sc, cx, foot):
        """the shirt with its collar's front edge at `foot`: (layer painted like every figure, what the neck is in front of, its top)"""
        Image = self.Image
        fw = FACE * sc
        sl = F.C.shirt_layer(self.sp, kit, (cx - fw / 2, 0, fw, FACE), (W, H), target=foot, chin_y=foot - FACE * .35)
        if not sl:
            return None
        layer, top, cover, at, _ = sl
        big = Image.new('RGBA', (W, H), (0, 0, 0, 0)); big.alpha_composite(layer.crop((0, 0, W, H)))
        return big, self.np.asarray(cover.crop((0, 0, W, H))).astype(self.np.float32) / 255, top, at

    def print(self, p):
        import cv2
        np, Image = self.np, self.Image
        st = {'club': p['club'], 'slot': p['slot'], 'name': p['name'], 'pos': p['pos'], **p['was']}
        a, him, at, score = self.figure(st)
        core = cv2.erode(him, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * HALO + 3, 2 * HALO + 3)))   # the ivory cut comes off, the ink line stays
        yy, xx = np.mgrid[:H, :W]
        sure = at is not None and score >= .55
        sc, cx = (at[0], at[1]) if sure else (1.04, M.CX)
        skin = np.median(a[JAW + 14:JAW + 26, int(cx) - 14:int(cx) + 14].reshape(-1, 3), 0)
        # where his neck ends: the collar's front edge, read down the middle of his throat
        col = np.abs(np.median(a[JAW + 14:400, int(cx) - 5:int(cx) + 6], 1) - skin).sum(-1) > 78
        run = np.convolve(col, np.ones(5), 'valid') >= 5
        seen = JAW + 14 + int(np.argmax(run)) if run.any() else 352
        foot = min(max(seen, 334), 372)
        old = self.wear(st['kit'], sc, cx, at[2] + self.drop(st['kit'], sc)) if sure else None
        if old:
            garment = (np.asarray(old[0])[..., 3] > 60) & (old[1] < .5)
            foot = min(max(old[3], 334), 372)
        else:
            garment = (yy > JAW + 24) & (np.abs(a - skin).sum(-1) > 84)
            garment |= (yy > JAW + 14) & (np.abs(xx - cx) > 54)
        garment = cv2.dilate(garment.astype(np.uint8), np.ones((9, 9), np.uint8))
        keep = (core > 0) & (garment == 0) & (yy < foot + 2) & ((yy < JAW + 8) | (np.abs(xx - cx) < 62))
        n, lab, stt, _ = cv2.connectedComponentsWithStats(keep.astype(np.uint8))
        keep = lab == 1 + int(np.argmax(stt[1:, 4]))
        # his own neck runs on under the new collar: what the old shirt hid is painted from what shows beside it
        row = np.where(keep[JAW + 16])[0]
        l, r = (max(row.min() + 5, cx - 56), min(row.max() - 5, cx + 56)) if len(row) > 40 else (cx - 40, cx + 40)
        flare = np.clip((yy - (JAW + 30)) / 60, 0, 1) ** 2 * 20
        neck = (yy > JAW - 6) & (yy < foot + 26) & (xx > l - flare) & (xx < r + flare)
        near = keep & (np.abs(a - skin).sum(-1) < 120)
        src = a.copy(); src[~near] = skin
        hide = (neck & ~near).astype(np.uint8)
        fill = cv2.inpaint(np.clip(src, 0, 255).astype(np.uint8), cv2.dilate(hide, np.ones((3, 3), np.uint8)) & neck.astype(np.uint8), 9, cv2.INPAINT_TELEA).astype(np.float32)
        fill = np.where(near[..., None], a, cv2.GaussianBlur(fill, (0, 0), 3))
        dark = np.clip(1 - np.clip(yy - (foot - 16), 0, 40) * .008, .7, 1)[..., None]                       # the collar's own shadow
        throat = np.dstack([fill * dark, neck * 255.]).astype(np.float32)
        new = self.wear(p['kit'], sc, cx, foot)
        shirt, cover = F.C.PNT.paint(new[0], bands=14, ink_k=40, mix=.22, ink_w=.34), new[1]
        body = Image.fromarray(throat.astype(np.uint8), 'RGBA'); body.alpha_composite(shirt)
        over = throat.copy(); over[..., 3] *= cover; body.alpha_composite(Image.fromarray(over.astype(np.uint8), 'RGBA'))
        body = F.C.PNT.contour(body, 5)
        soft = cv2.GaussianBlur((keep & ((yy < JAW + 8) | (cover > .5) | (np.asarray(shirt)[..., 3] < 40))).astype(np.float32), (0, 0), .8)
        body.alpha_composite(Image.fromarray(np.dstack([a, soft * 255]).astype(np.uint8), 'RGBA'))
        cut = F.C.sticker_halo(body, 2 * HALO + 1)
        return self.press.draw({**p}, cut), score


def launch_press(m):
    """the frame is the album's; its field is the decade's"""
    old = F.C.retro_svg

    def svg(st, *a):
        s = old(st, *a)
        return field(st, s) if st.get('decade') else s
    F.C.retro_svg = svg


def run(job):
    rows, redo = job
    from playwright.sync_api import sync_playwright
    done = []
    launch_press(None)
    with sync_playwright() as pw:
        br = F.launch(pw); m = Printer(br)
        for p in rows:
            f = F.ROOT / 'public' / p['file'].lstrip('/')
            if f.exists() and not redo:
                continue
            try:
                im, score = m.print(p)
            except Exception as ex:  # noqa: BLE001
                print('FAILED', p['id'], repr(ex)[:200], flush=True); continue
            f.parent.mkdir(parents=True, exist_ok=True)
            im.save(f, 'WEBP', quality=82, method=6); done.append((p['id'], round(score, 2)))
        br.close()
    return done


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--ids'); ap.add_argument('--jobs', type=int, default=3); ap.add_argument('--sheet'); ap.add_argument('--redo', action='store_true')
    a = ap.parse_args()
    all_ = json.loads(LIST.read_text())['prints']; want = set(a.ids.split(',')) if a.ids else None
    rows = [p for p in all_ if not want or p['id'].split('@')[0] in want or p['id'] in want]
    with ProcessPoolExecutor(a.jobs) as ex:
        did = [x for r in ex.map(run, [(rows[i::a.jobs], a.redo) for i in range(a.jobs)]) for x in r]
    weak = [x for x in did if x[1] < .55]; print(len(did), 'pressed; shirt not found for certain:', weak)
    book = {}
    for p in all_:
        f = F.ROOT / 'public' / p['file'].lstrip('/')
        if f.exists():
            book[p['id']] = {'file': p['file'], 'rev': hashlib.sha256(f.read_bytes()).hexdigest()[:10]}
    OUT.write_text(json.dumps({'stickers': book}, ensure_ascii=False, indent=1) + '\n')
    if a.sheet:
        from PIL import Image
        n = 8; r = [p for p in rows if (F.ROOT / 'public' / p['file'].lstrip('/')).exists()]
        im = Image.new('RGB', (n * 230, -(-len(r) // n) * 316), 'white')
        for i, p in enumerate(r):
            s = Image.open(F.ROOT / 'public' / p['file'].lstrip('/')).convert('RGBA').resize((226, 311)); im.paste(s, ((i % n) * 230, (i // n) * 316), s)
        im.save(a.sheet, quality=85)


if __name__ == '__main__':
    main()
