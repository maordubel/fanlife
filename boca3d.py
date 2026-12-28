"""THE FIRST SHIP — Boca Juniors colours film. Blender (bpy, Cycles CPU) scene + shot builder.
LIFE cast and props (FAN LIFE, public/life) + procedural La Boca harbour, iron bridge, steamship, Swedish flag, kit.
Colour embargo: no saturated blue or yellow on screen before the flag (shots before 'reveal').

python3 -I boca3d.py <shot> <h|v> <first> <last> <outdir> [scale] [samples]
"""
import bpy, bmesh, math, random, sys, os, json
from mathutils import Vector

ROOT = os.environ.get('BOCA_ROOT', os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'assets')
FPS = 24
DUR = json.load(open(os.path.join(ROOT, 'vo', 'durations.json')))
C = bpy.context


def hexc(h, a=1.0):
    h = h.lstrip('#'); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), a)


PAL = dict(rust='#9c3b2a', teal='#2f6f6a', pink='#c98a86', cream='#d9cdb4', olive='#6d6a3c', terra='#b35a3a',
           sage='#7d8b78', plum='#6e4a5a', iron='#2b2a28', wood='#6b4f36', wood2='#5a4330', water='#2e3326',
           fog='#c9bcaa', hull='#1c1b1a', red='#7a2a22', white='#e9e4d8', funnel='#24211e')
BLUE, GOLD = '#0f3a8f', '#f3b512'          # Boca (after the reveal)
SWE_B, SWE_Y = '#006aa7', '#fecc02'        # Swedish flag


# ---------------------------------------------------------------- scene, fog, materials
def reset(fog_density=0.012, fog='#c9bcaa', sun_elev=8, sun_az=100, sun_energy=2.2, world=0.9):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = C.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2
    sc.cycles.transparent_max_bounces = 6; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    sc.render.fps = FPS
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[1].default_value = world
    nt = w.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    up = nt.nodes.new('ShaderNodeMath'); up.operation = 'POWER'; up.inputs[1].default_value = 0.6
    cl = nt.nodes.new('ShaderNodeMath'); cl.operation = 'MAXIMUM'; cl.inputs[1].default_value = 0.0
    nt.links.new(sep.outputs['Z'], cl.inputs[0]); nt.links.new(cl.outputs[0], up.inputs[0])
    grad = nt.nodes.new('ShaderNodeMix'); grad.data_type = 'RGBA'
    zen = Vector(hexc(fog)[:3]) * 0.72
    grad.inputs['A'].default_value = hexc(fog); grad.inputs['B'].default_value = (zen.x * 0.9, zen.y * 0.95, zen.z * 1.08, 1)
    nt.links.new(up.outputs[0], grad.inputs['Factor'])
    el, az = math.radians(sun_elev), math.radians(sun_az)
    sd = Vector((math.sin(az) * math.cos(el) * -1, math.cos(az) * math.cos(el), math.sin(el)))
    sd = Vector((-math.sin(math.radians(sun_az)) * math.cos(el), math.cos(math.radians(sun_az)) * math.cos(el), math.sin(el)))
    dp = nt.nodes.new('ShaderNodeVectorMath'); dp.operation = 'DOT_PRODUCT'; dp.inputs[1].default_value = (-sd.x, -sd.y, sd.z)
    nt.links.new(tc.outputs['Generated'], dp.inputs[0])
    gc = nt.nodes.new('ShaderNodeMath'); gc.operation = 'MAXIMUM'; gc.inputs[1].default_value = 0.0
    nt.links.new(dp.outputs['Value'], gc.inputs[0])
    gp = nt.nodes.new('ShaderNodeMath'); gp.operation = 'POWER'; gp.inputs[1].default_value = 6.0
    nt.links.new(gc.outputs[0], gp.inputs[0])
    gm = nt.nodes.new('ShaderNodeMath'); gm.operation = 'MULTIPLY'; gm.inputs[1].default_value = 0.9 if sun_energy > 0 else 0.0
    nt.links.new(gp.outputs[0], gm.inputs[0])
    glow = nt.nodes.new('ShaderNodeMix'); glow.data_type = 'RGBA'; glow.blend_type = 'ADD'
    glow.inputs['B'].default_value = hexc('#ffb36b')
    nt.links.new(gm.outputs[0], glow.inputs['Factor']); nt.links.new(grad.outputs['Result'], glow.inputs['A'])
    nt.links.new(glow.outputs['Result'], bg.inputs[0])
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(90 - sun_elev), 0, math.radians(sun_az))
    sun.data.energy = sun_energy; sun.data.color = hexc('#ffd2a0')[:3]; sun.data.angle = math.radians(3)
    sc['fog'] = fog; sc['fog_density'] = fog_density
    return sc


MATS = {}


def mat(name, color, rough=0.8, metal=0.0, emit=0.0, ecol=None, bump=None):
    key = name
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(color) if isinstance(color, str) else color
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = hexc(ecol or color); b.inputs['Emission Strength'].default_value = emit
    if bump:  # ('wave'|'noise', scale, strength)
        kind, sc_, st = bump
        tc = nt.nodes.new('ShaderNodeTexCoord')
        if kind == 'wave':
            t = nt.nodes.new('ShaderNodeTexWave'); t.wave_type = 'BANDS'; t.bands_direction = 'X'
            t.inputs['Scale'].default_value = sc_; nt.links.new(tc.outputs['Object'], t.inputs['Vector'])
        else:
            t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc_
            nt.links.new(tc.outputs['Object'], t.inputs['Vector'])
        bn = nt.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = st
        nt.links.new(t.outputs['Fac'], bn.inputs['Height']); nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    MATS[key] = m
    return m


def fog_all(sc):
    """Distance fog in every material (cheap, no volumes): mix toward the fog colour by camera depth."""
    col = hexc(sc['fog']); dens = sc['fog_density']
    for m in bpy.data.materials:
        if not m.use_nodes or m.get('fogged'): continue
        nt = m.node_tree
        out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None) or \
            next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        if not out or not out.inputs['Surface'].is_linked: continue
        src = out.inputs['Surface'].links[0].from_socket
        cam = nt.nodes.new('ShaderNodeCameraData')
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = -dens
        ex = nt.nodes.new('ShaderNodeMath'); ex.operation = 'EXPONENT'
        inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
        nt.links.new(cam.outputs['View Z Depth'], mul.inputs[0]); nt.links.new(mul.outputs[0], ex.inputs[0])
        nt.links.new(ex.outputs[0], inv.inputs[1])
        em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = col
        em.inputs['Strength'].default_value = sc.world.node_tree.nodes['Background'].inputs[1].default_value
        mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(inv.outputs[0], mix.inputs[0]); nt.links.new(src, mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs['Surface'])
        m['fogged'] = 1
    for m in bpy.data.materials:
        try: m.cycles.emission_sampling = 'NONE'
        except Exception: pass


