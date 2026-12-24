"""THE ALBUM — the mender: pressed stickers made whole, without pressing them again.

A sticker is his frame plus his figure (frames.py draws the frame alone). What the difference shows is mended in place:

  shirt    a figure cropped by the edge of its picture stands in a square shirt: his own club shirt is drawn again,
           laid exactly where the visible part sits (scale and place measured on the pixels), and fills the cut side
  smudge   a scrap the background cut left floating beside his head is wiped back to the club's rays
  frame    a name that changed, a light club's type (never yellow on ivory), a marked capital that ran into the first name,
           a surname whose particle was left behind (Ziv Ben SHIMOL)

The face is never touched. Idempotent: a whole sticker comes back untouched, byte for byte.

Usage: python3 scripts/album/mend.py [--club id] [--keys a,b] [--out dir] [--sheet out.jpg] [--jobs 4] [--facts]
Then:  python3 scripts/album/stamp-revs.py
"""
import argparse, json, sys, unicodedata
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import frames as F  # noqa: E402

W, H = 480, 660
FIELD = (28, 28, 452, 532)               # the coloured field in sticker pixels
SHIRT_W = 336 * (0.27 * 252 * 2) * 3.2 / .94 / 336   # the shirt across, for a face of the standard height
SHIRT_TOP, SHIRT_ROWS = 290, (346, 398)  # shoulders to the ribbon's highest edge
CX = 240


def light(club):
    c = F.CLUBS[club]['primary']
    r, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5))
    return (.299 * r + .587 * g + .114 * b) / 255 >= .62


def marked(st):
    first, last = F.S.split_name(st['name'])
    return bool(first) and ' ' in last or bool(first) and any(unicodedata.combining(ch) for ch in unicodedata.normalize('NFD', last.upper()))


