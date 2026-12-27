"""LIFE · the picture beside a person's words (owner, 25.12.2026: "a designed, unique profile picture for every character's dialogue balloon,
always right for the age, as realistic as if they were real people. For all of them"). Rules life-drive-sheets-bind, life-one-face-every-club.

His own sheet or plate, the same one his head in the game is made from (fit.py WHO), cut out of its background, framed alike, in one
photograph's light, with a place of his own out of focus behind him. What is red on his clothes is taken to grey and written apart
(`<id>-c.webp`): the club's colour is laid there on the page, so one picture serves every club.

  python portraits.py <sheets> <face_landmarker.task> <selfie_multiclass.tflite> [id ...]
"""
import sys, os, re, json, numpy as np, cv2, mediapipe as mp
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
SHEETS, TASK, SEG, ONLY = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); ART = os.path.join(ROOT, 'public/life/art'); OUT = os.path.join(ROOT, 'public/life/assets/portraits')
fit = open(os.path.join(HERE, 'fit.py')).read(); WHO = eval(re.search(r'^WHO = (\{.*?^\})', fit, re.S | re.M).group(1)); EYE = eval(re.search(r'^EYE = (\[.*\])', fit, re.M).group(1)); BROW = eval(re.search(r'^BROW = (\[.*?\])', fit, re.M).group(1)); WHOLE = eval(re.search(r'^WHOLE = (\{.*\})', fit, re.M).group(1))
PANELS = eval(re.search(r'^PANELS = (\{.*?\})', fit, re.M).group(1)); FIVE = eval(re.search(r'^FIVE = (\(.*?\))', fit, re.M).group(1))
# the plates of the people no head was fitted for: the same picture their lines have always had
MORE = {'aliza': '@Aliza', 'dudu': '@Dudu', 'limor': '@Limor', 'liron': '@Liron', 'melamed': '@Melamed', 'freddy': '@Freddy', 'asaf': '@Asaf', 'yaron': '@Yaron', 'yosef': '@Yosef', 'teacher': '@Teacher', 'usher': '@Usher', 'vendor': '@Vendor', 'soko': '@Soko', 'veteran': '@SupporterB', 'driver': '@Driver'}
# and the side people from the owner's own sheets of them (27.12.2026), as their heads in the street are (fit.py: '#sheet.panel')
MORE.update({re.sub('^cast-(crowd-)?', '', k): v[1] for k, v in WHO.items() if v[1][0] == '#'})
# one picture for two ages of one sheet (portraits.ts knows which years each stands for)
SAME = {'pogi-8', 'pogi-18', 'amit-teen'}
# beads and a checked shirt are his own, not the club's
PLAIN = {'melamed', 'ofir-adult-2'}
BARE = {'amit-adult', 'amit-young'}
# his friends in their twenties: the picture of the man, before the grey and before the hairline went (his own hair's dark, BGR; true: the hairline is filled)
YOUNG = {'ofir-young': ('@Ofir40', (20, 24, 31), True), 'efi-young': ('@Efi44', (20, 25, 34), False), 'amit-young': ('@Amit40', (19, 25, 35), False)}
# where he stands: a place of the game's own, out of focus
PLACE = json.load(open(os.path.join(HERE, 'places.json')))
W, H = 312, 380  # the balloon's slot, for a phone's three pixels to one
face = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=TASK), num_faces=1, min_face_detection_confidence=.15))
seg = V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=P.BaseOptions(model_asset_path=SEG), output_confidence_masks=True, output_category_mask=False))
def shot(name):
    if name[0] == '+': return cv2.imread(f'{SHEETS}/{name[1:]}.png')
    if name[0] == '@': im = cv2.imread(f'{ART}/face{name[1:]}.webp'); return cv2.resize(im, None, fx=3, fy=3, interpolation=cv2.INTER_LANCZOS4)
    if name[0] == '#':  # a panel of the sheet, without its frame and the name under it
        sheet, k = name[1:].rsplit('.', 1); im = cv2.imread(f'{SHEETS}/{sheet}.png'); h, w = PANELS[5 if sheet in FIVE else 3]; k = int(k); return cv2.resize(im[6:h - 8, k * w + 6:(k + 1) * w - (12 if w < 400 else 34)], None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
    if name in WHOLE: f, _, k = WHOLE[name]; im = cv2.imread(f'{SHEETS}/{f}'); y1, x0, x1 = {'rafi-56': (420, 60, 460), 'batya-60': (1150, 60, 1130), 'barry-60': (330, 30, 410)}[name]; return cv2.resize(im[0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
    return cv2.resize(cv2.imread(f'{SHEETS}/{name}.png')[0:420, 230:640], None, fx=4, fy=4, interpolation=cv2.INTER_LANCZOS4)
def marks(im):
    r = face.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(im, cv2.COLOR_BGR2RGB)))
    if not r.face_landmarks: return None
    h, w = im.shape[:2]; return np.array([[p.x * w, p.y * h] for p in r.face_landmarks[0]])
def parts(im):
    r = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(im, cv2.COLOR_BGR2RGB))); return np.stack([m.numpy_view().squeeze() for m in r.confidence_masks], 2)
