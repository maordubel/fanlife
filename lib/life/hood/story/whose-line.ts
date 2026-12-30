/**
 * WHO SAYS IT (29.12.2026). A chapter is written for one of the street's four, and somebody of the cast book brings it (givers-map.ts).
 * On the way, the words that person had for him were still said by the one the chapter was written for: Keren asks him to sit with
 * them, he says yes, and it is his friend at the corner who says "sit with us". 230 lines of 240. Whoever gave it says it; what
 * belongs to the other man (his knees, his old roof, the seat he kept) stays his, and what Dad says is always Dad's. Pure.
 */
import {byOf} from './givers'
import type {Mission} from './types'

/** lines that are about the one they were written for */
export const HIS_OWN_WORDS: ReadonlySet<string> = new Set([
  'hta-the-roof/ladder', 'pao-the-roof/ladder', 'pao-the-chair/turn', 'pao-the-chair/front', 'cel-two-names/pair', 'the-small-lamp/beside-the-bed',
  'md12-back/seat', 'md12-back/wait', 'ul03-torn-scarf/beside', 'night-four-ways/inside', 'pao-first-look/steady',
])
/** the cast book's person who says this step of the way, or null: the one it is written for says it himself */
export const saysIt = (m: Pick<Mission, 'id' | 'giver'>, way: string, who: string): string | null => {
  const by = byOf(m); return by !== m.giver && who === m.giver && who !== 'dad' && !HIS_OWN_WORDS.has(`${m.id}/${way}`) ? by : null
}

/**
 * WHERE THEY SAID, THERE THEY ARE (30.12.2026). "The yard, we're a goal down": he ran to the yard, and his friend was still
 * standing on the corner of the street, 138 metres back. Ninety chapters sent him somewhere to meet somebody who had not
 * moved. Whoever he meets in a place is in that place: they walk over to him when he gets there (HoodHost → `word`), or have
 * come along with him (company.ts). What is told at home stays at home: the way back to that door is the end of the chapter.
 */
export const TOLD_AT_HOME: ReadonlySet<string> = new Set([
  'f01-drawer/play', 'f02-colour/wear', 'm07-chalk/yard', 'no-ticket/fence', 'the-end/carry', 'the-only-bus/another-way', 'the-empty-seat/leave-it-empty', 'the-empty-seat/the-little-one', 'the-empty-seat/his-scarf', 'return-empty-corner/the-corner',
])
/** nearer than this he walks over himself */
export const THERE = 40
/** who has to be brought to where the way has led him: `key` is the step's own word (`story.o.talk.<who>`), `home` a chapter whose last word waits at home */
export const metThere = (plan: string, key: string | undefined, first: boolean, home: boolean): string | null => {
  const who = /^story\.o\.talk\.(dad|mate|neighbour)$/.exec(key ?? '')?.[1] ?? null; return who && !first && !home && !TOLD_AT_HOME.has(plan) ? who : null
}
