"""LIFE · the locks a haircut is made of (lib/life/rush-render/human/groom.ts): eight locks side by side, root at the top, drawn here
hair by hair. 0-3 smooth and wavy, 4-6 curly, 7 the down at a hairline. Under them four tufts of close curls, for a head of short curls (a
lock that short is a splinter). Grey is how light a hair is, alpha is where there is one.   python strands.py"""
import numpy as np, cv2, os
R = np.random.default_rng(19); W, H, K = 192, 640, 4
out = np.zeros((H, W * 8, 4), np.float32)
def draw(col, a, pts, light, wide, sheen):
    n = len(pts) - 1
    for i in range(0, n - 3, 4):
        k = i / n; th = max(1, int(round(wide * (1 - .7 * max(0, (k - .5) / .5) ** 1.4)))); g = float(np.clip(light * sheen(k), 0, 1)); seg = np.int32(pts[i:i + 6] * 8)
        cv2.polylines(col, [seg], False, g, th, cv2.LINE_AA, 3); cv2.polylines(a, [seg], False, 1.0, th, cv2.LINE_AA, 3)
for c in range(8):
    col = np.zeros((H * K, W * K), np.float32); a = np.zeros_like(col); curly = 4 <= c < 7; down = c == 7
    # a lock is a few strands of hair that keep together and come to a point each on its own, never a comb of single wires
    parts = 9 if down else (5, 4, 6, 5, 4, 5, 4)[c]
    for depth in (0, 1, 2):
        for p in range(parts):
            mid = .5 if parts == 1 else .14 + .72 * (p + R.uniform(-.25, .25)) / (parts - 1); tip = .5 + (mid - .5) * R.uniform(.2, .75) + R.normal(0, .03); reach = R.uniform(.72, .99) - .22 * abs(mid - .5) - (.05 if depth == 2 else 0); tone = R.uniform(.78, 1.12)
            ph, fr, am = R.uniform(0, 6.28), R.uniform(1.5, 2.2) if curly else R.uniform(.4, .9), R.uniform(.05, .1) if curly else R.uniform(.01, .035); half = (.13 if parts < 6 else .1) * R.uniform(.85, 1.2)
            for _ in range((3, 2, 2)[depth] if down else (34, 26, 17)[depth]):
                o = np.clip(R.normal(0, .5), -1.15, 1.15); own = reach * (1 - .16 * abs(o) - abs(R.normal(0, .05))); t = np.linspace(abs(R.normal(0, .02)), max(.2, own), 200)
                keep = (1 - .9 * np.clip(t / reach, 0, 1) ** 2.2); x = mid + (tip - mid) * t ** 1.4 + o * half * keep + am * np.sin(ph + fr * 6.28 * t) * np.minimum(1, t * 3) + R.normal(0, .006) * np.sin(t * 19 + ph)
                if down: x = mid + o * .05 + .1 * (R.uniform(-1, 1)) * t ** 2
                pts = np.stack([np.clip(x, .045, .955) * W * K, t * H * K], 1); light = (.3, .52, .78)[depth] * tone * R.uniform(.82, 1.2) * (1 - .16 * o * o)
                draw(col, a, pts, light, R.uniform(1.2, 2.2) * K * (.5 if down else .66), lambda k: .86 + .14 * np.sin(k * 7 + ph))
    col = cv2.resize(col, (W, H), interpolation=cv2.INTER_AREA); a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA); g = np.where(a > .02, col / np.maximum(a, .02), 0)
    fill = cv2.GaussianBlur(col, (0, 0), 5) / np.maximum(cv2.GaussianBlur(a, (0, 0), 5), .02); g = np.where(a > .2, g, fill)  # no black round a hair when it is far away
    u = (np.arange(W) + .5) / W; a = a * np.clip((.5 - abs(u - .5) - .035) / .07, 0, 1)[None]  # nothing touches the picture's side: a card must never be seen to end
    # the last picture is the down at a hairline: thinner than the cut (hairMaterial's .32), so only the soft coat shows it
    if down: v = (np.arange(H) + .5) / H; a = np.minimum(a * .6, .22) * (np.clip(v / .1, 0, 1) * np.clip((1 - v) / .5, 0, 1))[:, None]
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
