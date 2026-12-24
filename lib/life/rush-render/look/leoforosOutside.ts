/**
 * LIFE · Leoforos from the street (owner, 24.12.2026: the ground is the supporter's temple; its gates were flat green
 * slabs on a lawn). What the back of the stands carries at arm's length: gates with a concrete surround, two sheet-steel
 * leaves on their rails and a plate over them, small shops let into the stand with their boards, the green the wall is
 * painted to the hip, match posters, the supporters' own writing, and the club's name over the avenue.
 *
 * The gates carry the word and no number: no gate but the thirteenth has a sourced one (rule life-gate-numbers).
 * The writing is the city's own Greek, as every sign in the street. No crest (it needs the club's artwork).
 * Cost: one sheet of pictures, one draw for all of them; the steel, the concrete and the paint are one batch each.
 */
import * as THREE from 'three'

type V = {x: number; z: number}
/** a place on the wall: where, along which angle, and the way out of the ground */
export type WallSpot = V & {ry: number; out: V; /** there is flat wall `u` metres along from here (absent = everywhere) */ on?: (u: number) => boolean}
export type Piece = {x: number; y: number; z: number; ry: number; sx: number; sy: number; sz: number}
export type LeoforosParts = {steel: Piece[]; bars: Piece[]; stone: Piece[]; shutter: Piece[]; iron: Piece[]; lamp: Piece[]; signs: {at: WallSpot; u: number; y: number; w: number; h: number; off: number; cell: Cell}[]}
export type Cell = 'gate' | 'tickets' | 'coffee' | 'papers' | 'scarves' | 'poster0' | 'poster1' | 'poster2' | 'thirteen' | 'pao' | 'name'

/** the sheet, 1024 square: [x, y, w, h] in its own pixels */
export const SHEET: Readonly<Record<Cell, readonly [number, number, number, number]>> = {
  name: [0, 0, 1024, 80],
  gate: [0, 88, 384, 88], tickets: [392, 88, 312, 88], coffee: [712, 88, 312, 88],
  papers: [0, 184, 312, 88], scarves: [320, 184, 312, 88],
  poster0: [0, 280, 200, 288], poster1: [208, 280, 200, 288], poster2: [416, 280, 200, 288],
  thirteen: [0, 576, 512, 192], pao: [520, 576, 504, 192],
}
const BOARDS: readonly Cell[] = ['tickets', 'coffee', 'papers', 'scarves']

const flat = (q: WallSpot, u0: number, u1: number) => !q.on || [u0, (u0 + u1) / 2, u1].every(q.on)

/** Pure: the bays of a wall that turns corners: only where a gate's or a shop's own width is flat wall with no doorway in it. */
export function wallSpots(line: readonly V[], along: readonly (V & {ry: number; nx: number; nz: number})[], side: number, doorway: (p: V) => boolean): WallSpot[] {
  const wall = (x: number, z: number) => line.some((b, i) => { const a = line[i - 1]; if (!a) return false; const ux = b.x - a.x, uz = b.z - a.z, L2 = ux * ux + uz * uz; if (!L2) return false
    const k = Math.max(0, Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / L2)); return Math.hypot(x - a.x - ux * k, z - a.z - uz * k) < 0.06 })
  return along.map(q => ({x: q.x, z: q.z, ry: q.ry, out: {x: q.nx * side, z: q.nz * side}, on: (u: number) => { const x = q.x + Math.sin(q.ry) * u, z = q.z + Math.cos(q.ry) * u; return wall(x, z) && !doorway({x, z}) }}))
    .filter(q => flat(q, -1.9, 1.9))
}