def obj(name, mesh, m=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    o = bpy.data.objects.new(name, mesh); C.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = scale
    if m: o.data.materials.append(m)
    return o


def box(name, size, loc, m, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bm.to_mesh(me); bm.free()
    return obj(name, me, m, loc, rot, size)


def cyl(name, r, h, loc, m, rot=(0, 0, 0), seg=12):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return obj(name, me, m, loc, rot)


def rod(name, a, b, r, m):
    a, b = Vector(a), Vector(b); d = b - a
    o = cyl(name, r, d.length, (a + b) / 2, m, seg=6)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return o


def glb(path, loc=(0, 0, 0), rot_z=0.0, scale=1.0, size=None, center=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(A, path))
    new = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in new if o.parent is None]
    for o in new:
        if o.name.startswith('Icosphere'): o.hide_render = True; o.hide_viewport = True
    for r in roots:
        r.rotation_mode = 'XYZ'
        r.location = (0, 0, 0); r.rotation_euler = (0, 0, 0); r.scale = (1, 1, 1)
    if size or center is not None:
        C.view_layer.update()
        pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' and not o.hide_render for c in o.bound_box]
        lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
        hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
        if size: scale = scale * size / max(hi - lo)
        if center is not None:      # put the bbox centre (x,y) and bottom or centre z at loc
            off = -(lo + hi) / 2 * scale
            if center == 'bottom': off.z = -lo.z * scale
        else:
            off = Vector((0, 0, -lo.z * scale))
    else:
        off = Vector((0, 0, 0))
    for r in roots:
        r.scale = (scale, scale, scale); r.rotation_euler = (0, 0, rot_z)
        c_, s_ = math.cos(rot_z), math.sin(rot_z)
        r.location = Vector(loc) + Vector((off.x * c_ - off.y * s_, off.x * s_ + off.y * c_, off.z))
    return new, roots


# ---------------------------------------------------------------- the LIFE cast
def person(cid, loc, rot_z, clip, start=0, top='#d9cdb4', trim='#5a4330', speed=1.0, hide_extras=True, kit=None, acc=()):
    new, roots = glb(f'c_{cid}.glb', loc, rot_z)
    arm = next(o for o in new if o.type == 'ARMATURE')
    for o in new:
        n = o.name.lower()
        if hide_extras and ('flag' in n or 'scarf' in n or 'stick' in n): o.hide_render = True
        base = o.name.split('.')[0]
        if base.startswith('Acc_') or base.startswith('Look_'): o.hide_render = base not in acc
        if base == 'Hair_hat': o.hide_render = 'Acc_cap_flat' not in acc
        if base == 'Hair' and 'Acc_cap_flat' in acc: o.hide_render = True
    # costume: 1900s (no denim blue), tints
    for o in new:
        if o.type != 'MESH': continue
        for i, mm in enumerate(o.data.materials):
            if mm is None: continue
            if mm.get('dressed'): continue
            m2 = mm.copy(); o.data.materials[i] = m2; m2['dressed'] = 1
            b = next((n for n in m2.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if not b: continue
            nm = mm.name
            if nm.startswith('tint_top'):
                if kit: kit_pattern(m2, b, kit)
                else: set_color(m2, b, top)
            elif nm.startswith('tint_trim'):
                set_color(m2, b, trim if not kit else BLUE)
            elif 'clothes' in nm or 'shoes' in nm:
                l = b.inputs['Base Color'].links
                if l:
                    hs = m2.node_tree.nodes.new('ShaderNodeHueSaturation')
                    hs.inputs['Saturation'].default_value = 0.12; hs.inputs['Value'].default_value = 0.55
                    hs.inputs['Hue'].default_value = 0.53 if not kit else 0.5
                    m2.node_tree.links.new(l[0].from_socket, hs.inputs['Color'])
                    tintn = m2.node_tree.nodes.new('ShaderNodeMix'); tintn.data_type = 'RGBA'; tintn.blend_type = 'MULTIPLY'
                    tintn.inputs['Factor'].default_value = 1.0; tintn.inputs['B'].default_value = hexc('#b49a7c')
                    m2.node_tree.links.new(hs.outputs['Color'], tintn.inputs['A'])
                    m2.node_tree.links.new(tintn.outputs['Result'], b.inputs['Base Color'])
    act = next((a for a in bpy.data.actions if a.name == clip or a.name.startswith(clip + '_') or a.name.split('.')[0] == clip), None)
    # the importer names actions per object; pick the one bound to this armature's clip
    cands = [a for a in bpy.data.actions if a.name.split('_' + arm.name)[0] == clip or a.name == clip]
    if cands: act = cands[-1]
    arm.animation_data_create()
    if act:
        tr = arm.animation_data.nla_tracks.new(); st = tr.strips.new(clip, int(start), act)
        st.repeat = 1.0 if clip == 'sit' else 30.0; st.scale = 1.0 / speed
        try: st.action_slot = act.slots[0]
        except Exception: pass
    arm.animation_data.action = None
    return arm, new


def set_color(m, b, col):
    nt = m.node_tree; l = b.inputs['Base Color'].links
    rgb = nt.nodes.new('ShaderNodeRGB'); rgb.outputs[0].default_value = hexc(col)
    if l:
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
        # keep cloth detail: luminance of the texture times our colour
        bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(l[0].from_socket, bw.inputs[0])
        g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY_ADD'; g.inputs[1].default_value = 0.6; g.inputs[2].default_value = 0.55
        nt.links.new(bw.outputs[0], g.inputs[0])
        nt.links.new(g.outputs[0], mix.inputs['A']); nt.links.new(rgb.outputs[0], mix.inputs['B'])
        nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    else:
        nt.links.new(rgb.outputs[0], b.inputs['Base Color'])


def kit_pattern(m, b, kind):
    """Shirt pattern in object space of the body: 'band' (Boca, horizontal gold band at the chest)."""
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    z0, w = kind  # chest height, half width (m, object space)
    d = nt.nodes.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; d.inputs[1].default_value = z0
    nt.links.new(sep.outputs['Z'], d.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; nt.links.new(d.outputs[0], ab.inputs[0])
    lt = nt.nodes.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = w
    nt.links.new(ab.outputs[0], lt.inputs[0])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = hexc(BLUE); mix.inputs['B'].default_value = hexc(GOLD)
    nt.links.new(lt.outputs[0], mix.inputs['Factor']); nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])


# ---------------------------------------------------------------- La Boca: water, houses, dock, bridge
def water(size=900, col=PAL['water']):
    me = bpy.data.meshes.new('water'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2)
    bm.to_mesh(me); bm.free()
    m = bpy.data.materials.new('water'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(col); b.inputs['Roughness'].default_value = 0.08
    b.inputs['Specular IOR Level'].default_value = 0.6
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.35, 1.2, 1.0)
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 1.6
    nz.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    bn = nt.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = 0.22
    nt.links.new(nz.outputs['Fac'], bn.inputs['Height']); nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    w = nz.inputs['W']; w.default_value = 0; w.keyframe_insert('default_value', frame=0)
    w.default_value = 12; w.keyframe_insert('default_value', frame=2400)
    o = obj('water', me, m)
    return o


def house(x, y, w, d, h, col, rot_z=0.0, stilt=1.3, seed=0):
    rnd = random.Random(seed)
    g = []
    wall = mat('tin_' + col, PAL[col], 0.62, 0.15, bump=('wave', 22, 0.35))
    roof = mat('roof', '#5d4a3e', 0.55, 0.35, bump=('wave', 18, 0.4))
    wood = mat('wood', PAL['wood'], 0.9, bump=('noise', 30, 0.2))
    frame = mat('frame', PAL['white'], 0.7)
    dark = mat('window', '#141210', 0.3)
    base = Vector((x, y, 0))
    def L(v):
        v = Vector(v); c, s = math.cos(rot_z), math.sin(rot_z)
        return base + Vector((v.x * c - v.y * s, v.x * s + v.y * c, v.z))
    for sx in (-1, 1):
        for sy in (-1, 1):
            g.append(cyl('stilt', 0.09, stilt + 0.4, L((sx * (w / 2 - 0.2), sy * (d / 2 - 0.2), (stilt + 0.4) / 2 - 0.4)), wood))
    body = box('house', (w, d, h), L((0, 0, stilt + h / 2)), wall, (0, 0, rot_z)); g.append(body)
    # pitched roof: two slabs
    for s in (-1, 1):
        r = box('roof', (w + 0.5, d / 2 + 0.45, 0.08), L((0, s * d / 4, stilt + h + 0.45)), roof, (s * math.radians(-24), 0, rot_z))
        g.append(r)
    # windows and a door on the river side (-y)
    n = max(1, int(w // 1.6))
    for i in range(n):
        wx = -w / 2 + (i + 0.5) * w / n
        for fl in range(int(h // 2.6)):
            z = stilt + 1.2 + fl * 2.6
            g.append(box('win', (0.62, 0.06, 0.95), L((wx, -d / 2 - 0.02, z + 0.4)), dark, (0, 0, rot_z)))
            g.append(box('wfr', (0.78, 0.04, 1.1), L((wx, -d / 2 - 0.0, z + 0.4)), frame, (0, 0, rot_z)))
    if h > 4.5 and rnd.random() < 0.8:   # iron balcony
        g.append(box('balc', (w * 0.7, 0.7, 0.06), L((0, -d / 2 - 0.35, stilt + 2.6)), mat('ironm', PAL['iron'], 0.5, 0.6), (0, 0, rot_z)))
        for k in range(9):
            bx = -w * 0.35 + k * w * 0.7 / 8
            g.append(rod('rail', L((bx, -d / 2 - 0.68, stilt + 2.6)), L((bx, -d / 2 - 0.68, stilt + 3.5)), 0.015, mat('ironm', PAL['iron'], 0.5, 0.6)))
        g.append(rod('railt', L((-w * 0.35, -d / 2 - 0.68, stilt + 3.5)), L((w * 0.35, -d / 2 - 0.68, stilt + 3.5)), 0.02, mat('ironm', PAL['iron'], 0.5, 0.6)))
    return g


def la_boca_row(y0=14, x0=-40, x1=60, seed=3, rows=2):
    rnd = random.Random(seed)
    cols = ['rust', 'teal', 'pink', 'cream', 'olive', 'terra', 'sage', 'plum']
    for r in range(rows):
        x = x0 + rnd.uniform(0, 2)
        while x < x1:
            w = rnd.uniform(4.2, 7.5); h = rnd.choice([3.4, 4.0, 5.6, 6.2])
            house(x + w / 2, y0 + r * 9 + rnd.uniform(-0.6, 0.6), w, rnd.uniform(5, 7), h, rnd.choice(cols),
                  stilt=1.4 if r == 0 else 2.2, seed=rnd.randint(0, 999))
            x += w + rnd.uniform(0.6, 2.2)


def dock(x0=-30, x1=40, y=8, depth=5, z=1.1):
    wood = mat('plank', PAL['wood2'], 0.85, bump=('wave', 6, 0.5))
    box('dock', (x1 - x0, depth, 0.25), ((x0 + x1) / 2, y, z), wood)
    pile = mat('pile', '#3d3127', 0.9)
    for x in range(int(x0), int(x1), 3):
        cyl('pile', 0.18, 3.2, (x, y - depth / 2 + 0.2, z - 1.4), pile)
    bol = mat('bollard', PAL['iron'], 0.4, 0.7)
    for x in range(int(x0) + 2, int(x1), 9):
        cyl('bollard', 0.18, 0.5, (x, y - depth / 2 + 0.5, z + 0.35), bol)
    return z + 0.125


def iron_bridge(x=0, y=-2, length=60, z=3.2):
    """A riveted iron swing-bridge deck crossing the river along Y (generic; not the 1914 transporter)."""
    ir = mat('bridge', '#3a3631', 0.45, 0.65)
    box('deck', (5.2, length, 0.4), (x, y, z), ir)
    for s in (-1, 1):
        box('chord_b', (0.25, length, 0.35), (x + s * 2.6, y, z + 0.3), ir)
        box('chord_t', (0.22, length, 0.16), (x + s * 2.6, y, z + 1.17), ir)
        for k in range(int(length // 2.5) + 1):
            yy = y - length / 2 + k * 2.5
            rod('post', (x + s * 2.6, yy, z + 0.3), (x + s * 2.6, yy, z + 1.2), 0.05, ir)
            rod('diag', (x + s * 2.6, yy, z + 0.3), (x + s * 2.6, yy + 2.5, z + 1.2), 0.04, ir)
    for k in range(-1, 2):
        cyl('pier', 1.1, z + 2, (x, y + k * length / 3, (z - 2) / 2 - 0.5), mat('stone', '#6d665c', 0.9, bump=('noise', 4, 0.3)), seg=16)
    return z + 0.2


def lamps(xs, y, z, rot=0):
    for x in xs:
        glb('prop_street-lamp.glb', (x, y, z), rot, size=4.2, center='bottom')


def crates(spots, z):
    for i, (x, y, r) in enumerate(spots):
        glb('prop_crate-wood.glb' if i % 2 else 'prop_crate-wood-2.glb', (x, y, z), r, size=0.75, center='bottom')


# ---------------------------------------------------------------- the ship and the flag
def flag_material(revealed=True):
    m = bpy.data.materials.new('flag_swe'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.85; b.inputs['Sheen Weight'].default_value = 0.4
    uv = nt.nodes.new('ShaderNodeUVMap'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(uv.outputs[0], sep.inputs[0])
    def band(axis, lo, hi):
        a = nt.nodes.new('ShaderNodeMath'); a.operation = 'GREATER_THAN'; a.inputs[1].default_value = lo
        c = nt.nodes.new('ShaderNodeMath'); c.operation = 'LESS_THAN'; c.inputs[1].default_value = hi
        nt.links.new(sep.outputs[axis], a.inputs[0]); nt.links.new(sep.outputs[axis], c.inputs[0])
        mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; nt.links.new(a.outputs[0], mm.inputs[0]); nt.links.new(c.outputs[0], mm.inputs[1])
        return mm
    v = band('X', 5 / 16, 7 / 16); h = band('Y', 4 / 10, 6 / 10)
    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; nt.links.new(v.outputs[0], mx.inputs[0]); nt.links.new(h.outputs[0], mx.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = hexc(SWE_B) if revealed else hexc('#3a3a3a')
    mix.inputs['B'].default_value = hexc(SWE_Y) if revealed else hexc('#5a5a5a')
    nt.links.new(mx.outputs[0], mix.inputs['Factor']); nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Emission Color'].default_value = (1, 1, 1, 1)
    nt.links.new(mix.outputs['Result'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.22 if revealed else 0.0
    if revealed: m['fogged'] = 1
    return m


def flag(loc, size=(3.2, 2.0), rot_z=0.0, revealed=True, amp=0.42, speed=1.0):
    me = bpy.data.meshes.new('flag'); bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=40, y_segments=24, size=0.5)
    bm.to_mesh(me); bm.free()
    uvl = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uvl.data[li].uv = (co.x + 0.5, co.y + 0.5)
    for v in me.vertices:   # hoist edge at x=0
        v.co.x += 0.5
    o = obj('flag', me, flag_material(revealed), loc, (math.radians(90), 0, rot_z), (size[0], size[1], 1))
    # waving: two wave modifiers + a weight so the hoist stays still
    vg = o.vertex_groups.new(name='free')
    for v in me.vertices: vg.add([v.index], min(1.0, v.co.x * 1.6), 'REPLACE')
    for i, (scale_, h, sp) in enumerate([(0.55, amp, 1.0), (0.26, amp * 0.45, 1.6), (0.15, amp * 0.22, 2.3)]):
        tex = bpy.data.textures.new(f'flagwave{i}', 'WOOD'); tex.wood_type = 'BANDS'; tex.noise_basis_2 = 'SIN'
        tex.noise_scale = scale_; tex.turbulence = 0.0
        drv = bpy.data.objects.new(f'flagwind{i}', None); C.scene.collection.objects.link(drv)
        drv.parent = o; drv.rotation_euler = (0, 0, math.radians(8 * i))
        drv.location = (0, 0, 0); drv.keyframe_insert('location', frame=0)
        drv.location = (-60 * sp * speed, 0, 0); drv.keyframe_insert('location', frame=2400)
        try:
            for fc in drv.animation_data.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        except Exception:
            try:
                for cb in drv.animation_data.action.layers[0].strips[0].channelbags:
                    for fc in cb.fcurves:
                        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
            except Exception: pass
        dm = o.modifiers.new(f'wave{i}', 'DISPLACE'); dm.texture = tex; dm.texture_coords = 'OBJECT'; dm.texture_coords_object = drv
        dm.direction = 'Z'; dm.strength = h; dm.mid_level = 0.5; dm.vertex_group = 'free'
    o.modifiers.new('sub', 'SUBSURF').levels = 1
    for p in me.polygons: p.use_smooth = True
    sol = o.modifiers.new('solid', 'SOLIDIFY'); sol.thickness = 0.004
    return o


def ship(x=0, y=0, rot_z=0.0, flag_revealed=True, L=58.0, W=9.0, H=6.5):
    """A 1900s cargo steamer (generic). Origin at the waterline, bow toward +X."""
    hull = mat('hull', PAL['hull'], 0.45, 0.2); anti = mat('antif', PAL['red'], 0.6)
    white = mat('super', PAL['white'], 0.55); fun = mat('funnel', PAL['funnel'], 0.5, 0.2)
    deckm = mat('deckw', '#8a7258', 0.8, bump=('wave', 10, 0.3)); rig = mat('rig', '#1a1816', 0.6, 0.3)
    me = bpy.data.meshes.new('hull'); bm = bmesh.new()
    nx, prof = 26, []
    for i in range(nx + 1):
        t = i / nx; xx = -L / 2 + t * L
        # beam: full amidships, fine bow (+x), rounded stern (-x)
        if t > 0.72: wf = math.cos((t - 0.72) / 0.28 * math.pi / 2) ** 0.9
        elif t < 0.12: wf = 0.55 + 0.45 * math.sin(t / 0.12 * math.pi / 2)
        else: wf = 1.0
        sheer = 0.9 * ((2 * t - 1) ** 2)
        prof.append((xx, max(wf, 0.02) * W / 2, H + sheer))
    rings = []
    for xx, hw, top in prof:
        ring = [bm.verts.new((xx, -hw, top)), bm.verts.new((xx, -hw, -1.6)), bm.verts.new((xx, -hw * 0.75, -3.0)),
                bm.verts.new((xx, hw * 0.75, -3.0)), bm.verts.new((xx, hw, -1.6)), bm.verts.new((xx, hw, top))]
        rings.append(ring)
    for a, b in zip(rings[:-1], rings[1:]):
        for k in range(5):
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bm.normal_update(); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    H_ = obj('hull', me, hull)
    # antifouling below the waterline as a separate slightly larger skirt
    sk = box('boot', (L * 0.86, W * 1.0, 0.5), (-L * 0.04, 0, -0.1), anti)
    parts = [H_, sk]
    parts.append(box('deck', (L * 0.9, W * 0.92, 0.1), (-L * 0.03, 0, H + 0.05), deckm))
    parts.append(box('bridgehouse', (8, W * 0.7, 3.2), (L * 0.04, 0, H + 1.65), white))
    parts.append(box('bridgetop', (9, W * 0.85, 0.2), (L * 0.04, 0, H + 3.3), white))
    for k in range(6):
        parts.append(box('port', (0.6, 0.1, 0.6), (L * 0.04 - 3 + k * 1.2, -W * 0.35 - 0.02, H + 2.0), mat('glass', '#20262a', 0.1)))
    parts.append(box('poop', (9, W * 0.8, 2.4), (-L * 0.36, 0, H + 1.2), white))
    parts.append(box('fc', (7, W * 0.6, 2.0), (L * 0.36, 0, H + 1.6), white))
    f = cyl('funnel', 1.3, 6.5, (-L * 0.06, 0, H + 3.25 + 1.0), fun, seg=20); parts.append(f)
    parts.append(cyl('funnel_band', 1.33, 0.9, (-L * 0.06, 0, H + 5.6), mat('fband', '#e9e4d8', 0.6), seg=20))
    m1 = cyl('mast_f', 0.22, 19, (L * 0.25, 0, H + 9.5), rig); m2 = cyl('mast_a', 0.22, 17, (-L * 0.25, 0, H + 8.5), rig)
    parts += [m1, m2]
    for mx, top in ((L * 0.25, H + 18.5), (-L * 0.25, H + 16.5)):
        parts.append(rod('yard', (mx, -3, top - 3), (mx, 3, top - 3), 0.1, rig))
        for s in (-1, 1):
            parts.append(rod('shroud', (mx, 0, top), (mx - 1.5, s * W / 2, H + 0.3), 0.03, rig))
    parts.append(rod('stay', (L * 0.25, 0, H + 18.5), (L / 2 + 1, 0, H + 1.6), 0.03, rig))
    parts.append(rod('stay2', (L * 0.25, 0, H + 18.5), (-L * 0.25, 0, H + 16.5), 0.03, rig))
    stripe = mat('sheer', '#cfc6b2', 0.5)
    for sd in (-1, 1):
        for k in range(nx):
            xa, hwa, ta = prof[k]; xb, hwb, tb = prof[k + 1]
            parts.append(rod('sheerline', (xa, sd * (hwa + 0.03), ta - 0.35), (xb, sd * (hwb + 0.03), tb - 0.35), 0.09, stripe))
        for k in range(4, nx - 5):
            xx, hw, top = prof[k]
            for j in (0, 1):
                p = cyl('porthole', 0.22, 0.12, (xx + j * L / nx / 2, sd * (hw + 0.02), top - 1.6), mat('glass', '#20262a', 0.1), (math.radians(90), 0, 0), seg=10)
                parts.append(p)
    railm = mat('rail', '#e6dfd0', 0.6)
    for sd in (-1, 1):
        for k in range(1, nx):
            xa, hwa, ta = prof[k]; xb, hwb, tb = prof[k + 1] if k + 1 <= nx else prof[k]
            parts.append(rod('rail', (xa, sd * hwa * 0.98, ta + 1.0), (xb, sd * hwb * 0.98, tb + 1.0), 0.03, railm))
            parts.append(rod('stanchion', (xa, sd * hwa * 0.98, ta), (xa, sd * hwa * 0.98, ta + 1.0), 0.025, railm))
    for sd in (-1, 1):
        for bx in (-L * 0.14, L * 0.0):
            parts.append(box('lifeboat', (6.0, 1.7, 1.0), (bx, sd * W * 0.36, H + 3.9), mat('boat', '#ece6da', 0.5)))
            for dx in (-2.4, 2.4):
                parts.append(rod('davit', (bx + dx, sd * W * 0.32, H + 0.1), (bx + dx, sd * W * 0.38, H + 4.6), 0.06, rig))
    parts.append(cyl('anchor', 0.5, 0.25, (L * 0.44, -W * 0.22, H - 1.2), mat('ironm', PAL['iron'], 0.5, 0.6), (math.radians(90), 0, 0), seg=12))
    smoke = bpy.data.materials.new('smoke'); smoke.use_nodes = True; snt = smoke.node_tree; sb = snt.nodes['Principled BSDF']
    sb.inputs['Base Color'].default_value = hexc('#5e5852'); sb.inputs['Alpha'].default_value = 0.35; sb.inputs['Roughness'].default_value = 1
    smoke['fogged'] = 0
    rnd_ = random.Random(3)
    for k in range(9):
        r = 1.2 + k * 0.55
        sp = bpy.data.meshes.new('puff'); bm_ = bmesh.new(); bmesh.ops.create_icosphere(bm_, subdivisions=2, radius=r); bm_.to_mesh(sp); bm_.free()
        for p in sp.polygons: p.use_smooth = True
        o_ = obj('puff', sp, smoke, (-L * 0.06 - k * 2.2 + rnd_.uniform(-0.5, 0.5), rnd_.uniform(-0.6, 0.6), H + 8.5 + k * 1.1 + rnd_.uniform(-0.3, 0.3)))
        o_.scale = (1.3, 1.0, 0.8); parts.append(o_)
    plate = box('nameplate', (6, 0.06, 0.8), (L * 0.33, -W * 0.33, H - 0.5), mat('plate', '#d8cfbd', 0.5), (0, 0, math.radians(-14)))
    parts.append(plate)
    pole = rod('ensign_pole', (-L / 2 + 0.6, 0, H + 0.8), (-L / 2 - 1.2, 0, H + 6.2), 0.07, rig); parts.append(pole)
    fl = flag((-L / 2 - 1.15, 0, H + 6.15), (4.2, 2.6), math.radians(180), flag_revealed)
    root = bpy.data.objects.new('ship', None); C.scene.collection.objects.link(root)
    for p in parts + [fl]: p.parent = root
    root.location = (x, y, 0); root.rotation_euler = (0, 0, rot_z)
    return root, fl


# ---------------------------------------------------------------- the shirt (LIFE jersey mesh)
PATTERNS = ['plain_white', 'stripes_wb', 'lightblue', 'stripes_lb', 'italy', 'tricolour_rwb', 'sash', 'band', 'grey']


def jersey(loc=(0, 0, 0), rot_z=0.0, keys=None):
    """keys: list of (frame, pattern) — crossfades of 10 frames between patterns."""
    new, roots = glb('jersey.glb', loc, rot_z, 1.0, size=0.95, center='mid')
    meshes = [o for o in new if o.type == 'MESH' and not o.name.startswith('Icosphere')]
    m = bpy.data.materials.new('kit'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.78; b.inputs['Sheen Weight'].default_value = 0.6
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    X, Z = sep.outputs['X'], sep.outputs['Z']
    def M(op, a, b_=None, v=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = op
        if isinstance(a, (int, float)): n.inputs[0].default_value = a
        else: nt.links.new(a, n.inputs[0])
        if b_ is not None:
            if isinstance(b_, (int, float)): n.inputs[1].default_value = b_
            else: nt.links.new(b_, n.inputs[1])
        return n.outputs[0]
    def RGB(h):
        n = nt.nodes.new('ShaderNodeRGB'); n.outputs[0].default_value = hexc(h); return n.outputs[0]
    def MIX(f, a, b_):
        n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'
        nt.links.new(f, n.inputs['Factor']); nt.links.new(a, n.inputs[6]); nt.links.new(b_, n.inputs[7]); return n.outputs[2]
    stripes = lambda n_, duty: M('LESS_THAN', M('FRACT', M('MULTIPLY', X, n_)), duty)
    col = {
        'plain_white': RGB('#efeae0'),
        'grey': RGB('#8c877e'),
        'stripes_wb': MIX(stripes(26, 0.18), RGB('#efeae0'), RGB('#1a1a1a')),
        'lightblue': RGB('#8fb8d8'),
        'stripes_lb': MIX(stripes(20, 0.35), RGB('#efeae0'), RGB('#7fa9cf')),
        'italy': MIX(M('GREATER_THAN', X, 0.6667), MIX(M('GREATER_THAN', X, 0.3333), RGB('#1f8a4c'), RGB('#efeae0')), RGB('#c8302f')),
        'tricolour_rwb': MIX(M('GREATER_THAN', Z, 0.62), MIX(M('GREATER_THAN', Z, 0.36), RGB('#1e2f6e'), RGB('#efeae0')), RGB('#c8302f')),
        'sash': MIX(M('LESS_THAN', M('ABSOLUTE', M('SUBTRACT', M('ADD', X, M('MULTIPLY', Z, 0.9)), 1.05)), 0.12), RGB(BLUE), RGB(GOLD)),
        'band': MIX(M('LESS_THAN', M('ABSOLUTE', M('SUBTRACT', Z, 0.6)), 0.085), RGB(BLUE), RGB(GOLD)),
    }
    keys = keys or [(0, 'grey')]
    used = []
    for _, p in keys:
        if p not in used: used.append(p)
    out = col[used[0]]; weights = {}
    for p in used[1:]:
        v = nt.nodes.new('ShaderNodeValue'); weights[p] = v
        out = MIX(v.outputs[0], out, col[p])
    for p, v in weights.items():
        dv = v.outputs[0]
        for i, (f, kp) in enumerate(keys):
            # weight of p is 1 from its key on, 0 when a later key is an earlier pattern in 'used' order
            target = 1.0 if used.index(kp) >= used.index(p) else 0.0
            dv.default_value = dv.default_value if i else (1.0 if used.index(keys[0][1]) >= used.index(p) else 0.0)
            if i == 0:
                dv.default_value = target; dv.keyframe_insert('default_value', frame=f)
            else:
                dv.keyframe_insert('default_value', frame=f)
                dv.default_value = target; dv.keyframe_insert('default_value', frame=f + 10)
    nt.links.new(out, b.inputs['Base Color'])
    for o in meshes:
        o.data.materials.clear(); o.data.materials.append(m)
        for p in o.data.polygons: p.use_smooth = True
    return roots[0], meshes


# ---------------------------------------------------------------- today: a stand in blue and gold
def stand_today():
    conc = mat('conc', '#3d3a38', 0.9, bump=('noise', 6, 0.2))
    for k in range(14):
        box('step', (90, 1.0, 0.45), (0, 6 + k * 1.0, 0.22 + k * 0.45), conc)
    rnd = random.Random(5)
    me = bpy.data.meshes.new('fan'); bm = bmesh.new()
    r1 = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=0.2)
    bmesh.ops.scale(bm, vec=(1.05, 0.75, 1.55), verts=r1['verts'])
    r2 = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=0.11)
    bmesh.ops.translate(bm, vec=(0, 0, 0.42), verts=r2['verts'])
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    meb = me.copy(); meb.materials.append(mat('fanb', BLUE, 0.7))
    meg = me.copy(); meg.materials.append(mat('fang', GOLD, 0.7))
    for k in range(1, 14):
        for i in range(-60, 60):
            if rnd.random() < 0.15 or (k < 3 and abs(i) < 3): continue
            o = bpy.data.objects.new('fan', meb if rnd.random() < 0.72 else meg); C.scene.collection.objects.link(o)
            o.location = (i * 0.72 + rnd.uniform(-0.15, 0.15), 6 + k * 1.0, 0.45 + k * 0.45 + 0.55 + rnd.uniform(-0.08, 0.12))
    # floodlight banks
    for x in (-38, 38):
        cyl('mast', 0.4, 26, (x, 22, 13), mat('mastm', '#2a2a2a', 0.5, 0.6))
        e = box('lights', (5, 0.5, 3), (x, 21.6, 26.5), mat('flood', '#ffffff', 0.4, emit=35, ecol='#fff3dd'), (math.radians(-20), 0, 0))
    # banners: blue and gold drapes on the fence
    for i in range(-6, 7):
        box('banner', (6, 0.05, 1.0), (i * 7, 5.4, 0.5), mat('ban' + ('b' if i % 2 else 'g'), BLUE if i % 2 else GOLD, 0.8))



def crowd_bodies():
    """Static posed LIFE bodies (lod1) for crowds: each cast member baked in a few poses of cheer / idle_3 / wave,
    the torso dressed in blue with the gold band (object space), the rest of the texture kept."""
    out = []
    sc = C.scene
    for cid in ['look-fan-man-20s', 'look-fan-teen-20s', 'look-father-20s', 'look-fan-older-20s', 'look-fan-man-00s', 'look-hero-12']:
        new, roots = glb(f'l1c_{cid}.glb', (0, 0, -500))
        arm = next(o for o in new if o.type == 'ARMATURE'); body = next(o for o in new if o.type == 'MESH' and not o.hide_render)
        h = body.dimensions.z if body.dimensions.z > 0.5 else 1.7
        m = body.data.materials[0].copy(); m.name = 'crowd_' + cid
        nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links
        tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
        def M(op, a, v):
            n_ = nt.nodes.new('ShaderNodeMath'); n_.operation = op
            if isinstance(a, float): n_.inputs[0].default_value = a
            else: nt.links.new(a, n_.inputs[0])
            if isinstance(v, (int, float)): n_.inputs[1].default_value = v
            else: nt.links.new(v, n_.inputs[1])
            return n_.outputs[0]
        z = sep.outputs['Z']; x = sep.outputs['X']
        attr = next(x_ for x_ in nt.nodes if x_.type == 'ATTRIBUTE')
        sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(attr.outputs['Color'], sp.inputs[0])
        rg = M('SUBTRACT', sp.outputs['Red'], sp.outputs['Green'])
        mask = nt.nodes.new('ShaderNodeMath'); mask.operation = 'GREATER_THAN'; mask.inputs[1].default_value = 0.18
        nt.links.new(rg, mask.inputs[0])
        band = M('LESS_THAN', M('ABSOLUTE', M('SUBTRACT', z, 0.70 * h), 0.0), 0.04 * h)
        kit = nt.nodes.new('ShaderNodeMix'); kit.data_type = 'RGBA'; kit.inputs['A'].default_value = hexc(BLUE); kit.inputs['B'].default_value = hexc(GOLD)
        nt.links.new(band, kit.inputs['Factor'])
        fin = nt.nodes.new('ShaderNodeMix'); fin.data_type = 'RGBA'
        tex = next(x_ for x_ in nt.nodes if x_.type == 'TEX_IMAGE')
        bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(attr.outputs['Color'], bw.inputs[0])
        dark = nt.nodes.new('ShaderNodeMath'); dark.operation = 'LESS_THAN'; dark.inputs[1].default_value = 0.03
        nt.links.new(bw.outputs[0], dark.inputs[0])
        own = nt.nodes.new('ShaderNodeMix'); own.data_type = 'RGBA'     # untinted parts (skin, hair): the atlas alone
        nt.links.new(dark.outputs[0], own.inputs['Factor']); nt.links.new(l[0].from_socket, own.inputs['A']); nt.links.new(tex.outputs['Color'], own.inputs['B'])
        nt.links.new(own.outputs['Result'], fin.inputs['A'])
        nt.links.new(mask.outputs[0], fin.inputs['Factor']); nt.links.new(kit.outputs['Result'], fin.inputs['B'])
        nt.links.new(fin.outputs['Result'], b.inputs['Base Color'])
        acts = [a for a in bpy.data.actions if a.name.split('_' + arm.name)[0] in ('cheer', 'idle_3', 'wave')]
        arm.animation_data_create()
        for a in acts:
            arm.animation_data.action = a
            try: arm.animation_data.action_slot = a.slots[0]
            except Exception: pass
            for fr in (4, 14):
                sc.frame_set(fr); C.view_layer.update()
                dg = C.evaluated_depsgraph_get(); ev = body.evaluated_get(dg)
                me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
                me.transform(roots[0].matrix_world.inverted() @ body.matrix_world)
                me.materials.clear(); me.materials.append(m)
                out.append(me)
        for o in new: o.hide_render = True; o.hide_viewport = True
    sc.frame_set(0)
    return out


def fill_crowd(sc, x0, x1, y0, y1, step_x, step_y, ground, skip, face_z, seed=9, density=0.9):
    bodies = crowd_bodies(); rnd = random.Random(seed)
    x = x0
    while x < x1:
        y = y0
        while y < y1:
            if not skip(x, y) and rnd.random() < density:
                z = ground(x, y)
                if z is not None and z > 0.4:
                    me = rnd.choice(bodies)
                    o = bpy.data.objects.new('crowd', me); C.scene.collection.objects.link(o)
                    # bodies were baked at z = -500: undo that offset
                    o.location = (x + rnd.uniform(-0.12, 0.12), y + rnd.uniform(-0.15, 0.15), z)
                    o.rotation_euler = (0, 0, face_z + rnd.uniform(-0.35, 0.35))
                    o.scale = (1.0,) * 3
            y += step_y
        x += step_x

# ---------------------------------------------------------------- camera
def camera(keys, lens=35, aspect='h', vlens=None, dof=None, vkeys=None):
    """keys: [(frame, (x,y,z) location, (x,y,z) look-at)] — smooth (Bezier, eased)."""
    sc = C.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    tgt = bpy.data.objects.new('tgt', None); sc.collection.objects.link(tgt)
    con = cam.constraints.new('TRACK_TO'); con.target = tgt; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    cam.data.lens = (vlens or lens * 0.62) if aspect == 'v' else lens
    cam.data.sensor_fit = 'HORIZONTAL' if aspect == 'h' else 'VERTICAL'
    cam.data.clip_end = 3000
    if dof:
        cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = dof[1]; cam.data.dof.focus_distance = dof[0]
    if aspect == 'v' and vkeys: keys = vkeys
    for f, loc, at in keys:
        cam.location = loc; cam.keyframe_insert('location', frame=f)
        tgt.location = at; tgt.keyframe_insert('location', frame=f)
    return cam


def frames(*ids, pad=0.6):
    return int(round((sum(DUR[i] for i in ids) + pad) * FPS))


# ---------------------------------------------------------------- shots
def S_open(aspect):     # s01: fog over the river at dawn, a dark bow slides through
    sc = reset(fog_density=0.024, fog='#b9b0a2', sun_elev=4, world=1.0)
    water(); n = frames('s01')
    s, fl = ship(60, 40, math.radians(180), flag_revealed=False)
    s.location.x = 44; s.keyframe_insert('location', frame=0); s.location.x = 24; s.keyframe_insert('location', frame=n)
    for k in range(6):
        cyl('pile_far', 0.25, 4, (-20 + k * 7, 12, 0.6), mat('pile', '#3d3127', 0.9))
    camera([(0, (-6, -18, 1.4), (14, 30, 3.5)), (n, (-2, -12, 1.6), (18, 30, 4.5))], 32, aspect, vkeys=[(0, (4, -18, 1.4), (24, 40, 6)), (n, (6, -12, 1.6), (22, 40, 7))])
    fog_all(sc); return n


def S_bow(aspect):      # s02: the bow towers over the camera, flag hidden in the mist
    sc = reset(fog_density=0.03, fog='#bfb4a4', sun_elev=5, world=1.0)
    water(); n = frames('s02')
    s, fl = ship(0, 22, math.radians(180), flag_revealed=False)
    s.location.x = 14; s.keyframe_insert('location', frame=0); s.location.x = 2; s.keyframe_insert('location', frame=n)
    camera([(0, (-40, 8, 0.7), (-26, 22, 5)), (n, (-39, 9, 0.9), (-28, 22, 8))], 24, aspect, vkeys=[(0, (-34, 6, 0.6), (-21, 22, 7)), (n, (-34, 7, 0.7), (-23, 22, 10))])
    fog_all(sc); return n


def S_laboca(aspect):   # s03: the tin houses on stilts along the Riachuelo
    sc = reset(fog_density=0.012, fog='#cbbca8', sun_elev=9, sun_az=70, world=0.9)
    water(); la_boca_row(14, -50, 50, seed=4); z = dock(-50, 50, 9, 4)
    lamps([-30, -12, 6, 24], 10.2, z, math.radians(180)); crates([(-6, 9.5, 0.3), (-4.6, 9.2, 1.2), (12, 9.6, 0.1)], z)
    n = frames('s03')
    camera([(0, (-34, -14, 3.0), (-18, 14, 4)), (n, (-6, -12, 3.6), (8, 14, 4.5))], 30, aspect)
    fog_all(sc); return n


def street_set():
    la_boca_row(6, -26, 26, seed=11, rows=1)
    cob = mat('cobble', '#5d5650', 0.85, bump=('noise', 9, 0.6))
    box('street', (80, 40, 0.2), (0, -10, -0.1), cob)
    la_boca_row(-26, -26, 26, seed=12, rows=1)
    for o in bpy.data.objects:          # the far row faces the street
        pass


def kicker(cid, loc, rot_z, contacts, idle_off=0, **kw):
    """Stands in an idle; each contact frame plays kick_ball so the foot meets the ball on that frame (clip frame 16)."""
    arm, new = person(cid, loc, rot_z, 'idle', -idle_off, **kw)
    act = next(a for a in bpy.data.actions if a.name.split('_' + arm.name)[0] == 'kick_ball')
    tr = arm.animation_data.nla_tracks.new()
    for c in contacts:
        st = tr.strips.new(f'k{c}', int(c - 15), act)
        try: st.action_slot = act.slots[0]
        except Exception: pass
        st.action_frame_start = 1; st.action_frame_end = 44
        st.blend_in = 5; st.blend_out = 8; st.extrapolation = 'NOTHING'
    return arm


def S_kids(aspect):     # s04: the founders: teenagers passing a ball in the street
    sc = reset(fog_density=0.01, fog='#d0c2ad', sun_elev=14, sun_az=60, world=0.85)
    street_set(); n = frames('s04')
    y = -1.2; xa, xb = -1.7, 1.7; ca, cb = xa + 0.30, xb - 0.30     # contact points in front of each kicker
    P, T, W = 80, 18, 22                                             # cycle, pass time, hold at the receiver
    cs = list(range(12, n + 20, P // 2))
    kicker('look-fan-teen-80s', (xa, y, 0), math.radians(90), cs[0::2], 0, top='#e6dfd0', trim='#4a3a2c')
    kicker('teen', (xb, y, 0), math.radians(-90), cs[1::2], 60, top='#cfc6b4', trim='#3b2e25', acc=('Acc_cap_flat',))
    person('teen', (-0.6, 1.4, 0), math.radians(-15), 'idle_3', 40, top='#ddd3bf', trim='#2f2a24')
    person('look-fan-teen-00s', (0.7, 1.7, 0), math.radians(-150), 'talk_2', 0, top='#d6ccb8', trim='#3a3229')
    bn, br = glb('prop_ball.glb', (ca, y, 0.0), size=0.22, center='bottom')
    C.view_layer.update()
    offs = [(r, r.location.x - ca, r.rotation_euler.y) for r in br]
    def bx(f):
        x = ca
        for i, c in enumerate(cs):
            if f < c: break
            src, dst = (ca, cb) if i % 2 == 0 else (cb, ca)
            u = min(1.0, (f - c) / T); u = 1 - (1 - u) ** 2.2               # rolls, slowing to the receiver's foot
            x = src + (dst - src) * u
        return x
    for f in range(0, n + 1):
        x = bx(f)
        for r, dx, ry in offs:
            r.location.x = x + dx; r.keyframe_insert('location', index=0, frame=f)
    camera([(0, (-0.8, -7.4, 1.35), (0, -0.4, 0.85)), (n, (0.7, -6.4, 1.2), (0.2, -0.6, 0.85))], 36, aspect)
    fog_all(sc); return n


def S_noclr(aspect):    # s05: they have a name, a ball... no colour (close on the ball, grey world)
    sc = reset(fog_density=0.01, fog='#c8c1b6', sun_elev=14, sun_az=60, world=0.8)
    street_set(); n = frames('s05')
    person('teen', (0.6, 0.8, 0), math.radians(10), 'idle_3', 0, top='#9a958c', trim='#3b2e25', acc=('Acc_cap_flat',))
    person('look-fan-teen-80s', (-0.9, 1.2, 0), math.radians(-15), 'idle', 30, top='#a59f95', trim='#3b2e25')
    glb('prop_ball.glb', (0, -1.0, 0.0), size=0.22, center='bottom')
    camera([(0, (0.2, -4.5, 0.35), (0, -1, 0.3)), (n, (0.0, -3.4, 0.5), (0, 0.6, 1.2))], 32, aspect, dof=(3.2, 2.2))
    fog_all(sc); return n


def kit_stage(fog='#141518'):
    sc = reset(fog_density=0.0, fog=fog, sun_elev=40, sun_energy=0.6, world=0.25)
    key = bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA')); sc.collection.objects.link(key)
    key.data.energy = 900; key.data.size = 3; key.location = (-3, -4, 3.5); key.rotation_euler = (math.radians(55), 0, math.radians(-35))
    rim = bpy.data.objects.new('rim', bpy.data.lights.new('rim', 'AREA')); sc.collection.objects.link(rim)
    rim.data.energy = 700; rim.data.size = 2; rim.location = (3, 3, 2.5); rim.rotation_euler = (math.radians(-60), 0, math.radians(140))
    floor = box('floor', (30, 30, 0.1), (0, 0, -0.05), mat('stagefloor', '#1b1b1d', 0.6))
    return sc


def S_kits(aspect):     # s06: white/black stripes -> light blue -> stripes again
    sc = kit_stage(); n = frames('s06')
    j, _ = jersey((0, 0, 1.25), 0, [(0, 'stripes_wb'), (int(n * 0.55), 'lightblue'), (int(n * 0.8), 'stripes_lb')])
    j.rotation_euler.z = math.radians(-25); j.keyframe_insert('rotation_euler', frame=0)
    j.rotation_euler.z = math.radians(25); j.keyframe_insert('rotation_euler', frame=n)
    camera([(0, (0, -3.2, 1.35), (0, 0, 1.25)), (n, (0, -2.8, 1.3), (0, 0, 1.25))], 50, aspect)
    return n


def S_nottingham(aspect):   # s07: two clubs, the same shirt, the shirt at stake
    sc = kit_stage(); n = frames('s07')
    a, _ = jersey((-0.6, 0, 1.25), math.radians(20), [(0, 'stripes_lb')])
    b, _ = jersey((0.6, 0, 1.25), math.radians(-20), [(0, 'stripes_lb'), (int(n * 0.86), 'grey')])
    camera([(0, (0, -4.6, 1.4), (0, 0, 1.2)), (n, (0, -3.9, 1.3), (0, 0, 1.2))], 45, aspect)
    return n


def bridge_set():
    water(); z = iron_bridge(0, 0, 70, 3.2)
    la_boca_row(22, -60, 40, seed=21)
    for k, (x, y) in enumerate([(-28, 30), (24, 34)]):
        s, fl = ship(x, y, math.radians(90 if k else -90), flag_revealed=False, L=40, W=7, H=5)
        fl.hide_render = True
    return z


def S_brichetto(aspect):    # s08: Juan Brichetto on his bridge over the Riachuelo
    sc = reset(fog_density=0.014, fog='#c9b9a3', sun_elev=10, sun_az=80, world=0.9)
    z = bridge_set(); n = frames('s08')
    person('look-fan-older-80s', (2.18, 0.4, z), math.radians(90), 'lean_on_rail', 0, top='#cbbfa8', trim='#33291f')
    camera([(0, (-1.0, -6.5, z + 1.7), (2.2, 1.0, z + 1.4)), (n, (0.2, -4.6, z + 1.6), (2.2, 0.8, z + 1.45))], 38, aspect)
    fog_all(sc); return n


def S_deal(aspect):         # s09: "whatever flag the first ship is flying..."
    sc = reset(fog_density=0.014, fog='#c9b9a3', sun_elev=10, sun_az=80, world=0.9)
    z = bridge_set(); n = frames('s09')
    person('look-fan-older-80s', (1.0, 0.4, z), math.radians(-50), 'talk_3', 0, top='#cbbfa8', trim='#33291f')
    person('teen', (-0.6, -1.6, z), math.radians(141), 'idle_3', 0, top='#e1d9c8', trim='#3b2e25', acc=('Acc_cap_flat',))
    person('look-fan-teen-80s', (-1.5, -0.6, z), math.radians(115), 'idle', 50, top='#d8cfbd', trim='#3b2e25')
    camera([(0, (-1.9, -5.2, z + 1.5), (0.4, 0.2, z + 1.35)), (n, (-1.5, -4.3, z + 1.55), (0.5, 0.3, z + 1.4))], 32, aspect)
    fog_all(sc); return n


def S_wait(aspect):         # s10: dawn, the dock, waiting
    sc = reset(fog_density=0.02, fog='#c6b6a2', sun_elev=3, sun_az=95, world=1.0)
    water(); la_boca_row(16, -40, 40, seed=31); z = dock(-40, 40, 9, 5)
    for i, (cid, x, r, st) in enumerate([('look-hero-15', -1.2, 190, 0), ('look-fan-teen-80s', 0.4, 175, 20), ('teen', 1.9, 160, 10), ('look-fan-teen-00s', -2.8, 200, 30)]):
        glb('prop_crate-wood.glb', (x, 9.35, z), 0, size=0.62, center='bottom')
        person('teen' if cid == 'look-hero-15' else cid, (x, 9.0, z + 0.0), math.radians(r - 180), 'sit', -170 + st, top='#d8cfbd', trim='#3b2e25', acc=('Acc_cap_flat',) if cid == 'look-hero-15' else ())
    lamps([-6, 6], 10.6, z, math.radians(180))
    n = frames('s10')
    camera([(0, (0.3, 3.2, z + 0.9), (-0.3, 9.4, z + 0.8)), (n, (0.2, 4.3, z + 0.95), (-0.3, 9.4, z + 0.85))], 28, aspect)
    fog_all(sc); return n


def S_whatif(aspect):       # s11: Italian? British? one flag, forever
    sc = kit_stage(); n = frames('s11')
    j, _ = jersey((0, 0, 1.25), 0, [(0, 'grey'), (int(n * 0.22), 'italy'), (int(n * 0.55), 'tricolour_rwb'), (int(n * 0.86), 'grey')])
    j.rotation_euler.z = math.radians(-30); j.keyframe_insert('rotation_euler', frame=0)
    j.rotation_euler.z = math.radians(30); j.keyframe_insert('rotation_euler', frame=n)
    camera([(0, (0, -3.3, 1.35), (0, 0, 1.25)), (n, (0, -2.9, 1.3), (0, 0, 1.25))], 50, aspect)
    return n


def S_mist(aspect):         # s12: out of the mist (the ship, flag still dark)
    sc = reset(fog_density=0.034, fog='#c3b6a3', sun_elev=4, world=1.0)
    water(); n = frames('s12', pad=0.4)
    s, fl = ship(0, 40, math.radians(180), flag_revealed=False)
    s.location.x = 26; s.keyframe_insert('location', frame=0); s.location.x = 18; s.keyframe_insert('location', frame=n)
    camera([(0, (-30, 2, 1.0), (10, 40, 8)), (n, (-29, 4, 1.1), (10, 40, 8.5))], 40, aspect, vkeys=[(0, (-22, 2, 1.0), (-4, 40, 8)), (n, (-21, 4, 1.1), (-6, 40, 9))])
    fog_all(sc); return n


def S_reveal(aspect):       # s13: the flag: blue, a yellow cross. Sweden. (the sun breaks through)
    sc = reset(fog_density=0.012, fog='#e0c9a4', sun_elev=7, sun_az=110, sun_energy=3.5, world=1.1)
    water(); n = frames('s13', pad=1.4)
    s, fl = ship(0, 30, math.radians(180), flag_revealed=True)
    # stern flag: ship faces -x (rot 180) so the stern is at +x
    s.location.x = 10; s.keyframe_insert('location', frame=0); s.location.x = 6; s.keyframe_insert('location', frame=n)
    fx = 10 + 29 + 1.2
    camera([(0, (fx - 10, 20, 4), (fx - 2, 30, 7)), (n, (fx - 9, 22, 7), (fx - 1, 30, 12.3))], 45, aspect, vkeys=[(0, (fx - 8, 22, 4), (fx - 1.2, 30, 9)), (n, (fx - 7, 23, 7), (fx - 1.0, 30, 12.4))])
    fog_all(sc); return n


def S_cheer(aspect):        # s14: blue and gold. Azul y oro.
    sc = reset(fog_density=0.01, fog='#e3cba3', sun_elev=9, sun_az=100, sun_energy=3.2, world=1.0)
    water(); la_boca_row(16, -40, 40, seed=31); z = dock(-40, 40, 9, 5)
    for cid, x, r, st in [('look-hero-15', -1.2, 185, 0), ('look-fan-teen-80s', 0.4, 175, 9), ('teen', 1.9, 165, 4), ('look-fan-teen-00s', -2.8, 195, 14)]:
        person('teen' if cid == 'look-hero-15' else cid, (x, 9.2, z), math.radians(r - 180), 'cheer', st, top='#d8cfbd', trim='#3b2e25', acc=('Acc_cap_flat',) if cid == 'look-hero-15' else ())
    n = frames('s14', pad=0.8)
    camera([(0, (0, 2.5, z + 1.0), (0, 9.4, z + 1.5)), (n, (0, 4.0, z + 1.1), (0, 9.4, z + 1.6))], 32, aspect)
    fog_all(sc); return n


def S_name(aspect):         # s15: which ship? a blank name on the bow
    sc = reset(fog_density=0.008, fog='#d9c4a2', sun_elev=10, sun_az=110, sun_energy=3.0, world=1.0)
    water(); n = frames('s15')
    s, fl = ship(0, 14, math.radians(-14) * 0, flag_revealed=True)
    camera([(0, (24, -2, 4.2), (19, 10, 5.8)), (n, (14, -1, 4.0), (20, 10, 5.6))], 40, aspect, vkeys=[(0, (21, -1, 4.2), (19, 10, 5.8)), (n, (17, -1, 4.1), (19.5, 10, 5.7))])
    fog_all(sc); return n


def S_flagclose(aspect):    # s16: nobody ever forgot the flag
    sc = reset(fog_density=0.0, fog='#e7d2ad', sun_elev=12, sun_az=120, sun_energy=3.0, world=1.0)
    n = frames('s16', pad=0.8)
    flag((0, 0, 3), (4.2, 2.6), 0, True, amp=0.65)
    rod('pole', (0, 0, 0), (0, 0, 5.2), 0.06, mat('rig', '#1a1816', 0.6, 0.3))
    camera([(0, (3.2, -7.2, 2.4), (2.2, 0, 3.0)), (n, (2.4, -6.2, 2.7), (2.2, 0, 3.0))], 40, aspect)
    return n


def S_evolve(aspect):       # s17: diagonal sash (1907) -> horizontal band (1913)
    sc = kit_stage('#0f1220'); n = frames('s17')
    j, _ = jersey((0, 0, 1.25), 0, [(0, 'sash'), (int(n * 0.45), 'band')])
    j.rotation_euler.z = math.radians(-20); j.keyframe_insert('rotation_euler', frame=0)
    j.rotation_euler.z = math.radians(20); j.keyframe_insert('rotation_euler', frame=n)
    camera([(0, (0, -3.3, 1.35), (0, 0, 1.25)), (n, (0, -2.8, 1.3), (0, 0, 1.25))], 50, aspect)
    return n


def S_today(aspect):        # s18: today, in a LIFE stadium (FAN LIFE's own model), a father and his kid in blue and gold
    sc = reset(fog_density=0.006, fog='#0b1020', sun_elev=-5, sun_energy=0.0, world=0.35)
    n = frames('s18')
    new, roots = glb('st_seats.glb')
    for o in new:
        nm = o.name
        if '-late' in nm or '-mix' in nm or nm.startswith('far'): o.hide_render = True
    def grade(m, hue, sat, val=1.0):
        nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links
        if l:
            hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value = hue; hs.inputs['Saturation'].default_value = sat
            hs.inputs['Value'].default_value = val
            nt.links.new(l[0].from_socket, hs.inputs['Color']); nt.links.new(hs.outputs['Color'], b.inputs['Base Color'])
    for o in new:
        if o.type != 'MESH' or o.hide_render: continue
        for i, m in enumerate(o.data.materials):
            if m is None: continue
            if m.name.startswith('lamp'):
                b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
                b.inputs['Emission Color'].default_value = hexc('#fff4e0'); b.inputs['Emission Strength'].default_value = 60
                continue
            stand = o.name.split('.')[0] in ('own-ultras', 'west')
            key = m.name + ('_stand' if stand else '_bg')
            m2 = bpy.data.materials.get(key)
            if not m2:
                m2 = m.copy(); m2.name = key
                if stand: grade(m2, 0.79, 1.1)          # the club's own end: its seats and walls in blue
                else: grade(m2, 0.5, 0.35, 0.85)        # the rest of the ground neutral
            o.data.materials[i] = m2
    C.view_layer.update()
    dg = C.evaluated_depsgraph_get()
    def ground(x, y):
        hit, loc, nor, *_ = sc.ray_cast(dg, Vector((x, y, 40)), Vector((0, 0, -1)))
        return loc.z if hit and nor.z > 0.7 else None
    fx, fy = -62.0, -6.0
    zc = ground(fx, fy) or 1.2
    fill_crowd(sc, -88.0, -57.0, -30.0, 35.0, 0.85, 0.62, ground,
               lambda x, y: (abs(x - fx) < 1.4 and abs(y - fy) < 1.6) or (x > fx + 1 and abs(y - fy) < 6), math.radians(90))
    person('look-father-20s', (fx, fy + 0.35, zc), math.radians(75), 'cheer', 0, kit=(1.30, 0.07))
    person('look-hero-12', (fx + 0.3, fy - 0.45, zc - 0.0), math.radians(80), 'cheer', 6, kit=(1.1, 0.055))
    key = bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA')); sc.collection.objects.link(key)
    key.data.energy = 2500; key.data.size = 5; key.location = (fx + 6, fy - 3, zc + 6); key.rotation_euler = (math.radians(50), 0, math.radians(60))
    for k, (lx, ly) in enumerate([(-70, -40), (-70, 40), (60, -40), (60, 40)]):
        L = bpy.data.objects.new(f'flood{k}', bpy.data.lights.new(f'flood{k}', 'SPOT')); sc.collection.objects.link(L)
        L.data.energy = 6e5; L.data.spot_size = math.radians(70); L.location = (lx, ly, 32)
        L.rotation_euler = (Vector((0, 0, 0)) - Vector((lx, ly, 32))).to_track_quat('-Z', 'Y').to_euler()
    camera([(0, (fx + 6.5, fy - 1.8, zc + 0.9), (fx, fy, zc + 1.5)), (n, (fx + 5.0, fy + 0.5, zc + 1.0), (fx, fy, zc + 1.55))],
           32, aspect, dof=(5.4, 1.6))
    fog_all(sc); return n


def S_end(aspect):          # s19: the ship sails away into the sunrise
    sc = reset(fog_density=0.01, fog='#e8c497', sun_elev=4, sun_az=180, sun_energy=4, world=1.2)
    water(); n = frames('s19', pad=3.0)
    s, fl = ship(0, 60, math.radians(160), flag_revealed=True)
    s.location.x = 0; s.keyframe_insert('location', frame=0); s.location = (-14, 70, 0); s.keyframe_insert('location', frame=n)
    camera([(0, (-30, -10, 2.0), (-4, 60, 8)), (n, (-31, -12, 2.6), (-8, 66, 9))], 35, aspect, vkeys=[(0, (-12, -10, 2.0), (-2, 60, 10)), (n, (-14, -12, 2.6), (-10, 66, 11))])
    fog_all(sc); return n


SHOTS = {'open': S_open, 'bow': S_bow, 'laboca': S_laboca, 'kids': S_kids, 'noclr': S_noclr, 'kits': S_kits,
         'nottingham': S_nottingham, 'brichetto': S_brichetto, 'deal': S_deal, 'wait': S_wait, 'whatif': S_whatif,
         'mist': S_mist, 'reveal': S_reveal, 'cheer': S_cheer, 'name': S_name, 'flagclose': S_flagclose,
         'evolve': S_evolve, 'today': S_today, 'end': S_end}


def main():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    shot, aspect, first, last, outdir = a[0], a[1], int(a[2]), int(a[3]), a[4]
    scale = float(a[5]) if len(a) > 5 else 1.0
    samples = int(a[6]) if len(a) > 6 else 32
    n = SHOTS[shot](aspect)
    sc = C.scene
    W, H = (1920, 1080) if aspect == 'h' else (1080, 1920)
    sc.render.resolution_x = int(W * scale); sc.render.resolution_y = int(H * scale); sc.render.resolution_percentage = 100
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03
    sc.render.use_persistent_data = True
    sc.cycles.texture_limit_render = '1024'
    sc.cycles.transparent_max_bounces = 4
    sc.frame_start = first; sc.frame_end = min(last, n - 1) if last >= 0 else n - 1
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93
    os.makedirs(outdir, exist_ok=True)
    sc.render.filepath = os.path.join(outdir, f'{shot}_{aspect}_')
    print('FRAMES', shot, aspect, n, sc.frame_start, sc.frame_end, flush=True)
    if os.environ.get('BOCA_SAVE'): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(outdir, f'{shot}_{aspect}.blend'))
    bpy.ops.render.render(animation=True)


if __name__ == '__main__':
    main()
