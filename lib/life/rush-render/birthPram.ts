/**
 * LIFE · the opening film's pram, built here: a classic coach-built pram of the seventies. A dark hull and hood, a quilted
 * lining, a chrome frame crossed on its springs, four spoked wheels, a white grip. It rolls (`roll`), and the club's scarf is
 * laid over the hood (`lay`: 0 in the hands above it … 1 on the cloth). It looks to +z; whoever pushes it stands at −z.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const HALF = {l: 0.43, w: 0.205}, RIM = 0.93, FLOOR = 0.63, PIVOT = 0.06, HOOD = 0.345, WHEEL = 0.185, AXLE = 0.355, TRACK = 0.235
export const GRIP = {y: 1.035, z: -0.86}
/** the surface through a grid of points, with its uv in 0 … 1 */
function sheet(n: number, m: number, at: (u: number, v: number) => [number, number, number]): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, n, m), p = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(uv.getX(i), uv.getY(i)))
  g.computeVertexNormals(); return g
}
/** a ring of the hull: `h` 0 at the bottom … 1 at the rim, `a` round it */
const hull = (inset: number) => (u: number, h: number): [number, number, number] => {
  const a = u * Math.PI * 2, k = Math.sin(Math.min(1, h * 1.02) * Math.PI / 2), sq = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.55)
  const grow = 0.55 + 0.45 * k, sweep = 0.05 * Math.pow(Math.abs(Math.sin(a)), 3) * h
  return [sq(Math.cos(a)) * (HALF.w * grow - inset), FLOOR + inset * 0.8 + (RIM - FLOOR - inset * 0.4) * h + sweep, sq(Math.sin(a)) * (HALF.l * grow - inset)]
}
/** the hood: `s` across it from one rim to the other, `f` from its open mouth to the back rim; `out` stands off the cloth */
export function hoodAt(s: number, f: number, out = 0): [number, number, number] {
  const a = s * Math.PI, th = THREE.MathUtils.degToRad(100 - 100 * f), rib = 0.008 * Math.abs(Math.sin(f * Math.PI * 4)), r = HOOD - rib * 1.4 + out, w = HALF.w + 0.006 + out, sn = Math.pow(Math.max(0, Math.sin(a)), 0.72)
  return [-Math.cos(a) * w, RIM + 0.02 + sn * Math.sin(th) * r, PIVOT + sn * Math.cos(th) * (HALF.l - PIVOT + out) + (1 - sn) * (0.12 * f)]
}
const tube = (pts: [number, number, number][], r: number, seg = 24, round = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.35), seg, r, round)

