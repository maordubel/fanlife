import {describe, expect, it} from 'vitest'
import {BREAD, BREAD_KEYS, breadAfter, breadAsk, breadFlag, breadHold, breadHome, breadLeft, breadNow, breadShut, breadStart} from '@/lib/life/hood/bread'
import {hoodWord} from '@/lib/life/hood/words'

describe('LIFE · the bread (lib/life/hood/bread.ts) — a short errand with three ends', () => {
  const o = {age: 8, week: 3, matchday: false, busy: false, flags: {}}
  it('Mum calls once a week, to a boy, never on matchday or over a chapter', () => {
    expect(breadNow(o)).toBe(true)
    // the first loaf of his life is the chapter's: no second one on the same doorstep
    expect(breadNow({...o, age: 6, flags: {}})).toBe(false); /* (nor the evening after it: she sent him for bread again, 29.12.2026) */ expect(breadNow({...o, age: 6, flags: {'story:done:half-a-loaf': true}})).toBe(false); expect(breadNow({...o, age: 7, flags: {}})).toBe(false); expect(breadNow({...o, age: 7, flags: {'story:done:half-a-loaf': true}})).toBe(true); expect(breadNow({...o, age: 8, flags: {}})).toBe(true)
    expect(breadNow({...o, age: BREAD.to + 1})).toBe(false); expect(breadNow({...o, matchday: true})).toBe(false); expect(breadNow({...o, busy: true})).toBe(false)
    expect(breadNow({...o, flags: {[breadFlag(3)]: 'home'}})).toBe(false); expect(breadNow({...o, week: 4, flags: {[breadFlag(3)]: 'home'}})).toBe(true)
  })
  it('home with it in time: Dad\'s; with no coin it goes on the slate and the kiosk man remembers', () => {
    const b = breadStart(10); expect(breadLeft(b, 10)).toBe(1); expect(breadHome(b)).toBeNull()
    const paid = breadAsk(b, 60, 2); expect(paid.ev).toBe('loaf'); expect(breadHome(paid.b!)).toBe('home'); expect(breadAfter('home', paid.b!.slate).bonds).toEqual([['dad', 1]])
    const trust = breadAsk(b, 60, 0); expect(trust.ev).toBe('slate'); expect(breadAfter('home', trust.b!.slate).bonds).toEqual([['dad', 1], ['kiosk', 1]])
  })
  it('one more round first: the mate holds the bag, and it still gets home', () => {
    const bag = breadHold(breadAsk(breadStart(0), 30, 1).b!); expect(bag.held).toBe(true); expect(breadHome(bag)).toBe('held'); expect(breadAfter('held', false).bonds).toEqual([['mate', 1]])
    // nothing to hold before the kiosk
    expect(breadHold(breadStart(0)).held).toBe(false)
  })
  it('too late is not lost: the neighbour has kept him the end of a loaf', () => {
    const b = breadStart(0); expect(breadShut(b, BREAD.shut - 1)).toBe(false); expect(breadShut(b, BREAD.shut + 1)).toBe(true); expect(breadLeft(b, BREAD.shut + 5)).toBe(0)
    const r = breadAsk(b, BREAD.shut + 1, 5); expect(r.ev).toBe('late'); expect(r.b).toBeNull()
    const af = breadAfter('late', false); expect(af.bonds).toEqual([['neighbour', 1]])
    for (const e of ['home', 'held', 'late'] as const) for (const [, by] of breadAfter(e, true).bonds) expect(by).toBeGreaterThan(0)
  })
  it('has its words', () => { for (const k of BREAD_KEYS) expect(hoodWord(k), k).not.toBe(k) })
})
