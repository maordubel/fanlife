"""LIFE · the locks a haircut is made of (lib/life/rush-render/human/groom.ts): eight locks side by side, root at the top, drawn here
hair by hair. 0-3 smooth and wavy, 4-7 curly. Under them four tufts of close curls, for a head of short curls (a
lock that short is a splinter). Grey is how light a hair is, alpha is where there is one.   python strands.py"""
import numpy as np, cv2, os
R = np.random.default_rng(19); W, H, K = 192, 640, 4
out = np.zeros((H, W * 8, 4), np.float32)
for c in range(8):
    col = np.zeros((H * K, W * K), np.float32); a = np.zeros_like(col); curly = c >= 4
    for depth, n in ((0, 60), (1, 70), (2, 46)):  # dark hairs under, light ones over
        for _ in range(n):
            u0 = np.clip(R.normal(.5, .2), .06, .94); u1 = .5 + (u0 - .5) * R.uniform(.35, .85) + R.normal(0, .05); end = 1 - abs(R.normal(0, .15)) - .45 * abs(u0 - .5) * R.uniform(.4, 1)
            ph, fr, am = R.uniform(0, 6.28), R.uniform(2.2, 3.4) if curly else R.uniform(.6, 1.5), R.uniform(.05, .12) if curly else R.uniform(.01, .05)
            t = np.linspace(abs(R.normal(0, .045)), max(.2, end), 220); x = u0 + (u1 - u0) * t ** 1.3 + am * np.sin(ph + fr * 6.28 * t) * np.minimum(1, t * 4); x = np.clip(x, .05, .95)
            pts = np.stack([x * W * K, t * H * K], 1); light = (.3, .58, .92)[depth] * R.uniform(.8, 1.15); wide = R.uniform(1.1, 2.3) * K * .62
            for i in range(0, 216, 4):
                k = i / 216; th = max(1, int(round(wide * (1 - .75 * max(0, (k - .55) / .45)))))
                g = light * (.86 + .14 * np.sin(k * 9 + ph)); seg = np.int32(pts[i:i + 6] * 8)
                cv2.polylines(col, [seg], False, float(min(1, g)), th, cv2.LINE_AA, 3); cv2.polylines(a, [seg], False, 1.0, th, cv2.LINE_AA, 3)
    col = cv2.resize(col, (W, H), interpolation=cv2.INTER_AREA); a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA); g = np.where(a > .02, col / np.maximum(a, .02), 0)
    fill = cv2.GaussianBlur(col, (0, 0), 5) / np.maximum(cv2.GaussianBlur(a, (0, 0), 5), .02); g = np.where(a > .2, g, fill)  # no black round a hair when it is far away
    u = (np.arange(W) + .5) / W; a = a * np.clip((.5 - abs(u - .5) - .035) / .07, 0, 1)[None]  # nothing touches the picture's side: a card must never be seen to end
    out[:, c * W:(c + 1) * W, :3] = np.clip(g, 0, 1)[:, :, None]; out[:, c * W:(c + 1) * W, 3] = np.clip(a, 0, 1)
# a tuft of close curls: ringlets seen from the side, each a loose rope of single hairs, going out from the middle; the deep ones first
T = 384; low = np.zeros((T, W * 8, 4), np.float32); Q = 3
for c in range(4):
    col = np.zeros((T * Q, T * Q), np.float32); a = np.zeros_like(col); mid = T * Q / 2; N = 52
    for i in range(N):
        up = i / N; far = np.sqrt(R.uniform(0, 1)) * (.33 if up < .5 else .27); w = R.uniform(0, 6.28); at = np.array([mid + np.cos(w) * far * T * Q, mid + np.sin(w) * far * T * Q])
        way = w + R.normal(0, .9); d = np.array([np.cos(way), np.sin(way)]); e = np.array([-d[1], d[0]]); rad = R.uniform(.042, .078) * T * Q; L = rad * R.uniform(2.2, 3.6); turn = R.uniform(4.5, 8.5); ph = R.uniform(0, 6.28); hand = R.choice([-1, 1]); bend = R.normal(0, .5)
        for h in range(46):
            o = R.normal(0, .34); t = np.linspace(R.uniform(0, .08), R.uniform(.82, 1.08), 70); an = ph + turn * t + o; r = rad * (1 + R.normal(0, .13)) * (1 - .45 * t); along = (t - .5) * L + R.normal(0, .06) * L
            pts = at + d * along[:, None] + e * (r * np.sin(an) * hand + bend * rad * (2 * t - 1) ** 2)[:, None] + d * (r * .55 * np.cos(an))[:, None]
            light = (.2 + .62 * up) * R.uniform(.55, 1.35) * (1.1 - .55 * min(1, abs(o) / .6)); th = R.choice([2, 2, 3])
            for k in range(0, 66, 2):
                g = light * (.42 + .58 * (.5 + .5 * np.cos(an[k] - .6)) ** 1.5); seg = np.int32(pts[k:k + 4] * 8); cv2.polylines(col, [seg], False, float(min(1, g)), int(th), cv2.LINE_AA, 3); cv2.polylines(a, [seg], False, 1.0, int(th), cv2.LINE_AA, 3)
    col = cv2.resize(col, (T, T), interpolation=cv2.INTER_AREA); a = cv2.resize(a, (T, T), interpolation=cv2.INTER_AREA); g = np.where(a > .02, col / np.maximum(a, .02), 0); fill = cv2.GaussianBlur(col, (0, 0), 5) / np.maximum(cv2.GaussianBlur(a, (0, 0), 5), .02); g = np.where(a > .2, g, fill)
    g = np.clip(g / np.percentile(g[a > .5], 97), 0, 1) ** .55
    low[:, c * T:(c + 1) * T, :3] = np.clip(g, 0, 1)[:, :, None]; low[:, c * T:(c + 1) * T, 3] = np.clip(a, 0, 1)
out = np.concatenate([out, low], 0)
to = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'public/life/assets/hair/strands.webp'); cv2.imwrite(to, (out * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); print(os.path.getsize(to) // 1024, 'KB')
