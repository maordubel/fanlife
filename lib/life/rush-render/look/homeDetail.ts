/**
 * LIFE · the rooms — the decade and the town inside the flat (owner, 17.12.2026: "furniture, objects, light and wall
 * colours true to the decade and the city; the radio, the scarf, the album, the TV"). What is here is chosen by
 * `lib/life/hood/places/interior.ts → interiorKit`, every piece inside its years; this only builds it.
 *
 * Windows wear their town's shutters (Israel's roll-down `trisim`, the south's louvred leaves, a sash and net in the north,
 * a wooden leaf in the Maghreb); the walls their oil-painted dado; the kitchen its tiles behind the stove; the sideboard the
 * radio of the decade beside the family's albums; the hall the telephone; the living room its heater or its air
 * conditioner, the lamp over the table, the tapes and the video by the television. No words, no brand, no club colour,
 * never yellow. Plain boxes and a few turned shapes: a phone's lite path drops the small media and the lamp.
 */
import * as THREE from 'three'
import type {HomePlan, Rect} from '@/lib/life/hood/places/home'
import type {InteriorKit} from '@/lib/life/hood/places/interior'
import {roomEnv, surfaceMaterial} from './surfaces'
import {transistor} from '../handThing'
import {radioPrint} from '../human/print'

export type InteriorCtx = {
  scene: THREE.Group; plan: HomePlan; kit: InteriorKit; lite: boolean
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  keep: <T extends {dispose(): void}>(x: T) => T
  put: (mat: THREE.Material, r: Rect, y0: number, y1: number) => THREE.Mesh
  /** hidden while the one lens films (what hangs on a cut wall) */ hang: <T extends THREE.Object3D>(m: T) => T
  /** sinks with the walls while the lens films */ cutWall: (m: THREE.Mesh) => THREE.Mesh
  /** the flat's outer footprint */ all: Rect
}

/** the pieces built, by name: the test and the shots read it */
export type InteriorBuilt = {pieces: string[]
  /** what the flat made in Blender takes over when it arrives (`roomKit.ts`): the windows and their shutters, the kitchen's
   *  tiles and sink, the painted contact shadows (the bake has the real ones) and the skirting */
  kitTakes: THREE.Object3D[]}

/** the family's radio where it stands at home: the one his father has at the table. Its aerial is out of it (it is what the boy holds up) */
export function familyRadio(keep: <T extends {dispose(): void}>(o: T) => T, shadow: boolean): THREE.Mesh {
  const m = new THREE.Mesh(keep(transistor(false)), keep(new THREE.MeshStandardMaterial({map: keep(radioPrint()), vertexColors: true, roughness: 0.55})))
  m.name = 'home-radio'; m.scale.setScalar(1.45); m.position.y = 0.125 * 1.45 / 2; m.castShadow = shadow; return m }
