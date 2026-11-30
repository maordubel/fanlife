/**
 * LIFE · the hood — A CHOSEN DREAM (the owner's report §6; the screenplay's "dreams that can come true"). Pure.
 *
 * From thirteen he may write a dream in the notebook: what kind of supporter he means to be. It is his choice and he may
 * change it; nothing is taken away for changing. A dream is not a list of tasks. It COUNTS what he already does in the
 * street, and says so at three marks, each with what comes back to him in the screenplay's own terms. Five of the
 * screenplay's routes can be counted honestly from the life as it is played today; travel, distance and ownership need
 * things the street does not have yet and are not offered (a door to a closed room costs the next click as well).
 *
 *   regular   R-REG    the nights he was INSIDE for (`stand:goal` = seen)
 *   terrace   R-TER    his name in the street (`rep`)
 *   teller    R-STORY  what he wrote down: papers cut out, captions written under them, notes written or folded, pictures printed that caught the moment
 *   maker     R-CREATE what the chapters left in the Box (`keeps`)
 *   host      R-COMM   the people who know him well (a bond of two or more)
 *   traveller R-WAY    the years he kept his word on the way to an away match (trip.ts)
 */
export const DREAMS = ['regular', 'terrace', 'teller', 'maker', 'host', 'traveller'] as const
export type DreamId = typeof DREAMS[number]
export const DREAM_AGE = 13, DREAM_FLAG = 'dream'
/** the three marks of each dream */
export const DREAM_MARKS: Record<DreamId, readonly [number, number, number]> = {regular: [1, 3, 6], terrace: [3, 7, 12], teller: [1, 3, 5], maker: [2, 4, 6], host: [2, 3, 4], traveller: [1, 2, 4]}

export type DreamLife = {age: number; rep: number; keeps: readonly string[]; bonds: Readonly<Record<string, number | undefined>>; flags: Readonly<Record<string, unknown>>}
const flagsWhere = (f: Readonly<Record<string, unknown>>, pre: string, ok: (v: unknown) => boolean) => Object.entries(f).filter(([k, v]) => k.startsWith(pre) && ok(v)).length

/** how far the life has come in a dream, counted from what is already kept of it */
export function dreamCount(id: DreamId, s: DreamLife): number {
  switch (id) {
    case 'regular': return flagsWhere(s.flags, 'stand:goal:', v => v === 'seen')
    case 'terrace': return Math.max(0, s.rep)
    case 'teller': return flagsWhere(s.flags, 'home:clip:', v => !!v) + flagsWhere(s.flags, 'note:', v => v === 'written' || v === 'folded') + flagsWhere(s.flags, 'caption:', v => !!v) + flagsWhere(s.flags, 'frame:', v => typeof v === 'string' && v.startsWith('moment:'))
    case 'maker': return s.keeps.length
    case 'host': return Object.values(s.bonds).filter(n => (n ?? 0) >= 2).length
    case 'traveller': return flagsWhere(s.flags, 'trip:a', v => typeof v === 'string' && !v.endsWith(':take'))
  }
}
export const dreamOf = (flags: Readonly<Record<string, unknown>>): DreamId | null => { const v = flags[DREAM_FLAG]; return (DREAMS as readonly unknown[]).includes(v) ? v as DreamId : null }
export const canDream = (age: number): boolean => age >= DREAM_AGE

export type DreamView = {id: DreamId; n: number; /** marks reached, 0…3 */ reached: number; /** the next mark, or null when all three are his */ next: number | null; marks: readonly [number, number, number]}
export function dreamView(id: DreamId, s: DreamLife): DreamView {
  const n = dreamCount(id, s), marks = DREAM_MARKS[id], reached = marks.filter(m => n >= m).length
  return {id, n, reached, next: reached < 3 ? marks[reached]! : null, marks}
}
/** the flag that says a mark has been said to him (so each is said once) */
export const dreamSaid = (id: DreamId, mark: number) => `dream:${id}:${mark}`
/** a mark he has reached and has not been told of yet (1…3), or null */
export function dreamNews(s: DreamLife): {id: DreamId; mark: number} | null {
  const id = dreamOf(s.flags); if (!id || !canDream(s.age)) return null
  const v = dreamView(id, s)
  for (let m = 1; m <= v.reached; m++) if (!s.flags[dreamSaid(id, m)]) return {id, mark: m}
  return null
}
