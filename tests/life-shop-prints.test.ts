import {existsSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {GROWN, PRINTS, PRINT_FROM, printFile, printOf, printTee, printWorn, printsFor, type PrintAsk} from '../lib/life/store/prints'
import {shopPlan} from '../lib/life/hood/places/shop'
import {BAKED_STOCK, SET_STOCK} from '../lib/life/hood/places/shopSet'
import {commit, storeOf, type StoreCtx} from '../lib/life/hood/stores'
import sharp from 'sharp'
import {intoShirt, ownedPrints, printFlag, shopWear, togglePrint, wornHat, wornPrint} from '../lib/life/hood/shopWear'

const here = (f: string) => existsSync(`public${f}`)
const ask = (o: Partial<PrintAsk>): PrintAsk => ({age: 30, seed: 1, fits: 'man', fan: true, year: 2000, match: false, club: 'panathinaikos', ...o})
const crowd = (o: Partial<PrintAsk>) => Array.from({length: 1500}, (_, i) => printWorn(ask({...o, seed: i * 7919 + 13}))).flatMap(w => [w?.top, w?.hat]).flatMap(r => { const p = printOf(r); return p ? [p] : [] })

describe('LIFE · the FAN LIFE shop’s own designs, worn', () => {
  it('has every picture it names, on disk', () => {
    expect(new Set(PRINTS.map(d => d.id)).size).toBe(PRINTS.length)
    for (const d of PRINTS) {
      for (const g of d.garments) expect(here(printFile(d.id, g)), `${d.id} ${g}`).toBe(true)
      for (const m of printTee(d).marks) expect(here(m.f), m.f).toBe(true)
      if (d.garments.includes('sweat')) for (const f of ['body', 'arm']) expect(here(printFile(d.id, f)), d.id).toBe(true)
    }
  })
  it('sells a club its own designs first, then the house line, and never another club’s', () => {
    for (const club of ['panathinaikos', 'olympiacos', 'hapoel-tel-aviv', 'celtic', 'real-madrid']) {
      const l = printsFor(club, 40); expect(l.length).toBeGreaterThan(4)
      for (const d of l) expect([club, 'fanlife']).toContain(d.subject)
      const own = l.filter(d => d.subject === club).length; expect(l.slice(0, own).every(d => d.subject === club)).toBe(true)
    }
    expect(printsFor('panathinaikos', 30)[0]!.id).toBe('leoforos-78')
  })
  it('keeps the grown men’s drawings from children, and gold out of Hapoel Tel Aviv’s street', () => {
    for (const d of printsFor('olympiacos', GROWN - 1)) expect(d.adult).toBeUndefined()
    for (const d of printsFor('hapoel-tel-aviv', 40)) expect(d.yellow).toBeUndefined()
    for (const fits of ['boy', 'girl', 'teen'] as const) for (const p of crowd({club: 'olympiacos', fits})) expect(p.d.adult).toBeUndefined()
    for (const p of crowd({club: 'hapoel-tel-aviv'})) expect(p.d.yellow).toBeUndefined()
  })
  it('dresses some of the street in it, the same way every time, and nobody before its years', () => {
    expect(crowd({year: PRINT_FROM - 1})).toEqual([])
    const seen = crowd({}); expect(seen.length).toBeGreaterThan(200); expect(seen.length).toBeLessThan(700)
    expect(new Set(seen.map(p => p.garment))).toEqual(new Set(['tee', 'sweat', 'bucket']))
    for (const p of crowd({fan: false})) expect(p.d.subject).toBe('fanlife')
    expect(printWorn(ask({seed: 77}))).toEqual(printWorn(ask({seed: 77})))
    for (const p of crowd({noTee: true})) expect(p.garment).not.toBe('tee')
  })
  it('lets our own people wear it on an ordinary day, and never on a match day', () => {
    expect(printWorn(ask({who: 'efi', age: 20}))?.top).toBe('leoforos-78.sweat')
    expect(printWorn(ask({who: 'efi', age: 20, match: true}))).toBeNull()
    expect(printWorn(ask({who: 'dad', age: 40}))).toBeNull()
  })
  it('is put on and taken off by the same tap, only when it is his', () => {
    const ref = 'leoforos-78.sweat', hat = 'leoforos-78.bucket'
    expect(togglePrint({}, ref)).toEqual({})
    let f = togglePrint({[printFlag(ref)]: true, [printFlag(hat)]: true}, ref); expect(wornPrint(f)?.ref).toBe(ref)
    f = togglePrint(f, hat); expect(wornHat(f)?.ref).toBe(hat); expect(wornPrint(f)?.ref).toBe(ref)
    expect(ownedPrints(f).every(o => o.worn)).toBe(true)
    f = togglePrint(f, ref); expect(wornPrint(f)).toBeNull(); expect(wornHat(f)?.ref).toBe(hat)
    expect(printOf('gone.tee')).toBeNull(); expect(printOf('the-worker.sweat')).toBeNull()
  })
  it('puts the tee on as a shirt, the sweatshirt and the hat as an outfit over his own trousers', () => {
    const t = shopWear(printOf('father-to-son.tee'), null, null)!; expect(t.outfit).toBeNull(); expect(t.worn.marks).toHaveLength(1)
    const s = shopWear(printOf('the-jungle.sweat'), printOf('the-jungle.bucket'), null)!; expect(s.outfit).toMatchObject({only: true, print: 'the-jungle', hatPrint: 'the-jungle', hat: true})
    expect(shopWear(null, null, null)).toBeNull()
    expect(shopWear(null, printOf('the-jungle.bucket'), t)).toMatchObject({worn: t.worn, outfit: {hatPrint: 'the-jungle'}})
  })
  it('has a mirror and a counter to stand at in both shops (without the glass the picture stops in front of it)', () => {
    for (const id of ['club', 'fanlife'] as const) for (const dir of [1, -1] as const) for (const kind of ['mirror', 'counter'] as const) expect(shopPlan(id, 0, 0, dir).things.some(t => t.kind === kind), `${id} ${kind}`).toBe(true)
  })
  it('fills the store’s rails, boards and shelves with places inside its walls, and leaves none of the bake’s nameless stock on them', () => {
    for (const dir of [1, -1] as const) { const p = shopPlan('fanlife', 0, 0, dir), r = p.inner!; expect(p.stock!.places.length).toBeGreaterThan(100)
      for (const s of p.stock!.places) { expect(s.world.x).toBeGreaterThan(r.x0); expect(s.world.x).toBeLessThan(r.x1); expect(s.world.z).toBeGreaterThan(r.z0); expect(s.world.z).toBeLessThan(r.z1) } }
    for (const s of SET_STOCK) expect(BAKED_STOCK.some(b => s.x > b[0] && s.x < b[1] && s.y > b[2] && s.y < b[3]), `${s.kind} ${s.x} ${s.y}`).toBe(true)
  })
  it('is bought with pocket money, is his at the till, and nothing he cannot pay for or another club sells', () => {
    const ward = {born: 1980, age: 30, keeps: [], flags: {}, bonds: {}, bought: []} as unknown as StoreCtx['ward'], c: StoreCtx = {clubId: 'panathinaikos', things: null, ward, money: 10, week: 1, day: 1, born: 1980, age: 30}
    const store = storeOf('fanlife', c), out = commit(['fanlife:print:leoforos-78.sweat', 'fanlife:print:leoforos-78.bucket'], store, ward)!
    expect(out.money).toBe(3); expect(ownedPrints(out.flags).map(o => o.ref).sort()).toEqual(['leoforos-78.bucket', 'leoforos-78.sweat'])
    expect(commit(['fanlife:print:the-jungle.tee'], store, ward)).toBeNull(); expect(storeOf('club', c).prints).toEqual([])
  })
  it('sells Hapoel Tel Aviv no drawing with yellow in the picture itself, whatever its row says', async () => {
    for (const d of printsFor('hapoel-tel-aviv', 40)) for (const f of ['print', 'body', 'arm', 'collar', 'tee', 'sweat', 'bucket']) { const file = `public/life/cloth/prints/${d.id}/${f}.webp`; if (!existsSync(file)) continue
      const {data} = await sharp(file).ensureAlpha().resize(200, 200, {fit: 'fill'}).raw().toBuffer({resolveWithObject: true}); let n = 0, y = 0
      for (let i = 0; i < data.length; i += 4) { if (data[i + 3]! < 128) continue; n++; const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]; if (r > 128 && g >= r * 0.72 && g <= r * 1.02 && b < r * 0.45) y++ }
      expect(y / n, `${d.id}/${f}`).toBeLessThan(0.004) }
  }, 30_000)
  it('takes the shop’s top off when his first shirt comes, and keeps it his', () => {
    const f = {'owned:print:the-jungle.tee': true, 'wear:print': 'the-jungle.tee', 'wear:hat': 'x'}; expect(intoShirt(f)).toEqual({'owned:print:the-jungle.tee': true, 'wear:hat': 'x'})
    const bare = {}; expect(intoShirt(bare)).toBe(bare)
  })
})
