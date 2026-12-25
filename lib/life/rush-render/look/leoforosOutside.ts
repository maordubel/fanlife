/**
 * LIFE · Leoforos from the street (rules life-leoforos-measured, life-stadium-temple): the measured outside of the ground
 * (scripts/life/blender/leoforos/outside.py) set into its real streets by the mapped pitch, and what is written on it: the
 * fourteen gates' numbers, the ground's name under the avenue's cloth, Gate 13's wreath, the supporters' own hand, and our
 * products on the cloth and on the walls. Greek, as every sign in the street. No crest (it needs the club's artwork).
 * One sheet of pictures and one draw for all the writing; one more for the advertisements.
 */
import * as THREE from 'three'
import SHELL from '@/lib/life/hood/leoforos/shell.json'
import {leoforosEra, type Leoforos} from '@/lib/life/hood/leoforos/era'
import type {LeoforosPlace} from '@/lib/life/hood/leoforos/street'
import {roofAds, streetAds} from '../../outdoorAds'
import {headFont} from '../../type'
import {loadOldBloomfield, type OldModel} from './bloomfieldAsset'
import {cutWay} from './cutWay'
import {hangOutdoor, upright, type Hung} from './outdoorPrint'

type V = {x: number; z: number}
/** a place on the wall: where, along which angle, and the way out of the ground */
export type WallSpot = V & {ry: number; out: V}
export type Cell = 'poster0' | 'poster1' | 'poster2' | 'thirteen' | 'pao' | 'name' | 'wreath' | `gate${number}`
export type Sign = {at: WallSpot; u: number; y: number; w: number; h: number; off: number; cell: Cell}

/** the sheet, 1024 square: [x, y, w, h] in its own pixels */
export const SHEET: Readonly<Record<Cell, readonly [number, number, number, number]>> = {
  name: [0, 0, 1024, 80],
  ...Object.fromEntries(Array.from({length: 14}, (_, i) => [`gate${i + 1}`, [(i % 8) * 128, 88 + Math.floor(i / 8) * 96, 120, 88]])) as Record<`gate${number}`, readonly [number, number, number, number]>,
  poster0: [0, 288, 200, 288], poster1: [208, 288, 200, 288], poster2: [416, 288, 200, 288], wreath: [640, 288, 288, 288],
  thirteen: [0, 584, 512, 184], pao: [520, 584, 504, 184],
}
const spot = (g: {x: number; z: number; out: number[]}): WallSpot => ({x: g.x, z: g.z, ry: Math.atan2(-g.out[1]!, g.out[0]!), out: {x: g.out[0]!, z: g.out[1]!}})

/** the bays of bare wall something can be put on: no gate, no steel sheet, no window; not two in a row */
export function wallBays(apart = 6.5): WallSpot[] {
  const out: WallSpot[] = []
  for (const [x, z, ox, oz] of SHELL.free as number[][]) if (SHELL.gates.every(g => Math.hypot(g.x - x!, g.z - z!) > g.w + 3) && out.every(q => Math.hypot(q.x - x!, q.z - z!) > apart)) out.push(spot({x: x!, z: z!, out: [ox!, oz!]}))
  return out
}
/** Pure: everything written on the ground, in its own frame */
export function leoforosSignsAt(): Sign[] {
  const out: Sign[] = []
  for (const g of SHELL.gates) { const at = spot(g), cell = `gate${g.n}` as Cell
    out.push({at, u: g.w + 0.85, y: 2.35, w: 0.95, h: 0.7, off: -0.44, cell}, {at, u: -g.w - 0.85, y: 2.35, w: 0.95, h: 0.7, off: -0.44, cell})
    if (g.n === 13) out.push({at, u: 0, y: 1.78, w: 3.2, h: 3.2, off: -0.06, cell: 'wreath'})
    else if (g.n !== 6) out.push({at, u: 0, y: g.h - 0.62, w: 0.95, h: 0.7, off: -0.06, cell}) }
  for (const [a, b, z] of SHELL.cloth as number[][]) out.push({at: {x: (a! + b!) / 2, z: z!, ry: Math.PI / 2, out: {x: 0, z: -1}}, u: 0, y: 3.86, w: 14, h: 1.05, off: 0.04, cell: 'name'})
  wallBays().forEach((at, i) => { if (i % 3 === 1) return
    if (i % 3 === 0) out.push({at, u: 0, y: 1.9, w: 3.2, h: 1.15, off: 0.1, cell: at.x < 0 ? 'thirteen' : 'pao'})
    else for (const k of [0, 1]) out.push({at, u: k * 0.78 - 0.4, y: 1.75 + k * 0.05, w: 0.72, h: 1.04, off: 0.1, cell: `poster${(i + k) % 3}` as Cell}) })
  return out
}
/** Pure: our products: three to a bay of the avenue's cloth, and one poster on every third free bay of the wall */
export function leoforosAdsAt(year: number): {cloth: Hung[]; wall: Hung[]} {
  const big = roofAds(year), small = streetAds(year); let n = 0
  return {cloth: (SHELL.cloth as number[][]).flatMap(([a, b, z, y0, y1]) => { const h = y1! - y0! - 1.12, w = (b! - a!) / 3; return [0, 1, 2].map(k => upright(big[n++ % big.length]!, b! - w * (k + 0.5), y0! + 1.08, z!, Math.PI, Math.min(w - 0.12, h * 2.6), h)) }),
    wall: wallBays().filter((_, i) => i % 3 === 1).map((q, i) => upright(small[i % small.length]!, q.x + q.out.x * 0.1, 0.75, q.z + q.out.z * 0.1, Math.atan2(q.out.x, q.out.z), 1.3, 1.95))}
}

