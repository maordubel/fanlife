import {describe, expect, it, vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {COMES, comesStep, homeward, roundTheCorner, setOff, staysWith, stride, walled, whoComes, type Comes} from '@/lib/life/hood/district/comes'
import {besideHim} from '@/lib/life/hood/speech/view'

// (the ground of a small street: a long house from z 20 to 30, and nothing else)
vi.mock('@/lib/life/rush/sim', async o => ({...(await o<object>()), openGround: (_l: unknown, x: number, z: number) => !(z > 20 && z < 30 && Math.abs(x) < 60)}))
const all = () => true
const street = (spot: {x: number; z: number}) => ({level: {hood: {people: [{id: 'mate', ...spot} as {id: string; x: number; z: number; from?: unknown}]}, standers: [], steps: []}, sim: {x: 0, z: 0, heading: 0, speed: 0}}) as never
const walk = (run: never, leg: 'to' | 'home' = 'to') => { let c: Comes | null = setOff(run, 'mate'), here = 0, t = 0; if (c && leg === 'home') c = {...c, leg}
  const path: Comes[] = []; while (c && t < 120) { const s = comesStep(c, run, 1 / 30, false); if (s.here) here = t; c = s.c; t += 1 / 30; if (c) path.push(c) } return {here, t, path} }
describe('they come to him (rule life-one-yes)', () => {
  it('walks straight over open ground and stops at the point', () => {
    let p = {x: 0, z: 0}
    for (let i = 0; i < 400; i++) p = stride(all, p, {x: 3, z: 4}, 0.03)!
    expect(Math.hypot(p.x - 3, p.z - 4)).toBeLessThan(0.01)
  })
  it('goes round a wall instead of through it', () => {
    const open = (x: number, z: number) => !(Math.abs(z - 5) < 0.4 && Math.abs(x) < 2)
    let p = {x: 0.2, z: 0}
    for (let i = 0; i < 1500; i++) { const n = stride(open, p, {x: 0.2, z: 10}, 0.03); expect(n).not.toBeNull(); p = n!; expect(open(p.x, p.z)).toBe(true) }
    expect(Math.hypot(p.x - 0.2, p.z - 10)).toBeLessThan(1)
  })
  it('sets off from behind him, never into the picture', () => {
    const p = roundTheCorner(all, {x: 0, z: 0, heading: 0})!
    expect(p.z).toBeLessThan(-5)
    expect(roundTheCorner(() => false, {x: 0, z: 0, heading: 0})).toBeNull()
    // nothing opens behind him: asked a second time, they come from wherever the street does
    const ahead = (_x: number, z: number) => z > 1 || Math.hypot(_x, z) < 0.5; expect(roundTheCorner(ahead, {x: 0, z: 0, heading: 0})).toBeNull(); expect(roundTheCorner(ahead, {x: 0, z: 0, heading: 0}, 1)).not.toBeNull()
  })
  it('never speaks to him through the front of a place: a wall between them is not in front of him (30.12.2026)', () => {
    // (a place whose front is the long house of this street, he just inside it, its inside open by its door only)
    const flat = {frontZ: 20, dir: 1, lot: {x0: -5, x1: 5, z0: 20, z1: 40}, rooms: []}, level = {hood: {people: [], venues: {flat_luxury: flat}}, standers: [], steps: []} as never
    expect(walled(level, {x: 0, z: 19}, {x: 0, z: 31})).toBe(true)
    expect(walled(level, {x: 0, z: 31}, {x: 2, z: 32}), 'both inside').toBe(false)
    expect(walled(level, {x: 0, z: 10}, {x: 0, z: 19}), 'both outside').toBe(false)
    expect(walled({hood: {people: []}} as never, {x: 0, z: 19}, {x: 0, z: 31}), 'no place here').toBe(false)
  })
  it('comes once for each thing, never over a mission, and not before he has had a moment of his own', () => {
    const o = {free: true, plan: null, giver: 'dad', mission: 'open-radio', came: new Set<string>(), idle: COMES.rest}
    expect(whoComes(o)).toBe('dad')
    expect(whoComes({...o, came: new Set(['open-radio'])})).toBeNull()
    expect(whoComes({...o, plan: 'open-radio/x'})).toBeNull()
    expect(whoComes({...o, idle: 1})).toBeNull()
    expect(whoComes({...o, free: false})).toBeNull()
  })
  it('stays at his side while the next thing to do is a word with them, and only then', () => {
    expect(staysWith({plan: 'open-radio/dial'}, 'dad', {kind: 'talk'}, 'dad')).toBe(true)
    expect(staysWith({plan: 'open-radio/dial'}, 'dad', {kind: 'reach'}, 'dad')).toBe(false)
    expect(staysWith({plan: null}, 'dad', {kind: 'talk'}, 'dad')).toBe(false)
  })
  it('a turn in the middle shows whoever has a line in it and stands beside him', () => {
    const n = {who: 'dad' as const, line: 'story.m.open-radio.c'}, me = {x: 0, z: 0}
    expect(besideHim(n, me, [{id: 'dad', x: 0, z: 1.9}])).toBe(true)
    expect(besideHim(n, me, [{id: 'dad', x: 0, z: 30}])).toBe(false)
    expect(besideHim({...n, line: 'no.such.line'}, me, [{id: 'dad', x: 0, z: 1.9}])).toBe(false)
  })
  it('who set off with an errand keeps it when he has said yes to somebody else on the way', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(src).toContain('errandRef.current = {t, plan: playRef.current.plan}'); expect(src).toContain('if (free && er.plan === pl.plan) { openScript(er.t)')
  })
  it('the first evening is one story: no other tale opens before it is done', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(src).toContain('if (!playRef.current.state.done.length) return null')
    expect(src).toContain('!wokeRef.current && playRef.current.state.done.length > 0) window')
  })
  it('whoever came from across town goes back round the corner they came from, and is never left at a wall', () => {
    const run = street({x: 0, z: 60}) as never, p = (run as {level: {hood: {people: {x: number; z: number; from?: unknown}[]}}}).level.hood.people[0]!
    const w = walk(run); expect(w.here).toBeGreaterThan(1); expect(w.t).toBeLessThan(30)
    expect(p).toMatchObject({x: 0, z: 60, from: undefined}); expect(Math.max(...w.path.map(c => c.z))).toBeLessThan(20)
  })
  it('a neighbour from down the street walks home the whole way, and one whose way is shut is home all the same', () => {
    const near = street({x: 6, z: 8}) as never, a = walk(near); expect(a.t).toBeLessThan(20)
    const last = a.path.at(-1)!; expect(Math.hypot(last.x - 6, last.z - 8)).toBeLessThan(0.3)
    const shut = street({x: 0, z: 18}) as never, c = setOff(shut, 'mate')!; c.actor.home = {x: 0, z: 34}
    let n: Comes | null = {...c, leg: 'home'}, t = 0; while (n && t < 90) { n = comesStep(n, shut, 1 / 30, false).c; t += 1 / 30 } expect(t).toBeLessThan(40)
  })
  it('the day waits for a talk and for the first steps away from it, not for the whole walk home', () => {
    const c = {run: {sim: {x: 0, z: 0}}, x: 0, z: 2, t: 1, leg: 'home'} as unknown as Comes
    expect(homeward(null)).toBe(true); expect(homeward(c)).toBe(false); expect(homeward({...c, z: 9})).toBe(true); expect(homeward({...c, t: 9})).toBe(true)
    expect(homeward({...c, leg: 'to', z: 9})).toBe(false); expect(homeward({...c, leg: 'with', t: 9})).toBe(false)
  })
})
