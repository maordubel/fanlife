/**
 * LIFE · the hood — WHAT IS PASTED UP IN HIS STREET (the owner, 30.11.2026: "people enjoy simply walking about the
 * world, seeing things they recognise and are moved by"). Pure.
 *
 * (30.11.2026, the owner's fourth note: "the street bills are hidden by the posts; not the crest on all of them: the real
 * atmosphere of the city that fits the club".) The paper now hangs where a football town really has it: on the party walls
 * between two shop fronts, on one hoarding, on the kiosk (`billSpots`, below), and is mostly the TOWN's own (`bills.ts`);
 * the club's own pictures are at most one bill in five. `boardsFor` still orders the club's pictures:
 *
 * What is pasted of the club's is its own, and of his own years: the crest, this season's shirt and the shirts of the seasons he has already lived
 * (never one from his future), and the stickers he himself has found, newest first; while his pockets are empty, the
 * faces of his own years that the album holds. The same life always sees the same bills; another year, others.
 * Nothing here is drawn by us: every picture is the club pack's own (`things.ts`), and a club with none has bare posts.
 */
import {cardsHeld, type HoodThings} from './things'
import type {Level} from '@/lib/life/rush/level'

export const BOARDS = {/** how many different bills the street shows at once */ max: 9, /** shirts of earlier seasons beside this season's */ shirts: 3} as const

/** the pictures on the street's bill frames, in the order the posts take them */
export function boardsFor(things: HoodThings | null | undefined, year: number | null, have: readonly string[]): string[] {
  if (!things) return []
  const out: string[] = []
  const push = (s: string | null | undefined) => { if (s && !out.includes(s) && out.length < BOARDS.max) out.push(s) }
  // the shirts he has lived: this season's first, then back through the years, a few seasons apart
  const lived = things.kits.filter(k => year === null || k.year <= year).sort((a, b) => b.year - a.year)
  const shirts: string[] = []; let last = Infinity
  for (const k of lived) { if (shirts.length > BOARDS.shirts) break; if (last - k.year >= 3 || last === Infinity) { shirts.push(k.src); last = k.year } }
  // his own stickers (the newest he found first); with none yet, faces of his own years
  const mine = cardsHeld(things, have).filter(c => c.src).map(c => c.src!).reverse()
  const faces = mine.length ? mine : things.cards.filter(c => c.src && (year === null || (c.from <= year && c.to >= year - 6))).sort((a, b) => b.from - a.from || a.id.localeCompare(b.id)).map(c => c.src!)
  push(shirts[0]); push(things.crest)
  // then turn about: a face, a shirt, a face …
  for (let i = 0; i < BOARDS.max; i++) { push(faces[i]); push(shirts[i + 1]) }
  return out
}

/* ───────────── WHERE THE PAPER HANGS (pure placement; look/boards.ts draws it) ───────────── */

export type BillKind = 'party' | 'hoarding' | 'post' | 'board' | 'kiosk'
/**
 * one place for one bill: its centre, the way it faces (a unit vector along the ground), its size, a small tilt, a layer, and the
 * unit it belongs to (the two faces of a double-faced bill share one `group`, so they show the same paper)
 */
export type BillSpot = {kind: BillKind; x: number; y: number; z: number; nx: number; nz: number; w: number; h: number; tilt: number; layer: number; group: number}
/** a building front as the street knows it: the side (-1 | 1), its centre z, its width, and the height it is raised on pilotis */
export type BillFront = {s: number; zc: number; W: number; lift?: number}
export type BillLevel = Pick<Level, 'half' | 'walk' | 'crossings' | 'seed'> & {goal: {z: number}; bounds: {z1: number}; hood?: {door: {x: number; z: number}; school: {x: number; z: number}; kiosk: {x: number; z: number}; pitch: {z: number; d: number}; people: readonly {x: number; z: number}[]; home?: {rooms: {room: {z0: number}; kitchen: {z1: number}}}}}

export const BILL = {
  /** most bills (instances) on the street at once (one instanced draw), and on a phone */
  max: 96, lite: 56,
  /** the wall band the paper lives in: foot above 1.0 m, head under 2.6 m (a hoarding may stand to 3.0) */
  foot: 1.0, head: 2.6, hoardTop: 3.0,
  /** nothing nearer than this (metres along the wall) to a side street's axis, a door, the school, the kiosk or a person */
  cross: 8.5, fixture: 3.5, court: 3,
  /** the kerb line trees and posts stand on: a bill is never within this much (plus the thing's own radius) of one, along the street */
  post: 0.5, view: 1.2, /** a blocker needs this radius to count as tall */ tall: 1.3,
  /** a front must be this wide for its party wall to take paper (its marble door and shop sit within a quarter of the width of its middle) */
  minFront: 7,
  /** a front this wide may carry a bill at its own end, and one this wide an A-frame board (clear of its door and shop) */
  endFront: 9, boardFront: 10,
  /** a post's frame: no tree within this many metres along the street; its foot height; size */
  crown: 5, postFoot: 2.3, postW: 0.58, postH: 0.8,
  /** an A-frame board stands this close to the building line */
  boardGap: 0.4, boardW: 0.6, boardH: 0.9,
} as const

