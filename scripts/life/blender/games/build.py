"""LIFE · the mini-games' own pieces, built in Blender (owner, 23.12.2026: a full 3D experience for every game). Only what
the models' index (docs/life/models.md) does not hold; everything else a game shows is a model the street already uses.

  terrace   the old concrete end every club has: steps with a worn white edge, crush barriers, two aisles, the front wall
            and its rail, the track and the grass before it, the lamp masts behind
  court     the yard's own ground: a worn asphalt slab with its painted lines, thick enough to lie over a kerb
  drum      the end's bass drum on its stand; flag: a pole and a cloth caught in the wind
  gate      the way into the end at night: the painted wall, a door with its light on, the turnstile, the rails of the
            queue, the back of the terrace and its masts over it; flare: a marine hand flare, its cap and its label
  alley     twelve metres of a lane behind the shops, laid one after another; doorway: a lit way in (a watcher's), washing: over it; nook: a
            dark one (his); doors: the three doors of the raid; store: the storeroom, open on top; shelf, shutter
  street    eight metres of the road to the ground, with its fronts; stall: a market stall; hotel: the front, no glass (the
            windows are lit one by one); tabor: a drum on a strap; roll, bag, box: what is carried; signal: a traffic light
  hall      the workshop under the stand: the floor a banner is painted on, the pots, the rolls, the lamps; roller, bucket
  press     the hand press on its table, its crank and the knife that comes down on a pile; megaphone: the leader's
  counter   the stall from the seller's side: the board, the tray, the crate under it; the goods on it (goods-*)
  corner    the wall the stickers are thrown at, its paving and the bags beside it; table: the cafe's, for the same game
  touch     the side of the pitch where the ball boy stands; wall-end: the practice ground, seen from the street over its wall
  pen       the shelter's own yard: a kennel, a blanket, a bowl, the wire; brush: what a dog is brushed with
  cab       the old cab with its roof off: seats, wheel, meter, the lamp on it; cab-door: one of its doors, on its hinge
  field     the neighbourhood's pitch from the edge of the box: the worn grass, the bench, the goal behind him with its net
  yard      the schoolyard before its brick wall: mended asphalt, old lines, a fence, the block behind it; jackets: a goal post
  coach     the supporters' coach from its open side: the hold, the door and its steps, seats behind glass; coach-lid: the
            hold's lid, on its hinge; lot: the yard it stands in; load-*: what goes into the hold, each to its cells
  front     a family car from the back seat: two seats, the wheel, the tray between them; highway: a stretch of the road,
            laid one after another; lights, hump, lorry, halt: what makes a foot come off the pedal
  walk-*    the people on their way: a step (its other three moments are shapes of the same mesh) and one on a saddle, a
            file a period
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
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else ['terrace', 'court', 'drum', 'flag', 'gate', 'flare', 'alley', 'washing', 'doorway', 'nook', 'doors', 'store', 'shelf', 'shutter', 'street', 'stall', 'hotel', 'tabor', 'roll', 'bag', 'box', 'signal', 'hall', 'roller', 'bucket', 'press', 'crank', 'guillotine', 'megaphone', 'crowd', 'walk', 'counter', 'goods', 'corner', 'table', 'touch', 'wall-end', 'pen', 'brush', 'cab', 'cab-door', 'field', 'yard', 'jackets', 'lot', 'coach', 'coach-lid', 'load-cooler', 'load-drum', 'load-poles', 'load-scarves', 'load-cake', 'load-bag', 'load-horn', 'front', 'highway', 'lights', 'hump', 'lorry', 'halt']
os.makedirs(OUT, exist_ok=True)
rnd = random.Random(1923)
TONE = {'concrete': .74, 'club': .9, 'steel': .8, 'grass': .8, 'track': .78, 'lamp': 1, 'line': .95, 'skin': .92, 'wood': .85, 'cloth': .95, 'dark': .6, 'glow': 1, 'label': .95, 'plaster': .86, 'brick': .8, 'door': .75, 'pane': .5, 'awning': .9, 'paper': .92, 'red': .9, 'pave': .84, 'glass': .9, 'turf': .7, 'leaf': .7, 'worn': .82, 'bark': .7, 'sky': 1, 'water': .9}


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

    def done(self, smooth=False, ao=True, dist=1.2, even=False):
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
                w = t * (.38 + .62 * v) * (1 + rnd.uniform(-.03, .03) * (0 if even else 1)); col.data[li].color_srgb = (w, w, w, 1)
        return o


def export(name, morph=False):
    f = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_apply=not morph, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=morph, export_morph_normal=False)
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
    line((-2.9, 7.6), (-2.9, 5.0)); line((2.9, 7.6), (2.9, 5.0)); line((-2.9, 5.0), (2.9, 5.0)); arc(0, 5.0, 1.1, math.pi, 2 * math.pi)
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
            # its other side: whoever walks before the flag saw a bare pole (26.12.2026)
            f = b.quad([p + Vector((0, .006, 0)) for p in (P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1))], 'cloth')
            for l, (u, v) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[b.uv].uv = (u / nx, 1 - v / nz)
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


# ── the alleys ── (lib/life/hood/acts3d/sneak.ts reads the same numbers: SNEAK.half 2.65, doorV 5.2)
def window(b, x, y, z, w, h, out, shut=False, sill=True):
    """a window on a wall that faces `out` (±1 along x), centred at y, its foot at z: frame, glass or shutters, a sill"""
    s = out; X = lambda k: x + s * k
    def bx(k0, k1, y0, y1, z0, z1, m): b.box((min(X(k0), X(k1)), y0, z0), (max(X(k0), X(k1)), y1, z1), m, 1)
    for y0, y1, z0, z1 in ((y - w / 2 - .08, y - w / 2, z, z + h), (y + w / 2, y + w / 2 + .08, z, z + h), (y - w / 2 - .08, y + w / 2 + .08, z + h, z + h + .1)): bx(0, .06, y0, y1, z0, z1, 'line')
    if shut:
        for e in (-1, 1): bx(.02, .07, *(sorted((y + e * .02, y + e * w / 2))), z + .02, z + h, 'door')
        for i in range(1, 6): bx(.07, .085, y - w / 2 + .05, y + w / 2 - .05, z + h * i / 6, z + h * i / 6 + .03, 'door')
    else: bx(.0, .015, y - w / 2, y + w / 2, z, z + h, 'pane'); bx(.015, .04, y - .03, y + .03, z, z + h, 'line')
    if sill: bx(0, .16, y - w / 2 - .12, y + w / 2 + .12, z - .07, z, 'concrete')


def behind(b, F, s, y0, y1, h, i, deep=5.0):
    """the house behind its front (24.12.2026: end-on the street was a row of thin plates, the sky under each cornice): its two sides, its roof, the cornice's own underside, an aerial, and on some a water tank"""
    a, c = F, F + s * deep; w = s > 0
    for y, up in ((y0, False), (y1, True)): q = [(a, y, .5), (c, y, .5), (c, y, h), (a, y, h)]; b.quad(q if up != w else q[::-1], 'plaster')
    q = [(a, y0, h + .02), (c, y0, h + .02), (c, y1, h + .02), (a, y1, h + .02)]; b.quad(q if w else q[::-1], 'concrete')
    q = [(F + s * .1, y0, h), (F + s * .1, y1, h), (F - s * .3, y1, h), (F - s * .3, y0, h)]; b.quad(q if w else q[::-1], 'dark')
    m = y0 + (y1 - y0) * (.3 + .4 * (i % 2)); x = F + s * .9; b.tube((x, m, h), (x, m, h + 1.5), .022, 'steel', 4)
    for k in range(4): b.tube((x, m - .42 + .06 * k, h + 1.02 + k * .13), (x, m + .42 - .06 * k, h + 1.02 + k * .13), .012, 'steel', 3)
    if i % 2 == 0: t = m + 1.0; b.tube((F + s * 1.3, t, h + .25), (F + s * 1.3, t, h + 1.15), .42, 'paper', 12, caps=True); [b.tube((F + s * 1.3 + e * .3, t, h), (F + s * 1.3 + e * .3, t, h + .3), .03, 'steel', 4) for e in (-1, 1)]


def alley():
    fresh(); b = Build('alley'); L, X = 12.0, 2.95; r = random.Random(7)
    # worn slabs, a gutter down the middle, a rounded foot to each wall
    b.grid((-X, 0, .03), (-.22, 0, 0), (-.22, L, 0), (-X, L, .03), 5, 24, 'pave', 2, bump=.012); b.grid((.22, 0, 0), (X, 0, .03), (X, L, .03), (.22, L, 0), 5, 24, 'pave', 2, bump=.012)
    b.grid((-.22, 0, 0), (0, 0, -.045), (0, L, -.045), (-.22, L, 0), 1, 24, 'track', 2); b.grid((0, 0, -.045), (.22, 0, 0), (.22, L, 0), (0, L, -.045), 1, 24, 'track', 2)
    # a drain in the gutter: a dark hole, its iron frame and five bars (a pale lid read as a thing he drops, 26.12.2026)
    for y in (2.2, 8.4):
        b.box((-.19, y - .19, -.05), (.19, y + .19, -.012), 'dark', 2)
        for x0, y0, x1, y1 in ((-.22, -.22, -.18, .22), (.18, -.22, .22, .22), (-.18, -.22, .18, -.18), (-.18, .18, .18, .22), *((-.18, k * .06 - .012, .18, k * .06 + .012) for k in (-2, -1, 0, 1, 2))): b.box((x0, y + y0, -.03), (x1, y + y1, .002), 'track', 2)
    # each side is three houses of their own height: a plinth, plaster that has come off the brick, windows, pipes
    for s in (-1, 1):
        x = s * X; hs = [(0, 4.2, 6.6), (4.2, 8.4, 5.2), (8.4, 12, 7.2)] if s < 0 else [(0, 3.4, 5.4), (3.4, 7.8, 7.0), (7.8, 12, 6.0)]
        for i, (y0, y1, h) in enumerate(hs):
            m = 'brick' if (i + (s > 0)) % 3 == 1 else 'plaster'; n = 4
            ord_ = lambda ya, yb, za, zb, k, mm, nu, nv: b.grid(*(((x - s * k, yb, za), (x - s * k, ya, za), (x - s * k, ya, zb), (x - s * k, yb, zb)) if s > 0 else ((x - s * k, ya, za), (x - s * k, yb, za), (x - s * k, yb, zb), (x - s * k, ya, zb))), nu, nv, mm)
            ord_(y0, y1, 0, .5, .05, 'concrete', n, 1); ord_(y0, y1, .5, h, 0, m, n, 6)
            b.box((min(x, x - s * .22), y0, h), (max(x, x - s * .22), y1, h + .14), 'concrete', 2)
            behind(b, x, s, y0, y1, h, i)
            if m == 'plaster':  # where it came off
                for _ in range(2):
                    py, pz = r.uniform(y0 + .5, y1 - 1.2), r.uniform(.7, 1.9); ord_(py, py + r.uniform(.4, .9), pz, pz + r.uniform(.2, .5), .006, 'brick', 1, 1)
            for k, yy in enumerate((y0 + (y1 - y0) * .3, y0 + (y1 - y0) * .72)):
                for zz in ((2.9,) if h < 6 else (2.9, 4.9)): window(b, x, yy, zz, .85, 1.15, -s, shut=(k + i + (s > 0)) % 2 == 0)
            yy = y0 + .12; b.tube((x - s * .1, yy, .05), (x - s * .1, yy, h), .05, 'steel', 7); [b.box((min(x, x - s * .17), yy - .07, z), (max(x, x - s * .17), yy + .07, z + .05), 'steel') for z in (1.2, 3.2)]
    # an iron balcony, a lamp on its arm, washing lines and cables across
    b.box((-X, 9.2, 2.7), (-X + .9, 11.2, 2.78), 'concrete', 2)
    for i in range(12): b.tube((-X + .87, 9.25 + i * .172, 2.78), (-X + .87, 9.25 + i * .172, 3.6), .012, 'steel', 4)
    b.tube((-X + .87, 9.22, 3.6), (-X + .87, 11.2, 3.6), .022, 'steel', 5)
    b.tube((X, 6.1, 3.5), (X - .8, 6.1, 3.75), .025, 'steel', 6); b.tube((X - .8, 6.1, 3.75), (X - .8, 6.1, 3.55), .2, 'steel', 10, .08); b.tube((X - .8, 6.1, 3.5), (X - .8, 6.1, 3.54), .11, 'lamp', 10, caps=True)
    b.done(); export('alley')


def washing():
    """what hangs over the lane: laid only where the lens is under it"""
    fresh(); b = Build('washing'); X = 2.95
    for y, z0, z1 in ((1.4, 5.3, 5.0), (5.6, 4.7, 5.0), (10.6, 5.6, 5.4)):
        P = [Vector((-X + 2 * X * k / 8, y + .3 * k / 8, z0 + (z1 - z0) * k / 8 - .5 * math.sin(math.pi * k / 8))) for k in range(9)]
        for p, q in zip(P, P[1:]): b.tube(p, q, .012, 'dark', 4)
        if y == 5.6:  # shirts and a sheet on the middle one
            for k in (2, 3, 5, 6): p = P[k]; b.grid((p.x - .22, p.y, p.z - .7), (p.x + .22, p.y, p.z - .7), (p.x + .22, p.y, p.z), (p.x - .22, p.y, p.z), 2, 2, 'paper' if k % 2 else 'awning'); b.grid((p.x + .22, p.y + .01, p.z - .7), (p.x - .22, p.y + .01, p.z - .7), (p.x - .22, p.y + .01, p.z), (p.x + .22, p.y + .01, p.z), 1, 1, 'paper')
    b.done(ao=False); export('washing')


def doorway():
    """on the wall x=0, facing +x: an open door with its light on inside, a step, a bare bulb"""
    fresh(); b = Build('doorway'); w, h = .62, 2.2
    b.grid((.02, w, .12), (.02, -w, .12), (.02, -w, h), (.02, w, h), 2, 3, 'glow')
    b.quad([(.02, -w, .12), (.02, w, .12), (.02, w, h), (.02, -w, h)], 'glow')
    for s in (-1, 1): b.box((0, min(s * w, s * (w + .13)), 0), (.14, max(s * w, s * (w + .13)), h), 'concrete')
    b.box((0, -w - .13, h), (.16, w + .13, h + .16), 'concrete'); b.box((0, -w - .1, 0), (.5, w + .1, .12), 'concrete', 2)
    b.grid((.14, w, .12), (.72, w + .5, .12), (.72, w + .5, h - .03), (.14, w, h - .03), 1, 3, 'door'); b.quad([(.72, w + .54, .12), (.14, w + .04, .12), (.14, w + .04, h - .03), (.72, w + .54, h - .03)], 'door')
    b.tube((.02, 0, h + .3), (.3, 0, h + .3), .015, 'steel', 5); b.tube((.3, 0, h + .16), (.3, 0, h + .28), .06, 'lamp', 9, caps=True); b.done(); export('doorway')


def nook():
    """on the wall x=0, facing +x: a shop that shut years ago: its awning down, boards against it; the dark is under it"""
    fresh(); b = Build('nook'); w = 1.0
    for i in range(9): z = .1 + i * .25; b.grid((.03, w, z), (.03, -w, z), (.07, -w, z + .25), (.07, w, z + .25), 3, 1, 'dark')
    for s in (-1, 1): b.box((0, min(s * w, s * (w + .14)), 0), (.16, max(s * w, s * (w + .14)), 2.5), 'concrete')
    for i in range(6):
        a, c = -w - .1 + i * (2 * w + .2) / 6, -w - .1 + (i + 1) * (2 * w + .2) / 6; m = 'club' if i % 2 else 'paper'
        b.grid((.1, c, 2.75), (.1, a, 2.75), (1.15, a, 2.3), (1.15, c, 2.3), 1, 3, m); b.grid((1.15, a, 2.3), (1.15, c, 2.3), (1.17, c, 2.08), (1.17, a, 2.08), 1, 1, m); b.quad([(.1, a, 2.74), (.1, c, 2.74), (1.15, c, 2.29), (1.15, a, 2.29)], 'dark')
    for s in (-1, 1): b.tube((.05, s * w, 1.7), (1.12, s * w, 2.3), .015, 'steel', 5)
    for i, (y, t) in enumerate(((-.75, .16), (-.55, .22))): b.quad([(.1 + t, y, 0), (.1 + t, y + .18, 0), (.1, y + .18, 1.9), (.1, y, 1.9)], 'wood')
    b.done(); export('nook')


def doors():
    fresh(); b = Build('doors'); G, H = 5.2, 5.4
    b.grid((-7, -7, 0), (7, -7, 0), (7, G, 0), (-7, G, 0), 14, 14, 'pave', 2, bump=.01); hw, dh = .55, 2.15; xs = (-1.9, 0, 1.9); x = -7
    def wall(a, c, z0=0.0):
        n = max(1, round((c - a) * 1.5))
        if z0 == 0: b.grid((a, G - .03, 0), (c, G - .03, 0), (c, G - .03, .45), (a, G - .03, .45), n, 1, 'concrete'); b.grid((a, G, .45), (c, G, .45), (c, G, H), (a, G, H), n, 5, 'plaster')
        else: b.grid((a, G, z0), (c, G, z0), (c, G, H), (a, G, H), n, 3, 'plaster')
    for i, cx in enumerate(xs):
        wall(x, cx - hw); wall(cx - hw, cx + hw, dh); x = cx + hw
        for s in (-1, 1): b.box((min(cx + s * hw, cx + s * (hw + .09)), G - .06, 0), (max(cx + s * hw, cx + s * (hw + .09)), G + .16, dh), 'concrete')
        b.box((cx - hw - .09, G - .07, dh), (cx + hw + .09, G + .16, dh + .11), 'concrete', 2); b.box((cx - hw - .1, G - .4, 0), (cx + hw + .1, G + .1, .09), 'concrete', 2)
        m = ('wood', 'steel', 'door')[i]; D = G + .08; b.grid((cx - hw, D, .09), (cx + hw, D, .09), (cx + hw, D, dh), (cx - hw, D, dh), 2, 4, m)
        if i == 0:
            for k in range(1, 6): xx = cx - hw + k * 2 * hw / 6; b.box((xx - .008, D - .012, .1), (xx + .008, D, dh), 'dark')
            for z in (.45, 1.7): b.box((cx - hw, D - .03, z), (cx + hw, D, z + .12), 'wood')
        elif i == 1:
            for k in range(12): z = .12 + k * .168; b.grid((cx - hw, D - .035, z), (cx + hw, D - .035, z), (cx + hw, D, z + .16), (cx - hw, D, z + .16), 1, 1, 'steel')
        else:
            for z0, z1 in ((.3, .95), (1.12, 1.95)):
                for s in (-1, 1): b.box((min(cx + s * .07, cx + s * .44), D - .02, z0), (max(cx + s * .07, cx + s * .44), D, z1), 'door')
        for z in (.4, 1.75): b.box((cx - hw - .02, D - .05, z), (cx - hw + .16, D - .015, z + .05), 'steel')
        b.box((cx + hw - .17, D - .06, 1.0), (cx + hw - .1, D - .01, 1.14), 'steel'); b.tube((cx + hw - .135, D - .06, 1.12), (cx + hw - .135, D - .11, 1.12), .022, 'steel', 7, caps=True)
        b.tube((cx + hw - .135, D - .055, .98), (cx + hw - .135, D - .06, 1.0), .035, 'steel', 8, caps=True); b.box((cx + hw - .18, D - .085, .9), (cx + hw - .09, D - .05, .99), 'steel')
        b.tube((cx, G, dh + .5), (cx, G - .28, dh + .55), .016, 'steel', 5); b.tube((cx, G - .28, dh + .55), (cx, G - .28, dh + .4), .04, 'steel', 9, .13); b.tube((cx, G - .28, dh + .37), (cx, G - .28, dh + .41), .07, 'lamp', 9, caps=True)
    wall(x, 7)
    for cx in (-3.8, -.95, .95, 3.8):
        for y0, y1 in ((cx - .4, cx + .4),): b.box((y0, G - .05, 3.35), (y1, G, 4.5), 'line'); b.box((y0 + .07, G - .065, 3.42), (y1 - .07, G - .05, 4.43), 'pane')
    b.tube((3.2, G - .08, 0), (3.2, G - .08, H), .05, 'steel', 7); b.box((-7, G - .15, H), (7, G + .2, H + .15), 'concrete', 14); b.done(); export('doors')


