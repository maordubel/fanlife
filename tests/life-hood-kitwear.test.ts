import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {isYellow, kitCard, kitWearOf, loadKitWear, paintKit, readKit, wornLook, _forgetKits, type KitLook, type Paint2D} from '@/lib/life/hood/kitWear'
import type {HoodThings} from '@/lib/life/hood/things'

const FB = {main: '#1d4fa0', second: '#ffffff'}
const file = (club: string, id: string) => readFileSync(`public/club-kits/${club}/svg/${id}.svg`, 'utf8')
const rec = () => { const log: string[] = []; const g = {fillStyle: '' as string, fillRect: (x: number, y: number, w: number, h: number) => log.push(`${g.fillStyle}:${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)}`), beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill: () => log.push(`fill:${g.fillStyle}`)} as Paint2D & {fillStyle: string}; return {g, log} }

describe('kitWear: the season shirt read from the real SVG', () => {
  it('hoops: Celtic green and white', () => {
    const l = readKit(file('celtic', 'ce-fka-117719'), FB)
    expect(l.pattern).toBe('hoops'); expect(l.main).toBe('#00874f'); expect(l.second).toBe('#ffffff'); expect(l.count).toBe(3); expect(l.collar).toBe('#ffffff')
  })
  it('vertical stripes and pinstripes: AEK', () => {
    const s = readKit(file('aek-athens', 'aek-fka-196213'), FB), p = readKit(file('aek-athens', 'aek-fka-35418'), FB)
    expect(s.pattern).toBe('stripes'); expect(s.count).toBe(4); expect(s.main).toBe('#f2c500'); expect(s.second).toBe('#111111')
    expect(p.pattern).toBe('pinstripes')
    expect(readKit(file('aek-athens', 'aek-fka-196213').replace('data-layer="shirt-design"', 'data-layer="x"'), FB).pattern).toBe('plain')
  })
  it('plain, band, halves, sash, hoops of two tones', () => {
    expect(readKit(file('aek-athens', 'aek-fka-208377'), FB).pattern).toBe('plain')
    expect(readKit(file('aek-athens', 'aek-fka-196211'), FB).pattern).toBe('band')
    expect(readKit(file('aek-athens', 'cof-k-39'), FB).pattern).toBe('halves')
    expect(readKit(file('aek-athens', 'cof-k-04'), FB).pattern).toBe('sash')
    expect(readKit(file('aek-athens', 'cof-k-40'), FB).pattern).toBe('hoops')
  })
  it('a file that cannot be read gives the club skin, plain, never throws', () => {
    for (const bad of ['', 'not svg', '<svg><g data-layer="shirt-body"><rect fill="oops"/></g>']) { const l = readKit(bad, FB); expect(l.pattern).toBe('plain'); expect(l.main).toBe(FB.main) }
    const w = kitWearOf({year: 1978, season: '1978-79', src: '/x.svg'}, null, FB); expect(w.read).toBe(false); expect(w.main).toBe(FB.main); expect(w.url).toBe('/x.svg')
  })
  it('no yellow on a body: the club skin instead (the AEK shirt)', () => {
    expect(isYellow('#f2c500')).toBe(true); expect(isYellow('#00874f')).toBe(false)
    const w = kitWearOf({year: 1978, season: '1978-79', src: '/a.svg'}, file('aek-athens', 'aek-fka-196213'), FB)
    expect(w.pattern).toBe('plain'); expect(w.main).toBe(FB.main); expect(w.read).toBe(false)
  })
  it('paints stripes mirrored onto the back, hoops across, plain flat', () => {
    const hoops = readKit(file('celtic', 'ce-fka-117719'), FB), a = rec(); paintKit(hoops, a.g)
    expect(a.log[0]).toBe('#00874f:0,0,256,256'); expect(a.log.length).toBe(4); expect(a.log[1]!.startsWith('#ffffff:0,')).toBe(true)
    const st: KitLook = {...hoops, pattern: 'stripes', count: 1, at: [{from: 0.4, to: 0.6}]}, b = rec(); paintKit(st, b.g)
    expect(b.log.length).toBe(3)
    const c = rec(); paintKit(readKit('', FB), c.g); expect(c.log.length).toBe(1)
  })
  it('loads once per url, takes the season of the year, one source for the 2D card', async () => {
    _forgetKits()
    const things: HoodThings = {crest: null, cards: [], kits: [{year: 1978, season: '1978-79', src: '/a.svg'}, {year: 1983, season: '1983-84', src: '/b.svg'}]}
    let n = 0; const get = async (u: string) => { n++; return file('celtic', 'ce-fka-117719') + u }
    const x = await loadKitWear(things, 1986, FB, get), y = await loadKitWear(things, 1986, FB, get)
    expect(x?.season).toBe('1983-84'); expect(y).toBe(x); expect(n).toBe(1); expect(kitCard(things, 1986)).toBe('/b.svg')
    expect(await loadKitWear(things, null, FB, async () => { throw new Error('x') })).not.toBeNull()
    expect(await loadKitWear({crest: null, cards: [], kits: []}, 1983, FB)).toBeNull()
    expect(wornLook(x!, FB).pattern).toBe('hoops')
  })
})

import {wornYear} from '@/lib/life/hood/kitWear'
describe('wornYear: the shirt he was given stays on until another is given', () => {
  const base = {born: 1978, hasShirt: true, bought: [] as number[], windowDone: false}
  it('first shirt, then the window season, then a bought one; never the future; none before the shirt', () => {
    const b = base.born
    expect(wornYear({...base, age: 6, hasShirt: false})).toBeNull()
    expect(wornYear({...base, age: 20})).toBe(b + 7)
    expect(wornYear({...base, age: 20, windowDone: true})).toBe(b + 9)
    expect(wornYear({...base, age: 20, windowDone: true, bought: [1983, 1986]})).toBe(b + 9)
    expect(wornYear({...base, age: 20, bought: [b + 12]})).toBe(b + 12)
    expect(wornYear({...base, age: 12, bought: [b + 15]})).toBe(b + 7)
    expect(wornYear({...base, age: 8, windowDone: true})).toBe(b + 7)
    expect(wornYear({...base, born: null, age: 9})).toBeNull()
  })
})

import {readdirSync} from 'node:fs'
describe('Olympiacos 1986 season', () => {
  it('resolves to vertical stripes in two distinct colours (their own home shirt file)', () => {
    const idx = JSON.parse(readFileSync('public/club-kits/olympiacos/svg/index.json', 'utf8')) as {kits: {id: string; season: string; type: string}[]}
    const k = idx.kits.find(x => x.type === 'home' && x.season.startsWith('1986') && readdirSync('public/club-kits/olympiacos/svg').includes(`${x.id}.svg`))
    expect(k).toBeTruthy()
    const l = readKit(readFileSync(`public/club-kits/olympiacos/svg/${k!.id}.svg`, 'utf8'), FB)
    expect(['stripes', 'pinstripes']).toContain(l.pattern); expect(l.main).not.toBe(l.second); expect(l.count).toBeGreaterThan(1)
  })
})
