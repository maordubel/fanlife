"""
LIFE · the kiosk corner, an authored set (owner's target pictures 01 and 07, 22.12.2026; docs/rules/life-visual-target.md).

A hand-composed street corner of about 40 x 40 m, built in Blender from code in this repository, in place of the block
generator's boxes at that spot in the hood. No downloaded model or texture: every surface is a procedural material.

  blender -b --factory-startup --python scripts/life/blender/corner/build_corner.py -- --render out.png [--dusk] [--quick]

What stands in it:
  * three facades modelled for this corner (not from the generator): plaster peeling to the layer below, rain stains,
    recessed windows with frames and sills, slatted wooden shutters open and closed, balconies (slab with drip,
    railing, washing on a line, potted plants), downpipes, air conditioners, doors, and cables sagging between them;
  * the kiosk: corrugated awning, counter, shelves packed with snacks, hanging packets, newspapers, club scarves;
  * the low plaster wall, a bicycle with spokes, a kerb with thickness, jointed and broken paving, patched asphalt.
Light: a low warm sun with long shadows and sky fill (Nishita), day 16:30-ish or dusk. No yellow anywhere (rule 8):
warm light is orange-amber, goods and scarves keep away from the yellow hues.
Coordinates: x across the pavement (road at x > 6), y along the street, z up; the camera stands at target 07's place.
"""
import bpy, bmesh, math, random, sys
from mathutils import Vector, Euler, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d
RENDER, DUSK, QUICK = arg('--render'), '--dusk' in argv, '--quick' in argv
rnd = random.Random(1907)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
COL = bpy.data.collections.new('corner'); sc.collection.children.link(COL)

# ───────────── materials (procedural; colours checked against rule 8) ─────────────
def P(nt):
    return nt.nodes['Principled BSDF']
def setin(node, name, v):
    if name in node.inputs: node.inputs[name].default_value = v
def mat(name, color, rough=0.8, metal=0.0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = P(m.node_tree); setin(b, 'Base Color', (*color, 1)); setin(b, 'Roughness', rough); setin(b, 'Metallic', metal)
    return m
def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92) if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)