def store():
    fresh(); b = Build('store'); X, L, H = 2.95, 14.2, 2.7
    b.grid((-X, -.6, 0), (X, -.6, 0), (X, L, 0), (-X, L, 0), 12, 30, 'concrete', 2, bump=.004)
    for s in (-1, 1):
        x = s * X; pts = ((x, L, 0), (x, -.6, 0), (x, -.6, H), (x, L, H)) if s > 0 else ((x, -.6, 0), (x, L, 0), (x, L, H), (x, -.6, H)); b.grid(*pts, 28, 5, 'brick')
        b.box((min(x, x + s * .25), -.6, H), (max(x, x + s * .25), L, H + .1), 'concrete', 12)
        for y in (2.4, 5.8, 9.4, 12.2): b.box((min(x, x - s * .16), y, 0), (max(x, x - s * .16), y + .3, H), 'concrete', 1)
        for y in (1.1, 4.3): b.tube((x - s * .1, y, .02), (x - s * .1, y, 1.75), .05, 'wood', 6); b.tube((x - s * .1, y + .1, .02), (x - s * .1, y + .1, 1.6), .035, 'awning', 6)
    dw = .55; x = -X
    for cx in (-2.15, 2.15):
        b.grid((x, L, 0), (cx - dw, L, 0), (cx - dw, L, H), (x, L, H), 4, 5, 'brick'); b.grid((cx - dw, L, 2.1), (cx + dw, L, 2.1), (cx + dw, L, H), (cx - dw, L, H), 2, 1, 'brick'); x = cx + dw
        b.grid((cx - dw, L + .1, 0), (cx + dw, L + .1, 0), (cx + dw, L + .1, 2.1), (cx - dw, L + .1, 2.1), 1, 2, 'dark'); b.box((cx - dw - .08, L - .06, 2.1), (cx + dw + .08, L + .1, 2.2), 'line')
        for s in (-1, 1): b.box((min(cx + s * dw, cx + s * (dw + .08)), L - .06, 0), (max(cx + s * dw, cx + s * (dw + .08)), L + .1, 2.1), 'line')
    b.grid((x, L, 0), (X, L, 0), (X, L, H), (x, L, H), 1, 5, 'brick'); b.box((-X, L, H), (X, L + .25, H + .1), 'concrete', 6)
    # what they were painting on the floor, the pots, a chair, a workbench by the wall
    b.grid((-1.2, 10.9, .012), (1.0, 10.9, .012), (1.0, 13.0, .012), (-1.2, 13.0, .012), 6, 5, 'paper')
    for x, y, m in ((-.9, 10.6, 'awning'), (-.62, 10.55, 'paper'), (1.25, 11.6, 'red')): b.tube((x, y, 0), (x, y, .2), .1, 'steel', 10); b.tube((x, y, .19), (x, y, .195), .095, m, 10, caps=True)
    for s in (-1, 1):
        for x0, y0 in ((s * .6 - .2, 12.45), (s * .6 + .2, 12.45), (s * .6 - .2, 12.85), (s * .6 + .2, 12.85)): b.tube((x0, y0, 0), (x0, y0, .44), .016, 'wood', 5)
        b.box((s * .6 - .23, 12.42, .44), (s * .6 + .23, 12.88, .47), 'wood')
    b.done(); export('store')


def shelf():
    fresh(); b = Build('shelf'); X, Y, H = .95, .3, 1.75; r = random.Random(3)
    for x in (-X + .03, X - .03):
        for y in (-Y + .03, Y - .03): b.tube((x, y, 0), (x, y, H), .024, 'steel', 5)
    for z in (.12, .62, 1.12, 1.62): b.box((-X, -Y, z), (X, Y, z + .035), 'wood', 4)
    for z in (.155, .655, 1.155, 1.655):
        x = -X + .08
        while x < X - .25:
            w, h, m = r.uniform(.18, .42), r.uniform(.16, .38), r.choice(['paper', 'awning', 'club', 'wood', 'steel', 'red'])
            if r.random() < .3: b.tube((x + w / 2, 0, z), (x + w / 2, 0, z + h * .8), w * .35, m, 9, caps=True)
            elif r.random() < .8: b.box((x, -Y + .06, z), (min(X - .05, x + w), Y - .05, z + h), m)
            x += w + r.uniform(.03, .12)
    b.done(); export('shelf')


def shutter():
    """the leaf only, its foot at zero; code lets it down"""
    fresh(); b = Build('shutter')
    for i in range(16): z = i * .2; b.grid((-2.95, 0, z), (2.95, 0, z), (2.95, .05, z + .19), (-2.95, .05, z + .19), 10, 1, 'steel'); b.quad([(2.95, .055, z), (-2.95, .055, z), (-2.95, .055, z + .2), (2.95, .055, z + .2)], 'steel')
    b.box((-2.95, -.03, -.02), (2.95, .07, .08), 'red', 8); b.done(ao=False); export('shutter')


# ── the road ── (convoy.ts: RIDE.tile 8, RIDE.half 2.7)
def street():
    fresh(); b = Build('street'); L, R, P = 8.0, 3.3, 5.6
    b.grid((-R, -.25, 0), (R, -.25, 0), (R, L + .25, 0), (-R, L + .25, 0), 10, 12, 'track', 3, bump=.004)
    for y in (.8, 4.8): b.box((-.06, y, .002), (.06, y + 2.2, .012), 'line', 1)
    for s in (-1, 1):
        a, c = sorted((s * R, s * (R + .16))); b.box((a, -.25, 0), (c, L + .25, .14), 'concrete', 8)
        x0, x1 = sorted((s * (R + .16), s * P)); b.grid((x0, -.25, .14), (x1, -.25, .14), (x1, L + .25, .14), (x0, L + .25, .14), 4, 10, 'pave', 2, bump=.004)
        F = s * P; hs = ((0, 4.3, 8.4, 'plaster'), (4.3, 8.0, 6.6, 'brick')) if s < 0 else ((0, 3.6, 7.0, 'brick'), (3.6, 8.0, 9.2, 'plaster'))
        for i, (y0, y1, h, m) in enumerate(hs):
            q = lambda za, zb, k, mm, nu, nv, ya=y0, yb=y1: b.grid(*(((F - s * k, yb, za), (F - s * k, ya, za), (F - s * k, ya, zb), (F - s * k, yb, zb)) if s > 0 else ((F - s * k, ya, za), (F - s * k, yb, za), (F - s * k, yb, zb), (F - s * k, ya, zb))), nu, nv, mm)
            q(.14, .6, .04, 'concrete', 4, 1); q(.6, h, 0, m, 4, 6); mid = (y0 + y1) / 2
            # a shop below: its window lit, its awning out; homes above
            if (i + (s > 0)) % 2 == 0:
                q(.62, 2.3, .03, 'glow', 2, 1, mid - 1.2, mid + 1.2)
                # what is in the window: a frame, a shelf and its goods (a bare lit oblong was a wall somebody forgot to paint, 26.12.2026)
                def pane(ya, yb, za, zb, m, d=.06): g0, g1 = sorted((F - s * .03, F - s * (.03 + d))); b.box((g0, ya, za), (g1, yb, zb), m)
                for yy in (-1.2, -.4, .4, 1.2): pane(mid + yy - .025, mid + yy + .025, .62, 2.3, 'door', .09)
                for zz in (.62, 1.36, 2.3): pane(mid - 1.2, mid + 1.2, zz - .025, zz + .025, 'door', .08)
                for k in range(12):
                    yy, hh, ww = mid - 1.06 + k * .193, (.34, .2, .27, .16)[(k * 3 + i) % 4], (.055, .075, .045)[k % 3]; pane(yy - ww, yy + ww, 1.385, 1.385 + hh, ('club', 'paper', 'wood', 'dark')[(k * 5 + i) % 4], .05)
                    if k % 2: hh = (.4, .3, .46)[k % 3]; pane(yy - .11, yy + .07, .645, .645 + hh, ('wood', 'paper', 'club')[(k + i) % 3], .05)
                for k in range(8):
                    a, c = mid - 1.4 + k * .35, mid - 1.4 + (k + 1) * .35; mm = 'club' if k % 2 else 'paper'; e0, e1 = F - s * .02, F - s * 1.0; pts = [(e0, a, 2.85), (e0, c, 2.85), (e1, c, 2.45), (e1, a, 2.45)]; b.quad(pts if s < 0 else pts[::-1], mm); pts = [(e1, a, 2.45), (e1, c, 2.45), (e1, c, 2.25), (e1, a, 2.25)]; b.quad(pts if s < 0 else pts[::-1], mm)
            else:
                q(.14, 2.3, .04, 'door', 1, 2, mid - .5, mid + .5); window(b, F, y0 + .7, 1.1, .8, 1.1, -s)
            for zz in ([3.4, 5.4, 7.3] if h > 8 else [3.4, 5.2]):
                if zz + 1.3 > h: continue
                for k, yy in enumerate((y0 + (y1 - y0) * .28, y0 + (y1 - y0) * .72)): window(b, F, yy, zz, .9, 1.2, -s, shut=(k + int(zz)) % 3 == 0)
            if h > 7:
                e0, e1 = sorted((F, F - s * .85)); b.box((e0, mid - 1.5, 5.15), (e1, mid + 1.5, 5.24), 'concrete', 2)
                for k in range(13): b.tube((F - s * .82, mid - 1.45 + k * .24, 5.24), (F - s * .82, mid - 1.45 + k * .24, 6.0), .013, 'steel', 4)
                b.tube((F - s * .82, mid - 1.5, 6.0), (F - s * .82, mid + 1.5, 6.0), .024, 'steel', 5)
            e0, e1 = sorted((F + s * .1, F - s * .3)); b.box((e0, y0, h), (e1, y1, h + .16), 'concrete', 3)
            behind(b, F, s, y0, y1, h, i)
    # one lamp, on the left
    b.tube((-R - .5, 4, .14), (-R - .5, 4, 4.6), .05, 'steel', 7); b.tube((-R - .5, 4, 4.6), (-R + .3, 4, 4.8), .035, 'steel', 6); b.tube((-R + .3, 4, 4.8), (-R + .3, 4, 4.66), .07, 'steel', 9, .17); b.tube((-R + .3, 4, 4.62), (-R + .3, 4, 4.67), .12, 'lamp', 9, caps=True)
    b.done(); export('street')


def stall():
    """a stall with its back to x=0 facing +x: striped cloth, a sloped table of fruit"""
    fresh(); b = Build('stall'); r = random.Random(5); W2 = 1.35
    for y in (-W2, W2): b.tube((.1, y, 0), (.1, y, 2.5), .025, 'steel', 5); b.tube((1.45, y, 0), (1.45, y, 2.15), .025, 'steel', 5)
    for k in range(9):
        a, c = -W2 - .1 + k * .322, -W2 - .1 + (k + 1) * .322; m = 'awning' if k % 2 else 'paper'; b.grid((.05, c, 2.55), (.05, a, 2.55), (1.6, a, 2.15), (1.6, c, 2.15), 1, 3, m); b.quad([(1.6, a, 2.15), (1.6, a, 1.97), (1.6, c, 1.97), (1.6, c, 2.15)], m); b.quad([(.05, a, 2.54), (.05, c, 2.54), (1.6, c, 2.14), (1.6, a, 2.14)], 'dark')
    b.box((.25, -W2, .55), (1.35, W2, .62), 'wood', 3); b.grid((1.35, -W2, .0), (1.35, W2, .0), (1.35, W2, .62), (1.35, -W2, .62), 4, 1, 'wood')
    for row in range(3):
        for k in range(6):
            x, y, z = .45 + row * .33, -W2 + .24 + k * .444, .86 - row * .11; b.box((x - .15, y - .2, z - .16), (x + .15, y + .2, z - .02), 'wood')
            m = ('red', 'awning', 'grass', 'paper')[(row * 2 + k) % 4]
            for i in range(5): px, py = x + r.uniform(-.09, .09), y + r.uniform(-.14, .14); b.tube((px, py, z - .03), (px, py, z + .03), .055, m, 6, .035, caps=True)
    b.tube((.8, 0, 2.36), (.8, 0, 2.1), .008, 'dark', 4); b.tube((.8, 0, 2.0), (.8, 0, 2.1), .055, 'lamp', 8, caps=True); b.done(); export('stall')


# ── three in the morning ── (wake.ts: HOTEL cols 5, rows 7, v 17, w 2.05, h 2.6, sill 3.4)
def hotel():
    fresh(); b = Build('hotel'); G, CW, CH, S, C, Rw = 17.0, 2.05, 2.6, 3.4, 5, 7; X = C * CW / 2 + .5; H = S + Rw * CH + .3
    b.grid((-22, -12, 0), (22, -12, 0), (22, G, 0), (-22, G, 0), 26, 18, 'track', 3, bump=.004); b.box((-22, G - 4.2, 0), (22, G - 4.0, .12), 'concrete', 22); b.grid((-22, G - 4.0, .12), (22, G - 4.0, .12), (22, G, .12), (-22, G, .12), 26, 3, 'pave')
    ww, wh = 1.25, 1.55
    b.grid((-X, G, .12), (-1.6, G, .12), (-1.6, G, S), (-X, G, S), 4, 3, 'concrete'); b.grid((1.6, G, .12), (X, G, .12), (X, G, S), (1.6, G, S), 4, 3, 'concrete'); b.grid((-1.6, G, 2.7), (1.6, G, 2.7), (1.6, G, S), (-1.6, G, S), 3, 1, 'concrete')
    b.grid((-1.6, G + .2, .12), (1.6, G + .2, .12), (1.6, G + .2, 2.7), (-1.6, G + .2, 2.7), 4, 2, 'glow'); [b.box((x - .04, G + .1, .12), (x + .04, G + .2, 2.7), 'steel') for x in (-1.6, -.8, 0, .8, 1.6)]
    b.box((-2.4, G - 2.2, 2.75), (2.4, G, 2.95), 'awning', 5); [b.tube((x, G - 2.05, .12), (x, G - 2.05, 2.75), .05, 'steel', 7) for x in (-2.2, 2.2)]
    for x in (-3.6, 3.6): b.box((x - .35, G - .9, .12), (x + .35, G - .2, .6), 'concrete'); [b.tube((x, G - .55, .6 + k * .28), (x, G - .55, .95 + k * .28), .36 - k * .07, 'grass', 8, .2 - k * .05) for k in range(4)]
    # the front: piers and bands round an opening for every room, a shallow balcony under each
    b.grid((-X, G, S), (-C * CW / 2, G, S), (-C * CW / 2, G, H), (-X, G, H), 1, 14, 'plaster'); b.grid((C * CW / 2, G, S), (X, G, S), (X, G, H), (C * CW / 2, G, H), 1, 14, 'plaster')
    for r in range(Rw):
        z = S + r * CH; zb, zt = z + .55, z + .55 + wh
        b.grid((-C * CW / 2, G, z), (C * CW / 2, G, z), (C * CW / 2, G, zb), (-C * CW / 2, G, zb), 10, 1, 'plaster'); b.grid((-C * CW / 2, G, zt), (C * CW / 2, G, zt), (C * CW / 2, G, z + CH), (-C * CW / 2, G, z + CH), 10, 1, 'plaster')
        for c in range(C):
            x = (c - (C - 1) / 2) * CW
            for s in (-1, 1): x0, x1 = sorted((x + s * ww / 2, x + s * CW / 2)); b.grid((x0, G, zb), (x1, G, zb), (x1, G, zt), (x0, G, zt), 1, 1, 'plaster'); b.quad([(x + s * ww / 2, G, zb), (x + s * ww / 2, G + .22, zb), (x + s * ww / 2, G + .22, zt), (x + s * ww / 2, G, zt)][::s], 'concrete')
            b.quad([(x - ww / 2, G, zb), (x + ww / 2, G, zb), (x + ww / 2, G + .22, zb), (x - ww / 2, G + .22, zb)], 'concrete')
            b.box((x - .8, G - .5, zb - .1), (x + .8, G, zb - .02), 'concrete'); [b.tube((x - .78 + k * .195, G - .47, zb - .02), (x - .78 + k * .195, G - .47, zb + .5), .012, 'steel', 4) for k in range(9)]; b.tube((x - .8, G - .47, zb + .5), (x + .8, G - .47, zb + .5), .02, 'steel', 5)
    b.grid((-C * CW / 2, G, S + Rw * CH), (C * CW / 2, G, S + Rw * CH), (C * CW / 2, G, H), (-C * CW / 2, G, H), 10, 1, 'plaster'); b.box((-X - .15, G - .25, H), (X + .15, G + .5, H + .3), 'concrete', 12)
    # its neighbours, asleep and staying so
    for s, w, h in ((-1, 8, 11.5), (1, 9, 9.2)):
        a, c = sorted((s * (X + .1), s * (X + w))); b.grid((a, G + .4, .12), (c, G + .4, .12), (c, G + .4, h), (a, G + .4, h), 8, 7, 'brick'); b.box((a, G + .2, h), (c, G + .7, h + .2), 'concrete', 6)
        for i in range(int(w / 2)):
            for z in (1.2, 4.0, 6.8, 9.0):
                if z + 1.5 < h: xx = a + 1 + i * 2; b.box((xx - .5, G + .34, z), (xx + .5, G + .4, z + 1.4), 'line'); b.box((xx - .42, G + .32, z + .08), (xx + .42, G + .34, z + 1.32), 'pane')
    for x in (-7.5, 7.5): b.tube((x, G - 4.6, 0), (x, G - 4.6, 5.4), .06, 'steel', 7); b.tube((x, G - 4.6, 5.4), (x, G - 5.6, 5.6), .04, 'steel', 6); b.tube((x, G - 5.6, 5.42), (x, G - 5.6, 5.48), .14, 'lamp', 9, caps=True)
    b.done(); export('hotel')


