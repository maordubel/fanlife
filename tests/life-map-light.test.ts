/** LIFE · the map on a phone (crash reports of 25.12.2026): only the city it shows is written out, and the street rests under it */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {decodeWide, type WideRaw} from '@/lib/life/hood/district/wide'
import {flatPath, WIDE_KEPT, WIDE_TILE, wideMap, wideStep, type Box, type WideDrawing} from '@/lib/life/hood/map/wideTiles'

const chars = (d: WideDrawing) => d.base.reduce((s, b) => s + b.d.length, 0) + d.squares.reduce((s, q) => s + q.houses.length + q.roads.reduce((t, r) => t + r[1].length, 0), 0)
const view = (x: number, y: number, s: number): Box => ({x0: x - 195 / s - WIDE_TILE / 2, x1: x + 195 / s + WIDE_TILE / 2, y0: y - 382 / s - WIDE_TILE / 2, y1: y + 382 / s + WIDE_TILE / 2})

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('LIFE map, light: %s', club => {
  const path = `public/life/city/${club}.wide.json`
  if (!existsSync(path)) return
  const city = decodeWide(JSON.parse(readFileSync(path, 'utf8')) as WideRaw), whole = flatPath(city.buildings.map(b => b.p), true).length + flatPath(city.roads.map(r => r.p), false).length
  it('opens with a small part of the city, and has all of it from afar without all its corners', () => {
    const m = wideMap(city); expect(m.held()).toBe(0)
    const near = m.look(view(0, 0, 4.2), wideStep(4.2)); expect(chars(near)).toBeLessThan(whole * 0.25)
    const far = m.look({x0: -1e5, x1: 1e5, y0: -1e5, y1: 1e5}, wideStep(0.06)); expect(far.squares.length).toBeGreaterThan(near.squares.length); expect(chars(far)).toBeLessThan(whole * 0.45)
  })
  it('writes no square twice, and does not keep every square he ever passed', () => {
    const m = wideMap(city), a = m.look(view(0, 0, 1), 1), b = m.look(view(0, 0, 1), 1); expect(b.squares[0]).toBe(a.squares[0])
    for (let x = -4000; x <= 4000; x += 160) m.look(view(x, 0, 1), 1)
    expect(m.held()).toBeLessThanOrEqual(WIDE_KEPT)
  })
  it('shows everything that stands in the view: no house is left out at a square\'s edge', () => {
    const m = wideMap(city), v = view(200, -100, 1.5), got = m.look(v, 1).squares.map(s => s.houses).join('')
    const inView = city.buildings.filter(({p}) => { for (let i = 0; i < p.length; i += 2) if (p[i]! < v.x0 + 160 || p[i]! > v.x1 - 160 || p[i + 1]! * 0.82 < v.y0 + 160 || p[i + 1]! * 0.82 > v.y1 - 160) return false; return true })
    for (const b of inView) { const d = flatPath([b.p], true, 1); if (d) expect(got.includes(d)).toBe(true) }
  })
})
it('the street rests under the map, and the map lands without a blur on a phone', () => {
  const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), css = readFileSync('components/clubs/life/hood/map.module.css', 'utf8'), stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
  expect(host).toMatch(/rest\(inFilm \|\| onMap, onMap\)/); expect(css).not.toMatch(/blur\(/); expect(css).toMatch(/pointer: coarse\) \{ \.view \{ animation: none/)
  expect(stage).toMatch(/spreadCompile\(null/)
})
