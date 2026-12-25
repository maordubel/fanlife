import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {bodyFor, readLists, TERRACE_TIERS, terraceCast} from '@/lib/life/rush-render/look/terracePeople'
import {warmUpMen} from '@/lib/life/rush-render/look/pitchBodies'

/** the people of the steps and the men on the grass (look/terracePeople.ts, look/pitchBodies.ts) */
describe('the terrace is made of people', () => {
  const file = readFileSync('public/life/assets/cast/terrace-2.bin'), lists = readLists(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)!
  it('has four lighter shapes for every body of every decade, each lighter than the last', () => {
    for (const id of [...terraceCast(1985), ...terraceCast(2005), ...terraceCast(2024), 'teen' as const]) {
      const l = lists.get(id)!; expect(l, id).toHaveLength(4)
      l.forEach(x => expect(x.length % 3).toBe(0))
      expect(l[0]!.length / 3).toBeLessThanOrEqual(1500); expect(l[1]!.length / 3).toBeLessThanOrEqual(660); expect(l[2]!.length / 3).toBeLessThanOrEqual(260); expect(l[3]!.length / 3).toBeLessThanOrEqual(150)
    }
  })
  it('a full end of eight hundred weighs under 240 thousand triangles on a phone', () => {
    for (const year of [1985, 2005, 2024]) {
      const cast = terraceCast(year).map(id => [4700, ...lists.get(id)!.map(l => l.length / 3)]), tiers = TERRACE_TIERS.lite; let sum = 0
      for (let i = 0; i < 800; i++) { let k = 0, at = i; while (k < tiers.length && at >= tiers[k]!) at -= tiers[k++]!; sum += cast[bodyFor({tall: 1, phase: (i * 0.618) % 1}, i)]![k]! }
      expect(sum, String(year)).toBeLessThan(240_000)
    }
  })
  it('names only vertices its body has', () => {
    for (const [id, l] of lists) { const b = readFileSync(`public/life/assets/cast/${id}-lod1.glb`), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), n = j.accessors[j.meshes[0].primitives[0].attributes.POSITION].count
      for (const x of l) expect(x.reduce((a, v) => Math.max(a, v), 0), id).toBeLessThan(n) }
  })
  it('dresses them for their decade, and a short one is a teenager', () => {
    expect(terraceCast(1985)[0]).toBe('look-fan-man-80s'); expect(terraceCast(2005)[0]).toBe('look-fan-man-00s'); expect(terraceCast(2024)[0]).toBe('look-fan-man-20s')
    expect(bodyFor({tall: 0.7, phase: 0.3}, 4)).toBe(3)
    const all = new Set(Array.from({length: 60}, (_, i) => bodyFor({tall: 1, phase: i / 60}, i))); expect([...all].sort()).toEqual([0, 1, 2, 3, 4])
  })
  it('eighteen men warm up, nine a side, and the same moment is always the same picture', () => {
    const a = warmUpMen(0, -60, 12.5); expect(a).toHaveLength(18); expect(a.filter(m => m.side === 0)).toHaveLength(9); expect(warmUpMen(0, -60, 12.5)).toEqual(a)
  })
})
