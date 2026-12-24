/**
 * LIFE · a way cut through a model (24.12.2026): the old ground's shell carries a closed steel door in every bay, the one
 * his tunnel runs through as well, and he walked into a shut door before the picture changed. Everything of a mesh inside
 * a box is taken out, and the faces that cross its sides are cut along them, so nothing beside the way loses a piece.
 */
import * as THREE from 'three'

type Vert = number[][] // one list of numbers per attribute
/** Pure: the mesh's geometry without what lies inside `box` (in the space `m` leads to), or null when nothing does. */
export function cutWay(geo: THREE.BufferGeometry, m: THREE.Matrix4, box: THREE.Box3): THREE.BufferGeometry | null {
  if (!geo.boundingBox) geo.computeBoundingBox()
  if (!geo.boundingBox!.clone().applyMatrix4(m).intersectsBox(box)) return null
  const names = Object.keys(geo.attributes), attrs = names.map(n => geo.getAttribute(n) as THREE.BufferAttribute), pos = geo.getAttribute('position'), pi = names.indexOf('position')
  const at = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m), count = geo.index ? geo.index.count : pos.count, corner = (k: number) => (geo.index ? geo.index.getX(k) : k)
  const read = (i: number): Vert => attrs.map(a => Array.from({length: a.itemSize}, (_, c) => a.getComponent(i, c)))
  const idx: number[] = [], add: Vert[] = [], tri = new THREE.Triangle(), v = new THREE.Vector3(); let hit = false
  const dist = [(p: THREE.Vector3) => box.min.x - p.x, (p: THREE.Vector3) => p.x - box.max.x, (p: THREE.Vector3) => box.min.y - p.y, (p: THREE.Vector3) => p.y - box.max.y, (p: THREE.Vector3) => box.min.z - p.z, (p: THREE.Vector3) => p.z - box.max.z]
  for (let k = 0; k + 2 < count; k += 3) {
    const [a, b, c] = [corner(k), corner(k + 1), corner(k + 2)]; tri.set(at(a), at(b), at(c))
    // (a face lying exactly on a side is beside the way, not in it)
    if (!box.intersectsTriangle(tri) || dist.some(d => d(tri.a) >= 0 && d(tri.b) >= 0 && d(tri.c) >= 0)) { idx.push(a, b, c); continue }
    hit = true; let poly = [read(a), read(b), read(c)]
    for (const d of dist) { // what lies outside this side is kept; the rest goes on to the next side
      const s = poly.map(q => d(v.fromArray(q[pi]!).applyMatrix4(m))), keep: Vert[] = [], rest: Vert[] = []
      poly.forEach((q, i) => {
        const j = (i + 1) % poly.length, n = poly[j]!, si = s[i]!, sj = s[j]!
        if (si >= 0) keep.push(q); if (si <= 0) rest.push(q)
        if (si * sj < 0) { const t = si / (si - sj), mid = q.map((l, x) => l.map((y, e) => y + (n[x]![e]! - y) * t)); keep.push(mid); rest.push(mid) }
      })
      if (keep.length > 2 && s.some(q => q > 0)) { const f = pos.count + add.length; add.push(...keep); for (let i = 1; i + 1 < keep.length; i++) idx.push(f, f + i, f + i + 1) }
      poly = rest; if (poly.length < 3 || !s.some(q => q < 0)) { poly = []; break }
    }
  }
  if (!hit) return null
  const out = new THREE.BufferGeometry()
  attrs.forEach((a, x) => {
    const src = (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as unknown as THREE.InterleavedBufferAttribute).data.array : a.array
    const arr = new (src.constructor as new (n: number) => THREE.TypedArray)((pos.count + add.length) * a.itemSize), to = new THREE.BufferAttribute(arr, a.itemSize, a.normalized)
    for (let i = 0; i < pos.count; i++) for (let c = 0; c < a.itemSize; c++) to.setComponent(i, c, a.getComponent(i, c))
    add.forEach((q, i) => { for (let c = 0; c < a.itemSize; c++) to.setComponent(pos.count + i, c, a.normalized || /Float/.test(src.constructor.name) ? q[x]![c]! : Math.round(q[x]![c]!)) })
    out.setAttribute(names[x]!, to)
  })
  out.setIndex(idx); out.computeBoundingBox(); out.computeBoundingSphere(); return out
}
