/**
 * LIFE · the acts in the street — BY THE HAIR, drawn (`lib/life/hood/acts3d/packet.ts`). A plain table between two stools, a
 * wall of the street behind his friend, and on the table the friend's open page, his pile face down and his doubles.
 * The men on the stickers are drawn here, twelve of them and nobody real: hair, eyes, a moustache, a shirt with a number on
 * it. All of them, the backs, the empty squares and the packet are one small picture (512), and every sticker on the table is
 * a corner of it in one mesh, written anew each frame: the edge that curls over is the same paper as the rest of the sticker.
 * The table is built for a boy of 1.42 m and the whole group grows with whoever sits at it. No new light.
 */
import * as THREE from 'three'
import {cellAt, DESK, PACKET, pageAt, peel, pileHigh, STAND, type Fly, type PacketScene} from '@/lib/life/hood/acts3d/packet'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {pin, pinUp} from '../look/housePrint'
import {fitScale, loadProp} from '../look/props'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

/** old lime, a painted table, and paper: nobody's colours */
const PAINT = {lime: '#b0a69c', low: '#8b8580', table: '#87705f', leg: '#5f6b70', stool: '#6d7f84', paper: '#e6e1da', cover: '#4c5a66'} as const
const N = 512, CELL = N / 4, BACK = 12, WRAP = 13, HOLE = 14, PLAIN = 15
/** as many corners of the picture as the table ever shows at once */
const QUADS = 48, BENDS = 9
const p3 = (u: number, y: number, v: number): L3 => ({u, y, v}), smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }, lerp = (a: number, b: number, k: number) => a + (b - a) * k
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mix = (a: L3, b: L3, k: number): L3 => p3(lerp(a.u, b.u, k), lerp(a.y, b.y, k), lerp(a.v, b.v, k)), add = (a: L3, b: L3, k = 1): L3 => p3(a.u + b.u * k, a.y + b.y * k, a.v + b.v * k)
const palm = new THREE.Vector3(), way = new THREE.Vector3(), c3 = new THREE.Color(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3()

/* ─── the men ─── */
type Look = {skin: string; hair: string; bg: string; no: number}
const LOOKS: readonly Look[] = [
  {skin: '#c98d68', hair: '#241b18', bg: '#b9cbd3', no: 7}, {skin: '#e2b196', hair: '#3b2a22', bg: '#cfc6c8', no: 4}, {skin: '#d39c79', hair: '#5a3524', bg: '#bccfc7', no: 10}, {skin: '#e6bba2', hair: '#2d2320', bg: '#c6cad8', no: 1},
  {skin: '#dda684', hair: '#1f1a1c', bg: '#d3c8c4', no: 9}, {skin: '#d9a88c', hair: '#d6d8da', bg: '#6f8798', no: 5}, {skin: '#e4b498', hair: '#43291f', bg: '#c3d0cb', no: 11}, {skin: '#efc4ad', hair: '#a4492c', bg: '#c5c9d3', no: 8},
  {skin: '#c98d68', hair: '#241b18', bg: '#b9cbd3', no: 6}, {skin: '#e2b196', hair: '#3b2a22', bg: '#cfc6c8', no: 3}, {skin: '#dda684', hair: '#1f1a1c', bg: '#d3c8c4', no: 2}, {skin: '#e4b498', hair: '#43291f', bg: '#c3d0cb', no: 14}]
/** one man in a square of 100: the hair is over in the first quarter, his eyes are at 41, his mouth at 57, his shirt from 74 down */
function man(g: CanvasRenderingContext2D, m: number, shirt: string, trim: string): void {
  const L = LOOKS[m]!, kind = m > 7 ? [0, 1, 4, 6][m - 8]! : m, oval = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, Math.PI * 2); g.fill() }, bar = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
  bar(0, 0, 100, 100, L.bg)
  // behind his face: what hangs down
  if (kind === 2) { oval(50, 40, 29, 33, L.hair); bar(21, 40, 58, 32, L.hair) }
  if (kind === 7) { oval(50, 34, 28, 26, L.hair); bar(22, 34, 56, 22, L.hair) }
  // the shirt, the neck, the head
  g.fillStyle = shirt; g.beginPath(); g.moveTo(8, 100); g.quadraticCurveTo(10, 78, 36, 74); g.lineTo(64, 74); g.quadraticCurveTo(90, 78, 92, 100); g.fill(); bar(41, 62, 18, 16, L.skin); g.fillStyle = trim; g.beginPath(); g.moveTo(37, 74); g.lineTo(50, 84); g.lineTo(63, 74); g.lineTo(66, 77); g.lineTo(50, 90); g.lineTo(34, 77); g.fill()
  oval(27, 44, 4.5, 7, L.skin); oval(73, 44, 4.5, 7, L.skin); oval(50, 42, 22.5, 27, L.skin)
  // the hair: eight heads nobody takes for one another from the first quarter alone
  g.fillStyle = L.hair
  if (kind === 0) for (const [x, y, r] of [[24, 27, 10], [21, 16, 9], [31, 12, 11], [43, 8, 11], [56, 8, 11], [68, 12, 11], [78, 17, 9], [76, 28, 10], [38, 18, 9], [52, 17, 9], [64, 19, 9]] as const) oval(x, y, r, r, L.hair)
  else if (kind === 1) { oval(43, 22, 7, 4, '#f3d3c0'); oval(28, 38, 3, 8, L.hair); oval(72, 38, 3, 8, L.hair) }
  else if (kind === 2) { g.beginPath(); g.ellipse(50, 27, 25, 19, 0, Math.PI, 0); g.fill(); bar(25.5, 20, 49, 7.5, '#f2efe9'); bar(25.5, 22.6, 49, 2.2, trim === '#f2efe9' ? shirt : trim) }
  else if (kind === 3) { g.fillStyle = shirt; g.beginPath(); g.ellipse(50, 25, 26, 19, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(50, 25.5, 34, 5, 0, 0, Math.PI * 2); g.fill(); bar(46, 9, 8, 8, trim); bar(26, 30, 4, 8, L.hair); bar(70, 30, 4, 8, L.hair) }
  else if (kind === 4) { g.beginPath(); g.ellipse(50, 24, 25, 15, 0, Math.PI, 0); g.fill(); bar(25, 22, 50, 8.5, L.hair); bar(25, 28, 5, 12, L.hair); bar(70, 28, 5, 12, L.hair) }
  else if (kind === 5) { g.beginPath(); g.moveTo(25, 36); g.quadraticCurveTo(22, 14, 40, 13); g.lineTo(38, 25); g.quadraticCurveTo(31, 27, 30, 38); g.fill(); g.beginPath(); g.moveTo(39, 13); g.quadraticCurveTo(80, 6, 75, 38); g.lineTo(70, 36); g.quadraticCurveTo(69, 24, 40, 25); g.fill() }
  else if (kind === 6) { g.beginPath(); g.moveTo(27, 36); g.lineTo(29, 20); g.quadraticCurveTo(24, 2, 46, 4); g.quadraticCurveTo(74, -4, 77, 8); g.quadraticCurveTo(68, 9, 71, 20); g.lineTo(73, 36); g.lineTo(69, 26); g.quadraticCurveTo(50, 19, 31, 26); g.fill() }
  else { g.beginPath(); g.moveTo(50, 14); g.quadraticCurveTo(24, 8, 24, 44); g.quadraticCurveTo(33, 30, 50, 15); g.fill(); g.beginPath(); g.moveTo(50, 14); g.quadraticCurveTo(76, 8, 76, 44); g.quadraticCurveTo(67, 30, 50, 15); g.fill() }
  // eyes, brows, a nose, a mouth
  const dark = '#262a30', brow = kind === 1 ? '#6b4a3a' : L.hair; for (const x of [40, 60]) { oval(x, 42, 4.6, 3.4, '#f6f3ee'); oval(x, 42.3, 2.3, 2.6, dark); bar(x - 6, 34.6, 12, 2.6, brow) }
  g.strokeStyle = 'rgba(70,40,30,.5)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(50, 44); g.lineTo(47.5, 51.5); g.lineTo(52, 52); g.stroke()
  if (m === 9 || m === 11) { g.fillStyle = m === 9 ? '#3b2a22' : L.hair; g.beginPath(); g.moveTo(27.5, 48); g.quadraticCurveTo(29, 75, 50, 75); g.quadraticCurveTo(71, 75, 72.5, 48); g.quadraticCurveTo(66, 55, 50, 54.5); g.quadraticCurveTo(34, 55, 27.5, 48); g.fill() }
  g.strokeStyle = m === 9 || m === 11 ? '#e8b9a8' : '#8a4238'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(42, 60.5); g.quadraticCurveTo(50, 65.5, 58, 60.5); g.stroke()
  if (m === 1 || m === 10) { g.fillStyle = L.hair; g.beginPath(); g.moveTo(50, 53.5); g.quadraticCurveTo(38, 51, 33, 61); g.quadraticCurveTo(44, 62, 50, 58); g.quadraticCurveTo(56, 62, 67, 61); g.quadraticCurveTo(62, 51, 50, 53.5); g.fill() }
  if (m === 8) { g.strokeStyle = dark; g.lineWidth = 3; for (const x of [39, 61]) { g.beginPath(); g.ellipse(x, 42.5, 9, 7.5, 0, 0, Math.PI * 2); g.stroke() } g.beginPath(); g.moveTo(48, 41.5); g.lineTo(52, 41.5); g.moveTo(30, 41); g.lineTo(26, 40); g.moveTo(70, 41); g.lineTo(74, 40); g.stroke() }
  // his number, on the shirt and nowhere else
  g.fillStyle = trim; g.font = '700 13px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(L.no), 72, 92)
}
/** the one picture: twelve men, the back of a sticker, a packet, an empty square and plain paper */
function sheet(g: CanvasRenderingContext2D, club: string, other: string): void {
  const at = (i: number, draw: () => void) => { g.save(); g.beginPath(); g.rect((i % 4) * CELL, Math.floor(i / 4) * CELL, CELL, CELL); g.clip(); g.translate((i % 4) * CELL, Math.floor(i / 4) * CELL); g.scale(CELL / 100, CELL / 100); draw(); g.restore() }
  const frame = (w: number) => { g.strokeStyle = '#f4f1ec'; g.lineWidth = w * 2; g.strokeRect(0, 0, 100, 100) }
  for (let m = 0; m < 12; m++) at(m, () => { man(g, m, club, other); frame(4) })
  at(BACK, () => { g.fillStyle = '#d9d6d1'; g.fillRect(0, 0, 100, 100); g.strokeStyle = '#a7acb1'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(20, 30 + i * 10); g.lineTo(i === 4 ? 58 : 80, 30 + i * 10); g.stroke() } g.fillStyle = '#8d949b'; g.beginPath(); g.arc(50, 15, 6, 0, Math.PI * 2); g.fill(); frame(3) })
  at(WRAP, () => { g.fillStyle = club; g.fillRect(0, 0, 100, 100); g.fillStyle = other; g.beginPath(); g.moveTo(0, 62); g.lineTo(100, 34); g.lineTo(100, 58); g.lineTo(0, 86); g.fill(); g.beginPath(); g.arc(50, 34, 17, 0, Math.PI * 2); g.fill(); g.fillStyle = club; g.beginPath(); g.arc(50, 34, 13, 0, Math.PI * 2); g.fill(); g.fillStyle = other; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(50 + 8 * Math.cos(a), 34 + 8 * Math.sin(a), 2.6, 0, Math.PI * 2); g.fill() } g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 20; i++) { g.fillRect(i * 5, 0, 2.5, 5); g.fillRect(i * 5, 95, 2.5, 5) } })
  at(HOLE, () => { g.fillStyle = '#d3d0cb'; g.fillRect(0, 0, 100, 100); g.strokeStyle = '#8f979e'; g.lineWidth = 3; g.setLineDash([9, 7]); g.strokeRect(6, 6, 88, 88); g.setLineDash([]); g.fillStyle = '#b9bcbe'; g.beginPath(); g.ellipse(50, 42, 17, 21, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(18, 90); g.quadraticCurveTo(20, 70, 50, 68); g.quadraticCurveTo(80, 70, 82, 90); g.fill() })
  at(PLAIN, () => { g.fillStyle = '#ece8e2'; g.fillRect(0, 0, 100, 100) })
}

