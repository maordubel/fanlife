import {describe, expect, it} from 'vitest'
import {ENDING, LONG_WAY, LONG_WAY_VIEW, atTheDoor, longWayAfter, longWayNow, wayHomeAfter, wayHomeNow, wayHomeView} from '@/lib/life/hood/gesture'
import {hoodWord} from '@/lib/life/hood/words'

describe('LIFE · gestures (lib/life/hood/gesture.ts) — a thing his hands do, not a box of answers', () => {
  it('the long way home: from twelve, with a mate who knows him, once in a life', () => {
    expect(longWayNow({age: 12, bonds: {mate: 1}, flags: {}})).toBe(true)
    expect(longWayNow({age: 11, bonds: {mate: 3}, flags: {}})).toBe(false); expect(longWayNow({age: 15, bonds: {}, flags: {}})).toBe(false)
    expect(longWayNow({age: 15, bonds: {mate: 2}, flags: {[LONG_WAY]: 'walk'}})).toBe(false)
  })
  it('walking him out costs the goal and is what the friend keeps; staying costs nothing', () => {
    expect(longWayAfter('walk')).toMatchObject({mate: 2, seesGoal: false}); expect(longWayAfter('stay')).toMatchObject({mate: 1, seesGoal: true}); expect(longWayAfter('alone')).toMatchObject({mate: 0, seesGoal: true})
  })
  it('the way home: his child at the door, else the new supporter alone; a life with no scarf is met with theirs; once', () => {
    expect(atTheDoor({child: 2})).toBe('child'); expect(atTheDoor({})).toBe('supporter'); expect(atTheDoor({child: 0})).toBe('supporter')
    expect(wayHomeView('child', true).sayKey).not.toBe(wayHomeView('child', false).sayKey); expect(wayHomeView('supporter', true).titleKey).not.toBe(wayHomeView('child', true).titleKey)
    expect(wayHomeNow({})).toBe(true); expect(wayHomeNow({[ENDING]: 'tie'})).toBe(false)
  })
  it('every picture, line and gesture has words, three gestures each, and none of them is a yes or a no', () => {
    const views = [LONG_WAY_VIEW, wayHomeView('child', true), wayHomeView('supporter', false)]
    for (const v of views) { expect(v.picks.length).toBe(3)
      for (const k of [v.kickerKey, v.titleKey, v.sayKey, ...v.picks.map(p => p.key)]) { expect(hoodWord(k), k).not.toBe(k); expect(hoodWord(k)).not.toMatch(/^(yes|no|ok)\b/i) } }
    for (const g of ['stay', 'walk', 'alone'] as const) expect(hoodWord(longWayAfter(g).lineKey)).not.toBe(longWayAfter(g).lineKey)
    for (const g of ['tie', 'hold', 'give'] as const) expect(hoodWord(wayHomeAfter(g))).not.toBe(wayHomeAfter(g))
    for (const k of ['hood.gesture.long-way.heard', 'hood.gesture.long-way.heard.sub']) expect(hoodWord(k), k).not.toBe(k)
  })
})
