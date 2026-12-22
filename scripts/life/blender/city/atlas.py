"""
LIFE · the city kit's two atlases. Every shutter, pane, door, shop window, sign, fabric and leaf is a real model with a real
CC0 material, laid out flat (regions.py) and photographed from straight above, once a pass: colour, relief, roughness, what
the building's paint colours, and the contact shadow. The game's light parts wear the picture.

  blender -b --factory-startup -P atlas.py -- <src> <signs> <out> [px] [samples] [trim|leaf]

Out: trim-col.png (sRGB, shadow in it), trim-nr.png (normal xy, roughness), trim-paint.png (grey); leaf-col.png (RGBA), leaf-nr.png.
"""
import bpy, bmesh, glob, math, os, random, sys
import numpy as np
from mathutils import Vector, Matrix, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import regions as R

A = sys.argv[sys.argv.index('--') + 1:]
SRC, SIGNS, OUT = A[0], A[1], A[2]
PX = int(A[3]) if len(A) > 3 else 2048; SPP = int(A[4]) if len(A) > 4 else 24; ONLY = A[5] if len(A) > 5 else None
os.makedirs(OUT, exist_ok=True)


# ---------------------------------------------------------------- materials
def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)


def img(path, data=False):
    i = bpy.data.images.load(path, check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i


def src(asset, kind):
    f = sorted(glob.glob(f'{SRC}/{asset}/**/*_{kind}_*.jpg', recursive=True)); return f[0] if f else None


MATS = {}
def mat(key, tex=None, metres=1.0, col='#808080', sat=1.0, gain=1.0, rough=.7, paint=0.0, wear=0.0, under='#6b5138', bump=.6, rot=0.0, mottle=.12, image=None, streak=0.0, dirt=0.0):
    """`col` alone, or multiplied over the photograph `tex` (its own tone taken to grey by `sat`); `wear`: how much of the paint is
    gone to `under`; `paint`: 1 where the game may colour it"""
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links.new; N.clear()
    out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled'); L(bs.outputs[0], out.inputs[0])
    pos = N.new('ShaderNodeNewGeometry').outputs['Position']
    def mp(scale, r=0.0, off=(0, 0, 0)):
        n = N.new('ShaderNodeMapping'); n.inputs['Scale'].default_value = scale if isinstance(scale, tuple) else (scale,) * 3; n.inputs['Rotation'].default_value = (0, 0, r); n.inputs['Location'].default_value = off; L(pos, n.inputs[0]); return n.outputs[0]
    def noise(scale, detail=6, off=0):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = detail; L(mp(scale, 0, (off, off * 1.7, 0)), n.inputs['Vector']); return n.outputs['Fac']
    def ramp(v, a, b):
        n = N.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b; L(v, n.inputs[0]); return n.outputs[0]
    def mixc(f, a, b, mode='MIX'):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
        for s, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float, tuple)): n.inputs[s].default_value = v
            else: L(v, n.inputs[s])
        return n.outputs[2]
    def math_(op, a, b):
        n = N.new('ShaderNodeMath'); n.operation = op
        for s, v in ((0, a), (1, b)):
            if isinstance(v, (int, float)): n.inputs[s].default_value = v
            else: L(v, n.inputs[s])
        return n.outputs[0]
    c = srgb(col); nor = None; rg = rough
    if image:
        t = N.new('ShaderNodeTexImage'); t.image = img(image); uv = N.new('ShaderNodeUVMap'); L(uv.outputs[0], t.inputs[0]); c = t.outputs[0]
    elif tex:
        t = N.new('ShaderNodeTexImage'); t.image = img(src(tex, 'diff')); L(mp(1 / metres, rot), t.inputs[0])
        h = N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = gain; L(t.outputs[0], h.inputs['Color'])
        c = mixc(1.0, h.outputs[0], srgb(col), 'MULTIPLY')
        nf = src(tex, 'nor_gl')
        if nf:
            t2 = N.new('ShaderNodeTexImage'); t2.image = img(nf, True); L(mp(1 / metres, rot), t2.inputs[0]); nm = N.new('ShaderNodeNormalMap'); nm.space = 'OBJECT' if False else 'TANGENT'; nm.inputs['Strength'].default_value = bump; L(t2.outputs[0], nm.inputs['Color'])
            if rot == 0: nor = nm.outputs[0]
    pt = paint
    if wear > 0:
        w = ramp(noise((26, 9, 26), 8), 1 - wear * .62, 1 - wear * .62 + .03)
        c = mixc(w, c, srgb(under)); pt = math_('MULTIPLY', paint, math_('SUBTRACT', 1.0, w)); rg = .85
    if mottle: c = mixc(mottle * 2, c, mixc(ramp(noise(5, 8, 3), .3, .75), (.55, .53, .5, 1), (1.12, 1.1, 1.08, 1)), 'MULTIPLY')
    if streak: c = mixc(math_('MULTIPLY', streak, ramp(noise((34, 1.6, 1), 5, 9), .5, .72)), c, (.16, .13, .1, 1))
    if dirt: c = mixc(math_('MULTIPLY', dirt, ramp(noise(11, 8, 13), .5, .7)), c, (.09, .075, .06, 1))
    for s, v in (('Base Color', c), ('Roughness', rg)):
        if isinstance(v, (int, float, tuple)): bs.inputs[s].default_value = v
        else: L(v, bs.inputs[s])
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .25; b.inputs['Distance'].default_value = .002; L(noise(160, 3), b.inputs['Height'])
    if nor: L(nor, b.inputs['Normal'])
    L(b.outputs[0], bs.inputs['Normal'])
    for name, v in (('rough', rg), ('paint', pt)):
        a = N.new('ShaderNodeOutputAOV'); a.aov_name = name
        if isinstance(v, (int, float)): a.inputs['Value'].default_value = v
        else: L(v, a.inputs['Value'])
    MATS[key] = m; return m


