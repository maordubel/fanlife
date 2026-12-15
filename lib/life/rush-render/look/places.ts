/**
 * LIFE · the street — THE WORKER's places built in 3D (owner, 1.12.2026; map: `lib/life/hood/places/worker.ts`, audit:
 * `docs/life/places-from-the-worker.md`). The plates were the modelling references: silhouette, proportions, materials,
 * palette. No picture of theirs is in the world, no text, no logo, no person.
 *
 *  · `dressKiosk`  — Rafi's kiosk (`kiosk`, `kiosk00`, `kiosk10`, `street`): a plastered booth with a hatch over a
 *    counter, a lit glass case under it, shelves of bottles and packets behind, a blue-grey dado inside, a fluorescent
 *    tube, a striped awning, the chest freezer by the door (the rounded pale one of the 80s, the white box later), the
 *    glass-door drinks fridge from the 2000s, a crate stack and a newspaper rack. Every club; Athens keeps its periptero.
 *  · `dressPlaces` — the ground's street front (`bloomOldGates`, `approach`; `bloomNewPlaza` from 2019): pilasters,
 *    turnstile bays, ticket windows, two lattice floodlight masts; for Tel Aviv the old main stand's roof over the wall
 *    or the new ground's white perforated wrap and roof truss. Tel Aviv's bus canopy (`busStation`). Hapoel's hall
 *    (`ussExt`, `ussHall`): the worn hall under its green gabled roof and clerestory, and inside, the parquet, the
 *    raked red seats on three sides, the red trusses; the inside is drawn only when he is near its doors.
 * Every part of a place is one merged, vertex-coloured mesh (a draw or two a place); every colour through the club's
 * policy; never yellow.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Level} from '@/lib/life/rush/level'
import type {PlacesLook} from '@/lib/life/hood/places/worker'
import {HALL, type HallPlan} from '@/lib/life/hood/places/hall'
import {label, shelfShade} from './wares'
import {painted, signMarks} from './town'
import {streetKit, type StreetKit} from '@/lib/life/hood/era'

type Keep = <T extends {dispose(): void}>(x: T) => T
type Part = [THREE.BufferGeometry, string]

/** a box by its two corners (x0..x1, y0..y1, z0..z1) */
const bx = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
/** a box of size (w, h, d) turned about x by `ax` then placed at (x, y, z) */
const tilted = (w: number, h: number, d: number, ax: number, x: number, y: number, z: number, az = 0) => new THREE.BoxGeometry(w, h, d).rotateX(ax).rotateZ(az).translate(x, y, z)
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; return o }

/** muted wares: the bottles and packets on a kiosk's shelves (no brand, no word; banned hues dropped) */
const WARES = ['#7a3b34', '#3b4a62', '#d8d2c4', '#5a6b52', '#8a5a3c', '#9aa3ad', '#6a4a5c', '#c9c2b4', '#2f3540', '#a8573e']

export type KioskCtx = {detailed?: boolean; scene: THREE.Object3D; at: {x: number; z: number}; skin: VoxelSkin; look: PlacesLook; night: boolean; keep: Keep; banned: (hex: string) => boolean; rnd: () => number; /** the street's year (lib/life/hood/era.ts) */ year?: number | null}

