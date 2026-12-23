"""LIFE · the family's flat as one Blender set (rule life-visual-target §1; THE WORKER's plates living.webp, bedroom90.webp,
kitchen.webp): the living room, his room and the kitchen of a Tel Aviv block, walls and ceiling whole, as the game's close
chase camera sees them (rule life-one-camera-everywhere: the flat keeps its walls and its ceiling).

  blender -b --factory-startup --python scripts/life/blender/rooms/home_set.py -- --assets <dir> --props <dir> \
      --out /tmp/home.png [--view living|room|kitchen|chase-living|chase-room|chase-kitchen] [--samples 96] [--size 1600x900]
      [--export 1 --bake 2048]

--props holds the game's own rebuilt pieces (public/life/props) unpacked by unpack_props.mjs; --assets the CC0 sources.
The frame is the flat kit's (flat.py): the front door's sill at the origin, the facade along x = 0, the rooms toward −x,
the plan's z as −y (lib/life/hood/places/home.ts → homePlan; HOME.deep 9.5, hall 2.8, ceiling 2.9). Every piece of
furniture stands on a block the plan already has, so nothing he walks into moves.

The plates, read: terrazzo (balatot) floors, plaster walls gone grey with damp and peeling in patches, a wooden front
door, the sofa under the big window with a crocheted throw, the television in its teak cabinet, a standing fan, the
kitchen's painted dado and square cement tiles, the old fridge, the table with its checked cloth, the bare bulb; his room
red with the club, posters edge to edge over the bed, a shelf of cassettes, a scarf on the door.
"""
import glob
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from setkit import *  # noqa: E402,F401,F403
import setkit  # noqa: E402

PROPS = O.get('props', '/tmp/props')
HERO = O.get('hero', '/tmp/hero')
X0, X1, XH, CEIL, T = 0.0, -9.5, -2.8, 2.9, 0.14
CUT = 0.0  # every wall is whole (the chase camera films inside the rooms)


def Y(z):
    return -z


# ------------------------------------------------------------------ materials
def plaster(name, base, stain, peel_under, rough=0.9, peel=0.5, dado=None):
    """old plaster: a cloud of damp (darker, a little green-grey) over the paint, the paint gone in patches where the
    grey render shows through, a lip of relief round each patch; `dado` (height, colour) paints the wall's foot"""
    m = mat(name, base, rough)
    t = m.node_tree
    N, Lk = t.nodes, t.links
    bsdf = N['Principled BSDF']
    tc = N.new('ShaderNodeNewGeometry')  # world position: the merged groups keep their pattern in the bake

    def noise(scale, detail=5, r=0.6):
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = scale, detail, r
        Lk.new(tc.outputs['Position'], n.inputs['Vector'])
        return n

    def ramp(fac, a, b, p0, p1):
        r = N.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = p0, p1
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*lin(a), 1), (*lin(b), 1)
        Lk.new(fac, r.inputs['Fac'])
        return r

    def mix(a, b, fac):
        x = N.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        Lk.new(fac, x.inputs['Factor'])
        Lk.new(a, x.inputs[6])
        Lk.new(b, x.inputs[7])
        return x.outputs[2]

    paint = (base if not dado else None)
    col = ramp(noise(0.9, 6).outputs['Fac'], stain, base, 0.32, 0.62).outputs['Color']
    if dado:
        sep = N.new('ShaderNodeSeparateXYZ')
        Lk.new(tc.outputs['Position'], sep.inputs[0])
        lt = N.new('ShaderNodeMath')
        lt.operation, lt.inputs[1].default_value = 'LESS_THAN', dado[0]
        Lk.new(sep.outputs['Z'], lt.inputs[0])
        dcol = ramp(noise(1.3, 5).outputs['Fac'], tuple(c * 0.8 for c in dado[1]), dado[1], 0.3, 0.65).outputs['Color']
        col = mix(col, dcol, lt.outputs[0])
    pn = noise(1.6, 8, 0.7)
    holes = ramp(pn.outputs['Fac'], (0, 0, 0), (1, 1, 1), 0.5 + 0.2 * (1 - peel), 0.52 + 0.2 * (1 - peel))
    under = ramp(noise(25, 3).outputs['Fac'], tuple(c * 0.85 for c in peel_under), peel_under, 0.3, 0.7).outputs['Color']
    col = mix(col, under, holes.outputs['Color'])
    fine = ramp(noise(60, 2).outputs['Fac'], (0.9, 0.9, 0.9), (1, 1, 1), 0.3, 0.7).outputs['Color']
    mm = N.new('ShaderNodeMix')
    mm.data_type, mm.blend_type = 'RGBA', 'MULTIPLY'
    mm.inputs['Factor'].default_value = 1
    Lk.new(col, mm.inputs[6])
    Lk.new(fine, mm.inputs[7])
    Lk.new(mm.outputs[2], bsdf.inputs['Base Color'])
    bp = N.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = 0.6, 0.003
    Lk.new(holes.outputs['Color'], bp.inputs['Height'])
    Lk.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def terrazzo(name, matrix, chips, scale=90.0, rough=0.35):
    """balatot: a grey cement matrix full of stone chips (voronoi cells, each its own stone), ground and sealed"""
    m = mat(name, matrix, rough)
    t = m.node_tree
    N, Lk = t.nodes, t.links
    tc = N.new('ShaderNodeNewGeometry')  # world position: the merged groups keep their pattern in the bake
    vr = N.new('ShaderNodeTexVoronoi')
    vr.inputs['Scale'].default_value = scale
    vr.inputs['Randomness'].default_value = 1.0
    Lk.new(tc.outputs['Position'], vr.inputs['Vector'])
    # the chip's colour from its cell's random colour, through a ramp of the stones
    sep = N.new('ShaderNodeSeparateColor')
    Lk.new(vr.outputs['Color'], sep.inputs[0])
    rp = N.new('ShaderNodeValToRGB')
    rp.color_ramp.interpolation = 'CONSTANT'
    els = rp.color_ramp.elements
    els[0].color = (*lin(chips[0]), 1)
    for k, c in enumerate(chips[1:], 1):
        e = els.new(k / len(chips))
        e.color = (*lin(c), 1)
    Lk.new(sep.outputs[0], rp.inputs['Fac'])
    # where a cell is a chip and where the matrix shows: the distance to the cell's edge
    ed = N.new('ShaderNodeTexVoronoi')
    ed.feature, ed.inputs['Scale'].default_value = 'DISTANCE_TO_EDGE', scale
    Lk.new(tc.outputs['Position'], ed.inputs['Vector'])
    gate = N.new('ShaderNodeMath')
    gate.operation, gate.inputs[1].default_value = 'GREATER_THAN', 0.16
    Lk.new(ed.outputs['Distance'], gate.inputs[0])
    x = N.new('ShaderNodeMix')
    x.data_type = 'RGBA'
    Lk.new(gate.outputs[0], x.inputs['Factor'])
    x.inputs[6].default_value = (*lin(matrix), 1)
    Lk.new(rp.outputs['Color'], x.inputs[7])
    # the tiles' joints (20 cm squares) and a worn, uneven sheen
    sxyz = N.new('ShaderNodeSeparateXYZ')
    Lk.new(tc.outputs['Position'], sxyz.inputs[0])
    lines = []
    for ax in ('X', 'Y'):
        pp = N.new('ShaderNodeMath')
        pp.operation, pp.inputs[1].default_value = 'PINGPONG', 0.1
        Lk.new(sxyz.outputs[ax], pp.inputs[0])
        lt = N.new('ShaderNodeMath')
        lt.operation, lt.inputs[1].default_value = 'LESS_THAN', 0.0012
        Lk.new(pp.outputs[0], lt.inputs[0])
        lines.append(lt.outputs[0])
    mx = N.new('ShaderNodeMath')
    mx.operation = 'MAXIMUM'
    Lk.new(lines[0], mx.inputs[0])
    Lk.new(lines[1], mx.inputs[1])
    j = N.new('ShaderNodeMix')
    j.data_type = 'RGBA'
    Lk.new(mx.outputs[0], j.inputs['Factor'])
    Lk.new(x.outputs[2], j.inputs[6])
    j.inputs[7].default_value = (*lin(tuple(c * 0.7 for c in matrix)), 1)
    Lk.new(j.outputs[2], t.nodes['Principled BSDF'].inputs['Base Color'])
    nz = N.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 0.7
    Lk.new(tc.outputs['Position'], nz.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange')
    Lk.new(nz.outputs['Fac'], mr.inputs[0])
    mr.inputs[3].default_value, mr.inputs[4].default_value = rough - 0.12, rough + 0.18
    Lk.new(mr.outputs[0], t.nodes['Principled BSDF'].inputs['Roughness'])
    return m


def cement_tiles(name, a, b, size=0.25, rough=0.4):
    """the kitchen's cement tiles: plain squares, a small grey diamond where four corners meet, worn"""
    m = mat(name, a, rough)
    t = m.node_tree
    N, Lk = t.nodes, t.links
    tc = N.new('ShaderNodeNewGeometry')  # world position: the merged groups keep their pattern in the bake
    mp = N.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / size, 1 / size, 1 / size)
    Lk.new(tc.outputs['Position'], mp.inputs['Vector'])
    sep = N.new('ShaderNodeSeparateXYZ')
    Lk.new(mp.outputs[0], sep.inputs[0])
    fr = []
    for ax in ('X', 'Y'):
        f = N.new('ShaderNodeMath')
        f.operation = 'PINGPONG'
        f.inputs[1].default_value = 0.5
        Lk.new(sep.outputs[ax], f.inputs[0])
        fr.append(f)
    add = N.new('ShaderNodeMath')
    add.operation = 'ADD'
    Lk.new(fr[0].outputs[0], add.inputs[0])
    Lk.new(fr[1].outputs[0], add.inputs[1])
    dia = N.new('ShaderNodeMath')
    dia.operation, dia.inputs[1].default_value = 'LESS_THAN', 0.16
    Lk.new(add.outputs[0], dia.inputs[0])
    mn = N.new('ShaderNodeMath')
    mn.operation = 'MINIMUM'
    Lk.new(fr[0].outputs[0], mn.inputs[0])
    Lk.new(fr[1].outputs[0], mn.inputs[1])
    gr = N.new('ShaderNodeMath')
    gr.operation, gr.inputs[1].default_value = 'LESS_THAN', 0.012
    Lk.new(mn.outputs[0], gr.inputs[0])
    x = N.new('ShaderNodeMix')
    x.data_type = 'RGBA'
    Lk.new(dia.outputs[0], x.inputs['Factor'])
    x.inputs[6].default_value = (*lin(a), 1)
    x.inputs[7].default_value = (*lin(b), 1)
    g = N.new('ShaderNodeMix')
    g.data_type = 'RGBA'
    Lk.new(gr.outputs[0], g.inputs['Factor'])
    Lk.new(x.outputs[2], g.inputs[6])
    g.inputs[7].default_value = (*lin(tuple(c * 0.6 for c in a)), 1)
    nz = N.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 1.2
    Lk.new(tc.outputs['Position'], nz.inputs['Vector'])
    wear = N.new('ShaderNodeValToRGB')
    wear.color_ramp.elements[0].color, wear.color_ramp.elements[1].color = (*lin((0.8, 0.79, 0.76)), 1), (1, 1, 1, 1)
    Lk.new(nz.outputs['Fac'], wear.inputs['Fac'])
    mm = N.new('ShaderNodeMix')
    mm.data_type, mm.blend_type = 'RGBA', 'MULTIPLY'
    mm.inputs['Factor'].default_value = 1
    Lk.new(g.outputs[2], mm.inputs[6])
    Lk.new(wear.outputs['Color'], mm.inputs[7])
    Lk.new(mm.outputs[2], t.nodes['Principled BSDF'].inputs['Base Color'])
    bp = N.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value, bp.invert = 0.4, 0.002, True
    Lk.new(gr.outputs[0], bp.inputs['Height'])
    Lk.new(bp.outputs['Normal'], t.nodes['Principled BSDF'].inputs['Normal'])
    return m


