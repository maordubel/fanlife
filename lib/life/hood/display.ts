/**
 * LIFE · the hood — THE DISPLAY (the owner's report §5: "confetti and a display: you fold, choose, and mark when to
 * lift … matching a picture seen from far off, and timing between friends … a crooked sheet stays crooked in the
 * photograph"). Pure.
 *
 * As the teams come out, a card is passed down the row to him. The whole end lifts on three. The mark swings and the
 * row counts: one, two, three. It is counting, not aim and not rhythm: ONE press, on the third beat. On one or two his
 * card is up before the rest and the letter stands alone for a breath; after three it comes up late and the stand
 * across the way cheers it anyway. Whatever it was, that is how it is in the photograph (shutter.ts takes it later).
 * Once a matchday. Nothing is lost by a card that went up alone.
 */
export const DISPLAY = {from: 12, speed: 2.1, zone: 0.4, on: 3, /** a breath with the card in his hands before the row starts to count */ lead: 2.4} as const
/** the count's own clock: nothing moves during the breath before it */
const tau = (d: {t0: number}, t: number) => Math.max(0, t - d.t0 - DISPLAY.lead)
export type Lift = 'clean' | 'early' | 'late'
export type Display = {t0: number; /** the last count the row has said aloud: 0…3 */ said: number; lift: Lift | null}
export type DisplayEvent = {k: 'count'; n: number} | {k: 'lift'; how: Lift}
export const displayFlag = (dayKey: string) => `display:${dayKey}`, CLEAN_LIFTS = 'display:clean'
export const displayStart = (t: number): Display => ({t0: t, said: 0, lift: null})
/** the mark, −1 … 1: a count is said when it crosses the middle */
export const displayAim = (d: Display, t: number): number => Math.cos(tau(d, t) * DISPLAY.speed)
/** which count is nearest now: 1, 2, 3 … (the crossings of the middle) */
export const countNow = (d: Display, t: number): number => Math.round(tau(d, t) * DISPLAY.speed / Math.PI - 0.5) + 1
/** the one press: on three it goes up with the end */
export function displayPress(d: Display, t: number): {d: Display; ev: DisplayEvent[]} {
  if (d.lift) return {d, ev: []}
  const n = countNow(d, t), on = Math.abs(displayAim(d, t)) < DISPLAY.zone
  // (before the third crossing it is early, after it late; between the posts on three it is with the end)
  const how: Lift = n === DISPLAY.on && on ? 'clean' : tau(d, t) * DISPLAY.speed / Math.PI - 0.5 < DISPLAY.on - 1 ? 'early' : 'late'
  return {d: {...d, lift: how}, ev: [{k: 'lift', how}]}
}
/** time passing: the row counts aloud; with three long said and his card still down, it comes up late */
export function displayStep(d: Display, t: number): {d: Display; ev: DisplayEvent[]} {
  if (d.lift) return {d, ev: []}
  const ev: DisplayEvent[] = []; let n = d
  const at = tau(d, t) * DISPLAY.speed / Math.PI - 0.5 // (0 at the first crossing, 1 at the second …)
  const said = Math.max(0, Math.min(DISPLAY.on, Math.floor(at) + 1))
  if (said > n.said) { for (let c = n.said + 1; c <= said; c++) ev.push({k: 'count', n: c}); n = {...n, said} }
  if (at > DISPLAY.on) { n = {...n, lift: 'late'}; ev.push({k: 'lift', how: 'late'}) }
  return {d: n, ev}
}
/** a card comes down the row: old enough, the teams are out, not yet lifted this matchday */
/** (a match scene, rule life-matchday-day A: something to hold up in every one, so the card comes down the row at any age;
 *  a child lifts it with whoever brought him) */
export const canLift = (o: {age: number; kicked: boolean; flags: Readonly<Record<string, unknown>>; dayKey: string; scene?: boolean}): boolean => (o.age >= DISPLAY.from || !!o.scene) && o.kicked && !o.flags[displayFlag(o.dayKey)]
export const DISPLAY_KEYS = ['hood.display.use', 'hood.display.press', 'hood.display.start', 'hood.display.start.sub', 'hood.display.label', 'hood.display.count.1', 'hood.display.count.2', 'hood.display.count.3', 'hood.display.clean', 'hood.display.clean.sub', 'hood.display.early', 'hood.display.early.sub', 'hood.display.late', 'hood.display.late.sub'] as const