/** Rafi's kiosk: the booth stands on the west pavement against the home block's row, its hatch to the street (+x) */
export function dressKiosk(c: KioskCtx): THREE.Group {
  const {at, keep, look} = c, ok = (h: string, fb: string) => c.banned(h) ? fb : h
  const g = new THREE.Group(); g.name = 'worker-kiosk'; g.position.set(at.x, 0.16, at.z); c.scene.add(g)
  const kit = streetKit(c.year ?? null), tags: string[] = [kit.freezer, kit.crate, kit.chair, kit.sign, kit.bottles, kit.graffiti, 'tube-fluorescent', ...(kit.newsRack ? ['news-rack'] : []), ...(kit.fridge ? ['fridge-glass'] : [])]
  const plaster = '#d8cfbd', worn = '#c4b9a5', concrete = '#bdb6aa', dado = ok('#7f97a6', '#8e9a96'), steel = '#5d6168', wood = '#6b4a32', cream = '#efe8d8'
  const p: Part[] = []
  // the shell: back, two sides, the roof slab with its lip, the header over the hatch, the plinth under the glass case
  p.push([bx(-0.9, -0.78, 0, 2.6, -1.3, 1.3), plaster], [bx(-0.9, 0.9, 0, 2.6, -1.3, -1.18), worn], [bx(-0.9, 0.9, 0, 2.6, 1.18, 1.3), worn])
  p.push([bx(-0.98, 1.02, 2.6, 2.74, -1.38, 1.38), concrete], [bx(0.78, 0.9, 2.22, 2.6, -1.18, 1.18), plaster], [bx(0.78, 0.92, 0, 0.26, -1.18, 1.18), steel])
  // the counter: a laminate top proud of the hatch, its edge strip
  p.push([bx(0.55, 1.18, 0.98, 1.04, -1.2, 1.2), '#8a7f72'], [bx(1.15, 1.18, 0.9, 1.04, -1.2, 1.2), steel])
  // the dado inside, a blue-grey band to a child's shoulder; three shelf boards proud of the back wall; the phone
  p.push([bx(-0.78, -0.76, 0, 1.25, -1.18, 1.18), dado], [bx(-0.78, 0.78, 0, 1.25, -1.18, -1.16), dado], [bx(-0.78, 0.78, 0, 1.25, 1.16, 1.18), dado])
  for (const y of [0.95, 1.4, 1.85]) p.push([bx(-0.78, -0.5, y, y + 0.03, -1.15, 1.15), wood])
  p.push([bx(0.2, 0.36, 1.5, 1.72, -1.16, -1.1), '#22252a'])
  // the chest freezer by the door: the rounded pale one of the 80s, the white box with a band later
  if (kit.freezer === 'freezer-round') { p.push([bx(-0.7, 0.4, 0, 0.78, -2.05, -1.42), '#b9ccd0'], [tilted(1.1, 0.1, 0.63, 0, -0.15, 0.83, -1.735), '#d4dfe0']) }
  else { p.push([bx(-0.7, 0.4, 0, 0.82, -2.05, -1.42), '#eceae4'], [bx(-0.71, 0.41, 0.42, 0.56, -2.06, -1.41), ok(c.skin.p, '#6b6f78')], [bx(-0.7, 0.4, 0.82, 0.86, -2.05, -1.42), '#c9ccd0']) }
  // a stack of bottle crates and the newspaper rack on the other side
  // crates: slatted wood before the 80s, plastic after (the dark red and grey of the bottlers, never a brand)
  for (let k = 0; k < 3; k++) p.push([bx(-0.75, -0.2, k * 0.3, k * 0.3 + 0.28, 1.42, 1.92), kit.crate === 'crate-wood' ? (k % 2 ? '#8a6a48' : '#7a5a3c') : k % 2 ? '#4a4f56' : ok('#7a2e2a', '#5d5a56')])
  for (let k = 0; k < 3; k++) for (const zz of [1.42, 1.9]) p.push([bx(-0.76, -0.19, k * 0.3 + 0.24, k * 0.3 + 0.28, zz, zz + 0.02), '#2a2b2e'])
  if (kit.newsRack) { p.push([bx(0.3, 0.33, 0, 1.3, 1.45, 1.48), steel], [bx(0.3, 0.33, 0, 1.3, 2.02, 2.05), steel])
    for (let k = 0; k < 4; k++) p.push([tilted(0.06, 0.34, 0.54, 0, 0.36, 0.35 + k * 0.26, 1.75, -0.25), k % 2 ? cream : '#cfc8b8']) }
  // two chairs by the freezer for the men who sit there: wooden before the monobloc, the white plastic one after
  for (const [cz, yaw] of [[-2.75, 0.3], [-3.45, -0.5]] as const) { const cx = 0.15
    if (kit.chair === 'chair-monobloc') p.push([bx(cx - 0.22, cx + 0.22, 0.42, 0.46, cz - 0.22, cz + 0.22).rotateY(0), '#eceae4'], [bx(cx - 0.22, cx - 0.18, 0.46, 0.86, cz - 0.22, cz + 0.22), '#eceae4'], [bx(cx - 0.2, cx + 0.2, 0, 0.42, cz - 0.2, cz + 0.2).scale(1, 1, 1), '#e2e0da'])
    else p.push([bx(cx - 0.21, cx + 0.21, 0.42, 0.46, cz - 0.21, cz + 0.21), wood], [bx(cx - 0.21, cx - 0.17, 0.46, 0.9, cz - 0.21, cz + 0.21), wood], ...[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([dx, dz]) => [bx(cx + dx! - 0.02, cx + dx! + 0.02, 0, 0.42, cz + dz! - 0.02, cz + dz! + 0.02), wood] as Part))
    void yaw }
  // the drinks fridge with its glass door (the frame; the lit door is in the glow mesh)
  if (kit.fridge) p.push([bx(-0.76, -0.2, 0, 1.95, 0.62, 1.16), '#e6e4df'])
  const shell = mesh(keep(painted(p)), keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.82})), 'kiosk-shell'); shell.userData.era = tags; g.add(shell)

  // what glows: the shelves of wares behind the counter, the glass case, the tube, the fridge door
  const shelves = keep(canvasTex(512, 384, x => {
    x.fillStyle = '#e4dccb'; x.fillRect(0, 0, 512, 384)
    const wares = WARES.filter(h => !c.banned(h))
    for (let r = 0; r < 4; r++) { const y0 = 20 + r * 92
      x.fillStyle = '#5e4632'; x.fillRect(0, y0 + 78, 512, 8)
      for (let px = 6; px < 506;) { const w = 9 + Math.floor(c.rnd() * 12), h = 30 + Math.floor(c.rnd() * 44); x.fillStyle = wares[Math.floor(c.rnd() * wares.length)]!
        // the top shelves are bottles (slim glass ones before the 90s, fat plastic ones after), the lower packets and cans
        const bw = kit.bottles === 'bottles-glass' ? Math.max(7, w * 0.6) : w * 1.25
        if (r < 2) { x.fillRect(px, y0 + 78 - h, bw, h); x.fillRect(px + bw / 2 - 2, y0 + 78 - h - (kit.bottles === 'bottles-glass' ? 14 : 6), 4, kit.bottles === 'bottles-glass' ? 14 : 6) } else x.fillRect(px, y0 + 78 - h * 0.7, w * 2, h * 0.7)
        if (c.detailed) {
          const height = r < 2 ? h : h * .7
          label(x, px, y0 + 78 - height, r < 2 ? bw : w * 2, height, r + w, r < 2)
        }
        x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(px + 1, y0 + 78 - h * 0.7, 2, h * 0.5); px += (r < 2 ? (kit.bottles === 'bottles-glass' ? Math.max(7, w * 0.6) : w * 1.25) : w * 2) + 2 } }
    if (c.detailed) for (let r = 0; r < 4; r++) shelfShade(x, 8 + 92 * r, 512, 92)
  }))
  const caseTex = keep(canvasTex(256, 96, x => { x.fillStyle = '#cfc6b4'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#7d7568'; x.fillRect(0, 46, 256, 4)
    const wares = WARES.filter(h => !c.banned(h)); for (const y of [10, 56]) for (let px = 4; px < 252; px += 14) { x.fillStyle = wares[Math.floor(c.rnd() * wares.length)]!; x.fillRect(px, y, 11, 30); if (c.detailed) label(x, px, y, 11, 30, px) } }))
  // one atlas, one draw for everything lit in the kiosk: the shelves (0..512 × 0..384), the glass case, the sign, the
  // fridge's door and the tube (a white corner)
  const signC = (() => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d')!
    if (kit.sign === 'sign-neon') { x.fillStyle = '#1d1f24'; x.fillRect(0, 0, 512, 96); x.shadowColor = '#ff7a5a'; x.shadowBlur = 14; signMarks(x, 512, 96, '#ffb3a0', c.rnd) }
    else if (kit.sign === 'sign-lightbox') { x.fillStyle = '#efe8d8'; x.fillRect(0, 0, 512, 96); signMarks(x, 512, 96, ok(c.skin.p, '#3b4250'), c.rnd) }
    else { x.fillStyle = '#16181c'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#e8f0f6'; x.fillRect(0, 40, 512, 14); signMarks(x, 512, 40, '#cfe0ec', c.rnd) }
    return cv })()
  const atlas = keep(canvasTex(1024, 512, x => { x.fillStyle = '#000000'; x.fillRect(0, 0, 1024, 512)
    x.drawImage(shelves.image as HTMLCanvasElement, 0, 0, 512, 384); x.drawImage(caseTex.image as HTMLCanvasElement, 512, 0, 256, 96); x.drawImage(signC, 512, 128, 512, 96)
    x.fillStyle = '#bccbd4'; x.fillRect(768, 0, 256, 96); x.fillStyle = '#ffffff'; x.fillRect(992, 480, 32, 32) }))
  shelves.dispose(); caseTex.dispose()
  const quad = (w: number, h: number, px: number, py: number, pz: number, yaw: number, u: [number, number, number, number]) => { const q = new THREE.PlaneGeometry(w, h).rotateY(yaw).translate(px, py, pz), uv = q.attributes.uv!
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u[0] + (u[2] - u[0]) * uv.getX(k), 1 - (u[3] - (u[3] - u[1]) * uv.getY(k))); return q }
  // (atlas rectangles in pixels: x0, y0, x1, y1 over 1024 × 512, flipped to uv)
  const px = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => [x0 / 1024, y0 / 512, x1 / 1024, y1 / 512]
  const tubeG = new THREE.BoxGeometry(0.05, 0.05, 1.3).translate(0, 2.52, 0); { const uv = tubeG.attributes.uv!; for (let k = 0; k < uv.count; k++) uv.setXY(k, 1000 / 1024, 1 - 500 / 512) }
  const litParts = [quad(2.3, 1.75, -0.765, 1.32, 0, Math.PI / 2, px(0, 0, 512, 384)), quad(2.3, 0.7, 0.925, 0.62, 0, Math.PI / 2, px(512, 0, 768, 96)),
    quad(2.3, 0.34, 0.91, 2.41, 0, Math.PI / 2, px(512, 128, 1024, 224)), tubeG.index ? tubeG.toNonIndexed() : tubeG,
    ...(kit.fridge ? [quad(0.48, 1.6, -0.48, 1.0, 1.165, Math.PI, px(768, 0, 1024, 96))] : [])].map(q => q.index ? q.toNonIndexed() : q)
  const litM = new THREE.Mesh(keep(mergeGeometries(litParts)!), keep(new THREE.MeshBasicMaterial({map: atlas, color: new THREE.Color('#ffffff').multiplyScalar(c.night ? 1.1 : 0.82), toneMapped: false})))
  litM.name = 'kiosk-lit'; litM.userData.era = [kit.sign, 'tube-fluorescent', kit.bottles]; litM.userData.detail = 1.4; g.add(litM)
  shell.userData.detail = 1.6
  // the wall's marks of the years on the kiosk's side over the freezer: painted slogans in brush, sprayed tags, stencils (no letter you could read)
  { const gt = keep(canvasTex(256, 128, x => { x.clearRect(0, 0, 256, 128); const ink = [ok('#8a2a24', '#3b4250'), '#1d1f24', '#3b4a62', '#5a6b52'].filter(h => !c.banned(h))
      if (kit.graffiti === 'graffiti-brush') { x.lineCap = 'round'; x.lineWidth = 11; x.strokeStyle = ink[0]!; x.globalAlpha = 0.75; for (let k = 0; k < 6; k++) { const bx0 = 18 + k * 36; x.beginPath(); x.moveTo(bx0, 40 + c.rnd() * 10); x.lineTo(bx0 + 10 + c.rnd() * 14, 44 + c.rnd() * 30); x.stroke() } x.lineWidth = 6; x.beginPath(); x.moveTo(14, 98); x.lineTo(236, 92); x.stroke() }
      else if (kit.graffiti === 'graffiti-tag') { x.lineWidth = 4; x.globalAlpha = 0.85; for (let k = 0; k < 3; k++) { x.strokeStyle = ink[k % ink.length]!; x.beginPath(); let px = 20 + k * 70, py = 60 + k * 8; x.moveTo(px, py); for (let s2 = 0; s2 < 7; s2++) { px += 8 + c.rnd() * 6; py += (c.rnd() - 0.5) * 40; x.quadraticCurveTo(px - 10, py - 30 * c.rnd(), px, py) } x.stroke() } }
      else { x.globalAlpha = 0.7; x.fillStyle = '#2a2b2e'; for (let k = 0; k < 2; k++) { const cx = 70 + k * 110; x.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 14 : 34, t = a * Math.PI / 5; x.lineTo(cx + Math.cos(t) * r, 64 + Math.sin(t) * r) } x.fill() } } }))
    const gm = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.5, 0.75)), keep(new THREE.MeshStandardMaterial({map: gt, transparent: true, roughness: 0.9, depthWrite: false})))
    gm.position.set(0, 1.55, -1.305); gm.rotation.y = Math.PI; gm.userData.era = kit.graffiti; g.add(gm) }

  // the awning: stripes of the club's colour and cream, sloping out over the counter, a scalloped valance at its edge
  const stripe = ok(c.skin.p, '#7a3b2e')
  const awnTex = keep(canvasTex(256, 64, x => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#efe8d8' : stripe; x.fillRect(i * 16, 0, 16, 64) } }))
  const awn = keep(new THREE.MeshStandardMaterial({map: awnTex, roughness: 0.9, side: THREE.DoubleSide}))
  const run = 1.05, drop = 0.42, len = Math.hypot(run, drop)
  const slope = new THREE.PlaneGeometry(2.9, len).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2 + Math.atan2(drop, run), Math.PI / 2, 0, 'YXZ'))).translate(0.92 + run / 2, 2.5 - drop / 2, 0)
  const valance = new THREE.PlaneGeometry(2.9, 0.2).rotateY(Math.PI / 2).translate(0.92 + run, 2.5 - drop - 0.1, 0)
  const awning = new THREE.Mesh(keep(mergeGeometries([slope, valance])!), awn); awning.userData.detail = 1.5; g.add(awning)
  return g
}

