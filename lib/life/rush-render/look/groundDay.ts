/**
 * LIFE · THE GROUND ON A MATCHDAY (owner, 19.12.2026: "the stadium's surroundings on every screen, as close to the real
 * thing as it gets: the buildings, the atmosphere, the whole right environment"). The streets and the buildings round the
 * ground are the real ones already (OpenStreetMap, the city's survey); this is what a matchday puts on them, at both
 * pilot grounds:
 *   - the stalls on the pavements of the walk in: a folding table under a striped awning, scarves hung off its front
 *     edge, the town's own snack on it (sunflower seeds by the sack in Tel Aviv, koulouri rings in Athens)
 *   - the police: their vans at the kerb by each gate, and the steel crowd barriers that funnel the queue into it
 *   - the ticket windows beside the family gate, lit
 *   - the club's flags hung from the balconies that look onto the ground
 * The two gates come from the real ground (standGates, rule life-stand-gates). All of it is one group, shown only on a
 * matchday (`matchday(on)` on the district's dress). Nothing here is solid: it is the day's dressing, not the street.
 * Colours are the clubs' own (Hapoel red and white, Panathinaikos green and white); never yellow (rule
 * yellow-hapoel-only, the `banned` filter).
 */
import {still} from './painted'
import * as THREE from 'three'
import type {District} from '@/lib/life/hood/district/build'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {headFont} from '../../type'
import {venueSigns} from '@/lib/life/hood/places/venueSigns'
import {districtGates, type StandGate} from '@/lib/life/hood/district/standGates'

type V = {x: number; z: number}
export type GroundPut = {x: number; y: number; z: number; ry?: number; rx?: number; rz?: number; sx?: number; sy?: number; sz?: number}
type Lay = (G: THREE.Group, g: THREE.BufferGeometry, m: THREE.Material, list: GroundPut[], shadow?: boolean, name?: string) => unknown
type Along = (p: V[], step: number, off: number, start?: number) => {x: number; z: number; ry: number; nx: number; nz: number}[]

export type GroundDayCtx = {
  d: District; lite: boolean; night: boolean; rnd: () => number
  keep: <T extends {dispose(): void}>(x: T) => T
  banned: (hex: string) => boolean
  /** district.ts's instanced batcher and its walk along a polyline (passed in: they live there) */
  lay: Lay; along: Along
  /** a place where nothing stands yet, for a stall as deep and as long as it is (the pilots' streets) */
  free?: (q: {x: number; z: number; ry: number}) => boolean
}

/** the clubs' matchday cloth: the main colour, the second, and the trim of the stalls' tables */
const CLOTH: Record<string, {main: string; second: string; snack: 'seeds' | 'koulouri'; van: string; vanStripe: string}> = {
  'hapoel-tel-aviv': {main: '#c8102e', second: '#f3efe6', snack: 'seeds', van: '#eef0f2', vanStripe: '#1f4fa8'},
  panathinaikos: {main: '#0b6b3a', second: '#f3efe6', snack: 'koulouri', van: '#1d2b4a', vanStripe: '#e9ecef'},
  'aek-athens': {main: '#f2b705', second: '#15130f', snack: 'koulouri', van: '#1d2b4a', vanStripe: '#e9ecef'},
  olympiacos: {main: '#c8102e', second: '#f3efe6', snack: 'koulouri', van: '#1d2b4a', vanStripe: '#e9ecef'},
}

/** a club's matchday cloth (its scarf's two colours), or none */
export const clothOf = (club: string): {main: string; second: string} | undefined => CLOTH[club]

/** how far from the ground's middle the matchday reaches: the walk in, not the whole town */
const NEAR = 40, FAR = 170

/** a point in a gate's own frame (local +z walks in, x along the wall) to the street's frame */
const fromGate = (g: StandGate, lx: number, lz: number): V => {
  const s = Math.sin(g.ry), c = Math.cos(g.ry)
  return {x: g.x + lx * c + lz * s, z: g.z - lx * s + lz * c}
}

