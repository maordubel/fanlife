/**
 * LIFE · the hood — THE MORNING HE PLAYS (rule life-the-match-goes-on, 9): the bench, the first ball, the same run, the last
 * job and the shirt are one match of the boys, on one morning. No day goes by inside it, and nobody comes between.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
import {HIS_MATCH} from '@/lib/life/hood/story/his-match'
import {accept, nextMissions, nextOfMorning, resolve, visitNow} from '@/lib/life/hood/story/director'
import {missionById} from '@/lib/life/hood/story'
import {startAt} from '@/lib/life/hood/story/play'
import {filmFrame} from '@/lib/life/hood/film'
import {TURN_FILMS} from '@/lib/life/hood/turns'
import {answerFilm} from '@/lib/life/hood/answers'
import {missionStart} from '@/lib/life/hood/daylight'

describe('the morning he plays himself', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: a street opened again in the middle of it has all of them on the grass, though he stands there (29.12.2026)`, async () => {
    const {hoodLevel} = await import('@/lib/life/hood/level'), {cityLevel} = await import('@/lib/life/hood/district/level'), {startHood} = await import('@/lib/life/hood/run'), {onGrass} = await import('@/lib/life/hood/district/grass')
    const lv = cityLevel(hoodLevel({id: club, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: club === 'panathinaikos' ? 1963 : 1976} as never, 1), JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as never, 1)
    const run = startHood(lv), p = run.level.hood!.places.find(q => q.id === 'pitch')!; run.sim.x = p.x; run.sim.z = p.z
    // (in the middle of play nobody comes out of the air before his eyes)
    expect(onGrass(null, run, true, false, null)!.there).toEqual([])
    expect(onGrass(null, run, true, true, null)!.there.map(t => t.who).sort()).toEqual(['barry', 'coach', 'mate'])
  })
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: one morning, whichever way he takes each of them`, () => {
    for (const way of [0, 1, 2]) for (const pick of [0, 1]) {
      let s = startAt(club, HIS_MATCH[0]!); const day = [s.week, s.day]
      for (const id of HIS_MATCH) {
        const list = nextMissions(s), o = id === HIS_MATCH[0] ? list.find(x => x.mission.id === id)! : list[0]!; expect(o?.mission.id, `${way}`).toBe(id); if (id !== HIS_MATCH[0]) expect(visitNow(s)).toBeNull()
        expect([s.week, s.day], id).toEqual(day)
        s = resolve(accept(s, id, o.approaches[way % o.approaches.length]!.id), o.mission.complication!.choices[pick]!.id).state
      }
      // and then it is over: a day goes by like any other
      expect(nextOfMorning(s)).toBeNull(); expect([s.week, s.day]).not.toEqual(day)
    }
  })
  it('the hours of it follow one another, inside two hours', () => {
    const at = HIS_MATCH.map(id => missionStart(missionById(id)!)!)
    at.forEach((h, i) => { if (i) { expect(h).toBeGreaterThan(at[i - 1]!); expect(h - at[0]!).toBeLessThanOrEqual(120) } })
  })
  it('every one of them is seen when it asks, and every answer is done', () => {
    for (const id of HIS_MATCH) { expect(TURN_FILMS[id], id).toBeTruthy(); for (const c of missionById(id)!.complication!.choices) expect(answerFilm(id, `story:answer:${c.id}`), `${id} ${c.id}`).toBeTruthy() }
  })
  it('the one in the picture is the one it is about, whoever walks with him that day', () => {
    const w = {by: 'mate', won: {thing: null, up: false, mood: 'warm' as const, pals: 0, first: null, line: '', tall: 1.7, v: 0}, hero: {x: 0, z: 0}, who: {x: 0, z: -2}, toward: {x: 5, z: 0}}
    for (const [id, who] of [['md20-bench', 'coach'], ['md21-first-touch', 'coach'], ['md23-defend', 'big'], ['md24-shirt-after', 'barry']] as const) expect(filmFrame(TURN_FILMS[id]!, 0.5, w).cast[0]?.who, id).toBe(who)
  })
})
