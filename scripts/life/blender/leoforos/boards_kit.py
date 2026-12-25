"""LIFE · what hangs on a measured ground's boards, and one board: shared by Leoforos and the rivals' grounds."""
import numpy as np
r3 = lambda q: [round(float(v), 3) for v in q]
NEW = ('leah', 'offsides', 'dubid', 'sunny', 'manager', 'fan', 'tapes', 'coach', 'out', 'kol', 'dubel', 'book', 'lucky', 'seeds'); OLD = ('leah-old', 'offsides-old', 'mavro-old', 'tapes', 'coach-old', 'manager-old', 'sunny-old', 'book', 'kol-old', 'dubel-old', 'seeds-old', 'dubid', 'fan-old', 'out-old')


def facing(p, q, y0, y1, toward, ad, zone, ref):
    """a board from p to q, read from `toward`"""
    p, q = np.array(p, float), np.array(q, float); n = np.cross([q[0] - p[0], 0, q[1] - p[1]], [0, 1, 0])
    if n[0] * (toward[0] - p[0]) + n[2] * (toward[1] - p[1]) < 0: p, q = q, p
    return {'ad': ad, 'p': [r3((p[0], y0, p[1])), r3((q[0], y0, q[1])), r3((q[0], y1, q[1])), r3((p[0], y1, p[1]))], 'zone': zone, 'ref': ref}
