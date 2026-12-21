/**
 * LIFE · the hood — the week of a big night in story order (fast pace, 21.12.2026; `lib/life/hood/story/heist.ts`).
 * Every prep of a big night is lived before its night, never after it, in the director the game runs and in the canon
 * ledger; the night waits for exactly one prep (its lead) and the other two are errands that never block it.
 * Both pilot clubs.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {accept, holds, missionById, newLife, nextMissions, resolve, endDay} from '@/lib/life/hood/story/director'
import {HEISTS, NEEDS, isLead, isPrep, leadOf, prepId, tableFlag, wordFlag} from '@/lib/life/hood/story/heist'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import type {StoryState} from '@/lib/life/hood/story/types'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos'] as const
const NIGHTS = HEISTS.map(h => h.night)
const play = (s: StoryState, id: string): StoryState => {
  const o = nextMissions(s).find(x => x.mission.id === id)
  expect(o, `${id} is offered`).toBeTruthy()
  return resolve(accept(s, id, o!.approaches[0]!.id)).state
}
const offered = (s: StoryState, id: string) => nextMissions(s).some(o => o.mission.id === id)
const sit = (s: StoryState, night: string): StoryState => ({...s, flags: {...s.flags, [wordFlag(night)]: true, [tableFlag(night)]: true}})

/** a seeded life played by the director alone, sitting at every table it meets; the missions in the order they were lived */
function life(club: string, seed: number): {lived: string[]; early: string[]} {
  let r = (seed >>> 0) || 1
  const rnd = () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 }
  let s = withTrack(newLife(), club)
  const lived: string[] = [], early: string[] = []
  for (let turn = 0; turn < 1400; turn++) {
    // he sits at the table of the night ahead, so the errands are offered too
    for (const o of nextMissions(s)) if (isPrep(o.mission) && !s.flags[tableFlag(o.mission.prep!)]) s = sit(s, o.mission.prep!)
    const offers = nextMissions(s).filter(o => o.approaches.length)
    // the night is never offered while its lead is not done
    for (const o of offers) if (NIGHTS.includes(o.mission.id) && !s.done.includes(prepId(o.mission.id, leadOf(o.mission.id)))) early.push(o.mission.id)
    if (!offers.length) break
    if (rnd() < 0.06) { s = endDay(s).state; continue }
    const o = offers[Math.floor(rnd() * offers.length)]!
    s = resolve(accept(s, o.mission.id, o.approaches[Math.floor(rnd() * o.approaches.length)]!.id)).state
    if (o.why !== 'standing') lived.push(o.mission.id)
  }
  return {lived, early}
}

describe('the week of a big night comes before the night', () => {
  for (const club of CLUBS) {
    it(`${club}: every prep is lived before its night, never after it (seeded lives)`, () => {
      let nights = 0
      for (const seed of [11, 29, 47, 83]) {
        const {lived, early} = life(club, seed)
        expect(early, 'a night offered before its lead').toEqual([])
        for (const night of NIGHTS) {
          const at = lived.indexOf(night)
          if (at < 0) continue
          nights++
          expect(lived.slice(0, at), `${club} ${night}: its lead before it`).toContain(prepId(night, leadOf(night)))
          for (const n of NEEDS) expect(lived.slice(at + 1), `${club} ${night}: ${n} after the night`).not.toContain(prepId(night, n))
        }
      }
      expect(nights).toBeGreaterThan(0)
    }, 120_000)

    it(`${club}: the canon ledger lists every prep before its night`, () => {
      const ledger = JSON.parse(readFileSync('docs/life/ledger/ledger.json', 'utf8')) as {clubs: {club: string; rows: {order: number; id: string}[]}[]}
      const rows = ledger.clubs.find(c => c.club === club)!.rows, order = new Map(rows.map(r => [r.id, r.order]))
      let seen = 0
      for (const night of NIGHTS) {
        if (!order.has(night)) continue
        for (const n of NEEDS) {
          const p = order.get(prepId(night, n))
          expect(p, `${club} ${prepId(night, n)} is in the ledger`).toBeDefined()
          expect(p!, `${club} ${prepId(night, n)} before ${night}`).toBeLessThan(order.get(night)!)
          seen++
        }
      }
      expect(seen).toBeGreaterThan(0)
    })

    it(`${club}: the night is reached after exactly one prep (its lead); the errands never block it nor open it`, () => {
      for (const night of NIGHTS) {
        const m = missionById(night)!, lead = prepId(night, leadOf(night))
        const eve = fastForward(withTrack(newLife(), club), lead)
        if (!offered(eve, lead)) continue
        expect(isLead(missionById(lead)!)).toBe(true)
        // nothing done: the night waits; the errands alone do not open it
        expect(holds(eve, m.needs), `${night} with nothing done`).toBe(false)
        let errands = sit(eve, night)
        for (const n of NEEDS) if (n !== leadOf(night)) errands = play(errands, prepId(night, n))
        expect(holds(errands, m.needs), `${night} with the errands only`).toBe(false)
        // the lead alone: the night is offered (on its day), with no other prep done
        const one = fastForward(play(eve, lead), night)
        expect(offered(one, night), `${club} ${night} after its lead`).toBe(true)
        expect(NEEDS.filter(n => one.done.includes(prepId(night, n)))).toEqual([leadOf(night)])
      }
    }, 120_000)
  }
})
