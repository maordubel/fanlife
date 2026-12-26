/**
 * LIFE · the hood — the picture beside a person's words (owner, 25.12.2026: "a designed, unique profile picture for every character's
 * balloon, always right for the age at the time of the talk, as if they were real people"; rules life-drive-sheets-bind and
 * life-one-face-every-club). One set for every club: the same sheets and plates the heads in the street are made from
 * (scripts/life/faces/portraits.py). What a person wears in the club's colour is grey in the picture; `cloth` is where the club's
 * colour goes (components/clubs/life/hood/Portrait.tsx). Pure.
 */
import DATA from './portraits.json'
import {isMother} from './looks'

const HAVE = DATA as Readonly<Record<string, number>>, AT = '/life/assets/portraits/'

/** the years that show on a family's faces, and on his friends' (they are his age): 0 as they were, then greyer. The heads read it too (human.ts) */
export function eraOf(who: 'parent' | 'friend' | 'hero', year: number): number {
  if (who === 'parent') return year >= 2022 ? 3 : year >= 2006 ? 2 : year >= 1990 ? 1 : 0
  return year >= (who === 'hero' ? 2020 : 2018) ? 2 : 0
}
/** the hood's ids and the cast book's, to the picture's own name */
const NAME: Readonly<Record<string, string>> = {hero: 'pogi', pogi: 'pogi', dad: 'kobi', kobi: 'kobi', mum: 'rachel', rachel: 'rachel', mate: 'ofir', ofir: 'ofir', elder: 'barry', uli: 'driver', shopkeeper: 'kiosk', 'batya-pot': 'neighbour', 'ilan-broadcast': 'ilan'}
const FRIENDS = new Set(['ofir', 'amit', 'efi', 'keren'])

/** whose picture, at the hero's age and the street's year; null: nobody has drawn him, the balloon shows his initial */
export function portraitId(who: string, age: number, at: number | null): string | null {
  const year = at ?? 1978 + age // a street with no year of its own: the first two clubs' boy
  const n = isMother(who) ? 'rachel' : NAME[who] ?? who.replace(/^crowd-/, '')
  // next door is Ilan until 1999 and Batya from 2000 (rule life-cast-is-the-workers)
  const id = n === 'neighbour' && year < 2000 ? 'ilan' : n
  if (id === 'pogi') return age < 9 ? 'pogi-6' : age < 13 ? 'pogi-12' : age < 19 ? 'pogi-15' : eraOf('hero', year) ? 'pogi-adult-2' : 'pogi-adult'
  if (id === 'kobi' || id === 'rachel') { const e = eraOf('parent', year); return e > 2 ? id + '-3' : e > 1 ? id + '-2' : id }
  if (FRIENDS.has(id)) {
    // Keren's nineties picture is hers from thirteen to thirty-one
    const stage = age < 13 ? id : age < 19 || id === 'keren' && age < 32 ? id + '-teen' : age < 32 && HAVE[id + '-young'] !== undefined ? id + '-young' : eraOf('friend', year) && HAVE[id + '-adult-2'] !== undefined ? id + '-adult-2' : id + '-adult'
    return HAVE[stage] !== undefined ? stage : id
  }
  return HAVE[id] !== undefined ? id : null
}
export function portraitOf(who: string, age: number, year: number | null): string | null { const id = portraitId(who, age, year); return id ? AT + id + '.webp' : null }
export const ours = (src: string): boolean => src.startsWith(AT)
/** the mask that goes with one of these pictures; null for any other picture */
export function clothOf(src: string): string | null { const id = src.startsWith(AT) ? src.slice(AT.length, -5) : ''; return id && HAVE[id] ? AT + id + '-c.webp' : null }