export type Pram = {group: THREE.Group; /** where a baby lies in it */ bed: THREE.Group; roll(metres: number): void; lay(k: number): void}
export function buildPram(o: {scarf: THREE.Texture; quilt: THREE.Texture; cloth: string; keep: <T extends {dispose(): void}>(x: T) => T}): Pram {
  const {keep} = o, G = new THREE.Group(); G.name = 'film-pram'
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D = G) => { const x = new THREE.Mesh(keep(g), m); x.castShadow = x.receiveShadow = true; to.add(x); return x }
  const dark = keep(new THREE.MeshPhysicalMaterial({color: o.cloth, roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.45, side: THREE.DoubleSide, shadowSide: THREE.FrontSide}))
  const lining = keep(new THREE.MeshStandardMaterial({map: o.quilt, roughness: 0.95, side: THREE.DoubleSide}))
  const chrome = keep(new THREE.MeshStandardMaterial({color: '#d9dde0', metalness: 0.92, roughness: 0.2})), parts = keep(new THREE.MeshStandardMaterial({color: '#ece8de', roughness: 0.55}))
  const inside = (g: THREE.BufferGeometry) => { mesh(g, lining).castShadow = false }
  mesh(sheet(56, 14, hull(0)), dark); inside(sheet(56, 14, hull(0.014)))
  mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(HALF.w * 0.62, 1, HALF.l * 0.62).translate(0, FLOOR + 0.02, 0), lining)
  // the rim's piping, and a bright line along the hull
  const ring = (h: number, out: number, r: number) => { const at = hull(-out), c = new THREE.CatmullRomCurve3(Array.from({length: 40}, (_, i) => new THREE.Vector3(...at(i / 40, h))), true); return new THREE.TubeGeometry(c, 90, r, 7, true) }
  mesh(ring(1, 0.002, 0.009), dark); mesh(ring(0.62, 0.002, 0.0035), chrome)
  // the hood, its lining, its three ribs and its padded mouth
  mesh(sheet(30, 24, (u, v) => hoodAt(u, v)), dark); inside(sheet(30, 24, (u, v) => hoodAt(u, v, -0.012)))
  const rib = (f: number, r: number, out: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 25}, (_, i) => new THREE.Vector3(...hoodAt(i / 24, f, out)))), 48, r, 7)
  mesh(rib(0, 0.0125, 0.001), dark); for (const f of [0.25, 0.5, 0.75]) mesh(rib(f, 0.0045, 0.001), dark)
  // the frame: two crossed bows a side, the leather straps, the axles, the handle
  const metal: THREE.BufferGeometry[] = []
  for (const x of [-1, 1]) {
    metal.push(tube([[x * TRACK, WHEEL, -AXLE], [x * 0.215, 0.3, -0.2], [x * 0.2, 0.42, 0.06], [x * 0.2, 0.55, 0.3], [x * 0.19, 0.69, 0.4]], 0.0085))
    metal.push(tube([[x * TRACK, WHEEL, AXLE], [x * 0.215, 0.3, 0.2], [x * 0.2, 0.42, -0.06], [x * 0.2, 0.55, -0.3], [x * 0.19, 0.69, -0.4]], 0.0085))
    metal.push(tube([[x * 0.2, 0.74, -0.37], [x * 0.205, 0.86, -0.56], [x * 0.205, 0.98, -0.76], [x * 0.19, GRIP.y, GRIP.z]], 0.0085))
    metal.push(tube([[x * (HALF.w + 0.014), RIM + 0.02, PIVOT], [x * (HALF.w + 0.03), RIM + 0.1, PIVOT + 0.03], [x * (HALF.w + 0.014), RIM + 0.19, PIVOT + 0.02]], 0.0055, 12))
    metal.push(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 14).rotateZ(Math.PI / 2).translate(x * (HALF.w + 0.012), RIM + 0.02, PIVOT))
  }
  for (const z of [-AXLE, AXLE]) metal.push(new THREE.CylinderGeometry(0.008, 0.008, TRACK * 2 + 0.05, 10).rotateZ(Math.PI / 2).translate(0, WHEEL, z))
  metal.push(new THREE.CylinderGeometry(0.0085, 0.0085, 0.4, 10).rotateZ(Math.PI / 2).translate(0, GRIP.y, GRIP.z))
  mesh(mergeGeometries(metal)!, chrome); mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.33, 14).rotateZ(Math.PI / 2).translate(0, GRIP.y, GRIP.z), parts)
  // the wheels: a chrome rim, a thin tyre, spokes to a hub
  const tyre = new THREE.TorusGeometry(WHEEL - 0.007, 0.0085, 8, 44).rotateY(Math.PI / 2), rim = new THREE.TorusGeometry(WHEEL - 0.019, 0.0055, 6, 44).rotateY(Math.PI / 2), hub = new THREE.CylinderGeometry(0.02, 0.02, 0.05, 14).rotateZ(Math.PI / 2)
  const spokes = Array.from({length: 18}, (_, i) => new THREE.CylinderGeometry(0.0014, 0.0014, WHEEL - 0.02, 4).translate(0, (WHEEL - 0.02) / 2, 0).rotateZ((i % 2 ? 1 : -1) * 0.07).rotateX(i / 18 * Math.PI * 2))
  const bright = keep(mergeGeometries([rim, hub, ...spokes])!), black = keep(tyre), rubber = keep(new THREE.MeshStandardMaterial({color: '#23211f', roughness: 0.9})), wheels: THREE.Group[] = []
  for (const x of [-TRACK - 0.02, TRACK + 0.02]) for (const z of [-AXLE, AXLE]) { const w = new THREE.Group(); w.position.set(x, WHEEL, z); for (const [g, m] of [[bright, chrome], [black, rubber]] as const) { const q = new THREE.Mesh(g, m); q.castShadow = true; w.add(q) } G.add(w); wheels.push(w) }
  // the scarf over the hood: across it and down both sides, its ends hanging free under the rim
  const wool = keep(new THREE.MeshStandardMaterial({map: o.scarf, roughness: 1, side: THREE.DoubleSide})), N = 72, M = 6, W = 0.16, LONG = 1.34
  const cloth = mesh(new THREE.PlaneGeometry(LONG, W, N, M), wool); cloth.frustumCulled = false
  const flat = (cloth.geometry.getAttribute('position') as THREE.BufferAttribute).clone()
  // how far round the hood each length of cloth has come (its arc, measured once)
  const arc: {l: number; s: number}[] = []; { let l = 0, a = hoodAt(0, 0.13, 0.012); for (let i = 0; i <= 80; i++) { const b = hoodAt(i / 80, 0.13, 0.012); l += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); a = b; arc.push({l, s: i / 80}) } }
  const over = arc[arc.length - 1]!.l, roundTo = (l: number) => { let i = 0; while (i < arc.length - 1 && arc[i + 1]!.l < l) i++; const a = arc[i]!, b = arc[Math.min(arc.length - 1, i + 1)]!; return a.s + (b.s - a.s) * (b.l > a.l ? (l - a.l) / (b.l - a.l) : 0) }
  let laid = -1
  const lay = (k: number) => { if (Math.abs(k - laid) < 1e-4) return; laid = k
    const p = cloth.geometry.getAttribute('position') as THREE.BufferAttribute; cloth.visible = k > 0
    for (let i = 0; i < p.count; i++) {
      const u = flat.getX(i), v = flat.getY(i) / W, l = u + over / 2, f = 0.13 + v * 0.27; let q: [number, number, number]
      if (l >= 0 && l <= over) q = hoodAt(roundTo(l), Math.max(0.005, f), 0.0125 + 0.002 * Math.sin(u * 38 + v * 4))
      else { const side = l < 0 ? 0 : 1, d = l < 0 ? -l : l - over, e = hoodAt(side, Math.max(0.005, f), 0.0125); q = [e[0] * (1 + 0.05 * Math.sin(d * 14 + v * 3)) + (side ? 1 : -1) * (0.012 + 0.02 * d), e[1] - d, PIVOT + v * W * 0.92 + 0.02 + 0.012 * Math.sin(d * 11 + side * 2)] }
      // before it is down it is held up by its middle: the ends hang, the whole of it is over the hood
      const up = 1 - k, sag = up * (0.10 * Math.cos(u * 3.1)); p.setXYZ(i, q[0] * (1 + up * 0.32), q[1] + up * 0.17 + sag * 0.9, q[2] - up * 0.1)
    }
    p.needsUpdate = true; cloth.geometry.computeVertexNormals() }
  lay(0)
  const bed = new THREE.Group(); bed.position.set(0, RIM - 0.115, 0.12); G.add(bed)
  return {group: G, bed, roll: m => { for (const w of wheels) w.rotation.x = m / WHEEL }, lay}
}
