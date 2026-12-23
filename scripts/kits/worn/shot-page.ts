/** The page `shots.mjs` drives: the man's jersey on nobody, front on, in a studio's light. Not part of the site. */
import * as THREE from 'three'
import {fitPiece, loadJersey} from '../../../lib/life/rush-render/human/jersey'
import {knit} from '../../../lib/life/rush-render/human/finish'
import {createCloths} from '../../../lib/kit/worn/cloth'
import type {Neck, WornKit} from '../../../lib/kit/worn/record'

const W = 720, H = 635
const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); renderer.setPixelRatio(2); renderer.setSize(W, H, false); renderer.setClearColor(0, 0)
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight('#ffffff', '#b9b4ae', 2.1), key = new THREE.DirectionalLight('#fff6ea', 1.55), rim = new THREE.DirectionalLight('#dfe9ff', 0.45)
key.position.set(-1.1, 2.6, 2.6); rim.position.set(2.4, 1.6, 1.2); key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; Object.assign(key.shadow.camera, {left: -1, right: 1, top: 1.2, bottom: -1.2, near: 0.1, far: 8}); scene.add(hemi, key, key.target, rim)
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
const cloths = createCloths({lite: false})
const models = new Map<Neck, {g: THREE.Group; m: THREE.MeshStandardMaterial[]}>()
async function model(neck: Neck) {
  let r = models.get(neck); if (r) return r
  const j = await loadJersey('man', neck, false), g = new THREE.Group(), m: THREE.MeshStandardMaterial[] = []
  // each piece stands as it was hung: its own bones at rest
  for (const p of j.pieces) { if (p.name === 'kit_skin') continue
    const mat = new THREE.MeshStandardMaterial({roughness: 0.82, side: THREE.DoubleSide}); knit(mat as never, false); m.push(mat)
    const geo = fitPiece(p, p.bones, p.rest, 1); geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight')
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh) }
  g.updateMatrixWorld(true); r = {g, m}; models.set(neck, r); return r
}
let shown: THREE.Group | null = null
/** one shirt, as a transparent webp (data URL) */
;(window as unknown as {shot: unknown}).shot = async (k: WornKit) => {
  const {g, m} = await model(k.neck), tex = cloths.of(k); await cloths.ready()
  if (shown) scene.remove(shown); scene.add(g); shown = g
  for (const x of m) { x.map = tex; x.needsUpdate = true }
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), k2 = Math.max(s.y / 2 * 1.05, s.x / 2 * 1.05 * H / W)
  cam.left = -k2 * W / H; cam.right = k2 * W / H; cam.top = k2; cam.bottom = -k2; cam.position.set(c.x, c.y, c.z + 4); cam.lookAt(c); cam.updateProjectionMatrix(); key.target.position.copy(c); key.position.set(c.x - 1.1, c.y + 1.8, c.z + 2.6); rim.position.set(c.x + 2.4, c.y + 0.6, c.z + 1.2)
  renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); cloths.forget(k); return url
}