function sheet(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d')!
  const GREEN = '#1c6a3d', IVORY = '#f1ede2'; g.textAlign = 'center'; g.textBaseline = 'middle'
  { const [x, y, w, h] = SHEET.name; g.fillStyle = '#f4f3ee'; g.fillRect(x, y, w, h); g.fillStyle = GREEN; g.font = headFont(58); g.fillText('ΓΗΠΕΔΟ "ΑΠΟΣΤΟΛΟΣ ΝΙΚΟΛΑΪΔΗΣ"', x + w / 2, y + h / 2 + 3, w - 40) }
  for (let n = 1; n <= 14; n++) { const [x, y, w, h] = SHEET[`gate${n}`]!; g.fillStyle = IVORY; g.fillRect(x, y, w, h); g.fillStyle = GREEN; g.fillRect(x, y, w, 25); g.font = headFont(62); g.fillText(String(n), x + w / 2, y + 59, w - 12); g.fillStyle = IVORY; g.font = headFont(19); g.fillText('ΘΥΡΑ · GATE', x + w / 2, y + 14, w - 10) }
  const poster = (c: Cell, paper: string, ink: string, k: number) => {
    const [x, y, w, h] = SHEET[c]!; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
    g.fillStyle = paper; g.fillRect(x, y, w, h); g.fillStyle = ink
    if (k === 0) { for (let i = 0; i < 5; i++) g.fillRect(x + i * 44, y + 96, 22, 130) }
    else if (k === 1) { g.beginPath(); g.arc(x + w / 2, y + 160, 62, 0, 7); g.fill(); g.strokeStyle = paper; g.lineWidth = 5; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.beginPath(); g.moveTo(x + w / 2 + Math.cos(a) * 24, y + 160 + Math.sin(a) * 24); g.lineTo(x + w / 2 + Math.cos(a) * 62, y + 160 + Math.sin(a) * 62); g.stroke() } }
    else { g.beginPath(); g.moveTo(x, y + 230); g.lineTo(x + w, y + 110); g.lineTo(x + w, y + 170); g.lineTo(x, y + 285); g.fill(); g.fillRect(x + 20, y + 108, 90, 8); g.fillRect(x + 20, y + 124, 64, 8) }
    g.font = headFont(38); g.fillText(k === 2 ? 'ΟΛΟΙ ΕΚΕΙ' : 'ΚΥΡΙΑΚΗ', x + w / 2, y + 50, w - 22); g.font = headFont(22); g.fillText('ΛΕΩΦΟΡΟΣ', x + w / 2, y + 258, w - 30)
    // the weather had a corner of it
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); const cx = k % 2 ? x : x + w, d = k % 2 ? 1 : -1; g.moveTo(cx, y + h); g.lineTo(cx + d * 46, y + h); g.lineTo(cx + d * 22, y + h - 26); g.lineTo(cx, y + h - 40); g.fill(); g.restore()
  }
  poster('poster0', '#e7e1cf', GREEN, 0); poster('poster1', '#dcd8c8', '#23402f', 1); poster('poster2', '#ece8db', GREEN, 2)
  // Gate 13's doors: a gold number in a wreath of leaves (our own drawing of the painted doors)
  { const [x, y, w] = SHEET.wreath, cx = x + w / 2, cy = y + w / 2; g.save(); g.beginPath(); g.rect(x, y, w, w); g.clip()
    const halo = g.createRadialGradient(cx, cy, 20, cx, cy, 142); halo.addColorStop(0, '#2f9a5c'); halo.addColorStop(0.72, '#12492c'); halo.addColorStop(1, 'rgba(8,30,18,0)'); g.fillStyle = halo; g.fillRect(x, y, w, w)
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) for (const r of [100, 122]) { const a = Math.PI / 2 + s * (0.16 + i * 0.3 + (r > 110 ? 0.14 : 0)); g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + s * (Math.PI / 2 - 0.5)); g.beginPath(); g.ellipse(0, 0, 21, 9.5, 0, 0, 7); g.fillStyle = '#c39a4e'; g.fill(); g.lineWidth = 3.4; g.strokeStyle = '#14100a'; g.stroke(); g.beginPath(); g.moveTo(-11, 0); g.lineTo(9, 0); g.lineWidth = 1.6; g.stroke(); g.restore() }
    g.font = headFont(150); g.lineJoin = 'round'; for (const [st, lw] of [['#f4f1e6', 20], ['#14100a', 12]] as const) { g.strokeStyle = st; g.lineWidth = lw; g.strokeText('13', cx, cy + 6, 176) } g.fillStyle = '#cda352'; g.fillText('13', cx, cy + 6, 176); g.restore() }
  // sprayed: a soft edge under a solid stroke, and a run or two of paint
  const spray = (c: Cell, s: string, tilt: number) => { const [x, y, w, h] = SHEET[c]!; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); g.rotate(tilt); g.font = headFont(112)
    g.shadowColor = GREEN; g.shadowBlur = 14; g.fillStyle = GREEN; g.fillText(s, 0, 0, w - 50); g.shadowBlur = 0; for (const [u, l] of [[-150, 44], [-20, 30], [128, 52]] as const) g.fillRect(u, 34, 4, l); g.restore() }
  spray('thirteen', 'ΘΥΡΑ 13', -0.05); spray('pao', 'ΠΑΟ ΟΛΕ', 0.03)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}

