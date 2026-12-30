/**
 * LIFE · the open world — the rest of the neighbourhood in 3D (plan: `lib/life/hood/places/venue.ts`, data: the GOLD
 * bible's 35 rooms). One builder for every place: a front on the side street with a door, a sign and windows, each room
 * behind it with the bible's props standing where the plan put them, the ceiling off and the front cut down while he is
 * inside (the one lens looks in). The squares out of doors (the quiet square, the training pitch) have a low fence and
 * a gap for a gate, grass or stone underfoot, the pitch its white lines. Plain boxes are ONE instanced mesh.
 */
import {still} from './painted'
import {headFont} from '../../type'
import * as THREE from 'three'
import {onSlate} from '@/lib/life/hood/slate'
import {roomCut, type CutRoom} from './roomCut'
import {surfaceMaterial} from './surfaces'
import {CUT_WALL} from './home'
import {wallSkin} from './wallSkin'
import {layFloor, type SetName} from './roomKit'
import {contactShade} from './contact'
import {BIG_ART, FRAME_ART, wallArt, windowView, type WallArt} from './wallArt'
import {rugTexture, type RugKind} from './rug'
import {hangSign, SIGN_WIDE} from './placeSign'
import {SHUTTABLE} from '@/lib/life/hood/homesShown'
import {FRONT, frontGear, type Ink} from './placeFront'
import {ROOM} from './placeWalls'
import {doorFrame} from './placeDoor'
import {hangFront, hangWalls, patternFloor, planOf, type Picture} from './placeSkin'
import {doorSign, homeSign, MATCH_BOARD, venueSigns} from '@/lib/life/hood/places/venueSigns'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {placeProp, type Face, type PropId, type PropPlace} from './props'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Rect} from '@/lib/life/hood/places/lens'
import type {VenuePlan, VenueThing} from '@/lib/life/hood/places/venue'
import {dressOwnFlat} from './ownFlat'
import {ballOf, ballsFor} from './balls'

