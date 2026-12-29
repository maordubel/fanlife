"""LIFE · Har-Tov's court: the leaves that hang off its galleries, a bush, two metres of the blue railing (rule life-hartov-front).
  python -I cutout.py DIR   (writes DIR/cutout.png, colour and alpha)"""
import cv2, sys, numpy as np
N = 1024; h = N // 2; rng = np.random.default_rng(14); g = np.zeros((N, N, 4), np.float32); g[..., :3] = (.13, .30, .20)
def leaf(im, x, y, s, a, c):
    t = np.linspace(0, np.pi, 7); p = np.r_[np.c_[np.cos(t), .42 * np.sin(t)], np.c_[-np.cos(t), -.42 * np.sin(t)]] * s; r = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]])
    q = (p @ r.T + (x, y)).astype(np.int32); cv2.fillPoly(im, [q], (*c, 1.), cv2.LINE_AA); e = np.array([np.cos(a), np.sin(a)]) * s * .9; cv2.line(im, (int(x - e[0]), int(y - e[1])), (int(x + e[0]), int(y + e[1])), (*[v * .72 for v in c], 1.), 1, cv2.LINE_AA)
def green(k): b = .35 + .65 * k + rng.uniform(-.1, .1); return (.16 * b, .62 * b, .42 * b)   # b g r
v = np.zeros((N, h, 4), np.float32)
for s in range(58):   # strands: thick at the ledge, each as long as it likes, whole across the seam
    x0 = rng.uniform(0, h); L = N * (.30 + .66 * rng.random() ** 1.6); x = x0
    for y in np.arange(rng.uniform(0, 30), L, 11):
        x += rng.uniform(-3, 3); k = .35 + .65 * s / 58
        for o in (-h, 0, h): leaf(v, x + o + rng.uniform(-9, 9), y, rng.uniform(9, 17) * (1 - .35 * y / N), rng.uniform(.5, 2.6), green(k))
g[:, :h] = np.where(v[..., 3:] > .02, v, g[:, :h])
b = np.zeros((h, h, 4), np.float32)
for s in range(520):
    r = rng.random() ** .6; a = rng.uniform(-np.pi, 0) if r > .4 else rng.uniform(-np.pi, np.pi); x, y = h / 2 + np.cos(a) * r * 205, h * .58 + np.sin(a) * r * 260; y = min(y, h - 30)
    leaf(b, x, y, rng.uniform(16, 30), a + rng.uniform(-.7, .7), green(s / 520))
for s in range(7): cv2.line(b, (h // 2 + rng.integers(-20, 20), h - 1), (h // 2 + int(rng.integers(-120, 120)), h // 2), (.10, .22, .22, 1), 4, cv2.LINE_AA)
g[:h, h:] = np.where(b[..., 3:] > .02, b, g[:h, h:])
r = np.zeros((h, h, 4), np.float32); c = (.66, .38, .18); r[..., :3] = c
r[:26, :] = (*c, 1); r[h - 64:h - 44, :] = (*[q * .8 for q in c], 1)
for i in range(16): x = int((i + .5) * h / 16); r[26:h - 44, x - 5:x + 5] = (*[q * (.95 if i % 2 else 1.05) for q in c], 1)
for x in (0, h - 9): r[:, x:x + 9] = (*[q * .85 for q in c], 1)
g[h:, h:] = r; cv2.imwrite(sys.argv[1] + '/cutout.png', np.clip(g * 255, 0, 255).astype(np.uint8))
