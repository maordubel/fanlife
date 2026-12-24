"""LIFE · old Bloomfield from the street. The district draws the town at 0.55 of its size, so the ground's own outline there
is about 104 by 98 m. The same stands, piers and heights go round that outline: each place on it takes the real depth (and so
the real height) of the rim that faces the same way; only the empty middle is smaller. In the compass frame (x east, z
south), metres from the outline's middle; the game turns it into the street (lib/life/hood/bloomfield/outside.ts)."""
import json, math
import numpy as np
import bowl, under
from bowl import v3, norm, PLAN, HERE

CITY = json.loads((HERE.parents[3] / 'public/life/city/hapoel-tel-aviv.json').read_text())
OUT = PLAN['outside']


def outline():
    """the mapped outline in the compass frame, and the middle it is taken from (the same sum as outside.ts)"""
    s = np.array([(p['x'], p['z']) for p in CITY['groundShape']]); s = s[:-1] if (s[0] == s[-1]).all() else s
    mid = (s.min(0) + s.max(0)) / 2; a = math.radians(CITY['turn']); q = s - mid                       # undo standGates.ts bearingIn
    return np.stack([q[:, 0] * math.cos(a) - q[:, 1] * math.sin(a), q[:, 0] * math.sin(a) + q[:, 1] * math.cos(a)], 1), mid


class Warp:
    """the real ground's places on the street's line: by the way they lie from the middle, and how far behind the rim"""
    def __init__(self):
        ring, self.mid = outline(); self.real = bowl.Line(PLAN['line']['pts']); r = self.real; rim = r.c[:, :2] + r.n * r.c[:, 2:3]; self.ra = np.arctan2(rim[:, 1] / 74, rim[:, 0] / 68); self.half = (ring.max(0) - ring.min(0)) / 2
        n = len(ring); d = np.concatenate([ring[i] + (ring[(i + 1) % n] - ring[i]) * np.linspace(0, 1, 40, endpoint=False)[:, None] for i in range(n)]); L = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[d, d[:1]], axis=0).T))]; t = np.linspace(0, L[-1], 97)[:-1]; e = np.r_[d, d[:1]]; ring = np.stack([np.interp(t, L, e[:, k]) for k in (0, 1)], 1)
        area = np.sum(ring[:, 0] * np.roll(ring[:, 1], -1) - np.roll(ring[:, 0], -1) * ring[:, 1]); nrm = np.roll(ring, -2, 0) - np.roll(ring, 2, 0); nrm = np.stack([nrm[:, 1], -nrm[:, 0]], 1) * np.sign(area); nrm /= np.hypot(*nrm.T)[:, None]
        pts = []
        for p, k in zip(ring, nrm): D = float(r.c[self.match(math.atan2(p[1] / self.half[1], p[0] / self.half[0])), 2]); q = p - k * (D - OUT['rim']); pts.append([*q, D, 5.5])
        self.line = bowl.Line(pts, soft=5); c = self.line; rm = c.c[:, :2] + c.n * c.c[:, 2:3]; self.la = np.arctan2(rm[:, 1] / self.half[1], rm[:, 0] / self.half[0])
    def match(self, a): return int(np.abs(np.angle(np.exp(1j * (self.ra - a)))).argmin())
    def place(self, x, z, extra=0.0):
        """a real place → its place on the street's line, as far from the rim as it really is"""
        i = self.match(math.atan2(z / 74, x / 68)); r = self.real; d = (x - r.c[i, 0]) * r.n[i, 0] + (z - r.c[i, 1]) * r.n[i, 1] - r.c[i, 2]; j = int(np.abs(np.angle(np.exp(1j * (self.la - self.ra[i])))).argmin()); c = self.line; s = c.s[j]; p = c.pt(s, c.at(s)[4] + d + extra, 0); return float(p[0]), float(p[2])


