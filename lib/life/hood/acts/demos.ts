/**
 * LIFE · the hood — THE DEMOS: what the ghost hand does on the intro card (round 4). Each act's demo is a short gesture
 * worked out from a fresh copy of the act (`DEMO.seed`), so the hand drags the real coin to the real sill, turns the real
 * hole round to the finger stop, and the playfield answers exactly as it will for him. Pure: a list of strokes in time;
 * `demoInputs` turns them into the act's own inputs between two moments, `demoCursor` says where the finger is.
 * Coordinates are 0..1 across the playfield.
 */
import type {ActInput, ActState, Pt} from './acts'
import {variantOf} from './registry'
import {COINS, DRAWER, RADIO, stickerX} from './acts'
import {DIAL, holeAt, holeIndex, needTurn, pileX, stkX, STK, KIT} from './cards'
import {POCKET, NEEDED, jobX, YES} from './last'
import {SPOT} from './chapters2'
import {COLUMN} from './paths'
import {goldDemo} from './demos-gold'
import {STREET, keeperAt, type Street} from './scenes/street-football'
import {cardAt, RAIL, type Rail} from './scenes/shirt-memory'
import {FARE, type Fare} from './scenes/bus-fare'

/** one touch: down at the first point at `at` seconds, through the points over `dur`, up at the last */
export type Stroke = {at: number; dur: number; pts: Pt[]}
const P = (x: number, y: number): Pt => ({x, y})
const lerp = (a: Pt, b: Pt, k: number): Pt => ({x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k})
const ease = (k: number) => k * k * (3 - 2 * k)

/** where along a stroke the finger is at `k` (0..1), the path eased so it reads as a hand */
export function along(pts: readonly Pt[], k: number): Pt {
  if (pts.length === 1) return {...pts[0]!}
  const e = ease(Math.max(0, Math.min(1, k))), seg = e * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(seg))
  return lerp(pts[i]!, pts[i + 1]!, seg - i)
}

/** the inputs a demo gives between `t0` (exclusive) and `t1` (inclusive), in order; `ms`: the act's own clock in ms */
export function demoInputs(strokes: readonly Stroke[], t0: number, t1: number): ActInput[] {
  const out: ActInput[] = []
  for (const s of strokes) {
    const end = s.at + s.dur
    if (s.at > t0 && s.at <= t1) out.push({k: 'down', p: {...s.pts[0]!}, t: s.at * 1000})
    if (end > t0 && s.at <= t1 && t1 > s.at) { const at = Math.min(t1, end); if (at > s.at) out.push({k: 'move', p: along(s.pts, (at - s.at) / s.dur), t: at * 1000}) }
    if (end > t0 && end <= t1) out.push({k: 'up', p: {...s.pts[s.pts.length - 1]!}, t: end * 1000})
  }
  return out
}

/** where the ghost finger is at `t`, and whether it presses (null: off the glass, between strokes) */
export function demoCursor(strokes: readonly Stroke[], t: number): {p: Pt; down: boolean} | null {
  for (const s of strokes) {
    if (t >= s.at - 0.35 && t < s.at) return {p: {...s.pts[0]!}, down: false}
    if (t >= s.at && t <= s.at + s.dur) return {p: along(s.pts, (t - s.at) / s.dur), down: true}
    if (t > s.at + s.dur && t < s.at + s.dur + 0.3) return {p: {...s.pts[s.pts.length - 1]!}, down: false}
  }
  return null
}

const arc = (c: Pt, r: number, a0: number, a1: number, aspect: number, n = 10): Pt[] => Array.from({length: n + 1}, (_, i) => { const a = a0 + (a1 - a0) * i / n; return P(c.x + Math.cos(a) * r / aspect, c.y + Math.sin(a) * r) })
const tap = (at: number, p: Pt): Stroke => ({at, dur: 0.12, pts: [p]})