export type VenueCtx = {
  scene: THREE.Scene; plan: VenuePlan; skin: VoxelSkin; lite: boolean; night: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  floor: (kind: 'boards' | 'tiles' | 'concrete', m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
  /** the words over the door (the place's own name) */ sign: string
  /** the street's year: which balls lie about */ year?: number | null
  /** whose town it is: the boards on its walls (places/venueSigns.ts) */ club?: string | null
}
export type VenueDress = {/** the colours its walls, its front and its door are painted in */ ink: Ink; /** its sign is up (a home's is not, until the story comes to it: hood/homesShown.ts) */ named(shown: boolean): void; cut: CutRoom; lights: THREE.PointLight[]; /** what is outside its windows: the street by day or by night */ outside(dark: boolean): void; /** its front windows, seen from the street: `lit` 0 … 1 (nobody sees a lit pane from inside the room) */ evening(lit: number): void}

/** each place's own palette: walls, floor, trim (the club's colour only where a supporter would put it) */
const LOOK: Record<string, {wall: string; floor: string; trim: string; kind: 'boards' | 'tiles' | 'concrete'; warm: boolean}> = {
  cafe: {wall: '#d9c7a6', floor: '#7a5a3c', trim: '#3a2a20', kind: 'boards', warm: true},
  workshop: {wall: '#bfb7a8', floor: '#8a8680', trim: '#4a4f58', kind: 'tiles', warm: false},
  ticket: {wall: '#cfd3d6', floor: '#9a9a96', trim: '#2b2f3a', kind: 'tiles', warm: false},
  office: {wall: '#e6e1d6', floor: '#6b5a48', trim: '#3a3d44', kind: 'boards', warm: true},
  media: {wall: '#dcd6c8', floor: '#5e5a54', trim: '#2b2f3a', kind: 'boards', warm: true},
  station: {wall: '#cbc6bb', floor: '#a49e92', trim: '#3c3f48', kind: 'tiles', warm: false},
  adult_home: {wall: '#e9dfcc', floor: '#8f6c48', trim: '#5e3f29', kind: 'boards', warm: true},
  business: {wall: '#e4e0d8', floor: '#9a948a', trim: '#2b2f3a', kind: 'tiles', warm: false},
  training: {wall: '#d6d2c8', floor: '#8d8b85', trim: '#2b2f3a', kind: 'tiles', warm: false},
  park: {wall: '#8f8a80', floor: '#a49e92', trim: '#4a4f58', kind: 'concrete', warm: false},
  // the three flats (rule life-grown-up): worn and close, plain and kept, new and quiet
  flat_cheap: {wall: '#d8cfbd', floor: '#6f5a46', trim: '#3a2f27', kind: 'boards', warm: true},
  flat_average: {wall: '#e6e0d2', floor: '#8a6c4e', trim: '#4a4038', kind: 'boards', warm: true},
  tattoo: {wall: '#2f3a3d', floor: '#7d7a74', trim: '#1b1e22', kind: 'tiles', warm: true},
  flat_luxury: {wall: '#f1eee8', floor: '#b9b2a6', trim: '#2b2f3a', kind: 'tiles', warm: false},
}

/** what each place's floor is laid with: Tel Aviv's grey terrazzo tiles, Athens's poured mosaic and its parquet, oak in the new flat */
function floorSet(id: string, club: string | null | undefined): [SetName, string, number] {
  const gr = club === 'panathinaikos' || club === 'aek-athens' || club === 'olympiacos', mosaic: SetName = gr ? 'terrazzo-gr' : 'terrazzo-il'
  switch (id) {
    case 'office': case 'adult_home': return gr || id === 'office' ? ['parquet', '#ffffff', 0.85] : [mosaic, '#dccfc3', 0.6]
    case 'flat_luxury': return ['oak', '#e2d6cd', 0.8]
    case 'media': case 'flat_average': return gr ? ['parquet', '#f4ece6', 0.9] : id === 'media' ? ['oak', '#d8cdc4', 0.95] : [mosaic, '#dccfc3', 0.65]
    case 'workshop': return ['concrete', '#ffffff', 0.9]
    case 'training': return ['tile', '#dfe0e2', 0.6]
    case 'business': return [mosaic, '#e4ddd6', 0.45]
    default: return [mosaic, '#d9d3cc', 0.6]
  }
}

/** a room with its lamp on, as the pane shows it from the street: bright under the ceiling, falling to the sill, never one flat colour */
function roomGlow(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64
  const g = c.getContext('2d')!, v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, '#ffffff'); v.addColorStop(0.35, '#b9b9b9'); v.addColorStop(1, '#4c4c4c'); g.fillStyle = v; g.fillRect(0, 0, 128, 64)
  for (const [x, a] of [[34, 0.75], [96, 0.6]] as const) { const r = g.createRadialGradient(x, 10, 1, x, 10, 30); r.addColorStop(0, `rgba(255,255,255,${a})`); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 64) }
  g.fillStyle = 'rgba(0,0,0,.28)'; for (const [x, w, h] of [[8, 14, 26], [52, 22, 16], [104, 12, 30]] as const) g.fillRect(x, 64 - h, w, h)
  const t = still(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t
}
function plateTexture(n: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d')!
  g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, 96, 64); g.fillStyle = '#23406b'; g.fillRect(4, 4, 88, 56); g.fillStyle = '#f2f0ea'; g.font = headFont(44); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 48, 34)
  const t = still(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

export function dressVenue(c: VenueCtx): VenueDress {
  const {scene, plan: p, keep, std} = c
  // what the place is made of, outside and in (placeFront.ts, placeWalls.ts); the park has neither
  const face = FRONT[p.id as keyof typeof FRONT], room = ROOM[p.id as keyof typeof ROOM], SILL = face?.sill ?? 0.9, HEAD = face?.head ?? 2.4
  const lk = {...(LOOK[p.id] ?? LOOK.office!), ...(face && room ? {wall: face.tone, trim: room.trim} : {})}, words = venueSigns(c.club)
  const panes: THREE.MeshBasicMaterial[] = []
  const club = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p, second = c.banned(c.skin.s) ? '#f3efe6' : c.skin.s
  const y = p.y, T = 0.16, top = y + p.ceiling, H = top + 1.4, d = p.dir, L = p.lot, fz = p.frontZ
  const zr = (a: number, b: number) => ({z0: Math.min(a, b), z1: Math.max(a, b)})

  type Bx = {m: THREE.Matrix4; c: THREE.Color; gone?: boolean; axis?: 'x' | 'z'}
  const boxes: Bx[] = [], ceil: Bx[] = [], front: Bx[] = [], paint: Bx[] = [], q = new THREE.Quaternion(), upV = new THREE.Vector3(0, 1, 0)
  let into = boxes
  const bx = (hex: string, r: Rect, y0: number, y1: number, yaw = 0) => { into.push({m: new THREE.Matrix4().compose(new THREE.Vector3((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2), q.clone().setFromAxisAngle(upV, yaw), new THREE.Vector3(Math.max(0.01, r.x1 - r.x0), Math.max(0.01, y1 - y0), Math.max(0.01, r.z1 - r.z0))), c: new THREE.Color(hex)}) }
  const at = (hex: string, x: number, z: number, w: number, dd: number, y0: number, y1: number, yaw = 0) => bx(hex, {x0: x - w / 2, x1: x + w / 2, z0: z - dd / 2, z1: z + dd / 2}, y0, y1, yaw)
  const box = keep(new THREE.BoxGeometry(1, 1, 1))

  const ink: Ink = {p: club, s: second, gr: c.club === 'panathinaikos' || c.club === 'aek-athens' || c.club === 'olympiacos'}
  /** the pictures that are there only while he is near (placeSkin.ts) */ const skins: Picture[] = []

  /* the floors, room by room: grass with lines on the pitch, stone in the square, the place's own floor indoors */
  const grass = keep(c.floor('concrete', std('#4f7a3c', {roughness: 0.95}))), stone = keep(c.floor('concrete', std('#a49e92', {roughness: 0.9}))), inner = keep(std(lk.floor, {roughness: 0.7}))
  let laid: THREE.MeshStandardMaterial | null = null
  const pattern = patternFloor({id: p.id, ink, lite: c.lite, std, keep}); if (pattern) { skins.push(pattern.pic); laid = pattern.pic.mat }
  for (const r of p.rooms) { const m = new THREE.Mesh(box, r.open ? (p.id === 'park' ? stone : grass) : inner); m.scale.set(r.x1 - r.x0, y, r.z1 - r.z0); m.position.set((r.x0 + r.x1) / 2, y / 2, (r.z0 + r.z1) / 2); m.receiveShadow = true; scene.add(m)
    if (r.open) continue
    // the floor itself: a photographed one in its real metres (a drawn block of parquet was half a metre long, 24.12.2026)
    const g = keep(new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0)), uv = g.getAttribute('uv') as THREE.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (r.x1 - r.x0) / (pattern?.m ?? 1), uv.getY(k) * (r.z1 - r.z0) / (pattern?.m ?? 1))
    const [set, tint, rough] = floorSet(p.id, c.club), floorM = new THREE.Mesh(g, laid ??= layFloor(keep(std(lk.floor, {roughness: 0.7})), set, c.lite, tint, rough))
    floorM.rotation.x = -Math.PI / 2; floorM.position.set((r.x0 + r.x1) / 2, y + 0.004, (r.z0 + r.z1) / 2); floorM.receiveShadow = true; scene.add(floorM) }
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
    // the way through is a doorway: a head over it and its two posts, not a slot to the ceiling
    if (behind) { const dx = (L.x0 + L.x1) / 2; bx(lk.wall, {x0: dx - 0.82, x1: dx + 0.82, ...zr(far, far + d * T)}, y + 2.15, H); into = boxes
      for (const sd of [-1, 1]) bx(lk.trim, {x0: dx + sd * 0.78 - 0.05, x1: dx + sd * 0.78 + 0.05, ...zr(far - d * 0.02, far + d * (T + 0.02))}, y, y + 2.15)
      bx(lk.trim, {x0: dx - 0.83, x1: dx + 0.83, ...zr(far - d * 0.02, far + d * (T + 0.02))}, y + 2.1, y + 2.18); into = front }
    if (!behind) bx(lk.wall, {x0: r.x0 - T, x1: r.x1 + T, ...zr(far, far + d * T)}, y, H)
    into = boxes
    bx(lk.trim, {x0: r.x0, x1: r.x0 + 0.02, z0: r.z0, z1: r.z1}, y, y + 0.12)
    into = ceil; bx('#f1ede4', {x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1}, top, top + 0.08)
    bx(face?.cap ?? '#4a4f58', {x0: r.x0 - 0.3, x1: r.x1 + 0.3, ...zr(near - d * 0.3, far + d * 0.3)}, H, H + 0.2); into = boxes
    if (first) {
      into = front; const from = front.length
      for (const [a, b] of [[r.x0 - T, p.door.x - p.door.w / 2], [p.door.x + p.door.w / 2, r.x1 + T]] as const) { bx(lk.wall, {x0: a, x1: b, ...zr(near, near - d * T)}, y, y + SILL); bx(lk.wall, {x0: a, x1: b, ...zr(near, near - d * T)}, y + HEAD, H) }
      bx(lk.wall, {x0: p.door.x - p.door.w / 2 - 0.02, x1: p.door.x + p.door.w / 2 + 0.02, ...zr(near, near - d * T)}, y + 2.35, H) // (a finger over its neighbours: edge to edge the sun drew a hairline up the wall)
      for (const sd of [-1, 1]) bx((face && doorFrame(p.id)) || lk.trim, {x0: p.door.x + sd * p.door.w / 2 - 0.05, x1: p.door.x + sd * p.door.w / 2 + 0.05, ...zr(near + d * 0.02, near - d * (T + 0.02))}, y, y + 2.4)
      // the windows either side of the door: a place's own frames and sills are its front's (placeFront.ts)
      if (!face) for (const [a, b] of [[r.x0 - T, p.door.x - p.door.w / 2], [p.door.x + p.door.w / 2, r.x1 + T]] as const) { bx(lk.trim, {x0: a, x1: b, ...zr(near - d * T, near - d * (T + 0.1))}, y + 0.86, y + 0.94); for (let x = a + 1.1; x < b - 0.4; x += 1.1) bx(lk.trim, {x0: x - 0.03, x1: x + 0.03, ...zr(near, near - d * T)}, y + 0.9, y + 2.4) }
      for (const b of front.slice(from)) b.axis = 'z'
      into = boxes
    }
  })
  const glass = keep(new THREE.MeshStandardMaterial({color: lk.warm ? '#f1dcb8' : '#cfe0ea', transparent: true, opacity: 0.2, roughness: 0.08, depthWrite: false, emissive: new THREE.Color(lk.warm ? '#ffbd92' : '#ffe2d0'), emissiveMap: keep(roomGlow()), emissiveIntensity: 0.03}))
  const evening = (lit: number) => { glass.opacity = 0.2 + 0.46 * lit; glass.emissiveIntensity = 0.03 + 0.95 * lit }
  const r0 = p.rooms[0]!
  if (!r0.open) { const near = d > 0 ? r0.z0 : r0.z1; for (const [a, b] of [[r0.x0, p.door.x - p.door.w / 2], [p.door.x + p.door.w / 2, r0.x1]] as const) { const g = new THREE.Mesh(box, glass); g.scale.set(b - a, HEAD - SILL, 0.03); g.position.set((a + b) / 2, y + (HEAD + SILL) / 2, near - d * T / 2); scene.add(g) } }

  /* the sign over the door, in the town's own language: each place its own (signArt.ts, placeSign.ts; owner, 24.12.2026). It comes down with the front when he is inside */
  const signWide = Math.min(SIGN_WIDE, 2 * Math.min(p.door.x - L.x0, L.x1 - p.door.x) - 0.1), bladeAt = [1, -1].map(sd => p.door.x + sd * (signWide / 2 + 0.3)).find(x => x > L.x0 + 0.1 && x < L.x1 - 0.1) ?? null
  // (a home the story has not come to yet has none: its board, its lamps and its blade go together, so they are a batch of their own)
  const home = (SHUTTABLE as readonly string[]).includes(p.id), gear: Bx[] = []
  into = home ? gear : r0.open ? boxes : front
  const signFrom = into.length, sign = hangSign({id: p.id, name: doorSign(c.club, p.id, c.sign) ?? homeSign(c.club, p.id, c.sign), ink: {p: club, s: second}, night: c.night, x: p.door.x, y: r0.open ? y + 3 : y + 2.98, z: r0.open ? fz : fz - d * T, dir: d, wide: signWide, blade: bladeAt, keep, box: at})
  for (const b of into.slice(signFrom)) b.axis = 'z'
  into = boxes; scene.add(sign)
  if (r0.open) { for (const sd of [-1, 1]) at('#3a3d44', p.door.x + sd * (signWide / 2 - 0.2), fz, 0.12, 0.12, y, y + 3.44); at('#3a3d44', p.door.x, fz, signWide - 0.28, 0.1, y + 3.36, y + 3.44) }

  /* its front, and what stands off it: an awning, a canopy, a creeper's pots (placeFront.ts) */
  const plan = face && !r0.open ? planOf(p.id, {x0: r0.x0 - T, x1: r0.x1 + T, h: H - y, dir: d, door: p.door}) : null
  const skinWalls: {g: THREE.Object3D; axis: 'x' | 'z'; at: number}[] = []
  if (plan) { const f = hangFront({id: p.id, plan, x0: r0.x0 - T, x1: r0.x1 + T, y, z: fz - d * T, dir: d, ink, lite: c.lite, std, keep}); scene.add(f.mesh); skins.push(f.pic); skinWalls.push({g: f.mesh, axis: 'z', at: fz})
    into = front; const from = front.length; for (const q of frontGear(p.id, plan, ink)) at(q.c, plan.x(q.u), fz - d * (T + q.out + q.deep / 2), q.w, q.deep, y + q.v, y + q.v + q.h); for (const b of front.slice(from)) b.axis = 'z'; into = boxes }
  // a home has a number over its bell from the first day, on an enamel plate; its name comes with the story
  if (home && plan) { const plate = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.22, 0.147)), keep(new THREE.MeshStandardMaterial({map: keep(plateTexture(4 + [...p.id].reduce((s, ch) => s + ch.charCodeAt(0), 0) % 37)), roughness: 0.35})))
    plate.position.set(plan.x(plan.door[0] - 0.13), y + 1.72, fz - d * (T + 0.05)); plate.rotation.y = d > 0 ? Math.PI : 0; scene.add(plate); skinWalls.push({g: plate, axis: 'z', at: fz}) }
  const inWalls = face ? hangWalls({id: p.id, rooms: p.rooms.map((r, i) => ({...r, ...(i === 0 && p.balcony ? {x1: p.balcony.x0, glass: true} : {}), on: i < p.rooms.length - 1})).filter(r => !r.open), front: {z: fz, a: p.door.x - p.door.w / 2, b: p.door.x + p.door.w / 2, sill: SILL, head: HEAD}, y, high: p.ceiling, top: H - y, dir: d, through: (L.x0 + L.x1) / 2, ink, lite: c.lite, std, keep}) : null
  if (inWalls) { skins.push(inWalls.pic); for (const q of inWalls.walls) { scene.add(q.mesh); skinWalls.push({g: q.mesh, axis: q.axis, at: q.at}) } }

  /* the real furniture (CC0, `props.ts`): the boxes drawn since a mark leave the instanced pack when the piece is first drawn */
  const pane = () => { const m = keep(new THREE.MeshBasicMaterial({color: '#ffffff'})); panes.push(m); return m }
  let packed: ((list: Bx[]) => void) | null = null
  const mark = () => boxes.length
  const swap = (m: number, id: PropId, o: Omit<PropPlace, 'replaces' | 'shown'>, end?: number) => { const drawn = boxes.slice(m, end)
    placeProp(scene, id, {shadow: !c.lite, ...o, shown: () => { for (const b of drawn) b.gone = true; packed?.(boxes) }}, keep) }
  const office = p.id === 'office' || p.id === 'ticket' || p.id === 'media' || p.id === 'business' || p.id === 'station'
  /* every prop of the bible where the plan stood it */
  const balls: THREE.Vector3[] = [], hung: THREE.Object3D[] = [], onWall: {g: THREE.Object3D; axis: 'x' | 'z'; at: number}[] = [...(r0.open ? [] : [{g: sign, axis: 'z' as const, at: fz}]), ...skinWalls]
  const prop = (t: VenueThing) => {
    // what the bible calls it ('radio', 'kit basket'): the spot of the same id carries the word, the thing only its number
    const cx = (t.x0 + t.x1) / 2, cz = (t.z0 + t.z1) / 2, w = t.x1 - t.x0, dd = t.z1 - t.z0, o = (p.spots.find(sp => sp.id === t.id)?.object ?? t.id).toLowerCase()
    const wood = '#6b4a32', dark = '#2b2f3a', paper = '#efe8d8', metal = '#9aa0a6'
    switch (t.shape) {
      case 'table': { const m0 = mark(); bx(wood, t, y + 0.7, y + 0.76); bx('#4e3524', {x0: t.x0 + 0.04, x1: t.x1 - 0.04, z0: t.z0 + 0.04, z1: t.z1 - 0.04}, y + 0.64, y + 0.7)  // the apron under the top
        for (const [u, v] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]] as const) at(dark, t.x0 + w * u, t.z0 + dd * v, 0.05, 0.05, y, y + 0.7)
        const m1 = mark()
        // what is on it: the café's checked cloth, a shared tea service; an office's papers, a mug and a pen; a sheet anywhere else
        if(t.id.endsWith('-surface')){
          swap(m0,'office-desk',{x:cx,y,z:cz,face:d>0?'z-':'z+',w,d:dd,h:.78},m1)
          break
        }
        if (p.id === 'cafe') {
          swap(m0,'pub-table',{x:cx,y,z:cz,face:w>=dd?'z+':'x+',w:Math.max(w,dd),d:Math.min(w,dd),h:.76},m1)
          at('#eee2cc',cx,cz,w+.05,dd+.05,y+.76,y+.772)
          for (let k=-3;k<=3;k++) {
            at('#bc7261',cx+w*k/7,cz,w/16,dd,y+.765,y+.776)
            at('#984739',cx,cz+dd*k/7,w,dd/16,y+.77,y+.781)
          }
          if (Math.min(w,dd)>.5) placeProp(scene,'tea-set',{x:cx,z:cz,y:y+.781,w:.36},keep)
        }
        else { at(paper, cx, cz, w * 0.4, dd * 0.35, y + 0.76, y + 0.77, 0.2); at(paper, cx + 0.05, cz + 0.03, w * 0.36, dd * 0.3, y + 0.77, y + 0.775, -0.1); at('#e8e2d6', cx + w * 0.3, cz - dd * 0.25, 0.08, 0.08, y + 0.76, y + 0.86); at(dark, cx - w * 0.05, cz + dd * 0.2, 0.14, 0.012, y + 0.775, y + 0.785, 0.5) }
        // an office's desk is a steel one with drawers; the pens and their pot on it
        if (office) { const f: Face = w >= dd ? 'z+' : 'x+'; swap(m0, 'office-desk', {x: cx, y, z: cz, face: f, w: Math.max(w, dd), d: Math.min(w, dd), h: 0.77}, m1)
          placeProp(scene, 'stationery', {x: cx - (w >= dd ? w * 0.28 : 0), y: y + 0.77, z: cz - (dd > w ? dd * 0.28 : 0), face: f, h: 0.16}, keep)
          placeProp(scene, 'notepads', {x: cx + (f === 'z+' ? Math.max(w, dd) * 0.22 : 0), y: y + 0.775, z: cz + (f === 'x+' ? Math.max(w, dd) * 0.22 : 0), face: f, turn: 0.3, w: 0.2}, keep)
          placeProp(scene, 'stapler', {x: cx - (f === 'z+' ? Math.max(w, dd) * 0.08 : 0), y: y + 0.77, z: cz - (f === 'x+' ? Math.max(w, dd) * 0.08 : 0), face: f, turn: -0.6, w: 0.15}, keep) }
        // the coach's clipboard on the training ground's table
        if (p.id === 'training') placeProp(scene, 'clipboard', {x: cx, y: y + 0.76, z: cz, turn: 0.4, h: 0.02, w: 0.24}, keep)
        break }
      case 'counter': { bx(lk.trim, t, y, y + 1.0); bx('#cfc9bd', {x0: t.x0 - 0.04, x1: t.x1 + 0.04, z0: t.z0 - 0.04, z1: t.z1 + 0.04}, y + 1.0, y + 1.05)
        // on it (CC0, props.ts): the till at one end where anything is sold, the café's bottles and its jug at the other
        const along = w >= dd, len = Math.max(w, dd), end = (u: number) => along ? {x: t.x0 + u, z: cz} : {x: cx, z: t.z0 + u}, f: Face = along ? (d > 0 ? 'z-' : 'z+') : 'x+'
        if (len > 1.0 && !office) placeProp(scene, 'cash-register', {...end(0.35), y: y + 1.05, face: f, w: 0.42, shadow: !c.lite}, keep)
        if (len > 1.8 && (p.id === 'cafe' || /bar|pub/.test(p.id))) { placeProp(scene, 'bottles', {...end(len - 0.35), y: y + 1.05, face: f, w: 0.4}, keep); placeProp(scene, 'metal-jug', {...end(len - 0.85), y: y + 1.05, turn: 1.2, h: 0.24}, keep) }
        break }
      case 'seat': { const m0 = mark(); at(wood, cx, cz, 0.42, 0.42, y + 0.42, y + 0.46); at(wood, cx, cz - (p.id==='cafe' && d<0 ? .19 : -.19), 0.42, 0.04, y + 0.46, y + 0.9); at('#5a3e2a', cx, cz - (p.id==='cafe' && d<0 ? .19 : -.19), 0.36, 0.045, y + 0.66, y + 0.72)
        for (const [u, v] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]] as const) at(dark, cx + u, cz + v, 0.035, 0.035, y, y + 0.42)
        // the café's painted chairs; the white plastic one of the park, the station and the workshop; wood in the rest
        const outdoor = p.id === 'park' || p.id === 'station' || p.id === 'workshop' || p.id === 'training'
        swap(m0, outdoor ? 'monobloc' : 'chair-blue', {x: cx, y, z: cz, face: p.id==='cafe' && d<0 ? 'z+' : 'z-', turn: ((cx * 5.1 + cz * 2.3) % 1 - 0.5) * 0.3, h: outdoor ? 0.86 : 0.92, ...(outdoor ? {} : {tint: p.id === 'cafe' ? '#8a6446' : '#5a4636', tintK: 0.7})}); break }
      case 'sofa': if (/bed/.test(o) && !/sofa/.test(o)) { // a double bed: the frame, the mattress, two pillows, the cover turned back
          bx(wood, t, y, y + 0.32); bx(wood, {x0: t.x0, x1: t.x1, z0: t.z1 - 0.06, z1: t.z1}, y, y + 0.95)
          // the bedding is soft: rounded, in cloth, the cover falling over the sides and turned back at the pillows
          const soft = (hex: string, u: number, v: number, sw: number, sd: number, lo: number, hi: number, r: number, k: 'weave' | 'velour' = 'weave') => { const m = new THREE.Mesh(keep(new RoundedBoxGeometry(sw, hi - lo, sd, 3, Math.min(r, (hi - lo) / 2))), keep(surfaceMaterial(std, k, hex, {lite: c.lite, repeat: [sw * 2, sd * 2], scale: 0.35}))); m.position.set(u, y + (lo + hi) / 2, v); m.receiveShadow = true; m.castShadow = !c.lite; scene.add(m); return m }
          const cover = p.id === 'flat_luxury' ? '#5d6460' : p.id === 'flat_cheap' ? '#7a5a4a' : '#6f5a7a', fold = '#' + new THREE.Color(cover).lerp(new THREE.Color('#f6f2ea'), 0.72).getHexString()
          soft('#ece6d8', cx, cz - 0.02, w - 0.06, dd - 0.1, 0.3, 0.5, 0.07)
          soft(cover, cx, cz - 0.3, w + 0.04, dd - 0.6, 0.24, 0.56, 0.08, 'velour'); soft(fold, cx, t.z1 - 0.66, w + 0.05, 0.24, 0.44, 0.585, 0.05)
          for (const k of [0.27, 0.73]) { const pl = soft('#f6f2ea', t.x0 + w * k, t.z1 - 0.27, w * 0.4, 0.36, 0.5, 0.66, 0.08); pl.rotation.x = -0.22; pl.rotation.y = k < 0.5 ? 0.05 : -0.04 }
          break }
        // (drawn in the leather's own brown, a hand inside its shape: until the real one arrives it is a dark sofa, not a red box)
        { const m0 = mark(), hide = '#33261f'; bx(hide, t, y + 0.12, y + 0.42); bx(hide, {x0: t.x0 + 0.06, x1: t.x1 - 0.06, z0: t.z1 - 0.2, z1: t.z1}, y + 0.42, y + 0.74); for (const sx of [t.x0, t.x1 - 0.14]) bx(hide, {x0: sx, x1: sx + 0.14, z0: t.z0, z1: t.z1}, y + 0.42, y + 0.62)
        // seat cushions a shade paler, worn in the middle, and the dark feet under it
        const n = Math.max(2, Math.round(w / 0.62)), cw = (w - 0.32) / n; for (let k = 0; k < n; k++) bx('#' + new THREE.Color(hide).lerp(new THREE.Color('#f4efe4'), 0.05 + (k % 2) * 0.02).getHexString(), {x0: t.x0 + 0.16 + k * cw + 0.01, x1: t.x0 + 0.16 + (k + 1) * cw - 0.01, z0: t.z0 + 0.04, z1: t.z1 - 0.2}, y + 0.42, y + 0.5)
        for (const [u, v] of [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.95, 0.95]] as const) at(dark, t.x0 + w * u, t.z0 + dd * v, 0.05, 0.05, y, y + 0.12)
        // a buttoned leather sofa, dyed toward the club's colour (its back to the wall at z1, as drawn)
        swap(m0, 'sofa-leather', {x: cx, y, z: cz, face: 'z-', w, d: dd, h: 0.8, tint: club, tintK: 0.45}); break }
      case 'tall': if (/wardrobe/.test(o)) { bx(wood, t, y, y + 2.0); const mid = cx; bx('#2f2018', {x0: mid - 0.008, x1: mid + 0.008, z0: t.z0 - 0.005, z1: t.z1 + 0.005}, y + 0.06, y + 1.94); for (const sx of [-1, 1]) at('#c4c8cc', mid + sx * 0.07, cz, 0.025, dd + 0.02, y + 0.95, y + 1.12); break }
        else if (/shirt rack/.test(o)) { at(metal, cx, cz, w, 0.03, y + 1.55, y + 1.58); for (const u of [0.02, 0.98]) at(metal, t.x0 + w * u, cz, 0.03, 0.03, y, y + 1.58)
          for (let k = 0; k < 7; k++) at(k % 3 === 2 ? second : club, t.x0 + 0.12 + k * (w - 0.24) / 6, cz, 0.05, 0.42, y + 0.85, y + 1.52); break }
        else if (/stock rack/.test(o)) { for (const hh of [0, 0.62, 1.24]) bx(metal, t, y + hh + 0.04, y + hh + 0.07); for (const u of [0.02, 0.98]) at(metal, t.x0 + w * u, cz, 0.04, dd, y, y + 1.9)
          for (const hh of [0.07, 0.69, 1.31]) for (let k = 0; k < 3; k++) at(['#a8865a', '#8a6a48', '#b99a6c'][(k + Math.round(hh * 10)) % 3]!, t.x0 + 0.2 + k * (w - 0.4) / 2, cz, 0.34, dd * 0.8, y + hh, y + hh + 0.3 + (k % 2) * 0.12); break }
        else if (/^rack$/.test(o)) { for (const hh of [0.4, 1.0, 1.6]) { at(metal, cx, cz, w, 0.03, y + hh, y + hh + 0.03); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.08, 0.08, dd * 0.9, 12)), keep(std(['#7c3b34', '#3f5f6e', '#c78a4a', '#e8dcc0', '#4f6b3c'][(k + Math.round(hh * 3)) % 5]!, {roughness: 1}))); m.rotation.x = Math.PI / 2; m.position.set(t.x0 + 0.15 + k * (w - 0.3) / 4, y + hh + 0.11, cz); scene.add(m) } } break }
        { const locker = /locker/.test(o)
        bx(locker ? '#5a6470' : wood, t, y, y + 1.9)
        if (locker) { const n = Math.max(1, Math.round(w / 0.4)), lw = w / n  // a row of doors: the seam, three vents and a handle each, a number plate
          for (let k = 0; k < n; k++) { const x0 = t.x0 + k * lw; bx('#3c434c', {x0: x0 + lw - 0.01, x1: x0 + lw + 0.005, z0: t.z0 - 0.005, z1: t.z1 + 0.005}, y + 0.05, y + 1.85)
            for (let v = 0; v < 3; v++) bx('#2b3038', {x0: x0 + 0.08, x1: x0 + lw - 0.08, z0: t.z0 - 0.006, z1: t.z1 + 0.006}, y + 1.6 + v * 0.06, y + 1.62 + v * 0.06)
            bx('#c4c8cc', {x0: x0 + lw - 0.08, x1: x0 + lw - 0.05, z0: t.z0 - 0.01, z1: t.z1 + 0.01}, y + 0.95, y + 1.1); bx('#e9e4d8', {x0: x0 + 0.12, x1: x0 + lw - 0.12, z0: t.z0 - 0.008, z1: t.z1 + 0.008}, y + 1.45, y + 1.5) } }
        else { for (const hh of [0.5, 1.0, 1.5]) bx('#3a2a20', {x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1}, y + hh, y + hh + 0.03)
          // what the shelves hold: files and books in their muddle, a box, a trophy on the top shelf
          for (const hh of [0.53, 1.03]) { let x = t.x0 + 0.05; let k = 0; while (x < t.x1 - 0.1) { const bw = 0.05 + ((k * 7) % 5) * 0.015; bx(['#7c3b34', '#2f3a5a', '#e8e2d6', '#4f6b3c', '#8a6a48'][k % 5]!, {x0: x, x1: x + bw, z0: t.z0 + 0.03, z1: t.z1 - 0.03}, y + hh, y + hh + 0.26 + (k % 3) * 0.04); x += bw + 0.008; k++ } }
          at('#b4b8bc', cx, cz, 0.12, 0.12, y + 1.53, y + 1.78) } break }
      case 'bench': if (p.id === 'tattoo') { // the artist's couch: a steel foot, black leather, the back half raised, and an arm rest swung out
          const hide = '#1e2125', steel = '#9aa0a6', x0 = cx - 0.85; at(steel, cx, cz, 0.6, 0.46, y, y + 0.05); at(steel, cx, cz, 0.12, 0.12, y + 0.05, y + 0.5); at('#33383e', cx, cz, 1.5, 0.4, y + 0.46, y + 0.52)
          for (const [u, wide, lift, tip] of [[1.22, 0.96, 0.6, 0], [0.4, 0.8, 0.78, -0.5]] as const) { const m = new THREE.Mesh(keep(new RoundedBoxGeometry(wide, 0.13, 0.58, 3, 0.05)), keep(std(hide, {roughness: 0.46}))); m.position.set(x0 + u, y + lift, cz); m.rotation.z = tip; m.castShadow = !c.lite; scene.add(m) }
          { const m = new THREE.Mesh(keep(new RoundedBoxGeometry(0.5, 0.09, 0.2, 3, 0.04)), keep(std(hide, {roughness: 0.46}))); m.position.set(cx + 0.1, y + 0.8, cz - d * 0.42); scene.add(m); at(steel, cx + 0.1, cz - d * 0.42, 0.04, 0.04, y, y + 0.76) }
          at('#f2f0ea', x0 + 1.3, cz, 0.5, 0.5, y + 0.665, y + 0.675); break }
        { const m0 = mark(), f: Face = w >= dd ? 'z+' : 'x+'
        bx(wood, t, y + 0.4, y + 0.46); bx(dark, {x0: t.x0 + 0.05, x1: t.x0 + 0.1, z0: t.z0, z1: t.z1}, y, y + 0.4); bx(dark, {x0: t.x1 - 0.1, x1: t.x1 - 0.05, z0: t.z0, z1: t.z1}, y, y + 0.4)
        swap(m0, 'bench', {x: cx, y, z: cz, face: f, w: Math.max(w, dd), d: Math.min(w, dd) + 0.05, h: 0.62, tint: wood, tintK: 0.4}); break }
      case 'wall': { const yaw = t.face, ox = -Math.sin(yaw) * 0.22, oz = -Math.cos(yaw) * 0.22, X = cx + ox, Z = cz + oz, nx = -Math.sin(yaw) * 0.01, nz = -Math.cos(yaw) * 0.01
        if (/tactics/.test(o)) { at('#2f5a3a', X, Z, 1.1, 0.04, y + 1.1, y + 1.85, yaw); at('#e9e4d8', X + nx, Z + nz, 1.0, 0.03, y + 1.47, y + 1.48, yaw); for (let k = 0; k < 6; k++) at(k < 3 ? club : '#2f3a5a', X + nx * 2 + Math.cos(yaw) * (-0.35 + k * 0.14), Z + nz * 2 - Math.sin(yaw) * (-0.35 + k * 0.14), 0.05, 0.03, y + 1.25 + (k % 2) * 0.35, y + 1.3 + (k % 2) * 0.35, yaw); break }
        if (/photo|frame/.test(o)) { const m0 = mark(); at('#3a2a20', X, Z, 0.5, 0.04, y + 1.35, y + 1.75, yaw); at('#c9b89a', X + nx, Z + nz, 0.42, 0.03, y + 1.39, y + 1.71, yaw); if (typeof document !== 'undefined') picture(FRAME_ART[(pics++) % 4]!, 0.38, 0.28, X + nx * 3.4, y + 1.55, Z + nz * 3.4, yaw + Math.PI)
          // (the drawn frame's photo stays, in front: the real frame is the moulding round it)
          swap(m0, 'frame-hanging', {x: X - Math.sin(yaw) * 0.01, y: y + 1.3, z: Z - Math.cos(yaw) * 0.01, turn: yaw + Math.PI, w: 0.56, h: 0.5}, m0 + 1); break }
        if (/flash/.test(o)) break // (the board itself is the big piece on this wall: wallArt.ts)
        if (/calendar/.test(o)) { at('#f4f2ee', X, Z, 0.36, 0.02, y + 1.2, y + 1.7, yaw); at(club, X + nx, Z + nz, 0.36, 0.02, y + 1.55, y + 1.7, yaw); for (let k = 0; k < 4; k++) at('#9a948a', X + nx, Z + nz, 0.3, 0.015, y + 1.26 + k * 0.065, y + 1.27 + k * 0.065, yaw); break }
        at(/board|notice|whiteboard|manifest|timetable|price/.test(o) ? '#f4f2ee' : lk.trim, X, Z, 0.9, 0.04, y + 1.2, y + 1.95, yaw); at(club, X, Z, 0.9, 0.05, y + 1.9, y + 1.95, yaw)
        for (let k = 0; k < 4; k++) at('#8a857c', X + nx, Z + nz, 0.6 - (k % 2) * 0.2, 0.02, y + 1.35 + k * 0.12, y + 1.37 + k * 0.12, yaw)  // lines of writing, never words
        break }
      case 'clock': { const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20)), keep(std('#f4f2ee'))); m.rotation.x = Math.PI / 2; m.rotation.z = t.face; m.position.set(cx - Math.sin(t.face) * 0.2, y + 2.2, cz - Math.cos(t.face) * 0.2); scene.add(m)
        // a real clock face in place of the plain disc
        placeProp(scene, 'clock', {x: cx - Math.sin(t.face) * 0.2, y: y + 2.02, z: cz - Math.cos(t.face) * 0.2, turn: t.face + Math.PI, h: 0.36, replaces: [m]}, keep); break }
      case 'small': { const floorThing = /bin|bag|box|basket|rail|lamp|bib|crate/.test(o)
        if (floorThing) {
          if (/bin/.test(o)) { const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.18, 0.15, 0.45, 14, 1, true)), keep(std('#4a4f58', {side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4}))); m.position.set(cx, y + 0.225, cz); scene.add(m)
            placeProp(scene, 'trash-can', {x: cx, y, z: cz, turn: cx * 2.3, h: 0.5, replaces: [m]}, keep) }
          else if (/bag/.test(o)) { const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.17, 0.17, 0.58, 12)), keep(std('#3b4250', {roughness: 0.85}))); m.rotation.z = Math.PI / 2; m.position.set(cx, y + 0.17, cz); scene.add(m); at('#2b2f3a', cx, cz, 0.3, 0.03, y + 0.34, y + 0.4) }
          else if (/basket/.test(o)) { at('#8a6a48', cx, cz, 0.6, 0.42, y, y + 0.38); for (let k = 0; k < 3; k++) at(k === 1 ? second : club, cx - 0.18 + k * 0.18, cz, 0.16, 0.34, y + 0.36, y + 0.46) }
          else if (/bib/.test(o)) { for (let k = 0; k < 4; k++) at('#e05a1a', cx + (k % 2) * 0.08, cz + k * 0.03, 0.42, 0.36, y + k * 0.015, y + k * 0.015 + 0.012, k * 0.3) }
          else if (/rail/.test(o)) { for (const u of [-0.5, 0.5]) { at('#b4b8bc', cx + u, cz, 0.06, 0.06, y, y + 0.95); at('#2b2f3a', cx + u, cz, 0.28, 0.28, y, y + 0.03) } at('#7a2a2a', cx, cz, 1.0, 0.03, y + 0.82, y + 0.86) }
          else if (/lamp/.test(o)) { at('#2b2f3a', cx, cz, 0.3, 0.3, y, y + 0.03); at('#b4b8bc', cx, cz, 0.03, 0.03, y, y + 1.45); const sh = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 16, 1, true)), keep(std('#ece6da', {side: THREE.DoubleSide, emissive: new THREE.Color('#ffb991'), emissiveIntensity: 0.6}))); sh.position.set(cx, y + 1.5, cz); scene.add(sh) }
          else { const m0 = mark(); at('#a8865a', cx, cz, 0.5, 0.4, y, y + 0.38); at('#8a6a48', cx, cz, 0.52, 0.02, y + 0.37, y + 0.39)
            // a crate of the place's stock, or a taped box; a second one stacked on it now and then
            const kind = /crate/.test(o) ? 'crate' : 'box'; swap(m0, kind, {x: cx, y, z: cz, turn: (cx * 3.7) % 0.6 - 0.3, h: kind === 'crate' ? 0.25 : 0.36, ...(kind === 'crate' ? {tint: '#5a6a72', tintK: 0.6} : {})})
            if ((Math.round(cx * 10 + cz * 7) & 1) === 0) placeProp(scene, kind, {x: cx + 0.03, y: y + (kind === 'crate' ? 0.25 : 0.36), z: cz - 0.02, turn: 0.4, h: kind === 'crate' ? 0.25 : 0.3, ...(kind === 'crate' ? {tint: '#5a6a72', tintK: 0.6} : {})}, keep) }
          break }
        // Keep the story props on their shared surface instead of spawning a side table per paper.
        if (p.id==='ticket' && (o==='tray'||o==='ticket')) {
          at('#594a40',cx,cz,.49,.32,y+1.02,y+1.1)
          at(o==='tray'?metal:paper,cx,cz,.31,.21,y+1.1,y+1.13)
          at(o==='tray'?dark:club,cx,cz,.26,o==='tray' ? .16 : .035,y+1.13,y+1.14)
          break
        }
        const deskItem=(p.id==='office' && /ledger|phone|contract/.test(o)) || (p.id==='media' && /radio|notes|draft/.test(o))
        const onTable=deskItem || (p.id==='cafe' && o==='newspaper') || (p.id==='workshop' && /cloth|pattern/.test(o))
        const onBar=(p.id==='cafe' && o==='radio') || (p.id==='business' && o==='ledger')
        if(!onTable && !onBar){
        const s0 = mark()
        bx(wood, {x0: cx - 0.3, x1: cx + 0.3, z0: cz - 0.25, z1: cz + 0.25}, y, y + 0.76); bx('#4e3524', {x0: cx - 0.28, x1: cx + 0.28, z0: cz - 0.23, z1: cz + 0.23}, y + 0.3, y + 0.33)  // the stand it sits on, a shelf under
        // the stand is a real piece: a painted night table at home and in the café, a two-shelf side table where people work
        { const homely = p.id === 'cafe' || p.id === 'adult_home' || p.id.startsWith('flat_')
          swap(s0, homely ? 'nightstand' : 'side-table', {x: cx, y, z: cz, face: 'z-', w: 0.6, d: 0.5, h: 0.76, tint: homely ? '#6b4a32' : '#8a6446', tintK: homely ? 0.3 : 0.25}) }
        }
        const ty = y + (onBar ? 1.05 : onTable ? .782 : .76)
        if (/screen/.test(o)) { at('#1c1d20', cx, cz, 0.56, 0.05, ty, ty + 0.36); at('#25384a', cx, cz + 0.03, 0.5, 0.01, ty + 0.03, ty + 0.33); break }
        if (/kettle/.test(o)) { const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.08, 0.1, 0.22, 14)), keep(std(p.id === 'flat_luxury' ? '#c4c8cc' : '#e8e2d6', {roughness: 0.3, metalness: p.id === 'flat_luxury' ? 0.8 : 0}))); m.position.set(cx, ty + 0.11, cz); scene.add(m); break }
        if (/ledger|album|rent book|folder|contract|notes|draft|newspaper|pattern|cloth|ticket|tray|clips|poster/.test(o)) { // paper things: books and sheets in a pile, a pen, a cup; the newspaper folded
          const col = /album/.test(o) ? '#6b2f2a' : /ledger|rent book/.test(o) ? '#3f4f3c' : /folder/.test(o) ? '#4a5f7a' : /cloth/.test(o) ? '#7c3b34' : /poster/.test(o) ? club : paper
          for (let k = 0; k < 3; k++) at(k === 0 ? col : paper, cx + k * 0.02, cz - k * 0.015, 0.32, 0.24, ty + k * 0.03, ty + k * 0.03 + 0.028, k * 0.15)
          if (/tray|clips|ticket/.test(o)) at('#8a857c', cx + 0.14, cz + 0.08, 0.12, 0.08, ty, ty + 0.05)
          at('#e8e2d6', cx - 0.16, cz + 0.1, 0.07, 0.07, ty, ty + 0.09); break }
        if (/tv/.test(o)) { const start=mark(); at('#2a2b2e', cx, cz, 0.46, 0.38, ty, ty + 0.38); at('#3a5068', cx, cz - d*.19, 0.38, 0.01, ty + 0.05, ty + 0.33); swap(start,'tv-crt',{x:cx,y:ty,z:cz,face:d>0?'z-':'z+',w:.49}) }
        else if (/radio/.test(o)) { at('#3a2f28', cx, cz, 0.36, 0.16, ty, ty + 0.2); at('#b9a27c', cx - 0.06, cz + 0.08, 0.18, 0.005, ty + 0.04, ty + 0.16); at('#e9e4d8', cx + 0.11, cz + 0.08, 0.04, 0.01, ty + 0.08, ty + 0.12) }
        else if (/phone/.test(o)) { at('#2b2a2a', cx, cz, 0.2, 0.18, ty, ty + 0.08); at('#2b2a2a', cx - 0.06, cz, 0.06, 0.2, ty + 0.08, ty + 0.12) }
        else if (/typewriter/.test(o)) { at('#3c3f44', cx, cz, 0.4, 0.3, ty, ty + 0.1); at('#3c3f44', cx, cz - 0.08, 0.42, 0.08, ty + 0.1, ty + 0.18); at(paper, cx, cz - 0.1, 0.22, 0.02, ty + 0.18, ty + 0.36) }
        else if (/register/.test(o)) { at('#4a4d52', cx, cz, 0.36, 0.3, ty, ty + 0.14); at('#4a4d52', cx, cz - 0.08, 0.3, 0.12, ty + 0.14, ty + 0.3); at('#9fd3a8', cx, cz - 0.02, 0.18, 0.01, ty + 0.22, ty + 0.28) }
        else if (/drum/.test(o)) { const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 16)), keep(std(club, {roughness: 0.6}))); m.position.set(cx, ty + 0.14, cz); scene.add(m) }
        else at(/cloth|pattern|paper|notes|draft|newspaper|contract|ledger|folder|album|clipboard/.test(o) ? paper : /paint|bin|box|bag|basket|tray|crate/.test(o) ? '#8a6a48' : metal, cx, cz, 0.36, 0.3, ty, ty + 0.22)
        break }
      case 'ball': balls.push(new THREE.Vector3(cx, y + 0.11, cz)); break
      case 'cones': for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(keep(new THREE.ConeGeometry(0.12, 0.3, 10)), keep(std('#e05a1a'))); m.position.set(cx - 0.9 + i * 0.6, y + 0.15, cz); scene.add(m) } break
      case 'goal': for (const sd of [-1, 1]) at('#f4f2ee', cx + sd * w / 2, cz, 0.06, 0.06, y, y + 1.2); at('#f4f2ee', cx, cz, w, 0.06, y + 1.17, y + 1.23); break
      case 'tree': { const tr = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.15, 0.22, 3, 7)), keep(std('#5a4636'))); tr.position.set(cx, y + 1.5, cz); scene.add(tr); const lf = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(1.6, 1)), keep(std('#4c7a3c', {flatShading: true}))); lf.position.set(cx, y + 3.6, cz); scene.add(lf); break }
      case 'fountain': { const f = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.5, 0.55, 0.8, 16)), keep(std('#a49e92'))); f.position.set(cx, y + 0.4, cz); scene.add(f); break }
      case 'path': bx('#cfc9bd', {x0: cx - 0.6, x1: cx + 0.6, z0: Math.min(cz, fz) , z1: Math.max(cz, fz)}, y + 0.001, y + 0.01); break
      case 'window': { const yaw = t.face
        const ticket = p.id === 'ticket'
        if (ticket) {
          // A brass grille with a hand-through and two ticket books on the counter.
          const pane = (color:string,u:number,out:number,width:number,depth:number,low:number,high:number) =>
            at(color,cx+Math.cos(yaw)*u-Math.sin(yaw)*out,cz-Math.sin(yaw)*u-Math.cos(yaw)*out,width,depth,y+low,y+high,yaw)
          pane('#49352b',0,.34,1.34,.32,1.02,1.1)
          for (let k=-5;k<=5;k++) pane('#846b54',k*.11,.27,.018,.024,Math.abs(k)<2?1.32:1.1,2.1)
          pane('#846b54',0,.27,.35,.03,1.30,1.33)
          for (const side of [-1,1]) {
            pane('#efe1c9',side*.35,.39,.22,.13,1.1,1.145)
            pane(side<0?club:'#37566b',side*.35,.39,.22,.03,1.145,1.156)
          }
        }
        if (!ticket && typeof document !== 'undefined') { // a home's window: the street's light behind a sash, a sill, two curtains
          const X = (u: number, out: number) => cx + Math.cos(yaw) * u - Math.sin(yaw) * out, Z = (u: number, out: number) => cz - Math.sin(yaw) * u - Math.cos(yaw) * out
          const v = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.3, 1.15)), pane()); v.position.set(X(0, 0.2), y + 1.62, Z(0, 0.2)); v.rotation.y = yaw + Math.PI; scene.add(v)
          for (const u of [-0.67, 0, 0.67]) at('#efeae0', X(u, 0.19), Z(u, 0.19), u ? 0.07 : 0.045, 0.05, y + 1.02, y + 2.23, yaw)
          at('#efeae0', X(0, 0.19), Z(0, 0.19), 1.41, 0.05, y + 2.18, y + 2.25, yaw); at('#efeae0', X(0, 0.15), Z(0, 0.15), 1.5, 0.16, y + 1.0, y + 1.05, yaw)
          const cloth = p.id === 'flat_luxury' ? '#d8d2c6' : p.id === 'flat_cheap' ? '#b98f74' : '#8fa9b5'
          for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) at(k % 2 ? cloth : '#' + new THREE.Color(cloth).multiplyScalar(0.86).getHexString(), X(sd * (0.62 + k * 0.085), 0.12 - (k % 2) * 0.03), Z(sd * (0.62 + k * 0.085), 0.12 - (k % 2) * 0.03), 0.09, 0.05, y + 0.75, y + 2.36, yaw)
          at('#6b4a32', X(0, 0.11), Z(0, 0.11), 2.0, 0.035, y + 2.36, y + 2.4, yaw); break }
        const g = new THREE.Mesh(box, glass); g.scale.set(1.2, ticket ? .78 : 1, 0.03); g.rotation.y = yaw; g.position.set(cx - Math.sin(yaw) * 0.24, y + (ticket ? 1.71 : 1.6), cz - Math.cos(yaw) * 0.24); scene.add(g); break }
      default: break
    }
  }
  let pics = p.id.length
  const arts = new Map<WallArt, THREE.Material>()
  const picture = (art: WallArt, w: number, h: number, px: number, py: number, pz: number, yaw: number) => {
    if (!arts.has(art)) arts.set(art, keep(std('#ffffff', {map: keep(wallArt(art, club, second, p.id.length)), roughness: 0.7})))
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), arts.get(art)!); m.position.set(px, py, pz); m.rotation.y = yaw; scene.add(m); return m
  }
  // (a flat furnished as a home draws its own first room, the story's things in it too: ownFlat.ts)
  const own = p.balcony && typeof document !== 'undefined' ? dressOwnFlat({scene, plan: p, gr: ink.gr, lite: c.lite, night: c.night, club, second, keep, std}) : null, ownRoom = own ? p.rooms[0]!.name : null
  if (own) { skins.push(own.pic); onWall.push(...own.walls) }
  for (const t of p.things) if (!ownRoom || p.spots.find(q => q.id === t.id)?.room !== ownRoom) prop(t)
  /* what the room is lived in with (places/venueDress.ts) */
  for (const q of p.dress) {
    const g = placeProp(scene, q.prop as PropId, {x: q.x, y: y + (q.y ?? 0), z: q.z, face: q.face, turn: q.turn, w: q.w, d: q.d, h: q.h, tint: q.tint, tintK: q.tintK, shadow: !c.lite && !q.hung && !q.y}, keep)
    if (q.wall) onWall.push({g, ...q.wall}); else if (q.hung) hung.push(g)
    // a picture in the frame: it was a black pane
    if (q.wall && /^frame-/.test(q.prop) && typeof document !== 'undefined') {
      const h = (q.h ?? 0.5), w = h * (q.prop === 'frame-fancy' ? 1.3 : 1.5), yaw = q.face === 'x+' ? Math.PI / 2 : q.face === 'x-' ? -Math.PI / 2 : q.face === 'z+' ? 0 : Math.PI
      onWall.push({g: picture(FRAME_ART[pics++ % FRAME_ART.length]!, w * 0.78, h * 0.72, q.x + Math.sin(yaw) * 0.04, y + (q.y ?? 0) + h / 2, q.z + Math.cos(yaw) * 0.04, yaw), ...q.wall})
    }
  }
  // the wall he faces as he comes in carries one large thing of the place's own
  for (const rm of p.rooms) { const b = BIG_ART[`${p.id}/${rm.name}`]; if (!b || rm.open || rm.name === ownRoom || typeof document === 'undefined') continue
    const wz = d > 0 ? rm.z1 : rm.z0, g = new THREE.Group(), bar = keep(std(b.frame, {roughness: 0.6})), m = new THREE.Mesh(box, bar)
    m.scale.set(b.w + 0.08, b.h + 0.08, 0.035); m.position.set(rm.x0 + b.u, y + b.y, wz - d * 0.03); g.add(m); scene.add(g)
    g.add(picture(b.art, b.w, b.h, rm.x0 + b.u, y + b.y, wz - d * 0.052, d > 0 ? Math.PI : 0)); onWall.push({g, axis: 'z', at: wz}) }

  // A full-width joinery wall. The service shelf joins the two loose trays at the box office.
  if(p.id==='cafe'||p.id==='ticket'){
    const room=p.rooms[0]!, back=d>0?room.z1:room.z0, x=(room.x0+room.x1)*.5
    const panel=(col:string,u:number,out:number,width:number,depth:number,lo:number,hi:number)=>
      at(col,x+u,back-d*out,width,depth,y+lo,y+hi)
    const board=(u:number,h:number,w:number,height:number,lines:readonly string[],bg:string,fg:string,live=false)=>{
      const cv=document.createElement('canvas');cv.width=512;cv.height=256
      const g=cv.getContext('2d')!
      const draw=(rows:readonly string[])=>{
      g.fillStyle=bg;g.fillRect(0,0,512,256);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(10,10,492,236)
      g.textAlign='center';g.fillStyle=fg;g.direction=/[\u0590-\u05ff]/.test(rows.join(''))?'rtl':'ltr'
      rows.forEach((s,i)=>{g.font=i?headFont(33):headFont(55);g.fillText(s,256,rows.length===1?145:75+i*62,466)})}
      draw(lines)
      const tex=keep(new THREE.CanvasTexture(cv));tex.colorSpace=THREE.SRGBColorSpace
      // the café's own board carries the table's score once there is one (hood/slate.ts)
      if(live)keep({dispose:onSlate(rows=>{draw(rows.length?rows:lines);tex.needsUpdate=true})})
      const m=new THREE.Mesh(keep(new THREE.PlaneGeometry(w,height)),keep(std('#ffffff',{map:tex,roughness:.86})))
      m.position.set(x+u,y+h,back-d*.095);m.rotation.y=d>0?Math.PI:0;scene.add(m)
      panel('#503c30',u,.043,w+.07,.084,h-height/2-.035,h+height/2+.035)
    }
    if(p.id==='ticket'){
      panel('#423b37',0,.19,2.1,.37,.09,1.04)
      panel('#807269',0,.365,2.18,.59,1.017,1.098)
      for(const side of [-1,1]) panel('#4d4946',side*.64,.22,.07,.17,1.1,2.2)
      panel('#584e49',0,.22,1.36,.17,2.1,2.19)
      panel('#273641',0,.11,1.25,.04,1.1,2.12)
      board(0,2.46,1.52,.41,[words.tickets],'#283942','#efe6cf')
      board(1.28,1.68,.94,.62,words.prices,'#314a49','#eee9db')
    }else{
      for(let j=0;j<32;j++)panel(j%2?'#704936':'#78523c',(j-15.5)*.216,.026,.209,.042,.11,1.09)
      panel('#473328',0,.062,6.98,.12,1.09,1.17)
      board(2,2.16,1.73,.98,words.cafe,'#25423b','#f2e7d2',true)
      board(0,2.18,1.86,.41,[words.club??(c.skin.initials||MATCH_BOARD)],club,'#f8f2e3')
      for(const h of [1.38,1.98]){
        panel('#50382b',-2,.135,1.94,.27,h,h+.055)
        for(let i=0;i<8;i++){
          const u=-2.79+i*.226,col=['#415548','#6a372b','#426063','#99684e'][i%4]!,high=h+.22+(i%3)*.035
          panel(col,u,.15,.099,.098,h+.055,high)
          panel(col,u,.15,.046,.048,high,high+.077)
          panel('#e6d7bd',u,.205,.08,.016,h+.09,h+.167)
        }
      }
      // Saucer and espresso cup by the folded paper, clear of the tea service.
      const table=p.things.find(t=>t.shape==='table')
      if(table){
        const u=table.x1-.27,z=(table.z0+table.z1)*.5
        for(const [rad,h,base,col] of [[.096,.014,.781,'#eee9df'],[.052,.085,.795,'#faf6e9'],[.042,.006,.88,'#442d22']] as const){
          const cup=new THREE.Mesh(keep(new THREE.CylinderGeometry(rad,rad*.86,h,14)),keep(std(col,{roughness:.28})))
          cup.position.set(u,y+base+h/2,z);scene.add(cup)
        }
      }
    }
  }

  /* the room itself (dressing, not props: no spot is added): skirting round the walls, a darker painted dado to the
     shoulder, a rug under the middle of a warm room, a plant in its light corner, the lamp hanging over it */
  for (const r of p.rooms) { if (r.open) continue
    const back = d > 0 ? r.z1 : r.z0, e = 0.012, dado = room?.low ?? '#' + new THREE.Color(lk.wall).multiplyScalar(0.86).getHexString(), skirt = room?.trim ?? '#' + new THREE.Color(lk.trim).lerp(new THREE.Color(lk.wall), 0.25).getHexString()
    const runs: Rect[] = [{x0: r.x0, x1: r.x0 + e, z0: r.z0, z1: r.z1}, {x0: r.x1 - e, x1: r.x1, z0: r.z0, z1: r.z1}, ...(p.rooms.indexOf(r) < p.rooms.length - 1 ? [[r.x0, (L.x0 + L.x1) / 2 - 0.83], [(L.x0 + L.x1) / 2 + 0.83, r.x1]] : [[r.x0, r.x1]]).map(([x0, x1]) => ({x0: x0!, x1: x1!, ...zr(back, back - d * e)}))] // (never across the doorway to the next room)
    // (a wall with a picture has its own foot in it: placeWalls.ts)
    if (!inWalls) for (const q of runs) { bx(skirt, q, y, y + 0.1); into = paint; bx(dado, {x0: q.x0 + (q.x0 === r.x0 ? 0.002 : -0.002), x1: q.x1 + (q.x1 === r.x1 ? -0.002 : 0.002), z0: q.z0, z1: q.z1}, y + 0.1, y + 1.1); into = boxes; bx(skirt, q, y + 1.1, y + 1.13) }
    const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2, rw = (r.x1 - r.x0) * 0.36, rd = (r.z1 - r.z0) * 0.3
    // a woven rug in the rooms people sit in; a station, a shop or a changing room keeps its clean floor
    const RUG: Partial<Record<string, [string, string, RugKind]>> = {cafe: ['#23524e', '#b56348', 'diamonds'], media: ['#344454', '#8b9aa6', 'plain'], office: ['#324c42', club, 'plain'], adult_home: ['#803e38', '#b56348', 'diamonds'],
      flat_cheap: ['#755849', '#b77056', 'stripes'], flat_average: ['#385971', '#b56348', 'diamonds'], flat_luxury: ['#aaa095', '#6f6a62', 'plain']}
    const rug = RUG[p.id]
    if (rug && r.name !== ownRoom && typeof document !== 'undefined') {
      const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(rw, rd)), keep(std('#ffffff', {map: keep(rugTexture(rug[2], rug[0], '#e3d3b9', rug[1])), roughness: 0.95})))
      m.rotation.x = -Math.PI / 2; m.position.set(mx, y + 0.012, mz); m.receiveShadow = true; scene.add(m)
    }
    if (/office|media|business/.test(p.id)) { const px = r.x1 - 0.45, pz = d > 0 ? r.z1 - 0.45 : r.z0 + 0.45
      if (!p.things.some(t => px > t.x0 - 0.3 && px < t.x1 + 0.3 && pz > t.z0 - 0.3 && pz < t.z1 + 0.3)) {
        placeProp(scene, 'plant', {x: px, y, z: pz, h: 1.25, shadow: !c.lite}, keep) } }
    if (r.name !== ownRoom && !p.dress.some(q => /lamp|fluorescent|fan/.test(q.prop) && q.side === 'm' && q.x > r.x0 && q.x < r.x1 && q.z > r.z0 && q.z < r.z1)) {
    const lamp = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.26, 0.2, 16, 1, true)), keep(std(lk.warm ? '#d9c7a6' : '#e6e8ea', {side: THREE.DoubleSide, emissive: new THREE.Color(lk.warm ? '#ffcf91' : '#e8f0f6'), emissiveIntensity: 0.5})))
    lamp.position.set(mx, top - 0.55, mz); lamp.userData.role = 'cut'; scene.add(lamp); hung.push(lamp) } }
  { const shut = p.rooms.filter(r => !r.open), shade = contactShade(shut, [...p.things.filter(q => q.h > 0.3 && !/wall|window|door|clock/.test(q.shape)), ...p.dress.flatMap(q => q.rect ? [q.rect] : []), ...p.fitted.filter(q => q.h < 2.3)]
      .filter(q => shut.some(r => q.x0 >= r.x0 - 0.1 && q.x1 <= r.x1 + 0.1 && q.z0 >= r.z0 - 0.1 && q.z1 <= r.z1 + 0.1)), y + 0.016, keep, {gaps: [{x0: p.door.x - p.door.w / 2, x1: p.door.x + p.door.w / 2, z0: fz - 0.5, z1: fz + 0.5},
      ...p.rooms.slice(0, -1).map(r => { const e = d > 0 ? r.z1 : r.z0, dx = (L.x0 + L.x1) / 2; return {x0: dx - 0.8, x1: dx + 0.8, z0: e - 0.4, z1: e + 0.4} })]})
    if (shade) scene.add(shade) }
  if (balls.length) { const all = ballsFor(keep, c.lite); balls.forEach((b, i) => { const m = all.mesh(ballOf(c.year ?? null, 'street', c.sign, i)); m.position.copy(b); m.rotation.set(i * 1.1, i * 2.3, 0.4); m.castShadow = false; scene.add(m) }) }
  void second

  const mat = keep(std('#ffffff', {roughness: 0.8}))
  const plaster = wallSkin(std, keep, c.lite, '#ffffff', {y, top})
  const pack = (list: Bx[], skin = mat) => { const im = new THREE.InstancedMesh(box, skin, Math.max(1, list.length)); list.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, b.c) }); im.count = list.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im }
  const mainM = pack(boxes)
  packed = list => { let i = 0; for (const b of list) { if (b.gone) continue; mainM.setMatrixAt(i, b.m); mainM.setColorAt(i, b.c); i++ } mainM.count = i; mainM.instanceMatrix.needsUpdate = true; if (mainM.instanceColor) mainM.instanceColor.needsUpdate = true }
  if (paint.length) pack(paint, plaster)
  const ceilM = pack(ceil), frontM = pack(front, plaster); frontM.userData.role = 'cut'; ceilM.userData.role = 'cut'
  const gearM = gear.length ? pack(gear) : null
  if (gearM && !r0.open) onWall.push({g: gearM, axis: 'z', at: fz})
  let shown = true
  const fall = roomCut(frontM,[ceilM,...hung],y,CUT_WALL,front.map(b=>b.axis))
  // what hangs on a wall goes with it when the wall is lowered for the lens
  const cut: CutRoom = (inside, instant, eye, player) => {
    fall(inside, instant, eye, player)
    for (const h of onWall) h.g.visible = !inside || (!!eye && !!player && (eye[h.axis] - h.at) * Math.sign(player[h.axis] - h.at) >= 0.23)
    // its pictures are painted as he comes near and let go when he has left; past the glass nobody sees a wall
    if (eye) { const far = Math.hypot(eye.x - p.door.x, eye.z - fz); for (const q of skins) q.near(far); if (inWalls && far > 40) for (const q of inWalls.walls) q.mesh.visible = false }
    if (own && eye) { own.view.near(Math.hypot(eye.x - p.door.x, eye.z - fz)); const high = eye.y ?? y + 1.6; own.view.look({x: eye.x, y: high, z: eye.z}); for (const q of own.over) q.visible = !inside || high < y + 2.35 }
    if (!shown) { sign.visible = false; if (gearM) gearM.visible = false }
  }
  // lit by the stage's one interior light while he is inside (no light of its own)
  const lights: THREE.PointLight[] = []
  // the hour of the street behind the glass, painted once for each half of the day and only where there is a window
  const views: Partial<Record<'day' | 'night', THREE.Texture>> = {}
  let shownDark: boolean | null = null
  const outside = (dark: boolean) => {
    own?.view.hour(dark)
    if (!panes.length || dark === shownDark) return
    shownDark = dark; const k = dark ? 'night' : 'day', map = views[k] ??= keep(windowView(dark))
    for (const m of panes) { m.map = map; m.color.set(dark ? '#c8ccd8' : '#ffffff'); m.needsUpdate = true }
  }
  outside(c.night)
  const named = (on: boolean) => { if (on === shown) return; shown = on; sign.visible = on; if (gearM) gearM.visible = on }
  return {ink, named, cut, lights, outside, evening}
}
