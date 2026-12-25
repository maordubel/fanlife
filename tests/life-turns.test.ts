import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {MISSIONS, missionById} from '@/lib/life/hood/story/director'
import {complicationTalk, TURN_ELSEWHERE, TURN_OF_THE_WAY, turnKey} from '@/lib/life/hood/story/play'
import {newLife} from '@/lib/life/hood/story'
import {remembered} from '@/lib/life/hood/story/remember'
import {STORY_WORDS} from '@/lib/life/hood/story/words'

/** A turn is asked, never answered for him, and it is said where he is. */
describe('the turn of a mission', () => {
  it('every way leaves room for it: he is on the road when it comes', () => {
    const none: string[] = []
    for (const m of MISSIONS) if (m.complication && !m.turnAfterGame && !m.turnAtWhistle) for (const a of m.approaches) {
      if (a.steps.length + (m.converge && !a.stays ? 1 : 0) < 2) none.push(`${m.id}/${a.id}`)
    }
    expect(none).toEqual([])
  })
  it('a way lived elsewhere, or whose first line already answered, has its own turn, with the same answers, in three languages', () => {
    for (const plan of [...TURN_ELSEWHERE, ...TURN_OF_THE_WAY]) {
      const m = missionById(plan.split('/')[0]!)!, k = turnKey(m, plan)
      expect(m.approaches.some(a => `${m.id}/${a.id}` === plan && (a.stays || TURN_OF_THE_WAY.has(plan))), plan).toBe(true); expect(k).not.toBe(turnKey(m))
      const own = complicationTalk(m, undefined, plan)!.nodes.c!, usual = complicationTalk(m)!.nodes.c!
      expect(own.choices!.map(c => c.effect)).toEqual(usual.choices!.map(c => c.effect))
      if (TURN_OF_THE_WAY.has(plan)) expect(STORY_WORDS[k], plan).not.toBe(STORY_WORDS[turnKey(m)])
      for (const x of [own.line, ...own.choices!.map(c => c.key)]) for (const w of [STORY_WORDS, he, el] as Record<string, string>[]) expect(w[x], x).toBeTruthy()
    }
  })
  it('the thread of the fence is kept only by the way through the fence', () => {
    const m = missionById('no-ticket')!, st = (how: string) => ({...newLife(), flags: {...newLife().flags, 'story:how:no-ticket': how}}), key = 'story.m.no-ticket.aftermath'
    expect(m.approaches.filter(a => a.effects.some(e => 'keep' in e && e.keep === 'fence-thread')).map(a => a.id)).toEqual(['fence'])
    expect(m.aftermath.some(e => 'keep' in e)).toBe(false)
    expect(['fence', 'ask-dad', 'radio'].map(h => remembered(st(h), key))).toEqual([key, `${key}.with-dad`, `${key}.radio`])
    for (const w of [STORY_WORDS, he, el] as Record<string, string>[]) for (const k of [`${key}.with-dad`, `${key}.radio`]) expect(w[k], k).toBeTruthy()
  })
})
