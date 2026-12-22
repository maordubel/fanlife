"""THE PAPER THEATRE, act two — realistic sets and moving cameras (owner, 22.12.2026: "more realistic, more beautiful,
tighter animation"). A stadium at night built properly: mown grass, a bowl of real seats with aisles and a roof, ad
boards, floodlight banks; players as rounded 3D figures in the club's kit colours; every shot a camera move.

    PLATES_COLOURS='{...}' python3 stage.py <shot> <out> [W H samples] [--frames N]
<out> ending in .png renders a still (the shot's middle frame); a directory renders N frames (0001.png…) for a clip.
Needs bpy (pip install bpy, Python 3.13). Colours as in plates.py; no crest, no kit design, no real likeness.
"""
import bpy, bmesh, math, sys, os, json, random
from mathutils import Vector

C = bpy.context
random.seed(4)


def hexc(h):
    h = h.lstrip('#')
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


COL = {'stand': '#e8641e', 'stand2': '#c8541a', 'hero': '#1e4fa0', 'hero2': '#101820', 'rival': '#f6f1e4', 'rival2': '#16161a',
       'keeper': '#d9e021'}
COL.update(json.loads(os.environ.get('PLATES_COLOURS') or '{}'))
K = {k: hexc(v) for k, v in COL.items()}
CREAM, INK, WHITE, SKIN, GRASS1, GRASS2 = hexc('#efe4cc'), hexc('#17150f'), hexc('#f3efe6'), hexc('#c99b7a'), hexc('#2c6e35'), hexc('#3b8743')
MATS = {}


def mat(name, rgb, rough=0.8, emit=0.0, metal=0.0, noise=0.0):
    key = (name, rgb, emit)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = emit
    if noise:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 60; n.inputs['Detail'].default_value = 10
        ramp = nt.nodes.new('ShaderNodeMixRGB'); ramp.blend_type = 'MULTIPLY'; ramp.inputs['Fac'].default_value = noise
        ramp.inputs['Color1'].default_value = (*rgb, 1)
        nt.links.new(n.outputs['Fac'], ramp.inputs['Color2']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.15
        nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    MATS[key] = m
    return m


def reset(W, H, S):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = C.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = S; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.012, 0.02, 0.05, 1); bg.inputs[1].default_value = 1.0
    return sc


def cube(size, loc, m, rot=(0, 0, 0), bevel=0.0, name='c'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = C.object; o.name = name; o.scale = size; bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
    return o


def link_to(o, col):
    for c in o.users_collection:
        c.objects.unlink(o)
    col.objects.link(o)


# ------------------------------------------------------------------ the ground

def pitch(L=105, W=68):
    s = 0.25  # the set is built at quarter scale: 26 x 17 m
    L, W = L * s, W * s
    g = cube((L + 8, W + 8, 0.05), (0, 0, -0.025), mat('grass', GRASS1, 0.85, noise=0.35), name='pitch')
    for i in range(12):
        cube((L / 12, W, 0.004), (-L / 2 + L / 24 + i * L / 12, 0, 0.002), mat('g%d' % (i % 2), GRASS2 if i % 2 else GRASS1, 0.85, noise=0.3), name='mow')
    lw = 0.05; lm = mat('line', WHITE, 0.6)
    for y in (W / 2, -W / 2):
        cube((L, lw, 0.006), (0, y, 0.006), lm)
    for x in (L / 2, -L / 2, 0):
        cube((lw, W, 0.006), (x, 0, 0.006), lm)
    for sx in (1, -1):
        bx, by = 16.5 * s, 40.3 * s
        cube((lw, by, 0.006), (sx * (L / 2 - bx), 0, 0.006), lm)
        for y in (by / 2, -by / 2):
            cube((bx, lw, 0.006), (sx * (L / 2 - bx / 2), y, 0.006), lm)
        bx2, by2 = 5.5 * s, 18.3 * s
        cube((lw, by2, 0.006), (sx * (L / 2 - bx2), 0, 0.006), lm)
        for y in (by2 / 2, -by2 / 2):
            cube((bx2, lw, 0.006), (sx * (L / 2 - bx2 / 2), y, 0.006), lm)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.01, location=(sx * (L / 2 - 11 * s), 0, 0.007)); C.object.data.materials.append(lm)
    bpy.ops.mesh.primitive_torus_add(major_radius=9.15 * s, minor_radius=lw / 2, location=(0, 0, 0.006), major_segments=64)
    C.object.scale.z = 0.1; C.object.data.materials.append(lm)
    return L, W


