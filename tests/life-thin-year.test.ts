import {describe, expect, it} from 'vitest'
import {lifeAnchors, THIN_TIMELINE, THIN_YEAR} from '@/lib/clubs/life/pack'

/** A timeline that is rich today can be empty in the years a life is lived: those years read the club's own recorded matches. */
const src = {id: 's', title: 'Match record', publisher: 'The archive', url: 'https://example.org/m', access: 'available', checkedAt: '2026-11-29'}
const fact = (id: string, on: string) => ({id, value: {title: `Night ${id}`, on, hint: ''}, sources: ['s'], status: 'approved', confidence: 3})
const match = (id: string, on: string, competition: string, more: object = {}) => ({id, value: {name: 'Us 2-1 Them', on, competition}, sources: ['s'], status: 'approved', confidence: 2, ...more})
const day = (y: number, i: number) => `${y}-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`

describe('a thin year of a full timeline', () => {
  const full = 2020, lived = 1986
  const timeline = Array.from({length: THIN_TIMELINE + 20}, (_, i) => fact(`t${i}`, day(full + (i % 3), Math.floor(i / 3))))
  const data = (matches: unknown[]) => ({timeline, archive: [], sources: [src], locales: {content: 'en'}, matches}) as never
  it('is supplemented from the recorded notable matches of that year only', () => {
    const got = lifeAnchors(data([
      match('old-europe', `${lived}-11-05`, 'European Cup Winners\' Cup'),
      match('old-league', `${lived}-10-12`, 'First Division'),
      match('new-europe', `${full}-12-30`, 'UEFA Champions League'),
      match('held', `${lived}-09-17`, 'UEFA Cup', {status: 'proposed'}),
      match('weak', `${lived}-09-18`, 'UEFA Cup', {confidence: 1}),
    ]))
    expect(got.filter(a => a.year === lived).map(a => a.factId)).toEqual(['old-europe'])
    expect(got.some(a => a.factId === 'new-europe')).toBe(false)
    expect(got.length).toBe(timeline.length + 1)
  })
  it('stops once the year holds enough nights of its own', () => {
    const own = Array.from({length: THIN_YEAR}, (_, i) => fact(`o${i}`, day(lived, i)))
    const got = lifeAnchors({timeline: [...timeline, ...own], archive: [], sources: [src], locales: {content: 'en'}, matches: [match('old-europe', `${lived}-11-05`, 'UEFA Cup')]} as never)
    expect(got.some(a => a.factId === 'old-europe')).toBe(false)
  })
})
