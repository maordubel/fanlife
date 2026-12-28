"""LIFE · the film kit, Blender side: reads a scene written by dump.mjs and lights it like a film (Cycles)."""
import bpy, json, os, math
import numpy as np
from mathutils import Matrix, Vector

# three.js is y up, Blender z up
UP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
def b(x, y, z): return Vector((x, -z, y))

def reset(w=1080, h=1920, samples=48, fps=30, scale=100):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transparent_max_bounces = 12; c.transmission_bounces = 2
    c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
    s.render.use_persistent_data = True; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, scale; s.render.fps = fps
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
    s.render.image_settings.file_format = 'PNG'; s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True
    return s

def world(color, strength=1.0):
    n = bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value = (*color, 1); n.inputs[1].default_value = strength

class Scene:
    def __init__(self, folder, skip=None, tweak=None, lit=False):
        self.lit = lit
        self.dir, self.meta = folder, json.load(open(os.path.join(folder, 'geo.json')))
        self.raw = np.memmap(os.path.join(folder, 'geo.bin'), dtype=np.uint8, mode='r'); self.img = {}; self.mats = {}; self.live = []; self.objs = []; self.groups = {}; self.tweak = tweak
        for m in self.meta['meshes']:
            if skip and skip(m): continue
            self.add(m)
        self.frame(0)
    def f(self, p): return np.frombuffer(self.raw[p[0]:p[0] + p[1] * 4].tobytes(), np.float32)
    def u(self, p): return np.frombuffer(self.raw[p[0]:p[0] + p[1] * 4].tobytes(), np.uint32)
    def image(self, k, data=False):
        if (k, data) not in self.img:
            i = bpy.data.images.load(os.path.join(self.dir, k + '.png')); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; self.img[(k, data)] = i
        return self.img[(k, data)]
    def mat(self, a, vc, group):
        key = json.dumps([a, vc, group])
        if key in self.mats: return self.mats[key]
        m = bpy.data.materials.new(a['name'] or 'm'); m.use_nodes = True; T = m.node_tree; N, L = T.nodes, T.links; p = N['Principled BSDF']
        col = a['color'] or [0.8] * 3; out = None
        def mul(x, y):
            q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; L.new(x, q.inputs[6])
            if isinstance(y, (list, tuple)): q.inputs[7].default_value = (*y, 1)
            else: L.new(y, q.inputs[7])
            return q.outputs[2]
        tex = None
        if a['map']:
            tex = N.new('ShaderNodeTexImage'); tex.image = self.image(a['map']); out = tex.outputs[0]
            if any(abs(c - 1) > .003 for c in col): out = mul(out, [max(0, c) for c in col])
        if vc:
            v = N.new('ShaderNodeVertexColor'); v.layer_name = 'col'; out = mul(v.outputs[0], out if out else [max(0, c) for c in col])
        if a.get('inst'):
            v = N.new('ShaderNodeObjectInfo'); out = mul(v.outputs['Color'], out if out else [max(0, c) for c in col])
        if a['type'] == 'MeshBasicMaterial' and not self.lit:
            if out: L.new(out, p.inputs['Emission Color'])
            else: p.inputs['Emission Color'].default_value = (*col, 1)
            p.inputs['Emission Strength'].default_value = 1; p.inputs['Base Color'].default_value = (0, 0, 0, 1)
        else:
            if out: L.new(out, p.inputs['Base Color'])
            else: p.inputs['Base Color'].default_value = (*[max(0, c) for c in col], 1)
            p.inputs['Roughness'].default_value = max(0.05, a['rough']); p.inputs['Metallic'].default_value = a['metal']
            if a['normal']:
                t = N.new('ShaderNodeTexImage'); t.image = self.image(a['normal'], True); q = N.new('ShaderNodeNormalMap'); q.inputs[0].default_value = a['ns']; L.new(t.outputs[0], q.inputs[1]); L.new(q.outputs[0], p.inputs['Normal'])
            if a['emissive'] and max(a['emissive']) > 0 and a['glow'] > 0:
                p.inputs['Emission Strength'].default_value = a['glow']; p.inputs['Emission Color'].default_value = (*a['emissive'], 1)
                if a['emap']: t = N.new('ShaderNodeTexImage'); t.image = self.image(a['emap']); L.new(mul(t.outputs[0], a['emissive']), p.inputs['Emission Color'])
        if tex and (a['alpha'] > 0 or a['clear']): L.new(tex.outputs[1], p.inputs['Alpha'])
        elif a['opacity'] < 1: p.inputs['Alpha'].default_value = a['opacity']
        if (a['name'] or '').startswith('outdoor-ads') and p.inputs['Base Color'].is_linked: # the game never draws a board's back; Cycles would show its words the wrong way round
            g = N.new('ShaderNodeNewGeometry'); q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; L.new(g.outputs['Backfacing'], q.inputs[0]); L.new(p.inputs['Base Color'].links[0].from_socket, q.inputs[6]); q.inputs[7].default_value = (.012, .035, .016, 1); L.new(q.outputs[2], p.inputs['Base Color'])
        self.mats[key] = m; m['group'] = group
        if self.tweak: self.tweak(m, p, a, group)
        return m
    def add(self, d):
        n, idx = d['n'], self.u(d['index']).astype(np.int32); tri = len(idx) // 3
        if not tri: return
        me = bpy.data.meshes.new(d['name'] or 'mesh'); me.vertices.add(n); me.loops.add(tri * 3); me.polygons.add(tri)
        me.loops.foreach_set('vertex_index', idx[:tri * 3]); me.polygons.foreach_set('loop_start', np.arange(tri) * 3)
        pos = self.f(d['pos'] or next(x for x in d['frames'] if x)).reshape(-1, 3); me.vertices.foreach_set('co', np.stack([pos[:, 0], -pos[:, 2], pos[:, 1]], 1).ravel())
        me.update()
        if d['uv']: uv = self.f(d['uv']).reshape(-1, 2); me.uv_layers.new(name='uv').data.foreach_set('uv', uv[idx[:tri * 3]].ravel())
        if d['color']: c = self.f(d['color']).reshape(-1, 3); a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([c, np.ones((n, 1), np.float32)], 1).ravel())
        am = dict(d['mat']); am['inst'] = bool(d['ic'])
        if d['groups']:
            mi = np.zeros(tri, np.int32)
            for k, (s, c, gm) in enumerate(d['groups']): gm = dict(gm); gm['inst'] = bool(d['ic']); me.materials.append(self.mat(gm, bool(d['color']) and gm['vc'], d['group'])); mi[s // 3:(s + min(c, 1 << 30)) // 3] = k
            me.polygons.foreach_set('material_index', mi)
        else: me.materials.append(self.mat(am, bool(d['color']) and am['vc'], d['group']))
        me.polygons.foreach_set('use_smooth', np.ones(tri, bool)); me.update()
        def obj(M=None, col=None):
            o = bpy.data.objects.new(d['name'] or 'o', me); bpy.context.scene.collection.objects.link(o); self.objs.append(o); self.groups.setdefault(d['group'], []).append(o); o['path'] = d.get('path', '')
            if M is not None: o.matrix_world = UP @ M @ UP.inverted()
            if col is not None: o.color = (*col, 1)
            return o
        if d['inst']:
            I = self.f(d['inst']).reshape(-1, 4, 4); C = self.f(d['ic']).reshape(-1, 3) if d['ic'] else None
            for k in range(len(I)): obj(Matrix(I[k].T.tolist()), C[k] if C is not None else None)
        else:
            o = obj(Matrix(np.array(d['matrix']).reshape(4, 4).T.tolist()) if d['matrix'] else None)
            if d['frames']: self.live.append((me, d['frames'], o))
            else:
                e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(38)
    def frame(self, i):
        for me, F, o in self.live:
            o.hide_render = not F[i % len(F)]
            if o.hide_render: continue
            pos = self.f(F[i % len(F)]).reshape(-1, 3); me.vertices.foreach_set('co', np.stack([pos[:, 0], -pos[:, 2], pos[:, 1]], 1).ravel()); me.update()

CLOSE = [] # a wide picture steps a little closer to its people
def camera(pos, look, lens=50, fstop=None, focus=None, roll=0):
    c = bpy.data.objects.get('cam')
    if not c: c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.scene.collection.objects.link(c); bpy.context.scene.camera = c
    p, l = b(*pos), b(*look); c.location = p; c.rotation_euler = (l - p).to_track_quat('-Z', 'Y').to_euler(); c.rotation_euler.rotate_axis('Z', roll)
    c.data.lens = lens * (CLOSE[0] if CLOSE else 1); c.data.sensor_fit = 'VERTICAL'; c.data.sensor_height = 36; c.data.clip_end = 20000
    if fstop: c.data.dof.use_dof = True; c.data.dof.aperture_fstop = fstop; c.data.dof.focus_distance = focus or (l - p).length
    return c

def area(pos, look, size, power, color=(1, 1, 1), spread=180, sy=None):
    L = bpy.data.lights.new('a', 'AREA'); L.energy = power; L.color = color; L.size = size; L.spread = math.radians(spread)
    if sy: L.shape = 'RECTANGLE'; L.size_y = sy
    o = bpy.data.objects.new('a', L); bpy.context.scene.collection.objects.link(o); p, l = b(*pos), b(*look); o.location = p; o.rotation_euler = (l - p).to_track_quat('-Z', 'Y').to_euler(); return o

def flat(name, color, rough=0.9, glow=0, noise=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; p = N['Principled BSDF']; p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough
    if glow: p.inputs['Emission Color'].default_value = (*color, 1); p.inputs['Emission Strength'].default_value = glow
    if noise:
        t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 9; t.inputs['Detail'].default_value = 9; r = N.new('ShaderNodeMapRange'); r.inputs[3].default_value = 1 - noise; r.inputs[4].default_value = 1 + noise * .4; g = N.new('ShaderNodeTexCoord'); L.new(g.outputs['Object'], t.inputs[0]); L.new(t.outputs[0], r.inputs[0])
        q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs[0].default_value = 1; q.inputs[6].default_value = (*color, 1); L.new(r.outputs[0], q.inputs[7]); L.new(q.outputs[2], p.inputs['Base Color'])
        u = N.new('ShaderNodeBump'); u.inputs[0].default_value = .35; u.inputs[1].default_value = .02; L.new(t.outputs[0], u.inputs['Height']); L.new(u.outputs[0], p.inputs['Normal'])
    return m
def box(x0, x1, y0, y1, z0, z1, m):
    v = [b(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; me = bpy.data.meshes.new('box'); me.from_pydata([tuple(q) for q in v], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.materials.append(m); me.update()
    o = bpy.data.objects.new('box', me); bpy.context.scene.collection.objects.link(o); return o
