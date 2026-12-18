import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {atlas, busStops, eraKey, keepPlaces, project, TILT} from '@/lib/life/hood/map/atlas'
import {MINI_SPAN} from '@/lib/life/hood/map/mini'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {isYellowHex} from '@/lib/isYellow'

/**
 * Round 4 (owner, 7.12.2026: "the top-down map was not fixed, improved or redesigned"): the district map is an
 * illustrated town drawn from the level itself, in the hand of his two references.
 */
const hta = hoodLevel({id: 'hapoel-tel-aviv', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
const other = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 3)
const inside = (p: {x: number; z: number}, r: {x0: number; x1: number; z0: number; z1: number}, pad = 0) => p.x > r.x0 - pad && p.x < r.x1 + pad && p.z > r.z0 - pad && p.z < r.z1 + pad
const overlap = (a: {x0: number; x1: number; z0: number; z1: number}, b: {x0: number; x1: number; z0: number; z1: number}) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0

describe('LIFE · the illustrated district map (round 4)', () => {
  it('is built from the level: its roads are the main street and every side street where the level puts them', () => {
    for (const l of [hta, other]) { const a = atlas(l, 1990)
      expect(a.roads[0]!.x0).toBe(-l.half); expect(a.roads[0]!.x1).toBe(l.half)
      for (const c of l.crossings) expect(a.roads.some(r => r.z0 < c && r.z1 > c && r.x1 - r.x0 > 100), `side street at ${c}`).toBe(true)
      // the places he walks to all stand on the page
      for (const p of l.hood!.places) expect(inside(p, a.page), p.id).toBe(true) }
  })
  it('stands its houses off the roads and off the places\' own lots, the flat where the home plan is', () => {
    const a = atlas(hta, 1990), h = hta.hood!
    const homes = a.buildings.filter(b => b.kind === 'home'); expect(homes).toHaveLength(1)
    expect(inside(h.door, {...homes[0]!, x1: homes[0]!.x1 + 0.5})).toBe(true)
    for (const b of a.buildings.filter(q => q.kind === 'house')) {
      expect(overlap(b, a.roads[0]!), 'a house on the main street').toBe(false)
      for (const r of a.roads.slice(1)) expect(overlap(b, r), 'a house on a side street').toBe(false)
      for (const lot of [h.yard!.lot, h.court!.lot, h.hall!.lot]) expect(overlap(b, lot), 'a house on a place\'s lot').toBe(false)
    }
    expect(a.buildings.some(b => b.kind === 'school')).toBe(true)
    expect(a.buildings.some(b => b.kind === 'hall')).toBe(true)                      // Club-local identity, common footprint
    expect(atlas(other, 1990).buildings.filter(b => b.kind === 'hall')).toHaveLength(1)
    expect(a.buildings.filter(b => b.kind === 'house').length).toBeGreaterThan(80)   // a town, not a diagram
  })
  it('draws the decade: the shelters, the phone box, the roofs and the cars of the street\'s year', () => {
    const y86 = atlas(hta, 1986), y15 = atlas(hta, 2015), y24 = atlas(hta, 2024)
    expect(y86.landmarks.filter(l => l.kind === 'bus').every(l => l.key === 'hood.map.lm.bus.concrete')).toBe(true)
    expect(y15.landmarks.filter(l => l.kind === 'bus').every(l => l.key === 'hood.map.lm.bus.glass')).toBe(true)
    expect(y86.landmarks.some(l => l.id === 'phone' && l.key === 'hood.map.lm.phonebox')).toBe(true)
    expect(y24.landmarks.some(l => l.kind === 'phone')).toBe(false)
    expect(y86.buildings.some(b => b.top === 'dish')).toBe(false)                        // no satellite dish before 1996
    expect(y24.buildings.some(b => b.top === 'aerial')).toBe(false)                      // the aerials are gone by 2012
    expect(y86.kit.car).toBe('car-boxy'); expect(y15.kit.car).toBe('car-round')
    expect(eraKey(1986)).toBe('hood.map.era.80s'); expect(eraKey(2026)).toBe('hood.map.era.20s')
    for (const d of ['70s', '80s', '90s', '00s', '10s', '20s']) expect(HOOD_WORDS[`hood.map.era.${d}`]).toBeTruthy()
    for (const l of [...y86.landmarks, ...y15.landmarks]) { expect(HOOD_WORDS[l.key], l.key).toBeTruthy(); expect(HOOD_WORDS[`${l.key}.desc`], l.key).toBeTruthy() }
  })
  it('puts the bus stops where the dusk street builds them', () => {
    const dusk = readFileSync('lib/life/rush-render/look/dusk.ts', 'utf8')
    expect(dusk).toMatch(/for \(const \[sx, sz\] of \[\[1, -46\], \[-1, -186\]\] as const\) \{ const z = nearCross\(sz, 9\) \? sz - 12 : sz/)
    expect(dusk).toMatch(/roof\.position\.set\(sx \* 9\.5, 2\.5, z\)/)
    for (const s of busStops(hta)) expect(Math.abs(s.x)).toBe(9.5)
  })
  it('knows where each memory was made', () => {
    const k = keepPlaces(['scarf', 'shirt'])
    const all = Object.values(k).flat()
    expect(all.sort()).toEqual(['scarf', 'shirt'])
    expect(keepPlaces(['not-a-keep'])).toEqual({})
  })
  it('stands things up off the page: higher is further up, the ground recedes at its tilt', () => {
    expect(project(0, 10, 3).y).toBeLessThan(project(0, 10, 0).y)
    expect(project(0, 10).y).toBeCloseTo(10 * TILT, 9)
    expect(project(0, -100).y).toBeLessThan(project(0, 0).y)   // the ground (−z) is up the page
  })
  it('ships no yellow in its palette', () => {
    const css = readFileSync('app/globals.css', 'utf8')
    const map = [...css.matchAll(/--life-map-[a-z-]+:\s*(#[0-9a-fA-F]{6})/g)].map(m => m[1]!)
    expect(map.length).toBeGreaterThan(20)
    for (const h of map) expect(isYellowHex(h), h).toBe(false)
    // and the map's stylesheet takes its colours from tokens only
    const mod = readFileSync('components/clubs/life/hood/map.module.css', 'utf8')
    expect(mod.match(/#[0-9a-fA-F]{3,6}\b/g)).toBeNull()
    for (const m of mod.matchAll(/var\((--life-(?:map|scene)-[a-z-]+)\)/g)) expect(css.includes(`${m[1]}:`), m[1]).toBe(true)
  })
  it('is a phone map and a desk map: fat-finger signposts, pinch about the fingers, a sheet on the phone, a side panel on the desk, opened with a fade', () => {
    const src = readFileSync('components/clubs/life/hood/MapScreen.tsx', 'utf8'), mod = readFileSync('components/clubs/life/hood/map.module.css', 'utf8')
    expect(mod).toMatch(/\.post \{[^}]*min-inline-size: 48px; min-block-size: 48px/)
    expect(mod).toMatch(/\.iconBtn \{[^}]*inline-size: 48px; block-size: 48px/)
    expect(src).toMatch(/the pinch zooms about the point between the fingers/)
    expect(src).toMatch(/className=\{css\.sheet\}/); expect(src).toMatch(/className=\{css\.panel\}/)
    expect(mod).toMatch(/\.map\[data-desk='true'\] \.panel/)
    expect(mod).toMatch(/animation: mOpen/)
    // no tiles: the town is drawn
    const world = readFileSync('components/clubs/life/hood/MapWorld.tsx', 'utf8')
    expect(world).not.toMatch(/<image\b/)
    // no word of ours in the components
    for (const f of [src, world]) expect(f).not.toMatch(/>\s*[A-Z][a-z]+ [a-z]+[^<{]*</)
  })
  it('puts the same town in the HUD\'s corner', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toMatch(/drawAtlasMini\(c, size, level, sim/)
    expect(MINI_SPAN).toBeGreaterThan(50); expect(MINI_SPAN).toBeLessThan(120)
    expect(host).toMatch(/<MapScreen [^>]*year=\{streetYear\} keeps=\{play\.state\.keeps\} target=/)
  })
})