type Keep = GroundDayCtx['keep']
/** the ticket hut's boards: old ivory paint over upright planks, the club's colour to the hip, rain and hands on both */
function hutPaint(main: string, keep: Keep): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d')!; let sd = 97; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647
  g.fillStyle = '#ddd6c6'; g.fillRect(0, 0, 256, 256); g.fillStyle = main; g.fillRect(0, 168, 256, 88)
  for (let i = 0; i < 13; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,30,22' : '255,250,240'},${0.04 + r() * 0.08})`; g.fillRect(i * 20, 0, 20, 256); g.fillStyle = 'rgba(28,22,18,.5)'; g.fillRect(i * 20, 0, 1.6, 256); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(i * 20 + 1.6, 0, 1.2, 256) }
  g.fillStyle = 'rgba(20,16,14,.4)'; g.fillRect(0, 166, 256, 3)
  for (let i = 0; i < 46; i++) { const x = r() * 256, h = 30 + r() * 120, a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, `rgba(70,52,38,${0.08 + r() * 0.16})`); a.addColorStop(1, 'rgba(70,52,38,0)'); g.fillStyle = a; g.fillRect(x, 0, 1 + r() * 5, h) }
  for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.6 ? 'rgba(122,98,76,.7)' : 'rgba(60,48,40,.45)'; g.fillRect(r() * 256, 256 - r() * r() * 150, 1 + r() * 5, 1 + r() * 9) }
  const t = still(keep(new THREE.CanvasTexture(cv))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
/** its board, in the town's own language */
function hutWord(word: string, main: string, keep: Keep): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const g = cv.getContext('2d')!
  g.fillStyle = main; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#f1ede2'; g.lineWidth = 4; g.strokeRect(8, 8, 496, 80)
  g.fillStyle = '#f1ede2'; g.font = headFont(58); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, 256, 52, 460)
  const t = still(keep(new THREE.CanvasTexture(cv))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}

