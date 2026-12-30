/**
 * LIFE · the hood — FREE ROAM (owner, 30.12.2026: "stop jumping him in a film to the mission when he chose to walk the
 * map. Let him roam, by the real minutes of the clock, the way GTA and The Sims do"; rule life-free-roam). Pure.
 *
 * GTA leaves the mission at its mark and the map to the player; The Sims never stops the clock, and whoever does not come
 * misses the evening. Both, here:
 *   · He walks off by his own will, and he is ROAMING. No film of hours going by, no walk set off after him, no cut.
 *   · The clock runs as it always does, and the light with it. A night passes over him where he is.
 *   · He is guided by what he does: whoever covers new ground is left alone for minutes, whoever goes round in
 *     circles is shown the way at once.
 *   · After ten real minutes a small thing whose hour has gone by is gone. A chapter is never lost: it waits for its next day.
 */
export const ROAM = {
  /** he has walked off: this far from where the last thing left him, m */ off: 22,
  /** back where it goes on: this near to whoever has it, or to his own door, m */ near: 13,
  /** hands off the stick this long, and he waits rather than walks (people may come over to him), s */ rest: 14,
  /** real seconds of roaming before each quiet word: where it is, then the way, then that it will not wait for good */ words: [150, 300, 480],
  /** real seconds of roaming before a small thing can pass him by */ miss: 600,
  /** new ground is counted in squares this wide, m, over this many seconds of walking; fewer new ones than `few` is a man going round in circles */ cell: 14, look: 40, few: 3,
  /** a new day begins at this hour by itself (minutes of the day) */ dawn: 6 * 60,
} as const

type P = {x: number; z: number}
export type Roam = {
  /** where his life stands (what he lived, what he said yes to, the step of it), and where he stood when that began */ key: string; from: P
  /** the thing in front of him: it can become another one while he is out, and he is out all the same */ thing: string | null
  /** he has walked off, and how long he has been out by his own will, real seconds */ off: boolean; free: number
  /** seconds with no hand on the stick */ still: number
  /** seconds of walking since the last count, the new squares in it, and every square he has been in */ walked: number; fresh: number; seen: ReadonlySet<string>
  /** he goes round in circles */ lost: boolean
  /** how many of the quiet words were said */ said: number
}
export const newRoam = (key: string, from: P, thing: string | null = null): Roam => ({key, thing, from: {...from}, off: false, free: 0, still: 0, walked: 0, fresh: 0, seen: new Set(), lost: false, said: 0})
const cellOf = (p: P): string => `${Math.floor(p.x / ROAM.cell)}:${Math.floor(p.z / ROAM.cell)}`

/** one step. `hand` that his own hand walks him now; `marks` where it goes on (whoever has it, his own door) */
export function roamStep(r: Roam, o: {dt: number; key: string; thing: string | null; at: P; hand: boolean; marks: readonly P[]}): Roam {
  if (o.key !== r.key) return newRoam(o.key, o.at, o.thing)
  if (o.thing !== r.thing) r = {...r, thing: o.thing, free: 0, said: 0}
  const near = o.marks.some(m => Math.hypot(m.x - o.at.x, m.z - o.at.z) <= ROAM.near)
  const off = near && !o.hand ? false : r.off || (o.hand && Math.hypot(o.at.x - r.from.x, o.at.z - r.from.z) > ROAM.off)
  const n: Roam = {...r, off, still: o.hand ? 0 : r.still + o.dt, free: r.free + (off ? o.dt : 0)}
  if (r.off && !off) { n.from = {...o.at}; n.lost = false }
  if (!o.hand) return n
  n.walked = r.walked + o.dt
  const c = cellOf(o.at); if (!r.seen.has(c)) { n.seen = new Set(r.seen).add(c); n.fresh = r.fresh + 1 }
  if (n.walked >= ROAM.look) { n.lost = n.fresh < ROAM.few; n.walked = 0; n.fresh = 0 }
  return n
}

/** he is out by his own will: nothing is played over it and nobody is sent after him */
export const roaming = (r: Roam): boolean => r.off
/** nobody walks over to a man who is walking; to one who has stood a while, they may */
export const maybeCome = (r: Roam): boolean => !r.off || r.still >= ROAM.rest
/** the quiet word that is due (1 where it is, 2 the way, 3 it will not wait for good); null: none now */
export const wordDue = (r: Roam, tips: boolean): number | null => (tips && r.off && r.said < ROAM.words.length && r.free >= ROAM.words[r.said]! ? r.said + 1 : null)

/** the clock has crossed `at` on its way from `was` to `now` (minutes of the day, round midnight too) */
export const crossed = (was: number, now: number, at: number): boolean => { const D = 1440, w = (v: number) => ((v % D) + D) % D, d = w(now - was); return d > 0 && d < D / 2 && w(at - was) > 0 && w(at - was) <= d }

/** a small thing whose hour went by while he was away for ten real minutes is gone: only what the life can go on without */
export const passes = (r: Roam, o: {small: boolean; hour: number | null; was: number; now: number; late: number}): boolean =>
  o.small && r.off && r.free >= ROAM.miss && (o.hour === null || crossed(o.was, o.now, o.hour + o.late) || crossed(o.was, o.now, ROAM.dawn))

/** the flag a thing that passed him by leaves in the life (order.ts → expired) */
export const passedFlag = (id: string): string => `passed:${id}`
