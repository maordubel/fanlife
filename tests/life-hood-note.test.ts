import {describe, expect, it} from 'vitest'
import {noteFlag, noteHow, noteOf} from '@/lib/life/hood/note'
import {storyLegs} from '@/lib/life/hood/story/night'
import {hoodWord} from '@/lib/life/hood/words'
import type {ArchiveRef} from '@/lib/life/universal/types'

type M = {home: string; away: string; homeGoals: number; awayGoals: number}
const row = (on: string, title: string, match?: M, hint = 'The Cup'): ArchiveRef => ({factId: on + title, title, year: Number(on.slice(0, 4)), on, precision: 'day', hint, sources: [{publisher: 'p'}], ...(match ? {match} : {})} as unknown as ArchiveRef)
const view = (anchors: ArchiveRef[]) => ({clubId: 'x', name: 'Reds', city: 'c', ownNames: ['Reds'], rival: null, ground: null, anchors})

describe('LIFE · the note (lib/life/hood/note.ts) — the first leg in pencil on the back of tonight', () => {
  const first = row('1986-09-17', 'Blues 1-0 Reds'), second = row('1986-10-01', 'Reds 2-1 Blues', {home: 'Reds', away: 'Blues', homeGoals: 2, awayGoals: 1}), old = row('1985-10-01', 'Blues 3-0 Reds'), same = row('1986-09-20', 'Reds 1-1 Blues')
  it('finds the first leg in the club\'s own archive: the same two sides, the grounds changed over, in the weeks before', () => {
    const legs = storyLegs(view([old, first, same, second]) as never, {end: second, personal: row('1986-10-01', 'A walk home')})
    expect(Object.keys(legs)).toEqual(['end']); expect(legs.end!.on).toBe('1986-09-17'); expect(legs.end!.match).toMatchObject({home: 'Blues', away: 'Reds', homeGoals: 1, awayGoals: 0})
    // a year earlier is another tie; the same ground twice is not a tie; no earlier row, no note
    expect(storyLegs(view([old, same, second]) as never, {end: second})).toEqual({})
    // a league match a fortnight before a cup night between the same two sides is two matches, not a tie
    expect(storyLegs(view([row('1986-09-17', 'Blues 1-0 Reds', undefined, 'League derby'), second]) as never, {end: second})).toEqual({})
    expect(Object.keys(storyLegs(view([row('1986-09-17', 'Blues 1-0 Reds', undefined, 'Cup quarter-final, first leg'), {...second, hint: 'Cup quarter-final, second leg. A derby.'}]) as never, {end: {...second, hint: 'Cup quarter-final, second leg. A derby.'}}))).toEqual(['end'])
  })
  it('adds the two nights and counts the goals scored away, and never says who went through', () => {
    const leg = storyLegs(view([first, second]) as never, {end: second}).end!, n = noteOf(second, leg)!
    expect(n.front.line).toBe('Reds 2–1 Blues'); expect(n.back.line).toBe('Blues 1–0 Reds')
    expect(n.sum).toEqual({a: 'Reds', an: 2, b: 'Blues', bn: 2}); expect(n.away).toEqual({a: 0, b: 1})
    expect(JSON.stringify(n)).not.toMatch(/through|eliminated|qualif/i)
    expect(noteOf(second, null)).toBeNull(); expect(noteOf(second, row('1986-09-17', 'x', {home: 'Greens', away: 'Reds', homeGoals: 1, awayGoals: 0}))).toBeNull()
  })
  it('keeps what he did with it, and has words for every line', () => {
    expect(noteHow({[noteFlag('end')]: 'written'}, 'end')).toBe('written'); expect(noteHow({[noteFlag('end')]: true}, 'end')).toBeNull(); expect(noteHow({}, 'end')).toBeNull()
    for (const k of ['hood.note2.kicker', 'hood.note2.tonight', 'hood.note2.turn', 'hood.note2.first', 'hood.note2.sum', 'hood.note2.away', 'hood.note2.write', 'hood.note2.fold', 'hood.note2.written', 'hood.note2.folded', 'hood.note2.dad']) expect(hoodWord(k), k).not.toBe(k)
  })
})