export type PlacesCtx = {
  scene: THREE.Scene; level: Level; skin: VoxelSkin; look: PlacesLook; lite: boolean; night: boolean
  keep: Keep; banned: (hex: string) => boolean; rnd: () => number
  /** the floor the hall's people stand on (registered like every floor) */ floor: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
}
export type Places = {/** the hall's inside is drawn only while he is near it */ update(x: number, z: number): void; /** QA probe */ probe(): {gate: string; masts: number; canopy: boolean; hall: boolean; hallInside: boolean; bus: string | null}}

export function dressPlaces(c: PlacesCtx): Places {
  const {level, keep, look} = c, hood = level.hood
  const ok = (h: string, fb: string) => c.banned(h) ? fb : h
  const root = new THREE.Group(); root.name = 'worker-places'; c.scene.add(root)
  const mat = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.86}))
  const glow = keep(new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(c.night ? 1.5 : 0.85)}))
  const solid: Part[] = [], lights: Part[] = [], tags: string[] = []
  let gateKind = 'none', masts = 0, canopy = false

  /* ---- the ground's street front: the wall the gate is cut through, after Bloomfield's gates and the approach ---- */
  const stand = hood?.stand
  if (stand) {
    const zf = stand.wallZ + 1, gw = stand.gate.w, W = 23, concrete = '#9e978b', pil = '#b4ada0', dark = '#26282d'
    const steel = look.ground === 'ground' ? '#4a4f58' : ok('#3b5f8a', '#56605c')
    gateKind = look.ground
    // pilasters standing proud of the wall, every bay
    for (let x = -W + 1.2; x <= W - 1.2; x += 5.6) if (Math.abs(x) > gw / 2 + 1.4) solid.push([bx(x - 0.28, x + 0.28, 0, 10, zf, zf + 0.26), pil])
    // the turnstile bays: a dark opening, the bars of the gate, the lit number box over it
    for (const sx of [-1, 1]) for (const k of [0, 1]) { const x = sx * (gw / 2 + 4.4 + k * 5.6)
      solid.push([bx(x - 1.15, x + 1.15, 0, 2.7, zf, zf + 0.04), dark])
      for (let i = 0; i < 7; i++) solid.push([bx(x - 1.05 + i * 0.35, x - 1.0 + i * 0.35, 0, 2.6, zf + 0.04, zf + 0.09), steel])
      solid.push([bx(x - 1.2, x + 1.2, 2.6, 2.72, zf + 0.04, zf + 0.12), steel])
      lights.push([bx(x - 0.3, x + 0.3, 3.0, 3.35, zf + 0.04, zf + 0.06), '#d9e4ee']) }
    // the ticket windows at either end, a shelf under each
    for (const sx of [-1, 1]) { const x = sx * (W - 3.2); lights.push([bx(x - 0.7, x + 0.7, 1.1, 1.9, zf + 0.02, zf + 0.04), '#e9dcc8']); solid.push([bx(x - 0.85, x + 0.85, 1.02, 1.1, zf, zf + 0.3), concrete]) }
    if (look.ground === 'bloomfield-old') {
      // the main stand's back over the wall, its flat roof cantilevered toward the street, a fascia, the props under it
      solid.push([bx(-W - 6, W + 6, 10, 15.5, zf - 6, zf - 4), concrete], [bx(-W - 7, W + 7, 15.5, 15.9, zf - 7, zf - 1.6), '#5d6168'], [bx(-W - 7, W + 7, 15.2, 15.9, zf - 1.7, zf - 1.5), steel])
      for (let x = -W - 4; x <= W + 4; x += 7.5) solid.push([bx(x - 0.15, x + 0.15, 10, 15.5, zf - 4, zf - 3.7), '#6b6f75'])
      for (let x = -W - 3; x <= W + 3; x += 2.4) solid.push([bx(x - 0.7, x + 0.7, 12.2, 13.4, zf - 3.99, zf - 3.95), dark])
    } else if (look.ground === 'bloomfield-new') {
      // the white perforated wrap from the pavement up past the wall, open over the gate, and the roof truss along its top
      const holes = keep(canvasTex(128, 128, x => { x.fillStyle = '#f1efe9'; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'destination-out'
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(i * 16 + 8 + (j % 2) * 4, j * 16 + 8, 3.4 + (i % 3), 5.2, 0, 0, Math.PI * 2); x.fill() } }))
      holes.wrapS = holes.wrapT = THREE.RepeatWrapping
      for (const [x0, x1, y0, y1] of [[-W - 6, -gw / 2 - 1.5, 3.2, 21], [gw / 2 + 1.5, W + 6, 3.2, 21], [-gw / 2 - 1.5, gw / 2 + 1.5, 8.5, 21]] as const) {
        const t = holes.clone(); keep(t); t.repeat.set((x1 - x0) / 1.6, (y1 - y0) / 1.6); t.needsUpdate = true
        const m = new THREE.MeshStandardMaterial({map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6}); keep(m)
        const pm = new THREE.Mesh(keep(new THREE.PlaneGeometry(x1 - x0, y1 - y0)), m); pm.position.set((x0 + x1) / 2, (y0 + y1) / 2, zf + 1.4); root.add(pm) }
      for (let x = -W - 6; x <= W + 6; x += 2.4) solid.push([bx(x - 0.1, x + 0.1, 0, 21, zf + 1.3, zf + 1.36), '#e6e3dc'])
      // the roof truss: two chords and the diagonals, white
      solid.push([bx(-W - 8, W + 8, 21, 21.35, zf - 1, zf + 1.6), '#eeece6'], [bx(-W - 8, W + 8, 24.2, 24.5, zf - 1, zf - 0.6), '#eeece6'])
      for (let x = -W - 8, k = 0; x < W + 8; x += 3, k++) { const len = Math.hypot(3, 3.2); solid.push([tilted(0.18, len, 0.18, 0, x + 1.5, 22.8, zf - 0.8, (k % 2 ? 1 : -1) * Math.atan2(3, 3.2)), '#e6e3dc']) }
    } else {
      // anywhere else: a band of the club's colour along the wall's top, a cornice
      solid.push([bx(-W, W, 9.2, 9.8, zf, zf + 0.12), ok(c.skin.p, '#6b6f78')], [bx(-W - 0.2, W + 0.2, 9.8, 10.1, zf - 0.2, zf + 0.3), pil])
    }
    // two lattice floodlight masts over the roofs, either side of the road (approach): four legs, rings, the lamp frame
    for (const sx of [-1, 1]) { const mx = sx * 34, mz = zf - 14, H = 38; masts++
      for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]] as const) solid.push([bx(mx + dx - 0.09, mx + dx + 0.09, 0, H, mz + dz - 0.09, mz + dz + 0.09), '#4a4e55'])
      for (let y = 4; y < H; y += 4) { solid.push([bx(mx - 0.75, mx + 0.75, y, y + 0.08, mz - 0.75, mz - 0.67), '#4a4e55'], [bx(mx - 0.75, mx + 0.75, y, y + 0.08, mz + 0.67, mz + 0.75), '#4a4e55']) }
      solid.push([bx(mx - 3.2, mx + 3.2, H, H + 3.2, mz - 0.3, mz + 0.1), '#3a3d44'])
      lights.push([bx(mx - 3.0, mx + 3.0, H + 0.2, H + 3.0, mz + 0.1, mz + 0.14), '#eef3fa']) }
  }

  /* ---- Tel Aviv's bus canopy (busStation): a concrete slab on two banded pillars, a bench, the tubes under it ---- */
  if (look.busStop === 'canopy' && hood && level.crossings[1] !== undefined) {
    const z = level.crossings[1] + 18, x0 = level.half + 0.6, x1 = level.walk - 0.4
    solid.push([bx(x0, x1, 3.0, 3.28, z - 3.2, z + 3.2), '#b8b2a6'], [bx(x0, x1, 3.28, 3.34, z - 3.2, z + 3.2), '#8c877e'])
    for (const dz of [-2.6, 2.6]) solid.push([bx(x0 + 0.1, x0 + 0.45, 0.16, 1.4, z + dz - 0.18, z + dz + 0.18), ok('#8a3b30', '#6b5a50')], [bx(x0 + 0.1, x0 + 0.45, 1.4, 3.0, z + dz - 0.18, z + dz + 0.18), '#e4ddd0'])
    solid.push([bx(x1 - 0.55, x1 - 0.1, 0.58, 0.64, z - 1.6, z + 1.6), '#6b4a32'], [bx(x1 - 0.12, x1 - 0.06, 0.64, 1.05, z - 1.6, z + 1.6), '#6b4a32'])
    for (const dz of [-1.4, 1.4]) solid.push([bx(x1 - 0.5, x1 - 0.15, 0.16, 0.58, z + dz - 0.05, z + dz + 0.05), '#3a3d44'])
    solid.push([bx(x1 - 0.08, x1 - 0.02, 1.4, 2.4, z + 1.9, z + 2.9), '#2f3338'])
    lights.push([bx(x1 - 0.06, x1 - 0.05, 1.5, 2.3, z + 1.95, z + 2.85), '#dfe6ea'])
    for (const dz of [-1.6, 1.6]) lights.push([bx((x0 + x1) / 2 - 0.04, (x0 + x1) / 2 + 0.04, 2.95, 3.0, z + dz - 0.9, z + dz + 0.9), '#eef3f6'])
    canopy = true
  }

  /* ---- the bus at the stop, of its years (lib/life/hood/era.ts): the 80s high-floor box with a flat front, round lamps,
     roof vents and steps up; the squarer 90s one; the low-floor rounded 2000s one; the 2010s one with its LED band and
     roof pod. Every club; Tel Aviv's waits under THE WORKER's canopy, anywhere else at a post. ---- */
  const kit = streetKit(level.hood?.year ?? null)
  let busId: StreetKit['bus'] | null = null
  if (hood && level.crossings[1] !== undefined) {
    const bz = level.crossings[1] + 18, bxc = level.half - 2.2
    busId = kit.bus
    // merged into the places' own two meshes: the bus costs no draw of its own
    const bus = busParts(kit.bus, bxc, bz, ok); solid.push(...bus.solid); lights.push(...bus.glow); tags.push(kit.bus)
    if (look.busStop !== 'canopy') { const px = level.half + 0.6; solid.push([bx(px - 0.05, px + 0.05, 0.16, 2.6, bz - 3.05, bz - 2.95), '#4a4f56'], [bx(px - 0.03, px + 0.03, 2.2, 2.7, bz - 3.3, bz - 2.7), '#e9e4da']) }
  }

  /* ---- Hapoel's hall (Ussishkin): outside always, inside near its doors ---- */
  let inside: THREE.Group | null = null, hallAt: HallPlan | null = null
  const H = hood?.hall
  if (H && look.hall === 'ussishkin') {
    hallAt = H
    const {x0, x1} = H.lot, z0 = H.lot.z0, zf = H.frontZ, E = H.eaves, R = H.ridge, y = 0.16, T = 0.3, D = H.door
    const wall = '#bdb4a3', wallDark = '#a39a89', roof = ok('#4f6b55', '#5d6266'), door = ok('#4a5a52', '#4a4f56'), zc = (z0 + zf) / 2, halfD = (zf - z0) / 2
    // the walls: the front, open at the doors; the back; the gables
    solid.push([bx(x0, D.x - D.w / 2, 0, E, zf - T, zf), wall], [bx(D.x + D.w / 2, x1, 0, E, zf - T, zf), wall], [bx(D.x - D.w / 2, D.x + D.w / 2, 3.6, E, zf - T, zf), wall], [bx(x0, x1, 0, E, z0, z0 + T), wall])
    solid.push([bx(x0, x0 + T, 0, E, z0, zf), wall], [bx(x1 - T, x1, 0, E, z0, zf), wall])
    // the plinth and the weathering: darker at the foot, patches of old paint (faded colour, no words)
    solid.push([bx(x0 - 0.05, x1 + 0.05, 0, 1.0, zf, zf + 0.06), wallDark])
    for (let i = 0; i < 7; i++) { const px = x0 + 2 + c.rnd() * (x1 - x0 - 6), w = 1.5 + c.rnd() * 3, py = 1.4 + c.rnd() * 4
      if (Math.abs(px + w / 2 - D.x) < D.w) continue
      solid.push([bx(px, px + w, py, py + 0.8 + c.rnd() * 1.6, zf, zf + 0.025), [ok(c.skin.p, '#8a8f99'), '#d9d2c2', '#9aa0a6', '#8b7f72'][i % 4]!]) }
    // the gable ends: a triangle in each end wall up to the ridge
    const gable = (x: number) => { const s = new THREE.Shape(); s.moveTo(-halfD, 0); s.lineTo(halfD, 0); s.lineTo(0, R - E); s.closePath()
      return new THREE.ExtrudeGeometry(s, {depth: T, bevelEnabled: false}).rotateY(Math.PI / 2).translate(x, E, zc) }
    solid.push([gable(x0), wall], [gable(x1 - T), wall])
    // the roof: two slopes to a clerestory, the clerestory's glass band, the upper roof to the ridge
    const lowRun = halfD - 4.5, lowRise = 1.5, lowLen = Math.hypot(lowRun, lowRise), aLow = Math.atan2(lowRise, lowRun)
    for (const s of [-1, 1]) {
      solid.push([tilted(x1 - x0 + 1, 0.22, lowLen + 0.6, s * aLow, (x0 + x1) / 2, E + lowRise / 2 + 0.1, zc + s * (halfD - lowRun / 2)), roof])
      solid.push([bx(x0, x1, E + lowRise, E + lowRise + 1.0, zc + s * 4.5 - 0.12, zc + s * 4.5 + 0.12), '#7d8288'])
      lights.push([bx(x0 + 0.5, x1 - 0.5, E + lowRise + 0.15, E + lowRise + 0.85, zc + s * (4.5 + 0.13), zc + s * (4.5 + 0.14)), c.night ? '#e8dcc8' : '#8fa1ad'])
      const upRun = 4.5, upRise = R - (E + lowRise + 1.0), upLen = Math.hypot(upRun, upRise)
      solid.push([tilted(x1 - x0 + 1, 0.22, upLen + 0.5, s * Math.atan2(upRise, upRun), (x0 + x1) / 2, E + lowRise + 1.0 + upRise / 2 + 0.1, zc + s * upRun / 2), roof]) }
    // the windows under the eaves of the front, the big steel doors (the middle pair folded back), a step
    for (let x = x0 + 1.5; x < x1 - 1.5; x += 2.2) lights.push([bx(x, x + 1.6, E - 1.6, E - 0.6, zf + 0.01, zf + 0.03), c.night ? '#e8dcc8' : '#6f7e88'])
    for (const dx of [-8.5, 8.5]) solid.push([bx(D.x + dx - 1.6, D.x + dx + 1.6, 0, 3.4, zf, zf + 0.08), door])
    for (const s of [-1, 1]) solid.push([bx(D.x + s * (D.w / 2) - 0.08 * (s + 1), D.x + s * (D.w / 2) + 0.08 * (1 - s), 0, 3.4, zf, zf + 1.6), door])
    solid.push([bx(D.x - D.w / 2 - 0.3, D.x + D.w / 2 + 0.3, 3.4, 3.6, zf, zf + 0.6), '#8f8a80'])
    // two trees on its pavement
    for (const dx of [-11, 11]) { const tx = D.x + dx, tz = zf + 1.6; solid.push([new THREE.CylinderGeometry(0.16, 0.24, 3.4, 6).translate(tx, 1.7, tz), '#5a4636'], [new THREE.CylinderGeometry(0.25, 0.25, 1.0, 6).translate(tx, 0.5, tz), '#e9e4da'])
      for (const [ox, oy, oz, r] of [[0, 4.2, 0, 1.8], [1, 3.6, 0.5, 1.2], [-0.9, 3.7, -0.4, 1.3]] as const) solid.push([new THREE.IcosahedronGeometry(r, 0).translate(tx + ox, oy, tz + oz), ok('#4c6b3c', '#5d6266')]) }

    /* inside: the parquet and its lines, the raked seats, the panels round the court, the trusses, the hoops */
    inside = new THREE.Group(); inside.name = 'hall-inside'; inside.visible = false; root.add(inside)
    const parts: Part[] = [], seat = ok(c.skin.p, '#8a8f99'), seatDark = new THREE.Color(seat).multiplyScalar(0.72).getHexString()
    const ix0 = x0 + T, ix1 = x1 - T, iz0 = z0 + T, iz1 = zf - T
    const parquet = keep(canvasTex(512, 256, x => { for (let r = 0; r < 32; r++) for (let k = 0; k < 6; k++) { const l = 128 + Math.floor(c.rnd() * 30); x.fillStyle = `rgb(${l + 40},${l},${l - 50})`; x.fillRect(k * 86 + (r % 2) * 43, r * 8, 86, 8) }
      const ct = H.court, sx = 512 / (ix1 - ix0), sz = 256 / (iz1 - iz0), X = (v: number) => (v - ix0) * sx, Z = (v: number) => (v - iz0) * sz
      x.strokeStyle = '#efe8d8'; x.lineWidth = 3; x.strokeRect(X(ct.x0), Z(ct.z0), (ct.x1 - ct.x0) * sx, (ct.z1 - ct.z0) * sz)
      const mx = X((ct.x0 + ct.x1) / 2), mz = Z((ct.z0 + ct.z1) / 2); x.beginPath(); x.moveTo(mx, Z(ct.z0)); x.lineTo(mx, Z(ct.z1)); x.stroke(); x.beginPath(); x.ellipse(mx, mz, 1.8 * sx, 1.8 * sz, 0, 0, Math.PI * 2); x.stroke()
      for (const e of [ct.x0, ct.x1]) { const d = e === ct.x0 ? 1 : -1; x.beginPath(); x.ellipse(X(e), mz, 6.75 * sx, 6.75 * sz, 0, d > 0 ? -Math.PI / 2 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI * 1.5); x.stroke(); x.strokeRect(Math.min(X(e), X(e + d * 5.8)), mz - 2.45 * sz, 5.8 * sx, 4.9 * sz) } }))
    const floorM = keep(c.floor(new THREE.MeshStandardMaterial({map: parquet, roughness: 0.32, metalness: 0.1})))
    const fl = new THREE.Mesh(keep(new THREE.PlaneGeometry(ix1 - ix0, iz1 - iz0).rotateX(-Math.PI / 2)), floorM); fl.position.set((ix0 + ix1) / 2, y + 0.005, (iz0 + iz1) / 2); fl.receiveShadow = true; inside.add(fl)
    // the seats: each row a concrete step and a strip of seats on it (two shades, so the rows read)
    for (const s of H.stands) for (let r = 0; r < s.rows; r++) {
      const rh = (r + 1) * 0.42, d = 0.8, t = r * d
      // (each row's seats stop either side of the stand's aisle: places/hall.ts → HALL.aisle; the top row is a walk, no seats)
      const sc = r % 2 ? seat : `#${seatDark}`, top = r === s.rows - 1, A = HALL.aisle
      if (s.face === 'z') { const a = (s.x0 + s.x1) / 2; parts.push([bx(s.x0, s.x1, 0, y + rh, s.z1 - t - d, s.z1 - t), '#8d8980'])
        if (!top) for (const [u, v] of [[s.x0 + 0.2, a - A], [a + A, s.x1 - 0.2]] as const) parts.push([bx(u, v, y + rh, y + rh + 0.42, s.z1 - t - d + 0.1, s.z1 - t - d + 0.5), sc]) }
      else { const sgn = s.face === 'x0' ? 1 : -1, ex = s.face === 'x0' ? s.x1 : s.x0, a = (s.z0 + s.z1) / 2
        parts.push([bx(ex - sgn * (t + d), ex - sgn * t, 0, y + rh, s.z0, s.z1), '#8d8980'])
        if (!top) for (const [u, v] of [[s.z0 + 0.2, a - A], [a + A, s.z1 - 0.2]] as const) parts.push([bx(ex - sgn * (t + d - 0.1), ex - sgn * (t + d - 0.5), y + rh, y + rh + 0.42, u, v), sc]) } }
    // the band of painted panels along the foot of the stands (the club's colour, cream, a dark one)
    const panelZ = H.stands[0]!.z1, band = [ok(c.skin.p, '#8a8f99'), '#efe8d8', ok(c.skin.s, '#3b4250')]
    for (let x = ix0 + 6, i = 0; x < ix1 - 6; x += 2.4, i++) parts.push([bx(x, x + 2.3, y, y + 0.9, panelZ, panelZ + 0.06), band[i % 3]!])
    // the trusses under the roof, the club's colour like THE WORKER's red steel; lamps between them
    const steel = ok(c.skin.p, '#6b6f78')
    for (let x = ix0 + 2.5; x < ix1; x += 5) {
      parts.push([bx(x - 0.12, x + 0.12, E - 0.6, E - 0.35, iz0, iz1), steel])
      for (const s of [-1, 1]) { const run = halfD, rise = R - E - 0.6, len = Math.hypot(run, rise); parts.push([tilted(0.24, 0.24, len, s * Math.atan2(rise, run), x, E - 0.35 + rise / 2, zc + s * run / 2), steel]) }
      for (let k = -3; k <= 3; k++) { const zz = zc + k * (halfD / 3.5), hh = (R - E - 0.6) * (1 - Math.abs(k) / 3.5); if (hh > 0.3) parts.push([bx(x - 0.08, x + 0.08, E - 0.35, E - 0.35 + hh, zz - 0.08, zz + 0.08), steel]) }
      lights.push([bx(x + 2.2, x + 2.8, E - 0.2, E - 0.1, zc - 3, zc + 3), '#eef3f6']) }
    // the two hoops at the ends of the court
    for (const e of [H.court.x0, H.court.x1]) { const d = e === H.court.x0 ? 1 : -1, zm = (H.court.z0 + H.court.z1) / 2
      parts.push([bx(e - d * 1.6, e - d * 1.3, y, y + 3.4, zm - 0.12, zm + 0.12), '#3a3d44'], [bx(e - d * 1.3, e + d * 1.2, y + 3.2, y + 3.32, zm - 0.06, zm + 0.06), '#3a3d44'])
      parts.push([bx(e + d * 1.15, e + d * 1.22, y + 2.9, y + 3.95, zm - 0.9, zm + 0.9), '#efeeea'], [new THREE.TorusGeometry(0.23, 0.02, 4, 12).rotateX(Math.PI / 2).translate(e + d * 1.45, y + 3.05, zm), ok('#c8582e', '#8a8f99')]) }
    // the inner face of the walls: a darker dado round the court
    parts.push([bx(ix0, ix1, y, y + 1.4, iz1 - 0.02, iz1), '#8f8676'])
    inside.add(mesh(keep(painted(parts)), mat, 'hall-inside'))
  }

  if (solid.length) { const m = mesh(keep(painted(solid)), mat, 'worker-places'); m.userData.era = tags; root.add(m) }
  if (lights.length) { const m = mesh(keep(painted(lights)), glow, 'worker-places-glow'); m.userData.era = tags; root.add(m) }
  // the small things go off the camera at a distance with the street's detail pass (look/detail.ts reads userData)
  return {
    update(x, z) { if (inside && hallAt) inside.visible = x > hallAt.lot.x0 - 14 && x < hallAt.lot.x1 + 14 && z > hallAt.lot.z0 - 6 && z < hallAt.frontZ + 16 },
    probe: () => ({gate: gateKind, masts, canopy, hall: !!hallAt, hallInside: !!inside?.visible, bus: busId}),
  }
}

