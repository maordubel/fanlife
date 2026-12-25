"""LIFE · Leoforos: the aerial still's camera, solved from the pitch's own painted lines (the way of bloomfield/fit_photos.py).
python3 fit_photos.py  -> cameras.json (committed). The still itself is never committed.
World: metres, x east, y up, z south (the avenue is north, -z), origin on the centre spot. The boxes are the laws' own sizes;
the pitch's own length and width are solved with the camera."""
import json, pathlib, sys
import numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'bloomfield'))
from fit_photos import project  # noqa: E402
BX, BD, SX, SD, P, A = 20.16, 16.5, 9.16, 5.5, 3.66, 7.31
# (end, distance in from the goal line, z or 'n'/'s' for the touchline) -> pixel; end 0 = the halfway line
PTS = [(-1, 0, 'n', 508, 554), (-1, 0, 's', 826, 924), (-1, 0, -BX, 566, 617), (-1, BD, -BX, 685, 558.5), (-1, BD, BX, 881, 766), (-1, 0, BX, 762, 838),
       (-1, 0, -SX, 614, 673), (-1, SD, -SX, 653, 652), (-1, SD, SX, 741, 751), (-1, 0, SX, 700.5, 774), (-1, 0, P, 672.5, 744), (-1, BD, -A, 744, 617.5), (-1, BD, A, 814.5, 693),
       (1, 0, 'n', 1151, 254), (1, 0, -BX, 1216, 299), (1, BD, -BX, 1130, 341), (1, 0, -SX, 1270, 335.5), (1, SD, -SX, 1242.5, 350), (1, SD, SX, 1340.5, 419), (1, 0, SX, 1370, 403),
       (1, 0, -P, 1300, 355), (1, 0, P, 1340, 381), (1, BD, -A, 1193, 387), (1, BD, A, 1272, 445),
       (0, 0, 'n', 862.5, 389.5), (0, 0, 0, 1020.5, 526.5), (0, 0, -9.15, 974.5, 487), (0, 0, 9.15, 1067, 568)]
SIZE = (1920, 1080)


def world(L, W): return np.array([[e * (L - d), 0, {'n': -W, 's': W}.get(z, z)] for e, d, z, _, _ in PTS], float)


if __name__ == '__main__':
    Y = np.array([p[3:] for p in PTS], float); best = None
    for yaw in (.5, .8, 1.1):
        r = least_squares(lambda p: (project(p[:8], world(p[8], p[9]), SIZE) - Y).ravel(), [-90, 110, 90, yaw, -.7, 0, 1., 0, 52, 34], x_scale=[10, 10, 10, .1, .1, .1, .1, .1, 1, 1], loss='soft_l1', max_nfev=600)
        if best is None or r.cost < best.cost: best = r
    r = best; e = np.linalg.norm(project(r.x[:8], world(*r.x[8:]), SIZE) - Y, axis=1)
    print(np.round(r.x, 3), 'px rms', round(float(np.sqrt((e ** 2).mean())), 2), 'max', round(float(e.max()), 2))
    q = r.x; out = {'air': {'size': SIZE, 'pos': [round(float(a), 3) for a in q[:3]], 'yaw': float(q[3]), 'pitch': float(q[4]), 'roll': float(q[5]), 'f': float(q[6]), 'k1': float(q[7]), 'rms_px': round(float(np.sqrt((e ** 2).mean())), 2)},
                    'pitch': {'length': round(float(q[8]) * 2, 1), 'width': round(float(q[9]) * 2, 1)}}
    (pathlib.Path(__file__).parent / 'cameras.json').write_text(json.dumps(out, indent=1) + '\n')
