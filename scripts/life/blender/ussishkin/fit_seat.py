"""LIFE · Ussishkin — solve the supporter's seat camera from video B 00:00 (the owner's own seat, 2005).

    python3 scripts/life/blender/ussishkin/fit_seat.py      -> prints the fit, writes seat-fit.json beside it

The landmarks are pixel positions read by eye off B 00:00 (1920x1080, the encoded frame; nothing is cropped or
stretched). Their 3-D positions are the court's own geometry (28 x 15 m hypothesis, rim 3.05 m, backboard 1.8 x 1.05 m),
and the hall's own columns and
shirt strings as solved from A and D, so this fit is only as true as those. The camera is held ON the seating geometry from plan.json (S1, a row,
eye 1.15-1.25 m above its tread); only the position along the row, yaw, pitch, the hand-held lean (roll) and the vertical field of view are free.
No video frame is read or stored by this script.
"""
import json, math, pathlib
import numpy as np
from scipy.optimize import least_squares

HERE = pathlib.Path(__file__).parent
plan = json.loads((HERE / 'plan.json').read_text())
W, H = 1920, 1080
# (u, y, v) in the bowl's frame  ->  (x, y) pixels in B 00:00
# the last flag: how much each axis counts (a column is read across only; its height in the frame is arbitrary)
LANDMARKS = [
    ('halfway line, far sideline', (0, 0, -7.5), (1855, 575), (1, 1)),
    ('centre circle, far edge', (0, 0, -1.8), (1655, 668), (1, 1)),
    ('centre circle, near edge', (0, 0, 1.8), (1510, 737), (1, 1)),
    ('E2 free-throw circle centre', (-8.2, 0, 0), (949, 613), (1, 1)),
    ('E2 free-throw circle, court side', (-6.4, 0, 0), (1100, 617), (.5, .5)),
    ('E2 free-throw circle, basket side', (-10, 0, 0), (800, 612), (.5, .5)),
    ('E2 rim', (-12.425, 3.05, 0), (662, 405), (1, 1)),
    ('E2 backboard top, S1 side', (-12.8, 3.95, 0.9), (612, 335), (1, 1)),
    ('E2 backboard top, S2 side', (-12.8, 3.95, -0.9), (715, 335), (1, 1)),
    ('E2 middle column', (-16.0, 3.0, 0), (490, 400), (1, 0)),
    ('E2 column toward S2', (-16.0, 3.4, -6.6), (796, 370), (1, 0)),
    ('column at the corner of E2 and S2', (-14.3, 5.5, -16.8), (1157, 230), (1, 0)),
    ('string of shirts, its E2 end', (-15.9, 7.3, -6.7), (803, 170), (1, 1)),
    ('string of shirts, its S2 end', (-14.6, 7.7, -16.4), (1125, 155), (.5, .5)),
]
P3 = np.array([l[1] for l in LANDMARKS], float); P2 = np.array([l[2] for l in LANDMARKS], float); WT = np.array([l[3] for l in LANDMARKS], float)

def basis(yaw, pitch, roll=0.0):
    f = np.array([-math.cos(yaw) * math.cos(pitch), math.sin(pitch), -math.sin(yaw) * math.cos(pitch)])
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    return f, math.cos(roll) * r + math.sin(roll) * u, math.cos(roll) * u - math.sin(roll) * r

def project(cam, yaw, pitch, vfov, X, roll=0.0):
    f, r, u = basis(yaw, pitch, roll); d = X - cam
    fy = (H / 2) / math.tan(math.radians(vfov) / 2)
    return np.stack([W / 2 + fy * (d @ r) / (d @ f), H / 2 - fy * (d @ u) / (d @ f)], 1)

stand = next(s for s in plan['stands'] if s['id'] == plan['seat']['stand'])
def row_place(row):
    L = stand.get('landing'); t = stand['tread']
    d = (row + 1) * t + (L['depth'] if L and row >= L['after'] else 0) - t / 2
    y = L['after'] * stand['rise'] + (row + 1 - L['after']) * L['rise'] if L and row >= L['after'] else (row + 1) * stand['rise']
    return stand['v0'] + d, y + stand.get('base', 0)

def fit(row, eye):
    v, y = row_place(row)
    def res(q):
        return (WT * (project(np.array([q[0], y + eye, v]), q[1], q[2], q[3], P3, q[4]) - P2)).ravel()
    # soft_l1: one landmark read wrong (a painted oval that is not the rule book's circle) must not drag the rest
    best = min((least_squares(res, [u0, .8, -.12, 42, 0], loss='soft_l1', f_scale=6, bounds=([-14, -1.5, -1, 15, -.15], [14, 1.5, .3, 90, .15])) for u0 in (0, 3, 6)), key=lambda r: r.cost)
    q = best.x; err = np.hypot(*((WT > 0) * (project(np.array([q[0], y + eye, v]), q[1], q[2], q[3], P3, q[4]) - P2)).T)
    return {'row': row, 'eye': eye, 'u': round(q[0], 3), 'v': round(v, 3), 'y': round(y + eye, 3), 'yaw': round(q[1], 4), 'pitch': round(q[2], 4),
            'vfov': round(q[3], 2), 'roll': round(q[4], 4), 'aspect': W / H, 'medianErrorPctWidth': round(float(np.median(err)) / W * 100, 2),
            'errorsPx': {LANDMARKS[i][0]: round(float(e), 1) for i, e in enumerate(err)}}

if __name__ == '__main__':
    fits = [fit(r, e) for r in range(stand['rows']) for e in (1.15, 1.2, 1.25)]
    for f in sorted(fits, key=lambda f: f['medianErrorPctWidth'])[:6]: print(f['row'], f['eye'], f['u'], f['yaw'], f['pitch'], f['vfov'], f['medianErrorPctWidth'])
    pick = fit(plan['seat']['row'], plan['seat']['eye'])
    (HERE / 'seat-fit.json').write_text(json.dumps({'note': __doc__.strip().splitlines()[0], 'landmarks': [{'name': n, 'bowl': p3, 'px': p2} for n, p3, p2, _ in LANDMARKS], 'fit': pick, 'alternatives': sorted(fits, key=lambda f: f['medianErrorPctWidth'])[:5]}, indent=1))
    print('chosen', pick)
