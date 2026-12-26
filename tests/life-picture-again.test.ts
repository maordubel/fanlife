import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import * as THREE from 'three'
import {pictureOf, picturesHere} from '@/lib/life/rush-render/human/pictures'
import {holds, missionById, newLife} from '@/lib/life/hood/story/director'

/* a face or a lock of hair the line dropped is asked for again, and lands on the same person (rule life-drive-sheets-bind) */
describe('LIFE · a picture that failed is asked for again', () => {
  let fails = 0, asked = 0
  const load = (_: string, ok?: (x: never) => void, __?: unknown, no?: (e: unknown) => void) => { const n = ++asked; setTimeout(() => (n <= fails ? no?.(new Error('dropped')) : ok?.({width: 4, height: 4} as never)), 0); return new THREE.Texture() as never }
  beforeEach(() => { vi.useFakeTimers(); asked = 0; vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(load as never); vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation(load as never) })
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks() })
  it('comes back on the texture he already wears, and a film does not wait for it', async () => {
    fails = 2; let worn: THREE.Texture | null = null
    const t = pictureOf('/x.webp', x => { worn = x })
    await vi.advanceTimersByTimeAsync(1); await picturesHere(); expect(asked).toBe(1)
    await vi.advanceTimersByTimeAsync(3001); expect(asked).toBe(2); expect(t.image?.width).not.toBe(4)
    await vi.advanceTimersByTimeAsync(12001); expect(asked).toBe(3); expect(worn).toBe(t); expect((t.image as {width: number}).width).toBe(4)
    await vi.advanceTimersByTimeAsync(120000); expect(asked).toBe(3)
  })
  it('is let go after the third time', async () => {
    fails = 99; pictureOf('/y.webp', () => undefined)
    await vi.advanceTimersByTimeAsync(600000); expect(asked).toBe(4)
  })
})

/* he may have said "No. Us is enough", or stand godfather (story/drama/love.ts → love:kids) */
describe('LIFE · a small bed stands only in a home where a little one sleeps', () => {
  it('opens for his own child and his godchild, never for a life without one', () => {
    const m = missionById('the-small-lamp')!, at = (kids?: string) => holds({...newLife(), age: 35, flags: {'story:parent': true, ...(kids ? {'love:kids': kids} : {})}}, m.needs)
    expect([at(), at('own'), at('godchild'), at('none')]).toEqual([true, true, true, false])
    expect(holds({...newLife(), age: 35}, m.needs)).toBe(false)
  })
})
