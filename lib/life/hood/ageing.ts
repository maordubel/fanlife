/**
 * LIFE · the hood — THE PEOPLE AGE WITH HIM (owner, 8.12.2026, continuity: "the right person at the right age"). Pure.
 *
 * Every person of the street is read off the HERO's age, never off a clock of his own: Dad is the hero's age plus
 * thirty, the kiosk man plus fifty, the mate the hero's own age (cast.ts → `ageOffset`). Since a life only ever moves
 * forward, nobody is ever seen younger than in an earlier chapter (tests/life-hood-ageing.test.ts walks it).
 *
 * From that one age: the body (a father's body becomes a grandfather's from fifty-eight, as the cine draws him; a mother's a grandmother's),
 * the height his stage of the canon gives (cast.ts → `looks`, from docs/life/characters), the hair (the canon's colour,
 * greying from forty to white by about seventy-five; thinning is drawn as the colour going lighter, the bodies have one
 * hairstyle), glasses where the canon has them and from the age it says ("glasses from about seventy"), the stoop of the
 * last years and a walking pace that slows from sixty. Clothes by decade stay with the decade looks (looks.ts, wornEra).
 *
 * The partner and the child are street people from the chapter they come in (`partnerFrom`, `childFrom`): the partner is
 * the hero's own age (Keren of the canon); the child is born the year before the small shirt (`arms-up`) and grows,
 * a toddler's body first and a boy's from six.
 */
import {HOOD_CAST, stageAt, type CastWho} from './cast'
import type {StoryState} from './story/types'

/** the bodies the troupe has (rush-render/human/kit.ts → CAST) */
export type AgedCast = 'boy' | 'girl' | 'teen' | 'father' | 'father_heavy' | 'mother' | 'mother_heavy' | 'grandfather' | 'grandmother'
export type Aged = {
  who: CastWho | 'child'
  /** his age now; never less than at an earlier hero age */
  age: number
  cast: AgedCast
  /** metres */
  height: number
  child: boolean
  /** the hair's colour now (the canon's, greyed with the years) */
  hair: `#${string}`
  /** 0 the canon's own colour … 1 white */
  grey: number
  glasses: boolean
  /** a forward stoop of the last years, 0 … 0.35 (the pose's lean) */
  stoop: number
  /** his walking pace beside the hero, a share of his own (1 until sixty, slowing to 0.6 at eighty-five) */
  pace: number
}

const WHITE_HAIR = '#d9d6d0'
/** the age a body becomes the grandfather's / grandmother's: the same line the cine draws (rush-render/cine/cine.ts, Dad past fifty-eight) */
export const OLD_BODY_FROM = 58
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const hex2 = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] as const }
/** the colour between two hexes */
export function mixHex(a: string, b: string, k: number): `#${string}` {
  const x = hex2(a), y = hex2(b), t = clamp(k)
  return `#${[0, 1, 2].map(i => Math.round(x[i]! + (y[i]! - x[i]!) * t).toString(16).padStart(2, '0')).join('')}`
}
/** how grey: nothing before forty, white by seventy-five (smooth, and only ever more) */
export const greyAt = (age: number): number => { const k = clamp((age - 40) / 35); return k * k * (3 - 2 * k) }
export const stoopAt = (age: number): number => 0.35 * clamp((age - 62) / 25)
export const paceAt = (age: number): number => 1 - 0.4 * clamp((age - 60) / 25)

/** glasses: where the canon's face list names them, from the age it says (once on, kept) */
function glassesAt(who: CastWho, age: number): boolean {
  const p = HOOD_CAST[who]
  for (const st of ['child', 'teen', 'young', 'adult'] as const) {
    const l = p.looks[st]
    for (const f of l.face) {
      if (!/glasses/.test(f) || /\bno glasses\b/.test(f)) continue
      const from = /from about (\w+)/.exec(f)?.[1]
      const n = from ? (/^\d+$/.test(from) ? Number(from) : WORDS[from] ?? 99) : l.age
      if (age >= n) return true
    }
  }
  return false
}
const WORDS: Record<string, number> = {forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80}

