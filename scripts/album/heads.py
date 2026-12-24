"""THE ALBUM — the head, cut by its parts (owner, 24.12.2026: "make sure every face on every sticker is shown properly,
handsomely and with respect").

The first press cut the man from the background and trusted a cascade to say where his face is. It took a shirt for a face,
left scraps of the card beside his ears, sliced hair flat and kept every tilt, cast and shadow of a bad scan. Here:

  find     YuNet (MIT) finds the face and its five points; the picture is turned until his eyes are level;
  restore  GFPGAN redraws the detail of a small face from itself, by those same five points;
  cut      a face parser (BiSeNet, MIT) names every pixel — skin, brows, eyes, ears, hair, hat, neck, cloth, ground — and the
           head is exactly its own parts: no ground, no collar, no neighbour's shoulder;
  light    skin that a faded print turned green, violet or orange returns to skin, a face burnt white or sunk in the dark is
           brought to where it can be seen, hair keeps a hair's colour. A man's own complexion is never changed: only a cast
           outside what skin can be, and only as far as its edge;
  judge    of all his cards the one that shows him best: turned to us, large, clear, bareheaded, whole.

`head()` returns what cards._dressed reads. Models: ALBUM_YUNET, ALBUM_PARSE, ALBUM_GFPGAN, ALBUM_LBF.
"""
import os

import numpy as np

FACE = 200                        # his face box is brought to this many pixels (it is printed at 136)
SIDE = 800                        # the square he is worked on
HEAD = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 17, 18]
SKIN, HAIR, HAT, NECK, CLOTH = [1, 10], 17, 18, 14, 16
_M = {}


def model(name):
    if name not in _M:
        import cv2
        import onnxruntime as ort
        path = os.environ[name]
        if name == 'ALBUM_YUNET':
            _M[name] = cv2.FaceDetectorYN.create(path, '', (320, 320), .5, .3, 50)
        else:
            o = ort.SessionOptions()
            o.intra_op_num_threads = int(os.environ.get('ALBUM_THREADS', '0'))
            _M[name] = ort.InferenceSession(path, o, providers=['CPUExecutionProvider'])
    return _M[name]


