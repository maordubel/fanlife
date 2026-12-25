"""LIFE · the rooms' Blender kit: the shared builder, bake and export (headless, `blender -b --python`).

Everything is modelled in the game's own plan frame, in metres: plan x, plan z, and height y. Blender is Z-up and glTF is
Y-up, so a plan point (x, z, y) is the Blender point (x, -z, y), and the exported file reads back in three.js as (x, y, z).
A room is built as ONE mesh whose material slots are named `<group>.<surface>` (`base.floor`, `hang.glass`, ...). It gets
two UV layers: `UVMap`, a box projection in metres (the game tiles its CC0 sets on it), and `Lightmap`, a packed atlas the
bake is written to. After the bake the mesh is cut by material, so the file holds one mesh per group and surface: one draw
each, and no texture inside the GLB (the game lays its own WebP sets by the surface's name).

The bake is light only (Cycles DIFFUSE, direct + indirect, no colour), turned to grey and brought to a set brightness: the
sky through the windows, the lamps where the game hangs its own, and every contact shadow and corner the furniture makes.
The game multiplies it into the surface, so the hours still light the room and no colour is baked (rule 8: no yellow).
"""
import math
import os
import sys

import bpy  # first: the module build brings bmesh with it
import bmesh
from mathutils import Matrix, Vector


def args():
    """`-- --out DIR --px 1024 --samples 96 --lod 0` after Blender's own arguments"""
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    o = {'out': '/tmp/life-rooms', 'px': 1024, 'samples': 96, 'lod': 0, 'town': 'il', 'hdri': ''}
    for i in range(0, len(a) - 1, 2):
        k = a[i].lstrip('-')
        o[k] = type(o[k])(a[i + 1]) if k in o else a[i + 1]
    os.makedirs(o['out'], exist_ok=True)
    return o


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    return s


def B(x, z, y):
    """a plan point (x, z, height y) in Blender's frame"""
    return Vector((x, -z, y))


