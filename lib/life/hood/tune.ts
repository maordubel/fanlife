/**
 * LIFE · the hood — THE DIAL (the owner's screenplay, 0:12–0:45: "to tune the dial by the noise"; the report §5: a
 * skill, not a timer). Pure.
 *
 * On a matchday evening the radio does not simply come on. It is static first, and the station drifts across the dial:
 * the mark swings on the glass, and the press that catches it between the posts brings the voice in. A press outside
 * them is more static and costs nothing; he tries again. A second catch is never needed: once it is in, it stays in for
 * the evening. Dad "turns it with him if he lets go": after `TUNE.help` misses the posts are wider.
 */
export const TUNE = {speed: 2.1, zone: 0.3, wide: 0.5, help: 2} as const
export type Tune = {/** when he put his hand on the dial */ t0: number; /** presses that found only static */ misses: number}
export const tuneStart = (t: number): Tune => ({t0: t, misses: 0})
/** where the station is on the dial, −1 … 1 (it starts at one end: a press without listening finds static) */
export const tuneAt = (u: Tune, t: number): number => Math.cos((t - u.t0) * TUNE.speed)
/** how wide the station is for him now */
export const tuneZone = (u: Tune): number => u.misses >= TUNE.help ? TUNE.wide : TUNE.zone
/** a press: the voice comes in, or it is static and the miss is counted */
export function tunePress(u: Tune, t: number): {in: true} | {in: false; tune: Tune} {
  return Math.abs(tuneAt(u, t)) < tuneZone(u) ? {in: true} : {in: false, tune: {...u, misses: u.misses + 1}}
}
/** the day's flag: the radio is tuned for this evening (a life's day number) */
export const tunedFlag = (day: number) => `home:tuned:${day}`
/** the scarf's end caught in the door: there until he pulls it free, in a life that has not lived a chapter yet */
export const DOOR_SCARF = 'home:doorscarf'
export const doorScarfThere = (o: {done: readonly string[]; flags: Readonly<Record<string, unknown>>}): boolean => o.done.length === 0 && !o.flags[DOOR_SCARF]
/** Mum's line from the hall, once in a life */
export const MUM_LINE = 'home:mum:neighbours'