def cut(im, person):
    """a clean edge: the segmenter says who, the flat background says exactly where"""
    h, w = im.shape[:2]; ring = np.concatenate([im[:max(4, h // 12), :max(8, w // 8)].reshape(-1, 3), im[:max(4, h // 12), -max(8, w // 8):].reshape(-1, 3)]).astype(np.float32); bg = np.median(ring, 0)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); bl = cv2.cvtColor(np.uint8([[bg]]), cv2.COLOR_BGR2LAB).astype(np.float32)[0, 0]; d = np.linalg.norm((lab - bl) * [.8, 1.3, 1.3], axis=2)
    g = np.full((h, w), cv2.GC_PR_BGD, np.uint8); k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)); sure = cv2.erode(np.uint8(person > .8), k); g[person > .5] = cv2.GC_PR_FGD; g[sure > 0] = cv2.GC_FGD; g[cv2.dilate(np.uint8(person > .12), np.ones((41, 41), np.uint8)) == 0] = cv2.GC_BGD; g[(d < 5) & (person < .6)] = cv2.GC_BGD
    small = cv2.resize(im, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); gs = cv2.resize(g, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST); cv2.grabCut(small, gs, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    a = cv2.resize(np.float32((gs == 1) | (gs == 3)), (w, h), interpolation=cv2.INTER_LINEAR); n, lb, st, _ = cv2.connectedComponentsWithStats(np.uint8(a > .5)); a *= lb == (1 + np.argmax(st[1:, 4]))
    # single hairs at the edge: as far as they stand out from the flat ground
    edge = cv2.dilate(a, np.ones((13, 13))) - cv2.erode(a, np.ones((9, 9))); return np.where(edge > .3, np.minimum(np.maximum(cv2.GaussianBlur(a, (0, 0), 2), 0), np.clip((d - 6) / 26, 0, 1) * 1.15), a).clip(0, 1), bg
def photo(name):
    p = os.path.join(ROOT, 'public', name); im = cv2.imread(p); h, w = im.shape[:2]; k = max(W / w, H / h) * 1.25; im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); y, x = (im.shape[0] - H) // 2, (im.shape[1] - W) // 2; return im[y:y + H, x:x + W]
def younger(im, m, hair, fill):
    h, w = im.shape[:2]; p = parts(im); H_ = np.clip(p[:, :, 1] * 1.3 - .15, 0, 1); f = im.astype(np.float32); eye = np.linalg.norm(m[473] - m[468]); rng = np.random.default_rng(3)
    if fill:  # short hair from the brow's own line up, over the skin that is bare in the picture: grain by grain, thinner at its edge
        up = (m[10] - m[152]) / np.linalg.norm(m[10] - m[152]); line = m[[234, 127, 162, 21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 389, 356, 454]] + up * eye * .1; z = np.zeros((h, w), np.uint8); cv2.fillPoly(z, [np.int32(np.vstack([line, line[-1] + up * eye * 4, line[0] + up * eye * 4]))], 255)
        far = np.clip(cv2.distanceTransform(z, cv2.DIST_L2, 5) / (eye * .42), 0, 1); man = cv2.erode(np.float32(p[:, :, 0] < .4), np.ones((5, 5))); grain = np.zeros((h, w), np.float32)
        for a in (-18, 0, 18): q = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 1.1); ker = cv2.warpAffine(np.float32(np.eye(1, 81, 40).reshape(9, 9)) * 0 + np.float32(np.arange(81).reshape(9, 9) % 9 == 4), cv2.getRotationMatrix2D((4, 4), a, 1), (9, 9)); grain += cv2.filter2D(q, -1, ker / ker.sum())
        grain /= grain.std(); on = cv2.GaussianBlur(np.clip(far * 1.5 - .12 + grain * .3 * (1 - far), 0, 1), (0, 0), eye * .012) * man; H_ = H_ * (1 - on); lum = cv2.GaussianBlur(f @ np.float32([.114, .587, .299]), (0, 0), eye * .1); lum /= max(1, np.median(lum[(far > .5) & (man > .5)])); new = np.float32(hair)[None, None] * (1.05 * np.clip(lum, .6, 1.3) ** 1.6 * (1 + .2 * grain))[:, :, None]; f = f * (1 - on[:, :, None] * .93) + new * on[:, :, None] * .93
    # nor any grey in his beard
    hsv = cv2.cvtColor(np.uint8(np.clip(f, 0, 255)), cv2.COLOR_BGR2HSV); z = np.zeros((h, w), np.uint8); cv2.fillPoly(z, [np.int32(m[[234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454, 2]])], 255); mouth = np.zeros((h, w), np.uint8); cv2.fillPoly(mouth, [np.int32(m[[61, 40, 37, 0, 267, 270, 291, 321, 405, 17, 181, 91]])], 255)
    b = cv2.GaussianBlur(np.clip((105 - hsv[:, :, 1].astype(np.float32)) / 35, 0, 1) * (z > 0) * (mouth == 0), (0, 0), eye * .02)[:, :, None]; f = f * (1 - b * .8) + (np.float32(hair) * .8 + f * np.float32([.36, .42, .5])) * b * .8
    lum = im @ np.float32([.114, .587, .299]); g = np.clip(lum / max(1, np.median(lum[p[:, :, 1] > .8])), .3, 1.9) ** .8; dark = np.float32(hair)[None, None] * 1.15 * g[:, :, None]; return np.uint8(np.clip(f * (1 - H_[:, :, None] * .9) + dark * H_[:, :, None] * .9, 0, 255))
os.makedirs(OUT, exist_ok=True)
for id, src in {**{k: v[1] for k, v in WHO.items() if k[:5] != 'cast-'}, **MORE, **{k: v[0] for k, v in YOUNG.items()}}.items():
    if id in SAME: continue
    if ONLY and id not in ONLY: continue
    im = shot(src); m = marks(im)
    if id in YOUNG: im = younger(im, m, *YOUNG[id][1:])
    if m is None: # a plate in profile: framed by its own hair and skin
        p = parts(im); on = (p[:, :, 1] + p[:, :, 3]) > .5; ys, xs = np.where(on)
        if len(ys) < 50: print(id, 'NO HEAD'); continue
        top, low = np.percentile(ys, 1), np.percentile(ys, 97); mid = np.array([np.median(xs), top + (low - top) * .48]); eye = (low - top) * .33
    else: mid = (m[468] + m[473]) / 2; eye = max(np.linalg.norm(m[473] - m[468]), np.linalg.norm(m[152] - m[10]) * .47)
    k = W * .235 / eye; mid[1] += eye * .12
    # a plate that ends at the collar is taken closer, never drawn on below its own edge
    room = im.shape[0] - 6 - mid[1]; k = min(max(k, H * .545 / room), k * 1.22); low = max(0, H * .545 - room * k)
    M = np.float32([[k, 0, W / 2 - mid[0] * k], [0, k, H * .455 + low - mid[1] * k]])
    # a sheet's panel cuts his hair at its own top: the picture starts there too, as a close photograph does, and never past its sides
    if src[0] == '#':
        h, w = im.shape[:2]; k = max(k, H / h * (1 if w < 800 else .95), W / w); M = np.float32([[k, 0, min(0, max(W - w * k, W / 2 - mid[0] * k))], [0, k, 0]])
    if k < .5: im = cv2.GaussianBlur(im, (0, 0), .35 / k)
    p = parts(im); a, bg = cut(im, 1 - p[:, :, 0]); put = lambda x, b=cv2.BORDER_REPLICATE: cv2.warpAffine(x, M, (W, H), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC, borderMode=b)
    F, A, C = put(im).astype(np.float32), np.clip(put(np.float32(a)), 0, 1), np.clip(put(np.float32(p[:, :, 4] + p[:, :, 5])), 0, 1)
    if src[0] == '@': F = cv2.fastNlMeansDenoisingColored(np.uint8(np.clip(F, 0, 255)), None, 9, 16, 5, 17); F = cv2.bilateralFilter(F, 9, 34, 5).astype(np.float32)
    # the ground's own colour out of the hair's edge
    # (what is half ground is painted on from the hair or cloth beside it, never divided out: that drew a black line round him)
    pure = np.float32(cv2.erode(A, np.ones((5, 5))) > .97); wide = F.copy(); gone = pure < .5; near, far = np.zeros_like(F), np.zeros((H, W), np.float32)
    for q in (1.6, 4, 11, 30, 80):
        w = cv2.GaussianBlur(pure, (0, 0), q); c = cv2.GaussianBlur(F * pure[:, :, None], (0, 0), q) / np.maximum(w, 1e-5)[:, :, None]; t = np.clip(w / .12, 0, 1) * (1 - far); near += c * t[:, :, None]; far += t
    wide[gone] = (near / np.maximum(far, 1e-4)[:, :, None])[gone]; own = np.clip((A - .55) / .45, 0, 1)[:, :, None] * .6; F = np.where(gone[:, :, None], F * own + wide * (1 - own), F); A = np.clip((cv2.GaussianBlur(A, (0, 0), .9) - .22) / .7, 0, 1)
    # Amit wears no glasses (rule life-cast-is-the-workers): the thin rims come off, never an eye or a brow
    if id in BARE:
        n = np.hstack([m, np.ones((len(m), 1))]) @ M.T; g8 = np.uint8(np.clip(F, 0, 255)); g = cv2.cvtColor(g8, cv2.COLOR_BGR2GRAY); el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)); line = np.maximum(cv2.morphologyEx(g, cv2.MORPH_BLACKHAT, el), cv2.morphologyEx(g, cv2.MORPH_TOPHAT, el)); keep = np.zeros((H, W), np.uint8)
        for ids, by in ((EYE[0], 5), (EYE[1], 5), (BROW[:10], 3), (BROW[10:], 3)): z = np.zeros((H, W), np.uint8); cv2.fillPoly(z, [cv2.convexHull(np.int32(n[ids]))], 255); keep |= cv2.dilate(z, np.ones((by, by), np.uint8))
        zone = np.zeros((H, W), np.uint8); e0, e1 = n[468], n[473]; d = np.linalg.norm(e1 - e0); cv2.fillPoly(zone, [np.int32([e0 + [-d * .75, -d * .3], e1 + [d * .75, -d * .3], e1 + [d * .75, d * .48], e0 + [-d * .75, d * .48]])], 255); rims = cv2.dilate(np.uint8((line > 7) & (zone > 0) & (keep == 0)) * 255, np.ones((3, 3), np.uint8))
        F = cv2.inpaint(g8, rims, 5, cv2.INPAINT_TELEA).astype(np.float32)
    # one light for everybody: skin as bright as the next man's, a window from his right, his left falls off
    skin = np.clip(put(np.float32(p[:, :, 3])), 0, 1) > .7; lum = F @ np.float32([.114, .587, .299]); have = np.median(lum[skin & (A > .9)]) if (skin & (A > .9)).sum() > 80 else 135
    g = np.clip(np.log(np.clip(.58 + .12 * (have - 135) / 135, .4, .7)) / np.log(max(.2, min(.9, have / 255))), .75, 1.35); F = 255 * np.clip(F / 255, 0, 1) ** g
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u, v = xx / W - .5, yy / H - .5; key = 1.1 - .34 * np.clip(u + .12, 0, 1) - .3 * np.clip(v - .12, 0, 1); F *= key[:, :, None]
    # what is red on his clothes: written apart, and grey here
    hsv = cv2.cvtColor(np.uint8(np.clip(F, 0, 255)), cv2.COLOR_BGR2HSV).astype(np.float32); hue = np.minimum(hsv[:, :, 0], 180 - hsv[:, :, 0]); under = 1. if m is None else np.clip((yy - (M @ np.append(m[17], 1))[1] - 4) / 6, 0, 1)
    red = np.clip((hsv[:, :, 1] - 95) / 35, 0, 1) * np.clip((15 - hue) / 4, 0, 1) * np.clip((hsv[:, :, 2] - 14) / 14, 0, 1) * np.clip(C * 1.8 - .5, 0, 1) * under * A; red = cv2.GaussianBlur(cv2.morphologyEx(red, cv2.MORPH_CLOSE, np.ones((5, 5))), (0, 0), .8)
    # and the thin red seam that is left where it meets the cream
    seam = cv2.dilate(np.float32(red > .5), np.ones((9, 9))) * np.clip((hsv[:, :, 1] - 40) / 40, 0, 1) * np.clip((13 - hue) / 4, 0, 1) * np.clip(C * 3, 0, 1) * under; red = np.maximum(red, seam * np.clip(A * 2, 0, 1))
    if (red > .5).sum() < 200 or id in PLAIN: red[:] = 0
    grey = np.clip(F.max(2) * 255 / 200, 0, 255)  # as light as it was: burgundy stays the darker cloth
    F = F * (1 - red[:, :, None]) + grey[:, :, None] * red[:, :, None]
    if src[0] == '#' and M[1, 1] * im.shape[0] < H:  # under the panel's edge his clothes go on, into the shade
        e = int(M[1, 1] * im.shape[0]) - 3; F[e:] = cv2.GaussianBlur(np.repeat(F[e - 1:e], H - e, 0), (31, 1), 9); F *= np.clip(1 - .7 * (yy - e + 62) / (H - e + 62), .3, 1)[:, :, None]
    # his place behind him, out of focus, cooler and darker than he is
    B = photo(PLACE.get(id) or PLACE[id.split('-')[0]]).astype(np.float32); B = cv2.GaussianBlur(B, (0, 0), 9); lights = np.clip(B.mean(2) - 150, 0, 105) / 105; B = B * (1 + .25 * lights[:, :, None]); l = B.mean(2, keepdims=True); B = l + (B - l) * .62; B = B * (78 / max(40, B.mean())) * (1.12 - .5 * (u * u + v * v) * 2)[:, :, None]
    # the light of it on his far edge
    soft = cv2.GaussianBlur(A, (0, 0), 5); next_ = np.hstack([soft[:, 7:], np.repeat(soft[:, -1:], 7, 1)]); rim = np.clip(soft - next_, 0, 1) * A; F += rim[:, :, None] * np.float32([205, 196, 184]) * .22
    im = B * (1 - A[:, :, None]) + F * A[:, :, None]; soft = cv2.GaussianBlur(im, (0, 0), 1.1); im = im + (im - soft) * (.55 if src[0] != '@' else .2); im += np.random.default_rng(7).normal(0, 2.0, (H, W, 1))
    cv2.imwrite(f'{OUT}/{id}.webp', np.uint8(np.clip(im, 0, 255)), [cv2.IMWRITE_WEBP_QUALITY, 86]); has = bool(red.any())
    f = f'{OUT}/{id}-c.webp'
    if has: small = cv2.resize(np.uint8(np.clip(red, 0, 1) * 255), (W // 2, H // 2), interpolation=cv2.INTER_AREA); cv2.imwrite(f, np.dstack([np.full(small.shape, 255, np.uint8)] * 3 + [small]), [cv2.IMWRITE_WEBP_QUALITY, 80])
    elif os.path.exists(f): os.remove(f)
    print(id, src, 'k', round(float(k), 2), 'cloth' if has else '')
list_ = sorted(f[:-5] for f in os.listdir(OUT) if not f.endswith('-c.webp')); json.dump({n: int(os.path.exists(f'{OUT}/{n}-c.webp')) for n in list_}, open(os.path.join(ROOT, 'lib/life/hood/portraits.json'), 'w'), indent=0)
