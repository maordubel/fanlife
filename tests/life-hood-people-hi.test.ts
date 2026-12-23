/**
 * LIFE · the people's high tier (scripts/life/blender/characters, human/kit.ts) and the real bodies beside the lens in the
 * hall (look/standPeople.ts). A desk dresses the player and the people with a name in `<id>-hi.glb`; a phone loads it for the player alone.
 * The high tier must be the same person on the same skeleton: every bone with the same rest, the same morph names, the
 * same node and material names the game looks up, and the skin as a real material (normal, occlusion, roughness, metal 0).
 */
import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync} from 'node:fs'
import {STAND_TIERS, hallShade} from '@/lib/life/rush-render/look/standPeople'

type Node = {name?: string; translation?: number[]; rotation?: number[]; scale?: number[]}
type Doc = {nodes: Node[]; skins: {joints: number[]}[]; meshes: {name: string; extras?: {targetNames?: string[]}}[]; extensionsRequired?: string[]
  materials: {name: string; normalTexture?: unknown; occlusionTexture?: unknown; pbrMetallicRoughness?: {metallicFactor?: number; metallicRoughnessTexture?: unknown}; extras?: {hiSkin?: boolean}}[]}
const glb = (f: string): Doc => { const b = readFileSync(`public/life/assets/${f}`); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) }
const src = (f: string) => readFileSync(f, 'utf8')
const manifest = JSON.parse(src('public/life/assets/manifest.json')) as {hi?: {ids?: string[]}; assets: {id: string}[]; looks: {index: {asset: string}[]}}
const HI = manifest.hi?.ids ?? []
const near = (a: number[] | undefined, b: number[] | undefined, d: number[]) => (a ?? d).every((x, i) => Math.abs(x - (b ?? d)[i]!) < 1e-3)
const sameRot = (a: number[] | undefined, b: number[] | undefined) => near(a, b, [0, 0, 0, 1]) || near(a?.map(x => -x), b, [0, 0, 0, 1])

describe('the high tier', () => {
  it('names bodies and looks the kit ships, and each has its file', () => {
    expect(HI.length).toBeGreaterThan(0)
    const ids = new Set([...manifest.assets.map(a => a.id), ...manifest.looks.index.map(l => l.asset)])
    for (const id of HI) { expect(ids.has(id), id).toBe(true); expect(existsSync(`public/life/assets/cast/${id}-hi.glb`), id).toBe(true) }
  })
  it('is the same person on the same skeleton: bones and their rest, morphs, node and material names', () => {
    for (const id of HI) {
      const a = glb(`cast/${id}.glb`), b = glb(`cast/${id}-hi.glb`)
      const joints = (d: Doc) => new Map(d.skins[0]!.joints.map(i => [d.nodes[i]!.name!, d.nodes[i]!] as const))
      const ja = joints(a), jb = joints(b)
      expect([...jb.keys()].sort(), id).toEqual([...ja.keys()].sort())
      for (const [n, x] of ja) { const y = jb.get(n)!; expect(near(x.translation, y.translation, [0, 0, 0]) && sameRot(x.rotation, y.rotation), `${id} ${n}`).toBe(true) }
      const names = (d: Doc) => new Set(d.nodes.map(n => n.name))
      for (const n of names(a)) expect(names(b).has(n), `${id} node ${n}`).toBe(true)
      for (const m of a.materials) expect(b.materials.some(x => x.name === m.name), `${id} material ${m.name}`).toBe(true)
      const morphs = (d: Doc) => d.meshes.find(m => m.name.endsWith('Head'))?.extras?.targetNames ?? []
      expect(morphs(b), id).toEqual(morphs(a))
      for (const e of b.extensionsRequired ?? []) expect(['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization']).toContain(e)
    }
  })
  it('wears a real skin: normal, occlusion and roughness pictures, no metal', () => {
    for (const id of HI) {
      const s = glb(`cast/${id}-hi.glb`).materials.find(m => m.name === 'skin')!
      expect(s.normalTexture && s.occlusionTexture && s.pbrMetallicRoughness?.metallicRoughnessTexture, id).toBeTruthy()
      expect(s.pbrMetallicRoughness?.metallicFactor ?? 1, id).toBe(0)
    }
  })
  it('a phone asks for it only for the player', () => {
    const human = src('lib/life/rush-render/human/human.ts')
    expect(human).toMatch(/loadLook\(look, !x\.lite \|\| !!h\.o\.hero\)/)
    // his plain body's high tier is a desk's: a phone fetched it and dropped it (review, 23.12.2026)
    expect(human).toMatch(/if \(o\.hero && !x\.lite\) heroHi/); expect(human).not.toMatch(/if \(o\.hero\) heroHi/)
  })
})

describe('the people beside the lens in the hall', () => {
  it('the nearest get the full body, then the light one, and a phone fewer', () => {
    expect(STAND_TIERS.lite.full).toBeLessThan(STAND_TIERS.desk.full)
    // the phone's worst case: full bodies (~31k each) and light ones (~4k), well inside the frame's 600k
    expect(STAND_TIERS.lite.full * 31000 + STAND_TIERS.lite.lod * 4100).toBeLessThan(220000)
  })
  it('are shaded the way the hall shades its own pieces', () => {
    expect(hallShade(0, 1, 0)).toBeCloseTo(0.9, 5)
    expect(hallShade(0, -1, 0)).toBeCloseTo(0.42, 5)
  })
})