def find(rgb):
    """every face: [{'box','eyes','nose','mouth','score'}], the leading one first (large, sure, near the middle)"""
    import cv2
    h, w = rgb.shape[:2]
    out = []
    for size in (640, 320):       # a face filling the card is only seen small
        k = size / max(h, w)
        im = cv2.resize(rgb, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
        d = model('ALBUM_YUNET')
        d.setInputSize((im.shape[1], im.shape[0]))
        _, fs = d.detect(cv2.cvtColor(im, cv2.COLOR_RGB2BGR))
        for f in (fs if fs is not None else []):
            f = f.astype(float)
            p = f[4:14].reshape(5, 2) / k
            out.append({'box': f[:4] / k, 'eyes': p[:2], 'nose': p[2], 'mouth': p[3:5], 'score': float(f[14])})
        if out:
            break
    mid = np.array([w / 2, h / 2])
    out.sort(key=lambda f: -(f['score'] * f['box'][2] * f['box'][3] * (1.2 - min(1, np.hypot(*((f['nose'] - mid) / mid))) * .5)))
    return out


def turn(f):
    """how far he looks away: 0 = straight at us, 1 = a profile"""
    e, n = f['eyes'], f['nose']
    ax = e[1] - e[0]
    L = max(np.hypot(*ax), 1e-3)
    u = float(np.dot(n - e[0], ax) / L / L)
    drop = float(np.hypot(*(f['mouth'].mean(0) - e.mean(0))))
    return min(1.0, max(abs(u - .5) * 2, max(0.0, 1 - L / max(drop, 1e-3) / .8)))


def upright(rgb, f):
    """the square he is worked on: eyes level, face FACE high, eyes at 42% of his box in the middle. (picture, matrix)"""
    import cv2
    e, m = f['eyes'].mean(0), f['mouth'].mean(0)
    ang = np.degrees(np.arctan2(*(f['eyes'][1] - f['eyes'][0])[::-1]))
    down = np.degrees(np.arctan2(*(m - e)[::-1])) - 90
    ang = (ang + down) / 2 if abs(ang - down) < 25 else ang      # the eyes and the nose line agree on the tilt
    drop = np.hypot(*(m - e))
    eye = np.hypot(*(f['eyes'][1] - f['eyes'][0]))
    fh = max(drop / .40, eye / .44)                              # a man looking up or down is not blown up
    k = FACE / fh
    M = cv2.getRotationMatrix2D((float(e[0]), float(e[1])), float(ang), float(k))
    M[:, 2] += np.array([SIDE / 2, SIDE * .45]) - e
    im = rgb
    if k > 1.4:                                                  # a small print: its grain out before it grows
        im = cv2.cvtColor(cv2.fastNlMeansDenoisingColored(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), None, 4, 4, 5, 15), cv2.COLOR_BGR2RGB)
    big = cv2.warpAffine(im, M, (SIDE, SIDE), flags=cv2.INTER_CUBIC if k > 1 else cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    inside = cv2.warpAffine(np.full(rgb.shape[:2], 255, np.uint8), M, (SIDE, SIDE), flags=cv2.INTER_NEAREST)
    return big, inside, M, k


def move(p, M):
    p = np.atleast_2d(p)
    return p @ M[:, :2].T + M[:, 2]


def restore(rgb, five, weight):
    import cv2
    from restore import TEMPLATE
    M, _ = cv2.estimateAffinePartial2D(five.astype(np.float32), TEMPLATE, method=cv2.LMEDS)
    if M is None:
        return rgb
    crop = cv2.warpAffine(rgb, M, (512, 512), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    y = model('ALBUM_GFPGAN').run(None, {'input': ((crop / 255 - .5) / .5).transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
    y = np.clip((y * .5 + .5) * 255, 0, 255) * weight + crop * (1 - weight)
    y += (crop.mean((0, 1)) - y.mean((0, 1)))[None, None]
    m = np.zeros((512, 512), np.float32)
    cv2.ellipse(m, (256, 280), (178, 222), 0, 0, 360, 1, -1)
    m = cv2.GaussianBlur(m, (0, 0), 20)
    inv = cv2.invertAffineTransform(M)
    h, w = rgb.shape[:2]
    back = cv2.warpAffine(np.clip(y, 0, 255).astype(np.uint8), inv, (w, h), flags=cv2.INTER_CUBIC)
    a = cv2.warpAffine(m, inv, (w, h))[..., None]
    return (back * a + rgb * (1 - a)).astype(np.uint8)


def parse(rgb):
    """the 19 parts as probabilities, on the square around his head (the parser wants a head and its shoulders)"""
    import cv2
    s = round(FACE * 2.35)
    x0, y0 = round(SIDE / 2 - s / 2), round(SIDE * .45 - s * .5)
    c = cv2.resize(rgb[y0:y0 + s, x0:x0 + s], (512, 512), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    c = ((c - [.485, .456, .406]) / [.229, .224, .225]).astype(np.float32).transpose(2, 0, 1)[None]
    ses = model('ALBUM_PARSE')
    z = ses.run(None, {ses.get_inputs()[0].name: c})[0][0]
    z = np.exp(z - z.max(0))
    z /= z.sum(0)
    out = np.zeros((19, SIDE, SIDE), np.float32)
    for i in range(19):
        out[i, y0:y0 + s, x0:x0 + s] = cv2.resize(z[i], (s, s), interpolation=cv2.INTER_CUBIC)
    return np.clip(out, 0, 1)


def light(rgb, skin, hair, lips=None, low=84):
    """his skin as skin, his face where it can be seen (Lab, by his own parts)"""
    import cv2
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    sk = lab[skin > .8]
    if len(sk) < 400:
        return rgb
    L, a, b = lab[..., 0], lab[..., 1] - 128, lab[..., 2] - 128
    ml, ma, mb = np.median(sk[:, 0]), np.median(sk[:, 1]) - 128, np.median(sk[:, 2]) - 128
    # the light: a hard shadow is softened (its broad shape only, never the features), then the whole face lifted or held
    lo, hi = np.percentile(sk[:, 0], [8, 92])
    if hi - lo > 78:
        w = (skin > .5).astype(np.float32)
        base = cv2.GaussianBlur(L * w, (0, 0), FACE * .13) / np.maximum(cv2.GaussianBlur(w, (0, 0), FACE * .13), .05)
        m = cv2.GaussianBlur(w, (0, 0), FACE * .03)
        L = L + (ml - base) * min(.55, (hi - lo - 78) / 90) * m
    want = np.clip(ml, low, 196)            # `low`: a reviewer saw a picture taken in the dark (casting `light`), never a dark man
    if abs(want - ml) > 1:
        if want > ml:                                            # sunk in the dark: the shadows open, the lights stay
            L = 255 * np.power(np.clip(L, 0, 255) / 255, np.clip(np.log(want / 255) / np.log(max(ml, 6) / 255), .55, 1))
        else:                                                    # burnt white: held back, all of it
            L = L * (1 - (1 - want / ml) * np.clip((L - 60) / 120, 0, 1))
        ml = want
    # the colour: a grey print is tinted as the printers did; else only what no skin can be is brought back to its edge
    grey = np.percentile(np.hypot(sk[:, 1] - 128, sk[:, 2] - 128), 75) < 11
    top = np.interp(ml, [70, 120, 200], [24, 32, 26])            # how rich skin can be at this light
    if grey:
        k = np.clip(np.interp(L, [20, 90, 170, 250], [.45, 1.05, 1, .45]), 0, 1.1)
        hue, ch = np.radians(57), 27
        ta, tb = np.cos(hue) * ch * k, np.sin(hue) * ch * k
        w = np.clip(skin * 1.0 + .35 * (1 - skin), 0, 1)
        a, b = ta * w, tb * w
    else:
        ang, ch = np.degrees(np.arctan2(mb, ma)), np.hypot(ma, mb)
        A, C = np.clip(ang, 44, 66), np.clip(ch, 17, top)
        if ang < -90 or ang > 156:
            A = 55
        da, db = np.cos(np.radians(A)) * C - ma, np.sin(np.radians(A)) * C - mb
        if ch > top:                                             # too rich: less of everything, not a shift
            s = top / ch
            a, b = a * (s + (1 - s) * (1 - skin)), b * (s + (1 - s) * (1 - skin))
            ch2 = top
            da, db = np.cos(np.radians(A)) * C - ma * s, np.sin(np.radians(A)) * C - mb * s
        a, b = a + da, b + db
        if lips is not None:                                     # a print's red ink on the lips is not lipstick
            over = np.clip(a - (np.cos(np.radians(A)) * C + 13), 0, None) * np.clip(lips, 0, 1)
            a = a - over * .8
        # hair: never blue, green or violet from the print; its own brown, blond, red, black or grey stays
        hr = hair > .6
        if hr.sum() > 400:
            ha, hb = np.median(a[hr]), np.median(b[hr])
            w = np.clip(hair, 0, 1)
            a = a + (np.clip(ha, 0, 16) - ha) * w
            b = b + (np.clip(hb, 1, 34) - hb) * w
            a = np.where(hair > .3, np.clip(a, -3, 24), a)
            b = np.where(hair > .3, np.maximum(b, -4), b)
        # a patch of the scan far from the rest of his skin (a stain, a stage light) comes most of the way back
        ca, cb = np.cos(np.radians(A)) * C, np.sin(np.radians(A)) * C
        d = np.hypot(a - ca, b - cb)
        pull = np.clip((d - 16) / 20, 0, .8) * np.clip(skin, 0, 1)
        a, b = a + (ca - a) * pull, b + (cb - b) * pull
    out = np.dstack([np.clip(L, 0, 255), np.clip(a + 128, 0, 255), np.clip(b + 128, 0, 255)]).astype(np.uint8)
    return cv2.cvtColor(out, cv2.COLOR_LAB2RGB)


def quality(f, k, parts, inside):
    """0..1 how well this picture shows him, and why not"""
    why = []
    q = f['score']
    t = turn(f)
    q *= 1 - .75 * max(0, t - .18)
    if t > .55:
        why.append('turned away')
    px = FACE / k
    q *= np.interp(px, [22, 45, 90, 200], [.15, .42, .74, 1])         # a large clear face before anything else
    hat = parts[HAT].sum() / max(parts[HEAD].sum(0).sum(), 1)
    q *= 1 - min(.5, hat * 2.5)
    y0, y1, x0, x1 = round(SIDE * .45 - FACE * .3), round(SIDE * .45 + FACE * .45), round(SIDE / 2 - FACE * .28), round(SIDE / 2 + FACE * .28)
    whole = float((parts[[c for c in HEAD if c not in (HAIR, HAT)]].sum(0)[y0:y1, x0:x1] > .5).mean())
    q *= np.interp(whole, [.6, .85, .96], [.1, .7, 1])
    if whole < .72:
        why.append('face covered')
    top = inside[round(SIDE * .45 - FACE * .95):round(SIDE * .45 - FACE * .5), round(SIDE / 2 - FACE * .3):round(SIDE / 2 + FACE * .3)]
    crown = float((top > 0).mean())                              # the crown of his head is on the picture
    q *= np.interp(crown, [.15, .6, 1], [.55, .9, 1])
    return float(q), why


def look(rgb, which=0):
    """find, turn, cut and judge one picture: a dict, or None when there is no face in it"""
    fs = find(rgb)
    if not fs or fs[0]['score'] < .6:
        return None
    f = fs[min(which, len(fs) - 1)]          # a reviewer may say it is another face on the picture
    im, inside, M, k = upright(rgb, f)
    parts = parse(im)
    q, why = quality(f, k, parts, inside)
    return {'rgb': im, 'inside': inside, 'M': M, 'k': k, 'parts': parts, 'q': q, 'why': why, 'f': f}


def head(card):
    """what cards.head_cut returned, cut by parts. `card` is a PIL picture, or a dict `look` made"""
    import cv2
    from PIL import Image
    if isinstance(card, dict):
        s = card
    else:
        s = look(flat(card))
    if not s:
        return None
    five = np.vstack([move(s['f']['eyes'], s['M']), move(s['f']['nose'], s['M']), move(s['f']['mouth'], s['M'])])
    px = FACE / s['k']
    rgb, parts = s['rgb'], s['parts']
    if px < 230:                  # a large clear print needs no help
        rgb = restore(rgb, five, float(np.interp(px, [40, 120, 230], [.9, .7, .3])))
        parts = parse(rgb)
    skin, hair = parts[[1, 7, 8, 10]].sum(0), parts[HAIR] + parts[HAT] * .0
    rgb = light(rgb, np.clip(skin, 0, 1), np.clip(hair, 0, 1), cv2.dilate(parts[[11, 12, 13]].sum(0), np.ones((5, 5))), s.get('light') or 84)
    # the head is its own parts
    ab = cv2.GaussianBlur(cv2.cvtColor(s['rgb'], cv2.COLOR_RGB2LAB), (0, 0), 3).astype(np.float32)[..., 1:] - 128
    loud = np.hypot(ab[..., 0], ab[..., 1]) > 34      # a red seat, a green board above his hair is not his hat
    a = np.clip(parts[HEAD].sum(0) - parts[HAT] * loud, 0, 1)
    solid = (a > .5).astype(np.uint8)
    if s.get('dome'):             # a reviewer drew where his hair ends: [left, right, top] from between his eyes, in face heights
        lo, hi, up = (v * FACE for v in s['dome'])
        yy, xx = np.mgrid[0:SIDE, 0:SIDE].astype(np.float32)
        dx, dy = xx - SIDE / 2, SIDE * .45 - yy
        past = (dx < -lo) | (dx > hi) | ((dy > 0) & ((dx - (hi - lo) / 2) ** 2 / ((hi + lo) / 2) ** 2 + (dy / up) ** 2 > 1))
        solid[past & ((parts[[1, 7, 8, 9, 10]].sum(0) < .4) | (dy > FACE * .36))] = 0   # his cheeks and his ears are never cut
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid)
    if n < 2:
        return None
    mid = lab[round(SIDE * .45 - 30):round(SIDE * .45 + 60), round(SIDE / 2 - 40):round(SIDE / 2 + 40)]
    ids = np.bincount(mid.ravel(), minlength=n)[1:]
    if not ids.max():
        return None
    one = (lab == 1 + int(ids.argmax())).astype(np.uint8)
    cs, _ = cv2.findContours(one, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)      # no hole in a head
    one = cv2.drawContours(np.zeros_like(one), cs, -1, 1, -1)
    # a line cut with scissors: the parser's pixel steps smoothed away
    soft = cv2.GaussianBlur(one.astype(np.float32), (0, 0), 3.4)
    al = np.clip((soft - .5) * 5 + .42, 0, 1)
    # hair cut flat by the card's own edge is rounded off, not left as a box
    ys = np.where((one > 0).any(1))[0]
    top = ys.min()
    if (s['inside'][max(0, top - 6), :][one[top + 4] > 0] == 0).any() or (one[top + 3] > 0).sum() > FACE * .55:
        cx = SIDE / 2
        yy, xx = np.mgrid[0:SIDE, 0:SIDE].astype(np.float32)
        cols = np.where((one[top:top + round(FACE * .6)] > 0).any(0))[0]
        rx, cxx = (cols.max() - cols.min()) / 2 + 4, (cols.max() + cols.min()) / 2
        ry = max(FACE * .5, rx * .72)
        dome = ((xx - cxx) / rx) ** 2 + ((yy - (top + ry)) / ry) ** 2
        cap = np.where(yy < top + ry, np.clip((1.02 - dome) * 14, 0, 1), 1)
        al = al * cap
    al = al * (cv2.erode(s['inside'], np.ones((5, 5), np.uint8)) > 0)
    face = parts[[1, 2, 3, 4, 5, 10, 11, 12, 13]].sum(0) * one
    fy = np.where((face[:, round(SIDE / 2 - FACE * .12):round(SIDE / 2 + FACE * .12)] > .5).any(1))[0]
    chin = float(fy.max()) if len(fy) else SIDE * .45 + FACE * .62
    chin = float(np.clip(chin, SIDE * .45 + FACE * .5, SIDE * .45 + FACE * .8))
    # his jaw, read from the cut itself: seventeen points from ear to ear, as the landmark model gave
    ey = SIDE * .45
    jaw = []
    col = one.copy()
    for i in range(17):
        t = abs(i - 8) / 8
        y = chin - (chin - ey) * t ** 1.9
        row = np.where(face[int(min(y, chin - 3))] > .5)[0]
        row = row[(row > SIDE / 2 - FACE * .62) & (row < SIDE / 2 + FACE * .62)]
        lo, hi = (row.min(), row.max()) if len(row) > 8 else (SIDE / 2 - FACE * .3, SIDE / 2 + FACE * .3)
        jaw.append((float(lo if i < 8 else hi if i > 8 else (lo + hi) / 2), float(y)))
    cx = (jaw[3][0] + jaw[13][0]) / 2
    w_jaw = max(jaw[13][0] - jaw[3][0], FACE * .5)
    w_face = max(jaw[16][0] - jaw[0][0], FACE * .6)
    m = (parts[1] > .8) & (np.mgrid[0:SIDE, 0:SIDE][0] > ey + FACE * .12)
    ref = np.median(rgb[m].astype(np.float32), axis=0) if m.sum() > 300 else np.array([190, 145, 115], np.float32)
    n_half = w_jaw / 2 * .62
    u = np.linspace(-1, 1, int(2 * n_half) + 1)[:, None]
    under = rgb[int(chin - FACE * .12):int(chin - FACE * .03), int(cx - w_jaw * .15):int(cx + w_jaw * .15)].reshape(-1, 3).mean(-1)
    beard = float(np.clip(((1 - np.median(under) / max(ref.mean(), 1)) - .12) / .25, 0, 1)) if len(under) else 0.0
    out = np.dstack([rgb, (al * 255).astype(np.uint8)])
    f = (round(cx - FACE / 2), round(ey - FACE * .42), FACE, FACE)
    return {'im': Image.fromarray(out, 'RGBA'), 'f': f, 'chin': chin, 'jaw_top': float(min(jaw[4][1], jaw[12][1])), 'neck_end': int(chin),
            'neck_l': cx - n_half, 'neck_r': cx + n_half, 'neck_row': ref[None] * .8 * (1 - .2 * u ** 2), 'jaw': jaw, 'cx': cx, 'skin': ref,
            'jaw_w': float(w_jaw), 'face_w': float(w_face), 'beard': beard, 'q': s['q'], 'why': s['why']}


def flat(im):
    """a picture as plain RGB; a cut-out stands on a neutral ground"""
    from PIL import Image
    if im.mode in ('RGBA', 'LA', 'P'):
        c = im.convert('RGBA')
        g = Image.new('RGBA', c.size, (206, 206, 206, 255))
        g.alpha_composite(c)
        im = g
    return np.array(im.convert('RGB'))
