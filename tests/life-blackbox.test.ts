import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {boxKey, boxReport, KEEP_STEPS, openBox, readBox} from '@/lib/life/hood/blackbox'
import {shapeReport} from '@/lib/life/admin/reports'
import type {Store} from '@/lib/life/hood/save'

const store = (): Store & {o: Record<string, string>} => { const o: Record<string, string> = {}; return {o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v }, removeItem: k => { delete o[k] }} }
const dev = {ua: 'x', dpr: 3, viewport: [390, 664] as [number, number]}

describe('the black box says at which step a phone closed the page', () => {
  it('keeps the steps in order with the first one, and the last thing it held', () => {
    let t = 1000; const s = store(), b = openBox(s, () => t)
    b.step('picture', {rung: 'high'}); t += 500; b.step('built'); b.beat('beat', {textures: 9})
    expect(readBox(s)).toEqual({at: 1000, steps: [{t: 0, s: 'picture', n: {rung: 'high'}}, {t: 500, s: 'built'}], last: {t: 500, s: 'beat', n: {textures: 9}}, trail: [[1, 9, null, null, null, '']]})
    for (let i = 0; i < 90; i++) b.step('s' + i)
    const r = readBox(s)!; expect(r.steps).toHaveLength(KEEP_STEPS); expect(r.steps[0]!.s).toBe('picture'); expect(r.steps.at(-1)!.s).toBe('s89')
  })
  it('no store, or a broken box, stops nothing', () => {
    openBox(null).step('x'); const s = store(); s.o[boxKey] = '{oops'; expect(readBox(s)).toBeNull(); expect(boxReport('c', 'why', null, dev).note).toContain('none')
  })
  it('a full box still fits the desk’s report', () => {
    const s = store(), b = openBox(s, () => 1); for (let i = 0; i < 90; i++) b.step('screen film the-longest-film-name-there-is', {textures: 400, programs: 90, ms: 12345}); b.beat('beat', {canvas: ['1x1'], textures: 3})
    const r = shapeReport(boxReport('hapoel-tel-aviv', 'page killed on high', readBox(s), dev))
    expect(r.state).not.toBeNull(); expect(r.stats).not.toBeNull(); expect(r.note).toContain('page killed on high')
  })
  it('only the owner’s own session sends it, before this opening writes over it', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    for (const m of h.matchAll(/sendBox\(/g)) expect(h.slice(m.index! - 40, m.index!)).toContain('owner && !rehearsal')
    expect(h.indexOf('sendBox(boxReport(club.id, `page')).toBeLessThan(h.indexOf('boxRef.current = openBox('))
  })
})