class Builder:
    """one bmesh, many parts, a material slot by name; `detail` False is the LOD1 build (no bevels, fewer segments)"""

    def __init__(self, detail=True):
        self.bm = bmesh.new()
        self.names = []
        self.detail = detail

    def slot(self, name):
        if not self.detail and name.split('.', 1)[-1] in SOLID:
            name = name.split('.', 1)[0] + '.solid'
        if name not in self.names:
            self.names.append(name)
        return self.names.index(name)

    def _finish(self, verts, mat, bevel):
        faces = {f for v in verts for f in v.link_faces}
        idx = self.slot(mat)
        col = self.bm.loops.layers.float_color.get('Col') or self.bm.loops.layers.float_color.new('Col')
        rgb = SURFACE.get(mat.split('.', 1)[-1], ((0.7, 0.7, 0.7),))[0]
        lin = (*[c ** 2.2 for c in rgb], 1.0)
        for f in faces:
            f.material_index = idx
            for lp in f.loops:
                lp[col] = lin
        if bevel and self.detail:
            edges = list({e for f in faces for e in f.edges})
            bmesh.ops.bevel(self.bm, geom=edges, offset=bevel, offset_type='OFFSET', segments=2, profile=0.5,
                            affect='EDGES', clamp_overlap=True)
        return faces

    def box(self, x0, x1, z0, z1, y0, y1, mat, bevel=0.0):
        """an axis-aligned box in plan coordinates"""
        x0, x1, z0, z1, y0, y1 = min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1), min(y0, y1), max(y0, y1)
        if x1 - x0 < 1e-4 or z1 - z0 < 1e-4 or y1 - y0 < 1e-4 or (not self.detail and mat.endswith('.glass')):
            return set()
        g = bmesh.ops.create_cube(self.bm, size=1.0)
        v = g['verts']
        m = Matrix.Translation(B((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2)) @ Matrix.Diagonal(
            (x1 - x0, z1 - z0, y1 - y0, 1.0))
        bmesh.ops.transform(self.bm, matrix=m, verts=v)
        return self._finish(v, mat, min(bevel, (x1 - x0) / 3, (z1 - z0) / 3, (y1 - y0) / 3) if bevel else 0)

    def boxm(self, size, at, rot, mat):
        """a box of plan size (sx, sz, sy) centred on plan `at`, turned by `rot` (a Blender rotation matrix)"""
        g = bmesh.ops.create_cube(self.bm, size=1.0)
        v = g['verts']
        m = Matrix.Translation(B(*at)) @ rot.to_4x4() @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
        bmesh.ops.transform(self.bm, matrix=m, verts=v)
        return self._finish(v, mat, 0)

    def cyl(self, at, r, h, mat, axis='y', seg=16, r2=None):
        """a cylinder from plan point `at` along plan axis y (up), x or z, `h` long"""
        seg = seg if self.detail else max(6, seg // 2)
        rot = {'y': Matrix(), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'z': Matrix.Rotation(math.pi / 2, 4, 'X')}[axis]
        c = B(*at) + (rot.to_3x3() @ Vector((0, 0, h / 2)))
        g = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                                  radius2=r if r2 is None else r2, depth=h, matrix=Matrix.Translation(c) @ rot)
        return self._finish(g['verts'], mat, 0)

    def object(self, name, uv=True):
        me = bpy.data.meshes.new(name)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        self.bm.to_mesh(me)
        self.bm.free()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        for n in self.names:
            ob.data.materials.append(material(n))
        if 'Col' in me.color_attributes:
            me.color_attributes.active_color = me.color_attributes['Col']
        if uv:
            metric_uv(me)
        return ob


# the phone's build (LOD1) folds every surface the game neither textures nor tints into one `<group>.solid`, its colour
# in the vertices: a room is then a handful of draws (the floor, the solid, the tinted laminate, the club's two colours)
SOLID = {'alu', 'steel', 'enamel', 'black', 'paint', 'marble', 'tile', 'cork', 'paper', 'shutter', 'top', 'wood', 'photo', 'grid'}
SURFACE = {}  # surface -> (base colour sRGB 0..1, roughness, metallic, kind): the bake's bounce, and the glTF's defaults


def surface(key, rgb, rough=0.6, metal=0.0, kind='opaque'):
    SURFACE[key] = (rgb, rough, metal, kind)


def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    key = name.split('.', 1)[-1]
    rgb, rough, metal, kind = SURFACE.get(key, ((0.7, 0.7, 0.7), 0.6, 0.0, 'opaque'))
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*[c ** 2.2 for c in rgb], 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if kind == 'glass':  # the bake sees through glass (a transparent shadow, not a refraction the bake calls caustics)
        t = nt.nodes.new('ShaderNodeBsdfTransparent')
        nt.links.new(t.outputs[0], nt.nodes['Material Output'].inputs['Surface'])
    return m


def metric_uv(me):
    """UVMap: each face projected on its main axis, in metres (the game sets each texture's repeat per metre)"""
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for lp in f.loops:
            co = lp.vert.co
            if ax == 2:
                lp[uv].uv = (co.x, co.y)
            elif ax == 0:
                lp[uv].uv = (co.y if n.x < 0 else -co.y, co.z)
            else:
                lp[uv].uv = (-co.x if n.y < 0 else co.x, co.z)
    bm.to_mesh(me)
    bm.free()


def select_only(ob):
    for o in bpy.context.scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def lightmap_uv(ob, margin=0.003):
    """Lightmap: one packed atlas for the whole room, islands by area"""
    me = ob.data
    lm = me.uv_layers.new(name='Lightmap')
    me.uv_layers.active = lm
    select_only(ob)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, area_weight=1.0,
                             correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=margin)
    bpy.ops.object.mode_set(mode='OBJECT')
    me.uv_layers['UVMap'].active_render = True


def light_point(at, watts, rgb=(1.0, 0.82, 0.68), radius=0.1):
    d = bpy.data.lights.new('lamp', 'POINT')
    d.energy, d.color, d.shadow_soft_size = watts, rgb, radius
    o = bpy.data.objects.new('LGT_Lamp', d)
    o.location = B(*at)
    bpy.context.scene.collection.objects.link(o)
    return o


def light_area(at, size, normal, watts, rgb=(0.86, 0.91, 1.0)):
    """a rectangle of sky in an opening, shining along plan `normal` (nx, nz, ny)"""
    d = bpy.data.lights.new('sky', 'AREA')
    d.shape = 'RECTANGLE'
    d.size, d.size_y = size
    d.energy, d.color = watts, rgb
    o = bpy.data.objects.new('LGT_Sky', d)
    o.location = B(*at)
    dirv = Vector((normal[0], -normal[1], normal[2] if len(normal) > 2 else 0)).normalized()
    o.rotation_euler = (-dirv).to_track_quat('Z', 'Y').to_euler()  # an area light shines down its own -Z
    bpy.context.scene.collection.objects.link(o)
    return o


