"""Finish a paper-theatre render: 1080p, halation on the lights, card fibre, vignette, a touch of warmth."""
import cv2, numpy as np, sys, glob, os
rng = np.random.default_rng(3)
fib = rng.normal(0, 1, (270, 480)).astype(np.float32); fib = cv2.GaussianBlur(fib, (0, 0), 0.7)
fib = cv2.resize(fib, (1920, 1080), interpolation=cv2.INTER_CUBIC)
fib = np.clip(128 + fib * 10, 0, 255).astype(np.uint8)
y, x = np.ogrid[:1080, :1920]
vig = (1 - 0.42 * np.clip(((x - 960) / 1150.) ** 2 + ((y - 540) / 760.) ** 2, 0, 1)) * 255
vig = vig.astype(np.uint8)
for p in sorted(glob.glob(sys.argv[1] + '/*.png')):
    im = cv2.imread(p); im = cv2.resize(im, (1920, 1080), interpolation=cv2.INTER_CUBIC)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    m = cv2.threshold(g, 200, 255, cv2.THRESH_TOZERO)[1]
    small = cv2.resize(cv2.bitwise_and(im, im, mask=(m > 0).astype(np.uint8) * 255), (480, 270), interpolation=cv2.INTER_AREA)
    glow = cv2.resize(cv2.GaussianBlur(small, (0, 0), 9), (1920, 1080))
    im = cv2.addWeighted(im, 1.0, glow, 0.55, 0)
    im = cv2.multiply(im, cv2.merge([fib] * 3), scale=1 / 128)
    im = cv2.multiply(im, cv2.merge([vig] * 3), scale=1 / 255)
    lut = np.dstack([np.clip(np.arange(256) * 0.96, 0, 255), np.arange(256), np.clip(np.arange(256) * 1.04 + 3, 0, 255)]).astype(np.uint8)
    im = cv2.LUT(im, lut)
    cv2.imwrite(sys.argv[2] + '/' + os.path.basename(p), im)
print('ok')
