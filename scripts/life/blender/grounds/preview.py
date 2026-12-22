"""blender -b --factory-startup --python preview.py -- <work>/<ground> <tex dir> <out.png> <zones> <ex,ey,ez> <tx,ty,tz> [fov] [WxH]
A look at the raw build with the game's own sum (surface x tint x baked light), before anything is packed. Not proof: the game's frame is."""
import sys, pathlib, math
import bpy
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; work, tex, out, zones = pathlib.Path(a[0]), pathlib.Path(a[1]), a[2], a[3].split(',')
eye, aim = [[float(x) for x in s.split(',')] for s in a[4:6]]; fov = float(a[6]) if len(a) > 6 else 55; w, h = map(int, (a[7] if len(a) > 7 else '1000x560').split('x'))
SC = {'quarter': 1.6, 'bowl': 1.5, 'europe': 1.7}[work.name]; SKY = {'quarter': (.55, .5, .55), 'bowl': (.05, .09, .2), 'europe': (.01, .015, .035)}[work.name]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=str(work / 'raw.glb')); S = bpy.context.scene
for o in list(S.objects):
    if o.type != 'MESH': continue
    z, m = o.name.split('.')[:2]
    if z not in zones: o.hide_render = True; continue
    mt = bpy.data.materials.new(o.name); mt.use_nodes = True; nt = mt.node_tree; N, L = nt.nodes, nt.links; N.clear(); of = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); vc = N.new('ShaderNodeVertexColor'); vc.layer_name = o.data.color_attributes[0].name
    def mul(x, y): u = N.new('ShaderNodeMixRGB'); u.blend_type = 'MULTIPLY'; u.inputs[0].default_value = 1; L.new(x, u.inputs[1]); L.new(y, u.inputs[2]); return u.outputs[0]
    c = vc.outputs[0]; alpha = None
    def image(p, uv):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(p)); u = N.new('ShaderNodeUVMap'); u.uv_map = o.data.uv_layers[uv].name; L.new(u.outputs[0], t.inputs[0]); return t
    if m in ('lamp', 'glow', 'glass', 'pane', 'band'): em.inputs[1].default_value = 3 if m == 'lamp' else 1
    elif m == 'mesh': t = image(tex / 'mesh-256.webp', 0); c = mul(c, t.outputs[0]); alpha = t.outputs[1]
    else: c = mul(mul(c, image(tex / f'{m}-1024.webp', 0).outputs[0]), image(work / f'{z}-light.png', 1).outputs[0]); em.inputs[1].default_value = SC
    L.new(c, em.inputs[0]); s = em.outputs[0]
    if alpha or m == 'pane':
        tr = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .12
        if alpha: L.new(alpha, mx.inputs[0])
        L.new(tr.outputs[0], mx.inputs[1]); L.new(s, mx.inputs[2]); s = mx.outputs[0]
    L.new(s, of.inputs[0]); o.data.materials.clear(); o.data.materials.append(mt)
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (*SKY, 1)
B = lambda p: Vector((p[0], -p[2], p[1])); cd = bpy.data.cameras.new('c'); cd.sensor_fit = 'VERTICAL'; cd.angle_y = math.radians(fov); cd.clip_end = 900; cam = bpy.data.objects.new('c', cd); S.collection.objects.link(cam); cam.location = B(eye); cam.rotation_euler = (B(aim) - B(eye)).to_track_quat('-Z', 'Y').to_euler(); S.camera = cam
S.render.engine = 'CYCLES'; S.cycles.samples = 6; S.cycles.max_bounces = 1; S.cycles.transparent_max_bounces = 12; S.cycles.use_denoising = False; S.render.threads_mode = 'FIXED'; S.render.threads = 2; S.render.resolution_x, S.render.resolution_y = w, h; S.view_settings.view_transform = 'Standard'; S.render.filepath = out; bpy.ops.render.render(write_still=True)
