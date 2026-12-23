"""LIFE · the mini-games' own pieces, built in Blender (owner, 23.12.2026: a full 3D experience for every game). Only what
the models' index (docs/life/models.md) does not hold; everything else a game shows is a model the street already uses.

  terrace   the old concrete end every club has: steps with a worn white edge, crush barriers, two aisles, the front wall
            and its rail, the track and the grass before it, the lamp masts behind
  court     the yard's own ground: a worn asphalt slab with its painted lines, thick enough to lie over a kerb
  drum      the end's bass drum on its stand; flag: a pole and a cloth caught in the wind
  gate      the way into the end at night: the painted wall, a door with its light on, the turnstile, the rails of the
            queue, the back of the terrace and its masts over it; flare: a marine hand flare, its cap and its label
  crowd-*   the end's people, one file a period: four of the game's own bodies (the cast's far copies), each standing and
            with the arms up, brought down to what a hundred and fifty of them may cost a phone

The occlusion is baked into the vertex colours (Cycles), so a step is dark at its foot without a picture. The materials
are named (concrete, club, steel, grass, track, lamp, line, skin, wood, cloth): lib/life/rush-render/acts/set.ts gives
each the game's own.

First: node scripts/life/blender/games/pose.mjs <tools> <folder>
Run: python with the `bpy` wheel (Blender 5.x) → build.py <out folder> <folder pose.mjs wrote>
Then: node scripts/life/blender/games/pack.mjs <folder with @gltf-transform/*, meshoptimizer, sharp> <out folder>
"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Matrix, Vector

OUT, CAST = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else ['terrace', 'court', 'drum', 'flag', 'gate', 'flare', 'crowd']
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(1923)
TONE = {'concrete': .74, 'club': .9, 'steel': .8, 'grass': .8, 'track': .78, 'lamp': 1, 'line': .95, 'skin': .92, 'wood': .85, 'cloth': .95, 'dark': .6, 'glow': 1, 'label': .95}


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24
    s.world = bpy.data.worlds.new('w')


class Build:
    """one mesh, its faces sorted by material; `x` right, `y` away, `z` up (Blender's own axes)"""
    def __init__(self, name):
        self.bm, self.name, self.mats = bmesh.new(), name, []
        self.uv = self.bm.loops.layers.uv.new('UVMap')

    def slot(self, m):
        if m not in self.mats: self.mats.append(m)
        return self.mats.index(m)

    def quad(self, pts, mat, per=2.0):
        f = self.bm.faces.new([self.bm.verts.new(p) for p in pts]); f.material_index = self.slot(mat); f.normal_update()
        n = f.normal; ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co; l[self.uv].uv = ((c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y)); l[self.uv].uv /= per
        return f

    def grid(self, a, b, c, d, nu, nv, mat, per=2.0, bump=0.0):
        a, b, c, d = map(Vector, (a, b, c, d))
        P = [[a.lerp(b, i / nu).lerp(d.lerp(c, i / nu), j / nv) for i in range(nu + 1)] for j in range(nv + 1)]
        if bump:
            for j in range(1, nv):
                for i in range(1, nu): P[j][i].z += rnd.uniform(-bump, bump)
        for j in range(nv):
            for i in range(nu): self.quad([P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]], mat, per)

    def box(self, lo, hi, mat, n=1, per=2.0):
        x0, y0, z0 = lo; x1, y1, z1 = hi
        self.grid((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), n, 1, mat, per)
        self.grid((x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1), n, 1, mat, per)
        self.grid((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), n, 1, mat, per)
        self.grid((x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1), 1, 1, mat, per)
        self.grid((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), 1, 1, mat, per)

    def tube(self, a, b, r, mat, n=7, r2=None, caps=False):
        a, b = Vector(a), Vector(b); q = (b - a).to_track_quat('Z', 'Y'); r2 = r if r2 is None else r2
        ring = lambda p, k: [p + q @ Vector((math.cos(t * 2 * math.pi / n) * k, math.sin(t * 2 * math.pi / n) * k, 0)) for t in range(n)]
        A, B = ring(a, r), ring(b, r2)
        for i in range(n): self.quad([A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]], mat)
        if caps:
            for R, flip in ((A, True), (B, False)):
                f = self.bm.faces.new([self.bm.verts.new(p) for p in (reversed(R) if flip else R)]); f.material_index = self.slot(mat)
                c = sum((v.co for v in f.verts), Vector()) / n
                for l in f.loops: d = q.inverted() @ (l.vert.co - c); l[self.uv].uv = (.5 + d.x / (2 * r), .5 + d.y / (2 * r))

    def done(self, smooth=False, ao=True, dist=1.2):
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-4)
        me = bpy.data.meshes.new(self.name); self.bm.to_mesh(me); self.bm.free()
        for m in self.mats:
            mt = bpy.data.materials.new(m); mt.use_nodes = True; me.materials.append(mt)
        o = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(o)
        if smooth:
            for p in me.polygons: p.use_smooth = True
        col = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); me.color_attributes.active_color = col
        if ao:
            bpy.context.scene.world.light_settings.distance = dist
            bpy.context.view_layer.objects.active = o; o.select_set(True)
            bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        for p in me.polygons:
            t = TONE[self.mats[p.material_index]]
            for li in p.loop_indices:
                v = col.data[li].color_srgb[0] if ao else 1.0
                if self.mats[p.material_index] in ('lamp', 'glow'): v = 1.0
                w = t * (.38 + .62 * v) * (1 + rnd.uniform(-.03, .03)); col.data[li].color_srgb = (w, w, w, 1)
        return o


