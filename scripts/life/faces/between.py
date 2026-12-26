"""LIFE · a year between two sheets of the same person (owner: "the pictures in my Drive bind"; the drawn plate of Mum at sixty was
anxious and nobody's photograph). His sheets show her at 36 and at 78: her sixties are the middle of the two, point for point, with the
older one's short hair not yet white. Written beside the sheets as another sheet, and read by fit.py and portraits.py like them.

  python between.py <sheets> <face_landmarker.task> <selfie_multiclass.tflite>
"""
import sys, numpy as np, cv2, mediapipe as mp
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
SHEETS, TASK, SEG = sys.argv[1:4]
# the new sheet: the younger, the older, how far along, the hair's colour then (BGR), and how much of the white is left in it
BETWEEN = {'mum-57': ('mum-36', 'mum-78', .5, (42, 53, 66), .42)}
Y1, X0, X1, K = 420, 230, 640, 4
L = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=TASK), num_faces=1, min_face_detection_confidence=.2))
G = V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=P.BaseOptions(model_asset_path=SEG), output_confidence_masks=True, output_category_mask=False))
OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
read = lambda im: mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(im, cv2.COLOR_BGR2RGB))
def warp(im, src, dst):
    """the picture with its points moved from `src` to `dst`: a thin plate read backwards on a coarse net"""
    h, w = im.shape[:2]; s = max(h, w); a, b = dst / s, src / s; n = len(a); d2 = ((a[:, None] - a[None]) ** 2).sum(2); k = np.where(d2 > 0, .5 * d2 * np.log(d2 + 1e-12), 0) + 1e-4 * np.eye(n); q = np.hstack([np.ones((n, 1)), a])
    W = np.linalg.solve(np.block([[k, q], [q.T, np.zeros((3, 3))]]), np.vstack([b, np.zeros((3, 2))])); yy, xx = np.mgrid[0:h + 8:8, 0:w + 8:8]; p = np.stack([xx.ravel(), yy.ravel()], 1) / s
    e2 = ((p[:, None] - a[None]) ** 2).sum(2); m = (np.where(e2 > 0, .5 * e2 * np.log(e2 + 1e-12), 0) @ W[:n] + np.hstack([np.ones((len(p), 1)), p]) @ W[n:]) * s; m = np.float32(m).reshape(yy.shape + (2,)); T = np.float32([[8, 0, 0], [0, 8, 0]])
    m = cv2.warpAffine(m, T, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return cv2.remap(im, m[:, :, 0], m[:, :, 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
for id, (young, old, t, hair, white) in BETWEEN.items():
    full = cv2.imread(f'{SHEETS}/{old}.png'); ims, ms = [], []
    for f in (young, old):
        im = cv2.resize(cv2.imread(f'{SHEETS}/{f}.png')[0:Y1, X0:X1], None, fx=K, fy=K, interpolation=cv2.INTER_LANCZOS4); r = L.detect(read(im)).face_landmarks[0]; ims.append(im); ms.append(np.array([[p.x * im.shape[1], p.y * im.shape[0]] for p in r]))
    # the younger face is stood where the older one stands (the same size, the same tilt), then both meet half way
    a, b = ms; A, _ = cv2.estimateAffinePartial2D(np.float32(a), np.float32(b)); h, w = ims[1].shape[:2]; ims[0] = cv2.warpAffine(ims[0], A, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); a = np.hstack([a, np.ones((len(a), 1))]) @ A.T
    mid = a * (1 - t) + b * t; rim = np.array([[x, y] for x in (0, w / 2, w) for y in (0, h / 2, h) if (x, y) != (w / 2, h / 2)]); use = sorted(set(range(0, 468, 3)) | set(OVAL)); Y = warp(ims[0], np.vstack([a[use], rim]), np.vstack([mid[use], rim])).astype(np.float32); O = warp(ims[1], np.vstack([b[use], rim]), np.vstack([mid[use], rim])).astype(np.float32)
    face = np.zeros((h, w), np.uint8); cv2.fillPoly(face, [cv2.convexHull(np.int32(mid[OVAL]))], 255); eye = np.linalg.norm(mid[473] - mid[468]); n = int(eye * .16) | 1; face = cv2.GaussianBlur(np.float32(cv2.erode(face, np.ones((n, n)))) / 255, (0, 0), eye * .07)
    part = np.stack([m.numpy_view().squeeze() for m in G.segment(read(np.uint8(np.clip(O, 0, 255)))).confidence_masks], 2); young_hair = np.stack([m.numpy_view().squeeze() for m in G.segment(read(np.uint8(np.clip(Y, 0, 255)))).confidence_masks], 2)[:, :, 1]
    # one light on both before they are laid together
    on = (face > .9) & (part[:, :, 3] > .8); Y *= np.median(O[on], 0) / np.median(Y[on], 0); f = (face * (1 - t) * (1 - np.clip(young_hair * 2, 0, 1)))[:, :, None]; out = Y * f + O * (1 - f)
    # her hair, not yet white: its own light and shade in the colour it had
    H = np.clip(part[:, :, 1] * 1.25 - .1, 0, 1)[:, :, None]; g = O @ np.float32([.114, .587, .299]); g = g / max(1, np.median(g[part[:, :, 1] > .8])); dark = np.float32(hair) * (g ** 1.5)[:, :, None]; streak = np.clip((g - 1.12) / .5, 0, 1)[:, :, None] * white; out = out * (1 - H) + (dark * (1 - streak) + O * streak) * H
    full[0:Y1, X0:X1] = cv2.resize(np.uint8(np.clip(out, 0, 255)), (X1 - X0, Y1), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{SHEETS}/{id}.png', full); cv2.imwrite(f'{SHEETS}/{id}-large.png', np.uint8(np.clip(out, 0, 255))); print(id)
