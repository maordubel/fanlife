import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {fitTo, pictureCap, slim} from '@/lib/life/rush-render/look/diet'

describe('how large a picture may be on a phone', () => {
  it('a phone holds its pictures to its rung; a desk keeps them whole', () => {
    expect(pictureCap(true, false)).toBe(512); expect(pictureCap(true, true)).toBe(256); expect(pictureCap(false, false)).toBe(0); expect(pictureCap(false, true)).toBe(0)
  })
  it('a larger picture keeps its shape, a smaller one is left alone', () => {
    expect(fitTo(2048, 1024, 512)).toEqual({width: 512, height: 256}); expect(fitTo(4096, 2, 512)).toEqual({width: 512, height: 1})
    expect(fitTo(512, 512, 512)).toBeNull(); expect(fitTo(0, 0, 512)).toBeNull(); expect(fitTo(2048, 2048, NaN)).toBeNull()
  })
  it('a picture the game paints or computes is never touched', () => {
    const t = new THREE.DataTexture(new Uint8Array(4 * 1024 * 2), 1024, 2), was = t.image
    expect(slim(t, 512)).toBe(false); expect(t.image).toBe(was)
  })
  it('the film over the city is the light one on a phone, cut before it is drawn, and gives its card back when it ends', () => {
    const c = readFileSync('lib/life/rush-render/cine/cine.ts', 'utf8')
    expect(c).toMatch(/lite = o\.lite \|\| phone/); expect(c).toMatch(/slimUnder\(scene, picCap, cut\)\s+renderer\.info\.reset\(\); renderer\.render/)
    expect(c).toMatch(/renderer\.dispose\(\); try \{ renderer\.forceContextLoss\(\)/)
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toMatch(/<Cine key=\{cine\.film\.id\}/)
  })
  it('every picture passes it before it is sent to the card', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/else slim\(t, picCap\) \}\s+try \{ renderer\.initTexture\(t\)/)
  })
})
