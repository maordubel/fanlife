/**
 * LIFE · a ray that does not read the whole street (owner, 23.12.2026: "the movement is slow"). The lens asks fourteen times a
 * second what stands between it and the boy, and every body asks how high the ground is under it. three answers by trying
 * every triangle of every wall and road the ray comes near, which was about two thirds of what a frame cost the processor.
 * Here a shape that is asked about keeps a tree of its triangles (three-mesh-bvh, MIT), so the same question reads a few dozen of
 * them. The trees are built one at a time between frames, soon after the list is made and never in the middle of a question:
 * until a shape has its tree it is read the old way. A tree leaves the shape's own order of triangles alone, so nothing is
 * sent to the card again. A shape that is edited afterwards (a flag in the wind, a cut draw range) goes back to the old way for good.
 */
import * as THREE from 'three'
import {MeshBVH} from 'three-mesh-bvh'

/** a shape this small is quicker to read through than to ask */
export const SMALL = 200

type Pos = THREE.BufferAttribute | THREE.InterleavedBufferAttribute
type Kept = {tree: MeshBVH; pos: Pos; v: number; index: THREE.BufferAttribute | null; iv: number}
const trees = new WeakMap<THREE.BufferGeometry, Kept>(), known = new WeakSet<THREE.BufferGeometry>()
const plain = THREE.Mesh.prototype.raycast, ball = new THREE.Sphere(), at = new THREE.Vector3()
const versionOf = (a: Pos) => 'data' in a ? a.data.version : a.version
const whole = (g: THREE.BufferGeometry) => g.drawRange.start === 0 && g.drawRange.count === Infinity && !g.groups.length && !g.morphAttributes.position

/** the shapes still waiting for a tree, held weakly: a street that was left is not kept for them */
let queue: WeakRef<THREE.BufferGeometry>[] = [], due: ReturnType<typeof setTimeout> | null = null
/** between two trees the frames get their turn */
const REST_MS = 40

function plant(g: THREE.BufferGeometry): void {
  const pos = g.attributes.position as Pos | undefined
  if (!pos || !whole(g) || trees.has(g)) return
  try { trees.set(g, {tree: new MeshBVH(g, {indirect: true, targetLeafSize: 8, setBoundingBox: false}), pos, v: versionOf(pos), index: g.index, iv: g.index?.version ?? 0}) } catch { /* it is read the old way */ }
}
function next(): void {
  due = null
  let g: THREE.BufferGeometry | undefined
  while (queue.length && !g) g = queue.shift()!.deref()
  if (g) plant(g)
  if (queue.length) due = setTimeout(next, REST_MS)
}
/** every waiting tree now (tests, and a place that is still behind its loading card) */
export function plantAll(): void { if (due) clearTimeout(due); due = null; for (const r of queue) { const g = r.deref(); if (g) plant(g) } queue = [] }
/** has this shape its tree? (tests) */
export const planted = (g: THREE.BufferGeometry) => trees.has(g)

/** three's own `Mesh.raycast`, but for the shapes that have their tree (an instanced mesh asks through it as well) */
function raycast(this: THREE.Mesh, ray: THREE.Raycaster, hits: THREE.Intersection[]): void {
  const g = this.geometry, k = trees.get(g)
  if (!k || Array.isArray(this.material) || !this.material) return plain.call(this, ray, hits)
  if (!whole(g) || k.pos !== g.attributes.position || k.v !== versionOf(k.pos) || k.index !== g.index || k.iv !== (g.index?.version ?? 0)) { trees.delete(g); return plain.call(this, ray, hits) }
  // three's own first question: does the ray, as long as it is, reach the ball round the shape?
  if (!g.boundingSphere) g.computeBoundingSphere()
  ball.copy(g.boundingSphere!).applyMatrix4(this.matrixWorld)
  if (!ball.containsPoint(ray.ray.at(ray.near, at)) && (!ray.ray.intersectSphere(ball, at) || ray.ray.origin.distanceToSquared(at) > ray.far ** 2)) return
  k.tree.raycastObject3D(this, ray, hits)
}

/** these are asked about all the time: let their rays be quick. Returns the same list */
export function fastRays<T extends THREE.Object3D>(list: T[]): T[] {
  if (THREE.Mesh.prototype.raycast !== raycast) THREE.Mesh.prototype.raycast = raycast
  for (const o of list) {
    const g = (o as unknown as THREE.Mesh).geometry as THREE.BufferGeometry | undefined
    if (g?.isBufferGeometry && !known.has(g) && (g.index?.count ?? g.attributes.position?.count ?? 0) / 3 > SMALL && whole(g)) { known.add(g); queue.push(new WeakRef(g)) }
  }
  // (the heaviest first: a town's thousand shapes take most of a minute, and nearly all the reading was in a few of them)
  const big = (r: WeakRef<THREE.BufferGeometry>) => { const g = r.deref(); return g ? g.index?.count ?? g.attributes.position?.count ?? 0 : 0 }
  if (queue.length > 1) { const w = new Map(queue.map(r => [r, big(r)])); queue.sort((a, b) => w.get(b)! - w.get(a)!) }
  if (queue.length && !due) due = setTimeout(next, REST_MS)
  return list
}
