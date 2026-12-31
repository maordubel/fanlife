/**
 * LIFE · the acts in the street — NOT A COIN MORE, drawn (`lib/life/hood/acts3d/tin.ts`). Two places: the hatch of the kiosk seen
 * from inside, over the counter, with the street behind the boy; and for everybody else a table in a room, an old tin and a mate.
 * Each is built when it is first asked for. What is looked at is near and small: a coin that leans over a tin's lip, a sheet with
 * circles on it, and the one thing in the tin that was never money. No lamp is added and nothing is lit that does not say something.
 */
import * as THREE from 'three'
import {batteryAt, circleAt, COIN, FISTS, PLACE, TIN, tinAt, type Find, type TinScene, type TinWay} from '@/lib/life/hood/acts3d/tin'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {oneInk} from '../look/oneInk'
import {pin, pinUp} from '../look/housePrint'
import {fitScale, loadProp} from '../look/props'
import {GAIN, toned, type Finish} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

const SHOP = {lime: '#b9aca0', inside: '#a9b3b4', dado: '#6f858c', floor: '#7d6a5d', top: '#8b7f77', edge: '#767d84', board: '#6b7f7c', over: '#7c7369'} as const
const ROOM = {wall: '#b3b7b2', dado: '#7b8d8a', floor: '#77655a', table: '#7d5a48', leg: '#5e4538', rail: '#6a5146'} as const
const WARES = ['#7a3b34', '#3b4a62', '#d2ccc6', '#5a6b5c', '#7d5648', '#9aa3ad', '#6a4a5c', '#bcb6b0', '#2f3540'] as const
/** worn silver and old copper: never the colour of gold */
const METAL = ['#b4b9bf', '#a2664f', '#9da3aa', '#b4b9bf', '#8d5a49', '#a9afb6'] as const
const SHEET = {kiosk: {u0: -0.225, u1: 0.128, v0: 0.372, v1: 0.632}, fund: {u0: -0.238, u1: 0.136, v0: 0.415, v1: 0.728}} as const
const palm = new THREE.Vector3(), way = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c3 = new THREE.Color()
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }

