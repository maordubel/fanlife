/**
 * THE FIRST DAY IS ONE STORY (owner, 30.12.2026: "Dad jumps on you and asks you to hold an aerial … there has to be a story, the
 * day flows through the story and reaches its peak in the mini-game itself: which match are they waiting for, why aren't they
 * going"; rule life-the-day-leads-to-the-game). Pure.
 *
 * He falls in love with his father first, then with the street, and only then with football (owner's direction, the same day).
 * Morning: a chair kept for him at his father's table, a match today, and one ticket; and a promise. Midday: the radio is dead,
 * and he is sent for two batteries and for the scarf his father never goes without, through a street that is leaving for the
 * match. Afternoon: the scarf is home, and the ticket goes to somebody else: there was one, and there are two of them. Evening:
 * a radio and an empty street, the voice drowns at the worst moment, and only then is his arm asked for. One day: no night falls
 * inside it, no card closes a piece of it, and nothing else is offered before it is over.
 */
import type {TalkScript} from '../talk'

export const FIRST_DAY: readonly string[] = ['one-ticket', 'first-noise', 'the-street-empties', 'open-radio']
/** the scene that is said at his father's table, the two of them on its two chairs: the other chair has been kept for him, and whoever he plays with is not at the table before the day is over */
export const AT_THE_TABLE = FIRST_DAY[0]!
/** said from where his father is, the moment the street is his: he calls him over to the chair, and later he shouts over a dead radio. He never walks up to him with either */
export const CALLED_OUT: ReadonlySet<string> = new Set(FIRST_DAY.slice(0, 2))
const LAST = FIRST_DAY.at(-1)!
/** the morning and the afternoon were written into the lives that had the rest already: those have lived them */
export const WRITTEN_LATER: readonly string[] = ['one-ticket', 'the-street-empties']
/** a piece of the day after which the same day goes on. `done`: of a life that has had its evening the errand is a chapter like any other */
export const dayGoesOn = (id: string, done: readonly string[] = []): boolean => id !== LAST && FIRST_DAY.includes(id) && !done.includes(LAST)
/** the piece of his first day that is in front of him; null: it is over (a life from before the morning was written has lived it) */
export const nextOfFirstDay = (s: {age: number; done: readonly string[]}): string | null =>
  s.age > 6 || s.done.includes(LAST) ? null : FIRST_DAY.find(id => !s.done.includes(id)) ?? null
/** the street's own small meetings wait for the day after: on this day he meets his father, his friend and the man at the kiosk (a woman asked a boy of six to write on the stub of a match he had not been to, between two pieces of the day, 30.12.2026) */
export const othersMeet = (s: {age: number; done: readonly string[]}): boolean => nextOfFirstDay(s) === null
/** lived, or behind him: the morning belongs to a day whose evening he has had */
export const behind = (s: {done: readonly string[]}, id: string): boolean => s.done.includes(id) || (WRITTEN_LATER.includes(id) && s.done.includes(LAST))
/** the day's own street: from the early afternoon only those who go to the match are out in it, all of them one way, and by the evening nobody is */
export const FOLK_GO = 14 * 60, FOLK_GONE = 16 * 60
export function folkNow(s: {age: number; done: readonly string[]}, clock: number): 'going' | 'gone' | null {
  const n = nextOfFirstDay(s), t = ((clock % 1440) + 1440) % 1440
  return n === LAST ? (t >= FOLK_GONE ? 'gone' : t >= FOLK_GO ? 'going' : null) : n !== null && n !== AT_THE_TABLE && t >= FOLK_GO ? 'going' : null
}
/** is this one of them away now: whoever sits, stands about or walks past; the people of the story are where the story has them. `goal`: the way to the ground */
export const folkOut = (now: 'going' | 'gone' | null | undefined, p: {x: number; z: number; face?: number; mode: string; cast?: unknown; look: {kit?: boolean; scarf?: boolean}}, goal: {x: number; z: number}): boolean =>
  !!now && !p.cast && p.mode !== 'target' && (now === 'gone' || (p.mode === 'walk' && ((!p.look.kit && !p.look.scarf) || Math.sin(p.face ?? 0) * (goal.x - p.x) + Math.cos(p.face ?? 0) * (goal.z - p.z) < 0)))
