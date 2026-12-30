import {describe, expect, it} from 'vitest'
import {FLOOR, LEARNED_MS, LOADING, PART, QUIET_MS, WINDOW_MS, noteFall, quietFor, readRoom, roomKey} from '@/lib/life/rush-render/look/calm'
import {CARD} from '@/lib/life/rush-render/look/stream'

const MB = 1048576, shelf = () => { const o: Record<string, string> = {}; return {o, getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => { o[k] = v }} }

describe('LIFE · a card that fell is given time, and less than it fell under (30.12.2026)', () => {
  it('one fall is laid again at once; after a second one within half a minute nothing is sent until it is over', () => {
    const s = shelf(), t = 1_000_000
    expect(quietFor(noteFall(s, t, 100 * MB), t)).toBe(0)
    const two = noteFall(s, t + 11_000, 90 * MB)
    expect(quietFor(two, t + 11_000)).toBe(QUIET_MS); expect(quietFor(two, t + 11_000 + QUIET_MS)).toBe(0)
    expect(QUIET_MS).toBeGreaterThan(WINDOW_MS)
  })
  it('the falls are counted across pages, and forgotten with the half minute', () => {
    const s = shelf(); noteFall(s, 5_000_000, 100 * MB)
    expect(readRoom(s, 5_010_000).falls).toHaveLength(1); expect(readRoom(s, 5_000_000 + QUIET_MS).falls).toHaveLength(0)
    // (the half minute starts anew at every fall: the quiet lasts to its end though the first of them is long past)
    const r = shelf(); noteFall(r, 6_000_000, 100 * MB); noteFall(r, 6_028_000, 90 * MB); expect(quietFor(readRoom(r, 6_040_000), 6_040_000)).toBe(QUIET_MS - 12_000)
  })
  it('it is never asked to hold again what it fell under, never less than the floor, and is tried again after some days', () => {
    const s = shelf(), t = 9_000_000
    expect(noteFall(s, t, 100 * MB).room).toBe(Math.round(100 * MB * PART)); expect(noteFall(s, t + 60_000, 90 * MB).room).toBe(FLOOR)
    // (a fall with an almost empty card says nothing about how much it holds)
    const b = shelf(); expect(noteFall(b, t, 3 * MB).room).toBeNull()
    expect(readRoom(s, t + 60_000 + LEARNED_MS).room).toBeNull()
  })
  it('a store that is broken or refused stops nothing', () => {
    expect(readRoom({getItem: () => '{', setItem: () => undefined}, 20 ** 9).room).toBeNull()
    const no = {getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') }}, t = 30 ** 8
    expect(noteFall(no, t, 100 * MB).falls).toHaveLength(1); expect(roomKey).toMatch(/^fanlife\.life\./)
  })
  it('the loading asks for less than the street, and the street rises after it stands', () => { expect(LOADING).toBeLessThan(CARD.tight); expect(FLOOR).toBeLessThan(LOADING) })
})
