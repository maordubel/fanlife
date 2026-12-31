import * as THREE from 'three'
import {beforeEach, describe, expect, it} from 'vitest'
import {asked, CARD, ceilingFor, HEAVY, packOf, pictureStream, readsWith, storeBytes, storeFor, STORE, SURE, TAIL, takeIn} from '@/lib/life/rush-render/look/stream'

type Mip = {data: Uint8Array; width: number; height: number}
const mips = (side: number): Mip[] => { const out: Mip[] = []; for (let s = side; s >= 1; s /= 2) out.push({data: new Uint8Array(s * s), width: s, height: s}); return out }
const pic = (side = 1024) => { const t = new THREE.CompressedTexture(mips(side) as never, side, side); takeIn(t, {url: `/p${t.id}-${side}`}); return t }
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve() }
/** a card that remembers how large each picture was sent */
function card(ceiling: number = CARD.phone) {
  const up = new Map<THREE.Texture, number>(), log: number[] = [], heard = new WeakSet<THREE.Texture>()
  const init = (t: THREE.Texture) => { const s = (t as THREE.CompressedTexture).mipmaps![0]!.width; up.set(t, s); log.push(s); if (!heard.has(t)) { heard.add(t); t.addEventListener('dispose', () => up.delete(t)) } }
  return {up, log, s: pictureStream({onCard: t => up.has(t), init, initAt: init, cap: () => 0, ceiling})}
}
const run = async (c: ReturnType<typeof card>, ask: () => void, from: number, sec: number) => { for (let t = from; t < from + sec; t += 0.5) { ask(); c.s.plan(t); for (let i = 0; i < 6; i++) { c.s.step(t); await flush() } } return from + sec }