def plaster(name, top, under, peel=0.55, stain=0.6, scale=1.0):
    """plaster over an older layer: a noise mask cuts the top coat away (with a lip of bump at its edge), streaks of rain
    stain run down from the top, grime gathers near the ground"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = P(nt)
    tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale, scale, scale)
    L.new(tc.outputs['Object'], mp.inputs['Vector'])
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 0.9; n1.inputs['Detail'].default_value = 9; n1.inputs['Roughness'].default_value = 0.62
    L.new(mp.outputs['Vector'], n1.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = peel; cr.color_ramp.elements[1].position = peel + 0.035
    L.new(n1.outputs['Fac'], cr.inputs['Fac'])
    # fine mottling of each coat
    n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 7; n2.inputs['Detail'].default_value = 6
    L.new(mp.outputs['Vector'], n2.inputs['Vector'])
    topc = N.new('ShaderNodeMixRGB'); topc.blend_type = 'MULTIPLY'; topc.inputs['Fac'].default_value = 0.22
    topc.inputs['Color1'].default_value = (*top, 1); L.new(n2.outputs['Color'], topc.inputs['Color2'])
    mix = N.new('ShaderNodeMixRGB'); L.new(cr.outputs['Color'], mix.inputs['Fac'])
    L.new(topc.outputs['Color'], mix.inputs['Color1']); mix.inputs['Color2'].default_value = (*under, 1)
    # rain streaks: noise stretched down the wall, stronger near the top of each storey band
    sm = N.new('ShaderNodeMapping'); sm.inputs['Scale'].default_value = (3.0, 3.0, 0.12); L.new(tc.outputs['Object'], sm.inputs['Vector'])
    n3 = N.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value = 2.2; n3.inputs['Detail'].default_value = 4
    L.new(sm.outputs['Vector'], n3.inputs['Vector'])
    sr = N.new('ShaderNodeValToRGB'); sr.color_ramp.elements[0].position = 0.45; sr.color_ramp.elements[1].position = 0.75
    sr.color_ramp.elements[0].color = (1, 1, 1, 1); sr.color_ramp.elements[1].color = (0.55, 0.52, 0.48, 1)
    L.new(n3.outputs['Fac'], sr.inputs['Fac'])
    st = N.new('ShaderNodeMixRGB'); st.blend_type = 'MULTIPLY'; st.inputs['Fac'].default_value = stain
    L.new(mix.outputs['Color'], st.inputs['Color1']); L.new(sr.outputs['Color'], st.inputs['Color2'])
    # grime at the foot of the wall (object z below ~1.2 m)
    sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs['Vector'])
    gr = N.new('ShaderNodeMapRange'); gr.inputs['From Min'].default_value = 0; gr.inputs['From Max'].default_value = 1.4
    gr.inputs['To Min'].default_value = 0.55; gr.inputs['To Max'].default_value = 0; L.new(sep.outputs['Z'], gr.inputs['Value'])
    gm = N.new('ShaderNodeMixRGB'); gm.blend_type = 'MULTIPLY'; L.new(gr.outputs['Result'], gm.inputs['Fac'])
    L.new(st.outputs['Color'], gm.inputs['Color1']); gm.inputs['Color2'].default_value = (0.42, 0.38, 0.33, 1)
    L.new(gm.outputs['Color'], b.inputs['Base Color'])
    setin(b, 'Roughness', 0.9)
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.45; bump.inputs['Distance'].default_value = 0.02
    hm = N.new('ShaderNodeMath'); hm.operation = 'ADD'; L.new(cr.outputs['Color'], hm.inputs[0]); L.new(n2.outputs['Fac'], hm.inputs[1])
    L.new(hm.outputs['Value'], bump.inputs['Height']); L.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m

def wood(name, base):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = P(nt)
    w = N.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = 3.0; w.inputs['Distortion'].default_value = 6; w.bands_direction = 'Z'
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (*[c * 0.55 for c in base], 1); cr.color_ramp.elements[1].color = (*base, 1)
    L.new(w.outputs['Fac'], cr.inputs['Fac']); L.new(cr.outputs['Color'], b.inputs['Base Color']); setin(b, 'Roughness', 0.75)
    return m

def tiles(name, a, bcol, mortar, size=0.5, rough=0.85):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = P(nt)
    tc = N.new('ShaderNodeTexCoord'); br = N.new('ShaderNodeTexBrick'); br.offset = 0.0
    br.inputs['Scale'].default_value = 1 / size; br.inputs['Mortar Size'].default_value = 0.012; br.inputs['Brick Width'].default_value = 1; br.inputs['Row Height'].default_value = 1
    br.inputs['Color1'].default_value = (*a, 1); br.inputs['Color2'].default_value = (*bcol, 1); br.inputs['Mortar'].default_value = (*mortar, 1)
    L.new(tc.outputs['Object'], br.inputs['Vector'])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 3; nz.inputs['Detail'].default_value = 8
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx = N.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs['Fac'].default_value = 0.35
    L.new(br.outputs['Color'], mx.inputs['Color1']); L.new(nz.outputs['Color'], mx.inputs['Color2']); L.new(mx.outputs['Color'], b.inputs['Base Color'])
    setin(b, 'Roughness', rough)
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.6; L.new(br.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m

def asphalt(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = P(nt)
    tc = N.new('ShaderNodeTexCoord')
    n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 60; n1.inputs['Detail'].default_value = 10; L.new(tc.outputs['Object'], n1.inputs['Vector'])
    vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 0.18; L.new(tc.outputs['Object'], vo.inputs['Vector'])
    pr = N.new('ShaderNodeValToRGB'); pr.color_ramp.elements[0].position = 0.55; pr.color_ramp.elements[1].position = 0.57
    pr.color_ramp.elements[0].color = (*hexc('#3b3d40'), 1); pr.color_ramp.elements[1].color = (*hexc('#26282b'), 1)
    L.new(vo.outputs['Distance'], pr.inputs['Fac'])  # patches: darker newer asphalt
    mx = N.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs['Fac'].default_value = 0.5
    L.new(pr.outputs['Color'], mx.inputs['Color1']); L.new(n1.outputs['Color'], mx.inputs['Color2']); L.new(mx.outputs['Color'], b.inputs['Base Color'])
    setin(b, 'Roughness', 0.88)
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35; L.new(n1.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m

def stripes(name, c1, c2, n=8.0, axis='Y'):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = P(nt)
    tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave')
    w.bands_direction = axis; w.inputs['Scale'].default_value = n; L.new(tc.outputs['UV'], w.inputs['Vector'])
    try: w.wave_profile = 'SAW'
    except Exception: pass
    cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'; cr.color_ramp.elements[1].position = 0.5
    cr.color_ramp.elements[0].color = (*c1, 1); cr.color_ramp.elements[1].color = (*c2, 1)
    L.new(w.outputs['Fac'], cr.inputs['Fac']); L.new(cr.outputs['Color'], b.inputs['Base Color']); setin(b, 'Roughness', 0.9)
    return m

def print_mat(name):
    """newsprint: grey columns of 'type' (no letters: rule, never garbled signs) and a dark headline band"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = P(nt)
    tc = N.new('ShaderNodeTexCoord'); br = N.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value = 14
    br.inputs['Brick Width'].default_value = 0.9; br.inputs['Row Height'].default_value = 0.06; br.inputs['Mortar Size'].default_value = 0.02
    br.inputs['Color1'].default_value = (0.42, 0.42, 0.42, 1); br.inputs['Color2'].default_value = (0.5, 0.5, 0.5, 1); br.inputs['Mortar'].default_value = (0.86, 0.85, 0.8, 1)
    L.new(tc.outputs['UV'], br.inputs['Vector']); L.new(br.outputs['Color'], b.inputs['Base Color']); setin(b, 'Roughness', 0.95)
    return m