# ── what they carry ──
def tabor():
    """a drum on a strap: its skin at 0, its middle on the axis; he wears it at his belt"""
    fresh(); b = Build('tabor'); r, d = .235, .27; b.tube((0, 0, -d), (0, 0, 0), r, 'club', 22); b.tube((0, 0, -.004), (0, 0, .002), r * .98, 'skin', 22, caps=True); b.tube((0, 0, -d - .002), (0, 0, -d + .004), r * .98, 'skin', 22, caps=True)
    for z in (0, -d):
        for i in range(22): a0, a1 = i * math.pi / 11, (i + 1) * math.pi / 11; b.tube((math.cos(a0) * (r + .012), math.sin(a0) * (r + .012), z), (math.cos(a1) * (r + .012), math.sin(a1) * (r + .012), z), .014, 'steel', 5)
    for i in range(10): a0, a1 = i * math.pi / 5, (i + .5) * math.pi / 5; b.tube((math.cos(a0) * (r + .012), math.sin(a0) * (r + .012), 0), (math.cos(a1) * (r + .012), math.sin(a1) * (r + .012), -d), .006, 'line', 4)
    b.done(smooth=True, ao=False); export('tabor')


def roll():
    fresh(); b = Build('roll'); r0 = .125; b.tube((-.8, 0, 0), (.8, 0, 0), r0, 'cloth', 14); b.tube((-.92, 0, 0), (-.8, 0, 0), .02, 'wood', 7, caps=True); b.tube((.8, 0, 0), (.92, 0, 0), .02, 'wood', 7, caps=True)
    for s in (-1, 1):
        for r in (.125, .09, .055): b.tube((s * .8, 0, 0), (s * (.8 + .004 * r / .02), 0, 0), r, 'cloth' if r != .09 else 'club', 12, r * .7)
    for x in (-.5, 0, .5): b.tube((x - .03, 0, 0), (x + .03, 0, 0), r0 + .008, 'club' if x else 'line', 14)
    b.done(smooth=True, ao=False); export('roll')


def bag():
    fresh(); b = Build('bag'); n = 12
    for i in range(n):
        k0, k1 = i / n, (i + 1) / n; f = lambda k: .19 * (1 - abs(2 * k - 1) ** 5) ** .5 * (1 + .05 * math.sin(k * 21)); b.tube((-.36 + .72 * k0, 0, 0), (-.36 + .72 * k1, 0, 0), max(.02, f(k0)), 'club' if 3 <= i < 9 else 'dark', 12, max(.02, f(k1)))
    b.box((-.3, -.012, .185), (.3, .012, .2), 'steel', 4)
    for s in (-1, 1):
        P = [Vector((-.16 + .32 * k / 8, s * .1, .15 + .2 * math.sin(math.pi * k / 8))) for k in range(9)]
        for p, q in zip(P, P[1:]): b.tube(p, q, .014, 'line', 5)
    b.done(smooth=True, ao=False); export('bag')


def box():
    fresh(); b = Build('box'); b.box((-.22, -.16, -.13), (.22, .16, .13), 'wood', 2); b.box((-.225, -.03, -.132), (.225, .03, .134), 'paper', 2); b.quad([(-.12, -.163, -.05), (.12, -.163, -.05), (.12, -.163, .07), (-.12, -.163, .07)], 'dark'); b.done(ao=False); export('box')


def signal():
    """a traffic light's post and head, its lamps left out (they are lit in the game)"""
    fresh(); b = Build('signal'); b.tube((0, 0, 0), (0, 0, 2.6), .05, 'steel', 8); b.box((-.17, -.12, 2.35), (.17, .12, 3.25), 'dark')
    for z in (2.52, 2.8, 3.08): b.tube((0, -.12, z), (0, -.24, z + .01), .11, 'dark', 9)
    b.box((-.21, .1, 2.3), (.21, .13, 3.3), 'line'); b.done(ao=False); export('signal')


# ── the stall, from behind it ── (acts3d/stall.ts: STALL) x across, y toward the ones who buy, the board's top at zero
def counter():
    fresh(); b = Build('counter'); W2 = 1.35
    for i in range(5): y0 = -.36 + i * .152; b.box((-W2, y0, -.035), (W2, y0 + .146, 0), 'wood' if i % 2 else 'door', 9)
    b.grid((-W2, .4, -.92), (W2, .4, -.92), (W2, .4, -.03), (-W2, .4, -.03), 9, 3, 'club'); b.box((-W2, .4, -.3), (W2, .415, -.16), 'line', 9)
    b.box((-W2 - .02, .385, -.03), (W2 + .02, .43, .03), 'line', 9)
    for x in (-1.3, 1.3): b.box((x - .03, -.36, -.92), (x + .03, .4, -.035), 'wood', 1); b.tube((x, .36, 0), (x, .36, 1.9), .022, 'steel', 7)
    # the tray: three wells for three coins, each a little deeper toward him
    b.box((-.33, -.34, .001), (.33, -.32, .035), 'dark'); b.box((-.33, -.13, .001), (.33, -.11, .035), 'dark'); b.box((-.33, -.33, .001), (.33, -.12, .006), 'club')
    for x in (-.33, -.11, .11, .31): b.box((x, -.33, .001), (x + .02, -.12, .035), 'dark')
    # what is still in its boxes, on the shelf below and at the ends
    for x, m in ((-1.12, 'paper'), (1.12, 'wood')): b.box((x - .17, -.2, 0), (x + .17, .2, .2), m, 2); b.box((x - .172, -.03, .001), (x + .172, .03, .203), 'club', 2)
    b.done(); export('counter')


def goods():
    """what is sold: each stands on zero, about a hand high"""
    fresh(); b = Build('goods-scarf')                                      # folded twice, its fringe to the front
    for k in range(3):
        z = .012 + k * .026
        for i in range(8): b.box((-.13 + i * .0325, -.085, z), (-.13 + (i + 1) * .0325, .085, z + .024), 'club' if i % 2 else 'line', 1)
    for i in range(16): b.box((-.128 + i * .0162, -.115, .02), (-.12 + i * .0162, -.085, .03), 'line' if i % 4 < 2 else 'club', 1)
    b.done(ao=False); export('goods-scarf')
    fresh(); b = Build('goods-cap'); n = 18                                 # a knitted hat with a bobble
    prof = [(.1, 0, 'line'), (.102, .035, 'line'), (.1, .036, 'club'), (.094, .07, 'club'), (.09, .072, 'line'), (.078, .1, 'line'), (.076, .101, 'club'), (.05, .128, 'club'), (.012, .14, 'club')]
    for (r0, z0, m), (r1, z1, _) in zip(prof, prof[1:]): b.tube((0, 0, z0), (0, 0, z1), r0, m, n, r1)
    for k in range(4): a0, a1 = math.pi * k / 4, math.pi * (k + 1) / 4; b.tube((0, 0, .165 - math.cos(a0) * .034), (0, 0, .165 - math.cos(a1) * .034), max(.002, math.sin(a0) * .034), 'line', 10, max(.002, math.sin(a1) * .034))
    b.done(smooth=True, ao=False); export('goods-cap')
    fresh(); b = Build('goods-cup')                                         # tea in a paper cup, a band of the club on it
    b.tube((0, 0, 0), (0, 0, .05), .036, 'paper', 16, .041); b.tube((0, 0, .05), (0, 0, .105), .0415, 'club', 16, .0475); b.tube((0, 0, .105), (0, 0, .14), .047, 'paper', 16, .051); b.tube((0, 0, .14), (0, 0, .146), .054, 'dark', 16, caps=True); b.tube((0, 0, .146), (0, 0, .155), .046, 'dark', 16, caps=True)
    b.done(smooth=True, ao=False); export('goods-cup')
    fresh(); b = Build('goods-cone'); r = random.Random(3)                  # a paper cone of seeds, in its ring
    b.tube((0, 0, .004), (0, 0, .15), .006, 'paper', 14, .058); b.tube((0, 0, .06), (0, 0, .1), .0285, 'club', 14, .043); b.tube((0, 0, .148), (0, 0, .156), .054, 'wood', 14, .03, caps=True)
    for i in range(26): a, q = r.uniform(0, 6.28), r.uniform(0, .046); b.box((math.cos(a) * q - .006, math.sin(a) * q - .003, .152 + (.046 - q) * .4), (math.cos(a) * q + .006, math.sin(a) * q + .003, .16 + (.046 - q) * .45), 'dark' if i % 3 else 'line')
    b.done(ao=False); export('goods-cone')
    fresh(); b = Build('goods-drink')                                       # a glass bottle, cold
    b.tube((0, 0, 0), (0, 0, .11), .032, 'glass', 14); b.tube((0, 0, .11), (0, 0, .155), .032, 'glass', 14, .013); b.tube((0, 0, .155), (0, 0, .195), .013, 'glass', 12); b.tube((0, 0, .195), (0, 0, .206), .0165, 'line', 12, caps=True); b.tube((0, 0, .035), (0, 0, .09), .0335, 'club', 14); b.done(smooth=True, ao=False); export('goods-drink')
    fresh(); b = Build('goods-paper')                                       # the paper, folded, a pile of three
    for k in range(3): b.box((-.1 + k * .004, -.075, k * .013), (.1 + k * .004, .075, k * .013 + .011), 'paper', 2); b.box((-.1 + k * .004, -.077, k * .013 + .003), (.1 + k * .004, -.075, k * .013 + .008), 'dark')
    z = .038; b.box((-.082, .035, z), (.09, .062, z + .0012), 'club'); b.box((-.082, -.05, z), (-.005, .024, z + .0012), 'dark')
    for i in range(5): b.box((.012, .012 - i * .015, z), (.09, .018 - i * .015, z + .0012), 'dark')
    b.done(ao=False); export('goods-paper')
    fresh(); b = Build('goods-flag')                                        # a hand flag on its stick
    b.tube((0, 0, 0), (0, 0, .34), .0055, 'wood', 7, caps=True)
    P = lambda u, v: (.006 + u * .2, math.sin(u * 7) * .013 * (.4 + u), .19 + v * .145)
    for i in range(8):
        for j in range(3):
            m = 'line' if j == 1 else 'club'; q = [P(i / 8, j / 3), P((i + 1) / 8, j / 3), P((i + 1) / 8, (j + 1) / 3), P(i / 8, (j + 1) / 3)]; b.quad(q, m); b.quad([(x, y + .002, z) for x, y, z in reversed(q)], m)
    b.done(ao=False); export('goods-flag')


# ── the wall the stickers fly at ── (acts3d/swap.ts: SWAP.wallV) and the table they are pushed across
def corner():
    fresh(); b = Build('corner'); V, H = 3.3, 2.7; r = random.Random(8)
    for i in range(12):                                                     # the paving, a slab a step wide
        for j in range(12):
            x0, y0 = -3 + i * .5, -2.4 + j * .475; z = r.uniform(-.004, .004); b.quad([(x0 + .008, y0 + .008, z), (x0 + .492, y0 + .008, z), (x0 + .492, y0 + .467, z), (x0 + .008, y0 + .467, z)], 'concrete' if (i * 5 + j * 3) % 7 else 'track', 1)
    b.grid((-3, -2.4, -.012), (3, -2.4, -.012), (3, V, -.012), (-3, V, -.012), 1, 1, 'dark')
    for z in range(int(H / .09)):                                          # brick up to a hand over his head, painted to his waist
        m = 'club' if z < 9 else 'brick'
        for i in range(-13, 13): x0 = i * .24 + (z % 2) * .12; b.quad([(x0 + .006, V, z * .09 + .006), (x0 + .234, V, z * .09 + .006), (x0 + .234, V, z * .09 + .086), (x0 + .006, V, z * .09 + .086)], m, 1)
    b.grid((-3.2, V + .008, 0), (3.2, V + .008, 0), (3.2, V + .008, H), (-3.2, V + .008, H), 1, 1, 'concrete'); b.box((-3.2, V - .04, H), (3.2, V + .2, H + .08), 'concrete', 8); b.box((-3.2, V - .015, .81), (3.2, V, .835), 'line', 8)
    # two bags somebody dropped, and a ball that waits
    for x, y, m, a in ((-1.62, 2.95, 'club', .2), (-1.18, 3.05, 'dark', -.1)):
        b.box((x - .19, y - .1, 0), (x + .19, y + .12, .4), m, 3); b.box((x - .14, y - .15, .05), (x + .14, y - .1, .22), 'line' if m == 'club' else 'club', 2); b.tube((x - .08, y + .02, .4), (x + .08, y + .02, .4), .014, 'dark', 6)
    # what somebody chalked up long ago: how many each has won
    for k in range(2):
        for i in range(4 + k): b.quad([(1.15 + i * .06, V - .004, 1.5 - k * .24), (1.162 + i * .06, V - .004, 1.5 - k * .24), (1.168 + i * .06, V - .004, 1.66 - k * .24), (1.156 + i * .06, V - .004, 1.66 - k * .24)], 'line')
        b.quad([(1.12, V - .005, 1.53 - k * .24), (1.12, V - .005, 1.518 - k * .24), (1.4, V - .005, 1.62 - k * .24), (1.4, V - .005, 1.632 - k * .24)], 'line')
    # what a school yard's wall carries: a barred window, a pipe, two notices, and the washing of the block over it
    b.box((-1.5, V - .03, 1.25), (-.5, V, 2.3), 'concrete', 2); b.box((-1.42, V - .035, 1.33), (-.58, V - .02, 2.22), 'dark', 2)
    for i in range(6): b.tube((-1.36 + i * .144, V - .06, 1.33), (-1.36 + i * .144, V - .06, 2.22), .011, 'steel', 6)
    b.box((-1.42, V - .045, 1.76), (-.58, V - .03, 1.8), 'line', 2); b.tube((2.1, V - .07, 0), (2.1, V - .07, H), .045, 'steel', 8)
    for i, (x, z, m) in enumerate(((.42, 1.28, 'paper'), (.76, 1.24, 'club'))):
        b.box((x, V - .02, z), (x + .3, V - .006, z + .42), m, 1); b.box((x + .04, V - .024, z + .27), (x + .26, V - .018, z + .37), 'dark' if m == 'paper' else 'line', 1)
        for k in range(3): b.box((x + .04, V - .024, z + .06 + k * .06), (x + .25 - .05 * k, V - .018, z + .08 + k * .06), 'dark' if m == 'paper' else 'line', 1)
    rope = lambda x: 2.52 - .16 * (1 - (x / 3) ** 2)
    for i in range(12): x0, x1 = -3 + i * .5, -2.5 + i * .5; b.tube((x0, V - .4, rope(x0)), (x1, V - .4, rope(x1)), .006, 'dark', 5)
    for x, m, w, h in ((-1.9, 'paper', .34, .46), (-.25, 'club', .3, .44), (.35, 'line', .3, .42), (1.35, 'club', .3, .46), (2.0, 'paper', .36, .5)):
        z = rope(x); body = [(x - w * .32, z), (x - w * .75, z - .12), (x - w * .62, z - .22), (x - w * .42, z - .16), (x - w * .42, z - h), (x + w * .42, z - h), (x + w * .42, z - .16), (x + w * .62, z - .22), (x + w * .75, z - .12), (x + w * .32, z)]
        f = [(q, V - .4 - .03 * math.sin(9 * q), t) for q, t in body]; b.quad([f[0], f[3], f[6], f[9]], m); b.quad([f[3], f[4], f[5], f[6]], m); b.quad([f[0], f[1], f[2], f[3]], m); b.quad([f[6], f[7], f[8], f[9]], m)
    # and the yard behind him, for the lens that turns round at the end: its low wall, its railing, the block across
    B = -2.4; b.box((-3.4, B - .2, 0), (3.4, B, .7), 'club', 8); b.box((-3.4, B - .24, .7), (3.4, B + .03, .78), 'concrete', 8)
    for i in range(29): b.tube((-3.36 + i * .24, B - .1, .78), (-3.36 + i * .24, B - .1, 1.75), .012, 'steel', 6)
    b.tube((-3.4, B - .1, 1.72), (3.4, B - .1, 1.72), .02, 'steel', 6); b.box((-9, B - 6, -.02), (9, B - .2, 0), 'track', 6)
    for x0, x1, h, m in ((-9, -3.2, 5.4, 'plaster'), (-3.1, 2.6, 6.6, 'concrete'), (2.7, 9, 4.8, 'plaster')):
        b.box((x0, B - 6.4, 0), (x1, B - 5.2, h), m, 6)
        for z in range(int(h / 1.5)):
            for k in range(int((x1 - x0) / 1.3)): x = x0 + .45 + k * 1.3; b.box((x, B - 5.2, .7 + z * 1.5), (x + .6, B - 5.16, 1.55 + z * 1.5), 'dark', 1); b.box((x - .22, B - 5.2, .7 + z * 1.5), (x, B - 5.14, 1.55 + z * 1.5), 'club' if (z + k) % 3 == 0 else 'track', 1); b.box((x - .1, B - 5.2, .62 + z * 1.5), (x + .7, B - 4.98, .68 + z * 1.5), 'concrete', 1)
    b.done(); export('corner')