/** the pictures as one mesh: each a plane just off the wall, read from the street side */
export function signGeometry(signs: readonly Sign[]): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = []
  for (const s of signs) {
    const n = s.at.out, r = {x: n.z, z: -n.x}, t = {x: Math.sin(s.at.ry), z: Math.cos(s.at.ry)}, k = pos.length / 3
    const cx = s.at.x + n.x * s.off + t.x * s.u, cz = s.at.z + n.z * s.off + t.z * s.u, [x, y, w, h] = SHEET[s.cell]!
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      pos.push(cx + r.x * a * s.w / 2, s.y + b * s.h / 2, cz + r.z * a * s.w / 2); nor.push(n.x, 0, n.z)
      uv.push((x + (a > 0 ? w : 0)) / 1024, 1 - (y + (b > 0 ? 0 : h)) / 1024)
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g
}

/** which nodes of the outside a year shows */
export const leoforosOutsideShows = (name: string, era: Leoforos): boolean => {
  const zone = name.split('.')[0]!
  return zone === 'roof' || zone === 'leoforos-cloth' ? era.roofs : zone.startsWith('deck-') ? zone === `deck-${era.seats === 'none' ? 'terrace' : era.seats}` : true
}
/** what the street draws until the model arrives, and for good if it never does */
const DRAWN = ['district-ground-wall', 'district-ground-masts', 'district-ground-floodlights'] as const

export function dressLeoforosOutside(o: {envelope: THREE.Group; place: LeoforosPlace; year: () => number | null; night: boolean; lite: boolean; ink: string; keep: <T extends {dispose(): void}>(x: T) => T; alive: () => boolean; /** his way in, in the world */ way?: THREE.Box3}): {update(): void} {
  const parts: {o: THREE.Object3D; name: string}[] = []; let model: OldModel | null = null, at: number | null | undefined
  const update = () => { const y = o.year(); if (!model || y === at) return; at = y; const era = leoforosEra(y); for (const p of parts) p.o.visible = leoforosOutsideShows(p.name, era) }
  void loadOldBloomfield('leoforos/outside', o).then(m => { if (!m || !o.alive()) return
    model = m
    const g = new THREE.Group(); g.name = 'leoforos-outside'; g.position.set(o.place.x, 0, o.place.z); g.rotation.y = o.place.ry; g.scale.setScalar(o.place.k); g.updateMatrix()
    for (const [name, mesh] of m.nodes) {
      if (o.way && !/^(masts|roof)/.test(name)) { mesh.updateMatrix(); const open = cutWay(mesh.geometry, new THREE.Matrix4().multiplyMatrices(g.matrix, mesh.matrix), o.way); if (open) mesh.geometry = o.keep(open) }
      mesh.castShadow = !o.lite && !/^masts|lamp/.test(name); mesh.receiveShadow = true; g.add(mesh); parts.push({o: mesh, name}) }
    if (typeof document !== 'undefined') {
      const signs = new THREE.Mesh(o.keep(signGeometry(leoforosSignsAt())), o.keep(new THREE.MeshStandardMaterial({map: o.keep(sheet()), transparent: true, alphaTest: 0.04, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})))
      signs.name = 'leoforos-signs'; signs.receiveShadow = true; g.add(signs)
    }
    const ads = leoforosAdsAt(o.year() ?? 1990), hang = (hung: Hung[], name: string) => { const holder = new THREE.Group(); holder.name = name; holder.add(hangOutdoor(hung, {name: `${name}-ads`, lite: o.lite, ink: o.ink, keep: o.keep, alive: o.alive, glow: o.night ? 0.5 : 0, off: 0.05})); g.add(holder); parts.push({o: holder, name}) }
    hang(ads.cloth, 'leoforos-cloth'); hang(ads.wall, 'leoforos-posters')
    const drawn: THREE.Object3D[] = []; o.envelope.traverse(x => { if ((DRAWN as readonly string[]).includes(x.name)) drawn.push(x) }); for (const x of drawn) x.removeFromParent() // taken down, not hidden: the street's far cut switches `visible` by distance
    o.envelope.add(g); update() })
  return {update}
}