def goal(x, facing):
    s = 0.25; gw, gh = 7.32 * s, 2.44 * s
    pm = mat('post', WHITE, 0.35)
    for y in (-gw / 2, gw / 2):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=gh, location=(x, y, gh / 2)); C.object.data.materials.append(pm)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.03, depth=gw, location=(x, 0, gh), rotation=(math.pi / 2, 0, 0)); C.object.data.materials.append(pm)
    me = bpy.data.meshes.new('net'); bm = bmesh.new()
    d = 0.5
    for i in range(25):
        for j in range(9):
            pass
    bmesh.ops.create_grid(bm, x_segments=30, y_segments=10, size=1); bm.to_mesh(me); bm.free()
    for (sx, sy, sz, px, py, pz, rx, rz) in ((d / 2, gw / 2, gh / 2, x + facing * d / 2, 0, gh, 0, 0),
                                              (d / 2, gw / 2, gh / 2, x + facing * d, 0, gh / 2, math.pi / 2, math.pi / 2)):
        o = bpy.data.objects.new('net', me.copy()); C.collection.objects.link(o)
        o.scale = (sx if rz == 0 else gw / 2, sy if rz == 0 else gh / 2, 1); o.location = (px, py, pz); o.rotation_euler = (rx, 0, rz)
        w = o.modifiers.new('w', 'WIREFRAME'); w.thickness = 0.004; o.data.materials.append(mat('netm', WHITE, 0.7))


