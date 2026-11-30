import {describe, expect, it} from 'vitest'
import {CHANT, beatNow, canChant, chantAim, chantFlag, chantPress, chantStart, chantStep, type Chant, type ChantEvent} from '@/lib/life/hood/chant'
import {hoodWord} from '@/lib/life/hood/words'

const beatT = (c: Chant, k: number) => c.t0 + (k + 0.5) * Math.PI / CHANT.speed
/** sing: for each beat in turn, 'k' keeps it, 's' lets it go by, 'x' presses off it */
function sing(plan: string): {c: Chant; ev: ChantEvent[]} {
  let c = chantStart(2); const ev: ChantEvent[] = []
  for (let k = 0; k < plan.length && !c.over; k++) { const t = beatT(c, k), mid = t + Math.PI / CHANT.speed / 2
    if (plan[k] === 'k') { const r = chantPress(c, t); c = r.c; ev.push(...r.ev) }
    else if (plan[k] === 'x') { const r = chantPress(c, mid); c = r.c; ev.push(...r.ev) }
    const s = chantStep(c, mid + 0.01); c = s.c; ev.push(...s.ev)
    const s2 = chantStep(c, beatT(c, k + 1) + Math.PI / CHANT.speed / 2 - 0.01); if (plan[k + 1] === undefined) { c = s2.c; ev.push(...s2.ev) } }
  return {c, ev}
}

describe('LIFE · the song (lib/life/hood/chant.ts) — rhythm, not aim', () => {
  it('a beat is the mark crossing the middle, and they are numbered', () => {
    const c = chantStart(2); expect(Math.abs(chantAim(c, 2))).toBeGreaterThan(0.99)
    for (const k of [0, 1, 5]) { expect(Math.abs(chantAim(c, beatT(c, k)))).toBeLessThan(0.001); expect(beatNow(c, beatT(c, k))).toBe(k) }
  })
  it('six beats kept in a row bring in the three blocks and it is carried without him', () => {
    const {c, ev} = sing('kkkkkk')
    expect(ev.filter(e => e.k === 'block').map(e => e.k === 'block' ? e.n : 0)).toEqual([1, 2, 3]); expect(ev.at(-1)).toEqual({k: 'over', blocks: 3, carried: true}); expect(c.over).toBe(true); expect(c.breaks).toBe(0)
  })
  it('one good press does nothing; a beat let go by or a press off the beat breaks the run but not what has joined', () => {
    expect(sing('k').ev.filter(e => e.k === 'block')).toEqual([])
    const a = sing('kkks'); expect(a.c.blocks).toBe(1); expect(a.ev.some(e => e.k === 'break')).toBe(true); expect(a.c.run).toBe(0)
    const b = sing('kkxkk'); expect(b.c.blocks).toBe(2); expect(b.c.breaks).toBe(1)
  })
  it('three breaks and it dies away where it got to, and nothing is taken', () => {
    const {c, ev} = sing('kkxxx'); expect(c.over).toBe(true); expect(ev.at(-1)).toEqual({k: 'over', blocks: 1, carried: false})
    expect(chantPress(c, 99).c).toBe(c)
  })
  it('is his from ten, after kick-off, once a matchday; and has words', () => {
    expect(canChant({age: 10, kicked: true, flags: {}, dayKey: 'w1d6'})).toBe(true); expect(canChant({age: 9, kicked: true, flags: {}, dayKey: 'w1d6'})).toBe(false)
    expect(canChant({age: 12, kicked: false, flags: {}, dayKey: 'w1d6'})).toBe(false); expect(canChant({age: 12, kicked: true, flags: {[chantFlag('w1d6')]: 2}, dayKey: 'w1d6'})).toBe(false)
    expect(canChant({age: 12, kicked: true, flags: {[chantFlag('w1d6')]: 2}, dayKey: 'w2d6'})).toBe(true)
    for (const k of ['hood.chant.use', 'hood.chant.keep', 'hood.chant.start', 'hood.chant.start.sub', 'hood.chant.block.1', 'hood.chant.block.2', 'hood.chant.block.3', 'hood.chant.break', 'hood.chant.break.sub', 'hood.chant.carried', 'hood.chant.carried.sub', 'hood.chant.died', 'hood.chant.died.sub', 'hood.chant.died.none', 'hood.chant.label']) expect(hoodWord(k), k).not.toBe(k)
  })
})