def export(name):
    f = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False)
    print('wrote', f, os.path.getsize(f) // 1024, 'KB', flush=True)


# ── the end ── (set.ts reads the same numbers: TERRACE)
W, V0, WALL, STEPS, RUN, RISE, AISLE = 17.0, 4.4, 1.0, 14, .8, .4, 1.9


def terrace():
    fresh(); b = Build('terrace')
    b.grid((-30, -16, 0), (30, -16, 0), (30, -.6, 0), (-30, -.6, 0), 20, 6, 'grass', 3)
    b.grid((-30, -.6, 0), (30, -.6, 0), (30, V0, 0), (-30, V0, 0), 40, 5, 'track', 3)
    b.box((-30, -.66, 0), (30, -.54, .05), 'line', 20)
    # the wall he looks up at, its coping and the band the club painted on it
    b.grid((-W, V0, 0), (W, V0, 0), (W, V0, .3), (-W, V0, .3), 34, 1, 'concrete')
    b.grid((-W, V0 - .012, .3), (W, V0 - .012, .3), (W, V0 - .012, .82), (-W, V0 - .012, .82), 34, 1, 'club')
    b.box((-W, V0 - .06, .82), (W, V0 + .2, WALL), 'concrete', 34)
    for x in [i * 2.0 - W + 1 for i in range(17)]: b.tube((x, V0 + .07, WALL), (x, V0 + .07, WALL + .75), .025, 'steel', 6)
    for z in (.4, .75): b.tube((-W, V0 + .07, WALL + z), (W, V0 + .07, WALL + z), .022, 'steel', 6)
    y0 = V0 + .2
    for i in range(STEPS):
        y, z = y0 + i * RUN, WALL + i * RISE
        b.grid((-W, y, z), (W, y, z), (W, y + RUN, z), (-W, y + RUN, z), 34, 2, 'concrete', bump=.006)
        b.grid((-W, y + RUN, z), (W, y + RUN, z), (W, y + RUN, z + RISE), (-W, y + RUN, z + RISE), 34, 1, 'concrete')
        # the aisles' edges, painted once and walked on since
        for s in (-1, 1): b.box((s * AISLE - .42, y - .01, z - .05), (s * AISLE + .42, y + .07, z + .012), 'line', 2)
        # the crush barriers, staggered between the aisles
        if i in (2, 5, 8, 11):
            for x in ((0, 5.6, 10.4, 15.2) if i in (2, 8) else (3.8, 8.0, 12.8)):
                for xx in ({x, -x}):
                    for e in (-1.1, 1.1): b.tube((xx + e, y + .5, z), (xx + e, y + .5, z + 1.05), .04, 'steel', 6)
                    b.tube((xx - 1.15, y + .5, z + 1.05), (xx + 1.15, y + .5, z + 1.05), .045, 'steel', 7)
    top, yb = WALL + STEPS * RISE, y0 + STEPS * RUN
    b.box((-W, yb, 0), (W, yb + .3, top + 1.3), 'concrete', 34)
    b.grid((-W, yb - .012, top + .45), (W, yb - .012, top + .45), (W, yb - .012, top + 1.0), (-W, yb - .012, top + 1.0), 34, 1, 'club')
    for s in (-1, 1): b.box((min(s * W, s * (W + .3)), V0, 0), (max(s * W, s * (W + .3)), yb + .3, WALL + .9), 'concrete', 1)
    for s in (-1, 1):  # the sides climb with the steps
        for i in range(STEPS):
            y, z = y0 + i * RUN, WALL + i * RISE
            b.box((min(s * W, s * (W + .3)), y, 0), (max(s * W, s * (W + .3)), y + RUN, z + 1.0), 'concrete', 1)
    # the lamp masts: a lattice and a bank of lamps
    for s in (-1, 1):
        x, y, h = s * 13.2, yb + 2.2, 19.0; L = lambda k: .9 - .55 * k
        for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1)): b.tube((x + a * .9, y + c * .9, 0), (x + a * .35, y + c * .35, h), .07, 'steel', 5)
        for k in range(10):
            z0, z1 = h * k / 10, h * (k + 1) / 10; r0, r1 = L(k / 10), L((k + 1) / 10)
            for (a, c), (d, e) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): b.tube((x + a * r0, y + c * r0, z0), (x + d * r1, y + e * r1, z1), .03, 'steel', 4)
        b.box((x - 2.1, y - .45, h - .2), (x + 2.1, y - .2, h + 2.6), 'steel', 1)
        for r in range(4):
            for c in range(6): cx, cz = x - 1.75 + c * .7, h + .15 + r * .65; b.tube((cx, y - .45, cz), (cx, y - .62, cz - .05), .2, 'steel', 8, .27); b.grid((cx - .2, y - .6, cz - .24), (cx + .2, y - .6, cz - .24), (cx + .2, y - .6, cz + .16), (cx - .2, y - .6, cz + .16), 1, 1, 'lamp')
    b.done(); export('terrace')


