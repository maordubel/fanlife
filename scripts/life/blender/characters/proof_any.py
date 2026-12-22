"""
LIFE · a person in the game's own clips, rendered: the proof that a rigged file walks, talks and sits as the game will
pose it. The clips are applied as the game applies them (glTF node rotations in the parent's space, the hips' path
scaled to his hips), not through Blender's per-file bone axes, so any of LIFE's people poses right whatever body the
clip file was authored on.

  blender -b --factory-startup -P scripts/life/blender/characters/proof_any.py -- <person.glb> <clips.raw.glb> <out-prefix>
"""
import sys, math, json, struct
import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, CLIPS, OUT = argv[:3]

def glb(path):
    b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl]); bin_ = b[20 + jl + 8:] if len(b) > 20 + jl + 8 else b''
    return j, bin_
def accessor(j, bin_, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    assert a['componentType'] == 5126, 'clips must be float (unpack.mjs first)'
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 4 * n)
    return np.array([struct.unpack_from('<%df' % n, bin_, off + k * st) for k in range(a['count'])])

def local(node, t=None, r=None):
    if 'matrix' in node: return Matrix(np.array(node['matrix']).reshape(4, 4).T.tolist())
    T = Matrix.Translation(Vector(t if t is not None else node.get('translation', [0, 0, 0])))
    q = r if r is not None else node.get('rotation', [0, 0, 0, 1])
    R = Quaternion((q[3], q[0], q[1], q[2])).to_matrix().to_4x4()
    s = node.get('scale', [1, 1, 1]); S = Matrix.Diagonal((s[0], s[1], s[2], 1))
    return T @ R @ S

cj, _ = glb(SRC)
parent = {c: i for i, n in enumerate(cj['nodes']) for c in n.get('children', [])}
joints = cj['skins'][0]['joints']; jname = {cj['nodes'][i]['name']: i for i in joints}
kj, kbin = glb(CLIPS); kname = {n.get('name'): i for i, n in enumerate(kj['nodes'])}
def hips_y(j, names):
    for nm in ('pelvis', 'root', 'Hips', 'hips'):
        if nm in names and 'translation' in j['nodes'][names[nm]]: return abs(j['nodes'][names[nm]]['translation'][1]) or 1.0
    return 1.0

def sample(clip, t):
    """{joint name: (translation or None, rotation)} of one clip at t (0..1 of its length)"""
    a = next(x for x in kj['animations'] if x['name'] == clip); out = {}
    for ch in a['channels']:
        s = a['samplers'][ch['sampler']]; times = accessor(kj, kbin, s['input'])[:, 0]; vals = accessor(kj, kbin, s['output'])
        T = times[0] + (times[-1] - times[0]) * t; k = int(np.clip(np.searchsorted(times, T) - 1, 0, len(times) - 2))
        f = 0.0 if times[k + 1] == times[k] else (T - times[k]) / (times[k + 1] - times[k])
        nm = kj['nodes'][ch['target']['node']].get('name'); d = out.setdefault(nm, [None, None])
        if ch['target']['path'] == 'rotation':
            q0, q1 = Quaternion((vals[k][3], *vals[k][:3])), Quaternion((vals[k + 1][3], *vals[k + 1][:3]))
            q = q0.slerp(q1, f); d[1] = [q.x, q.y, q.z, q.w]
        elif ch['target']['path'] == 'translation': d[0] = list(vals[k] * (1 - f) + vals[k + 1] * f)
    return out

def world(pose):
    """glTF world matrices of every node of the person, posed by `pose` (only the hips take a translation)"""
    W = {}
    def w(i):
        if i in W: return W[i]
        n = cj['nodes'][i]; nm = n.get('name'); t = r = None
        if pose and nm in pose:
            pt, pr = pose[nm]; r = pr
            if pt is not None and parent.get(i) not in joints: t = [x * hips_ratio for x in pt]
        m = local(n, t, r); W[i] = (w(parent[i]) @ m) if i in parent else m
        return W[i]
    for i in range(len(cj['nodes'])): w(i)
    return W

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC, bone_heuristic='BLENDER', guess_original_bind_pose=True)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
hips_ratio = 1.0
root_name = next((nm for nm in ('pelvis', 'root') if nm in jname), None)
if root_name and root_name in kname:
    hips_ratio = hips_y(cj, jname) / hips_y(kj, kname)