def table():
    """the cafe's: its top at zero, a metre and a half away from him, worn where cups stood"""
    fresh(); b = Build('table'); 
    for i in range(6): x0 = -.46 + i * .1545; b.box((x0, -.2, -.035), (x0 + .148, 1.25, 0), 'wood' if i % 2 else 'door', 1); 
    b.box((-.462, -.2, -.05), (.466, 1.25, -.036), 'dark') # what the boards lie on: his shirt was seen between them
    b.box((-.48, -.22, -.05), (.48, -.2, .002), 'dark'); b.box((-.48, 1.25, -.05), (.48, 1.27, .002), 'dark')
    for x in (-.4, .4):
        for y in (-.1, 1.15): b.tube((x, y, -.76), (x, y, -.035), .025, 'dark', 8)
    b.box((-3, -2, -.79), (3, 4, -.76), 'track', 6)
    for x, y in ((-.36, .1), (.37, .9)):
        b.tube((x, y, 0), (x, y, .008), .062, 'paper', 16, .066, caps=True); b.tube((x, y, .008), (x, y, .062), .03, 'paper', 14, .037); b.tube((x, y, .052), (x, y, .053), .034, 'dark', 14, caps=True)
        b.tube((x + .036, y, .022), (x + .058, y, .036), .005, 'paper', 6)
    # the cafe round it: boards to a sitting man's shoulder, over them the shelf of bottles, the team of some old year in its frames, a scarf pinned up
    W = 3.4; b.grid((-3, W, -.76), (3, W, -.76), (3, W, 2.2), (-3, W, 2.2), 10, 6, 'plaster'); b.box((-3, W - .05, .3), (3, W, .36), 'dark', 10); b.box((-3, W - .03, -.76), (3, W, -.62), 'dark', 10)
    for i in range(24): b.box((-3 + i * .25 + .008, W - .03, -.62), (-3 + (i + 1) * .25 - .008, W, .3), 'club', 1)
    r = random.Random(12); b.box((-1.5, W - .26, .86), (.35, W, .9), 'wood', 4)
    for x in (-1.35, -.55, .22): b.box((x, W - .22, .72), (x + .04, W, .86), 'dark', 1)
    x = -1.44
    while x < .22:
        w, h, m = r.uniform(.034, .046), r.uniform(.2, .3), r.choice(['dark', 'club', 'door', 'paper', 'wood', 'club'])
        if r.random() < .75: b.tube((x + w, W - .13, .9), (x + w, W - .13, .9 + h * .62), w, m, 10, w * .96); b.tube((x + w, W - .13, .9 + h * .62), (x + w, W - .13, .9 + h * .76), w * .96, m, 10, w * .34); b.tube((x + w, W - .13, .9 + h * .76), (x + w, W - .13, .9 + h), w * .34, m, 8, caps=True); b.tube((x + w, W - .13, .9 + h * .18), (x + w, W - .13, .9 + h * .44), w * 1.03, 'paper' if m != 'paper' else 'club', 10)
        else: b.tube((x + w, W - .13, .9), (x + w, W - .13, .99), .03, 'paper', 10, .038)
        x += w * 2 + r.uniform(.012, .06)
    for x, z, w, h in ((.58, .72, .5, .36), (1.22, .8, .34, .44), (-1.98, .62, .36, .46)):
        b.box((x, W - .035, z), (x + w, W, z + h), 'dark', 2); b.box((x + .03, W - .04, z + .03), (x + w - .03, W - .03, z + h - .03), 'paper', 2)
        n = int((w - .1) / .062)                                             # a team photograph: two rows of small men
        for row in range(2):
            for k in range(n): q = x + .06 + k * .062 + row * .02; zz = z + .07 + row * .1; b.box((q, W - .043 - .001 * row, zz), (q + .042, W - .039, zz + .075), 'club' if h < .4 or row else 'dark', 1); b.tube((q + .021, W - .044, zz + .092), (q + .021, W - .04, zz + .092), .014, 'wood', 8, caps=True)
    for i in range(9): b.quad([(.62 + i * .1, W - .02, 1.3 + .05 * math.sin(i * .5)), (.72 + i * .1, W - .02, 1.3 + .05 * math.sin((i + 1) * .5)), (.72 + i * .1, W - .02, 1.46 + .05 * math.sin((i + 1) * .5)), (.62 + i * .1, W - .02, 1.46 + .05 * math.sin(i * .5))], 'club' if i % 2 else 'line')
    # the front of it, for the lens that turns round at the end: a wide window on the street, the door, two empty tables
    B = -2.0; b.box((-3, B - .12, -.76), (3, B, .05), 'club', 8); b.box((-3, B - .12, 1.6), (3, B, 2.2), 'plaster', 8); b.box((-3, B - .14, .05), (3, B + .06, .11), 'wood', 8)
    for x in (-3, -1.62, -.12, 1.4, 2.88): b.box((x, B - .1, .05), (x + .12, B, 1.6), 'dark', 2)
    b.box((-3, B - .3, .05), (3, B - .28, 1.6), 'pane', 8); b.box((-3, B - .06, 1.0), (3, B - .03, 1.04), 'dark', 8)
    for x in (-1.5, 1.45):
        b.tube((x, -1.25, -.05), (x, -1.25, -.01), .34, 'wood', 20, caps=True); b.tube((x, -1.25, -.76), (x, -1.25, -.05), .03, 'dark', 8); b.tube((x + .1, -1.2, -.01), (x + .1, -1.2, .06), .03, 'paper', 12, .036)
    for x in (-3, 3): b.grid((x, B, -.76), (x, W, -.76), (x, W, 2.2), (x, B, 2.2), 6, 4, 'plaster')
    b.done(); export('table')


# ── the side of the pitch ── (acts3d/ballback.ts: TOSS) the line at y=1
def touch():
    fresh(); b = Build('touch')
    b.grid((-16, -4, -.01), (16, -4, -.01), (16, .55, -.01), (-16, .55, -.01), 24, 4, 'track', 3)
    for i in range(17): x0 = -16.5 + i * 2; b.grid((x0, .55, 0), (x0 + 2, .55, 0), (x0 + 2, 20, 0), (x0, 20, 0), 2, 14, 'grass' if i % 2 else 'turf', 3)
    b.box((-16, .96, .001), (16, 1.08, .012), 'line', 24)
    # (flat, and between the corners of the grass: the light is baked into those, and a line that lay on one drew a dark road)
    b.quad([(-.06, 1.0, .012), (.06, 1.0, .012), (.06, 20, .012), (-.06, 20, .012)], 'line')
    n = 28
    for i in range(n): a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; p = lambda a, r: (math.cos(a) * r, 15 + math.sin(a) * r, .01); b.quad([p(a0, 5.9), p(a0, 6.02), p(a1, 6.02), p(a1, 5.9)], 'line')
    # his own corner of it: the net of balls, two cones, a towel over the board
    for x in (-3.4, 3.1): b.tube((x, .1, 0), (x, .1, .3), .11, 'club', 12, .02); b.box((x - .15, -.05, -.005), (x + .15, .25, .015), 'club')
    b.box((-2.5, -.9, 0), (-1.5, -.84, .7), 'club', 4); b.box((-2.5, -.91, .5), (-1.5, -.835, .56), 'line', 4)
    b.done(); export('touch')


