/**
 * LIFE · the hood — OPENING A MISSION (owner note 3, 30.11.2026: "opening a mission takes time: shorten it and add a
 * loading mark"). Pure: the delays of the accept path in one place, when the loading mark shows, when the slate may
 * fire. Most of the wait was authored (a slate that re-fired on every accept, a typewriter, a stack of banners), so
 * the cuts are numbers here and the host reads them. Nothing that tells the player something is removed.
 */
export const OPEN = {
  /** typewriter, ms per character (was 22) */ typeMs: 12,
  /** the slate stays this long (was 5200) */ slateMs: 2400,
  /** and when days or hours went by, long enough to be read as he takes the street back */ goneMs: 3400,
  /** a voice caption stays at most this long (was 4200 / 5200) */ voiceMs: 2800,
  /** the accept banner (one, title only) */ bannerMs: 1600,
  /** gap before a follow-up banner (was 1400 / 1500 / 1500) */ stagger: 600,
  /** the print gesture waits this long (was 1500) */ printMs: 600,
  /** the loading mark can never stay longer than this, whatever happens */ capMs: 2500,
} as const

/** the slate says where and when: only when the age or the part of the day is new, never because a mission was taken */
export const slateKey = (part: string, age: number): string => `${part}:${age}`
export const slateMayFire = (last: string, part: string, age: number): boolean => slateKey(part, age) !== last

/** the loading mark in the objective pill: after an accept, until the chapter's first step is live, never past the cap */
export function openingShows(o: {since: number | null; now: number; live: boolean; screen: string}): boolean {
  if (o.since === null || o.live) return false
  if (o.screen === 'dialogue') return o.now - o.since < OPEN.capMs
  return o.screen === 'playing' && o.now - o.since < OPEN.capMs
}

/** the measure between the two marks, in ms; null when either is missing or they are out of order */
export function openMeasure(marks: {accept: number | null; control: number | null}): number | null {
  const {accept, control} = marks
  return accept === null || control === null || control < accept ? null : Math.round(control - accept)
}

/** how long went by, said once as the street comes back to him: the same day, the next, some days, a week and more */
export const goneWord = (days: number): 'hood.gone.later' | 'hood.gone.next' | 'hood.gone.two' | 'hood.gone.days' | 'hood.gone.week' | 'hood.gone.weeks' =>
  days <= 0 ? 'hood.gone.later' : days === 1 ? 'hood.gone.next' : days === 2 ? 'hood.gone.two' : days < 7 ? 'hood.gone.days' : days < 14 ? 'hood.gone.week' : 'hood.gone.weeks'