def bowl(L, W, home=True):
    """Four stands of real seats (backrest + seat, arrays), aisles every 12 seats, a roof on struts."""
    col = bpy.data.collections.new('bowl'); C.scene.collection.children.link(col)
    seat_m = mat('seat', K['stand'], 0.55); seat2 = mat('seat2', K['stand2'], 0.55)
    conc = mat('concrete', hexc('#8d8a84'), 0.9, noise=0.4); dark = mat('roof', hexc('#202226'), 0.6, metal=0.4)
    for side, length, off, tiers in (('N', L + 4, W / 2 + 2.0, 16), ('S', L + 4, W / 2 + 2.0, 16), ('E', W + 4, L / 2 + 2.0, 14), ('W', W + 4, L / 2 + 2.0, 14)):
        rot = {'N': 0, 'S': math.pi, 'E': -math.pi / 2, 'W': math.pi / 2}[side]
        step, rise = 0.2, 0.13
        parts = []
        for t in range(tiers):
            d = off + t * step; z = t * rise
            parts.append(cube((length + t * 0.25, step, z + rise), (0, d + step / 2, (z + rise) / 2), conc, name='terrace'))
            n = int((length + t * 0.25) / 0.12)
            st = mat('seatA', K['stand'] if (t // 4) % 2 == 0 else K['stand2'], 0.5)
            seat = cube((0.08, 0.07, 0.018), (-(length + t * 0.25) / 2 + 0.06, d + 0.09, z + rise + 0.05), st, name='seat')
            back = cube((0.08, 0.012, 0.07), (-(length + t * 0.25) / 2 + 0.06, d + 0.14, z + rise + 0.085), st, name='back')
            for o in (seat, back):
                a = o.modifiers.new('a', 'ARRAY'); a.count = n; a.use_relative_offset = False; a.use_constant_offset = True
                a.constant_offset_displace = (0.12, 0, 0)
            parts += [seat, back]
        # aisles: concrete steps cutting the rows
        for k in range(-3, 4):
            parts.append(cube((0.16, tiers * step, 0.02), (k * length / 7, off + tiers * step / 2, tiers * rise / 2 + 0.03), conc, rot=(math.atan(rise / step), 0, 0), name='aisle'))
        top = off + tiers * step
        parts.append(cube((length + tiers * 0.25 + 1, 0.3, 2.6), (0, top + 0.15, tiers * rise / 2 + 0.8), conc, name='backwall'))
        roof = cube((length + tiers * 0.25 + 1.5, tiers * step + 1.2, 0.06), (0, off + tiers * step / 2 - 0.2, tiers * rise + 1.7), dark, rot=(-0.06, 0, 0), name='roof')
        parts.append(roof)
        for k in range(-4, 5):
            parts.append(cube((0.05, 0.05, 1.8), (k * length / 8, top - 0.1, tiers * rise + 0.85), dark, name='strut'))
        # ad boards: blank paper boards with the FAN LIFE line
        parts.append(cube((length - 2, 0.04, 0.22), (0, off - 0.6, 0.11), mat('board', hexc('#0e1a33'), 0.4, emit=0.6), name='board'))
        for o in parts:
            p = o.location.copy(); o.location = Vector((p.x * math.cos(rot) - p.y * math.sin(rot), p.x * math.sin(rot) + p.y * math.cos(rot), p.z))
            o.rotation_euler.z += rot
            link_to(o, col)
        bpy.ops.object.text_add(location=(0, off - 0.63, 0.055))
        tx = C.object; tx.data.body = 'FANLIFE.DUBELTEAM.COM   ·   FOOTBALL STORIES   ·   FANLIFE.DUBELTEAM.COM'
        tx.data.size = 0.12; tx.data.align_x = 'CENTER'; tx.rotation_euler = (math.pi / 2, 0, 0)
        tx.data.materials.append(mat('boardtxt', hexc('#e9f0ff'), 0.4, emit=3.0))
        p = tx.location.copy(); tx.location = Vector((p.x * math.cos(rot) - p.y * math.sin(rot), p.x * math.sin(rot) + p.y * math.cos(rot), p.z))
        tx.rotation_euler.z += rot


def floodlights(L, W, on=True):
    for x, y in ((L / 2 + 3, W / 2 + 4), (-L / 2 - 3, W / 2 + 4), (L / 2 + 3, -W / 2 - 4), (-L / 2 - 3, -W / 2 - 4)):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=11, location=(x, y, 5.5)); C.object.data.materials.append(mat('mast', hexc('#2a2c30'), 0.5, metal=0.6))
        yaw = math.atan2(-y, -x) + math.pi / 2
        frame = cube((2.2, 0.12, 1.3), (x, y, 11.2), mat('frame', hexc('#2a2c30'), 0.5, metal=0.6), rot=(0.45, 0, yaw))
        for i in range(4):
            for j in range(3):
                lx = -0.8 + i * 0.53; lz = -0.4 + j * 0.4
                v = Vector((lx, -0.08, lz)); v.rotate(frame.rotation_euler)
                cube((0.38, 0.03, 0.3), (x + v.x, y + v.y, 11.2 + v.z), mat('lamp', (1, 0.96, 0.86), 0.3, emit=40 if on else 0), rot=frame.rotation_euler, name='lamp')
        if on:
            bpy.ops.object.light_add(type='SPOT', location=(x, y, 11))
            l = C.object; l.data.energy = 18000; l.data.spot_size = 1.2; l.data.spot_blend = 0.5; l.data.color = (1, 0.95, 0.85); l.data.shadow_soft_size = 1.5
            l.rotation_euler = (Vector((0, 0, 0)) - l.location).to_track_quat('-Z', 'Y').to_euler()


def sky(y=60):
    for i in range(160):
        cube((0.08, 0.08, 0.08), (random.uniform(-70, 70), y + random.uniform(0, 10), random.uniform(18, 45)), mat('star', (1, 1, 1), emit=12), name='star')


# ------------------------------------------------------------------ people

def capsule(r, h, loc, rot, m):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=16)
    o = C.object; o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = r * 0.9; b.segments = 4; b.limit_method = 'NONE'
    bpy.ops.object.shade_smooth()
    return o


