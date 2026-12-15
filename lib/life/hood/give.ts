/**
 * LIFE · the hood — GIVING A THING AWAY (GOLD bible U28 personal item → U08 transfer; P0 "Ownership: one owner, memory
 * names recipient; no double-spend"). Pure.
 *
 * A thing he kept (the cupboard's shelf) can be given to one of the street's people, once, by his own hand: it leaves his
 * keeps, the ownership flag names who has it now (the indicators and the story already read `owner:<thing>`), and a
 * memory flag says it was a gift and to whom, so a later chapter can remember it. Asked twice, nothing changes the second
 * time. The first shirt and a scarf round his neck are never given from here (the story gives those, when it does).
 */
import type {StoryState} from './story/types'

export const GIVE_TO = ['dad', 'mate', 'neighbour', 'kiosk'] as const
export type GiveTo = typeof GIVE_TO[number]
export const giftFlag = (thing: string) => `gift:${thing}`
const KEEP_ONLY: ReadonlySet<string> = new Set(['shirt'])

export const canGive = (s: Pick<StoryState, 'keeps' | 'flags'>, thing: string): boolean => s.keeps.includes(thing) && !KEEP_ONLY.has(thing) && !s.flags[giftFlag(thing)]

/** the state after the gift, or null when it cannot be given (not his, already given, one he keeps) */
export function give<S extends Pick<StoryState, 'keeps' | 'flags'>>(s: S, thing: string, to: GiveTo): S | null {
  if (!canGive(s, thing) || !GIVE_TO.includes(to)) return null
  return {...s, keeps: s.keeps.filter(k => k !== thing), flags: {...s.flags, [`owner:${thing}`]: to, [giftFlag(thing)]: to}}
}
