/** The page `closet-shots.mjs` drives: his own clothes (lib/life/hood/closet.ts) on his own body, whole for the eye or one thing alone for its tile. Not part of the site. */
import * as THREE from 'three'
import {makeFigure, pose} from '../../lib/life/rush-render/figure'
import {createTroupe, type HumanOptions} from '../../lib/life/rush-render/human/human'
import {drawnBody, loadChar, lookIndex, type CastId} from '../../lib/life/rush-render/human/kit'
import {CLOSET, closetWear, onFlag, wearFlag, type Slot} from '../../lib/life/hood/closet'
import type {Cloth} from '../../lib/life/wardrobe/pick'

const LITE = new URLSearchParams(location.search).has('lite')
const R = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true, alpha: true}); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.98; R.shadowMap.enabled = !LITE; R.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(R.domElement)
const scene = new THREE.Scene(), hemi = new THREE.HemisphereLight('#dfe8f5', '#927d70', 1.25), key = new THREE.DirectionalLight('#ffe6c8', 2.3); key.position.set(2.4, 5, 5); key.castShadow = !LITE; key.shadow.mapSize.setScalar(2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, {left: -5, right: 5, top: 3, bottom: -2, near: 0.5, far: 16}); scene.add(hemi, key)
const cam = new THREE.PerspectiveCamera(20, 1, 0.02, 60), cloth = {primary: '#888888', secondary: '#ffffff', trim: '#ffffff', pattern: 'plain' as const}
/** cut to what is drawn, centred in a square with a little air */
function trimmed(src: HTMLCanvasElement, size: number): string {
  const c = document.createElement('canvas'), {width: W, height: H} = src; c.width = W; c.height = H; const g = c.getContext('2d')!; g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, W, H).data; let a = W, b = H, e = 0, f = 0
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]! > 12) { a = Math.min(a, x); e = Math.max(e, x); b = Math.min(b, y); f = Math.max(f, y) }
  const w = Math.max(1, e - a + 1), h = Math.max(1, f - b + 1), k = size * 0.94 / Math.max(w, h), o = document.createElement('canvas'); o.width = o.height = size; const q = o.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(src, a, b, w, h, (size - w * k) / 2, (size - h * k) / 2, w * k, h * k); return o.toDataURL('image/webp', 0.86)
}
export type On = {ids: string[]; look: string; cast: CastId; height: number; child?: boolean}
/** @param crop a slot: only that thing is drawn, square, on nothing */
;(window as unknown as {closet: unknown}).closet = async (list: On[], club: Cloth, crop: Slot | null, w: number, h: number, feet = false) => {
  R.setSize(w, h, false); cam.fov = 20; cam.aspect = w / h; scene.background = crop ? null : new THREE.Color('#a9b7c0')
  const T = createTroupe({max: 24, lite: LITE, year: () => 2010, streetLight: true}); T.unseen(true); if (!crop) scene.add(T.shadows)
  const ix = await lookIndex(), figs: THREE.Object3D[] = [], n = list.length * (crop ? 1 : 2)
  for (const [i, q] of list.entries()) { await loadChar(drawnBody(q.cast, LITE)); const things = q.ids.map(id => CLOSET.find(g => g.id === id)!), flags = Object.fromEntries(things.flatMap(g => [[wearFlag(g.id), true], [onFlag(g.slot), g.id]]))
    const wear = closetWear({flags, done: [], year: 2020}, null, club), o = wear?.outfit ?? null
    for (const back of crop ? [false] : [false, true]) { const opts: HumanOptions = {top: o?.parts?.top ? wear!.main : '#dcd8cf', trim: o?.parts?.top ? undefined : club.p, height: q.height, child: q.child, rank: 0, hero: true, seed: 3, idle: 'weight', outfit: o, hair: '#5a3a24', skin: '#d9a883', pants: '#3f5674'} as HumanOptions
      const f = T.make(q.cast, opts, () => makeFigure(cloth as never, new THREE.Texture(), {noBlob: true})); f.rotation.y = back ? Math.PI - 0.35 : crop === 'shoes' ? 1.15 : crop === 'bottom' ? 0.8 : 0.3; f.position.set((figs.length - (n - 1) / 2) * 0.78, 0, 0); scene.add(f); figs.push(f)
      const row = ix.find(r => r.id === q.look); if (row) T.wear(f, row) } }
  await T.dressing(); T.cut(); let t = 3; for (let i = 0; i < 16; i++) { t += 0.08; for (const f of figs) pose(f, {speed: 0}, t, 0.08); T.update(cam.position, null, undefined, cam) }
  if (!crop) { const wide = n * 0.78 + 0.2, d = Math.max(wide / 2 / Math.tan(Math.atan(Math.tan(10 * Math.PI / 180) * w / h)), 5.6); cam.position.set(0, 1.2, d); cam.lookAt(0, 0.88, 0); if (feet) { cam.position.set(0, 0.9, wide / 2 / Math.tan(Math.atan(Math.tan(10 * Math.PI / 180) * w / h))); cam.lookAt(0, 0.12, 0) } }
  else { const f = figs[0]!, box = new THREE.Box3(), v = new THREE.Vector3(), show = {top: /^(tint_top|tint_trim|outfit_cloth)$/, bottom: /_clothes/, shoes: /_shoes$/, head: /outfit_pieces/, extra: /outfit_pieces/}[crop]
    f.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; const nm = (m.material as THREE.Material).name, on = show.test(nm) || crop === 'top' && /^(outfit_sleeve|outfit_hem|kit_shirt|kit_collar)$/.test(m.name) || crop === 'shoes' && /outfit_ankle/.test(m.name); if (!on) { m.visible = false; return } if (!m.visible) return; m.updateMatrixWorld(true); const c = m.geometry.getAttribute('position').count, ix2 = m.geometry.index, used = ix2 ? [...new Set(Array.from(ix2.array))] : [...Array(c).keys()]; for (const i of used) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute, i); box.expandByPoint(v.applyMatrix4(m.matrixWorld)) } })
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), r = Math.max(s.x, s.y) * 0.54, half = 10, near = r < 0.1 ? 8 : 1; /* (a band on a wrist is found by the cut, not by the lens) */ cam.position.set(c.x, c.y + r * (crop === 'shoes' ? 3 : 1), c.z + r * near / Math.tan(half * Math.PI / 180) + s.z / 2); cam.lookAt(c) }
  cam.updateProjectionMatrix(); R.render(scene, cam); const url = crop ? trimmed(R.domElement, 240) : R.domElement.toDataURL('image/png')
  for (const f of figs) scene.remove(f); scene.remove(T.shadows); T.dispose(); return url
}
