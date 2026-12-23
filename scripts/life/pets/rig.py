"""Skeleton, weights and direction poses, shared by the dog and the cat. Both face -y; +x is the animal's left."""
import bpy
import numpy as np
from mathutils import Matrix, Vector, Quaternion


def armature(name, bones):
    """bones: {name: (parent, head, tail)}; a name ending .L is mirrored to .R"""
    full = {}
    for n, (p, h, t) in bones.items():
        full[n] = (p, h, t)
    for n, (p, h, t) in bones.items():
        if n.endswith('.L'): full[n[:-2] + '.R'] = (p[:-2] + '.R' if p.endswith('.L') else p, (-h[0], h[1], h[2]), (-t[0], t[1], t[2]))
    a = bpy.data.armatures.new(name); o = bpy.data.objects.new(name, a); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for n, (p, h, t) in full.items():
        b = a.edit_bones.new(n); b.head, b.tail = h, t; b.roll = 0
        b.align_roll(Vector((1, 0, 0)) if abs(Vector(t)[0] - Vector(h)[0]) < .5 else Vector((0, 0, 1)))
        if p: b.parent = a.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    return o


def heat(body, arm, keep=()):
    """bone heat on the closed skin; bones named in `keep` get no automatic weights (jaw, lids: painted by hand)"""
    for n in keep: arm.data.bones[n].use_deform = False
    for o in bpy.data.objects: o.select_set(False)
    body.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for n in keep: arm.data.bones[n].use_deform = True


def weights(o, names):
    W = np.zeros((len(o.data.vertices), len(names))); ix = {n: i for i, n in enumerate(names)}; g = {v.index: ix.get(v.name) for v in o.vertex_groups}
    for v in o.data.vertices:
        for e in v.groups:
            if g.get(e.group) is not None: W[v.index, g[e.group]] = e.weight
    return W


def set_weights(o, W, names, most=4):
    o.vertex_groups.clear(); W = W.copy()
    cut = np.sort(W, 1)[:, -most][:, None]; W[W < cut] = 0; W[W < .01] = 0; W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    for i, n in enumerate(names):
        g = o.vertex_groups.new(name=n); idx = np.nonzero(W[:, i])[0]
        for k in idx: g.add([int(k)], float(W[k, i]), 'REPLACE')


def relax(o, W, mask, n=6):
    """smooth the weights over the skin where mask is 1 (shoulders, hips, elbows bend softly)"""
    E = np.empty(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
    deg = np.bincount(E.ravel(), minlength=len(W))[:, None]
    for _ in range(n):
        S = np.zeros_like(W); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]])
        W = W + (S / np.maximum(deg, 1) - W) * (.6 * mask)[:, None]
    return W


class Pose:
    """A pose is said in directions: where every bone points in the world, plus a turn about itself (degrees).
    Everything not named follows its parent. `at` is where the root stands."""

    def __init__(self, arm):
        self.arm = arm; self.rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}; self.order = []
        def walk(b):
            self.order.append(b.name)
            for c in b.children: walk(c)
        for b in arm.data.bones:
            if not b.parent: walk(b)

    def solve(self, dirs, at=(0, 0, 0), body=None):
        """returns {bone: world matrix}. dirs[bone] = (x, y, z[, twist]); body = a turn of the whole animal (Matrix 3x3)"""
        out = {}; R0 = {}
        B = body or Matrix.Identity(3)
        for n in self.order:
            b = self.arm.data.bones[n]; rm = self.rest[n]
            if b.parent:
                pr = out[b.parent.name]; carry = pr.to_3x3() @ self.rest[b.parent.name].to_3x3().inverted(); head = pr @ (self.rest[b.parent.name].inverted() @ b.head_local)
            else: carry = B.copy(); head = Vector(at) + B @ b.head_local
            R = carry @ rm.to_3x3(); d = dirs.get(n); own = dirs.get('@' + n)  # '@name': the direction is said in the parent's own frame
            if own is not None: d = own
            if d is not None:
                have = (R @ Vector((0, 1, 0))).normalized()
                if len(d) >= 3 and any(d[:3]):
                    want = ((carry if own is not None else B) @ Vector(d[:3])).normalized(); R = have.rotation_difference(want).to_matrix() @ R
                else: want = have
                tw = d[3] if len(d) > 3 else (d[0] if len(d) == 1 else 0)
                if tw: R = Matrix.Rotation(np.radians(tw), 3, want) @ R
            out[n] = Matrix.Translation(head) @ R.to_4x4()
        return out

    def apply(self, M):
        for n in self.order:
            pb = self.arm.pose.bones[n]; b = self.arm.data.bones[n]; pb.rotation_mode = 'QUATERNION'
            if b.parent: pb.matrix_basis = b.convert_local_to_pose(M[n], b.matrix_local, parent_matrix=M[b.parent.name], parent_matrix_local=b.parent.matrix_local, invert=True)
            else: pb.matrix_basis = b.matrix_local.inverted() @ M[n]
