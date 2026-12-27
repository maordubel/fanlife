"""LIFE · the face of every person, taken from the owner's own character sheets and THE WORKER's plates (docs/rules/life-drive-sheets-bind.md).

A sheet and the head that stands for it are read with the same landmarks. The head is then moved onto the sheet's proportions (a smooth
field, `a` + `w` below), and the sheet's own face is cut out, levelled and laid on it: `public/life/assets/faces/<id>.webp`, `faces.json`.

  node scripts/life/faces/rest.mjs <rest>            the heads, flat on
  python fit.py <rest> <sheets> <face_landmarker.task> [id ...]
"""
import sys, os, json, numpy as np, cv2, mediapipe as mp
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
REST, SHEETS, TASK, ONLY = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); ART = os.path.join(ROOT, 'public/life/art'); OUT = os.path.join(ROOT, 'public/life/assets/faces'); DATA = os.path.join(ROOT, 'lib/life/rush-render/human/faces.json')
# who: the head it is laid on, and the picture it is (a sheet of the Drive's first; a plate of THE WORKER where the Drive has none)
# then: how light his skin is (linear), and what the picture needs: `calm` a hard-edged plate softened, `half` lit or turned from one side: the good half stands for both,
# `rims` thin glasses taken off (Amit wears none), `grin` handled by itself, `grey` a plate saved in few colours, its half-tones grey: one skin over all of it, `shut` what stands between his lips is no grin, `turn` a head turned from us brought round by its depth, `lids` eyes narrower than the head's, `beard` a dark beard kept dark
WHO = {
  'pogi-6': ('look-hta-pogi-6', 'hero-6', .4), 'pogi-8': ('look-hta-pogi-8', 'hero-6', .4), 'pogi-12': ('look-hta-pogi-12', 'hero-12', .37), 'pogi-15': ('look-hta-pogi-15', 'hero-15', .36), 'pogi-18': ('look-hta-pogi-18', 'hero-15', .4),
  'pogi-adult': ('look-hta-pogi-adult', '@Pogi32', .37), 'pogi-adult-2': ('look-hta-pogi-adult', '@Pogi47', .37),
  'rachel': ('look-hta-rachel', 'mum-36', .4), 'rachel-2': ('look-hta-rachel', 'mum-57', .41), 'rachel-3': ('look-hta-rachel', 'mum-78', .42),
  'kobi': ('look-hta-kobi', 'dad-38', .38), 'kobi-2': ('look-hta-kobi', '@Kobi62', .36), 'kobi-3': ('look-hta-kobi', 'dad-82', .37, 'rims'),
  'ofir': ('look-hta-ofir', 'friend-8', .39), 'ofir-teen': ('look-hta-ofir-teen', '@Ofir90', .37, 'calm'), 'ofir-adult': ('look-hta-ofir-adult', '@Ofir40', .35), 'ofir-adult-2': ('look-hta-ofir-adult', 'friend-56', .36),
  'efi': ('look-hta-efi', '@Efi', .38, 'calm'), 'efi-teen': ('look-hta-efi-teen', '@Efi96', .38, 'calm'), 'efi-adult': ('look-hta-efi-adult', '@Efi44', .36),
  'amit': ('look-hta-amit', '@Amit', .41, 'calm hard'), 'amit-teen': ('look-hta-amit-teen', '@Amit', .4, 'calm hard'), 'amit-adult': ('look-hta-amit-adult', '@Amit40', .37, 'half rims turn'),
  'keren': ('look-hta-keren', '@Keren', .4, 'calm half'), 'keren-teen': ('look-hta-keren-teen', '+keren-90', .39), 'keren-adult': ('look-hta-keren-adult', '@Keren40', .38),
  'kiosk': ('look-hta-kiosk', 'rafi-56', .335), 'ilan': ('look-hta-ilan', 'kiosk-56', .37), 'neighbour': ('look-hta-neighbour', 'batya-60', .43), 'yonatan': ('look-hta-yonatan', 'wild-11', .4), 'barry': ('look-hta-barry', 'barry-60', .38, 'half'),
  # the people of the cast book, each on the shared body he stands on. The three real people are not here: their pictures are not reworked
  'cast-freddy': ('cast-freddy', '@Freddy', .36, 'half turn'), 'cast-melamed': ('cast-melamed', '@Melamed', .34, 'half turn'), 'cast-teacher': ('cast-teacher', '#R2.1B.0', .4, 'rims'),
  # the owner's sheets of the side people (27.12.2026): '#sheet.panel', the portrait over the name
  'cast-melanie': ('cast-melanie', '#R2.2.1', .27, 'calm half'), 'cast-gur-katamin': ('cast-gur-katamin', '#R2.2.2', .42),
  'cast-crowd-erez': ('cast-crowd-erez', '#09.0', .35), 'cast-crowd-inbal': ('cast-crowd-inbal', '#09.1', .42, 'half'), 'cast-crowd-lior': ('cast-crowd-lior', '#09.2', .39, 'rims'), 'cast-crowd-shani': ('cast-crowd-shani', '#09.3', .41), 'cast-crowd-noam': ('cast-crowd-noam', '#09.4', .41, 'rims'),
  'cast-yosef': ('cast-yosef', '#R3.4.0', .32, 'lids beard'),
  'cast-michal': ('cast-michal', '#11.0', .37, 'rims'), 'cast-alex': ('cast-alex', '#11.1', .38), 'cast-adam': ('cast-adam', '#11.2', .38), 'cast-coach': ('cast-coach', '#11.3', .35), 'cast-ilan-broadcast': ('cast-ilan-broadcast', '#11.4', .37),
  'cast-pl-winger': ('cast-pl-winger', '#12.0', .37, 'half'), 'cast-pl-keeper': ('cast-pl-keeper', '#12.1', .41, 'half'), 'cast-pl-stopper': ('cast-pl-stopper', '#12.2', .36),
  'cast-usher': ('cast-usher', '@Usher', .34, 'calm'), 'cast-vendor': ('cast-vendor', '@Vendor', .36, 'calm'), 'cast-yaron': ('cast-yaron', '#R2.1B.1', .42),
}
# single approved pictures of the Drive: the file, where the head is in it, how much larger it is read
WHOLE = {'rafi-56': ('rafi-56.png', (0, 240, 140, 380), 5), 'batya-60': ('batya-60.jpg', (100, 900, 240, 960), 1.4), 'barry-60': ('barry-60.png', (20, 205, 130, 300), 5)}
BOX = (-3.4, 3.4, -4.8, 2.6); PX = 40  # the cut-out, in half eye spacings from between the eyes; pixels to one
OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
EYE = [[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246], [263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466]]
LIPS = [61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185]; INNER = [78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191]
BROW = [70,63,105,66,107,46,53,52,65,55,300,293,334,296,336,276,283,282,295,285]; NOSE = [168,6,197,195,5,4,1,2,98,327,129,358,48,278,64,294]; CHEEK = [50,280,205,425,117,346,187,411,123,352,192,416,152,199,200]
USE = sorted(set(OVAL + EYE[0] + EYE[1] + LIPS + BROW + NOSE + CHEEK))
L = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=TASK), num_faces=1, min_face_detection_confidence=.2))
def marks(img, deep=False):
    r = L.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(img, cv2.COLOR_BGR2RGB)))
    if not r.face_landmarks: raise SystemExit('no face')
    h, w = img.shape[:2]; return np.array([[p.x * w, p.y * h] + ([p.z * w] if deep else []) for p in r.face_landmarks[0]])