/**
 * AND IT IS KEPT AT THE SAME TABLE (owner, 30.12.2026: "One day I'll take you there", and at eight the same angle, the same hand,
 * the same words). On the match day he is eight and has not been inside yet, the other chair is kept again; his father calls him
 * to it with the words of that morning, and what comes out of the pocket is looked at first and asked about after (table-turns.ts →
 * `turn-pair`). A life that never sat there has the scene all the same: it needs nothing from the first one to be understood.
 */
export const THE_PROMISE = {id: 'the-way-in', age: 8, offer: 'story.m.the-way-in.offer', seat: 'story.m.the-way-in.seat', film: 'turn-pair'} as const
/**
 * AND ONCE MORE, WITH THE POCKET ON THE OTHER SIDE (the same direction: "as a father he says it himself: come here, I've saved you a seat").
 * The day he takes a child of his own for the first time his father calls him to the same chair, and the words are his to say (`turn-three`).
 */
export const THE_SEAT = {id: 'their-first', age: 34, offer: 'story.m.their-first.offer', seat: 'story.m.their-first.seat', film: 'turn-three'} as const
/**
 * AND THE LAST TIME (the same table, the chair opposite is the one that will be empty): the pocket, the hand, the lens of the first morning,
 * and one ticket. He does not hold it up over the table: he hands it over it (`turn-give`). Said of a pair of knees and of nothing else (rule life-dad-lives).
 */
export const HIS_SEAT = {id: 'the-empty-seat', age: 40, offer: 'story.m.the-empty-seat.offer', seat: 'story.m.the-empty-seat.seat', film: 'turn-give'} as const
export type TableTalk = typeof THE_PROMISE | typeof THE_SEAT | typeof HIS_SEAT
export const TABLE_TALKS: readonly TableTalk[] = [THE_PROMISE, THE_SEAT, HIS_SEAT]
/** which of them this chapter is, or this line opens */
export const tableTalk = (id: string | null | undefined): TableTalk | null => TABLE_TALKS.find(p => p.id === id) ?? null
export const tableLine = (line: string): TableTalk | null => TABLE_TALKS.find(p => line.startsWith(p.offer)) ?? null
/** the one that waits for him today */
export const tableToday = (s: {age: number; day: number; done: readonly string[]}): TableTalk | null => s.day === 6 ? TABLE_TALKS.find(p => p.age === s.age && !s.done.includes(p.id)) ?? null : null
/** nobody sits on the chair across from his father: it is his today */
export const chairKept = (s: {age: number; day: number; done: readonly string[]}, plan: string | null | undefined): boolean =>
  nextOfFirstDay(s) !== null || TABLE_TALKS.some(p => plan?.startsWith(`${p.id}/`)) || (!plan && !!tableToday(s))
/** what he is about to be told, told across the table: called to the chair first, then the thing itself */
export function toTheChair(t: TalkScript): TalkScript | null {
  const first = t.nodes[t.start], p = first ? tableLine(first.line) : null; if (!p) return null
  return {...t, start: 'seat', nodes: {...t.nodes, seat: {id: 'seat', who: t.who, line: p.seat, next: t.start}}}
}
/**
 * HIS FATHER'S SCARF, AND WHOSE NECK IT IS ON. His friend had it, takes it off and puts it round him ("now you look like one of us"), and he
 * wears it all the way home to his father. It is one scarf: it was still on the friend after he had given it, and the boy went back with a bare
 * neck to be told that it looks better on him (31.12.2026). null: it is where it was.
 */
export const SCARF_LINE = 'story.s.first-noise.mate'
export function dadsScarf(s: {age: number; done: readonly string[]}, plan: string | null | undefined, steps: readonly {say?: string | null}[], at: number, line?: string | null): 'given' | 'worn' | null {
  if (plan?.startsWith('first-noise/')) { const i = steps.findIndex(q => q.say === SCARF_LINE); return line !== SCARF_LINE && i >= 0 && at > i ? 'worn' : null }
  // (his own is round his neck by now, and his friend has none until the day is over)
  return s.done.includes('first-noise') && nextOfFirstDay(s) !== null ? 'given' : null
}
