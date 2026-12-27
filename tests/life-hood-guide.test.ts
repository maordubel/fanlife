/**
 * LIFE · the hood — GUIDANCE (lib/life/hood/guide.ts; owner 08.12.2026: "very clear how you can continue, not
 * over-explained"): lost after 25 s with no progress, at most two tips from 40 s (the second gives the way), a call when
 * the one with something for him is near, one what-now line, and the edge glow on the frame toward what is off the glass.
 */
import {describe, expect, it} from 'vitest'
import {GUIDE, edgeAt, sideOf, guideStep, isLost, newGuide, tipKey, whatNow, type Guide, type GuideEv} from '@/lib/life/hood/guide'
import {GUIDE_WORDS} from '@/lib/life/hood/guide-words'
import {HOOD_WORDS} from '@/lib/life/hood/words'

const run = (g: Guide, secs: number, o: {key?: string; d?: number | null; tips?: boolean; near?: string | null; closer?: number} = {}) => {
  const ev: (GuideEv & {t: number})[] = []
  let d = o.d === undefined ? 50 : o.d
  for (let i = 0; i < secs * 10; i++) { if (o.closer && d !== null) d = Math.max(0, d - o.closer / 10); const r = guideStep(g, {dt: 0.1, key: o.key ?? 'a', d, tips: o.tips ?? true, near: o.near ?? null}); g = r.g; for (const e of r.ev) ev.push({...e, t: Math.round(g.t)}) }
  return {g, ev}
}

describe('guidance: lost, tips and the call', () => {
  it('standing still: lost at 25 s, a tip at 40 s, the second 30 s later, never a third', () => {
    const {g, ev} = run(newGuide(), 200)
    expect(ev.filter(e => e.k === 'lost').map(e => e.t)).toEqual([GUIDE.lost])
    expect(ev.filter(e => e.k === 'tip').map(e => [e.t, (e as {n: number}).n])).toEqual([[GUIDE.tip, 1], [GUIDE.tip + GUIDE.again, 2]])
    expect(isLost(g)).toBe(true)
  })
  it('walking toward it is progress: no tip, never lost', () => {
    const {ev} = run(newGuide(), 60, {d: 300, closer: 3})
    expect(ev).toEqual([])
  })
  it('a step done starts the count again', () => {
    let {g} = run(newGuide(), 35)
    expect(isLost(g)).toBe(true)
    const r = run(g, 1, {key: 'b'}); g = r.g
    expect(isLost(g)).toBe(false); expect(r.ev).toEqual([])
  })
  it('tips off in settings: still lost (the marks lead him), no tip', () => {
    const {ev} = run(newGuide(), 120, {tips: false})
    expect(ev.map(e => e.k)).toEqual(['lost'])
  })
  it('nothing to find: no lost, no tip', () => {
    expect(run(newGuide(), 120, {d: null}).ev).toEqual([])
  })
  it('the one with something for him calls once, and again only for the next thing', () => {
    let r = run(newGuide(), 10, {near: 'dad', d: 8})
    expect(r.ev.filter(e => e.k === 'call').length).toBe(1)
    r = run(r.g, 5, {near: 'dad', key: 'b', d: 8})
    expect(r.ev.filter(e => e.k === 'call').length).toBe(1)
  })
})

describe('guidance: the words', () => {
  it('a tip says who and where, then gives the way; what now says one line', () => {
    expect(tipKey(1, {who: 'Ofir', place: 'the corner'})).toEqual({key: 'guide.tip.who', vars: {who: 'Ofir', place: 'the corner'}})
    expect(tipKey(2, {who: 'Ofir', place: 'the corner'}).key).toBe('guide.tip.way')
    expect(whatNow({step: 'Talk to Dad', who: null, place: null, dist: 12.4})).toEqual({key: 'guide.now.step', vars: {step: 'Talk to Dad', m: '12'}})
    expect(whatNow({step: null, who: 'Ofir', place: 'the corner', dist: 80}).key).toBe('guide.now.who')
    expect(whatNow({step: null, who: null, place: null, dist: null}).key).toBe('guide.now.free')
    for (const k of Object.keys(GUIDE_WORDS)) expect(HOOD_WORDS[k], k).toBe(GUIDE_WORDS[k])
    for (const k of ['guide.tip.who', 'guide.tip.place', 'guide.tip.way', 'guide.now.step', 'guide.now.step.here', 'guide.now.who', 'guide.now.who.near', 'guide.now.free', 'guide.call', 'guide.edge', 'guide.edge.step', 'guide.now.way', 'guide.now.book', 'hud.set.tips', 'hud.set.tips.on', 'hud.set.tips.off']) expect(GUIDE_WORDS[k], k).toBeTruthy()
  })
})

describe('guidance: the edge glow', () => {
  it('nothing when the point is on the glass; on the frame, toward it, when it is off; at the bottom when behind', () => {
    expect(edgeAt({x: 200, y: 400, behind: false}, 390, 844)).toBeNull()
    expect(sideOf(10, 0, 0, 390, 765)).toMatchObject({x: 48}); expect(sideOf(-10, 0, 0, 390, 765)).toMatchObject({x: 342}); expect(sideOf(0, 10, 0, 390, 765).angle).toBeCloseTo(0); expect(sideOf(0.1, -10, 0, 390, 765).y).toBeLessThan(765 * 0.5)
    const right = edgeAt({x: 900, y: 422, behind: false}, 390, 844)!
    expect(right.x).toBeCloseTo(390 - 28, 0); expect(right.angle).toBeCloseTo(Math.PI / 2, 1)
    const up = edgeAt({x: 195, y: -500, behind: false}, 390, 844)!
    expect(up.y).toBeCloseTo(28, 0); expect(Math.abs(up.angle)).toBeLessThan(0.05)
    const back = edgeAt({x: 195, y: 300, behind: true}, 390, 844)!
    expect(back.y).toBeGreaterThan(844 / 2)
    for (const p of [right, up, back]) { expect(p.x).toBeGreaterThanOrEqual(27); expect(p.x).toBeLessThanOrEqual(390 - 27); expect(p.y).toBeGreaterThanOrEqual(27); expect(p.y).toBeLessThanOrEqual(844 - 27) }
  })
})
