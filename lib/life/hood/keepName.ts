/**
 * LIFE · the hood — ONE NAME, ONE PICTURE AND ONE YEAR FOR A KEPT THING (pure). The bag, the Box, the list of what he gave
 * away and the small card that says a thing arrived all ask here, so a thing is never called one name on one screen and
 * another on the next, and never drawn as made in the year it is looked at instead of the year it came.
 */
import {keepArt, type Art} from './keepArt'
import {yearOf} from './things'

type Flags = Readonly<Record<string, string | number | boolean>>
type Life = {readonly age: number; readonly keeps: readonly string[]; readonly done: readonly string[]; readonly flags: Flags}

/** when a thing came: his age, and the mission it came from ('' : somebody in the street) */
export const cameFlag = (id: string): string => `kept:${id}`
export function cameOf(flags: Flags, id: string): {age: number; mission: string} | null {
  const m = /^(\d+):(.*)$/.exec(String(flags[cameFlag(id)] ?? ''))
  return m ? {age: Number(m[1]), mission: m[2]!} : null
}
/** the flags of what came between two moments of a life (the age it came at: a mission's end moves him on to the next one's) */
export function cameNow(before: Life, after: Life): Record<string, string> {
  const got = after.keeps.filter(k => !before.keeps.includes(k)), m = after.done.find(x => !before.done.includes(x)) ?? ''
  return Object.fromEntries(got.map(k => [cameFlag(k), `${before.age}:${m}`]))
}

/** the same thing, as the night really went: a ticket nobody tore is whole; from behind the counter, only his mate's stub came home */
const AS_LIVED: readonly {keep: string; when: (f: Flags) => boolean; key: string; art: Art}[] = [
  {keep: 'ticket', when: f => f['story:witness:the-way-in'] === 'heard-outside', key: 'story.kept.ticket.whole', art: {look: 'ticket', v: 'match', wear: 'crease'}},
  {keep: 'two-tickets', when: f => f['heist:the-promise:was'] === 'witness', key: 'story.kept.mates-stub', art: {look: 'stub', v: 'match'}},
]
/** the things named while playing (a great night's, a player's): what each is called when its own name is not at hand */
const FAMILY: readonly (readonly [RegExp, string])[] = [
  [/^gn-stub-/, 'story.kept.stub'], [/^gn-paper-/, 'story.kept.paper'], [/^w-shirt-/, 'story.kept.shirt'], [/^w-photo-/, 'story.kept.photo'], [/^w-sticker-/, 'story.kept.sticker'], [/^w-scarf-/, 'story.kept.scarf'],
]
/** the word of its name. `known`: whether the words hold this key now */
export function keepKey(id: string, flags: Flags, known: (key: string) => boolean): string {
  const own = `story.keep.${id}`
  return AS_LIVED.find(x => x.keep === id && x.when(flags))?.key ?? (known(own) ? own : FAMILY.find(([re]) => re.test(id))?.[1] ?? own)
}
export const keepLook = (id: string, flags: Flags): Art | null => AS_LIVED.find(x => x.keep === id && x.when(flags))?.art ?? keepArt(id)

/** the year it was made: its own archive night's, else the year of the age it came at; null when nobody knows */
export function keepYear(id: string, o: {flags: Flags; born: number | null | undefined; /** the great nights' years, by the key after `gn-stub-` */ nights?: Readonly<Record<string, number>>; /** a finished chapter it came from, on a save older than the record */ age?: number | null}): number | null {
  const n = o.nights?.[id.replace(/^gn-(?:stub|paper)-/, '')]
  if (n && id.startsWith('gn-')) return n
  const age = cameOf(o.flags, id)?.age ?? o.age ?? null
  return age === null ? null : yearOf(o.born, age)
}
