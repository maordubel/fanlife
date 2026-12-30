import {createHash} from 'node:crypto'
import {readdirSync, readFileSync, statSync} from 'node:fs'
import * as THREE from 'three'
import {afterEach, describe, expect, it} from 'vitest'
import manifest from '@/public/life/pets/manifest.json'
import {homePlan} from '@/lib/life/hood/places/home'
import {dogBed} from '@/lib/life/hood/pets'
import {CAT_CLIPS, DOG_CLIPS, LAB_CLIPS, PET_FILES, newPlay, playPet, setPetLoader, standPet, type PetSource} from '@/lib/life/rush-render/look/petBody'
import {dressPets} from '@/lib/life/rush-render/look/pets'

const DIR = 'public/life/pets/', files = manifest.animals.flatMap(a => a.files.map(f => ({...f, id: a.id})))
const keep = <T,>(x: T) => x
/** a small animal with every clip and shape, so the player can be tried without a browser */
function fake(names: readonly string[]): PetSource {
  const bone = new THREE.Bone(); bone.name = 'root'
  const g = new THREE.BoxGeometry(0.3, 0.5, 0.8), n = g.attributes.position!.count
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({length: n}, () => [1, 0, 0, 0]).flat(), 4))
  g.morphAttributes.position = ['folded', 'shut', 'yawn', 'seated'].map(() => new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3))
  const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); m.add(bone); m.bind(new THREE.Skeleton([bone])); m.morphTargetDictionary = {folded: 0, shut: 1, yawn: 2, seated: 3}; m.morphTargetInfluences = [0, 0, 0, 0]
  const scene = new THREE.Group(); scene.add(m)
  return {scene, clips: names.map(c => new THREE.AnimationClip(c, 1.4, [new THREE.QuaternionKeyframeTrack('root.quaternion', [0, 1.4], [0, 0, 0, 1, 0, 0, 0, 1])]))}
}
afterEach(() => setPetLoader(null))

describe('the family’s dog and cat, the files', () => {
  it('are the ones the game asks for, as the manifest says, light enough for a phone', () => {
    expect(readdirSync(DIR).filter(f => f.endsWith('.glb')).sort()).toEqual(PET_FILES.flatMap(f => [f + '.glb', f + '-m.glb']).sort())
    for (const f of files) {
      const b = readFileSync(DIR + f.file); expect(createHash('sha256').update(b).digest('hex'), f.file).toBe(f.sha256)
      const far = f.file.includes('-lod1'), full = files.find(o => o.id === f.id && !o.file.includes('-lod1'))!
      expect(f.triangles, f.file).toBeLessThanOrEqual(far ? full.triangles / 4 : 20_000); expect(f.texture).toBeLessThanOrEqual(far ? 512 : 1024)
      expect(statSync(DIR + f.file).size, f.file).toBeLessThan(far ? 260_000 : 700_000)
    }
  })
  it('carry every movement and shape the game plays', () => {
    for (const f of files) { expect([...f.clips].sort(), f.file).toEqual([...(f.id === 'dubel' ? DOG_CLIPS : f.id === 'shahor' ? LAB_CLIPS : CAT_CLIPS)].sort()); if (f.id === 'dubel') expect(f.shapes).toEqual(['folded', 'shut', 'yawn', 'seated']) }
  })
  it('credit both bases by author, licence and address, and hold nothing of the workshop', () => {
    const page = readFileSync('app/credits/page.tsx', 'utf8'), register = readFileSync('docs/fanlife/import-register.md', 'utf8'), prov = readFileSync('content/manual/asset-provenance.json', 'utf8')
    expect(page).toContain('public/life/pets/manifest.json')
    for (const {base} of manifest.animals) { expect(base.licence).toBe('CC-BY-4.0'); expect(base.originalSha256).toMatch(/^[0-9a-f]{64}$/); expect(register).toContain(base.author); expect(prov).toContain(base.url.replace('https://', '')) }
    for (const f of files) { const b = readFileSync(DIR + f.file), json = b.subarray(20, 20 + b.readUInt32LE(12)).toString(); expect(json, f.file).not.toMatch(/\/(tmp|home|Users)\/|\.jpe?g|photo|whatsapp/i) }
  })
})

