/**
 * LIFE · one match, one scene in a life (rule life-one-night-one-scene, 22.12.2026). The track's stations and THE
 * WORKER's scenes are bound first; the Fitter skips their nights and takes the next-best night of each chapter's years
 * (`lib/clubs/life/life-nights.ts`, `story/night.ts → storyNights(…, reserved)`); the treatments skip both. For every
 * club: no two scenes of one life stand on the same match.
 */
import {readdirSync} from 'node:fs'
import {beforeAll, describe, expect, it} from 'vitest'
import {loadClubBase} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {lifeNights, ownTrackNights, type LifeNights} from '@/lib/clubs/life/life-nights'
import {trackNights} from '@/lib/clubs/life/tracks'
import {missionById} from '@/lib/life/hood/story/director'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import type {ArchiveRef} from '@/lib/life/universal/types'

type Timeline = {birthYear?: number; chapterNights?: Record<string, string>}
const CLUBS = readdirSync('club-packs')
/** a night the owner chose for a chapter (`chapterNights`, approved) that a WORKER scene also talks of: the chapter lives it,
 *  the WORKER scene is a conversation about it afterwards. Named here for the owner; nothing else may share. */
const OWNER_CHOSEN_SHARED: Readonly<Record<string, readonly string[]>> = {'hapoel-tel-aviv': ['sunday-table', 'w-e01']}

/** one club plays one match a day: the same day (or, with no day, the same fact) is the same match */
const matchOf = (n: ArchiveRef) => (n.precision === 'day' && n.on ? n.on : n.factId)
const shared = (all: Readonly<Record<string, ArchiveRef>>) => {
  const by = new Map<string, string[]>()
  for (const [id, n] of Object.entries(all)) by.set(matchOf(n), [...(by.get(matchOf(n)) ?? []), id])
  return [...by.values()].filter(v => v.length > 1)
}

const lives: Record<string, LifeNights & {born: number | null}> = {}
beforeAll(async () => {
  for (const club of CLUBS) {
    const c = await loadClubBase(club)
    if (!c) continue
    const t = (LIFE_TIMELINE as Record<string, Timeline | undefined>)[club], b = trackBorn(club) ?? t?.birthYear, born = typeof b === 'number' ? b : null
    lives[club] = {...lifeNights(rushView(c.data), club, born, t?.chapterNights), born}
  }
}, 600_000)

describe('one match, one scene: every club', () => {
  it('every club with a pack is checked', () => { expect(Object.keys(lives).length).toBeGreaterThanOrEqual(12) })

  it('no two scenes of one life stand on the same match (the owner\'s named choice aside)', () => {
    const bad: string[] = []
    for (const [club, l] of Object.entries(lives)) for (const ids of shared(l.all)) {
      const ok = OWNER_CHOSEN_SHARED[club]
      if (!(ok && ids.length === ok.length && ids.every(i => ok.includes(i)))) bad.push(`${club}: ${ids.join(' = ')}`)
    }
    expect(bad).toEqual([])
    // the exception stays real and is the owner's own choice: the pack names the night for the chapter
    const hta = lives['hapoel-tel-aviv']!
    expect(hta.all['sunday-table']!.on).toBe('2001-10-18'); expect(hta.all['w-e01']!.on).toBe('2001-10-18')
    expect((LIFE_TIMELINE as Record<string, Timeline>)['hapoel-tel-aviv']!.chapterNights!['sunday-table']).toBe('2001-10-18')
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

  it('a station of another club\'s track is never a scene of this life (the other side of their final)', () => {
    const oly = lives['olympiacos']!
    expect(trackNights('olympiacos')['pao-first-look']).toBeTruthy() // the night has Olympiacos in it
    expect(oly.all['pao-first-look']).toBeUndefined()
  })
})
