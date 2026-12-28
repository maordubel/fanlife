import {describe, expect, it} from 'vitest'
import {STAND_BACK, STAND_TURN_IDS, STAND_WALK, STAND_WITH, standSpot} from '@/lib/life/hood/stand-turns'
import {TURN_FILMS, TURN_SHOTS, inTheStand} from '@/lib/life/hood/turns'
import {filmFrame, filmLength, type FilmWorld} from '@/lib/life/hood/film'
import {ANSWER_IDS} from '@/lib/life/hood/answers'
import {MISSIONS, missionById} from '@/lib/life/hood/story/director'
import {TRACKS, stationId} from '@/lib/life/hood/story/tracks'
import {besideOnNight} from '@/lib/life/hood/story/match-stays'
import {companyOn} from '@/lib/life/hood/story/title-night'
import {atBarrier, standPlan} from '@/lib/life/hood/places/stand'

const world = (tall: number, by?: string): FilmWorld => ({by, hero: {x: 0, z: 0}, who: {x: 0, z: 3}, toward: {x: 10, z: 0}, small: tall < 1.5, tall: true, floor: 2.3, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', v: 0, tall}})

describe('LIFE · what the match asks him is seen (stand-turns.ts)', () => {
  it('every question a held night asks has its picture', () => {
    const all = [...MISSIONS, ...TRACKS.flatMap(t => t.stations.map(s => missionById(stationId(t, s))!))], asks = all.filter(m => m.lived?.turn !== undefined && m.complication).map(m => m.id)
    expect(asks.length).toBeGreaterThanOrEqual(9); for (const id of asks) expect(TURN_FILMS[id], id).toBeTruthy()
    for (const id of STAND_TURN_IDS) expect(Object.values(TURN_FILMS)).toContain(id)
  })
  it('nothing in it tells how it goes: no goal, no roar of one, nobody’s arms up over the last kick', () => {
    for (const id of [...STAND_TURN_IDS, ...ANSWER_IDS.filter(a => STAND_TURN_IDS.some(s => a.startsWith(`${s}/`)))]) for (let t = 0; t < filmLength(id); t += 0.1) { const f = filmFrame(id, t, world(1.6)); expect(f.roar ?? 1, id).toBeLessThan(0.9)
      if (id.startsWith('turn-kick')) for (const p of [f.hero, ...f.cast]) { expect(p.pose.celebrate ?? false, id).toBe(false); expect(['laugh', 'smile', 'surprised', 'proud']).not.toContain(p.pose.mood) } }
  })
  it('the line is about the one who is beside him: a friend swore, Dad turned his back', () => {
    const said = (by: string) => TURN_SHOTS['turn-kick'].shots.map((_, i) => filmFrame('turn-kick', i * 2.45 + 0.3, world(1.78, by)).caption)
    expect(said('mate')).toEqual(['sp.hta-sixteen-years.turn.1', 'sp.hta-sixteen-years.turn.2', 'sp.hta-sixteen-years.turn.3']); expect(said('dad')[1]).toBe('sp.hta-sixteen-years.dad.1')
    for (const [m, id] of Object.entries(TURN_FILMS)) if (inTheStand(id) && STAND_WITH[id]) for (const a of missionById(m)!.approaches) expect(besideOnNight({mission: m, way: a.id, choice: null, by: companyOn(missionById(m)!, a.id), age: missionById(m)!.age!, dadHome: false}), `${m}/${a.id}`).toBe(STAND_WITH[id])
  })
  it('is at the barrier, a step or two along it, with room for everybody; from anywhere else it is told', () => {
    const p = standPlan(-40)
    for (const id of STAND_TURN_IDS) for (const x of [-14, -5, 0, 6, 14]) { const at = standSpot(id, p, x, p.walkway.z0 + 0.8); if (Math.abs(x) < 10) expect(at, `${id} ${x}`).not.toBeNull(); if (at) { expect(atBarrier(p, at.x, at.z), id).toBe(true); expect(at.x - 4.2).toBeGreaterThan(p.walkway.x0); expect(at.x + 2.7).toBeLessThan(p.walkway.x1); expect(at.z).toBeCloseTo(p.walkway.z0 + 0.7 + (STAND_BACK[id] ?? 0)); expect(Math.hypot(at.x - x, at.z - p.walkway.z0 - 0.8)).toBeLessThanOrEqual(STAND_WALK) } }
    expect(standSpot('turn-kick', p, 0, p.walkway.z0 + 7)).toBeNull()
  })
})
