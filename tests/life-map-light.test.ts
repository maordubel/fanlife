/** LIFE · the map on a phone (crash reports of 25.12.2026): only the city it shows is written out, and the street rests under it */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {decodeWide, type WideRaw} from '@/lib/life/hood/district/wide'
import {hallArt, hallHold} from '@/lib/life/hood/map/hallArt'
import {placeHold, placesArt, shown} from '@/lib/life/hood/map/placeArt'
import {knowsPlace, placeAt} from '@/lib/life/hood/notebook'
import {hallPlan} from '@/lib/life/hood/places/hall'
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
describe('the hall on the map (owner, 25.12.2026)', () => {
  it('stands up beside the ground, whole numbers, held at a thumb\'s size and never into the ground', () => {
    const g = hallArt(hallPlan(-60, 5, 40)), all = [g.shadow, ...g.roof, g.ribs, g.ridge, g.outline, ...g.walls.map(w => w.d)].join('')
    expect(all).not.toMatch(/NaN|Infinity/); expect(all.length).toBeLessThan(9000); expect(g.top).toBeLessThan(g.c.y)
    expect(hallHold(g.size, 4.2, 190)).toBe(1); expect(hallHold(g.size, 0.5, 190) * g.size * 0.5).toBeGreaterThan(50)
    for (const s of [0.05, 0.1, 0.2, 0.4, 0.8]) expect(hallHold(g.size, s, 190) * g.size * s).toBeLessThan(Math.max(190 * s * 0.75, g.size * s + 1))
  })
})
describe('every place on the map has its drawing, and none before he knows of it (owner, 25.12.2026)', () => {
  const spots = ['home', 'kiosk', 'corner', 'school', 'pitch', 'cafe', 'club-store', 'fanlife-store', 'ticket', 'station', 'workshop', 'park', 'training', 'office', 'media', 'business', 'adult_home', 'flat_cheap', 'flat_average', 'flat_luxury'].map((id, i) => ({id, place: id, x: i * 40, z: 0}))
  const level = {hood: {}} as never
  it('draws all of them for a boy who has been everywhere, in the map\'s own colours', () => {
    const list = placesArt(level, spots, () => true); expect(list.map(a => a.id).sort()).toEqual(spots.map(s => s.id).sort())
    for (const a of list) { expect(a.pieces.map(p => p.d).join('')).not.toMatch(/NaN|Infinity/); expect(a.up).toBeGreaterThan(0) }
    const css = readFileSync('app/globals.css', 'utf8'); for (const f of new Set(list.flatMap(a => a.pieces.flatMap(p => [p.f, p.s ?? 'none'])))) if (f !== 'none' && f !== 'club') expect(css, f).toContain(`--life-map-${f}:`)
  })
  it('draws only what he knows, and the screen asks the same question for the hall', () => {
    expect(placesArt(level, spots, id => id === 'home').map(a => a.id)).toEqual(['home']); expect(shown('hall', () => false)).toBe(false); expect(shown('bus-0' as never, null)).toBe(true); expect(shown(null, () => false)).toBe(true)
    const src = readFileSync('components/clubs/life/hood/MapScreen.tsx', 'utf8'); expect(src).toContain("shown('hall', travel?.known ?? null)"); expect(src).toContain('model.places.filter(p => ids.has(p.id))'); expect(src).not.toMatch(/clue\(|'\?'|>\?</)
  })
  it('knows a place by standing in it or by the story\'s word, and never by a question mark', () => {
    expect(['home', 'ground', 'hall', 'cafe', 'pitch'].filter(id => knowsPlace({'been:cafe': true, 'told:hall': true}, id))).toEqual(['home', 'ground', 'hall', 'cafe'])
    const at = [{id: 'hall', x: 0, z: 0, r: 9}, {id: 'cafe', x: 40, z: 0, r: 6}]
    expect(placeAt({x: 5, z: 5}, at)).toBe('hall'); expect(placeAt({x: 38, z: 2}, at)).toBe('cafe'); expect(placeAt({x: 20, z: 0}, at)).toBe(null); expect(placeAt(null, at)).toBe(null)
  })
  it('stands them up close by and leaves the far view to the marks', () => { expect(placeHold(4.2)).toBe(1); expect(placeHold(2)).toBeGreaterThan(1); expect(placeHold(1)).toBe(0) })
})
