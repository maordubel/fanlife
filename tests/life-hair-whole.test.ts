import {readFileSync} from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {describe, expect, it} from 'vitest'
import {portrait} from '@/lib/life/rush-render/human/portrait'

/** LIFE · no skin through the hair (seen in frames, 23.12.2026: bald patches on the player's crown and on Dad's). The body is
 *  loaded and his hair cut to him as the game does it, then every point of the scalp looks out along its own direction:
 *  hair it is under must be in front of it, by a real margin. */
async function load(id: string) {
  const b = readFileSync(path.resolve('public/life/assets/cast', id + '.glb')), n = b.readUInt32LE(12), doc = JSON.parse(b.subarray(20, 20 + n).toString()) as Record<string, unknown> & {materials?: {name: string}[]; extensionsRequired?: string[]; extensionsUsed?: string[]}
  // (the shapes alone: node has no pictures)
  delete doc.images; delete doc.textures; delete doc.samplers; doc.materials = (doc.materials ?? []).map(m => ({name: m.name}))
  for (const k of ['extensionsRequired', 'extensionsUsed'] as const) doc[k] = (doc[k] ?? []).filter(e => /meshopt|quantization/.test(e))
  let js = Buffer.from(JSON.stringify(doc)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)])
  const rest = b.subarray(20 + n), head = Buffer.alloc(20); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + js.length + rest.length, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16)
  const all = Buffer.concat([head, js, rest]), l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder)
  return (await l.parseAsync(all.buffer.slice(all.byteOffset, all.byteOffset + all.length) as ArrayBuffer, '')).scene
}
/** a skinned part as it stands, in metres, as a plain mesh to look at */
function still(m: THREE.SkinnedMesh) {
  const p = new Float32Array(m.geometry.attributes.position!.count * 3), v = new THREE.Vector3()
  for (let i = 0; i < p.length / 3; i++) m.localToWorld(m.getVertexPosition(i, v)).toArray(p, i * 3)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(m.geometry.index); g.computeVertexNormals()
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({side: THREE.DoubleSide}))
}
/** the share of the scalp under hair that stands in front of it */
export async function bald(id: string) {
  const scene = await load(id); scene.updateMatrixWorld(true); portrait(scene, id.replace(/-hi$/, ''), new Map(), false, true); scene.updateMatrixWorld(true)
  const hair = still(scene.getObjectByName('Hair') as THREE.SkinnedMesh), headO = scene.getObjectByName('Head')!, head = still(headO as THREE.SkinnedMesh), eye = scene.getObjectByName('eye_l')!.getWorldPosition(new THREE.Vector3()), brow = eye.y + 0.05
  const P = head.geometry.attributes.position!, N = head.geometry.attributes.normal!, ray = new THREE.Raycaster(), a = new THREE.Vector3(), n = new THREE.Vector3(); let under = 0, out = 0
  for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i); if (a.y < (a.z < eye.z - 0.11 ? brow - 0.12 : brow)) continue; n.fromBufferAttribute(N, i).normalize()
    ray.set(a.clone().addScaledVector(n, -0.03), n); ray.far = 0.08; const hits = ray.intersectObject(hair); if (!hits.length) continue
    under++; if (hits[hits.length - 1]!.distance - 0.03 < 0.001) out++ }
  return {under, out}
}
describe('LIFE · no skin through the hair', () => {
  for (const id of ['look-hta-pogi-6-hi', 'look-hero-6-hi', 'look-hta-pogi-12-hi', 'look-hero-15-hi', 'look-hta-kobi', 'look-father', 'look-hta-rachel', 'look-mother']) it(id, async () => {
    const {under, out} = await bald(id); expect(under).toBeGreaterThan(80); expect(out / under, `${out} of ${under}`).toBeLessThan(0.02)
  }, 60_000)
})

