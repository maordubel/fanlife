import {readFileSync} from 'node:fs'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import * as THREE from 'three'
import {painted} from '@/lib/life/rush-render/look/painted'
import {sendAt} from '@/lib/life/rush-render/look/diet'
import {CARD, pictureStream} from '@/lib/life/rush-render/look/stream'

type Cv = {width: number; height: number; getContext: () => object}
let made: Cv[] = []
const g = globalThis as unknown as Record<string, unknown>, was = g.document
beforeEach(() => { vi.useFakeTimers(); made = []; g.document = {createElement: () => { const c: Cv = {width: 0, height: 0, getContext: () => ({drawImage: () => undefined})}; made.push(c); return c }} })
afterEach(() => { vi.useRealTimers(); g.document = was })
const up = (t: THREE.Texture) => { const d = t.image as Cv, size = [d.width, d.height]; (t.onUpdate as ((x: THREE.Texture) => void) | null)?.(t); return size }

describe('a picture the game paints is made when it is seen', () => {
  it('nothing is painted or held until it is sent, and nothing is held after', () => {
    let n = 0; const t = painted(768, 512, () => { n++ })
    expect(made).toHaveLength(0); expect(t.version).toBeGreaterThan(0)
    expect(up(t)).toEqual([768, 512]); expect(n).toBe(1); expect([made[0]!.width, made[0]!.height]).toEqual([0, 0])
  })
  it('one the card put down is painted again, whole', () => {
    let n = 0; const t = painted(64, 32, () => { n++ }); up(t); t.dispose()
    expect(up(t)).toEqual([64, 32]); expect(n).toBe(2)
  })
  it('one painted for somebody who did not send it is let go by itself', () => {
    const t = painted(64, 32, () => undefined); void t.image; void t.image; expect(made).toHaveLength(1)
    vi.advanceTimersByTime(3100); expect(made[0]!.width).toBe(0); expect(up(t)).toEqual([64, 32])
  })
  it('to weigh it is not to paint it, and seen from afar it goes up small (26.12.2026)', () => {
    let n = 0; const t = painted(1024, 256, () => { n++ }); expect(t.userData.size).toEqual([1024, 256])
    const card = new Map<THREE.Texture, number>(), sent = (x: THREE.Texture) => { const c = x.image as HTMLCanvasElement; card.set(x, c.width) }
    const s = pictureStream({onCard: x => card.has(x), init: sent, initAt: (x, side) => sendAt(x, side, () => sent(x)), cap: () => 0, ceiling: CARD.phone})
    s.ask(t, 100, 500); for (let i = 0; i < 5; i++) { s.plan(i); s.stats() }
    expect(n).toBe(0)
    s.put(t); expect(card.get(t)).toBe(128); expect(n).toBe(1)
    t.addEventListener('dispose', () => card.delete(t))
    for (let i = 0; i < 4; i++) { s.ask(t, 2000, 4); s.plan(10 + i); s.step(10 + i) }
    expect(card.get(t)).toBe(1024)
  })
  it('the rooms’ rugs, pictures and windows and the places’ signs and doors all are, and none keeps a canvas', () => {
    for (const f of ['rug', 'wallArt', 'doorLeaf', 'placeDoor', 'placeSign']) { const s = readFileSync(`lib/life/rush-render/look/${f}.ts`, 'utf8'); expect(s, f).toMatch(/painted\(/); expect(s, f).not.toMatch(/createElement\('canvas'\)/) }
  })
})