FIVE = ('02', '02B', '03', '09', '11', 'R2.4', 'R2.5')
PANELS = {3: (370, 512), 5: (372, 307)}  # a sheet of three people, or of five: how tall the portrait is, how wide
ALONE = {'R3.4': (800, 540)}  # a sheet of one person: his portrait fills its first panel
def picture(name):
    if name[0] == '#':
        sheet, k = name[1:].rsplit('.', 1); im = cv2.imread(f'{SHEETS}/{sheet}.png'); h, w = ALONE.get(sheet) or PANELS[5 if sheet in FIVE else 3]; k = int(k)
        return cv2.copyMakeBorder(cv2.resize(im[6:h - 8, k * w + 6:(k + 1) * w - 4], None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4), 90, 90, 90, 90, cv2.BORDER_REPLICATE)
    if name[0] == '+': return cv2.copyMakeBorder(cv2.imread(f'{SHEETS}/{name[1:]}.png'), 90, 90, 90, 90, cv2.BORDER_REPLICATE) # a plate mended by mend.py
    if name[0] == '@': im = cv2.imread(f'{ART}/face{name[1:]}.webp'); return cv2.copyMakeBorder(cv2.resize(im, None, fx=3, fy=3, interpolation=cv2.INTER_LANCZOS4), 90, 90, 90, 90, cv2.BORDER_REPLICATE)
    if name in WHOLE: f, (y0, y1, x0, x1), k = WHOLE[name]; return cv2.resize(cv2.imread(f'{SHEETS}/{f}')[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
    return cv2.resize(cv2.imread(f'{SHEETS}/{name}.png')[0:330, 250:620], None, fx=4, fy=4, interpolation=cv2.INTER_LANCZOS4)
def head(look):
    """the head's own landmarks, in the space of its rest points"""
    g = json.load(open(f'{REST}/{look}.json')); im = cv2.imread(f'{REST}/{look}.png'); m = marks(im); s = im.shape[0]
    px = np.array(g['px']).reshape(-1, 3); rest = np.array(g['rest']).reshape(-1, 3); q = np.stack([(m[:, 0] / s - .5) * 10, -(m[:, 1] / s - .5) * 10 - 1], 1); out = np.zeros_like(q)
    front = px[:, 2] > -2.2
    for i, (x, y) in enumerate(q):
        d = np.hypot(px[:, 0] - x, px[:, 1] - y) + np.where(front, 0, 9) - .02 * px[:, 2]; k = np.argsort(d)[:5]; w = 1 / (d[k] + .03) ** 2; out[i] = q[i] + ((rest[k, :2] - px[k, :2]) * w[:, None]).sum(0) / w.sum()
    return out, g['base']
def tps(src, dst, lam=.02):
    n = len(src); d = np.linalg.norm(src[:, None] - src[None], axis=2); K = np.where(d > 0, d * d * np.log(d + 1e-12), 0) + lam * np.eye(n); Q = np.hstack([np.ones((n, 1)), src])
    A = np.block([[K, Q], [Q.T, np.zeros((3, 3))]]); return np.linalg.solve(A, np.vstack([dst - src, np.zeros((3, 2))]))
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - .055)
def bend(W, src, q):
    out = np.zeros_like(q); n = len(src)
    for a in range(0, len(q), 20000):
        b = q[a:a + 20000]; d2 = ((b[:, None] - src[None]) ** 2).sum(2); K = np.where(d2 > 0, .5 * d2 * np.log(d2 + 1e-12), 0); out[a:a + 20000] = b + K @ W[:n] + np.hstack([np.ones((len(b), 1)), b]) @ W[n:]
    return out
UP = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291]; LOW = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291]
os.makedirs(OUT, exist_ok=True); data = {}
if ONLY and os.path.exists(DATA): data = json.load(open(DATA))
for id, (look, src, want, *how) in WHO.items():
    if ONLY and id not in ONLY: continue
    how = (how or [''])[0]; im = picture(src); m = marks(im); hm, base = head(look)
    e0, e1 = m[468], m[473]; mid = (e0 + e1) / 2; ax = (e1 - e0) / 2; n2 = ax @ ax
    face = np.stack([((m - mid) @ ax) / n2, -((m - mid) @ np.array([-ax[1], ax[0]])) / n2], 1)
    seen = face
    if 'turn' in how: # turned from us: his points are read in depth and brought round to face front; the picture is still taken from where they were seen
        d = marks(im, True); X3 = d[263] - d[33]; X3 /= np.linalg.norm(X3); Y3 = d[10] - d[152]; Y3 -= (Y3 @ X3) * X3; Y3 /= np.linalg.norm(Y3); c3 = (d[468] + d[473]) / 2; face = np.stack([(d - c3) @ X3, (d - c3) @ Y3], 1) / (np.linalg.norm(d[473] - d[468]) / 2)
    # both sides of a face stand square: each point is met half way by its own mirror (all the way when the head is turned)
    flip = np.abs(hm[:, None] * [1, 1] - hm[None] * [-1, 1]).sum(2).argmin(1); k = 1 if 'half' in how else .75
    even = face * (1 - k / 2) + face[flip] * [-1, 1] * (k / 2)
    # at rest: a grin's mouth is brought back to the closed mouth of the head (its teeth stay behind the lips)
    gap = face[13, 1] - face[14, 1]; grin = gap > .12 and 'shut' not in how; rest = even.copy()
    if grin:
        c = (even[61] + even[291]) / 2; hc = (hm[61] + hm[291]) / 2; wide = .5 * (even[291, 0] - even[61, 0]) / (hm[291, 0] - hm[61, 0]) + .5
        for i in set(UP + LOW): rest[i] = [(hm[i, 0] - hc[0]) * wide, c[1] * .6 + hc[1] * .4 + (hm[i, 1] - hc[1])]
    if 'lids' in how: # narrow eyes: the lids stay round the head's own eyeball, or it comes through them
        for ids in EYE: c = rest[ids].mean(0); hc = hm[ids].mean(0); rest[ids] = (c + 5 * hc) / 6 + (hm[ids] - hc) * .94 + (rest[ids] - c) * .06
    W = tps(hm[USE], rest[USE])
    x0, x1, y0, y1 = BOX; w, h = int((x1 - x0) * PX), int((y1 - y0) * PX); yy, xx = np.mgrid[0:h, 0:w]; X, Y = x0 + (xx + .5) / PX, y1 - (yy + .5) / PX; q = np.stack([X.ravel(), Y.ravel()], 1)
    def sheet(ids): return bend(tps(rest[ids], seen[ids]), rest[ids], q)
    if grin:
        most = [i for i in USE if i not in LIPS]; to = sheet(most + UP); low = sheet(most + LOW); xs = rest[[78, 13, 308], 0]; line = np.interp(q[:, 0], xs, rest[[78, 13, 308], 1]); under = q[:, 1] < line; to[under] = low[under]
    else: to = sheet(USE)
    P2 = mid + to[:, :1] * ax + to[:, 1:] * np.array([ax[1], -ax[0]]); big = im if np.sqrt(n2) < PX * 1.3 else cv2.GaussianBlur(im, (0, 0), np.sqrt(n2) / PX * .4)
    cut = cv2.remap(big, np.float32(P2[:, 0]).reshape(h, w), np.float32(P2[:, 1]).reshape(h, w), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    pt = lambda ids: np.int32(np.stack([(rest[ids, 0] - x0) * PX, (y1 - rest[ids, 1]) * PX], 1))
    def poly(ids, grow=0):
        k = np.zeros((h, w), np.uint8); cv2.fillPoly(k, [cv2.convexHull(pt(ids))], 255)
        if grow: k = (cv2.dilate if grow > 0 else cv2.erode)(k, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * abs(grow) + 1,) * 2))
        return k.astype(np.float32) / 255
    if 'calm' in how:
        n = 16 if 'hard' in how else 7; soft = cv2.fastNlMeansDenoisingColored(cut, None, n, n + 6, 5, 15); keep = np.maximum.reduce([poly(BROW[:10], 3), poly(BROW[10:], 3), poly(EYE[0], 5), poly(EYE[1], 5)])[:, :, None] * (.4 if 'hard' in how else .7)
        cut = (soft * (1 - keep) + cut * keep).astype(np.uint8)
    if 'rims' in how:
        g = cv2.cvtColor(cut, cv2.COLOR_BGR2GRAY); el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)); line = np.maximum(cv2.morphologyEx(g, cv2.MORPH_BLACKHAT, el), cv2.morphologyEx(g, cv2.MORPH_TOPHAT, el)); zone = (Y < .62) & (Y > -1.25) & (np.abs(X) < 2.6) & (poly(EYE[0], 6) + poly(EYE[1], 6) + poly(BROW[:10], 4) + poly(BROW[10:], 4) == 0)
        cut = cv2.inpaint(cut, cv2.dilate(((line > 11) & zone).astype(np.uint8) * 255, np.ones((3, 3), np.uint8)), 5, cv2.INPAINT_TELEA)
    if 'half' in how:
        turned = seen[1, 0]; l0 = cv2.cvtColor(cut, cv2.COLOR_BGR2GRAY)[(Y < .4) & (Y > -2)].mean(); g = cv2.cvtColor(cut, cv2.COLOR_BGR2GRAY); lit = g[(X > .6) & (X < 1.8) & (Y < -.5) & (Y > -1.6)].mean() - g[(X < -.6) & (X > -1.8) & (Y < -.5) & (Y > -1.6)].mean()
        right = (lit > 0) if abs(turned) < .22 else turned < 0; a = 1 / (1 + np.exp(np.clip(X / .11, -40, 40))); a = (a if right else 1 - a)[:, :, None]; cut = (cut * (1 - a) + cut[:, ::-1] * a).astype(np.uint8)  # the half that faces us, for both
    rgb = lin(cut[:, :, ::-1].astype(np.float64) / 255); luma = np.array([.2126, .7152, .0722]); lum = rgb @ luma
    cheek = np.zeros((h, w), bool)
    for c in (pt([205])[0], pt([425])[0], pt([50])[0], pt([280])[0]): cheek[max(0, c[1] - 9):c[1] + 9, max(0, c[0] - 9):c[0] + 9] = True
    tone = np.median(rgb[cheek], axis=0); tl = tone @ luma
    # skin in even light: as light as `want`, no redder and no yellower than the sheets' own people
    even3 = np.clip(tone / tl, [1.5, .86, .55], [1.76, .95, .74]); new = even3 / (even3 @ luma) * want
    skin = poly(OVAL) * (lum > .3 * tl); wide = cv2.GaussianBlur(lum * skin, (0, 0), 26) / np.maximum(cv2.GaussianBlur(skin.astype(np.float64), (0, 0), 26), .02)
    rgb = rgb * (np.clip(tl / np.maximum(wide, .15 * tl), .55, 2) ** (.12 if 'beard' in how else .5 if src[0] != '@' else .75))[:, :, None] / tone
    if 'grey' in how:
        g = (rgb * tone) @ luma / tl; k = (.92 - .35 * cv2.GaussianBlur(poly(LIPS), (0, 0), 3))[:, :, None]; rgb = rgb * (1 - k) + np.dstack([g, g ** 1.06, g ** 1.1]) * k
    if src[0] == '@': rgb = np.maximum(rgb, 1e-4) ** (.62 if 'hard' in how else .82)
    lum = (rgb * tone) @ luma; tone = new
    brows = np.maximum(poly(BROW[:10], 7), poly(BROW[10:], 7)); hair = ((lum < .4 * tl) & (Y > .75)).astype(np.float32) * (1 - brows); hair = cv2.dilate(hair, np.ones((9, 9)))
    eyes = np.maximum(poly(EYE[0], 4), poly(EYE[1], 4))  # with the lids' own edge: a lid that closes is skin, not a painted lash
    a = cv2.GaussianBlur(poly(OVAL, -13), (0, 0), 8); a = np.clip(a * 1.15, 0, 1) * (1 - cv2.GaussianBlur(hair, (0, 0), 5)) * (1 - cv2.GaussianBlur(eyes, (0, 0), 2))
    fill = (rgb * (1 - np.minimum(1, hair)[:, :, None]) + np.minimum(1, hair)[:, :, None]) * tone
    png = np.dstack([np.clip(srgb(fill), 0, 1)[:, :, ::-1] * 255, a * 255]).astype(np.uint8); cv2.imwrite(f'{OUT}/{id}.webp', png, [cv2.IMWRITE_WEBP_QUALITY, 90])
    data[id] = {'tone': [round(float(v), 4) for v in tone], 'base': base, 'p': [round(float(v), 3) for v in hm[USE].ravel()], 'w': [round(float(v), 4) for v in W.ravel()]}
    print(id, src, how, 'grin' if grin else '', 'tone', data[id]['tone'], 'moved', round(float(np.abs(rest[USE] - hm[USE]).mean()), 3), round(float(np.abs(rest[USE] - hm[USE]).max()), 3))
json.dump(data, open(DATA, 'w'), separators=(',', ':'))
