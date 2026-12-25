import {readFileSync} from 'node:fs'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import * as THREE from 'three'
import {dropMips, packedCap, thinPacked} from '@/lib/life/rush-render/look/diet'
import {painted} from '@/lib/life/rush-render/look/painted'

type Cv = {width: number; height: number; getContext: () => object}
let made: Cv[] = []
const g = globalThis as unknown as Record<string, unknown>, was = g.document
beforeEach(() => { vi.useFakeTimers(); made = []; g.document = {createElement: () => { const c: Cv = {width: 0, height: 0, getContext: () => ({})}; made.push(c); return c }} })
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
  it('the rooms’ rugs, pictures and windows and the places’ signs and doors all are, and none keeps a canvas', () => {
    for (const f of ['rug', 'wallArt', 'doorLeaf', 'placeDoor', 'placeSign']) { const s = readFileSync(`lib/life/rush-render/look/${f}.ts`, 'utf8'); expect(s, f).toMatch(/painted\(/); expect(s, f).not.toMatch(/createElement\('canvas'\)/) }
  })
})

describe('the softest rung keeps small packed pictures from the moment they are read', () => {
  const pack = (srgb: boolean) => { const mips = [1024, 512, 256, 128].map(n => ({width: n, height: n, data: new Uint8Array(4)})), t = new THREE.CompressedTexture(mips as never, 1024, 1024); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }
  it('512 for colour and for a face’s skin, 256 for relief', () => {
    expect(packedCap(pack(true))).toBe(512); expect(packedCap(pack(false))).toBe(256); expect(packedCap(pack(false), 'Skin_Boy')).toBe(512)
    const m = new THREE.MeshStandardMaterial({map: pack(true), normalMap: pack(false)}), o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.BufferGeometry(), m)); thinPacked(o)
    expect([m.map!.mipmaps!.length, m.normalMap!.mipmaps!.length]).toEqual([3, 2]); expect(m.map!.image.width).toBe(512); expect(dropMips(m.map as THREE.CompressedTexture, 512)).toBe(false)
  })
  it('only there', () => { expect(readFileSync('lib/life/rush-render/look/packed.ts', 'utf8')).toMatch(/if \(gpuHurt\(\)\) thinPacked\(m\.scene\)/) })
})

it('the street is not blurred under the map, which covers it whole', () => {
  expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toMatch(/screen === 'map' \? 'off'/)
  expect(readFileSync('components/clubs/life/hood/hood.module.css', 'utf8')).toMatch(/\[data-look='off'\] \{ visibility: hidden/)
})