def limb(p0, p1, r, m):
    d = p1 - p0
    o = capsule(r, d.length + r * 1.6, (p0 + p1) / 2, (0, 0, 0), m)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return o


def person(x, y, yaw, shirt, shorts, pose='stand', s=0.45):
    """A rounded figure ~1.8 m at quarter scale; pose bends hips, knees, arms."""
    sm, pm, km, hm = mat('shirt', shirt, 0.6), mat('shorts', shorts, 0.6), mat('sock', shirt, 0.6), mat('skin', SKIN, 0.55)
    parts = []
    P = {'stand': dict(lh=0.05, rh=-0.05, lk=0, rk=0, la=0.15, ra=-0.15, lean=0),
         'run': dict(lh=0.55, rh=-0.5, lk=-0.8, rk=-0.2, la=-0.6, ra=0.6, lean=0.18),
         'kick': dict(lh=0.1, rh=-0.95, lk=-0.1, rk=-0.25, la=0.9, ra=-0.5, lean=-0.15),
         'head': dict(lh=0.25, rh=-0.15, lk=-0.6, rk=-0.4, la=1.2, ra=-1.2, lean=-0.1),
         'keeper': dict(lh=0.35, rh=-0.35, lk=-0.5, rk=-0.5, la=1.9, ra=-1.9, lean=0.1),
         'celebrate': dict(lh=0.1, rh=-0.1, lk=0, rk=0, la=2.6, ra=-2.6, lean=-0.1)}[pose]
    hip = 0.9 * s
    for side, h, k in ((-1, P['lh'], P['lk']), (1, P['rh'], P['rk'])):
        thigh_len, shin_len = 0.42 * s, 0.42 * s
        ax = Vector((0, math.sin(h), -math.cos(h)))
        top = Vector((side * 0.1 * s, 0, hip))
        mid = top + ax * thigh_len
        parts.append(limb(top, mid, 0.075 * s, pm))
        a2 = Vector((0, math.sin(h + k), -math.cos(h + k)))
        foot = mid + a2 * shin_len
        parts.append(limb(mid, foot, 0.055 * s, km))
        parts.append(cube((0.08 * s, 0.2 * s, 0.06 * s), foot + Vector((0, 0.05 * s, 0)), mat('boot', INK, 0.4), rot=(h + k, 0, 0), bevel=0.01 * s))
    torso_c = Vector((0, math.sin(P['lean']) * 0.3 * s, hip + 0.32 * s))
    parts.append(capsule(0.15 * s, 0.5 * s, torso_c - Vector((0, 0, 0.08 * s)), (P['lean'], 0, 0), sm))
    chest = capsule(0.13 * s, 0.34 * s, torso_c + Vector((0, math.sin(P['lean']) * 0.08 * s, 0.14 * s)), (0, math.pi / 2, 0), sm)
    chest.scale = (1, 1.0, 1.35); parts.append(chest)
    parts.append(limb(torso_c + Vector((0, 0, 0.28 * s)), torso_c + Vector((0, math.sin(P['lean']) * 0.1 * s, 0.38 * s)), 0.045 * s, hm))
    head = torso_c + Vector((0, math.sin(P['lean']) * 0.35 * s, 0.45 * s))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.11 * s, location=head); bpy.ops.object.shade_smooth()
    C.object.data.materials.append(hm); parts.append(C.object)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.115 * s, location=head + Vector((0, -0.012 * s, 0.03 * s))); C.object.scale.z = 0.7
    bpy.ops.object.shade_smooth(); C.object.data.materials.append(mat('hair', hexc('#20160f'), 0.7)); parts.append(C.object)
    for side, a in ((-1, P['la']), (1, P['ra'])):
        sh = torso_c + Vector((side * 0.22 * s, 0, 0.24 * s))
        ax = Vector((side * math.sin(abs(a)), 0.15, -math.cos(abs(a))))
        ax.normalize()
        elbow = sh + ax * 0.3 * s
        ax2 = (ax + Vector((0, 0.35, 0.1))).normalized()
        hand = elbow + ax2 * 0.28 * s
        parts.append(limb(sh, elbow, 0.052 * s, sm)); parts.append(limb(elbow, hand, 0.042 * s, hm))
    for o in parts:
        p = o.location.copy()
        o.location = Vector((x + p.x * math.cos(yaw) - p.y * math.sin(yaw), y + p.x * math.sin(yaw) + p.y * math.cos(yaw), p.z))
        o.rotation_euler.z += yaw
    return parts


