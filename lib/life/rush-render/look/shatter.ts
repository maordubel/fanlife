/**
 * LIFE · a pane of glass that breaks: the ball goes through a kitchen window and the glass comes down on the pavement.
 *
 * The pane is broken from the point it was hit (rings and rays round it, the way glass breaks: small and fast at the blow,
 * large and slow at the frame). Every shard falls for itself: thrown out of the wall, turning, one bounce, and it lies
 * where it came to rest until it is swept. One shape and one draw for the whole pane, at rest it is not even moved. Pure
 * numbers in `breakPane` and `stepShards`, so the fall is tested without a picture.
 */
import * as THREE from 'three'

export type Shard = {/** its corners round its own middle, in the pane's plane (m) */ pts: [number, number][]; x: number; y: number; z: number; vx: number; vy: number; vz: number; /** its turn (radians), about an axis of its own */ ax: number; ay: number; az: number; turn: number; spin: number; wait: number; rest: boolean; /** a tooth of glass that stays in the frame */ stays?: boolean}

const rnd = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647 }

/** a pane `w` by `h`, its middle at (0, y) in front of a wall that looks to +z, hit at (hx, hy) from its middle */
export function breakPane(w: number, h: number, y: number, hx: number, hy: number, seed: number): Shard[] {
  const r = rnd(1 + Math.abs(Math.floor(seed)) % 2147483000), rays = 13, rings = [0, 0.1, 0.24, 0.46, 0.8], out: Shard[] = []
  const turn = Array.from({length: rays}, (_, i) => (i + (r() - 0.5) * 0.6) / rays * Math.PI * 2)
  // how far the frame is along a ray
  const frame = (a: number) => { const c = Math.cos(a), s = Math.sin(a); return Math.min(c > 0 ? (w / 2 - hx) / c : c < 0 ? (-w / 2 - hx) / c : Infinity, s > 0 ? (h / 2 - hy) / s : s < 0 ? (-h / 2 - hy) / s : Infinity) }
  const at = (ray: number, ring: number): [number, number] => { const a = turn[ray % rays]!, edge = frame(a), d = ring >= rings.length ? edge : Math.min(edge, rings[ring]! * (0.86 + 0.28 * (((ray % rays) * 7 + ring * 3) % 5) / 5)); return [hx + Math.cos(a) * d, hy + Math.sin(a) * d] }
  const area = (p: [number, number][]) => Math.abs(p.reduce((s, q, i) => { const n = p[(i + 1) % p.length]!; return s + q[0] * n[1] - n[0] * q[1] }, 0)) / 2
  for (let i = 0; i < rays; i++) for (let k = 0; k < rings.length; k++) {
    const quad = k === 0 ? [at(i, 0), at(i, 1), at(i + 1, 1)] : [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)]
    if (area(quad) < 0.0004) continue
    const mx = quad.reduce((s, p) => s + p[0], 0) / quad.length, my = quad.reduce((s, p) => s + p[1], 0) / quad.length, d = Math.hypot(mx - hx, my - hy), blow = Math.exp(-d * 2.4), o = Math.max(0.05, d)
    out.push({pts: quad.map(p => [p[0] - mx, p[1] - my]), x: mx, y: y + my, z: 0.04, vx: (mx - hx) / o * blow * 1.6 + (r() - 0.5) * 0.5, vy: (my - hy) / o * blow * 1.2 + r() * 0.6, vz: 0.5 + blow * 3.4 * (0.6 + r() * 0.6),
      ax: r() - 0.5, ay: r() - 0.5, az: (r() - 0.5) * 0.4, turn: 0, spin: (2 + r() * 9) * (r() < 0.5 ? -1 : 1), wait: d * 0.12 + r() * 0.06, rest: false})
    if ((rings[k + 1] ?? Infinity) >= frame(turn[i]!) && i % 3 !== 1) { const s = out[out.length - 1]!; s.stays = s.rest = true }
  }
  return out
}

/** one step of the fall; true while anything still moves */
export function stepShards(s: Shard[], dt: number): boolean {
  let moving = false
  for (const p of s) {
    if (p.rest) continue
    if (p.wait > 0) { p.wait -= dt; moving = true; continue }
    p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.turn += p.spin * dt
    if (p.z < 0.05) { p.z = 0.05; p.vz = Math.abs(p.vz) * 0.2 }
    if (p.y <= 0.02 && p.vy < 0) {
      p.y = 0.02
      if (p.vy > -1.2) { p.rest = true; continue }
      p.vy *= -0.18; p.vx *= 0.45; p.vz *= 0.45; p.spin *= 0.4
    }
    moving = true
  }
  return moving
}

