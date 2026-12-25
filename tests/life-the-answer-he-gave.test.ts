import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {missionById, newLife} from '@/lib/life/hood/story'
import {remembered} from '@/lib/life/hood/story/remember'
import {CARD_OF, END_OF, endLine, endSaid} from '@/lib/life/hood/story/script/answers'
import {CARD_AFTER} from '@/lib/life/hood/story/script/cards'
import {ANSWER_WORDS} from '@/lib/life/hood/story/script/words-answers'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {talkScript} from '@/lib/life/hood/talk'

/** LIFE · a scene never thanks him for the answer he did not give (the court's story rulings, 25.12.2026) */
const st = (flags: Record<string, string>) => ({...newLife(), flags: {...newLife().flags, ...flags}})
const both = [...Object.entries(CARD_OF), ...Object.entries(END_OF)]

describe('the ending of the answer he gave', () => {
  it('names only answers the scene really asks', () => {
    for (const [id, as] of both) { const m = missionById(id)
      expect(m?.complication, id).toBeTruthy()
      for (const a of as) expect(m!.complication!.choices.map(c => c.id), `${id}/${a}`).toContain(a) }
  })
  it('says that answer’s card, and leaves the others with the scene’s own', () => {
    for (const [id, as] of Object.entries(CARD_OF)) for (const c of missionById(id)!.complication!.choices) {
      const key = `story.m.${id}.aftermath`, said = remembered(st({[`story:met:${id}`]: c.id}), key)
      if (as.includes(c.id)) expect(said, `${id}/${c.id}`).toBe(`${key}.${c.id}`)
      else expect(said, `${id}/${c.id}`).not.toMatch(new RegExp(`\\.aftermath\\.(${as.join('|')})$`))
    }
  })
  it('no older memory of the game tells the same decision again, or tells it the other way', () => {
    const says = (m: string, met: string, flags: Record<string, string>) => CARD_AFTER.filter(x => x.mission === m && x.when(st({[`story:met:${m}`]: met, ...flags}))).map(x => x.key)
    for (const key of ['worker', 'talker']) for (const c of missionById('m19-ghost-hall')!.complication!.choices) expect(says('m19-ghost-hall', c.id, {'script:F22:key': key}), c.id).toEqual([])
    for (const c of missionById('m13-one-chair')!.complication!.choices) expect(says('m13-one-chair', c.id, {'script:F14:gift': 'genuine'}), c.id).toHaveLength(c.id === 'give' ? 1 : 0)
    for (const c of missionById('m14-two-jobs')!.complication!.choices) expect(says('m14-two-jobs', c.id, {'script:F15:delegation': 'collapsed'}), c.id).toHaveLength(c.id === 'trust-him' ? 1 : 0)
    // a save from before the answer was written down hears what it always heard
    expect(CARD_AFTER.filter(x => x.mission === 'm19-ghost-hall' && x.when(st({'script:F22:key': 'worker'})))).toHaveLength(1)
  })
  it('swaps the last line alone, and only a line the scene has', () => {
    for (const [id, as] of Object.entries(END_OF)) { const key = `story.s.${id}.end`
      expect(STORY_WORDS[key], key).toBeTruthy(); expect(endLine(key, null)).toBe(key); expect(endLine(key, 'nothing-like-it')).toBe(key)
      for (const a of as) { const was = talkScript('mate', key, {job: 'active', giver: 'mate', offerKey: ''}), now = endSaid(was, key, a)
        expect(now.nodes[now.start]!.line).toBe(`${key}.${a}`); expect(Object.keys(now.nodes)).toEqual(Object.keys(was.nodes)) } }
    expect(endLine('story.s.kiosk-reserved.counter', 'sell')).toBe('story.s.kiosk-reserved.counter')
  })
  it('every line has its words, short enough, in the three languages', () => {
    const used = [...Object.entries(CARD_OF).flatMap(([id, as]) => as.map(a => `story.m.${id}.aftermath.${a}`)), ...Object.entries(END_OF).flatMap(([id, as]) => as.map(a => `story.s.${id}.end.${a}`))]
    expect(Object.keys(ANSWER_WORDS).sort()).toEqual([...used].sort())
    for (const k of used) for (const t of [STORY_WORDS, he, el] as Record<string, string>[]) { const v = t[k]
      expect(v, k).toBeTruthy(); expect(v!.length, k).toBeLessThanOrEqual(170)
      if (k.startsWith('story.s.')) { expect(v!.split(/\s+/).length, `${k}: ${v}`).toBeLessThanOrEqual(8); expect(v!.length, k).toBeLessThanOrEqual(46) } }
  })
})