def ball(loc, r=0.06):
    me = bpy.data.meshes.new('ball'); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=0, radius=r)
    bm.edges.ensure_lookup_table(); L_ = bm.edges[0].calc_length()
    bmesh.ops.bevel(bm, geom=list(bm.verts), offset=L_ / 3, affect='VERTICES', segments=1)
    for v in bm.verts:
        v.co = v.co.normalized() * r
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('ball', me); C.collection.objects.link(o); o.location = loc
    o.data.materials.append(mat('bw', WHITE, 0.4)); o.data.materials.append(mat('bb', INK, 0.4))
    for p in o.data.polygons:
        p.material_index = 1 if len(p.vertices) == 5 else 0
    sub = o.modifiers.new('s', 'SUBSURF'); sub.levels = 1; sub.render_levels = 2
    bpy.ops.object.select_all(action='DESELECT')
    return o


# ------------------------------------------------------------------ shots (camera from → to over the clip)

def stadium(lights=True):
    L, W = pitch(); goal(L / 2, 1); goal(-L / 2, -1); bowl(L, W); floodlights(L, W, lights); sky()
    return L, W


def cam(a, b, look_a, look_b, lens=28, frames=96, dof=None):
    bpy.ops.object.camera_add(location=a); c = C.object; c.data.lens = lens; C.scene.camera = c
    tgt = bpy.data.objects.new('tgt', None); C.collection.objects.link(tgt)
    tr = c.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
    if dof:
        c.data.dof.use_dof = True; c.data.dof.focus_object = dof[0] if not isinstance(dof[0], float) else None
        if isinstance(dof[0], float):
            c.data.dof.focus_distance = dof[0]
        c.data.dof.aperture_fstop = dof[1]
    sc = C.scene; sc.frame_start, sc.frame_end = 1, frames
    for f, p, q in ((1, a, look_a), (frames, b, look_b)):
        c.location = p; tgt.location = q
        c.keyframe_insert('location', frame=f); tgt.keyframe_insert('location', frame=f)
    for o in (c, tgt):
        for fc in o.animation_data.action.fcurves if hasattr(o.animation_data.action, 'fcurves') else []:
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'; kp.easing = 'EASE_IN_OUT'
    return c


SHOTS = {}


def shot(f):
    SHOTS[f.__name__] = f
    return f


@shot
def empty_wide(n):
    L, W = stadium()
    cam((-12, -9.2, 3.0), (-3, -9.8, 2.4), (2, 3, 0), (4, 3, 0.4), 24, n)


@shot
def empty_dark(n):
    L, W = stadium(lights=False)
    bpy.ops.object.light_add(type='SUN'); C.object.data.energy = 0.25; C.object.rotation_euler = (0.9, 0, 0.6); C.object.data.color = (0.5, 0.6, 1)
    cam((0, -9.6, 2.6), (0, -8.8, 2.0), (0, 3, 0.5), (0, 4, 0.8), 26, n)


@shot
def seats_close(n):
    L, W = stadium()
    cam((-8, W / 2 + 2.6, 1.2), (-2, W / 2 + 2.6, 1.4), (10, W / 2 + 4.5, 1.8), (12, W / 2 + 4.2, 1.6), 30, n, dof=(5.5, 2.8))


