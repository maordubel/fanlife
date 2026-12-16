/** LIFE · growing up (rule life-grown-up): the roads, the lights, the car, the examiner, the licence, the flats. */
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {roadsOf, laneAt, lampAt, CYCLE_S, stepCar, parkedAt, startDrive, judge, verdict, carOfYear, sideOf} from '@/lib/life/hood/drive'
import {accept, newLife, nextMissions, resolve, missionById} from '@/lib/life/hood/story/director'
import {mustMove, weekRent, RENT, LICENCE, OWN_HOME, BEHIND, GROWN_MISSIONS} from '@/lib/life/hood/story/grownup'
import {storyWord} from '@/lib/life/hood/story/words'
import type {StoryState} from '@/lib/life/hood/story/types'

const level = hoodLevel({id: 'olympiacos', skin: {strings: {}}, cast: {}, born: 1977} as never, 1)

describe('LIFE · the roads are the district, read as a map builder reads one', () => {
  it('Glasgow keeps left, everyone else keeps right, and the lanes say so', () => {
    expect(sideOf('celtic')).toBe('left'); expect(sideOf('olympiacos')).toBe('right')
    const r = roadsOf(level, 'olympiacos'), l = roadsOf(level, 'celtic')
    const toGround = (x: typeof r) => x.lanes.find(q => q.road === 'main' && q.dir === -1)!.c
    expect(Math.sign(toGround(r))).toBe(-Math.sign(toGround(l)))
  })
  it('every junction has four stop lines, each before the junction on its own lane, and a phase pair', () => {
    const r = roadsOf(level, 'olympiacos')
    expect(r.junctions).toHaveLength(level.crossings.length)
    for (const j of r.junctions) {
      expect(j.stops).toHaveLength(4)
      expect(new Set(j.stops.map(s => s.phase))).toEqual(new Set([1, 2]))
      for (const s of j.stops) expect(s.x < j.x0 || s.x > j.x1 || s.z < j.z0 || s.z > j.z1, `${j.id} ${s.road} ${s.dir}`).toBe(true)
    }
  })
  it('Dad’s bay is at the front door', () => {
    const bay = roadsOf(level, 'olympiacos').bays.find(b => b.home)!
    expect(Math.abs(bay.z - level.hood!.door.z)).toBeLessThan(4)
  })
})

describe('LIFE · the lights never show green both ways', () => {
  it('over a whole cycle, at every junction', () => {
    for (let j = 1; j <= 3; j++) for (let t = 0; t < CYCLE_S * 2; t += 0.25) expect(lampAt(j, 1, t) === 'green' && lampAt(j, 2, t) === 'green').toBe(false)
  })
})

describe('LIFE · the car and the examiner', () => {
  const roads = roadsOf(level, 'olympiacos'), lane = roads.lanes.find(q => q.road === 'main' && q.dir === -1)!
  it('drives down his lane, slows at the kerb, stops at a wall', () => {
    let c = parkedAt(lane.c, 10, Math.PI)
    for (let i = 0; i < 120; i++) c = stepCar(c, {throttle: 1, brake: 0, steer: 0}, 1 / 60, level, roads)
    expect(c.z).toBeLessThan(10); expect(c.touches).toBe(0); expect(laneAt(roads, c.x, c.z, c.heading).wrongWay).toBe(false)
  })
  it('the decade gives the car', () => { expect(carOfYear(1990)).toBe('saloon-boxy'); expect(carOfYear(2005)).toBe('hatch-round') })
  it('a red light crossed costs and fails the test; a clean drive passes', () => {
    const j = roads.junctions[0]!, s = j.stops.find(q => q.road === 'main' && q.dir === -1)!
    let t = 0; while (lampAt(j.id, 1, t) !== 'red') t += 0.1
    const before = parkedAt(s.x, s.z + 0.3, Math.PI), after = {...before, z: s.z - 0.3, v: 5}
    const d = judge({...startDrive(), t: t - 1 / 60}, before, after, 1 / 60, roads, [])
    expect(d.faults).toContain('red-light'); expect(verdict(d).passed).toBe(false)
    expect(verdict(startDrive()).passed).toBe(true)
  })
})

const play = (st: StoryState, id: string, way: string, choice?: string): StoryState => resolve(accept(st, id, way), choice).state
const at = (age: number, flags: StoryState['flags'] = {}, money = 0, done: string[] = []): StoryState => ({...newLife(), age, flags, money, done})