/** a bus of its years, nose toward the ground (−z), its door side to the pavement (+x) */
function busParts(id: StreetKit['bus'], cx: number, cz: number, ok: (h: string, fb: string) => string): {solid: Part[]; glow: Part[]} {
  const solid: Part[] = [], glow: Part[] = [], L = 5.6, W = 1.25
  const old = id === 'bus-80s', mid = id === 'bus-90s', low = id === 'bus-00s' || id === 'bus-10s'
  const y0 = old ? 0.5 : mid ? 0.42 : 0.26, top = old ? 3.15 : 3.05
  const body = old ? '#e6dfcf' : mid ? '#ebe8e0' : '#f0efeb', band = old ? ok('#4f6b5a', '#5a5f66') : mid ? ok('#55708a', '#5a5f66') : '#3a3f47', glass = '#20262d', dark = '#1d1f24'
  const B = (x0: number, x1: number, y0_: number, y1: number, z0: number, z1: number, c: string) => solid.push([bx(cx + x0, cx + x1, y0_, y1, cz + z0, cz + z1), c])
  // the body; the rounded ones bevel their front top edge, the boxes keep it square
  B(-W, W, y0, top - (low ? 0.15 : 0), -L + (low ? 0.25 : 0), L, body)
  if (low) solid.push([new THREE.BoxGeometry(2 * W, 0.6, 0.7).rotateX(-0.6).translate(cx, top - 0.35, cz - L + 0.42), body])
  // the skirt band (the 80s and 90s liveries) or the dark lower band (later)
  B(-W - 0.01, W + 0.01, y0, y0 + (low ? 0.3 : 0.5), -L - 0.01, L + 0.01, band)
  // the windows: small panes between thick pillars in the 80s, wider in the 90s, one continuous dark glass later
  const wy0 = old ? 1.6 : mid ? 1.45 : 1.15, wy1 = old ? 2.55 : mid ? 2.6 : 2.7
  B(-W - 0.02, W + 0.02, wy0, wy1, -L + 1.2, L - 0.3, glass)
  if (!low) { const step = old ? 1.05 : 1.45, pw = old ? 0.18 : 0.1; for (let z = -L + 1.2; z <= L - 0.3; z += step) B(-W - 0.03, W + 0.03, wy0, wy1, z - pw / 2, z + pw / 2, body) }
  // the windscreen: flat and upright with a split in the 80s; one sheet, raked, later
  B(-W + 0.08, W - 0.08, old ? 1.25 : 1.0, old ? 2.75 : 2.7, -L - 0.03, -L + 0.02, glass); if (old) B(-0.04, 0.04, 1.25, 2.75, -L - 0.05, -L, body)
  // the doors on the pavement side: two leaves and the steps (high floor) or a flush door (low floor)
  for (const dz of [-L + 0.5, 0.2]) { B(W, W + 0.02, y0 + 0.05, top - 0.5, dz, dz + 1.15, glass); B(W + 0.02, W + 0.03, y0 + 0.05, top - 0.5, dz + 0.55, dz + 0.6, body) }
  // wheels and arches
  for (const wz of [-L + (old ? 1.6 : 1.4), L - 2.4]) for (const s of [-1, 1]) solid.push([new THREE.CylinderGeometry(0.5, 0.5, 0.28, 12).rotateZ(Math.PI / 2).translate(cx + s * (W - 0.12), 0.5, cz + wz), dark])
  // the bumper and the lamps: round in the 80s, square in the 90s, slim later
  B(-W - 0.02, W + 0.02, y0 - 0.05, y0 + 0.2, -L - 0.08, -L + 0.05, '#2a2c30')
  for (const s of [-1, 1]) { const lx = cx + s * (W - 0.32)
    if (old) for (const d of [0, 0.26]) glow.push([new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10).rotateX(Math.PI / 2).translate(lx - s * d, y0 + 0.42, cz - L - 0.03), '#f4efe6'])
    else glow.push([bx(lx - (mid ? 0.18 : 0.24), lx + (mid ? 0.18 : 0.24), y0 + 0.35, y0 + (mid ? 0.55 : 0.45), cz - L - 0.04, cz - L - 0.02), '#f4f1ea']) }
  // the destination: a dim roll sign in a box (80s, 90s), a bright band of LEDs (2010s)
  B(-W + 0.15, W - 0.15, top - 0.42, top - 0.1, -L - 0.04, -L + 0.02, dark)
  glow.push([bx(cx - W + 0.25, cx + W - 0.25, top - 0.36, top - 0.16, cz - L - 0.06, cz - L - 0.04), id === 'bus-10s' ? '#ffa45c' : '#d9d2c0'])
  // the roof: vents on the 80s and 90s boxes, the air-conditioning pod on the later ones
  if (!low) for (const z of [-2, 1.5]) B(-0.4, 0.4, top, top + 0.12, z - 0.4, z + 0.4, '#bdb6aa')
  else B(-0.9, 0.9, top - 0.15, top + 0.28, 1.2, 4.6, '#d9d8d4')
  return {solid, glow}
}