def world_hdri(path, strength=0.5):
    w = bpy.data.worlds.new('world')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    if path and os.path.exists(path):
        env = nt.nodes.new('ShaderNodeTexEnvironment')
        env.image = bpy.data.images.load(path)
        nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength


def bake(ob, px, samples, out_png, target=0.8, lift=0.3, power=0.75):
    """bake the light onto `Lightmap`, grey it, lift its shadows and set its median; an 8-bit PNG"""
    import numpy as np
    s = bpy.context.scene
    s.cycles.samples = samples
    s.render.bake.margin = 6
    s.render.bake.use_pass_color = False
    s.render.bake.use_pass_direct = True
    s.render.bake.use_pass_indirect = True
    img = bpy.data.images.new('bake', px, px, alpha=False, float_buffer=True)
    for m in ob.data.materials:
        nt = m.node_tree
        n = nt.nodes.new('ShaderNodeTexImage')
        n.image = img
        u = nt.nodes.new('ShaderNodeUVMap')
        u.uv_map = 'Lightmap'
        nt.links.new(u.outputs[0], n.inputs[0])
        nt.nodes.active = n
    ob.data.uv_layers.active = ob.data.uv_layers['Lightmap']
    select_only(ob)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
    a = np.empty(px * px * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(px, px, 4)
    lum = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    cov = lum > 1e-7
    k = lum.copy()
    cf = cov.astype(np.float32)
    for _ in range(2):  # a soft 3x3 blur inside the islands, against the sampling grain
        acc = np.zeros_like(k)
        w = np.zeros_like(k)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                acc += np.roll(np.roll(k * cf, dy, 0), dx, 1)
                w += np.roll(np.roll(cf, dy, 0), dx, 1)
        k = np.where(cov, acc / np.maximum(w, 1e-6), k)
    med = float(np.median(k[cov])) if cov.any() else 1.0
    v = np.clip(k / (med * 2.2), 0, 1)  # the median at 0.45 of full, the brightest pools clip at 2.2x
    v = lift + (1 - lift) * np.power(v, power)
    v = np.clip(v * (target / float(np.median(v[cov]))), 0, 1) if cov.any() else v
    v = np.where(cov, v, target)
    out = np.dstack([v, v, v, np.ones_like(v)]).astype(np.float32)
    img2 = bpy.data.images.new('bake8', px, px, alpha=False)
    img2.pixels.foreach_set(out.ravel())
    img2.filepath_raw = out_png
    img2.file_format = 'PNG'
    img2.save()
    for m in ob.data.materials:
        nt = m.node_tree
        for n in [n for n in nt.nodes if n.type in ('TEX_IMAGE', 'UVMAP')]:
            nt.nodes.remove(n)
    return {'median': med, 'coverage': float(cov.mean())}


def split_export(ob, path):
    """cut the room by material (one mesh per group and surface) and write the GLB, with no texture inside; `ob` may be a
    list (a room baked onto two maps: its shell and its fittings)"""
    obs = ob if isinstance(ob, (list, tuple)) else [ob]
    for one in obs:
        select_only(one)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.separate(type='MATERIAL')
        bpy.ops.object.mode_set(mode='OBJECT')
    parts = [o for o in bpy.context.scene.objects if o.type == 'MESH' and any(o.name.startswith(one.name) for one in obs)]
    tris, names = 0, []
    for o in bpy.context.scene.objects:
        o.select_set(False)
    for o in parts:
        used = {p.material_index for p in o.data.polygons}
        mat = o.data.materials[min(used)] if used else o.data.materials[0]
        o.data.materials.clear()
        o.data.materials.append(mat)
        for p in o.data.polygons:
            p.material_index = 0
        o.name = mat.name
        o.data.name = mat.name
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
        names.append(mat.name)
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_texcoords=True, export_normals=True,
                              export_materials='EXPORT', export_image_format='NONE', export_vertex_color='ACTIVE', export_lights=False,
                              export_cameras=False, export_extras=False)
    return {'parts': sorted(names), 'triangles': tris}