/** Pure: what stands at each bay of the wall. `bays` go round the ground in order; every third is a gate. */
export function leoforosParts(bays: readonly WallSpot[], lite: boolean): LeoforosParts {
  const P: LeoforosParts = {steel: [], bars: [], stone: [], shutter: [], iron: [], lamp: [], signs: []}
  let gates = 0, shops = 0
  bays.forEach((q, i) => {
    const t = {x: Math.sin(q.ry), z: Math.cos(q.ry)}
    // off: metres out of the wall; u: metres along it
    const put = (to: Piece[], off: number, u: number, y: number, sx: number, sy: number, sz: number) =>
      to.push({x: q.x + q.out.x * off + t.x * u, y, z: q.z + q.out.z * off + t.z * u, ry: q.ry, sx, sy, sz})
    if (i % 3 === 0) {
      for (const s of [-1, 1]) {
        put(P.stone, 0.24, s * 1.72, 1.85, 0.48, 3.7, 0.34)
        put(P.steel, 0.12, s * 0.765, 1.66, 0.07, 3.2, 1.49)
        for (const y of [0.16, 1.62, 3.16]) put(P.bars, 0.185, s * 0.765, y, 0.07, 0.1, 1.46)
        for (const u of [0.07, 1.46]) put(P.bars, 0.185, s * u, 1.66, 0.07, 3.1, 0.075)
        if (!lite) for (let k = 1; k <= 5; k++) put(P.bars, 0.165, s * (0.07 + k * 0.232), 1.66, 0.03, 3, 0.03)
        put(P.iron, 0.25, s * 0.17, 1.32, 0.05, 0.34, 0.035)
      }
      put(P.stone, 0.3, 0, 3.93, 0.6, 0.46, 3.9)
      put(P.stone, 0.36, 0, 0.05, 0.72, 0.1, 3.1)
      put(P.iron, 0.27, 0, 1.52, 0.06, 0.07, 0.62)
      put(P.iron, 0.52, 0, 4.98, 0.3, 0.06, 0.5); put(P.lamp, 0.52, 0, 4.9, 0.22, 0.1, 0.4)
      P.signs.push({at: q, u: 0, y: 3.93, w: 1.75, h: 0.4, off: 0.612, cell: 'gate'})
      // on the blank wall beside it: his end writes on it, and the next match is pasted up
      if (flat(q, 2.3, 4.8)) P.signs.push({at: q, u: 3.55, y: 1.95, w: 2.5, h: 0.94, off: 0.045, cell: gates % 2 ? 'pao' : 'thirteen'})
      for (const k of [0, 1]) if (flat(q, -2.91 - k * 0.78, -2.19 - k * 0.78)) P.signs.push({at: q, u: -2.55 - k * 0.78, y: 1.75 + (k ? 0.05 : 0), w: 0.72, h: 1.04, off: 0.05, cell: (['poster0', 'poster1', 'poster2'] as const)[(gates + k) % 3]!})
      gates++
      return
    }
    put(P.shutter, 0.07, 0, 1.32, 0.1, 2.64, 3.3)
    for (const s of [-1, 1]) put(P.stone, 0.16, s * 1.76, 1.4, 0.32, 2.8, 0.22)
    put(P.stone, 0.16, 0, 0.06, 0.34, 0.12, 3.7)
    put(P.iron, 0.22, 0, 3.1, 0.24, 0.66, 3.7)
    put(P.iron, 0.14, 0, 0.3, 0.06, 0.05, 0.4)
    P.signs.push({at: q, u: 0, y: 3.1, w: 2.2, h: 0.62, off: 0.352, cell: BOARDS[shops++ % BOARDS.length]!})
  })
  return P
}