export function groundDay(c: GroundDayCtx): THREE.Group | null {
  const {d, lite, night, keep, lay, along} = c
  const cloth = CLOTH[d.club]
  const gates = districtGates(d)
  if (!cloth || !gates) return null
  const G = new THREE.Group(); G.name = 'district-matchday'; G.visible = false
  const box = keep(new THREE.BoxGeometry(1, 1, 1))
  const safe = (hex: string) => (c.banned(hex) ? '#8a8f99' : hex)
  const mat = (hex: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: safe(hex), roughness: 0.8, ...o}))
  const lit = (hex: string, k: number) => keep(new THREE.MeshBasicMaterial({color: new THREE.Color(safe(hex)).multiplyScalar(k), toneMapped: false}))
  const mid = gates.centre
  const far = (q: V) => Math.hypot(q.x - mid.x, q.z - mid.z)
  const atGate = (q: V, r: number) => [gates.family, gates.ultras].some(g => Math.hypot(q.x - g.x, q.z - g.z) < r)

  /* 1 · the stalls on the walk in */
  {
    const spots: {x: number; z: number; ry: number; nx: number; nz: number}[] = []
    const cap = lite ? 8 : 16
    for (const s of d.streets) {
      if (s.walk < 1.6 || s.kind === 'promenade') continue
      for (const side of [1, -1]) for (const q of along(s.p, 17, side * (s.road / 2 + s.walk * 0.55))) {
        const r = far(q); if (r < NEAR || r > FAR * 0.8) continue
        if (onRoad(d, q.x, q.z, 0.6) || atGate(q, 12)) continue
        if (spots.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 15) || c.free?.(q) === false) continue
        spots.push({...q, nx: q.nx * side, nz: q.nz * side})
      }
    }
    spots.sort((a, b) => far(a) - far(b)); spots.length = Math.min(spots.length, cap)
    // facing the walk: a modelled barrow may take a drawn stall's place (look/bloomfieldOld.ts)
    G.userData.stalls = spots.map(q => ({x: q.x, z: q.z, ry: Math.atan2(q.nx, q.nz)}))
    const table: GroundPut[] = [], legs: GroundPut[] = [], awnA: GroundPut[] = [], awnB: GroundPut[] = [], poles: GroundPut[] = [], scA: GroundPut[] = [], scB: GroundPut[] = [], goods: GroundPut[] = [], bulbs: GroundPut[] = []
    for (const q of spots) {
      const s = Math.sin(q.ry), co = Math.cos(q.ry)
      // local: z along the street, x across it (toward the kerb is −n)
      const P = (lx: number, lz: number) => ({x: q.x + q.nx * lx + s * lz, z: q.z + q.nz * lx + co * lz})
      const t = P(0, 0); table.push({...t, y: 0.82, ry: q.ry, sx: 0.9, sy: 0.06, sz: 2.2})
      for (const [lx, lz] of [[-0.4, -1], [0.4, -1], [-0.4, 1], [0.4, 1]] as const) { const p = P(lx, lz); legs.push({...p, y: 0.4, ry: q.ry, sx: 0.04, sy: 0.8, sz: 0.04}) }
      for (const [lx, lz] of [[-0.75, -1.3], [0.75, -1.3], [-0.75, 1.3], [0.75, 1.3]] as const) { const p = P(lx, lz); poles.push({...p, y: 1.2, ry: q.ry, sx: 0.04, sy: 2.4, sz: 0.04}) }
      // the awning in stripes of the club's two colours, running across the stall
      for (let k = 0; k < 6; k++) { const p = P(0, -1.3 + 0.2167 + k * 0.4333); (k % 2 ? awnB : awnA).push({...p, y: 2.42, ry: q.ry, rx: 0, sx: 1.7, sy: 0.04, sz: 0.4333}) }
      // the scarves off the awning's street edge, each one in the two colours
      for (let k = 0; k < 7; k++) { const p = P(0.82, -1.15 + k * 0.38); (k % 2 ? scB : scA).push({...p, y: 1.86, ry: q.ry, sx: 0.02, sy: 1.05, sz: 0.17}) }
      // the snack on the table
      for (let k = 0; k < 5; k++) { const p = P(-0.15 + (k % 2) * 0.3, -0.8 + k * 0.4); goods.push({...p, y: cloth.snack === 'seeds' ? 1.0 : 0.9, ry: q.ry + k, sx: 0.28, sy: cloth.snack === 'seeds' ? 0.32 : 0.06, sz: 0.28}) }
      if (night) { const p = P(0, 0); bulbs.push({...p, y: 2.3, sx: 0.12, sy: 0.12, sz: 0.12}) }
    }
    // the real scarves hang where these do (district.ts, things.ts): off the street edge, their face to the kerb
    G.userData.stalls = spots.map(q => ({x: q.x + q.nx * 0.82, z: q.z + q.nz * 0.82, ry: Math.atan2(q.nx, q.nz)}))
    lay(G, box.clone(), mat('#d8d2c4'), table, !lite, 'matchday-stall-table')
    lay(G, box.clone(), mat('#3b3d42', {metalness: 0.4, roughness: 0.5}), [...legs, ...poles], false, 'matchday-stall-frame')
    lay(G, box.clone(), mat(cloth.main, {side: THREE.DoubleSide}), awnA, !lite, 'matchday-stall-awning')
    lay(G, box.clone(), mat(cloth.second, {side: THREE.DoubleSide}), awnB, false, 'matchday-stall-awning-b')
    lay(G, box.clone(), mat(cloth.main, {roughness: 0.95}), scA, false, 'matchday-scarves')
    lay(G, box.clone(), mat(cloth.second, {roughness: 0.95}), scB, false, 'matchday-scarves-b')
    lay(G, cloth.snack === 'seeds' ? new THREE.CylinderGeometry(0.5, 0.42, 1, 10) : new THREE.TorusGeometry(0.42, 0.16, 6, 14).rotateX(Math.PI / 2),
      mat(cloth.snack === 'seeds' ? '#c9b48e' : '#b77b3c', {roughness: 0.95}), goods, false, 'matchday-snack')
    if (bulbs.length) lay(G, new THREE.SphereGeometry(0.5, 8, 6), lit('#ffe9cc', 2.2), bulbs, false, 'matchday-stall-bulbs')
  }

  /* 2 · the police: the barriers that funnel each gate's queue, and their vans at the kerb */
  {
    const bars: GroundPut[] = []
    for (const g of [gates.family, gates.ultras]) {
      // two lines of barriers out from the gate's jambs, 2.2 m panels, opening a little toward the street
      for (const side of [-1, 1]) for (let k = 0; k < (lite ? 4 : 6); k++) {
        const lx = side * (3.4 + k * 0.35), lz = -1.5 - k * 2.2, p = fromGate(g, lx, lz), ry = g.ry + side * 0.16
        for (const y of [1.05, 0.2]) bars.push({...p, y, ry, sx: 0.05, sy: 0.05, sz: 2.15})
        for (let u = -2; u <= 2; u++) { const q = fromGate(g, lx, lz + u * 0.5); bars.push({...q, y: 0.62, ry, sx: 0.03, sy: 0.84, sz: 0.03}) }
      }
    }
    lay(G, box.clone(), mat('#9aa0a6', {metalness: 0.6, roughness: 0.4}), bars, false, 'matchday-barriers')
    const vans: {x: number; z: number; ry: number}[] = []
    for (const [g, n] of [[gates.ultras, 2], [gates.family, 1]] as const) {
      const options: {x: number; z: number; ry: number; dd: number}[] = []
      for (const s of d.streets) { if (s.road < 6) continue
        for (const side of [1, -1]) for (const q of along(s.p, 7, side * (s.road / 2 - 1.3))) {
          const dd = Math.hypot(q.x - g.x, q.z - g.z); if (dd < 14 || dd > 70) continue
          options.push({x: q.x, z: q.z, ry: q.ry, dd}) } }
      options.sort((a, b) => a.dd - b.dd)
      for (const o of options) { if (vans.length >= (g === gates.ultras ? n : n + 2)) break; if (vans.some(v => Math.hypot(v.x - o.x, v.z - o.z) < 7)) continue; vans.push(o) }
    }
    const body: GroundPut[] = [], stripe: GroundPut[] = [], glass: GroundPut[] = [], bar: GroundPut[] = [], wheels: GroundPut[] = []
    for (const v of vans) {
      const s = Math.sin(v.ry), co = Math.cos(v.ry), P = (lx: number, lz: number) => ({x: v.x + co * lx + s * lz, z: v.z - s * lx + co * lz})
      body.push({...v, y: 1.25, sx: 2.05, sy: 1.9, sz: 5.3}); stripe.push({...v, y: 1.15, sx: 2.09, sy: 0.22, sz: 5.34})
      const f = P(0, 2.66); glass.push({...f, y: 1.6, ry: v.ry, sx: 1.8, sy: 0.7, sz: 0.04})
      const r = P(0, 1.6); bar.push({...r, y: 2.25, ry: v.ry, sx: 1.2, sy: 0.12, sz: 0.25})
      for (const [lx, lz] of [[-0.95, -1.8], [0.95, -1.8], [-0.95, 1.8], [0.95, 1.8]] as const) { const p = P(lx, lz); wheels.push({...p, y: 0.34, ry: v.ry, sx: 0.24, sy: 0.68, sz: 0.68}) }
    }
    G.userData.vans = vans.map(v => ({x: v.x, z: v.z, ry: v.ry})) // the real van stands here once it is in (district.ts)
    lay(G, box.clone(), mat(cloth.van, {metalness: 0.3, roughness: 0.45}), body, !lite, 'matchday-police-van')
    lay(G, box.clone(), mat(cloth.vanStripe), stripe, false, 'matchday-police-stripe')
    lay(G, box.clone(), mat('#1b2027', {metalness: 0.6, roughness: 0.2}), glass, false, 'matchday-police-glass')
    lay(G, box.clone(), lit('#3d7bff', night ? 2.4 : 1.2), bar, false, 'matchday-police-light')
    lay(G, box.clone(), mat('#16181b'), wheels, false, 'matchday-police-wheels')
  }

  /* 3 · the ticket windows beside the family gate */
  {
    const g = gates.family, hut: GroundPut[] = [], roof: GroundPut[] = [], win: GroundPut[] = [], sign: GroundPut[] = [], trim: GroundPut[] = [], bars: GroundPut[] = []
    for (const side of [-1, 1]) {
      const p = fromGate(g, side * 8.5, -2.4), w = fromGate(g, side * 8.5, -3.25), sg = fromGate(g, side * 8.5, -3.3)
      hut.push({...p, y: 1.3, ry: g.ry, sx: 2.4, sy: 2.6, sz: 1.6}); roof.push({...p, y: 2.68, ry: g.ry, sx: 2.8, sy: 0.16, sz: 2.1})
      win.push({...w, y: 1.35, ry: g.ry, sx: 1.6, sy: 0.7, sz: 0.04}); sign.push({...sg, y: 2.25, ry: g.ry, sx: 2.2, sy: 0.42, sz: 0.04})
      // the window's frame and its bars, the shelf the coins go over, a skirting and a brim under the roof
      const at = (lx: number, y: number, lz: number, sx: number, sy: number, sz: number) => ({...fromGate(g, side * 8.5 + lx, lz), y, ry: g.ry, sx, sy, sz})
      trim.push(at(0, 0.95, -3.38, 1.9, 0.06, 0.36), at(0, 1.73, -3.28, 1.8, 0.08, 0.1), at(-0.86, 1.35, -3.28, 0.09, 0.78, 0.1), at(0.86, 1.35, -3.28, 0.09, 0.78, 0.1), at(0, 0.08, -2.4, 2.48, 0.16, 1.68), at(0, 2.56, -2.4, 2.6, 0.1, 1.86))
      for (let i = 1; i < 9; i++) bars.push(at(-0.8 + i * 0.178, 1.35, -3.29, 0.022, 0.7, 0.022))
    }
    const paint = hutPaint(safe(cloth.main), keep), word = hutWord(venueSigns(d.club).tickets, safe(cloth.main), keep)
    lay(G, box.clone(), paint ? mat('#ffffff', {map: paint, roughness: 0.85}) : mat('#d9d4c8', {roughness: 0.9}), hut, !lite, 'matchday-ticket-hut')
    lay(G, box.clone(), mat(cloth.main, {roughness: 0.6}), trim, false, 'matchday-ticket-trim')
    lay(G, box.clone(), mat('#2b2a2c', {roughness: 0.5, metalness: 0.4}), bars, false, 'matchday-ticket-bars')
    lay(G, box.clone(), mat('#4a4d52'), roof, false, 'matchday-ticket-roof')
    lay(G, box.clone(), lit('#f2e6cf', night ? 1.8 : 0.9), win, false, 'matchday-ticket-window')
    lay(G, box.clone(), word ? mat('#ffffff', {map: word, roughness: 0.6}) : lit(cloth.main, night ? 1.4 : 0.85), sign, false, 'matchday-ticket-sign')
  }

  /* 4 · the flags on the balconies that look onto the ground */
  {
    type F = {x: number; z: number; ry: number; y: number; dd: number}
    const out: F[] = []
    for (const b of d.buildings) {
      if (b.h < 7 || b.p.length < 3) continue
      let best: F | null = null
      for (let i = 0; i < b.p.length; i++) {
        const a = b.p[i]!, q = b.p[(i + 1) % b.p.length]!, L = Math.hypot(q.x - a.x, q.z - a.z); if (L < 4) continue
        const m = {x: (a.x + q.x) / 2, z: (a.z + q.z) / 2}, dd = far(m); if (dd < 25 || dd > FAR) continue
        // the face that looks at the ground: its outward normal points at the middle
        let nx = (q.z - a.z) / L, nz = -(q.x - a.x) / L
        if ((mid.x - m.x) * nx + (mid.z - m.z) * nz < 0) { nx = -nx; nz = -nz }
        if (best && best.dd <= dd) continue
        const floors = Math.max(2, Math.floor(b.h / 3))
        best = {x: m.x + nx * 0.25, z: m.z + nz * 0.25, ry: Math.atan2(q.x - a.x, q.z - a.z), y: 3 * (1 + Math.floor(c.rnd() * (floors - 1))) + 0.4, dd}
      }
      if (best) out.push(best)
    }
    out.sort((a, b) => a.dd - b.dd); out.length = Math.min(out.length, lite ? 18 : 44)
    const A: GroundPut[] = [], B: GroundPut[] = []
    out.forEach((f, i) => {
      // a flag over the balcony rail: the club's colour with a white band down it, or the other way round
      const [o, t] = i % 3 === 2 ? [B, A] : [A, B]
      o.push({x: f.x, y: f.y - 0.9, z: f.z, ry: f.ry, sx: 0.03, sy: 1.7, sz: 1.15})
      t.push({x: f.x, y: f.y - 0.9, z: f.z, ry: f.ry, sx: 0.035, sy: 1.7, sz: 0.36})
    })
    lay(G, box.clone(), mat(cloth.main, {roughness: 0.95}), A, false, 'matchday-flags')
    lay(G, box.clone(), mat(cloth.second, {roughness: 0.95}), B, false, 'matchday-flags-b')
  }
  return G
}
