"""LIFE · the display's own pictures: the end with a blank cloth over it (what he shares, `lib/life/hood/share.ts`) and the
room under the stand (the workshop's wall, `Studio.module.css`). Rendered once, from the game's own sets and people; his
design is painted on the blank cloth in the browser, so the cloth here is white and only its light and folds are baked.

  python plates.py <out> <folder with terrace, crowd-00s, hall unpacked (unpack.mjs)> [tall,wide,hall]
"""
import bpy, math, os, sys
from mathutils import Vector, Matrix
OUT, SRC = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else ['tall', 'wide', 'hall']
W, V0, WALL, STEPS, RUN, RISE, AISLE = 17, 4.4, 1, 14, .8, .4, 1.9   # lib/life/rush-render/acts/set.ts → END
wob = lambda i: (lambda h: h - math.floor(h))(math.sin(i * 12.9898) * 43758.5453)


def paint(name, c, rough=.85, glow=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = glow
    return m


def bring(f):
    had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, f + '.glb')); return [o for o in bpy.data.objects if o not in had]


def repaint(objs, P):
    for o in objs:
        if o.type != 'MESH': continue
        for s in o.material_slots:
            n = s.material.name.split('.')[0] if s.material else ''
            if n in P: s.material = P[n]


def fan(mat, shirt):
    """the crowd's own cloth: the file's mask says where the shirt and the scarf are"""
    m = mat.copy(); t = m.node_tree; b = t.nodes['Principled BSDF']; a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = shirt[2]; sep = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(a.outputs[0], sep.inputs[0])
    tex = next((n for n in t.nodes if n.type == 'TEX_IMAGE'), None); last = tex.outputs[0] if tex else None
    for k, c in (('Red', shirt[0]), ('Blue', shirt[1])):
        x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; t.links.new(sep.outputs[k], x.inputs['Factor'])
        if last: t.links.new(last, x.inputs[6])
        x.inputs[7].default_value = (*c, 1); last = x.outputs[2]
    t.links.new(last, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .8; b.inputs['Metallic'].default_value = 0; return m


def light(kind, at, to, power, size=1, color=(1, 1, 1)):
    d = bpy.data.lights.new('l', kind); d.energy = power; d.color = color
    if kind == 'AREA': d.size = size
    o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); return o


def shoot(name, at, to, lens, w, h, samples=40):
    s = bpy.context.scene; cam = bpy.data.cameras.new(name); cam.sensor_fit = 'VERTICAL' if h > w else 'HORIZONTAL'; cam.sensor_width = cam.sensor_height = 36; cam.lens = lens
    o = bpy.data.objects.new(name, cam); bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.view_settings.view_transform = 'Standard'; s.render.resolution_x, s.render.resolution_y = w, h; s.render.image_settings.file_format = 'PNG'
    s.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True)
    from bpy_extras.object_utils import world_to_camera_view as w2c
    return lambda p: tuple(round(v, 4) for v in (lambda q: (q.x, 1 - q.y))(w2c(s, o, Vector(p))))


def world(c, k=1):
    x = bpy.data.worlds.new('w'); x.use_nodes = True; x.node_tree.nodes['Background'].inputs[0].default_value = (*c, 1); x.node_tree.nodes['Background'].inputs[1].default_value = k; bpy.context.scene.world = x


