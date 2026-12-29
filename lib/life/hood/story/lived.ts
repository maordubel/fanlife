/**
 * LIFE · the hood: THE CLUB'S OWN NIGHTS ARE LIVED (28.12.2026; rule life-football-is-the-spine). Pure.
 *
 * The biggest nights of a club's track (the cup final, the Double, the night the defeat was turned round) used to walk him
 * to the ground and then send him straight home for a last word: the match itself never happened. Now a station at the
 * ground is lived like a chapter's night: the gate, his place, kick-off, the match to its whistle.
 *
 * What a station says about itself, as data:
 *  · `turn`: when it asks him. `gate`: as he comes in; a number: that minute of the match (`liveMatch.ts → momentAt`: 121 is
 *    the kicks); `whistle`: when it is over; `home`: at home, before the last word.
 *  · `end`: where its last line is said. `stand`: by the one beside him, after the whistle; `home`: he walks home with the
 *    night in him, and whoever sent him is waiting there.
 *  · `meet`: a word written for the ground (the way reaches it first): the one beside him says it once the match is on.
 *  · `last`: the line said after the whistle, where it is not the station's own (`story.s.<id>.end`).
 * Nothing here knows a club: every track may use it.
 */
import type {Mission} from './types'

export type TurnAt = 'gate' | 'whistle' | 'home' | number
export type Lived = {turn: TurnAt; end: 'stand' | 'home'; meet?: Readonly<Record<string, string>>; last?: string}
export type LivedEnd = 'full-time' | 'left'

/** how this night of his ended for him, kept with the life: `end|who was beside him|the minute he left` */
export const livedFlag = (mission: string): string => `lived:${mission}`
export const livedMark = (o: {end: LivedEnd; by: string | null; minute: number}): string => `${o.end}|${o.by ?? ''}|${o.minute}`
export function livedAs(flags: Readonly<Record<string, unknown>>, mission: string): {end: LivedEnd; by: string | null; minute: number} | null {
  const v = flags[livedFlag(mission)]; if (typeof v !== 'string') return null
  const [end, by, minute] = v.split('|')
  return end === 'full-time' || end === 'left' ? {end, by: by || null, minute: Number(minute) || 0} : null
}
/** the word he is met with at his place has been said */
export const metAt = (mission: string): string => `lived:met:${mission}`

/** the turn is put to him inside the match (or not at all, when he was not there for it): never on the road, never guessed for him */
export const turnInMatch = (m: Pick<Mission, 'lived'> | null | undefined): number | null => (typeof m?.lived?.turn === 'number' ? m.lived.turn : null)
/** the turn may stay unasked: the moment it speaks of did not come to him */
export const mayPass = (m: Pick<Mission, 'lived' | 'turnAfterGame' | 'turnAtWhistle'>): boolean => !!m.turnAfterGame || !!m.turnAtWhistle || turnInMatch(m) !== null
