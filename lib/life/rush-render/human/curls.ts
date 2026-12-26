/**
 * LIFE · a head of real curls, grown over the haircut the body came with: short coiled locks standing on the hair itself, so
 * the outline of the head is curly against the sky and every curl takes the light. One mesh, one draw, on the head bone.
 * Pure but for reading the haircut's own surface; the same head gives the same curls every time.
 */
import * as THREE from 'three'

export type CurlCut = {
  /** how many locks */ locks: number
  /** a lock's coil and strand, metres */ coil: number; strand: number
  /** the hair's own colour (the haircut's lives in its picture, not in its material) */ colour: string
  /** how far down the back and the sides they grow, metres from the eyes (negative = below) */ low: number
  /** where they begin over the forehead, metres over the eyes (.058 unless said) */ high?: number
  /** how grey they go in the three ages of a life (accessories.ts) */ grey?: readonly [number, number, number]
  /** a high ponytail of them falling behind (Keren): how long and how wide, metres */ tail?: {long: number; wide: number}
}
const EFI: CurlCut = {locks: 330, coil: 0.0118, strand: 0.0064, low: -0.06, high: 0.052, colour: '#1a120e'}
const KEREN: CurlCut = {locks: 240, coil: 0.0125, strand: 0.0062, low: 9, high: 9, colour: '#21160f', tail: {long: .3, wide: .085}}
export const CURL_CUT: Readonly<Record<string, CurlCut>> = {
  kobi: {locks: 300, coil: 0.0098, strand: 0.0058, low: -0.05, colour: '#2a1d16'},
  'efi-teen': EFI, 'efi-adult': {...EFI, locks: 300, coil: .0088, strand: .0056, grey: [0, 0, .42]},
  'keren-teen': KEREN, 'keren-adult': {...KEREN, grey: [0, 0, .12]},
}
/** a phone's head of them: fewer locks, each a little fuller, so the outline is the same */
export const phoneCut = (c: CurlCut): CurlCut => ({...c, locks: Math.round(c.locks * 0.72), coil: c.coil * 1.1, strand: c.strand * 1.22})
const STEPS = 7, SIDES = 3
/** what a head of these weighs (the budget test reads it) */
export const curlTriangles = (c: CurlCut): number => c.locks * STEPS * SIDES * 2

/** a small seeded dice (mulberry32): never `Math.random`, or his hair would change at every load */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

/** the ponytail itself: a mass of hair tied high at the back, falling behind the shoulders, for the locks to stand on; its points in the head's own space */
function tailOf(t: NonNullable<CurlCut['tail']>, eye: THREE.Vector3, up: THREE.Vector3, front: THREE.Vector3): {points: Float32Array; index: ArrayLike<number>} {
  const g = new THREE.SphereGeometry(1, 14, 12), P = g.attributes.position!, side = new THREE.Vector3().crossVectors(up, front), v = new THREE.Vector3(), out = new Float32Array(P.count * 3)
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = (1 - y) / 2, wide = t.wide * (.62 + .75 * k - .3 * k * k)
    v.copy(eye).addScaledVector(up, .125 - t.long * k).addScaledVector(front, -.178 - .03 * Math.sin(k * 3.1) + z * wide * .62).addScaledVector(side, x * wide).toArray(out, i * 3)
  }
  return {points: out, index: g.index!.array}
}

