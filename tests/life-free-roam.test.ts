/** FREE ROAM (rule life-free-roam): the street is his while he walks it, the clock runs, and what will not wait goes by */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {crossed, maybeCome, newRoam, passedFlag, passes, ROAM, roaming, roamStep, wordDue, type Roam} from '@/lib/life/hood/roam'
import {TURN} from '@/lib/life/hood/dayTurn'
import {SECONDS_PER_MINUTE} from '@/lib/life/hood/daylight'
import {expired, isElective, mayPassBy} from '@/lib/life/hood/story/order'
import {MISSIONS, newLife, nextMissions} from '@/lib/life/hood/story/director'

const DT = 0.1, home = {x: 0, z: 0}, giver = {x: 60, z: 0}
/** he walks a way for so many seconds; `at` gives where he is */
const walk = (r: Roam, secs: number, at: (t: number) => {x: number; z: number}, hand = true, o: Partial<{key: string; thing: string}> = {}) => { for (let t = 0; t < secs; t += DT) r = roamStep(r, {dt: DT, key: o.key ?? r.key, thing: o.thing ?? r.thing, at: at(t), hand, marks: [home, giver]}); return r }
const away = (v = 1.7) => (t: number) => ({x: 0, z: 20 + v * t}), stand = (x: number, z: number) => () => ({x, z})

describe('LIFE · free roam (roam.ts)', () => {
  it('begins when he walks off by his own hand, and ends where it goes on once he stands there', () => {
    let r = walk(newRoam('a', home), 6, t => ({x: 0, z: 1.7 * t})); expect(roaming(r)).toBe(false)
    r = walk(r, 30, away()); expect(roaming(r)).toBe(true)
    // past his own door on the way somewhere: he is still out
    r = walk(r, 4, t => ({x: 0, z: 4 - 1.7 * t})); expect(roaming(r)).toBe(true)
    r = walk(r, 0.5, stand(giver.x + 3, 0), false); expect(roaming(r)).toBe(false)
  })
  it('a man who stops to look at a window is still out: nothing is cut over him however long he stands', () => {
    let r = walk(newRoam('a', home), 40, away()); r = walk(r, 120, stand(0, 90), false); expect(roaming(r)).toBe(true); expect(maybeCome(r)).toBe(true)
    r = walk(r, 1, stand(0, 90)); expect(maybeCome(r)).toBe(false)
  })
  it('a new thing in front of him while he is out leaves him out; a thing he lived begins again', () => {
    let r = walk(newRoam('a', home, 'm1'), 60, away()); r = walk(r, DT, stand(0, 200), true, {thing: 'm2'}); expect(roaming(r)).toBe(true); expect(r.free).toBeLessThan(1)
    expect(roaming(walk(r, DT, stand(0, 200), true, {key: 'b'}))).toBe(false)
  })
  it('new ground is roaming, circles are lost', () => {
    expect(walk(newRoam('a', home), 130, away()).lost).toBe(false)
    expect(walk(newRoam('a', home), 130, t => ({x: 30 + 4 * Math.cos(t / 3), z: 30 + 4 * Math.sin(t / 3)})).lost).toBe(true)
  })
  it('three quiet words in ten real minutes, none with tips off, none twice', () => {
    let r = walk(newRoam('a', home), 20, away()), said: number[] = []
    for (let i = 0; i < 6100; i++) { r = roamStep(r, {dt: DT, key: 'a', thing: null, at: {x: 0, z: 100 + i * 0.17}, hand: true, marks: [home]}); const n = wordDue(r, true); expect(wordDue(r, false)).toBeNull(); if (n) { said.push(n); r = {...r, said: n} } }
    expect(said).toEqual([1, 2, 3]); expect(Math.max(...ROAM.words)).toBeLessThan(ROAM.miss)
  })
  it('a small thing goes by only after ten real minutes, when its hour has gone by; a chapter never', () => {
    const out = {...newRoam('a', home), off: true, free: ROAM.miss + 1}, o = {small: true, hour: 17 * 60, was: 17 * 60 + TURN.near - 1, now: 17 * 60 + TURN.near + 1, late: TURN.near}
    expect(ROAM.miss).toBe(600)
    expect(passes(out, o)).toBe(true); expect(passes({...out, free: 590}, o)).toBe(false); expect(passes({...out, off: false}, o)).toBe(false); expect(passes(out, {...o, small: false})).toBe(false)
    expect(passes(out, {...o, was: 17 * 60, now: 17 * 60 + 1})).toBe(false)
    // ten real minutes are hours of his day: something really can go by
    expect(ROAM.miss / SECONDS_PER_MINUTE).toBeGreaterThan(5 * 60)
  })
  it('the clock crosses an hour once, round midnight too, and a jump back is no crossing', () => {
    expect(crossed(359, 361, 360)).toBe(true); expect(crossed(361, 363, 360)).toBe(false); expect(crossed(1439, 1, 0)).toBe(true); expect(crossed(361, 359, 360)).toBe(false); expect(crossed(400, 400, 400)).toBe(false)
  })
  it('what passed is not offered again, and the life goes on without it', () => {
    const s = newLife(), small = MISSIONS.filter(mayPassBy); expect(small.length).toBeGreaterThan(20)
    for (const m of small) { expect(isElective(m)).toBe(true); expect(m.day).not.toBe('matchday'); expect(expired({age: m.age, flags: {[passedFlag(m.id)]: true}}, m)).toBe(true); expect(expired({age: m.age, flags: {}}, m)).toBe(false) }
    // every small thing of every age gone by: something is still in front of him
    const all = Object.fromEntries(small.map(m => [passedFlag(m.id), true]))
    for (let age = 6; age <= 60; age++) { const l = nextMissions({...s, age, flags: {...s.flags, ...all}}); expect(l.length, `${age}`).toBeGreaterThan(0); expect(l.some(o => all[passedFlag(o.mission.id)])).toBe(false) }
  })
  it('the street keeps it: no hours are cut over a man who walks, and nobody is sent after him (HoodHost)', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(h).toContain('ok && !pl.plan && !out && homeward(comesRef.current)'); expect(h).toContain('!maybeCome(roamRef.current) ? null : whoComes('); expect(h).not.toContain('TURN.roam')
  })
})
