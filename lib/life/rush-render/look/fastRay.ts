/**
 * LIFE · a ray that does not read the whole street (owner, 23.12.2026: "the movement is slow"). The lens asks fourteen times a
 * second what stands between it and the boy, and every body asks how high the ground is under it. three answers by trying
 * every triangle of every wall and road the ray comes near, which was about two thirds of what a frame cost the processor.
 * Here a shape that is asked about keeps a tree of its triangles (three-mesh-bvh, MIT), so the same question reads a few dozen of
 * them. The answers are the same ones. The tree is built the first time a ray comes near the shape; it leaves the shape's
 * own order of triangles alone, so nothing is sent to the card again.
 */
import * as THREE from 'three'
import {MeshBVH} from 'three-mesh-bvh'

/** a shape this small is quicker to read through than to ask */
export const SMALL = 200

type Kept = {tree: MeshBVH; pos: THREE.BufferAttribute | THREE.InterleavedBufferAttribute; v: number; index: THREE.BufferAttribute | null}
const trees = new WeakMap<THREE.BufferGeometry, Kept>(), known = new WeakSet<THREE.BufferGeometry>()
const plain = THREE.Mesh.prototype.raycast, ball = new THREE.Sphere()
const versionOf = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => 'data' in a ? a.data.version : a.version

function treeOf(g: THREE.BufferGeometry): MeshBVH | null {
  const pos = g.attributes.position as Kept['pos'] | undefined
  if (!pos) return null
  const was = trees.get(g)
  if (was && was.pos === pos && was.v === versionOf(pos) && was.index === g.index) return was.tree
  const tree = new MeshBVH(g, {indirect: true, targetLeafSize: 8, setBoundingBox: false})
  trees.set(g, {tree, pos, v: versionOf(pos), index: g.index})
  return tree
}

/** three's own `Mesh.raycast`, but for the shapes `fastRays` was told of (an instanced mesh asks through it as well) */
function raycast(this: THREE.Mesh, ray: THREE.Raycaster, hits: THREE.Intersection[]): void {
  const g = this.geometry
  if (!known.has(g) || Array.isArray(this.material) || g.morphAttributes.position) return plain.call(this, ray, hits)
  if (!this.material) return
  if (!g.boundingSphere) g.computeBoundingSphere()
  if (!ray.ray.intersectsSphere(ball.copy(g.boundingSphere!).applyMatrix4(this.matrixWorld))) return
  let tree: MeshBVH | null = null
  try { tree = treeOf(g) } catch { known.delete(g) }
  if (tree) tree.raycastObject3D(this, ray, hits); else plain.call(this, ray, hits)
}

/** these are asked about all the time: let their rays be quick. Returns the same list */
export function fastRays<T extends THREE.Object3D>(list: T[]): T[] {
  if (THREE.Mesh.prototype.raycast !== raycast) THREE.Mesh.prototype.raycast = raycast
  for (const o of list) {
    const g = (o as unknown as THREE.Mesh).geometry as THREE.BufferGeometry | undefined
    if (g?.isBufferGeometry && (g.index?.count ?? g.attributes.position?.count ?? 0) / 3 > SMALL && g.drawRange.start === 0 && g.drawRange.count === Infinity) known.add(g)
  }
  return list
}