plaster('wall.living', (0.86, 0.83, 0.77), (0.81, 0.78, 0.72), (0.7, 0.66, 0.58), peel=-1.0)
plaster('wall.room', (0.85, 0.82, 0.77), (0.8, 0.77, 0.72), (0.7, 0.66, 0.58), peel=-1.0)
plaster('wall.kitchen', (0.9, 0.88, 0.83), (0.85, 0.83, 0.78), (0.7, 0.68, 0.62), peel=-1.0, dado=(1.45, (0.5, 0.63, 0.68)))
plaster('wall.hall', (0.85, 0.82, 0.76), (0.8, 0.77, 0.71), (0.7, 0.66, 0.58), peel=-1.0)
plaster('ceiling', (0.92, 0.9, 0.85), (0.88, 0.86, 0.8), (0.8, 0.78, 0.74), peel=-1.0)
terrazzo('floor.terrazzo', (0.7, 0.67, 0.62), [(0.92, 0.9, 0.86), (0.3, 0.29, 0.28), (0.6, 0.56, 0.5), (0.5, 0.36, 0.3), (0.78, 0.75, 0.7), (0.22, 0.22, 0.24)], scale=95, rough=0.42)
cement_tiles('floor.kitchen', (0.86, 0.85, 0.82), (0.55, 0.55, 0.54))
mat('frame', (0.14, 0.11, 0.09), 0.5)
mat('whitewall', (0.92, 0.9, 0.86), 0.8)
mat('door.wood', (0.36, 0.22, 0.13), 0.55)
mat('paint.white', (0.86, 0.85, 0.8), 0.4)
mat('alu', (0.8, 0.81, 0.82), 0.35, metal=1.0)
mat('steel', (0.72, 0.72, 0.72), 0.3, metal=1.0)
mat('brass', (0.72, 0.56, 0.3), 0.3, metal=1.0)
mat('glass', (0.92, 0.95, 0.97), 0.03, alpha=0.1)
mat('sky', (0.95, 0.96, 0.98), 0.9, emit=(1.0, 0.98, 0.94), emit_k=2.5)
mat('blind', (0.78, 0.76, 0.7), 0.6)
mat('sheer', (0.9, 0.87, 0.8), 0.9, alpha=0.6)
mat('enamel', (0.88, 0.86, 0.8), 0.25)
mat('enamel.blue', (0.52, 0.6, 0.62), 0.45)
mat('rubber', (0.04, 0.04, 0.04), 0.6)
mat('bulb', (1, 0.95, 0.85), 0.3, emit=(1, 0.86, 0.62), emit_k=8)
cotton('c.red', RED)
cotton('c.white', WHITE)
cotton('c.crochet', (0.8, 0.74, 0.62))
stripes_mat('cloth.check', (0.62, 0.18, 0.16), (0.9, 0.87, 0.8), 0.04)
WALL = {'living': MATS['wall.living'], 'room': MATS['wall.room'], 'kitchen': MATS['wall.kitchen'], 'hall': MATS['wall.hall']}


