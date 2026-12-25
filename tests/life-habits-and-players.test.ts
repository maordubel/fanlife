import {describe, expect, it} from 'vitest'
import {castEntry} from '../lib/life/hood/castBook'
import {castWear} from '../lib/life/rush-render/human/castWear'
import {REBEL} from '../lib/life/hood/story/drama/rebel'
import {DRINK, SMOKE, drinks, lungsOf, smokes} from '../lib/life/hood/story/habits'

const at = (age: number, ...f: string[]) => ({age, flags: Object.fromEntries(f.map(k => [k, 1]))})

describe('smoking and drinking (rule life-own-products)', () => {
  it('is never offered before sixteen, and a flag from anywhere counts for nothing before it', () => {
    for (const x of REBEL) expect(x.from, x.id).toBeGreaterThanOrEqual(16)
    expect(smokes(at(15, SMOKE))).toBe(false); expect(drinks(at(15, DRINK))).toBe(false)
    expect(smokes(at(16, SMOKE))).toBe(true)
  })
  it('costs him his breath, more with the years, and gives it back when he stops', () => {
    expect(lungsOf(at(17, SMOKE))).toBeLessThan(1)
    expect(lungsOf(at(30, SMOKE))).toBeLessThan(lungsOf(at(17, SMOKE)))
    expect(lungsOf(at(30))).toBe(1)
  })
  it('always has a way out of every scene', () => {
    for (const x of REBEL) expect(x.choices.length, x.id).toBeGreaterThanOrEqual(3)
  })
})

describe('the players of the cast book', () => {
  const ball = ['bb-guard', 'bb-centre', 'bb-forward', 'bb-shooter'], foot = ['pl-winger', 'pl-keeper', 'pl-stopper']
  it('all have a page and a body, and none of them is a real person', () => {
    for (const id of [...ball, ...foot]) { expect(castEntry(id)?.kind, id).toBe('fiction'); expect(castWear(id), id).toBeTruthy() }
  })
  it('basketball is taller than football', () => {
    expect(castWear('bb-centre')!.height).toBeGreaterThan(2.1)
    const avg = (l: string[]) => l.reduce((n, id) => n + castWear(id)!.height, 0) / l.length
    expect(avg(ball)).toBeGreaterThan(avg(foot) + 0.1)
  })
})