Y2Z = Matrix.Rotation(math.radians(90), 4, 'X')
W0 = world(None)
K = {b.name: (Y2Z @ W0[jname[b.name]]).inverted() @ (rig.matrix_world @ b.matrix_local) for b in rig.data.bones if b.name in jname}
order = []
def walk_bones(b):
    order.append(b);
    for c in b.children: walk_bones(c)
for b in rig.data.bones:
    if b.parent is None: walk_bones(b)

def pose(clip, t):
    P = world(sample(clip, t))
    for b in order:
        if b.name not in K: continue
        rig.pose.bones[b.name].matrix = rig.matrix_world.inverted() @ (Y2Z @ P[jname[b.name]]) @ K[b.name]
        bpy.context.view_layer.update()

sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 700, 900; sc.view_settings.view_transform = 'AgX'
gme = bpy.data.meshes.new('g'); gme.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)])
ground = bpy.data.objects.new('ground', gme); sc.collection.objects.link(ground)
gm = bpy.data.materials.new('pave'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.3, 0.28, 0.25, 1); gme.materials.append(gm)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4.0; sun.data.color = (1, 0.88, 0.74)
sun.rotation_euler = (math.radians(55), 0, math.radians(-35)); sc.collection.objects.link(sun)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.65, 0.8, 1)
sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
meshes = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == rig]  # (the importer's bone shapes are meshes too)
def morph(name, v):
    for o in meshes:
        kb = o.data.shape_keys and o.data.shape_keys.key_blocks.get(name)
        if kb: kb.value = v
def floor():
    dg = bpy.context.evaluated_depsgraph_get(); low = 1e9
    for o in meshes:
        m = o.evaluated_get(dg).to_mesh(); low = min(low, min((o.matrix_world @ v.co).z for v in m.vertices)); o.evaluated_get(dg).to_mesh_clear()
    ground.location.z = low
def shoot(tag, eye, at, lens=45):
    cam.data.lens = lens; cam.location = Vector(eye); cam.rotation_euler = (Vector(at) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{OUT}-{tag}.png'; bpy.ops.render.render(write_still=True); print('[proof]', sc.render.filepath, flush=True)

pose('walk', 0.3); floor(); shoot('walk', (3.2, -1.2, 1.0), (0, 0, 0.85))
pose('talk_1', 0.5); morph('viseme_aa', 0.9); floor(); shoot('talk', (0.6, -3.0, 1.45), (0, 0, 1.05))
morph('viseme_aa', 0.0)
pose('sit', 0.6); floor()
seat = bpy.data.objects.new('seat', bpy.data.meshes.new('seat')); sc.collection.objects.link(seat)
import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(seat.data); bm.free()
hip = rig.matrix_world @ rig.pose.bones[root_name or 'pelvis'].head; knee = rig.matrix_world @ rig.pose.bones['thigh_l'].tail
seat.scale = (0.5, 0.45, max(0.05, knee.z - ground.location.z - 0.03)); seat.location = (hip.x, hip.y + 0.05, ground.location.z + seat.scale.z / 2)
shoot('sit', (-2.4, -2.4, 1.3), (0, 0, 0.6))
pose('idle', 0.2); morph('eyeBlinkLeft', 1.0); morph('eyeBlinkRight', 1.0); bpy.data.objects.remove(seat, do_unlink=True)
hd = rig.matrix_world @ rig.pose.bones['head'].head
shoot('blink', (hd.x + 0.1, hd.y - 0.75, hd.z + 0.08), (hd.x, hd.y, hd.z + 0.06), 70)
if '--face' in argv:
    for v, tag in ((0.0, 'face-open'), (1.0, 'face-shut')):
        morph('eyeBlinkLeft', v); morph('eyeBlinkRight', v); morph('jawOpen', v); shoot(tag, (hd.x, hd.y - 0.55, hd.z + 0.08), (hd.x, hd.y, hd.z + 0.07), 85)
