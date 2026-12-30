/** LIFE · the photographs of the game's own people (scripts/life/pose/photos.mjs): the troupe of the street, posed by the game, before a small set. */
import * as T from 'three'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {humanOf} from '@/lib/life/rush-render/human/human'
import {row, type Who} from './entry'

type One = Who & {x: number; z: number; turn: number; y?: number; p: Pose; /** nothing on his lip yet */ bare?: boolean; /** a card in his right hand */ card?: boolean; /** he sits on somebody's shoulders: his legs come down over the chest, not behind the back */ legs?: boolean; /** whose shoes his hands hold (which one of the picture) */ shoes?: number}
type Photo = {/** how hard the sun is: a pale face right under it is a face with no features */ sun?: number; who: One[]; cam: [number, number, number]; look: [number, number, number]; fov: number; set: 'fence' | 'gate' | 'lift' | 'pitch' | /** nobody but them: what is round them is seen through */ 'none'; w: number; h: number}
const std = (color: string, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({color, roughness: 0.95, ...o})
const box = (s: T.Scene, m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = r; b.castShadow = b.receiveShadow = true; s.add(b); return b }
function wire(cell: number, w: number, h: number) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 64); g.lineTo(64, 0); g.lineTo(128, 64); g.lineTo(64, 128); g.closePath(); g.stroke()
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / cell, h / cell); return t }
function build(s: T.Scene, kind: Photo['set']) {
  const wall = std('#b9b3a6'), conc = std('#8d8a83'), dark = std('#3c3b39'), light = std('#d9d5cb')
  if (kind === 'fence' || kind === 'gate') {
    s.background = new T.Color('#cfd2d2'); const f = new T.Mesh(new T.PlaneGeometry(26, 2.3), std('#5a5c5c', {alphaMap: wire(0.12, 26, 2.3), alphaTest: 0.4, side: T.DoubleSide})); f.position.set(0, 1.15, -1.5); f.castShadow = true; s.add(f)
    for (let i = -5; i < 6; i++) box(s, dark, 0.07, 2.5, 0.07, i * 2.2 + 0.7, 1.25, -1.52); box(s, dark, 26, 0.05, 0.05, 0, 2.3, -1.52); box(s, conc, 26, 0.3, 0.2, 0, 0.15, -1.55)
    // the large thing over the fence that would not go into the picture: the back of a stand, its ribs, a mast of lights
    for (let i = 0; i < 9; i++) box(s, conc, 34 - i * 0.2, 0.75, 1.3, 3, 3.1 + i * 0.95, -13 + i * -0.2).castShadow = false
    for (let i = -7; i < 9; i++) { const r = box(s, light, 0.5, 13, 1.6, i * 2.4 + 1, 6.4, -12.1); r.rotation.x = -0.2 }
    box(s, dark, 0.3, 16, 0.3, -5.6, 8, -11); for (let i = 0; i < 12; i++) box(s, light, 0.42, 0.42, 0.2, -6.5 + (i % 4) * 0.6, 7.2 + Math.floor(i / 4) * 0.6, -10.8)
    if (kind === 'gate') { box(s, wall, 2.6, 3.4, 0.5, 3.1, 1.7, -1.7); box(s, wall, 2.6, 3.4, 0.5, -3.1, 1.7, -1.7); box(s, conc, 9, 0.5, 0.7, 0, 3.6, -1.7); for (let i = 0; i < 9; i++) box(s, dark, 0.05, 2.9, 0.05, -1.6 + i * 0.4, 1.45, -1.75) }
  } else if (kind === 'lift') {
    s.background = new T.Color('#c9c3b6'); box(s, wall, 9, 4, 0.2, 0, 2, -1.1); box(s, std('#8f968f'), 9, 1.25, 0.24, 0, 0.62, -1.08)
    box(s, dark, 1.56, 2.3, 0.3, -0.75, 1.15, -1.06); const d = std('#b4b6b4', {roughness: 0.4, metalness: 0.5}); box(s, d, 0.68, 2.14, 0.1, -1.11, 1.09, -0.9); box(s, d, 0.68, 2.14, 0.1, -0.4, 1.09, -0.9)
    for (const x of [-1.11, -0.4]) box(s, std('#2c2f31', {roughness: 0.2}), 0.16, 0.6, 0.02, x, 1.5, -0.84)
    box(s, light, 0.17, 0.32, 0.05, 0.3, 1.2, -0.95); for (const y of [1.13, 1.27]) { const b = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.03, 16).rotateX(Math.PI / 2), dark); b.position.set(0.3, y, -0.91); s.add(b) }
    box(s, light, 0.7, 0.2, 0.06, -0.75, 2.46, -0.93)
  } else if (kind === 'none') { s.background = null; for (const x of s.children) if ((x as T.Mesh).isMesh && (x as T.Mesh).geometry.type === 'PlaneGeometry') x.visible = false }
  else {
    s.background = new T.Color('#b6bab9'); const g = new T.Mesh(new T.PlaneGeometry(80, 50).rotateX(-Math.PI / 2), std('#7d8a72')); g.position.y = 0.004; g.receiveShadow = true; s.add(g)
    box(s, light, 0.12, 0.012, 40, -2.2, 0.006, 0, 0.5); for (let r = 0; r < 9; r++) box(s, r % 2 ? conc : wall, 60, 0.8, 1.1, 0, 0.9 + r * 0.7, -17 - r * 1.05)
    const N = 1500, m = new T.Matrix4(), c = new T.Color(), tone = (i: number, l: string[]) => c.set(l[(i * 7 + (i >> 3)) % l.length]!)
    const hd = new T.InstancedMesh(new T.SphereGeometry(0.15, 8, 6), std('#ffffff'), N), bd = new T.InstancedMesh(new T.CapsuleGeometry(0.2, 0.34, 3, 8), std('#ffffff'), N)
    for (let i = 0; i < N; i++) { const r = i % 9, x = -23 + Math.floor(i / 9) * 0.28 + Math.sin(i * 12.9) * 0.1, y = 1.62 + r * 0.7 + Math.sin(i * 7.7) * 0.09, z = -16.7 - r * 1.05
      hd.setMatrixAt(i, m.makeTranslation(x, y, z)); hd.setColorAt(i, tone(i, ['#c9a98c', '#b08b6c', '#d9bfa4'])); bd.setMatrixAt(i, m.makeTranslation(x, y - 0.42, z)); bd.setColorAt(i, tone(i + 3, ['#3a3531', '#8b8580', '#e3ded2', '#5c5650', '#a39c92'])) } s.add(hd, bd)
    const net = (x: number, y: number, w: number, h: number) => box(s, light, w, h, 0.12, x, y, -11); net(3.4, 1.2, 0.12, 2.4); net(10.6, 1.2, 0.12, 2.4); net(7, 2.4, 7.3, 0.12)
  }
}
let gl: T.WebGLRenderer | null = null
/** a bone turned so that what hangs from it lies this way (in the world) */
const aim = (m: T.Object3D, bone: string, child: string, x: number, y: number, z: number) => { const b = m.getObjectByName(bone), c = m.getObjectByName(child); if (!b || !c) return; m.updateWorldMatrix(true, true)
  const from = c.getWorldPosition(new T.Vector3()).sub(b.getWorldPosition(new T.Vector3())).normalize(), q = new T.Quaternion().setFromUnitVectors(from, new T.Vector3(x, y, z).normalize()), w = b.getWorldQuaternion(new T.Quaternion()).premultiply(q), up = b.parent!.getWorldQuaternion(new T.Quaternion()).invert(); b.quaternion.copy(up.multiply(w)) }