def the_end():
    """Blender's z is up; the file faces +y into the stand once it is turned"""
    bpy.ops.wm.read_factory_settings(use_empty=True); world((.012, .016, .03))
    P = {'concrete': paint('concrete', (.32, .31, .29)), 'club': paint('club', (.4, .4, .4)), 'steel': paint('steel', (.2, .22, .24)), 'grass': paint('grass', (.05, .13, .05)), 'track': paint('track', (.12, .12, .12)), 'lamp': paint('lamp', (1, .97, .9), glow=14), 'line': paint('line', (.6, .6, .58))}
    t = bring('terrace'); repaint(t, P); bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in t if o.type == 'MESH' for c in o.bound_box]; far = 1 if max(p.y for p in pts) > -min(p.y for p in pts) else -1; print('terrace', far, min(p.y for p in pts), max(p.y for p in pts), max(p.z for p in pts))
    col = bpy.data.collections.new('src'); bodies = {}
    for o in bring('crowd-00s'):
        if o.type != 'MESH': continue
        n = o.name if '-' in o.name else o.parent.name; who = int(n.split('-')[0][-1]); up = '-up' in n; bodies[(who, up)] = o; o.hide_render = True
    print(sorted(bodies)); cache = {}
    shirts = [((.62, .62, .62), (.9, .9, .9)), ((.5, .5, .5), (.7, .7, .7)), ((.85, .85, .85), (.35, .35, .35)), ((.12, .12, .13), (.8, .8, .8))]
    y = lambda v: far * v
    for r in range(STEPS):
        x = -W + .6
        while x < W - .6:
            i = r * 211 + round((x + 20) * 13); x += .64
            if abs(abs(x) - AISLE) < .4 and r < 0: continue
            if wob(i) < .07: continue
            v = V0 + .54 + r * RUN
            if abs(x) < 4.95 and .2 < r < 13.4: continue
            who, up = int(wob(i + 5) * 4), wob(i + 3) < .62; b = bodies.get((who, up)) or bodies[(who, False)]; k = int(wob(i + 8) * 4)
            key = (who, up, k)
            if key not in cache:
                me = b.data.copy(); la = me.color_attributes[0].name if me.color_attributes else ''; me.materials[0] = fan(b.data.materials[0], (*shirts[k], la)); cache[key] = me
            o = bpy.data.objects.new('fan', cache[key]); bpy.context.collection.objects.link(o)
            o.matrix_world = Matrix.Translation((x + (wob(i + 1) - .5) * .2, y(v), WALL + r * RISE)) @ Matrix.Rotation((0 if far > 0 else math.pi) + (wob(i + 2) - .5) * .5, 4, 'Z') @ b.matrix_world.to_3x3().to_4x4() @ Matrix.Scale(.95 + .1 * wob(i + 6), 4)
    # the cloth: the same width and height as the workshop's (12 : 13), laid over the heads up the steps
    n = 60; half = 4.8; L = 10.4; slope = RISE / RUN; u = Vector((0, y(1), slope)).normalized(); base = Vector((0, y(V0 + .1), WALL + 1.75)); vs, fs = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            a, b = i / n, j / n; edge = min(1, 8 * min(a, 1 - a, b, 1 - b)); w = .11 * edge * (math.sin(a * 13 + b * 4) + .7 * math.sin(b * 17 - a * 6) + .5 * math.sin(a * 31 + b * 23))
            p = base + u * (b * L) + Vector(((a * 2 - 1) * half, 0, 0)) + Vector((0, -y(1) * slope, 1)).normalized() * w; vs.append(p)
    for j in range(n):
        for i in range(n): q = j * (n + 1) + i; fs.append((q, q + 1, q + n + 2, q + n + 1))
    me = bpy.data.meshes.new('cloth'); me.from_pydata(vs, [], fs); [setattr(f, 'use_smooth', True) for f in me.polygons]; c = bpy.data.objects.new('cloth', me); me.materials.append(paint('blank', (.82, .82, .82), .95)); bpy.context.collection.objects.link(c)
    corners = [base + u * L + Vector((-half, 0, 0)), base + u * L + Vector((half, 0, 0)), base + Vector((half, 0, 0)), base + Vector((-half, 0, 0))]
    # the floodlights over the pitch, the warm glow that comes up out of the end, and the cold of the night on the far edge
    for x in (-15, 15): light('AREA', (x, y(-13), 19), (x * .1, y(8), 4), 2300, 5, (1, .96, .9))
    light('AREA', (0, y(18), 13), (0, y(7), 3), 700, 9, (.55, .7, 1))
    for x in (-8.5, 8.5): light('AREA', (x, y(2.6), 2.2), (x * .9, y(9), 5), 160, 2, (1, .5, .22))
    return y, corners


def run():
    if 'tall' in ONLY or 'wide' in ONLY:
        y, corners = the_end(); flat = lambda f: [f(c) for c in corners]
        if 'tall' in ONLY: print('TALL', flat(shoot('end-tall', (0, y(-11.5), 17.5), (0, y(8.2), 3.4), 38, 1080, 1920)))
        if 'wide' in ONLY: print('WIDE', flat(shoot('end-wide', (4.5, y(-9.9), 15.8), (4.5, y(9.4), 3.7), 38, 1200, 630)))
    if 'hall' in ONLY:
        bpy.ops.wm.read_factory_settings(use_empty=True); world((.02, .025, .04))
        o = bring('hall'); repaint(o, {'wood': paint('wood', (.2, .13, .07)), 'door': paint('door', (.13, .1, .07)), 'dark': paint('dark', (.03, .035, .04)), 'line': paint('line', (.6, .57, .5)), 'plaster': paint('plaster', (.4, .36, .3)), 'club': paint('club', (.18, .18, .18)), 'concrete': paint('concrete', (.17, .165, .16)), 'paper': paint('paper', (.5, .48, .42)), 'steel': paint('steel', (.15, .16, .17)), 'lamp': paint('lamp', (1, .9, .72), glow=20)})
        light('AREA', (0, -5, 3), (0, -5, 0), 420, 3, (1, .86, .66)); light('AREA', (0, -9.5, 3), (0, -9.5, 0), 160, 2, (1, .86, .66)); bpy.context.view_layer.update()
        pts = [q.matrix_world @ Vector(c) for q in o if q.type == 'MESH' for c in q.bound_box]; print('hall', *[(round(min(p[i] for p in pts), 2), round(max(p[i] for p in pts), 2)) for i in range(3)])
        far = 1 if max(p.y for p in pts) > -min(p.y for p in pts) else -1
        for l in [q for q in bpy.data.objects if q.type == 'LIGHT']: l.location.y = abs(l.location.y) * far
        for q in o:
            if q.type == 'MESH' and any(k in q.name.lower() for k in ('roof', 'ceil')): q.hide_render = True
        shoot('hall', (0, far * 1.2, 11.5), (0, far * 5.6, 0), 34, 900, 1600, 32)


run()
