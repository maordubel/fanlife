/**
 * LIFE · the open world — the rest of the neighbourhood in 3D (plan: `lib/life/hood/places/venue.ts`, data: the GOLD
 * bible's 35 rooms). One builder for every place: a front on the side street with a door, a sign and windows, each room
 * behind it with the bible's props standing where the plan put them, the ceiling off and the front cut down while he is
 * inside (the one lens looks in). The squares out of doors (the quiet square, the training pitch) have a low fence and
 * a gap for a gate, grass or stone underfoot, the pitch its white lines. Plain boxes are ONE instanced mesh.
 */
import * as THREE from 'three'
import {surfaceMaterial} from './surfaces'
import {CUT_WALL} from './home'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Rect} from '@/lib/life/hood/places/lens'
import type {VenuePlan, VenueThing} from '@/lib/life/hood/places/venue'

export type VenueCtx = {
  scene: THREE.Scene; plan: VenuePlan; skin: VoxelSkin; lite: boolean; night: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  floor: (kind: 'boards' | 'tiles' | 'concrete', m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
  /** the words over the door (the place's own name) */ sign: string
}
export type VenueDress = {cut(on: boolean, instant?: boolean): void; lights: THREE.PointLight[]}

/** each place's own palette: walls, floor, trim (the club's colour only where a supporter would put it) */
const LOOK: Record<string, {wall: string; floor: string; trim: string; kind: 'boards' | 'tiles' | 'concrete'; warm: boolean}> = {
  cafe: {wall: '#d9c7a6', floor: '#7a5a3c', trim: '#3a2a20', kind: 'boards', warm: true},
  workshop: {wall: '#bfb7a8', floor: '#8a8680', trim: '#4a4f58', kind: 'concrete', warm: false},
  ticket: {wall: '#cfd3d6', floor: '#9a9a96', trim: '#2b2f3a', kind: 'tiles', warm: false},
  office: {wall: '#e6e1d6', floor: '#6b5a48', trim: '#3a3d44', kind: 'boards', warm: true},
  media: {wall: '#dcd6c8', floor: '#5e5a54', trim: '#2b2f3a', kind: 'boards', warm: true},
  station: {wall: '#cbc6bb', floor: '#a49e92', trim: '#3c3f48', kind: 'tiles', warm: false},
  adult_home: {wall: '#e9dfcc', floor: '#8f6c48', trim: '#5e3f29', kind: 'boards', warm: true},
  business: {wall: '#e4e0d8', floor: '#9a948a', trim: '#2b2f3a', kind: 'tiles', warm: false},
  training: {wall: '#d6d2c8', floor: '#8d8b85', trim: '#2b2f3a', kind: 'concrete', warm: false},
  park: {wall: '#8f8a80', floor: '#a49e92', trim: '#4a4f58', kind: 'concrete', warm: false},
  // the three flats (rule life-grown-up): worn and close, plain and kept, new and quiet
  flat_cheap: {wall: '#d8cfbd', floor: '#6f5a46', trim: '#3a2f27', kind: 'boards', warm: true},
  flat_average: {wall: '#e6e0d2', floor: '#8a6c4e', trim: '#4a4038', kind: 'boards', warm: true},
  flat_luxury: {wall: '#f1eee8', floor: '#b9b2a6', trim: '#2b2f3a', kind: 'tiles', warm: false},
}

function signTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160
  const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'
  let size = 104; g.font = `800 ${size}px Oswald, Anton, Impact, sans-serif`
  while (g.measureText(text).width > c.width - 70 && size > 36) { size -= 6; g.font = `800 ${size}px Oswald, Anton, Impact, sans-serif` }
  g.fillText(text.toUpperCase(), c.width / 2, c.height / 2 + 4)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

export function dressVenue(c: VenueCtx): VenueDress {
  const {scene, plan: p, keep, std} = c
  const lk = LOOK[p.id] ?? LOOK.office!
  const club = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p, second = c.banned(c.skin.s) ? '#f3efe6' : c.skin.s
  const y = p.y, T = 0.16, top = y + p.ceiling, H = top + 1.4, d = p.dir, L = p.lot, fz = p.frontZ
  const zr = (a: number, b: number) => ({z0: Math.min(a, b), z1: Math.max(a, b)})

  type Bx = {m: THREE.Matrix4; c: THREE.Color}
  const boxes: Bx[] = [], ceil: Bx[] = [], front: Bx[] = [], q = new THREE.Quaternion(), upV = new THREE.Vector3(0, 1, 0)
  let into = boxes
  const bx = (hex: string, r: Rect, y0: number, y1: number, yaw = 0) => { into.push({m: new THREE.Matrix4().compose(new THREE.Vector3((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2), q.clone().setFromAxisAngle(upV, yaw), new THREE.Vector3(Math.max(0.01, r.x1 - r.x0), Math.max(0.01, y1 - y0), Math.max(0.01, r.z1 - r.z0))), c: new THREE.Color(hex)}) }
  const at = (hex: string, x: number, z: number, w: number, dd: number, y0: number, y1: number, yaw = 0) => bx(hex, {x0: x - w / 2, x1: x + w / 2, z0: z - dd / 2, z1: z + dd / 2}, y0, y1, yaw)
  const box = keep(new THREE.BoxGeometry(1, 1, 1))

  /* the floors, room by room: grass with lines on the pitch, stone in the square, the place's own floor indoors */
  const grass = keep(c.floor('concrete', std('#4f7a3c', {roughness: 0.95}))), stone = keep(c.floor('concrete', std('#a49e92', {roughness: 0.9}))), inner = keep(c.floor(lk.kind, surfaceMaterial(std, lk.kind === 'boards' ? 'parquet' : 'tile-square', lk.floor, {lite: c.lite, repeat: [6, 6], scale: 0.5})))
  for (const r of p.rooms) { const m = new THREE.Mesh(box, r.open ? (p.id === 'park' ? stone : grass) : inner); m.scale.set(r.x1 - r.x0, y, r.z1 - r.z0); m.position.set((r.x0 + r.x1) / 2, y / 2, (r.z0 + r.z1) / 2); m.receiveShadow = true; scene.add(m) }
  const doorstep = new THREE.Mesh(box, stone); doorstep.scale.set(p.door.w + 0.6, y, 1.2); doorstep.position.set(p.door.x, y / 2, fz - d * 0.4); scene.add(doorstep)

  /* the walls of every room; an open square gets a low fence instead, with a gap where the gate is */
  p.rooms.forEach((r, i) => {
    const near = d > 0 ? r.z0 : r.z1, far = d > 0 ? r.z1 : r.z0, first = i === 0
    if (r.open) {
      const h = 1.0, col = '#3a3d44'
      bx(col, {x0: r.x0, x1: r.x0 + 0.06, z0: r.z0, z1: r.z1}, y, y + h); bx(col, {x0: r.x1 - 0.06, x1: r.x1, z0: r.z0, z1: r.z1}, y, y + h); bx(col, {x0: r.x0, x1: r.x1, ...zr(far, far - d * 0.06)}, y, y + h)
      if (first) for (const [a, b] of [[r.x0, p.door.x - p.door.w / 2], [p.door.x + p.door.w / 2, r.x1]] as const) bx(col, {x0: a, x1: b, ...zr(near, near + d * 0.06)}, y, y + h)
      if (r.name === 'Training pitch') { const lw = '#efece4'; const ins = {x0: r.x0 + 1, x1: r.x1 - 1, z0: r.z0 + 1, z1: r.z1 - 1}
        for (const e of [{x0: ins.x0, x1: ins.x1, z0: ins.z0, z1: ins.z0 + 0.08}, {x0: ins.x0, x1: ins.x1, z0: ins.z1 - 0.08, z1: ins.z1}, {x0: ins.x0, x1: ins.x0 + 0.08, z0: ins.z0, z1: ins.z1}, {x0: ins.x1 - 0.08, x1: ins.x1, z0: ins.z0, z1: ins.z1}, {x0: (ins.x0 + ins.x1) / 2 - 0.04, x1: (ins.x0 + ins.x1) / 2 + 0.04, z0: ins.z0, z1: ins.z1}]) bx(lw, e, y + 0.001, y + 0.006) }
      return
    }
    // ONE camera (owner, 15.12.2026): every wall of the room comes down while he is inside, so the street's own rig looks in from any side
    into = front
    bx(lk.wall, {x0: r.x0 - T, x1: r.x0, z0: r.z0, z1: r.z1}, y, H); bx(lk.wall, {x0: r.x1, x1: r.x1 + T, z0: r.z0, z1: r.z1}, y, H)
    // the far wall (a doorway in it when another room is behind)
    const behind = p.rooms[i + 1]
    if (behind) for (const [a, b] of [[r.x0, (L.x0 + L.x1) / 2 - 0.8], [(L.x0 + L.x1) / 2 + 0.8, r.x1]] as const) bx(lk.wall, {x0: a, x1: b, ...zr(far, far + d * T)}, y, H)
    else bx(lk.wall, {x0: r.x0 - T, x1: r.x1 + T, ...zr(far, far + d * T)}, y, H)
    into = boxes
    bx(lk.trim, {x0: r.x0, x1: r.x0 + 0.02, z0: r.z0, z1: r.z1}, y, y + 0.12)
    into = ceil; bx('#f1ede4', {x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1}, top, top + 0.08)
    bx('#4a4f58', {x0: r.x0 - 0.3, x1: r.x1 + 0.3, ...zr(near - d * 0.3, far + d * 0.3)}, H, H + 0.2); into = boxes
    if (first) {
      into = front
      for (const [a, b] of [[r.x0 - T, p.door.x - p.door.w / 2], [p.door.x + p.door.w / 2, r.x1 + T]] as const) { bx(lk.wall, {x0: a, x1: b, ...zr(near, near - d * T)}, y, y + 0.9); bx(lk.wall, {x0: a, x1: b, ...zr(near, near - d * T)}, y + 2.4, H) }
      bx(lk.wall, {x0: p.door.x - p.door.w / 2, x1: p.door.x + p.door.w / 2, ...zr(near, near - d * T)}, y + 2.35, H)
      for (const sd of [-1, 1]) bx(lk.trim, {x0: p.door.x + sd * p.door.w / 2 - 0.05, x1: p.door.x + sd * p.door.w / 2 + 0.05, ...zr(near + d * 0.02, near - d * (T + 0.02))}, y, y + 2.4)
      // the windows either side of the door: posts, a sill, the glass behind
      for (const [a, b] of [[r.x0 - T, p.door.x - p.door.w / 2], [p.door.x + p.door.w / 2, r.x1 + T]] as const) { bx(lk.trim, {x0: a, x1: b, ...zr(near - d * T, near - d * (T + 0.1))}, y + 0.86, y + 0.94); for (let x = a + 1.1; x < b - 0.4; x += 1.1) bx(lk.trim, {x0: x - 0.03, x1: x + 0.03, ...zr(near, near - d * T)}, y + 0.9, y + 2.4) }
      into = boxes
    }
  })
  const glass = keep(new THREE.MeshStandardMaterial({color: lk.warm ? '#f1dcb8' : '#cfe0ea', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false, emissive: new THREE.Color(lk.warm ? '#ffcf8a' : '#a9c4d6'), emissiveIntensity: c.night ? 0.6 : 0.15}))
  const r0 = p.rooms[0]!
  if (!r0.open) { const near = d > 0 ? r0.z0 : r0.z1; for (const [a, b] of [[r0.x0, p.door.x - p.door.w / 2], [p.door.x + p.door.w / 2, r0.x1]] as const) { const g = new THREE.Mesh(box, glass); g.scale.set(b - a, 1.46, 0.03); g.position.set((a + b) / 2, y + 1.65, near - d * T / 2); scene.add(g) } }

  /* the sign over the door */
  const sign = new THREE.Mesh(keep(new THREE.PlaneGeometry(Math.min(6, L.x1 - L.x0 - 0.6), 0.85)), keep(new THREE.MeshBasicMaterial({map: keep(signTexture(c.sign, lk.trim, '#f4efe4')), toneMapped: false})))
  sign.position.set(p.door.x, r0.open ? y + 2.1 : y + 2.95, fz - d * 0.2); sign.rotation.y = d > 0 ? Math.PI : 0; scene.add(sign)
  if (r0.open) for (const sd of [-1, 1]) at('#3a3d44', p.door.x + sd * (p.door.w / 2 + 0.05), fz, 0.1, 0.1, y, y + 2.5)

  /* every prop of the bible where the plan stood it */
  const balls: THREE.Vector3[] = []
  const prop = (t: VenueThing) => {
    const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, w = t.x1 - t.x0, dd = t.z1 - t.z0, o = t.id
    const wood = '#6b4a32', dark = '#2b2f3a', paper = '#efe8d8', metal = '#9aa0a6'
    switch (t.shape) {
      case 'table': bx(wood, t, y + 0.7, y + 0.76); for (const [u, v] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]] as const) at(dark, t.x0 + w * u, t.z0 + dd * v, 0.05, 0.05, y, y + 0.7); at(paper, cx, cz, w * 0.4, dd * 0.35, y + 0.76, y + 0.77, 0.2); break
      case 'counter': bx(lk.trim, t, y, y + 1.0); bx('#cfc9bd', {x0: t.x0 - 0.04, x1: t.x1 + 0.04, z0: t.z0 - 0.04, z1: t.z1 + 0.04}, y + 1.0, y + 1.05); break
      case 'seat': at(wood, cx, cz, 0.42, 0.42, y + 0.42, y + 0.46); at(wood, cx, cz + 0.19, 0.42, 0.04, y + 0.46, y + 0.9); break
      case 'sofa': bx(club, t, y + 0.2, y + 0.45); bx(club, {x0: t.x0, x1: t.x1, z0: t.z1 - 0.18, z1: t.z1}, y + 0.45, y + 0.85); break
      case 'tall': bx(/locker/.test(o) ? '#5a6470' : wood, t, y, y + 1.9); for (const hh of [0.5, 1.0, 1.5]) bx('#3a2a20', {x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1}, y + hh, y + hh + 0.03); break
      case 'bench': bx(wood, t, y + 0.4, y + 0.46); bx(dark, {x0: t.x0 + 0.05, x1: t.x0 + 0.1, z0: t.z0, z1: t.z1}, y, y + 0.4); bx(dark, {x0: t.x1 - 0.1, x1: t.x1 - 0.05, z0: t.z0, z1: t.z1}, y, y + 0.4); break
      case 'wall': { const yaw = t.face, ox = -Math.sin(yaw) * 0.22, oz = -Math.cos(yaw) * 0.22; at(/board|notice|whiteboard|manifest|timetable|price/.test(o) ? '#f4f2ee' : lk.trim, cx + ox, cz + oz, 0.9, 0.04, y + 1.2, y + 1.95, yaw); at(club, cx + ox, cz + oz, 0.9, 0.05, y + 1.9, y + 1.95, yaw); break }
      case 'clock': { const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20)), keep(std('#f4f2ee'))); m.rotation.x = Math.PI / 2; m.rotation.z = t.face; m.position.set(cx - Math.sin(t.face) * 0.2, y + 2.2, cz - Math.cos(t.face) * 0.2); scene.add(m); break }
      case 'small': at(/radio|tv|phone|register|typewriter|drum/.test(o) ? dark : /cloth|pattern|paper|notes|draft|newspaper|contract|ledger|folder|album|clipboard/.test(o) ? paper : /paint|bin|box|bag|basket|tray|crate/.test(o) ? '#8a6a48' : metal, cx, cz, 0.36, 0.3, y + 0.76, y + 0.98); bx(wood, {x0: cx - 0.3, x1: cx + 0.3, z0: cz - 0.25, z1: cz + 0.25}, y, y + 0.76); break
      case 'ball': balls.push(new THREE.Vector3(cx, y + 0.11, cz)); break
      case 'cones': for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(keep(new THREE.ConeGeometry(0.12, 0.3, 10)), keep(std('#e05a1a'))); m.position.set(cx - 0.9 + i * 0.6, y + 0.15, cz); scene.add(m) } break
      case 'goal': for (const sd of [-1, 1]) at('#f4f2ee', cx + sd * w / 2, cz, 0.06, 0.06, y, y + 1.2); at('#f4f2ee', cx, cz, w, 0.06, y + 1.17, y + 1.23); break
      case 'tree': { const tr = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.15, 0.22, 3, 7)), keep(std('#5a4636'))); tr.position.set(cx, y + 1.5, cz); scene.add(tr); const lf = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(1.6, 1)), keep(std('#4c7a3c', {flatShading: true}))); lf.position.set(cx, y + 3.6, cz); scene.add(lf); break }
      case 'fountain': { const f = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.5, 0.55, 0.8, 16)), keep(std('#a49e92'))); f.position.set(cx, y + 0.4, cz); scene.add(f); break }
      case 'path': bx('#cfc9bd', {x0: cx - 0.6, x1: cx + 0.6, z0: Math.min(cz, fz) , z1: Math.max(cz, fz)}, y + 0.001, y + 0.01); break
      case 'window': { const yaw = t.face, g = new THREE.Mesh(box, glass); g.scale.set(1.2, 1.0, 0.03); g.rotation.y = yaw; g.position.set(cx - Math.sin(yaw) * 0.24, y + 1.6, cz - Math.cos(yaw) * 0.24); scene.add(g); break }
      default: break
    }
  }
  for (const t of p.things) prop(t)
  if (balls.length) { const bm = keep(std('#efe8d8', {roughness: 0.8})), bg = keep(new THREE.IcosahedronGeometry(0.11, 1)); for (const b of balls) { const m = new THREE.Mesh(bg, bm); m.position.copy(b); scene.add(m) } }
  void second

  const mat = keep(std('#ffffff', {roughness: 0.8}))
  const pack = (list: Bx[]) => { const im = new THREE.InstancedMesh(box, mat, Math.max(1, list.length)); list.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, b.c) }); im.count = list.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im }
  pack(boxes); const ceilM = pack(ceil), frontM = pack(front); frontM.userData.role = 'cut'; ceilM.userData.role = 'cut'
  const parts = front.map(b => { const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), sc = new THREE.Vector3(); b.m.decompose(pos, rot, sc); return {pos, rot, sc, y0: pos.y - sc.y / 2, h: Math.min(sc.y, CUT_WALL)} })
  // the walls sink as he walks in and rise as he walks out (0.35 s, eased), never a pop (owner, 15.12.2026: "improve the way
  // one enters the other screens"); called every frame, it writes only while it moves
  let cutK = 0, cutAt = 0
  const sinkStep = (on: boolean, instant = false) => { const now = performance.now(), dt = cutAt && !instant ? Math.min(0.1, (now - cutAt) / 1000) : 1; cutAt = now
    const want = on ? 1 : 0; if (cutK === want) return null; cutK = Math.abs(want - cutK) < 0.01 ? want : cutK + Math.sign(want - cutK) * Math.min(Math.abs(want - cutK), dt / 0.35)
    return cutK * cutK * (3 - 2 * cutK) }
  const mm = new THREE.Matrix4(), pv = new THREE.Vector3(), sv = new THREE.Vector3()
  const cut = (on: boolean, instant = false) => { const e = sinkStep(on, instant); if (e === null) return; ceilM.visible = e < 0.5
    parts.forEach((q, i) => { const h = q.sc.y + (q.h - q.sc.y) * e; frontM.setMatrixAt(i, mm.compose(pv.set(q.pos.x, q.y0 + h / 2, q.pos.z), q.rot, sv.set(q.sc.x, h, q.sc.z))) }); frontM.instanceMatrix.needsUpdate = true }
  // lit by the stage's one interior light while he is inside (no light of its own)
  const lights: THREE.PointLight[] = []
  return {cut, lights}
}
