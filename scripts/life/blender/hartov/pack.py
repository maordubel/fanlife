"""LIFE · what the game loads of Har-Tov: the desk's pictures at 1024, the phone's at 512, and the shape (rule life-hartov-front).
  python -I pack.py OUT PUBLIC   (OUT: what build.py and sign.py wrote)"""
import cv2, sys, os, shutil, numpy as np
O, P = sys.argv[1:3]; os.makedirs(P, exist_ok=True); rd = lambda n: cv2.imread(f'{O}/{n}.png').astype(np.float32) / 255
ao = cv2.GaussianBlur(rd('front-ao'), (0, 0), 1.2); front = rd('front-colour') * (.30 + .70 * ao)
# (a lit room is brighter to the eye than to the lamp's sums)
inside = np.clip(cv2.bilateralFilter(rd('inside'), 5, .06, 2) * 1.35, 0, 1) ** .74
def fill(im, was):
    """the empty paper between the pieces takes the colour beside it: a small copy of the picture never bleeds black"""
    empty = (was.max(2) == 0).astype(np.uint8); big = im.copy(); have = 1 - cv2.dilate(empty, np.ones((3, 3), np.uint8)).astype(np.float32); sm, w = im * have[..., None], have.copy(); out, left = im * have[..., None], 1 - have
    for k in (3, 9, 27, 81, 243): b, c = cv2.blur(sm, (k, k)), cv2.blur(w, (k, k)); ok = (c > 1e-3) & (left > 0); out[ok] = (b / np.maximum(c, 1e-3)[..., None])[ok]; left[ok] = 0
    return np.where((empty > 0)[..., None], out, big)
front, inside = fill(front, rd('front-colour')), fill(inside, rd('inside'))
def put(im, n, w, q=82): h = round(im.shape[0] * w / im.shape[1]); cv2.imwrite(f'{P}/{n}.webp', cv2.resize(np.clip(im * 255, 0, 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, q])
for n, im in (('front', front), ('inside', inside)): put(im, n, 1024); put(im, n + '-m', 512)
s = rd('sign'); put(s, 'sign', 1024, 90); put(s, 'sign-m', 768, 88)
# the glass: left, the leaf's pane, dusty at its foot, with two stickers that name nobody; right, the net, alpha and all
N = 512; g = np.zeros((N, N, 4), np.float32); rng = np.random.default_rng(14); n = cv2.resize(rng.normal(0, 1, (20, 10)).astype(np.float32), (N // 2, N), interpolation=cv2.INTER_CUBIC); y = np.linspace(0, 1, N)[:, None]
g[:, :N // 2, :3] = (.80, .84, .78); g[:, :N // 2, 3] = np.clip(.13 + .05 * n + .16 * y ** 4, .04, .5)
for k in range(5): cv2.line(g, (30 + k * 50, 0), (k * 50 - 60, N), (.93, .95, .92, .24), 7, cv2.LINE_AA)
def sticker(x, y, w, h, c, ink):
    g[y:y + h, x:x + w] = (*c, 1); cv2.rectangle(g, (x + 3, y + 3), (x + w - 4, y + h - 4), (*ink, 1), 2)
    for i in range(3): cv2.line(g, (x + 10, y + 14 + i * (h - 26) // 2), (x + w - 11, y + 14 + i * (h - 26) // 2), (*ink, 1), 5 if i == 0 else 3)
sticker(172, 14, 72, 66, (.80, .86, .90), (.18, .22, .78)); sticker(6, 40, 34, 44, (.74, .82, .84), (.30, .30, .30)); sticker(8, 92, 32, 24, (.83, .76, .88), (.45, .35, .5))
q = np.zeros((N, N // 2, 4), np.float32); q[..., :3] = (.20, .22, .23)
for i in range(0, N, 16): q[i:i + 2, :, 3] = .8
for i in range(0, N // 2, 11): q[:, i:i + 2, 3] = .8
g[:, N // 2:] = q; cv2.imwrite(f'{P}/glass.webp', np.clip(g * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
shutil.copy(f'{O}/hartov.glb', f'{P}/front.glb')
for f in sorted(os.listdir(P)): print(f, os.path.getsize(f'{P}/{f}') // 1024, 'KB')
