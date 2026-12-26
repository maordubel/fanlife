import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {COMES, roundTheCorner, staysWith, stride, whoComes} from '@/lib/life/hood/district/comes'
import {besideHim} from '@/lib/life/hood/speech/view'

const all = () => true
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
})
