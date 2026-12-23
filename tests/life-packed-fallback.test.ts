import {afterEach, describe, expect, it, vi} from 'vitest'
import * as THREE from 'three'
import type {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {HELPER, loadForDevice, packedPicture, QUIET_MS, setPackedReader, whole} from '@/lib/life/rush-render/look/packed'
import {dropMips, sendCut} from '@/lib/life/rush-render/look/diet'

/** LIFE · a phone whose picture helper did not arrive draws the desk's files, never a grey street (review of 23.12.2026) */
afterEach(() => setPackedReader(null))
const picture = () => new THREE.CompressedTexture([{data: new Uint8Array(1), width: 4, height: 4}] as never, 4, 4)
const model = (full: boolean) => {
  const m = new THREE.MeshStandardMaterial({map: full ? new THREE.Texture() : null}), scene = new THREE.Group(); scene.add(new THREE.Mesh(new THREE.BufferGeometry(), m))
  return {scene, parser: {json: {materials: [{pbrMetallicRoughness: {baseColorTexture: {index: 0}}}]}, associations: new Map([[m, {materials: 0}]])}}
}
const files = (packedIsWhole: boolean) => { const asked: string[] = []; const l = {setKTX2Loader() { return l }, async loadAsync(u: string) { asked.push(u); return model(u.endsWith('-m.glb') ? packedIsWhole : true) }}; return {asked, l: l as unknown as GLTFLoader} }
const reader = (ok: () => boolean) => { const n = {made: 0, asked: [] as string[]}; setPackedReader(() => { n.made++; return {dispose() {}, async loadAsync(u: string) { n.asked.push(u); if (!ok()) throw new Error('lost'); return picture()} } as never }); return n }

describe('LIFE · the packed pictures and their way back', () => {
  it('a phone takes its packed copy, a desk never asks for the helper', async () => {
    const n = reader(() => true), a = files(true); await loadForDevice(a.l, '/x/man.glb', true); expect(a.asked).toEqual(['/x/man-m.glb']); expect(n.asked[0]).toBe(HELPER + 'try.ktx2')
    const m = reader(() => true), b = files(true); await loadForDevice(b.l, '/x/man.glb', false); expect(b.asked).toEqual(['/x/man.glb']); expect(m.made).toBe(0)
  })
  it('a helper that failed once is asked for again with a new reader; failed twice, the desk\'s file is drawn', async () => {
    let k = 0; const n = reader(() => ++k > 1), a = files(true); await loadForDevice(a.l, '/x/man.glb', true); expect(n.made).toBe(2); expect(a.asked).toEqual(['/x/man-m.glb'])
    reader(() => false); const b = files(true); await loadForDevice(b.l, '/x/man.glb', true); expect(b.asked).toEqual(['/x/man.glb'])
    await expect(packedPicture('/x/wall.ktx2')).rejects.toThrow()
  })
  it('the helper gives its workers back when nothing has been read for a while, and comes again when asked', async () => {
    vi.useFakeTimers(); try {
      let gone = 0, made = 0; setPackedReader(() => { made++; return {dispose() { gone++ }, async loadAsync() { return picture() }} as never })
      await loadForDevice(files(true).l, '/x/a.glb', true); await packedPicture('/x/w.ktx2'); expect([made, gone]).toEqual([1, 0])
      await vi.advanceTimersByTimeAsync(QUIET_MS + 1); expect(gone).toBe(1)
      await loadForDevice(files(true).l, '/x/b.glb', true); expect([made, gone]).toEqual([2, 1])
    } finally { vi.useRealTimers() }
  })
  it('a model that came without its colour is not taken', async () => {
    reader(() => true); const a = files(false), g = await loadForDevice(a.l, '/x/man.glb', true); expect(a.asked).toEqual(['/x/man-m.glb', '/x/man.glb']); expect(whole(g)).toBe(true); expect(whole(model(false) as never)).toBe(false)
  })
  it('the spare rung still makes a packed picture lighter; the ordinary phone leaves it whole', () => {
    const t = () => new THREE.CompressedTexture([1024, 512, 256, 128].map(s => ({data: new Uint8Array(1), width: s, height: s})) as never, 1024, 1024)
    const a = t(); sendCut(a, 512, new WeakSet(), () => {}); expect(a.mipmaps![0]!.width).toBe(1024)
    const b = t(); sendCut(b, 256, new WeakSet(), () => {}); expect(b.mipmaps![0]!.width).toBe(512); expect(b.image.width).toBe(512)
    expect(dropMips(t(), 4096)).toBe(false)
  })
})