class Mender:
    def __init__(self, br):
        import numpy as np
        from PIL import Image
        self.np, self.Image = np, Image
        self.press = F.Press(br)
        self.sp = br.new_page()
        self.kits, self.seen, self.tpl = {}, {}, {}

    def rgb(self, im):
        return self.np.asarray(im.convert('RGB')).astype(self.np.float32)

    def sight(self, st):
        """where the field shows (0 = something of the frame lies over the figure), as 0..1"""
        k = bool(F.C.POS.get((st.get('pos') or [''])[0], ''))
        if k not in self.seen:
            row = {**st, 'club': st['club']}
            lo = self.rgb(self.press.draw(row, self.Image.new('RGBA', (W, H), (0, 0, 0, 255))))
            hi = self.rgb(self.press.draw(row, self.Image.new('RGBA', (W, H), (255, 255, 255, 255))))
            self.seen[k] = self.np.clip((hi - lo).mean(-1) / 245, 0, 1)
        return self.seen[k]

    def shirt(self, kit):
        """the club shirt drawn alone, painted like every figure, at twice the sticker's size: RGBA"""
        if kit not in self.kits:
            import dress as D
            src = D.shirt_svg(kit)
            self.kits[kit] = F.C.PNT.paint(D.render_shirt(self.sp, src, round(SHIRT_W * 2)), bands=14, ink_k=40, mix=.22, ink_w=.55) if src else None
        return self.kits[kit]

    def place(self, st, old):
        """the shirt where he wears it: (RGBA sticker-sized layer, match 0..1)"""
        import cv2
        np = self.np
        sh = self.shirt(st.get('kit'))
        if sh is None:
            return None, 0
        a = cv2.resize(cv2.GaussianBlur(self.rgb(old), (0, 0), 1)[290:412, CX - 74:CX + 74], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
        best = (-1, None)
        for sc, w, x0, y0, t, m in self.chests(st['kit'], sh):
            r = np.nan_to_num(cv2.matchTemplate(a, t, cv2.TM_SQDIFF, mask=m), nan=1e12, posinf=1e12)
            _, _, (mx, my), _ = cv2.minMaxLoc(r)
            score = 1 - float(np.sqrt(r[my, mx] / max(m.sum(), 1))) / 90
            if score > best[0]:
                best = (score, (sc, CX - 74 + mx * 2 - x0 + w / 2, 290 + my * 2 - y0))
        return best[1], best[0]

    def chests(self, kit, sh):
        """the middle of the shirt at every size he may wear it (half resolution), ready to be looked for"""
        import cv2
        np = self.np
        if kit not in self.tpl:
            self.tpl[kit] = []
            for sc in np.arange(.86, 1.17, .02):
                w = round(SHIRT_W * sc)
                im = sh.resize((w, round(sh.height * w / sh.width)), self.Image.LANCZOS)
                x0, y0 = w // 2 - 62, round(im.height * .13)           # under the collar's front
                t = np.asarray(im).astype(np.float32)[y0:y0 + 70, x0:x0 + 124]
                if t.shape[0] < 60 or (t[..., 3] > 250).mean() < .7:
                    continue
                half = lambda q: cv2.resize(q, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)  # noqa: E731
                m = np.repeat((half(t[..., 3]) > 250).astype(np.float32)[..., None], 3, 2)
                self.tpl[kit].append((float(sc), w, x0, y0, half(cv2.GaussianBlur(t[..., :3], (0, 0), 1)), m))
        return self.tpl[kit]

    def lay(self, st, at):
        sh = self.shirt(st['kit'])
        sc, cx, y = at
        w = round(SHIRT_W * sc)
        im = sh.resize((w, round(sh.height * w / sh.width)), self.Image.LANCZOS)
        out = self.Image.new('RGBA', (W, H), (0, 0, 0, 0))
        out.paste(im, (round(cx - w / 2), round(y)), im)
        return out

    def settle(self, st, at, old, empty, left, right):
        """the last pixels: the shoulder line drawn must run into the shoulder line he already has"""
        np = self.np
        a, e = self.rgb(old), self.rgb(empty)
        x0, x1 = (left + 4 if left else 60), (right - 12 if right else 420)
        cols = np.array([x for x in range(x0, x1) if abs(x - CX) > 72])
        if len(cols) < 12:
            return at
        best = (1e18, at)
        for ds in (-.03, -.02, -.01, 0, .01, .02, .03):
            t = np.asarray(self.outline(self.lay(st, (at[0] + ds, at[1], at[2])))).astype(np.float32)
            for dy in range(-9, 8):
                for dx in (-4, -2, 0, 2, 4):
                    c = cols - dx
                    q = t[285 - dy:392 - dy][:, c]
                    al = q[..., 3:] / 255
                    err = np.minimum(np.abs(q[..., :3] * al + e[285:392][:, cols] * (1 - al) - a[285:392][:, cols]).sum(-1), 240).mean()
                    if err < best[0]:
                        best = (err, (at[0] + ds, at[1] + dx, at[2] + dy))
        return best[1]

    def outline(self, im):
        return F.C.sticker_halo(F.C.PNT.contour(im, 7), 15)

    def cut(self, st, old, empty, lay, see):
        """the columns where his shirt should be and the empty field shows: (left edge, right edge), None = whole.
        The gap must reach up the whole visible shirt and be straight, which no real sleeve is."""
        np = self.np
        y0, y1 = SHIRT_ROWS
        want = np.asarray(lay)[y0:y1, :, 3] > 200
        o, e = self.rgb(old)[y0:y1], self.rgb(empty)[y0:y1]
        s = np.asarray(lay.convert('RGB')).astype(np.float32)[y0:y1]
        bare = (np.abs(o - e).sum(-1) < 42) & (np.abs(s - e).sum(-1) > 42)       # the field, where the shirt would look different
        told = want & (np.abs(s - e).sum(-1) > 42) & (see[y0:y1] > .95)
        n, k = told.sum(0), (bare & told).sum(0)
        out = []
        for xs in (range(FIELD[0] + 4, 200), range(FIELD[2] - 5, 280, -1)):
            hit, last, miss = 0, None, 0
            for x in xs:
                if n[x] < 6:
                    continue
                if k[x] / n[x] > .8:
                    hit += 1; last = x; miss = 0
                else:
                    miss += 1
                    if miss > 5:
                        break
            if hit >= 5:                                    # nothing of his may stand past the cut: a whole sleeve has its ivory line there
                side = (slice(300, y1), slice(FIELD[0] + 4, last - 3) if last < CX else slice(last + 4, FIELD[2] - 5))
                d = np.abs(self.rgb(old)[side] - self.rgb(empty)[side]).sum(-1)[see[side] > .95]
                if d.size and (d > 60).mean() > .05:
                    hit = 0
            out.append(last if hit >= 5 else None)
        return out

    def smudges(self, old, empty, see):
        """floating scraps of the picture's old background, as a mask"""
        import cv2
        np = self.np
        d = np.abs(self.rgb(old) - self.rgb(empty)).sum(-1)
        m = ((d > 46) & (see > .9)).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        j = cv2.dilate(m, np.ones((5, 5), np.uint8))
        n, lab, st, cen = cv2.connectedComponentsWithStats(j)
        if n < 3:
            return None
        main = 1 + int(np.argmax(st[1:, 4]))
        out = np.zeros_like(m)
        for i in range(1, n):
            x, y, w, h, area = st[i]
            if i == main or y + h > 300 or area < 45 or area > 9000:
                continue
            out[lab == i] = 1
        if not out.any():
            return None
        near = cv2.dilate((lab == main).astype(np.uint8), np.ones((3, 3), np.uint8))
        g = cv2.dilate(out, np.ones((13, 13), np.uint8)) * (1 - near)
        return cv2.GaussianBlur(g.astype(np.float32), (0, 0), 1.2) * (1 - near)

    def mend(self, st, retype=False):
        """(new sticker or None, what was done)"""
        import cv2
        np, Image = self.np, self.Image
        old = Image.open(F.ROOT / 'public' / st['file'].lstrip('/')).convert('RGBA')
        if old.size != (W, H):
            return None, []
        see = self.sight(st)
        empty = self.press.draw(st)
        a, e = self.rgb(old), self.rgb(empty)
        res, done = a.copy(), []
        g = self.smudges(old, empty, see)
        if g is not None:
            res = res * (1 - g[..., None]) + e * g[..., None]; done.append('smudge')
        at, score = self.place(st, old)
        if at and score > .55:
            lay = self.lay(st, at)
            left, right = self.cut(st, old, empty, lay, see)
            if left is not None or right is not None:
                lay = self.lay(st, self.settle(st, at, old, empty, left, right))
                full = self.rgb(self.press.draw(st, self.worn(lay, a, left, right)))
                m = np.zeros((H, W), np.float32)
                if left is not None:
                    m[SHIRT_TOP - 10:, :left + 8] = 1
                if right is not None:
                    m[SHIRT_TOP - 10:, right - 15:] = 1   # his old edge threw a shadow this way: it goes too
                m = cv2.GaussianBlur(m, (0, 0), .8) * (see > .02)
                res = res * (1 - m[..., None]) + full * m[..., None]
                done.append(f'shirt {left} {right} {score:.2f}')
        if retype or light(st['club']) or marked(st):
            off = np.abs(res - e).sum(-1) * (1 - see)
            if (off > 120).sum() > 150:                     # the words really differ from what the frame says now
                k = (1 - see)[..., None]
                res = np.where(k > .02, e * k + res * (1 - k), res); done.append('frame')
        if not done:
            return None, []
        out = np.dstack([np.clip(res, 0, 255), np.asarray(old)[..., 3]]).astype(np.uint8)
        return Image.fromarray(out, 'RGBA'), done

    def worn(self, lay, a, left, right):
        """the shirt with the album's ink line and ivory cut, its colour brought to the visible part's"""
        np = self.np
        t = np.asarray(lay).astype(np.float32)
        x0, x1 = (left + 6 if left else 150), (right - 6 if right else 330)
        box = (slice(330, 396), slice(x0, x1))
        m = t[box][..., 3] > 250
        if m.sum() > 400:
            t[..., :3] = np.clip(t[..., :3] + np.clip(np.median((a[box] - t[box][..., :3])[m], 0), -14, 14), 0, 255)
        im = self.Image.fromarray(t.astype(np.uint8), 'RGBA')
        return self.outline(im)


def run(job):
    rows, out, retype = job
    from playwright.sync_api import sync_playwright
    did = []
    with sync_playwright() as pw:
        br = F.launch(pw)
        m = Mender(br)
        for st in rows:
            try:
                im, done = m.mend(st, st['key'] in retype)
            except Exception as ex:  # noqa: BLE001
                print('FAILED', st['key'], str(ex)[:160], flush=True); continue
            if im is None:
                continue
            f = (Path(out) if out else F.ROOT / 'public') / st['file'].lstrip('/')
            f.parent.mkdir(parents=True, exist_ok=True)
            im.save(f, 'WEBP', quality=88, method=6)
            did.append((st['key'], st['file'], done))
            print(st['key'], st['name'], ' · '.join(done), flush=True)
        br.close()
    return did


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--club'); ap.add_argument('--keys'); ap.add_argument('--retype', default='')
    ap.add_argument('--facts', action='store_true', help='print the filled facts (content/manual/album-facts-gap.json) on their stickers')
    ap.add_argument('--out', help='write here instead of public/ (a preview)'); ap.add_argument('--sheet'); ap.add_argument('--jobs', type=int, default=4)
    a = ap.parse_args()
    if a.facts:
        a.keys = a.retype = ','.join(json.loads((F.ROOT / 'content/manual/album-facts-gap.json').read_text())['facts'])
    want = set(a.keys.split(',')) if a.keys else None
    rows = [r for r in F.rows() if (not a.club or r['club'] == a.club) and (not want or r['key'] in want or r['key'].split(':')[0] + ':' + str(r['slot']) in want)]
    rows.sort(key=lambda r: (r['club'], str(r.get('kit'))))
    n = max(1, min(a.jobs, len(rows)))
    size = -(-len(rows) // n)
    jobs = [(rows[i * size:(i + 1) * size], a.out, set(a.retype.split(','))) for i in range(n)]
    with ProcessPoolExecutor(n) as p:
        did = [d for part in p.map(run, jobs) for d in part]
    if a.sheet:
        Path(a.sheet).with_suffix('.json').write_text(json.dumps(did, ensure_ascii=False))
    print(f'album:mend — {len(did)} of {len(rows)} mended')


if __name__ == '__main__':
    main()
