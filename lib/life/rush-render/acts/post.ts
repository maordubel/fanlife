/**
 * LIFE · the acts in the street — THE BACK WAY, drawn (`lib/life/hood/acts3d/post.ts`). Small yards between low houses, each
 * with one iron post in the middle and three ways out. The yards of an evening are one piece of wall put down again and again;
 * what tells them apart is what stands at the doors. Which of the three it is, is on a card over whoever calls it (five small
 * drawings on one sheet, made here), so that it can be played with the sound off by somebody who does not read yet.
 *
 * What he has tried is written up on the wall over the door and not on the floor: at the far side of the post his own head stands
 * before the threshold. No lamp is added, and nothing is asked for but the town's own paper.
 */
import * as THREE from 'three'
import {doorAt, MARKS, YARD, type Door, type Mark, type PostScene, type V2, type Yard} from '@/lib/life/hood/acts3d/post'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {pin, pinUp} from '../look/housePrint'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

/** old lime, brick under it, green wood, tin; none of it yellow (hue 38 to 70) */
export const PAINTS = {lime: '#b7a99a', foot: '#8f8478', cap: '#a39e94', green: '#52706c', leaf: '#4f6b45', leafHi: '#5d7a50', bark: '#5b4a3a', tin: '#7f8890', tinDark: '#5b636a', wood: '#7a5b45', woodHi: '#946f56', orange: '#d8702c', iron: '#3d4750', gate: '#46606a', sheet: '#dfe2e4', sheetB: '#9fb4bf', sheetC: '#c9b7ae', roof: '#8a7f77', wall: '#a7a5a0', card: '#efebe6', ink: '#2a2e33', dust: '#cbbfb4'} as const
const HOUSES = ['#ffffff', '#e6ddd6', '#d5dcdd', '#f0e2da'] as const
const RAD = Math.PI / 180, wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }
const dir = (h: number): V2 => ({u: Math.sin(h * RAD), v: Math.cos(h * RAD)})
const c3 = new THREE.Color(), palm = new THREE.Vector3(), way = new THREE.Vector3()
/** how high the opening of a door is */
const OPENING = 1.94

/** the five things as somebody would draw them quickly: ink on card, no letters */
function drawn(pen: CanvasRenderingContext2D, m: Mark, x: number, s: number): void {
  const P = (px: number, py: number) => [x + px * s, py * s] as const, line = (...pts: [number, number][]) => { pen.beginPath(); pts.forEach((q, i) => (i ? pen.lineTo(...P(...q)) : pen.moveTo(...P(...q)))); pen.stroke() }, fill = (c: string, ...pts: [number, number][]) => { pen.beginPath(); pts.forEach((q, i) => (i ? pen.lineTo(...P(...q)) : pen.moveTo(...P(...q)))); pen.closePath(); pen.fillStyle = c; pen.fill(); pen.stroke() }, disc = (c: string, cx: number, cy: number, r: number) => { pen.beginPath(); pen.arc(...P(cx, cy), r * s, 0, Math.PI * 2); pen.fillStyle = c; pen.fill(); pen.stroke() }
  pen.fillStyle = PAINTS.card; pen.strokeStyle = PAINTS.ink; pen.lineWidth = s * 0.04; pen.lineJoin = pen.lineCap = 'round'
  pen.beginPath(); pen.roundRect(x + s * 0.04, s * 0.04, s * 0.92, s * 0.92, s * 0.14); pen.fill(); pen.stroke()
  if (m === 'bins') { fill(PAINTS.tin, [0.28, 0.36], [0.72, 0.36], [0.67, 0.84], [0.33, 0.84]); fill(PAINTS.tinDark, [0.23, 0.27], [0.77, 0.27], [0.77, 0.36], [0.23, 0.36]); line([0.43, 0.25], [0.43, 0.18], [0.57, 0.18], [0.57, 0.25]); line([0.43, 0.46], [0.44, 0.75]); line([0.57, 0.46], [0.56, 0.75]) }
  if (m === 'wash') { line([0.1, 0.26], [0.5, 0.3], [0.9, 0.26]); fill(PAINTS.sheet, [0.18, 0.28], [0.52, 0.3], [0.5, 0.78], [0.35, 0.72], [0.2, 0.78]); fill(PAINTS.sheetB, [0.6, 0.3], [0.82, 0.28], [0.82, 0.6], [0.6, 0.6]) }
  if (m === 'crates') { for (const [cx, cy] of [[0.2, 0.55], [0.52, 0.55], [0.36, 0.26]] as const) { fill(PAINTS.woodHi, [cx, cy], [cx + 0.29, cy], [cx + 0.29, cy + 0.27], [cx, cy + 0.27]); line([cx, cy + 0.135], [cx + 0.29, cy + 0.135]) } }
  if (m === 'tree') { fill(PAINTS.bark, [0.45, 0.52], [0.55, 0.52], [0.58, 0.87], [0.42, 0.87]); disc(PAINTS.leafHi, 0.35, 0.43, 0.17); disc(PAINTS.leafHi, 0.65, 0.43, 0.17); disc(PAINTS.leafHi, 0.5, 0.29, 0.19) }
  if (m === 'gate') { pen.beginPath(); pen.moveTo(...P(0.22, 0.85)); pen.lineTo(...P(0.22, 0.42)); pen.quadraticCurveTo(...P(0.5, 0.05), ...P(0.78, 0.42)); pen.lineTo(...P(0.78, 0.85)); pen.stroke(); for (const u of [0.36, 0.5, 0.64]) line([u, 0.85], [u, u === 0.5 ? 0.24 : 0.3]); line([0.22, 0.55], [0.78, 0.55]); line([0.22, 0.78], [0.78, 0.78]) }
}

