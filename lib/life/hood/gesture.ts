/**
 * LIFE · the hood — GESTURES (the owner's screenplay: "no window of answers when a gesture is enough: lifting the end
 * of the cloth is staying; lifting the coat is walking him"). Pure.
 *
 * Two directed moments, club-agnostic, each ONE picture, one line somebody says, and three things his hands can do.
 *
 *  THE LONG WAY HOME (after "half a flag"). At the barrier, on a night the archive records the club scoring and he has
 *  not lived that goal yet, his mate lowers his end of the banner: "I've got the long way home." Lift the end of the
 *  cloth: the mate stays, and they see it together. Lift his coat: he walks him out, and hears it from the street
 *  (`stand:goal` = heard) — the moment given up for a friend, which the friend keeps. Lay the cloth on the rail: he
 *  stays alone. Only from twelve, only with a mate who knows him, once in a life.
 *
 *  THE WAY HOME (the ending returns to the opening). When the last stage closes: somebody at the door (the child is
 *  nearly grown by then: no "small hand"), a crooked knot. Tie it for them; hold the end while they learn; or give them the scarf and stay with his coat open. Who is at
 *  the door is the life's own: his child if the life has one, else the new supporter he met at the ground, alone.
 */
import {endedAs} from './decided'

export type GestureId = 'long-way' | 'way-home' | 'after-loss' | /** one of the screenplay's chapters, walked into (scenes.ts) */ 'scene' | /** the contact strip (shutter.ts) */ 'print' | /** the away list (trip.ts) */ 'trip'
export type GestureView = {id: GestureId; kickerKey: string; titleKey: string; sayKey: string; /** what the line names (his money) */ sayArgs?: Record<string, string>; picks: {id: string; key: string; args?: Record<string, string>; icon: 'cloth' | 'coat' | 'rail' | 'knot' | 'hold' | 'give' | 'dial' | 'sit' | 'paper'}[]}

export const LONG_WAY = 'longway', ENDING = 'ending'
export const LONG_WAY_AGE = 12
export type LongWay = 'stay' | 'walk' | 'alone'
export type WayHome = 'tie' | 'hold' | 'give'

/** his mate lowers his end tonight? (the caller has already found a goal due on this night) */
export const longWayNow = (o: {age: number; bonds: Readonly<Record<string, number | undefined>>; flags: Readonly<Record<string, unknown>>}): boolean => o.age >= LONG_WAY_AGE && (o.bonds.mate ?? 0) >= 1 && !o.flags[LONG_WAY]
export const LONG_WAY_VIEW: GestureView = {id: 'long-way', kickerKey: 'hood.gesture.long-way.kicker', titleKey: 'hood.gesture.long-way.title', sayKey: 'hood.gesture.long-way.say',
  picks: [{id: 'stay', key: 'hood.gesture.long-way.stay', icon: 'cloth'}, {id: 'walk', key: 'hood.gesture.long-way.walk', icon: 'coat'}, {id: 'alone', key: 'hood.gesture.long-way.alone', icon: 'rail'}]}
/** what the gesture changes: his mate's bond, and whether the goal is still his to see */
export const longWayAfter = (g: LongWay): {mate: number; seesGoal: boolean; lineKey: string} =>
  g === 'stay' ? {mate: 1, seesGoal: true, lineKey: 'hood.gesture.long-way.stay.after'} : g === 'walk' ? {mate: 2, seesGoal: false, lineKey: 'hood.gesture.long-way.walk.after'} : {mate: 0, seesGoal: true, lineKey: 'hood.gesture.long-way.alone.after'}

/** who stands at the door at the end: his child, or the new supporter from the ground */
export const atTheDoor = (bonds: Readonly<Record<string, number | undefined>>): 'child' | 'supporter' => (bonds.child ?? 0) > 0 ? 'child' : 'supporter'
export const wayHomeNow = (flags: Readonly<Record<string, unknown>>): boolean => !flags[ENDING]
export const wayHomeView = (who: 'child' | 'supporter', hasScarf: boolean): GestureView => ({id: 'way-home', kickerKey: 'hood.gesture.way-home.kicker', titleKey: `hood.gesture.way-home.title.${who}`, sayKey: hasScarf ? 'hood.gesture.way-home.say' : 'hood.gesture.way-home.say.theirs',
  picks: [{id: 'tie', key: 'hood.gesture.way-home.tie', icon: 'knot'}, {id: 'hold', key: 'hood.gesture.way-home.hold', icon: 'hold'}, {id: 'give', key: hasScarf ? 'hood.gesture.way-home.give' : 'hood.gesture.way-home.give.theirs', icon: 'give'}]})
export const wayHomeAfter = (g: WayHome): string => `hood.gesture.way-home.${g}.after`

/**
 *  AFTER A LOSS (the owner's report §7: "sadness and disappointment justify going on too … no points for comfort; it is
 *  enough that the person remembers"). The newest night he lived a chapter of, when the archive records the club LOST
 *  it: the next time he stands in the living room, Dad has left the radio on and gone to wash the glasses. Turn it off;
 *  sit down beside him; or take the paper to the mate who was on shift. Nobody says the score. Once a night.
 */
export const comfortFlag = (mission: string) => `comfort:${mission}`
export type Comfort = 'off' | 'sit' | 'paper'
export function comfortFor(o: {done: readonly string[]; nights: Readonly<Record<string, {match?: {result?: string} | null} | undefined>>; flags: Readonly<Record<string, unknown>>}): string | null {
  for (let i = o.done.length - 1; i >= 0; i--) { const id = o.done[i]!, n = o.nights[id]; if (!n) continue
    return endedAs(n as Parameters<typeof endedAs>[0]) === 'lost' && !o.flags[comfortFlag(id)] ? id : null }
  return null
}
export const AFTER_LOSS_VIEW: GestureView = {id: 'after-loss', kickerKey: 'hood.gesture.after-loss.kicker', titleKey: 'hood.gesture.after-loss.title', sayKey: 'hood.gesture.after-loss.say',
  picks: [{id: 'off', key: 'hood.gesture.after-loss.off', icon: 'dial'}, {id: 'sit', key: 'hood.gesture.after-loss.sit', icon: 'sit'}, {id: 'paper', key: 'hood.gesture.after-loss.paper', icon: 'paper'}]}
export const comfortAfter = (g: Comfort): {who: 'dad' | 'mate' | null; lineKey: string} => ({who: g === 'sit' ? 'dad' as const : g === 'paper' ? 'mate' as const : null, lineKey: `hood.gesture.after-loss.${g}.after`})
