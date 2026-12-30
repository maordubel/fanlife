/** What is written happens (owner, 27.12.2026; rule life-what-is-written-happens): a thing that somebody gives is in a hand on the screen, and the other hand takes it. */
import {describe, expect, it} from 'vitest'
import {HAND, HAND_THINGS, HANDOVERS, handedOn, handNow} from '@/lib/life/hood/speech/handover'
import {HAND_FORMS} from '@/lib/life/rush-render/handThing'
import {ANSWERS, STAGED} from '@/lib/life/hood/speech/staged'
import {SPEECH_WORDS} from '@/lib/life/hood/speech/words'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {talkView} from '@/lib/life/hood/speech/view'
import {thingIn} from '@/lib/life/hood/thingWords'

/** the ways the script says that a thing changes hands */
const PASSES = /(?:^|[^\w])(?:hands? (?:you|him|her|over|back|the|me)\b|gives? (?:you|him|her|me) |holds out |push(?:es)? the \w+ over|hand to hand)/i
/** lines that say it and are nobody's hands on the street: why */
const ELSEWHERE: Readonly<Record<string, string>> = {
  'story.m.the-same-step.aftermath': 'a card after the chapter', 'story.m.dads-hero.aftermath': 'a card after the chapter', 'story.m.drive-the-retest.aftermath': 'a card after the chapter',
  'story.m.famend-door.c.child': 'his question, not the album, is the answer', 'story.turn.raj-after-a-loss.let-dad': 'the act itself follows (the card is signed in it)',
  'story.m.oly-fold.offer': 'the act itself follows (he folds it)', 'story.m.zri-the-coat.offer': 'he asks for it: the answers hand it over', 'story.s.aek-empty-side.mate': 'a thing asked for later',
  'story.m.the-street-empties.c': 'seen in its film: the hand goes past him to the neighbour (young-turns.ts → turn-away)',
  'story.giver.crowd-erez.voice': 'a manner of speaking', 'story.m.local-zri.offer': 'a manner of speaking', 'story.m.r-ter-s4.a.the-sign': 'held up, not given',
}
const talk = (k: string) => /^story\.(?:m|s|turn|call|heist|mem|giver)\./.test(k) && !/\.(?:title|hint|ctl|detail)\b/.test(k)

describe('a thing passes from hand to hand', () => {
  it('has a row, or a reason, for every line of the street that says so', () => {
    const open = Object.entries(STORY_WORDS).filter(([k, v]) => talk(k) && PASSES.test(v) && thingIn(v) && !HANDOVERS[k] && !ELSEWHERE[k]
      && !(STAGED[k] ?? []).some(b => b.key && (HANDOVERS[b.key] || (b.gesture === 'give' && b.prop)))).map(([k, v]) => `${k}: ${v}`)
    expect(open).toEqual([])
  })
  it('names only lines, beats and answers that exist, and things that can be drawn', () => {
    for (const [k, h] of Object.entries(HANDOVERS)) { expect(STORY_WORDS[k] ?? SPEECH_WORDS[k], k).toBeTruthy(); expect(HAND_FORMS, k).toContain(h.thing) }
    expect([...HAND_FORMS].sort()).toEqual([...HAND_THINGS].sort())
  })
  it('Dad really gives him the paper: his hand, the boy’s hand, a look at it, and then the words go on', () => {
    const beats = STAGED['story.heist.table']!
    expect(handedOn({line: 'story.heist.table', beat: beats[0]})).toEqual({thing: 'newspaper', from: 'them'})
    expect(beats[1]!.still).toBeGreaterThan(1000)
    const v = talkView('dad', {id: 't', who: 'dad', line: 'story.heist.table'}, {}, {who: 'dad', beat: beats[0]!, ix: 0, staged: true}, true)
    expect(v.pass).toMatchObject({thing: 'newspaper', from: 'them'})
  })
  it('is one act: out, taken, both of them, his; the two hands are on it together before one lets go', () => {
    expect(handNow(0)).toMatchObject({giver: 0, taker: 0, own: 0}); const m = handNow(HAND.takes)
    expect(m.giver).toBe(1); expect(m.taker).toBe(1); expect(m.own).toBe(0)
    expect(handNow(HAND.home)).toMatchObject({giver: 0, taker: 1, own: 1, home: 1}); expect(handNow(9)).toMatchObject({own: 1, home: 1, looks: 0, two: false})
    let was = handNow(0); for (let t = 0.02; t < 4; t += 0.02) { const n = handNow(t); expect(n.own).toBeGreaterThanOrEqual(was.own); expect(n.own > 0 && n.taker < 1).toBe(false); was = n }
  })
  it('an answer that gives something is the act, once, whatever is said back', () => {
    const say = (ix: number) => talkView('kiosk', {id: 'c', who: 'mate', line: 'story.m.the-steps.c'}, {}, {who: 'mate', beat: {who: 'mate', text: 'x'}, ix, staged: false, answer: 'story.m.the-steps.c.give'}, true).pass
    expect(say(100)).toMatchObject({thing: 'scarf', from: 'hero'}); expect(say(101)!.at).toBe(say(100)!.at)
    expect(ANSWERS['story.m.open-radio.a.aerial']!.act).toBe('give')
  })
})