def wall_end():
    """the club's own practice ground from the street: a wall he cannot see over, and behind it the steps they stand on, looking over it for their ball"""
    fresh(); b = Build('wall-end'); V, H = 4.2, 2.1
    b.grid((-9, -4, 0), (9, -4, 0), (9, 3.1, 0), (-9, 3.1, 0), 18, 7, 'track', 3); b.box((-9, 3.1, -.02), (9, 3.22, .07), 'concrete', 18); b.grid((-9, 3.22, .07), (9, 3.22, .07), (9, V, .07), (-9, V, .07), 18, 2, 'pave', 1.2)
    b.grid((-9, V, 0), (9, V, 0), (9, V, H), (-9, V, H), 18, 5, 'plaster'); b.box((-9, V - .015, .07), (9, V, .62), 'club', 18); b.box((-9, V - .02, .62), (9, V, .68), 'line', 18); b.box((-9, V - .07, H), (9, V + .26, H + .1), 'concrete', 18)
    for x in (-6.2, -2.75, 2.75, 6.2): b.box((x - .16, V - .09, .07), (x + .16, V, H), 'plaster', 1); b.box((x - .2, V - .12, H + .02), (x + .2, V + .28, H + .18), 'concrete', 1)
    # seven steps up from it, a white edge on each, two rails to lean on, and the back of it in the club's own colour
    for i in range(6):
        y, z = V + .3 + i * .85, 1.5 + i * .4; b.box((-9, y, .3), (9, y + .85, z), 'concrete', 18); b.box((-9, y - .004, z - .07), (9, y + .05, z + .004), 'line', 18)
    for x0, x1, i in ((-3.4, -1.5, 3), (.9, 2.9, 3), (-1.0, .4, 5)):
        y, z = V + .4 + i * .85, 1.5 + i * .4
        for x in (x0, (x0 + x1) / 2, x1): b.tube((x, y, z), (x, y, z + 1.0), .03, 'steel', 7)
        b.tube((x0, y, z + 1.0), (x1, y, z + 1.0), .035, 'steel', 8)
    b.box((-9, V + 5.5, 3.2), (9, V + 5.62, 4.5), 'club', 18); b.box((-9, V + 5.46, 4.4), (9, V + 5.66, 4.52), 'line', 18)
    # the lamps of the ground over it, and the tops of its trees
    for x in (-2.7, 3.3):
        b.tube((x, V + 7, 0), (x, V + 7, 9.2), .1, 'steel', 8, .06); b.box((x - .75, V + 6.9, 8.6), (x + .75, V + 7.02, 9.6), 'steel', 2)
        for i in range(8): cx, cz = x - .54 + (i % 4) * .36, 8.86 + (i // 4) * .46; b.box((cx - .13, V + 6.86, cz - .15), (cx + .13, V + 6.9, cz + .15), 'lamp', 1)
    r = random.Random(4)
    for cx, cz, n in ((-1.1, 4.9, 90), (.9, 5.0, 110), (5.2, 5.2, 90), (-5.6, 5.1, 90)):
        for i in range(n):
            a, t = r.random() * 6.283, r.random() ** .5; x, z, y, q = cx + math.cos(a) * t * 1.0, cz + math.sin(a) * t * .62, V + 8 + r.random() * .8, r.uniform(.12, .24); b.quad([(x - q, y, z), (x, y - .1, z - q), (x + q, y, z), (x, y - .12, z + q)], 'leaf')
    # what a street leaves on such a wall: the players' door, two old notices, a creeper over the corner
    b.box((-4.9, V - .03, .07), (-3.9, V - .005, 1.95), 'door', 3); b.box((-5.0, V - .05, 1.95), (-3.8, V, 2.03), 'line', 2)
    for i in range(3):
        x, z = 1.66 + i * .36, 1.0 + .05 * (i % 2); b.box((x, V - .02 - .003 * i, z), (x + .3, V - .008, z + .42), 'paper', 1); b.box((x + .04, V - .026 - .003 * i, z + .26), (x + .26, V - .019 - .003 * i, z + .37), 'club' if i % 2 else 'dark', 1)
        for k in range(3): b.box((x + .04, V - .026 - .003 * i, z + .05 + k * .06), (x + .24 - .04 * k, V - .019 - .003 * i, z + .07 + k * .06), 'dark', 1)
    for i in range(150):
        x, z = -2.62 - r.random() ** 1.3 * 1.5, H + .14 - r.random() ** 2 * 1.3; q = r.uniform(.05, .1); b.quad([(x - q, V - .1 - r.random() * .05, z), (x, V - .13, z - q), (x + q, V - .1 - r.random() * .05, z), (x, V - .15, z + q)], 'leaf')
    b.done(); export('wall-end')


# ── the shelter ── (acts3d/shelter.ts: PEN) he comes in at zero; the dog's corner is at y=3.6
def pen():
    fresh(); b = Build('pen'); X, Y0, Y1 = 2.3, -1.4, 5.0; r = random.Random(21)
    b.grid((-X, Y0, 0), (X, Y0, 0), (X, Y1, 0), (-X, Y1, 0), 14, 18, 'concrete', 2, bump=.003); b.box((-.02, Y0, .001), (.02, Y1, .004), 'dark', 4)
    b.grid((-X, Y1, 0), (X, Y1, 0), (X, Y1, 2.5), (-X, Y1, 2.5), 14, 7, 'plaster'); b.box((-X, Y1 - .02, 0), (X, Y1, .95), 'club', 14); b.box((-X, Y1 - .05, 2.5), (X, Y1 + .2, 2.58), 'concrete', 8)
    for s in (-1, 1):                                                       # the wire on both sides, and what is behind it
        x = s * X; b.box((min(x, x + s * .1), Y0, 0), (max(x, x + s * .1), Y1, .35), 'concrete', 1)
        for i in range(6): y = Y0 + .1 + i * 1.24; b.tube((x + s * .05, y, 0), (x + s * .05, y, 2.1), .028, 'steel', 7)
        for z in (.36, 2.08): b.tube((x + s * .05, Y0, z), (x + s * .05, Y1, z), .02, 'steel', 6)
        for i in range(44):
            y = Y0 - 1.6 + i * .18
            for d in (-1, 1):
                p, q = (y, .36) if d > 0 else (y + 1.72, .36), (y + 1.72, 2.08) if d > 0 else (y, 2.08); k0, k1 = 0, 1
                ya, yb = p[0], q[0]
                if min(ya, yb) < Y0 or max(ya, yb) > Y1: continue
                b.tube((x + s * .05, ya, p[1]), (x + s * .05, yb, q[1]), .0045, 'steel', 3)
        b.grid((x + s * 2.4, Y1, 0), (x + s * 2.4, Y0, 0), (x + s * 2.4, Y0, 1.6), (x + s * 2.4, Y1, 1.6), 6, 3, 'leaf') if s > 0 else b.grid((x + s * 2.4, Y0, 0), (x + s * 2.4, Y1, 0), (x + s * 2.4, Y1, 1.6), (x + s * 2.4, Y0, 1.6), 6, 3, 'leaf')
        b.grid(*(((x, Y0, 0), (x + s * 2.4, Y0, 0), (x + s * 2.4, Y1, 0), (x, Y1, 0)) if s > 0 else ((x + s * 2.4, Y0, 0), (x, Y0, 0), (x, Y1, 0), (x + s * 2.4, Y1, 0))), 3, 6, 'grass', 2)
    # his house, its mouth dark; a number nobody calls him by
    hx, hy = 1.2, 4.25; b.box((hx - .55, hy - .42, .05), (hx + .55, hy + .55, .78), 'wood', 4)
    for s in (-1, 1): p = [(hx + s * .68, hy - .52, .72), (hx, hy - .52, 1.14), (hx, hy + .62, 1.14), (hx + s * .68, hy + .62, .72)]; b.quad(p if s < 0 else p[::-1], 'club'); b.quad([(x, y, z - .03) for x, y, z in (p[::-1] if s < 0 else p)], 'dark')
    f = [(hx - .55, hy - .421, .78), (hx + .55, hy - .421, .78), (hx, hy - .421, 1.12)]; b.quad(f, 'wood')
    n = 9; arch = [(hx - .24, hy - .426, .06), (hx + .24, hy - .426, .06)] + [(hx + math.cos(math.pi * i / n) * .24, hy - .426, .42 + math.sin(math.pi * i / n) * .2) for i in range(n + 1)]; fc = b.bm.faces.new([b.bm.verts.new(p) for p in arch]); fc.material_index = b.slot('dark'); fc.normal_update()
    # the blanket he lies on, two bowls, a rope toy, the hose on its hook
    b.grid((-1.45, 3.25, .02), (.1, 3.2, .02), (.15, 4.35, .02), (-1.5, 4.4, .02), 9, 7, 'cloth', 1, bump=.02); 
    for x, y, m in ((-1.75, 2.6, 'water'), (-1.75, 2.2, 'wood')): b.tube((x, y, 0), (x, y, .09), .15, 'steel', 16, .12); b.tube((x, y, .06), (x, y, .062), .125, m, 16, caps=True)
    P = [Vector((.55 + .035 * k, 3.05 + .02 * math.sin(k * .9), .022)) for k in range(9)]
    for p, q in zip(P, P[1:]): b.tube(p, q, .017, 'cloth', 7)
    for q in (P[0], P[-1]): b.tube(q + Vector((-.03, 0, 0)), q + Vector((.03, 0, 0)), .032, 'club', 8, caps=True)
    for a in range(16): a0, a1 = a * math.pi / 8, (a + 1) * math.pi / 8; b.tube((-1.5 + math.cos(a0) * .2, Y1 - .08, 1.45 + math.sin(a0) * .2), (-1.5 + math.cos(a1) * .2, Y1 - .08, 1.45 + math.sin(a1) * .2), .022, 'leaf', 6)
    b.box((-.4, Y1 - .035, 1.35), (.35, Y1 - .01, 1.85), 'paper', 1)
    for i in range(4): b.box((-.33, Y1 - .04, 1.45 + i * .09), (.05 + .06 * (i % 3), Y1 - .035, 1.475 + i * .09), 'dark')
    # beyond the wire: earth, a hedge with some height, two trees and the blocks of the street (it was a black sea, 25.12.2026)
    b.box((-26, -10, -.05), (26, 24, -.012), 'grass', 8)
    for s in (-1, 1):
        b.box((min(s * 4.9, s * 5.5), Y0 - 4, 0), (max(s * 4.9, s * 5.5), Y1 + 6, 1.15), 'leaf', 6)
        for k, y in enumerate((1.2, 6.4)): b.tube((s * 6.6, y, 0), (s * 6.6, y, 2.6), .13, 'wood', 8); [b.tube((s * 6.6 + dx, y + dy, z), (s * 6.6 + dx, y + dy, z + h), rad, 'leaf', 9, rad * .55, caps=True) for dx, dy, z, h, rad in ((0, 0, 2.2, 1.5, 1.15), (.5, .6, 2.6, 1.2, .8), (-.4, -.7, 2.7, 1.3, .75))]
        for k, (y0, y1, h, m) in enumerate(((-6, 1.5, 6.2, 'plaster'), (2.2, 9.5, 7.6, 'concrete'), (10.2, 18, 5.6, 'plaster'))):
            x0, x1 = min(s * 11, s * 15), max(s * 11, s * 15); b.box((x0, y0, 0), (x1, y1, h), m, 6)
            for z in range(int(h / 1.6)):
                for n in range(int((y1 - y0) / 1.5)): y = y0 + .5 + n * 1.5; b.box((min(s * 10.96, s * 11.02), y, .8 + z * 1.6), (max(s * 10.96, s * 11.02), y + .7, 1.75 + z * 1.6), 'dark', 1)
    b.done(); export('pen')


def brush():
    """held over its back: the bristles down at zero, along y"""
    fresh(); b = Build('brush'); b.box((-.036, -.075, .022), (.036, .075, .042), 'wood', 2); b.box((-.03, -.07, .042), (.03, .07, .05), 'club', 2)
    for i in range(5):
        for j in range(9): x, y = -.028 + i * .014, -.066 + j * .0165; b.tube((x, y, 0), (x, y, .023), .0032, 'dark', 4)
    b.done(ao=False); export('brush')


# ── the end's people ──
PERIODS = {'80s': ['look-fan-man-80s', 'look-fan-teen-80s', 'look-fan-older-80s', 'look-mother'], '00s': ['look-fan-man-00s', 'look-fan-teen-00s', 'look-fan-older-00s', 'look-mother'], '20s': ['look-fan-man-20s', 'look-fan-teen-20s', 'look-fan-older-20s', 'look-mother']}
POSES = ('stand', 'up')
FACES = 640


# ── the workshop under the stand ── (acts3d/cloth.ts: HALL)
def pot(b, x, y, z, m, r=.14, h=.3):
    b.tube((x, y, z), (x, y, z + h), r, 'steel', 12); b.tube((x, y, z + h - .03), (x, y, z + h - .02), r * .93, m, 12, caps=True)
    P = [Vector((x + math.cos(math.pi * k / 6) * r, y, z + h - .02 - math.sin(math.pi * k / 6) * r * .7)) for k in range(7)]
    for p, q in zip(P, P[1:]): b.tube(p + Vector((0, -r - .01, 0)), q + Vector((0, -r - .01, 0)), .006, 'dark', 4)


def hall():
    fresh(); b = Build('hall'); X, Y0, Y1, H = 6.6, -3.2, 13.6, 3.2; r = random.Random(12)
    for i in range(44):                                                 # the planks of an old gym
        x0 = -X + i * .3; b.grid((x0, Y0, 0), (x0 + .292, Y0, 0), (x0 + .292, Y1, 0), (x0, Y1, 0), 1, 9, 'wood' if (i * 7) % 5 else 'door', 2)
    b.grid((-X, Y0, -.01), (X, Y0, -.01), (X, Y1, -.01), (-X, Y1, -.01), 1, 1, 'dark')
    for x in (-5.35, 5.35): b.box((x - .04, Y0, .002), (x + .04, Y1, .006), 'line', 8)
    for s in (-1, 1):
        x = s * X; pts = ((x, Y1, 0), (x, Y0, 0), (x, Y0, H), (x, Y1, H)) if s > 0 else ((x, Y0, 0), (x, Y1, 0), (x, Y1, H), (x, Y0, H)); b.grid(*pts, 34, 7, 'plaster')
        b.box((min(x, x - s * .03), Y0, 0), (max(x, x - s * .03), Y1, 1.05), 'club', 30)
        for y in (0, 4.6, 9.2, 13.2): b.box((min(x, x - s * .3), y, 0), (max(x, x - s * .3), y + .36, H + .3), 'concrete', 2)
        for z in (.55, 1.0, 1.45, 1.9, 2.35): b.tube((x - s * .12, 1.0, z), (x - s * .12, 4.2, z), .025, 'wood', 6)          # the wall bars
        for y in (1.0, 2.6, 4.2): b.box((min(x, x - s * .16), y - .04, .4), (max(x, x - s * .16), y + .04, 2.5), 'wood', 2)
    b.grid((-X, Y1, 0), (X, Y1, 0), (X, Y1, H + 1.2), (-X, Y1, H + 1.2), 34, 9, 'plaster'); b.box((-X, Y1 - .03, 0), (X, Y1, 1.05), 'club', 30)
    # the underside of the steps over the far end
    for i in range(6): b.box((-X, Y1 - .4 - i * .8, H + .1 + i * .4), (X, Y1 + .4 - i * .8, H + .5 + i * .4), 'concrete', 12)
    b.grid((-1.1, Y1 - .05, 0), (1.1, Y1 - .05, 0), (1.1, Y1 - .05, 2.3), (-1.1, Y1 - .05, 2.3), 2, 3, 'door'); b.box((-.03, Y1 - .08, 0), (.03, Y1 - .04, 2.3), 'dark'); b.box((-1.22, Y1 - .1, 2.3), (1.22, Y1, 2.42), 'line')
    for s in (-1, 1):                                                   # old cloths on the far wall
        b.grid((s * 3.9 - 1.5, Y1 - .06, 1.3), (s * 3.9 + 1.5, Y1 - .06, 1.3), (s * 3.9 + 1.5, Y1 - .06, 2.9), (s * 3.9 - 1.5, Y1 - .06, 2.9), 10, 6, 'club' if s < 0 else 'paper'); b.grid((s * 3.9 - 1.5, Y1 - .08, 1.95), (s * 3.9 + 1.5, Y1 - .08, 1.95), (s * 3.9 + 1.5, Y1 - .08, 2.25), (s * 3.9 - 1.5, Y1 - .08, 2.25), 10, 1, 'paper' if s < 0 else 'club')
    # what they work with, along the walls: pots, rolls, a trestle, the ladder, the radio
    for x, y, m in ((-5.9, 5.5, 'club'), (-5.6, 5.85, 'paper'), (-5.95, 6.2, 'dark'), (5.9, 7.4, 'club'), (5.62, 7.75, 'dark'), (5.9, 8.1, 'paper'), (5.75, 1.2, 'paper'), (-5.7, -.9, 'club')): pot(b, x, y, 0, m)
    for i, z in enumerate((.13, .13, .36)): b.tube((-6.1 + (i % 2) * .28 + (.14 if i > 1 else 0), 7.6, z), (-6.1 + (i % 2) * .28 + (.14 if i > 1 else 0), 9.1, z), .125, 'paper' if i % 2 else 'club', 12, caps=True)
    for y in (10.2, 11.6): b.tube((5.5, y, 0), (5.7, y, .78), .025, 'wood', 6); b.tube((6.2, y, 0), (6.0, y, .78), .025, 'wood', 6)
    b.box((5.4, 9.9, .78), (6.3, 11.9, .82), 'wood', 4); b.box((5.65, 10.3, .82), (5.95, 10.75, 1.02), 'dark'); b.tube((5.72, 10.3, .92), (5.72, 10.29, .92), .06, 'steel', 10, caps=True); b.box((5.55, 11.1, .82), (6.1, 11.6, .9), 'paper')
    for x in (-6.35, -5.95): b.tube((x, 11.2, 0), (x, 12.6, 2.7), .03, 'wood', 6)
    for i in range(8): k = (i + 1) / 9; b.tube((-6.35, 11.2 + 1.4 * k, 2.7 * k), (-5.95, 11.2 + 1.4 * k, 2.7 * k), .018, 'wood', 5)
    # two lamps on their wires
    for x, y in ((-2.7, 9.8), (2.7, 9.8), (-2.7, 13.0), (2.7, 13.0)): b.tube((x, y, 2.75), (x, y, 4.4), .008, 'dark', 4); b.tube((x, y, 2.6), (x, y, 2.8), .24, 'steel', 14, .05); b.tube((x, y, 2.6), (x, y, 2.61), .16, 'lamp', 12, caps=True)
    # drips nobody cleaned up
    for i in range(46):
        x, y, q = r.uniform(-X + .4, X - .4), r.uniform(Y0 + .4, Y1 - .4), r.uniform(.015, .07); b.tube((x, y, .001), (x, y, .004 + i * .00002), q, r.choice(['club', 'paper', 'dark', 'club']), 9, caps=True)
    b.done(); export('hall')


def roller():
    """the long roller: the sleeve's middle at zero across x, the pole back toward him (y) and up"""
    fresh(); b = Build('roller'); b.tube((-.5, 0, .07), (.5, 0, .07), .07, 'club', 16, caps=True); b.tube((-.53, 0, .07), (.53, 0, .07), .012, 'steel', 6)
    b.tube((.53, 0, .07), (.53, -.12, .16), .012, 'steel', 6); b.tube((.53, -.12, .16), (0, -.2, .2), .012, 'steel', 6); b.tube((0, -.18, .19), (0, -1.3, 1.12), .018, 'wood', 8, caps=True); b.done(smooth=True, ao=False); export('roller')


def bucket():
    fresh(); b = Build('bucket'); b.tube((0, 0, 0), (0, 0, .34), .2, 'steel', 18, .25); b.tube((0, 0, .27), (0, 0, .275), .236, 'club', 18, caps=True); b.tube((0, 0, .33), (0, 0, .36), .262, 'steel', 18)
    P = [Vector((math.cos(math.pi * k / 8) * .26, -.06 - math.sin(math.pi * k / 8) * .2, .35 - math.sin(math.pi * k / 8) * .12)) for k in range(9)]
    for p, q in zip(P, P[1:]): b.tube(p, q, .008, 'dark', 5)
    b.done(smooth=True, ao=False); export('bucket')


# ── the hand press ── (acts3d/press.ts: PRESS) the sheet goes in from the near side, over the drum, and comes out at the back
def press():
    fresh(); b = Build('press')                                            # the table ends at the wheel: whoever turns it stands beside it
    b.box((-1.7, -.75, -.06), (.59, 1.25, 0), 'wood', 8)
    for x in (-1.55, .5):
        for y in (-.62, 1.1): b.box((x - .05, y - .05, -.92), (x + .05, y + .05, -.06), 'wood', 2)
    for s in (-1, 1):                                                   # its two cheeks, cast
        x = s * .52; pr = [(-.42, 0), (.5, 0), (.44, .1), (.3, .2), (.24, .46), (.12, .6), (-.12, .6), (-.24, .46), (-.3, .2), (-.4, .1)]
        for a, c in zip(pr, pr[1:] + pr[:1]): b.quad([(x - .03, a[0], a[1]), (x + .03, a[0], a[1]), (x + .03, c[0], c[1]), (x - .03, c[0], c[1])], 'dark')
        for q in (-.03, .03): f = b.bm.faces.new([b.bm.verts.new((x + q, y, z)) for y, z in (pr if q > 0 else pr[::-1])]); f.material_index = b.slot('dark'); f.normal_update()
        b.tube((x + s * .03, 0, .36), (x + s * .05, 0, .36), .07, 'steel', 12, caps=True)
        for y in (-.3, .38): b.tube((x + s * .02, y, .05), (x + s * .045, y, .05), .025, 'steel', 8, caps=True)
    b.tube((-.49, 0, .14), (.49, 0, .14), .075, 'steel', 16); b.tube((-.5, .2, .52), (.5, .2, .52), .045, 'club', 12); b.tube((-.5, 0, .6), (.5, 0, .6), .014, 'steel', 6)
    b.box((-.46, -1.02, .1), (.46, -.1, .115), 'wood', 4); b.box((-.46, .14, .06), (.46, .86, .072), 'wood', 4)      # the board in, the board out
    for x in (-.4, .4): b.box((x - .008, -1.0, .115), (x + .008, -.12, .119), 'line', 4)
    for x, y, m in ((-1.35, .75, 'club'), (-1.08, .95, 'dark')): b.tube((x, y, 0), (x, y, .16), .1, 'steel', 12); b.tube((x, y, .155), (x, y, .158), .094, m, 12, caps=True)
    b.box((-1.5, -.45, 0), (-1.02, .2, .2), 'paper', 3)
    for i in range(7): b.box((-1.503, -.453, .02 + i * .028), (-1.017, .203, .023 + i * .028), 'dark')
    b.tube((-1.52, 1.08, 0), (-1.52, 1.08, .03), .14, 'dark', 12, caps=True); b.tube((-1.52, 1.08, .03), (-1.52, 1.04, .62), .014, 'dark', 6); b.tube((-1.52, 1.04, .62), (-1.25, .76, .78), .014, 'dark', 6); b.tube((-1.25, .76, .78), (-1.15, .66, .62), .05, 'club', 12, .13); b.tube((-1.155, .665, .635), (-1.15, .66, .628), .09, 'lamp', 12, caps=True)
    b.done(); export('press')


def crank():
    """turns about x at zero"""
    fresh(); b = Build('crank'); b.tube((-.02, 0, 0), (.05, 0, 0), .05, 'steel', 12, caps=True)
    for i in range(5): a = i * 2 * math.pi / 5; b.tube((.02, 0, 0), (.02, math.cos(a) * .3, math.sin(a) * .3), .016, 'dark', 6)
    for i in range(28): a0, a1 = i * math.pi / 14, (i + 1) * math.pi / 14; b.tube((.02, math.cos(a0) * .31, math.sin(a0) * .31), (.02, math.cos(a1) * .31, math.sin(a1) * .31), .02, 'club', 7)
    b.tube((.02, 0, .22), (.2, 0, .22), .022, 'wood', 10, caps=True); b.done(smooth=True, ao=False); export('crank')


def guillotine():
    """the knife only: its edge at zero across x, its hinge at the far left"""
    fresh(); b = Build('guillotine'); b.quad([(-.62, 0, 0), (.62, 0, 0), (.62, 0, .13), (-.62, 0, .09)], 'steel'); b.quad([(.62, .012, 0), (-.62, .012, 0), (-.62, .012, .09), (.62, .012, .13)], 'steel'); b.box((-.64, -.012, .08), (.66, .024, .14), 'dark', 3); b.tube((.66, .006, .11), (.98, .006, .17), .03, 'wood', 10, caps=True); b.done(ao=False); export('guillotine')


def megaphone():
    """the mouth of it at zero, the bell away (y), the grip under"""
    fresh(); b = Build('megaphone'); P = [(-.02, .042), (.05, .05), (.16, .075), (.34, .13), (.46, .2), (.475, .212)]
    for (y0, r0), (y1, r1) in zip(P, P[1:]): b.tube((0, y0, 0), (0, y1, 0), r0, 'club' if y0 == .34 else 'paper', 22, r1)
    b.tube((0, .474, 0), (0, .3, 0), .205, 'dark', 22, .1); b.tube((0, .3, 0), (0, .301, 0), .1, 'steel', 18, caps=True); b.tube((0, -.021, 0), (0, -.02, 0), .04, 'dark', 14, caps=True)
    b.tube((0, .1, -.04), (0, .07, -.25), .02, 'dark', 9, caps=True); b.tube((0, .02, -.06), (0, .16, -.07), .012, 'dark', 6); b.done(smooth=True, ao=False); export('megaphone')


def crowd(): people(POSES, FACES, 'crowd-')
def walk(): people(('w0', 'ride'), 520, 'walk-', step=True)


def stride(o, body):
    """the other three moments of a step as shapes of the same mesh: each corner follows the source corner it came from"""
    from mathutils.kdtree import KDTree
    def src(k):
        bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=os.path.join(CAST, f'{body}-{k}.glb')); new = list(bpy.context.selected_objects); ps = [m.matrix_world @ v.co for m in sorted((x for x in new if x.type == 'MESH'), key=lambda x: x.name.split('.')[0]) for v in m.data.vertices]
        for x in new: bpy.data.objects.remove(x)
        return ps
    S = [src(k) for k in ('w0', 'w1', 'w2', 'w3', 'wait')]; low = [min(p.z for p in q) for q in S]; tree = KDTree(len(S[0])); [tree.insert(p, i) for i, p in enumerate(S[0])]; tree.balance()
    assert len({len(q) for q in S}) == 1; at = [tree.find(v.co)[1] for v in o.data.vertices]
    for v, i in zip(o.data.vertices, at): v.co = S[0][i]
    o.shape_key_add(name='Basis')
    for k in (1, 2, 3, 4):                                              # (the fourth is how he waits)
        key = o.shape_key_add(name=f'w{k}')
        for j, i in enumerate(at): key.data[j].co = S[k][i] + Vector((0, 0, low[0] - low[k]))


def shins(o, up=.34):
    """the body has no leg where its skirt hangs; with her arms up the skirt rises and she stood on two loose boots (25.12.2026): the open tops of the legs go on up, under it"""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv.active; bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if .1 < v.co.z < .5], dist=.0004)
    lo = min(v.co.z for v in bm.verts); rim = [e for e in bm.edges if e.is_boundary and all(.2 < v.co.z - lo < .46 and abs(v.co.x) < .3 for v in e.verts) and e.link_faces[0].calc_center_median().z < sum(v.co.z for v in e.verts) / 2]
    at = {v: next(l[uv].uv.copy() for l in v.link_loops) for e in rim for v in e.verts}
    new = [g for g in bmesh.ops.extrude_edge_only(bm, edges=rim)['geom'] if isinstance(g, bmesh.types.BMVert)]
    skin = {v: at[min(at, key=lambda q: (q.co - v.co).length_squared)] for v in new}; at.update(skin)
    for f in {f for v in new for f in v.link_faces}:
        for l in f.loops: l[uv].uv = at[l.vert]
    for v in new: v.co.z += up
    print('  shins', len(rim), flush=True); bm.to_mesh(o.data); bm.free()


def upholster(b, x0, x1, line, mat='awning'):
    """a padded seat along its side line (y, z), sewn in upright ribs, its edges rolled over: four flat slats across read as a park bench (26.12.2026)"""
    m = max(5, round((x1 - x0) / .105)) * 4
    row = [(x0 + (x1 - x0) * k / m, .016 * abs(math.sin(math.pi * k / 4)) - (.02 if k in (0, m) else 0)) for k in range(m + 1)]; out = []
    for i, (py, pz) in enumerate(line):
        (ay, az), (ey, ez) = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]; l = math.hypot(ey - ay, ez - az) or 1; ny, nz = -(ez - az) / l, (ey - ay) / l
        out.append([(x, py + ny * d, pz + nz * d) for x, d in row])
    for A, C in zip(out, out[1:]):
        for k in range(m): b.quad([A[k], A[k + 1], C[k + 1], C[k]], mat)
    for e in (0, m): P = [r[e] for r in out]; b.quad(P if e == 0 else P[::-1], mat)


def people(poses, faces, prefix, step=False):
    for era, bodies in PERIODS.items():
        fresh(); kept = []
        for bi, body in enumerate(bodies):
            for pose in poses:
                bpy.ops.object.select_all(action='DESELECT'); bpy.ops.import_scene.gltf(filepath=os.path.join(CAST, f'{body}-{pose}.glb')); new = list(bpy.context.selected_objects)
                parts = [o for o in new if o.type == 'MESH']
                bpy.ops.object.select_all(action='DESELECT')
                for o in parts: o.select_set(True)
                bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
                if len(parts) > 1: bpy.ops.object.join()
                o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
                for x in [x for x in new if x.name in bpy.data.objects and x != o and x.type != 'MESH']: bpy.data.objects.remove(x)
                if body == 'look-mother' and not step: shins(o)
                tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
                m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, faces / tris); m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
                o.name = o.data.name = f'{bi}-{pose}'
                if step and pose == 'w0': stride(o, body); kept.append(o); continue
                z = min(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Translation((0, 0, -z)))
                print(era, o.name, body, tris, '->', len(o.data.polygons), 'mats', len(o.data.materials), 'h', round(max(v.co.z for v in o.data.vertices), 2), flush=True); kept.append(o)
        # two poses of one body share its picture
        for j, c in enumerate(kept):
            a = kept[j - j % len(poses)]
            for i in range(min(len(a.data.materials), len(c.data.materials))): c.data.materials[i] = a.data.materials[i]
        export(prefix + era, morph=step)