/** the demo of an act: its gesture on this very state (null: the act has none of its own, and the shell plays its TAP way) */
export function demoOf(s: ActState): Stroke[] | null {
  const own = variantOf(s); if (own) return own.demo(s as never)
  const x = s as unknown as Record<string, unknown>
  switch (s.act) {
    // lift the aerial first (up from its tip), then run the needle to the station
    case 'radio-dial': { const d = x.dial as number, st = x.station as number, y = RADIO.dialBand + 0.2; return [{at: 0.15, dur: 0.6, pts: [P(0.78, 0.29), P(0.57, 0.1)]}, {at: 0.95, dur: 1.2, pts: [P(d, y), P(st + 0.06, y), P(st, y)]}] }
    case 'phone-call': {
      const k = holeIndex((x.number as number[])[0]!), h = holeAt(k), a0 = Math.atan2(h.y - DIAL.c.y, (h.x - DIAL.c.x) * DIAL.aspect)
      return [{at: 0.3, dur: 1.4, pts: arc(DIAL.c, DIAL.r, a0, a0 + needTurn(k), DIAL.aspect, 14)}]
    }
    case 'coin-count': { const c = (x.coins as {p: Pt; washer?: boolean}[]).find(q => !q.washer)!; return [{at: 0.3, dur: 1.1, pts: [c.p, P(c.p.x, c.p.y + 0.12), P(0.3, COINS.sillY + 0.06)]}] }
    case 'packet-open': return x.open ? [tap(0.3, P(stickerX(0, (x.stickers as unknown[]).length), 0.45)), {at: 0.9, dur: 0.6, pts: [P(stickerX(0, (x.stickers as unknown[]).length), 0.45), P(0.85, 0.5)]}] : [{at: 0.3, dur: 1.6, pts: [P(0.2, 0.32), P(0.5, 0.31), P(0.8, 0.32)]}]
    case 'sticker-triangle': return [{at: 0.3, dur: 0.4, pts: [P(stkX(0), STK.cardY + 0.05), P(stkX(0), STK.cardY - 0.1)]}, {at: 1.2, dur: 0.6, pts: [P(stkX(0), STK.cardY), P(stkX(0) + 0.25, STK.cardY)]}]
    case 'kit-detective': {
      const items = x.items as {p: Pt; mark: boolean; kind: number}[], k = items[0]!, piles = x.piles as number
      const pile = x.v === 'coins' || x.v === 'match' ? k.kind : x.v === 'shirts' ? (k.mark ? 2 : 0) : x.v === 'tasks' ? (x.stayer as number) : 0
      return [{at: 0.3, dur: 1.2, pts: [k.p, P(k.p.x, (k.p.y + KIT.pileY) / 2), P(pileX(pile, piles), KIT.pileY + 0.06)]}]
    }
    case 'spot-the-shirt': { const real = x.real as number, pos = x.pos as number[]; return [{at: 0.2, dur: 1.4, pts: [P(SPOT.x[0], SPOT.y), P(SPOT.x[1], SPOT.y - 0.05), P(SPOT.x[2], SPOT.y)]}, tap(1.95, P(SPOT.x[pos[real]!]!, SPOT.y))] }
    case 'programme-hunt': { const sp = x.spot as Pt; return [{at: 0.2, dur: 1.9, pts: [P(0.5, 0.5), P(0.3, 0.35), P(sp.x + 0.05, sp.y + 0.03), sp]}] }
    case 'drawer-pull': {
      // pull down on the handle so each pull lands on the count (the beat)
      const b = DRAWER.beatS, end1 = Math.ceil(0.6 / b) * b, end2 = end1 + b
      return [{at: end1 - 0.35, dur: 0.35, pts: [P(0.5, 0.45), P(0.5, 0.62)]}, {at: end2 - 0.35, dur: 0.35, pts: [P(0.5, 0.47), P(0.5, 0.64)]}]
    }
    case 'pocket-check': { const k = (x.items as {kind: string; p: Pt}[]).find(q => q.kind === NEEDED[0])!; return [{at: 0.3, dur: 1.2, pts: [k.p, P((k.p.x + POCKET.at.x) / 2, k.p.y - 0.05), POCKET.at]}] }
    case 'three-yeses': {
      const jobs = x.jobs as {night: number}[], free = x.free as number[][], who = free.findIndex(f => f.includes(jobs[0]!.night))
      return [{at: 0.3, dur: 1.3, pts: [P(jobX(0), YES.jobY), P((jobX(0) + jobX(who)) / 2, 0.4), P(jobX(who), YES.personY)]}]
    }
    case 'one-exposure': { const cx = x.cx as number; return [{at: 0.3, dur: 1.2, pts: [P(cx, 0.45), P(cx + 0.04, 0.38), P(cx + 0.05, 0.3)]}, tap(1.85, P(0.5, 0.93))] }
    case 'ticket-desk': { const c = (x.cards as string[])[x.at as number]; const dir = c === 'written' ? -1 : 1; return [{at: 0.4, dur: 0.7, pts: [P(0.5, 0.42), P(0.5 + dir * 0.32, 0.47)]}] }
    case 'print-room': return [{at: 0.3, dur: 1.2, pts: [P(0.5, 0.12), P(0.5, 0.5), P(0.5, 0.86)]}]
    case 'fanzine-deadline': {
      const src = x.source as number, line = src === 0 ? 1 : 0, y = COLUMN.top + line * COLUMN.h + COLUMN.h / 2
      return [{at: 0.4, dur: 0.6, pts: [P(0.25, y), P(0.8, y)]}]
    }
    // a swipe up into the side Ofir is leaving
    case 'street-football': { const st = s as unknown as Street, tx = keeperAt(st, 0.75 + STREET.flyS) > 0.5 ? STREET.postL + 0.05 : STREET.postR - 0.05, k = 0.3 / (STREET.ball.y - STREET.line); return [{at: 0.5, dur: 0.25, pts: [P(STREET.ball.x, 0.8), P(STREET.ball.x + (tx - STREET.ball.x) * k, 0.5)]}] }
    // after the look, the first shirt and its twin
    case 'shirt-memory': { const c = (s as unknown as Rail).cards, j = c.findIndex((q, k) => k > 0 && q.cut === c[0]!.cut && q.home === c[0]!.home); return [tap(RAIL.lookS + 0.15, cardAt(0)), tap(RAIL.lookS + 0.55, cardAt(j))] }
    // the big coin from the palm to the tray
    case 'bus-fare': { const c = [...(s as unknown as Fare).coins].filter(q => !q.washer).sort((a, b) => b.v - a.v)[0]!; return [{at: 0.3, dur: 1.2, pts: [c.p, P((c.p.x + FARE.tray.x) / 2, 0.62), FARE.tray]}] }
    default: return goldDemo(s as unknown as {act: string} & Record<string, unknown>)
  }
}
