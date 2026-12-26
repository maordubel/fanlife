"""LIFE · a plate whose colour was damaged, mended (THE WORKER's faceKeren90: an old cut-out left grey islands on the
skin, a chalk line on her cheek and torn strips behind her). The drawing itself is whole: the light and shade stay as they are, the
skin gets the colour of the good skin round each island, and the ground is the flat paper every other plate stands on.
Written beside the sheets as another sheet; fit.py and portraits.py read it as `+<name>`.

  python mend.py <sheets> <face_landmarker.task> <selfie_multiclass.tflite>
"""
import os, sys, numpy as np, cv2, mediapipe as mp
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
SHEETS, TASK, SEG = sys.argv[1:4]
ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public/life/art')
PLATES = {'keren-90': 'faceKeren90'}
PAPER = (217, 230, 238)
EYES = [[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246], [263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466]]
LIPS = [61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185]
L = V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=TASK), num_faces=1, min_face_detection_confidence=.2))
G = V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=P.BaseOptions(model_asset_path=SEG), output_confidence_masks=True, output_category_mask=False))
blur = lambda a, s: cv2.GaussianBlur(np.float32(a), (0, 0), s)
for id, file in PLATES.items():
    im = cv2.resize(cv2.imread(f'{ART}/{file}.webp'), None, fx=3, fy=3, interpolation=cv2.INTER_LANCZOS4); h, w = im.shape[:2]
    read = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(im, cv2.COLOR_BGR2RGB)); part = [m.numpy_view().squeeze() for m in G.segment(read).confidence_masks]
    m = np.array([[p.x * w, p.y * h] for p in L.detect(read).face_landmarks[0]]); eye = np.linalg.norm(m[473] - m[468])
    keep = np.zeros((h, w), np.uint8)
    for ring in EYES: cv2.fillPoly(keep, [np.int32(m[ring])], 255)
    keep = blur(keep, eye * .02) / 255; lips = np.zeros((h, w), np.uint8); cv2.fillPoly(lips, [np.int32(m[LIPS])], 255); lips = blur(lips, eye * .03) / 255
    lab = np.float32(cv2.cvtColor(im, cv2.COLOR_BGR2LAB)); skin = np.clip(part[2] + part[3], 0, 1); lit = lab[:, :, 0]
    # the neck and the rim of the face, where the segmenter is unsure: light enough to be skin and joined to it
    near = blur(np.float32(skin > .5), eye * .12) > .12; skin = np.float32(near & (part[1] < .5) & (lit > 62)); skin = np.maximum(skin, np.float32((part[2] + part[3] > .5) & (lit > 45)))
    # the chalk line: much lighter than the cheek round it, away from the eyes and the teeth
    soft = cv2.medianBlur(np.uint8(lit), 61); chalk = np.uint8((lit - soft > 13) & (part[3] > .8) & (keep < .05) & (lips < .05)); n, lb, st, at = cv2.connectedComponentsWithStats(cv2.morphologyEx(chalk, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)))
    chalk = np.zeros_like(chalk)
    for i in range(1, n):
        if st[i, 4] > eye * eye * .01 and at[i][1] > m[468][1] + eye * .3 and at[i][0] > m[4][0] + eye * .25: chalk[lb == i] = 255
    if chalk.any(): im = cv2.inpaint(im, cv2.dilate(chalk, np.ones((13, 13), np.uint8)), 9, cv2.INPAINT_TELEA); lab = np.float32(cv2.cvtColor(im, cv2.COLOR_BGR2LAB)); lit = lab[:, :, 0]
    a, b = lab[:, :, 1], lab[:, :, 2]; on = skin > .5; good = np.float32(on & (cv2.dilate(chalk, np.ones((61, 61), np.uint8)) == 0) & (b > np.percentile(b[on], 45) - 7) & (lips < .1) & (keep < .1))
    out = lab.copy()
    for c, v in ((1, a), (2, b)):
        # the good skin's colour goes with its light: a line through it, and what is local on top of it
        k = np.polyfit(lit[good > .5], v[good > .5], 1); base = np.polyval(k, lit); rest = blur((v - base) * good, eye * .22) / np.maximum(blur(good, eye * .22), .02); fill = base + rest * np.clip(blur(good, eye * .22) * 5, 0, 1)
        out[:, :, c] = base + (fill - base) * .4 + (3 if c == 1 else -2)
    lack = np.clip((out[:, :, 2] - b - 3) / 6, 0, 1); lack = blur(cv2.dilate(lack, np.ones((5, 5))), 2.5) * blur(on, 1.5) * (1 - keep) * (1 - lips * .6)
    lack = np.maximum(lack, blur(cv2.dilate(chalk, np.ones((61, 61), np.uint8)) / 255, 9))
    # the islands on the throat are a shade lighter than the skin too: its light is smoothed over them, its large shadows stay
    neck = blur(np.float32(on & (part[3] < .5)), 5)[:, :]; flat = lit.copy()
    for _ in range(4): flat = cv2.bilateralFilter(flat, 21, 26, 11)
    flat = blur(flat, 3); lab[:, :, 0] = lit * (1 - neck * .85) + flat * neck * .85
    # a girl's skin: the edges of the islands are specks on it, so it is smoothed between her features, and takes one colour
    face = blur(np.float32(on & (part[3] > .5)), 6) * (1 - keep) * (1 - lips); calm = np.uint8(np.clip(lab[:, :, 0], 0, 255)); calm = cv2.medianBlur(calm, 13)
    for _ in range(5): calm = cv2.bilateralFilter(calm, 17, 17, 8)
    line = np.clip(blur(np.abs(blur(lit, 2) - blur(lit, 14)), 3) / 26, 0, 1); face = face * (1 - line * .8); lab[:, :, 0] = lab[:, :, 0] * (1 - face * .85) + np.float32(calm) * face * .85; lack = np.maximum(lack, blur(on, 3) * (1 - keep) * (1 - lips * .8) * .9)
    # her hair keeps its dark, without the green of the torn ground
    hair = np.clip(part[1], 0, 1)[:, :, None]; done = lab.copy()
    for c in (1, 2): done[:, :, c] = lab[:, :, c] * (1 - lack) + out[:, :, c] * lack
    tone = np.stack([done[:, :, 0], np.clip(done[:, :, 1], 129, 134), np.clip(done[:, :, 2], 131, 139)], 2); rim = hair * (1 - blur(on, 1)[:, :, None]); done = done * (1 - rim) + tone * rim
    # what is still blue between her hair and her face: skin where it is light, hair where it is dark
    blue = (blur(np.clip((131 - done[:, :, 2]) / 3, 0, 1), 1.5) * (1 - keep))[:, :, None]; pale = np.clip((lit - 95) / 45, 0, 1)[:, :, None]; done[:, :, 1:] = done[:, :, 1:] * (1 - blue) + (out[:, :, 1:] * pale + np.float32([131, 134]) * (1 - pale)) * blue
    pic = cv2.cvtColor(np.uint8(np.clip(done, 0, 255)), cv2.COLOR_LAB2BGR).astype(np.float32)
    # the paper behind: what the segmenter calls nobody, softened by single hairs
    who = np.clip((1 - part[0] - .35) / .4, 0, 1); who = np.minimum(who, blur(cv2.erode(np.float32(who > .5), np.ones((5, 5))), 2.2) * 1.1).clip(0, 1)[:, :, None]
    n, lb, st, _ = cv2.connectedComponentsWithStats(np.uint8(who[:, :, 0] > .05)); who = who * (lb == 1 + np.argmax(st[1:, 4]))[:, :, None]
    cv2.imwrite(f'{SHEETS}/{id}.png', np.uint8(np.clip(pic * who + np.float32(PAPER) * (1 - who), 0, 255))); print(id, h, w, int((chalk > 0).sum()))
