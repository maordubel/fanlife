/**
 * LIFE · one match, one scene in a life (rule life-one-night-one-scene, 22.12.2026). The track's stations and THE
 * WORKER's scenes are bound first; the Fitter skips their nights and takes the next-best night of each chapter's years
 * (`lib/clubs/life/life-nights.ts`, `story/night.ts → storyNights(…, reserved)`); the treatments skip both. For every
 * club: no two scenes of one life stand on the same match.
 */
import {readdirSync} from 'node:fs'
import {beforeAll, describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {greatRows, lifeBorn} from '@/lib/clubs/life/great'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {lifeNights, ownTrackNights, type LifeNights} from '@/lib/clubs/life/life-nights'
import {trackNights} from '@/lib/clubs/life/tracks'
import {missionById} from '@/lib/life/hood/story/director'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {kindsOf} from '@/lib/life/rush/archive'
import {nightDrama} from '@/lib/life/hood/story/drama/great'

type Timeline = {birthYear?: number; chapterNights?: Record<string, string>}
const CLUBS = readdirSync('club-packs')
/** a night the owner chose for a chapter (`chapterNights`, approved) that a WORKER scene also talks of: the chapter lives it,
 *  the WORKER scene is a conversation about it afterwards. Named here for the owner; nothing else may share. */

/** one club plays one match a day: the same day (or, with no day, the same fact) is the same match */
const matchOf = (n: ArchiveRef) => (n.precision === 'day' && n.on ? n.on : n.factId)
const shared = (all: Readonly<Record<string, ArchiveRef>>) => {
  const by = new Map<string, string[]>()
  for (const [id, n] of Object.entries(all)) by.set(matchOf(n), [...(by.get(matchOf(n)) ?? []), id])
  return [...by.values()].filter(v => v.length > 1)
}

const lives: Record<string, LifeNights & {born: number | null; great: ReturnType<typeof greatRows>; view: ReturnType<typeof rushView>}> = {}
beforeAll(async () => {
  for (const club of CLUBS) {
    // what the LIFE page loads (app/clubs/[slug]/life/page.tsx → loadClub), and the nights and great nights it hands the hood
    const c = await loadClub(club)
    if (!c) continue
    const t = (LIFE_TIMELINE as Record<string, Timeline | undefined>)[club], born = lifeBorn(club)
    const view = rushView(c.data), l = lifeNights(view, club, born, t?.chapterNights)
    lives[club] = {...l, born, view, great: greatRows(c.data, born, undefined, l.lived)}
  }
}, 600_000)

describe('one match, one scene: every club', () => {
  it('every club with a pack is checked', () => { expect(Object.keys(lives).length).toBeGreaterThanOrEqual(12) })

  it('no two scenes of one life stand on the same match, THE WORKER\'s scenes included, with no exception', () => {
    const bad: string[] = []
    for (const [club, l] of Object.entries(lives)) for (const ids of shared(l.all)) bad.push(`${club}: ${ids.join(' = ')}`)
    expect(bad).toEqual([])
    // THE WORKER keeps its nights: Chelsea for w-e01, Benfica for w-c06; the chapter and the great night take others
    const hta = lives['hapoel-tel-aviv']!
    expect(hta.all['w-e01']!.on).toBe('2001-10-18'); expect(hta.all['sunday-table']?.on).not.toBe('2001-10-18')
    expect(hta.all['w-c06']!.on).toBe('2010-11-24')
    expect(hta.great.map(g => g.night.on)).not.toContain('2010-11-24')
  })

  it('an away great night plays as an away night: the away allocation and the trip, or the radio; never the home gate', () => {
    const hta = lives['hapoel-tel-aviv']!, r = hta.great.find(g => g.night.on === '2010-08-18')!
    expect(r.night.match?.us).toBe('away')
    const n = nightDrama(r, {age: 2010 - hta.born!, money: 10, flags: {}, bonds: {}}, 'home')
    expect(n.drama.choices.map(c => c.id)).toEqual(['in', 'radio'])
    const text = Object.values(n.words).join(' ')
    expect(text).toMatch(/away end/); expect(text).not.toMatch(/last bus|outside under the lights|the gate, the steps, the stand/)
    // every club: no away or neutral great night is offered the walk to the home gate
    for (const [club, l] of Object.entries(lives)) for (const g of l.great) if (g.night.match && g.night.match.us !== 'home') {
      const d = nightDrama(g, {age: g.night.year - l.born!, money: 10, flags: {}, bonds: {}}, 'home')
      expect(d.drama.choices.map(c => c.id), `${club} ${g.night.on}`).toEqual(['in', 'radio'])
    }
  })

  it('no great night of any club stands on a night of THE WORKER\'s scenes', () => {
    for (const [club, l] of Object.entries(lives)) {
      const worker = new Set(Object.keys(l.all).filter(id => id.startsWith('w-')).map(id => matchOf(l.all[id]!)))
      for (const g of l.great) expect(worker.has(matchOf(g.night)), `${club} ${g.night.on}`).toBe(false)
    }
  })

  it('no shared chapter is given a night a station of its own club lives, and the chapters keep the order they are lived', () => {
    for (const [club, l] of Object.entries(lives)) {
      const fixed = new Set(Object.values(l.fixed).map(matchOf))
      for (const [id, n] of Object.entries(l.life)) {
        const own = (LIFE_TIMELINE as Record<string, Timeline | undefined>)[club]?.chapterNights?.[id]
        if (!own || Object.values(ownTrackNights(club)).some(s => matchOf(s) === own)) expect(fixed.has(matchOf(n)), `${club}: ${id} ${n.on}`).toBe(false)
      }
      // an older age never on an earlier night, across the chapters and the club's own stations
      const lived = [...Object.entries(l.life), ...Object.entries(ownTrackNights(club))].filter(([, n]) => n.on).map(([id, n]) => ({id, age: missionById(id)?.age, on: n.on!})).filter(x => x.age !== undefined).sort((a, b) => a.age! - b.age! || a.on.localeCompare(b.on))
      for (let i = 1; i < lived.length; i++) if (lived[i]!.age! > lived[i - 1]!.age!) expect(lived[i]!.on >= lived[i - 1]!.on, `${club}: ${lived[i - 1]!.id} ${lived[i - 1]!.on} then ${lived[i]!.id} ${lived[i]!.on}`).toBe(true)
    }
  })

  it('Panathinaikos: the station keeps the 2004 cup final; the promise takes the next big night of his years, before it', () => {
    const pao = lives['panathinaikos']!
    expect(pao.all['pao-first-look']!.on).toBe('2004-05-08')
    const p = pao.all['the-promise']!
    expect(p.on).not.toBe('2004-05-08')
    expect(p.on! < '2004-05-08').toBe(true)
    expect(Math.abs(Number(p.on!.slice(0, 4)) - pao.born! - missionById('the-promise')!.age)).toBeLessThanOrEqual(1)
  })

  it('no great night of the life is a night a scene already lives (the 2004 final is Panathinaikos\'s station, not a great night too); THE WORKER\'s scenes only talk of theirs', () => {
    const bad: string[] = []
    for (const [club, l] of Object.entries(lives)) {
      const lived = new Set(Object.values(l.lived).map(matchOf))
      for (const g of l.great) if (lived.has(matchOf(g.night))) bad.push(`${club}: ${g.kind} ${g.night.on}`)
    }
    expect(bad).toEqual([])
    expect(lives['panathinaikos']!.great.some(g => g.night.on === '2004-05-08')).toBe(false)
    // the great nights are still there: the year's next-best night takes the place
    for (const [club, l] of Object.entries(lives)) if (l.born !== null) expect(l.great.length, club).toBeGreaterThan(0)
  })

  it('the promise is kept at the home turnstile: its night is a home night, never away, a qualifier, a final or a home tie played abroad', () => {
    let dated = 0
    for (const [club, l] of Object.entries(lives)) {
      const n = l.all['the-promise']
      if (!n) continue
      dated++
      const k = kindsOf(n, l.view)
      expect(k, `${club} ${n.on} ${n.title}`).toContain('home')
      for (const bad of ['away', 'qualifier', 'final', 'neutral'] as const) expect(k, `${club} ${n.on} ${n.title}`).not.toContain(bad)
    }
    expect(dated).toBeGreaterThanOrEqual(8)
    // Hapoel Tel Aviv's 2002 UEFA Cup tie with Leeds was a home tie played in Florence: never the promise's night
    expect(lives['hapoel-tel-aviv']!.all['the-promise']?.on).not.toBe('2002-11-14')
  })

  it('a station of another club\'s track is never a scene of this life (the other side of their final)', () => {
    const oly = lives['olympiacos']!
    expect(trackNights('olympiacos')['pao-first-look']).toBeTruthy() // the night has Olympiacos in it
    expect(oly.all['pao-first-look']).toBeUndefined()
  })
})
