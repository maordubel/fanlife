/**
 * LIFE · the acts in the street — THE DRAWER, drawn (`lib/life/hood/acts3d/drawer.ts`). A chest of drawers from behind and above,
 * so that he and whoever is with him are seen over it; one drawer of it that really runs, and small things in it at their real
 * size, each its own shape before it is a colour. Whose drawer it is changes what stands round it: a wall and nothing else, the
 * kitchen with the street door open and a tin on top, a shoebox in the drawer, a tap over it. Every thing is made the first time
 * it is needed, one mesh each; no lamp and no picture of its own is added.
 */
import * as THREE from 'three'
import {CHEST, EAR, frontV, KINDS, LID, ROWS, type DrawerScene, type Kind} from '@/lib/life/hood/acts3d/drawer'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {pin, pinUp} from '../look/housePrint'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

type G = THREE.BufferGeometry
/** a shape, its paint and what it is made of */
type Bit = readonly [G, string, Finish]
const STEEL = '#a9aeb5', IRON = '#6d7278', BONE = '#d8d2c6', PINE = '#a47f63', KRAFT = '#a9907b', INK = '#4a4c52', PAPER = '#dfd9cf'
/** the room, and the chest that stands in it */
const ROOM = {wall: '#a9a79f', low: '#8f9691', floor: '#86725f', chest: '#7d6250', top: '#8d6f5a', live: '#94775f', lining: '#c9c5bc', back: -1.35, side: 1.95} as const
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
/** standing, and lying along x */
const can = (r0: number, r1: number, h: number, x = 0, y = 0, z = 0, n = 18) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z)
const rod = (r0: number, r1: number, l: number, x = 0, y = 0, z = 0, n = 12) => new THREE.CylinderGeometry(r0, r1, l, n).rotateZ(Math.PI / 2).translate(x, y, z)
const ringOf = (r: number, t: number, x = 0, y = 0, z = 0) => new THREE.TorusGeometry(r, t, 7, 18).rotateX(Math.PI / 2).translate(x, y, z)
const ball = (r: number, x = 0, y = 0, z = 0, n = 12) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).translate(x, y, z)
/** a flat thing cut to a line, lying down */
const cut = (pts: readonly (readonly [number, number])[], h: number, y = 0): G => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), {depth: h, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, y, 0)