function sheet(): THREE.CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d')!
  const GREEN = '#1c6a3d', IVORY = '#f1ede2'
  const word = (c: Cell, s: string, font: string, fill: string) => { const [x, y, w, h] = SHEET[c]; g.font = font; g.fillStyle = fill; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + w / 2, y + h / 2 + 3, w - 24) }
  const board = (c: Cell, s: string, bg: string, fg: string) => { const [x, y, w, h] = SHEET[c]; g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, w - 14, h - 14); word(c, s, '800 44px Arial, sans-serif', fg) }
  word('name', 'ΠΑΝΑΘΗΝΑΪΚΟΣ ΑΘΛΗΤΙΚΟΣ ΟΜΙΛΟΣ', '900 66px Arial, sans-serif', GREEN)
  board('gate', 'ΕΙΣΟΔΟΣ', IVORY, GREEN); board('tickets', 'ΕΙΣΙΤΗΡΙΑ', GREEN, IVORY); board('coffee', 'ΚΑΦΕΣ', '#5b3b2b', IVORY)
  board('papers', 'ΕΦΗΜΕΡΙΔΕΣ', '#e9e4d6', '#27312b'); board('scarves', 'ΚΑΣΚΟΛ', IVORY, GREEN)
  const poster = (c: Cell, paper: string, ink: string, k: number) => {
    const [x, y, w, h] = SHEET[c]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
    g.fillStyle = paper; g.fillRect(x, y, w, h); g.fillStyle = ink
    if (k === 0) { for (let i = 0; i < 5; i++) g.fillRect(x + i * 44, y + 96, 22, 130) }
    else if (k === 1) { g.beginPath(); g.arc(x + w / 2, y + 160, 62, 0, 7); g.fill(); g.strokeStyle = paper; g.lineWidth = 5; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.beginPath(); g.moveTo(x + w / 2 + Math.cos(a) * 24, y + 160 + Math.sin(a) * 24); g.lineTo(x + w / 2 + Math.cos(a) * 62, y + 160 + Math.sin(a) * 62); g.stroke() } g.fillStyle = paper; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.lineTo(x + w / 2 + Math.cos(a) * 24, y + 160 + Math.sin(a) * 24) } g.fill(); g.fillStyle = ink }
    else { g.beginPath(); g.moveTo(x, y + 230); g.lineTo(x + w, y + 110); g.lineTo(x + w, y + 170); g.lineTo(x, y + 285); g.fill(); g.fillRect(x + 20, y + 108, 90, 8); g.fillRect(x + 20, y + 124, 64, 8) }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 38px Arial, sans-serif'; g.fillText(k === 2 ? 'ΟΛΟΙ ΕΚΕΙ' : 'ΚΥΡΙΑΚΗ', x + w / 2, y + 50, w - 22); g.font = '700 22px Arial, sans-serif'; g.fillText('ΛΕΩΦΟΡΟΣ', x + w / 2, y + 258, w - 30)
    // the weather had a corner of it
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); const cx = k % 2 ? x : x + w, d = k % 2 ? 1 : -1; g.moveTo(cx, y + h); g.lineTo(cx + d * 46, y + h); g.lineTo(cx + d * 22, y + h - 26); g.lineTo(cx, y + h - 40); g.fill(); g.restore()
  }
  poster('poster0', '#e7e1cf', GREEN, 0); poster('poster1', '#dcd8c8', '#23402f', 1); poster('poster2', '#ece8db', GREEN, 2)
  // sprayed: a soft edge under a solid stroke, and a run or two of paint
  const spray = (c: Cell, s: string, tilt: number) => { const [x, y, w, h] = SHEET[c]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y + h / 2); g.rotate(tilt); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 900 112px "Arial Narrow", Arial, sans-serif'
    g.shadowColor = GREEN; g.shadowBlur = 14; g.fillStyle = GREEN; g.fillText(s, 0, 0, w - 50); g.shadowBlur = 0; for (const [u, l] of [[-150, 44], [-20, 30], [128, 52]] as const) g.fillRect(u, 34, 4, l); g.restore() }
  spray('thirteen', 'ΘΥΡΑ 13', -0.05); spray('pao', 'ΠΑΟ ΟΛΕ', 0.03)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}

/** the pictures as one mesh: each a plane just off the wall, read from the street side */
export function signGeometry(signs: LeoforosParts['signs']): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = []
  for (const s of signs) {
    const n = s.at.out, r = {x: n.z, z: -n.x}, t = {x: Math.sin(s.at.ry), z: Math.cos(s.at.ry)}, k = pos.length / 3
    const cx = s.at.x + n.x * s.off + t.x * s.u, cz = s.at.z + n.z * s.off + t.z * s.u, [x, y, w, h] = SHEET[s.cell]
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      pos.push(cx + r.x * a * s.w / 2, s.y + b * s.h / 2, cz + r.z * a * s.w / 2); nor.push(n.x, 0, n.z)
      uv.push((x + (a > 0 ? w : 0)) / 1024, 1 - (y + (b > 0 ? 0 : h)) / 1024)
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g
}

export function leoforosSigns(signs: LeoforosParts['signs'], keep: <T extends {dispose(): void}>(x: T) => T): THREE.Mesh | null {
  if (typeof document === 'undefined' || !signs.length) return null
  const m = new THREE.Mesh(keep(signGeometry(signs)), keep(new THREE.MeshStandardMaterial({map: keep(sheet()), transparent: true, alphaTest: 0.04, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})))
  m.name = 'leoforos-signs'; m.receiveShadow = true; return m
}
