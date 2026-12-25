/**
 * LIFE · Ussishkin — every seat, one by one, as the shells stood in 2003-2005 (A 01:37, D 0:28, A 03:27-03:57). One list
 * for the game's skin (`rush-render/look/hallBowl.ts`) and for the reference pairs Blender renders, so what is compared
 * with the video is what the game draws. Pure: numbers and a paint class, never a colour (the colour is the club's).
 */
import {bankSpan, HALL, HALL_STANDS, rowDepth, rowHeight, aisleRows, S1_LETTERS, type BowlStand} from './hall'

/** what a shell is: S1's checkerboard (`a`, `b`) and its lettering, S2's pale shells and its dark block, E2's plain rows */
export type SeatPaint = 'a' | 'b' | 'letter' | 'pale' | 'dark' | 'end'
export type HallSeat = {stand: string; row: number; /** along the bank */ a: number; /** the tread's height */ y: number; /** from the lip */ d: number; paint: SeatPaint}

/** the shells' spacing along a row, from S1's lettering (17 shells between two stairs, A 01:37) */
export const SEAT_PITCH = 0.456

/** S2's shells that were gone (A 03:31, 03:35): row from the front, place along it; the seventh row's stub by the oblique wall had none */
const S2_GONE: readonly (readonly [number, number])[] = [[7, -7.02], [5, -7.87], [11, -2.89], [2, 2.2], [6, 5.7]]

/** a row's stretches of seats between its ends and its stairs */
export function rowRuns(s: BowlStand, r: number): [number, number][] {
  const mid = rowDepth(s, r) - s.tread / 2, [a0, b1] = bankSpan(s, mid),
    // where the oblique wall has taken a stair, the row stops at the stair's near side (A 03:35)
    a1 = s.cut ? Math.min(b1, ...s.aisles.filter(m => r >= aisleRows(s, m) && b1 > m - HALL.aisle).map(m => m - HALL.aisle + 0.08)) : b1, lo = s.from ? s.from[r]! : a0
  const cuts = s.face === 'x0' ? (s.stairs ?? []).map(m => [m - 0.5, m + 0.5] as const) : s.aisles.filter(m => r < aisleRows(s, m)).map(m => [m - HALL.aisle, m + HALL.aisle] as const)
  const out: [number, number][] = []; let a = lo + 0.08
  for (const [p, q] of [...cuts].sort((x, y) => x[0] - y[0])) { if (p - a > SEAT_PITCH) out.push([a, p]); a = Math.max(a, q) }
  if (a1 - 0.08 - a > SEAT_PITCH) out.push([a, a1 - 0.08])
  return out
}

export function hallSeats(stands: readonly BowlStand[] = HALL_STANDS): HallSeat[] {
  const out: HallSeat[] = []
  for (const s of stands) for (let r = 0; r < s.rows; r++) {
    const y = rowHeight(s, r), d = rowDepth(s, r) - s.tread * 0.55
    for (const [lo, hi] of rowRuns(s, r)) {
      const n = Math.floor((hi - lo) / SEAT_PITCH + 0.12), step = (hi - lo) / n, c = (lo + hi) / 2
      // S1's three lettered blocks are counted from E1 toward E2, the way the club's name reads from the court
      const block = s.id === 'near' ? (c > 3 && c < 11.5 ? 0 : c > -5.8 && c < 3 ? 1 : c < -5.8 ? 2 : -1) : -1
      for (let k = 0; k < n; k++) {
        const at = lo + (k + 0.5) * step
        if (s.id === 'far' && S2_GONE.some(([q, u]) => q === r && Math.abs(at - u) < step / 2 + 0.01)) continue
        const paint: SeatPaint = s.id === 'near'
          ? (S1_LETTERS[block]?.[r]?.[k] === 'b' ? 'letter' : (k + r) % 2 ? 'a' : 'b')
          : s.id === 'far' ? (r >= 3 && r <= 7 && c > s.aisles[0]! && c < s.aisles[1]! ? 'dark' : 'pale') : 'end'
        out.push({stand: s.id, row: r, a: s.id === 'near' ? hi - (k + 0.5) * step : at, y, d, paint})
      }
    }
  }
  return out
}
