/**
 * LIFE · the open world — the court (plan: `lib/life/hood/places/court.ts`), after the owner's reference: open asphalt
 * among apartment blocks with balconies, white lines painted on it, one tall floodlight mast, cars parked along its
 * edge, a low wall in the club's colour, a palm. Put in order 25.12.2026 (owner): one painted ground (wear, cracks, the
 * game's lines and the faded hoop's), goals with nets under two hoops, a chain-link fence on three sides with our own
 * boards on it, benches, a tap, a bin; and the three invented blocks stand only where no real town does. Boxes are ONE
 * instanced mesh; the fence with the nets is one cut-out sheet.
 */
import * as THREE from 'three'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Rect} from '@/lib/life/hood/places/lens'
import type {CourtPlan} from '@/lib/life/hood/places/court'
import type {OutdoorAd} from '@/lib/life/outdoorAds'
import {hangOutdoor, upright, type Hung} from './outdoorPrint'

export type CourtCtx = {
  scene: THREE.Scene; plan: CourtPlan; skin: VoxelSkin; lite: boolean; night: boolean; /** the coaches' board names Haifa, Jerusalem and Beersheba: only in a town they leave from */ coaches: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  floor: (kind: 'boards' | 'tiles' | 'concrete', m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
  rnd: () => number
  /** a real town stands round it (the district): no blocks of our own are built */ town: boolean
  /** the town's kit has planted its trees */ planted: boolean
  /** the year, for which hand drew the boards */ year: number; /** the boards' red becomes this where red is not the club's */ ink: string | null; alive: () => boolean
}

/** the boards on its far fence, by year: a painter's, then a print shop's (the club's own ink where red is banned) */
export const courtBoards = (year: number, coaches = true): readonly OutdoorAd[] => year < 2000 ? ['sunny-old', 'seeds-old', 'leah-old', coaches ? 'coach-old' : 'fan-old'] : ['leah', 'fan', 'sunny', coaches ? 'coach' : 'seeds']

const PLASTER = ['#d8cfbf', '#cfc4b0', '#c9c1b4', '#d6c8b2'] as const

export function dressCourt(c: CourtCtx): {lights: THREE.PointLight[]; parked: {x: number; z: number; ry: number}[]} {
  const {scene, plan: p, keep, std, rnd} = c, L = p.lot, G = p.lines
  const club = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p
  const boxes: {m: THREE.Matrix4; c: THREE.Color}[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  const bx = (hex: string, r: Rect, y0: number, y1: number, yaw = 0) => { boxes.push({m: new THREE.Matrix4().compose(new THREE.Vector3((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2), q.clone().setFromAxisAngle(up, yaw), new THREE.Vector3(Math.abs(r.x1 - r.x0), y1 - y0, Math.abs(r.z1 - r.z0))), c: new THREE.Color(hex)}) }
  const at = (hex: string, x: number, z: number, w: number, d: number, y0: number, y1: number) => bx(hex, {x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2}, y0, y1)
  const box = keep(new THREE.BoxGeometry(1, 1, 1))

  /* the ground: one painted picture, the asphalt with its wear, patches and cracks, the old hoop lines gone pale and the game's lines over them */
  const W = L.x1 - L.x0, D = L.z1 - L.z0 + 0.1, y = 0.062
  { const map = keep(new THREE.CanvasTexture(groundPicture(p, c.lite ? 48 : 80, club, rnd))); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = c.lite ? 4 : 8
    const side = keep(std('#4b4e55', {roughness: 0.96})), top = keep(std('#ffffff', {map, roughness: 0.95}))
    const slab = new THREE.Mesh(box, side); slab.scale.set(W, 0.12, D); slab.position.set((L.x0 + L.x1) / 2, 0, (L.z0 + L.z1) / 2 - 0.05); scene.add(slab)
    const face = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2)), top); face.position.set((L.x0 + L.x1) / 2, y, (L.z0 + L.z1) / 2 - 0.05); face.receiveShadow = true; scene.add(face) }

  /* the fence, its posts and rails, and the goals: all cut-out cloth in one sheet */
  const STEEL = '#8d939a', RAIL = '#6f757c', WHITE = '#e6e2d8', cloth: Cloth[] = []
  for (const f of p.fence) { const alongX = f.x1 - f.x0 > f.z1 - f.z0, x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2, len = alongX ? f.x1 - f.x0 : f.z1 - f.z0, n = Math.max(2, Math.round(len / 2.6)), at0 = alongX ? f.x0 : f.z0
    for (let i = 0; i <= n; i++) { const u = at0 + len * i / n; at(STEEL, alongX ? u : x, alongX ? z : u, 0.07, 0.07, 0.06, p.fenceH + 0.05) }
    for (const h of [0.14, p.fenceH / 2, p.fenceH]) bx(RAIL, alongX ? {x0: f.x0, x1: f.x1, z0: z - 0.022, z1: z + 0.022} : {x0: x - 0.022, x1: x + 0.022, z0: f.z0, z1: f.z1}, h - 0.022, h + 0.022)
    cloth.push({a: alongX ? [f.x0, z] : [x, f.z0], b: alongX ? [f.x1, z] : [x, f.z1], y0: 0.1, y1: p.fenceH, kind: 'link'}) }
  for (const [gx, sd] of [[G.x0, -1], [G.x1, 1]] as const) { const zc = p.centre.z, h = 1.5, d = 0.75, bk = gx + sd * d
    for (const dz of [-h, h]) { at(WHITE, gx, zc + dz, 0.09, 0.09, 0.06, 2.05); at(RAIL, bk, zc + dz, 0.05, 0.05, 0.06, 1.1); bx(RAIL, {x0: Math.min(gx, bk), x1: Math.max(gx, bk), z0: zc + dz - 0.02, z1: zc + dz + 0.02}, 0.08, 0.12) }
    bx(WHITE, {x0: gx - 0.045, x1: gx + 0.045, z0: zc - h - 0.045, z1: zc + h + 0.045}, 1.96, 2.05); bx(RAIL, {x0: bk - 0.02, x1: bk + 0.02, z0: zc - h, z1: zc + h}, 0.08, 0.12)
    cloth.push({a: [bk, zc - h], b: [bk, zc + h], y0: 0.08, y1: 1.1, kind: 'net'}, {a: [bk, zc - h], b: [bk, zc + h], y0: 1.1, y1: 2.0, kind: 'net', top: -sd * d})
    for (const dz of [-h, h]) cloth.push({a: [gx, zc + dz], b: [bk, zc + dz], y0: 0.08, y1: 2.0, y2: 1.1, kind: 'net'}) }
  /* the hoops: a post behind the goal, an arm over its bar, a white board with the square, a ring and its net */
  const rings: THREE.BufferGeometry[] = []
  for (const q of p.hoops) { const f = q.face, bxAt = q.x + f * 1.05
    at('#4e5a66', q.x, q.z, 0.16, 0.16, 0.06, 3.5); bx('#4e5a66', {x0: Math.min(q.x, bxAt), x1: Math.max(q.x, bxAt), z0: q.z - 0.05, z1: q.z + 0.05}, 3.22, 3.34)
    bx('#eceae2', {x0: bxAt - 0.03, x1: bxAt + 0.03, z0: q.z - 0.9, z1: q.z + 0.9}, 2.85, 3.95)
    for (const [z0, z1, y0, y1] of [[-0.3, 0.3, 3.08, 3.12], [-0.3, 0.3, 3.5, 3.54], [-0.3, -0.26, 3.08, 3.54], [0.26, 0.3, 3.08, 3.54], [-0.9, 0.9, 2.85, 2.9], [-0.9, 0.9, 3.9, 3.95], [-0.9, -0.85, 2.85, 3.95], [0.85, 0.9, 2.85, 3.95]] as const) bx(club, {x0: bxAt + f * 0.031 - 0.004, x1: bxAt + f * 0.031 + 0.004, z0: q.z + z0, z1: q.z + z1}, y0, y1)
    rings.push(new THREE.TorusGeometry(0.23, 0.018, 6, 16).rotateX(Math.PI / 2).translate(bxAt + f * 0.31, 3.05, q.z))
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = (i + 1) / 6 * Math.PI * 2, o = bxAt + f * 0.31; cloth.push({a: [o + Math.cos(a) * 0.22, q.z + Math.sin(a) * 0.22], b: [o + Math.cos(b) * 0.22, q.z + Math.sin(b) * 0.22], y0: 2.62, y1: 3.04, kind: 'net'}) } }
  for (const g of rings) scene.add(new THREE.Mesh(keep(g), keep(std('#c4572e', {roughness: 0.6}))))
  { const m = new THREE.Mesh(keep(clothGeometry(cloth)), keep(std('#ffffff', {map: keep(clothPicture()), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7, metalness: 0.1}))); m.name = 'court-cloth'; scene.add(m) }

  /* the boards on the far fence: a row of four, on battens, facing the game */
  { const f = p.fence[1]!, n = 4, w = 2.75, gap = 0.12, z = f.z0 - 0.03, x0 = p.centre.x - (n * w + (n - 1) * gap) / 2, h = w * 100 / 503, y0 = 1.25
    for (let i = 0; i < n; i++) { const x = x0 + w / 2 + i * (w + gap); bx('#5b5f66', {x0: x - w / 2 - 0.04, x1: x + w / 2 + 0.04, z0: z - 0.03, z1: z}, y0 - 0.04, y0 + h + 0.04) }
    scene.add(hangOutdoor(courtBoards(c.year, c.coaches).map((ad, i) => upright(ad, x0 + w / 2 + i * (w + gap), y0 + h / 2, z - 0.03, Math.PI, w, h)), {name: 'court-boards', lite: c.lite, ink: c.ink, keep, alive: c.alive})) }

  /* where they sit, drink and throw it away */
  for (const b of p.benches) { const cx = (b.x0 + b.x1) / 2; for (const dx of [-0.8, 0.8]) at('#a9a498', cx + dx, (b.z0 + b.z1) / 2, 0.16, 0.36, 0.06, 0.42); for (let i = 0; i < 3; i++) bx('#8a6242', {x0: b.x0, x1: b.x1, z0: b.z0 + i * 0.155, z1: b.z0 + i * 0.155 + 0.13}, 0.42, 0.47) }
  { const t = p.tap; at('#b7b1a4', t.x, t.z, 0.34, 0.34, 0.06, 0.86); at('#8f8a7f', t.x, t.z, 0.42, 0.42, 0.86, 0.93); at('#9aa3aa', t.x, t.z + 0.05, 0.04, 0.04, 0.93, 1.09); at('#9aa3aa', t.x, t.z + 0.12, 0.04, 0.18, 1.06, 1.1); at('#6d7075', t.x, t.z + 0.4, 0.5, 0.36, 0.062, 0.07)
    const b = p.bin; at('#3f6b52', b.x, b.z, 0.4, 0.4, 0.14, 0.84); at('#2f5340', b.x, b.z, 0.46, 0.46, 0.84, 0.9); at('#26282b', b.x, b.z, 0.3, 0.3, 0.9, 0.905) }

  /* the low wall along the street, in the club's colour with a pale cap; the way in is the gap */
  for (const w of p.walls) { bx(club, w, 0.06, p.wallH); bx('#ded8cb', {x0: w.x0 - 0.03, x1: w.x1 + 0.03, z0: w.z0 - 0.03, z1: w.z1 + 0.03}, p.wallH, p.wallH + 0.07) }
  /* our own names painted along it, on the street's side and the court's (rule life-own-products; it was a plain red board, 26.12.2026) */
  { const names = courtBoards(c.year, c.coaches), w = 2.7, h = w * 100 / 503, y = 0.06 + (p.wallH - 0.06 - h) / 2, hung: Hung[] = []; let k = 1
    for (const [zOf, face] of [[(r: Rect) => r.z0 - 0.015, Math.PI], [(r: Rect) => r.z1 + 0.015, 0]] as const) for (const r of p.walls) { const n = Math.max(1, Math.floor((r.x1 - r.x0) / (w + 0.3)))
      for (let i = 0; i < n; i++) hung.push(upright(names[k++ % names.length]!, r.x0 + (r.x1 - r.x0) * (i + 0.5) / n, y, zOf(r), face, w, h)) }
    scene.add(hangOutdoor(hung, {name: 'court-wall-boards', lite: c.lite, ink: c.ink, keep, alive: c.alive})) }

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
  // behind the court (the home side), only where no real houses stand (they ran through the town's own, 25.12.2026): two blocks with the gap of a lane between them; at its western end, one more
  if (!c.town) { const mid = L.x0 + (L.x1 - L.x0) * 0.56
    block({x0: L.x0 - 0.4, x1: mid - 0.7, z0: L.z1 + 0.15, z1: L.z1 + 8.5}, 4, 'z-')
    block({x0: mid + 0.7, x1: L.x1 + 0.4, z0: L.z1 + 0.15, z1: L.z1 + 8.5}, 3, 'z-')
    block({x0: L.x0 - 8.5, x1: L.x0 - 0.15, z0: L.z0 + 0.6, z1: L.z1 + 8.5}, 3, 'x+') }

  /* the cars along the edge: their places, the stage parks the real ones there (look/fleet.ts) */
  const parked = p.cars.map(car => ({x: (car.x0 + car.x1) / 2, z: (car.z0 + car.z1) / 2, ry: car.face ? Math.PI : 0}))

  /* the mast: a tall pole, a cross arm, four lamps looking down at the lines */
  const lights: THREE.PointLight[] = [], M = p.mast
  at('#7d8087', M.x, M.z, 0.2, 0.2, 0.06, M.h * 0.55); at('#7d8087', M.x, M.z, 0.15, 0.15, M.h * 0.55, M.h); at('#5d6067', M.x, M.z, 0.5, 0.5, 0.06, 0.5); at('#6b6e75', M.x + 0.5, M.z - 0.5, 1.9, 0.14, M.h - 0.2, M.h - 0.06)
  { const lamp = keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#fff1dc').multiplyScalar(c.night ? 2.2 : 0.75), toneMapped: false}))
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(box, lamp); m.scale.set(0.34, 0.12, 0.3); m.position.set(M.x - 0.2 + i * 0.47, M.h - 0.3, M.z - 0.5); m.rotation.x = 0.5; scene.add(m) }
    if (c.night) { const l = new THREE.PointLight('#fff0dc', c.lite ? 60 : 90, 30, 1.5); l.position.set(M.x + 2.2, M.h - 1, M.z - 2.4); scene.add(l); lights.push(l) } }

  /* the palm (its own green: a tree's colour is nobody's choice) and two small trees in their squares of earth */
  if (!c.planted) { const trunk = keep(std('#7a6248', {roughness: 1})), frond = keep(std('#3f6b3a', {roughness: 0.9, side: THREE.DoubleSide})), leaf = keep(std('#47703f', {roughness: 0.95}))
    const cyl = keep(new THREE.CylinderGeometry(0.16, 0.24, 1, 8)), fr = keep(new THREE.PlaneGeometry(0.5, 2.6).translate(0, 1.3, 0)), ball = keep(new THREE.IcosahedronGeometry(1, 1))
    const t = new THREE.Mesh(cyl, trunk); t.scale.set(1, 6, 1); t.position.set(p.palm.x, 3.0, p.palm.z); t.rotation.z = 0.05; scene.add(t)
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(fr, frond), a = i / 9 * Math.PI * 2; f.position.set(p.palm.x + 0.15, 6.0, p.palm.z); f.rotation.set(0, a, 0); f.rotateX(1.05 + (i % 3) * 0.16); scene.add(f) }
    for (const tr of p.trees) { at('#5a4a3a', tr.x, tr.z, 1.0, 1.0, 0.06, 0.1); const s = new THREE.Mesh(cyl, trunk); s.scale.set(0.7, 2.4, 0.7); s.position.set(tr.x, 1.2, tr.z); scene.add(s); const b = new THREE.Mesh(ball, leaf); b.scale.set(1.3, 1.1, 1.3); b.position.set(tr.x, 3.0, tr.z); scene.add(b) } }

  const im = new THREE.InstancedMesh(box, keep(std('#ffffff', {roughness: 0.84})), boxes.length)
  boxes.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, b.c) }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
  im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'court-boxes'; scene.add(im)
  return {lights, parked}
}

