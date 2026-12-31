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
 *    or the new ground's white perforated wrap and roof truss. Tel Aviv's bus canopy (`busStation`). The club hall
 *    (`ussExt`, `ussHall`): the worn hall under its green gabled roof and clerestory, and inside, the parquet, the
 *    raked red seats on three sides, the red trusses; the inside is drawn only when he is near its doors.
 * Every part of a place is one merged, vertex-coloured mesh (a draw or two a place); every colour through the club's
 * policy; never yellow.
 */
import {still} from './painted'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Level} from '@/lib/life/rush/level'
import type {PlacesLook} from '@/lib/life/hood/places/worker'
import {hallSigns, hallStreet} from './hallStreet'
import {buildHall} from './hallBowl'
import {loadHallAsset, type HallAsset} from './hallAsset'
import type {HallFrame} from '../../hood/places/hallStory'
import {bowlToWorld, HALL, HALL_SHELL, hallCentre, type HallPlan} from '@/lib/life/hood/places/hall'
import {cloth} from './hallPrint'
import {label, shelfShade} from './wares'
import {painted, signMarks} from './town'
import {streetKit, type StreetKit} from '@/lib/life/hood/era'
import {paperTown, priced} from '@/lib/life/paperwork'
import {housePaper, pin, pinUp, type Pinned} from './housePrint'

type Keep = <T extends {dispose(): void}>(x: T) => T
type Part = [THREE.BufferGeometry, string]

/** a box by its two corners (x0..x1, y0..y1, z0..z1) */
const bx = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
/** a box of size (w, h, d) turned about x by `ax` then placed at (x, y, z) */
const soft = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 3, r)
const tilted = (w: number, h: number, d: number, ax: number, x: number, y: number, z: number, az = 0) => new THREE.BoxGeometry(w, h, d).rotateX(ax).rotateZ(az).translate(x, y, z)
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = still(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; return o }

/** muted wares: the bottles and packets on a kiosk's shelves (no brand, no word; banned hues dropped) */
const WARES = ['#7a3b34', '#3b4a62', '#d8d2c4', '#5a6b52', '#8a5a3c', '#9aa3ad', '#6a4a5c', '#c9c2b4', '#2f3540', '#a8573e']