describe('the player of their clips', () => {
  it('lies down and gets up through the clip between, the lying shape with it', () => {
    const b = standPet(fake(DOG_CLIPS), keep)!, p = newPlay('idle'), run = (want: string, s: number) => { for (let i = 0; i < s * 30; i++) playPet(b, p, 'dog', want, 0, 1 / 30) }
    run('idle', 1); expect(b.mesh.morphTargetInfluences![0]).toBe(0)
    playPet(b, p, 'dog', 'lying', 0, 1 / 30); expect(p.now).toBe('lie-down')
    run('lying', 3); expect(p.now).toBe('lying'); expect(b.mesh.morphTargetInfluences![0]).toBeCloseTo(1, 2)
    playPet(b, p, 'dog', 'trot', 0, 1 / 30); expect(p.now).toBe('lie-down')
    run('trot', 2); expect(p.now).toBe('trot'); expect(b.mesh.morphTargetInfluences![0]).toBeCloseTo(0, 2)
  })
  it('sits with the thigh of a sitting dog', () => {
    const b = standPet(fake(DOG_CLIPS), keep)!, p = newPlay('idle'); for (let i = 0; i < 60; i++) playPet(b, p, 'dog', 'sit', 0, 1 / 30); expect(b.mesh.morphTargetInfluences![3]).toBeCloseTo(1, 1); for (let i = 0; i < 60; i++) playPet(b, p, 'dog', 'walk', 0, 1 / 30); expect(b.mesh.morphTargetInfluences![3]).toBeCloseTo(0, 1)
  })
  it('turns the gait by the ground, not by the clock', () => {
    const b = standPet(fake(DOG_CLIPS), keep)!, p = newPlay('idle')
    playPet(b, p, 'dog', 'trot', 0.45, 1 / 30); expect(p.phase).toBeCloseTo(0.5); playPet(b, p, 'dog', 'trot', 0, 1); expect(p.phase).toBeCloseTo(0.5)
  })
})

describe('in the flat', () => {
  const plan = homePlan({x: -6, z: -40}, 6)
  const flat = () => { const room = new THREE.Group(), r = plan.rooms.living, floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.1, 30)); floor.position.set(r.x0, plan.y - 0.05, r.z0); room.add(floor); room.updateMatrixWorld(true); return room }
  it('asks for nothing until the hero is near, keeps the drawn animal until the real one is on the screen', async () => {
    const asked: string[] = []; setPetLoader(async id => { asked.push(id); return fake(id.startsWith('dubel') ? DOG_CLIPS : CAT_CLIPS) })
    const room = flat(), d = dressPets({parent: room, plan, keep}); d.update({x: plan.door.x + 60, z: plan.door.z + 60}, 1 / 30, 1); expect(asked).toEqual([])
    const bed = dogBed(plan), hero = {x: bed.x + 1.5, z: bed.z}; d.update(hero, 1 / 30, 1.1); await new Promise(r => setTimeout(r, 0))
    expect(asked).toEqual(['dubel-lod1', 'tul-lod1', 'dubel', 'tul'])
    const slot = room.getObjectByName('pet-dubel')!, drawn = slot.children[0]!; expect(slot.children.length).toBeGreaterThan(1); expect(drawn.visible).toBe(true)
    slot.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o.onBeforeRender as () => void)() }); expect(drawn.visible).toBe(false)
  })
  it('stays drawn when no file comes, and stands on the floor', async () => {
    setPetLoader(async () => null)
    const room = flat(), d = dressPets({parent: room, plan, keep}), hero = {x: plan.wallX - 1.4, z: plan.door.z}
    for (let i = 0; i < 400; i++) d.update(hero, 1 / 30, 1 + i / 30)
    await new Promise(r => setTimeout(r, 0)); const slot = room.getObjectByName('pet-dubel')!
    expect(slot.children[0]!.visible).toBe(true); expect(d.dog().mode).toBe('sit'); expect(slot.position.y).toBeCloseTo(plan.y, 2)
  })
})