export function drawTin(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, shades} = bench
  const G = group('acts3d-tin'), shop = new THREE.Group(), room = new THREE.Group(); shop.name = 'the-hatch'; room.name = 'the-table'; G.add(shop, room); shop.visible = room.visible = false
  const say = (paint: string, as: Finish, hour: keyof typeof GAIN) => '#' + toned(c3, as, paint, GAIN[hour][as] ?? 1).getHexString()
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish, hour: keyof typeof GAIN = 'day') => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), say(paint, as, hour), as)
  /** a box from edge to edge: u0 … u1, y0 … y1, v0 … v1 */
  const slab = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, paint: string, as: Finish, hour: keyof typeof GAIN = 'day') => box(u1 - u0, y1 - y0, v1 - v0, (u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2, paint, as, hour)

  /* ─── the kiosk, from inside ─── */
  let shirt: THREE.Mesh | null = null, crates: THREE.Mesh | null = null, stack: THREE.Group | null = null
  function openShop(): void {
    const T = PLACE.batteries.top
    film.ground('slabs', shop, {hour: 'day'})
    // the front wall with the hatch in it, and all that is round whoever stands inside
    mk(built(slab(-3.4, -1.3, 0, 3, 0.19, 0.3, SHOP.lime, 'plaster'), slab(1.2, 3.4, 0, 3, 0.19, 0.3, SHOP.lime, 'plaster'), slab(-1.3, 1.2, 2.3, 3, 0.19, 0.3, SHOP.lime, 'plaster'), slab(-1.3, 1.2, 0, T - 0.06, 0.19, 0.3, SHOP.lime, 'plaster'),
      slab(-1.86, -1.78, 0, 2.7, 0.3, 3.2, SHOP.inside, 'plaster', 'room'), slab(1.78, 1.86, 0, 2.7, 0.3, 3.2, SHOP.inside, 'plaster', 'room'), slab(-1.86, 1.86, 0, 2.7, 3.2, 3.28, SHOP.inside, 'plaster', 'room'), slab(-1.86, 1.86, 2.62, 2.7, 0.3, 3.2, SHOP.inside, 'plaster', 'room'), slab(-1.86, 1.86, -0.03, 0.004, 0.3, 3.2, SHOP.floor, 'wood', 'room')), film.stone, 'kiosk', shop)
    // the counter, and the end of it where he stands; the frame of the hatch; what is sold, on its shelves
    mk(built(slab(-0.62, 1.2, T - 0.045, T, 0.13, 0.69, SHOP.top, 'door'), slab(-0.62, 1.2, T - 0.06, T - 0.045, 0.14, 0.68, SHOP.edge, 'steel'), slab(-0.6, 1.2, 0.02, T - 0.06, 0.6, 0.64, SHOP.board, 'door'), slab(-1.3, -1.25, T - 0.06, 2.3, 0.15, 0.33, SHOP.board, 'door'), slab(1.15, 1.2, T - 0.06, 2.3, 0.15, 0.33, SHOP.board, 'door'), slab(-1.3, 1.2, 2.24, 2.3, 0.15, 0.33, SHOP.board, 'door'),
      ...[0.7, 1.15, 1.6, 2.05].flatMap((y, j) => [slab(-1.7, 1.7, y, y + 0.03, 2.9, 3.18, SHOP.board, 'wood', 'room'), ...Array.from({length: lite ? 9 : 14}, (_, i) => { const n = j * 17 + i, h = 0.12 + 0.18 * wob(n), w = 0.08 + 0.08 * wob(n + 40); return box(w, h, 0.12, -1.55 + (i * 3.1) / (lite ? 8 : 13), y + 0.03 + h / 2, 3.02, WARES[n % WARES.length]!, 'label', 'room') })]),
      // on the counter: yesterday's papers, and the tray for the change
      ...[0, 1, 2, 3].map(i => box(0.3, 0.016, 0.22, 0.86 + 0.012 * (i % 2), T + 0.009 + i * 0.017, 0.42, i % 2 ? '#cfcac4' : '#dcd8d2', 'paper')), box(0.2, 0.022, 0.15, 0.5, T + 0.011, 0.5, SHOP.edge, 'steel')), film.paint, 'counter', shop)
    // the street behind him
    mk(built(box(13, 6, 0.3, 0, 3, -6.6, SHOP.over, 'plaster'), box(13, 0.7, 0.34, 0, 0.35, -6.6, '#665e57', 'plaster'), box(13, 0.14, 1.5, 0, 0, -5.7, '#8f8d88', 'pave'), ...[-3.6, -1.2, 1.2, 3.6].flatMap(u => [box(0.98, 1.12, 0.06, u, 1.7, -6.42, SHOP.board, 'wood'), box(0.8, 0.94, 0.02, u, 1.7, -6.38, '#36424f', 'pane'), box(1.16, 0.08, 0.14, u, 1.1, -6.4, '#a39e94', 'concrete')]), ...[-3.6, -1.2, 1.2, 3.6].map(u => box(0.98, 1.12, 0.06, u, 4.1, -6.42, SHOP.board, 'wood'))), film.stone, 'over-the-road', shop)
    shop.add(pinUp([pin('p-street', 'z+', 0, 1.7, -6.43, 0.9, 0.03), pin('p-band', 'z+', 2.4, 1.6, -6.43, 0.9, -0.02), pin('k-ices', 'x-', 1.77, 1.55, 1.5, 0.7, 0.02), pin('p-sea', 'x+', -1.77, 1.6, 1.35, 0.6, -0.03)], o.paper(), 'tin-bills', keep))
    // what he stands on: two empty Leah crates, one in the other, upside down (the shells made here stand until ours are in)
    const shell = (y: number, turn: number) => [part(new THREE.BoxGeometry(0.4, 0.012, 0.3).rotateY(turn).translate(0, y + 0.119, 0), say('#7a5748', 'wood', 'day'), 'wood'), ...[-1, 1].flatMap(k => [part(new THREE.BoxGeometry(0.4, 0.11, 0.014).translate(0, 0, k * 0.143).rotateY(turn).translate(0, y + 0.058, 0), say('#86604f', 'wood', 'day'), 'wood'), part(new THREE.BoxGeometry(0.014, 0.11, 0.3).translate(k * 0.193, 0, 0).rotateY(turn).translate(0, y + 0.058, 0), say('#86604f', 'wood', 'day'), 'wood')])]
    crates = mk(built(...shell(0, 0.05), ...shell(0.125, -0.04)), film.paint, 'crates', shop); stack = new THREE.Group(); stack.name = 'leah-crates'; shop.add(stack)
    // the shirt it is all for, folded on the counter in the club's own colour
    shirt = mk(built(part(new THREE.BoxGeometry(0.27, 0.03, 0.3, 4, 1, 4).translate(0, 0.017, 0), say(o.strong, 'cloth', 'day'), 'cloth'), part(new THREE.BoxGeometry(0.26, 0.018, 0.28).translate(0.004, 0.041, 0), say(o.strong, 'cloth', 'day'), 'cloth'), part(new THREE.TorusGeometry(0.052, 0.011, 7, 18, Math.PI).rotateX(Math.PI / 2).translate(0, 0.052, -0.09), say(o.chalk, 'cloth', 'day'), 'cloth'), part(new THREE.BoxGeometry(0.1, 0.006, 0.02).translate(0, 0.052, -0.095), say(o.chalk, 'cloth', 'day'), 'cloth')), film.paint, 'the-shirt', shop); shirt.position.set(-0.36, T, 0.33); shirt.rotation.y = 0.12
  }

  /* ─── the table ─── */
  function openRoom(): void {
    const T = PLACE.fund.top, H = 'room' as const
    mk(built(slab(-2.6, 2.6, 0, 2.7, -1.62, -1.5, ROOM.wall, 'plaster', H), slab(-2.7, -2.6, 0, 2.7, -1.6, 3.2, ROOM.wall, 'plaster', H), slab(2.6, 2.7, 0, 2.7, -1.6, 3.2, ROOM.wall, 'plaster', H), slab(-2.7, 2.7, 0, 2.7, 3.2, 3.3, ROOM.wall, 'plaster', H), slab(-2.7, 2.7, 2.7, 2.76, -1.6, 3.2, ROOM.wall, 'plaster', H), slab(-2.7, 2.7, -0.03, 0.004, -1.6, 3.2, ROOM.floor, 'wood', H), slab(-2.6, 2.6, 0, 1.05, -1.5, -1.485, ROOM.dado, 'plaster', H), slab(-2.6, 2.6, 1.05, 1.09, -1.5, -1.47, ROOM.rail, 'wood', H)), film.stone, 'room', room)
    // four boards on a frame, high enough to stand at
    mk(built(...[0, 1, 2, 3].map(i => slab(-1.02, 0.86, T - 0.04, T - (i % 2 ? 0.0012 : 0), 0.13 + i * 0.172, 0.299 + i * 0.172, i % 2 ? '#74523f' : ROOM.table, 'wood', H)), slab(-0.96, 0.8, T - 0.12, T - 0.04, 0.18, 0.21, ROOM.leg, 'wood', H), slab(-0.96, 0.8, T - 0.12, T - 0.04, 0.72, 0.75, ROOM.leg, 'wood', H), ...[-0.95, 0.73].flatMap(u => [0.17, 0.7].map(v => slab(u, u + 0.065, 0, T - 0.04, v, v + 0.065, ROOM.leg, 'wood', H))),
      // a shelf on the wall and what is kept there, a chair pushed back
      slab(0.55, 1.75, 1.62, 1.65, -1.49, -1.27, ROOM.rail, 'wood', H), ...Array.from({length: 7}, (_, i) => { const h = 0.12 + 0.12 * wob(i + 3); return box(0.1 + 0.05 * wob(i + 9), h, 0.13, 0.66 + i * 0.16, 1.65 + h / 2, -1.38, WARES[(i * 2) % WARES.length]!, 'label', H) }),
      slab(-1.72, -1.3, 0.43, 0.46, -1.25, -0.84, ROOM.rail, 'wood', H), slab(-1.72, -1.3, 0.62, 0.94, -1.27, -1.24, ROOM.rail, 'wood', H), ...[-1.71, -1.35].flatMap(u => [-1.24, -0.89].map(v => slab(u, u + 0.04, 0, v < -1 ? 0.94 : 0.43, v, v + 0.04, ROOM.leg, 'wood', H)))), film.paint, 'table', room)
    room.add(pinUp([pin('p-sea', 'z+', -0.95, 1.62, -1.494, 0.62, 0.02), pin('p-band', 'z+', 0.12, 1.66, -1.494, 0.7, -0.03), pin('n-month', 'z+', -0.32, 1.5, -1.494, 0.36, 0.02), pin('n-list', 'z+', -0.44, 1.98, -1.494, 0.22, -0.05)], o.paper(), 'tin-notes', keep))
  }

  /* ─── the tin ─── */
  /** a tin: rolled at both rims, a band round it, and dull inside; it leans over the rim that is nearest to the row */
  const tinOf = (r: number, h: number, coat: string, band: string, name: string): THREE.Group => {
    const g = new THREE.Group(), P = (x: number, y: number) => new THREE.Vector2(x, y), seg = lite ? 22 : 32, wall = (y0: number, y1: number, x: number) => new THREE.LatheGeometry([P(x, y0), P(x + 0.0012, (y0 + y1) / 2), P(x, y1)], seg)
    const body = mk(built(part(wall(0.004, h * 0.3, r - 0.002), say(coat, 'red', 'day'), 'red'), part(wall(h * 0.3, h * 0.66, r - 0.0012), say(band, 'red', 'day'), 'red'), part(wall(h * 0.66, h - 0.003, r - 0.002), say(coat, 'red', 'day'), 'red'),
      ...[0.004, h * 0.3, h * 0.66, h - 0.002].map((y, i) => part(new THREE.TorusGeometry(r - 0.001, i % 3 ? 0.0016 : 0.0032, 6, seg).rotateX(Math.PI / 2).translate(0, y, 0), say('#a9aeb4', 'steel', 'day'), 'steel')),
      part(new THREE.LatheGeometry([P(r - 0.005, h - 0.002), P(r - 0.005, 0.004), P(0.0001, 0.004)], seg), say('#6d7278', 'steel', 'day'), 'steel'), part(new THREE.CircleGeometry(r - 0.002, seg).rotateX(Math.PI / 2).translate(0, 0.002, 0), say('#6d7278', 'steel', 'day'), 'steel'),
      // where it has been dropped: rust at the foot and at the lip
      ...[0.4, 1.5, 2.9, 4.4].map((a, i) => part(new THREE.CircleGeometry(0.006 + 0.005 * wob(i + 2), 7).scale(1.5, 0.8, 1).translate(0, i % 2 ? 0.013 : h - 0.013, r + 0.0002).rotateY(a), say('#7d4636', 'red', 'day'), 'red'))), film.paint, name, g)
    body.position.x = -r; G.add(g); g.visible = false; return g
  }
  const tins = {kiosk: tinOf(PLACE.batteries.r, PLACE.batteries.h, '#c9cfd0', o.strong, 'tin'), fund: tinOf(PLACE.fund.r, PLACE.fund.h, '#5b7480', o.chalk, 'old-tin')}
  const lid = mk(built(part(new THREE.CylinderGeometry(0.058, 0.058, 0.009, 28), say('#aab0b4', 'steel', 'day'), 'steel'), part(new THREE.TorusGeometry(0.058, 0.003, 6, 28).rotateX(Math.PI / 2).translate(0, -0.003, 0), say('#8e949a', 'steel', 'day'), 'steel')), film.paint, 'lid', G)

  /* ─── money, and what is not ─── */
  const gCoin = built(part(new THREE.CylinderGeometry(COIN.r, COIN.r, COIN.h, lite ? 16 : 22), '#ffffff', 'steel'), part(new THREE.RingGeometry(COIN.r * 0.82, COIN.r * 0.99, lite ? 16 : 22).rotateX(-Math.PI / 2).translate(0, COIN.h / 2 + 0.0004, 0), '#dfe3e6', 'steel'), part(new THREE.CircleGeometry(COIN.r * 0.42, 5).rotateX(-Math.PI / 2).translate(0, COIN.h / 2 + 0.0005, 0), '#8f959b', 'steel'))
  const coins = inst(gCoin, film.paint, 66, 'coins', G, true); coins.castShadow = !lite
  const cell = () => built(part(new THREE.CylinderGeometry(0.017, 0.017, 0.043, 20).translate(0, 0.0215, 0), say('#333d49', 'label', 'day'), 'label'), part(new THREE.CylinderGeometry(0.0171, 0.0171, 0.013, 20).translate(0, 0.0495, 0), say(o.strong, 'label', 'day'), 'label'), part(new THREE.CylinderGeometry(0.0168, 0.0172, 0.003, 20).translate(0, 0.0575, 0), say('#b0b5ba', 'steel', 'day'), 'steel'), part(new THREE.CylinderGeometry(0.0055, 0.0055, 0.005, 12).translate(0, 0.061, 0), say('#c4c8cc', 'steel', 'day'), 'steel'))
  const cells = [mk(cell(), film.paint, 'battery', G), mk(cell(), film.paint, 'battery', G)]
  const disc = (r: number, h: number, paint: string, as: Finish = 'label', y = 0) => part(new THREE.CylinderGeometry(r, r, h, 22).translate(0, y, 0), say(paint, as, 'day'), as)
  const FOUND: Record<Find, () => THREE.BufferGeometry> = {
    button: () => built(disc(0.017, 0.004, '#3c5263'), part(new THREE.TorusGeometry(0.0155, 0.0024, 6, 22).rotateX(Math.PI / 2).translate(0, 0.002, 0), say('#4c667a', 'label', 'day'), 'label'), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => part(new THREE.CircleGeometry(0.0022, 8).rotateX(-Math.PI / 2).translate(a! * 0.0045, 0.0023, b! * 0.0045), '#161b20', 'dark'))),
    marble: () => built(part(new THREE.SphereGeometry(0.0125, 18, 14).translate(0, 0.009, 0), say('#5f8f9a', 'pane', 'day'), 'pane'), part(new THREE.TorusGeometry(0.0122, 0.0011, 5, 22).rotateX(0.7).translate(0, 0.009, 0), say(o.chalk, 'label', 'day'), 'label')),
    cap: () => built(disc(0.0145, 0.006, '#7e8790', 'steel'), ...Array.from({length: 14}, (_, i) => part(new THREE.BoxGeometry(0.004, 0.006, 0.003).translate(0, -0.001, 0.0152).rotateY((i * Math.PI) / 7), say('#949ca4', 'steel', 'day'), 'steel')), disc(0.0105, 0.001, o.strong, 'label', 0.0035)),
    whistle: () => built(part(new THREE.CylinderGeometry(0.0125, 0.0125, 0.017, 18).rotateX(Math.PI / 2).translate(0, 0.009, 0), say('#a9afb6', 'steel', 'day'), 'steel'), part(new THREE.BoxGeometry(0.03, 0.009, 0.0165).translate(0.019, 0.0155, 0), say('#b6bcc2', 'steel', 'day'), 'steel'), part(new THREE.BoxGeometry(0.005, 0.002, 0.013).translate(0.011, 0.0205, 0), '#1a1f24', 'dark'), part(new THREE.TorusGeometry(0.006, 0.0014, 6, 14).translate(-0.017, 0.012, 0), say('#8d939a', 'steel', 'day'), 'steel')),
    wrapper: () => built(part(new THREE.CylinderGeometry(0.0075, 0.0075, 0.021, 9).rotateZ(Math.PI / 2).translate(0, 0.006, 0), say(o.strong, 'paper', 'day'), 'paper'), ...[-1, 1].map(k => part(new THREE.ConeGeometry(0.0125, 0.013, 7, 1, true).rotateZ(k * Math.PI / 2).translate(k * 0.016, 0.006, 0), say(o.chalk, 'paper', 'day'), 'paper')))}
  const made: Partial<Record<Find, THREE.BufferGeometry>> = {}, thing = mk(FOUND.wrapper(), film.paint, 'what-fell-out', G), toffee = mk(thing.geometry, film.paint, 'toffee', G); made.wrapper = thing.geometry; thing.visible = toffee.visible = false

  /* ─── the sheet with the circles, and the one that waits ─── */
  const cv = typeof document === 'undefined' ? null : document.createElement('canvas'), pen = cv?.getContext('2d') ?? null; if (cv) { cv.width = 512; cv.height = 416 }
  const drawn = keep(cv ? new THREE.CanvasTexture(cv) : new THREE.Texture()); drawn.colorSpace = THREE.SRGBColorSpace; drawn.anisotropy = lite ? 4 : 8
  const mSheet = keep(new THREE.MeshStandardMaterial({color: cv ? '#ffffff' : '#cdd2d2', map: cv ? drawn : null, roughness: 0.94})); mSheet.name = 'tin-sheet'
  const sheet = mk(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mSheet, 'sheet', G); sheet.receiveShadow = true
  const mNext = o.basic({color: o.banned(o.accent) ? o.dark : o.accent, side: THREE.DoubleSide}), next = mk(keep(new THREE.RingGeometry(COIN.r * 1.06, COIN.r * 1.26, 30).rotateX(-Math.PI / 2)), mNext, 'the-next', G), feet = shades(6, G, 'feet'), under = shades(8, G, 'under')
  let sheetKey = ''
  function rule(v: TinWay, rows: readonly number[]): void {
    const S = v === 'fund' ? SHEET.fund : SHEET.kiosk, key = v + rows.join(); if (key === sheetKey) return; sheetKey = key
    sheet.scale.set(S.u1 - S.u0, 1, S.v1 - S.v0); sheet.position.set(-(S.u0 + S.u1) / 2, PLACE[v].top + 0.0016, (S.v0 + S.v1) / 2); if (!pen || !cv) return
    const W = cv.width, H = cv.height, X = (u: number) => ((S.u1 - u) / (S.u1 - S.u0)) * W, Y = (w: number) => ((w - S.v0) / (S.v1 - S.v0)) * H, R = (COIN.r * 1.1 * PLACE[v].z * W) / (S.u1 - S.u0)
    pen.fillStyle = v === 'fund' ? '#c9cfce' : '#d3d4d6'; pen.fillRect(0, 0, W, H)
    // a sheet out of a school book, folded once; ruled by hand
    pen.strokeStyle = 'rgba(84,110,128,.2)'; pen.lineWidth = 2; for (let y = 26; y < H; y += 26) { pen.beginPath(); pen.moveTo(0, y); pen.lineTo(W, y); pen.stroke() }
    pen.fillStyle = 'rgba(40,50,58,.09)'; pen.fillRect(W / 2 - 1, 0, 3, H)
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const c = circleAt(v, rows, r, i), x = X(c.u), y = Y(c.v); pen.fillStyle = 'rgba(255,255,255,.72)'; pen.beginPath(); pen.arc(x, y, R, 0, Math.PI * 2); pen.fill(); pen.strokeStyle = '#33414d'; pen.lineWidth = 5; pen.beginPath(); pen.arc(x + wob(i + r * 9) * 1.6, y, R, 0.2 + i, 0.2 + i + Math.PI * 2.04); pen.stroke() }
      if (v === 'batteries' && r < 2) { const b = batteryAt(rows, r); pen.strokeStyle = '#33414d'; pen.lineWidth = 4; pen.strokeRect(X(b.u) - R * 0.8, Y(b.v) - R * 0.8, R * 1.6, R * 1.6) } })
    drawn.needsUpdate = true
  }

  /* ─── what is asked for ─── */
  let asked: Promise<unknown> | null = null, inIt = false, shopIn = false, roomIn = false
  const ask = () => { if (typeof window === 'undefined' || asked || inIt || !shopIn) return
    const ink = o.banned('#a81f28') ? o.strong : null
    asked = loadProp('product:leah-crate').then(x => { if (!x) { setTimeout(() => { asked = null }, 5000); return }
      if (!stack || inIt) { if (!inIt) asked = null; return } inIt = true
      // (only the crate of it: he does not stand on twenty-four bottles)
      const printed = new Map<THREE.Material, THREE.Material>()
      for (const [y, turn] of [[0.125, 0.05], [0.25, -0.04]] as const) { const g = x.clone(true); g.scale.set(...fitScale(x.userData.size as THREE.Vector3, {h: 0.202})); g.position.y = y; g.rotation.set(Math.PI, turn, 0)
        g.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const mt = m.material as THREE.MeshStandardMaterial; if (/bottle/.test(mt.name)) { m.visible = false; return } m.castShadow = m.receiveShadow = true
          if (ink && mt.map) { let own = printed.get(mt); if (!own) { own = keep(Object.assign(mt.clone(), {map: oneInk(mt.map, ink, keep)})); printed.set(mt, own) } m.material = own } }); stack.add(g) }
      if (crates) crates.visible = false }, () => { asked = null }) }

  function draw(f: ArenaFrame): void {
    const s = f.scene as TinScene; if (s.k !== 'tin') return
    const fund = s.v === 'fund', P = PLACE[s.v], T = P.top, e = s.end
    if (fund && !roomIn) { roomIn = true; openRoom() } if (!fund && !shopIn) { shopIn = true; openShop() }
    shop.visible = !fund; room.visible = fund; clear(coins, feet, under); rule(s.v, s.rows)
    if (shirt) shirt.visible = s.v === 'window'
    // two of them for a boy of six, one for the older ones
    if (stack && crates) { const low = P.step < 0.2; stack.children.forEach((c, i) => { c.visible = !(low && i > 0) }); crates.position.y = low ? -0.125 : 0 }

    /* the tin: in the end it is set down, or it went over with all that was in it */
    const spilt = e === 'heap' ? smooth(s.pt / 0.45) : 0, tilt = e === 'heap' ? 88 * spilt : s.tilt, hop = s.knock === null ? 0 : [0.12, 0.62].reduce((k, at) => { const d = s.knock! - at; return k + (d > 0 && d < 0.12 ? 0.004 * Math.sin((d / 0.12) * Math.PI) : 0) }, 0), tin = fund ? tins.fund : tins.kiosk
    tins.fund.visible = fund; tins.kiosk.visible = !fund; tin.position.set(-(P.tu - P.r), T + hop, P.tv); tin.rotation.z = (-tilt * Math.PI) / 180
    lid.scale.setScalar(P.r / 0.055); lid.position.set(fund ? -0.42 : -0.3, T + 0.006, 0.52); lid.visible = s.v !== 'window'

    /* the coins: what is in the tin, the one on its way out, those on the wood */
    const Z = P.z, thick = (COIN.h * Z) / 2, tint = (i: number) => METAL[(i * 5 + s.seed) % METAL.length]!, lean = (-tilt * Math.PI) / 180, fill = Math.min(1, s.left / Math.max(1, s.full)), bed = 0.008 + (P.h - 0.024) * fill
    if (s.left > 1 && spilt < 0.9) for (let i = 0; i < Math.min(9, s.left - 1); i++) { const a = i * 2.4, r = (P.r - COIN.r * Z - 0.004) * (i ? 1 : 0) * (0.6 + 0.4 * wob(i)), lu = Math.cos(a) * r, low = Math.sin((tilt * Math.PI) / 180) * 0.35
      // (they lie deeper on the side it leans away from)
      const at = tinAt(s.v, tilt, lu, Math.max(0.006, bed - low * (lu + P.r) - 0.004 * (i % 3)), Math.sin(a) * r); more(coins, {...at, y: at.y + hop}, Z, a, lean * 0.8 + (wob(i + 5) - 0.5) * 0.5, tint(i + 3)) }
    if (s.left > 0 && !e && s.p > 0.02) { const k = smooth((s.p - TIN.peek * 0.6) / (1 - TIN.peek * 0.6)), at = tinAt(s.v, tilt, -P.r + 0.008, P.h * 0.45 + (P.h * 0.72) * k), past = smooth((s.p - 0.78) / 0.22); more(coins, {...at, y: at.y - 0.012 * past}, Z, 0, lean + Math.PI / 2 - 0.35 * past, tint(s.coins.length)) }
    for (const c of s.coins) { const du = c.to.u - c.from.u, dv = c.to.v - c.from.v; more(coins, {...c.at, y: c.at.y + thick + 0.0018}, Z, c.lie < 1 ? Math.atan2(-du, dv) : wob(c.id) * 6, (1 - c.lie) * (Math.PI / 2), tint(c.id)) }
    if (e === 'heap') for (let i = 0; i < 34; i++) { const k = smooth((s.pt - 0.1 - i * 0.008) / 0.5); if (k <= 0) continue; const lip = tinAt(s.v, tilt, -P.r * 0.6, P.h), to = {u: -0.36 + 0.66 * wob(i + 1), v: 0.2 + 0.44 * wob(i * 3 + 7)}, y = T + thick + 0.0018 + COIN.h * Z * (i % 3); more(coins, {u: lip.u + (to.u - lip.u) * k, y: lip.y + (y - lip.y) * k + 0.07 * Math.sin(k * Math.PI), v: lip.v + (to.v - lip.v) * k}, Z, i, k < 1 ? i + k * 7 : (wob(i + 20) - 0.5) * 0.12, tint(i)) }

    /* the circle that waits */
    next.visible = s.phase === 'pour' && s.n < s.rows[s.row]!; if (next.visible) { const c = circleAt(s.v, s.rows, s.row, s.n); next.position.set(-c.u, T + 0.0026, c.v); const beat = f.still ? 0.5 : 0.5 + 0.5 * Math.sin(f.t * 3.4); next.scale.setScalar(Z * (1 + 0.06 * beat)); mNext.opacity = 0.62 + 0.38 * beat }
    sheet.visible = e !== 'heap' || s.v !== 'one'

    /* the batteries: at the end of their rows, and when every circle was filled and no more, one in each fist */
    const fists = e === 'exact' && s.v === 'batteries' && s.pt > 0.4
    cells.forEach((m, i) => { m.visible = s.v === 'batteries'; if (!m.visible) return; if (fists) { const q = FISTS[i]!; m.position.set(-q.u, q.y - 0.03, q.v); m.quaternion.identity(); return }
      const b = batteryAt(s.rows, i), won = s.phase === 'gather' && s.row === i && !f.still ? 0.018 * Math.abs(Math.sin(Math.min(1, s.pt / 0.5) * Math.PI * 2)) : 0; m.quaternion.identity(); m.position.set(-b.u, T + 0.002 + won, b.v) })
    /* and what was never money */
    thing.visible = !!s.thing; if (s.thing) { thing.geometry = (made[s.find] ??= FOUND[s.find]()); thing.position.set(-s.thing.u, s.thing.y, s.thing.v); thing.scale.setScalar(1.5); thing.rotation.set(0, s.inHand ? 0.4 : s.pt * 4, 0) }
    toffee.visible = !!s.toffee && !e; if (s.toffee) { toffee.position.set(-s.toffee.u, s.toffee.y - 0.006, s.toffee.v); toffee.rotation.y = 0.7; toffee.scale.setScalar(1.35) }

    for (const a of [f.hero, ...f.cast]) more(feet, {u: a.at.u, y: a.at.y + 0.009, v: a.at.v}, a.at.y > 0.05 ? [0.36, 1, 0.27] : [0.62, 1, 0.5])
    if (P.step) more(feet, {u: 0, y: 0.008, v: 0}, [0.62, 1, 0.5])
    more(under, {u: P.tu - 0.01, y: T + 0.0022, v: P.tv + 0.008}, [P.r * 3.1, 1, P.r * 2.9]); if (lid.visible) more(under, {u: fund ? 0.42 : 0.3, y: T + 0.0014, v: 0.525}, [0.16 * Z, 1, 0.15 * Z]); if (s.v === 'batteries' && !fists) for (const i of [0, 1]) { const b = batteryAt(s.rows, i); more(under, {u: b.u, y: T + 0.0024, v: b.v + 0.003}, [0.06, 1, 0.055]) }
    sent(coins, feet, under)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as TinScene; if (s.k !== 'tin') return
      const put = (m: THREE.Mesh, who: string, side: 'l' | 'r', at: L3, sink: number, stand: boolean) => { if (!grip(who, side, palm, way)) return; G.updateWorldMatrix(true, false); G.worldToLocal(palm); if (Math.hypot(palm.x + at.u, palm.y - at.y, palm.z - at.v) > 0.22) return; m.position.set(palm.x, palm.y - sink, palm.z); if (stand) m.quaternion.setFromUnitVectors(up, way.normalize().y < 0 ? way.negate() : way) }
      // what is held is where his hand really is
      if (s.end === 'exact' && s.v === 'batteries' && s.pt > 0.6) { put(cells[0]!, 'hero', 'l', FISTS[0], 0.03, false); put(cells[1]!, 'hero', 'r', FISTS[1], 0.03, false) }
      if (s.inHand && s.thing) put(thing, s.v === 'fund' ? 'mate' : 'kiosk', s.v === 'fund' ? 'r' : 'l', s.thing, 0.004, false)
    }}
}
