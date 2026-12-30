import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {createDaylight} from '@/lib/life/rush-render/look/daylight'
import {setPackedReader} from '@/lib/life/rush-render/look/packed'
import {afterAll, describe, expect, it} from 'vitest'
import {ROAD_FREE, cityGround, createCityKit, setCityPack} from '@/lib/life/rush-render/look/cityKit'

/** LIFE · the houses' pictures obey the phone (review of 23.12.2026: they lived in a shader where nobody cut them) */
afterAll(() => setCityPack(null))
const tex = () => new THREE.DataTexture(new Uint8Array(4), 1, 1)
const names = ['kWallA', 'kWallAn', 'kWallB', 'kWallBn', 'kTrim', 'kTrimN', 'kAo', 'kFar', 'kMask']
const pack = () => ({info: {pieces: {}}, level: () => ({}), tex: Object.fromEntries(names.map(n => [n, tex()])), leaf: tex()})
const wall = {id: 1, a: {x: 0, z: 0}, e: {x: 12, z: 0}, nx: 0, nz: 1, L: 12, h: 12, main: true, side: false, yard: false, open: true}
const kit = (send?: (t: THREE.Texture[]) => Promise<void>) => { const parent = new THREE.Group(), k = createCityKit({parent, lite: true, town: 'tlv', year: 1986, night: false, shadow: false, keep: v => v, send}); k.house([wall] as never, null as never, {} as never); return {k, parent} }
const read = (parent: THREE.Object3D) => { const out = new Set<THREE.Texture>(); parent.traverse(o => { const f = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData.pictures as (() => THREE.Texture[]) | undefined; f?.().forEach(t => out.add(t)) }); return out }

describe('LIFE · the city kit\'s pictures', () => {
  it('go to the card through the stage before a wall reads them, and can be found there after', async () => {
    const p = pack(); setCityPack(async () => p as never); const sent: THREE.Texture[] = [], seen: boolean[] = []
    const {k, parent} = kit(async ts => { seen.push([...read(parent)].some(t => ts.includes(t))); sent.push(...ts) }); await k.finish()
    expect(seen).toEqual([false]); expect(sent).toHaveLength(names.length + 1)
    const found = read(parent); for (const n of names) expect(found.has(p.tex[n]!), n).toBe(true)
  })
  it('a download that failed is asked for again by the next street', async () => {
    let asked = 0; setCityPack(async () => { asked++; if (asked === 1) throw new Error('line'); return pack() as never })
    await kit().k.finish(); await kit().k.finish(); await kit().k.finish(); expect(asked).toBe(2)
  })
  it('a wall he has left lets go of its pieces, and stands the same when he comes back', async () => {
    const geo = new THREE.BoxGeometry(1, 1, 1)
    setCityPack(async () => ({...pack(), level: () => ({kit: geo})}) as never)
    const {k, parent} = kit(); await k.finish()
    const seen = () => { const c = k.counts(), rows: string[] = []; parent.traverse(o => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh && m.name !== 'city-shade') for (let i = 0; i < m.count; i++) rows.push(m.name + [...m.instanceMatrix.array.slice(i * 16, i * 16 + 16)].join()) }); return {c, rows: rows.sort()} }
    k.update({x: 6, z: 5}); const first = seen(); expect(first.rows.length).toBeGreaterThan(3); expect(first.c.pieces).toBeGreaterThan(3)
    k.update({x: 6, z: 400}); const away = seen(); expect(away.rows).toEqual([]); expect(away.c.pieces).toBe(first.c.pieces)
    k.update({x: 6, z: 5}); expect(seen()).toEqual(first)
    // what is kept for a wall far away is how to lay it, not the pieces themselves
    expect(readFileSync('lib/life/rush-render/look/cityKit.ts', 'utf8')).toMatch(/s\.puts = null; s\.box = \[\]/)
  })
  it('nothing waits for the ground\'s picture to say how it repeats: on a phone it comes later', () => {
    const g = globalThis as unknown as Record<string, unknown>, was = g.matchMedia
    try { g.matchMedia = () => ({matches: true}); const m = new THREE.MeshStandardMaterial(); cityGround(m, 'pave', {lite: true, unit: 1, times: [10, 12], keep: v => v}); expect(m.map).toBeNull(); expect(m.customProgramCacheKey()).toContain('pave') } finally { g.matchMedia = was }
    expect(readFileSync('lib/life/rush-render/look/district.ts', 'utf8')).not.toMatch(/\[m\.map!, m\.normalMap!\]/)
  })
  it('the hour paints the phone\'s ground in its own colour whether the picture came before it or after', async () => {
    const g = globalThis as unknown as Record<string, unknown>, was = g.matchMedia, end = (late: boolean) => new Promise<number[]>((ok, no) => {
      let bring = () => {}; const there = new Promise<void>(r => { bring = r })
      setPackedReader(() => ({dispose() {}, async loadAsync(u: string) { if (!u.endsWith('try.ktx2')) await there; return new THREE.CompressedTexture([], 4, 4) }}) as never)
      const m = new THREE.MeshStandardMaterial({color: '#8a8580'}); m.userData.dayGround = true; m.userData.groundGain = 1.2
      cityGround(m, 'pave', {lite: false, unit: 8, tint: '#fff8ec', keep: v => v})
      const scene = new THREE.Scene(); scene.add(new THREE.Mesh(new THREE.PlaneGeometry(), m))
      const L = () => new THREE.DirectionalLight(), day = createDaylight({scene, renderer: {toneMappingExposure: 1}, hemi: new THREE.HemisphereLight(), key: L(), lamps: [], fixed: [], wet: [], grade: {uNight: {value: 0}}, bloom: null, bakeEnv: () => {}, sky: {uniforms: {uC: {value: [new THREE.Color()]}, uBelow: {value: new THREE.Color()}, uSun: {value: new THREE.Vector3()}}}, gate: null} as never); day.scan()
      const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await new Promise(r => setTimeout(r, 5)) }
      void (async () => { if (!late) { bring(); await settle() } day.set(720); if (late) { bring(); await settle(); const mid = m.color.toArray(); day.set(721); day.set(720); m.color.toArray().forEach((v, i) => expect(v).toBeCloseTo(mid[i]!, 2)) } expect(m.map).not.toBeNull(); ok(m.color.toArray()) })().catch(no)
    })
    try { g.matchMedia = () => ({matches: true}); const a = await end(false), b = await end(true); a.forEach((v, i) => expect(b[i]).toBeCloseTo(v, 3)); expect(a[0]).toBeGreaterThan(1.5) } finally { g.matchMedia = was; setPackedReader(null) }
  })
  it('the road is read from the part of its picture with no patch in it, whichever way up the file is', () => {
    // scripts/life/blender/city/tiles.py `ground`: the three patches, x y w h of the tile
    const f = ROAD_FREE, rows = [[f.y, 1], [0, f.y + f.h - 1]] as const
    for (const [px, py, pw, ph] of [[0.08, 0.1, 0.13, 0.62], [0.42, 0.55, 0.5, 0.11], [0.66, 0.08, 0.2, 0.2]] as const) for (const y of [py, 1 - py - ph]) for (const [a, b] of rows)
      expect(px < f.x + f.w && px + pw > f.x && y < b && y + ph > a, `${px} ${y}`).toBe(false)
    expect(readFileSync('scripts/life/blender/city/tiles.py', 'utf8')).toContain('((.08, .1, .13, .62), (.42, .55, .5, .11), (.66, .08, .2, .2))')
  })
})
