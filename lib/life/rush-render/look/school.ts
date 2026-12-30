/**
 * LIFE · the open world — the school behind its gate (plan: `lib/life/hood/places/school.ts`).
 * The yard with its walls, the school's front, the corridor and one classroom. It is break: the coats hang in the
 * corridor, the bags hang on the desks, the board still has the morning's sums on it and somebody has chalked a team
 * in its corner. Everything that is a plain box is ONE instanced mesh (a colour each): the whole school is a handful of
 * draw calls. No words of ours on anything.
 */
import {still} from './painted'
import {headFont} from '../../type'
import {placeProp} from './props'
import * as THREE from 'three'
import {surfaceMaterial} from './surfaces'
import {wallArt} from './wallArt'
import {CUT_WALL} from './home'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Rect} from '@/lib/life/hood/places/lens'
import type {SchoolPlan} from '@/lib/life/hood/places/school'
import {yardOpen} from '@/lib/life/hood/school'
import {ballsFor} from './balls'

/** the yard's tree, for the city kit's leafy one (district.ts `groves`) */
export const schoolTrees = (p: SchoolPlan) => p.things.filter(b => b.id === 'tree').map(b => ({x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, k: 1.05}))
export type SchoolCtx = {
  /** the city kit's tree stands in the yard already */ planted?: boolean
  pilotCity?: boolean
  scene: THREE.Scene; plan: SchoolPlan; skin: VoxelSkin; lite: boolean; night: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  /** registers a material as floor people stand on */ floor: (kind: 'boards' | 'tiles' | 'concrete', m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
  rnd: () => number
}

const COATS = ['#3b4250', '#6d5a52', '#7c3b34', '#4a5a48', '#8a6a48', '#2f3a52', '#5a4a5c'] as const
const BAGS = ['#6b4a32', '#3b4250', '#7c3b34', '#4a5a48', '#55504a'] as const

/** how the one lens films the school (rule life-one-lens-at-home): from outside, from over the corridor (the ceiling
 *  off), or from over the classroom's wall (the ceiling off, the corridor's wall to the classroom cut down and what
 *  hangs on its corridor face away) */
export type SchoolCut = 'off' | 'corridor' | 'class'
export function dressSchool(c: SchoolCtx): {lights: THREE.PointLight[]; /** the windows follow the hour: the sky in them by day, dark after school, one lit where the caretaker lives */ update(clock: number): void; cut(how: SchoolCut): void} {
  const {scene, plan: p, keep, std, rnd} = c
  const y = p.y, top = y + p.ceiling, T = 0.16, H = 7.4
  const club = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p, second = c.banned(c.skin.s) ? '#f3efe6' : c.skin.s
  const Y = p.yard, K = p.rooms.corridor, C = p.rooms.class, L = p.lot, fz = p.facadeZ

  /* the boxes: one instanced mesh, a colour each */
  type Bx = {m: THREE.Matrix4; c: THREE.Color}
  const boxes: Bx[] = [], ceil: Bx[] = [], hangs: Bx[] = [], part: Bx[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  // which mesh a box goes into: the school, its ceiling, what hangs on the corridor's wall to the classroom, that wall
  let into = boxes
  const bx = (hex: string, r: Rect, y0: number, y1: number, yaw = 0) => { into.push({m: new THREE.Matrix4().compose(new THREE.Vector3((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2), q.clone().setFromAxisAngle(up, yaw), new THREE.Vector3(Math.abs(r.x1 - r.x0), y1 - y0, Math.abs(r.z1 - r.z0))), c: new THREE.Color(hex)}) }
  const at = (hex: string, x: number, z: number, w: number, d: number, y0: number, y1: number, yaw = 0) => bx(hex, {x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2}, y0, y1, yaw)
  const box = keep(new THREE.BoxGeometry(1, 1, 1))
  const slab = (mat: THREE.Material, r: Rect, y0: number, y1: number) => { const m = new THREE.Mesh(box, mat); m.scale.set(r.x1 - r.x0, y1 - y0, r.z1 - r.z0); m.position.set((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2); m.receiveShadow = true; scene.add(m); return m }

  /* the floors (real meshes: people stand on them) */
  const concrete = keep(c.floor('concrete', std('#8d8b85', {roughness: 0.93}))), tiles = keep(c.floor('tiles', surfaceMaterial(std, 'linoleum', '#c4c0b2', {lite: c.lite, repeat: [6, 6], scale: 0.3}))), boards = keep(c.floor('boards', surfaceMaterial(std, 'parquet', '#b48b5e', {lite: c.lite, repeat: [7, 7], scale: 0.5})))
  slab(concrete, {x0: L.x0, x1: L.x1, z0: fz, z1: p.gate.z + 0.5}, 0, y)
  slab(tiles, {x0: K.x0 - T, x1: K.x1 + T, z0: K.z0 - 0.3, z1: fz + 0.1}, y - 0.05, y + 0.004)
  slab(boards, {x0: C.x0, x1: C.x1, z0: C.z0, z1: C.z1 + 0.1}, y - 0.05, y + 0.006)

  /* the yard: its two side walls, the low wall under the street railings, the open gate */
  const brick = '#9a6a52', cap = '#cfc8ba', stone = '#8f8a80', iron = '#2b2f3a', chalk = '#ece8dc', plaster = '#d9cdb6', cream = '#efe8d8'
  for (const x of [L.x0, L.x1 - 0.25]) { bx(brick, {x0: x, x1: x + 0.25, z0: fz, z1: p.gate.z}, 0, y + p.wall); bx(cap, {x0: x - 0.04, x1: x + 0.29, z0: fz, z1: p.gate.z}, y + p.wall, y + p.wall + 0.08) }
  for (const [x0, x1] of [[L.x0, p.gate.x - 2.55], [p.gate.x + 2.55, L.x1]] as const) { bx(brick, {x0, x1, z0: p.gate.z - 0.1, z1: p.gate.z + 0.14}, 0, 0.62); bx(cap, {x0, x1, z0: p.gate.z - 0.13, z1: p.gate.z + 0.17}, 0.62, 0.7) }
  // the two leaves of the gate, swung in and left open (THE WORKER's school gate is a dark green)
  const gateIron = c.banned('#33463c') ? iron : '#33463c'
  for (const sd of [-1, 1]) { const hx = p.gate.x + sd * 1.85, hz = p.gate.z - 0.12, dx = sd * 0.41, dz = -0.91, len = 1.7, yaw = Math.atan2(-dz, dx)
    for (let i = 0; i <= 6; i++) { const u = (i / 6) * len; at(gateIron, hx + dx * u, hz + dz * u, 0.05, 0.05, y, y + 1.85) }
    for (const yy of [0.12, 1.8]) at(gateIron, hx + dx * len / 2, hz + dz * len / 2, len, 0.05, y + yy, y + yy + 0.06, yaw) }
  // painted on the concrete: a hopscotch by the gate, the centre spot of the game that never stops
  { const hx = Y.x0 + 3.2, hz = Y.z1 - 2.2, s = 0.62, line = (x: number, z: number, w: number, d: number) => at(chalk, x, z, w, d, y + 0.002, y + 0.008)
    for (let i = 0; i < 6; i++) { const z = hz - i * s, two = i === 2 || i === 4; for (const dx of two ? [-s / 2, s / 2] : [0]) { line(hx + dx, z - s / 2, s, 0.04); line(hx + dx, z + s / 2, s, 0.04); line(hx + dx - s / 2, z, 0.04, s); line(hx + dx + s / 2, z, 0.04, s) } }
    const ring = new THREE.Mesh(keep(new THREE.RingGeometry(1.5, 1.58, 28).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({color: chalk}))); ring.position.set(p.gate.x + 2.2, y + 0.008, Y.z0 + 5.2); scene.add(ring)
    line(p.gate.x + 2.2, Y.z0 + 5.2, 0.14, 0.14) }
  // the goal chalked on the east wall, the score kept beside it in fives, the ball, and two jumpers for the small ones' goal
  { const g = p.spots.goal, wx = L.x1 - 0.26
    for (const dz of [-1.5, 1.5]) bx(chalk, {x0: wx - 0.012, x1: wx, z0: g.z + dz - 0.04, z1: g.z + dz + 0.04}, y, y + 1.7)
    bx(chalk, {x0: wx - 0.012, x1: wx, z0: g.z - 1.54, z1: g.z + 1.54}, y + 1.66, y + 1.74)
    for (let i = 0; i < 9; i++) if (i !== 4) bx(chalk, {x0: wx - 0.012, x1: wx, z0: g.z + 2.1 + i * 0.07, z1: g.z + 2.125 + i * 0.07}, y + 1.15, y + 1.38)
    const ball = ballsFor(keep, c.lite).mesh('school'); ball.position.set(wx - 2.3, y + 0.11, g.z + 0.4); ball.rotation.set(0.5, 0.8, 0.2); scene.add(ball)
    at(club, Y.x0 + 6.4, Y.z1 - 4.6, 0.34, 0.26, y, y + 0.09, 0.4); at('#3b4250', Y.x0 + 6.5, Y.z1 - 6.5, 0.3, 0.28, y, y + 0.08, -0.3) }
  // the bench, with a jumper somebody left on it; the fountain; the tree in its ring
  for (const b of p.things) {
    if (b.id === 'yard-bench') { bx('#6b4a32', b, y + 0.38, y + 0.45); for (const z of [b.z0 + 0.15, b.z1 - 0.25]) bx(iron, {x0: b.x0 + 0.05, x1: b.x1 - 0.05, z0: z, z1: z + 0.08}, y, y + 0.38); at(second, (b.x0 + b.x1) / 2, b.z1 - 0.5, 0.3, 0.34, y + 0.45, y + 0.52, 0.2) }
    if (b.id === 'fountain') { bx(stone, b, y, y + 0.82); bx('#b9b4a6', {x0: b.x0 - 0.05, x1: b.x1 + 0.05, z0: b.z0, z1: b.z1 + 0.05}, y + 0.82, y + 0.9); at('#9aa0a6', (b.x0 + b.x1) / 2, b.z0 + 0.1, 0.04, 0.04, y + 0.9, y + 1.08) }
    if (b.id === 'tree') { const tx = (b.x0 + b.x1) / 2, tz = (b.z0 + b.z1) / 2
      if (!c.planted) { const trunk = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.24, 3.2, 7)), keep(std('#5a4636', {roughness: 0.95}))); trunk.position.set(tx, y + 1.6, tz); trunk.castShadow = true; scene.add(trunk) }
      const wash = new THREE.Mesh(keep(c.planted ? new THREE.CylinderGeometry(0.13, 0.16, 1.1, 9) : new THREE.CylinderGeometry(0.25, 0.27, 1.1, 7)), keep(std('#ece8de', {roughness: 0.95}))); wash.position.set(tx, y + 0.55, tz); scene.add(wash)
      const leaf = c.planted ? null : keep(std('#4c7a3c', {roughness: 0.95, flatShading: true}))
      if (leaf) for (const [dx, dy, dz, s] of [[0, 3.9, 0, 1.7], [0.9, 3.4, 0.4, 1.1], [-0.8, 3.5, -0.5, 1.2], [0.2, 4.7, -0.3, 1.0]] as const) { const m = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(s, 1)), leaf); m.position.set(tx + dx, y + dy, tz + dz); m.castShadow = true; scene.add(m) }
      for (const [dx, dz, w, d] of [[0, -0.62, 1.4, 0.16], [0, 0.62, 1.4, 0.16], [-0.62, 0, 0.16, 1.4], [0.62, 0, 0.16, 1.4]] as const) at(stone, tx + dx, tz + dz, w, d, y, y + 0.3) }
  }

  /* the school: its front across the back of the yard, two storeys */
  // THE WORKER's school (`schoolyard`, `schoolyard20`): white plaster, a flat roof with a thin lip, a stair tower with a slot of glass
  const D = p.door, wallOut = '#e4dfd3', plinth = '#8f8676'
  // the front, open at the door
  bx(wallOut, {x0: L.x0, x1: D.x - 0.7, z0: fz - T, z1: fz}, y, H); bx(wallOut, {x0: D.x + 0.7, x1: L.x1, z0: fz - T, z1: fz}, y, H); bx(wallOut, {x0: D.x - 0.7, x1: D.x + 0.7, z0: fz - T, z1: fz}, y + 2.25, H)
  bx(plinth, {x0: L.x0, x1: D.x - 0.78, z0: fz, z1: fz + 0.05}, y, y + 0.9); bx(plinth, {x0: D.x + 0.78, x1: L.x1, z0: fz, z1: fz + 0.05}, y, y + 0.9)
  // the door's frame and its two leaves folded back, the step, the clock over it, the bell on its bracket
  for (const sd of [-1, 1]) { bx('#5e3f29', {x0: D.x + sd * 0.7 - 0.05, x1: D.x + sd * 0.7 + 0.05, z0: fz - T - 0.02, z1: fz + 0.04}, y, y + 2.3); at('#4a5a48', D.x + sd * 0.73, fz + 0.36, 0.05, 0.66, y + 0.02, y + 2.2) }
  bx('#5e3f29', {x0: D.x - 0.75, x1: D.x + 0.75, z0: fz - T - 0.02, z1: fz + 0.04}, y + 2.25, y + 2.36); bx(stone, {x0: D.x - 1.0, x1: D.x + 1.0, z0: fz, z1: fz + 0.45}, y, y + 0.05)
  at(cream, D.x, fz + 0.03, 0.56, 0.04, y + 2.75, y + 3.31); at(iron, D.x, fz + 0.055, 0.03, 0.01, y + 3.03, y + 3.22); at(iron, D.x + 0.07, fz + 0.055, 0.14, 0.01, y + 3.02, y + 3.05)
  { const b = p.spots.bell; at(iron, b.x, fz + 0.12, 0.05, 0.24, y + 1.95, y + 2.0); at('#7d8288', b.x, fz + 0.22, 0.2, 0.2, y + 1.7, y + 1.93); at(iron, b.x, fz + 0.22, 0.02, 0.02, y + 1.25, y + 1.7) }
  // the other three walls and the roof; the ceiling over the two rooms
  bx(wallOut, {x0: L.x0, x1: L.x0 + T, z0: L.z0, z1: fz}, y, H); bx(wallOut, {x0: L.x1 - T, x1: L.x1, z0: L.z0, z1: fz}, y, H); bx(wallOut, {x0: L.x0, x1: L.x1, z0: L.z0, z1: L.z0 + T}, y, H)
  bx('#cfc9bd', {x0: L.x0 - 0.25, x1: L.x1 + 0.25, z0: L.z0 - 0.25, z1: fz + 0.3}, H, H + 0.22)
  { const tx0 = L.x0 + 0.35, tx1 = L.x0 + 2.15; bx(wallOut, {x0: tx0, x1: tx1, z0: fz, z1: fz + 0.55}, 0, H + 1.4); bx('#cfc9bd', {x0: tx0 - 0.12, x1: tx1 + 0.12, z0: fz - 0.1, z1: fz + 0.67}, H + 1.4, H + 1.55)
    bx('#4a5560', {x0: (tx0 + tx1) / 2 - 0.22, x1: (tx0 + tx1) / 2 + 0.22, z0: fz + 0.55, z1: fz + 0.57}, y + 1.0, H + 0.9) }
  into = ceil; bx(cream, {x0: L.x0 + T, x1: L.x1 - T, z0: L.z0 + T, z1: fz - T}, top, top + 0.1); into = boxes
  // the windows of the front: the corridor's below, a row above
  const glass = keep(std('#c4d6e2', {emissive: new THREE.Color('#a9c4d6'), emissiveIntensity: 0.5, roughness: 0.25})), careGlass = keep(std('#c4d6e2', {emissive: new THREE.Color('#a9c4d6'), emissiveIntensity: 0.5, roughness: 0.25}))
  const sash = '#e9e4da'
  const pane = (r: Rect, y0: number, y1: number, mat: THREE.Material = glass) => { const m = new THREE.Mesh(box, mat); m.scale.set(Math.max(0.03, r.x1 - r.x0), y1 - y0, Math.max(0.03, r.z1 - r.z0)); m.position.set((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2); scene.add(m) }
  // a window is a frame, an upright and two bars: on the street's side, and on the corridor's where there is a corridor
  const bars = (x: number, y0: number, y1: number, inner: boolean) => { for (const z of inner ? [fz + 0.01, fz - T - 0.022] : [fz + 0.01]) { const r = (x0: number, x1: number, a: number, b: number) => bx(sash, {x0, x1, z0: z, z1: z + 0.012}, a, b)
    r(x - 0.58, x - 0.52, y0, y1); r(x + 0.52, x + 0.58, y0, y1); r(x - 0.58, x + 0.58, y1 - 0.05, y1); r(x - 0.025, x + 0.025, y0, y1); r(x - 0.55, x + 0.55, y0 + (y1 - y0) * 0.36, y0 + (y1 - y0) * 0.36 + 0.035); r(x - 0.55, x + 0.55, y0 + (y1 - y0) * 0.7, y0 + (y1 - y0) * 0.7 + 0.035) } }
  for (let x = L.x0 + 1.6; x < L.x1 - 1; x += 2.35) { if (Math.abs(x - D.x) > 1.5 && Math.abs(x - p.spots.bell.x) > 0.8) { pane({x0: x - 0.55, x1: x + 0.55, z0: fz - T - 0.01, z1: fz + 0.01}, y + 1.15, y + 2.45); bx(cap, {x0: x - 0.65, x1: x + 0.65, z0: fz, z1: fz + 0.09}, y + 1.07, y + 1.15); bars(x, y + 1.15, y + 2.45, true) }
    pane({x0: x - 0.55, x1: x + 0.55, z0: fz - 0.02, z1: fz + 0.01}, y + 4.35, y + 5.85, x > L.x1 - 3.4 ? careGlass : glass); bx(cap, {x0: x - 0.65, x1: x + 0.65, z0: fz, z1: fz + 0.09}, y + 4.27, y + 4.35); bars(x, y + 4.35, y + 5.85, false) }

  /* the corridor: the hooks with the coats, the bench and the shoes, the notice board, the cup on its shelf, the bucket */
  const inWall = plaster, dado = '#8fa08c'
  // its walls: the class side (open at the classroom's door), the two ends, and the dado band the height of a child
  const cd = p.classDoor
  into = part; bx(inWall, {x0: K.x0 - T, x1: cd.x - 0.7, z0: K.z0 - 0.2, z1: K.z0}, y, top); bx(inWall, {x0: cd.x + 0.7, x1: K.x1 + T, z0: K.z0 - 0.2, z1: K.z0}, y, top)
  into = hangs; bx(inWall, {x0: cd.x - 0.7, x1: cd.x + 0.7, z0: K.z0 - 0.2, z1: K.z0}, y + 2.2, top); into = boxes
  bx(inWall, {x0: K.x0 - T, x1: K.x0, z0: K.z0, z1: fz - T}, y, top); bx(inWall, {x0: K.x1, x1: K.x1 + T, z0: K.z0 - 0.2, z1: fz - T}, y, top)
  into = hangs; bx(dado, {x0: K.x0, x1: cd.x - 0.75, z0: K.z0, z1: K.z0 + 0.012}, y, y + 1.2); bx(dado, {x0: cd.x + 0.75, x1: K.x1, z0: K.z0, z1: K.z0 + 0.012}, y, y + 1.2)
  for (const sd of [-1, 1]) bx('#5e3f29', {x0: cd.x + sd * 0.7 - 0.05, x1: cd.x + sd * 0.7 + 0.05, z0: K.z0 - 0.22, z1: K.z0 + 0.02}, y, y + 2.25)
  into = boxes
  into = hangs; at('#8a6a48', cd.x - 0.74, K.z0 - 0.58, 0.05, 0.72, y + 0.02, y + 2.15); into = boxes // the classroom's door, open into the room
  { const bn = p.things.find(b => b.id === 'bench')!, zw = fz - T
    bx('#5e3f29', {x0: bn.x0 - 0.3, x1: bn.x1 + 0.3, z0: zw - 0.03, z1: zw}, y + 1.32, y + 1.4)
    const n = 10; for (let i = 0; i < n; i++) { const x = bn.x0 - 0.1 + (i + 0.5) * ((bn.x1 - bn.x0 + 0.2) / n)
      at(iron, x, zw - 0.05, 0.03, 0.06, y + 1.3, y + 1.34)
      if (i === 6) continue // one hook is empty: his coat is on his back
      const w = 0.24 + rnd() * 0.08, len = 0.5 + rnd() * 0.22
      at(i === 3 ? '#3b4250' : COATS[Math.floor(rnd() * COATS.length)]!, x, zw - 0.09, w, 0.11, y + 1.32 - len, y + 1.33)
      if (i === 3) at(club, x + 0.02, zw - 0.155, 0.1, 0.03, y + 0.72, y + 1.33) // a scarf over one of them, in the colours
      else if (rnd() < 0.3) at(BAGS[Math.floor(rnd() * BAGS.length)]!, x, zw - 0.17, 0.2, 0.08, y + 0.86, y + 1.1) }
    bx('#6b4a32', bn, y + 0.36, y + 0.42); for (const x of [bn.x0 + 0.1, (bn.x0 + bn.x1) / 2, bn.x1 - 0.18]) bx(iron, {x0: x, x1: x + 0.08, z0: bn.z0 + 0.04, z1: bn.z1 - 0.04}, y, y + 0.36)
    for (let i = 0; i < 5; i++) { const x = bn.x0 + 0.3 + i * 0.6 + rnd() * 0.15; for (const d of [0, 0.13]) at(i % 2 ? '#2a2622' : '#4a3a2c', x + d, bn.z0 + 0.16, 0.1, 0.24, y, y + 0.085, (rnd() - 0.5) * 0.4) } }
  // the notice board on the classroom's wall, the class photograph (rows of heads, no faces), the cup on its shelf
  const hung: THREE.Object3D[] = []
  { into = hangs; const z = K.z0 + 0.012, x = K.x0 + 2.2
    bx('#5e3f29', {x0: x - 0.75, x1: x + 0.75, z0: z, z1: z + 0.03}, y + 1.25, y + 2.15); bx('#6f8a6a', {x0: x - 0.7, x1: x + 0.7, z0: z + 0.03, z1: z + 0.036}, y + 1.3, y + 2.1)
    for (const [dx, dy, w, h, col] of [[-0.45, 1.7, 0.3, 0.34, cream], [0, 1.78, 0.24, 0.26, '#e6d9b8'], [0.42, 1.62, 0.32, 0.42, cream], [-0.4, 1.38, 0.22, 0.16, second], [0.05, 1.42, 0.26, 0.2, cream]] as const) bx(col, {x0: x + dx - w / 2, x1: x + dx + w / 2, z0: z + 0.036, z1: z + 0.04}, y + dy, y + dy + h)
    // the team for Saturday, pinned up: eleven dots on a paper
    for (const [dx, dy] of [[0.42, 1.66], [0.32, 1.74], [0.39, 1.74], [0.45, 1.74], [0.52, 1.74], [0.34, 1.83], [0.42, 1.83], [0.5, 1.83], [0.36, 1.92], [0.42, 1.94], [0.48, 1.92]] as const) bx(iron, {x0: x + dx - 0.012, x1: x + dx + 0.012, z0: z + 0.04, z1: z + 0.043}, y + dy, y + dy + 0.024)
    const px = K.x0 + 4.6; bx('#3a2c22', {x0: px - 0.5, x1: px + 0.5, z0: z, z1: z + 0.03}, y + 1.45, y + 2.1); bx(cream, {x0: px - 0.44, x1: px + 0.44, z0: z + 0.03, z1: z + 0.036}, y + 1.51, y + 2.04)
    { const cp = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.82, 0.48)), keep(std('#ffffff', {map: keep(wallArt('line-up', '#5a6b7c', cream)), roughness: 0.8}))); cp.position.set(px, y + 1.775, z + 0.04); scene.add(cp); hung.push(cp) }
    const sx = K.x1 - 2.4; bx('#5e3f29', {x0: sx - 0.4, x1: sx + 0.4, z0: z, z1: z + 0.2}, y + 1.5, y + 1.54); at('#3a2c22', sx, z + 0.1, 0.13, 0.13, y + 1.54, y + 1.58)
    { const silver = keep(std('#b4b8bc', {roughness: 0.3, metalness: 0.75})), cup = (g: THREE.BufferGeometry, dy: number) => { const m = new THREE.Mesh(keep(g), silver); m.position.set(sx, y + dy, z + 0.1); scene.add(m); hung.push(m) }
      cup(new THREE.CylinderGeometry(0.014, 0.04, 0.07, 10), 1.615); cup(new THREE.CylinderGeometry(0.075, 0.025, 0.15, 12), 1.725)
      for (const sd of [-1, 1]) { const h = new THREE.Mesh(keep(new THREE.TorusGeometry(0.035, 0.007, 5, 10)), silver); h.position.set(sx + sd * 0.085, y + 1.735, z + 0.1); scene.add(h); hung.push(h) } }
    // the ribbons on it, in the colours
    at(club, sx - 0.03, z + 0.165, 0.016, 0.004, y + 1.6, y + 1.76); at(second, sx + 0.03, z + 0.165, 0.016, 0.004, y + 1.6, y + 1.76); into = boxes }
  // the caretaker's bucket and mop
  { const b = p.things.find(t => t.id === 'bucket')!; bx('#7d8288', {x0: b.x0 + 0.06, x1: b.x1 - 0.06, z0: b.z0 + 0.06, z1: b.z1 - 0.06}, y, y + 0.32); at('#8a6a48', b.x1 - 0.04, b.z0 + 0.06, 0.035, 0.035, y, y + 1.45); at('#cfc8ba', b.x1 - 0.04, b.z0 + 0.1, 0.2, 0.12, y, y + 0.1) }

  /* the classroom */
  // its walls: the back wall with the windows, the two ends
  bx(inWall, {x0: C.x0 - T, x1: C.x0, z0: C.z0, z1: C.z1}, y, top); bx(inWall, {x0: C.x1, x1: C.x1 + T, z0: C.z0, z1: C.z1}, y, top)
  bx(dado, {x0: C.x1 - 0.012, x1: C.x1, z0: C.z0, z1: C.z1}, y, y + 1.2); bx(dado, {x0: C.x0, x1: C.x1, z0: C.z0 + T, z1: C.z0 + T + 0.012}, y, y + 1.0)
  for (let i = 0; i < 3; i++) { const x = C.x0 + 1.9 + i * 2.9
    pane({x0: x - 0.85, x1: x + 0.85, z0: L.z0 - 0.01, z1: L.z0 + T + 0.014}, y + 1.05, y + 2.55)
    bx(cap, {x0: x - 0.95, x1: x + 0.95, z0: L.z0 + T, z1: L.z0 + T + 0.16}, y + 0.98, y + 1.05); { const z0 = L.z0 + T + 0.014, z1 = z0 + 0.014; bx(sash, {x0: x - 0.025, x1: x + 0.025, z0, z1}, y + 1.05, y + 2.55); for (const k of [0.36, 0.7]) bx(sash, {x0: x - 0.85, x1: x + 0.85, z0, z1}, y + 1.05 + 1.5 * k, y + 1.085 + 1.5 * k); for (const sd of [-1, 1]) bx(sash, {x0: x + sd * 0.85 - 0.03, x1: x + sd * 0.85 + 0.03, z0, z1}, y + 1.05, y + 2.55); bx(sash, {x0: x - 0.88, x1: x + 0.88, z0, z1}, y + 2.5, y + 2.55) }
    // a jar with a twig on one sill, the bean in its pot on another
    if (i !== 1) { at(i ? '#9c5a3c' : '#cfd6d8', x + 0.5, L.z0 + T + 0.08, 0.1, 0.1, y + 1.05, y + 1.17); at('#4c7a3c', x + 0.5, L.z0 + T + 0.08, 0.03, 0.03, y + 1.17, y + 1.42); at('#5c8a48', x + 0.53, L.z0 + T + 0.08, 0.1, 0.02, y + 1.36, y + 1.4, 0.5) }
    bx('#d8d4cb', {x0: x - 0.7, x1: x + 0.7, z0: L.z0 + T + 0.02, z1: L.z0 + T + 0.12}, y + 0.15, y + 0.72) }
  // the board on the west wall: its frame, the ledge with the chalks and the duster, the clock over it
  { const zc = (C.z0 + C.z1) / 2 - 0.2, bw = 3.4
    bx('#5e3f29', {x0: C.x0, x1: C.x0 + 0.04, z0: zc - bw / 2 - 0.06, z1: zc + bw / 2 + 0.06}, y + 0.95, y + 2.25)
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192
    const g = cv.getContext('2d')!; g.fillStyle = '#1f2a26'; g.fillRect(0, 0, 512, 192)
    // the cloud a duster leaves, the morning's sums, an underlined answer
    g.globalAlpha = 0.07; g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * 512, rnd() * 192, 60 + rnd() * 90, 8 + rnd() * 16)
    g.globalAlpha = 0.9; g.fillStyle = '#ece8dc'; g.strokeStyle = '#ece8dc'; g.lineWidth = 2; g.font = headFont(28)
    const a = 6 + Math.floor(rnd() * 4), b2 = 7 + Math.floor(rnd() * 3), n1 = 120 + Math.floor(rnd() * 80), n2 = 40 + Math.floor(rnd() * 50)
    g.fillText(`${a} × ${b2} = ${a * b2}`, 26, 46); g.fillText(`${n1} + ${n2} =`, 26, 92); g.fillText(`${a * b2} ÷ ${a} = ${b2}`, 26, 138)
    g.beginPath(); g.moveTo(150, 100); g.lineTo(210, 100); g.stroke()
    // A child's tournament bracket squeezed into the margin of the maths lesson.
    g.save()
    g.globalAlpha=.61
    g.translate(255,57)
    g.rotate(-.07)
    g.beginPath()
    for(const row of [0,48]){
      g.moveTo(0,row); g.lineTo(32,row); g.lineTo(32,row+24); g.lineTo(0,row+24)
      g.moveTo(32,row+12); g.lineTo(61,row+12)
    }
    g.moveTo(61,12); g.lineTo(61,60); g.moveTo(61,36); g.lineTo(85,36)
    g.stroke()
    g.fillText('?',86,45)
    g.restore()
    // in the corner, where the teacher has not looked: a team, in the shape every boy knows
    g.globalAlpha = 0.75; g.strokeRect(372, 26, 118, 140); g.beginPath(); g.moveTo(372, 96); g.lineTo(490, 96); g.stroke(); g.beginPath(); g.arc(431, 96, 16, 0, 6.3); g.stroke()
    for (const [fx, fy] of [[431, 154], [392, 132], [418, 136], [444, 136], [470, 132], [392, 106], [418, 110], [444, 110], [470, 106], [416, 76], [446, 76]] as const) { g.beginPath(); g.arc(fx, fy, 4, 0, 6.3); g.fill() }
    g.beginPath(); g.moveTo(446, 76); g.lineTo(462, 48); g.lineTo(456, 52); g.moveTo(462, 48); g.lineTo(463, 56); g.stroke()
    const tex = still(keep(new THREE.CanvasTexture(cv))); tex.colorSpace = THREE.SRGBColorSpace
    const bm = new THREE.Mesh(keep(new THREE.PlaneGeometry(bw, 1.2)), keep(new THREE.MeshStandardMaterial({map: tex, roughness: 0.95}))); bm.rotation.y = Math.PI / 2; bm.position.set(C.x0 + 0.045, y + 1.6, zc); scene.add(bm)
    bx('#5e3f29', {x0: C.x0 + 0.04, x1: C.x0 + 0.12, z0: zc - bw / 2, z1: zc + bw / 2}, y + 0.95, y + 0.98)
    for (const [dz, col, w] of [[-0.9, chalk, 0.07], [-0.7, chalk, 0.05], [0.2, '#d9a0a0', 0.06], [1.1, '#55504a', 0.16]] as const) bx(col, {x0: C.x0 + 0.06, x1: C.x0 + 0.1, z0: zc + dz, z1: zc + dz + w}, y + 0.98, y + (w > 0.1 ? 1.03 : 1.0))
    bx(cream, {x0: C.x0, x1: C.x0 + 0.03, z0: zc - 0.17, z1: zc + 0.17}, y + 2.4, y + 2.74); bx(iron, {x0: C.x0 + 0.03, x1: C.x0 + 0.036, z0: zc - 0.01, z1: zc + 0.01}, y + 2.57, y + 2.7); bx(iron, {x0: C.x0 + 0.03, x1: C.x0 + 0.036, z0: zc - 0.09, z1: zc}, y + 2.56, y + 2.58) }
  // the map on the east wall (land and water, no names), the globe on the press
  { const zc = (C.z0 + C.z1) / 2 + 0.6, x = C.x1
    bx('#5e3f29', {x0: x - 0.03, x1: x, z0: zc - 0.95, z1: zc + 0.95}, y + 1.2, y + 2.4); bx('#9fb4bd', {x0: x - 0.036, x1: x - 0.03, z0: zc - 0.9, z1: zc + 0.9}, y + 1.25, y + 2.35)
    for (const [dz, dy, w, h] of [[-0.55, 1.75, 0.5, 0.42], [-0.2, 1.5, 0.34, 0.5], [0.3, 1.8, 0.62, 0.36], [0.5, 1.45, 0.26, 0.3], [0.05, 2.08, 0.4, 0.16]] as const) bx('#b9ad84', {x0: x - 0.04, x1: x - 0.036, z0: zc + dz - w / 2, z1: zc + dz + w / 2}, y + dy, y + dy + h)
    const pr = p.things.find(b => b.id === 'press')!; bx('#5e3f29', pr, y, y + pr.h); bx('#3a2c22', {x0: pr.x0 - 0.012, x1: pr.x0, z0: (pr.z0 + pr.z1) / 2 - 0.01, z1: (pr.z0 + pr.z1) / 2 + 0.01}, y + 0.1, y + pr.h - 0.1)
    at('#3a2c22', (pr.x0 + pr.x1) / 2, pr.z0 + 0.4, 0.16, 0.16, y + pr.h, y + pr.h + 0.05)
    const globe = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.17, 2)), keep(std('#7fa0b0', {roughness: 0.6}))); globe.position.set((pr.x0 + pr.x1) / 2, y + pr.h + 0.24, pr.z0 + 0.4); scene.add(globe)
    for (let k = 0; k < 4; k++) at(['#7c3b34', '#3b4250', cream, '#4a5a48'][k]!, (pr.x0 + pr.x1) / 2, pr.z1 - 0.2 - k * 0.012, 0.3, 0.22, y + pr.h + k * 0.035, y + pr.h + 0.035 + k * 0.035, k * 0.15) }
  // the desks: the lid, the two sides, the shelf under it, the bench behind; a book on most, a bag on the aisle side
  const deskWood = '#8a6a48', deskDark = '#5e452f'
  p.desks.forEach((d, i) => { const lidX1 = d.x0 + 0.47, mine = i === p.mine
    bx(deskWood, {x0: d.x0, x1: lidX1, z0: d.z0, z1: d.z1}, y + 0.66, y + 0.7); bx(deskDark, {x0: d.x0 + 0.04, x1: lidX1 - 0.04, z0: d.z0 + 0.04, z1: d.z1 - 0.04}, y + 0.5, y + 0.53)
    for (const z of [d.z0, d.z1 - 0.04]) { bx(deskDark, {x0: d.x0 + 0.02, x1: lidX1 - 0.02, z0: z, z1: z + 0.04}, y, y + 0.66); bx(deskDark, {x0: lidX1 + 0.08, x1: d.x1, z0: z, z1: z + 0.04}, y, y + 0.4) }
    bx(deskWood, {x0: lidX1 + 0.08, x1: d.x1, z0: d.z0, z1: d.z1}, y + 0.4, y + 0.44)
    // two places at every desk: an inkwell each, and what was left when the bell went
    for (const sd of [-1, 1]) { const zc = (d.z0 + d.z1) / 2 + sd * 0.27, his = mine && sd === 1
      at(iron, d.x0 + 0.06, zc + 0.16, 0.04, 0.04, y + 0.7, y + 0.705)
      if (his || rnd() < 0.75) at(his ? cream : ['#efe8d8', '#d9c9a8', '#c9d3d6'][Math.floor(rnd() * 3)]!, d.x0 + 0.24 + (rnd() - 0.5) * 0.06, zc, 0.2, 0.15, y + 0.7, y + 0.712, his ? 0.12 : (rnd() - 0.5) * 0.5)
      if (his || rnd() < 0.5) at('#3a2c22', d.x0 + 0.38, zc + (rnd() - 0.5) * 0.1, 0.012, 0.14, y + 0.7, y + 0.71, (rnd() - 0.5) * 0.8) }
    // the bag on its hook at the aisle end (his is there too: he carries nothing in the street)
    if (mine || rnd() < 0.8) at(mine ? '#6b4a32' : BAGS[Math.floor(rnd() * BAGS.length)]!, d.x0 + 0.24, d.z1 + 0.07, 0.3, 0.1, y + 0.3, y + 0.6)
    // on his own lid: this week's sticker, stuck where the teacher will see it on Monday
    if (mine) { at(cream, d.x0 + 0.1, d.z1 - 0.12, 0.07, 0.055, y + 0.7, y + 0.703, 0.2); at(club, d.x0 + 0.1, d.z1 - 0.12, 0.05, 0.035, y + 0.703, y + 0.705, 0.2) } })
  const teacherChair: Bx[] = []
  // the teacher's desk: the register, the apple, the ball she took at the start of the week, the chair
  { const t = p.things.find(b => b.id === 'teacher')!
    bx('#6b4a32', t, y + 0.7, y + 0.76); for (const z of [t.z0, t.z1 - 0.3]) bx('#5e3f29', {x0: t.x0 + 0.03, x1: t.x1 - 0.03, z0: z, z1: z + 0.3}, y, y + 0.7)
    at('#2f3a52', t.x0 + 0.3, t.z0 + 0.45, 0.24, 0.34, y + 0.76, y + 0.79, 0.1); at(cream, t.x0 + 0.3, t.z1 - 0.4, 0.2, 0.28, y + 0.76, y + 0.765, -0.2)
    const apple = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.04, 1)), keep(std('#b33a2e', {roughness: 0.5}))); apple.position.set(t.x0 + 0.45, y + 0.8, t.z0 + 0.95); scene.add(apple)
    const ball = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.11, 1)), keep(std('#d8cdb8', {roughness: 0.85}))); ball.position.set(t.x0 + 0.3, y + 0.11, (t.z0 + t.z1) / 2); scene.add(ball)
    if (c.pilotCity && !c.lite) {
      placeProp(scene, 'ball', {x: ball.position.x, y, z: ball.position.z, h: 0.22, replaces: [ball]}, keep)
      into = teacherChair
    }
    at('#5e3f29', t.x0 - 0.35, (t.z0 + t.z1) / 2, 0.4, 0.42, y + 0.44, y + 0.48); at('#5e3f29', t.x0 - 0.54, (t.z0 + t.z1) / 2, 0.04, 0.42, y + 0.48, y + 0.95); for (const [dx, dz] of [[-0.18, -0.18], [0.16, -0.18], [-0.18, 0.18], [0.16, 0.18]] as const) at('#5e3f29', t.x0 - 0.35 + dx, (t.z0 + t.z1) / 2 + dz, 0.04, 0.04, y, y + 0.44) }
  into = boxes
  // the paper aeroplane that did not make it to the window, the basket by the door with what missed it
  at(cream, C.x0 + 6.1, C.z0 + 2.4, 0.2, 0.07, y + 0.006, y + 0.03, 0.7); at(cream, C.x0 + 6.1, C.z0 + 2.4, 0.07, 0.16, y + 0.03, y + 0.036, 0.7)
  at('#8a6a48', cd.x + 1.3, C.z1 - 0.3, 0.3, 0.3, y, y + 0.34); at(cream, cd.x + 1.02, C.z1 - 0.42, 0.07, 0.07, y, y + 0.06, 0.6); at(cream, cd.x + 1.3, C.z1 - 0.3, 0.2, 0.2, y + 0.34, y + 0.38, 0.4)

  /* all of it at once */
  const mat = keep(std('#ffffff', {roughness: 0.82}))
  const pack = (list: Bx[]) => { const im = new THREE.InstancedMesh(box, mat, list.length)
    list.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, b.c) }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im }
  if (teacherChair.length) {
    const t = p.things.find(b => b.id === 'teacher')!
    placeProp(scene, 'school-chair', {x: t.x0 - 0.35, y, z: (t.z0 + t.z1) / 2,
      face: 'x+', w: 0.42, d: 0.4, h: 0.95, tint: '#5e3f29', tintK: 0.45, replaces: [pack(teacherChair)]}, keep)
  }
  pack(boxes); const ceilM = pack(ceil), hangM = pack(hangs), partM = pack(part)
  // the wall cut down: the same boxes, CUT_WALL high from the floor
  const tall = part.map(b => b.m.clone()), low = part.map(b => { const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), sc = new THREE.Vector3(); b.m.decompose(pos, rot, sc); const h = Math.min(sc.y, CUT_WALL); return new THREE.Matrix4().compose(pos.setY(y + h / 2), rot, sc.setY(h)) })
  let cutNow: SchoolCut = 'off'
  const cut = (how: SchoolCut) => { if (how === cutNow) return; const wasClass = cutNow === 'class'; cutNow = how
    ceilM.visible = how === 'off'
    if (wasClass !== (how === 'class')) { const set = how === 'class' ? low : tall; set.forEach((m, i) => partM.setMatrixAt(i, m)); partM.instanceMatrix.needsUpdate = true
      hangM.visible = how !== 'class'; for (const o of hung) o.visible = how !== 'class' } }

  /* the rooms are lit from inside whatever the hour is in the street */
  const lights: THREE.PointLight[] = []
  const cl = new THREE.PointLight(c.pilotCity ? '#f4f6ff' : '#fff0d6', 30, 13, 1.6); cl.position.set((C.x0 + C.x1) / 2, top - 0.45, (C.z0 + C.z1) / 2); scene.add(cl); lights.push(cl)
  const kl = new THREE.PointLight(c.pilotCity ? '#f4f6ff' : '#fff0d6', 14, 9, 1.6); kl.position.set((K.x0 + K.x1) / 2 - 2, top - 0.45, (K.z0 + K.z1) / 2); scene.add(kl); lights.push(kl)
  let was: boolean | null = null
  const update = (clock: number) => { const day = yardOpen(clock); if (day === was) return; was = day
    glass.color.set(day ? '#c4d6e2' : '#1b222c'); glass.emissive.set(day ? '#a9c4d6' : '#141a22'); glass.emissiveIntensity = day ? 0.5 : 0.15
    careGlass.color.set(day ? '#c4d6e2' : c.pilotCity ? '#e3e8f4' : '#f1e2c8'); careGlass.emissive.set(day ? '#a9c4d6' : c.pilotCity ? '#dbe7ff' : '#ffd9a8'); careGlass.emissiveIntensity = day ? 0.5 : 0.85 }
  update(c.night ? 0 : 12 * 60)
  return {lights, update, cut}
}