const legs = (m: T.Object3D) => { for (const [s, k] of [['l', 1], ['r', -1]] as const) { aim(m, `thigh_${s}`, `calf_${s}`, k * 0.42, -0.2, 1); aim(m, `calf_${s}`, `foot_${s}`, k * -0.06, -1, 0.1); aim(m, `foot_${s}`, `ball_${s}`, k * 0.12, -0.45, 1) } m.updateWorldMatrix(true, true) }
async function photo(o: Photo) {
  if (!gl) { gl = new T.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; document.body.append(gl.domElement) }
  gl.setSize(o.w, o.h); const R = await row({who: o.who}); build(R.scene, o.set)
  for (const x of [...R.scene.children]) if ((x as T.Light).isLight) R.scene.remove(x)
  R.scene.add(new T.HemisphereLight('#ffffff', '#8f8a80', 1.25)); const sun = new T.DirectionalLight('#ffffff', o.sun ?? 2.9); sun.position.set(-3.4, 5.2, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -7, right: 7, top: 7, bottom: -4}); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; R.scene.add(sun)
  o.who.forEach((w, i) => { const f = R.figs[i]!; f.position.set(w.x, w.y ?? 0, w.z); f.rotation.y = w.turn })
  const shoe = (i: number, s: string) => { const v = humanOf(R.figs[i]!)?.model?.getObjectByName(`foot_${s}`)?.getWorldPosition(new T.Vector3()); return v ? {x: v.x + (s === 'l' ? 0.05 : -0.05), y: v.y - 0.03, z: v.z + 0.03} : null }
  const mine = o.who.map((w, i) => ({w, i})).sort((a, b) => (a.w.shoes === undefined ? 0 : 1) - (b.w.shoes === undefined ? 0 : 1)) // (who holds is posed after whom he holds)
  for (let t = 0; t < 3.2; t += 1 / 30) for (const {w, i} of mine) { pose(R.figs[i]!, w.shoes === undefined ? w.p : {...w.p, reach: shoe(w.shoes, 'r'), reachL: shoe(w.shoes, 'l'), grip: 0.6}, t + i * 0.7, 1 / 30); const m = humanOf(R.figs[i]!)?.model; if (w.legs && m) legs(m) }
  const cam = new T.PerspectiveCamera(o.fov, o.w / o.h, 0.1, 120); cam.position.set(...o.cam); cam.lookAt(...o.look); cam.updateMatrixWorld(); R.troupe.update(cam.position, null, undefined, cam)
  o.who.forEach((w, i) => { const h = humanOf(R.figs[i]!); if (h?.model) { h.model.visible = true; h.model.traverse(x => { const m = x as T.Mesh; if (m.isMesh) m.castShadow = true; if (w.bare && /moustache|beard|whiskers/i.test(x.name)) x.visible = false }) } if (h?.classic) h.classic.visible = false })
  o.who.forEach((w, i) => { if (!w.card) return; const b = humanOf(R.figs[i]!)?.model?.getObjectByName('hand_r'); if (b) { const at = b.getWorldPosition(new T.Vector3()), c = box(R.scene, std('#f6f3ea'), 0.085, 0.12, 0.004, at.x, at.y + 0.17, at.z + 0.03); c.castShadow = false } })
  gl.render(R.scene, cam); const names = R.figs.map(f => { const n: string[] = []; humanOf(f)?.model?.traverse(x => { if ((x as T.Mesh).isMesh && x.visible) n.push(x.name) }); return n.join(' ') }); R.troupe.dispose(); return names
}
Object.assign(window, {__photo: photo})
