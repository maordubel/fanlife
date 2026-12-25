/** A chapter that stands on a recorded night prints that night's own year, and no other year is said beside it: along a life
 *  the years that are printed never step back (the court's story ruling, 25.12.2026; order: rule life-chronological). */
import {describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {lifeBorn} from '@/lib/clubs/life/great'
import {lifeNights} from '@/lib/clubs/life/life-nights'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {plateTime, unsureAges} from '@/lib/life/hood/entry'
import {LIFE_PILOTS} from '@/lib/life/hood/pilots'
import {LIFE_MISSIONS, LIFE_SPINE} from '@/lib/life/hood/story/stages'
import {storyOrder} from '@/lib/life/hood/story/story-order'
import {NIGHT_AFTER, NIGHT_BEFORE, heldBy} from '@/lib/life/hood/story/order'
import {greatAt, greatNights, nightDays, waitingNow} from '@/lib/life/hood/story/drama/great'
import {missionById, newLife, nextMissions} from '@/lib/life/hood/story'
import {SPINE} from '@/lib/life/hood/story/director'
import {greatRows} from '@/lib/clubs/life/great'

describe('the plate of a chapter', () => {
  it('prints the night’s own year; an age and a year only when they agree', () => {
    const born = 1978, plate = (age: number | null, year: number | null) => ({age, year})
    expect(plateTime(8, born, born + 8)).toEqual(plate(8, born + 8))
    expect(plateTime(10, born, born + 9)).toEqual(plate(null, born + 9))
    expect(plateTime(10, born, null, new Set([10]))).toEqual(plate(10, null))
    expect(plateTime(7, born, null, new Set([10]))).toEqual(plate(7, born + 7))
    expect(plateTime(7, null, born + 8)).toEqual(plate(7, null))
  })
  for (const id of LIFE_PILOTS) it(`${id}: no plate of a life steps back`, async () => {
    const c = await loadClub(id), born = lifeBorn(id), t = (LIFE_TIMELINE as Record<string, {chapterNights?: Record<string, string>} | undefined>)[id]
    const {all: nights} = lifeNights(rushView(c!.data), id, born, t?.chapterNights)
    const chapters = LIFE_MISSIONS.filter(m => m.kind === 'main'), unsure = unsureAges(born, nights, x => chapters.find(m => m.id === x))
    expect(unsure.size).toBeGreaterThan(0)
    const said = chapters.map(m => ({id: m.id, ...plateTime(m.age, born, nights[m.id]?.year, unsure)})).filter(p => p.year !== null)
    expect(said.flatMap((p, i) => i && p.year! < said[i - 1]!.year! ? [`${said[i - 1]!.id} ${said[i - 1]!.year} → ${p.id} ${p.year}`] : [])).toEqual([])
    for (const p of said) if (p.age !== null) expect(p.year! - born!, p.id).toBe(p.age)
  }, 180_000)
})

describe('the nights of a life come in the order of their dates', () => {
  const slot = (id: string) => LIFE_SPINE.findIndex(s => s.includes(id))
  for (const id of LIFE_PILOTS) it(`${id}: no scene stands on a night before the night of the scene behind it`, async () => {
    const c = await loadClub(id), born = lifeBorn(id), t = (LIFE_TIMELINE as Record<string, {chapterNights?: Record<string, string>} | undefined>)[id]
    const {all: nights, lived} = lifeNights(rushView(c!.data), id, born, t?.chapterNights)
    const order = storyOrder(id).filter(m => nights[m.id]?.on), back: string[] = []
    // (the ways of one fork are never one life)
    order.forEach((m, i) => { for (const x of order.slice(0, i)) if ((slot(m.id) < 0 || slot(x.id) !== slot(m.id)) && nights[x.id]!.on! > nights[m.id]!.on!) back.push(`${x.id} ${nights[x.id]!.on} → ${m.id} ${nights[m.id]!.on}`) })
    expect(back).toEqual([])
    // a great night never walks back behind a chapter's night, and waits for a chapter whose night came first
    const rows = greatRows(c!.data, born, undefined, lived)
    const state = (age: number) => ({age, flags: {}, bonds: {dad: 3}, keeps: [], done: [], money: 9, week: 30, day: 3}) as never
    let kept = 0
    for (let age = 8; age <= 30; age++) for (const r of greatNights(rows, born, age).slice(0, 1)) {
      const on = r.night.on!, at = (x: {lived?: string[]; ahead?: string[]}) => greatAt({rows, born, place: 'home', state: state(age), ...x})?.row.night.on ?? null
      expect(at({})).toBe(on); expect(at({ahead: [on]})).toBeNull(); const next = at({lived: [on]}); if (next !== null) expect(next > on).toBe(true); kept++
    }
    expect(kept).toBeGreaterThan(5)
  }, 180_000)
  it('the chapter waits for the station whose night came first, at that age only, and never when there is none', () => {
    const next = {id: 'know-in-time', age: 13}, station = NIGHT_BEFORE['know-in-time']![0]!, has = (id: string) => id === station
    expect(heldBy({age: 13, done: []}, next, has)).toBe(station)
    expect(heldBy({age: 13, done: [station]}, next, has)).toBeNull()
    expect(heldBy({age: 13, done: []}, next, () => false)).toBeNull()
    expect(heldBy({age: 14, done: []}, next, has)).toBeNull()
    // (one chapter may wait for a station of each club: every life has its own, and only that one)
    for (const [id, stations] of Object.entries(NIGHT_BEFORE)) for (const s of stations) {
      const m = missionById(id)!; expect(missionById(s)!.age, `${s} before ${id}`).toBe(m.age); expect(heldBy({age: m.age, done: []}, m, x => x === s)).toBe(s)
    }
  })
  it('a station whose night came after a younger chapter’s waits for that chapter, and only while it is in front of him', () => {
    for (const [station, chapter] of Object.entries(NIGHT_AFTER)) {
      const m = missionById(station)!, at = SPINE.findIndex(s => s.includes(chapter)), before = SPINE.slice(0, at).map(s => s[0]!)
      const life = (done: string[]) => ({...newLife(), age: m.age, done, flags: Object.fromEntries((m.needs?.has ?? []).map(f => [f, '1']))}), on = (done: string[]) => nextMissions(life(done)).some(o => o.mission.id === station)
      expect(at, chapter).toBeGreaterThan(0)
      expect(on(before), station).toBe(false); expect(on([...before, chapter]), station).toBe(true)
      expect(on([...before, SPINE[at + 1]![0]!]), `${station}: a save that went past the chapter`).toBe(true)
    }
  })
  it('a station he skipped years ago never closes the great nights', () => {
    const offered = [{id: 'old', age: 7}, {id: 'now', age: 20}, {id: 'later', age: 24}]
    expect(waitingNow({age: 20}, offered)).toEqual(['now', 'later'])
    expect(nightDays({old: {on: '1985-03-06', precision: 'day'}, now: {on: '1998-01-02', precision: 'day'}}, {done: [], flags: {}}, waitingNow({age: 20}, offered)).ahead).toEqual(['1998-01-02'])
  })
  it('the days behind him and in front of him are read from what he lived', () => {
    const n = {a: {on: '1990-01-02', precision: 'day'}, b: {on: '1991-01-02', precision: 'day'}, 'w-x': {on: '1992-01-02', precision: 'day'}, c: {on: null, precision: 'year'}}
    expect(nightDays(n, {done: ['a', 'c'], flags: {'dr:w-x': '1'}}, ['b', 'a'])).toEqual({lived: ['1990-01-02', '1992-01-02'], ahead: ['1991-01-02']})
  })
})