# ---------------------------------------------------------------- shapes (x right, y up the facade, z toward the street)
def link(me, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, smooth=False):
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    if m: me.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o


def box(x0, x1, y0, y1, z0, z1, m, bevel=.003, rot=(0, 0, 0)):
    me = bpy.data.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bm.to_mesh(me); bm.free()
    sx, sy, sz = abs(x1 - x0), abs(y1 - y0), abs(z1 - z0); me.transform(Matrix.Diagonal((sx, sy, sz, 1)))
    return link(me, m, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), rot, min(bevel, sx / 3, sy / 3, sz / 3))


def cyl(x, y, z, r, h, m, axis='y', seg=20, r2=None):
    me = bpy.data.meshes.new('c'); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, cap_ends=True); bm.to_mesh(me); bm.free()
    o = link(me, m, (x, y, z), {'y': (-math.pi / 2, 0, 0), 'x': (0, math.pi / 2, 0), 'z': (0, 0, 0)}[axis], .002)
    for p in me.polygons: p.use_smooth = len(p.vertices) == 4
    return o


def plane(x0, x1, y0, y1, z, m, uv=(0, 0, 1, 1), tilt=0.0):
    me = bpy.data.meshes.new('q'); me.from_pydata([(x0, y0, z), (x1, y0, z), (x1, y1, z + tilt), (x0, y1, z + tilt)], [], [(0, 1, 2, 3)])
    l = me.uv_layers.new(); [setattr(l.data[i], 'uv', v) for i, v in enumerate([(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])])]
    return link(me, m)


def grid(x0, x1, y0, y1, nx, ny, f, m):
    v = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    me = bpy.data.meshes.new('g'); me.from_pydata([(x, y, f(x, y)) for x, y in v], [], [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)])
    return link(me, m, smooth=True)


rnd = random.Random(11)
def P(m, **k): return mat(m, **k)


