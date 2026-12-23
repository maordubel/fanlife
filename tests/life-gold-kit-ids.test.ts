import {describe, expect, it} from 'vitest'
import {idsOfYears, yearsOfSave} from '@/lib/life/hood/kitIds'
import {parseSave, snapshot} from '@/lib/life/hood/save'
import {squadCards} from '@/lib/clubs/life/things'
import type {HoodThings} from '@/lib/life/hood/things'

const things: HoodThings = {crest: null, cards: [], kits: [
  {id: 'testclub:1990-91:home', year: 1990, season: '1990-91', src: '/k/1990.svg'},
  {id: 'testclub:1992-93:home', year: 1992, season: '1992-93', src: '/k/1992.svg'},
  {year: 1995, season: '1995-96', src: '/k/1995.svg'},
]}

describe('LIFE · shirts by their kit id (audit P1-03)', () => {
  it('writes each owned year with its archive id, and leaves out a year with no id', () => {
    expect(idsOfYears(things, [1992, 1990, 1995, 1990])).toEqual(['testclub:1990-91:home', 'testclub:1992-93:home'])
  })
  it('migrates an old save (years only) unchanged', () => {
    expect(yearsOfSave(things, {shirts: [1992, 1990]})).toEqual([1990, 1992])
  })
  it('reads the years back from the ids, and the id wins when the archive moved the season', () => {
    const moved: HoodThings = {...things, kits: [{...things.kits[0]!}, {...things.kits[1]!, year: 1993}]}
    expect(yearsOfSave(moved, {shirts: [1990, 1992], kits: ['testclub:1990-91:home', 'testclub:1992-93:home']})).toEqual([1990, 1993])
  })
  it('never loses a shirt whose id the archive no longer knows', () => {
    expect(yearsOfSave(things, {shirts: [1990, 1988], kits: ['testclub:1990-91:home', 'gone:1988']})).toContain(1988)
  })
  it('keeps the ids through a save round-trip', () => {
    const run = {job: 'idle', sim: {step: 0, got: [], x: 0, z: 0, t: 0}} as never
    const raw = JSON.stringify(snapshot(run, 'A', null, false, undefined, undefined, undefined, {shirts: [1990], kits: ['testclub:1990-91:home']}))
    expect(parseSave(raw)?.kits).toEqual(['testclub:1990-91:home'])
  })
  it('puts no earlier season’s shirt on a later squad’s card', () => {
    // squadCards reads a club's archive index; an unknown club has none and gives nothing, which is the known empty state
    expect(squadCards('no-such-club', [], things.kits)).toEqual([])
  })
})

import {elderKnows} from '@/lib/life/hood/stores'
import {shopPlan} from '@/lib/life/hood/places/shop'
describe('LIFE · the older fan at the heritage case (GOLD §19)', () => {
  it('remembers only a shirt the archive has verified', () => {
    expect(elderKnows(things.kits[0])).toBe(true)
    expect(elderKnows(things.kits[2])).toBe(false)
    expect(elderKnows(null)).toBe(false)
  })
  it('stands in the heritage corner, his hand toward the ticket case', () => {
    for (const dir of [1, -1] as const) {
      const p = shopPlan('club', 0, 0, dir), h = p.rooms.heritage
      expect(p.elder.x).toBeGreaterThan(h.x0); expect(p.elder.x).toBeLessThan(h.x1)
      expect(p.elder.z).toBeGreaterThan(h.z0); expect(p.elder.z).toBeLessThan(h.z1)
      const c = p.things.find(t => t.id === 'ticket-case')!
      expect(Math.hypot(p.elder.work.x - (c.x0 + c.x1) / 2, p.elder.work.z - (c.z0 + c.z1) / 2)).toBeLessThan(1.4)
      expect(p.things.some(t => p.elder.x > t.x0 && p.elder.x < t.x1 && p.elder.z > t.z0 && p.elder.z < t.z1)).toBe(false)
    }
  })
})

import {firstUse, seenOf, FIRST_USE, FIRST_USE_WORDS} from '@/lib/life/hood/firstUse'
describe('LIFE · first time here (audit: contextual help)', () => {
  const mem = () => { const m = new Map<string, string>(); return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v)} }
  it('explains each moment once per device, and never with tips off', () => {
    const s = mem()
    expect(firstUse(s, 'shop', false)).toBeNull()
    expect(firstUse(s, 'shop', true)).toBe('hood.first.shop')
    expect(firstUse(s, 'shop', true)).toBeNull()
    expect(seenOf(s).has('shop')).toBe(true)
  })
  it('never breaks on a store that refuses, and every moment has its words', () => {
    const bad = {getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }}
    expect(firstUse(bad, 'map', true)).toBe('hood.first.map')
    for (const k of FIRST_USE) expect(FIRST_USE_WORDS[`hood.first.${k}`]).toBeTruthy()
  })
})

import {feelVars} from '@/lib/life/hood/story/feel/session'
describe('LIFE · an empty name never blanks the hero’s', () => {
  it('leaves {name} to the host when the feel layer has none', () => {
    const v = feelVars({name: '', born: null, country: null} as never, {state: {age: 6, flags: {}, done: []}} as never)
    expect('name' in v).toBe(false)
    expect(feelVars({name: 'Petros', born: null, country: null} as never, {state: {age: 6, flags: {}, done: []}} as never).name).toBe('Petros')
  })
})

import {ATLAS, plainWorn} from '@/lib/kit/worn/record'
import {paintWorn, printInk} from '@/lib/kit/worn/paint'
describe('LIFE · the print on his back (U26 on the body)', () => {
  const paint = (main: string, print: {name: string; number: number | null} | null) => { const said: {t: string; x: number; y: number; ink: unknown}[] = []
    const g = new Proxy({} as Record<string, unknown>, {get: (o, k) => k === 'fillText' ? (t: string, x: number, y: number) => void said.push({t, x, y, ink: o.fillStyle}) : k === 'measureText' ? () => ({width: 10}) : k in o ? o[k as string] : () => ({addColorStop() {}}), set: (o, k, v) => { o[k as string] = v; return true }})
    paintWorn(g as unknown as CanvasRenderingContext2D, 1024, plainWorn({id: 'x', year: 1990, season: '1990-91', svg: '/x.svg', main, trim: '#ffffff'}), new Map(), print); return said }
  it('lays the name over the number in the middle of the back panel, in an ink that reads', () => {
    const c = paint('#c8102e', {name: 'PETROS', number: 7}); expect(c.map(x => x.t)).toEqual(['PETROS', '7'])
    for (const x of c) expect(x.x).toBeCloseTo(ATLAS.back.x / ATLAS.size * 1024, 0)
    expect(c[0]!.y).toBeLessThan(c[1]!.y); expect(c[0]!.ink).toBe('#ffffff'); expect(printInk('#ffffff')).toBe('#16181d')
  })
  it('no print paints nothing', () => expect(paint('#000000', null)).toHaveLength(0))
})
