/**
 * LIFE · the open world — the court (plan: `lib/life/hood/places/court.ts`), after the owner's reference: open asphalt
 * among apartment blocks with balconies, white lines painted on it, one tall floodlight mast, cars parked along its
 * edge, a low wall in the club's colour, a palm. Every plain box is ONE instanced mesh (a colour each). No words of
 * ours on anything; nothing here is a rival's colour by choice (the wall is the club's, or grey where that is banned).
 */
import * as THREE from 'three'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Rect} from '@/lib/life/hood/places/lens'
import type {CourtPlan} from '@/lib/life/hood/places/court'

export type CourtCtx = {
  scene: THREE.Scene; plan: CourtPlan; skin: VoxelSkin; lite: boolean; night: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  floor: (kind: 'boards' | 'tiles' | 'concrete', m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
  rnd: () => number
}

const CARS = ['#8c8f94', '#3d5a80', '#d9d4c8', '#5b3a34', '#46604a'] as const
const PLASTER = ['#d8cfbf', '#cfc4b0', '#c9c1b4', '#d6c8b2'] as const

export function dressCourt(c: CourtCtx): {lights: THREE.PointLight[]} {
  const {scene, plan: p, keep, std, rnd} = c, L = p.lot, G = p.lines
  const club = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p
  const boxes: {m: THREE.Matrix4; c: THREE.Color}[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  const bx = (hex: string, r: Rect, y0: number, y1: number, yaw = 0) => { boxes.push({m: new THREE.Matrix4().compose(new THREE.Vector3((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2), q.clone().setFromAxisAngle(up, yaw), new THREE.Vector3(Math.abs(r.x1 - r.x0), y1 - y0, Math.abs(r.z1 - r.z0))), c: new THREE.Color(hex)}) }
  const at = (hex: string, x: number, z: number, w: number, d: number, y0: number, y1: number) => bx(hex, {x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2}, y0, y1)
  const box = keep(new THREE.BoxGeometry(1, 1, 1))

  /* the asphalt: one slab people stand on, a shade lighter where the game has worn it */
  const asphalt = keep(c.floor('concrete', std('#4b4e55', {roughness: 0.96})))
  { const m = new THREE.Mesh(box, asphalt); m.scale.set(L.x1 - L.x0, 0.12, L.z1 - L.z0 + 0.1); m.position.set((L.x0 + L.x1) / 2, 0.0, (L.z0 + L.z1) / 2 - 0.05); m.receiveShadow = true; scene.add(m) }
  const y = 0.062, line = '#e9e5db', lw = 0.09
  at('#565960', p.centre.x, p.centre.z, (G.x1 - G.x0) * 0.5, (G.z1 - G.z0) * 0.62, y - 0.003, y - 0.001)
  /* the lines: the touchlines, the halfway line, a box at each end; the circle is a ring of its own */
  for (const z of [G.z0, G.z1]) bx(line, {x0: G.x0, x1: G.x1, z0: z - lw / 2, z1: z + lw / 2}, y, y + 0.004)
  for (const x of [G.x0, G.x1, p.centre.x]) bx(line, {x0: x - lw / 2, x1: x + lw / 2, z0: G.z0, z1: G.z1}, y, y + 0.004)
  for (const sd of [-1, 1]) { const gx = sd < 0 ? G.x0 : G.x1, bxz = 2.6, bxd = 2.2
    bx(line, {x0: gx - sd * bxd - lw / 2, x1: gx - sd * bxd + lw / 2, z0: p.centre.z - bxz, z1: p.centre.z + bxz}, y, y + 0.004)
    for (const dz of [-bxz, bxz]) bx(line, {x0: Math.min(gx, gx - sd * bxd), x1: Math.max(gx, gx - sd * bxd), z0: p.centre.z + dz - lw / 2, z1: p.centre.z + dz + lw / 2}, y, y + 0.004)
    /* a small goal at each end: two posts, a bar, painted and chipped */
    for (const dz of [-1.5, 1.5]) at('#dcd7cc', gx, p.centre.z + dz, 0.09, 0.09, 0.06, 2.0)
    at('#dcd7cc', gx, p.centre.z, 0.09, 3.09, 1.96, 2.05) }
  { const ring = new THREE.Mesh(keep(new THREE.RingGeometry(1.75, 1.84, 32).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({color: line}))); ring.position.set(p.centre.x, y + 0.004, p.centre.z); scene.add(ring) }

  /* the low wall along the street, in the club's colour with a pale cap; the way in is the gap */
  for (const w of p.walls) { bx(club, w, 0.06, p.wallH); bx('#ded8cb', {x0: w.x0 - 0.03, x1: w.x1 + 0.03, z0: w.z0 - 0.03, z1: w.z1 + 0.03}, p.wallH, p.wallH + 0.07) }

  /* the blocks round it: three and four storeys, a balcony to a flat with a solid front */
  const block = (r: Rect, floors: number, face: 'z-' | 'x+' | 'x-') => { const hex = PLASTER[Math.floor(rnd() * PLASTER.length)]!, H = floors * 3.05 + 0.6
    bx(hex, r, 0, H); bx('#b9b2a5', {x0: r.x0 - 0.12, x1: r.x1 + 0.12, z0: r.z0 - 0.12, z1: r.z1 + 0.12}, H, H + 0.22)
    const along = face === 'z-' ? r.x1 - r.x0 : r.z1 - r.z0, n = Math.max(2, Math.floor(along / 3.3))
    for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, yy = f * 3.05 + 0.9, lit = c.night && rnd() < 0.22
      const win = lit ? '#b9805c' : '#39414d', shut = rnd() < 0.3 ? '#6f7c66' : win
      if (face === 'z-') { const x = r.x0 + along * u
        bx(shut, {x0: x - 0.62, x1: x + 0.62, z0: r.z0 - 0.03, z1: r.z0 + 0.02}, yy, yy + 1.9)
        if (f > 0) { bx('#c9c2b4', {x0: x - 1.05, x1: x + 1.05, z0: r.z0 - 1.05, z1: r.z0}, yy - 0.16, yy - 0.04); bx('#bdb5a6', {x0: x - 1.05, x1: x + 1.05, z0: r.z0 - 1.05, z1: r.z0 - 0.97}, yy - 0.04, yy + 0.78); for (const dx of [-1.05, 0.97]) bx('#bdb5a6', {x0: x + dx, x1: x + dx + 0.08, z0: r.z0 - 1.05, z1: r.z0}, yy - 0.04, yy + 0.78) }
      } else { const z = r.z0 + along * u, wx = face === 'x+' ? r.x1 : r.x0, sd = face === 'x+' ? 1 : -1
        bx(shut, {x0: wx - 0.02, x1: wx + 0.03, z0: z - 0.62, z1: z + 0.62}, yy, yy + 1.9)
        if (f > 0) { const b0 = Math.min(wx, wx + sd * 1.05), b1 = Math.max(wx, wx + sd * 1.05); bx('#c9c2b4', {x0: b0, x1: b1, z0: z - 1.05, z1: z + 1.05}, yy - 0.16, yy - 0.04); bx('#bdb5a6', {x0: Math.min(wx + sd * 0.97, wx + sd * 1.05), x1: Math.max(wx + sd * 0.97, wx + sd * 1.05), z0: z - 1.05, z1: z + 1.05}, yy - 0.04, yy + 0.78) } } } }
  // behind the court (the home side), two blocks with the gap of a lane between them; at its western end, one more
  { const mid = L.x0 + (L.x1 - L.x0) * 0.56
    block({x0: L.x0 - 0.4, x1: mid - 0.7, z0: L.z1 + 0.15, z1: L.z1 + 8.5}, 4, 'z-')
    block({x0: mid + 0.7, x1: L.x1 + 0.4, z0: L.z1 + 0.15, z1: L.z1 + 8.5}, 3, 'z-')
    block({x0: L.x0 - 8.5, x1: L.x0 - 0.15, z0: L.z0 + 0.6, z1: L.z1 + 8.5}, 3, 'x+') }

  /* the cars along the edge: a body, a cabin, glass, wheels */
  for (const car of p.cars) { const hex = CARS[Math.floor(rnd() * CARS.length)]!, cx = (car.x0 + car.x1) / 2, cz = (car.z0 + car.z1) / 2, len = car.z1 - car.z0, wd = car.x1 - car.x0, nose = car.face ? -1 : 1
    at(hex, cx, cz, wd, len, 0.3, 0.86); at(hex, cx, cz - nose * len * 0.06, wd - 0.12, len * 0.5, 0.86, 1.36); at('#20262e', cx, cz - nose * len * 0.06, wd - 0.08, len * 0.44, 0.92, 1.3)
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) at('#17181b', cx + dx * (wd / 2 - 0.08), cz + dz * len * 0.31, 0.2, 0.62, 0.06, 0.62)
    at('#d8d2c2', cx, cz + nose * (len / 2 - 0.02), wd - 0.3, 0.05, 0.52, 0.66) }

  /* the mast: a tall pole, a cross arm, four lamps looking down at the lines */
  const lights: THREE.PointLight[] = [], M = p.mast
  at('#7d8087', M.x, M.z, 0.22, 0.22, 0.06, M.h); at('#5d6067', M.x, M.z, 0.5, 0.5, 0.06, 0.5); at('#6b6e75', M.x + 0.5, M.z - 0.5, 1.9, 0.14, M.h - 0.2, M.h - 0.06)
  { const lamp = keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#fff1dc').multiplyScalar(c.night ? 2.2 : 0.75), toneMapped: false}))
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(box, lamp); m.scale.set(0.34, 0.12, 0.3); m.position.set(M.x - 0.2 + i * 0.47, M.h - 0.3, M.z - 0.5); m.rotation.x = 0.5; scene.add(m) }
    if (c.night) { const l = new THREE.PointLight('#fff0dc', c.lite ? 60 : 90, 30, 1.5); l.position.set(M.x + 2.2, M.h - 1, M.z - 2.4); scene.add(l); lights.push(l) } }

  /* the palm (its own green: a tree's colour is nobody's choice) and two small trees in their squares of earth */
  { const trunk = keep(std('#7a6248', {roughness: 1})), frond = keep(std('#3f6b3a', {roughness: 0.9, side: THREE.DoubleSide})), leaf = keep(std('#47703f', {roughness: 0.95}))
    const cyl = keep(new THREE.CylinderGeometry(0.16, 0.24, 1, 8)), fr = keep(new THREE.PlaneGeometry(0.5, 2.6).translate(0, 1.3, 0)), ball = keep(new THREE.IcosahedronGeometry(1, 1))
    const t = new THREE.Mesh(cyl, trunk); t.scale.set(1, 6, 1); t.position.set(p.palm.x, 3.0, p.palm.z); t.rotation.z = 0.05; scene.add(t)
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(fr, frond), a = i / 9 * Math.PI * 2; f.position.set(p.palm.x + 0.15, 6.0, p.palm.z); f.rotation.set(0, a, 0); f.rotateX(1.05 + (i % 3) * 0.16); scene.add(f) }
    for (const tr of p.trees) { at('#5a4a3a', tr.x, tr.z, 1.0, 1.0, 0.06, 0.1); const s = new THREE.Mesh(cyl, trunk); s.scale.set(0.7, 2.4, 0.7); s.position.set(tr.x, 1.2, tr.z); scene.add(s); const b = new THREE.Mesh(ball, leaf); b.scale.set(1.3, 1.1, 1.3); b.position.set(tr.x, 3.0, tr.z); scene.add(b) } }

  const im = new THREE.InstancedMesh(box, keep(std('#ffffff', {roughness: 0.84})), boxes.length)
  boxes.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, b.c) }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
  im.receiveShadow = true; im.frustumCulled = false; scene.add(im)
  return {lights}
}