describe('LIFE · the licence: Dad teaches, then the test', () => {
  const lessons = (habit: 'careful' | 'bold') => {
    let s = at(18, {}, 3)
    const run = (id: string, way: string, ch: string) => { s = {...s, done: s.done.filter(x => x !== id)}; s = play(s, id, way, ch) }
    run('drive-car-park', 'his-keys', habit === 'careful' ? 'laugh' : 'again-faster')
    run('drive-the-street', 'the-mirror', habit === 'careful' ? 'wait-for-the-bus' : 'go-round-it')
    run('drive-the-lights', 'to-the-ground', habit === 'careful' ? 'stop-on-amber' : 'make-the-amber')
    run('drive-the-theory', 'the-book', 'learn-the-signs')
    return s
  }
  it('a careful driver passes first time and gets Dad’s car', () => {
    const s = play(lessons('careful'), 'drive-the-test', 'dad-drives-you-there', 'as-dad-taught')
    expect(s.flags[LICENCE]).toBe(true); expect(s.flags.car).toBe('dad'); expect(s.keeps).toContain('licence')
  })
  it('a bold one fails, and the retest is offered and passes', () => {
    let s = play(lessons('bold'), 'drive-the-test', 'dad-drives-you-there', 'as-dad-taught')
    expect(s.flags[LICENCE]).toBeFalsy(); expect(s.flags['drive:failed']).toBe(true)
    expect(nextMissions(s).some(o => o.mission.id === 'drive-the-retest')).toBe(true)
    s = play(s, 'drive-the-retest', 'one-more-lesson', 'slow-and-sure')
    expect(s.flags[LICENCE]).toBe(true); expect(s.flags.car).toBe('dad')
  })
  it('the licence never closes with a stage', () => {
    expect(nextMissions(at(26)).some(o => o.mission.id === 'drive-car-park')).toBe(true)
  })
})

describe('LIFE · leaving home: three flats, the rent, up and down', () => {
  it('the cheap room is always open; the others need the deposit', () => {
    const o = nextMissions(at(21, {}, 0)).find(x => x.mission.id === 'move-out')!
    expect(o.approaches.map(a => a.id)).toEqual(['the-room-by-the-ground'])
    const rich = nextMissions(at(21, {}, 14)).find(x => x.mission.id === 'move-out')!
    expect(rich.approaches).toHaveLength(3)
  })
  it('rent leaves with the week; a week he cannot pay puts him behind, and the room by the ground is offered', () => {
    let s = play(at(22, {}, 14), 'move-out', 'the-flat-across-town', 'leave-the-room-as-it-is')
    expect(s.flags.flat).toBe('luxury'); expect(s.money).toBe(0); expect(s.flags[BEHIND]).toBe(false)
    s = weekRent(s); expect(s.flags[BEHIND]).toBe(true)
    expect(nextMissions(s).some(o => o.mission.id === 'move-down')).toBe(true)
    s = play(s, 'move-down', 'the-room-again', 'tell-dad')
    expect(s.flags.flat).toBe('cheap'); expect(s.flags['flat:luxury']).toBe(false)
    expect(weekRent({...s, money: 3}).money).toBe(3 - RENT.cheap)
  })
  it('saving moves him up', () => {
    const s = play(at(22, {}, 0), 'move-out', 'the-room-by-the-ground', 'take-the-radio')
    const paid = {...s, flags: {...s.flags, [BEHIND]: false}}
    expect(nextMissions({...paid, money: 6}).some(o => o.mission.id === 'move-up-square')).toBe(true)
    expect(nextMissions({...paid, money: 2}).some(o => o.mission.id === 'move-up-square')).toBe(false)
    expect(nextMissions({...s, money: 6}).some(o => o.mission.id === 'move-up-square')).toBe(false)
  })
  it('at 25 a life still at home leaves before the next chapter', () => {
    expect(mustMove(at(25))).toBe(true); expect(mustMove(at(25, {[OWN_HOME]: true}))).toBe(false)
    expect(nextMissions(at(25)).filter(o => o.why === 'main').map(o => o.mission.id)).toEqual(['move-out'])
    expect(nextMissions(at(25))[0]!.mission.id === 'move-out' || nextMissions(at(25)).some(o => o.mission.id === 'move-out')).toBe(true)
  })
  it('every word of growing up is written', () => {
    for (const m of GROWN_MISSIONS) {
      for (const k of ['title', 'offer', 'again', 'done', 'aftermath']) expect(storyWord(`story.m.${m.id}.${k}` as never), `${m.id}.${k}`).not.toBe(`story.m.${m.id}.${k}`)
      for (const a of m.approaches) expect(storyWord(`story.m.${m.id}.a.${a.id}` as never)).not.toBe(`story.m.${m.id}.a.${a.id}`)
      for (const c of m.complication?.choices ?? []) expect(storyWord(`story.m.${m.id}.c.${c.id}` as never)).not.toBe(`story.m.${m.id}.c.${c.id}`)
      expect(missionById(m.id)).toBeTruthy()
    }
  })
})
