import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {metThere, TOLD_AT_HOME} from '@/lib/life/hood/story/whose-line'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {ASKED_ON_THE_WAY, wantsClose} from '@/lib/life/hood/story/play'
import {outInto} from '@/lib/life/hood/district/indoors'
import {filmFrame} from '@/lib/life/hood/film'
import {homePlan, seesInFlat} from '@/lib/life/hood/places/home'

const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')

describe('where they said, there they are', () => {
  it('whoever he meets in a place comes to that place; what is told at home waits at home', () => {
    expect(metThere('m02-left-foot/thread', 'story.o.talk.mate', false, false)).toBe('mate')
    expect(metThere('the-news/at-the-ground', 'story.o.talk.dad', false, false)).toBe('dad')
    expect(metThere('hta-the-double/gate-7', 'story.o.talk.dad', false, true)).toBeNull()
    expect(metThere('the-only-bus/another-way', 'story.o.talk.dad', false, false)).toBeNull()
    expect(metThere('m02-left-foot/thread', 'story.o.reach.pitch', false, false)).toBeNull()
    // the kiosk man is at his counter, and the first word of a way is said where he already stands
    expect(metThere('six-short/car', 'story.o.talk.kiosk', false, false)).toBeNull(); expect(metThere('open-wall/pass', 'story.o.talk.mate', true, false)).toBeNull()
  })
  it('every way that keeps its last word for home is a way of the story', () => {
    const ways = new Set(MISSIONS.flatMap(m => m.approaches.map(a => `${m.id}/${a.id}`))); for (const w of TOLD_AT_HOME) expect(ways.has(w), w).toBe(true)
  })
  it('the street sends them over', () => { expect(host).toContain('metThere(planWay(pl.plan!), at0.key'); expect(host).toContain('> (cast0 ? 2.6 : THERE)') })
})
describe('nothing stands before a face', () => {
  const p = homePlan({x: 27.8, z: 0.7}, -27.8), L = p.rooms.living, H = p.rooms.hall, B = p.rooms.room
  it('a talk in the flat is never filmed through a wall of it', () => {
    expect(seesInFlat(p, L.x0 + 1, 0, L.x1 - 0.5, 2)).toBe(true)
    expect(seesInFlat(p, L.x1 - 1, 0.7, H.x1 - 0.5, 0.7)).toBe(true)
    expect(seesInFlat(p, L.x1 - 1, L.z1 - 0.4, H.x1 - 0.5, 0.7)).toBe(false)
    expect(seesInFlat(p, B.x0 + 1, B.z1 - 1, L.x0 + 1, L.z0 + 1)).toBe(false)
    expect(seesInFlat(p, L.x1 - 1.7, B.z1 - 1, L.x1 - 1.7, L.z0 + 1)).toBe(true)
  })
  it('the lens asks it of every place it may stand in, and nobody of the street is in the lines of the picture', () => {
    expect(stage.match(/seesInFlat\(hmT/g)!.length).toBeGreaterThanOrEqual(5); expect(stage).toContain('inSight(p.x, p.z)')
  })
})
describe('the day goes by where the next scene is', () => {
  const m = (id: string) => MISSIONS.find(x => x.id === id)!
  it('out over the street for a scene of the street, in his room for one of the house and for the night', () => {
    expect(outInto(m('m02-left-foot'), 17 * 60)).toBe(true); expect(outInto(m('m02-left-foot'), 23 * 60)).toBe(false)
    expect(outInto(m('m01-frequency'), 20 * 60)).toBe(false); expect(outInto(null, 17 * 60)).toBe(false)
  })
  it('from indoors the street is cut to, and he is not standing in it before his morning', () => {
    const w = {hero: {x: 0, z: 0}, who: {x: 1, z: 0}, toward: {x: 0, z: -10}, place: {x: 0, z: 0}, placeTo: {x: 0, z: -10}, hours: {from: 600, to: 1020}}
    const out = filmFrame('day-turn', 0.1, w), within = filmFrame('day-turn', 0.1, {...w, within: true})
    expect(out.glide).toBe(true); expect(within.glide).toBeFalsy(); expect(Math.hypot(within.hero.x, within.hero.z)).toBeGreaterThan(30)
    expect(Math.hypot(filmFrame('day-turn', 4, {...w, within: true}).hero.x, 0)).toBeLessThan(1)
  })
})
describe('the last question is asked where the chapter ends', () => {
  const ask = (id: string, x: number) => { const m = MISSIONS.find(q => q.id === id)!
    const run = {job: 'active', sim: {step: 2, x, z: 0}, level: {steps: [{x: 0, z: 0}, {x: 0, z: 0}, {x: 0, z: 0}], hood: {jobs: [{from: 0, steps: 3}]}}}, play = {plan: `${id}/${m.approaches[0]!.id}`, choice: m.complication?.choices[0]?.id ?? 'x', asked: true, closed: null, state: {flags: {}}}
    return wantsClose(run as never, play as never)?.id ?? null }
  it('"at home, he asks how it went" waits for home and for him', () => { expect(ask('f02-colour', 80)).toBeNull(); expect(ask('f02-colour', 3)).toBe('f02-colour') })
  it('the ones of the way back are asked on it, and each of them is a chapter with a last question', () => {
    expect(ask('f16-bigger', 80)).toBe('f16-bigger')
    for (const id of ASKED_ON_THE_WAY) expect(MISSIONS.find(m => m.id === id)?.close, id).toBeTruthy()
  })
})
