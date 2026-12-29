"""LIFE · what the game loads of the court on HaTehiya: the desk's pictures, the phone's at half, and the shape (rule life-hartov-front).
  python -I pack.py OUT PUBLIC   (OUT: what build.py, board.py, sign.py and cutout.py wrote)"""
import cv2, sys, os, shutil, numpy as np
O, P = sys.argv[1:3]; os.makedirs(P, exist_ok=True); rd = lambda n: cv2.imread(f'{O}/{n}.png').astype(np.float32) / 255
def fill(im, was):
    """the empty paper between the pieces takes the colour beside it: a small copy of the picture never bleeds black"""
    empty = (was.max(2) == 0).astype(np.uint8); have = 1 - cv2.dilate(empty, np.ones((3, 3), np.uint8)).astype(np.float32); sm, w = im * have[..., None], have.copy(); out, left = im * have[..., None], 1 - have
    for k in (3, 9, 27, 81, 243): b, c = cv2.blur(sm, (k, k)), cv2.blur(w, (k, k)); ok = (c > 1e-3) & (left > 0); out[ok] = (b / np.maximum(c, 1e-3)[..., None])[ok]; left[ok] = 0
    return np.where((empty > 0)[..., None], out, im)
def put(im, n, w, q=82): h = round(im.shape[0] * w / im.shape[1]); cv2.imwrite(f'{P}/{n}.webp', cv2.resize(np.clip(im * 255, 0, 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, q])
for n, w in (('court', 2048), ('street', 1024)):
    c = rd(n + '-colour'); im = fill(c * (.34 + .66 * cv2.GaussianBlur(rd(n + '-ao'), (0, 0), 1.2)), c); put(im, n, w, 80); put(im, n + '-m', w // 2, 80)
o = rd('office'); o = fill(np.clip(cv2.bilateralFilter(o, 5, .06, 2) * 1.3, 0, 1) ** .8, o); put(o, 'office', 768); put(o, 'office-m', 384)
for n, k in (('sign', 'sign-new'), ('sign-old', 'sign-old')): s = rd(n); put(s, k, 1024, 90); put(s, k + '-m', 512, 88)
g = cv2.imread(f'{O}/cutout.png', cv2.IMREAD_UNCHANGED); 
for w, k in ((1024, ''), (512, '-m')): cv2.imwrite(f'{P}/cutout{k}.webp', cv2.resize(g, (w, w), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])
shutil.copy(f'{O}/hartov.glb', f'{P}/court.glb')
for f in sorted(os.listdir(P)): print(f, os.path.getsize(f'{P}/{f}') // 1024, 'KB')