export function dressInterior(c: InteriorCtx): InteriorBuilt {
  const {plan: p, kit, std, keep, put, hang, cutWall, all, lite} = c
  const pieces: string[] = [], kitTakes: THREE.Object3D[] = []
  const mark = () => c.scene.children.length, takeFrom = (m: number) => kitTakes.push(...c.scene.children.slice(m))
  const y = p.y, R = p.rooms, L = R.living, K = R.kitchen, H = R.hall, B = R.room
  const env = roomEnv()
  const mat = (hex: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(std(hex, {roughness: 0.6, ...(env ? {envMap: env, envMapIntensity: 0.4} : {}), ...o}))
  const dark = mat('#26221f', {roughness: 0.55}), black = mat('#151517', {roughness: 0.35}), chrome = mat('#c9ccd0', {roughness: 0.25, metalness: 0.8})
  const cream = mat('#e9e2d2', {roughness: 0.7}), beige = mat('#d8cdb6', {roughness: 0.45}), white = mat('#eeefec', {roughness: 0.35})
  const turned = (g: THREE.BufferGeometry, m: THREE.Material, x: number, yy: number, z: number, rx = 0, rz = 0) => { const o = new THREE.Mesh(keep(g), m); o.position.set(x, yy, z); o.rotation.set(rx, 0, rz); c.scene.add(o); return o }
  const sb = p.things.find(b => b.id === 'sideboard'), tv = p.things.find(b => b.id === 'tv'), table = p.things.find(b => b.id === 'table'), sofa = p.things.find(b => b.id === 'sofa')

  /* the windows: a frame and a cross bar round each pane, and the town's shutters */
  const frameM = mat(kit.window === 'trisim' || kit.window === 'louvre' ? '#e8e4da' : '#f1efe8', {roughness: 0.5})
  const shutterM = kit.window === 'louvre' ? mat('#4e6b57', {roughness: 0.7}) : kit.window === 'leaf' ? mat('#5d4632', {roughness: 0.75}) : mat('#8a7a64', {roughness: 0.8})
  const windowsAt = mark()
  for (const id of ['living', 'kitchen', 'room'] as const) {
    const q = R[id], zc = (q.z0 + q.z1) / 2, x = q.x0 + 0.02, y0 = y + 1.0, y1 = y + 2.1, z0 = zc - 0.7, z1 = zc + 0.7
    const bar = (r: Rect, a: number, b: number) => hang(put(frameM, r, a, b))
    bar({x0: x, x1: x + 0.04, z0: z0 - 0.06, z1: z0}, y0 - 0.06, y1 + 0.06); bar({x0: x, x1: x + 0.04, z0: z1, z1: z1 + 0.06}, y0 - 0.06, y1 + 0.06)
    bar({x0: x, x1: x + 0.04, z0, z1}, y1, y1 + 0.06); bar({x0: x - 0.02, x1: x + 0.09, z0: z0 - 0.08, z1: z1 + 0.08}, y0 - 0.06, y0)  // the sill
    bar({x0: x, x1: x + 0.03, z0: zc - 0.02, z1: zc + 0.02}, y0, y1)
    if (kit.window === 'trisim') { // the roll-down shutter, let half down against the afternoon, its slats catching the light
      const down = id === 'room' ? 0.55 : 0.38, yb = y1 - (y1 - y0) * down
      for (let s = yb; s < y1 - 0.01; s += 0.055) hang(put(shutterM, {x0: x + 0.035, x1: x + 0.05, z0, z1}, s, s + 0.045))
      hang(put(dark, {x0: x + 0.03, x1: x + 0.06, z0: z0 - 0.04, z1: z1 + 0.04}, y1 + 0.06, y1 + 0.16))  // the roller box
      hang(put(dark, {x0: x + 0.04, x1: x + 0.05, z0: z1 + 0.08, z1: z1 + 0.1}, y0 - 0.3, y1))           // the strap
    } else if (kit.window === 'louvre' || kit.window === 'leaf') { // two leaves, folded half open
      for (const sd of [-1, 1] as const) { const za = sd < 0 ? z0 : z1 - 0.28, zb = za + 0.28
        if (kit.window === 'louvre') for (let s = y0 + 0.04; s < y1 - 0.04; s += 0.07) hang(put(shutterM, {x0: x + 0.04, x1: x + 0.07, z0: za, z1: zb}, s, s + 0.04))
        else hang(put(shutterM, {x0: x + 0.04, x1: x + 0.07, z0: za, z1: zb}, y0, y1))
        hang(put(shutterM, {x0: x + 0.04, x1: x + 0.07, z0: za, z1: zb}, y1 - 0.05, y1)) }
    } else { // the north: a sash with its meeting rail and a net curtain
      bar({x0: x, x1: x + 0.04, z0, z1}, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.03)
      hang(put(keep(std('#f4f2ec', {roughness: 1, transparent: true, opacity: 0.55})), {x0: x + 0.06, x1: x + 0.065, z0, z1}, y0 + 0.05, (y0 + y1) / 2))
    }
    pieces.push(`window-${kit.window}`)
  }
  takeFrom(windowsAt)

  /* the oil-painted dado, to a child's shoulder, round the living room and the hall (the kitchen keeps its own) */
  if (kit.walls.dado && kit.walls.dadoH > 0) {
    const dado = keep(surfaceMaterial(std, 'oil-paint', kit.walls.dado, {lite, repeat: [6, 1], scale: 0.3}))
    const line = mat('#3c3a36', {roughness: 0.4}), h = kit.walls.dadoH, e = 0.012
    const runs: Rect[] = [
      {x0: all.x0, x1: all.x0 + e, z0: L.z0, z1: L.z1},           // the back wall
      {x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z0 + e},                 // the hall's two walls
      {x0: H.x0, x1: H.x1, z0: H.z1 - e, z1: H.z1},
      {x0: all.x0, x1: all.x0 + e, z0: B.z0, z1: B.z1},             // his room's back wall
    ]
    for (const r of runs) { cutWall(put(dado, r, y, y + h)); if (h + 0.02 <= 0.95) put(line, {...r, x0: r.x0 - 0.001, x1: r.x1 + 0.001}, y + h, y + h + 0.02); else hang(put(line, r, y + h, y + h + 0.02)) }
    pieces.push('dado')
  }

  /* the kitchen's tiles behind the stove and the worktop */
  const kitchenAt = mark()
  { const tile = kit.kitchen.tile, kind = tile === 'zellige' ? 'zellige' : tile === 'brick' ? 'tile-brick' : 'tile-square'
    const tint = tile === 'zellige' ? '#3f7a86' : tile === 'band' ? '#f0ece2' : '#f2efe8'
    const tm = keep(surfaceMaterial(std, kind, tint, {lite, repeat: [8, 2], scale: 0.7}))
    hang(put(tm, {x0: all.x0 + 0.001, x1: all.x0 + 0.014, z0: K.z0 + 0.2, z1: K.z1 - 0.2}, y + 0.9, y + 1.5))
    if (tile === 'band') hang(put(mat('#355a74', {roughness: 0.2}), {x0: all.x0 + 0.014, x1: all.x0 + 0.018, z0: K.z0 + 0.2, z1: K.z1 - 0.2}, y + 1.3, y + 1.36))
    pieces.push(`tiles-${tile}`)
    // the sink in the worktop by the stove: a steel basin, a swan-neck tap, the drying rack beside it
    const st = p.things.find(b => b.id === 'stove')
    if (st) { const sz = st.z1 - 0.75, top = y + st.h
      put(mat('#a9aeb3', {roughness: 0.2, metalness: 0.85}), {x0: st.x0 + 0.1, x1: st.x1 - 0.1, z0: sz, z1: sz + 0.48}, top - 0.005, top + 0.004)
      put(mat('#5c6166', {roughness: 0.3, metalness: 0.7}), {x0: st.x0 + 0.16, x1: st.x1 - 0.16, z0: sz + 0.05, z1: sz + 0.43}, top + 0.004, top + 0.006)
      put(chrome, {x0: st.x0 + 0.04, x1: st.x0 + 0.07, z0: sz + 0.22, z1: sz + 0.26}, top, top + 0.3)
      put(chrome, {x0: st.x0 + 0.04, x1: st.x0 + 0.24, z0: sz + 0.22, z1: sz + 0.26}, top + 0.27, top + 0.3)
      if (!lite) for (let k = 0; k < 4; k++) put(cream, {x0: st.x0 + 0.2 + k * 0.05, x1: st.x0 + 0.21 + k * 0.05, z0: sz - 0.32, z1: sz - 0.08}, top, top + 0.2)
      pieces.push('sink') } }
  takeFrom(kitchenAt)

  /* contact: a soft shadow on the floor under every piece of furniture, and the skirting where the floor meets the wall
     (terrazzo skirting round the Mediterranean, a painted board in the north) — what makes a box stand on a floor */
  const contactAt = mark()
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')
    if (g) { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
      const tex = keep(new THREE.CanvasTexture(cv)), shade = keep(new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, color: '#20160e'}))
      const plane = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2))
      for (const b of p.things) { if (b.id.startsWith('wall') || b.id === 'counter') continue
        const o = new THREE.Mesh(plane, shade); o.scale.set(b.x1 - b.x0 + 0.35, 1, b.z1 - b.z0 + 0.35); o.position.set((b.x0 + b.x1) / 2, y + 0.004, (b.z0 + b.z1) / 2); o.renderOrder = 1; c.scene.add(o) }
      pieces.push('contact-shadows') }
  }
  { const skirt = kit.town && (kit.window === 'trisim' || kit.window === 'louvre') ? keep(surfaceMaterial(std, 'tile-square', '#a39b8c', {lite, repeat: [20, 1], scale: 0.3})) : mat('#efe9dc', {roughness: 0.5})
    const e = 0.018, hgt = 0.09
    const runs: Rect[] = [
      {x0: all.x0, x1: all.x0 + e, z0: all.z0, z1: all.z1},
      {x0: all.x0, x1: L.x1, z0: all.z0, z1: all.z0 + e}, {x0: all.x0, x1: L.x1, z0: all.z1 - e, z1: all.z1},
      {x0: L.x1 - e, x1: L.x1, z0: all.z0, z1: H.z0}, {x0: L.x1 - e, x1: L.x1, z0: H.z1, z1: all.z1},
      {x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z0 + e}, {x0: H.x0, x1: H.x1, z0: H.z1 - e, z1: H.z1},
    ]
    for (const r of runs) put(skirt, r, y, y + hgt)
    pieces.push('skirting') }
  takeFrom(contactAt)

  /* the radio of the decade on the sideboard, beside the family's albums */
  if (sb) {
    const top = y + sb.h, x0 = sb.x0 + 0.06, zc = sb.z0 + 0.62, fx = (w: number) => ({x0, x1: x0 + w})
    if (kit.radio === 'radio-valve') { // a wooden cabinet set with a cloth grille and two knobs
      const wd = mat('#5a3a22', {roughness: 0.45})
      put(wd, {...fx(0.24), z0: zc - 0.24, z1: zc + 0.24}, top, top + 0.3)
      put(wd, {...fx(0.22), z0: zc - 0.2, z1: zc + 0.2}, top + 0.3, top + 0.36)
      put(mat('#b9a27c', {roughness: 1}), {x0: x0 + 0.24, x1: x0 + 0.245, z0: zc - 0.18, z1: zc + 0.06}, top + 0.08, top + 0.26)
      for (const dz of [0.1, 0.18]) turned(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), cream, x0 + 0.255, top + 0.1, zc + dz, 0, Math.PI / 2)
    } else if (kit.radio === 'radio-transistor') { // the family's own: the one Dad has at his table, the boy carries and THE VOICE IN THE RAIN plays (handThing.ts)
      const m = familyRadio(keep, !lite); m.position.set(x0 + 0.12, top + m.position.y, zc); m.rotation.y = Math.PI / 2 - 0.18; c.scene.add(m)
    } else if (kit.radio === 'radio-cassette') { // the cassette radio: two speakers in chrome rings, the deck between them, the lit dial over it, a handle and an aerial
      const face = x0 + 0.14, round = (r: number, h: number, m: Parameters<typeof turned>[1], x: number, yy: number, z: number) => turned(new THREE.CylinderGeometry(r, r, h, 28), m, x, yy, z, 0, Math.PI / 2)
      put(mat('#2c2d30', {roughness: 0.4}), {...fx(0.14), z0: zc - 0.27, z1: zc + 0.27}, top, top + 0.26)
      for (const dz of [-0.18, 0.18]) { round(0.082, 0.01, chrome, face, top + 0.1, zc + dz); round(0.074, 0.016, black, face, top + 0.1, zc + dz); round(0.05, 0.019, mat('#3e3f43', {roughness: 0.9}), face, top + 0.1, zc + dz); round(0.018, 0.026, dark, face, top + 0.1, zc + dz) }
      // the deck's little window, its two hubs, and the keys under it
      put(chrome, {x0: face, x1: face + 0.004, z0: zc - 0.085, z1: zc + 0.085}, top + 0.055, top + 0.155); put(black, {x0: face, x1: face + 0.007, z0: zc - 0.076, z1: zc + 0.076}, top + 0.064, top + 0.146)
      for (const dz of [-0.035, 0.035]) round(0.017, 0.012, cream, face + 0.004, top + 0.105, zc + dz)
      for (let k = 0; k < 5; k++) put(cream, {x0: face, x1: face + 0.016, z0: zc - 0.078 + k * 0.032, z1: zc - 0.05 + k * 0.032}, top + 0.018, top + 0.04)
      // the dial: warm in the half dark, its needle on the match
      put(mat('#f0dccb', {roughness: 0.4, emissive: new THREE.Color('#ffb991'), emissiveIntensity: 0.75}), {x0: face, x1: face + 0.005, z0: zc - 0.17, z1: zc + 0.17}, top + 0.194, top + 0.236)
      for (let k = 0; k < 15; k++) put(dark, {x0: face, x1: face + 0.0065, z0: zc - 0.155 + k * 0.022, z1: zc - 0.153 + k * 0.022}, top + (k % 3 ? 0.218 : 0.208), top + 0.232)
      put(mat('#c8321f', {roughness: 0.4}), {x0: face, x1: face + 0.009, z0: zc + 0.045, z1: zc + 0.05}, top + 0.192, top + 0.238)
      for (const dz of [-0.22, 0.22]) round(0.022, 0.03, chrome, face + 0.008, top + 0.215, zc + dz)
      put(chrome, {x0: x0 + 0.05, x1: x0 + 0.08, z0: zc - 0.2, z1: zc + 0.2}, top + 0.3, top + 0.32); for (const dz of [-0.2, 0.185]) put(chrome, {x0: x0 + 0.05, x1: x0 + 0.08, z0: zc + dz, z1: zc + dz + 0.015}, top + 0.26, top + 0.32)
      put(chrome, {x0: x0 + 0.03, x1: x0 + 0.04, z0: zc + 0.24, z1: zc + 0.25}, top + 0.26, top + 0.62)
    } else { // the hi-fi: amplifier, tuner and deck stacked, two speakers either side
      for (let k = 0; k < 3; k++) put(k === 1 ? mat('#3a3b3f', {roughness: 0.3}) : black, {...fx(0.3), z0: zc - 0.2, z1: zc + 0.2}, top + k * 0.09, top + k * 0.09 + 0.085)
      put(mat('#7fb7c9', {roughness: 0.2, emissive: new THREE.Color('#4a8fa6'), emissiveIntensity: 0.6}), {x0: x0 + 0.3, x1: x0 + 0.302, z0: zc - 0.08, z1: zc + 0.04}, top + 0.12, top + 0.15)
      for (const dz of [-0.36, 0.36]) put(black, {...fx(0.22), z0: zc + dz - 0.1, z1: zc + dz + 0.1}, top, top + 0.36)
    }
    pieces.push(kit.radio)
    // the family's albums, one on the other, and the folded newspaper on them
    put(mat('#3f4f3c', {roughness: 0.8}), {x0: x0, x1: x0 + 0.26, z0: sb.z1 - 0.38, z1: sb.z1 - 0.08}, top, top + 0.05)
    put(mat('#6b2f2a', {roughness: 0.8}), {x0: x0 + 0.02, x1: x0 + 0.25, z0: sb.z1 - 0.36, z1: sb.z1 - 0.1}, top + 0.05, top + 0.095)
    put(cream, {x0: x0 + 0.03, x1: x0 + 0.24, z0: sb.z1 - 0.34, z1: sb.z1 - 0.12}, top + 0.095, top + 0.1)
    pieces.push('photo-album')
  }

  /* the telephone in the hall, on its little shelf by the door */
  { const sx0 = H.x0 + 0.25, sx1 = H.x0 + 0.7, sz0 = H.z1 - 0.3, sz1 = H.z1, sy = y + 0.9
    put(mat('#5e3f29', {roughness: 0.55}), {x0: sx0, x1: sx1, z0: sz0, z1: sz1}, sy - 0.03, sy)
    put(dark, {x0: sx0 + 0.02, x1: sx0 + 0.05, z0: sz1 - 0.06, z1: sz1}, sy - 0.2, sy - 0.03)
    const px = (sx0 + sx1) / 2, pz = (sz0 + sz1) / 2
    if (kit.phone === 'phone-rotary') { const body = mat('#2b2a2a', {roughness: 0.25})
      put(body, {x0: px - 0.1, x1: px + 0.1, z0: pz - 0.1, z1: pz + 0.1}, sy, sy + 0.08)
      turned(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20), cream, px + 0.07, sy + 0.07, pz, 0, -0.6)
      put(body, {x0: px - 0.12, x1: px - 0.06, z0: pz - 0.11, z1: pz + 0.11}, sy + 0.08, sy + 0.12)
    } else if (kit.phone === 'phone-push') {
      put(beige, {x0: px - 0.1, x1: px + 0.1, z0: pz - 0.09, z1: pz + 0.09}, sy, sy + 0.06)
      put(beige, {x0: px - 0.12, x1: px - 0.06, z0: pz - 0.1, z1: pz + 0.1}, sy + 0.06, sy + 0.1)
      put(mat('#8d867a', {roughness: 0.5}), {x0: px - 0.02, x1: px + 0.08, z0: pz - 0.05, z1: pz + 0.05}, sy + 0.06, sy + 0.065)
    } else {
      put(white, {x0: px - 0.06, x1: px + 0.06, z0: pz - 0.06, z1: pz + 0.06}, sy, sy + 0.04)
      put(mat('#4a4c50', {roughness: 0.3}), {x0: px - 0.025, x1: px + 0.025, z0: pz - 0.02, z1: pz + 0.02}, sy + 0.02, sy + 0.2)
    }
    pieces.push(kit.phone) }

  /* how the flat is kept warm or cool */
  for (const w of kit.warmth) {
    if (w === 'heater-kerosene' && sofa) { // the round kerosene heater by the sofa, its little window glowing
      const hx = sofa.x1 + 0.45, hz = sofa.z0 + 0.25
      turned(new THREE.CylinderGeometry(0.2, 0.22, 0.48, 16), mat('#46606e', {roughness: 0.5, metalness: 0.3}), hx, y + 0.24, hz)
      turned(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 16), chrome, hx, y + 0.5, hz)
      put(mat('#c6643a', {emissive: new THREE.Color('#b8502a'), emissiveIntensity: 0.8}), {x0: hx + 0.19, x1: hx + 0.215, z0: hz - 0.05, z1: hz + 0.05}, y + 0.12, y + 0.22)
    } else if (w === 'radiator-panel') { for (const id of ['living', 'kitchen', 'room'] as const) { const q = R[id], zc = (q.z0 + q.z1) / 2
        for (let k = -6; k <= 6; k++) put(white, {x0: q.x0 + 0.04, x1: q.x0 + 0.12, z0: zc + k * 0.08 - 0.025, z1: zc + k * 0.08 + 0.025}, y + 0.2, y + 0.8) }
    } else if (w === 'ac-split') { // the split unit high on the wall over the television
      if (tv) hang(put(white, {x0: tv.x0 - 0.1, x1: tv.x1 + 0.1, z0: L.z0 + 0.01, z1: L.z0 + 0.22}, y + 2.25, y + 2.55))
    } else if (w === 'ac-window') { // the box in the bedroom window
      const zc = (B.z0 + B.z1) / 2; hang(put(beige, {x0: B.x0 + 0.02, x1: B.x0 + 0.38, z0: zc - 0.32, z1: zc + 0.32}, y + 1.0, y + 1.42))
    }
    pieces.push(w)
  }

  /* the media of the decade by the television, and the lamp over the table: the full machine only */
  if (!lite && tv) {
    for (const m of kit.media) {
      if (m === 'vhs-player') put(black, {x0: tv.x0 + 0.12, x1: tv.x1 - 0.12, z0: tv.z1, z1: tv.z1 + 0.012}, y + 0.32, y + 0.4)
      else if (m === 'cassette-rack') { const rx = tv.x1 + 0.08
        put(mat('#6a4a30', {roughness: 0.6}), {x0: rx, x1: rx + 0.14, z0: tv.z0, z1: tv.z0 + 0.12}, y, y + 0.55)
        for (let k = 0; k < 8; k++) put(mat(['#e8e2d6', '#2f3540', '#9a3b32', '#d8d2c2'][k % 4]!, {roughness: 0.5}), {x0: rx + 0.02, x1: rx + 0.12, z0: tv.z0 + 0.12, z1: tv.z0 + 0.125}, y + 0.06 + k * 0.06, y + 0.1 + k * 0.06) }
      else { const rx = tv.x1 + 0.3
        put(black, {x0: rx, x1: rx + 0.15, z0: tv.z0, z1: tv.z0 + 0.15}, y, y + 0.95)
        for (let k = 0; k < 10; k++) put(chrome, {x0: rx + 0.02, x1: rx + 0.13, z0: tv.z0 + 0.15, z1: tv.z0 + 0.152}, y + 0.08 + k * 0.085, y + 0.1 + k * 0.085) }
      pieces.push(m)
    }
    if (table) { const lx = (table.x0 + table.x1) / 2, lz = (table.z0 + table.z1) / 2, top = y + p.ceiling
      hang(turned(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), dark, lx, top - 0.3, lz))
      const shade = kit.lamp === 'lamp-glass-dome' ? turned(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#f2ead8', {roughness: 0.3, emissive: new THREE.Color('#f0c7b0'), emissiveIntensity: 0.6, side: THREE.DoubleSide}), lx, top - 0.82, lz)
        : kit.lamp === 'lamp-fluorescent-ring' ? turned(new THREE.TorusGeometry(0.18, 0.025, 8, 24), mat('#f4f6f8', {emissive: new THREE.Color('#e8f0f6'), emissiveIntensity: 0.9}), lx, top - 0.62, lz, Math.PI / 2)
        : turned(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 20, 1, true), mat('#d9cfbd', {roughness: 1, emissive: new THREE.Color('#e2b69c'), emissiveIntensity: 0.35, side: THREE.DoubleSide}), lx, top - 0.71, lz)
      hang(shade); pieces.push(kit.lamp) }
  }
  return {pieces, kitTakes}
}
