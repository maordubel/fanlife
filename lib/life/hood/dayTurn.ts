/**
 * LIFE · the hood: THE DAY TURNS (owner, 26.12.2026: "make a day be a day, that goes into evening, into night, into a new
 * day; give the right feeling of flow"; rule life-a-day-is-a-day). Pure.
 *
 * Until now the hour jumped: a yes snapped the light to the scene's hour, sometimes backward, and between two days there was
 * never a night. Now time only runs forward, and what goes by is SEEN: the light runs over his own street until the hour of the
 * next scene, and whoever has something for him comes to him then.
 *  · `night`: another day. Evening, lamps, night, first light, and he stands at his own door.
 *  · `later`: the same day, a later hour. He stays where he is and the light runs over him.
 */
import {DAY_MINUTES, wrapDay} from './daylight'
import {GATES_EMPTY} from './groundDay'

/** `near`: a scene this close to the clock begins as it is (minutes); `early`: the light stops this long before it, for the walk over;
 *  `still`: seconds he stands, where it goes on, before the day goes on (whoever walks is never cut: roam.ts); `soon`: and then somebody comes; `none`: the hour of a morning nobody has a scene in */
export const TURN = {near: 75, early: 12, still: 4, soon: 1.6, none: 8 * 60 + 20} as const
export type Turn = {k: 'night' | 'later'; /** minutes of the day it lands on */ to: number}

/** minutes from one hour forward to another (0 … 1439) */
export const ahead = (from: number, to: number): number => wrapDay(to - from)
/** is this hour close enough to now, either way round, that nothing has to pass */
export const nearHour = (now: number, hour: number): boolean => { const d = ahead(now, hour); return d <= TURN.near || d >= DAY_MINUTES - TURN.near }

/** on a matchday whose hour has come the clock simply runs on: the turnstile, the grass, the whistle are one afternoon, however long
 *  he took to walk there, until the ground has emptied. An early road (a coach before sunrise) that is already behind him is another day's */
const NOON = 12 * 60
export const runsOn = (clock: number, hour: number): boolean => hour >= NOON && ahead(hour, clock) <= Math.max(TURN.near, GATES_EMPTY - hour)

/**
 * What has to go by before the scene in front of him. `seen` is the last day whose morning he has seen, `today` the story's day.
 * An hour already behind the clock is tomorrow's, whatever the story's calendar says: a clock never runs back. (`onDay`: a moment of
 * the matchday he is living.)
 */
export function turnTo(o: {clock: number; hour: number | null; seen: number; today: number; onDay?: boolean}): Turn | null {
  const hour = o.hour ?? TURN.none, to = wrapDay(hour - TURN.early)
  if (o.today > o.seen) return {k: 'night', to}
  if (o.hour === null || nearHour(o.clock, hour) || (o.onDay && runsOn(o.clock, hour))) return null
  return wrapDay(hour) > wrapDay(o.clock) ? {k: 'later', to} : {k: 'night', to}
}
/** the same for a scene he has already said yes to: it goes by where he stands, and lands on the hour itself */
export const turnFor = (clock: number, hour: number, onDay = false): Turn | null => (nearHour(clock, hour) || (onDay && runsOn(clock, hour)) ? null : {k: 'later', to: wrapDay(hour)})

/** the hour the street's clock waits at while the small moments of the matchday he is living are not over: the crowd is still in its place (groundDay.ts), and no
 *  night falls between the kick-off and the goal however long he took over them */
export const DAY_HOLD = 21 * 60 + 30
export const heldClock = (was: number, now: number, held: boolean, at = DAY_HOLD): number => (held && was <= at && now > at ? at : now)
/** and the morning he plays himself (director.ts → HIS_MATCH) is a morning, however long he took over it */
export const NOON_HOLD = 12 * 60 + 40

/** what goes by at a yes. When what he said yes to belongs to a day whose morning he has not seen (he took a matchday scene in the middle of the week), the
 *  days between go by as a night, and he sets off from his own door; else the hour of it goes by where he stands */
export const turnYes = (o: {clock: number; hour: number; seen: number; today: number; onDay: boolean}): Turn | null =>
  o.today > o.seen ? {k: 'night', to: wrapDay(o.hour)} : turnFor(o.clock, o.hour, o.onDay)

/** the deepest of the night, where the picture is only sky (01:00) */
const DEEP = 60
export type Hours = {from: number; to: number}
const ease = (k: number) => { const u = Math.max(0, Math.min(1, k)); return u * u * (3 - 2 * u) }
/** the hour in a film of one day going by, `k` along it: it sets off slowly and lands softly */
export const laterAt = (h: Hours, k: number): number => wrapDay(h.from + ahead(h.from, h.to) * ease(k))
/** the first half of a night: from now to the deepest of it, setting off slowly */
export const duskAt = (h: Hours, k: number): number => wrapDay(h.from + ahead(h.from, DEEP) * Math.max(0, Math.min(1, k)) ** 1.6)
/** the second half: out of the dark to the hour of the next scene, landing softly */
export const dawnAt = (h: Hours, k: number): number => wrapDay(DEEP + ahead(DEEP, h.to) * (1 - (1 - Math.max(0, Math.min(1, k))) ** 1.8))
/** a night seen from inside his room, whole */
export const roomAt = (h: Hours, k: number): number => (k < 0.5 ? duskAt(h, k * 2) : dawnAt(h, k * 2 - 1))

/** the save: the last day whose morning he has seen. A save from before it has seen today */
export const DAY_SEEN = 'day:seen'
export const daySeen = (flags: Readonly<Record<string, unknown>>, today: number): number => { const n = Number(flags[DAY_SEEN]); return Number.isFinite(n) && flags[DAY_SEEN] !== undefined && flags[DAY_SEEN] !== '' && n <= today ? n : today }