/** `hair` = the haircut's points in the head bone's own space with `up`/`front` its axes there, `eye` the middle of the eyes */
export function growCurls(hairPoints: Float32Array, hairIndex: ArrayLike<number>, cut: CurlCut, eye: THREE.Vector3, up: THREE.Vector3, front: THREE.Vector3): THREE.BufferGeometry {
  const roll = dice(7919), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), mid = new THREE.Vector3()
  const centre = eye.clone().addScaledVector(up, 0.035).addScaledVector(front, -0.085), side = new THREE.Vector3().crossVectors(up, front)
  // every triangle of the haircut, by its area
  const sum: number[] = [], tri: number[] = [], hang = eye.clone().addScaledVector(up, -.02).addScaledVector(front, -.19); let total = 0
  for (let i = 0; i + 2 < hairIndex.length; i += 3) {
    a.fromArray(hairPoints, hairIndex[i]! * 3); b.fromArray(hairPoints, hairIndex[i + 1]! * 3); c.fromArray(hairPoints, hairIndex[i + 2]! * 3)
    mid.copy(a).add(b).add(c).divideScalar(3).sub(eye)
    // the hairline: high over the forehead, down to the ear at the temple, to the collar behind
    const ahead = mid.dot(front), high = mid.dot(up)
    if (high < (ahead > -0.03 ? cut.high ?? 0.058 : ahead > -0.065 ? Math.max(0.02, cut.low) : cut.low)) continue
    total += b.clone().sub(a).cross(c.clone().sub(a)).length(); sum.push(total); tri.push(i)
  }
  const tail = cut.tail ? tailOf(cut.tail, eye, up, front) : null, from0 = tri.length
  if (tail) for (let i = 0; i + 2 < tail.index.length; i += 3) { a.fromArray(tail.points, tail.index[i]! * 3); b.fromArray(tail.points, tail.index[i + 1]! * 3); c.fromArray(tail.points, tail.index[i + 2]! * 3); const area = b.clone().sub(a).cross(c.clone().sub(a)).length(); if (area > 0) { total += area; sum.push(total); tri.push(i) } }
  const pos: number[] = [], nor: number[] = [], rgb: number[] = [], idx: number[] = [], kept: THREE.Vector3[] = []
  const t = new THREE.Vector3(), w = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), d = new THREE.Vector3()
  for (let tries = 0; kept.length < cut.locks && tries < cut.locks * 40 && tri.length; tries++) {
    const x = roll() * total; let lo = 0, hi = sum.length - 1
    while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m]! < x) lo = m + 1; else hi = m }
    const i = tri[lo]!, onTail = tail && lo >= from0, points = onTail ? tail.points : hairPoints, index = onTail ? tail.index : hairIndex, heart = onTail ? hang : centre; let u = roll(), v = roll(); if (u + v > 1) { u = 1 - u; v = 1 - v }
    a.fromArray(points, index[i]! * 3); b.fromArray(points, index[i + 1]! * 3); c.fromArray(points, index[i + 2]! * 3)
    p.copy(a).addScaledVector(b.sub(a), u).addScaledVector(c.sub(a), v)
    const gap = cut.coil * (tries < cut.locks * 20 ? 1.15 : 0.8)
    if (kept.some(k => k.distanceToSquared(p) < gap * gap)) continue
    kept.push(p.clone())
    n.copy(p).sub(heart).normalize()
    // the lock lies down his head, turned a little its own way; the coil winds round it
    t.copy(up).multiplyScalar(-1).addScaledVector(side, (roll() - 0.5) * 1.6).addScaledVector(front, (roll() - 0.5) * 1.2).addScaledVector(n, 0.25); t.addScaledVector(n, -t.dot(n) * 0.8).normalize()
    w.crossVectors(n, t).normalize()
    const size = cut.coil * (0.75 + roll() * 0.5), long = size * (1.5 + roll()), hand = roll() < 0.5 ? 1 : -1, from = roll() * 6.283, shade = 0.7 + roll() * 0.6, base = pos.length / 3
    for (let s = 0; s <= STEPS; s++) {
      const k = s / STEPS, ang = from + hand * k * 5.8, r = size * (0.65 + 0.35 * Math.sin(k * Math.PI)), thick = cut.strand * (0.55 + 0.45 * Math.sin(k * Math.PI))
      e1.copy(n).multiplyScalar(Math.cos(ang)).addScaledVector(w, Math.sin(ang))
      q.copy(p).addScaledVector(n, size * 0.15).addScaledVector(t, (k - 0.5) * long).addScaledVector(e1, r)
      e2.copy(t)
      for (let j = 0; j < SIDES; j++) {
        const f = (j / SIDES) * Math.PI * 2; d.copy(e1).multiplyScalar(Math.cos(f)).addScaledVector(e2, Math.sin(f))
        pos.push(q.x + d.x * thick, q.y + d.y * thick, q.z + d.z * thick)
        // lit as hair on a head: half its own roundness, half the head's
        const l = d.addScaledVector(n, 0.8).normalize(), g = shade * (0.62 + 0.38 * Math.max(0, Math.cos(ang)))
        nor.push(l.x, l.y, l.z); rgb.push(g, g, g)
        if (s < STEPS) { const o = base + s * SIDES + j, o2 = base + s * SIDES + (j + 1) % SIDES; idx.push(o, o + SIDES, o2, o2, o + SIDES, o2 + SIDES) }
      }
    }
  }
  // the mass under the locks, dark, so no sky is seen through the tail
  if (tail) { const base = pos.length / 3; for (let i = 0; i < tail.points.length; i += 3) { a.fromArray(tail.points, i); n.copy(a).sub(hang).normalize(); pos.push(a.x, a.y, a.z); nor.push(n.x, n.y, n.z); rgb.push(.6, .6, .6) } for (let i = 0; i < tail.index.length; i++) idx.push(base + tail.index[i]!) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3)); geo.setIndex(idx)
  return geo
}

/** the curls of `cut` on this body's head: in its head bone's own space, or null when it has no haircut to stand on */
export function curlsFor(model: THREE.Object3D, cut: CurlCut): THREE.BufferGeometry | null {
  const hair = model.getObjectByName('Hair') as THREE.SkinnedMesh | undefined, head = model.getObjectByName('head'), l = model.getObjectByName('eye_l'), r = model.getObjectByName('eye_r')
  if (!hair?.isSkinnedMesh || !hair.geometry.index || !head || !l || !r) return null
  model.updateMatrixWorld(true)
  const inv = head.matrixWorld.clone().invert(), n = hair.geometry.attributes.position!.count, pts = new Float32Array(n * 3), v = new THREE.Vector3()
  for (let i = 0; i < n; i++) hair.getVertexPosition(i, v).applyMatrix4(hair.matrixWorld).applyMatrix4(inv).toArray(pts, i * 3)
  const world = l.getWorldPosition(new THREE.Vector3()).lerp(r.getWorldPosition(new THREE.Vector3()), 0.5), eye = world.clone().applyMatrix4(inv), q = model.getWorldQuaternion(new THREE.Quaternion())
  const dir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(q).add(world).applyMatrix4(inv).sub(eye).normalize()
  return growCurls(pts, hair.geometry.index.array, cut, eye, dir(0, 1, 0), dir(0, 0, 1))
}
