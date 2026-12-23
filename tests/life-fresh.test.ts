import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {isStale} from '@/lib/life/hood/fresh'
import {ranReport} from '@/lib/life/hood/blackbox'
import {walkerAt, type Walker} from '@/lib/life/rush/level'

describe('LIFE · the version played is the version live (owner, 23.12.2026)', () => {
  it('opens anew once for another version, never for its own, never twice for the same one, never without an answer', () => {
    expect(isStale('3bd28e253aaa', '4fb8bd9c1216', null)).toBe(true)
    expect(isStale('4fb8bd9c1216', '4fb8bd9c1216dff0df01', null)).toBe(false)
    expect(isStale('3bd28e253aaa', '4fb8bd9c1216', '4fb8bd9c1216')).toBe(false)
    expect(isStale('4fb8bd9c1216', '3bd28e253aaa', '4fb8bd9c1216,3bd28e253aaa')).toBe(false) // two versions answering in turn
    expect(isStale(null, '4fb8bd9c1216', null)).toBe(false); expect(isStale('3bd28e253aaa', null, null)).toBe(false)
  })
  it('both doors ask, with the version the server wrote in', () => {
    for (const f of ['app/life/page.tsx', 'app/clubs/[slug]/life/page.tsx']) expect(readFileSync(f, 'utf8')).toContain('build={process.env.APP_SHA?.slice(0, 12) ?? null}')
    for (const f of ['components/life/entry/LifeEntry.tsx', 'components/clubs/life/hood/HoodDoor.tsx']) expect(readFileSync(f, 'utf8')).toMatch(/keepFresh\(/)
  })
  it('the owner\'s phone says how a version ran, with no name in it', () => {
    expect(Object.keys(ranReport('x', 'b', {}, {ua: 'u', dpr: 3, viewport: [390, 765]})).sort()).toEqual(['club', 'dpr', 'note', 'screen', 'state', 'stats', 'ua', 'viewport'])
  })
})

describe('LIFE · nobody walks backwards (owner\'s report, 23.12.2026: "איש הולך אחורה")', () => {
  it('a walker faces the way he goes, out and back, on every leg of his pavement', () => {
    const pts: [number, number][] = [[0, 0], [10, 0], [10, 12], [4, 20]], cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]))
    const w = {x: 0, z0: 3, v: 1.3, span: [0, 0], path: {pts, cum}} as unknown as Walker
    for (let t = 0; t < 120; t += 0.37) {
      const a = walkerAt(w, t), b = walkerAt(w, t + 0.01), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz)
      if (L < 0.0125) continue // the turn itself
      expect((dx * Math.sin(a.face) + dz * Math.cos(a.face)) / L, `t ${t.toFixed(2)}`).toBeGreaterThan(0.75)
    }
    expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toContain('p.face = w.face')
  })
})
