import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {beaconNear, capFor, fitTo, markRelief, pictureCap, sendCut, slim} from '@/lib/life/rush-render/look/diet'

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
    expect(c).toMatch(/lite = o\.lite \|\| phone/); expect(c).toMatch(/sendUnder\(scene, cut, t => \{ try \{ stream\.put\(t\)[^\n]+\n[^\n]+stream\.step\(now, 3\) \}\s+renderer\.info\.reset\(\); renderer\.render/)
    expect(c).toMatch(/renderer\.dispose\(\); try \{ renderer\.forceContextLoss\(\)/)
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toMatch(/<Cine key=\{cine\.film\.id\}/)
  })
  it('every picture passes it before it is sent to the card', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/try \{ return stream\.put\(t\) \}/); expect(s).toMatch(/cap: t => capFor\(t, picCap\)/)
  })
  it('a person dressed in the middle of the street is cut before the frame that draws him, and an emptied card forgets what it held', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/cutPeople\(\)\s+\{ const a = performance\.now\(\); composer\.render\(\)/); expect(s).toMatch(/uploaded = new WeakSet\(\); cold\?\.reset\(\); stream\.reset\(\)/)
  })
  it('a card given back after it was taken gets what is in reach, a few a frame, before the street is drawn', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/const again = \(\) => \{[^\n]+forgetCard\(\);[^\n]+resting = true; void comeBack\(\+\+restRun\) \}/); expect(s).toMatch(/cold\?\.look\(performance\.now\(\) \/ 1000\)\n[^\n]+\n\s+for \(let more = true/)
    expect(s).not.toMatch(/for \(const t of streetPictures\(\)\) upload\(t\)/)
  })
  it('the street gives the card back while a film plays over it, and draws nothing until its pictures are up again', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/if \(on\) \{ resting = true; for \(const t of streetPictures\(\)\)[^\n]+t\.dispose\(\); forgetCard\(\)/); expect(s).toMatch(/if \(resting\) return/)
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toMatch(/rest\(inFilm \|\| onMap, onMap\)/); expect(s).toMatch(/applyScale\(\); resting = false/)
  })
  it('a file’s picture is sent small and stays the source: no second copy is held for each one', () => {
    class Img { width = 2048; height = 1024 }
    const made: {width: number; height: number}[] = []
    const g = globalThis as unknown as Record<string, unknown>, was = [g.HTMLImageElement, g.document]
    g.HTMLImageElement = Img; g.document = {createElement: () => { const c = {width: 0, height: 0, getContext: () => ({clearRect() {}, drawImage() {}})}; made.push(c); return c }}
    try {
      const whole = new WeakSet<object>(), sizes: number[][] = []
      for (let i = 0; i < 5; i++) {
        const t = new THREE.Texture(new Img() as never), img = t.source.data
        expect(sendCut(t, 512, whole, () => { const d = t.source.data as {width: number; height: number}; sizes.push([d.width, d.height]) })).toBe(true)
        expect(t.source.data).toBe(img)
      }
      expect(sizes).toEqual(Array(5).fill([512, 256])); expect(made).toHaveLength(1)
      const r = new THREE.Texture(new Img() as never); r.userData.relief = true; sendCut(r, 512, whole, () => { sizes.push([(r.source.data as {width: number}).width]) }); expect(sizes.at(-1)).toEqual([256])
      const t = new THREE.Texture(new Img() as never); whole.add(t.source); expect(sendCut(t, 512, whole, () => undefined)).toBe(false)
    } finally { g.HTMLImageElement = was[0]; g.document = was[1] }
  })
  it('only a person’s relief takes half: baked light, a wall and every colour keep their size', () => {
    const t = new THREE.Texture(); expect(capFor(t, 512)).toBe(512); t.colorSpace = THREE.NoColorSpace; expect(capFor(t, 512)).toBe(512)
    t.userData.relief = true; expect(capFor(t, 512)).toBe(256); expect(capFor(t, 0)).toBe(0)
    const m = (name: string) => { const x = new THREE.MeshStandardMaterial({map: new THREE.Texture(), normalMap: new THREE.Texture(), roughnessMap: new THREE.Texture()}); x.name = name; markRelief(x); return [x.map, x.normalMap, x.roughnessMap].map(v => capFor(v!, 512)) }
    expect(m('coat')).toEqual([512, 256, 256]); expect(m('skin')).toEqual([512, 512, 512])
    expect(readFileSync('lib/life/rush-render/human/kit.ts', 'utf8')).toMatch(/seen\.add\(mat\)\n\s+markRelief\(mat\)\n/)
    for (const f of ['look/roomKit.ts', 'look/shopSet.ts', 'look/cityKit.ts', 'look/field.ts']) expect(readFileSync('lib/life/rush-render/' + f, 'utf8'), f).not.toMatch(/markRelief|userData\.relief/)
  })
  it('the column of light finds him from afar and leaves his face alone near', () => {
    expect([0, 7, 9].map(beaconNear)).toEqual([0, 0, 0]); expect(beaconNear(24)).toBe(1); expect(beaconNear(90)).toBe(1)
    expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toMatch(/\* beaconNear\(Math\.hypot\(sim\.x - bx, sim\.z - target\.z\)\)/)
  })
})