/** everything that can lie in it, foot at y 0, its length along x; the club's own inks where it is the club's, and a paint nobody of theirs wears */
export function bitsOf(kind: Kind, club: {a: string; b: string}, ink: (hex: string, alt: string) => string): readonly Bit[] {
  const lines = (w: number, d: number, y: number, n: number): Bit[] => Array.from({length: n}, (_, i) => [box(w * (i % 3 === 2 ? 0.45 : 0.72), 0.001, d * 0.07, i % 3 === 2 ? -w * 0.13 : 0, y, d * (-0.32 + (0.64 * i) / Math.max(1, n - 1))), INK, 'label'] as const)
  const ticket = (w: number): Bit[] => [[box(w, 0.003, 0.05, 0, 0.0015), PAPER, 'paper'], [box(w * 0.24, 0.004, 0.05, -w * 0.38, 0.002), club.a, 'label'], [box(w * 0.4, 0.004, 0.007, w * 0.1, 0.002, -0.01), INK, 'label'], [box(w * 0.3, 0.004, 0.004, w * 0.06, 0.002, 0.008), '#807d78', 'label']]
  switch (kind) {
    case 'marble': return [[ball(0.017, 0, 0.017, 0, 18), ink('#5f8f86', '#8d9298'), 'glass'], [new THREE.TorusGeometry(0.0125, 0.0045, 6, 18).rotateX(0.7).translate(0, 0.0185, 0), '#e4e2dc', 'glass']]
    case 'cap': return [[can(0.0165, 0.02, 0.009, 0, 0.0045, 0, 21), ink('#7c8a92', '#8d9298'), 'steel'], [can(0.0125, 0.0125, 0.0015, 0, 0.0095), '#d9d6ce', 'label']]
    case 'keyround': return [[ringOf(0.0145, 0.0042, -0.024, 0.005), STEEL, 'steel'], [box(0.042, 0.006, 0.006, 0.012, 0.005), STEEL, 'steel'], [box(0.006, 0.006, 0.013, 0.031, 0.005, 0.007), STEEL, 'steel'], [box(0.005, 0.006, 0.009, 0.021, 0.005, 0.005), STEEL, 'steel']]
    case 'keysquare': return [[box(0.027, 0.006, 0.026, -0.023, 0.004), '#3c4046', 'plain'], [box(0.044, 0.004, 0.008, 0.012, 0.004), STEEL, 'steel'], [box(0.02, 0.004, 0.004, 0.02, 0.004, 0.005), STEEL, 'steel'], [can(0.004, 0.004, 0.008, -0.031, 0.004), PAPER, 'plain']]
    case 'coat': return [[can(0.021, 0.021, 0.006, 0, 0.003, 0, 22), '#51473f', 'dark'], [ringOf(0.018, 0.003, 0, 0.006), '#5f544b', 'dark'], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]): Bit => [can(0.0026, 0.0026, 0.002, a! * 0.006, 0.0066, b! * 0.006, 8), PAPER, 'label'])]
    case 'shirt': return [[can(0.0115, 0.0115, 0.004, 0, 0.002, 0, 18), '#e2dfd8', 'plain'], [box(0.007, 0.001, 0.0016, 0, 0.0045), INK, 'label']]
    case 'spool': return [[can(0.0165, 0.0165, 0.005, 0, 0.0025), PINE, 'wood'], [can(0.0165, 0.0165, 0.005, 0, 0.0355), PINE, 'wood'], [can(0.0125, 0.0125, 0.028, 0, 0.019), ink('#7f97a0', '#a09a94'), 'cloth'], [can(0.004, 0.004, 0.0008, 0, 0.0384), '#3a332d', 'dark']]
    case 'thimble': return [[can(0.0095, 0.0125, 0.024, 0, 0.012, 0, 16), STEEL, 'steel'], [ringOf(0.0128, 0.0018, 0, 0.0018), '#c9ccd2', 'steel'], [ball(0.0094, 0, 0.0232, 0, 12), STEEL, 'steel']]
    case 'dice': return [[box(0.024, 0.024, 0.024, 0, 0.012), '#e6e3dc', 'plain'], ...[[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([a, b]): Bit => [can(0.0024, 0.0024, 0.001, a! * 0.007, 0.0244, b! * 0.007, 8), '#2b2e33', 'dark']), ...[-1, 0, 1].map((a): Bit => [can(0.0024, 0.0024, 0.001, 0, 0, 0, 8).rotateX(Math.PI / 2).translate(a * 0.007, 0.012 + a * 0.007, 0.0122), '#2b2e33', 'dark'])]
    case 'eraser': return [[box(0.02, 0.013, 0.02, -0.015, 0.0065), ink('#b98d88', '#c9c5bd'), 'plain'], [box(0.03, 0.014, 0.021, 0.01, 0.007), ink('#66828f', '#8b8f94'), 'label']]
    case 'candle': return [[rod(0.0095, 0.0095, 0.048, 0, 0.0095, 0, 14), '#e3dfd8', 'plain'], [rod(0.0012, 0.0012, 0.01, 0.029, 0.0095, 0, 6), '#2f2c2a', 'dark'], [ball(0.0075, -0.024, 0.006, 0.006, 8), '#e3dfd8', 'plain']]
    case 'peg': return [[box(0.062, 0.006, 0.009, 0, 0.004).rotateY(0.05), PINE, 'wood'], [box(0.062, 0.006, 0.009, 0, 0.0115).rotateY(-0.05), PINE, 'wood'], [ringOf(0.0062, 0.0017, 0.004, 0.0082), IRON, 'steel']]
    case 'bulb': return [[ball(0.018, 0.012, 0.018, 0, 16), '#d3dadb', 'glass'], [rod(0.0092, 0.012, 0.014, -0.009, 0.018), '#d3dadb', 'glass'], [rod(0.0088, 0.0088, 0.018, -0.024, 0.018, 0, 14), IRON, 'steel'], [rod(0.004, 0.004, 0.004, -0.0345, 0.018), '#2b2e33', 'dark']]
    case 'top': return [[new THREE.ConeGeometry(0.02, 0.026, 18).rotateX(Math.PI).translate(0, 0.013, 0), PINE, 'wood'], [can(0.02, 0.02, 0.006, 0, 0.029), ink('#5f7f7a', '#8b8f94'), 'wood'], [can(0.003, 0.003, 0.014, 0, 0.039, 0, 8), PINE, 'wood']].map(([g, c, as]) => [(g as G).rotateZ(-0.95).translate(-0.012, 0.012, 0), c, as] as unknown as Bit)
    case 'shell': return Array.from({length: 7}, (_, i): Bit => { const a = (i - 3) * 0.3; return [new THREE.ConeGeometry(0.0058, 0.036, 7).rotateX(Math.PI).rotateZ(Math.PI / 2).translate(0.016, 0.005 + 0.003 * Math.cos(a), 0).rotateY(a).translate(-0.016, 0, 0), i % 2 ? '#cfc4bb' : '#dcd4cb', 'plain'] })
    case 'car': return [[box(0.056, 0.011, 0.024, 0, 0.0105), ink('#5b7f8d', '#8b8f94'), 'steel'], [box(0.028, 0.01, 0.021, -0.003, 0.0205), ink('#5b7f8d', '#8b8f94'), 'steel'], [box(0.024, 0.006, 0.0216, -0.003, 0.021), '#2b3644', 'pane'], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]): Bit => [can(0.0062, 0.0062, 0.005, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(a! * 0.0175, 0.0062, b! * 0.0115), '#2b2e33', 'dark'])]
    case 'comb': return [[box(0.068, 0.004, 0.009, 0, 0.003, -0.008), '#5a4c44', 'plain'], ...Array.from({length: 13}, (_, i): Bit => [box(0.0024, 0.0032, 0.016, -0.0315 + i * 0.00525, 0.003, 0.004), '#5a4c44', 'plain'])]
    case 'sock': return [[new THREE.TorusGeometry(0.0145, 0.0105, 9, 16).rotateX(Math.PI / 2).translate(0, 0.0105, 0), '#c9c6bd', 'cloth'], [ball(0.012, 0, 0.012, 0, 10), '#b6b2a9', 'cloth'], [ringOf(0.0215, 0.0035, 0, 0.0135), ink('#4d5f6d', '#6d6a66'), 'cloth']]
    case 'padlock': return [[box(0.03, 0.013, 0.027, 0, 0.0065, 0.006), IRON, 'steel'], [new THREE.TorusGeometry(0.0095, 0.003, 7, 12, Math.PI).rotateX(-Math.PI / 2).translate(0, 0.0065, -0.008), STEEL, 'steel'], [box(0.003, 0.014, 0.008, 0, 0.0068, 0.008), '#2b2e33', 'dark']]
    case 'opener': return [[ringOf(0.013, 0.0036, -0.022, 0.004), STEEL, 'steel'], [box(0.044, 0.005, 0.011, 0.012, 0.004), STEEL, 'steel'], [box(0.007, 0.005, 0.02, 0.034, 0.004), STEEL, 'steel']]
    case 'sheet': return [[box(0.052, 0.0025, 0.046, 0, 0.0015), PAPER, 'paper'], [box(0.05, 0.0022, 0.044, 0, 0, 0).rotateZ(0.13).translate(0, 0.0065, 0), '#e6e1d8', 'paper'], [box(0.026, 0.001, 0.003, -0.006, 0, -0.008).rotateZ(0.13).translate(0, 0.0082, 0), INK, 'label'], [box(0.018, 0.001, 0.003, -0.01, 0, 0.002).rotateZ(0.13).translate(0, 0.0082, 0), INK, 'label']]
    // his own ticket whole; Dad's first one is a stub with a torn end
    case 'ticket': return ticket(0.074)
    case 'old': case 'stub': return [[cut([[-0.028, -0.022], [0.018, -0.022], [0.023, -0.013], [0.017, -0.005], [0.025, 0.004], [0.018, 0.013], [0.022, 0.022], [-0.028, 0.022]], 0.003), kind === 'old' ? '#cbbfae' : PAPER, 'paper'], [box(0.013, 0.004, 0.044, -0.0215, 0.002), club.a, 'label'], [box(0.022, 0.004, 0.006, 0.001, 0.002, -0.008), INK, 'label'], [box(0.016, 0.004, 0.004, -0.002, 0.002, 0.006), '#807d78', 'label']]
    case 'sweet': return [[ball(0.0125, 0, 0.0125, 0, 14).scale(1.2, 1, 1), club.a, 'glass'], [rod(0.0127, 0.0127, 0.005, 0, 0.0125), BONE, 'label'], ...[1, -1].map((s): Bit => [new THREE.ConeGeometry(0.0115, 0.016, 10).rotateZ((s * Math.PI) / 2).translate(s * 0.021, 0.0125, 0), club.a, 'glass'])]
    case 'whistle': return [[can(0.0135, 0.0135, 0.018, 0, 0, 0, 18).rotateX(Math.PI / 2).translate(-0.012, 0.0135, 0), STEEL, 'steel'], [box(0.036, 0.01, 0.017, 0.012, 0.0215), STEEL, 'steel'], [box(0.006, 0.003, 0.013, 0.004, 0.0268), '#2b2e33', 'dark'], [ringOf(0.006, 0.0015, -0.03, 0.0135), IRON, 'steel']]
    // folded once, and one corner gone in three bites
    case 'programme': return [[cut([[-0.045, -0.034], [0.045, -0.034], [0.045, 0.012], [0.036, 0.013], [0.034, 0.021], [0.026, 0.022], [0.025, 0.031], [0.018, 0.034], [-0.045, 0.034]], 0.005), PAPER, 'paper'], [box(0.088, 0.0062, 0.014, 0, 0.003, 0.025).translate(-0.0005, 0, 0), club.a, 'label'], ...lines(0.07, 0.026, 0.0056, 3).map(([g, c, as]): Bit => [g.translate(0, 0, -0.008), c, as])]
    case 'badge': return [[can(0.0225, 0.0225, 0.005, 0, 0.0025, 0, 26), STEEL, 'steel'], [can(0.0195, 0.0195, 0.0062, 0, 0.0031, 0, 26), club.a, 'label'], [cut([[-0.009, -0.008], [0, 0.011], [0.009, -0.008]], 0.0008, 0.0062), BONE, 'label']]
    case 'photo': return [[box(0.074, 0.002, 0.054, 0, 0.001), '#e3dfd8', 'paper'], [box(0.064, 0.0028, 0.042, 0, 0.0014, -0.002), '#8a8a88', 'label'], [box(0.064, 0.0032, 0.014, 0, 0.0016, 0.012), '#6c6c6b', 'label'], [box(0.01, 0.0036, 0.022, -0.012, 0.0018, 0.002), '#3a3b3e', 'label'], [box(0.008, 0.0036, 0.016, 0.004, 0.0018, 0.005), '#55565a', 'label'], [can(0.0042, 0.0042, 0.0036, -0.012, 0.0018, -0.013, 10), '#c4c2be', 'label'], [can(0.0036, 0.0036, 0.0036, 0.004, 0.0018, -0.007, 10), '#c4c2be', 'label']]
    case 'pennant': return [[cut([[-0.04, -0.023], [0.042, 0], [-0.04, 0.023]], 0.002), club.a, 'cloth'], [cut([[-0.026, -0.0085], [0.004, 0], [-0.026, 0.0085]], 0.0008, 0.002), club.b, 'cloth'], [box(0.005, 0.005, 0.05, -0.041, 0.0025), PINE, 'wood']]
    case 'packet': return [[box(0.066, 0.026, 0.046, 0, 0.013), KRAFT, 'paper'], [box(0.067, 0.0272, 0.0024, 0, 0.0136), BONE, 'cloth'], [box(0.0024, 0.0272, 0.047, 0, 0.0136), BONE, 'cloth'], [ringOf(0.006, 0.0013, 0.007, 0.0285, 0.004), BONE, 'cloth'], [ringOf(0.006, 0.0013, -0.007, 0.0285, -0.003), BONE, 'cloth'], [box(0.05, 0.001, 0.0012, 0, 0.0265, 0.014), '#7f6c5c', 'paper']]
  }
}
/** seen from over a chest on a phone: everything is a third larger than it is, the smallest more, the papers less */
const SIZES: Readonly<Partial<Record<Kind, number>>> = {shirt: 1.65, thimble: 1.6, sweet: 1.5, marble: 1.45, cap: 1.45, dice: 1.45, whistle: 1.5, photo: 1.15, programme: 1.1, pennant: 1.15, ticket: 1.2, packet: 1.2, comb: 1.2}
export const sizeOf = (k: Kind): number => SIZES[k] ?? 1.35