# ---------------------------------------------------------------- the trim atlas
def trim():
    T = R.RT; r = lambda n: T[n]
    painted = lambda k='paintw', w=.32: P(k, tex='weathered_planks', metres=.9, sat=.0, gain=1.0, col='#ffffff', paint=1.0, wear=w, under='#5d4a37', rough=.55, bump=.35, mottle=.1, dirt=.35) if False else P(k, col='#c9c9c6', paint=1.0, wear=w, under='#6a5440', rough=.5, mottle=.16, streak=.28, dirt=.3)
    metal = P('metal', col='#3a3d40', rough=.45, wear=.22, under='#5b3a26', dirt=.2)
    galv = P('galv', col='#9da1a3', rough=.42, mottle=.2, streak=.3, dirt=.15)
    white = P('white', col='#d8d5cc', rough=.5, mottle=.14, streak=.25, dirt=.18)
    dark = P('dark', col='#0d0e10', rough=.9, mottle=0)
    bg = P('bg', col='#8d877b', rough=.9)
    plane(0, R.SIZE, 0, R.SIZE, -.6, bg)

    def leaf(n, w_, seed, rails=1, open_=.0):
        """a louvred leaf: stiles, rails, slats that turn"""
        x, y, w, h = r(n); m = painted('leaf' + n, w_); s = .055; q = random.Random(seed); d = .032
        box(x, x + s, y, y + h, 0, d, m); box(x + w - s, x + w, y, y + h, 0, d, m)
        ys = [y] + [y + h * (k + 1) / (rails + 1) for k in range(rails)] + [y + h]
        spans = []
        for k, yy in enumerate(ys):
            a, b = (yy, yy + .085) if k == 0 else (yy - .07, yy) if k == len(ys) - 1 else (yy - .035, yy + .035)
            box(x + s, x + w - s, a, b, 0, d * .95, m); spans.append((a, b))
        for (_, a), (b, _) in zip(spans, spans[1:]):
            k = max(1, round((b - a) / .046)); st = (b - a) / k
            for i in range(k): box(x + s, x + w - s, a + st * i - .004, a + st * i + .05, .006, .013, m, .002, (math.radians(-34 - open_ + q.uniform(-5, 5)), 0, q.uniform(-.004, .004)))
        plane(x + s, x + w - s, y + .02, y + h - .02, -.012, dark)
    leaf('leafA', .30, 1); leaf('leafB', .46, 2, 1, 18); leaf('leafD', .34, 3, 2)

    def sash(n, seed, curtain, dark_=False, mull=True, tr=None):
        """panes: the room behind them painted into the glass (a curtain's folds, the dim), the glass smooth"""
        x, y, w, h = r(n); f = painted('sash' + n, .2); s = .05; q = random.Random(seed)
        glass = P('glass' + n, col='#1b2125' if dark_ else '#2b3338', rough=.06, mottle=.3)
        if curtain:
            g = P('curt' + n, col=curtain, rough=.09, mottle=.18)
            gap = q.uniform(.1, .3) * w; k = q.uniform(34, 46)
            for a, b in ((x + s, x + w / 2 - gap / 2), (x + w / 2 + gap / 2, x + w - s)):
                grid(a, b, y + s, y + h - s, 60, 4, lambda X, Y: -.05 + .012 * math.sin(X * k + math.sin(Y * 2)) + .006 * math.sin(X * k * 2.3), g)
        plane(x, x + w, y, y + h, -.075, glass)
        box(x, x + s, y, y + h, 0, .035, f); box(x + w - s, x + w, y, y + h, 0, .035, f); box(x, x + w, y, y + s, 0, .035, f); box(x, x + w, y + h - s, y + h, 0, .035, f)
        if mull: box(x + w / 2 - .04, x + w / 2 + .04, y, y + h, 0, .045, f)
        if tr: box(x + s, x + w - s, y + h * tr - .022, y + h * tr + .022, 0, .034, f)
    sash('glassA', 5, '#cfc8b8', tr=.7); sash('glassB', 6, None, True, tr=.7); sash('glassC', 7, None, True, False, .5); sash('glassD', 8, '#d6cfc0', tr=.32)

    # shutters that roll: the shop's steel, the window's plastic
    x, y, w, h = r('rollg'); m = P('steel', col='#8f9294', rough=.45, wear=.2, under='#7a4a2c', mottle=.22, streak=.5, dirt=.35)
    n = 27
    for i in range(n): cyl(x + w / 2, y + h * (i + .5) / n, -.012, h / n * .56, w, m, 'x', 12)
    x, y, w, h = r('rollw'); m = P('plast', col='#cbc6b8', paint=1.0, rough=.5, mottle=.14, streak=.3, dirt=.2); n = 30
    for i in range(n): box(x, x + w, y + h * i / n + .003, y + h * (i + 1) / n - .002, -.01, .004 + .002 * math.sin(i * 7), m, .003)
    plane(x, x + w, y, y + h, -.008, dark)
    x, y, w, h = r('panelP')   # the balcony closed in with sliding trissim: three panels, slats
    for k in range(3):
        a, b = x + w * k / 3, x + w * (k + 1) / 3 + .015; z = .0 if k % 2 else .03
        for c in ((a, a + .035, y, y + h), (b - .035, b, y, y + h), (a, b, y, y + .04), (a, b, y + h - .04, y + h), (a, b, y + h / 2 - .015, y + h / 2 + .015)): box(*c, z, z + .025, m)
        n = 26
        for i in range(n): box(a + .03, b - .03, y + h * i / n, y + h * i / n + .05, z + .002, z + .008, m, .002, (math.radians(-40 + rnd.uniform(-7, 7)), 0, 0))
        plane(a, b, y, y + h, z - .02, dark)

    # doors
    x, y, w, h = r('gdoor'); g = P('paintmetal', col='#c2c4c2', paint=1.0, rough=.42, wear=.16, under='#4e3425', mottle=.12, dirt=.22); s = .06
    plane(x, x + w, y, y + h, -.09, P('lobby', col='#1a1c1d', rough=.12, mottle=.5))
    for c in ((x, x + s, y, y + h), (x + w - s, x + w, y, y + h), (x, x + w, y + h - s, y + h), (x, x + w, y, y + .05), (x + w * .66, x + w * .66 + .06, y, y + h), (x, x + w, y + h * .8, y + h * .8 + .05)): box(*c, -.03, .03, g)
    box(x + s, x + w * .66, y + .05, y + .55, -.02, .012, g); box(x + s + .08, x + w * .66 - .08, y + .13, y + .47, .01, .022, g)
    for i in range(6): cyl(x + s + (w * .66 - s) * (i + .5) / 6, y + .55 + (h * .8 - .55) / 2, .0, .007, h * .8 - .55, g)
    for yy in (.95, 1.35): box(x + s, x + w * .66, y + yy, y + yy + .02, -.005, .008, g)
    for i in range(5): cyl(x + s + (w * .66 - s) * (i + 1) / 6, y + 1.15, .004, .075, .012, g, 'z', 24); 
    for i in range(3): cyl(x + w * .72 + i * .11, y + h * .4, 0, .007, h * .78, g)
    for i in range(9): cyl(x + s + (w - 2 * s) * (i + .5) / 9, y + h * .9, 0, .006, h * .17, g)
    box(x + w * .60, x + w * .635, y + .95, y + 1.2, .03, .055, galv, .008)
    x, y, w, h = r('wdoor'); wd = P('wdoor', tex='wood_table_worn', metres=.55, sat=.8, gain=1.0, col='#a98058', rough=.6, streak=.3, dirt=.3, rot=math.pi / 2)
    box(x, x + w, y, y + h, -.02, 0, wd)
    for (a, b, c, d) in ((.1, .46, .08, .36), (.54, .9, .08, .36), (.1, .46, .42, .66), (.54, .9, .42, .66), (.1, .46, .72, .94), (.54, .9, .72, .94)):
        X0, X1, Y0, Y1 = x + w * a, x + w * b, y + h * c, y + h * d
        for q in ((X0, X1, Y0, Y0 + .02), (X0, X1, Y1 - .02, Y1), (X0, X0 + .02, Y0, Y1), (X1 - .02, X1, Y0, Y1)): box(*q, 0, .014, wd, .005)
        box(X0 + .05, X1 - .05, Y0 + .05, Y1 - .05, 0, .01, wd, .008)
    cyl(x + w * .93, y + h * .47, .03, .022, .05, galv, 'z')

    # the stairwell: concrete louvres over the dark
    x, y, w, h = r('stair'); cn = P('concl', tex='concrete_wall_008', metres=2.2, sat=.4, gain=1.9, col='#ffffff', rough=.9, bump=.8, streak=.4, dirt=.25)
    plane(x, x + w, y, y + h, -.25, P('stairdark', col='#22282b', rough=.12, mottle=.5))
    for i in range(5): box(x + w * (i + .5) / 5 - .025, x + w * (i + .5) / 5 + .025, y, y + h, -.12, 0, cn, .006)
    for i in range(10): box(x, x + w, y + h * i / 10, y + h * i / 10 + .035, -.12, -.01, cn, .006)

    # surfaces
    def swatch(n, m):
        x, y, w, h = r(n); plane(x - .012, x + w + .012, y - .012, y + h + .012, 0, m)
    swatch('conc', cn)
    swatch('stone', P('stonem', tex='concrete_wall_008', metres=2.4, sat=.7, gain=2.3, col='#f3ead8', rough=.75, bump=.6, mottle=.12, dirt=.18))
    swatch('marble', P('marblem', tex='marble_01', metres=1.7, sat=.25, gain=1.35, col='#ffffff', rough=.25, bump=.3, mottle=.05, dirt=.1))
    swatch('floor', P('floorm', tex='terrazzo_tiles', metres=1.2, sat=.4, gain=1.5, col='#d9cdbb', rough=.4, bump=.3, dirt=.2))
    swatch('wood', P('woodb', tex='wood_table_worn', metres=.55, sat=.75, gain=.9, col='#9a7a5a', rough=.7, dirt=.25))
    swatch('woodP', painted('woodpaint', .3)); swatch('white', white); swatch('metalD', P('metald', col='#25272a', rough=.45, wear=.18, under='#57361f', mottle=.2))
    swatch('metalG', galv); swatch('rust', P('rustm', tex='rusty_metal', metres=1.0, sat=.9, gain=1.0, col='#c9a88c', rough=.85)); swatch('dark', dark)
    swatch('terra', P('terram', tex='granular_concrete', metres=1.6, sat=0, gain=1.5, col='#b5684a', rough=.85, dirt=.3)); swatch('soil', P('soilm', tex='granular_concrete', metres=1.2, sat=0, gain=.6, col='#5a4632', rough=1))
    stripes = {'cloth0': ['#dcd9d0'], 'cloth1': ['#5d7691'], 'cloth2': ['#96403c'], 'cloth3': ['#d8d2c2', '#6e8796'], 'cloth4': ['#6d7a4e']}
    for n, cs in stripes.items():
        x, y, w, h = r(n); k = 1 if len(cs) == 1 else 9
        for i in range(k):
            c = cs[i % len(cs)]; a, b = x - .01 + (w + .02) * i / k, x - .01 + (w + .02) * (i + 1) / k
            grid(a, b, y - .01, y + h + .01, 40 // k + 2, 24, lambda X, Y: .008 * math.sin(X * 31 + 2 * math.sin(Y * 3)) + .004 * math.sin(X * 67 + Y * 5), P('cl' + c, col=c, rough=.95, mottle=.12))
    for n, cs in (('awnR', ['#73282c']), ('awnG', ['#dcd6c6', '#4f6b58'])):
        x, y, w, h = r(n); k = 1 if len(cs) == 1 else 8
        for i in range(k):
            c = cs[i % len(cs)]; grid(x - .01 + (w + .02) * i / k, x - .01 + (w + .02) * (i + 1) / k, y - .01, y + h + .01, 24 // k + 2, 30, lambda X, Y: .006 * math.sin(Y * 11 + X * 2) + .002 * math.sin(X * 40), P('aw' + c, col=c, rough=.92, mottle=.2, streak=.35, dirt=.2))

    # things on a wall
    x, y, w, h = r('ac'); box(x, x + w, y, y + h, 0, .04, white, .012); c = (x + w * .38, y + h * .5)
    cyl(c[0], c[1], .02, .245, .05, P('fan', col='#16181a', rough=.8), 'z', 40)
    for i in range(9):
        me = bpy.data.meshes.new('t'); bm = bmesh.new(); rr = .03 + i * .027
        bmesh.ops.create_circle(bm, segments=48, radius=rr); bm.to_mesh(me); bm.free(); o = link(me, white, (*c, .058)); sk = o.modifiers.new('s', 'SKIN')
        for v in me.skin_vertices[0].data: v.radius = (.0035, .0035)
    for k in range(6): box(c[0] - .25, c[0] + .25, c[1] - .003, c[1] + .003, .055, .061, white, .001, (0, 0, k * math.pi / 6))
    for k in range(7): box(x + w * .76, x + w * .96, y + .12 + k * .05, y + .135 + k * .05, .04, .044, dark, .001)
    x, y, w, h = r('acs'); box(x, x + w, y, y + h, 0, .03, white, .01)
    for k in range(14): box(x + .04, x + w - .04, y + .06 + k * .035, y + .075 + k * .035, .028, .033, dark, .002)
    x, y, w, h = r('meter'); box(x, x + w, y, y + h, 0, .05, P('meterm', col='#8b9088', rough=.55, wear=.2, under='#5c3a24', streak=.4, dirt=.3), .008)
    for a in (0, 1): box(x + .03 + a * w / 2, x + w / 2 - .02 + a * w / 2, y + .03, y + h - .03, .05, .058, MATS['meterm'], .004); box(x + .06 + a * w / 2, x + w / 2 - .05 + a * w / 2, y + h * .55, y + h * .8, .056, .06, P('meterg', col='#20262a', rough=.1), .003); box(x + .05 + a * w / 2, x + .07 + a * w / 2, y + .3, y + .38, .055, .075, galv)
    x, y, w, h = r('bell'); box(x, x + w, y, y + h, 0, .02, P('brass', col='#8f7a4d', rough=.4, dirt=.4), .004)
    for k in range(5): cyl(x + w * .75, y + .05 + k * .06, .024, .011, .014, dark, 'z'); box(x + w * .14, x + w * .58, y + .038 + k * .06, y + .062 + k * .06, .019, .022, white, .001)
    x, y, w, h = r('lamp'); cyl(x + w / 2, y + h / 2, 0, w * .47, .05, metal, 'z', 32); cyl(x + w / 2, y + h / 2, .04, w * .38, .07, P('opal', col='#e9e4d6', rough=.3, mottle=.05), 'z', 32, w * .25)
    x, y, w, h = r('solar'); box(x, x + w, y, y + h, 0, .02, P('solarp', col='#141b28', rough=.08, mottle=.25), .002)
    for k in range(9): box(x + w * k / 8 - .004, x + w * k / 8 + .004, y, y + h, .02, .022, P('solarl', col='#2a3140', rough=.3), .0)
    for c in ((x, x + .03, y, y + h), (x + w - .03, x + w, y, y + h), (x, x + w, y, y + .03), (x, x + w, y + h - .03, y + h)): box(*c, 0, .045, galv)
    for i in range(6):
        x, y, w, h = r(f'num{i}'); plane(x, x + w, y, y + h, .006, P(f'num{i}', image=f'{SIGNS}/num{i}.png', rough=.3, mottle=.1, dirt=.25))
    for i in range(4):
        x, y, w, h = r(f'poster{i}'); plane(x, x + w, y, y + h, .004, P(f'poster{i}', image=f'{SIGNS}/poster{i}.png', rough=.75, mottle=.22, streak=.3, dirt=.35))
    for i in range(8):
        x, y, w, h = r(f'sign{i}'); m = P(f'sign{i}', image=f'{SIGNS}/sign{i}.png', rough=.45, mottle=.16, streak=.4, dirt=.3); plane(x, x + w, y, y + h, .02, m); f = P('signf', col='#77706a', rough=.5, wear=.3, dirt=.4)
        for c in ((x, x + .014, y, y + h), (x + w - .014, x + w, y, y + h), (x, x + w, y, y + .014), (x, x + w, y + h - .014, y + h)): box(*c, 0, .035, f, .002)

    # the shops behind their glass: shelves of real things in the half dark
    pr = P('prints', image=f'{SIGNS}/prints.png', rough=.4, mottle=.1); sh = P('shelfw', tex='wood_table_worn', metres=.55, sat=.8, gain=.8, col='#8a6847', rough=.6)
    def print_(x, y, w, h, z, k, tilt=.02): u, v = (k % 8) / 8, (k // 8 % 8) / 8; plane(x, x + w, y, y + h, z, pr, (u + .004, v + .004, u + .121, v + .121), tilt)
    def room(n, wall, depth):
        x, y, w, h = r(n); plane(x, x + w, y, y + h, -depth, P('wall' + n, col=wall, rough=.8, mottle=.3)); plane(x, x + w, y, y + .001, -depth, dark)
        return x, y, w, h
    q = random.Random(5)
    x, y, w, h = room('shop1', '#5a4a3a', .5)     # the record shop
    for row in range(4):
        yy = y + .12 + row * .42; box(x, x + w, yy - .03, yy, -.5, -.12 + row * .02, sh)
        for k in range(6 if row else 0):
            if q.random() < .93: print_(x + .03 + k * (w - .04) / 6, yy, .295, .295, -.2 + q.uniform(-.02, .02), q.randrange(64), -.05)
        if row == 0:
            for k in range(70): box(x + .03 + k * (w - .05) / 70, x + .03 + (k + .8) * (w - .05) / 70, yy, yy + .30 + q.uniform(-.01, .01), -.45, -.17, P(f'sp{k % 9}', col=['#7a2f2c', '#d8cdb4', '#2f3d52', '#40584d', '#1d1d20', '#a8643a', '#8c98a3', '#574534', '#c4b48c'][k % 9], rough=.5), .001)
    x, y, w, h = room('shop2', '#6a6254', .5)     # the grocer: tins, jars, boxes, bottles
    for row in range(5):
        yy = y + .1 + row * .35; box(x, x + w, yy - .025, yy, -.5, -.1, sh); a = x + .03
        while a < x + w - .12:
            t = q.randrange(4); k = q.randrange(3, 7); wd_ = q.uniform(.075, .11); hh = q.uniform(.13, .27)
            c = q.choice(['#9a3a31', '#d9cfae', '#3c5f78', '#55734d', '#c98d46', '#6b3a2a', '#cfd0cb', '#2d3440'])
            for i in range(k):
                if a > x + w - .12: break
                if t == 0: cyl(a + wd_ / 2, yy + .06, -.2, wd_ / 2, .12, P('tin' + c, col=c, rough=.35, mottle=.1)); box(a + .004, a + wd_ - .004, yy + .03, yy + .085, -.2 + wd_ / 2 - .004, -.2 + wd_ / 2 + .001, P('lab', col='#e2dac6', rough=.5), 0)
                elif t == 1: box(a, a + wd_ - .008, yy, yy + hh, -.4, -.16, P('tin' + c, col=c, rough=.35, mottle=.1)); print_(a + .008, yy + hh * .25, wd_ - .024, hh * .5, -.158, q.randrange(64), 0)
                elif t == 2: cyl(a + wd_ / 2, yy + .09, -.2, wd_ * .42, .18, P('bot' + c, col='#23392c' if i % 2 else '#4a2f1c', rough=.1)); cyl(a + wd_ / 2, yy + .22, -.2, wd_ * .15, .09, P('bot' + c, col='#23392c', rough=.1))
                else: cyl(a + wd_ / 2, yy + .07, -.2, wd_ * .46, .14, P('jar', col='#a87f4a', rough=.12, mottle=.4)); cyl(a + wd_ / 2, yy + .15, -.2, wd_ * .47, .025, P('lid', col='#b9b4a6', rough=.4))
                a += wd_
            a += q.uniform(.0, .05)
    x, y, w, h = room('shop3', '#5b3d2e', .7)     # the café / the barber: panelling, frames, a lamp, the bar
    box(x, x + w, y, y + .75, -.7, -.35, sh, .01); box(x, x + w, y + .75, y + .8, -.72, -.28, P('bar', col='#cfc6b4', rough=.2), .008)
    for k in range(6): box(x + .04 + k * w / 6, x - .04 + (k + 1) * w / 6, y + .1, y + .65, -.35, -.34, sh, .006)
    for k, (fx, fw, fh) in enumerate(((.12, .34, .42), (.6, .28, .3), (1.05, .36, .46), (1.55, .3, .34))): box(x + fx - .025, x + fx + fw + .025, y + 1.0 - .025, y + 1.0 + fh + .025, -.7, -.67, sh); print_(x + fx, y + 1.0, fw, fh, -.665, [11, 38, 6, 52][k], 0)
    for k in (.45, 1.45): cyl(x + k, y + h - .14, -.4, .16, .14, P('shade', col='#c9b48a', rough=.6), 'y', 24, .07); cyl(x + k, y + h - .03, -.4, .008, .1, metal)
    for k in range(9): cyl(x + .2 + k * .19, y + .85, -.42, .035, .1, P('cup', col='#dcd8cc', rough=.2))


# ---------------------------------------------------------------- the leaf atlas
def leafmesh(L, W, m, fold=.25, bend=.35, tip=1.0):
    """one leaf along +y: a folded, bent blade"""
    v, f = [], []; n = 5
    for i in range(n + 1):
        t = i / n; w = W * math.sin(math.pi * min(1, t ** .8 * .97 + .02)) ** .8 * (1 if tip == 1 else 1); y = L * t; z = -bend * L * t * t
        for s in (-1, 0, 1): v.append((s * w / 2, y, z + abs(s) * w * fold))
    for i in range(n):
        for s in (0, 1): a = i * 3 + s; f.append((a, a + 1, a + 4, a + 3))
    me = bpy.data.meshes.new('lf'); me.from_pydata(v, [], f); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True] * len(f)); return me


def place(me, p, dirv, roll, s=1.0):
    d = Vector(dirv).normalized(); up = Vector((0, 0, 1)); x = d.cross(up); x = x.normalized() if x.length > 1e-3 else Vector((1, 0, 0)); z = x.cross(d)
    M = Matrix((x, d, z)).transposed().to_4x4(); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o); o.matrix_world = Matrix.Translation(p) @ M @ Matrix.Rotation(roll, 4, 'Y') @ Matrix.Scale(s, 4); return o