# ------------------------------------------------------------------ the game's own pieces
def prop(pid, x, y, yaw, size=None, scale=None, z=0.0, name=None):
    """a rebuilt game prop (public/life/props) on the floor at (x, y), its front turned along `yaw` (0: toward −y);
    `size` (w, d, h) fits it non-uniformly to the plan's block, `scale` uniformly"""
    if pid.startswith('ph:'):  # a Poly Haven model (CC0) fetched by scripts/life/studio/fetch.py into --hero
        pid = pid[3:]
        f = os.path.join(HERO, pid, pid + '_1k.gltf')
    else:
        f = os.path.join(PROPS, pid + '.glb')
    if not os.path.exists(f):
        raise SystemExit(f'missing prop {pid} in {PROPS}')
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    for o in new:
        if o.name not in COL.objects:
            try:
                COL.objects.link(o)
            except RuntimeError:
                pass
    bpy.context.view_layer.update()
    mn, mx = [1e9] * 3, [-1e9] * 3
    for o in meshes:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            for i in range(3):
                mn[i], mx[i] = min(mn[i], w[i]), max(mx[i], w[i])
    dims = [mx[i] - mn[i] for i in range(3)]
    s = (size[0] / dims[0], size[1] / dims[1], size[2] / dims[2]) if size else (scale or 1.0,) * 3
    root = bpy.data.objects.new(name or f'prop.{pid}', None)
    COL.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
            o.location -= Vector(((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, mn[2]))
    root.scale = s
    root.rotation_euler = (0, 0, yaw)
    root.location = (x, y, z)
    for o in meshes:
        o.name = (name or f'prop.{pid}') + '.' + o.name
    return root


# ------------------------------------------------------------------ the shell
def wall(name, x0, x1, y0, y1, m, z0=0.0, z1=CEIL, holes=()):
    """a wall as boxes round its holes (each hole (along0, along1, z0, z1) along its long side)"""
    along_x = (x1 - x0) > (y1 - y0)
    a0, a1 = (x0, x1) if along_x else (y0, y1)
    cuts = sorted(holes)
    pos = a0
    pieces = []
    for (h0, h1, hz0, hz1) in cuts:
        if h0 > pos:
            pieces.append((pos, h0, z0, z1))
        if hz0 > z0:
            pieces.append((h0, h1, z0, hz0))
        if hz1 < z1:
            pieces.append((h0, h1, hz1, z1))
        pos = h1
    if pos < a1:
        pieces.append((pos, a1, z0, z1))
    for k, (p0, p1, q0, q1) in enumerate(pieces):
        if along_x:
            box(f'{name}.{k}', p0, p1, y0, y1, q0, q1, m)
        else:
            box(f'{name}.{k}', x0, x1, p0, p1, q0, q1, m)


R = {'hall': (XH, X0, Y(1.1), Y(-1.1)), 'living': (X1, XH, Y(3.2), Y(-3.0)), 'kitchen': (X1, XH, Y(6.6), Y(3.2)), 'room': (X1, XH, Y(-3.0), Y(-6.6))}
for k, (x0, x1, y0, y1) in R.items():
    fm = MATS['floor.kitchen'] if k == 'kitchen' else MATS['floor.terrazzo']
    box(f'floor.{k}', x0, x1, y0, y1, -0.05, 0, fm)
box('ceiling', X1 - T, X0, Y(6.6) - T, Y(-6.6) + T, CEIL, CEIL + 0.06, MATS['ceiling'])
# windows on the back wall (x = X1), each room's in its middle: (centre y, half width, sill, head)
WINS = {'living': (Y(0.1), 0.95, 0.85, 2.3), 'room': (Y(-4.8), 0.6, 1.0, 2.15), 'kitchen': (Y(4.9), 0.55, 1.1, 2.1)}
# the back wall: one per room, its own paint, the window cut out
for k in ('kitchen', 'living', 'room'):
    _, _, y0, y1 = R[k]
    c, hw, s0, s1 = WINS[k]
    wall(f'wall.back.{k}', X1 - T, X1, y0, y1, WALL[k], holes=[(c - hw, c + hw, s0, s1)])
# the far walls of the kitchen (y = −6.6) and his room (y = +6.6), the side toward the hall (x = XH) with its openings
wall('wall.kfar', X1 - T, XH + T, Y(6.6) - T, Y(6.6), WALL['kitchen'])
wall('wall.rfar', X1 - T, XH + T, Y(-6.6), Y(-6.6) + T, WALL['room'])
wall('wall.xh.k', XH, XH + T, Y(6.6), Y(3.2), WALL['kitchen'])
wall('wall.xh.l', XH, XH + T, Y(3.2), Y(1.1), WALL['living'])
wall('wall.xh.l2', XH, XH + T, Y(-1.1), Y(-3.0), WALL['living'])
wall('wall.xh.r', XH, XH + T, Y(-3.0), Y(-6.6), WALL['room'])
# the hall: its two side walls and the facade with the front door (1.2 m, the plan's door at z = 0)
wall('wall.hall.a', XH, X0, Y(1.1), Y(1.1) + T, WALL['hall'])
wall('wall.hall.b', XH, X0, Y(-1.1) - T, Y(-1.1), WALL['hall'])
wall('wall.facade', X0 - T, X0, Y(1.1), Y(-1.1), WALL['hall'], holes=[(-0.5, 0.5, 0, 2.1)])
# the wall between the living room and his room, with his doorway (plan z −3.1 … −2.9, the gap x −5.1 … −3.9)
wall('wall.part', X1, XH, Y(-2.9), Y(-3.1), WALL['living'], holes=[(XH - 2.3, XH - 1.1, 0, 2.05)])
# over the breakfast counter between the living room and the kitchen: the header over the whole opening
box('wall.counter.head', X1, XH, Y(3.25), Y(3.15), 2.1, CEIL, WALL['living'])
# skirting: a terrazzo strip 8 cm high round every room
for k, (x0, x1, y0, y1) in R.items():
    if k == 'hall':
        continue
    box(f'skirt.{k}.b', x0, x0 + 0.012, y0, y1, 0, 0.08, MATS['floor.terrazzo'])
    box(f'skirt.{k}.s0', x0, x1, y0, y0 + 0.012, 0, 0.08, MATS['floor.terrazzo'])
    box(f'skirt.{k}.s1', x0, x1, y1 - 0.012, y1, 0, 0.08, MATS['floor.terrazzo'])


# ------------------------------------------------------------------ windows: aluminium sliders, the trisol, sheers
def window(k):
    c, hw, s0, s1 = WINS[k]
    x = X1 - T / 2
    box(f'win.sill.{k}', X1 - 0.02, X1 + 0.06, c - hw - 0.05, c + hw + 0.05, s0 - 0.03, s0, MATS['enamel'], bevel=0.004)  # marble
    for yy in (c - hw, c, c + hw - 0.04):
        box(f'win.mull.{k}.{yy}', x - 0.03, x + 0.03, yy, yy + 0.04, s0, s1, MATS['alu'])
    for zz in (s0, s1 - 0.04):
        box(f'win.rail.{k}.{zz}', x - 0.03, x + 0.03, c - hw, c + hw, zz, zz + 0.04, MATS['alu'])
    g = box(f'win.glass.{k}', x - 0.005, x + 0.005, c - hw, c + hw, s0, s1, MATS['glass'])
    g.visible_shadow = False
    # the trisol behind the glass, two-thirds down: slats 5 cm with the light between them, the sky above
    zt = s0 + 0.02
    z = s1 - 0.02
    while z > zt:
        box(f'win.slat.{k}.{z:.2f}', X1 - T - 0.08, X1 - T - 0.06, c - hw, c + hw, z - 0.045, z, MATS['blind'])
        z -= 0.085
    box(f'win.box.{k}', X1 - T - 0.12, X1 - T - 0.02, c - hw - 0.05, c + hw + 0.05, s1, s1 + 0.15, MATS['paint.white'])
    # sheer curtains either side, on a rod, gathered in folds
    cyl(f'win.rod.{k}', (X1 + 0.08, c, s1 + 0.12), 0.01, 2 * hw + 0.6, MATS['brass'], rot=(math.pi / 2, 0, 0), seg=8)
    for sd in (-1, 1):
        bm = bmesh.new()
        nx, nz = 26, 10
        w = 0.42
        vs = [[bm.verts.new((0.03 * math.sin(i / nx * 9 * math.pi), sd * w * i / nx, -(s1 + 0.1) * j / nz)) for j in range(nz + 1)] for i in range(nx + 1)]
        for i in range(nx):
            for j in range(nz):
                bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
        ob = mesh_from(bm, f'curtain.{k}.{sd}', MATS['sheer'], (X1 + 0.1, c + sd * (hw + 0.28) - sd * w, s1 + 0.1), smooth=True)
        ob.visible_shadow = True


for k in WINS:
    window(k)

# door frames (painted wood) and doors: his room's, the front door (wood, brass lock, spy hole)
def frame(name, x0, x1, y0, y1, h, along_x):
    if along_x:
        box(name + '.l', x0 - 0.07, x0, y0 - 0.02, y1 + 0.02, 0, h + 0.07, MATS['paint.white'])
        box(name + '.r', x1, x1 + 0.07, y0 - 0.02, y1 + 0.02, 0, h + 0.07, MATS['paint.white'])
        box(name + '.h', x0 - 0.07, x1 + 0.07, y0 - 0.02, y1 + 0.02, h, h + 0.07, MATS['paint.white'])
    else:
        box(name + '.l', x0 - 0.02, x1 + 0.02, y0 - 0.07, y0, 0, h + 0.07, MATS['paint.white'])
        box(name + '.r', x0 - 0.02, x1 + 0.02, y1, y1 + 0.07, 0, h + 0.07, MATS['paint.white'])
        box(name + '.h', x0 - 0.02, x1 + 0.02, y0 - 0.07, y1 + 0.07, h, h + 0.07, MATS['paint.white'])


frame('frame.room', XH - 2.3, XH - 1.1, Y(-2.9), Y(-3.1), 2.05, True)
# his doorway stands open
frame('frame.front', X0 - T, X0, -0.5, 0.5, 2.1, False)
box('door.front', X0 - T + 0.02, X0 - 0.02, -0.48, 0.48, 0.0, 2.08, MATS['door.wood'], bevel=0.006)
for zz in (0.35, 1.2):  # the front door's panels
    box(f'door.front.panel.{zz}', X0 - T - 0.004, X0 - T + 0.02, -0.36, 0.36, zz, zz + 0.62, MATS['door.wood'], bevel=0.01)
cyl('door.front.knob', (X0 - T - 0.04, 0.38, 1.0), 0.025, 0.06, MATS['brass'], rot=(0, math.pi / 2, 0), seg=14)
box('door.front.lock', X0 - T - 0.02, X0 - T, 0.34, 0.42, 1.08, 1.24, MATS['brass'])
cyl('door.front.spy', (X0 - T - 0.01, 0.0, 1.55), 0.012, 0.02, MATS['brass'], rot=(0, math.pi / 2, 0), seg=10)
# the hall's opening into the living room: a frame
frame('frame.hall', XH, XH + T, Y(1.1), Y(-1.1), 2.1, False)


# ------------------------------------------------------------------ the living room (plate: living.webp)
prop('sofa', X1 + 0.6, Y(-0.9), math.pi / 2, size=(2.4, 0.88, 0.86))                     # plan 'sofa': under the window
throw = cotton('c.crochet', (0.8, 0.74, 0.62))
box('sofa.throw', X1 + 0.18, X1 + 0.45, Y(-0.9) - 1.0, Y(-0.9) + 1.0, 0.78, 0.82, throw, bevel=0.02)       # over its back
prop('pillows', X1 + 0.55, Y(-0.9) + 0.7, math.pi / 2, scale=0.55, z=0.42)  # the street end: the window end is TUL's (pets.ts catSpot)
prop('dresser', X1 + 0.42, Y(1.9), math.pi / 2, size=(1.3, 0.55, 0.9))                    # plan 'sideboard'
prop('vase', X1 + 0.35, Y(1.6), 0, scale=0.8, z=0.9)
prop('tea-set', X1 + 0.4, Y(2.2), math.pi / 2, scale=0.45, z=0.9)
prop('dining-table', X1 + 3.4, Y(-0.05), 0.0, size=(1.6, 1.1, 0.74))                      # plan 'table'


def shade_lamp(name, x, y, z, r=0.22, cloth=(0.88, 0.8, 0.68)):
    """the 1980s ceiling light: a cord, a ceiling rose and a pleated fabric shade, warm through the cloth"""
    cyl(name + '.rose', (x, y, CEIL - 0.015), 0.06, 0.03, MATS['enamel'], seg=16)
    cyl(name + '.cord', (x, y, (CEIL + z) / 2 + 0.1), 0.004, CEIL - z - 0.2, MATS['frame'], seg=6)
    m = mat(name + '.cloth', cloth, 0.9, emit=(1.0, 0.82, 0.6), emit_k=0.6)
    sh = cyl(name + '.shade', (x, y, z), r, 0.24, m, seg=28, r2=r * 0.55)
    sh.modifiers.new('cloth', 'SOLIDIFY').thickness = 0.004
    sh.visible_shadow = False


def fan(name, x, y, yaw):
    """the standing fan of the plates: a weighted round foot, a chrome stem, a caged head turned to the room"""
    cyl(name + '.foot', (x, y, 0.02), 0.17, 0.04, MATS['enamel'], seg=24)
    cyl(name + '.stem', (x, y, 0.62), 0.012, 1.2, MATS['steel'], seg=10)
    h = cyl(name + '.motor', (x, y, 1.25), 0.06, 0.12, MATS['enamel'], seg=18)
    h.rotation_euler = (math.pi / 2, 0, yaw)
    cage = mat('fan.cage', (0.75, 0.76, 0.78), 0.35, metal=1.0, alpha=0.35)
    for dz in (-0.13, -0.05):  # the cage's front and back, a fine chrome grille seen as a veil
        c = cyl(f'{name}.cage.{dz}', (0, 0, 0), 0.2, 0.004, cage, seg=40)
        c.parent = h
        c.location = (0, 0, dz)
    for k in range(3):
        b = box(f'{name}.blade.{k}', -0.025, 0.025, 0, 0.17, -0.002, 0.002, mat('fan.blade', (0.75, 0.78, 0.8), 0.4))
        b.parent = h
        b.location = (0, 0, -0.08)
        b.rotation_euler = (0, 0.25, 2 * math.pi * k / 3)


fan('fan.living', X1 + 0.32, Y(0.85), math.radians(60))
# on the walls: two small frames either side of the window, the club's pennant on his wall, a clock, the ceiling lamp
PH = [os.path.join(REPO, 'public/brand/magazine/photos', f) for f in ('father-son.webp', 'fans-group.webp', 'fan-fist.webp')]
framed('pic.l.0', X1 + 0.02, Y(-1.5), 1.75, 0.3, 0.38, PH[0], math.pi / 2)
framed('pic.l.1', X1 + 0.02, Y(1.7), 1.7, 0.28, 0.36, PH[1], math.pi / 2)
pen = img_mat('pennant', os.path.join(REPO, 'public/club-kits/hapoel-tel-aviv/crests/keter-red.png'), alpha=True, rough=0.8)
pb = bmesh.new()
pv = [pb.verts.new(p) for p in ((-0.32, 0, 0.11), (0.32, 0, 0.0), (-0.32, 0, -0.11))]
pb.faces.new(pv)
pen_m = cotton('c.pennant', RED)
mesh_from(pb, 'pennant.living', pen_m, (X1 + 2.0, Y(-2.88), 2.05))
plane('pennant.crest', 0.14, 0.14, pen, (X1 + 1.82, Y(-2.875), 2.05), (math.pi / 2, 0, 0))
prop('wall-clock-phone', XH - 0.03, Y(2.1), -math.pi / 2, scale=0.8, z=1.6)
shade_lamp('lamp.living', (X1 + XH) / 2, Y(0.1), CEIL - 0.85)


# ------------------------------------------------------------------ his room (plate: bedroom90.webp)
prop('nightstand-classic', X1 + 2.45, Y(-6.25), 0, size=(0.45, 0.38, 0.6))
prop('desk-lamp', X1 + 2.45, Y(-6.3), math.pi, scale=0.55, z=0.6)
fan('fan.room', X1 + 0.35, Y(-5.0) + 0.05, math.radians(-40))
# the shelf over the bed with his cassettes and the radio, posters and cuttings edge to edge on the far wall
box('shelf.room', X1 + 0.15, X1 + 2.3, Y(-6.6) - 0.22, Y(-6.6), 1.72, 1.75, MATS['door.wood'])
for k in range(22):
    x = X1 + 0.25 + k * 0.045
    box(f'cassette.{k}', x, x + 0.016, Y(-6.6) - 0.2, Y(-6.6) - 0.09, 1.75, 1.86, mat(f'cas.{k % 4}', [(0.1, 0.1, 0.1), (0.75, 0.1, 0.12), (0.85, 0.85, 0.82), (0.2, 0.25, 0.4)][k % 4], 0.4))
prop('boombox', X1 + 1.75, Y(-6.6) - 0.12, 0, scale=0.6, z=1.75)
STK = sorted(glob.glob(os.path.join(REPO, 'public/album/stickers/hapoel-tel-aviv/*.webp')))
POST = PH + [os.path.join(REPO, 'public/share/v3/art/terrace-crowd.webp')]
rr = rnd
for k in range(26):  # posters and cuttings from the bed to the ceiling, uneven, overlapping, round the shelf
    x = X1 + 0.25 + (k % 9) * 0.31 + rr.uniform(-0.07, 0.07)
    z = [0.95, 1.35, 2.15, 2.55][k // 9 if k < 18 else 3] + rr.uniform(-0.08, 0.08)
    if 1.6 < z < 1.95:
        z += 0.4
    f = POST[k % len(POST)] if k % 3 == 0 else STK[(k * 5) % len(STK)]
    w = rr.uniform(0.24, 0.36)
    p = plane(f'poster.room.{k}', w, w * 1.3, img_mat('pst.' + os.path.basename(f), f, rough=0.6), (x, Y(-6.6) - 0.004 - k * 0.0004, z),
              (math.pi / 2, rr.uniform(-0.14, 0.14), 0))
for k in range(8):  # and on the back wall by the window
    f = STK[(k * 3 + 1) % len(STK)]
    w = rr.uniform(0.2, 0.3)
    plane(f'poster.back.{k}', w, w * 1.3, img_mat('pst.' + os.path.basename(f), f, rough=0.6),
          (X1 + 0.002 + k * 0.0003, Y(-4.8) + (1 if k % 2 else -1) * (0.8 + (k // 2) * 0.3), 1.5 + (k % 3) * 0.35), (math.pi / 2, rr.uniform(-0.15, 0.15), math.pi / 2))
# the scarf over his open door
stripes_mat('scarf.bars', RED, WHITE, 0.07, axis='Y')
sc = plane('scarf.door', 0.2, 1.1, MATS['scarf.bars'], (XH - 2.55, Y(-3.0) + 0.03, 1.45), (math.pi / 2, 0, math.pi))
cyl('scarf.hook', (XH - 2.55, Y(-3.0) + 0.02, 2.0), 0.008, 0.04, MATS['brass'], rot=(math.pi / 2, 0, 0), seg=8)
sc.modifiers.new('wool', 'SOLIDIFY').thickness = 0.006
cyl('bulb.room', ((X1 + XH) / 2, Y(-4.8), CEIL - 0.25), 0.03, 0.06, MATS['bulb'], seg=12)
cyl('bulb.room.cord', ((X1 + XH) / 2, Y(-4.8), CEIL - 0.11), 0.004, 0.22, MATS['rubber'], seg=6)


# ------------------------------------------------------------------ the kitchen (plate: kitchen.webp)
# the run under the window on the back wall (plan 'stove': x X1+0.15 … X1+0.8, z 4.0 … 6.3): painted cupboards, a
# drawer stack, a laminate top, white tiles behind it, the sink and its tap
KX0, KX1, KY0, KY1 = X1 + 0.02, X1 + 0.65, Y(6.3), Y(4.0)
box('k.run', KX0, KX1, KY0, KY1 - 0.62, 0.1, 0.86, MATS['enamel'], bevel=0.006)
box('k.kick', KX0, KX1 - 0.05, KY0, KY1, 0, 0.1, MATS['rubber'])
box('k.top', KX0, KX1 + 0.03, KY0 - 0.02, KY1 + 0.02, 0.86, 0.9, mat('k.laminate', (0.82, 0.8, 0.74), 0.35), bevel=0.004)
for k in range(3):  # cupboard doors with their knobs
    y0 = KY0 + 0.02 + k * 0.56
    box(f'k.door.{k}', KX1, KX1 + 0.015, y0, y0 + 0.54, 0.14, 0.82, MATS['enamel'], bevel=0.004)
    cyl(f'k.knob.{k}', (KX1 + 0.03, y0 + 0.47, 0.72), 0.012, 0.025, MATS['steel'], rot=(0, math.pi / 2, 0), seg=10)
prop('ph:electric_stove', KX0 + 0.3, KY1 - 0.32, math.pi / 2, size=(0.6, 0.62, 0.86), name='stove')
box('k.sink', KX0 + 0.12, KX0 + 0.5, Y(4.9) - 0.32, Y(4.9) + 0.32, 0.86, 0.905, MATS['steel'])
cyl('k.tap', (KX0 + 0.08, Y(4.9), 1.0), 0.012, 0.22, MATS['steel'], seg=10)
for zz in range(0, 4):  # white tiles behind the run, 15 cm squares, to 1.5 m
    box(f'k.tiles.{zz}', X1 - 0.002, X1 + 0.006, KY0, KY1, 0.9 + zz * 0.15, 0.9 + zz * 0.15 + 0.148, mat('k.tile', (0.9, 0.9, 0.88), 0.15))
prop('kettle', KX0 + 0.3, KY1 - 0.32, math.pi / 2, scale=0.8, z=0.86)
prop('cutting-board', KX0 + 0.25, Y(5.6), math.pi / 2, scale=1.0, z=0.9)
prop('metal-jug', KX0 + 0.25, Y(5.9), 0, scale=1.0, z=0.9)
prop('bottles', X1 + 0.05, Y(4.9), math.pi / 2, scale=0.55, z=1.1)   # on the sill
# the tall painted cupboard in the corner by the fridge, and the fridge: a rounded enamel box with its chrome handle
prop('cabinet-painted', XH - 1.25, Y(6.3), 0, size=(0.9, 0.5, 2.1))
FX0, FX1, FY0, FY1 = XH - 0.78, XH - 0.12, Y(6.5), Y(5.85)
fr = box('fridge', FX0, FX1, FY0, FY1, 0.06, 1.62, MATS['enamel'], bevel=0.07, seg=6)
box('fridge.foot', FX0 + 0.05, FX1 - 0.05, FY0 + 0.05, FY1 - 0.05, 0, 0.06, MATS['rubber'])
box('fridge.handle', FX0 + 0.05, FX0 + 0.2, FY1, FY1 + 0.04, 1.15, 1.2, MATS['steel'], bevel=0.01)
box('fridge.seam', FX0 + 0.02, FX1 - 0.02, FY1, FY1 + 0.003, 1.28, 1.29, MATS['frame'])
# the kitchen table under its checked cloth, two wooden chairs (plan 'kitchen-table')
TX, TY = X1 + 2.85, Y(5.0)
prop('kitchen-table', TX, TY, 0, size=(1.25, 0.95, 0.74))
box('k.cloth', TX - 0.68, TX + 0.68, TY - 0.52, TY + 0.52, 0.74, 0.745, MATS['cloth.check'])
prop('pot', TX, TY, 0, scale=0.9, z=0.745)
# the calendar on the side wall, the bare bulb on its flex, the pipe along the wall
plane('k.calendar', 0.36, 0.5, img_mat('cal', PH[2], rough=0.7), (XH - 0.01, Y(4.3), 1.6), (math.pi / 2, 0, -math.pi / 2))
cyl('bulb.kitchen', ((X1 + XH) / 2, Y(4.9), CEIL - 0.35), 0.03, 0.06, MATS['bulb'], seg=12)
cyl('bulb.kitchen.cord', ((X1 + XH) / 2, Y(4.9), CEIL - 0.16), 0.004, 0.32, MATS['rubber'], seg=6)
cyl('k.pipe', (X1 + 0.05, Y(5.4), 2.55), 0.012, 2.0, MATS['steel'], rot=(math.pi / 2, 0, 0), seg=8)
# the breakfast counter between the kitchen and the living room (plan 'counter')
box('counter', X1 + 0.9, XH - 1.6, Y(3.55), Y(3.05), 0, 0.92, MATS['enamel'], bevel=0.006)
box('counter.top', X1 + 0.88, XH - 1.58, Y(3.57), Y(3.03), 0.92, 0.96, mat('k.laminate', (0.82, 0.8, 0.74), 0.35), bevel=0.004)




mat('oak', (0.5, 0.33, 0.2), 0.45)
mat('oak.dark', (0.3, 0.19, 0.11), 0.45)
stripes_mat('rush', (0.5, 0.4, 0.32), (0.36, 0.27, 0.2), 0.012, axis='X', rough=0.8)
mat('lace', (0.95, 0.94, 0.9), 0.9, alpha=0.85)
mat('china', (0.96, 0.95, 0.92), 0.15)
mat('tumbler', (0.9, 0.95, 0.95), 0.05, alpha=0.25)
mat('ticking', (0.9, 0.88, 0.82), 0.85)
stripes_mat('kilim', (0.62, 0.16, 0.12), (0.86, 0.78, 0.62), 0.09, axis='Y', rough=0.95)
stripes_mat('rug.room', (0.22, 0.26, 0.4), (0.8, 0.76, 0.68), 0.12, axis='X', rough=0.95)
mat('leather.bag', (0.16, 0.22, 0.36), 0.6)
# the kitchen's long wall: the glass-fronted kredenz with the good plates, an open rack over it, the calendar from the
# grocer, a framed blessing for the home, towels on the rail, a broom and bucket in the corner
KW = Y(6.6)
KR0, KR1 = X1 + 1.6, X1 + 3.0
box('k.kredenz', KR0, KR1, KW + 0.45, KW, 0.05, 0.85, MATS['paint.white'], bevel=0.008)
box('k.kredenz.top', KR0 - 0.02, KR1 + 0.02, KW + 0.47, KW, 0.85, 0.88, MATS['oak'], bevel=0.004)
box('k.kredenz.back', KR0 + 0.05, KR1 - 0.05, KW + 0.02, KW, 0.88, 1.75, MATS['paint.white'])
for xx in (KR0 + 0.05, KR1 - 0.08):
    box(f'k.kredenz.side.{xx:.2f}', xx, xx + 0.03, KW + 0.3, KW, 0.88, 1.75, MATS['paint.white'], bevel=0.004)
box('k.kredenz.crown', KR0 + 0.03, KR1 - 0.03, KW + 0.33, KW, 1.75, 1.8, MATS['paint.white'], bevel=0.006)
box('k.kredenz.glass', KR0 + 0.08, KR1 - 0.08, KW + 0.302, KW + 0.31, 0.95, 1.68, MATS['glass'])
for r, zz in enumerate((1.0, 1.32)):
    box(f'k.kredenz.shelf.{r}', KR0 + 0.07, KR1 - 0.07, KW + 0.28, KW, zz - 0.015, zz, MATS['paint.white'])
    for k in range(7):
        pl = cyl(f'k.plate.{r}.{k}', (KR0 + 0.17 + k * 0.17, KW + 0.12, zz + 0.11), 0.1, 0.012, MATS['china'] if (k + r) % 3 else mat('china.blue', (0.35, 0.45, 0.7), 0.15), rot=(math.pi / 2 - 0.25, 0, 0), seg=24)
for k in range(2):
    box(f'k.kredenz.door.{k}', KR0 + 0.04 + k * 0.7, KR0 + 0.68 + k * 0.7, KW + 0.45, KW + 0.462, 0.12, 0.8, MATS['paint.white'], bevel=0.008)
    cyl(f'k.kredenz.knob.{k}', (KR0 + 0.62 + k * 0.14, KW + 0.475, 0.5), 0.012, 0.025, MATS['brass'], rot=(math.pi / 2, 0, 0), seg=10)
prop('tea-set', (KR0 + KR1) / 2, KW + 0.25, 0, scale=0.9, z=0.88, name='k.teaset')
box('k.rail', X1 + 3.3, X1 + 3.9, KW + 0.04, KW, 1.05, 1.07, MATS['steel'])
for k, c in enumerate(((0.85, 0.15, 0.16), (0.95, 0.94, 0.9))):
    plane(f'k.towel.{k}', 0.24, 0.42, mat(f'towel.{k}', c, 0.95), (X1 + 3.45 + k * 0.3, KW + 0.05, 0.86), (math.pi / 2, 0, 0))
framed('k.blessing', X1 + 2.3, KW + 0.02, 2.15, 0.36, 0.26, PH[0], math.pi)
box('k.broom', XH - 0.6, XH - 0.57, KW + 0.12, KW + 0.09, 0.15, 1.4, MATS['oak'])
cyl('k.bucket', (XH - 0.45, KW + 0.25, 0.14), 0.13, 0.28, mat('bucket', (0.25, 0.4, 0.62), 0.5), seg=18)
shade_lamp('k.lamp', TX, TY, CEIL - 0.85, r=0.2, cloth=(0.92, 0.9, 0.86))

# ------------------------------------------------------------------ the family's things (the owner: clean, cared for, warm)


def chair(name, x, y, yaw):
    """a café chair of the decade: turned oak legs and back, a woven rush seat"""
    o = bpy.data.objects.new(name, None)
    COL.objects.link(o)
    parts = [box(name + '.seat', -0.21, 0.21, -0.21, 0.21, 0.44, 0.47, MATS['rush'], bevel=0.008),
             box(name + '.rail', -0.22, 0.22, -0.22, 0.22, 0.4, 0.44, MATS['oak'], bevel=0.004)]
    for (lx, ly) in ((-0.18, -0.18), (0.18, -0.18), (-0.18, 0.18), (0.18, 0.18)):
        parts.append(cyl(f'{name}.leg.{lx}.{ly}', (lx, ly, 0.2), 0.016, 0.4, MATS['oak'], seg=10, r2=0.012))
    for lx in (-0.18, 0.18):
        parts.append(cyl(f'{name}.post.{lx}', (lx, 0.19, 0.68), 0.014, 0.48, MATS['oak'], seg=10))
    for zz in (0.72, 0.86):
        parts.append(box(f'{name}.slat.{zz}', -0.18, 0.18, 0.18, 0.2, zz, zz + 0.06, MATS['oak'], bevel=0.006))
    for q in parts:
        q.parent = o
    o.location, o.rotation_euler = (x, y, 0), (0, 0, yaw)
    return o


def rug(name, x0, x1, y0, y1, m):
    r = box(name, x0, x1, y0, y1, 0.0, 0.008, m, bevel=0.003)
    for k, yy in enumerate((y0, y1)):  # a fringe at both ends
        box(f'{name}.fringe.{k}', x0 + 0.02, x1 - 0.02, yy - 0.03 if k == 0 else yy, yy if k == 0 else yy + 0.03, 0.0, 0.003, MATS['ticking'])
    return r


def books(name, x, y, z, n, along='y', yaw=0.0):
    cols = [(0.5, 0.12, 0.12), (0.15, 0.25, 0.4), (0.78, 0.72, 0.58), (0.2, 0.35, 0.25), (0.35, 0.22, 0.15)]
    p = 0.0
    for k in range(n):
        t, h = rnd.uniform(0.025, 0.045), rnd.uniform(0.2, 0.26)
        m = mat(f'book.{k % 5}', cols[k % 5], 0.6)
        if along == 'y':
            box(f'{name}.{k}', x - 0.08, x + 0.08, y + p, y + p + t, z, z + h, m)
        else:
            box(f'{name}.{k}', x + p, x + p + t, y - 0.08, y + 0.08, z, z + h, m)
        p += t + 0.002


# the living room: a rug under the table, the table laid, four rush chairs; lace on the sideboard; slippers by the sofa
DTX, DTY = X1 + 3.4, Y(-0.05)
rug('rug.living', DTX - 1.3, DTX + 1.3, DTY - 1.0, DTY + 1.0, MATS['kilim'])
box('table.cloth', DTX - 0.78, DTX + 0.78, DTY - 0.52, DTY + 0.52, 0.74, 0.746, MATS['lace'])
for k, (px, py) in enumerate(((-0.45, -0.28), (0.45, -0.28), (-0.45, 0.28), (0.45, 0.28))):
    cyl(f'plate.{k}', (DTX + px, DTY + py, 0.752), 0.12, 0.012, MATS['china'], seg=28, r2=0.1)
    cyl(f'glass.{k}', (DTX + px + 0.16, DTY + py * 0.6, 0.8), 0.032, 0.1, MATS['tumbler'], seg=16)
prop('bowl-wood', DTX, DTY, 0, scale=1.8, z=0.746)
plane('newspaper', 0.42, 0.3, img_mat('news', PH[1], rough=0.85), (DTX - 0.05, DTY + 0.08, 0.749), (0, 0, 0.3))
for k, (cx, cy, yaw) in enumerate(((DTX - 0.45, DTY - 0.62, 0.0), (DTX + 0.45, DTY - 0.62, 0.0), (DTX - 0.45, DTY + 0.62, math.pi), (DTX + 0.45, DTY + 0.62, math.pi))):
    chair(f'chair.l.{k}', cx, cy, yaw)
box('lace.sideboard', X1 + 0.15, X1 + 0.68, Y(1.9) - 0.6, Y(1.9) + 0.6, 0.9, 0.903, MATS['lace'])
for k, yy in enumerate((Y(-0.9) - 0.25, Y(-0.9) - 0.05)):  # his father's slippers by the sofa
    box(f'slipper.{k}', X1 + 1.12, X1 + 1.4, yy, yy + 0.1, 0, 0.05, mat('slipper', (0.32, 0.2, 0.16), 0.8), bevel=0.02)
# the television: a teak cabinet on the plan's block, the set on it, its screen turned to the sofa, lace under it
TVX, TVY = X1 + 1.95, Y(-2.62)
box('tv.cabinet', TVX - 0.45, TVX + 0.45, TVY - 0.24, TVY + 0.24, 0.08, 0.55, MATS['oak.dark'], bevel=0.008)
for lx in (-0.4, 0.4):
    for ly in (-0.19, 0.19):
        cyl(f'tv.leg.{lx}.{ly}', (TVX + lx, TVY + ly, 0.04), 0.015, 0.08, MATS['oak.dark'], seg=8)
box('tv.cabinet.door', TVX - 0.42, TVX + 0.42, TVY - 0.255, TVY - 0.24, 0.12, 0.5, MATS['oak'], bevel=0.004)
box('lace.tv', TVX - 0.36, TVX + 0.36, TVY - 0.2, TVY + 0.2, 0.55, 0.553, MATS['lace'])
prop('ph:Television_01', TVX, TVY, math.atan2((X1 + 0.6) - TVX, -(Y(-0.9) - TVY)), size=(0.55, 0.45, 0.48), z=0.553, name='tv.set')
prop('vase', TVX + 0.3, TVY + 0.05, 0, scale=0.55, z=0.553)
# a wall shelf by the window: books, the radio, framed family photographs; a plant on the sill; the clock
box('shelf.living', X1, X1 + 0.24, Y(1.0) - 0.55, Y(1.0) + 0.55, 1.62, 1.65, MATS['oak'])
books('books.living', X1 + 0.12, Y(1.0) - 0.5, 1.65, 9)
prop('cassette-player', X1 + 0.12, Y(1.0) + 0.3, math.pi / 2, scale=1.3, z=1.65 + 0.11)
for k, (yy, zz, w, h) in enumerate(((Y(-2.2), 1.55, 0.26, 0.34), (Y(-2.55), 1.75, 0.22, 0.28), (Y(-2.3), 1.95, 0.3, 0.22), (Y(1.4), 1.95, 0.24, 0.3))):
    framed(f'pic.family.{k}', X1 + 0.02, yy, zz, w, h, PH[k % len(PH)], math.pi / 2)
prop('plant', X1 + 0.02, Y(0.1) - 0.6, 0, scale=1.6, z=0.85)
prop('plant', X1 + 0.3, Y(2.75), 0, scale=2.6, name='plant.floor')
prop('alarm-clock', X1 + 0.35, Y(2.3), math.pi / 2, scale=1.2, z=0.903)

# his room: a real bed (frame, mattress, sheet, folded red blanket, pillow, scarf), a rug, a desk with its lamp, a ball,
# his school bag and shoes; a wardrobe in painted wood with panelled doors
BX0, BX1, BY0, BY1 = X1 + 0.15, X1 + 2.15, Y(-5.45), Y(-6.45)
BYc = (BY0 + BY1) / 2
box('bed.frame', BX0, BX1, BY1, BY0, 0.12, 0.3, MATS['oak'], bevel=0.01)
for lx in (BX0 + 0.04, BX1 - 0.04):
    for ly in (BY1 + 0.04, BY0 - 0.04):
        box(f'bed.leg.{lx}.{ly}', lx - 0.03, lx + 0.03, ly - 0.03, ly + 0.03, 0, 0.12, MATS['oak'])
box('bed.head', BX0 - 0.03, BX0 + 0.02, BY1, BY0, 0.12, 0.95, MATS['oak'], bevel=0.01)
box('bed.mattress', BX0 + 0.03, BX1 - 0.03, BY1 + 0.02, BY0 - 0.02, 0.3, 0.48, MATS['ticking'], bevel=0.04)
box('bed.sheet', BX0 + 0.3, BX1 - 0.02, BY1 + 0.01, BY0 - 0.01, 0.46, 0.5, MATS['c.red'], bevel=0.035)
box('bed.blanket', BX1 - 0.5, BX1 - 0.05, BY1 + 0.04, BY0 - 0.04, 0.5, 0.58, mat('blanket', (0.55, 0.08, 0.1), 0.95), bevel=0.03)
box('bed.pillow', BX0 + 0.06, BX0 + 0.42, BYc - 0.33, BYc + 0.33, 0.48, 0.62, MATS['c.white'], bevel=0.06)
sc2 = plane('scarf.bed', 0.18, 1.2, MATS['scarf.bars'], (BX0 + 1.1, BYc + 0.1, 0.505), (0, 0, 1.2))
rug('rug.room', BX0 + 0.3, BX1 + 0.7, Y(-5.4) + 0.1, Y(-4.4), MATS['rug.room'])
DX0, DX1, DY0, DY1 = X1 + 0.15, X1 + 0.75, Y(-3.5), Y(-4.6)
box('desk.top', DX0, DX1, DY1, DY0, 0.72, 0.75, MATS['oak'], bevel=0.005)
box('desk.drawers', DX0 + 0.02, DX1 - 0.02, DY1 + 0.02, DY1 + 0.42, 0.08, 0.72, MATS['oak'], bevel=0.004)
for k in range(3):
    box(f'desk.drawer.{k}', DX1 - 0.022, DX1 - 0.01, DY1 + 0.04, DY1 + 0.4, 0.12 + k * 0.2, 0.3 + k * 0.2, MATS['oak.dark'], bevel=0.003)
for ly in (DY0 - 0.04,):
    for lx in (DX0 + 0.04, DX1 - 0.04):
        box(f'desk.leg.{lx}', lx - 0.02, lx + 0.02, ly - 0.02, ly + 0.02, 0, 0.72, MATS['oak'])
prop('desk-lamp', DX0 + 0.2, DY1 + 0.25, math.pi / 2, scale=0.6, z=0.75)
books('books.desk', DX0 + 0.3, DY0 - 0.35, 0.75, 6, along='y')
chair('chair.desk', DX1 + 0.32, (DY0 + DY1) / 2, -math.pi / 2)
prop('ph:football', X1 + 2.6, Y(-4.9), 0.4, size=(0.22, 0.22, 0.22), name='ball')
box('bag.school', X1 + 0.85, X1 + 1.15, Y(-3.4) - 0.36, Y(-3.4) - 0.04, 0, 0.38, MATS['leather.bag'], bevel=0.03)
for k, yy in enumerate((Y(-5.3) + 0.12, Y(-5.3) + 0.26)):  # his football boots by the bed
    box(f'shoe.{k}', X1 + 2.25, X1 + 2.53, yy, yy + 0.1, 0, 0.09, mat('boot', (0.06, 0.06, 0.06), 0.4), bevel=0.025)
WX0, WX1, WY0, WY1 = XH - 2.0, XH - 0.5, Y(-6.5), Y(-5.95)
box('wardrobe', WX0, WX1, WY1, WY0, 0.06, 2.0, MATS['paint.white'], bevel=0.01)
box('wardrobe.cornice', WX0 - 0.03, WX1 + 0.03, WY1 - 0.03, WY0, 1.98, 2.05, MATS['paint.white'], bevel=0.008)
box('wardrobe.plinth', WX0 + 0.02, WX1 - 0.02, WY1 + 0.02, WY0, 0, 0.06, MATS['oak.dark'])
for k, (a, b) in enumerate(((WX0 + 0.03, (WX0 + WX1) / 2 - 0.005), ((WX0 + WX1) / 2 + 0.005, WX1 - 0.03))):
    for zz in (0.2, 1.08):
        box(f'wardrobe.panel.{k}.{zz}', a + 0.06, b - 0.06, WY1 - 0.012, WY1, zz, zz + 0.78, MATS['paint.white'], bevel=0.01)
    cyl(f'wardrobe.knob.{k}', (b - 0.05 if k == 0 else a + 0.05, WY1 - 0.02, 1.05), 0.014, 0.03, MATS['brass'], rot=(math.pi / 2, 0, 0), seg=10)


# his room's door wall and the wardrobe's side: pennants, the team photo, his timetable on a cork board, a mirror,
# stickers on the wardrobe side where a boy sticks them
for k in range(4):
    pp = bmesh.new()
    v1, v2, v3 = pp.verts.new((0, 0, 0.12)), pp.verts.new((0, 0, -0.12)), pp.verts.new((0, 0.5, 0))
    pp.faces.new((v1, v2, v3))
    pen = mesh_from(pp, f'pennant.room.{k}', mat(f'pen.{k % 2}', (0.78, 0.08, 0.1) if k % 2 == 0 else (0.95, 0.94, 0.9), 0.8),
                    (X1 + 0.5 + k * 0.62, Y(-3.0) + 0.012, 2.25 - (k % 2) * 0.06))
    pen.rotation_euler = (0, 0.12 * (k - 1.5), -math.pi / 2)
framed('pic.team', X1 + 1.3, Y(-3.0) + 0.02, 1.65, 0.5, 0.34, os.path.join(REPO, 'public/share/v3/art/terrace-crowd.webp'), math.pi)
box('cork', X1 + 2.1, X1 + 2.7, Y(-3.0), Y(-3.0) + 0.02, 1.2, 1.65, mat('cork', (0.62, 0.45, 0.28), 0.9), bevel=0.005)
for k in range(4):
    plane(f'cork.note.{k}', 0.12, 0.15, mat(f'note.{k}', [(0.95, 0.94, 0.9), (0.8, 0.85, 0.95), (0.95, 0.8, 0.8), (0.9, 0.9, 0.85)][k], 0.8),
          (X1 + 2.22 + k * 0.13, Y(-3.0) + 0.024, 1.43 + (k % 2) * 0.1), (math.pi / 2, rnd.uniform(-0.2, 0.2), math.pi))
for k in range(6):
    f = STK[(k * 7 + 2) % len(STK)]
    plane(f'sticker.wardrobe.{k}', 0.16, 0.2, img_mat('pst.' + os.path.basename(f), f, rough=0.6),
          (WX1 + 0.002, WY1 + 0.06 + (k % 3) * 0.17, 1.0 + (k // 3) * 0.32 + rnd.uniform(-0.05, 0.05)), (math.pi / 2, rnd.uniform(-0.2, 0.2), math.pi / 2))

# the kitchen: rush chairs at the table, a plant and a radio on the sill side, jars
for k, (cx, cy, yaw) in enumerate(((TX - 0.3, TY - 0.6, 0.0), (TX + 0.3, TY + 0.6, math.pi))):
    chair(f'chair.k.{k}', cx, cy, yaw)
prop('plant', X1 + 0.05, Y(4.9) + 0.4, 0, scale=1.4, z=1.1, name='plant.kitchen')
for k in range(3):
    cyl(f'jar.{k}', (KX0 + 0.2, Y(5.2) - k * 0.14, 0.97), 0.05, 0.14, MATS['tumbler'], seg=16)


# ------------------------------------------------------------------ beyond the walls: the yard balcony, the alley, the hall
# out of the back windows: the block's narrow service balcony (laundry, a tin of geraniums, the gas bottle) and, across
# the yard, the alley's houses with their own balconies (public/life/art/alley.webp, THE WORKER plate, in-repo)
VIEW = os.path.join(REPO, 'public/life/art/alley.webp')
vm = bpy.data.materials.new('view.alley')
vm.use_nodes = True
vt = vm.node_tree
vt.nodes.clear()
vo = vt.nodes.new('ShaderNodeOutputMaterial')
vi = vt.nodes.new('ShaderNodeTexImage')
vi.image = bpy.data.images.load(VIEW)
ve = vt.nodes.new('ShaderNodeEmission')
ve.inputs['Strength'].default_value = float(O.get('viewk', 1.6))
vt.links.new(vi.outputs['Color'], ve.inputs['Color'])
vt.links.new(ve.outputs['Emission'], vo.inputs['Surface'])
MATS['view.alley'] = vm
vw = plane('win.view', 22.0, 22.0 * 624 / 1600, vm, (X1 - 7.5, Y(1.5), 3.2), (math.pi / 2, 0, -math.pi / 2))
vw.visible_shadow = False
vw.visible_diffuse = False
# the balcony outside the living room and his room: a slab, a low rail, a line of washing, plants
BX = X1 - T
box('balc.slab', BX - 1.3, BX, Y(1.2), Y(-6.2), -0.08, 0.0, mat('balc.tile', (0.62, 0.58, 0.52), 0.6))
box('balc.rail.top', BX - 1.32, BX - 1.26, Y(1.2), Y(-6.2), 0.95, 0.98, MATS['alu'])
k = 0
yy = Y(1.2)
while yy > Y(-6.2):
    box(f'balc.bar.{k}', BX - 1.31, BX - 1.28, yy - 0.015, yy, 0.0, 0.95, MATS['alu'])
    yy -= 0.12
    k += 1
cyl('balc.line', (BX - 0.7, Y(-2.4), 1.85), 0.004, 7.0, MATS['alu'], rot=(math.pi / 2, 0, 0), seg=6)
WASH = [(0.85, 0.12, 0.14), (0.95, 0.95, 0.93), (0.3, 0.4, 0.6), (0.9, 0.86, 0.7), (0.95, 0.95, 0.93), (0.6, 0.1, 0.12)]
for k, yy in enumerate((Y(0.6), Y(0.1), Y(-0.45), Y(-1.1), Y(-4.3), Y(-4.95))):
    w = rnd.uniform(0.35, 0.6)
    plane(f'balc.wash.{k}', w, rnd.uniform(0.45, 0.7), mat(f'wash.{k}', WASH[k], 0.95), (BX - 0.7, yy, 1.55), (math.pi / 2, 0, math.pi / 2 + rnd.uniform(-0.1, 0.1)))
for k, yy in enumerate((Y(-0.9), Y(0.9), Y(-5.3))):
    cyl(f'balc.tin.{k}', (BX - 1.15, yy, 0.12), 0.11, 0.24, mat('tin', (0.55, 0.5, 0.42), 0.4), seg=16)
    prop('plant', BX - 1.15, yy, 0, scale=1.5, z=0.24, name=f'balc.plant.{k}')
cyl('balc.gas', (BX - 0.3, Y(1.0), 0.45), 0.15, 0.9, mat('gas', (0.72, 0.7, 0.66), 0.4), seg=20)

# the hall: the front door's mezuzah, coat hooks with his father's jacket and his scarf, the telephone on its little table,
# the shoe rack, a mirror and the meter box
cyl('hall.mezuzah', (X0 - T - 0.02, Y(0.62), 1.55), 0.012, 0.12, MATS['brass'], seg=8)
box('hall.hooks', XH + 0.6, XH + 1.6, Y(-1.1) - 0.03, Y(-1.1), 1.7, 1.76, MATS['oak'])
plane('hall.jacket', 0.5, 0.75, mat('jacket', (0.25, 0.22, 0.2), 0.9), (XH + 0.85, Y(-1.1) - 0.06, 1.35), (math.pi / 2, 0, 0))
plane('hall.scarf', 0.18, 1.0, MATS['scarf.bars'], (XH + 1.35, Y(-1.1) - 0.05, 1.25), (math.pi / 2, 0.05, 0))
box('hall.phone.table', XH + 0.25, XH + 0.65, Y(1.1) + 0.3, Y(1.1), 0, 0.75, MATS['oak'], bevel=0.006)
box('hall.phone', XH + 0.33, XH + 0.57, Y(1.1) + 0.24, Y(1.1) + 0.06, 0.75, 0.84, mat('phone.bakelite', (0.85, 0.82, 0.74), 0.3), bevel=0.02)
box('hall.phone.book', XH + 0.3, XH + 0.6, Y(1.1) + 0.27, Y(1.1) + 0.03, 0.5, 0.53, mat('book.phone', (0.25, 0.35, 0.55), 0.7))
box('hall.shoes', X0 - 0.95, X0 - 0.25, Y(1.1) + 0.3, Y(1.1), 0, 0.5, MATS['oak'], bevel=0.005)
for k in range(3):
    box(f'hall.shoe.{k}', X0 - 0.9 + k * 0.22, X0 - 0.72 + k * 0.22, Y(1.1) + 0.3, Y(1.1) + 0.6, 0, 0.08, mat('shoe', (0.15, 0.1, 0.08), 0.5), bevel=0.02)
box('hall.meter', X0 - 0.6, X0 - 0.2, Y(-1.1) - 0.12, Y(-1.1), 1.7, 2.2, MATS['paint.white'], bevel=0.008)
fm2 = box('hall.mirror.frame', -0.25, 0.25, -0.012, 0.0, -0.35, 0.35, MATS['oak'], bevel=0.004)
fm2.location = (XH + 0.45, Y(1.1) - 0.0, 1.45)
box('hall.mirror', XH + 0.24, XH + 0.66, Y(1.1) - 0.014, Y(1.1) - 0.012, 1.14, 1.76, mat('mirror', (0.9, 0.9, 0.9), 0.02, metal=1.0))

# things in use a minute ago: his father's coffee and the ashtray by the sofa, his mother's knitting, oranges in the bowl,
# a pot on the cooker with its lid ajar, his homework open on the desk, the match on the radio
cyl('cup.coffee', (DTX - 0.3, DTY + 0.1, 0.79), 0.035, 0.08, MATS['china'], seg=16)
cyl('cup.coffee.in', (DTX - 0.3, DTY + 0.1, 0.826), 0.031, 0.002, mat('coffee', (0.12, 0.07, 0.04), 0.1), seg=16)
cyl('ashtray', (X1 + 1.5, Y(-0.9) - 0.05, 0.02), 0.07, 0.03, mat('ashtray.glass', (0.6, 0.45, 0.25), 0.1, alpha=0.6), seg=16)
box('knitting', X1 + 0.6, X1 + 0.85, Y(-1.65), Y(-1.65) + 0.25, 0.46, 0.5, mat('wool.knit', (0.7, 0.12, 0.14), 1.0), bevel=0.03)
for k in range(5):
    a = k * 1.25
    ob = bpy.data.objects.new(f'orange.{k}', bpy.data.meshes.new(f'orange.{k}'))
    bo = bmesh.new()
    bmesh.ops.create_icosphere(bo, subdivisions=2, radius=0.04)
    bo.to_mesh(ob.data)
    bo.free()
    COL.objects.link(ob)
    ob.data.materials.append(mat('orange', (0.9, 0.42, 0.06), 0.45))
    for pg in ob.data.polygons:
        pg.use_smooth = True
    ob.location = (DTX + 0.06 * math.cos(a), DTY + 0.06 * math.sin(a), 0.8 + (0.03 if k == 4 else 0))
plane('homework', 0.3, 0.21, img_mat('homework.page', PH[2], rough=0.85), (DX0 + 0.35, (DY0 + DY1) / 2 + 0.1, 0.752), (0, 0, 0.2))
cyl('pencil', (DX0 + 0.42, (DY0 + DY1) / 2 - 0.05, 0.756), 0.004, 0.17, mat('pencil', (0.7, 0.1, 0.1), 0.5), rot=(0, math.pi / 2, 0.4), seg=6)


# ------------------------------------------------------------------ fuller, warmer, more varied (coordinator round 3)
mat('walnut', (0.16, 0.09, 0.05), 0.4)
stripes_mat('check.kitchen', (0.7, 0.08, 0.1), (0.95, 0.93, 0.88), 0.04, axis='X', rough=0.9)
stripes_mat('rug.round', (0.5, 0.12, 0.1), (0.2, 0.25, 0.42), 0.06, axis='Y', rough=0.95)
# living room: the father's armchair turned to the TV, a side table with a brass lamp, a dark walnut bookcase by the hall
prop('ph:ArmChair_01', X1 + 6.1, Y(-2.2), math.radians(-80), size=(0.8, 0.8, 0.95), name='armchair')
prop('ph:side_table_01', X1 + 6.42, Y(-2.69), 0, size=(0.42, 0.42, 0.55), name='side.table')
cyl('lamp.brass.stem', (X1 + 6.42, Y(-2.69), 0.75), 0.012, 0.4, MATS['brass'], seg=10)
cyl('lamp.brass.shade', (X1 + 6.42, Y(-2.69), 1.0), 0.14, 0.18, mat('shade', (0.9, 0.78, 0.6), 0.8, emit=(1.0, 0.8, 0.55), emit_k=1.5), seg=20, r2=0.09)
# (against his room's wall behind the armchair: the hall side stays open, the way round the counter to the kitchen)
BKX0, BKX1, BKY0, BKY1 = X1 + 2.6, X1 + 3.4, Y(-2.6), Y(-2.9)
box('bookcase', BKX0, BKX1, BKY0, BKY1, 0, 1.9, MATS['walnut'], bevel=0.006)
for r in range(4):
    zz = 0.15 + r * 0.44
    box(f'bookcase.shelf.{r}', BKX0 + 0.02, BKX1 - 0.02, BKY0 - 0.01, BKY1, zz, zz + 0.02, MATS['walnut'])
    books(f'books.case.{r}', BKX0 + 0.05, (BKY0 + BKY1) / 2 - 0.02, zz + 0.02, 14 if r != 2 else 8, along='x')
prop('vase', BKX1 - 0.12, (BKY0 + BKY1) / 2, 0, scale=0.5, z=0.15 + 2 * 0.44 + 0.02, name='bookcase.vase')
# the divider between living room and kitchen carries the household: the fruit bowl, the post, a plant, the keys
CTX = X1 + 2.2
cyl('div.bowl', (CTX, Y(3.3), 0.99), 0.15, 0.06, mat('bowl.enamel', (0.75, 0.1, 0.1), 0.25), seg=24, r2=0.1)
for k in range(4):
    a = k * 1.6
    ob = bpy.data.objects.new(f'div.orange.{k}', bpy.data.meshes.new(f'div.orange.{k}'))
    bo = bmesh.new()
    bmesh.ops.create_icosphere(bo, subdivisions=2, radius=0.04)
    bo.to_mesh(ob.data)
    bo.free()
    COL.objects.link(ob)
    ob.data.materials.append(MATS['orange'])
    ob.location = (CTX + 0.06 * math.cos(a), Y(3.3) + 0.06 * math.sin(a), 1.04)
for k in range(3):
    plane(f'div.letter.{k}', 0.22, 0.11, mat(f'letter.{k}', [(0.95, 0.94, 0.9), (0.75, 0.82, 0.9), (0.9, 0.86, 0.78)][k], 0.85),
          (CTX + 0.55, Y(3.3) + 0.02 * k, 0.962 + 0.002 * k), (0, 0, 0.3 * k))
box('div.keys', CTX + 0.75, CTX + 0.81, Y(3.32), Y(3.26), 0.962, 0.972, MATS['brass'])
prop('plant', CTX + 1.15, Y(3.3), 0, scale=1.3, z=0.96, name='div.plant')
prop('cassette-player', CTX - 0.6, Y(3.3), 0, scale=1.2, z=0.96, name='div.radio')
CT2 = XH - 2.4
box('div.tray', CT2 - 0.22, CT2 + 0.22, Y(3.3) - 0.15, Y(3.3) + 0.15, 0.962, 0.975, MATS['brass'], bevel=0.004)
for k in range(4):
    cyl(f'div.tea.{k}', (CT2 - 0.13 + k * 0.085, Y(3.3) + (0.05 if k % 2 else -0.05), 1.02), 0.026, 0.09, MATS['tumbler'], seg=14)
cyl('div.teapot', (CT2 + 0.1, Y(3.3) + 0.02, 1.04), 0.07, 0.13, mat('teapot', (0.62, 0.1, 0.1), 0.25), seg=20, r2=0.05)
box('div.bread', CT2 - 0.55, CT2 - 0.3, Y(3.3) - 0.14, Y(3.3) + 0.14, 0.962, 1.06, mat('bread.cloth', (0.92, 0.9, 0.84), 0.95), bevel=0.04)
plane('div.paper', 0.4, 0.28, img_mat('news', PH[1], rough=0.85), (CT2 + 0.45, Y(3.3) + 0.03, 0.963), (0, 0, -0.2))
# the kitchen: a checked runner on the table, a red enamel pot set on the open shelf, a dish rack and spice shelf on the
# long wall, the lino mat at the sink
box('k.runner', TX - 0.62, TX + 0.62, TY - 0.2, TY + 0.2, 0.765, 0.768, MATS['check.kitchen'])
box('k.shelf.spice', X1 + 3.4, X1 + 4.3, KW + 0.16, KW, 1.55, 1.58, MATS['walnut'])
for k in range(7):
    cyl(f'k.spice.{k}', (X1 + 3.48 + k * 0.12, KW + 0.08, 1.64), 0.03, 0.12, mat(f'spice.{k % 3}', [(0.75, 0.2, 0.1), (0.4, 0.3, 0.15), (0.3, 0.45, 0.2)][k % 3], 0.4), seg=12)
for k in range(3):
    cyl(f'k.pot.{k}', (X1 + 4.6 + k * 0.32, KW + 0.17, 1.66 if k else 1.7), 0.13 - k * 0.02, 0.16 - k * 0.02, mat('pot.red', (0.68, 0.07, 0.08), 0.3), seg=24)
box('k.potshelf', X1 + 4.4, X1 + 5.5, KW + 0.3, KW, 1.55, 1.58, MATS['walnut'])
box('k.mat', KX1, KX1 + 0.6, Y(5.3), Y(4.5), 0, 0.006, MATS['rug.round'])
prop('ph:painted_wooden_stool', X1 + 4.1, KW + 0.3, 0, size=(0.34, 0.34, 0.45), name='k.stool')
cyl('k.basket', (X1 + 3.6, KW + 0.25, 0.12), 0.2, 0.24, mat('wicker', (0.46, 0.36, 0.28), 0.9), seg=20, r2=0.16)
for k in range(5):
    ob = bpy.data.objects.new(f'k.veg.{k}', bpy.data.meshes.new(f'k.veg.{k}'))
    bo = bmesh.new()
    bmesh.ops.create_icosphere(bo, subdivisions=2, radius=0.045)
    bo.to_mesh(ob.data)
    bo.free()
    COL.objects.link(ob)
    ob.data.materials.append(mat(f'veg.{k % 2}', [(0.7, 0.1, 0.06), (0.3, 0.5, 0.15)][k % 2], 0.4))
    ob.location = (X1 + 3.6 + 0.08 * math.cos(k * 1.3), KW + 0.25 + 0.08 * math.sin(k * 1.3), 0.27)
# his room: dense poster wall round the bed (larger, overlapping), a low pouf, a bookcase, a chair with his clothes,
# toys and football cards on the floor, a mirror and a bag on the wardrobe
for k in range(14):
    f = POST[k % len(POST)] if k % 2 == 0 else STK[(k * 3 + 5) % len(STK)]
    w = rnd.uniform(0.4, 0.62)
    x = BX0 + 0.1 + (k % 5) * 0.42 + rnd.uniform(-0.06, 0.06)
    z = 0.85 + (k // 5) * 0.5 + rnd.uniform(-0.06, 0.06)
    if z > 1.55:
        z += 0.45
    plane(f'poster.big.{k}', w, w * 1.35, img_mat('pst.' + os.path.basename(f), f, rough=0.6), (x, Y(-6.6) - 0.012 - k * 0.0006, z),
          (math.pi / 2, rnd.uniform(-0.1, 0.1), 0))
prop('ph:Ottoman_01', X1 + 2.75, Y(-4.3), 0.3, size=(0.5, 0.5, 0.4), name='pouf')
box('bookcase.room', XH - 0.32, XH - 0.02, Y(-3.9), Y(-4.8), 0, 1.5, MATS['walnut'], bevel=0.006)
for r in range(3):
    zz = 0.12 + r * 0.46
    box(f'bookcase.room.shelf.{r}', XH - 0.33, XH - 0.02, Y(-3.92), Y(-4.78), zz, zz + 0.02, MATS['walnut'])
    books(f'books.room.{r}', XH - 0.17, Y(-4.75), zz + 0.02, 12 - r * 3)
box('box.games', XH - 0.3, XH - 0.04, Y(-4.75), Y(-4.35), 0.12 + 2 * 0.46 + 0.02, 0.12 + 2 * 0.46 + 0.1, mat('games', (0.7, 0.12, 0.1), 0.6), bevel=0.004)
prop('ph:painted_wooden_chair_01', X1 + 0.45, Y(-3.3), math.radians(-90), size=(0.42, 0.42, 0.9), name='chair.clothes')
stripes_mat('shirt.club', (0.78, 0.08, 0.1), (0.95, 0.94, 0.9), 0.05, axis='X', rough=0.9)
plane('clothes.shirt', 0.5, 0.6, MATS['shirt.club'], (X1 + 0.4, Y(-3.3), 0.75), (math.radians(70), 0, math.radians(-90)))
plane('clothes.jeans', 0.36, 0.7, mat('denim', (0.18, 0.24, 0.4), 0.9), (X1 + 0.45, Y(-3.3), 0.49), (0, 0, math.radians(-90)))
for k in range(9):  # his football cards spilled on the rug
    plane(f'card.{k}', 0.065, 0.09, img_mat('pst.' + os.path.basename(STK[(k * 2) % len(STK)]), STK[(k * 2) % len(STK)], rough=0.5),
          (X1 + 1.6 + rnd.uniform(-0.35, 0.35), Y(-4.85) + rnd.uniform(-0.3, 0.3), 0.012 + k * 0.0005), (0, 0, rnd.uniform(0, 6.28)))
for k, c in enumerate(((0.75, 0.1, 0.1), (0.2, 0.3, 0.6), (0.2, 0.45, 0.2))):  # toy cars and a tin box
    box(f'toy.car.{k}', X1 + 2.0 + k * 0.18, X1 + 2.12 + k * 0.18, Y(-4.4), Y(-4.4) + 0.06, 0.012, 0.05, mat(f'toy.{k}', c, 0.3), bevel=0.012)
box('toy.tin', X1 + 1.0, X1 + 1.25, Y(-4.6), Y(-4.6) + 0.18, 0.012, 0.1, mat('tin.toys', (0.15, 0.3, 0.55), 0.35), bevel=0.01)
plane('wardrobe.poster', 0.42, 0.6, img_mat('pst.' + os.path.basename(POST[0]), POST[0], rough=0.6), ((WX0 + WX1) / 2 - 0.38, WY1 - 0.014, 1.4), (math.pi / 2, 0.04, 0))
box('wardrobe.bag', WX1 - 0.32, WX1 - 0.04, WY1 - 0.2, WY1 - 0.04, 0.72, 1.02, mat('bag.sport', (0.65, 0.08, 0.1), 0.6), bevel=0.04)
for k in range(5):
    f = STK[(k * 5 + 1) % len(STK)]
    plane(f'sticker.wardrobe.front.{k}', 0.15, 0.19, img_mat('pst.' + os.path.basename(f), f, rough=0.6),
          ((WX0 + WX1) / 2 + 0.12 + (k % 3) * 0.17, WY1 - 0.014, 1.15 + (k // 3) * 0.3 + rnd.uniform(-0.05, 0.05)), (math.pi / 2, rnd.uniform(-0.2, 0.2), 0))
rug('rug.room.round', X1 + 1.2, X1 + 2.1, Y(-4.4), Y(-5.3), MATS['rug.round'])

# wear in two places only: by the living-room window's corner and behind the cooker (a soft grey bloom, no stains)
def wear(name, at, rot, w, h):
    m = bpy.data.materials.get('wear') or mat('wear', (0.62, 0.58, 0.5), 0.95)
    if not m.node_tree.nodes.get('w.alpha'):
        t = m.node_tree
        nz = t.nodes.new('ShaderNodeTexNoise')
        nz.name = 'w.alpha'
        nz.inputs['Scale'].default_value = 3.0
        nz.inputs['Detail'].default_value = 6
        gr = t.nodes.new('ShaderNodeTexGradient')
        gr.gradient_type = 'SPHERICAL'
        mp = t.nodes.new('ShaderNodeMapping')
        tcw = t.nodes.new('ShaderNodeTexCoord')
        mp.inputs['Location'].default_value = (-0.5, -0.5, 0)
        t.links.new(tcw.outputs['UV'], mp.inputs['Vector'])
        t.links.new(mp.outputs['Vector'], gr.inputs['Vector'])
        mm = t.nodes.new('ShaderNodeMath')
        mm.operation = 'MULTIPLY'
        t.links.new(gr.outputs['Fac'], mm.inputs[0])
        t.links.new(nz.outputs['Fac'], mm.inputs[1])
        rp = t.nodes.new('ShaderNodeValToRGB')
        rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = 0.15, 0.45
        t.links.new(mm.outputs[0], rp.inputs['Fac'])
        t.links.new(rp.outputs['Color'], t.nodes['Principled BSDF'].inputs['Alpha'])
    return plane(name, w, h, m, at, rot)


wear('wear.kitchen', (X1 + 0.009, KY1 - 0.32, 1.35), (math.pi / 2, 0, math.pi / 2), 0.8, 0.6)

# ------------------------------------------------------------------ light: the afternoon through the back windows, the bulbs
wd = bpy.data.worlds.new('w')
S.world = wd
wd.use_nodes = True
wd.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.8, 0.9, 1)
wd.node_tree.nodes['Background'].inputs['Strength'].default_value = float(O.get('sky', 0.5))
sun = bpy.data.lights.new('sun', 'SUN')
sun.energy, sun.angle, sun.color = float(O.get('sunk', 16.0)), math.radians(0.6), (1.0, 0.87, 0.72)
so = bpy.data.objects.new('sun', sun)
so.rotation_euler = (Vector((0.82, -0.22, -0.42)) * -1).to_track_quat('Z', 'Y').to_euler()
COL.objects.link(so)
for k, (c, hw, s0, s1) in WINS.items():  # the sky through each window as a soft area light just outside it
    a = bpy.data.lights.new(f'sky.{k}', 'AREA')
    a.shape, a.size, a.size_y, a.energy, a.color = 'RECTANGLE', 2 * hw, s1 - s0, float(O.get('winsky', 85)) * hw, (0.92, 0.95, 1.0)
    ao = bpy.data.objects.new(f'sky.{k}', a)
    ao.location = (X1 - T - 0.25, c, (s0 + s1) / 2)
    ao.rotation_euler = (0, math.pi / 2, 0)
    COL.objects.link(ao)
for k, at in (('living', ((X1 + XH) / 2, Y(0.1), CEIL - 1.08)), ('room', ((X1 + XH) / 2, Y(-4.8), CEIL - 0.45)), ('kitchen', (TX, TY, CEIL - 0.98)), ('hall', (-1.4, 0, CEIL - 0.3))):
    p = bpy.data.lights.new(f'lamp.{k}', 'POINT')
    p.energy, p.color, p.shadow_soft_size = float(O.get('lampk', 35)), (1.0, 0.78, 0.52), 0.08
    po = bpy.data.objects.new(f'lamp.{k}', p)
    po.location = at
    COL.objects.link(po)
    up = bpy.data.lights.new(f'lamp.up.{k}', 'POINT')
    up.energy, up.color, up.shadow_soft_size = float(O.get('lampk', 35)) * 0.35, (1.0, 0.8, 0.58), 0.3
    uo = bpy.data.objects.new(f'lamp.up.{k}', up)
    uo.location = (at[0], at[1], CEIL - 0.25)
    COL.objects.link(uo)

# ------------------------------------------------------------------ cameras: the plates' and the game's own chase rig
VIEWS = {
    # the plates: from the opposite wall, eye height, a wide lens
    'living': ((XH - 0.35, Y(-0.4), 1.45), (X1, Y(0.0), 1.25), 18),
    'room': ((XH - 0.4, Y(-3.6), 1.45), (X1 + 1.2, Y(-6.6), 1.2), 18),
    'kitchen': ((XH - 0.3, Y(3.5), 1.45), (X1, Y(5.4), 1.15), 18),
    # the game's room rig (rule life-one-camera-everywhere: close behind him at eye height): 2.65 m back, 1.96 m up,
    # him walking toward the back wall from the hall side of each room
    'chase-living': ((XH - 0.3, Y(0.6), 2.12), (XH - 4.3, Y(0.4), 1.08), 22),
    'chase-room': ((XH - 0.35, Y(-4.6), 2.12), (XH - 4.4, Y(-5.0), 1.08), 22),
    'chase-kitchen': ((XH - 0.3, Y(4.7), 2.12), (XH - 4.2, Y(5.0), 1.08), 22),
}
v = O.get('view', 'living')
(cp, lk, lens) = VIEWS[v]
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
COL.objects.link(cam)
S.camera = cam
cam.data.lens = float(O.get('lens', lens))
cam.location = Vector(cp)
cam.rotation_euler = (Vector(lk) - Vector(cp)).to_track_quat('-Z', 'Y').to_euler()
cam.data.clip_start = 0.05
S.cycles.samples = int(O.get('samples', 96))
S.cycles.use_denoising = True
S.cycles.max_bounces = 6
S.render.resolution_x, S.render.resolution_y = (int(q) for q in O.get('size', '1600x900').split('x'))
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Medium High Contrast'
S.view_settings.exposure = float(O.get('exposure', 0.68))
S.render.filepath = O.get('out', '/tmp/home.png')
if O.get('export'):
    import shop_export  # noqa: E402
    def grouping(n):
        if n.startswith('win.glass'):
            return 'glass'
        if '.blade.' in n:
            return 'front'  # the fans' blades turn in the game (look/home.ts setMotion), so the bake leaves them out
        if n.startswith('win.view'):
            return 'front'  # the alley plate lights the bake; the game hangs the same plate behind the windows itself
        if n.startswith('floor.') and n != 'floor.kitchen':
            return 'floor'  # the game lays the tiled terrazzo at full sharpness over it and takes only the bake's light
        if n.startswith(('floor', 'ceiling', 'wall', 'skirt', 'win.', 'frame.', 'door.')):
            return 'shell'
        if n.startswith(('curtain', 'poster', 'pic.', 'pennant', 'cassette', 'scarf', 'sofa.throw', 'table.cloth', 'k.cloth', 'bed.cover',
                         'k.calendar', 'framed', 'bulb', 'sticker', 'card.', 'clothes.', 'homework', 'newspaper', 'balc.wash', 'k.towel', 'hall.jacket', 'hall.scarf', 'lace', 'rug', 'k.runner', 'k.mat')):
            return 'dressing'
        return 'furniture'
    # the shell's faces nobody sees (wall tops, the ceiling's back, the floor's underside, the outer faces of the outside
    # walls) leave before the bake, so the atlas's texels go to what the camera sees
    gone = 0
    for ob in [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.visible_get() and grouping(o.name) == 'shell']:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        mw, nm = ob.matrix_world, ob.matrix_world.to_3x3().inverted().transposed()
        dead = []
        for f in bm.faces:
            c, n = mw @ f.calc_center_median(), (nm @ f.normal).normalized()
            if (n.z > 0.5 and c.z >= CEIL - 0.01) or (n.z < -0.5 and c.z <= 0.01) or (n.x < -0.5 and c.x < X1 - 0.05) \
                    or (n.x > 0.5 and c.x > X0 - 0.01) or (n.y > 0.5 and c.y > 6.65) or (n.y < -0.5 and c.y < -6.65):
                dead.append(f)
        if dead and len(dead) < len(bm.faces):
            bmesh.ops.delete(bm, geom=dead, context='FACES')
            bm.to_mesh(ob.data)
            gone += len(dead)
        bm.free()
    print('CULLED', gone, 'shell faces', flush=True)
    shop_export.run(O, [], tag='home-flat', grouping=grouping, target={'shell': (14000, 7000), 'floor': (400, 400), 'furniture': (90000, 38000), 'dressing': (30000, 14000)})
    raise SystemExit(0)
bpy.ops.render.render(write_still=True)
print('SHOT', S.render.filepath, len(bpy.data.objects), 'objects')
