import {READY} from '@/lib/life/hood/ready'
import {readFileSync, existsSync} from 'node:fs'
import {describe, expect, it} from 'vitest'

// this file judges the new places themselves, shown or not (lib/life/hood/ready.ts)
READY.home = READY.shop = true

/** the packed Blender sets (scripts/life/blender/rooms/shop_pack.py → public/life/blender/rooms): every group the game
 *  lays baked maps on carries the bake's UVs, or the set draws black (frames run 51072705378) */
const ROOT = 'public/life/blender/rooms/'
const SETS = {'shop-fanlife': ['shell', 'fixtures', 'goods'], 'home-flat': ['shell', 'furniture', 'dressing']} as const
/** groups that take only the bake's light (the flat's floor: the tiled terrazzo is laid over it in game, shopSet.ts) */
const LIGHT_ONLY = {'shop-fanlife': [], 'home-flat': ['floor']} as Record<string, string[]>

function gltfJson(file: string): {meshes: {primitives: {attributes: Record<string, number>; material?: number}[]}[]; materials: {name: string}[]} {
  const b = readFileSync(file), n = b.readUInt32LE(12)
  return JSON.parse(b.subarray(20, 20 + n).toString('utf8'))
}

describe('LIFE · the baked sets are packed whole', () => {
  for (const [tag, groups] of Object.entries(SETS)) for (const lod of [0, 1]) {
    const file = `${ROOT}${tag}-lod${lod}.glb`
    it(`${tag} lod${lod}: each baked group has UVs and all its maps`, () => {
      expect(existsSync(file), file).toBe(true)
      const j = gltfJson(file), seen = new Set<string>()
      for (const m of j.meshes) for (const p of m.primitives) {
        const name = j.materials[p.material ?? -1]?.name.replace(`${tag}.`, '') ?? ''
        if (![...groups, ...LIGHT_ONLY[tag]!].includes(name)) continue
        seen.add(name)
        expect(Object.keys(p.attributes), `${tag}.${name}`).toContain('TEXCOORD_0')
      }
      expect([...seen].sort()).toEqual([...groups, ...LIGHT_ONLY[tag]!].sort())
      for (const g of groups) for (const map of ['albedo', 'light', 'normal', 'rough']) for (const px of [1024, 512]) expect(existsSync(`${ROOT}${tag}-${g}-${map}-${px}.webp`), `${g} ${map} ${px}`).toBe(true)
      for (const g of LIGHT_ONLY[tag]!) for (const px of [1024, 512]) expect(existsSync(`${ROOT}${tag}-${g}-light-${px}.webp`), `${g} light ${px}`).toBe(true)
    })
  }
})
