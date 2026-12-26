/**
 * LIFE · WHO IS IN A FLAT GAME'S PICTURE (rule life-games-one-cast 16): the owner, 25.12.2026: "the games always take the
 * newest version of a character". A person in an act drawn on the glass is never a picture kept in the repository: he is
 * photographed in the running street, as he is dressed and as he looks today (`rush-render/stills.ts`). Here is only who a
 * sprite is and how he stands for it. Pure.
 *
 * `me` is the hero himself, `dad` his father: their own clothes, never tinted. Everybody else is a supporter of the row,
 * and his top takes the colour the scene gives him.
 */
export type StillWho = 'me' | 'dad' | 'man' | 'big' | 'old' | 'gran' | 'mum' | 'girl' | 'boy' | 'teen' | 'friend' | 'capman' | 'capteen' | 'star'
export type StillDo = 'stand' | 'cheer' | 'wave' | 'walk' | 'run' | 'kick'
export type StillAsk = {
  id: string; who: StillWho; do: StillDo
  /** degrees he is turned: 0 to the lens, 90 going right, 180 his back */ yaw: number
  /** which picture of the stride, of how many */ n: number; of: number
  /** from the hip up */ bust: boolean
  /** his neck bare: the scene lays a scarf or a shirt on him itself */ bare?: boolean
}
const NAMES: Readonly<Record<string, StillWho>> = {me: 'me', dad: 'dad', man: 'man', big: 'big', old: 'old', gran: 'gran', mum: 'mum', girl: 'girl', boy: 'boy', teen: 'teen', star: 'star'}
/** the ids that are drawn before a street is there (the acts' own stand, a picture that did not come): the sheet's nearest body */
export const PAPER: Readonly<Record<string, string>> = {'h-man': 'b-man0', 'f-me': 'f-lad', 'n-me': 'f-lad', 'u-me': 'u-teen', 'f-dad': 'f-man', 'u-dad': 'u-man', 'k-me': 'k-teen', 's-man': 'w-man0', 's-me': 'w-teen0', 's-dad': 'w-man0', 's-boy': 'w-girl0', 's-mum': 'w-mum0', 's-old': 'w-old0', 's-girl': 'w-girl0', 's-teen': 'w-teen0', 's-big': 'w-big0',
  ...Object.fromEntries([0, 1, 2, 3].flatMap(n => [[`w-me${n}`, `w-teen${n}`], [`b-me${n}`, `b-teen${n}`], [`b-dad${n}`, `b-man${n}`], [`w-dad${n}`, `w-man${n}`]])),
  ...Object.fromEntries([0, 1, 2].map(n => [`r-me${n}`, `r-teen${n}`]))}
/** who has clothes of his own: a scene's tint is not for him */
export const ownClothes = (who: StillWho): boolean => who === 'me' || who === 'dad' || who === 'friend'

const asks = new Map<string, StillAsk | null>()
/** what to photograph for a sprite; null for a hand or a thing */
export function askOf(id: string): StillAsk | null {
  const had = asks.get(id); if (had !== undefined) return had
  let a: StillAsk | null = null
  const base = (who: StillWho, o: Partial<StillAsk>): StillAsk => ({id, who, do: 'stand', yaw: 0, n: 0, of: 1, bust: true, ...o})
  const m = /^([fuwbrksnh])-([a-z]+)(\d?)$/.exec(id), who = m ? NAMES[m[2]!] : undefined
  if (id === 'friend' || id === 'friend-up') a = base('friend', id === 'friend' ? {} : {do: 'wave'})
  else if (id === 'cap-man') a = base('capman', {})
  else if (id === 'cap-teen') a = base('capteen', {})
  else if (m && who) {
    const n = Number(m[3] || 0)
    a = m[1] === 'f' ? base(who, {}) : m[1] === 's' ? base(who, {bust: false}) : m[1] === 'n' ? base(who, {bare: true}) : m[1] === 'h' ? base(who, {yaw: 180}) : m[1] === 'u' ? base(who, {do: 'cheer'}) : m[1] === 'w' ? base(who, {do: 'walk', yaw: 90, n, of: 4, bust: false})
      : m[1] === 'b' ? base(who, {do: 'walk', yaw: 180, n, of: 4, bust: false}) : m[1] === 'r' ? base(who, {do: 'run', yaw: 180, n, of: 3, bust: false}) : base(who, {do: 'kick', yaw: 180, bust: false})
  }
  asks.set(id, a); return a
}
/** what one shot can hold: the same thing done the same way, so everybody in it moves together */
export const shotKey = (a: StillAsk): string => `${a.do}|${a.yaw}|${a.bust ? 1 : 0}${a.bare ? 'n' : ''}|${ownClothes(a.who) ? a.who : 'row'}`
/** one shot's worth of what is still missing: the first ask's kind, at most `max` people, every picture of their stride */
export function nextShot(missing: readonly StillAsk[], max = 4): StillAsk[] {
  const first = missing[0]; if (!first) return []
  const k = shotKey(first), same = missing.filter(a => shotKey(a) === k), who = [...new Set(same.map(a => a.who))].slice(0, max)
  return same.filter(a => who.includes(a.who))
}