# ── the yard's ground ──
def court():
    fresh(); b = Build('court'); x, y0, y1, h = 5.0, -3.2, 9.0, .18
    b.grid((-x, y0, h), (x, y0, h), (x, y1, h), (-x, y1, h), 20, 24, 'track', 3, bump=.004)
    b.grid((-x - .35, y0 - .35, 0), (x + .35, y0 - .35, 0), (x, y0, h), (-x, y0, h), 20, 1, 'track')
    b.grid((x + .35, y0 - .35, 0), (x + .35, y1, 0), (x, y1, h), (x, y0, h), 24, 1, 'track')
    b.grid((-x - .35, y1, 0), (-x - .35, y0 - .35, 0), (-x, y0, h), (-x, y1, h), 24, 1, 'track')
    z, w = h + .012, .07
    def line(a, c):  # a painted line that has been played on: short strokes, some of them gone
        a, c = Vector(a), Vector(c); L = (c - a).length; d = (c - a) / L; n = Vector((-d.y, d.x)); k = 0.0
        while k < L:
            e = min(L, k + rnd.uniform(.25, .6))
            if rnd.random() > .09:
                p, q, r = a + d * k, a + d * (e - rnd.uniform(0, .03)), w * rnd.uniform(.38, .55); b.quad([(p - n * r).to_3d() + Vector((0, 0, z)), (q - n * r).to_3d() + Vector((0, 0, z)), (q + n * r).to_3d() + Vector((0, 0, z)), (p + n * r).to_3d() + Vector((0, 0, z))], 'line')
            k = e
    def arc(cx, cy, r, a0, a1, n=22):
        P = [(cx + math.cos(a0 + (a1 - a0) * i / n) * r, cy + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]
        for p, q in zip(P, P[1:]): line(p, q)
    line((-4.4, y0 + .3), (-4.4, 7.6)); line((4.4, y0 + .3), (4.4, 7.6)); line((-4.4, 7.6), (4.4, 7.6))
    line((-2.9, 7.6), (-2.9, 5.0)); line((2.9, 7.6), (2.9, 5.0)); line((-2.9, 5.0), (2.9, 5.0)); arc(0, 5.0, 1.1, math.pi, 2 * math.pi); arc(0, 0, .16, 0, 2 * math.pi, 9)
    b.done(); export('court')


def drum():
    fresh(); b = Build('drum'); r, d, z = .36, .4, .92; T = lambda a, k: (math.cos(a) * k, 0, math.sin(a) * k + z)
    b.tube((0, -d / 2, z), (0, d / 2, z), r, 'club', 24)
    b.tube((0, -d / 2 - .005, z), (0, -d / 2, z), r * .985, 'skin', 24, caps=True); b.tube((0, d / 2, z), (0, d / 2 + .005, z), r * .985, 'skin', 24, caps=True)
    for y in (-d / 2, d / 2):
        for i in range(24):
            a0, a1 = i * math.pi / 12, (i + 1) * math.pi / 12; p, q = Vector(T(a0, r + .015)), Vector(T(a1, r + .015)); p.y = q.y = y; b.tube(p, q, .02, 'wood', 6)
    for i in range(8):
        a = i * math.pi / 4 + .2; p, q = Vector(T(a, r + .03)), Vector(T(a, r + .03)); p.y, q.y = -d / 2, d / 2; b.tube(p, q, .008, 'steel', 5); m = (p + q) / 2; b.tube(m - Vector((0, .05, 0)), m + Vector((0, .05, 0)), .016, 'steel', 6)
    for s in (-1, 1):
        b.tube((s * .3, -.28, 0), (-s * .12, .02, z - r - .02), .016, 'steel', 6); b.tube((s * .3, .28, 0), (-s * .12, -.02, z - r - .02), .016, 'steel', 6)
    b.done(smooth=True); export('drum')


def flag():
    fresh(); b = Build('flag'); b.tube((0, 0, 0), (0, 0, 3.1), .018, 'wood', 6); nx, nz, wd, ht = 12, 5, 1.9, 1.15
    P = lambda i, j: Vector((wd * i / nx, math.sin(i * .95 + j * .35) * .13 * (i / nx) ** .7, 3.05 - ht * j / nz - .16 * (i / nx) ** 2 + .03 * math.sin(i * 1.3)))
    for j in range(nz):
        for i in range(nx):
            f = b.quad([P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j)], 'cloth')
            for l, (u, v) in zip(f.loops, ((i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j))): l[b.uv].uv = (u / nx, 1 - v / nz)
    b.done(smooth=True, ao=False); export('flag')


