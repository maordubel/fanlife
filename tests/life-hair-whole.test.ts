import {readFileSync} from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {describe, expect, it} from 'vitest'
import {HANG} from '@/lib/life/rush-render/human/hairSwing'
import {groomFor, groomOf, hairBones, phoneGroom} from '@/lib/life/rush-render/human/groom'
import {hairOver} from '@/lib/life/rush-render/human/hairline'
import {portrait} from '@/lib/life/rush-render/human/portrait'
import {parts} from '@/lib/life/rush-render/human/storyLook'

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
  for (const id of ['look-hta-pogi-6-hi', 'look-hero-6-hi', 'look-hta-pogi-12-hi', 'look-hero-15-hi', 'look-father', 'look-hta-rachel', 'look-mother']) it(id, async () => {
    const {under, out} = await bald(id); expect(under).toBeGreaterThan(80); expect(out / under, `${out} of ${under}`).toBeLessThan(0.02)
  }, 60_000)
})

/** The people whose hair is made lock by lock (groom.ts): under it the scalp itself is hair-coloured (hairline.ts), so no skin can show;
 *  what is asked is that the locks stand over it, at every age he has, never inside the head, and that a phone can carry them. */
describe('LIFE · a haircut of locks covers the head it was made for', () => {
  const heads: [string, number][] = [['pogi-6', 0], ['pogi-8', 0], ['pogi-12', 0], ['pogi-15', 0], ['pogi-18', 0], ['pogi-adult', 0], ['pogi-adult', 2], ['kobi', 0], ['kobi', 2], ['kobi', 3], ['rachel', 0], ['rachel', 2], ['rachel', 3], ['amit', 0], ['efi', 0], ['keren', 0], ['kiosk', 0], ['neighbour', 0],
    ['ofir', 0], ['ofir-teen', 0], ['ofir-adult', 0], ['ofir-adult', 2], ['amit-teen', 0], ['amit-adult', 0], ['amit-adult', 2], ['efi-teen', 0], ['efi-adult', 0], ['efi-adult', 2], ['keren-teen', 0], ['keren-adult', 0], ['ilan', 0], ['barry', 0], ['yonatan', 0]]
  for (const [who, era] of heads) it(`${who} · ${era}`, async () => {
    const id = 'look-hta-' + who, g = groomOf(id, era)!, scene = await load(parts[who]?.[0] ?? id); expect(g, id).toBeTruthy()
    scene.updateMatrixWorld(true); portrait(scene, id, new Map(), era > 1, true, null, era); scene.updateMatrixWorld(true)
    for (const cut of [g, phoneGroom(g)]) {
      const made = groomFor(scene, cut)!, again = groomFor(scene, cut)!; expect(made).toBeTruthy()
      expect(Array.from(made.geo.attributes.position!.array.slice(0, 300))).toEqual(Array.from(again.geo.attributes.position!.array.slice(0, 300)))
      const tris = made.geo.index!.count / 3; expect(tris, `${tris} triangles`).toBeLessThanOrEqual(cut === g ? 15000 : 9100)
      const hair = new THREE.SkinnedMesh(made.geo, new THREE.MeshBasicMaterial()); hair.bind(made.head.skeleton, made.head.bindMatrix); hair.matrixWorld.copy(made.head.matrixWorld)
      const locks = still(hair), head = still(made.head), P = head.geometry.attributes.position!, N = head.geometry.attributes.normal!, F = made.head.geometry.getAttribute('faceAt'), ray = new THREE.Raycaster(), a = new THREE.Vector3(), n = new THREE.Vector3(); let scalp = 0, open = 0
      for (let i = 0; i < P.count; i++) { if (F.getY(i) < 1.6 || hairOver(F.getX(i), F.getY(i), F.getZ(i), g.line.high, g.line.temples, g.line.side ?? .2, 1) < .9) continue
        a.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i).normalize(); ray.set(a.addScaledVector(n, -0.004), n); ray.far = 0.14; scalp++; if (!ray.intersectObject(locks).length) open++ }
      expect(scalp).toBeGreaterThan(era > 1 ? 70 : 80) /* a man going back at the temples has less of it to look at */; expect(open / scalp, `${open} of ${scalp} open, ${tris} triangles`).toBeLessThan(g.cut === 'half' || g.cut === 'pony' ? 0.12 : 0.08) // combed back, it has a parting, and the parting is painted hair too
      if (cut !== g) continue
      // and the moment he stops from a run, or turns: the hair has gone as far as it ever goes and the head under it is still not bare
      const own = hairBones(made.head), moved = new THREE.SkinnedMesh(made.geo, new THREE.MeshBasicMaterial()); moved.bind(own.skeleton, made.head.bindMatrix); moved.matrixWorld.copy(made.head.matrixWorld)
      const turn = own.swing.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(), size = own.swing.parent!.getWorldScale(new THREE.Vector3())
      for (const way of [[0, 0, 1], [0, 0, -1], [1, 0, 0]] as const) { own.swing.position.set(way[0], way[1], way[2]).multiplyScalar(HANG.most).applyQuaternion(turn).divide(size); scene.updateMatrixWorld(true); const now = still(moved); let bare = 0, asked = 0
        for (let i = 0; i < P.count; i += 3) { if (F.getY(i) < 1.6 || hairOver(F.getX(i), F.getY(i), F.getZ(i), g.line.high, g.line.temples, g.line.side ?? .2, 1) < .9) continue
          a.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i).normalize(); ray.set(a.addScaledVector(n, -0.004), n); ray.far = 0.2; asked++; if (!ray.intersectObject(now).length) bare++ }
        expect(bare / asked, `${bare} of ${asked} bare, ${way}`).toBeLessThan(0.16) }
      own.swing.removeFromParent()
    }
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