/** the window it was in: the dark room, the painted frame round it and a stone sill, one shape */
function windowOf(w: number, h: number): THREE.BufferGeometry {
  const parts: [number, number, number, number, number, number, string][] = [[w, h, 0.12, 0, 0, -0.06, '#0d1014'], [0.07, h + 0.14, 0.07, -w / 2 - 0.035, 0, 0.02, '#5f7f86'], [0.07, h + 0.14, 0.07, w / 2 + 0.035, 0, 0.02, '#5f7f86'],
    [w, 0.07, 0.07, 0, h / 2 + 0.035, 0.02, '#5f7f86'], [w, 0.07, 0.07, 0, -h / 2 - 0.035, 0.02, '#5f7f86'], [w + 0.3, 0.06, 0.16, 0, -h / 2 - 0.1, 0.05, '#b9b1a2']]
  const pos: number[] = [], nor: number[] = [], col: number[] = [], c = new THREE.Color()
  for (const [bw, bh, bd, x, y, z, hex] of parts) { const g = new THREE.BoxGeometry(bw, bh, bd).toNonIndexed().translate(x, y, z); c.set(hex); pos.push(...g.attributes.position!.array); nor.push(...g.attributes.normal!.array); for (let i = 0; i < g.attributes.position!.count; i++) col.push(c.r, c.g, c.b); g.dispose() }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out
}

export type Shatter = {/** break a pane here: the wall's face at (x, z), the way it looks */ pane(x: number, z: number, nx: number, nz: number, seed: number): void; step(dt: number): void; /** out of the picture for a while (a film of the moment before) */ show(on: boolean): void; clear(): void; readonly there: {x: number; z: number} | null}

export function createShatter(scene: THREE.Object3D, keep: <T extends {dispose(): void}>(x: T) => T): Shatter {
  let shards: Shard[] = [], mesh: THREE.Mesh | null = null, frame: THREE.Mesh | null = null, moving = false, pos: Float32Array | null = null, there: {x: number; z: number} | null = null
  const q = new THREE.Quaternion(), flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), axis = new THREE.Vector3(), v = new THREE.Vector3()
  const clear = () => { for (const m of [mesh, frame]) if (m) { m.removeFromParent(); m.geometry.dispose() } mesh = frame = null; shards = []; moving = false; there = null }
  function write() {
    if (!pos || !mesh) return; let i = 0
    for (const s of shards) {
      q.setFromAxisAngle(axis.set(s.ax, s.ay, s.az).normalize(), s.turn); if (s.rest && !s.stays) q.copy(flat)
      const c = s.pts.map(p => { v.set(p[0], p[1], 0).applyQuaternion(q); return [v.x + s.x, Math.max(0.018, v.y + s.y), v.z + s.z] })
      for (let k = 1; k < c.length - 1; k++) for (const p of [c[0]!, c[k]!, c[k + 1]!]) { pos[i++] = p[0]!; pos[i++] = p[1]!; pos[i++] = p[2]! }
    }
    mesh.geometry.attributes.position!.needsUpdate = true; mesh.geometry.computeVertexNormals()
  }
  let glass: THREE.Material | null = null, dark: THREE.Material | null = null
  return {
    get there() { return there },
    pane(x, z, nx, nz, seed) {
      clear(); const w = 0.95, h = 1.15, y = 1.75
      shards = breakPane(w, h, y, 0.08, -0.1, seed); there = {x, z}
      glass ??= keep(new THREE.MeshStandardMaterial({color: '#cfe0e6', roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.62, side: THREE.DoubleSide, envMapIntensity: 1.6}))
      dark ??= keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85}))
      pos = new Float32Array(shards.reduce((n, s) => n + (s.pts.length - 2) * 9, 0))
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length), 3))
      mesh = new THREE.Mesh(g, glass); mesh.frustumCulled = false; mesh.name = 'broken-pane'
      // the room behind the pane, dark, with its frame's edge
      frame = new THREE.Mesh(windowOf(w, h), dark); frame.name = 'broken-frame'
      const yaw = Math.atan2(nx, nz); for (const m of [mesh, frame]) { m.position.set(x, m === frame ? y : 0, z); m.rotation.y = yaw; scene.add(m) }
      moving = true; write()
    },
    step(dt) { if (!moving) return; for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 60) moving = stepShards(shards, Math.min(left, 1 / 60)); write() },
    show(on) { if (mesh) mesh.visible = on; if (frame) frame.visible = on },
    clear,
  }
}
