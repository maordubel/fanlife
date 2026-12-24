import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {colourAt, isYellow, kitCard, kitWearOf, loadKitWear, noYellow, paintKit, readKit, _forgetKits, type KitLook, type Paint2D} from '@/lib/life/hood/kitWear'
import {isYellow as isYellowRgb} from '@/lib/isYellow'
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
  it('the real club shirt is exempt from no-yellow: AEK yellow and black is worn as drawn', () => {
    const w = kitWearOf({year: 1978, season: '1978-79', src: '/a.svg'}, file('aek-athens', 'aek-fka-196213'), FB)
    expect(isYellow(w.main)).toBe(true); expect(w.pattern).toBe('stripes'); expect(w.main).toBe('#f2c500'); expect(w.second).toBe('#111111'); expect(w.read).toBe(true)
  })
  it('Olympiacos 1985/86 is red with thin white pinstripes, drawn thin on the body', () => {
    const l = readKit(file('olympiacos', 'oly-fka-111431'), FB)
    expect(l.pattern).toBe('pinstripes'); expect(l.second).toBe('#ffffff'); expect(l.count).toBe(10)
    const share = Array.from({length: 600}, (_, i) => colourAt(l, (i + 0.5) / 600, 0.6)).filter(c => c === l.second).length / 600
    expect(share).toBeGreaterThan(0.08); expect(share).toBeLessThan(0.25)
    const eq = readKit(file('olympiacos', 'oly-fka-111430'), FB); expect(eq.pattern).toBe('stripes')
  })
  it('paints by sampling colourAt: plain is one fill, a pattern fills cells', () => {
    const a = rec(); paintKit(readKit('', FB), a.g); expect(a.log.length).toBe(1)
    const b = rec(); paintKit(readKit(file('celtic', 'ce-fka-117719'), FB), b.g); expect(b.log.length).toBeGreaterThan(100)
  })
  it('loads once per url, takes the season of the year, one source for the 2D card', async () => {
    _forgetKits()
    const things: HoodThings = {crest: null, cards: [], kits: [{year: 1978, season: '1978-79', src: '/a.svg'}, {year: 1983, season: '1983-84', src: '/b.svg'}]}
    let n = 0; const get = async (u: string) => { n++; return file('celtic', 'ce-fka-117719') + u }
    const x = await loadKitWear(things, 1986, FB, get), y = await loadKitWear(things, 1986, FB, get)
    expect(x?.season).toBe('1983-84'); expect(y).toBe(x); expect(n).toBe(1); expect(kitCard(things, 1986)).toBe('/b.svg')
    expect(await loadKitWear(things, null, FB, async () => { throw new Error('x') })).not.toBeNull()
    expect(await loadKitWear({crest: null, cards: [], kits: []}, 1983, FB)).toBeNull()
    expect(x!.pattern).toBe('hoops')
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

describe('colourAt: equal bars that read on the body', () => {
  const L = (pattern: KitLook['pattern'], count: number): KitLook => ({pattern, main: '#c8102e', second: '#ffffff', sleeve: '#c8102e', collar: '#ffffff', count, at: []})
  const sweep = (f: (t: number) => string, n = 400) => { const c = Array.from({length: n}, (_, i) => f((i + 0.5) / n)); return {changes: c.slice(1).filter((v, i) => v !== c[i]).length, main: c.filter(v => v === '#c8102e').length / n} }
  it('stripes: at least 6 changes round the chest, both colours 35 to 65%, with 1 or 4 drawn stripes or none read', () => {
    for (const n of [0, 1, 4]) { const r = sweep(u => colourAt(L('stripes', n), u, 0.6)); expect(r.changes).toBeGreaterThanOrEqual(6); expect(r.main).toBeGreaterThan(0.35); expect(r.main).toBeLessThan(0.65) }
  })
  it('hoops: at least 3 changes up the front; halves: exactly one across the front', () => {
    expect(sweep(v => colourAt(L('hoops', 3), 0.5, v)).changes).toBeGreaterThanOrEqual(3)
    expect(sweep(u => colourAt(L('halves', 1), 0.25 + u * 0.5, 0.6)).changes).toBe(1)
  })
  it('a sash is on the front only, shoulder to hip', () => {
    const l = L('sash', 1); let front = 0, back = 0
    for (let v = 0.2; v < 1; v += 0.02) for (let u = 0; u < 1; u += 0.01) if (colourAt(l, u, v) === l.second) (u > 0.25 && u < 0.75 ? front++ : back++)
    expect(front).toBeGreaterThan(20); expect(back).toBe(0)
  })
})

describe('no yellow on Hapoel, in the street too (rule yellow-hapoel-only)', () => {
  it('the gold line under VISA is brown on his chest, and the record keeps its gold', () => {
    const book = JSON.parse(readFileSync('public/club-kits/worn/hapoel-tel-aviv.json', 'utf8')) as {kits: Parameters<typeof noYellow>[0][]}
    const hexes = (x: unknown) => [...JSON.stringify(x).matchAll(/#[0-9a-f]{6}/gi)].map(m => m[0]), strong = (h: string) => { const n = parseInt(h.slice(1), 16); return isYellowRgb(n >> 16 & 255, n >> 8 & 255, n & 255) }
    expect(book.kits.some(k => hexes(k).some(strong))).toBe(true)
    for (const k of book.kits) expect(hexes(noYellow(k)).filter(strong), k.id).toEqual([])
  })
})
