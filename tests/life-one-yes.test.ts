import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {AERIAL_ID, type AerialS} from '@/lib/life/hood/acts3d/aerial'
import {newAct3d, def3d} from '@/lib/life/hood/acts3d'
import {radioMatch, RADIO_MISSION} from '@/lib/clubs/life/radio-match'
import {radioOf} from '@/lib/life/hood/story/radio'
import {saidYes} from '@/lib/life/hood/story/way-acts'
import type {ActId} from '@/lib/life/hood/story/script/types'
import type {ClubArchiveView} from '@/lib/life/rush/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'

const id = AERIAL_ID as unknown as ActId, src = (p: string) => readFileSync(p, 'utf8')
const run = (hands: boolean, seed: number, v = 'one') => {
  const s = newAct3d(id, {seed, level: 0, v}), d = def3d(id)
  for (let t = 0, n = 0; t < 120 && !s.done; t += 0.05) { if (hands && t > n) { n += 0.16; d.tap(s) } d.step(s, 0.05) }
  return s as unknown as AerialS
}

describe('one yes, and it goes (rule life-one-yes)', () => {
  it('the way he chose is his yes, for that mission only', () => {
    expect(saidYes({mission: 'open-radio', plan: 'open-radio/dial'})).toBe(true)
    expect(saidYes({mission: 'open-radio', plan: 'other/dial'})).toBe(false)
    expect(saidYes({mission: 'open-radio', plan: null})).toBe(false)
  })
  it('a game is led into by its film: it begins by itself, on the street and on the table alike', () => {
    expect(src('components/clubs/life/hood/acts3d/ActWorld.tsx')).toContain('begin.current()')
    expect(src('components/clubs/life/hood/ActCard.tsx')).toContain('begin.current()')
    expect(src('components/clubs/life/hood/acts/GlassShell.tsx')).not.toContain("<span>{w('story.act.shell.play')}</span>")
  })
})

describe('the first mission (rule life-the-first-mission)', () => {
  it('ends whatever he does with his hands, and hands that try find the voice', () => {
    for (const seed of [1, 7, 42]) for (const v of ['any', 'one', 'two']) {
      const good = run(true, seed, v), idle = run(false, seed, v)
      expect(good.done && idle.done, `${v}/${seed}`).toBe(true)
      expect(good.phase).toBe('goal'); expect(idle.phase).toBe('street')
      expect(def3d(id).stars(good as never)).toBeGreaterThanOrEqual(2); expect(def3d(id).stars(idle as never)).toBe(1)
    }
  })
  const row = (year: number) => ({name: 'Hapoel Tel Aviv', ownNames: [], recorded: {}, anchors: [{on: '1984-03-10', precision: 'day', year, title: '', match: {home: 'Hapoel Tel Aviv', away: 'Maccabi Tel Aviv'}}]}) as unknown as ClubArchiveView
  it('is on the radio only in the year he is six, and never a match another scene stands on', () => {
    expect(radioMatch(row(1984), 'hapoel-tel-aviv', 1978)[RADIO_MISSION]?.on).toBe('1984-03-10')
    expect(radioMatch(row(1984), 'hapoel-tel-aviv', 1990)).toEqual({})
    expect(radioMatch(row(1984), 'aek', 1978)).toEqual({})
    expect(radioMatch(row(1984), 'hapoel-tel-aviv', 1978, {x: {on: '1984-03-10'} as ArchiveRef})).toEqual({})
  })
  it('names only whom the record names', () => {
    const night = (scorers: {name: string; minute: number | null}[]) => ({on: '1984-10-03', match: {home: 'A', away: 'B', detail: {scorers}}}) as unknown as ArchiveRef
    expect(radioOf(null)).toBeNull()
    expect(radioOf(night([]))?.v).toBe('any')
    expect(radioOf(night([{name: 'X', minute: null}, {name: 'Y', minute: null}]))).toMatchObject({v: 'one', names: ['X']})
    expect(radioOf(night([{name: 'X', minute: 41}, {name: 'Y', minute: 43}]))?.v).toBe('two')
    expect(radioOf(night([{name: 'X', minute: 10}, {name: 'Y', minute: 80}]))?.v).toBe('one')
  })
})
