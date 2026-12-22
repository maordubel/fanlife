import {describe, expect, it} from 'vitest'
import {accept, applyEffects, missionById, MISSIONS, newLife, resolve} from '@/lib/life/hood/story/director'
import {fastForward, newPlay, storyTalk} from '@/lib/life/hood/story/play'
import {AFTER, afterLines, MEMORIES, remembered} from '@/lib/life/hood/story/remember'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {hoodWord} from '@/lib/life/hood/words'
import type {StoryState} from '@/lib/life/hood/story/types'

const at = (id: string): StoryState => fastForward(newLife(), id)
const live = (s: StoryState, id: string, way: string, choice?: string): StoryState => resolve(accept(s, id, way), choice).state
const withFlags = (f: StoryState['flags'], keeps: string[] = []) => ({flags: f, keeps})

describe('LIFE · the life remembers (the writer\'s pass)', () => {
  it('every remembered line has words, and swaps a key the story really says', () => {
    for (const m of MEMORIES) { expect(STORY_WORDS[m.to], m.to).toBeTruthy(); expect(STORY_WORDS[m.key], m.key).toBeTruthy() }
    for (const a of AFTER) { expect(STORY_WORDS[a.key], a.key).toBeTruthy(); expect(missionById(a.mission), a.mission).toBeTruthy() }
    // no club, no date, no score in what is remembered (a gate's number is a place the owner named on screen, not a fact)
    for (const k of [...MEMORIES.map(m => m.to), ...AFTER.map(a => a.key)]) expect(STORY_WORDS[k]!.replace(/\bGate [57]\b/g, 'Gate')).not.toMatch(/\d/)
  })

  it('the choices that were set and never read are read now', () => {
    const cases: [StoryState['flags'], string, string][] = [
      [{'story:chose': 'promise'}, 'story.m.the-calendar.offer', 'story.m.the-calendar.offer.promise'],
      [{'story:chose': 'club'}, 'story.m.the-calendar.offer', 'story.m.the-calendar.offer.club'],
      [{'story:chose': 'both'}, 'story.m.the-calendar.offer', 'story.m.the-calendar.offer.both'],
      [{'story:night': 'inside'}, 'story.m.stand-through-it.offer', 'story.m.stand-through-it.offer.inside'],
      [{'story:wrote-letter': true}, 'story.m.the-vote.offer', 'story.m.the-vote.offer.letter'],
      [{'story:ran-a-message': true}, 'story.m.the-older-lot.offer', 'story.m.the-older-lot.offer.ran'],
      [{'story:shirt': 'with-dad'}, 'story.m.arms-up.offer', 'story.m.arms-up.offer.with-dad'],
      [{'story:handed': 'later'}, 'story.m.handed-on.aftermath', 'story.m.handed-on.aftermath.later'],
      [{'story:route:far': true}, 'story.m.the-new-gate.offer', 'story.m.the-new-gate.offer.far'],
    ]
    for (const [f, key, to] of cases) expect(remembered(withFlags(f), key), to).toBe(to)
    expect(remembered(withFlags({}), 'story.m.the-calendar.offer')).toBe('story.m.the-calendar.offer')
    expect(afterLines(withFlags({'story:lied-once': true, 'story:bus': 'boarded'}), 'dads-last-away')).toEqual(['story.mem.bus.lied'])
    expect(afterLines(withFlags({'story:bus': 'refused'}), 'dads-last-away')).toEqual(['story.mem.bus.refused'])
    expect(afterLines(withFlags({'story:hero-doubt': true}), 'the-armchair')).toEqual(['story.mem.hero.doubt'])
    expect(afterLines(withFlags({'story:seat-beside': 'empty'}), 'nobody-went-home')).toEqual(['story.mem.seat.empty', 'story.child.nobody-went-home'])
    expect(afterLines(withFlags({'story:small-shirt': 'old', 'story:their-first': 'stayed'}), 'their-first')).toEqual(['story.mem.small-shirt.old', 'story.child.their-first.stayed'])
  })

  it('a card never grows past two added lines, one of a kind', () => {
    const full = withFlags({'story:bus': 'boarded', 'story:told-truth': true, 'story:lied-once': true, 'story:seat-beside': 'scarf', 'story:scarf': 'given', 'story:small-shirt': 'dads', 'story:they-chose': true, 'story:sold-album': true})
    for (const m of MISSIONS) expect(afterLines(full, m.id).length).toBeLessThanOrEqual(2)
  })

  it('the drift ends as he left it: only letting it be marks the friend as drifted', () => {
    const s = at('the-drift')
    const let_ = live(s, 'the-drift', 'call-him', 'let-it-be'), remind = live(s, 'the-drift', 'call-him', 'remind-him')
    expect(let_.flags['story:mate-drifted']).toBe(true); expect(remind.flags['story:mate-drifted']).toBeUndefined()
    expect(remembered(remind, 'story.m.the-drift.aftermath')).toBe('story.m.the-drift.aftermath.reminded')
    expect(remembered(let_, 'story.m.the-drift.aftermath')).toBe('story.m.the-drift.aftermath')
    expect(remembered(let_, 'story.m.no-reserved-place.offer')).toBe('story.m.no-reserved-place.offer.drifted')
    expect(remembered(remind, 'story.m.no-reserved-place.offer')).toBe('story.m.no-reserved-place.offer.reminded')
  })

  it('the scarf given at eighteen comes back at forty-six and is the one handed on', () => {
    const gave = live(at('the-steps'), 'the-steps', 'sit-with-him', 'give')
    expect(gave.keeps).not.toContain('scarf'); expect(remembered(gave, 'story.m.the-steps.aftermath')).toBe('story.m.the-steps.aftermath.given')
    const back = live(fastForward(gave, 'no-reserved-place'), 'no-reserved-place', 'show-him', 'the-old-step')
    expect(back.keeps).toContain('scarf'); expect(afterLines(back, 'no-reserved-place')).toContain('story.m.no-reserved-place.scarf-back')
    expect(remembered(back, 'story.m.handed-on.a.the-scarf')).toBe('story.m.handed-on.a.the-scarf.back')
    const kept = live(at('the-steps'), 'the-steps', 'sit-with-him', 'keep')
    expect(kept.keeps).toContain('scarf'); expect(remembered(kept, 'story.m.handed-on.a.the-scarf')).toBe('story.m.handed-on.a.the-scarf')
  })

  it('an album sold leaves the Box, and the kiosk gives it back when the shutters come down', () => {
    const sell = missionById('too-dear')!.approaches.find(a => a.id === 'sell-the-album')!
    const sold = applyEffects({...newLife(), keeps: ['album']}, sell.effects).state
    expect(sold.keeps).not.toContain('album')
    expect(applyEffects(sold, missionById('the-shutters')!.aftermath).state.keeps).toContain('album')
    expect(applyEffects(newLife(), missionById('the-shutters')!.aftermath).state.keeps).not.toContain('album')
    expect(afterLines(sold, 'the-shutters')).toEqual(['story.mem.album-back'])
  })

  it('the giver says the remembered offer in the street', () => {
    const s = at('the-calendar'); expect(s.flags['story:chose']).toBe('pair')
    const t = storyTalk(newPlay(s), 'neighbour')
    expect(Object.values(t.nodes).map(n => n.line)).toContain('story.m.the-calendar.offer.pair')
  })

  it('the ending is the right age: nobody small at forty-eight, and the neighbour has a last scene', () => {
    for (const k of ['hood.gesture.way-home.say', 'hood.scene.the-open-page.leave-it.after']) expect(hoodWord(k)).not.toMatch(/small/i)
    expect(STORY_WORDS['story.stage-end.last']).not.toMatch(/small/i)
    expect(hoodWord('hood.scene.the-balcony.say')).not.toBe('hood.scene.the-balcony.say')
  })
})