export function drawPost(o: PictureKit): ActPicture {
  const {bench, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, glows, shades, gBox} = bench
  const G = group('acts3d-post'), E = new THREE.Group(); E.name = 'the-way-out'; G.add(E)
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.evening[as] ?? 1).getHexString()
  /** a box at (u, y, v), turned the way a door at `h` degrees looks */
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish, turn = 0) => part(new THREE.BoxGeometry(w, h, d).rotateY(-turn * RAD).translate(-u, y, v), say(paint, as), as)
  const tube = (r: number, l: number, u: number, y: number, v: number, paint: string, as: Finish = 'steel', sides = 8) => part(new THREE.CylinderGeometry(r, r, l, sides).translate(-u, y, v), say(paint, as), as)
  /** something at a door: `along` the wall to his right, `up`, `into` the lane behind it */
  const by = (w: number, h: number, d: number, at: number, along: number, y: number, into: number, paint: string, as: Finish) => { const a = doorAt(at as Door), n = dir(a), q = YARD.away + into; return box(w, h, d, n.u * q + n.v * along, y, n.v * q - n.u * along, paint, as, a) }

  /* ─── one yard ─── */
  film.ground('asphalt', G, {hour: 'evening'})
  const T = 0.18, H = YARD.high, half = YARD.wide / 2, S = YARD.side, sideL = 0.36 + YARD.away, corner = 1.08
  const yards = inst(built(
    // over each door a lintel, and wall on it: what he has tried is written there
    ...[0, 1, 2].flatMap(d => [by(YARD.wide + 0.04, H - OPENING, T, d, 0, (H + OPENING) / 2, T / 2, PAINTS.lime, 'plaster'), by(YARD.wide + 0.1, 0.09, T + 0.05, d, 0, OPENING, T / 2, PAINTS.cap, 'concrete'), by(0.07, OPENING, T + 0.05, d, -half - 0.01, OPENING / 2, T / 2, PAINTS.cap, 'concrete'), by(0.07, OPENING, T + 0.05, d, half + 0.01, OPENING / 2, T / 2, PAINTS.cap, 'concrete'), by(YARD.wide, 0.02, 0.34, d, 0, 0.008, T / 2, PAINTS.cap, 'concrete')]),
    ...[-1, 1].flatMap(q => [box(corner - half + 0.1, H, T, q * (half + corner + 0.06) / 2, H / 2, YARD.away + T / 2, PAINTS.lime, 'plaster'), box(corner - half + 0.1, 0.42, T + 0.03, q * (half + corner + 0.06) / 2, 0.21, YARD.away + T / 2, PAINTS.foot, 'plaster'),
      box(T, H, sideL + 0.04, q * (S + T / 2), H / 2, 0.36 - sideL / 2, PAINTS.lime, 'plaster'), box(T + 0.03, 0.42, sideL, q * (S + T / 2), 0.21, 0.36 - sideL / 2, PAINTS.foot, 'plaster'), box(T + 0.06, 0.05, sideL + 0.08, q * (S + T / 2), H + 0.02, 0.36 - sideL / 2, PAINTS.cap, 'concrete'),
      // the near wall is a low one: it is looked over
      box(S + T - half, YARD.low, T, q * (half + S + T) / 2, YARD.low / 2, -YARD.away - T / 2, PAINTS.lime, 'plaster'), box(S + T - half + 0.03, 0.05, T + 0.05, q * (half + S + T) / 2, YARD.low + 0.02, -YARD.away - T / 2, PAINTS.cap, 'concrete'),
      // two shutters that are closed at this hour
      box(0.04, 0.8, 0.62, q * (S - 0.01), 1.4, -0.75, PAINTS.green, 'wood'), box(0.05, 0.05, 0.7, q * (S - 0.02), 0.97, -0.75, PAINTS.cap, 'concrete')]),
    box(S * 2, 0.012, YARD.away * 1.72, 0, 0.0, -0.22, TOWN.pave, 'pave'),
    // round the post the stones are worn: everybody has done this
    part(new THREE.RingGeometry(0.1, 0.72, 40).rotateX(-Math.PI / 2).translate(0, 0.009, 0), say(TOWN.worn, 'worn'), 'worn'),
  ), film.stone, 8, 'yard', G, true)
  const posts = inst(built(tube(YARD.post, YARD.tall, 0, YARD.tall / 2, 0, PAINTS.iron, 'steel', 14), tube(0.055, 0.05, 0, 0.025, 0, PAINTS.iron, 'steel', 14), tube(YARD.post + 0.012, 0.03, 0, YARD.tall - 0.1, 0, PAINTS.iron, 'steel', 14), part(new THREE.SphereGeometry(0.042, 14, 10).translate(0, YARD.tall + 0.02, 0), say(PAINTS.iron, 'steel'), 'steel')), film.paint, 9, 'post', G)
  // the low gate he comes in by: it swings to behind him
  const gate = inst(built(...[0, 1, 2, 3, 4].map(i => box(0.19, 0.78, 0.03, 0.12 + i * 0.235, 0.45, 0, PAINTS.green, 'wood')), box(1.14, 0.07, 0.03, 0.59, 0.66, 0.03, PAINTS.green, 'wood'), box(1.14, 0.07, 0.03, 0.59, 0.24, 0.03, PAINTS.green, 'wood')), film.paint, 8, 'low-gate', G)
  // a door that was shut behind him, and the cross over it, on the lintel and up the wall
  const leaf = inst(built(...[-0.47, -0.235, 0, 0.235, 0.47].map((u, i) => box(0.225, OPENING - 0.06, 0.04, u, OPENING / 2, 0, i % 2 ? PAINTS.wood : PAINTS.woodHi, 'wood')), box(1.1, 0.1, 0.03, 0, 0.45, -0.03, PAINTS.wood, 'wood'), box(1.1, 0.1, 0.03, 0, 1.5, -0.03, PAINTS.wood, 'wood')), film.paint, 6, 'shut', G)
  const cross = inst(gBox, o.basic({color: o.chalk, opacity: 0.95}), 12, 'cross', G)

  /* ─── what stands at the doors ─── */
  const bin = (u: number, v: number, k: number) => { const t = say(PAINTS.tin, 'steel'), n = say(PAINTS.tinDark, 'steel'); return [part(new THREE.CylinderGeometry(0.2, 0.165, 0.62 * k, 18, 1).translate(-u, 0.31 * k, v), t, 'steel'), part(new THREE.CylinderGeometry(0.208, 0.208, 0.025, 18, 1, true).translate(-u, 0.42 * k, v), n, 'steel'), part(new THREE.CylinderGeometry(0.06, 0.22, 0.07, 18).translate(-u, 0.655 * k, v), n, 'steel'), part(new THREE.TorusGeometry(0.045, 0.011, 6, 12, Math.PI).translate(-u, 0.69 * k, v), t, 'steel')] }
  const crate = (u: number, y: number, v: number) => [...[-0.1, 0.02, 0.14].flatMap(h => [box(0.4, 0.085, 0.018, u, y + h, v - 0.15, PAINTS.woodHi, 'wood'), box(0.4, 0.085, 0.018, u, y + h, v + 0.15, PAINTS.woodHi, 'wood'), box(0.018, 0.085, 0.3, u - 0.2, y + h, v, PAINTS.wood, 'wood'), box(0.018, 0.085, 0.3, u + 0.2, y + h, v, PAINTS.wood, 'wood')]), box(0.4, 0.02, 0.3, u, y - 0.12, v, PAINTS.wood, 'wood')]
  const fruit = (u: number, y: number, v: number, r = 0.052) => part(new THREE.SphereGeometry(r, 7, 5).translate(-u, y, v), say(PAINTS.orange, 'cloth'), 'cloth')
  const crown = (u: number, y: number, v: number, r: number, hi: boolean) => part(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.8, 1).translate(-u, y, v), say(hi ? PAINTS.leafHi : PAINTS.leaf, 'leaf'), 'leaf')
  const cloth = (u: number, w: number, h: number, paint: string) => { const g = new THREE.PlaneGeometry(w, h, 5, 4).translate(-u, -h / 2, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = -p.getY(i) / h; p.setZ(i, 0.05 * k * Math.sin(p.getX(i) * 9 + u * 7)) } g.computeVertexNormals(); return part(g, say(paint, 'cloth'), 'cloth') }
  const LINE_Y = H + 0.8, things = {
    bins: inst(built(...bin(-0.2, 0, 1), ...bin(0.22, 0.05, 0.88)), film.paint, 8, 'bins', G),
    crates: inst(built(...crate(-0.02, 0.13, 0), ...crate(0.03, 0.43, 0.01), ...crate(-0.03, 0.73, 0), ...Array.from({length: 8}, (_, i) => fruit(-0.03 + (i % 4 - 1.5) * 0.09, 0.885 + (i % 3) * 0.012, (i < 4 ? -1 : 1) * 0.06))), film.paint, 8, 'crates', G),
    tree: inst(built(part(new THREE.CylinderGeometry(0.085, 0.14, 2.5, 9).translate(0, 1.25, 0), say(PAINTS.bark, 'bark'), 'bark'), crown(0, 2.9, 0, 0.62, true), crown(-0.46, 2.66, -0.12, 0.42, false), crown(0.48, 2.72, -0.05, 0.44, true), crown(0.05, 2.62, -0.45, 0.4, false)), film.paint, 8, 'tree', G),
    wash: inst(built(tube(0.022, 0.95, -0.68, H + 0.42, 0.06, PAINTS.tinDark), tube(0.022, 0.95, 0.68, H + 0.42, 0.06, PAINTS.tinDark), part(new THREE.CylinderGeometry(0.007, 0.007, 1.36, 5).rotateZ(Math.PI / 2).translate(0, LINE_Y, 0.06), say(PAINTS.ink, 'cloth'), 'cloth')), film.paint, 8, 'line', G),
    gate: inst(built(...[-0.5, -0.33, -0.165, 0, 0.165, 0.33, 0.5].map(u => { const top = OPENING + 0.62 - u * u * 1.6; return tube(0.017, top - 0.05, u, (top + 0.05) / 2, 0, PAINTS.gate, 'steel', 7) }), ...[-0.33, -0.165, 0, 0.165, 0.33].map(u => part(new THREE.ConeGeometry(0.032, 0.11, 7).translate(-u, OPENING + 0.65 - u * u * 1.6, 0), say(PAINTS.gate, 'steel'), 'steel')), box(1.06, 0.045, 0.03, 0, 0.22, 0, PAINTS.gate, 'steel'), box(1.06, 0.045, 0.03, 0, 1.15, 0, PAINTS.gate, 'steel'), box(1.06, 0.045, 0.03, 0, OPENING + 0.08, 0, PAINTS.gate, 'steel'), part(new THREE.TorusGeometry(0.13, 0.014, 6, 18).translate(0, 1.55, 0), say(PAINTS.gate, 'steel'), 'steel')), film.paint, 8, 'old-gate', G),
  }
  const sheets = inst(built(cloth(-0.36, 0.56, 0.72, PAINTS.sheet), cloth(0.14, 0.36, 0.5, PAINTS.sheetB), cloth(0.5, 0.26, 0.42, PAINTS.sheetC)), film.cloth, 8, 'washing', G)
  const stepUp = inst(built(...[0, 1].map(i => box(0.46, 0.47, 0.42, 0, 0.245 + i * 0.5, 0, i ? PAINTS.woodHi : PAINTS.wood, 'wood'))), film.paint, 1, 'stand', G)

  /* ─── the houses between them ─── */
  const houses = inst(built(box(3.3, 2.3, 2.5, 0, 1.15, 0, PAINTS.lime, 'plaster'), box(3.36, 0.4, 2.56, 0, 0.2, 0, PAINTS.foot, 'plaster'), box(3.1, 0.03, 2.3, 0, 2.31, 0, PAINTS.roof, 'concrete'),
    ...[-1, 1].flatMap(q => [box(3.4, 0.2, 0.1, 0, 2.38, q * 1.22, PAINTS.cap, 'concrete'), box(0.1, 0.2, 2.5, q * 1.64, 2.38, 0, PAINTS.cap, 'concrete'), box(0.7, 0.8, 0.05, q * 0.9, 1.4, -1.26, PAINTS.green, 'wood'), box(0.05, 0.8, 0.7, q * 1.66, 1.4, 0.3, PAINTS.green, 'wood')]), box(0.8, 1.85, 0.05, 0, 0.93, -1.26, PAINTS.wood, 'wood'),
    part(new THREE.CylinderGeometry(0.26, 0.26, 0.62, 14).translate(-0.9, 2.7, 0.4), say(PAINTS.sheet, 'steel'), 'steel'), box(0.5, 0.35, 0.4, -0.7, 2.5, 0.5, PAINTS.wall, 'concrete')), film.stone, 34, 'house', G, true)
  /** a yard as it is drawn: one of his, or one like it that nobody runs through */
  type Cell = Yard & {i: number}
  let laid = '', cells: Cell[] = []
  /**
   * The town round him. Whoever looks over the wall must not see the way from there: behind each of the three doors lies a yard
   * like this one, and which of them is his is only known in it. Everything else is houses. Laid once for every yard he comes to.
   */
  function lay(s: PostScene): void {
    const key = `${s.seed}:${s.yards.length}:${s.at}`; if (laid === key) return; laid = key; clear(houses); cells = []; const n = s.yards.length, wide = YARD.next.u, col = (u: number) => Math.round(u / wide), colOf = (i: number) => (i < 0 ? 0 : i < n ? col(s.yards[i]!.o.u) : col(s.out.u))
    for (let row = Math.max(-1, s.at - 1); row <= Math.min(n, s.at + 3); row++) { const was = colOf(row - 1), mine = colOf(row); for (let c = colOf(Math.min(n, s.at)) - 3; c <= colOf(Math.min(n, s.at)) + 3; c++) { const id = s.seed * 7 + row * 31 + c * 5, u = c * wide, v = row * YARD.next.v
      if (row < 0 ? c === 0 : row === n && c === mine) continue // (the street he comes by, and the open place he comes out at)
      if (row >= 0 && row <= s.at + 1 && (row ? Math.abs(c - was) <= 1 : c === 0)) { if (row < n && c === mine) cells.push({...s.yards[row]!, i: row}); else { const m = [...MARKS].map((x, j) => [wob(id + j * 3), x] as const).sort((x, y) => x[0] - y[0]).map(x => x[1]); cells.push({o: {u, v}, right: 1, marks: [m[0]!, m[1]!, m[2]!], pier: wob(id) < 0.5 ? -1 : 1, i: -1}) } continue }
      if (Math.abs(c - colOf(Math.min(n, s.at))) < 3) more(houses, {u, y: 0, v: v - 0.36}, [1, 1, 1], 0, 0, HOUSES[Math.floor(wob(id) * 4)]!) } }
    // and one that closes the street he comes from
    if (s.at < 2) for (const c of [-1, 0, 1]) more(houses, {u: c * 3.5, y: 0, v: -11.4}, [1.06, 1.3, 1], Math.PI, 0, HOUSES[(c + 4) % 4]!)
    sent(houses)
  }

  /* ─── where he comes out ─── */
  const halo = glows(6, E, 'evening-lamps'), ends: Partial<Record<'ground' | 'street', THREE.Group>> = {}
  let flags: THREE.InstancedMesh | null = null
  function outside(kick: boolean): THREE.Group {
    const id = kick ? 'ground' : 'street', had = ends[id]; if (had) return had; const g = new THREE.Group(); g.name = id; ends[id] = g; E.add(g)
    if (kick) {
      // a wall of a ground: any ground. The band on it is the club's own, and what is behind it is lit
      mk(built(...Array.from({length: 7}, (_, i) => box(2.44, 3.3, 0.2, (i - 3) * 2.5, 1.65, 3.3, PAINTS.wall, 'concrete')), ...Array.from({length: 8}, (_, i) => box(0.24, 3.5, 0.34, (i - 3.5) * 2.5, 1.75, 3.3, PAINTS.cap, 'concrete')), box(17.6, 0.14, 0.42, 0, 3.5, 3.3, PAINTS.cap, 'concrete'),
        box(17.4, 0.5, 0.02, 0, 0.25, 3.18, PAINTS.foot, 'concrete'), box(18, 0.3, 4.4, 0, 6.4, 8, PAINTS.roof, 'steel'), ...[-7, -2.4, 2.4, 7].map(u => box(0.16, 3.4, 0.16, u, 4.9, 6.4, PAINTS.tinDark, 'steel'))), film.stone, 'their-wall', g)
      const band = o.basic({color: o.strong, transparent: false, depthWrite: true}), pale = o.basic({color: o.chalk, transparent: false, depthWrite: true, opacity: 0.9}); for (const m of [band, pale]) m.color.multiplyScalar(0.62)
      mk(keep(new THREE.BoxGeometry(17.4, 0.46, 0.02).translate(0, 2.5, 3.18)), band, 'band', g); mk(keep(new THREE.BoxGeometry(17.4, 0.07, 0.022).translate(0, 2.17, 3.18)), pale, 'band-line', g)
      mk(built(...[-1, 1].flatMap(q => [tube(0.09, 7.6, q * 4.4, 3.8, 5.4, PAINTS.tinDark, 'steel', 8), box(1.7, 0.75, 0.16, q * 4.4, 7.8, 5.3, PAINTS.tinDark, 'steel')])), film.paint, 'masts', g)
      flags = inst(built(cloth(0.42, 0.8, 0.5, '#ffffff')), film.cloth, 5, 'flags', g, true)
      const sticks = inst(gBox, film.paint, 5, 'flag-sticks', g); for (let i = 0; i < 5; i++) more(sticks, {u: (i - 2) * 1.35 + 0.2, y: 3.95 + 0.2 * wob(i + 3), v: 3.75}, [0.025, 1.25, 0.025]); sent(sticks)
    } else {
      // his own street again, with the evening on it
      mk(built(box(16, 4.6, 0.3, 0, 2.3, 4.2, PAINTS.lime, 'plaster'), box(16, 0.6, 0.34, 0, 0.3, 4.2, PAINTS.foot, 'plaster'), box(16.2, 0.16, 0.5, 0, 4.66, 4.2, PAINTS.cap, 'concrete'), box(16, 0.12, 1.5, 0, 0.03, 3.4, TOWN.pave, 'pave'),
        ...[-4.4, -1.35, 1.55, 4.5].flatMap(u => [1.6, 3.6].flatMap(y => [box(0.42, 1.0, 0.05, u - 0.62, y, 4.02, PAINTS.green, 'wood'), box(0.42, 1.0, 0.05, u + 0.62, y, 4.02, PAINTS.green, 'wood'), box(1.0, 0.07, 0.16, u, y - 0.54, 4.0, PAINTS.cap, 'concrete')])), box(0.95, 2.1, 0.08, 0.1, 1.1, 4.02, PAINTS.wood, 'wood')), film.stone, 'his-street', g)
      const lit = o.basic({color: '#ffd9c0', transparent: false, depthWrite: true}); lit.userData.dayFixed = true; const pane = keep(new THREE.PlaneGeometry(0.8, 0.96))
      for (const [u, y] of [[-1.35, 1.6], [1.55, 3.6], [4.5, 1.6]] as const) { const m = mk(pane, lit, 'their-lamp', g); m.rotation.y = Math.PI; m.position.set(-u, y, 4.03) }
      const dark = mk(built(...([[-4.4, 1.6], [-4.4, 3.6], [-1.35, 3.6], [1.55, 1.6], [4.5, 3.6]] as const).map(([u, y]) => box(0.8, 0.96, 0.02, u, y, 4.04, TOWN.pane, 'pane'))), film.paint, 'panes', g); dark.castShadow = false
      g.add(pinUp([pin('p-sea', 'z-', -2.6, 1.62, 4.04, 0.5, 0.02), pin('p-street', 'z-', 2.85, 1.55, 4.04, 0.62, -0.03), pin('p-band', 'z-', 3.4, 1.52, 4.04, 0.62, 0.02)], o.paper(), 'post-bills', keep))
    }
    return g
  }

  /* ─── what shows him the way ─── */
  const wedgeG = keep(new THREE.BufferGeometry()); wedgeG.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, 0.09, 0, 0.7, -0.05, 0, 0, 0.09, 0, 0.7, -0.09, 0, 0.7, -0.24, 0, 0.66, 0.24, 0, 0.66, 0, 0, 1], 3)); wedgeG.computeVertexNormals()
  const mWedge = o.basic({color: o.chalk, opacity: 0.5, side: THREE.DoubleSide}); mWedge.userData.dayFixed = true; const wedge = mk(wedgeG, mWedge, 'wedge', G); wedge.renderOrder = 4; wedge.castShadow = wedge.receiveShadow = false
  const lit = mk(keep(new THREE.PlaneGeometry(YARD.wide - 0.12, 0.42).rotateX(-Math.PI / 2)), o.basic({color: o.chalk, opacity: 0.55, side: THREE.DoubleSide}), 'takes-him', G); lit.renderOrder = 4; lit.castShadow = false
  const show = bench.cues(1, G, 'this-one')
  // five drawings on one sheet; a card is a corner of it
  const cv = typeof document === 'undefined' ? null : document.createElement('canvas'), pen = cv?.getContext('2d') ?? null, SZ = 96; if (cv) { cv.width = SZ * 5; cv.height = SZ }
  if (pen && typeof pen.roundRect === 'function') MARKS.forEach((m, i) => drawn(pen, m, i * SZ, SZ))
  const sheet = keep(cv ? new THREE.CanvasTexture(cv) : new THREE.Texture()); sheet.colorSpace = THREE.SRGBColorSpace; const mCard = o.basic({map: sheet, side: THREE.DoubleSide, depthTest: false}); mCard.userData.dayFixed = true
  const cards = MARKS.map((m, i) => { const g = keep(new THREE.PlaneGeometry(1, 1)), uv = g.getAttribute('uv'); for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 5); const im = inst(g, mCard, 4, `card-${m}`, G); im.renderOrder = 6; return im })
  const bits = inst(keep(new THREE.PlaneGeometry(1, 0.6)), o.basic({color: '#ffffff', opacity: 0.85, side: THREE.DoubleSide}), 26, 'wind', G, true), oranges = inst(built(fruit(0, 0, 0)), film.paint, 6, 'oranges', G)
  const lid = mk(built(part(new THREE.CylinderGeometry(0.06, 0.22, 0.06, 18), say(PAINTS.tinDark, 'steel'), 'steel')), film.paint, 'lid', G), feet = shades(8, G, 'feet')
  const cape = mk((() => { const g = new THREE.CylinderGeometry(0.2, 0.33, 0.62, 14, 4, true, Math.PI * 0.62, Math.PI * 0.76).translate(0, -0.29, 0), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)); p.setX(i, p.getX(i) * (1 + 0.06 * Math.sin(a * 7) * (-y))) } g.computeVertexNormals(); return built(part(g, say(PAINTS.sheet, 'cloth'), 'cloth')) })(), film.cloth, 'cape', G)
  const all = [yards, posts, gate, leaf, cross, ...Object.values(things), sheets, stepUp, show, ...cards, bits, oranges, feet, halo]

  /** a place at a door of a yard */
  const at = (y: Yard, d: Door, along: number, h: number, into: number): L3 => { const n = dir(doorAt(d)), q = YARD.away + into; return {u: y.o.u + n.u * q + n.v * along, y: h, v: y.o.v + n.v * q - n.u * along} }
  const turn = (d: Door) => -doorAt(d) * RAD
  function draw(f: ArenaFrame): void {
    const s = f.scene as PostScene; if (s.k !== 'post') return
    lay(s); clear(...all); const t = f.still || s.still ? 0 : f.t, gust = s.still ? null : s.gust, n = s.yards.length, blow = gust === null ? 0 : Math.sin(Math.PI * Math.min(1, gust))
    for (const y of cells) { const i = y.i < 0 ? Math.abs(Math.round(y.o.u * 3 + y.o.v)) : y.i, now = y.i === s.at
      more(yards, {u: y.o.u, y: 0, v: y.o.v}, 1, 0, 0, HOUSES[(i + s.seed) % 4]!); more(posts, {u: y.o.u, y: 0, v: y.o.v})
      const open = !now || s.phase === 'run' || s.phase === 'lane' ? 1 : 0, near = Math.hypot(f.hero.at.u - y.o.u, f.hero.at.v - y.o.v); more(gate, {u: y.o.u - half + 0.01, y: 0, v: y.o.v - YARD.away - T / 2}, 1, open * smooth((near - 0.5) / 0.9) * 1.5)
      y.marks.forEach((m, j) => { const d = j as Door, right = now && d === y.right, w = right ? blow : 0, q = d === 1 ? -y.pier : d === 2 ? 1 : -1, gag = s.gag && now && s.gag.door === d ? s.gag.k : 9, hit = gag > 0.3 && gag < 0.9 && !s.still ? Math.sin(gag * 42) * (0.9 - gag) : 0
        if (m === 'bins') more(things.bins, at(y, d, q * 0.78, 0, -0.33), 1, turn(d), hit * 0.12)
        if (m === 'crates') more(things.crates, at(y, d, q * 0.76, 0, -0.27), 1, turn(d) + q * 0.12, hit * 0.1)
        if (m === 'tree') more(things.tree, at(y, d, q * 0.86, 0, 0.55), 1, turn(d) + i, w * 0.05 + 0.01 * Math.sin(t * 1.3 + i) + hit * 0.06)
        if (m === 'gate') more(things.gate, at(y, d, 0, 0, T / 2), 1, turn(d) + w * 0.12 + hit * 0.1)
        if (m === 'wash') { more(things.wash, at(y, d, 0, 0, 0), 1, turn(d)); if (!(s.gag && s.gag.mark === 'wash' && now && gag > 0.3)) more(sheets, at(y, d, 0, LINE_Y, 0.05), 1, turn(d), 0, undefined, 1, w * 0.75 + 0.05 * Math.sin(t * 1.7 + i * 2)) }
        // tried, and shut: the leaf is to, and the cross is up where his head never stands
        if (now && s.shut.includes(d)) { more(leaf, at(y, d, 0, 0, T * 0.35), 1, turn(d)); for (const r of [-0.75, 0.75]) more(cross, at(y, d, 0, H - 0.1, -0.045), [0.52, 0.06, 0.012], turn(d), r) }
      })
      if (now && s.show !== null) { const p = at(y, s.show, 0, H + 0.24, -0.06); more(show, p, 0.5, Math.PI, 0, o.accent, 1) }
      if (now && gust !== null) for (let k = 0; k < 14; k++) { const g = Math.min(1, gust * (0.75 + 0.5 * wob(k + 1))), p = at(y, y.right, (wob(k + 5) - 0.5) * 0.95, 0.06 + 0.9 * wob(k + 9) * (0.4 + 0.6 * g), 0.2 - 1.15 * g); more(bits, p, 0.045 + 0.04 * wob(k + 2), t * 4 + k, k, y.marks[y.right] === 'tree' ? PAINTS.leafHi : PAINTS.dust, Math.sin(Math.PI * g)) }
    }
    // whoever looks over the wall stands on something
    if (s.step !== null && s.at < n) { const y = s.yards[s.at]!; more(stepUp, {u: y.o.u + y.pier * YARD.pier, y: 0, v: y.o.v + YARD.away + 0.4}, [1, s.step, 1]) }
    /* the wrong door, for a breath */
    const g = s.gag, y0 = g ? s.yards[s.at]! : null, k = g ? Math.max(0, g.k - 0.28) : 0; lid.visible = !!g && g.mark === 'bins' && k > 0; cape.visible = false
    if (g && y0 && k > 0) { const m = 1 - Math.exp(-k * 3.2)
      if (lid.visible) { const p = at(y0, g.door, -0.25, 0.05 + Math.abs(Math.sin(k * 9)) * 0.35 * (1 - m), -0.1 - 0.75 * m); lid.position.set(-p.u, p.y, p.v); lid.rotation.set((1 - m) * 1.1 * Math.sin(k * 17), k * 9 * (1 - m), (1 - m) * 0.9) }
      if (g.mark === 'crates') for (let i = 0; i < 6; i++) more(oranges, at(y0, g.door, (wob(i + 4) - 0.5) * 1.5 * m, 0.052 + Math.abs(Math.sin(k * 8 + i)) * 0.4 * (1 - m), 0.1 - (0.5 + 0.8 * wob(i)) * m), 1, 0, k * 5)
      if (g.mark === 'tree') for (let i = 0; i < 12; i++) more(bits, at(y0, g.door, (wob(i + 4) - 0.5) * 1.2, Math.max(0.03, 2.3 - k * (1.6 + wob(i))), 0.1 - 0.7 * wob(i + 7)), 0.08, i + k * 5, k * 4 + i, PAINTS.leafHi, 1)
    }
    /* his heading, and the door that would take him: the wedge jumps on to it */
    const w = s.wedge; wedge.visible = !!w; lit.visible = !!w?.takes
    if (w) { wedge.position.set(-w.at.u, 0.022, w.at.v); wedge.rotation.y = -w.h * RAD; wedge.scale.set(w.takes ? 1.25 : 0.8, 1, w.long); mWedge.opacity = w.takes ? 0.92 : 0.34; if (w.takes) { const d = dir(w.h); lit.position.set(-(w.at.u + d.u * (w.long + 0.18)), 0.024, w.at.v + d.v * (w.long + 0.18)); lit.rotation.y = -w.h * RAD } }
    /* the card of whoever calls: what the way out looks like, and under it the ones after */
    if (s.card) { const c = s.card, m = c.list.length; c.list.forEach((x, i) => { const size = i ? 0.4 : 0.6, p = {u: c.at.u, y: c.at.y + c.up * (i ? 0.1 + i * 0.43 : 0) + 0.015 * Math.sin(t * 2.4), v: c.at.v}, dx = -(f.cam.at.u - p.u), dy = f.cam.at.y - p.y, dz = f.cam.at.v - p.v, l = Math.hypot(dx, dy, dz) || 1
      more(cards[MARKS.indexOf(x)]!, p, size, Math.atan2(dx, dz), m > 1 && i ? 0.04 : -0.03, undefined, 1, -Math.asin(dy / l)) }) }
    /* out of the last door */
    E.visible = s.at >= n - 1; if (E.visible) { E.position.set(-s.out.u, 0, s.out.v); more(posts, {u: s.out.u, y: 0, v: s.out.v}); const kick = s.v === 'kickoff', on = outside(kick); for (const x of Object.values(ends)) x.visible = x === on
      const L = (u: number, y: number, v: number, size: number | readonly [number, number, number], c: string, a: number) => more(halo, {u, y, v}, size, 0, 0, c, a)
      if (kick) { for (const q of [-1, 1]) { L(q * 4.4, 7.8, 5.15, 4.2, '#ffe6d8', 0.55); L(q * 4.4, 7.8, 5.1, [1.9, 0.95, 1], '#fff4ec', 0.95) } L(0, 4.1, 3.9, [19, 3.4, 1], '#ffc9a8', 0.4)
        if (flags) { clear(flags); const up = s.end ? 1 : 0.6; for (let i = 0; i < 5; i++) more(flags, {u: (i - 2) * 1.35 + 0.2, y: 4.5 + 0.2 * wob(i + 3), v: 3.74}, 1, 0.5 * Math.sin(t * 3.1 * up + i * 1.7), 0.12 * Math.sin(t * 4 + i), i % 2 ? o.cB : o.cA) ; sent(flags) } }
      else { L(-1.35, 1.6, 3.9, 2.0, '#ffd0b0', 0.4); L(4.5, 1.6, 3.9, 2.0, '#ffd0b0', 0.4) } }
    for (const a of [f.hero, ...f.cast]) if (a.at.y < 0.3) more(feet, {u: a.at.u, y: 0.014, v: a.at.v}, [0.62, 1, 0.5])
    sent(...all)
  }
  return {group: G, draw,
    hold(f: ArenaFrame, grip: Grip) {
      // the sheet he comes back in: round his shoulders, down his back, never over his head
      const s = f.scene as PostScene; if (s.k !== 'post' || !s.gag || s.gag.mark !== 'wash' || s.gag.k < 0.32 || !grip('hero', 'n', palm, way)) return
      G.updateWorldMatrix(true, false); G.worldToLocal(palm); way.transformDirection(c4.copy(G.matrixWorld).invert()); cape.visible = true; cape.position.set(palm.x, palm.y + 0.02, palm.z); cape.rotation.y = Math.atan2(way.x, way.z)
    }}
}
const c4 = new THREE.Matrix4()