def tube(pts, r0, r1, m, seg=7):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 2; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = r0 + (r1 - r0) * i / max(1, len(pts) - 1)
    cu.materials.append(m); o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o)


def cutouts():
    T = R.RL; q = random.Random(8)
    def greens(k, cs): return [P(f'{k}{i}', col=c, rough=.45 if k == 'fic' else .6, mottle=.22) for i, c in enumerate(cs)]
    twig = P('twig', col='#5b4c3a', rough=.9)
    fic = greens('fic', ['#33491f', '#3f5a26', '#4d6b2e', '#5c7a38', '#2c401d', '#6b8440']); shr = greens('shr', ['#46602f', '#587339', '#6c8646', '#3a5128']); pal = greens('pal', ['#5a6b35', '#6b7a3f', '#4b5c2d', '#837f4c'])
    bou = greens('bou', ['#8f2b4d', '#a2385c', '#742142', '#b04d6c']); ger = greens('ger', ['#a8322f', '#c0473d', '#8e2927'])
    def spray(n, mats, L, W, twigs, per, spread, droop=0.0, origin=(.5, .02), flowers=None, fk=0.0, len_=.9, dens=1.0):
        """twigs fanned from a foot, leaves along them, some shoots off the twigs"""
        x, y, w, h = T[n]; ms = [leafmesh(L, W, m) for m in mats]; fs = [leafmesh(.045, .036, m, .3, .2) for m in flowers or []]
        def shoot(p, a, ln, k, z):
            pts = []; v = Vector((math.cos(a), math.sin(a), 0)); c = Vector(p)
            for i in range(9): pts.append(tuple(c)); c = c + v * ln / 8; v = (v + Vector((q.uniform(-.12, .12), q.uniform(-.1, .1) - droop, q.uniform(-.1, .1)))).normalized()
            tube(pts, .007, .002, twig)
            for i in range(int(k * dens)):
                t = .08 + .92 * i / max(1, k * dens - 1); j = min(7, int(t * 8)); f = t * 8 - j; pp = Vector(pts[j]).lerp(Vector(pts[j + 1]), min(1, f)); s = -1 if i % 2 else 1
                aa = math.atan2(v.y, v.x) + s * q.uniform(.5, 1.25); d = (math.cos(aa), math.sin(aa), q.uniform(-.1, .75))
                e = L * 1.05
                if not (x + e * abs(d[0]) < pp.x < x + w - e * abs(d[0]) and y - .001 < pp.y < y + h - e): continue
                if fs and q.random() < fk:
                    for b in range(3): place(q.choice(fs), pp + Vector((q.uniform(-.02, .02), q.uniform(-.02, .02), .03)), (math.cos(b * 2.1 + i), math.sin(b * 2.1 + i), .4), q.uniform(-.5, .5), q.uniform(.85, 1.3))
                else: place(q.choice(ms), pp + Vector((0, 0, q.uniform(0, .05))), d, q.uniform(-.7, .7), q.uniform(.65, 1.1))
            return pts
        for i in range(twigs):
            a = math.pi / 2 + spread * ((i + .5) / twigs - .5) + q.uniform(-.1, .1); lim = min(h * len_, (w / 2) / max(.2, abs(math.cos(a))) * .98)
            pts = shoot((x + w * origin[0], y + h * origin[1], q.uniform(-.1, .1)), a, lim * q.uniform(.85, 1.0), per, 0)
            for j in (3, 5, 6): 
                for s in (-1, 1): shoot(pts[j], a + s * q.uniform(.5, .9), lim * .36, per * .45, 0)
    spray('ficusA', fic, .085, .042, 5, 22, 2.6); spray('ficusB', fic, .08, .04, 6, 20, 3.1, .02)
    spray('shrubA', shr, .075, .034, 6, 20, 2.4); spray('shrubB', shr + fic[2:4], .10, .032, 7, 18, 2.8)
    spray('bougA', shr, .055, .03, 6, 26, 2.9, .02, flowers=bou, fk=.5); spray('bougB', shr, .055, .03, 5, 30, 1.3, .0, (.5, .02), bou, .5)
    spray('gerA', shr, .05, .045, 7, 9, 2.6, flowers=ger, fk=.35, len_=.85); spray('gerB', shr, .05, .045, 7, 9, 2.6, flowers=bou, fk=.3, len_=.85); spray('fernA', pal[:3], .16, .022, 9, 12, 2.9, .06)
    spray('cypress', greens('cyp', ['#2f3f24', '#3a4c2b', '#465a33']), .06, .014, 9, 34, 1.5, len_=.96, dens=1.3)
    x, y, w, h = T['vine']; vm = [leafmesh(.06, .05, m) for m in shr + fic[2:4]]     # hangs from the top edge
    for i in range(6):
        c = Vector((x + w * (i + .7) / 6.4, y + h - .01, 0)); ln = h * q.uniform(.5, .97); pts = []
        for k in range(12): pts.append(tuple(c)); c = c + Vector((q.uniform(-.016, .016), -ln / 11.5, q.uniform(-.01, .01)))
        tube(pts, .005, .002, twig)
        for k in range(34): t = q.random() * 10.9; j = int(t); pp = Vector(pts[j]).lerp(Vector(pts[j + 1]), t - j); aa = -math.pi / 2 + q.uniform(-1.3, 1.3); d = (math.cos(aa), math.sin(aa), q.uniform(.1, .8));  (x + .055 < pp.x < x + w - .055 and pp.y > y + .06) and place(q.choice(vm), pp, d, q.uniform(-.5, .5), q.uniform(.7, 1.1))
    x, y, w, h = T['frond']; blades = [leafmesh(.30, .022, m, .4, .5) for m in pal]; tube([(x + w / 2, y + h * k / 10, 0) for k in range(11)], .013, .003, P('stem', col='#8a8350', rough=.7))
    for k in range(64):
        t = k / 64; s = math.sin(math.pi * (.12 + t * .84)) ** .6
        for sd in (-1, 1): aa = math.pi / 2 - sd * (1.15 - .75 * t) + q.uniform(-.07, .07); place(q.choice(blades), Vector((x + w / 2, y + .05 + (h - .22) * t, 0)), (math.cos(aa), math.sin(aa), q.uniform(-.05, .3)), q.uniform(-.6, .6), s * .95)
    iron = P('iron', col='#2b2d2f', rough=.5, wear=.2, under='#5a3720', dirt=.2); x, y, w, h = T['rail']   # 1 m of balcony rail, for the light level
    for k in range(9): cyl(x + (k + .5) * w / 9, y + h / 2, 0, .0085, h, iron)
    for yy in (.02, h - .02): box(x - .01, x + w + .01, y + yy - .018, y + yy + .018, -.015, .015, iron)
    x, y, w, h = T['grille']
    for k in range(9): cyl(x + (k + .5) * w / 9, y + h / 2, 0, .007, h, iron)
    for k in range(4): box(x, x + w, y + h * (k + .5) / 4 - .01, y + h * (k + .5) / 4 + .01, -.005, .012, iron)
    x, y, w, h = T['aerial']; al = P('alu', col='#8d9194', rough=.35, dirt=.2); cyl(x + w * .5, y + h / 2, 0, .013, h, al); cyl(x + w / 2, y + h * .86, 0, .011, w, al, 'x')
    for k in range(11): cyl(x + .03 + k * (w - .06) / 10, y + h * .86, 0, .008, .24 - k * .008, al)
    cyl(x + w / 2, y + h * .5, 0, .009, w * .6, al, 'x')
    for k in range(5): cyl(x + w * .22 + k * w * .14, y + h * .5, 0, .008, .3, al)
    x, y, w, h = T['bark']; plane(x - .01, x + w + .01, y - .01, y + h + .01, 0, P('bark', tex='tree_bark_03', metres=1.0, sat=.35, gain=1.25, col='#d9cdbb', rough=.95, bump=1.0, mottle=.2))


