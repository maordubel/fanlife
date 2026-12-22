"""LIFE · old Bloomfield: the two owner photographs' cameras, solved from the pitch's own painted lines.
python3 fit_photos.py  -> cameras.json (committed). The photographs themselves are never committed.
World: metres, x east, y up, z south (north is -z), origin on the centre spot. The lines are the laws' own sizes."""
import json, pathlib, sys
import numpy as np
from scipy.optimize import least_squares
W, L = 34.0, 52.5; BX, BD, SX, SD = 20.16, 16.5, 9.16, 5.5
def end(s):  # s = +1 the south goal line, -1 the north
    z = s * L
    return {'cw': (-W, z), 'ce': (W, z), 'bw': (-BX, z), 'be': (BX, z), 'bwi': (-BX, z - s * BD), 'bei': (BX, z - s * BD),
            'sw': (-SX, z), 'se': (SX, z), 'swi': (-SX, z - s * SD), 'sei': (SX, z - s * SD), 'p': (0, z - s * 11)}
S, N = end(1), end(-1)
PH = {
 'south': {'size': (1200, 676), 'pts': [
   (S['cw'], (243.5, 469)), (S['ce'], (749.5, 577)), (S['bw'], (335.5, 487.5)), (S['bwi'], (388.5, 400.5)), (S['bei'], (662, 452)), (S['be'], (636, 552.5)),
   (S['sw'], (413.5, 504)), (S['swi'], (429.5, 473)), (S['sei'], (560.5, 501)), (S['se'], (549, 533.5)), (S['p'], (508.5, 454)),
   (N['cw'], (503.3, 108.3)), (N['ce'], (816.7, 145)), (N['bw'], (564, 115.7)), (N['bwi'], (541, 152.3)), (N['bei'], (738, 177.3)), (N['be'], (748.3, 137.3)),
   (N['sw'], (612.3, 120.7)), (N['swi'], (607.3, 132.7)), (N['sei'], (692, 142.7)), (N['se'], (695.7, 131)), (N['p'], (643.3, 151)), ((-W, 0), (409.3, 244.3)), ((W, 0), (790.7, 302.7))]},
 'east': {'size': (818, 460), 'pts': [
   (S['cw'], (173, 203.8)), (S['ce'], (166, 367)), (S['bw'], (172.5, 229.5)), (S['bwi'], (244, 221)), (S['bei'], (261.8, 305.3)), (S['be'], (168.5, 320.5)),
   (S['sw'], (171.3, 249)), (S['swi'], (197.8, 246.3)), (S['sei'], (198.8, 285.8)), (S['se'], (170, 290.3)), ((-W, 0), (370.5, 186.3)), ((W, 0), (469.8, 310.8)),
   (N['cw'], (532.8, 166.3)), (N['ce'], (694.8, 268.8)), (N['bw'], (557.3, 183)), (N['bwi'], (509, 189.3)), (N['bei'], (592.3, 251)), (N['be'], (652, 242.3))]}}
def rot(yaw, pitch, roll):
    cy, sy, cp, sp, cr, sr = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch), np.cos(roll), np.sin(roll)
    f = np.array([sy * cp, sp, -cy * cp]); r = np.array([cy, 0, sy]); u = np.cross(r, f)
    return np.array([r * cr + u * sr, u * cr - r * sr, f])  # rows: right, up, forward
def project(p, P, size):
    cx, cy, cz, yaw, pitch, roll, f, k1 = p[:8]
    d = (np.asarray(P, float) - [cx, cy, cz]) @ rot(yaw, pitch, roll).T
    x, y = d[:, 0] / d[:, 2], d[:, 1] / d[:, 2]; g = 1 + k1 * (x * x + y * y); F = f * size[0]
    return np.c_[size[0] / 2 + F * x * g, size[1] / 2 - F * y * g]
START = {'south': [0, 90, 110, .1, -.6, 0, .8, 0], 'east': [110, 70, 20, -1.6, -.5, 0, .8, 0]}
if __name__ == '__main__':
    out = {}
    for k, v in PH.items():
        X = np.array([[a[0], 0, a[1]] for a, _ in v['pts']]); Y = np.array([b for _, b in v['pts']])
        r = least_squares(lambda p: (project(p, X, v['size']) - Y).ravel(), START[k], x_scale=[10, 10, 10, .1, .1, .1, .1, .1], loss='soft_l1')
        e = np.linalg.norm(project(r.x, X, v['size']) - Y, axis=1); print(k, np.round(r.x, 4), 'px rms', round(float(np.sqrt((e ** 2).mean())), 2), 'max', round(float(e.max()), 2))
        out[k] = {'size': v['size'], 'pos': [round(float(a), 3) for a in r.x[:3]], 'yaw': float(r.x[3]), 'pitch': float(r.x[4]), 'roll': float(r.x[5]), 'f': float(r.x[6]), 'k1': float(r.x[7]), 'rms_px': round(float(np.sqrt((e ** 2).mean())), 2)}
    out['sun'] = [0.643, -0.184, -0.743]  # the way the light travels: a mast's shadow across the grass gives the bearing (both photographs), the roof's shade its height, 10.6 degrees
    (pathlib.Path(__file__).parent / 'cameras.json').write_text(json.dumps(out, indent=1) + '\n')