export type KioskCtx = {detailed?: boolean; lite?: boolean; scene: THREE.Object3D; at: {x: number; z: number}; skin: VoxelSkin; look: PlacesLook; night: boolean; keep: Keep; banned: (hex: string) => boolean; rnd: () => number; /** the street's year (lib/life/hood/era.ts) */ year?: number | null}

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
  // Rafi's folded sports papers, a change tray and the brown bag set aside for a regular.
  for(let i=0;i<4;i++){
    const h=1.04+i*.019, x=.84+(i%2)*.018
    p.push([bx(x-.16,x+.16,h,h+.019,-.96,-.54),i%2?cream:'#d4c8b6'])
  }
  p.push([bx(.72,.76,1.116,1.123,-.93,-.57),'#843d34'],[bx(.78,.96,1.116,1.123,-.92,-.75),steel])
  for(let i=0;i<5;i++) p.push([bx(.78+i*.037,.794+i*.037,1.116,1.123,-.72,-.57),steel])
  p.push([bx(.86,1.11,1.04,1.068,-.15,.15),wood],[bx(.88,1.09,1.068,1.074,-.13,.13),dado])
  p.push([bx(.71,.91,1.04,1.31,.65,.82),'#af805e'],[bx(.69,.93,1.29,1.33,.68,.8),'#916446'],[bx(.91,.92,1.18,1.24,.68,.79),cream])
  // the dado inside, a blue-grey band to a child's shoulder; three shelf boards proud of the back wall; the phone
  p.push([bx(-0.78, -0.76, 0, 1.25, -1.18, 1.18), dado], [bx(-0.78, 0.78, 0, 1.25, -1.18, -1.16), dado], [bx(-0.78, 0.78, 0, 1.25, 1.16, 1.18), dado])
  for (const y of [0.95, 1.4, 1.85]) p.push([bx(-0.78, -0.5, y, y + 0.03, -1.15, 1.15), wood])
  p.push([bx(0.2, 0.36, 1.5, 1.72, -1.16, -1.1), '#22252a'])
  // the chest freezer by the door: the rounded pale one of the 80s, the white box with a band later
  // (30.12.2026: it was a bare grey box, and the lens stands beside it in half the kiosk's scenes: enamel with round corners on a dark plinth, a rubber seam, two lids with their steel rims and a handle, and a stripe in the club's colour)
  { const round = kit.freezer === 'freezer-round', enamel = round ? '#dfe6e2' : '#eef0ee', r = round ? 0.07 : 0.03
    p.push([bx(-0.64, 0.34, 0, 0.1, -2.0, -1.47), '#33383c'], [soft(1.1, 0.62, 0.63, r).translate(-0.15, 0.4, -1.735), enamel], [soft(1.112, round ? 0.075 : 0.16, 0.642, 0.03).translate(-0.15, 0.5, -1.735), ok(c.skin.p, '#6b6f78')])
    p.push([bx(-0.68, 0.38, 0.7, 0.735, -2.03, -1.44), '#2b2f33'], [soft(1.12, 0.09, 0.65, round ? 0.04 : 0.02).translate(-0.15, 0.775, -1.735), round ? '#c9d3d1' : '#d5d9da'])
    for (const lx of [-0.42, 0.12]) p.push([bx(lx - 0.25, lx + 0.25, 0.818, 0.828, -2.0, -1.47), steel], [bx(lx - 0.225, lx + 0.225, 0.826, 0.834, -1.975, -1.495), '#9fb4bb'], [soft(0.16, 0.025, 0.03, 0.012).translate(lx, 0.848, -1.53), '#e9ecea'])
  }
  // a stack of bottle crates and the newspaper rack on the other side
  // crates: slatted wood before the 80s, plastic after (the dark red and grey of the bottlers, never a brand)
  for (let k = 0; k < 3; k++) p.push([bx(-0.75, -0.2, k * 0.3, k * 0.3 + 0.28, 1.42, 1.92), kit.crate === 'crate-wood' ? (k % 2 ? '#8a6a48' : '#7a5a3c') : k % 2 ? '#4a4f56' : ok('#7a2e2a', '#5d5a56')])
  for (let k = 0; k < 3; k++) for (const zz of [1.42, 1.9]) p.push([bx(-0.76, -0.19, k * 0.3 + 0.24, k * 0.3 + 0.28, zz, zz + 0.02), '#2a2b2e'])
  if (kit.newsRack) { p.push([bx(0.3, 0.33, 0, 1.3, 1.45, 1.48), steel], [bx(0.3, 0.33, 0, 1.3, 2.02, 2.05), steel])
    for (let k = 0; k < 4; k++) p.push([tilted(0.06, 0.34, 0.54, 0, 0.36, 0.35 + k * 0.26, 1.75, -0.25), k % 2 ? cream : '#cfc8b8']) }
  // two chairs by the freezer for the men who sit there: wooden before the monobloc, the white plastic one after
  for (const [cz, yaw] of [[-2.75, 0.3], [-3.45, -0.5]] as const) { const cx = 0.15
    // (the monobloc as it is: a scooped seat on four splayed legs, a back of slats under its rail, two arms: 30.12.2026, it was two white blocks)
    if (kit.chair === 'chair-monobloc') { const at = new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, 0, cz), W = '#eceae4', dim = '#dcd9d1', put = (g2: THREE.BufferGeometry, c2 = W) => p.push([g2.applyMatrix4(at), c2])
      put(soft(0.46, 0.035, 0.44, 0.015).translate(0, 0.43, 0)); put(bx(-0.2, 0.2, 0.36, 0.415, 0.185, 0.2), dim); put(bx(-0.2, 0.2, 0.36, 0.415, -0.2, -0.185), dim)
      for (const lx of [-1, 1]) for (const lz of [-1, 1]) put(new THREE.CylinderGeometry(0.026, 0.019, 0.43, 6).rotateX(lz * -0.1).rotateZ(lx * 0.1).translate(lx * 0.205, 0.213, lz * 0.195), dim)
      for (let q = 0; q < 5; q++) put(bx(-0.011, 0.011, 0, 0.36, -0.031, 0.031).rotateZ(0.16).translate(-0.215, 0.45, -0.152 + q * 0.076))
      put(soft(0.035, 0.09, 0.42, 0.015).rotateZ(0.16).translate(-0.28, 0.83, 0))
      for (const lz of [-1, 1]) { put(soft(0.42, 0.028, 0.055, 0.012).translate(-0.02, 0.64, lz * 0.235)); put(bx(-0.016, 0.016, 0.42, 0.63, -0.02, 0.02).translate(0.165, 0, lz * 0.23), dim) } }
    else p.push([bx(cx - 0.21, cx + 0.21, 0.42, 0.46, cz - 0.21, cz + 0.21), wood], [bx(cx - 0.21, cx - 0.17, 0.46, 0.9, cz - 0.21, cz + 0.21), wood], ...[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([dx, dz]) => [bx(cx + dx! - 0.02, cx + dx! + 0.02, 0, 0.42, cz + dz! - 0.02, cz + dz! + 0.02), wood] as Part))
    }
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
  /* Rafi's own paper (look/housePrint.ts): the board with today's prices hung from the header, his cards on the counter's
     edge, the ice poster over the freezer, the weeklies on their rack and pegged along the wall over the crates */
  { const board = priced(paperTown(c.skin.town), c.year ?? 0), lean = kit.newsRack ? [0, 1, 2, 3].map(k => ({id: (['m-line', 'd-sport', 'm-chips', 'd-front'] as const)[k]!, at: [0.4, 0.37 + k * 0.26, 1.63], right: [0, 0, -1], up: [0.25, 0.97, 0], h: 0.3}) as Pinned).flatMap((q, k) => [q, {...q, id: (['m-wave', 'm-motor', 'm-line', 'm-wave'] as const)[k]!, at: [0.402, q.at[1], 1.88]} as Pinned]) : []
    const cards = (['c-coffee', 'c-seeds', 'c-leah', 'c-credit', 'c-ices'] as const).map((id, i) => pin(id, 'x+', 1.19, 0.9, 0.92 - i * 0.46, 0.2, (i % 2 ? 1 : -1) * 0.025))
    g.add(pinUp([...cards, ...lean, ...(board ? [pin('k-board', 'x+', 1.0, 1.64, 0.78, 0.5)] : [pin('c-papers', 'x+', 1.0, 2.1, 0.8, 0.22)]), pin('k-ices', 'z-', -0.42, 1.5, -1.312, 0.78, 0.02),
      ...(['m-line', 'm-wave', 'm-chips', 'm-motor'] as const).map((id, i) => pin(id, 'z+', -0.62 + i * 0.36, 1.92, 1.312, 0.42, (i % 2 ? 1 : -1) * 0.03)), ...(['d-front', 'd-sport'] as const).map((id, i) => pin(id, 'z+', -0.5 + i * 0.44, 1.38, 1.312, 0.5, (i ? 1 : -1) * 0.02))],
    housePaper({town: c.skin.town, lite: c.lite ?? false, banned: c.banned, own: c.skin.p, keep}), 'kiosk-paper', keep)) }
  // the wall's marks of the years on the kiosk's side over the freezer: painted slogans in brush, sprayed tags, stencils (no letter you could read)
  { const gt = keep(canvasTex(256, 128, x => { x.clearRect(0, 0, 256, 128); const ink = [ok('#8a2a24', '#3b4250'), '#1d1f24', '#3b4a62', '#5a6b52'].filter(h => !c.banned(h))
      // what children chalked there: a heart, a ball, a goal with a number of strokes beside it (six slanted dashes read as nothing: 30.12.2026)
      if (kit.graffiti === 'graffiti-brush') { x.lineCap = x.lineJoin = 'round'; x.lineWidth = 5; x.strokeStyle = '#f3ede0'; x.globalAlpha = 0.62; x.beginPath(); x.moveTo(52, 92); x.bezierCurveTo(4, 58, 30, 22, 52, 46); x.bezierCurveTo(74, 22, 100, 58, 52, 92); x.stroke()
        x.beginPath(); x.arc(134, 82, 17, 0, Math.PI * 2); x.moveTo(121, 74); x.quadraticCurveTo(134, 86, 148, 74); x.moveTo(134, 81); x.lineTo(134, 98); x.stroke(); x.beginPath(); x.moveTo(176, 98); x.lineTo(176, 48); x.lineTo(240, 48); x.lineTo(240, 98); x.stroke(); x.lineWidth = 2; x.beginPath(); for (let k = 1; k < 6; k++) { x.moveTo(176 + k * 10.7, 50); x.lineTo(176 + k * 10.7, 94) } for (const y of [62, 75, 88]) { x.moveTo(178, y); x.lineTo(238, y) } x.stroke() }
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
  /** the city kit's trees stand before the hall already */ planted?: boolean
  scene: THREE.Scene; level: Level; skin: VoxelSkin; look: PlacesLook; lite: boolean; night: boolean
  keep: Keep; banned: (hex: string) => boolean; rnd: () => number
  /** the floor the hall's people stand on (registered like every floor) */ floor: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
}
export type Places = {/** the hall's inside is drawn only while he is near it */ update(x: number, z: number, frame?: HallFrame, time?: number): void; /** QA probe */ probe(): {gate: string; masts: number; canopy: boolean; hall: boolean; hallInside: boolean; bus: string | null}}

export function dressPlaces(c: PlacesCtx): Places {
  const {level, keep, look} = c, hood = level.hood
  const ok = (h: string, fb: string) => c.banned(h) ? fb : h
  const root = new THREE.Group(); root.name = 'worker-places'; c.scene.add(root)
  const mat = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.86}))
  const glow = keep(new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(c.night ? 1.5 : 0.85)}))
  const solid: Part[] = [], lights: Part[] = [], tags: string[] = []
  let gateKind = 'none', masts = 0, canopy = false

  /* ---- the ground's street front: the wall the gate is cut through, after Bloomfield's gates and the approach ---- */
  // (where the real ground stands on its own outline, its piers, doors and masts are that model's: the plan's flat pilasters
  // stood out in the forecourt in front of Gate 5's banner, 23.12.2026)
  const stand = hood?.stand, own = !!hood?.city?.district.groundShape?.length && look.ground !== 'bloomfield-new'
  if (stand && own) gateKind = look.ground
  if (stand && !own) {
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

  /* ---- Shared basketball hall: outside always, inside near its doors ---- */
  let inside: THREE.Group | null = null, hallAt: HallPlan | null = null, asset: HallAsset | null = null, disposed = false
  // the code-drawn outside: its own group, hidden when the Blender building (hallAsset.ts) arrives; kept if it never does
  const shell = new THREE.Group(), shellSolid: Part[] = [], shellLights: Part[] = []
  shell.name = 'hall-outside-code'
  const H = hood?.hall
  if (H) {
    hallAt = H
    // the way to the door (D 0:19): worn asphalt from the front to the street, a concrete step under the doors. Laid as the
    // ground's forecourt is, under the street's own pavements and over the park the map puts there
    { const at = (u: number, v: number) => bowlToWorld(H, u, v), g0 = HALL_SHELL.gable, corner = HALL_SHELL.e2Out[1]![1], end = HALL_SHELL.e2Out[0]![1], a = at(g0, corner - 0.4), b = at(g0 - 7, end + 0.4), w = b.x - a.x, d = b.z - a.z
      const map = keep(new THREE.CanvasTexture(cloth(256, 256, c => { c.fillStyle = '#8b8a87'; c.fillRect(0, 0, 256, 256)
        for (let i = 0; i < 5200; i++) { const n = (k: number) => Math.abs(Math.sin(i * k) * 43758.5453) % 1; c.fillStyle = n(37.7) < 0.55 ? 'rgba(48,46,44,.3)' : 'rgba(196,192,184,.24)'; c.fillRect(n(12.99) * 256, n(78.23) * 256, 1 + n(3.7) * 1.6, 1 + n(5.1) * 1.6) } })))
      map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(w / 3, d / 3); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
      const ap = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), keep(new THREE.MeshStandardMaterial({map, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2})))
      ap.name = 'hall-forecourt'; ap.position.set((a.x + b.x) / 2, 0.026, (a.z + b.z) / 2); ap.receiveShadow = true; root.add(ap)
      solid.push([bx(H.door.x - H.door.w / 2 - 0.15, H.door.x + H.door.w / 2 + 0.15, 0, HALL.y - 0.005, H.frontZ - 0.05, H.frontZ + 0.45), '#8f8b83'], [bx(a.x + 0.4, b.x - 0.4, 0, HALL.y + 0.06, H.frontZ - 0.1, H.frontZ + 0.03), '#6f6a62']) }
    const {x0, x1} = H.lot, z0 = H.lot.z0, zf = H.frontZ, E = H.eaves, R = H.ridge, T = 0.3, D = H.door
    const wall = '#bdb4a3', roof = ok('#3c4941', '#434447'), zc = (z0 + zf) / 2, halfD = (zf - z0) / 2
    // the walls: the front, open at the doors; the back; the gables
    shellSolid.push([bx(x0, D.x - D.w / 2, 0, E, zf - T, zf), wall], [bx(D.x + D.w / 2, x1, 0, E, zf - T, zf), wall], [bx(D.x - D.w / 2, D.x + D.w / 2, 2.14, E, zf - T, zf), wall], [bx(x0, x1, 0, E, z0, z0 + T), wall])
    shellSolid.push([bx(x0, x0 + T, 0, E, z0, zf), wall], [bx(x1 - T, x1, 0, E, z0, zf), wall])
    hallStreet(shell, H, shellSolid, shellLights, keep, ok(c.skin.p,'#413e39'), c.skin.initials, roof, ok('#566540','#666860'), c.night, c.lite, look.hall === 'ussishkin', c.planted)
    // the gable ends: a triangle in each end wall up to the ridge
    const gable = (x: number) => { const s = new THREE.Shape(); s.moveTo(-halfD, 0); s.lineTo(halfD, 0); s.lineTo(0, R - E); s.closePath()
      return new THREE.ExtrudeGeometry(s, {depth: T, bevelEnabled: false}).rotateY(Math.PI / 2).translate(x, E, zc) }
    shellSolid.push([gable(x0), wall], [gable(x1 - T), wall])
    // the roof: two slopes to a clerestory, the clerestory's glass band, the upper roof to the ridge
    const lowRun = halfD - 4.5, lowRise = 1.5, lowLen = Math.hypot(lowRun, lowRise), aLow = Math.atan2(lowRise, lowRun)
    for (const s of [-1, 1]) {
      shellSolid.push([tilted(x1 - x0 + 1, 0.22, lowLen + 0.6, s * aLow, (x0 + x1) / 2, E + lowRise / 2 + 0.1, zc + s * (halfD - lowRun / 2)), roof])
      shellSolid.push([bx(x0, x1, E + lowRise, E + lowRise + 1.0, zc + s * 4.5 - 0.12, zc + s * 4.5 + 0.12), '#7d8288'])
      shellLights.push([bx(x0 + 0.5, x1 - 0.5, E + lowRise + 0.15, E + lowRise + 0.85, zc + s * (4.5 + 0.13), zc + s * (4.5 + 0.14)), c.night ? '#e8dcc8' : '#8fa1ad'])
      const upRun = 4.5, upRise = R - (E + lowRise + 1.0), upLen = Math.hypot(upRun, upRise)
      shellSolid.push([tilted(x1 - x0 + 1, 0.22, upLen + 0.5, s * Math.atan2(upRise, upRun), (x0 + x1) / 2, E + lowRise + 1.0 + upRise / 2 + 0.1, zc + s * upRun / 2), roof]) }
    inside = new THREE.Group(); inside.name = 'hall-inside'; inside.visible = false; root.add(inside)
    if (shellSolid.length) shell.add(mesh(keep(painted(shellSolid)), mat, 'hall-outside-solid'))
    if (shellLights.length) shell.add(mesh(keep(painted(shellLights)), glow, 'hall-outside-glow'))
    root.add(shell)
    // Ussishkin's own years get the Blender building (the same file for every club; only the skin differs)
    if (look.hall === 'ussishkin') void loadHallAsset(c.lite).then(a => {
      // the places may be gone by the time the building arrives (a new street, a left page): never add to a dead root
      if (!a || !hallAt || disposed) return
      asset = a
      const C = hallCentre(hallAt), out = new THREE.Group()
      out.name = 'hall-outside-ussishkin'; out.position.set(C.x, HALL.y, C.z); out.rotation.y = hallAt.bowl.turn
      out.add(a.exterior); hallSigns(out, keep, ok(c.skin.p,'#413e39'), c.skin.initials, c.night, true); root.add(out); shell.visible = false
      keep({dispose() { out.removeFromParent(); if (a.exterior.parent === out) a.exterior.removeFromParent() }})
      previous = ''
    })
  }
  let bowl: ReturnType<typeof buildHall> | undefined, previous = ''
  keep({dispose() { disposed = true; bowl?.dispose() }})

  if (solid.length) { const m = mesh(keep(painted(solid)), mat, 'worker-places'); m.userData.era = tags; root.add(m) }
  if (lights.length) { const m = mesh(keep(painted(lights)), glow, 'worker-places-glow'); m.userData.era = tags; root.add(m) }
  // the small things go off the camera at a distance with the street's detail pass (look/detail.ts reads userData)
  return {
    update(x, z, frame, time = 0) {
      if (!inside || !hallAt) return
      inside.visible = !!frame?.shot || (x > hallAt.lot.x0 - 14 && x < hallAt.lot.x1 + 14 && z > hallAt.lot.z0 - 6 && z < hallAt.frontZ + 16)
      if (!inside.visible) return
      const now: HallFrame = frame ? {...frame, shot: frame.shot ?? frame.scene, night: frame.night ?? c.night} : {year: hood?.year ?? 1990, night: c.night}
      const key = now.year + '/' + (now.shot ?? '') + '/' + (now.night ? 'n' : 'd') + '/' + (now.crest ?? '')
      if (key !== previous) {
        const {p, s, name, initials} = c.skin
        const dark = new THREE.Color(p).getHSL({h: 0,s: 0,l: 0}).l < .65
        const ink = ok(dark ? p : s, '#353238')
        const paper = ok(dark ? s : p, '#fff3de')
        const next = buildHall(hallAt, {ink, paper, name, initials, crest: now.crest}, now, look.hall === 'ussishkin', c.lite, asset)
        bowl?.dispose(); bowl = next; previous = key; inside.add(next.group)
      }
      bowl?.animate(time)
    },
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
