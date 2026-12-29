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
