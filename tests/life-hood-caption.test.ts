import {describe, expect, it} from 'vitest'
import {CAPTION_AGE, captionFlag, captionFor} from '@/lib/life/hood/caption'
import {clipFlag} from '@/lib/life/hood/home'
import {hoodWord} from '@/lib/life/hood/words'
import type {ArchiveRef} from '@/lib/life/universal/types'

const night = (id: string, us: 'home' | 'away', hg: number, ag: number): ArchiveRef => ({factId: id, title: `A ${hg}-${ag} B`, year: 1986, on: '1986-05-24', precision: 'day', sources: [{publisher: 'p'}], match: {home: 'A', away: 'B', homeGoals: hg, awayGoals: ag, us, result: 'won'}} as unknown as ArchiveRef)

describe('LIFE · the caption (lib/life/hood/caption.ts) — a line under the cutting, from the one recorded row', () => {
  const nights = {a: night('a', 'home', 2, 1), b: night('b', 'away', 0, 3), c: night('c', 'home', 1, 0)}
  it('waits only for a night he has cut out and not yet written under, the newest first, from nine', () => {
    expect(captionFor({age: 10, done: ['a', 'b'], nights, flags: {}})).toBeNull()
    expect(captionFor({age: 10, done: ['a', 'b'], nights, flags: {[clipFlag('a')]: true}})?.of).toBe('a')
    expect(captionFor({age: 10, done: ['a', 'b'], nights, flags: {[clipFlag('a')]: true, [clipFlag('b')]: true}})?.of).toBe('b')
    expect(captionFor({age: 10, done: ['a'], nights, flags: {[clipFlag('a')]: true, [captionFlag('a')]: true}})).toBeNull()
    expect(captionFor({age: CAPTION_AGE - 1, done: ['a'], nights, flags: {[clipFlag('a')]: true}})).toBeNull()
  })
  it('three different lines, one of them the row; the others a goal out on the other side only; our goals never change', () => {
    for (const id of ['a', 'b', 'c'] as const) { const c = captionFor({age: 12, done: [id], nights, flags: {[clipFlag(id)]: true}})!, m = nights[id].match!
      expect(new Set(c.lines).size).toBe(3)
      expect(c.lines[c.right]).toBe(`${m.home} ${m.homeGoals}–${m.awayGoals} ${m.away}`)
      expect(c.ours).toBe(m.us === 'home' ? m.homeGoals : m.awayGoals)
      for (const l of c.lines) { const g = /(\d+)–(\d+)/.exec(l)!; expect(Number(m.us === 'home' ? g[1] : g[2])).toBe(c.ours); expect(Number(g[1])).toBeGreaterThanOrEqual(0); expect(Number(g[2])).toBeGreaterThanOrEqual(0) }
      // the same night asks the same way every time
      expect(captionFor({age: 12, done: [id], nights, flags: {[clipFlag(id)]: true}})).toEqual(c) }
  })
  it('has words', () => { for (const k of ['hood.caption.kicker', 'hood.caption.title', 'hood.caption.account', 'hood.caption.wrong', 'hood.caption.right', 'hood.caption.right.first', 'hood.home.use.caption']) expect(hoodWord(k), k).not.toBe(k) })
})