# ── one taxi ── (acts3d/cab.ts: CAB) nose to us, the roof cut off so that everybody can be put in; its nose is at y=.05
def cab():
    fresh(); b = Build('cab'); W, N, T = .86, .05, 4.2; S, F = 1.34, 3.12     # half width, nose, tail; where the cabin opens and closes
    def prof(pts, mat, x0, x1, nx=2):                                         # a sheet along the length, bent as the car is
        for (y0, z0), (y1, z1) in zip(pts, pts[1:]): b.grid((x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1), nx, 2, mat, 2)
    prof([(N, .34), (N + .03, .62), (N + .16, .76), (.62, .84), (S - .1, .88)], 'paper', -W + .04, W - .04, 6)     # the nose and the bonnet
    prof([(F, .9), (F + .5, .93), (T - .12, .88), (T, .7), (T, .36)], 'paper', -W + .04, W - .04, 6)               # the boot
    for s in (-1, 1):                                                       # the flanks, the wings over the wheels, the sills
        side = lambda pts, m: b.quad(pts if s > 0 else pts[::-1], m)
        x = s * W; top = [(N + .16, .74), (.62, .84), (S - .1, .88)]
        side([(x, N + .06, .36), (x, S - .06, .3), (x, S - .06, .87), (x, .62, .83), (x, N + .14, .72)], 'paper')
        side([(x, F, .3), (x, T - .02, .38), (x, T - .1, .86), (x, F + .5, .92), (x, F, .9)], 'paper')
        for (y0, z0), (y1, z1) in zip(top, top[1:]): b.quad([(s * (W - .04), y0, z0 + .02), (x, y0, z0), (x, y1, z1), (s * (W - .04), y1, z1 + .02)] if s > 0 else [(x, y0, z0), (s * (W - .04), y0, z0 + .02), (s * (W - .04), y1, z1 + .02), (x, y1, z1)], 'paper')
        b.box((min(x, x - s * .1), S - .06, .16), (max(x, x - s * .1), F, .34), 'dark', 3); b.box((min(x - s * .02, x + s * .012), S - .02, .3), (max(x - s * .02, x + s * .012), F, .345), 'steel', 2)
        b.tube((x - s * .03, 2.2, .3), (x - s * .03, 2.2, .98), .035, 'paper', 6)                                         # the post between the doors
        for y in (.72, 3.55):                                                 # the wheels
            b.tube((s * (W - .2), y, .32), (s * (W + .005), y, .32), .32, 'dark', 20, caps=True); b.tube((s * (W - .1), y, .32), (s * (W + .02), y, .32), .17, 'steel', 14, .15, caps=True); b.tube((s * W, y, .32), (s * (W + .03), y, .32), .05, 'dark', 8, caps=True)
        b.tube((s * .56, N + .1, .6), (s * .56, N - .02, .6), .125, 'steel', 18, .13); b.tube((s * .56, N + .1, .6), (s * .56, N - .012, .6), .105, 'glow', 18, .108, caps=True)    # its eyes
        b.box((s * .8 - .05, N + .02, .5), (s * .8 + .05, N + .08, .68), 'red', 1); b.box((s * .74 - .08, T - .02, .6), (s * .74 + .08, T + .02, .8), 'red', 1)
        b.tube((s * (W - .06), S - .02, .88), (s * (W - .16), S + .3, 1.06), .024, 'dark', 6); b.box((min(x, x + s * .16), S - .02, .92), (max(x, x + s * .16), S + .05, 1.04), 'dark')                   # the stub of the windscreen post, a mirror
        b.tube((s * (W - .08), F + .42, .92), (s * (W - .2), F + .1, 1.36), .045, 'paper', 7)                              # the back post, and the strip of roof that is left
    b.box((-.7, F - .02, 1.34), (.7, F + .2, 1.4), 'paper', 4); b.box((-.27, F + .02, 1.4), (.27, F + .16, 1.58), 'glow', 2); b.box((-.29, F + .01, 1.4), (.29, F + .17, 1.425), 'dark', 2)
    for i in range(14):                                                     # the chequer along it
        x = -.7 + i * .1; b.box((x, F - .028, 1.345 + .027 * (i % 2)), (x + .1, F - .018, 1.372 + .027 * (i % 2)), 'dark')
    # the mask: the grille, the bumper, a plate with nothing on it, two wipers' width of dash
    b.box((-.38, N - .02, .5), (.38, N + .05, .7), 'dark', 3)
    for i in range(6): b.box((-.36, N - .032, .52 + i * .03), (.36, N - .018, .532 + i * .03), 'steel', 2)
    b.box((-.84, N - .1, .3), (.84, N + .06, .42), 'steel', 6); b.box((-.84, T - .06, .3), (.84, T + .1, .42), 'steel', 6); b.box((-.24, N - .115, .31), (.24, N - .1, .41), 'line')
    # inside: the floor, the dash with the meter on it, the wheel on his side, two benches with a worn seam
    b.grid((-W + .06, S - .1, .2), (W - .06, S - .1, .2), (W - .06, F, .2), (-W + .06, F, .2), 6, 6, 'dark', 1, bump=.004)
    b.box((-W + .06, S - .12, .5), (W - .06, S + .12, .9), 'dark', 6); b.box((-.12, S - .06, .9), (.12, S + .08, 1.03), 'dark', 1); b.box((-.1, S + .08, .92), (.1, S + .088, 1.01), 'red', 1)
    cx, cy, cz = .4, S + .1, .99; n = 22; R = lambda a, r=.185: (cx + math.cos(a) * r, cy - math.sin(a) * r * .45, cz + math.sin(a) * r * .89)
    for i in range(n): b.tube(R(2 * math.pi * i / n), R(2 * math.pi * (i + 1) / n), .015, 'dark', 6)
    for a in (math.pi, 0, -math.pi / 2): b.tube((cx, cy, cz), R(a), .012, 'steel', 5)
    b.tube((cx, cy, cz), (cx, S - .04, .86), .025, 'dark', 7)
    def bench(y, x0, x1, back):
        pad = lambda line: upholster(b, x0, x1, line)
        pad([(y - .3, .3), (y - .325, .4), (y - .31, .47), (y - .26, .505), (y - .1, .5), (y + .1, .485), (y + .3, .47)])
        b.box((x0, y - .3, .22), (x1, y + .32, .34), 'dark', 4)
        pad([(y + .27, .47), (y + .275, .62), (y + .3, .8), (y + .325, .95), (y + .35, 1.01), (y + .4, 1.03), (y + .45, 1.01), (y + .47, .95), (y + .47, .5)])
    bench(1.86, -.74, -.06, 0); bench(1.86, .06, .74, 0); bench(2.74, -.76, .76, 0)
    for x in (-.4, .4):
        P = [(x + sx * (.13 - c), z) for sx, z, c in ((-1, 1.05, .02), (1, 1.05, .02), (1, 1.07, 0), (1, 1.15, 0), (1, 1.175, .02), (-1, 1.175, .02), (-1, 1.15, 0), (-1, 1.07, 0))]
        for t in (-.07, .07): b.tube((x + t, 2.28, .99), (x + t, 2.28, 1.06), .008, 'steel', 5)
        F_ = [(px, 2.245, pz) for px, pz in P]; K = [(px, 2.32, pz) for px, pz in P]; b.quad(F_, 'awning'); b.quad(K[::-1], 'awning')
        for q in range(8): r_ = (q + 1) % 8; b.quad([F_[r_], F_[q], K[q], K[r_]], 'awning')
    # what a driver hangs over his meter
    b.tube((-.05, S + .02, 1.03), (-.05, S - .02, 1.1), .006, 'steel', 4); b.box((-.09, S - .03, 1.05), (-.01, S - .022, 1.13), 'club')
    b.done(even=True); export('cab')


def cab_door():
    """its hinge at zero, along y; outside is +x and inside is the same card, so one door serves both sides"""
    fresh(); b = Build('cab-door'); L = .82
    b.box((-.02, .02, .3), (.02, L, .9), 'paper', 3); b.box((-.026, .1, .4), (.026, L - .08, .72), 'dark', 2); b.box((-.03, .03, .55), (.03, L - .01, .575), 'steel', 2)
    b.box((-.045, L - .2, .77), (.045, L - .07, .8), 'steel'); b.tube((0, .02, .9), (0, .2, 1.2), .014, 'dark', 5); b.tube((0, .2, 1.2), (0, L - .02, 1.24), .014, 'dark', 5); b.tube((0, L - .02, 1.24), (0, L - .01, .9), .014, 'dark', 5)
    b.done(even=True); export('cab-door')


# ── their own pitch ── (acts3d/mark.ts: MARK) the lane he keeps, the touchline on both sides of it, the box behind him
def cypress(b, r, x, y, h, w):
    """one of a row of them at the edge of a pitch: narrow at the foot, full at a third, closing slowly; no two the same"""
    ring = [(.0, .42), (.07, .82), (.2, 1.0), (.38, .98), (.55, .84), (.7, .64), (.83, .42), (.93, .22), (1.0, .05)]; j = lambda: r.uniform(-.05, .05) * w
    b.tube((x, y, 0), (x, y, .5), .07, 'bark', 6); n = 11; rows = []
    for t, a in ring: u, v, g = x + j(), y + j(), w * a; rows.append([(u + math.cos(2 * math.pi * k / n) * g * r.uniform(.9, 1.08), v + math.sin(2 * math.pi * k / n) * g * r.uniform(.9, 1.08), .35 + (h - .35) * t) for k in range(n)])
    for A, B in zip(rows, rows[1:]):
        for k in range(n): b.quad([A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]], 'leaf')


def field():
    fresh(); b = Build('field'); r = random.Random(7); X = 11
    for i in range(-6, 15): y0 = -5 + i * 2.2; b.grid((-X, y0, 0), (X, y0, 0), (X, y0 + 2.2, 0), (-X, y0 + 2.2, 0), 22, 3, 'grass' if i % 2 else 'turf', 3, bump=.012)
    # worn where everybody runs
    for i in range(30):
        x, y, q = r.gauss(0, 1.5), r.uniform(-1.5, 9), r.uniform(.12, .42); n = 20; w = [(r.uniform(.05, .22), r.uniform(0, 6.28)) for _ in range(3)]
        f = [(x + math.cos(t) * q * d, y + math.sin(t) * q * 1.5 * d, .014 + .0006 * i) for t in [2 * math.pi * k / n for k in range(n)] for d in [1 + sum(a * math.sin((j + 2) * t + p) for j, (a, p) in enumerate(w))]]; b.quad(f, 'worn', 1)
    for s in (-1, 1): b.box((s * 3.75 - .05, -10, .016), (s * 3.75 + .05, 27, .024), 'line', 40)
    b.box((-3.7, .35, .016), (3.7, .45, .024), 'line', 14); n = 16                                                # the edge of the box, and its arc
    p = lambda a, q: (math.cos(a) * q, .4 + math.sin(a) * q * .62, .022)
    for i in range(n): a0, a1 = math.pi * i / n, math.pi * (i + 1) / n; b.quad([p(a0, 1.75), p(a0, 1.85), p(a1, 1.85), p(a1, 1.75)], 'line')
    for x, y in ((-4.3, 2.4), (-4.3, 6.2), (4.3, 4.0)): b.tube((x, y, .01), (x, y, .3), .12, 'club', 12, .025); b.box((x - .17, y - .17, 0), (x + .17, y + .17, .02), 'club')
    # the goal behind him: posts, a net that sags, the last line, and the fence at that end
    b.box((-3.7, -10.05, .016), (3.7, -9.95, .024), 'line', 14)
    for s in (-1, 1): b.tube((s * 2.5, -10, 0), (s * 2.5, -10, 2.06), .055, 'line', 10); b.tube((s * 2.5, -10, 2.0), (s * 2.5, -11.3, .02), .022, 'line', 6)
    b.tube((-2.55, -10, 2.03), (2.55, -10, 2.03), .055, 'line', 10); b.tube((-2.5, -11.3, .03), (2.5, -11.3, .03), .022, 'line', 6)
    back = lambda t: (-10 - 1.3 * t, 2.0 - 1.98 * t - .16 * math.sin(math.pi * t))
    for i in range(27):
        x = -2.5 + 5 * i / 26
        for k in range(6): (y0, z0), (y1, z1) = back(k / 6), back((k + 1) / 6); b.tube((x, y0, z0), (x, y1, z1), .007, 'line', 3)
    for k in range(1, 12): y, z = back(k / 12); b.tube((-2.5, y, z), (2.5, y, z), .007, 'line', 3)
    for s in (-1, 1):
        for k in range(1, 8): y, z = back(k / 8); b.tube((s * 2.5, -10, z), (s * 2.5, y, z), .007, 'line', 3); b.tube((s * 2.5, y, 0), (s * 2.5, y, z), .007, 'line', 3)
    for i in range(12): x = -X + i * 2; b.tube((x, -15, 0), (x, -15, 2.6), .035, 'steel', 6)
    for z in (.1, 1.35, 2.6): b.tube((-X, -15, z), (X, -15, z), .022, 'steel', 5)
    for i in range(15):
        x = -X + i * 1.55 + r.uniform(-.25, .25); h = r.uniform(4.2, 6.8); w = r.uniform(.6, .95); y = -16.2 - r.uniform(0, .8)
        cypress(b, r, x, y, h, w)
    # the subs' bench with its coats, a bag of balls, water
    b.box((5.0, 2.0, .36), (5.4, 6.0, .42), 'wood', 6); b.box((5.46, 2.0, .62), (5.52, 6.0, .84), 'wood', 6)
    for y in (2.2, 4.0, 5.8): b.box((5.05, y, 0), (5.5, y + .06, .36), 'steel'); b.box((5.46, y, .36), (5.5, y + .06, .84), 'steel')
    for i, y in enumerate((2.5, 3.4, 5.1)): b.box((5.4, y, .5), (5.58, y + .5, .92), ('club', 'dark', 'club')[i], 2)
    b.tube((5.2, 6.6, 0), (5.2, 6.6, .5), .34, 'club', 12, .22); b.box((4.9, 1.4, 0), (5.3, 1.75, .28), 'awning')
    # the fence at the back, the trees, the hut where they change, one light on a pole each side
    Y = 24.5
    for i in range(12): x = -X + i * 2; b.tube((x, Y, 0), (x, Y, 2.6), .035, 'steel', 6)
    for z in (.1, 1.35, 2.6): b.tube((-X, Y, z), (X, Y, z), .022, 'steel', 5)
    for i in range(110):
        for d in (0, .35): x = -X + i * .2; b.tube((x, Y, d), (min(X, x + 1.1), Y, 2.6 - d), .006, 'steel', 3)
    for i in range(17):
        x = -X - .5 + i * 1.42 + r.uniform(-.25, .25); h = r.uniform(4.6, 7.4); w = r.uniform(.5, .75); y = Y + 1.6 + r.uniform(0, 1.2)
        cypress(b, r, x, y, h, w)
    b.box((3.6, Y + .6, 0), (9.6, Y + 1.1, 2.9), 'plaster', 6); b.box((3.6, Y + .56, 0), (9.6, Y + .6, .9), 'club', 6); b.box((3.4, Y + .3, 2.9), (9.8, Y + 1.2, 3.04), 'concrete', 4); b.box((4.2, Y + .55, 0), (5.1, Y + .59, 2.1), 'door'); b.box((6.2, Y + .55, 1.3), (8.8, Y + .59, 2.1), 'glow', 3)
    for s in (-1, 1): x = s * 8.6; b.tube((x, 14, 0), (x, 14, 8.2), .09, 'steel', 8, .06); b.box((x - .55, 13.86, 8.1), (x + .55, 14.1, 8.7), 'steel', 2); [b.box((x - .5 + k * .36, 13.84, 8.18), (x - .22 + k * .36, 13.86, 8.62), 'lamp') for k in range(3)]
    b.done(); export('field')


def lot():
    """where a coach waits on a Saturday morning: the asphalt with its bays, a kerb, a low wall, trees that saw many of these mornings"""
    fresh(); b = Build('lot'); r = random.Random(11); X = 13
    b.grid((-X, -9, -.01), (X, -9, -.01), (X, 6, -.01), (-X, 6, -.01), 26, 15, 'track', 3)
    for i in range(6): x = -10.5 + i * 4.2; b.box((x - .05, -7, 0), (x + .05, -2.2, .006), 'line', 6)
    b.box((-X, 5.6, 0), (X, 5.9, .16), 'concrete', 26); b.grid((-X, 5.9, .15), (X, 5.9, .15), (X, 9, .15), (-X, 9, .15), 26, 4, 'pave', 2)
    b.box((-X, 9, 0), (X, 9.25, 1.5), 'plaster', 26); b.box((-X, 8.96, 1.5), (X, 9.29, 1.6), 'concrete', 26)
    for i in range(13): x = -X + i * 2.1 + r.uniform(-.4, .4); cypress(b, r, x, 10.6 + r.uniform(0, 1.4), r.uniform(5, 8), r.uniform(.6, .95))
    for x in (-8.5, 8.8): b.tube((x, 5.2, 0), (x, 5.2, 6.4), .06, 'steel', 8, .045); b.tube((x, 5.2, 6.4), (x, 4.1, 6.6), .035, 'steel', 6); b.box((x - .12, 3.9, 6.54), (x + .12, 4.3, 6.62), 'steel'); b.box((x - .09, 3.94, 6.53), (x + .09, 4.26, 6.54), 'lamp')
    b.done(); export('lot')


