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
import {rugTexture} from './rug'
import {wallArt, type WallArt} from './wallArt'
import {placeProp} from './props'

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
  /** the real piece (CC0, `props.ts`) takes over from what was drawn since `m` */
  const mark = () => c.scene.children.length, since = (m: number) => c.scene.children.slice(m)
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
      const chairHex = year < 1990 ? '#7b4a34' : year < 2005 ? '#5f5546' : '#4c5a62'
      const cloth = keep(surfaceMaterial(std, year < 1995 ? 'velour' : 'weave', chairHex, {lite, repeat: [2, 2], scale: 0.4}))
      const g = new THREE.Group(); g.position.set(ax, y, az); g.rotation.y = -Math.PI * 0.62; c.scene.add(g)
      const box = (w: number, h: number, d: number, x: number, yy: number, z: number, m: THREE.Material = cloth) => { const o = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m); o.position.set(x, yy, z); o.castShadow = !lite; g.add(o) }
      box(0.74, 0.22, 0.72, 0, 0.3, 0); box(0.62, 0.12, 0.6, 0, 0.46, 0.04); box(0.74, 0.78, 0.16, 0, 0.7, -0.3); for (const sx of [-1, 1]) { box(0.12, 0.4, 0.72, sx * 0.37, 0.43, 0); box(0.1, 0.36, 0.26, sx * 0.34, 0.92, -0.18) }  // the wings of a grandfather's chair
      // the fringed skirt round its foot (THE WORKER's living room)
      const fringe = painted(keep, 64, 16, gg => { gg.fillStyle = '#3e2a20'; gg.fillRect(0, 0, 64, 16); gg.fillStyle = '#6a4632'; for (let i = 0; i < 64; i += 3) gg.fillRect(i, 3, 1.5, 13) }, true)
      if (fringe) { fringe.repeat.set(6, 1); const fm = mat('#ffffff', {map: fringe, roughness: 1}); box(0.76, 0.16, 0.74, 0, 0.1, 0, fm) }
      for (const [lx, lz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]] as const) box(0.05, 0.2, 0.05, lx, 0.1, lz, dark)
      // the real chair: a carved frame, its seat in the same cloth colour (the drawn one stands until it comes)
      placeProp(c.scene, 'armchair', {x: ax, y, z: az, turn: -Math.PI * 0.62, w: 0.8, d: 0.76, h: 1.04, tint: chairHex, tintK: 0.85, shadow: !lite, replaces: [g]}, keep)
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
    add(new THREE.CylinderGeometry(0.15, 0.24, 0.28, 18, 1, true), mat(year < 1995 ? '#e2cfa6' : '#ece6da', {roughness: 1, side: THREE.DoubleSide, emissive: new THREE.Color('#ffb991'), emissiveIntensity: 0.55}), lx, y + 1.5, lz)
    const glow = new THREE.PointLight('#ffb894', 9, 4.5, 1.8); glow.position.set(lx, y + 1.38, lz); c.scene.add(glow); lights.push(glow)
    // the blanket Mum crocheted, over the sofa's arm: granny squares in her own colours
    const granny = painted(keep, 128, 128, g => { const cols = ['#9a3b32', '#e8dcc0', '#3f5f6e', '#c78a4a', '#4f6b3c', '#e8dcc0']
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 32, yy = j * 32
        for (let r = 0; r < 4; r++) { g.fillStyle = cols[(i * 3 + j * 5 + r) % cols.length]!; g.fillRect(x + r * 4, yy + r * 4, 32 - r * 8, 32 - r * 8) }
        g.strokeStyle = '#2b2622'; g.lineWidth = 1.5; g.strokeRect(x + 0.5, yy + 0.5, 31, 31) } }, true)
    if (granny) { granny.repeat.set(1.5, 1); const bm = mat('#ffffff', {map: granny, roughness: 1})
      put(bm, {x0: sofa.x0 + 0.3, x1: sofa.x1 - 0.06, z0: sofa.z1 - 0.5, z1: sofa.z1 - 0.18}, y + 0.505, y + 0.56)  // folded on the seat by the arm
      pieces.push('crochet-blanket') }
    // the lace runner over the sofa's back, hanging down its face (THE WORKER's living room: the throw on the couch)
    const lace = painted(keep, 128, 128, gg => { gg.fillStyle = '#efe6d2'; gg.fillRect(0, 0, 128, 128); gg.globalCompositeOperation = 'destination-out'
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { gg.beginPath(); gg.arc(i * 16 + 8, j * 16 + 8, (i + j) % 2 ? 4.5 : 2.5, 0, 6.3); gg.fill() } }, true)
    if (lace) { lace.repeat.set(4, 1.2); const lm = mat('#ffffff', {map: lace, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1})
      put(lm, {x0: sofa.x0 - 0.01, x1: sofa.x0 + 0.26, z0: sofa.z0 + 0.25, z1: sofa.z1 - 0.25}, y + 0.86, y + 0.875)
      put(lm, {x0: sofa.x0 + 0.245, x1: sofa.x0 + 0.255, z0: sofa.z0 + 0.25, z1: sofa.z1 - 0.25}, y + 0.58, y + 0.87)
      pieces.push('lace-runner') }
    // the low coffee table before the sofa: a slatted shelf under it, the paper and a glass on top
    { const cx0 = sofa.x1 + 0.3, cx1 = cx0 + 0.55, cz0 = sofa.z0 + 0.55, cz1 = sofa.z1 - 0.55, wd = mat('#5a3a26', {roughness: 0.55})
      if (free((cx0 + cx1) / 2, (cz0 + cz1) / 2, 0.6)) { const m0 = mark()
        put(wd, {x0: cx0, x1: cx1, z0: cz0, z1: cz1}, y + 0.38, y + 0.42)
        for (const [lx, lz] of [[cx0, cz0], [cx1 - 0.05, cz0], [cx0, cz1 - 0.05], [cx1 - 0.05, cz1 - 0.05]] as const) put(wd, {x0: lx, x1: lx + 0.05, z0: lz, z1: lz + 0.05}, y, y + 0.38)
        for (let k = 0; k < 5; k++) put(wd, {x0: cx0 + 0.04, x1: cx1 - 0.04, z0: cz0 + 0.05 + k * (cz1 - cz0 - 0.1) / 5, z1: cz0 + 0.1 + k * (cz1 - cz0 - 0.1) / 5}, y + 0.12, y + 0.14)
        // the worn wooden table until the 2000s, then the round marble-topped one
        placeProp(c.scene, year < 2003 ? 'coffee-table' : 'coffee-table-round', {x: (cx0 + cx1) / 2, y, z: (cz0 + cz1) / 2, face: 'x+', w: cz1 - cz0, d: cx1 - cx0, h: 0.42, shadow: !lite, tint: '#86604c', tintK: 1, replaces: since(m0)}, keep)
        put(cream, {x0: cx0 + 0.1, x1: cx0 + 0.42, z0: cz0 + 0.15, z1: cz0 + 0.5}, y + 0.42, y + 0.428)
        add(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 10), mat('#b9c6c8', {roughness: 0.05, transparent: true, opacity: 0.55}), cx0 + 0.4, y + 0.47, cz1 - 0.2)
        pieces.push('coffee-table') } }
  }
  if (table) { // a bowl of oranges on the table
    const bx = table.x0 + 0.95, bz = table.z1 - 0.3, b0 = mark()
    add(new THREE.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#d9d2c2', {roughness: 0.3, side: THREE.DoubleSide}), bx, y + table.h + 0.12, bz)
    placeProp(c.scene, 'bowl-wood', {x: bx, y: y + table.h, z: bz, w: 0.34, h: 0.1, replaces: since(b0)}, keep)
    const orange = mat('#d46a1e', {roughness: 0.55})
    for (const [dx, dy, dz] of [[0, 0.05, 0], [0.07, 0.04, 0.05], [-0.07, 0.04, 0.04], [0.02, 0.04, -0.08], [-0.02, 0.11, 0.01]] as const) add(new THREE.SphereGeometry(0.045, 10, 8), orange, bx + dx, y + table.h + dy, bz + dz)
    pieces.push('fruit-bowl') }
  // plants in the two light corners: a big leafy one by the window, a trailing one on the sideboard's end
  { const leaf = mat('#3f6b34', {roughness: 0.8, flatShading: true}), pot = mat('#9c5a3c', {roughness: 0.85})
    const plant = (x: number, z: number, s: number) => { const p0 = mark(); add(new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.3 * s, 12), pot, x, y + 0.15 * s, z)
      for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.12 * s, o = add(new THREE.SphereGeometry(0.15 * s, 6, 4), leaf, x + Math.cos(a) * r, y + (0.45 + (k % 3) * 0.14) * s, z + Math.sin(a) * r); o.scale.set(1, 0.45, 1.6); o.rotation.set(0.4, a, 0.3) }
      placeProp(c.scene, s > 1 ? 'potted-plant-2' : 'plant', {x, y, z, turn: x * 3.1, h: s > 1 ? 1.05 : 0.6, shadow: !lite, replaces: since(p0)}, keep) }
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
    // the checked oilcloth on the kitchen table, hanging over its edges (THE WORKER's kitchen)
    const kt = thing('kitchen-table')
    const check = painted(keep, 64, 64, gg => { gg.fillStyle = '#efe7d6'; gg.fillRect(0, 0, 64, 64); gg.fillStyle = 'rgba(122,58,46,.55)'; for (let i = 0; i < 8; i += 2) { gg.fillRect(i * 8, 0, 8, 64); gg.fillRect(0, i * 8, 64, 8) } }, true)
    if (kt && check) { check.repeat.set(3, 3); const cm = mat('#ffffff', {map: check, roughness: 0.6}), o = 0.12, top = y + kt.h
      put(cm, {x0: kt.x0 - o, x1: kt.x1 + o, z0: kt.z0 - o, z1: kt.z1 + o}, top + 0.002, top + 0.01)
      put(cm, {x0: kt.x0 - o, x1: kt.x0 - o + 0.006, z0: kt.z0 - o, z1: kt.z1 + o}, top - 0.2, top + 0.01); put(cm, {x0: kt.x1 + o - 0.006, x1: kt.x1 + o, z0: kt.z0 - o, z1: kt.z1 + o}, top - 0.2, top + 0.01)
      put(cm, {x0: kt.x0 - o, x1: kt.x1 + o, z0: kt.z0 - o, z1: kt.z0 - o + 0.006}, top - 0.2, top + 0.01); put(cm, {x0: kt.x0 - o, x1: kt.x1 + o, z0: kt.z1 + o - 0.006, z1: kt.z1 + o}, top - 0.2, top + 0.01)
      pieces.push('oilcloth') }
    // the plate rack by the sink, its plates on edge, and the kettle's tin teapot beside it
    const st = thing('stove')
    if (st) { const rz = st.z1 - 1.35, top = y + st.h, wire = mat('#c9ccce', {roughness: 0.3, metalness: 0.7}), plate = mat('#f1ede4', {roughness: 0.25})
      put(wire, {x0: st.x0 + 0.08, x1: st.x0 + 0.4, z0: rz, z1: rz + 0.42}, top, top + 0.015)
      for (let k = 0; k < 6; k++) { const d = add(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 18), plate, st.x0 + 0.24, top + 0.12, rz + 0.05 + k * 0.065); d.rotation.x = Math.PI / 2 }
      pieces.push('plate-rack') }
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
      const g0 = mark()
      add(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), mat('#9c5a3c'), ct.x1 - 0.7, y + ct.h + 0.05, ct.z0 + 0.22)
      add(new THREE.IcosahedronGeometry(0.08, 0), mat('#4f8a3c', {flatShading: true}), ct.x1 - 0.7, y + ct.h + 0.16, ct.z0 + 0.22)
      placeProp(c.scene, 'potted-plant-2', {x: ct.x1 - 0.72, y: y + ct.h, z: ct.z0 + 0.24, face: 'z-', h: 0.34, replaces: since(g0)}, keep)
      pieces.push('bread', 'basil') }
  }

  /* his room, as old as he is */
  if (typeof document !== 'undefined') { // a woven rug in the middle of his floor, and the family's two pictures on the walls that stood bare
    const mx = (B.x0 + B.x1) / 2 + 0.35, mz = (B.z0 + B.z1) / 2 + 0.1
    const rg = add(new THREE.PlaneGeometry(2.5, 1.65), mat('#ffffff', {map: keep(rugTexture('stripes', '#8a9a94', '#e3d3b9', club)), roughness: 0.95}), mx, y + 0.008, mz); rg.rotation.x = -Math.PI / 2; rg.castShadow = false; rg.receiveShadow = true
    const pic = (art: WallArt, w: number, h: number, x: number, yy: number, z: number, ry: number) => {
      const f = add(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.025), mat('#5b4030', {roughness: 0.6}), x, yy, z, ry); f.castShadow = false
      const q = add(new THREE.PlaneGeometry(w, h), mat('#ffffff', {map: keep(wallArt(art, club, second, 5)), roughness: 0.75}), x + Math.sin(ry) * 0.015, yy, z + Math.cos(ry) * 0.015, ry); q.castShadow = false }
    pic('line-up', 0.86, 0.5, B.x0 + 1.4, y + 1.72, B.z1 - 0.115, Math.PI)
    pic('sea', 0.8, 0.5, B.x1 - 0.015, y + 1.72, B.z0 + 1.0, -Math.PI / 2)
    pieces.push('room-rug', 'room-pictures') }
  { const bd = thing('bed'), dk = thing('desk')
    if (bd) { // the club's rug by the bed, the scarf across the foot of it
      put(mat(club, {roughness: 1}), {x0: bd.x0 + 0.5, x1: bd.x1 - 0.2, z0: bd.z1 + 0.05, z1: bd.z1 + 0.75}, y, y + 0.01)
      put(mat(second, {roughness: 1}), {x0: bd.x0 + 0.62, x1: bd.x1 - 0.32, z0: bd.z1 + 0.17, z1: bd.z1 + 0.63}, y + 0.01, y + 0.013)
      put(mat(club, {roughness: 1}), {x0: bd.x1 - 0.42, x1: bd.x1 - 0.22, z0: bd.z0 + 0.02, z1: bd.z1 + 0.12}, y + 0.5, y + 0.52)
      pieces.push('rug', 'scarf-on-bed') }
    if (bd) { // the night table by the bed with its lamp, and the chest of drawers with a drawer left open (THE WORKER's bedroom)
      const wd = mat('#5b3b26', {roughness: 0.6}), nx0 = bd.x1 + 0.06, nz0 = bd.z0 + 0.02
      if (free(nx0 + 0.2, nz0 + 0.2, 0.42)) { const m0 = mark(); put(wd, {x0: nx0, x1: nx0 + 0.42, z0: nz0, z1: nz0 + 0.4}, y, y + 0.55)
        put(mat('#2f2018'), {x0: nx0 + 0.04, x1: nx0 + 0.38, z0: nz0 + 0.4, z1: nz0 + 0.405}, y + 0.38, y + 0.385)
        placeProp(c.scene, 'nightstand', {x: nx0 + 0.21, y, z: nz0 + 0.2, face: 'z+', w: 0.42, d: 0.4, h: 0.55, tint: '#6b4a32', tintK: 0.35, replaces: since(m0)}, keep)
        // the photograph by his bed: the family at the ground, in a frame that stands
        placeProp(c.scene, 'photo-stand', {x: nx0 + 0.08, y: y + 0.55, z: nz0 + 0.12, face: 'z+', turn: 0.35, h: 0.22}, keep)
        add(new THREE.CylinderGeometry(0.05, 0.07, 0.02, 12), dark, nx0 + 0.2, y + 0.56, nz0 + 0.18)
        placeProp(c.scene, 'alarm-clock', {x: nx0 + 0.34, y: y + 0.55, z: nz0 + 0.3, face: 'z+', turn: -0.4, h: 0.11}, keep)
        add(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 6), chrome, nx0 + 0.2, y + 0.7, nz0 + 0.18)
        add(new THREE.ConeGeometry(0.08, 0.1, 14, 1, true), mat('#9aa0a2', {metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide}), nx0 + 0.24, y + 0.86, nz0 + 0.18)
        pieces.push('night-table') }
      const dx0 = B.x0 + 1.0, dz1 = B.z1 - 0.02
      if (free(dx0 + 0.4, dz1 - 0.25, 0.5)) { put(wd, {x0: dx0, x1: dx0 + 0.8, z0: dz1 - 0.45, z1: dz1}, y + 0.06, y + 0.95)
        for (let k = 0; k < 3; k++) put(mat('#4a2f1f', {roughness: 0.6}), {x0: dx0 + 0.04, x1: dx0 + 0.76, z0: dz1 - 0.46, z1: dz1 - 0.45}, y + 0.12 + k * 0.28, y + 0.36 + k * 0.28)
        put(wd, {x0: dx0 + 0.04, x1: dx0 + 0.76, z0: dz1 - 0.72, z1: dz1 - 0.45}, y + 0.12, y + 0.34)  // the bottom drawer pulled out
        put(mat(club, {roughness: 1}), {x0: dx0 + 0.08, x1: dx0 + 0.5, z0: dz1 - 0.7, z1: dz1 - 0.5}, y + 0.34, y + 0.37)  // a shirt in it
        { const r0 = mark(); put(mat('#2c2d30', {roughness: 0.4}), {x0: dx0 + 0.1, x1: dx0 + 0.42, z0: dz1 - 0.36, z1: dz1 - 0.12}, y + 0.95, y + 1.1)  // the radio on it
          // (the cassette player of the 80s and 90s, the boombox of a teenager of the late 80s and 90s)
          if (year >= 1978 && year < 2001) placeProp(c.scene, age >= 13 && year >= 1985 ? 'boombox' : 'cassette-player', {x: dx0 + 0.3, y: y + 0.95, z: dz1 - 0.24, face: 'z-', turn: 0.2, w: age >= 13 && year >= 1985 ? 0.5 : 0.3, shadow: !lite, replaces: since(r0)}, keep) }
        pieces.push('chest-of-drawers') } }
    const fx = B.x1 - 0.55, fz = B.z1 - 0.55
    if (age < 13) { // the toy box and the table-football board on the floor
      if (free(fx, fz)) { put(mat('#7a5a3c', {roughness: 0.6}), {x0: fx - 0.3, x1: fx + 0.3, z0: fz - 0.2, z1: fz + 0.2}, y, y + 0.36)
        put(mat('#3a7a3a', {roughness: 0.9}), {x0: fx - 1.4, x1: fx - 0.7, z0: fz - 0.25, z1: fz + 0.2}, y, y + 0.012)
        for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(0.012, 0.012, 0.035, 6), mat(k < 3 ? club : '#2f3a5a'), fx - 1.3 + (k % 3) * 0.22 + (k < 3 ? 0 : 0.11), y + 0.03, fz - 0.1 + (k < 3 ? 0 : 0.18))
        pieces.push('toy-box', 'table-football') }
    } else if (age < 19) { // the boots by the door, the kit bag, the cassette player on the floor
      put(dark, {x0: B.x1 - 0.5, x1: B.x1 - 0.22, z0: B.z0 + 0.2, z1: B.z0 + 0.3}, y, y + 0.1); put(dark, {x0: B.x1 - 0.5, x1: B.x1 - 0.22, z0: B.z0 + 0.34, z1: B.z0 + 0.44}, y, y + 0.1)
      if (free(fx, fz)) { const bag = add(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12), mat(club, {roughness: 0.8}), fx, y + 0.16, fz); bag.rotation.z = Math.PI / 2
        if (year < 2003) placeProp(c.scene, 'walkman', {x: fx - 0.7, y, z: fz, face: 'z+', turn: -0.4, h: 0.13}, keep)  // his cassette player, headphones wound round it
        pieces.push('boots', 'kit-bag') }
    } else if (dk) { // a young man's desk: a lamp and a stack of books
      const l0 = mark()
      add(new THREE.CylinderGeometry(0.07, 0.09, 0.02, 12), dark, dk.x0 + 0.15, y + dk.h + 0.01, dk.z1 - 0.15)
      add(new THREE.ConeGeometry(0.09, 0.12, 12, 1, true), mat('#3a4a3c', {side: THREE.DoubleSide, emissive: new THREE.Color('#ffc3a0'), emissiveIntensity: 0.3}), dk.x0 + 0.2, y + dk.h + 0.36, dk.z1 - 0.15)
      placeProp(c.scene, 'desk-lamp', {x: dk.x0 + 0.17, y: y + dk.h, z: dk.z1 - 0.15, face: 'x+', h: 0.45, replaces: since(l0)}, keep)
      placeProp(c.scene, 'binder', {x: dk.x0 + 0.42, y: y + dk.h + 0.16, z: dk.z0 + 0.24, face: 'x+', turn: 0.15, h: 0.04, w: 0.28}, keep)
      for (let k = 0; k < 4; k++) put(mat(['#7c3b34', '#2f3a5a', '#e8e2d6', '#4f6b3c'][k]!), {x0: dk.x0 + 0.3, x1: dk.x0 + 0.5, z0: dk.z0 + 0.1, z1: dk.z0 + 0.38}, y + dk.h + k * 0.04, y + dk.h + k * 0.04 + 0.035)
      pieces.push('desk-lamp', 'books') }
  }
  return {lights, pieces}
}
