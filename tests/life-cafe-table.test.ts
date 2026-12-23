/**
 * LIFE · the café's table (mini-games wave 1): Gate 9 against the same friend. No man from the future on either side, a
 * record that counts every game, a board that shows it.
 */
import {describe, expect, it} from 'vitest'
import {afterGame, played, recordOf, RUMBLE_FLAG, sayOf} from '@/lib/life/hood/rumbleTable'
import {onSlate, writeSlate} from '@/lib/life/hood/slate'
import {tableOpen} from '@/lib/life/hood/clubRounds'
import {hoodWord} from '@/lib/life/hood/words'
import {loadClub} from '@/lib/clubs/resolver'
import {dealRival, poolOfYear, ratedPool, rumbleFrom, yearReady} from '@/lib/clubs/rumble'
import {cardOf, draftRules} from '@/lib/clubs/rumble-draft'
import {botDraft} from '@/lib/draft-core/engine'

describe('the record between you', () => {
  it('counts every full time and remembers the last score; a broken flag is an empty record', () => {
    let f = ''
    for (const [u, t] of [[3, 1], [0, 2], [2, 2], [4, 0]] as const) f = afterGame(recordOf({[RUMBLE_FLAG]: f}), u, t)
    const r = recordOf({[RUMBLE_FLAG]: f}); expect(r).toEqual({w: 2, d: 1, l: 1, us: 4, them: 0}); expect(played(r)).toBe(4)
    expect(played(recordOf({[RUMBLE_FLAG]: 'x'}))).toBe(0); expect(played(recordOf({}))).toBe(0)
  })
  it('he has something to say about it, in words', () => {
    const r = (w: number, l: number) => ({w, d: 0, l, us: 1, them: 0})
    expect(sayOf(recordOf({}), 'sit')).toMatch(/first$/); expect(sayOf(r(2, 1), 'sit')).toMatch(/behind$/); expect(sayOf(r(1, 2), 'sit')).toMatch(/ahead$/)
    for (const k of ['first', 'ahead', 'behind', 'level', 'won', 'lost', 'draw']) expect(hoodWord(`hood.break.cafe.say.${k}`)).not.toBe(`hood.break.cafe.say.${k}`)
  })
  it('the board shows what was chalked, and stops when it is taken down', () => {
    const seen: string[] = [], off = onSlate(l => seen.push(l.join('/')))
    writeSlate(['A', 'B']); writeSlate(['A', 'B']); writeSlate(['C']); off(); writeSlate(['D']); expect(seen).toEqual(['A/B', 'C']); writeSlate([])
  })
})

describe('no man from the future', () => {
  it.each(['hapoel-tel-aviv', 'panathinaikos'])('%s: from its first year a whole table can be dealt, both sides already there', async id => {
    const pool = ratedPool((await loadClub(id))!.data), from = rumbleFrom(pool)!
    expect(from).toBeGreaterThan(1900); expect(yearReady(poolOfYear(pool, from - 1))).toBe(false)
    expect(tableOpen({rumble: true, rumbleFrom: from}, from)).toBe(true); expect(tableOpen({rumble: true, rumbleFrom: from}, from - 1)).toBe(false)
    const then = poolOfYear(pool, from); expect(then.every(p => p.fromYear !== null && p.fromYear <= from)).toBe(true)
    expect(then.every(p => p.toYear === null || p.toYear <= from)).toBe(true); expect(pool.some(p => p.fromYear !== null && p.fromYear <= from && (p.toYear ?? 0) > from)).toBe(true)
    for (let seed = 1; seed <= 6; seed++) {
      const rival = dealRival(then, seed)!; expect(rival).not.toBeNull()
      const his = new Set(rival.map(c => c.id)), cards = then.filter(p => !his.has(p.id)).map(cardOf)
      for (const style of ['premium', 'budget'] as const) expect(botDraft(draftRules('five', seed), cards, seed, style).error, `${id} ${from} ${seed} ${style}`).toBeFalsy()
    }
  }, 60000)
})
