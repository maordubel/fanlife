import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {PLAIN_PAIR} from '@/lib/life/rush-render/human/dressOutfit'

/** the name of the picture on somebody's shoes, as the loader will give it */
const pair = (file: string): string | undefined => {
  const f = readFileSync(`public/life/assets/cast/${file}.glb`), j = JSON.parse(f.subarray(20, 20 + f.readUInt32LE(12)).toString('utf8'))
  const m = j.materials.find((q: {name: string}) => q.name.endsWith('_shoes')), t = j.textures[m.pbrMetallicRoughness.baseColorTexture.index]
  const src = t.source ?? (Object.values(t.extensions ?? {}) as {source: number}[])[0]?.source
  return t.name || j.images[src!].name
}
describe('nobody in the street is barefoot (seen in Athens, 30.12.2026)', () => {
  it('the kit\'s smooth white pair is known by its picture on the desk\'s file and on the phone\'s, so a real pair is drawn on it', () => {
    for (const id of ['boy', 'girl', 'look-hta-pogi-6', 'look-hta-pogi-8', 'look-hta-pogi-12', 'look-hta-ofir', 'look-hta-kobi']) for (const own of ['', '-m']) expect(pair(id + own), id + own).toBe(PLAIN_PAIR)
  })
})