/** the shoe points inside a trouser leg that come out through it as the ankle works (seen in frames, 23.12.2026) */
export async function throughTrousers(id: string) {
  const scene = await load(id); scene.updateMatrixWorld(true); const part = (n: string) => { const l: THREE.SkinnedMesh[] = []; scene.getObjectByName(n)!.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) l.push(o as THREE.SkinnedMesh) }); return l }, shoes = part('Shoes'), clothes = part('Clothes')
  const v = new THREE.Vector3(), at = (l: THREE.SkinnedMesh[]) => l.flatMap(m => Array.from({length: m.geometry.attributes.position!.count}, (_, i) => m.localToWorld(m.getVertexPosition(i, v)).clone()))
  const rest = at(shoes), legs = at(clothes).filter(p => p.y < 0.3); let out = 0, asked = 0
  for (const [side, bone] of [[1, 'foot_l'], [-1, 'foot_r']] as const) {
    const foot = scene.getObjectByName(bone)!, hem = Math.min(...legs.filter(p => p.x * side > 0).map(p => p.y)), up = rest.map((p, i) => ({p, i})).filter(q => q.p.x * side > 0 && q.p.y > hem + 0.015)
    if (!Number.isFinite(hem)) continue
    const was = foot.quaternion.clone()
    for (const bend of [-0.45, 0, 0.45]) { foot.quaternion.copy(was).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), bend)); scene.updateMatrixWorld(true)
      const cloth = clothes.map(still), now = at(shoes), c = up.reduce((a, q) => a.add(now[q.i]!), new THREE.Vector3()).divideScalar(Math.max(1, up.length)), ray = new THREE.Raycaster()
      for (const q of up) { const p = now[q.i]!, d = new THREE.Vector3(p.x - c.x, 0, p.z - c.z), r = d.length(); if (r < 1e-4) continue; asked++; ray.set(new THREE.Vector3(c.x, p.y, c.z), d.divideScalar(r)); ray.far = 0.2; const hit = ray.intersectObjects(cloth)[0]; if (hit && hit.distance < r - 0.0005) out++ } }
    foot.quaternion.copy(was); scene.updateMatrixWorld(true) }
  return {asked, out}
}
describe('LIFE · no shoe through the trousers', () => {
  for (const id of ['look-hta-pogi-6-hi', 'look-hero-6-hi', 'look-hta-pogi-12-hi', 'look-hta-kobi', 'look-father']) it(id, async () => {
    const {asked, out} = await throughTrousers(id); expect(asked).toBeGreaterThan(200); expect(out / asked, `${out} of ${asked}`).toBeLessThan(0.02)
  }, 60_000)
})

describe('LIFE · an apron hangs from the back', () => {
  for (const id of ['look-hta-kiosk', 'look-kiosk']) it(`${id}: no point of it follows an arm`, async () => {
    const scene = await load(id), a = scene.getObjectByName('Look_apron') as THREE.SkinnedMesh, J = a.geometry.attributes.skinIndex!, W = a.geometry.attributes.skinWeight!; let arms = 0
    for (let i = 0; i < J.count; i++) for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0.01 && /^(clavicle|upperarm|lowerarm|hand)/.test(a.skeleton.bones[J.getComponent(i, k)]!.name)) arms++
    expect(arms).toBe(0)
  })
})

/** between the points too: a single face of the nape stood 0.4 mm out of the player's hair, the first thing the opening shows */
describe('LIFE · the back of the player\'s head, as the lens behind him sees it', () => {
  it('is hair all over', async () => {
    const scene = await load('look-hta-pogi-6-hi'); scene.updateMatrixWorld(true); portrait(scene, 'look-hta-pogi-6', new Map(), false, true); scene.updateMatrixWorld(true)
    const hair = still(scene.getObjectByName('Hair') as THREE.SkinnedMesh), head = still(scene.getObjectByName('Head') as THREE.SkinnedMesh), eye = scene.getObjectByName('eye_l')!.getWorldPosition(new THREE.Vector3()), ray = new THREE.Raycaster(); let near = 9
    for (let x = -0.03; x <= 0.03; x += 0.001) for (let y = -0.05; y <= 0.07; y += 0.0025) { const o = new THREE.Vector3(x, eye.y + 0.3 + y, eye.z - 2); ray.set(o, new THREE.Vector3(x, eye.y + y, eye.z - 0.1).sub(o).normalize())
      const skin = ray.intersectObject(head)[0]; if (skin) near = Math.min(near, skin.distance - (ray.intersectObject(hair)[0]?.distance ?? 99)) }
    expect(near).toBeGreaterThan(0.0005)
  }, 90_000)
})
