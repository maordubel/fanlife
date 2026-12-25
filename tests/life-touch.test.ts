/** Touch the world (rule life-touch-the-world): a tap finds the person, the animal or the thing under it, and never the drag. */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {isTap, pathTo, touched, type Ray, type Touchable} from '@/lib/life/hood/touch'

const eye = [0, 4, 6] as const, hero = {x: 0, z: 2}
const to = (x: number, y: number, z: number): Ray => { const d = [x - eye[0], y - eye[1], z - eye[2]] as const, l = Math.hypot(...d); return {o: eye, d: [d[0] / l, d[1] / l, d[2] / l]} }
const man: Touchable = {k: 'person', id: 'dad', x: 2, z: 0, lo: 0, hi: 1.8, wide: 0.5, r: 1.8}, dog: Touchable = {k: 'dog', id: 'dubel', x: -1, z: 1, lo: 0, hi: 0.6, wide: 0.5, r: 1.2}, radio: Touchable = {k: 'spot', id: 'radio', x: 2.3, z: -0.3, lo: 0.3, hi: 1.4, wide: 0.6, r: 1.1}
const all = [man, dog, radio]
describe('a tap on the world', () => {
  it('is short and stays in its place; a drag turns the lens', () => { expect(isTap(3, 4, 120)).toBe(true); expect(isTap(40, 0, 120)).toBe(false); expect(isTap(0, 0, 900)).toBe(false) })
  it('finds a man by his head, his chest or his shoes', () => { for (const y of [1.7, 1, 0.1]) expect(touched(to(2, y, 0), all, hero)?.id).toBe('dad') })
  it('finds the dog on the floor', () => expect(touched(to(-1, 0.3, 1), all, hero)?.id).toBe('dubel'))
  it('a person before the thing behind him', () => expect(touched(to(2.1, 1, -0.05), all, hero)?.id).toBe('dad'))
  it('the empty street answers nothing, and nothing far away is called', () => { expect(touched(to(-4, 0, -6), all, hero)).toBeNull(); expect(touched(to(2, 1, 0), [man], {x: 60, z: 0})).toBeNull() })
  it('walks round the table to what is behind it, by its corners', () => {
    const open = (x: number, z: number) => Math.abs(x) < 4 && Math.abs(z) < 4 && !(x > -1 && x < 1 && z > -3 && z < 2)
    const way = pathTo(open, {x: 3, z: 0}, {x: -2, z: 0}, 0.8)!
    expect(way.length).toBeGreaterThan(1); expect(way.length).toBeLessThan(6)
    let a = {x: 3, z: 0}; for (const b of way) { for (let k = 0; k <= 20; k++) expect(open(a.x + (b.x - a.x) * k / 20, a.z + (b.z - a.z) * k / 20)).toBe(true); a = b }
    expect(Math.hypot(a.x + 2, a.z)).toBeLessThan(0.8)
    expect(pathTo((x, z) => open(x, z) && x > 1, {x: 3, z: 0}, {x: -2, z: 0}, 0.8)).toBeNull()
  })
  it('a game stops the walk a tap began, and a tap under a game sends him nowhere', () => {
    const s = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), stop = /if \(g && \(([^\n]*)goRef\.current = null/.exec(s)?.[1] ?? '', from = s.slice(s.indexOf('const touchWorld'), s.indexOf('const touchWorld') + 700)
    for (const open of ['actOpen.current', 'pgStood.current']) { expect(stop).toContain(open); expect(from).toContain(open) }
    expect(stop).toContain("shellRef.current.screen !== 'playing'")
  })
  it('does nothing the button could not: the host sends every tap through the same press', () => { const s = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), i = s.indexOf('const touchWorld'); expect(i).toBeGreaterThan(0); expect(s).toMatch(/goRef\.current = null; act\.current = true/) })
})