def coach():
    """the hired coach from its door side: the hold open in the middle (its lid is another piece), the door and its three steps at the front, seats behind the windows"""
    fresh(); b = Build('coach'); Y, Q = .9, 3.3; A, Z = -6.4, 5.6; R = 3.2           # its near side, its far side; tail and nose; the roof
    def skin(x0, x1, z0, z1, m='paper', n=None): b.grid((x0, Y, z0), (x1, Y, z0), (x1, Y, z1), (x0, Y, z1), n or max(1, int((x1 - x0) / .6)), 2, m, 3)
    H0, H1, HZ, HT = -1.26, 1.26, .42, 1.72; D0, D1, DT = 3.6, 4.62, 2.86
    skin(A, H0, .34, 1.72); skin(H1, D0, .34, 1.72); skin(D1, Z, .34, 1.72); skin(H0, H1, .34, HZ, 'steel')
    skin(A, D0, 1.72, 1.98, 'club', 16); skin(D1, Z, 1.72, 1.98, 'club', 2); skin(A, D0, 1.98, 2.04, 'line', 16); skin(D1, Z, 1.98, 2.04, 'line', 2); skin(A, D0, 2.88, R, 'paper', 16); skin(D0, D1, DT, R); skin(D1, Z, 2.88, R)
    for x in [A + .02 + i * 1.62 for i in range(7)] + [D0 - .1, D1 + .02, Z - .12]: b.box((x, Y - .012, 2.04), (x + .1, Y + .05, 2.88), 'dark', 1)
    b.box((A, Y - .02, 2.02), (D0, Y, 2.06), 'dark', 16); b.box((A, Y - .02, 2.86), (D0, Y, 2.9), 'dark', 16)
    b.grid((A, Y, R), (Z, Y, R), (Z, Y + .35, R + .14), (A, Y + .35, R + .14), 20, 2, 'paper', 3); b.grid((A, Y + .35, R + .14), (Z, Y + .35, R + .14), (Z, Q, R + .14), (A, Q, R + .14), 20, 3, 'paper', 3)
    b.grid((Z, Y, .34), (Z, Q, .34), (Z, Q, R), (Z, Y, R), 4, 5, 'paper', 3); b.grid((A, Q, .34), (A, Y, .34), (A, Y, R), (A, Q, R), 4, 5, 'paper', 3)
    # inside, over the hold: the floor, the far windows with the morning in them, seats two by two with a cloth on the head of each
    b.grid((A, Y, 1.74), (Z - .9, Y, 1.74), (Z - .9, Q, 1.74), (A, Q, 1.74), 12, 2, 'dark', 2); b.grid((A, Q - .02, 1.74), (Z, Q - .02, 1.74), (Z, Q - .02, 2.1), (A, Q - .02, 2.1), 12, 1, 'dark', 2); b.grid((A, Q - .02, 2.1), (Z, Q - .02, 2.1), (Z, Q - .02, 2.86), (A, Q - .02, 2.86), 12, 1, 'sky', 2); b.grid((A, Q, 2.92), (Z, Q, 2.92), (Z, Y, 2.92), (A, Y, 2.92), 12, 2, 'steel', 2)
    for i in range(11):
        x = -5.9 + i * .84
        for y in (Y + .2, Q - 1.1): b.box((x, y, 1.76), (x + .14, y + .84, 2.5), 'awning', 1); b.box((x - .012, y + .06, 2.34), (x + .152, y + .78, 2.52), 'line', 1)
    # the hold: its floor, its walls, a strip of light along the top
    B = 2.15; b.grid((H0, Y, HZ), (H1, Y, HZ), (H1, B, HZ), (H0, B, HZ), 8, 3, 'steel', 2); b.grid((H0, B, HZ), (H1, B, HZ), (H1, B, HT), (H0, B, HT), 8, 4, 'pane', 2); b.grid((H0, Y, HZ), (H0, B, HZ), (H0, B, HT), (H0, Y, HT), 3, 4, 'dark', 2); b.grid((H1, B, HZ), (H1, Y, HZ), (H1, Y, HT), (H1, B, HT), 3, 4, 'dark', 2); b.grid((H0, B, HT), (H1, B, HT), (H1, Y, HT), (H0, Y, HT), 8, 3, 'dark', 2)
    b.box((H0 + .1, B - .06, HT - .06), (H1 - .1, B - .01, HT - .02), 'glow', 4)
    for x in (H0 - .03, H1 - .02): b.box((x, Y - .02, HZ), (x + .05, Y + .04, HT), 'steel', 1)
    b.box((H0, Y - .02, HT - .03), (H1, Y + .04, HT + .03), 'steel', 4); b.box((H0, Y - .03, HZ - .05), (H1, Y + .05, HZ), 'steel', 6)
    # the door: three steps up, a rail, the driver's lamp; its leaf folded back against the side
    for i in range(3): b.box((D0, Y + .06 + i * .36, .36), (D1, Y + 1.5, .36 + (i + 1) * .34 - .0), 'dark' if i % 2 else 'steel', 2); b.box((D0, Y + .05 + i * .36, .36 + (i + 1) * .34 - .04), (D1, Y + .09 + i * .36, .36 + (i + 1) * .34 + .004), 'line', 2)
    b.grid((D0, Y, .36), (D0, Y + 1.6, .36), (D0, Y + 1.6, DT), (D0, Y, DT), 3, 5, 'pane', 2); b.grid((D1, Y + 1.6, .36), (D1, Y, .36), (D1, Y, DT), (D1, Y + 1.6, DT), 3, 5, 'pane', 2); b.grid((D0, Y + 1.6, .36), (D1, Y + 1.6, .36), (D1, Y + 1.6, DT), (D0, Y + 1.6, DT), 2, 5, 'plaster', 2); b.box((D0 + .2, Y + .5, DT - .08), (D1 - .2, Y + 1.1, DT - .02), 'glow', 1)
    for z in (0, 1): b.tube((D0 + .07, Y + .1 + z * .95, .75 + z * .95), (D0 + .07, Y + .1 + z * .95, 1.45 + z * .95), .018, 'steel', 6)
    b.tube((D0 + .07, Y + .1, 1.45), (D0 + .07, Y + 1.05, 2.4), .02, 'steel', 6)
    b.box((D1 + .02, Y - .1, .4), (D1 + .5, Y - .05, DT - .04), 'paper', 2); b.box((D1 + .07, Y - .108, 1.3), (D1 + .45, Y - .1, DT - .14), 'pane', 1)
    # wheels, arches, its skirts, a mirror like an ear, the lamps
    for x in (-4.3, 2.45):
        b.tube((x, Y + .02, .5), (x, Y - .03, .5), .6, 'dark', 26, caps=True); b.tube((x, Y + .1, .48), (x, Y - .06, .48), .47, 'pane', 26, .45, caps=True); b.tube((x, Y - .05, .48), (x, Y - .085, .48), .26, 'steel', 18, .22, caps=True)
        for k in range(8): a = math.pi * k / 4; b.tube((x + math.cos(a) * .16, Y - .08, .48 + math.sin(a) * .16), (x + math.cos(a) * .16, Y - .1, .48 + math.sin(a) * .16), .018, 'dark', 6, caps=True)
    b.box((A, Y - .015, .3), (D0, Y + .02, .36), 'dark', 12); b.tube((Z - .1, Y - .02, 2.75), (Z + .1, Y - .3, 2.8), .025, 'dark', 6); b.box((Z + .02, Y - .42, 2.25), (Z + .1, Y - .2, 2.75), 'dark', 1)
    for x in (A + .2, -2.6, 1.6): b.box((x, Y - .02, 1.5), (x + .16, Y, 1.56), 'red', 1)
    # three lines of a name nobody reads any more, and a scarf shut in a window
    for i, w in enumerate((1.5, 1.1)): b.box((-6.0, Y - .008, 1.2 - i * .16), (-6.0 + w, Y, 1.28 - i * .16), 'awning', 2)
    for i in range(6): b.box((-2.05, Y - .03, 1.66 + i * .07), (-1.86, Y - .012, 1.73 + i * .07), 'club' if i % 2 else 'line', 1)
    b.done(); export('coach')


def coach_lid():
    """its hinge at zero: it hangs down when it is shut"""
    fresh(); b = Build('coach-lid'); b.box((-1.24, -.03, -1.3), (1.24, .0, 0), 'paper', 6); b.box((-1.24, -.035, -.24), (1.24, -.03, -.04), 'steel', 6); b.box((-.16, -.05, -1.2), (.16, -.03, -1.1), 'dark', 1)
    for x in (-1.0, 1.0): b.tube((x, .02, -.1), (x, .02, -.7), .016, 'steel', 6)
    b.done(); export('coach-lid')


def load_cooler():
    fresh(); b = Build('load-cooler'); b.box((-.28, -.24, -.28), (.28, .24, .12), 'awning', 3); b.box((-.292, -.252, .12), (.292, .252, .25), 'paper', 3); b.box((-.292, -.256, .1), (.292, -.24, .13), 'dark', 3)
    for s in (-1, 1): b.tube((s * .285, -.1, .0), (s * .3, -.1, .17), .014, 'paper', 6); b.tube((s * .285, .1, .0), (s * .3, .1, .17), .014, 'paper', 6)
    b.box((-.13, -.25, -.14), (.13, -.24, .03), 'club', 1); b.box((-.1, -.254, -.075), (.1, -.25, -.035), 'line', 1); b.box((-.05, -.27, .11), (.05, -.25, .2), 'steel', 1); b.done(); export('load-cooler')


def load_drum():
    fresh(); b = Build('load-drum'); n = 26; b.tube((0, -.19, 0), (0, .2, 0), .265, 'club', n)
    for y0, y1, c in ((-.2, -.15, 'line'), (.16, .21, 'line')): b.tube((0, y0, 0), (0, y1, 0), .284, c, n)
    b.tube((0, -.2, 0), (0, -.204, 0), .27, 'skin', n, .27, caps=True); b.tube((0, .2, 0), (0, .206, 0), .27, 'skin', n, .27, caps=True)
    for i in range(10): a, c = math.pi * i / 5, math.pi * (i + .5) / 5; P = lambda t, y: (math.cos(t) * .276, y, math.sin(t) * .276); b.tube(P(a, -.15), P(c, .16), .007, 'line', 4); b.tube(P(c, .16), P(a + math.pi / 5, -.15), .007, 'line', 4)
    b.done(); export('load-drum')


def load_poles():
    fresh(); b = Build('load-poles'); r = random.Random(5)
    for i, (y, z, m) in enumerate(((-.08, -.075, 'club'), (.08, -.07, 'line'), (0, .055, 'club'), (.12, .06, 'club'), (-.13, .05, 'line'))):
        d = r.uniform(-.03, .03); b.tube((-.585 + d, y, z), (.585 + d, y, z), .016, 'wood', 8, caps=True)
        for k in range(9): x = -.42 + k * .09 + d; q = .055 + .012 * math.sin(k * 1.7 + i); b.tube((x, y, z), (x + .09, y, z), q, m, 10, .055 + .012 * math.sin((k + 1) * 1.7 + i))
    for x in (-.3, .28): b.tube((x, 0, -.0), (x + .035, 0, 0), .185, 'dark', 14)
    b.done(); export('load-poles')


