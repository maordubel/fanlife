/**
 * LIFE · the hood — THE ENDING (the owner's screenplay, season 5 and "the last shot"; story round 1.12.2026). Pure.
 *   · THE LAST AWAY DAY (owner, 14.12.2026): the life began with Dad taking him to the ground on his shoulders and ends
 *     with him taking Dad to a match abroad (`last-away`, LAST.03–04); THE WAY HOME is the epilogue of that trip: back
 *     from abroad, the route learned at eight (`the-way-in`) walked back, ground → home, and the door;
 *   · THE END CARD: one sentence from his real choice at the door, the date and the club, and "Where were you?".
 *     A result reaches it only as the archive row of the last night he lived (the spoiler gate's `result`), never otherwise;
 *   · THE SHARE: offered only after the last shot has played; made in the browser, nothing posted by us, nothing personal.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'
import {view} from '../spoiler'
import type {Mission, StoryState} from './types'
import type {PlaceId} from '../types'

/** the places a way walks, in order: where things are fetched and reached, then the last step's place (talks are not places) */
export function routeOf(m: Mission, approach: string): PlaceId[] {
  const a = m.approaches.find(x => x.id === approach)
  if (!a) return []
  const out: PlaceId[] = []
  for (const s of [...a.steps, m.converge]) { const p = s.do === 'talk' ? null : s.at; if (p && out[out.length - 1] !== p) out.push(p) }
  return out
}
/** the way he learned at eight: the way in on his own feet (the short cut, not Dad's hand) */
export const WAY_IN = {mission: 'the-way-in', approach: 'short-cut'} as const
export const LAST = 'the-way-home'
/** the flag the last shot sets when it has played: only then is the share offered */
export const LAST_SHOT = 'ending:shot'

export type EndChoice = 'tie' | 'hold' | 'give'
/**
 * WHO HE BECAME × WHO CAME × WHAT HE DID AT THE DOOR (owner, 17.12.2026: 12+ endings; always Dad abroad at the end, his own
 * child there depending on the route). Nine lives he can have lived, four companies on the last away day, three answers at
 * the door: 108 end cards, each read from what he really did (story flags, the people's dramas, the Box), never chosen
 * from a menu at the end.
 */
export const BECAME = ['organiser', 'keeper', 'ultra', 'traveller', 'member', 'exile', 'returned', 'family', 'there'] as const
export type Became = typeof BECAME[number]
export const COMPANY = ['dad', 'dad-child', 'dad-mate', 'all'] as const
export type Company = typeof COMPANY[number]
type Lived = Pick<StoryState, 'flags' | 'keeps' | 'bonds'>
const chose = (f: Lived['flags'], id: string, ...c: string[]) => typeof f[`dr:${id}`] === 'string' && c.includes(String(f[`dr:${id}`]))
export function becameOf(s: Lived): Became {
  const f = s.flags, keep = (k: string) => s.keeps.includes(k)
  if (chose(f, 'gx-mic-03', 'names') || chose(f, 'asaf-looking', 'lead') || chose(f, 'yosef-eight', 'names', 'kit') || (keep('first-list') && chose(f, 'uli-list', 'list'))) return 'organiser'
  if (chose(f, 'gx-sok-03', 'write') || chose(f, 'gx-sok-04', 'frame', 'names') || (keep('tin-of-stubs') && chose(f, 'gx-sok-02', 'lists'))) return 'keeper'
  const lean = f['story:lean']
  if (lean === 'far') return f['story:came-home'] ? 'returned' : 'exile'
  if (lean === 'ultras') return 'ultra'
  if (lean === 'away') return 'traveller'
  if (lean === 'member') return 'member'
  if (lean === 'family') return 'family'
  return 'there'
}
export function companyOf(s: Lived): Company {
  const child = !!s.flags['story:parent'] && (s.bonds.child ?? 0) >= 2, mate = s.flags['story:mate'] === 'back'
  return child && mate ? 'all' : child ? 'dad-child' : mate ? 'dad-mate' : 'dad'
}

export type EndCard = {lineKey: string; becameKey: string; becameLineKey: string; companyKey: string; club: string; /** the last night he lived, as the archive records it (null: no dated night) */ night: {date: string; result: string | null} | null; askKey: string; share: boolean}

/** the last dated night he lived: its date, and its result as the archive row records it */
export function lastLived(done: readonly string[], nights: Readonly<Record<string, ArchiveRef>>): {date: string; result: string | null} | null {
  for (let i = done.length - 1; i >= 0; i--) { const n = nights[done[i]!]; if (n) { const v = view(n, 'result'); return {date: v.date, result: v.result} } }
  return null
}

/** the end card: null until the last chapter is lived and he has answered at the door */
export function endCard(s: Pick<StoryState, 'done' | 'flags'> & Partial<Pick<StoryState, 'keeps' | 'bonds'>>, o: {club: string; nights: Readonly<Record<string, ArchiveRef>>; ending: unknown}): EndCard | null {
  if (!s.done.includes(LAST)) return null
  const g = o.ending
  if (g !== 'tie' && g !== 'hold' && g !== 'give') return null
  const lived: Lived = {flags: s.flags, keeps: s.keeps ?? [], bonds: s.bonds ?? {}}
  const b = becameOf(lived), c = companyOf(lived)
  return {lineKey: `story.end.${g}`, becameKey: `story.end.became.${b}`, becameLineKey: `story.end.became.${b}.line`, companyKey: `story.end.company.${c}`, club: o.club, night: lastLived(s.done, o.nights), askKey: 'story.end.ask', share: !!s.flags[LAST_SHOT]}
}
