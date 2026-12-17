/**
 * LIFE · the rooms — the family who lives here (owner, 17.12.2026: "beautiful directions, but you can do better: make
 * an identity, a story, a character"). The kit (`places/interior.ts`) dresses the decade and the town; this dresses the
 * PEOPLE: whose chair it is, what Mum made, what the boy left where, what dries by the window. Everything sits on the
 * floor and the furniture, where the one lens sees it over the cut walls; nothing stands in a doorway, on a path or on
 * a mission spot (`plan.spots`), so the flat walks exactly as before.
 *
 *  · the hall: Dad's bicycle against the wall (it took him to the ground), the umbrella in its stand, the slippers;
 *  · the living room: Dad's armchair turned to the television, its little table with the paper and (until the 90s end)
 *    the ashtray; the floor lamp that makes the evening's pool of light; the blanket Mum crocheted over the sofa's arm;
 *    a bowl of oranges; plants in the two light corners;
 *  · the kitchen: the boy's shirt and socks drying on the rack by the window (in the club's colours, washed after the
 *    match), the drawings on the fridge door, the bread under its cloth, the basil on the sill;
 *  · his room, by his age: the toy box and a table-football board on the floor when small; the boots, the kit bag and
 *    the cassette player as a teenager; a desk lamp and books as a young man; always the club's rug by the bed.
 * No words, no logos, no faces; the club's colour only on what the boy owns; never yellow.
 */
import * as THREE from 'three'
import type {HomePlan, Rect} from '@/lib/life/hood/places/home'
import type {InteriorKit} from '@/lib/life/hood/places/interior'
import {roomEnv, surfaceMaterial} from './surfaces'

export type StoryCtx = {
  scene: THREE.Group; plan: HomePlan; kit: InteriorKit; lite: boolean; age: number
  club: string; second: string
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  keep: <T extends {dispose(): void}>(x: T) => T
  put: (mat: THREE.Material, r: Rect, y0: number, y1: number) => THREE.Mesh
}

/** a small canvas texture, painted once */
function painted(keep: StoryCtx['keep'], w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); if (!g) return null
  draw(g); const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}

