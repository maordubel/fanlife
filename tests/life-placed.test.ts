/**
 * The six games that were built and stood in no one's life (24.12.2026): each has a place now, on the line of somebody who
 * says what the game does. Held here: every one of them is reached, in both pilot clubs, in a version it has; and no game
 * of the six comes back within three chapters of itself.
 */
import {describe, expect, it} from 'vitest'
import '@/lib/life/hood/acts/acts'
import {missionById} from '@/lib/life/hood/story/director'
import {storyOrder} from '@/lib/life/hood/story/story-order'
import {IN_FULL, IN_FULL_AT, wayAct, wayActVariant} from '@/lib/life/hood/story/way-acts'
import {STORY_WORDS} from '@/lib/life/hood/story/words'

const SIX = ['hold-tongue', 'turn-and-take', 'three-windows', 'straight-face', 'run-for-it', 'through-crowd']
const PLACED = [...Object.entries(IN_FULL_AT).map(([k, o]) => [k, o.act as string, o.v] as const), ...Object.entries(IN_FULL).map(([k, a]) => [k, a as string, undefined] as const)].filter(([, a]) => SIX.includes(a))

describe('the six have a place in the story', () => {
  it('every one of them, and nobody is left out', () => { expect([...new Set(PLACED.map(p => p[1]))].sort()).toEqual([...SIX].sort()) })
  it.each(PLACED.map(p => [...p]))('%s plays %s', (key, act, v) => {
    const [m, way] = key!.split('/') as [string, string], mission = missionById(m)!, a = wayAct(mission, way)
    expect(a?.act).toBe(act); expect(wayActVariant(mission, way, act as never)).toBe(v)
    // the word that opens it is a line of that way, and it has words
    const o = IN_FULL_AT[key!]; if (o) { const st = mission.approaches.find(x => x.id === way)!.steps[a!.at]!; expect(st.do === 'talk' && st.say).toBe(o.say); expect(STORY_WORDS[o.say as never]).toBeTruthy() }
  })
  it.each(['hapoel-tel-aviv', 'panathinaikos'])('%s meets all six, and none twice within three chapters', club => {
    const order = storyOrder(club), at = PLACED.map(([key, act]) => ({act, i: order.findIndex(m => m.id === key!.split('/')[0])}))
    for (const p of at) expect(p.i, p.act).toBeGreaterThanOrEqual(0)
    for (const a of at) for (const b of at) if (a !== b && a.act === b.act && a.i !== b.i) expect(Math.abs(a.i - b.i), a.act).toBeGreaterThan(3)
  })
})