export function drawPacket(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, shades, gBox} = bench
  const G = group('acts3d-packet'), house = new THREE.Group(); house.name = 'the-table'; G.add(house)
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.day[as] ?? 1).getHexString()
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), say(paint, as), as)

  /* ─── the place: anywhere two people can sit down ─── */
  film.ground('slabs', house, {hour: 'day'})
  mk(built(box(14, 3, 0.2, 0, 1.5, 3.5, PAINT.lime, 'plaster'), box(14, 0.7, 0.03, 0, 0.35, 3.385, PAINT.low, 'plaster'), box(14, 0.05, 0.06, 0, 0.72, 3.38, PAINT.low, 'concrete'), box(14, 0.09, 0.3, 0, 3.03, 3.5, TOWN.concrete, 'concrete')), film.stone, 'wall', house)
  house.add(pinUp([pin('p-street', 'z-', 0.95, 1.5, 3.37, 0.72, -0.03), pin('p-band', 'z-', 1.5, 1.46, 3.37, 0.72, 0.02), pin('p-sea', 'z-', -1.35, 1.5, 3.37, 0.6, 0.02)], o.paper(), 'packet-bills', keep))
  const T = DESK.top, mid = 0.735, deep = 0.95, wide = 0.96, stool = (v: number) => [part(new THREE.CylinderGeometry(0.15, 0.155, 0.035, 18).translate(0, 0.318, v), say(PAINT.stool, 'wood'), 'wood'), ...[0, 1, 2, 3].map(i => part(new THREE.CylinderGeometry(0.013, 0.016, 0.3, 7).translate(0.105 * Math.cos(0.785 + i * 1.571), 0.15, v + 0.105 * Math.sin(0.785 + i * 1.571)), say(PAINT.leg, 'steel'), 'steel'))]
  mk(built(...[0, 1, 2, 3].map(i => box(wide, 0.026, deep / 4 - 0.004, 0, T - 0.013, mid - deep / 2 + (i + 0.5) * deep / 4, PAINT.table, 'wood')), box(wide - 0.1, 0.05, 0.02, 0, T - 0.05, mid - deep / 2 + 0.06, PAINT.leg, 'wood'), box(wide - 0.1, 0.05, 0.02, 0, T - 0.05, mid + deep / 2 - 0.06, PAINT.leg, 'wood'),
    ...[-1, 1].flatMap(a => [-1, 1].map(b => box(0.04, T - 0.03, 0.04, a * (wide / 2 - 0.05), (T - 0.03) / 2, mid + b * (deep / 2 - 0.05), PAINT.leg, 'wood'))), ...stool(0.03), ...stool(DESK.friend)), film.paint, 'table', house)
  film.contact([[-wide / 2 + 0.03, -wide / 2 + 0.09], [wide / 2 - 0.09, wide / 2 - 0.03]].flatMap(([a, b]) => [mid - deep / 2 + 0.05, mid + deep / 2 - 0.05].map(v => ({x0: a!, x1: b!, z0: v - 0.03, z1: v + 0.03}))), 0.004, house)

  /* ─── the page: a board with a cover, hinged where it lies on the table ─── */
  const album = new THREE.Group(); album.name = 'the-page'; album.position.x = -DESK.page.u; G.add(album)
  const pw = DESK.page.pu * 3 + 0.02, pd = DESK.page.deep; mk(built(part(new THREE.BoxGeometry(pw + 0.022, 0.006, pd + 0.02).translate(0, -0.006, pd / 2), say(PAINT.cover, 'cloth'), 'cloth'), part(new THREE.BoxGeometry(pw, 0.006, pd).translate(0, -0.001, pd / 2), say(PAINT.paper, 'paper'), 'paper')), film.paint, 'page', album)

  /* ─── every sticker: one mesh ─── */
  const cv = typeof document === 'undefined' ? null : document.createElement('canvas'), pen = cv?.getContext('2d') ?? null; if (cv) { cv.width = cv.height = N }
  if (pen) sheet(pen, o.strong, o.strong === o.cA ? (o.banned(o.cB) ? '#f2efe9' : o.cB) : '#f2efe9')
  const map = keep(cv ? new THREE.CanvasTexture(cv) : new THREE.Texture()); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = lite ? 4 : 8
  // (the edge stands with its back to the sun: a little of its own colour, so that he is read there too)
  const mCards = keep(new THREE.MeshStandardMaterial({map: cv ? map : null, roughness: 0.62, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: cv ? map : null, emissiveIntensity: cv ? 0.14 : 0})); mCards.name = 'stickers'
  const pos = new Float32Array(QUADS * 12), nor = new Float32Array(QUADS * 12), uvs = new Float32Array(QUADS * 8), gCards = keep(new THREE.BufferGeometry()), live = (a: Float32Array, n: number) => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b }
  gCards.setAttribute('position', live(pos, 3)); gCards.setAttribute('normal', live(nor, 3)); gCards.setAttribute('uv', live(uvs, 2)); gCards.setIndex(Array.from({length: QUADS}, (_, i) => [0, 1, 2, 0, 2, 3].map(k => i * 4 + k)).flat()); gCards.setDrawRange(0, 0)
  const cards = mk(gCards, mCards, 'stickers', G); cards.frustumCulled = false; cards.castShadow = false; cards.receiveShadow = true
  let n = 0
  /** a corner of the sheet laid between four points, named as they are seen: top left, top right, bottom right, bottom left; `y0`, `y1`: which part of its height */
  const quad = (a: L3, b: L3, c: L3, d: L3, cell: number, y0 = 0, y1 = 1) => { if (n >= QUADS) return; const i = n++, pts = [a, d, c, b] as const, x0 = (cell % 4 + 0.012) / 4, x1 = (cell % 4 + 0.988) / 4, row = Math.floor(cell / 4), V = (k: number) => 1 - (row + 0.012 + 0.976 * k) / 4
    e1.set(-(d.u - a.u), d.y - a.y, d.v - a.v); e2.set(-(b.u - a.u), b.y - a.y, b.v - a.v); e1.cross(e2).normalize()
    pts.forEach((p, j) => { pos.set([-p.u, p.y, p.v], (i * 4 + j) * 3); nor.set([e1.x, e1.y, e1.z], (i * 4 + j) * 3) }); uvs.set([x0, V(y0), x0, V(y1), x1, V(y1), x1, V(y0)], i * 8) }
  /** a whole one: its middle, how big, how steep it stands towards him (0 lies flat), and turned on the table */
  const card = (at: L3, size: number, cell: number, a = 0, turn = 0) => { const h = size / 2, cs = Math.cos(turn), sn = Math.sin(turn), R = p3(h * cs, 0, h * sn), U = p3(-h * sn * Math.cos(a), h * Math.sin(a), h * cs * Math.cos(a)), tl = add(add(at, R, -1), U), tr = add(add(at, R), U), br = add(add(at, R), U, -1), bl = add(add(at, R, -1), U, -1); quad(tl, tr, br, bl, cell) }
  /** an edge that is up: the part that is over, bent at its foot, and what still lies face down beyond it */
  const curl = (r: number, high: number, su: number, rise: number, face: number, back: number, w: number = DESK.big) => {
    const e = peel(r, high, rise), h = w / 2, d = e.long / BENDS, L = (p: L3) => p3(p.u - h + su, p.y, p.v), R = (p: L3) => p3(p.u + h + su, p.y, p.v); let at = e.hinge
    const far = p3(0, e.hinge.y - 0.001 - 0.9 * (e.hinge.y - DESK.top - high - rise), e.hinge.v + DESK.big - e.long); quad(L(far), R(far), R(e.hinge), L(e.hinge), back, 0, 1 - r)
    for (let i = 0; i < BENDS; i++) { const a = lerp(2.5, e.a, Math.min(1, (i + 0.5) / 2.5)), to = p3(0, at.y + d * Math.sin(a), at.v + d * Math.cos(a)); quad(L(to), R(to), R(at), L(at), face, r * (1 - (i + 1) / BENDS), r * (1 - i / BENDS)); at = to }
  }
  // the paper under them: a pile, the doubles, the packets that are still shut
  const block = inst(built(part(new THREE.BoxGeometry(1, 1, 1), say(PAINT.paper, 'paper'), 'paper')), film.paint, 26, 'paper', G); const feet = shades(5, G, 'feet')

  /* ─── what is asked for ─── */
  let asked: Promise<unknown> | null = null
  const ask = () => { if (typeof window === 'undefined' || asked) return
    asked = loadProp('planter').then(x => { if (!x) { setTimeout(() => { asked = null }, 5000); return } if (house.userData.planted) return; house.userData.planted = true; for (const [u, v] of [[-1.7, 3.05], [2.35, 3.05]] as const) { const g = x.clone(true); g.scale.set(...fitScale(x.userData.size as THREE.Vector3, {h: 0.46})); g.position.set(-u, 0, v); g.traverse(m => { if ((m as THREE.Mesh).isMesh) m.castShadow = m.receiveShadow = true }); house.add(g) } }, () => { asked = null }) }

  /** where one that was sent is now: it turns over in the air and lies down in its square, or is held up and told */
  function flown(s: PacketScene, f: Fly): void {
    const from = p3(f.su, DESK.top + pileHigh(s.pile + 1) + f.rise + 0.13 * f.r + 0.06, DESK.pile.v0 + 0.07 + 0.6 * f.rise), dbl = p3(DESK.doubles.u, DESK.top + pileHigh(s.doubles) + 0.004, DESK.doubles.v), to = f.cell < 0 ? dbl : cellAt(f.cell, 0, 0.006), flat = f.cell < 0 ? 0 : DESK.page.tilt
    const his = f.k === 'his', land = his ? 0.65 : PACKET.land, take = p3(-0.03, DESK.top + 0.155, 0.76), e = smooth(f.t / land), arc = (k: number, h: number) => h * Math.sin(Math.PI * k)
    if (f.k === 'need' || f.k === 'got' || his) { if (f.t >= land && (f.cell >= 0 || f.t > land + 0.05)) return
      if (his && f.t < 0.3) { card(mix(from, take, smooth(f.t / 0.3)), lerp(DESK.big, 0.135, f.t / 0.3), f.m, 1.1); return }
      const k = his ? smooth((f.t - 0.3) / 0.35) : e, p = mix(his ? take : from, to, k); p.y += arc(k, his ? 0.04 : 0.09); card(p, lerp(his ? 0.135 : DESK.big, DESK.cell, k), f.m, lerp(1.1, flat, k), his || s.still ? 0 : 0.35 * Math.sin(Math.PI * k) * (f.cell < 0 ? 1 : -1)); return }
    // wrong: he lets it land, picks it up in both hands and holds it before his chest; then it goes under the pile, face down
    const held = p3(0, DESK.top + 0.17, DESK.back.v - 0.012), up = smooth((f.t - 0.42) / 0.25), off = smooth((f.t - 1.55) / 0.4), size = lerp(lerp(DESK.big, DESK.cell, e), 0.15, up)
    if (off > 0) { const p = mix(held, p3(DESK.pile.u, DESK.top + 0.004, DESK.pile.v0 + DESK.big / 2), off); card(p, lerp(0.15, DESK.big, off), off > 0.55 ? BACK : f.m, 1.25 * (1 - off)); return }
    const p = mix(mix(from, to, e), held, up); p.y += arc(e, 0.08) * (1 - up); card(p, size, f.m, lerp(lerp(1.1, flat, e), 1.25, up))
  }

  function draw(f: ArenaFrame): void {
    const s = f.scene as PacketScene; if (s.k !== 'packet') return
    G.scale.setScalar(s.size); clear(block, feet); n = 0
    const T0 = DESK.top, thick = (at: L3, w: number, h: number, d: number, yaw = 0) => more(block, p3(at.u, at.y + h / 2, at.v), [w, h, d], yaw)
    /* the page */
    const edge = pageAt(s.stand, 0, 0), a = lerp(DESK.page.tilt, STAND, s.stand); album.position.set(-DESK.page.u, edge.y, edge.v); album.rotation.x = -a
    s.page.forEach((m, i) => { const late = s.fly && s.fly.cell === i && s.fly.k !== 'have' && s.fly.t < (s.fly.k === 'his' ? 0.65 : PACKET.land); card(cellAt(i, s.stand), DESK.cell, m < 0 || late ? HOLE : m, a, m < 0 ? 0 : 0.05 * (wob(m + s.seed) - 0.5)) })
    /* the pile, and the edge that is up */
    const sealed = s.phase === 'seal', pv = DESK.pile.v0 + DESK.big / 2, out = s.phase === 'pause' && s.v !== 'plain' ? 0 : s.pile, arrive = s.opened && s.phase === 'ready' && s.nudge === 0 && s.pt < 0.35 && !s.still ? smooth(s.pt / 0.35) : 1
    if (!sealed && out > 0) { const h = pileHigh(out), lifted = s.phase === 'ready' || s.phase === 'lift', r = lifted ? Math.max(s.r, 0.07 * s.nudge) : 0
      if (arrive < 1) { for (let i = 0; i < Math.min(3, out); i++) card(p3(DESK.pile.u + (i - 1) * 0.05 * (1 - arrive), T0 + 0.006 + i * 0.003, pv + 0.2 * (1 - arrive)), DESK.big, BACK, 0, (i - 1) * 0.4 * (1 - arrive)) }
      else { for (let i = 0; i < Math.min(out, 9); i++) thick(p3(DESK.pile.u + 0.006 * (wob(i + s.seed) - 0.5), T0 + (i * h) / Math.min(out, 9), pv + 0.006 * (wob(i * 3 + s.seed) - 0.5)), DESK.big, h / Math.min(out, 9), DESK.big, 0.05 * (wob(i + 5) - 0.5))
        if (r > 0.012 && s.man >= 0) { if (out > 1) card(p3(DESK.pile.u, T0 + h + 0.001, pv), DESK.big, BACK); curl(r, h, s.su, s.rise, s.man, BACK) } else card(p3(DESK.pile.u + s.su, T0 + h + 0.0015, pv), DESK.big, BACK) } }
    /* the packets: this one with its flap towards him, and what is still shut beside it */
    const wrap = (at: L3, turn: number, size = 0.125) => { thick(at, size * 0.98, 0.009, size * 0.98, turn); card(p3(at.u, at.y + 0.0105, at.v), size, WRAP, 0, turn) }
    if (sealed) { thick(p3(0, T0, pv), DESK.big, 0.012, DESK.big); if (s.r > 0.02) { card(p3(0, T0 + 0.0135, pv), DESK.big, PLAIN); curl(0.9 * s.r, 0.0145, 0, 0, PLAIN, WRAP) } else card(p3(0, T0 + 0.0135, pv), DESK.big, WRAP) }
    const shut = Math.max(0, s.packs - (sealed ? 1 : 0)), opening = s.phase === 'pause' && s.v !== 'plain' && s.packs > 0
    for (let i = 0; i < shut; i++) { const at = p3(DESK.spare.u + 0.012 * i, T0 + 0.011 * i, DESK.spare.v + 0.01 * i); if (opening && i === shut - 1) { const k = smooth(s.pt / 0.3); wrap(mix(at, p3(0, T0 + 0.055, 0.86), k), 0.2 * (1 - k)) } else wrap(at, 0.2 + 0.1 * i) }
    // (one more that nobody opens: the story asks him about it afterwards)
    if (s.v === 'first') wrap(p3(DESK.his.u, T0, DESK.his.v), -0.25)
    // what is left of the wrapper when it went in one go
    if (s.opened === 'torn' && !sealed) for (let i = 0; i < 2; i++) card(p3(0.36 + 0.05 * i, T0 + 0.003 + 0.002 * i, 0.48 + 0.07 * i), 0.055 - 0.012 * i, WRAP, 0, 0.8 + i * 1.3)
    /* the doubles: under his palm, and at the end in both his hands */
    const few = Math.min(12, s.doubles), high = pileHigh(s.doubles)
    if (s.tower) { const k = smooth(s.pt / 0.7), base = mix(p3(DESK.doubles.u, T0, DESK.doubles.v), p3(0, T0 + 0.1, 1.05), k), tall = lerp(high, 0.15, k); for (let i = 0; i < few; i++) thick(p3(base.u + 0.012 * (wob(i * 7 + 1) - 0.5) * k, base.y + (i * tall) / few, base.v + 0.008 * (wob(i * 5) - 0.5)), DESK.cell, (tall / few) * 0.86, DESK.cell, 0.3 * (wob(i * 3) - 0.5)); card(p3(base.u, base.y + tall + 0.002, base.v), DESK.cell, s.top < 0 ? BACK : s.top) }
    else { for (let i = 0; i < Math.min(5, few); i++) thick(p3(DESK.doubles.u + 0.008 * (wob(i + 2) - 0.5), T0 + (i * high) / Math.min(5, few), DESK.doubles.v), DESK.cell, high / Math.min(5, few), DESK.cell, 0.1 * (wob(i + 9) - 0.5)); const last = s.fly && s.fly.cell < 0 && (s.fly.k === 'got' || s.fly.k === 'his') && s.fly.t < (s.fly.k === 'his' ? 0.7 : PACKET.land + 0.05); card(p3(DESK.doubles.u, T0 + high + 0.002, DESK.doubles.v), DESK.cell, last || s.top < 0 ? BACK : s.top, 0, 0.06) }
    if (s.fly) flown(s, s.fly)
    for (const c of [f.hero, ...f.cast]) more(feet, p3(c.at.u / s.size, 0.006, c.at.v / s.size + (c.at.v / s.size > 0.6 ? -0.2 : 0.2)), [0.62, 1, 0.72])
    more(feet, p3(0, 0.005, mid), [1.5, 1, 1.35]); done(); sent(block, feet)
  }
  const done = () => { gCards.setDrawRange(0, n * 6); for (const k of ['position', 'normal', 'uv']) gCards.getAttribute(k).needsUpdate = true }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as PacketScene; if (s.k !== 'packet' || !s.tower || s.pt < 0.35) return
      // one of them on his forehead: it goes where his head goes, over his brows, square to the way he looks
      if (!grip('mate', 'm', palm, way)) return; G.updateWorldMatrix(true, false); G.worldToLocal(palm); const size = 0.066 * smooth((s.pt - 0.35) / 0.25); if (size < 0.002) return
      const F = p3(-way.x, way.y, way.z), flat = Math.hypot(F.u, F.v) || 1, R = p3(-F.v / flat, 0, F.u / flat), U = p3(-F.y * F.u / flat, flat, -F.y * F.v / flat), mid = add(add(p3(-palm.x, palm.y, palm.z), U, 0.108), F, 0.024), h = size / 2
      const top = add(mid, U, h), low = add(mid, U, -h); quad(add(top, R, -h), add(top, R, h), add(low, R, h), add(low, R, -h), s.top < 0 ? BACK : s.top); done()
    }}
}
