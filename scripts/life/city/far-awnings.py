"""LIFE · the far wall's awnings: an Athenian balcony door with its awning over it, in one cell each.

The far picture of a house (public/life/city/kit/far-col.webp, far-mask.webp: 8 x 8 cells counted from the bottom left,
kit.json `cell`) had an awning alone in its cell, with nothing behind it. This writes the four pairs into cells 48 to 51
(cityKit.ts AWNED): door G, door R, wide door G, wide door R. Run from the repository's root after the pictures are baked.
"""
import json
import numpy as np
from PIL import Image

KIT = 'public/life/city/kit/'
AWNED = 48
pieces = json.load(open(KIT + 'kit.json'))['pieces']
col = np.asarray(Image.open(KIT + 'far-col.webp').convert('RGB')).copy()
mask = np.asarray(Image.open(KIT + 'far-mask.webp').convert('RGB')).copy()
N = col.shape[0] // 8


def cell(a, i):
    y, x = 7 - i // 8, i % 8
    return a[y * N:(y + 1) * N, x * N:(x + 1) * N]


for b, base in enumerate(('a_bal', 'a_balw')):
    for t, tent in enumerate(('a_tentG', 'a_tentR')):
        to, bi, ti = AWNED + b * 2 + t, pieces[base]['cell'], pieces[tent]['cell']
        there = cell(mask, ti).astype(int).sum(2) >= 16
        there &= cell(col, ti).astype(int).sum(2) > 200  # the awning's soft black rim stays out
        c, m = cell(col, bi).copy(), cell(mask, bi).copy()
        c[there], m[there] = cell(col, ti)[there], cell(mask, ti)[there]
        cell(col, to)[:], cell(mask, to)[:] = c, m
Image.fromarray(col).save(KIT + 'far-col.webp', quality=92, method=6)
Image.fromarray(mask).save(KIT + 'far-mask.webp', quality=95, method=6)