M = {
    'plasterA': plaster('plasterA', hexc('#d9cdb6'), hexc('#9b8f7e'), 0.58, 0.55),
    'plasterB': plaster('plasterB', hexc('#cbbfa8'), hexc('#8d8577'), 0.54, 0.65),
    'plasterC': plaster('plasterC', hexc('#e3d8c4'), hexc('#a59a88'), 0.6, 0.5),
    'wall': plaster('wallLow', hexc('#bdb6a8'), hexc('#8e887c'), 0.52, 0.7, 1.4),
    'shutter': wood('shutter', hexc('#7a5434')), 'shutterG': wood('shutterG', hexc('#5f6b55')),
    'frame': mat('frame', hexc('#d6d0c4'), 0.6), 'glass': mat('glass', hexc('#1d2328'), 0.08),
    'iron': mat('iron', hexc('#2b2d30'), 0.45, 0.8), 'rust': mat('rust', hexc('#5a3b2a'), 0.7, 0.4),
    'pave': tiles('pave', hexc('#d6c9b0'), hexc('#cbbda3'), hexc('#8f8676'), 0.6),
    'pave2': tiles('pave2', hexc('#c4b69c'), hexc('#bcae95'), hexc('#7d7466'), 0.6), 'pave3': tiles('pave3', hexc('#b5aa95'), hexc('#ad9f88'), hexc('#6f675b'), 0.6),
    'pave4': tiles('pave4', hexc('#d9d0bf'), hexc('#cfc4ae'), hexc('#8f8676'), 0.6),
    'kerb': mat('kerb', hexc('#cfc6b4'), 0.85), 'timber': wood('timber', hexc('#5a4634')), 'asphalt': asphalt('asphalt'),
    'ac': mat('ac', hexc('#d8d6cf'), 0.5), 'pipe': mat('pipe', hexc('#8f8c86'), 0.55, 0.3),
    'kiosk': mat('kiosk', hexc('#5b7280'), 0.6), 'kioskIn': mat('kioskIn', hexc('#3a3632'), 0.8),
    'tin': mat('tin', hexc('#8b8e90'), 0.45, 0.7), 'paper': print_mat('paper'),
    'leaf': mat('leaf', hexc('#3f6a33'), 0.7), 'pot': mat('pot', hexc('#9a5a3c'), 0.8),
    'tyre': mat('tyre', hexc('#1c1c1c'), 0.8), 'chrome': mat('chrome', hexc('#b9bcc0'), 0.25, 1.0),
    'door': wood('door', hexc('#6a4a32')), 'concrete': mat('concrete', hexc('#8c877e'), 0.9),
    'scarf': stripes('scarf', hexc('#b31b1b'), hexc('#f2efe8'), 6.0),
}
CLOTH = [hexc(h) for h in ('#efece4', '#e4dfd4', '#d8d2c6', '#c9c4bb', '#8fa3b8', '#5b6f86', '#a65a4e', '#7d8a6a', '#b8a9a0', '#f4f2ee', '#6a6f78')]
GOODS = [hexc(h) for h in ('#c62828', '#1e5aa8', '#2e7d32', '#e65100', '#6a1b9a', '#ad1457', '#00838f', '#f5f5f5', '#bf360c', '#283593')]

# ───────────── geometry helpers ─────────────
def link(o):
    COL.objects.link(o); return o
def box(name, size, loc, m, rot=(0, 0, 0), bevel=0.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel > 0: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect='EDGES', profile=0.5)
    bm.to_mesh(me); bm.free()
    o = link(bpy.data.objects.new(name, me)); o.location = loc; o.rotation_euler = rot; me.materials.append(m)
    for p in me.polygons: p.use_smooth = bevel > 0
    return o
def cyl(name, r, h, loc, m, rot=(0, 0, 0), n=16):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=h)
    bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me)); o.location = loc; o.rotation_euler = rot; me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return o