# ---------------------------------------------------------------- the photograph
def shoot(name, size, alpha):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 1; sc.cycles.use_adaptive_sampling = False
    sc.render.resolution_x = sc.render.resolution_y = PX; sc.render.film_transparent = True; sc.cycles.filter_width = 1.2
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = size; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); o.location = (size / 2, size / 2, 5); sc.camera = o
    w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .35
    vl = sc.view_layers[0]; vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_ambient_occlusion = True
    for n in ('rough', 'paint'): a = vl.aovs.add(); a.name = n; a.type = 'VALUE'
    sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear(); rl = nt.nodes.new('CompositorNodeRLayers'); fo = nt.nodes.new('CompositorNodeOutputFile'); fo.base_path = OUT + '/raw'; fo.format.file_format = 'OPEN_EXR'; fo.format.color_mode = 'RGBA'; fo.format.color_depth = '16'; fo.file_slots.clear()
    comp = nt.nodes.new('CompositorNodeComposite'); nt.links.new(rl.outputs['Image'], comp.inputs[0])
    for n, s in (('dif', 'DiffCol'), ('nor', 'Normal'), ('ao', 'AO'), ('alp', 'Alpha'), ('rough', 'rough'), ('paint', 'paint')): fo.file_slots.new(f'{name}-{n}-'); nt.links.new(rl.outputs[s], fo.inputs[f'{name}-{n}-'])
    sc.frame_set(1); sc.render.filepath = OUT + '/raw/full.png'; bpy.ops.render.render(write_still=False)
    def rd(n):
        i = bpy.data.images.load(f'{OUT}/raw/{name}-{n}-0001.exr'); i.colorspace_settings.name = 'Non-Color'; a = np.empty(PX * PX * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(PX, PX, 4)
    dif, nor, ao, al, ro, pa = (rd(n) for n in ('dif', 'nor', 'ao', 'alp', 'rough', 'paint')); a = al[..., 0]; k = np.maximum(a, 1e-3)[..., None]
    c = dif[..., :3] / k; occ = np.clip(ao[..., :1] / k, 0, 1); c = c * (.25 + .75 * occ) if not alpha else c * (.45 + .55 * occ)
    n = nor[..., :3] / k; l = np.linalg.norm(n, axis=2, keepdims=True); n = np.where(l > .1, n / np.maximum(l, 1e-3), [0, 0, 1])
    if alpha:   # leaves face either way: the relief is the side that is seen; colour bleeds past the edge so no mip shows black
        n = np.where(n[..., 2:] < 0, -n, n); c = bleed(c, a)
    s = np.clip(c, 0, 1); s = np.where(s <= .0031308, s * 12.92, 1.055 * np.maximum(s, 1e-9) ** (1 / 2.4) - .055)
    put(f'{name}-col', np.dstack([s, a if alpha else np.ones_like(a)])); put(f'{name}-nr', np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.clip(ro[..., 0] / k[..., 0], 0, 1), np.ones_like(a)]))
    if not alpha: put(f'{name}-paint', np.dstack([np.clip(pa[..., 0], 0, 1)] * 3 + [np.ones_like(a)]))