describe('LIFE · every picture on the card is as large as it is seen (rule life-phone-card)', () => {
  let read = 0
  beforeEach(() => { read = 0; readsWith(async f => { read++; return mips(Number(f.url.split('-')[1])) }); storeFor('boot') })

  it('there are never fewer texels than the glass can show', () => {
    // a wall 4 m wide, 20 m off, on a phone's glass (1433 pixels a metre at one metre): 287 pixels wide
    expect(asked(4, 20, 1433)).toBeCloseTo(SURE * 4 * 1433 / 20)
    expect(SURE).toBeGreaterThanOrEqual(2)
    // a poster that is a tenth of its sheet needs a sheet ten times as large
    expect(asked(1, 10, 1433, 0.1)).toBeCloseTo(asked(1, 10, 1433) * 10)
  })
  it('the page keeps the small copies only, and whoever draws it without a stream has a whole picture', () => {
    const t = pic(); expect(t.mipmaps![0]!.width).toBe(TAIL); expect(t.mipmaps!.at(-1)!.width).toBe(1); expect(t.image.width).toBe(1024)
    const c = card(); c.s.ask(t, 5000, 3); c.s.put(t)
    expect(c.up.get(t)).toBe(1024); expect(packOf(t)!.mips[0]).toBeNull(); expect(t.mipmaps![0]!.width).toBe(TAIL)
  })
  it('a second texture over the same picture holds no copy of its own', () => {
    const all = mips(512), a = new THREE.CompressedTexture(all as never, 512, 512), b = a.clone(); takeIn(a, {url: '/a-512'}); takeIn(b, {url: '/a-512'})
    expect(b.mipmaps![0]!.width).toBe(TAIL)
    const c = card(); c.s.put(a); c.s.put(b); expect(c.up.size).toBe(2); expect(read).toBe(0)
  })
  it('far it goes up small; coming nearer the large one is read again and takes its place', async () => {
    const t = pic(), c = card(); c.s.ask(t, 200, 40); c.s.put(t); expect(c.up.get(t)).toBe(256)
    await run(c, () => c.s.ask(t, 900, 3), 0, 3)
    expect(c.up.get(t)).toBe(1024); expect(read).toBe(1); expect(c.log).toEqual([256, 1024])
  })
  it('a step back and forth sends nothing; walking away for good gives the room back', async () => {
    const t = pic(), c = card(); c.s.ask(t, 900, 3); c.s.put(t)
    let now = await run(c, () => c.s.ask(t, 200, 40), 0, 3); now = await run(c, () => c.s.ask(t, 900, 40), now, 2); expect(c.log).toEqual([1024])
    await run(c, () => c.s.ask(t, 200, 40), now, 12); expect(c.up.get(t)).toBe(256)
  })
  it('on a computer whose card is heavy, what is larger than it is seen goes down within a breath or two', async () => {
    const after = async (n: number) => { const ts: THREE.Texture[] = [], c = card(CARD.desk); for (let i = 0; i < n; i++) { const t = pic(); ts.push(t); c.s.ask(t, 4000, 3); c.s.put(t) } const all = c.s.bytes(); await run(c, () => { for (const t of ts) c.s.ask(t, 200, 40) }, 0, 4); return [all, c.s.bytes()] as const }
    const light = await after(20), heavy = await after(300)
    expect(light[1]).toBe(light[0]); expect(heavy[0]).toBeGreaterThan(HEAVY); expect(heavy[1]).toBeLessThanOrEqual(HEAVY)
  })
  it('the desk\'s own files on a phone stand under the same ceiling: the helper of the packed form does not always arrive (554 MB, 30.12.2026)', () => {
    class Bitmap { constructor(public width: number, public height: number) {} }
    const was = (globalThis as {ImageBitmap?: unknown}).ImageBitmap; (globalThis as {ImageBitmap?: unknown}).ImageBitmap = Bitmap
    try {
      const up = new Map<THREE.Texture, number>(), sent = (t: THREE.Texture, at: number) => { up.set(t, at) }
      const s = pictureStream({onCard: t => up.has(t), init: t => sent(t, 0), initAt: sent, cap: () => 512, ceiling: CARD.phone})
      const all = Array.from({length: 380}, () => new THREE.Texture(new Bitmap(1024, 1024) as never)), ask = () => all.forEach((t, i) => s.ask(t, 4000, 3 + i / 4))
      for (const t of all) t.addEventListener('dispose', () => up.delete(t))
      ask(); s.plan(0); for (const t of all) s.put(t)
      for (let n = 0.5; n < 12; n += 0.5) { ask(); s.plan(n); for (let k = 0; k < 20; k++) s.step(n) }
      expect(Math.max(...up.values())).toBeLessThanOrEqual(512); expect(Math.min(...up.values())).toBeGreaterThan(0)
      expect(s.bytes()).toBeLessThanOrEqual(CARD.phone)
    } finally { (globalThis as {ImageBitmap?: unknown}).ImageBitmap = was }
  })
  it('the ceiling holds: the far ones give, the near ones keep all of theirs', async () => {
    const near = Array.from({length: 4}, () => pic()), far = Array.from({length: 40}, () => pic()), max = 20 * 1048576, c = card(max)
    const ask = () => { for (const t of near) c.s.ask(t, 4000, 3); for (const t of far) c.s.ask(t, 4000, 40) }
    ask(); c.s.plan(0); for (const t of [...near, ...far]) c.s.put(t)
    await run(c, ask, 0.5, 20)
    expect(c.s.bytes()).toBeLessThanOrEqual(max)
    for (const t of near) expect(c.up.get(t)).toBe(1024)
    expect(c.s.stats().less).toBeGreaterThan(0)
  })
  it('a long day never grows: forty places, one after the other', async () => {
    const c = card(); let now = 0, top = 0
    storeFor('play')
    for (let i = 0; i < 40; i++) {
      const here = Array.from({length: 30}, () => pic()); here.forEach(t => { c.s.ask(t, 1500, 3) }); here.forEach(t => c.s.put(t))
      now = await run(c, () => here.forEach(t => c.s.ask(t, 1500, 3)), now, 2); top = Math.max(top, c.s.bytes())
      for (const t of here) { t.dispose(); c.s.off(t) }
    }
    expect(top).toBeLessThanOrEqual(CARD.phone); expect(c.s.bytes()).toBe(0); expect(storeBytes()).toBeLessThanOrEqual(STORE.play)
  })
  it('a card that came back empty takes the small copies first and the large ones after, never all at once', async () => {
    const ts = Array.from({length: 20}, () => pic()), c = card(); ts.forEach(t => { c.s.ask(t, 2000, 3); c.s.put(t) })
    c.up.clear(); c.s.reset(); c.log.length = 0
    ts.forEach(t => c.s.put(t)); expect(Math.max(...c.log)).toBe(TAIL)
    await run(c, () => ts.forEach(t => c.s.ask(t, 2000, 3)), 100, 8); expect(ts.every(t => c.up.get(t) === 1024)).toBe(true)
  })
  it('what nobody has asked about stays whole, and a file that does not come leaves the small one up', async () => {
    const t = pic(512), c = card(); c.s.put(t); await run(c, () => undefined, 0, 8); expect(c.up.get(t)).toBe(512)
    readsWith(async () => { throw new Error('no net') }); const f = pic(); c.s.ask(f, 100, 40); c.s.put(f)
    await run(c, () => c.s.ask(f, 2000, 3), 10, 3); expect(c.up.get(f)).toBe(128)
  })
  it('whoever is about to be photographed is asked for near, and is said to be ready only when it is up', async () => {
    const t = pic(), c = card(); c.s.ask(t, 200, 40); c.s.put(t); expect(c.s.sharp(t, 1024)).toBe(false)
    await run(c, () => { c.s.sharp(t, 1024) }, 0, 3); expect(c.up.get(t)).toBe(1024); expect(c.s.sharp(t, 1024)).toBe(true)
    // under a full ceiling he is photographed as he is, he is not waited for
    const b = pic(), full = card(200 * 200); full.s.ask(b, 100, 40); full.s.put(b); expect(full.s.sharp(b, 1024)).toBe(true)
  })
  it('each device has its ceiling, a phone that fell a lower one', () => {
    expect(ceilingFor(true, false)).toBe(CARD.phone); expect(ceilingFor(true, false, 8)).toBe(CARD.phone); expect(ceilingFor(true, false, 2)).toBe(CARD.tight); expect(ceilingFor(true, true, 8)).toBe(CARD.tight)
    expect(ceilingFor(false, false)).toBe(CARD.desk); expect(ceilingFor(false, false, 4)).toBe(CARD.deskSmall); expect(ceilingFor(false, false, 8)).toBe(CARD.desk); expect(ceilingFor(false, false, 8, true)).toBe(CARD.deskShared); expect(CARD.deskShared).toBeGreaterThan(CARD.phone)
  })
})