const palm = new THREE.Vector3(), other = new THREE.Vector3(), way = new THREE.Vector3(), c3 = new THREE.Color()
const smooth = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x) }

export function drawDrawer(o: PictureKit): ActPicture {
  const {bench, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, shades} = bench, G = group('acts3d-drawer')
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.room[as] ?? 1).getHexString(), ink = (hex: string, alt: string) => (o.banned(hex) ? alt : hex)
  const bit = (g: G, paint: string, as: Finish) => part(g, say(paint, as), as), slab = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish) => bit(box(w, h, d, -u, y, v), paint, as)
  const sub = (name: string, into: THREE.Object3D = G) => { const g = new THREE.Group(); g.name = name; into.add(g); return g }
  const B = ROOM.back, S = ROOM.side

  /* ─── the room: a wall, two sides, a floor. The lens never turns round, so there is nothing behind it ─── */
  const room = sub('the-room')
  mk(built(slab(S * 2, 0.05, 5, 0, -0.025, 1, ROOM.floor, 'wood'), slab(S * 2, 2.7, 0.08, 0, 1.35, B - 0.04, ROOM.wall, 'plaster'), slab(0.08, 2.7, 5, S, 1.35, 1, ROOM.wall, 'plaster'), slab(0.08, 2.7, 5, -S, 1.35, 1, ROOM.wall, 'plaster'),
    slab(S * 2, 0.1, 0.02, 0, 0.05, B + 0.01, ROOM.low, 'wood')), film.stone, 'room', room)
  film.contact([{x0: -CHEST.w / 2, x1: CHEST.w / 2, z0: CHEST.v0, z1: CHEST.v1}], 0.004, room)
  // what hangs there is the town's own hand (rule life-town-paper)
  room.add(pinUp([pin('n-month', 'z+', 0.62, 1.34, B + 0.004, 0.36, -0.02), pin('n-list', 'z+', -0.66, 1.24, B + 0.004, 0.25, 0.03), pin('n-week', 'z+', -0.92, 1.3, B + 0.004, 0.18, -0.03)], o.paper(), 'drawer-notes', keep))

  /* ─── the chest, seen over its back, and the drawer that runs in it ─── */
  const D = CHEST.v1 - CHEST.v0, M = (CHEST.v0 + CHEST.v1) / 2, W = CHEST.w
  mk(built(slab(W + 0.03, 0.028, D + 0.03, 0, CHEST.top - 0.014, M, ROOM.top, 'wood'), slab(0.03, 0.14, D, W / 2 - 0.015, 0.71, M, ROOM.chest, 'wood'), slab(0.03, 0.14, D, -W / 2 + 0.015, 0.71, M, ROOM.chest, 'wood'), slab(W, 0.14, 0.02, 0, 0.71, CHEST.v1 - 0.01, ROOM.chest, 'wood'),
    slab(W, 0.6, D, 0, 0.35, M, ROOM.chest, 'wood'), slab(W - 0.04, 0.05, D - 0.05, 0, 0.025, M, '#4f4038', 'wood')), film.paint, 'chest', G)
  const live = sub('the-drawer'), hw = CHEST.hw, L = CHEST.long, F = CHEST.floor, R = CHEST.rim, T = 0.014, H = R - F + 0.02
  mk(built(slab(hw * 2, 0.012, L, 0, F - 0.006, L / 2, ROOM.live, 'wood'), slab(hw * 2 - 0.006, 0.002, L - 0.03, 0, F + 0.001, L / 2, ROOM.lining, 'paper'), slab(T, H - 0.012, L, hw + T / 2, F + H / 2 - 0.022, L / 2, ROOM.live, 'wood'), slab(T, H - 0.012, L, -hw - T / 2, F + H / 2 - 0.022, L / 2, ROOM.live, 'wood'), slab(hw * 2, H - 0.02, T, 0, F + H / 2 - 0.026, L - T / 2, ROOM.live, 'wood'),
    slab(EAR * 2, H + 0.026, 0.02, 0, F + H / 2 - 0.023, 0, ROOM.top, 'wood')), film.paint, 'drawer', live)
  const knob = mk(built(bit(can(0.009, 0.012, 0.02, 0, 0, 0, 12).rotateX(Math.PI / 2).translate(0, 0.71, -0.02), PINE, 'wood'), bit(ball(0.017, 0, 0.71, -0.036, 14), PINE, 'wood')), film.paint, 'knob', live)
  const cup = mk(built(bit(box(0.1, 0.03, 0.022, 0, 0.71, -0.02), IRON, 'steel'), bit(box(0.11, 0.006, 0.03, 0, 0.727, -0.016), IRON, 'steel')), film.paint, 'cup', live)

  /* ─── whose drawer it is ─── */
  // `pay`: the street door stands open behind them, and his neighbour has put a tin down on top
  const kitchen = sub('the-street-door'), door = {u: -0.06, w: 0.9, h: 2.02}, out = o.basic({color: '#ffffff', vertexColors: true, transparent: false}); out.userData.dayFixed = true
  const plain = (g: G, hex: string) => part(g, hex, 'lamp'), street = mk(built(plain(box(door.w, 0.9, 0.004, -door.u, door.h - 0.45, B + 0.008), '#b4c2c6'), plain(box(door.w, 0.62, 0.005, -door.u, 0.81, B + 0.008), '#a39a90'), plain(box(door.w, 0.5, 0.006, -door.u, 0.25, B + 0.008), '#94918b'), plain(box(0.2, 0.3, 0.007, -door.u + 0.18, 0.92, B + 0.009), '#6a7a7a'), plain(box(0.2, 0.3, 0.007, -door.u - 0.2, 0.92, B + 0.009), '#6a7a7a'), plain(box(door.w, 0.05, 0.008, -door.u, 0.5, B + 0.009), '#b9b6af')), out, 'street', kitchen)
  mk(built(slab(0.07, door.h + 0.07, 0.05, door.u + door.w / 2 + 0.035, door.h / 2 + 0.035, B + 0.025, '#8d948f', 'wood'), slab(0.07, door.h + 0.07, 0.05, door.u - door.w / 2 - 0.035, door.h / 2 + 0.035, B + 0.025, '#8d948f', 'wood'), slab(door.w, 0.07, 0.05, door.u, door.h + 0.035, B + 0.025, '#8d948f', 'wood'),
    bit(box(0.86, door.h - 0.02, 0.04, 0.43, door.h / 2, 0).rotateY(-1.25).translate(-(door.u - door.w / 2), 0, B + 0.05), '#6f8583', 'door')), film.paint, 'door', kitchen)
  const tin = mk(built(bit(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 26, 1, true).translate(0.18, CHEST.top + 0.03, 0.86), ink('#7f9499', '#9a968f'), 'steel'), bit(can(0.073, 0.073, 0.004, 0.18, CHEST.top + 0.004, 0.86, 26), '#8d9298', 'steel'), bit(ringOf(0.075, 0.003, 0.18, CHEST.top + 0.06, 0.86), STEEL, 'steel')), film.paint, 'tin', kitchen)
  const coins = inst(built(bit(can(0.0135, 0.0135, 0.003, 0, 0, 0, 16), '#b9bdc4', 'steel'), bit(ringOf(0.0105, 0.0009, 0, 0.0015), '#8f949b', 'steel')), film.paint, 4, 'coins', G)
  // `box`: four sides of a shoebox in it, and its lid, which is seen once
  const shoe = sub('the-shoebox', live), KB = '#a08b79', kv0 = 0.022, kv1 = 0.325
  mk(built(slab(0.008, 0.058, kv1 - kv0, hw - 0.008, F + 0.029, (kv0 + kv1) / 2, KB, 'paper'), slab(0.008, 0.058, kv1 - kv0, -hw + 0.008, F + 0.029, (kv0 + kv1) / 2, KB, 'paper'), slab(hw * 2 - 0.016, 0.058, 0.008, 0, F + 0.029, kv0, KB, 'paper'), slab(hw * 2 - 0.016, 0.058, 0.008, 0, F + 0.029, kv1, KB, 'paper'), slab(hw * 2 - 0.02, 0.003, kv1 - kv0, 0, F + 0.003, (kv0 + kv1) / 2, '#b9ada2', 'paper')), film.paint, 'shoebox', shoe)
  const lid = mk(built(bit(box(hw * 2, 0.005, kv1 - kv0 + 0.02), KB, 'paper'), bit(box(hw * 2, 0.026, 0.005, 0, -0.013, (kv1 - kv0) / 2 + 0.01), KB, 'paper'), bit(box(hw * 2, 0.026, 0.005, 0, -0.013, -(kv1 - kv0) / 2 - 0.01), KB, 'paper'), bit(box(0.2, 0.001, 0.09, 0, 0.003, 0), PAPER, 'paper')), film.paint, 'lid', G)
  // `sink`: what it stands under
  const tapOf = sub('the-tap'); mk(built(slab(0.46, 0.01, 0.3, 0, CHEST.top + 0.004, 0.85, '#b9bdc2', 'steel'), slab(0.38, 0.012, 0.22, 0, CHEST.top + 0.005, 0.86, '#7f858b', 'steel'), bit(can(0.011, 0.014, 0.13, 0, CHEST.top + 0.07, 0.99, 12), STEEL, 'steel'), bit(new THREE.TorusGeometry(0.05, 0.009, 7, 14, Math.PI).rotateY(Math.PI / 2).translate(0, CHEST.top + 0.13, 0.94), STEEL, 'steel'), bit(box(0.07, 0.01, 0.012, 0, CHEST.top + 0.115, 1.0), IRON, 'steel')), film.paint, 'tap', tapOf)
  // whoever sits, sits on a kitchen chair
  const chair = mk(built(slab(0.4, 0.035, 0.38, 0, 0.42, -0.02, PINE, 'wood'), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => slab(0.035, 0.41, 0.035, a! * 0.17, 0.205, -0.02 + b! * 0.16, PINE, 'wood')), slab(0.035, 0.46, 0.03, 0.17, 0.66, -0.2, PINE, 'wood'), slab(0.035, 0.46, 0.03, -0.17, 0.66, -0.2, PINE, 'wood'), slab(0.38, 0.09, 0.022, 0, 0.82, -0.2, PINE, 'wood'), slab(0.38, 0.05, 0.022, 0, 0.64, -0.2, PINE, 'wood')), film.paint, 'chair', G)
  const feet = shades(4, G, 'feet'), under = shades(14, G, 'under')

  /* ─── the small things ─── */
  const made = new Map<Kind, THREE.Mesh>(), club = {a: o.cA, b: o.cB}, asleep = keep(new THREE.MeshStandardMaterial({color: '#77736d', roughness: 1})); asleep.name = 'ruled-out'
  const thing = (k: Kind): THREE.Mesh => { let m = made.get(k); if (!m) { m = mk(built(...bitsOf(k, club, ink).map(([g, c, as]) => bit(g, c, as))), film.paint, `thing-${k}`, G); m.rotation.order = 'YXZ'; m.scale.setScalar(sizeOf(k)); made.set(k, m) } return m }
  let was = ''

  function draw(f: ArenaFrame): void {
    const s = f.scene as DrawerScene; if (s.k !== 'drawer') return
    clear(coins, feet, under); if (was !== s.v) { was = s.v; for (const k of KINDS) { const m = made.get(k); if (m) m.visible = false } kitchen.visible = s.v === 'pay'; shoe.visible = s.v === 'box'; tapOf.visible = s.v === 'sink'; chair.visible = ROWS[s.v].sit; chair.position.set(-ROWS[s.v].mateAt.u, 0, ROWS[s.v].mateAt.v); knob.visible = !ROWS[s.v].mate; cup.visible = !knob.visible; tin.visible = street.visible = s.v === 'pay' }
    const v = frontV(s.x) - s.nearer; live.position.set(-s.aside, 0, v); live.position.y = -s.tip * 0.1
    // (its own dark round each thing: they lie on paper, and nothing floats)
    const seen = new Set<Kind>()
    for (const t of s.things) { const m = thing(t.kind); seen.add(t.kind); m.visible = true; m.material = t.out ? asleep : film.paint; m.castShadow = !t.out; m.position.set(-t.at.u, t.at.y, t.at.v); m.rotation.set(t.tip * 0.85, t.turn, 0)
      if (t.held < 0.05) more(under, {u: t.at.u, y: (t.sel ? t.at.y - 0.03 : t.at.y) + 0.0012, v: t.at.v}, t.kind === 'shirt' || t.kind === 'marble' ? [0.045, 1, 0.045] : [0.085, 1, 0.06], t.turn) }
    for (const [k, m] of made) if (!seen.has(k)) m.visible = false
    if (s.v === 'pay' && (s.coins === 'tin' ? s.later : true)) for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4, p: L3 = s.coins === 'tin' ? {u: -0.18 + 0.03 * Math.cos(a), y: CHEST.top + 0.008 + (i === 3 ? 0.004 : 0), v: 0.86 + 0.03 * Math.sin(a)} : {u: s.mateHand!.u + 0.014 * Math.cos(a), y: s.mateHand!.y + 0.02 + i * 0.0025, v: s.mateHand!.v + 0.014 * Math.sin(a)}; more(coins, p, 1, a) }
    lid.visible = s.lid > 0; if (lid.visible) lid.position.set(0, LID - 0.012 + 0.16 * (1 - s.lid), v + (kv0 + kv1) / 2)
    for (const a of [f.hero, ...f.cast]) more(feet, {u: a.at.u, y: 0.006, v: a.at.v}, a.pose.sit || a.pose.knees ? [0.62, 1, 0.72] : [0.5, 1, 0.42]); more(feet, {u: 0, y: 0.005, v: M}, [1, 1, 0.8])
    sent(coins, feet, under)
  }
  return {group: G, draw,
    /** what is up lies in the palm that has it, wherever that palm really came to */
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as DrawerScene; if (s.k !== 'drawer') return; G.updateWorldMatrix(true, false)
      const h = s.things.find(t => t.held > 0.3); if (h && grip('hero', s.took, palm, way)) { G.worldToLocal(palm)
        if (s.both && grip('hero', s.took === 'r' ? 'l' : 'r', other, way)) { G.worldToLocal(other); palm.lerp(other, 0.5) }
        const m = thing(h.kind), k = smooth((h.held - 0.3) / 0.5); if (Math.hypot(palm.x + h.at.u, palm.y - h.at.y, palm.z - h.at.v) < 0.3) m.position.lerp(palm.setY(palm.y + 0.012).setZ(palm.z + 0.024), k) }
      if (s.coins === 'palm' && s.mateHand && grip('neighbour', 'l', palm, way)) { G.worldToLocal(palm); if (Math.hypot(palm.x + s.mateHand.u, palm.y - s.mateHand.y, palm.z - s.mateHand.v) < 0.3) { clear(coins); for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.4; more(coins, {u: -palm.x + 0.014 * Math.cos(a), y: palm.y + 0.02 + i * 0.0025, v: palm.z + 0.014 * Math.sin(a)}, 1, a) } sent(coins) } }
    }}
}