export function dressStory(c: StoryCtx): {lights: THREE.PointLight[]; pieces: string[]} {
  const {plan: p, kit, std, keep, put, lite, age, club, second} = c
  const y = p.y, R = p.rooms, L = R.living, K = R.kitchen, H = R.hall, B = R.room, pieces: string[] = []
  const env = roomEnv()
  const mat = (hex: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(std(hex, {roughness: 0.7, ...(env ? {envMap: env, envMapIntensity: 0.3} : {}), ...o}))
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, yy: number, z: number, ry = 0) => { const o = new THREE.Mesh(keep(g), m); o.position.set(x, yy, z); o.rotation.y = ry; o.castShadow = !lite; c.scene.add(o); return o }
  const thing = (id: string) => p.things.find(b => b.id === id)
  const free = (x: number, z: number, r = 0.55) => !Object.values(p.spots).some(s => Math.hypot(s.x - x, s.z - z) < r)
  const dark = mat('#2a2622'), chrome = mat('#c4c8cc', {roughness: 0.25, metalness: 0.8}), cream = mat('#ece5d4', {roughness: 0.8})
  const lights: THREE.PointLight[] = []
  const year = kit.year

  /* the hall */
  { // Dad's bicycle against the hall's wall, by the door: two wheels, the frame, the bars, the saddle
    const bz = H.z0 + 0.14, bx = H.x0 + 0.35, frame = mat(year < 1995 ? '#2f4a3a' : '#3a3f48', {roughness: 0.4, metalness: 0.4})
    for (const dx of [0, 1.02]) { add(new THREE.TorusGeometry(0.31, 0.018, 6, 28), dark, bx + dx, y + 0.33, bz); add(new THREE.TorusGeometry(0.29, 0.004, 4, 20), chrome, bx + dx, y + 0.33, bz) }
    const bar = (x0: number, y0: number, x1: number, y1: number) => { const len = Math.hypot(x1 - x0, y1 - y0), m = add(new THREE.CylinderGeometry(0.014, 0.014, len, 6), frame, (x0 + x1) / 2, (y0 + y1) / 2, bz); m.rotation.z = Math.atan2(x0 - x1, y1 - y0) }
    bar(bx, y + 0.33, bx + 0.42, y + 0.33); bar(bx + 0.42, y + 0.33, bx + 0.36, y + 0.82); bar(bx + 0.36, y + 0.8, bx + 0.92, y + 0.78); bar(bx + 0.42, y + 0.33, bx + 0.92, y + 0.78); bar(bx + 0.92, y + 0.78, bx + 1.02, y + 0.33); bar(bx, y + 0.33, bx + 0.36, y + 0.8)
    put(dark, {x0: bx + 0.28, x1: bx + 0.46, z0: bz - 0.04, z1: bz + 0.04}, y + 0.84, y + 0.88)
    put(dark, {x0: bx + 0.9, x1: bx + 0.94, z0: bz - 0.22, z1: bz + 0.22}, y + 0.9, y + 0.93)
    // the umbrella in its stand and the slippers on the mat
    add(new THREE.CylinderGeometry(0.09, 0.08, 0.42, 12, 1, true), mat('#6b5848', {side: THREE.DoubleSide}), H.x1 - 0.22, y + 0.21, H.z0 + 0.2)
    add(new THREE.CylinderGeometry(0.012, 0.03, 0.8, 6), mat('#30323a'), H.x1 - 0.22, y + 0.5, H.z0 + 0.2)
    for (const dz of [0, 0.13]) put(mat('#7a2e2a', {roughness: 0.95}), {x0: H.x1 - 1.35, x1: H.x1 - 1.08, z0: H.z1 - 0.5 + dz, z1: H.z1 - 0.4 + dz}, y + 0.015, y + 0.05)
    pieces.push('bicycle', 'umbrella', 'slippers') }

  /* the living room */
  const tv = thing('tv'), sofa = thing('sofa'), table = thing('table')
  if (tv && sofa) { // Dad's armchair, turned to the television, and its little table
    const ax = L.x1 - 1.7, az = tv.z1 + 0.3
    if (free(ax, az)) {
      const cloth = keep(surfaceMaterial(std, year < 1995 ? 'velour' : 'weave', year < 1990 ? '#7b4a34' : year < 2005 ? '#5f5546' : '#4c5a62', {lite, repeat: [2, 2], scale: 0.4}))
      const g = new THREE.Group(); g.position.set(ax, y, az); g.rotation.y = -Math.PI * 0.62; c.scene.add(g)
      const box = (w: number, h: number, d: number, x: number, yy: number, z: number, m: THREE.Material = cloth) => { const o = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m); o.position.set(x, yy, z); o.castShadow = !lite; g.add(o) }
      box(0.74, 0.22, 0.72, 0, 0.3, 0); box(0.62, 0.12, 0.6, 0, 0.46, 0.04); box(0.74, 0.62, 0.16, 0, 0.62, -0.3); for (const sx of [-1, 1]) box(0.12, 0.4, 0.72, sx * 0.37, 0.43, 0)
      for (const [lx, lz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]] as const) box(0.05, 0.2, 0.05, lx, 0.1, lz, dark)
      // the side table: the paper folded at the sports page, and the ashtray until smoking left the living room
      const tx = ax + 0.15, tz = az - 0.65
      add(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 16), mat('#5a3a24', {roughness: 0.45}), tx, y + 0.55, tz)
      add(new THREE.CylinderGeometry(0.025, 0.04, 0.54, 8), mat('#5a3a24', {roughness: 0.45}), tx, y + 0.27, tz)
      put(cream, {x0: tx - 0.14, x1: tx + 0.1, z0: tz - 0.08, z1: tz + 0.1}, y + 0.565, y + 0.575)
      if (year < 2000) add(new THREE.CylinderGeometry(0.06, 0.05, 0.03, 12), mat('#8a9aa4', {roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.8}), tx + 0.08, y + 0.585, tz - 0.08)
      pieces.push('armchair', 'side-table') }
    // the floor lamp in the corner by the sofa: the evening's pool of warm light
    const lx = sofa.x0 + 0.25, lz = sofa.z0 - 0.35
    add(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 16), dark, lx, y + 0.015, lz)
    add(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 6), year < 1995 ? mat('#a68a5a', {metalness: 0.6, roughness: 0.35}) : chrome, lx, y + 0.74, lz)
    add(new THREE.CylinderGeometry(0.15, 0.24, 0.28, 18, 1, true), mat(year < 1995 ? '#e2cfa6' : '#ece6da', {roughness: 1, side: THREE.DoubleSide, emissive: new THREE.Color('#ffcf91'), emissiveIntensity: 0.55}), lx, y + 1.5, lz)
    const glow = new THREE.PointLight('#ffbe7a', 9, 4.5, 1.8); glow.position.set(lx, y + 1.38, lz); c.scene.add(glow); lights.push(glow)
    // the blanket Mum crocheted, over the sofa's arm: granny squares in her own colours
    const granny = painted(keep, 128, 128, g => { const cols = ['#9a3b32', '#e8dcc0', '#3f5f6e', '#c78a4a', '#4f6b3c', '#e8dcc0']
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 32, yy = j * 32
        for (let r = 0; r < 4; r++) { g.fillStyle = cols[(i * 3 + j * 5 + r) % cols.length]!; g.fillRect(x + r * 4, yy + r * 4, 32 - r * 8, 32 - r * 8) }
        g.strokeStyle = '#2b2622'; g.lineWidth = 1.5; g.strokeRect(x + 0.5, yy + 0.5, 31, 31) } }, true)
    if (granny) { granny.repeat.set(2, 2); const bm = mat('#ffffff', {map: granny, roughness: 1})
      put(bm, {x0: sofa.x0 + 0.24, x1: sofa.x1 - 0.02, z0: sofa.z1 - 0.62, z1: sofa.z1 - 0.15}, y + 0.505, y + 0.53)
      put(bm, {x0: sofa.x0 + 0.02, x1: sofa.x0 + 0.26, z0: sofa.z1 - 0.62, z1: sofa.z1 - 0.15}, y + 0.86, y + 0.88)
      pieces.push('crochet-blanket') }
  }
  if (table) { // a bowl of oranges on the table
    const bx = table.x0 + 0.95, bz = table.z1 - 0.3
    add(new THREE.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#d9d2c2', {roughness: 0.3, side: THREE.DoubleSide}), bx, y + table.h + 0.12, bz)
    const orange = mat('#d46a1e', {roughness: 0.55})
    for (const [dx, dy, dz] of [[0, 0.05, 0], [0.07, 0.04, 0.05], [-0.07, 0.04, 0.04], [0.02, 0.04, -0.08], [-0.02, 0.11, 0.01]] as const) add(new THREE.SphereGeometry(0.045, 10, 8), orange, bx + dx, y + table.h + dy, bz + dz)
    pieces.push('fruit-bowl') }
  // plants in the two light corners: a big leafy one by the window, a trailing one on the sideboard's end
  { const leaf = mat('#3f6b34', {roughness: 0.8, flatShading: true}), pot = mat('#9c5a3c', {roughness: 0.85})
    const plant = (x: number, z: number, s: number) => { add(new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.3 * s, 12), pot, x, y + 0.15 * s, z)
      for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.12 * s, o = add(new THREE.SphereGeometry(0.15 * s, 6, 4), leaf, x + Math.cos(a) * r, y + (0.45 + (k % 3) * 0.14) * s, z + Math.sin(a) * r); o.scale.set(1, 0.45, 1.6); o.rotation.set(0.4, a, 0.3) } }
    const zc = (L.z0 + L.z1) / 2
    if (free(L.x0 + 0.35, zc + 1.05)) plant(L.x0 + 0.35, zc + 1.05, 1.5)
    if (free(B.x0 + 0.3, B.z1 - 0.35)) plant(B.x0 + 0.3, B.z1 - 0.35, 0.9)
    pieces.push('plants') }

  /* the kitchen */
  { const zc = (K.z0 + K.z1) / 2, rx = K.x0 + 1.25, rz = zc - 1.05
    if (kit.town !== 'gla' && kit.town !== 'ham' && free(rx, rz)) { // the drying rack by the window: the boy's shirt, his socks, a towel
      const rack = mat('#c9ccce', {roughness: 0.3, metalness: 0.6})
      for (const dz of [-0.45, 0.45]) { const a = add(new THREE.CylinderGeometry(0.008, 0.008, 1.05, 4), rack, rx, y + 0.5, rz + dz); a.rotation.x = 0; a.rotation.z = 0.35; const b = add(new THREE.CylinderGeometry(0.008, 0.008, 1.05, 4), rack, rx, y + 0.5, rz + dz); b.rotation.z = -0.35 }
      for (let k = -2; k <= 2; k++) add(new THREE.CylinderGeometry(0.005, 0.005, 0.9, 4), rack, rx + k * 0.09, y + 0.95, rz).rotation.x = Math.PI / 2
      const cloth = (hex: string, x: number, z0: number, z1: number, drop: number) => put(mat(hex, {roughness: 1}), {x0: x - 0.01, x1: x + 0.01, z0, z1}, y + 0.95 - drop, y + 0.96)
      cloth(club, rx - 0.09, rz - 0.3, rz + 0.1, 0.42); cloth(second, rx - 0.085, rz - 0.3, rz + 0.1, 0.06)
      cloth('#e9e4d8', rx + 0.09, rz - 0.1, rz + 0.35, 0.5); cloth(club, rx, rz + 0.18, rz + 0.26, 0.2); cloth(club, rx, rz + 0.3, rz + 0.38, 0.2)
      pieces.push('drying-rack') }
    // the drawings on the fridge door, held by magnets: a stadium, a sun, a family of four
    const fr = thing('fridge')
    if (fr) { const draw = painted(keep, 256, 128, g => { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, 256, 128)
        const sheet = (x: number, rot: number, f: (g: CanvasRenderingContext2D) => void) => { g.save(); g.translate(x + 38, 64); g.rotate(rot); g.fillStyle = '#fbf8f0'; g.fillRect(-36, -48, 72, 96); g.lineWidth = 3; f(g); g.restore() }
        sheet(4, -0.08, g => { g.strokeStyle = '#3a7a3a'; g.strokeRect(-28, -10, 56, 34); g.strokeStyle = club; g.beginPath(); g.moveTo(-28, -10); g.lineTo(0, -34); g.lineTo(28, -10); g.stroke() })
        sheet(90, 0.06, g => { g.strokeStyle = '#d4862a'; g.beginPath(); g.arc(0, -16, 14, 0, 6.3); g.stroke(); for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(Math.cos(k) * 18, -16 + Math.sin(k) * 18); g.lineTo(Math.cos(k) * 26, -16 + Math.sin(k) * 26); g.stroke() } g.strokeStyle = '#3f5f9a'; g.beginPath(); g.moveTo(-30, 30); g.lineTo(30, 30); g.stroke() })
        sheet(176, -0.03, g => { g.strokeStyle = '#2b2622'; for (const [x, h] of [[-22, 34], [-8, 30], [6, 20], [18, 16]] as const) { g.beginPath(); g.arc(x, 20 - h, 5, 0, 6.3); g.moveTo(x, 25 - h); g.lineTo(x, 34); g.stroke() } g.strokeStyle = club; g.beginPath(); g.moveTo(-28, 36); g.lineTo(26, 36); g.stroke() }) })
      if (draw) { const dm = mat('#ffffff', {map: draw, roughness: 0.9}), xf = fr.x0 - 0.004
        const pl = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.6, 0.3)), dm); pl.rotation.y = -Math.PI / 2; pl.position.set(xf, y + 1.05, (fr.z0 + fr.z1) / 2); c.scene.add(pl); pieces.push('fridge-drawings') } }
    // the bread under its cloth and the basil on the counter
    const ct = thing('counter')
    if (ct) { put(mat('#c08a52', {roughness: 0.9}), {x0: ct.x1 - 0.5, x1: ct.x1 - 0.22, z0: ct.z0 + 0.1, z1: ct.z0 + 0.34}, y + ct.h, y + ct.h + 0.1)
      put(mat('#e8e0cc', {roughness: 1}), {x0: ct.x1 - 0.52, x1: ct.x1 - 0.2, z0: ct.z0 + 0.08, z1: ct.z0 + 0.36}, y + ct.h + 0.1, y + ct.h + 0.12)
      add(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), mat('#9c5a3c'), ct.x1 - 0.7, y + ct.h + 0.05, ct.z0 + 0.22)
      add(new THREE.IcosahedronGeometry(0.08, 0), mat('#4f8a3c', {flatShading: true}), ct.x1 - 0.7, y + ct.h + 0.16, ct.z0 + 0.22)
      pieces.push('bread', 'basil') }
  }

  /* his room, as old as he is */
  { const bd = thing('bed'), dk = thing('desk')
    if (bd) { // the club's rug by the bed, the scarf across the foot of it
      put(mat(club, {roughness: 1}), {x0: bd.x0 + 0.5, x1: bd.x1 - 0.2, z0: bd.z1 + 0.05, z1: bd.z1 + 0.75}, y, y + 0.01)
      put(mat(second, {roughness: 1}), {x0: bd.x0 + 0.62, x1: bd.x1 - 0.32, z0: bd.z1 + 0.17, z1: bd.z1 + 0.63}, y + 0.01, y + 0.013)
      put(mat(club, {roughness: 1}), {x0: bd.x1 - 0.42, x1: bd.x1 - 0.22, z0: bd.z0 + 0.02, z1: bd.z1 + 0.12}, y + 0.5, y + 0.52)
      pieces.push('rug', 'scarf-on-bed') }
    const fx = B.x1 - 0.55, fz = B.z1 - 0.55
    if (age < 13) { // the toy box and the table-football board on the floor
      if (free(fx, fz)) { put(mat('#7a5a3c', {roughness: 0.6}), {x0: fx - 0.3, x1: fx + 0.3, z0: fz - 0.2, z1: fz + 0.2}, y, y + 0.36)
        put(mat('#3a7a3a', {roughness: 0.9}), {x0: fx - 1.4, x1: fx - 0.7, z0: fz - 0.25, z1: fz + 0.2}, y, y + 0.012)
        for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(0.012, 0.012, 0.035, 6), mat(k < 3 ? club : '#2f3a5a'), fx - 1.3 + (k % 3) * 0.22 + (k < 3 ? 0 : 0.11), y + 0.03, fz - 0.1 + (k < 3 ? 0 : 0.18))
        pieces.push('toy-box', 'table-football') }
    } else if (age < 19) { // the boots by the door, the kit bag, the cassette player on the floor
      put(dark, {x0: B.x1 - 0.5, x1: B.x1 - 0.22, z0: B.z0 + 0.2, z1: B.z0 + 0.3}, y, y + 0.1); put(dark, {x0: B.x1 - 0.5, x1: B.x1 - 0.22, z0: B.z0 + 0.34, z1: B.z0 + 0.44}, y, y + 0.1)
      if (free(fx, fz)) { const bag = add(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12), mat(club, {roughness: 0.8}), fx, y + 0.16, fz); bag.rotation.z = Math.PI / 2
        if (year < 2005) put(mat('#2c2d30', {roughness: 0.4}), {x0: fx - 0.9, x1: fx - 0.55, z0: fz - 0.08, z1: fz + 0.08}, y, y + 0.18)
        pieces.push('boots', 'kit-bag') }
    } else if (dk) { // a young man's desk: a lamp and a stack of books
      add(new THREE.CylinderGeometry(0.07, 0.09, 0.02, 12), dark, dk.x0 + 0.15, y + dk.h + 0.01, dk.z1 - 0.15)
      add(new THREE.ConeGeometry(0.09, 0.12, 12, 1, true), mat('#3a4a3c', {side: THREE.DoubleSide, emissive: new THREE.Color('#ffd7a0'), emissiveIntensity: 0.3}), dk.x0 + 0.2, y + dk.h + 0.36, dk.z1 - 0.15)
      for (let k = 0; k < 4; k++) put(mat(['#7c3b34', '#2f3a5a', '#e8e2d6', '#4f6b3c'][k]!), {x0: dk.x0 + 0.3, x1: dk.x0 + 0.5, z0: dk.z0 + 0.1, z1: dk.z0 + 0.38}, y + dk.h + k * 0.04, y + dk.h + k * 0.04 + 0.035)
      pieces.push('desk-lamp', 'books') }
  }
  return {lights, pieces}
}