type Cloth = {a: [number, number]; b: [number, number]; y0: number; y1: number; /** the top edge's height at b, where it slopes */ y2?: number; /** the top edge leans this far along x */ top?: number; kind: 'link' | 'net'}
/** the sheet's left half is chain link, its right half a goal net; metres per half: 0.5 and 0.6. Both tile down the sheet only, so a long run is cut in pieces */
function clothGeometry(list: readonly Cloth[]): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (const k of list) { const len = Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]), M = k.kind === 'link' ? 0.8 : 0.8, n = Math.max(1, Math.ceil(len / M)), u0 = k.kind === 'link' ? 0 : 0.5
    for (let i = 0; i < n; i++) { const s = i / n, e = (i + 1) / n, w = Math.min(1, len / n / M) * 0.5, b = pos.length / 3, X = (t: number) => k.a[0] + (k.b[0] - k.a[0]) * t, Z = (t: number) => k.a[1] + (k.b[1] - k.a[1]) * t, T = (t: number) => k.y1 + ((k.y2 ?? k.y1) - k.y1) * t, o = k.top ?? 0
      pos.push(X(s), k.y0, Z(s), X(e), k.y0, Z(e), X(e) + o, T(e), Z(e), X(s) + o, T(s), Z(s)); uv.push(u0, k.y0 / M, u0 + w, k.y0 / M, u0 + w, T(e) / M, u0, T(s) / M); idx.push(b, b + 1, b + 2, b, b + 2, b + 3) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g
}
function clothPicture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d')!; g.lineCap = 'round'
  g.strokeStyle = '#a7adb2'; g.lineWidth = 2; g.beginPath(); for (let i = -8; i <= 16; i++) { g.moveTo(i * 16, 0); g.lineTo(i * 16 + 128, 128); g.moveTo(i * 16, 0); g.lineTo(i * 16 - 128, 128) } g.save(); g.clip(new Path2D('M0 0H128V128H0Z')); g.stroke(); g.restore()
  g.strokeStyle = '#eeebe2'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 8; i++) { g.moveTo(128 + i * 16, 0); g.lineTo(128 + i * 16, 128); g.moveTo(128, i * 16); g.lineTo(256, i * 16) } g.stroke()
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t
}
/** the court's floor from above, `k` pixels to a metre */
function groundPicture(p: CourtPlan, k: number, club: string, rnd: () => number): HTMLCanvasElement {
  const L = p.lot, G = p.lines, W = L.x1 - L.x0, D = L.z1 - L.z0 + 0.1, cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(D * k)
  const g = cv.getContext('2d')!, X = (x: number) => (x - L.x0) * k, Z = (z: number) => (z - L.z0 + 0.1) * k, m = (v: number) => v * k
  g.fillStyle = '#5d6066'; g.fillRect(0, 0, cv.width, cv.height)
  // the painted field: a deep slate the lines stand out on, its colour walked off in the middle and at the goals
  g.fillStyle = '#4a5660'; g.fillRect(X(G.x0), Z(G.z0), m(G.x1 - G.x0), m(G.z1 - G.z0))
  for (const [cx, r] of [[p.centre.x, 3.4], [G.x0 + 1.3, 1.9], [G.x1 - 1.3, 1.9]] as const) { const q = g.createRadialGradient(X(cx), Z(p.centre.z), 0, X(cx), Z(p.centre.z), m(r)); q.addColorStop(0, 'rgba(126,126,124,.42)'); q.addColorStop(1, 'rgba(126,126,124,0)'); g.fillStyle = q; g.fillRect(0, 0, cv.width, cv.height) }
  // grain, a few squared patches, cracks with their tar
  for (let i = 0; i < W * D * 26; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(rnd() * cv.width, rnd() * cv.height, m(0.03), m(0.03)) }
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(38,40,44,.35)'; g.fillRect(rnd() * cv.width * 0.9, rnd() * cv.height * 0.9, m(0.6 + rnd() * 1.4), m(0.5 + rnd() * 0.9)) }
  for (let i = 0; i < 7; i++) { let x = rnd() * cv.width, z = rnd() * cv.height, a = rnd() * 6.3; g.strokeStyle = 'rgba(28,30,33,.6)'; g.lineWidth = Math.max(1, m(0.025)); g.beginPath(); g.moveTo(x, z); for (let j = 0; j < 9; j++) { a += (rnd() - 0.5) * 1.1; x += Math.cos(a) * m(0.35); z += Math.sin(a) * m(0.35); g.lineTo(x, z) } g.stroke() }
  const line = (c: string, w: number, f: () => void) => { g.strokeStyle = c; g.lineWidth = m(w); g.beginPath(); f(); g.stroke() }
  // the hoops' key and arc, in the club's colour, older than the football's
  g.globalAlpha = 0.55
  line(club, 0.07, () => { for (const [gx, s] of [[G.x0, 1], [G.x1, -1]] as const) { g.rect(X(s > 0 ? gx : gx - 4.1), Z(p.centre.z - 1.75), m(4.1), m(3.5)); g.moveTo(X(gx + s * 0.6), Z(p.centre.z - 4.4)); g.arc(X(gx + s * 0.6), Z(p.centre.z), m(4.4), s > 0 ? -Math.PI / 2 : -Math.PI / 2, Math.PI / 2, s < 0) } })
  g.globalAlpha = 0.93
  line('#ece8de', 0.1, () => { g.rect(X(G.x0), Z(G.z0), m(G.x1 - G.x0), m(G.z1 - G.z0)); g.moveTo(X(p.centre.x), Z(G.z0)); g.lineTo(X(p.centre.x), Z(G.z1)); g.moveTo(X(p.centre.x) + m(1.8), Z(p.centre.z)); g.arc(X(p.centre.x), Z(p.centre.z), m(1.8), 0, 6.2832)
    for (const [gx, s] of [[G.x0, 1], [G.x1, -1]] as const) g.rect(X(s > 0 ? gx : gx - 2.2), Z(p.centre.z - 2.6), m(2.2), m(5.2)) })
  g.globalAlpha = 1; g.fillStyle = '#ece8de'; g.beginPath(); g.arc(X(p.centre.x), Z(p.centre.z), m(0.14), 0, 6.2832); g.fill()
  // paint worn through: asphalt specks over the lines, more where they play; the cars' strip has its bays and oil
  for (let i = 0; i < 900; i++) { const u = rnd(), x = G.x0 + (G.x1 - G.x0) * u, z = G.z0 + (G.z1 - G.z0) * rnd(); g.fillStyle = 'rgba(78,84,90,.5)'; g.fillRect(X(x), Z(z), m(0.03 + rnd() * 0.06), m(0.03 + rnd() * 0.05)) }
  line('#d8d4c9', 0.08, () => { for (let i = 0; i < 3; i++) { const z = p.cars[0]!.z0 - 0.5 + i * 5.2; g.moveTo(X(L.x1 - 3.3), Z(z)); g.lineTo(X(L.x1 - 0.4), Z(z)) } })
  for (const a of p.cars) { const x = X((a.x0 + a.x1) / 2), z = Z((a.z0 + a.z1) / 2), q = g.createRadialGradient(x, z, 0, x, z, m(0.7)); q.addColorStop(0, 'rgba(20,20,22,.5)'); q.addColorStop(1, 'rgba(20,20,22,0)'); g.fillStyle = q; g.fillRect(x - m(1), z - m(1), m(2), m(2)) }
  return cv
}