@shot
def tunnel(n):
    L, W = stadium()
    conc = mat('tun', hexc('#3a3632'), 0.9, noise=0.4)
    for i in range(10):
        y = -W / 2 - 3 - i * 0.6
        cube((0.3, 0.3, 1.0), (-0.8, y, 0.5), conc); cube((0.3, 0.3, 1.0), (0.8, y, 0.5), conc); cube((1.9, 0.3, 0.3), (0, y, 1.1), conc)
    cube((1.9, 6.5, 0.04), (0, -W / 2 - 5.6, 0.0), mat('tunfloor', hexc('#4a4540'), 0.7))
    bpy.ops.object.light_add(type='POINT', location=(0, -W / 2 - 4.5, 0.95)); C.object.data.energy = 25; C.object.data.color = (1, 0.8, 0.6)
    cam((0, -W / 2 - 8.6, 0.5), (0, -W / 2 - 6.0, 0.5), (0, 0, 0.6), (0, 0, 0.7), 24, n)


@shot
def penalty(n):
    L, W = stadium()
    gk = person(L / 2 - 0.15, 0, -math.pi / 2, K['keeper'], INK, 'keeper')
    b = ball((L / 2 - 2.75, 0, 0.06))
    person(L / 2 - 3.25, -0.55, -math.pi / 2 + 0.5, K['hero'], K['hero2'], 'stand')
    cam((L / 2 - 4.6, 0.5, 0.18), (L / 2 - 3.6, 0.25, 0.16), (L / 2, 0, 0.3), (L / 2, 0, 0.3), 32, n, dof=(1.0, 2.2))


@shot
def net_goal(n):
    L, W = stadium()
    b = ball((L / 2 + 0.3, 0.55, 0.42))
    person(L / 2 - 0.2, -0.6, -math.pi / 2 - 0.6, K['keeper'], INK, 'keeper')
    cam((L / 2 - 1.6, 2.2, 0.35), (L / 2 - 1.0, 1.7, 0.4), (L / 2 + 0.3, 0.5, 0.4), (L / 2 + 0.3, 0.55, 0.42), 35, n, dof=(1.8, 2.4))


@shot
def header(n):
    L, W = stadium()
    person(0, 0, 0, K['rival'], K['rival2'], 'head')
    person(0.25, 0.2, 0.4, K['hero'], K['hero2'], 'head')
    ball((0.02, 0.02, 1.02 * 0.45 * 2.2))
    cam((-1.6, -2.6, 0.5), (-0.9, -2.2, 0.55), (0.1, 0.1, 0.7), (0.1, 0.1, 0.75), 40, n, dof=(2.6, 2.6))


@shot
def kick(n):
    L, W = stadium()
    person(0, 0, 0, K['hero'], K['hero2'], 'kick')
    ball((0.0, 0.35, 0.06))
    cam((1.8, -1.6, 0.35), (1.3, -1.2, 0.3), (0, 0.2, 0.45), (0, 0.25, 0.4), 38, n, dof=(2.2, 2.4))


@shot
def celebrate(n):
    L, W = stadium()
    person(0, 0, math.pi, K['hero'], K['hero2'], 'celebrate')
    person(-0.6, 0.4, math.pi - 0.3, K['hero'], K['hero2'], 'run'); person(0.7, 0.5, math.pi + 0.4, K['hero'], K['hero2'], 'run')
    cam((0, -2.6, 0.35), (0, -2.0, 0.42), (0, 0, 0.6), (0, 0, 0.62), 34, n, dof=(2.3, 2.4))


