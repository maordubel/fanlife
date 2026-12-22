"""LIFE · Ussishkin — solve the supporter's seat camera from video B 00:00 (the owner's own seat, 2005).

    python3 scripts/life/blender/ussishkin/fit_seat.py      -> prints the fit, writes seat-fit.json beside it

The landmarks are pixel positions read by eye off B 00:00 (1920x1080, the encoded frame; nothing is cropped or
stretched). Their 3-D positions are the court's own geometry (28 x 15 m hypothesis, rim 3.05 m, backboard 1.8 x 1.05 m),
so this fit is only as true as those standards. The camera is held ON the seating geometry from plan.json (S2, a row,
eye 1.15-1.25 m above its tread); only the position along the row, yaw, pitch and the vertical field of view are free.
No video frame is read or stored by this script.
"""
import json, math, pathlib
import numpy as np
from scipy.optimize import least_squares

HERE = pathlib.Path(__file__).parent
plan = json.loads((HERE / 'plan.json').read_text())
W, H = 1920, 1080
# (u, y, v) in the bowl's frame  ->  (x, y) pixels in B 00:00
LANDMARKS = [
    ('halfway line, far sideline', (0, 0, -7.5), (1850, 578)),
    ('centre circle centre', (0, 0, 0), (1590, 700)),
    ('E2 rim', (-12.425, 3.05, 0), (662, 405)),
    ('E2 backboard top, S2 side', (-12.8, 3.95, 0.9), (612, 335)),
    ('E2 backboard top, S1 side', (-12.8, 3.95, -0.9), (715, 335)),
]
P3 = np.array([l[1] for l in LANDMARKS], float); P2 = np.array([l[2] for l in LANDMARKS], float)
# the halfway line's near end is hidden behind the front rows' heads and rail, so the line is used as a LINE: points of
# it on the court's near half must fall on the image line through these two pixels (its visible near part)
LINE = ((1180, 890), (1590, 700)); LINE_PTS = np.array([[0, 0, 2.0], [0, 0, 4.0], [0, 0, 6.0]], float)

def line_dist(px):
    (x0, y0), (x1, y1) = LINE; n = np.array([y1 - y0, x0 - x1], float); n /= np.linalg.norm(n)
    return (px - np.array([x0, y0])) @ n

def basis(yaw, pitch):
    f = np.array([-math.cos(yaw) * math.cos(pitch), math.sin(pitch), -math.sin(yaw) * math.cos(pitch)])
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); return f, r, np.cross(r, f)

def project(cam, yaw, pitch, vfov, X):
    f, r, u = basis(yaw, pitch); d = X - cam
    fy = (H / 2) / math.tan(math.radians(vfov) / 2)
    return np.stack([W / 2 + fy * (d @ r) / (d @ f), H / 2 - fy * (d @ u) / (d @ f)], 1)

stand = next(s for s in plan['stands'] if s['id'] == plan['seat']['stand'])
def row_place(row):
    L = stand.get('landing'); t = stand['tread']
    d = (row + 1) * t + (L['depth'] if L and row >= L['after'] else 0) - t / 2
    y = L['after'] * stand['rise'] + (row + 1 - L['after']) * L['rise'] if L and row >= L['after'] else (row + 1) * stand['rise']
    return stand['v0'] + d, y

def fit(row, eye):
    v, y = row_place(row)
    def res(q):
        cam = np.array([q[0], y + eye, v])
        return np.concatenate([(project(cam, q[1], q[2], q[3], P3) - P2).ravel(), line_dist(project(cam, q[1], q[2], q[3], LINE_PTS))])
    best = min((least_squares(res, [u0, .7, -.15, 45], bounds=([-14, -1.5, -1, 15], [14, 1.5, .3, 90])) for u0 in (-3, 0, 3, 6)), key=lambda r: r.cost)
    q = best.x; err = np.hypot(*(project(np.array([q[0], y + eye, v]), q[1], q[2], q[3], P3) - P2).T)
    return {'row': row, 'eye': eye, 'u': round(q[0], 3), 'v': round(v, 3), 'y': round(y + eye, 3), 'yaw': round(q[1], 4), 'pitch': round(q[2], 4),
            'vfov': round(q[3], 2), 'aspect': W / H, 'medianErrorPctWidth': round(float(np.median(err)) / W * 100, 2),
            'errorsPx': {LANDMARKS[i][0]: round(float(e), 1) for i, e in enumerate(err)}}

if __name__ == '__main__':
    fits = [fit(r, e) for r in range(stand['rows']) for e in (1.15, 1.2, 1.25)]
    for f in sorted(fits, key=lambda f: f['medianErrorPctWidth'])[:6]: print(f['row'], f['eye'], f['u'], f['yaw'], f['pitch'], f['vfov'], f['medianErrorPctWidth'])
    pick = fit(plan['seat']['row'], plan['seat']['eye'])
    (HERE / 'seat-fit.json').write_text(json.dumps({'note': __doc__.strip().splitlines()[0], 'landmarks': [{'name': n, 'bowl': p3, 'px': p2} for n, p3, p2 in LANDMARKS], 'fit': pick, 'alternatives': sorted(fits, key=lambda f: f['medianErrorPctWidth'])[:5]}, indent=1))
    print('chosen', pick)