def bleed(c, a):
    m = (a > .5).astype(np.float32); acc, w = c * m[..., None], m.copy(); out = c.copy(); done = m > 0; r = 1
    while r < 256:
        acc = acc + np.roll(acc, r, 0) + np.roll(acc, -r, 0) + np.roll(acc, r, 1) + np.roll(acc, -r, 1); w = w + np.roll(w, r, 0) + np.roll(w, -r, 0) + np.roll(w, r, 1) + np.roll(w, -r, 1)
        new = (~done) & (w > 0); out[new] = (acc / np.maximum(w, 1e-6)[..., None])[new]; done |= new; r *= 2
    return out


def put(n, a):
    i = bpy.data.images.new(n, PX, PX, alpha=True, float_buffer=False); i.colorspace_settings.name = 'Non-Color' if '-col' not in n else 'sRGB'; i.alpha_mode = 'STRAIGHT' if False else 'CHANNEL_PACKED'
    i.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel()); i.filepath_raw = f'{OUT}/{n}.png'; i.file_format = 'PNG'; i.save(); print('wrote', n, flush=True)


for what, size, build, alpha in (('trim', R.SIZE, trim, False), ('leaf', R.LEAF, cutouts, True)):
    if ONLY and what != ONLY: continue
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
    if bpy.context.scene.world is None: pass
    build(); print(what, len(bpy.data.objects), 'objects', flush=True); shoot(what, size, alpha)