@shot
def matchball(n):
    cube((10, 10, 0.05), (0, 0, -0.025), mat('table', hexc('#e9e1d0'), 0.6, noise=0.2))
    cube((20, 0.1, 10), (0, 3, 5), mat('wall', hexc('#d8cdb6'), 0.95))
    b = ball((0, 0, 0.42), r=0.42)
    bpy.ops.object.light_add(type='AREA', location=(-2, -2, 3)); l = C.object; l.data.energy = 220; l.data.size = 2.5; l.data.color = (1, 0.92, 0.8)
    l.rotation_euler = (Vector((0, 0, 0.4)) - l.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.light_add(type='AREA', location=(2.5, -1, 1.2)); C.object.data.energy = 40; C.object.data.size = 3
    C.object.rotation_euler = (Vector((0, 0, 0.4)) - C.object.location).to_track_quat('-Z', 'Y').to_euler()
    C.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.2, 0.18, 0.15, 1)
    cam((-0.7, -2.6, 0.7), (0.3, -2.3, 0.62), (0, 0, 0.42), (0, 0, 0.42), 55, n, dof=(2.5, 1.8))


@shot
def bergamo(n):
    """A hill town at night: walls, towers and a dome, windows lit — generic, not a map of any real building."""
    random.seed(9)
    cube((60, 30, 0.05), (0, 8, -0.03), mat('ground', hexc('#14213a'), 0.9))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=9, location=(0, 14, -5.5)); C.object.scale = (2.6, 1, 0.9)
    C.object.data.materials.append(mat('hill', hexc('#1a2a20'), 0.95, noise=0.4))
    wall = mat('stone', hexc('#7d7466'), 0.9, noise=0.5); win = mat('win', (1, 0.75, 0.42), emit=14)
    for i in range(70):
        x = random.uniform(-16, 16); y = 10 + random.uniform(-2, 4)
        h = 1.0 + random.uniform(0.2, 1.6); zb = 3.5 - (x / 16) ** 2 * 3.0
        cube((random.uniform(0.6, 1.2), random.uniform(0.6, 1.2), h), (x, y, zb + h / 2), wall, name='house')
        cube((0.7, 0.6, 0.3), (x, y, zb + h + 0.1), mat('tile', hexc('#7a3b26'), 0.8), rot=(0, 0, random.uniform(0, 3)), name='roof')
        for k in range(random.randint(0, 3)):
            cube((0.1, 0.02, 0.14), (x + random.uniform(-0.25, 0.25), y - 0.62, zb + random.uniform(0.3, h - 0.2)), win, name='w')
    cube((0.7, 0.7, 6.5), (1.4, 11, 3.5 + 3.25), wall, name='campanile')
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.4, location=(-2.5, 11, 6.6)); C.object.data.materials.append(mat('dome', hexc('#5a6a6e'), 0.6, metal=0.3))
    cube((2.6, 2.6, 2.4), (-2.5, 11, 5.0), wall)
    sky(40)
    bpy.ops.object.light_add(type='SUN'); C.object.data.energy = 0.35; C.object.rotation_euler = (1.1, 0, -0.5); C.object.data.color = (0.55, 0.65, 1)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.2, location=(14, 40, 26)); C.object.data.materials.append(mat('moon', (1, 0.95, 0.85), emit=6))
    cam((-3, -12, 2.2), (2, -11.5, 2.6), (0, 10, 4.5), (0, 10, 4.8), 32, n)


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    frames = int(next((x.split('=')[1] for x in sys.argv if x.startswith('--frames=')), '96'))
    name, out = a[0], a[1]
    W, H, S = (int(a[2]), int(a[3]), int(a[4])) if len(a) > 4 else (1920, 1080, 24)
    sc = reset(W, H, S)
    SHOTS[name](frames)
    sc.render.film_transparent = False
    sc.render.use_persistent_data = True
    if out.endswith('.png'):
        sc.frame_set(frames // 2); sc.render.filepath = out
        bpy.ops.render.render(write_still=True)
    else:
        os.makedirs(out, exist_ok=True)
        sc.render.filepath = os.path.join(out, '')
        sc.render.image_settings.file_format = 'PNG'
        bpy.ops.render.render(animation=True)


if __name__ == '__main__':
    main()