/** the height a growing body has at an age (a toddler's first, then the troupe's boy, teen and man: age.ts) */
export function growingHeight(age: number): number {
  if (age < 6) return 0.75 + clamp((age - 1) / 5) * (1.16 - 0.75)
  if (age < 13) return 1.16 + (age - 6) * (1.5 - 1.16) / 6
  if (age < 19) return Math.min(1.68, 1.55 + (age - 13) * 0.035)
  return 1.78
}

/** a person of the canon at the hero's age */
export function agedAt(who: CastWho, heroAge: number): Aged {
  const p = HOOD_CAST[who], age = Math.max(0, heroAge + p.ageOffset), look = p.looks[stageAt(heroAge)]
  const f = p.sex === 'f', young = age < 19
  const cast: AgedCast = young ? (age < 13 ? (f ? 'girl' : 'boy') : 'teen') : age >= OLD_BODY_FROM ? (f ? 'grandmother' : 'grandfather') : look.build === 'heavy' || look.build === 'stocky' ? (f ? 'mother_heavy' : 'father_heavy') : f ? 'mother' : 'father'
  // the first colour the canon gives him is his own; the years grey it (a later stage's grey is the same years read again)
  const own = p.looks.child.hair.colour, grey = greyAt(age)
  // a man shrinks a little after sixty; the canon's height is his height at his best
  const best = Math.max(...(['child', 'teen', 'young', 'adult'] as const).map(s => p.looks[s].height))
  const height = young ? growingHeight(age) : best - 0.05 * clamp((age - 60) / 25)
  return {who, age, cast, height: +height.toFixed(3), child: age < 13, hair: mixHex(own, WHITE_HAIR, grey), grey, glasses: glassesAt(who, age), stoop: stoopAt(age), pace: paceAt(age)}
}

/* ── the partner and the child: from the chapter they come in ─────────────────────────────────────────────────────── */
/** the chapter the partner is first met in as his (F14, the evening; or the path's own evening at home) */
export const PARTNER_FROM: readonly string[] = ['f14-evening']
/** the small shirt (`arms-up`, 31) is bought for a child of one: the child is born the year before */
export const CHILD_FROM = 'arms-up', CHILD_AGE_THEN = 1

type Life = Pick<StoryState, 'age' | 'done' | 'bonds' | 'flags'>
/** is the partner in his life now (met, and not parted) */
export const partnerHere = (s: Life): boolean => (PARTNER_FROM.some(id => s.done.includes(id)) || (s.bonds.partner ?? 0) > 0 || !!s.flags['script:HOME.06:partner']) && s.flags['script:STREET.07:together'] !== 'separate'
/** the partner at the hero's age, or null before she comes in */
export const partnerAt = (s: Life): Aged | null => (partnerHere(s) ? {...agedAt('keren', s.age), who: 'keren'} : null)

/** the child's age now: counted from the chapter he came in, by the hero's years; null before it */
export function childAge(s: Pick<StoryState, 'age' | 'done'>, cameAt: number | null): number | null {
  if (!s.done.includes(CHILD_FROM) || cameAt === null) return null
  return Math.max(CHILD_AGE_THEN, CHILD_AGE_THEN + s.age - cameAt)
}
/** the hero's age when the child came in (the chapter's own age: arms-up is written for thirty-one) */
export const CHILD_CAME_AT = 31
export function childAt(s: Pick<StoryState, 'age' | 'done'>): Aged | null {
  const a = childAge(s, CHILD_CAME_AT); if (a === null) return null
  return {who: 'child', age: a, cast: a < 13 ? 'boy' : a < 19 ? 'teen' : 'father', height: +growingHeight(a).toFixed(3), child: a < 13, hair: '#2a1d16', grey: 0, glasses: false, stoop: 0, pace: a < 6 ? 0.7 : 1}
}

/** the hood's named people and who of the canon each is (the neighbour is read by the street's year: cast.ts → castWhoAt) */
export const AGED_PEOPLE: readonly CastWho[] = ['dad', 'mum', 'mate', 'kiosk', 'neighbour']
/** the walking share of whoever walks a pace with him (playGlass → companionStep): Dad slows in his later years */
export const paceOf = (who: string, heroAge: number): number => (AGED_PEOPLE as readonly string[]).includes(who) ? agedAt(who as CastWho, heroAge).pace : 1
