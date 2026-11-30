"""THE ALBUM — face restoration before the cut (owner, 29.11.2026: "a lot of stickers still look very bad").

A small, soft or JPEG-blocked face (an old Commons scan, a 180px Manager face, a worn card) came out of the paint filter
as blotches. GFPGAN v1.4 (Apache-2.0, ONNX, CPU) redraws the face's detail from the face itself: the face is aligned to
the FFHQ template by five of its 68 landmarks, restored at 512px, and laid back with a soft oval, blended with the
original so it stays the same man. Hair, ears and everything outside the oval are untouched.

The model is downloaded once (ALBUM_GFPGAN, or models/gfpgan_1.4.onnx next to the cache); without it nothing changes.
"""
import os

import numpy as np

TEMPLATE = np.array([[192.98138, 239.94708], [318.90277, 240.1936], [256.63416, 314.01935],
                     [201.26117, 371.41043], [313.08905, 371.15118]], np.float32)
_S = None


def _session():
    global _S
    if _S is None:
        path = os.environ.get('ALBUM_GFPGAN')
        if not path or not os.path.exists(path):
            _S = False
            return _S
        import onnxruntime as ort
        _S = ort.InferenceSession(path, providers=['CPUExecutionProvider'])
    return _S


def five(lm):
    """the five FFHQ points (left eye, right eye, nose tip, mouth corners) from 68 LBF landmarks"""
    lm = np.asarray(lm, np.float32)
    return np.array([lm[36:42].mean(0), lm[42:48].mean(0), lm[30], lm[48], lm[54]], np.float32)


def restore(rgb, lm, weight=0.7):
    """rgb: HxWx3 uint8 picture; lm: its 68 landmarks. Returns the picture with the face restored (or as it was)."""
    import cv2
    s = _session()
    if not s or lm is None:
        return rgb
    M, _ = cv2.estimateAffinePartial2D(five(lm), TEMPLATE, method=cv2.LMEDS)
    if M is None:
        return rgb
    crop = cv2.warpAffine(rgb, M, (512, 512), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    x = (crop.astype(np.float32) / 255 - .5) / .5
    y = s.run(None, {'input': x.transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
    y = np.clip((y * .5 + .5) * 255, 0, 255).astype(np.float32)
    y = y * weight + crop.astype(np.float32) * (1 - weight)
    # match the restored face's colour to the original's (the model warms and cleans skin a little)
    for c in range(3):
        y[..., c] = (y[..., c] - y[..., c].mean()) * min(1.25, crop[..., c].std() / max(y[..., c].std(), 1)) + crop[..., c].mean()
    mask = np.zeros((512, 512), np.float32)
    cv2.ellipse(mask, (256, 290), (170, 215), 0, 0, 360, 1, -1)
    mask = cv2.GaussianBlur(mask, (0, 0), 22)
    iM = cv2.invertAffineTransform(M)
    h, w = rgb.shape[:2]
    back = cv2.warpAffine(np.clip(y, 0, 255).astype(np.uint8), iM, (w, h), flags=cv2.INTER_CUBIC)
    m = cv2.warpAffine(mask, iM, (w, h))[..., None]
    return (back * m + rgb.astype(np.float32) * (1 - m)).astype(np.uint8)


def tone(rgb, skin_box):
    """a natural skin tone: a grey scan is hand-tinted like an old printed card, a strong cast (orange, pink, green,
    violet from a faded print or a stage light) is pulled back toward skin. Works in Lab on the whole picture."""
    import cv2
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    x0, y0, x1, y1 = [int(v) for v in skin_box]
    sk = lab[max(0, y0):y1, max(0, x0):x1].reshape(-1, 3)
    if len(sk) < 20:
        return rgb
    a, b = np.median(sk[:, 1]) - 128, np.median(sk[:, 2]) - 128
    chroma = float(np.hypot(a, b))
    TA, TB = 13.0, 19.0                          # a light olive skin, the middle of the album's range
    if chroma < 5:                               # a grey photograph: tint it by its light, as the printers did
        L = lab[..., 0] / 255
        # a hand-tinted print: warm skin in the mid tones, a cooler brown in the darkest (hair, brows), paper-white kept
        k = np.clip(1.5 - L * 1.1, .7, 1.35) * np.clip((L - .06) / .22, .35, 1)
        lab[..., 1] = 128 + (TA + 8) * k
        lab[..., 2] = 128 + (TB + 14) * k
        lab[..., 0] = np.clip(lab[..., 0] * 1.04 + 4, 0, 255)   # old prints are flat: lift them a touch
    else:
        da, db = TA - a, TB - b
        far = np.hypot(da, db)
        if far > 9:                              # only a real cast is corrected, a real tan or dark skin stays
            g = min(1.0, (far - 9) / 12) * .9
            hue_ok = -6 < a < 30 and 4 < b < 40
            g *= .5 if hue_ok else 1
            lab[..., 1] += da * g
            lab[..., 2] += db * g
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)