def tube(name, pts, r, m, sag=0.0, n=24):
    """a curve through points (cables, rails, frames); `sag` drops the middle as a hanging cable does"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2
    sp = cu.splines.new('POLY')
    if sag and len(pts) == 2:
        a, b = Vector(pts[0]), Vector(pts[1]); pts = [a.lerp(b, t / n) - Vector((0, 0, sag * 4 * (t / n) * (1 - t / n))) for t in range(n + 1)]
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (*p, 1)
    o = link(bpy.data.objects.new(name, cu)); cu.materials.append(m); return o
def plane(name, w, h, loc, m, rot=(0, 0, 0), subdiv=0):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=max(1, subdiv), y_segments=max(1, subdiv), size=0.5)
    for v in bm.verts: v.co = Vector((v.co.x * w, v.co.y * h, 0))
    bmesh.ops.triangulate(bm, faces=bm.faces[:]) if False else None
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / w + 0.5, l.vert.co.y / h + 0.5)
    bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me)); o.location = loc; o.rotation_euler = rot; me.materials.append(m)
    return o

# ───────────── a facade, modelled: piers and bands around real openings ─────────────
def facade(name, origin, ry, width, storeys, pm, bays, seed, balcony_rows=(), shop=False, door_bay=None):
    """the wall faces local -y; `origin` is its bottom-left corner on the ground, `ry` turns it. Each bay is an opening
    0.25 m deep with frame, glass, sill, and shutters (open folded to the wall, closed in the opening, or half)"""
    r = random.Random(seed); root = link(bpy.data.objects.new(name, None)); root.location = origin; root.rotation_euler = (0, 0, ry)
    def put(o):
        o.parent = root; return o
    H0, SH, T = (3.6 if shop else 0.6), 3.05, 0.35       # plinth/shop height, storey height, wall thickness
    H = H0 + storeys * SH + 0.6
    bw = width / bays; ww, wh = min(1.25, bw * 0.48), 1.55
    # ground band and parapet
    put(box(name + '-base', (width, T, H0), (width / 2, T / 2, H0 / 2), pm))
    put(box(name + '-parapet', (width + 0.1, T + 0.12, 0.6), (width / 2, T / 2 - 0.06, H - 0.3), pm, bevel=0.02))
    put(box(name + '-plinth', (width + 0.04, 0.06, 0.55), (width / 2, -0.03, 0.275), M['concrete']))
    for s in range(storeys):
        z0 = H0 + s * SH; zs = z0 + 0.95; ze = zs + wh
        put(box(f'{name}-band{s}', (width, T, zs - z0), (width / 2, T / 2, (z0 + zs) / 2), pm))
        put(box(f'{name}-head{s}', (width, T, z0 + SH - ze), (width / 2, T / 2, (ze + z0 + SH) / 2), pm))
        put(box(f'{name}-cornice{s}', (width + 0.06, 0.1, 0.12), (width / 2, -0.05, z0 + SH - 0.06), pm, bevel=0.015))
        for k in range(bays + 1):
            x0 = 0 if k == 0 else k * bw - (bw - ww) / 2; x1 = width if k == bays else k * bw + (bw - ww) / 2
            if k == 0: x1 = (bw - ww) / 2
            put(box(f'{name}-pier{s}-{k}', (x1 - x0, T, wh), ((x0 + x1) / 2, T / 2, (zs + ze) / 2), pm))
        for k in range(bays):
            cx = k * bw + bw / 2; d = 0.25
            put(box(f'{name}-glass{s}-{k}', (ww, 0.04, wh), (cx, d + 0.02, (zs + ze) / 2), M['glass']))
            for fx in (-1, 1): put(box(f'{name}-jamb{s}{k}{fx}', (0.06, 0.08, wh), (cx + fx * (ww / 2 - 0.03), d, (zs + ze) / 2), M['frame']))
            put(box(f'{name}-mull{s}{k}', (0.05, 0.07, wh), (cx, d - 0.01, (zs + ze) / 2), M['frame']))
            put(box(f'{name}-sill{s}{k}', (ww + 0.16, 0.34, 0.06), (cx, -0.02, zs - 0.03), M['concrete'], bevel=0.01))
            # shutters: open (folded flat on the wall either side), closed (in the opening), or one of each
            state = r.choice(['open', 'open', 'closed', 'half'])
            smat = M['shutter'] if r.random() < 0.75 else M['shutterG']
            for side in (-1, 1):
                closed = state == 'closed' or (state == 'half' and side == 1)
                pw = ww / 2
                if closed: sx, sy, srot = cx + side * pw / 2, d - 0.06, 0
                else: sx, sy, srot = cx + side * (ww / 2 + pw / 2 + 0.02), -0.05, 0
                sh = put(link(bpy.data.objects.new(f'{name}-sh{s}{k}{side}', None))); sh.location = (sx, sy, (zs + ze) / 2)
                fr = box(f'{name}-shf{s}{k}{side}', (pw, 0.04, wh), (0, 0, 0), smat); fr.parent = sh
                # the slats: a frame with louvres tilted in it
                for j in range(14):
                    sl = box(f'{name}-sl{s}{k}{side}{j}', (pw - 0.08, 0.05, 0.075), (0, -0.025, -wh / 2 + 0.09 + j * (wh - 0.18) / 13), smat, rot=(0.55, 0, 0)); sl.parent = sh
                fr.scale = (1, 1, 1)
                # the frame is a ring: hollow it by shrinking the centre box into two stiles and two rails
                bpy.data.objects.remove(fr)
                for fx in (-1, 1): b2 = box(f'{name}-st{s}{k}{side}{fx}', (0.05, 0.05, wh), (fx * (pw / 2 - 0.025), 0, 0), smat); b2.parent = sh
                for fz in (-1, 1): b2 = box(f'{name}-ra{s}{k}{side}{fz}', (pw, 0.05, 0.05), (0, 0, fz * (wh / 2 - 0.025)), smat); b2.parent = sh
        if s in balcony_rows:
            bx0, bx1 = (bw * 0.15, width - bw * 0.15) if r.random() < 0.5 else (bw * 0.1, bw * 2 - bw * 0.1)
            bwid = bx1 - bx0; by = -0.6
            put(box(f'{name}-slab{s}', (bwid, 1.25, 0.16), ((bx0 + bx1) / 2, by + 0.05, z0 + 0.08), M['concrete'], bevel=0.03))
            put(box(f'{name}-drip{s}', (bwid, 0.04, 0.05), ((bx0 + bx1) / 2, by - 0.55, z0 - 0.02), M['concrete']))
            rz = z0 + 0.16
            tube(f'{name}-rail{s}', [(bx0, by - 0.55, rz + 1.0), (bx1, by - 0.55, rz + 1.0)], 0.025, M['iron']).parent = root
            tube(f'{name}-railb{s}', [(bx0, by - 0.55, rz + 0.12), (bx1, by - 0.55, rz + 0.12)], 0.018, M['iron']).parent = root
            for side in (bx0, bx1): tube(f'{name}-rails{s}{side}', [(side, 0, rz + 1.0), (side, by - 0.55, rz + 1.0)], 0.025, M['iron']).parent = root
            n = int(bwid / 0.12)
            for j in range(n + 1):
                xx = bx0 + j * bwid / n; put(box(f'{name}-bal{s}{j}', (0.018, 0.018, 0.88), (xx, by - 0.55, rz + 0.56), M['iron']))
            # washing on a line across the front, and a pot or two
            tube(f'{name}-line{s}', [(bx0 + 0.1, by - 0.62, rz + 1.25), (bx1 - 0.1, by - 0.62, rz + 1.25)], 0.006, M['iron'], sag=0.08)
            cloths = CLOTH
            xx = bx0 + 0.3
            while xx < bx1 - 0.6:
                cw, ch = r.uniform(0.35, 0.8), r.uniform(0.5, 0.9)
                cm = mat(f'cloth{len(bpy.data.materials)}', r.choice(cloths), 0.95)
                c = plane(f'{name}-cloth{s}{xx:.1f}', cw, ch, (xx + cw / 2, by - 0.62, rz + 1.22 - ch / 2), cm, rot=(math.pi / 2, 0, 0), subdiv=4)
                for v in c.data.vertices: v.co.z += 0.04 * math.sin(v.co.x * 9 + v.co.y * 5)
                c.parent = root; xx += cw + r.uniform(0.05, 0.3)
            for j in range(r.randint(1, 3)):
                px = r.uniform(bx0 + 0.3, bx1 - 0.3); put(cyl(f'{name}-pot{s}{j}', 0.16, 0.3, (px, by - 0.2, rz + 0.15), M['pot']))
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.32, location=(0, 0, 0))
                lf = bpy.context.active_object; bpy.context.scene.collection.objects.unlink(lf); COL.objects.link(lf)
                for v in lf.data.vertices: v.co *= 0.75 + 0.5 * r.random()
                lf.data.materials.append(M['leaf']); lf.location = (px, by - 0.2, rz + 0.5); lf.parent = root
        # air conditioners hung under some windows, their pipe down the wall
        for k in range(bays):
            if r.random() < 0.35:
                cx = k * bw + bw / 2 + (ww / 2 + 0.55) * r.choice((-1, 1)); z = z0 + 0.45
                put(box(f'{name}-ac{s}{k}', (0.82, 0.3, 0.56), (cx, -0.17, z), M['ac'], bevel=0.02))
                for j in range(9): put(box(f'{name}-acg{s}{k}{j}', (0.02, 0.02, 0.44), (cx - 0.3 + j * 0.05, -0.33, z), M['iron']))
                put(cyl(f'{name}-acf{s}{k}', 0.17, 0.03, (cx + 0.18, -0.33, z), M['iron'], rot=(math.pi / 2, 0, 0)))
                tube(f'{name}-acp{s}{k}', [(cx + 0.35, -0.05, z - 0.2), (cx + 0.38, -0.05, z - 1.4)], 0.012, M['pipe']).parent = root
    # downpipes, a door with its step
    for px in (0.25, width - 0.25):
        tube(f'{name}-down{px}', [(px, -0.1, H - 0.4), (px, -0.1, 0.15)], 0.05, M['pipe']).parent = root
    if door_bay is not None:
        cx = door_bay * bw + bw / 2
        put(box(f'{name}-door', (1.1, 0.08, 2.3), (cx, 0.22, 1.15 + 0.15), M['door']))
        put(box(f'{name}-doorframe', (1.36, 0.12, 2.5), (cx, 0.27, 1.25 + 0.15), M['frame']))
        put(box(f'{name}-step', (1.6, 0.45, 0.15), (cx, -0.2, 0.075), M['concrete'], bevel=0.01))
        # the entrance at arm's length (owner's frame 12: bare boxes): panelled door, its handle and lock, a bell panel
        # with buttons and name slots, a wall lamp on a bracket, a worn threshold and a second step
        for pz in (0.75, 1.75):
            put(box(f'{name}-panel{pz}', (0.8, 0.03, 0.7), (cx, 0.17, pz + 0.15), M['door'], bevel=0.008))
        put(cyl(f'{name}-handle', 0.012, 0.14, (cx + 0.4, 0.13, 1.18), M['chrome'], rot=(0, math.pi / 2, 0), n=10))
        put(cyl(f'{name}-rose', 0.03, 0.02, (cx + 0.42, 0.17, 1.18), M['chrome'], rot=(math.pi / 2, 0, 0), n=12))
        put(cyl(f'{name}-lock', 0.018, 0.02, (cx + 0.42, 0.17, 1.32), M['chrome'], rot=(math.pi / 2, 0, 0), n=10))
        put(box(f'{name}-bell', (0.16, 0.03, 0.34), (cx + 0.95, -0.015, 1.45), M['tin'], bevel=0.004))
        for j in range(6):
            put(box(f'{name}-bellb{j}', (0.03, 0.02, 0.03), (cx + 0.9, -0.035, 1.33 + j * 0.045), M['iron']))
            put(box(f'{name}-belln{j}', (0.07, 0.01, 0.025), (cx + 0.97, -0.033, 1.33 + j * 0.045), M['frame']))
        put(box(f'{name}-lampbr', (0.04, 0.3, 0.04), (cx, -0.15, 2.95), M['iron']))
        put(cyl(f'{name}-lampsh', 0.13, 0.2, (cx, -0.3, 2.9), M['frame'], n=16))
        put(box(f'{name}-step2', (1.9, 0.7, 0.12), (cx, -0.45, 0.0), M['concrete'], bevel=0.01))
    if shop:
        # a shop front with a rolled shutter half down
        put(box(f'{name}-shopglass', (width * 0.7, 0.04, 2.6), (width / 2, 0.3, 1.5), M['glass']))
        put(box(f'{name}-roll', (width * 0.72, 0.12, 1.2), (width / 2, 0.05, 2.8), M['tin']))
    return root

# ───────────── the street: asphalt, kerb with thickness, jointed and broken paving ─────────────
box('road', (10, 44, 0.2), (7.25, 16, -0.1), M['asphalt'])
for j in range(44):
    k = box(f'kerb{j}', (0.3, 0.98, 0.32), (2.1, -5.5 + j, 0.02), M['kerb'], bevel=0.03)
    k.rotation_euler = (rnd.uniform(-0.01, 0.01), rnd.uniform(-0.015, 0.015), rnd.uniform(-0.01, 0.01))
# the paving: worn stones of uneven length in uneven rows, dark open joints, dips, broken corners, each its own tone
# within one warm grey (target 07; never blue or pink)
def stone(name, c):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = P(nt)
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 9; nz.inputs['Detail'].default_value = 10
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx = N.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs['Fac'].default_value = 0.4; mx.inputs['Color1'].default_value = (*c, 1)
    L.new(nz.outputs['Color'], mx.inputs['Color2']); L.new(mx.outputs['Color'], b.inputs['Base Color']); setin(b, 'Roughness', 0.9)
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.5; L.new(nz.outputs['Fac'], bump.inputs['Height']); L.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m
STONES = [stone(f'stone{i}', hexc(h)) for i, h in enumerate(('#a39a8b', '#968d7f', '#b0a693', '#8b8376', '#a89d88', '#9d9384'))]
box('bed', (10, 44, 0.1), (-3, 16, 0.07), mat('joint', hexc('#3e3a35'), 0.95))
y = -5.8
while y < 30:
    rh = rnd.uniform(0.5, 0.75); x = -8.0
    while x < 1.9:
        rl = min(rnd.uniform(0.55, 1.0), 1.92 - x)
        if rnd.random() > 0.02:
            z = 0.15 + rnd.uniform(-0.012, 0.004)
            st = box(f'pv{x:.2f}_{y:.2f}', (rl - 0.035, rh - 0.035, 0.05), (x + rl / 2, y + rh / 2, z), rnd.choice(STONES),
                     rot=(rnd.uniform(-0.012, 0.012), rnd.uniform(-0.012, 0.012), rnd.uniform(-0.01, 0.01)), bevel=0.012)
        x += rl
    y += rh
# join the paving into one mesh (thousands of objects render slowly and export as one draw anyway)
bpy.ops.object.select_all(action='DESELECT')
pv = [o for o in COL.objects if o.name.startswith('pv')]
for o in pv: o.select_set(True)
bpy.context.view_layer.objects.active = pv[0]; bpy.ops.object.join(); pv[0].name = 'paving'

# ───────────── the buildings of the corner ─────────────
facade('bldA', (0.2, 8.6, 0), 0, 10.0, 3, M['plasterA'], 4, 11, balcony_rows=(1,), door_bay=1)
facade('bldB', (-4.0, -3.0, 0), math.pi / 2, 9.5, 2, M['plasterB'], 3, 23, balcony_rows=(0, 1), shop=False, door_bay=None)
facade('bldC', (-4.5, 15.0, 0), 0, 4.5, 4, M['plasterC'], 2, 37, balcony_rows=(1, 2, 3), shop=False)
# the walls' bodies behind the facades (closed, so light and shadow are right)
box('bodyA', (10, 8, 10.4), (5.2, 12.95, 5.2), M['plasterA'])
box('bodyB', (8, 9.5, 7.3), (-8.35, 1.75, 3.65), M['plasterB'])
box('bodyC', (4.5, 6, 13.4), (-2.25, 18.35, 6.7), M['plasterC'])
# the alley's side walls between the houses, washing strung across it
box('alleyL', (0.4, 8.5, 9.0), (-4.2, 10.8, 4.5), M['plasterB'])
for j, zz in enumerate((4.2, 5.6, 7.1)):
    tube(f'alleyline{j}', [(-4.0, 9.5 + j * 1.6, zz), (0.2, 9.0 + j * 1.6, zz + 0.2)], 0.006, M['iron'], sag=0.25)
    xx = -3.7
    while xx < -0.4:
        cw, ch = rnd.uniform(0.3, 0.9), rnd.uniform(0.4, 1.0)
        c = plane(f'alleycloth{j}{xx:.1f}', cw, ch, (xx + cw / 2, 9.4 + j * 1.6, zz - 0.25 - ch / 2 + 0.1 * math.sin(xx)), mat(f'ac{j}{xx:.1f}', rnd.choice(CLOTH), 0.95), rot=(math.pi / 2, 0, rnd.uniform(-0.08, 0.08)), subdiv=4)
        xx += cw + rnd.uniform(0.1, 0.5)
# cables sagging across the street and between the houses
for a, b, s in [((-8.7, 6, 9.5), (-1.2, 15.4, 8.8), 0.6), ((-8.7, 9, 9.0), (12, 15.4, 9.8), 1.1), ((-8.7, 12, 10.2), (4, 15.4, 10.4), 0.8), ((14, 0, 8), (14, 30, 8), 0.9)]:
    tube(f'cable{a}', [a, b], 0.012, M['iron'], sag=s)
cyl('pole', 0.13, 9, (14.2, 6, 4.5), M['timber'], n=10)   # a timber pole carrying the wires (reference 08)

# ───────────── the low plaster wall, its coping broken in places ─────────────
box('lowwall', (3.4, 0.6, 1.5), (0.2, 6.2, 0.9), M['wall'], bevel=0.04)
box('pier', (0.7, 0.75, 1.8), (1.95, 6.2, 1.05), M['wall'], bevel=0.04)
box('pierCap', (0.82, 0.86, 0.1), (1.95, 6.2, 2.0), M['concrete'], bevel=0.02)
for j in range(4):
    if rnd.random() < 0.85: box(f'coping{j}', (0.84, 0.72, 0.09), (-1.25 + j * 0.86, 6.2, 1.7), M['concrete'], rot=(0, rnd.uniform(-0.02, 0.02), 0), bevel=0.02)

# ───────────── the kiosk ─────────────
K = Vector((-2.4, 2.4, 0.15))
KIOSK_FIRST = len(COL.objects)
box('k-body', (3.2, 2.6, 2.5), K + Vector((0, 0.4, 1.25)), M['kiosk'], bevel=0.03)
box('k-hole', (2.9, 0.3, 1.25), K + Vector((0, -0.85, 1.75)), M['kioskIn'])
box('k-counter', (3.3, 0.6, 0.08), K + Vector((0, -1.1, 1.08)), M['concrete'], bevel=0.01)
box('k-base', (3.25, 0.5, 1.05), K + Vector((0, -1.0, 0.52)), M['kiosk'], bevel=0.02)
# corrugated awning: a strip of ridges, pitched forward
aw = plane('k-awning', 3.9, 1.9, K + Vector((0, -1.4, 2.75)), M['tin'], rot=(0.28, 0, 0), subdiv=40)
for v in aw.data.vertices: v.co.z += 0.025 * math.sin(v.co.x * 60)
box('k-roof', (3.5, 2.9, 0.12), K + Vector((0, 0.4, 2.56)), M['tin'])
for px in (-1.85, 1.85): cyl(f'k-post{px}', 0.035, 2.6, K + Vector((px, -2.2, 1.3)), M['iron'], n=10)
box('k-fascia', (3.95, 0.06, 0.24), K + Vector((0, -2.25, 2.52)), M['kiosk'], bevel=0.01)
box('k-sign', (1.6, 0.05, 0.5), K + Vector((0, -0.92, 3.0)), mat('signplate', hexc('#e8e2d4'), 0.6), bevel=0.01)
box('k-glass', (1.4, 0.5, 0.45), K + Vector((-0.7, -1.15, 1.35)), mat('kglass', hexc('#9fb3b8'), 0.05), bevel=0.01)
box('k-till', (0.36, 0.3, 0.2), K + Vector((0.9, -1.0, 1.22)), M['ac'], bevel=0.01)
# shelves packed with snacks and boxes (colours away from yellow), papers clipped on strings, scarves hanging
for row in range(4):
    zr = 1.3 + row * 0.3
    box(f'k-shelf{row}', (2.8, 0.35, 0.03), K + Vector((0, -0.55, zr)), M['kioskIn'])
    x = -1.35
    while x < 1.35:
        w = rnd.uniform(0.07, 0.16); h = rnd.uniform(0.12, 0.26)
        box(f'k-g{row}{x:.2f}', (w, 0.14, h), K + Vector((x + w / 2, -0.62, zr + h / 2 + 0.015)), mat(f'good{rnd.randrange(10)}', rnd.choice(GOODS), 0.45))
        x += w + 0.012
for j in range(34):
    x = -1.6 + (j % 17) * 0.19; c = rnd.choice(GOODS)
    p = plane(f'k-pack{j}', 0.15, 0.22, K + Vector((x, -1.42 - 0.6 * (j // 17), 2.3 - (j % 3) * 0.24)), mat(f'pack{j % 10}', c, 0.35), rot=(math.pi / 2 - 0.1, 0, rnd.uniform(-0.1, 0.1)))
tube('k-string', [K + Vector((-1.6, -1.45, 2.38)), K + Vector((1.6, -1.45, 2.38))], 0.004, M['iron'], sag=0.04)
for j in range(6):
    plane(f'k-paper{j}', 0.38, 0.55, K + Vector((-1.5 + j * 0.5, -1.27, 0.7)), M['paper'], rot=(math.pi / 2, 0, rnd.uniform(-0.06, 0.06)))
for j in range(3):
    box(f'k-stack{j}', (0.42, 0.3, 0.1 + 0.05 * j), K + Vector((-1.1 + j * 0.5, -1.15, 1.17 + 0.05 * j)), M['paper'])
for j in range(3):
    plane(f'k-scarf{j}', 0.2, 1.3, K + Vector((1.75, -0.8 + j * 0.35, 1.7)), M['scarf'], rot=(math.pi / 2, 0, math.pi / 2), subdiv=6)
box('k-crate', (0.6, 0.45, 0.4), K + Vector((-1.0, -1.7, 0.2)), M['door'], bevel=0.01)
# turn the whole kiosk to face the walk and the camera (its counter toward +x/-y)
kroot = link(bpy.data.objects.new('kiosk', None)); kroot.location = K
for o in list(COL.objects)[KIOSK_FIRST:]:
    if o is kroot or o.parent: continue
    o.parent = kroot; o.matrix_parent_inverse = Matrix.Translation(K).inverted()
kroot.rotation_euler = (0, 0, math.radians(90))

# ───────────── the bicycle, leaning on the wall ─────────────
def bicycle(loc, rz):
    root = link(bpy.data.objects.new('bike', None)); root.location = loc; root.rotation_euler = (0, 0.12, rz)
    for wx in (-0.52, 0.52):
        w = link(bpy.data.objects.new(f'wheel{wx}', None)); w.parent = root; w.location = (wx, 0, 0.34)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.33, minor_radius=0.018, major_segments=48, minor_segments=8)
        t = bpy.context.active_object; sc.collection.objects.unlink(t); COL.objects.link(t); t.rotation_euler = (math.pi / 2, 0, 0); t.parent = w; t.data.materials.append(M['tyre'])
        for p in t.data.polygons: p.use_smooth = True
        for k in range(18):
            a = k / 18 * 2 * math.pi; sp = tube(f'spoke{wx}{k}', [(0, 0, 0), (0.31 * math.cos(a), 0, 0.31 * math.sin(a))], 0.0018, M['chrome']); sp.parent = w
        cyl(f'hub{wx}', 0.03, 0.09, (0, 0, 0), M['chrome'], rot=(math.pi / 2, 0, 0)).parent = w
    pts = {'rear': (-0.52, 0, 0.34), 'crank': (0, 0, 0.3), 'seat': (-0.12, 0, 0.82), 'head': (0.42, 0, 0.84), 'front': (0.52, 0, 0.34)}
    for a, b in [('rear', 'crank'), ('crank', 'seat'), ('seat', 'head'), ('crank', 'head'), ('rear', 'seat'), ('head', 'front')]:
        tube(f'fr{a}{b}', [pts[a], pts[b]], 0.017, M['rust']).parent = root
    box('saddle', (0.24, 0.1, 0.05), (-0.14, 0, 0.92), M['tyre'], bevel=0.02).parent = root
    tube('stem', [(0.42, 0, 0.84), (0.38, 0, 1.0)], 0.015, M['chrome']).parent = root
    tube('bars', [(0.38, -0.25, 1.02), (0.38, 0.25, 1.02)], 0.013, M['chrome']).parent = root
    cyl('crankd', 0.09, 0.02, (0, 0.03, 0.3), M['chrome'], rot=(math.pi / 2, 0, 0)).parent = root
bicycle((0.6, 5.62, 0.17), 0.0)

# ───────────── light: a low warm sun with long shadows, the sky's fill ─────────────
w = bpy.data.worlds.new('sky'); sc.world = w; w.use_nodes = True
sky = w.node_tree.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'NISHITA'
sky.sun_elevation = math.radians(5 if DUSK else 19); sky.sun_rotation = math.radians(250 if DUSK else 235)
sky.air_density = 1.4; sky.dust_density = 2.2 if DUSK else 1.4; sky.sun_disc = False
w.node_tree.links.new(sky.outputs['Color'], w.node_tree.nodes['Background'].inputs['Color'])
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.22 if DUSK else 0.3
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.4 if DUSK else 3.6; sun.angle = math.radians(1.2)
sun.color = (1.0, 0.62, 0.38) if DUSK else (1.0, 0.82, 0.66)   # orange-amber, never yellow (rule 8)
so = link(bpy.data.objects.new('sun', sun))
el = math.radians(7 if DUSK else 16); az = math.radians(115 if DUSK else 118)   # azimuth from +x, counter-clockwise: low over the road behind the lens on the right, the fronts lit warm, shadows long to the back-left
Ldir = Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
so.rotation_euler = (-Ldir).to_track_quat('-Z', 'Y').to_euler()
sky.sun_elevation = el; sky.sun_rotation = math.atan2(Ldir.x, Ldir.y)

# ───────────── target 07's camera: low, along the pavement, the kiosk on the left ─────────────
cam = bpy.data.cameras.new('cam'); cam.lens = 24; co = link(bpy.data.objects.new('cam', cam)); sc.camera = co
co.location = (0.5, -1.6, 1.1); co.rotation_euler = Euler((math.radians(88), 0, math.radians(8)))
cam.lens = 24
# two stand-in children for scale (target 07): one crouching at 0.8 m, one sitting at 0.7 m
for nm, (cx, cy, hh) in {'kid1': (0.2, 1.6, 0.8), 'kid2': (1.2, 3.6, 0.7)}.items():
    cyl(nm, 0.17, hh - 0.2, (cx, cy, 0.15 + (hh - 0.2) / 2), mat('kidshirt', hexc('#b93a32'), 0.8))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11, location=(cx, cy, 0.15 + hh - 0.08)); hd = bpy.context.active_object; hd.data.materials.append(mat('kidskin', hexc('#c99a7a'), 0.6))
sc.view_settings.exposure = -0.2
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.name for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
sc.view_settings.look = 'None'

if RENDER:
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = 24 if QUICK else 96; sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = (632, 424) if QUICK else (1264, 848)
    sc.cycles.max_bounces = 4; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    sc.render.filepath = RENDER; sc.render.image_settings.file_format = 'PNG'
    tris = 0
    dg = bpy.context.evaluated_depsgraph_get()
    for o in COL.all_objects:
        if o.type in ('MESH', 'CURVE'):
            try:
                me = o.evaluated_get(dg).to_mesh(); tris += sum(len(p.vertices) - 2 for p in me.polygons); o.evaluated_get(dg).to_mesh_clear()
            except Exception: pass
    print('CORNER_TRIS', tris, 'objects', len(COL.all_objects))
    bpy.ops.render.render(write_still=True)
