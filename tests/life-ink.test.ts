import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {INK, INK_FROM, INK_PARTS, inkFlag, inkHim, inkKey, inkOn, inkWall, type InkFacts, type InkState} from '@/lib/life/hood/ink'
import {INK_WORDS} from '@/lib/life/hood/ink-words'
import {homesShut} from '@/lib/life/hood/homesShown'
import {VENUES, venuePlan} from '@/lib/life/hood/places/venue'
import {patchOf, SEAT, skinMeshes} from '@/lib/life/rush-render/look/ink'

const F: InkFacts = {crest: '/c.svg', founded: 1923, born: 1980, gate: '5', p: '#c8102e', s: '#ffffff'}
const at = (o: Partial<InkState> = {}): InkState => ({age: 16, money: 20, flags: {}, keeps: [], ...o})

describe('the tattoo room', () => {
  it('opens at sixteen, and the door is shut to a child', () => {
    const life = (age: number) => homesShut({age, flags: {}, mission: null})
    expect(life(INK_FROM - 1).has('tattoo')).toBe(true); expect(life(INK_FROM).has('tattoo')).toBe(false)
    expect(inkHim(at({age: 15}), 'foreR', 'ball', F)).toBeNull()
  })
  it('takes the price once and puts the drawing on him; it stays, and can only be covered', () => {
    const a = inkHim(at(), 'foreR', 'crest', F)!
    expect(a.money).toBe(20 - INK.find(d => d.id === 'crest')!.price); expect(a.flags[inkFlag('foreR')]).toBe('crest')
    expect(inkHim(a, 'foreR', 'crest', F)).toBeNull()
    expect(inkOn(inkHim(a, 'foreR', 'ball', F)!.flags)).toEqual([{at: 'foreR', art: 'ball'}])
    expect(inkHim(at({money: 2}), 'neck', 'ball', F)).toBeNull(); expect(inkHim(at(), 'neck', 'nothing', F)).toBeNull()
  })
  it('draws a thing of his story only for the one who lived it, and no fact that is not known', () => {
    expect(inkHim(at(), 'calfL', 'stub', F)).toBeNull(); expect(inkHim(at({keeps: ['ticket']}), 'calfL', 'stub', F)).not.toBeNull()
    const ids = inkWall('foreL', at(), {...F, crest: null, founded: null, born: null, gate: null}).map(t => t.id)
    for (const id of ['crest', 'founded', 'born', 'gate']) expect(ids).not.toContain(id)
    expect(inkWall('neck', at(), F).some(t => t.round)).toBe(false)
    expect(inkWall('foreR', at(), F).map(t => t.id)).toEqual(inkWall('foreR', at({money: 0, flags: {[inkFlag('foreR')]: 'ball'}}), F).map(t => t.id))
  })
  it('a stencil is only looked at', () => {
    const f = {[inkFlag('foreR')]: 'ball'}
    expect(inkOn(f, {at: 'foreR', art: 'key'})).toEqual([{at: 'foreR', art: 'key', stencil: true}]); expect(f[inkFlag('foreR')]).toBe('ball')
    expect(inkKey(inkOn(f))).not.toBe(inkKey(inkOn(f, {at: 'foreR', art: 'ball'})))
  })
  it('has a room with a way in, and words for every part and every drawing in three languages', () => {
    expect(VENUES.at(-1)).toBe('tattoo'); expect(venuePlan('tattoo', 0, 0, 1).things.length).toBeGreaterThan(1)
    const keys = [...INK_PARTS.map(p => `hood.ink.at.${p}`), ...INK.map(d => `hood.ink.d.${d.id}`)]
    for (const k of keys) expect(INK_WORDS[k], k).toBeTruthy()
    for (const l of ['he', 'el']) { const d = JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>; for (const k of Object.keys(INK_WORDS)) expect(d[k], `${l} ${k}`).toBeTruthy() }
  })
  it('stands on both streets', () => {
    for (const c of ['hapoel-tel-aviv', 'panathinaikos']) expect((JSON.parse(readFileSync(`public/life/city/${c}.json`, 'utf8')) as {rooms: {id: string}[]}).rooms.some(r => r.id === 'tattoo'), c).toBe(true)
  })
})

/** an arm: a tube of skin along x from the elbow to the wrist, weighted to the forearm */
function arm(): {model: THREE.Group; skin: THREE.SkinnedMesh} {
  const g = new THREE.CylinderGeometry(0.04, 0.045, 0.26, 16, 12, true); g.rotateZ(-Math.PI / 2); g.translate(0.13, 0, 0)
  const n = g.getAttribute('position').count; g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from({length: n * 4}, (_, i) => i % 4 ? 0 : 1), 4))
  const a = new THREE.Bone(), b = new THREE.Bone(); a.name = 'lowerarm_l'; b.name = 'hand_l'; b.position.x = 0.26; a.add(b); a.updateMatrixWorld(true)
  const skin = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); skin.name = 'Body'; const model = new THREE.Group(); model.add(a, skin); skin.bind(new THREE.Skeleton([a, b])); return {model, skin}
}
describe('ink on the skin', () => {
  it('is a piece of his own skin, on the seen side of the limb, right way up and moved by the same bones', () => {
    const {model, skin} = arm(); expect(skinMeshes(model, 'foreL')).toEqual([skin])
    const p = patchOf(skin, 'foreL')!, uv = p.getAttribute('uv'), pos = p.getAttribute('position')
    expect(p.index!.count).toBeGreaterThan(30); expect(p.index!.count).toBeLessThan(skin.geometry.index!.count); expect(p.getAttribute('skinWeight').count).toBe(pos.count)
    let up = 0, mid = 0; for (let i = 0; i < pos.count; i++) { if (Math.abs(uv.getX(i) - 0.5) < 0.12 && Math.abs(uv.getY(i) - 0.5) < 0.2) { mid++; expect(pos.getY(i)).toBeGreaterThan(0) } if (uv.getY(i) > 0.9) { up++; expect(pos.getX(i)).toBeLessThan(0.12) } }
    expect(mid).toBeGreaterThan(0); expect(up).toBeGreaterThan(0)
    expect(patchOf(skin, 'calfL')).toBeNull(); expect(Object.keys(SEAT).sort()).toEqual([...INK_PARTS].sort())
  })
})
