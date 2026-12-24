import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {MISSIONS, missionById} from '@/lib/life/hood/story/director'
import {complicationTalk, TURN_ELSEWHERE, turnKey} from '@/lib/life/hood/story/play'
import {STORY_WORDS} from '@/lib/life/hood/story/words'

/** A turn is asked, never answered for him, and it is said where he is. */
describe('the turn of a mission', () => {
  it('every way leaves room for it: he is on the road when it comes', () => {
    const none: string[] = []
    for (const m of MISSIONS) if (m.complication && !m.turnAfterGame) for (const a of m.approaches) {
      if (a.steps.length + (m.converge && !a.stays ? 1 : 0) < 2) none.push(`${m.id}/${a.id}`)
    }
    expect(none).toEqual([])
  })
  it('a way lived elsewhere has its own turn, with the same answers, in three languages', () => {
    for (const plan of TURN_ELSEWHERE) {
      const m = missionById(plan.split('/')[0]!)!, k = turnKey(m, plan)
      expect(m.approaches.some(a => `${m.id}/${a.id}` === plan && a.stays), plan).toBe(true); expect(k).not.toBe(turnKey(m))
      const own = complicationTalk(m, undefined, plan)!.nodes.c!, usual = complicationTalk(m)!.nodes.c!
      expect(own.choices!.map(c => c.effect)).toEqual(usual.choices!.map(c => c.effect))
      for (const x of [own.line, ...own.choices!.map(c => c.key)]) for (const w of [STORY_WORDS, he, el] as Record<string, string>[]) expect(w[x], x).toBeTruthy()
    }
  })
})