def load_scarves():
    fresh(); b = Build('load-scarves'); r = random.Random(6)
    for i in range(15):
        for k in range(3): x = -.435 + i * .058; z = -.13 + k * .088; b.box((x, -.17 + r.uniform(-.02, .02), z), (x + .055, .17, z + .083), ('club', 'line')[(i // 2 + k) % 2], 1)
    for x in (-.25, .22): b.box((x, -.2, -.136), (x + .02, .18, .14), 'wood', 1)
    b.done(); export('load-scarves')


def load_cake():
    fresh(); b = Build('load-cake'); b.box((-.27, -.24, -.13), (.27, .24, .06), 'paper', 2); b.box((-.282, -.252, .045), (.282, .252, .09), 'paper', 2); b.box((-.03, -.256, -.13), (.03, .256, .095), 'red', 1); b.box((-.284, -.03, -.13), (.284, .03, .095), 'red', 1)
    for s in (-1, 1): b.tube((0, 0, .1), (s * .09, -.02, .15), .012, 'red', 6, .02); b.tube((s * .09, -.02, .15), (s * .02, -.03, .115), .02, 'red', 6, .01)
    b.done(); export('load-cake')


def load_bag():
    fresh(); b = Build('load-bag'); pts = [(-.29, .07), (-.25, .125), (-.1, .142), (.1, .142), (.25, .125), (.29, .07)]
    for (x0, q0), (x1, q1) in zip(pts, pts[1:]): b.tube((x0, 0, -.15), (x1, 0, -.15), q0, 'dark', 16, q1, caps=x0 == -.29 or x1 == .29)
    for x in (-.13, .11): b.tube((x, 0, -.15), (x + .03, 0, -.15), .15, 'line', 16)
    b.box((-.05, -.155, -.2), (.06, -.13, -.1), 'club', 1)
    b.box((-.285, -.15, .0), (-.02, .15, .26), 'club', 2); b.box((-.27, -.19, .02), (-.035, -.15, .14), 'club', 1); b.box((-.27, -.196, .13), (-.035, -.186, .145), 'line', 1); b.tube((-.2, -.05, .26), (-.15, -.05, .3), .012, 'dark', 6); b.tube((-.15, -.05, .3), (-.1, -.05, .26), .012, 'dark', 6)
    b.done(); export('load-bag')


def load_horn():
    fresh(); b = Build('load-horn'); b.tube((.0, .1, 0), (.0, -.12, 0), .05, 'paper', 16, .13); b.tube((.0, -.12, 0), (.0, -.14, 0), .135, 'red', 16, .135); b.tube((.0, -.119, 0), (.0, -.118, 0), .12, 'dark', 16, .12, caps=True); b.tube((.0, .1, 0), (.0, .14, 0), .055, 'dark', 12, caps=True); b.box((-.02, .02, -.13), (.02, .07, -.05), 'dark', 1); b.done(); export('load-horn')


def front():
    """his own car with the roof lifted off: two seats, the dash with a place for a glass, the wheel, the bonnet in front of it all"""
    fresh(); b = Build('front'); W = .78
    for s in (-1, 1):
        x = s * .4
        upholster(b, x - .27, x + .27, [(-.36, .48), (-.4, .7), (-.43, .95), (-.43, 1.05), (-.39, 1.09), (-.34, 1.09), (-.3, 1.05), (-.29, .95), (-.26, .7), (-.23, .5)])
        upholster(b, x - .27, x + .27, [(-.26, .5), (-.1, .49), (.15, .5), (.26, .49), (.31, .46), (.325, .4), (.3, .3)]); b.box((x - .27, -.3, .28), (x + .27, .3, .33), 'dark', 2)
        b.box((s * W - .05, -1.1, .3), (s * W + .05, .66, .86), 'door', 6); b.box((s * W - .055, -1.1, .86), (s * W + .055, .66, .9), 'dark', 6); b.box((s * W - s * .07 - .02, -.1, .66), (s * W - s * .07 + .02, .3, .7), 'dark', 2)
        b.tube((s * (W - .02), .66, .9), (s * (W - .12), .4, 1.24), .026, 'door', 7); b.box((s * (W + .14) - .07, .5, .9), (s * (W + .14) + .07, .56, 1.02), 'dark', 1); b.box((s * (W + .14) - .06, .494, .91), (s * (W + .14) + .06, .5, 1.01), 'sky', 1)
    b.grid((-W, -1.1, .3), (W, -1.1, .3), (W, .62, .3), (-W, .62, .3), 5, 5, 'dark', 1); b.box((-.76, -1.3, .32), (.76, -.98, .52), 'awning', 6); b.box((-.08, -.32, .32), (.08, .5, .5), 'dark', 2); b.tube((0, .3, .5), (0, .34, .7), .014, 'steel', 6); b.tube((0, .34, .7), (0, .35, .75), .03, 'dark', 8, caps=True)
    # the dash: a shelf, three round eyes behind the wheel, the radio, the glove box; the scarf that never leaves the car
    b.box((-W, .56, .62), (W, .86, .9), 'dark', 8); b.grid((-W, .54, .9), (W, .54, .9), (W, .92, .93), (-W, .92, .93), 8, 2, 'pane', 1)
    for x in (-.52, -.4, -.28): b.tube((x, .565, .8), (x, .55, .8), .05, 'steel', 16, .052); b.tube((x, .56, .8), (x, .548, .8), .042, 'glow', 14, .042, caps=True)
    b.box((-.11, .545, .72), (.11, .56, .84), 'steel', 1); b.box((-.08, .54, .785), (.08, .546, .82), 'glow', 1); b.box((.2, .548, .68), (.62, .56, .85), 'pane', 2); b.box((.36, .54, .76), (.46, .548, .775), 'steel', 1)
    for i in range(18): x = .2 + i * .03; b.box((x, .64 + .01 * math.sin(i), .925), (x + .031, .74 + .012 * math.sin(i * .8), .945), 'club' if (i // 2) % 2 else 'line', 1)
    b.box((-.085, .585, .925), (.085, .705, .935), 'wood', 1)
    cx, cy, cz = -.4, .5, .98; n = 24; R = lambda a, r=.19: (cx + math.cos(a) * r, cy - math.sin(a) * r * .5, cz + math.sin(a) * r * .86)
    for i in range(n): b.tube(R(2 * math.pi * i / n), R(2 * math.pi * (i + 1) / n), .014, 'dark', 7)
    for a in (math.pi, 0, -math.pi / 2): b.tube((cx, cy, cz), R(a), .012, 'steel', 5)
    b.tube((cx, cy, cz), (cx, .62, .84), .026, 'dark', 8); b.tube((cx, cy - .02, cz), (cx, cy, cz), .045, 'club', 12, .05, caps=True)
    pts = [(.9, .93), (1.0, .9), (1.6, .86), (2.05, .76), (2.12, .5)]
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]): b.grid((-W, y0, z0), (W, y0, z0), (W, y1, z1), (-W, y1, z1), 6, 2, 'door', 3)
    for x in (-.3, .1): b.tube((x, .9, .945), (x + .42, .96, .955), .008, 'dark', 4)
    b.done(even=True); export('front')


def highway():
    """a piece of the road between two towns, twenty four metres; he drives in its right lane, so the line is to the left of zero"""
    fresh(); b = Build('highway'); r = random.Random(3); C, L = -1.75, 24
    b.grid((C - 3.6, 0, 0), (C + 3.6, 0, 0), (C + 3.6, L, 0), (C - 3.6, L, 0), 8, 24, 'track', 3)
    for i in range(4): b.box((C - .06, i * 6 + .6, .002), (C + .06, i * 6 + 3.6, .008), 'line', 3)
    for s in (-1, 1):
        b.box((C + s * 3.35 - .05, 0, .002), (C + s * 3.35 + .05, L, .008), 'line', 12); x0, x1, x2 = C + s * 3.6, C + s * 4.9, C + s * 30
        q = lambda a, c, z0, z1, m, n: b.grid((min(a, c), 0, z0 if a < c else z1), (max(a, c), 0, z1 if a < c else z0), (max(a, c), L, z1 if a < c else z0), (min(a, c), L, z0 if a < c else z1), n, 12, m, 3)
        q(x0, x1, -.01, -.12, 'worn', 2); q(x1, x2, -.12, -.35, 'grass' if s > 0 else 'turf', 10)
        for i in range(12): a = i * 2 + (0 if s > 0 else 1); w = x1 + s * r.uniform(3, 9); b.box((min(w, w + s * 9), a, -.3), (max(w, w + s * 9), a + .7, -.18), 'turf' if s > 0 else 'worn', 4)          # ploughed rows
        for i in range(2): y = 3 + i * 12 + (4 if s < 0 else 0); x = x1 + s * 1.6; b.tube((x, y, -.2), (x, y, 6.6), .1, 'wood', 8, .07); b.box((x - .7, y - .04, 6.0), (x + .7, y + .04, 6.12), 'wood', 2)
        for w in (-.6, 0, .6):                                              # the wires, sagging from one to the next
            for k in range(12): f = lambda t: 6.14 - .42 * math.sin(math.pi * ((t * 2) % 1.0 if t < 1 else 0)); t0, t1 = k / 12, (k + 1) / 12; b.tube((x1 + s * 1.6 + w, t0 * L, f(t0)), (x1 + s * 1.6 + w, t1 * L, f(t1) if t1 < 1 else 6.14), .012, 'dark', 3)
        for i in range(3): y = r.uniform(1, 23); cypress(b, r, x1 + s * r.uniform(4, 16), y, r.uniform(4, 8), r.uniform(.5, .9))
        for i in range(5):                                                  # olives: a trunk and three round heads
            x, y = x1 + s * r.uniform(6, 22), r.uniform(0, L); b.tube((x, y, -.3), (x, y, .9), .12, 'bark', 6, .09)
            for k in range(3): u, v, h, q0 = x + r.uniform(-.5, .5), y + r.uniform(-.5, .5), 1.4 + r.uniform(-.2, .4), r.uniform(.5, .8); [b.tube((u, v, h + q0 * math.sin(a0)), (u, v, h + q0 * math.sin(a1)), max(.01, q0 * math.cos(a0)), 'leaf', 9, max(.01, q0 * math.cos(a1))) for a0, a1 in ((-1.5, -.6), (-.6, .1), (.1, .8), (.8, 1.5))]
    for i in range(12): b.tube((C + 4.3, i * 2, -.1), (C + 4.3, i * 2, .6), .035, 'steel', 6)
    b.box((C + 4.24, 0, .42), (C + 4.3, L, .64), 'steel', 12)
    b.done(); export('highway')


def lights():
    """the only light on the way: a post, an arm over his lane, three dark eyes (the game lights them)"""
    fresh(); b = Build('lights'); x = 2.35; b.tube((x, 0, 0), (x, 0, 4.6), .07, 'steel', 8, .055); b.tube((x, 0, 4.5), (.2, 0, 4.75), .045, 'steel', 8, .035)
    for u, z in ((.2, 4.2), (x, 2.6)):
        b.box((u - .15, -.1, z - .46), (u + .15, .12, z + .46), 'dark', 1); b.box((u - .24, .12, z - .56), (u + .24, .135, z + .56), 'pane', 1)
        for k in range(3): b.tube((u, -.1, z + .28 - k * .28), (u, -.13, z + .28 - k * .28), .105, 'pane', 14, caps=True); b.tube((u, -.12, z + .28 - k * .28), (u, -.2, z + .3 - k * .28), .115, 'dark', 12)
    b.box((-1.7, -.9, .003), (1.65, -.5, .01), 'line', 6); b.done(); export('lights')


def hump():
    fresh(); b = Build('hump')
    for i in range(12): x = -1.7 + i * .29; b.quad([(x, -.4, .004), (x + .29, -.4, .004), (x + .29, 0, .1), (x, 0, .1)], 'line' if i % 2 else 'dark'); b.quad([(x, 0, .1), (x + .29, 0, .1), (x + .29, .4, .004), (x, .4, .004)], 'line' if i % 2 else 'dark')
    b.tube((2.3, 0, 0), (2.3, 0, 2.0), .035, 'steel', 6); b.quad([(1.95, -.03, 1.55), (2.65, -.03, 1.55), (2.3, -.03, 2.15)], 'red'); b.quad([(2.07, -.036, 1.62), (2.53, -.036, 1.62), (2.3, -.036, 2.02)], 'paper'); b.done(); export('hump')


def lorry():
    """a lorry of melons seen from behind: planks, a chain, one tyre that is not like the other"""
    fresh(); b = Build('lorry'); r = random.Random(9); b.box((-1.15, 0, .95), (1.15, 5.2, 1.08), 'wood', 8); b.box((-1.0, .1, .7), (1.0, 5.2, .95), 'dark', 6)
    for s in (-1, 1):
        for k in range(4): b.box((s * 1.13 - .03, 0, 1.12 + k * .22), (s * 1.13 + .03, 5.2, 1.28 + k * .22), 'awning', 8)
        for y in (.03, 1.7, 3.4, 5.1): b.box((s * 1.13 - .05, y, 1.05), (s * 1.13 + .05, y + .08, 2.0), 'wood', 1)
        b.tube((s * .82, .9, .48), (s * 1.12, .9, .48), .48, 'pane', 18, caps=True); b.box((s * .97 - .22, .28, .2), (s * .97 + .22, .3, .85), 'dark', 2); b.box((s * .9 - .13, -.02, .72), (s * .9 + .13, .02, .86), 'red', 1)
    for k in range(4): b.box((-1.1, -.03, 1.12 + k * .22), (1.1, .03, 1.28 + k * .22), 'awning', 6)
    b.box((-.3, -.05, .6), (.3, -.02, .78), 'line', 1); b.box((-1.1, 5.4, .6), (1.1, 6.9, 2.6), 'door', 4)
    for i in range(46):
        x, y, z = r.uniform(-.9, .9), r.uniform(.2, 4.9), 1.95 + r.uniform(-.12, .28); q = r.uniform(.17, .24)
        for a0, a1 in ((-1.45, -.7), (-.7, 0), (0, .7), (.7, 1.45)): b.tube((x, y, z + q * math.sin(a0)), (x, y, z + q * math.sin(a1)), q * math.cos(a0), 'leaf' if i % 3 else 'turf', 10, q * math.cos(a1))
    b.done(); export('lorry')


def halt():
    """the station he asks for: a hut with a counter and a light, two tables under a mulberry, a tap; a bay to pull into"""
    fresh(); b = Build('halt'); r = random.Random(21); X = 2.1
    b.grid((X, -9, .01), (X + 9, -9, .01), (X + 9, 9, .01), (X, 9, .01), 9, 12, 'pave', 2, bump=.01)
    b.box((X + 4.2, -3, 0), (X + 8.2, 3, 2.7), 'plaster', 6); b.box((X + 4.14, -3, 0), (X + 4.2, 3, .8), 'club', 6); b.box((X + 4.1, -2.2, 1.0), (X + 4.2, .8, 2.0), 'glow', 4); b.box((X + 3.75, -2.4, .92), (X + 4.2, 1.0, 1.0), 'wood', 4); b.box((X + 2.3, -3.2, 2.62), (X + 8.4, 3.2, 2.76), 'concrete', 6); b.box((X + 4.12, 1.5, 0), (X + 4.2, 2.5, 2.1), 'door', 1)
    for y in (-3, 3): b.tube((X + 2.5, y, 0), (X + 2.5, y, 2.62), .05, 'steel', 7)
    for i in range(12): b.box((X + 2.26, -3.2 + i * .533, 2.36), (X + 2.3, -2.94 + i * .533, 2.62), 'line' if i % 2 else 'red', 1); b.box((X + 2.26, -2.94 + i * .533, 2.4), (X + 2.3, -2.667 + i * .533, 2.62), 'red' if i % 2 else 'line', 1)
    for y in (-5.2, 5.4):                                                    # a table, two chairs, a cloth held by a glass
        x = X + 2.6; b.tube((x, y, 0), (x, y, .72), .03, 'steel', 7); b.tube((x, y, .72), (x, y, .75), .42, 'line', 16, caps=True)
        for s in (-1, 1): b.box((x - .2, y + s * .75 - .2, .42), (x + .2, y + s * .75 + .2, .46), 'wood', 1); b.box((x - .2, y + s * .93 - .02, .46), (x + .2, y + s * .93 + .02, .92), 'wood', 1); [b.tube((x + d, y + s * .75 + e, 0), (x + d, y + s * .75 + e, .42), .015, 'steel', 5) for d in (-.17, .17) for e in (-.17, .17)]
    x, y = X + 3.2, 6.6; b.tube((x, y, 0), (x + .1, y, 2.4), .16, 'bark', 8, .11)
    for k in range(9): u, v, h, q = x + r.uniform(-1.3, 1.3), y + r.uniform(-1.3, 1.3), 3.1 + r.uniform(-.4, .7), r.uniform(.7, 1.1); [b.tube((u, v, h + q * math.sin(a0)), (u, v, h + q * math.sin(a1)), max(.01, q * math.cos(a0)), 'leaf', 10, max(.01, q * math.cos(a1))) for a0, a1 in ((-1.5, -.8), (-.8, -.1), (-.1, .6), (.6, 1.5))]
    b.tube((X + .8, -8.2, 0), (X + .8, -8.2, 4.4), .06, 'steel', 7); b.box((X + .2, -8.26, 3.2), (X + 1.4, -8.2, 4.3), 'club', 2); b.box((X + .32, -8.27, 3.3), (X + 1.28, -8.26, 4.2), 'line', 1); b.tube((X + .8, -8.28, 3.6), (X + .8, -8.3, 3.6), .2, 'wood', 14, caps=True); b.box((X + .62, -8.3, 3.72), (X + .98, -8.28, 3.95), 'wood', 1)          # a sign with a cup on it, and no name
    b.done(); export('halt')


# ── the yard ── (acts3d/rally.ts, moves.ts) the brick wall stands at y=0 and everything else is before it: laid wherever a game wants its wall
def yard():
    fresh(); b = Build('yard'); r = random.Random(31); X, Y0, H = 5.4, -20.0, 3.3
    b.grid((-X, Y0, 0), (X, Y0, 0), (X, 0, 0), (-X, 0, 0), 24, 40, 'track', 3)
    for i in range(34):                                                     # asphalt that was mended, and mended again
        x, y, q = r.uniform(-X + .6, X - .6), r.uniform(Y0 + 1, -.8), r.uniform(.12, .5); n = 14; w = [(r.uniform(.08, .26), r.uniform(0, 6.28)) for _ in range(3)]
        b.quad([(x + math.cos(t) * q * d, y + math.sin(t) * q * .7 * d, .004 + .0003 * i) for t in [2 * math.pi * k / n for k in range(n)] for d in [1 + sum(a * math.sin((j + 2) * t + p) for j, (a, p) in enumerate(w))]], 'worn')
    def line(a, c, w=.07, gone=.1, m='line'):
        a, c = Vector(a), Vector(c); L = (c - a).length; d = (c - a) / L; n = Vector((-d.y, d.x)); k = 0.0
        while k < L:
            e = min(L, k + r.uniform(.22, .55))
            if r.random() > gone: p, q, g = a + d * k, a + d * (e - r.uniform(0, .03)), w * r.uniform(.36, .54); b.quad([(v.x, v.y, .017) for v in (p - n * g, q - n * g, q + n * g, p + n * g)], m)
            k = e
    line((-4.3, -.9), (-4.3, -16.5)); line((4.3, -.9), (4.3, -16.5)); line((-4.3, -16.5), (4.3, -16.5)); line((-4.3, -8.4), (4.3, -8.4), gone=.25)
    for k in range(20): a0, a1 = 2 * math.pi * k / 20, 2 * math.pi * (k + 1) / 20; line((math.cos(a0) * 1.4, -8.4 + math.sin(a0) * 1.4), (math.cos(a1) * 1.4, -8.4 + math.sin(a1) * 1.4), gone=.25)
    for k in range(6):                                                      # somebody's hopscotch
        y = -4.0 - k * .5
        for x in ((-3.65, -3.2) if k in (2, 4) else (-3.43,)): [line(p, q, .035, .12) for p, q in (((x - .22, y), (x + .22, y)), ((x + .22, y), (x + .22, y - .46)), ((x + .22, y - .46), (x - .22, y - .46)), ((x - .22, y - .46), (x - .22, y)))]
    # the wall: brick, painted to the waist, bricks that lost their paint to forty years of balls
    for z in range(int(H / .1)):
        for i in range(-23, 23):
            x0 = i * .24 + (z % 2) * .12
            if x0 < -X or x0 + .24 > X + .1: continue
            m = 'brick' if z >= 9 or (abs(x0) < 2.8 and r.random() < .3 - .025 * z) else 'club'; y = -r.uniform(0, .008)
            b.quad([(x0 + .006, y, z * .1 + .006), (x0 + .234, y, z * .1 + .006), (x0 + .234, y, z * .1 + .094), (x0 + .006, y, z * .1 + .094)], m, 1)
    b.grid((-X - .1, .01, 0), (X + .1, .01, 0), (X + .1, .01, H), (-X - .1, .01, H), 8, 2, 'concrete'); b.box((-X - .15, -.07, H), (X + .15, .24, H + .1), 'concrete', 12); b.box((-X, -.02, .9), (X, .0, .925), 'line', 12)
    b.box((-X, -.34, 0), (X, 0, .012), 'concrete', 12)                       # the gutter at its foot
    # the block behind it: balconies, washing, somebody's light on
    for j, (x0, x1, y0, z1, m) in enumerate(((-9, -2.2, 3.2, 9.4, 'plaster'), (-1.6, 4.6, 4.4, 7.2, 'paper'), (5.2, 10, 3.0, 10.2, 'plaster'))):
        b.box((x0, y0, 0), (x1, y0 + 2, z1), m, 5); b.box((x0 - .1, y0 - .12, z1), (x1 + .1, y0 + 2, z1 + .16), 'concrete', 4); n = int((x1 - x0) / 1.55)
        for f in range(int((z1 - 3.4) / 1.9) + 1):
            z = 3.7 + f * 1.9
            for i in range(n):
                x = x0 + .5 + i * 1.55; lit = r.random() < .24; b.box((x - .04, y0 - .05, z - .04), (x + .84, y0 - .01, z + 1.14), 'line', 1); b.box((x, y0 - .07, z), (x + .8, y0 - .04, z + 1.1), 'glow' if lit else 'pane', 1)
                if (i + f + j) % 3 == 0:
                    b.box((x - .2, y0 - .75, z - .16), (x + 1.0, y0, z - .04), 'concrete', 2); [b.tube((x - .18 + k * .165, y0 - .73, z - .04), (x - .18 + k * .165, y0 - .73, z + .55), .012, 'steel', 4) for k in range(8)]; b.box((x - .2, y0 - .76, z + .53), (x + 1.0, y0 - .7, z + .58), 'steel', 2)
                    if r.random() < .75: [b.box((x - .1 + k * .3, y0 - .79, z + .02), (x + .12 + k * .3, y0 - .775, z + .56), ('club', 'paper', 'awning', 'line')[(k + i + f) % 4], 1) for k in range(3)]
    for x, y, h, w in ((-4.9, 1.7, 5.6, .7), (4.95, 1.9, 6.2, .75), (-7.2, .9, 5, .7), (7.4, .4, 5.4, .72)): cypress(b, r, x, y, h, w)
    # the two sides: a low wall, a wire fence on it, the neighbours' shutters
    for s in (-1, 1):
        x = s * X; b.box((min(x, x + s * .2), Y0, 0), (max(x, x + s * .2), 0, .5), 'plaster', 20); b.box((min(x - s * .03, x + s * .23), Y0, .5), (max(x - s * .03, x + s * .23), 0, .56), 'concrete', 20)
        for i in range(11): b.tube((x + s * .1, Y0 + i * 2, .5), (x + s * .1, Y0 + i * 2, 2.5), .03, 'steel', 6)
        for z in (1.5, 2.5): b.tube((x + s * .1, Y0, z), (x + s * .1, 0, z), .02, 'steel', 5)
        for i in range(74):
            y = Y0 + i * .27; [b.tube((x + s * .1, y, .55 if d else 2.5), (x + s * .1, min(0, y + 1.1), 2.5 if d else .55), .005, 'steel', 3) for d in (0, 1)]
        for i in range(4): y = Y0 + 1 + i * 5; h = (4.2, 5.2, 3.8, 4.8)[i]; b.box((min(s * 8.2, s * 10), y, 0), (max(s * 8.2, s * 10), y + 4.6, h), ('plaster', 'paper')[(i + (s > 0)) % 2], 4); b.box((min(s * 8.12, s * 8.2), y + 1, 1), (max(s * 8.12, s * 8.2), y + 2.1, 2.3), 'awning', 2); b.box((min(s * 8.12, s * 8.2), y + 2.9, 0), (max(s * 8.12, s * 8.2), y + 3.8, 2.1), 'door', 2)
        b.grid((s * X, Y0, -.02), (s * 12, Y0, -.02), (s * 12, 6, -.02), (s * X, 6, -.02), 4, 14, 'worn')
    # a bench, a tap that drips, a bin, three bags and a jersey somebody forgot
    for z, y0, y1 in ((.42, 0, .36),): b.box((-5.2, -7.6, z), (-4.86, -5.4, z + .05), 'wood', 4); b.box((-5.3, -7.6, .66), (-5.24, -5.4, .86), 'wood', 4)
    for y in (-7.4, -5.65): b.box((-5.24, y, 0), (-4.9, y + .06, .42), 'steel', 1); b.box((-5.3, y, .4), (-5.25, y + .06, .86), 'steel', 1)
    for i, (y, m) in enumerate(((-7.2, 'club'), (-6.6, 'dark'), (-6.0, 'awning'))): b.box((-5.15, y, .47), (-4.88, y + .34, .86), m, 3); b.box((-4.88, y + .05, .52), (-4.82, y + .29, .7), 'line' if m == 'club' else m, 1)
    b.tube((5.2, -3.4, 0), (5.2, -3.4, .95), .035, 'steel', 7); b.tube((5.2, -3.4, .9), (5.0, -3.4, .86), .022, 'steel', 6); b.quad([(4.55, -3.7, .006), (5.25, -3.75, .006), (5.3, -3.0, .006), (4.7, -3.1, .006)], 'dark')
    b.tube((4.95, -9.2, 0), (4.95, -9.2, .78), .24, 'steel', 14, .28); b.tube((4.95, -9.2, .78), (4.95, -9.2, .8), .28, 'dark', 14, caps=True)
    b.grid((-14, .3, -.03), (14, .3, -.03), (14, 6, -.03), (-14, 6, -.03), 6, 3, 'worn')
    b.done(); export('yard')


def jackets():
    """a goal post in a schoolyard: a school bag that stands, a jumper folded over it. No sleeve lies out and nothing is
    spread on the ground: two coats dropped on a bag read as somebody lying there (26.12.2026)"""
    fresh(); b = Build('jackets'); n = 20
    def ring(w, d, z, y=0.0, e=.45): return [(math.copysign(abs(math.cos(2 * math.pi * i / n)) ** e, math.cos(2 * math.pi * i / n)) * w, y + math.copysign(abs(math.sin(2 * math.pi * i / n)) ** e, math.sin(2 * math.pi * i / n)) * d, z) for i in range(n)]
    def skin(rows, m):
        for A, B in zip(rows, rows[1:]):
            for i in range(n): b.quad([A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]], m)
    skin([ring(.15, .09, .004), ring(.175, .115, .03), ring(.18, .12, .16), ring(.172, .112, .31), ring(.14, .085, .4), ring(.07, .04, .432), ring(.004, .004, .436)], 'awning')
    skin([ring(.11, .05, .05, -.1), ring(.125, .06, .07, -.1), ring(.12, .055, .19, -.1), ring(.1, .03, .215, -.1), ring(.004, .004, .22, -.1)], 'dark')
    b.box((-.1, -.166, .168), (.1, -.158, .178), 'steel', 6)
    # the jumper, folded in three and hung over the top: front, over, back; its light hem at both ends
    prof = [(-.172, .235), (-.17, .3), (-.15, .39), (-.09, .452), (0, .468), (.09, .452), (.135, .38), (.142, .26)]
    for t, w, m in ((0, .135, 'club'), (.022, .118, 'club')):
        out = [(y * (1 + t * 2.2), z + t) for y, z in prof]
        for (y0, z0), (y1, z1) in zip(out, out[1:]):
            for x0, x1 in ((-w, 0), (0, w)): b.quad([(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)], m)
        for sx in (-w, w):
            for (y0, z0), (y1, z1) in zip(out, out[1:]): b.quad([(sx, y0, z0), (sx, y1, z1), (sx * .97, y1 * .9, z1 - .024), (sx * .97, y0 * .9, z0 - .024)] if sx > 0 else [(sx, y1, z1), (sx, y0, z0), (sx * .97, y0 * .9, z0 - .024), (sx * .97, y1 * .9, z1 - .024)], m)
        y0, z0 = out[0]; b.box((-w, y0 - .006, z0 - .022), (w, y0 + .012, z0 + .006), 'line', 4)
    b.done(smooth=True); export('jackets')


for k in ONLY: globals()[k.replace('-', '_')]()