# ── the way in ── (lib/life/hood/acts3d/frisk.ts reads the same numbers: gateV)
def gate():
    fresh(); b = Build('gate'); G, H, X = 6.6, 4.4, 13.0
    b.grid((-18, -14, 0), (18, -14, 0), (18, 16, 0), (-18, 16, 0), 30, 24, 'track', 3, bump=.004)
    def wall(x0, x1, z0=0.0):
        n = max(1, round(x1 - x0))
        if z0 == 0:
            b.grid((x0, G, 0), (x1, G, 0), (x1, G, .25), (x0, G, .25), n, 1, 'concrete'); b.grid((x0, G - .01, .25), (x1, G - .01, .25), (x1, G - .01, 1.55), (x0, G - .01, 1.55), n, 2, 'club')
            b.box((x0, G - .03, 1.55), (x1, G, 1.63), 'line', n); b.grid((x0, G, 1.63), (x1, G, 1.63), (x1, G, H), (x0, G, H), n, 3, 'concrete')
        else: b.grid((x0, G, z0), (x1, G, z0), (x1, G, H), (x0, G, H), n, 2, 'concrete')
        b.box((x0, G - .1, H), (x1, G + .35, H + .14), 'concrete', n)
    # three doors: the middle one open and lit, two shut with their steel down
    D = [(-5.4, 1.0, False), (0, 1.25, True), (5.4, 1.0, False)]; x = -X
    for cx, hw, open_ in D:
        wall(x, cx - hw); wall(cx - hw, cx + hw, 2.75); x = cx + hw
        for s in (-1, 1): b.box((min(cx + s * hw, cx + s * (hw + .12)), G - .05, 0), (max(cx + s * hw, cx + s * (hw + .12)), G + .3, 2.75), 'steel', 1)
        b.box((cx - hw - .3, G - .75, 2.82), (cx + hw + .3, G, 2.94), 'club', 3)
        for s in (-1, 1): b.tube((cx + s * (hw + .2), G - .7, 2.82), (cx + s * (hw + .2), G, 2.45), .02, 'steel', 5)
        b.box((cx - .5, G - .32, 2.72), (cx + .5, G - .2, 2.8), 'lamp', 1)
        if not open_:
            for i in range(11): z = i * .25; b.grid((cx - hw, G + .1, z), (cx + hw, G + .1, z), (cx + hw, G + .16, z + .25), (cx - hw, G + .16, z + .25), 3, 1, 'steel')
    wall(x, X)
    # the passage behind the open door, bright at its far end: the pitch is there
    b.grid((-1.25, G, .005), (1.25, G, .005), (1.25, G + 7, .005), (-1.25, G + 7, .005), 3, 7, 'concrete'); b.grid((-1.25, G, 0), (-1.25, G + 7, 0), (-1.25, G + 7, 2.75), (-1.25, G, 2.75), 7, 3, 'concrete')
    b.grid((1.25, G + 7, 0), (1.25, G, 0), (1.25, G, 2.75), (1.25, G + 7, 2.75), 7, 3, 'concrete'); b.grid((-1.25, G + 7, 2.75), (1.25, G + 7, 2.75), (1.25, G, 2.75), (-1.25, G, 2.75), 3, 7, 'concrete')
    b.grid((-1.25, G + 7, 0), (1.25, G + 7, 0), (1.25, G + 7, 2.75), (-1.25, G + 7, 2.75), 3, 3, 'glow')
    # the turnstile: a post and three arms
    b.box((.78, G + .5, 0), (1.18, G + 1.1, 1.02), 'steel', 1); hub = Vector((.76, G + .8, .92))
    for a in (90, 210, 330): r = math.radians(a); b.tube(hub, hub + Vector((-.62 * math.cos(math.radians(20)) if a == 90 else -.25, math.cos(r) * .5, math.sin(r) * .35 if a != 90 else 0)), .022, 'steel', 7)
    # the queue's rails, worn bright on top
    for sx in (-1.35, 1.35):
        for y0, y1 in ((1.2, 2.9), (4.9, 6.2)):
            for z in (.55, 1.02): b.tube((sx, y0, z), (sx, y1, z), .03, 'steel', 7)
            for y in (y0, (y0 + y1) / 2, y1): b.tube((sx, y, 0), (sx, y, 1.02), .03, 'steel', 7)
    # over the wall: the back of the end climbing away, its frame, and two masts lit
    for i in range(9): z = H + i * .55; b.box((-X + 1, G + 2 + i * .9, z), (X - 1, G + 2.9 + i * .9, z + .55), 'dark', 12)
    for x in range(-11, 12, 2): b.tube((x, G + .6, H), (x, G + 9, H + 5.0), .07, 'steel', 5)
    for s in (-1, 1):
        x, y, h = s * 9.4, G + 9.5, 17.0
        for a, c in ((-1, -1), (1, -1), (1, 1), (-1, 1)): b.tube((x + a * .7, y + c * .7, 0), (x + a * .3, y + c * .3, h), .07, 'steel', 5)
        for k in range(8): r0, r1 = .7 - .05 * k, .7 - .05 * (k + 1); b.tube((x - r0, y - r0, h * k / 8), (x + r1, y - r1, h * (k + 1) / 8), .03, 'steel', 4)
        b.box((x - 1.9, y - .5, h), (x + 1.9, y - .3, h + 2.2), 'steel', 1)
        for r in range(3):
            for c in range(5): cx, cz = x - 1.5 + c * .75, h + .4 + r * .7; b.grid((cx - .26, y - .53, cz - .24), (cx + .26, y - .53, cz - .24), (cx + .26, y - .53, cz + .24), (cx - .26, y - .53, cz + .24), 1, 1, 'lamp')
    b.done(); export('gate')