def build():
    """layers: out.* both eras; terrace.* the red rim before the seats; seats.* the later rim; roof.*, masts and board"""
    W = Warp(); l = W.line; keep = json.loads(json.dumps({k: PLAN[k] for k in ('roof', 'masts', 'scoreboard', 'under', 'terrace')}))
    under.U['gates'] = PLAN['under']['gates'] = {k: list(W.place(*v)) for k, v in keep['under']['gates'].items()}; under.U['walk'] = OUT['walk']; under.U['signs'] = {k: list(W.place(*v)) for k, v in OUT['signs'].items()}
    G = bowl.Ground.__new__(bowl.Ground); G.l = l; G.st = [l.L * i / 96 for i in range(97)]; G.own = lambda s: 'out'
    M = bowl.Mesh(); rng = np.random.default_rng(11); tint = lambda c, k=.05: tuple(np.clip(np.array(c) * (1 + (rng.random() * 2 - 1) * k), 0, 1))
    under.U['house'] = list(W.place(*keep['under']['house'])); under.build(M, G, tint, zone=lambda s: 'out'); under.house(M, G, tint)
    for q in list(M.q):                                                                                    # one name for the house's walls
        if q[0].startswith('house.'): M.q.setdefault(('out.con', q[1]), []).extend(M.q.pop(q))
    # the rim, twice: the parapet and what stands on it
    P = l.pt; up = v3((0, 1, 0)); h = bowl.PARA
    for a, b in zip(G.st, G.st[1:]):
        m = (a + b) / 2; x, z, nx, nz, D, F = l.at(m); Da, Db = l.at(a)[4], l.at(b)[4]; ya, yb = bowl.rim_y(Da), bowl.rim_y(Db); inn = v3((-nx, 0, -nz)); side = G.side(m); w = b - a
        for era, C in (('terrace', bowl.BRICK), ('seats', bowl.CON)):
            M.layer = f'{era}.con'; M.quad(P(a, Da + .3, ya - .75), P(b, Db + .3, yb - .75), P(b, Db + .3, yb + h), P(a, Da + .3, ya + h), 'wall', bowl.CON, -inn, u=w, v=(.1, .8), u0=a % 8)
            M.quad(P(a, Da + .3, ya + h), P(b, Db + .3, yb + h), P(b, Db, yb + h), P(a, Da, ya + h), 'paint', C, up); M.quad(P(a, Da, ya - .5), P(b, Db, yb - .5), P(b, Db, yb + h), P(a, Da, ya + h), 'wall', C, inn, u=w, v=(.1, .7))
        roofed = side == 'west' and abs(m - l.near(-W.half[0], 0)) < 34
        bowl.meshed(M, G, 'terrace', a, b, Da + .15, Db + .15, ya + h, yb + h, side, x, False, tint)
        if not roofed: bowl.fence(M, G, 'seats', a, b, Da + .15, Db + .15, ya + h, yb + h, side, x, False, tint)
    # the roof on the west side, the masts, the scoreboard, the press box: the real things at the street's places
    k = OUT['roof']; R = keep['roof']; mid = np.array([W.place(p[0], p[1]) for p in R['back']]); dx = float(np.mean([m[0] - p[0] for m, p in zip(mid[2:5], R['back'][2:5])]))
    PLAN['roof'].update({s: [[p[0] + dx, p[1] * k, p[2]] for p in R[s]] for s in ('front', 'back')}); bowl.roof(M, tint)
    PLAN['masts'][:] = [list(W.place(*p, extra=OUT['mast'])) for p in keep['masts']]; ls = set(M.q)
    def named(fn, name):
        n = bowl.Mesh(); fn(n)
        for (la, mat), qs in n.q.items(): M.q.setdefault((f'{name}.{la.split(".")[1]}', mat), []).extend(qs)
    named(lambda n: bowl.masts(n, old=True), 'mast-old'); named(lambda n: bowl.masts(n), 'mast-late')
    s = keep['scoreboard']; x = W.place(s['x'], 0)[0] - s['x']; PLAN['scoreboard']['x'] = s['x'] + x; named(bowl.board, 'board')
    G.tun = (0, -1); t = PLAN['terrace']; t['press']['at'] = list(W.place(*keep['terrace']['press']['at'])); n = bowl.Mesh(); real = bowl.PLAN['terrace']
    G.tun = (l.near(0, -60), .5); bowl.press(n, G, tint)
    for (la, mat), qs in n.q.items(): M.q.setdefault((f'terrace.{la.split(".")[1]}', mat), []).extend([q for q in qs if min(p[1] for p in q[0]) > 5])            # the box alone; the shelter and the gate are inside
    for q in ls: pass
    return M, W


if __name__ == '__main__':
    M, W = build(); t = M.tris(); print(json.dumps(t)); print(sum(t.values()), 'triangles; line', round(W.line.L), 'm; masts', np.round(PLAN['masts'], 1).tolist(), 'gates', under.U['gates'])