/** the lamp posts of the street (look/dusk.ts and stage.ts: every sixteen metres, the far side eight on) as blockers */
export function lampPosts(level: Pick<BillLevel, 'half' | 'goal' | 'bounds'>): {x: number; z: number; r: number}[] {
  const out: {x: number; z: number; r: number}[] = []
  for (let z = level.bounds.z1 + 4; z > level.goal.z + 20; z -= 16) for (const s of [-1, 1]) out.push({x: s * (level.half + 1.2), z: z + (s > 0 ? 8 : 0), r: BILL.post})
  return out
}

function stream(a: number) { return () => { a |= 0; a = a + 1_831_565_813 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

/**
 * The places for the street's paper, in two families.
 *  · THE WALL (seen from across the road): party walls where two fronts meet and at the end of a wide front (one to three
 *    sheets layered), one hoarding about every hundred and twenty metres (three sheets). On the wall plane, facing the road.
 *  · THE WALKER'S (seen along the street, double-faced, so both directions read): a bill frame on a lamp post, on the
 *    pavement side of the post so the post never crosses it, perpendicular to the street, only where no tree crown stands
 *    within five metres along the street; and an A-frame board on the pavement outside a wide front, within half a metre of the
 *    wall; and the kiosk's two sides.
 * Every spot is clear of: a side street, the home door, the school, the kiosk, anybody standing, the flat's whole wall, the
 * court's lot, a lamp post and every tree or stop that `blockers` names on the same side (wall bills), and no front raised on
 * pilotis. The same life gets the same spots. The order is wall, hoardings, posts, boards, kiosk (the kiosk last).
 */
export function billSpots(level: BillLevel, o: {fronts?: readonly BillFront[]; blockers?: readonly {x: number; z: number; r: number}[]; seed?: number; lite?: boolean} = {}): BillSpot[] {
  const cap = o.lite ? BILL.lite : BILL.max, r = stream((o.seed ?? 0) ^ level.seed ^ 5368103), hood = level.hood
  const wall = level.walk - 0.1, zTop = level.bounds.z1 + 14, zEnd = level.goal.z + 12
  const tall = (o.blockers ?? []).filter(b => b.r >= BILL.tall && Math.abs(b.x) > level.half)
  const block = [...lampPosts(level), ...tall]
  const fix = hood ? [hood.door, hood.school, hood.kiosk, ...hood.people] : []
  const flat = hood?.home ? [hood.home.rooms.room.z0 - 0.6, hood.home.rooms.kitchen.z1 + 0.6] as const : null
  /** is (x, z) on side s a place paper may hang, for a bill `w` wide? (`onWall`: also keep off the flat's wall and clear of every blocker) */
  const clear = (s: number, z: number, w: number, x: number, onWall: boolean): boolean => {
    if (z > zTop || z < zEnd) return false
    if (level.crossings.some(c => Math.abs(z - c) < BILL.cross + w / 2)) return false
    if (fix.some(f => Math.hypot(f.x - x, f.z - z) < BILL.fixture + w / 2)) return false
    if (onWall && flat && s < 0 && z > flat[0] - w / 2 && z < flat[1] + w / 2) return false
    if (hood && Math.abs(z - hood.pitch.z) < hood.pitch.d / 2 + BILL.court + w / 2) return false
    return !onWall || block.every(b => Math.sign(b.x) !== s || Math.abs(b.z - z) >= b.r + BILL.view + w / 2)
  }
  const units: BillSpot[][] = [], hoard: BillSpot[][] = [], posts: BillSpot[][] = [], boards: BillSpot[][] = []
  const wallBill = (s: number, z: number, w: number, h: number, layer: number, kind: BillKind, y?: number): BillSpot => {
    const yy = y ?? BILL.foot + h / 2 + r() * (BILL.head - BILL.foot - h)
    return {kind, x: s * (wall - 0.012 * layer), y: yy, z, nx: -s, nz: 0, w, h, tilt: (r() - 0.5) * 0.09, layer, group: 0}
  }
  /** a double-faced bill: one face looks up the street, the other down it */
  const pair = (kind: BillKind, x: number, y: number, z: number, w: number, h: number): BillSpot[] => [1, -1].map(d => ({kind, x, y, z: z + d * 0.012, nx: 0, nz: d, w, h, tilt: 0, layer: 0, group: 0}))
  const fronts = o.fronts ?? []
  for (const s of [-1, 1]) {
    const row = fronts.filter(f => Math.sign(f.s) === s && !f.lift && f.W >= BILL.minFront).sort((a, b) => a.zc - b.zc)
    let lastHoard = Infinity, end = 0
    for (let i = 0; i < row.length; i++) {
      const a = row[i]!, b = row[i + 1]
      // the joint between this front and the next one up the street: a party wall, if they really touch
      if (b && Math.abs((a.zc + a.W / 2) - (b.zc - b.W / 2)) < 1.4) {
        const zj = (a.zc + a.W / 2 + b.zc - b.W / 2) / 2, n = 1 + Math.floor(r() * 3)
        for (let k = 0; k < n; k++) { const h = 0.9 + r() * 0.4, w = h * 0.72, z = zj + (r() - 0.5) * 0.7; if (clear(s, z, w, s * wall, true)) units.push([wallBill(s, z, w, h, k, 'party')]) }
      }
      // a wide front also wears paper at one of its own ends, clear of its door and its shop
      if (a.W >= BILL.endFront) {
        const h = 0.9 + r() * 0.4, w = h * 0.72, z = a.zc + (end++ % 2 ? -1 : 1) * (a.W / 2 - 1.0)
        if (clear(s, z, w, s * wall, true) && units.every(u => Math.sign(u[0]!.x) !== s || Math.abs(u[0]!.z - z) > 1.2)) units.push([wallBill(s, z, w, h, 0, 'party')])
      }
      // a hoarding on a wide front: three sheets side by side, about every hundred and twenty metres
      if (a.W >= 10 && lastHoard - a.zc >= 120 && r() < 0.5) {
        const zc = a.zc + (r() < 0.5 ? -1 : 1) * (a.W / 2 - 2.0), y = 1.0 + 0.7 + r() * 0.5
        if ([-1.0, 0, 1.0].every(d => clear(s, zc + d, 1.0, s * wall, true))) { lastHoard = a.zc; for (const d of [-1.0, 0, 1.0]) hoard.push([wallBill(s, zc + d, 1.0, 1.4, 0, 'hoarding', y)]) }
      }
      // an A-frame board on the pavement outside a wide front, against the building line, never in a doorway
      if (a.W >= BILL.boardFront && r() < 0.55) {
        const z = a.zc + (r() < 0.5 ? -1 : 1) * (a.W / 2 - 1.3), x = s * (level.walk - BILL.boardGap)
        if (clear(s, z, BILL.boardW, x, true)) boards.push(pair('board', x, 0.05 + BILL.boardH / 2, z, BILL.boardW, BILL.boardH))
      }
    }
  }
  // a frame on the pavement side of each lamp post (never crossed by the post), where no crown stands within five metres of it
  for (const p of lampPosts(level)) {
    const s = Math.sign(p.x), x = s * (Math.abs(p.x) + 0.1 + BILL.postW / 2)
    if (!clear(s, p.z, BILL.postW, x, false)) continue
    if (tall.some(t => Math.sign(t.x) === s && Math.abs(t.z - p.z) < BILL.crown)) continue
    posts.push(pair('post', x, BILL.postFoot + BILL.postH / 2, p.z, BILL.postW, BILL.postH))
  }
  const kiosk: BillSpot[] = hood ? [1, -1].map(d => ({kind: 'kiosk' as const, x: hood.kiosk.x, y: 1.42, z: hood.kiosk.z + d * 1.37, nx: 0, nz: d, w: 0.79, h: 1.08, tilt: 0, layer: 0, group: 0})) : []
  // thin the party walls evenly if there are more than the draw takes (everything else always stays, up to the cap)
  const fixed = [...hoard, ...posts, ...boards].flat().length + kiosk.length, room = Math.max(0, cap - fixed)
  let keep = units
  if (units.length > room) { const step = units.length / room; keep = Array.from({length: room}, (_, i) => units[Math.floor(i * step)]!) }
  const out = [...keep, ...hoard, ...posts, ...boards, ...kiosk.map(k => [k])].flat()
  // a unit is its first spot's index: the two faces of a bill share it
  let at = 0; for (const u of [...keep, ...hoard, ...posts, ...boards, ...kiosk.map(k => [k])]) { for (const sp of u) sp.group = at; at += u.length }
  return out.slice(0, cap)
}