def flare():
    fresh(); b = Build('flare'); b.tube((0, 0, -.13), (0, 0, .09), .017, 'cloth', 12, caps=True); b.tube((0, 0, .09), (0, 0, .135), .0195, 'club', 12, caps=True)
    b.tube((0, 0, -.04), (0, 0, .04), .0178, 'label', 12); b.tube((0, 0, -.15), (0, 0, -.13), .019, 'dark', 12, caps=True); b.done(smooth=True, ao=False); export('flare')


# ── the end's people ──
PERIODS = {'80s': ['look-fan-man-80s', 'look-fan-teen-80s', 'look-fan-older-80s', 'look-mother'], '00s': ['look-fan-man-00s', 'look-fan-teen-00s', 'look-fan-older-00s', 'look-mother'], '20s': ['look-fan-man-20s', 'look-fan-teen-20s', 'look-fan-older-20s', 'look-mother']}
POSES = ('stand', 'up')
FACES = 640


def crowd():
    for era, bodies in PERIODS.items():
        fresh(); kept = []
        for bi, body in enumerate(bodies):
            for pose in POSES:
                bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=os.path.join(CAST, f'{body}-{pose}.glb')); new = list(bpy.context.selected_objects)
                parts = [o for o in new if o.type == 'MESH']
                bpy.ops.object.select_all(action='DESELECT')
                for o in parts: o.select_set(True)
                bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
                if len(parts) > 1: bpy.ops.object.join()
                o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
                for x in [x for x in new if x.name in bpy.data.objects and x != o and x.type != 'MESH']: bpy.data.objects.remove(x)
                tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
                m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, FACES / tris); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
                o.name = o.data.name = f'{bi}-{pose}'; z = min(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Translation((0, 0, -z)))
                print(era, o.name, body, tris, '->', len(o.data.polygons), 'mats', len(o.data.materials), 'h', round(max(v.co.z for v in o.data.vertices), 2), flush=True); kept.append(o)
        # two poses of one body share its picture
        for a, c in zip(kept[::2], kept[1::2]):
            for i in range(min(len(a.data.materials), len(c.data.materials))): c.data.materials[i] = a.data.materials[i]
        export('crowd-' + era)


for k in ONLY: globals()[k]()
