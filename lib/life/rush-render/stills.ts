import * as THREE from 'three'
import type {StillAsk, StillWho} from '../hood/acts/people'
import {pose, type Pose} from './figure'
import {humanOf, humanPoint, type Human} from './human/human'

/**
 * LIFE · THE PHOTOGRAPHER OF THE FLAT GAMES (rule life-games-one-cast 16). The people of an act drawn on the glass are the
 * street's own, photographed in front of nothing the moment the act opens: whatever the character chat changed yesterday in
 * a face, a haircut or a shirt is in every game today. He stands them high over the town, out of everybody's sight and out
 * of every shadow, on a layer only his lens sees, under the street's own lamps turned to him (a lamp more or less would
 * compile every material again), and puts everything back in the same breath: no frame of the street is drawn in between.
 *
 * A top that takes a colour in the scene is photographed twice, once in black cloth and once in white: what changes
 * between the two is the cloth and its folds, and a colour laid on that is a shirt of that colour, not a stain over it.
 */
export type StillMark = 'eyes' | 'neck' | 'shoulderL' | 'shoulderR' | 'handL' | 'handR'
export type Still = {id: string; w: number; h: number; /** his height in the picture, in metres, and where his feet are across it (0 … 1) */ metres: number; mid: number
  /** where his body is in the picture, 0 … 1 from its top left: a collar, a scarf or a sleeve drawn over him goes there and not where another body had it */ at: Partial<Record<StillMark, readonly [number, number]>>
  /** straight-alpha sRGB; `cloth` is what a white top adds, in linear light (null: he wears his own) */ rgba: Uint8ClampedArray; cloth: Float32Array | null}
const LAYER = 29, UP = 600, CELL = 1.9, FOOT = 0.06
type Coat = {coA: {value: THREE.Color}}
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
export const toLinear = (v: number): number => LIN[v | 0]!
export const toByte = (l: number): number => 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * Math.min(1, l) ** (1 / 2.4) - 0.055)

export function createStills(x: {renderer: THREE.WebGLRenderer; scene: THREE.Scene; hemi: THREE.HemisphereLight; key: THREE.DirectionalLight
  /** his body, made the first time it is asked for */ body: (who: StillWho) => THREE.Object3D | null
  /** a look is still on its way to him */ coming: (f: THREE.Object3D) => boolean
  /** who is drawn as a person is chosen by the eye: once for the lens up here */ choose: (cam: THREE.Camera) => void
  /** his pictures go up to the card the way the street sends them */ send: (f: THREE.Object3D) => void}) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40); cam.layers.set(LAYER)
  let target: THREE.WebGLRenderTarget | null = null, clock = 100
  const step = (f: THREE.Object3D, p: Pose, dt: number, sp: number) => { f.position.x += Math.sin(f.rotation.y) * sp * dt; f.position.z += Math.cos(f.rotation.y) * sp * dt; f.updateMatrixWorld(true); pose(f, p, clock, dt) }
  /** the asks of one shot (people.ts → nextShot); whoever is not dressed yet is left out and asked for again */
  function shoot(asks: readonly StillAsk[], fine = false): Still[] {
    const whos = [...new Set(asks.map(a => a.who))], people: {who: StillWho; f: THREE.Object3D; h: Human}[] = []
    for (const who of whos) { const f = x.body(who), h = humanOf(f); if (f && h?.model && !x.coming(f)) people.push({who, f, h}) }
    const a0 = asks[0]; if (!a0 || !people.length) return []
    const {renderer: R, scene} = x, out: Still[] = [], sp = a0.do === 'walk' ? 1.35 : a0.do === 'run' ? 4.4 : 0
    const was = people.map(({f}) => ({p: f.position.clone(), r: f.rotation.y, v: f.visible, seat: f.userData.seatY as number | undefined, whole: f.userData.whole as boolean | undefined, at: f.parent}))
    const lamps: {l: THREE.Light; i: number}[] = [], keyWas = {p: x.key.position.clone(), t: x.key.target.position.clone(), c: x.key.color.clone(), s: x.key.castShadow}, hemiWas = {c: x.hemi.color.clone(), g: x.hemi.groundColor.clone()}
    const rt = R.getRenderTarget(), clear = R.getClearColor(new THREE.Color()), alpha = R.getClearAlpha(), sky = scene.background, fog = scene.fog, env = scene.environmentIntensity, auto = R.shadowMap.autoUpdate, need = R.shadowMap.needsUpdate
    const lit: THREE.Object3D[] = [], hung: THREE.Object3D[] = [], coats = new Set<Coat>()
    try {
      people.forEach(({f, h}, i) => { f.visible = true; f.userData.whole = true; f.userData.seatY = UP; f.position.set((i - (people.length - 1) / 2) * CELL, UP, 0); f.rotation.y = a0.yaw * Math.PI / 180; f.updateMatrixWorld(true); h.root.userData.noFloor = true })
      const w = people.length * CELL, tall = 2.45, ppm = Math.min(fine ? 620 : 300, 2048 / w), W = Math.round(w * ppm), H = Math.round(tall * ppm)
      cam.left = -w / 2; cam.right = w / 2; cam.top = tall - FOOT; cam.bottom = -FOOT; cam.position.set(0, UP, 12); cam.lookAt(0, UP, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
      x.choose(cam)
      // his stride is found before it is photographed; a stander's arms come to rest
      const p: Pose = {speed: sp, busy: true, awake: true, celebrate: a0.do === 'cheer', wave: a0.do === 'wave', gesture: a0.do === 'kick' ? 'kick' : null, joy: a0.do === 'cheer' ? 0.8 : 0.15}
      const lead = a0.do === 'kick' ? 0 : 18
      for (let i = 0; i < lead; i++) { clock += 0.06; for (const q of people) step(q.f, p, 0.06, sp) }
      if (a0.do === 'kick') for (let i = 0; i < 9; i++) { clock += 0.05; for (const q of people) step(q.f, p, 0.05, 0) }
      if (a0.bare) for (const q of people) for (const o of q.h.scarf ?? []) if (o.visible) { o.visible = false; hung.push(o) }
      for (const q of people) x.send(q.f)
      scene.traverse(o => { const l = o as THREE.Light; if (l.isLight) { l.layers.enable(LAYER); if (l !== x.key && l !== x.hemi) { lamps.push({l, i: l.intensity}); l.intensity = 0 } } })
      lamps.push({l: x.key, i: x.key.intensity}, {l: x.hemi, i: x.hemi.intensity})
      x.key.intensity = 2.05; x.key.color.set('#fff3e4'); x.key.target.position.set(0, UP + 1, 0); x.key.position.set(-5, UP + 7, 9); x.key.updateMatrixWorld(true); x.key.target.updateMatrixWorld(true)
      x.hemi.intensity = 0.95; x.hemi.color.set('#e9eef6'); x.hemi.groundColor.set('#8a7f78')
      scene.background = null; scene.fog = fog; scene.environmentIntensity = Math.min(env, 0.35); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false
      if (!target || target.width !== W || target.height !== H) { target?.dispose(); target = new THREE.WebGLRenderTarget(W, H, {type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, samples: 4, generateMipmaps: false}) }
      const snap = (): Uint8Array => { R.setRenderTarget(target); R.setClearColor(0x000000, 0); R.clear(true, true, true); R.render(scene, cam); const b = new Uint8Array(W * H * 4); R.readRenderTargetPixels(target!, 0, 0, W, H, b); return b }
      const ns = [...new Set(asks.map(a => a.n))].sort((a, b) => a - b), of = a0.of
      let at = 0
      for (let n = 0; n <= ns[ns.length - 1]!; n++) {
        if (n) for (const q of people) { // each walks a quarter of his own stride
          const t0 = q.h.s.ph; let gone = 0, left = 40
          while (gone < 1 / of && left-- > 0) { const before = q.h.s.ph; clock += 0.001; step(q.f, p, 0.025, sp); gone += (q.h.s.ph - before + 1) % 1 } void t0 }
        at = n; if (!ns.includes(n)) continue
        const ahead = people.reduce((m, q, i) => m + q.f.position.x - (i - (people.length - 1) / 2) * CELL, 0) / people.length
        cam.position.x = ahead; cam.updateMatrixWorld(true)
        for (const o of lit.splice(0)) o.layers.disable(LAYER)
        for (const q of people) q.f.traverseVisible(o => { const m = o as THREE.Mesh; if (!m.isMesh || !(m.layers.mask & 1)) return; m.layers.enable(LAYER); lit.push(m); for (const mt of Array.isArray(m.material) ? m.material : [m.material]) { const c = (mt as THREE.Material).userData.coat as Coat | undefined; if (c && a0.who !== 'me' && a0.who !== 'dad' && a0.who !== 'friend') coats.add(c) } })
        const kept = [...coats].map(c => ({c, v: c.coA.value.clone()}))
        let black: Uint8Array, white: Uint8Array | null = null
        try { if (kept.length) { for (const k of kept) k.c.coA.value.setRGB(1, 1, 1); white = snap(); for (const k of kept) k.c.coA.value.setRGB(0, 0, 0) } black = snap() } finally { for (const k of kept) k.c.coA.value.copy(k.v) }
        people.forEach((q, i) => { const ask = asks.find(a => a.who === q.who && a.n === at); if (!ask) return; const s = cut(ask, black!, white, W, H, ppm, Math.round(i * CELL * ppm), Math.round(CELL * ppm), q.f.position.x - ahead + w / 2, q.h.o.height, marksOf(q.f, q.h, ahead - w / 2)); if (s) out.push(s) })
      }
      return out
    } catch { return out } finally {
      for (const o of lit) o.layers.disable(LAYER)
      for (const o of hung) o.visible = true
      R.setRenderTarget(rt); R.setClearColor(clear, alpha); scene.background = sky; scene.fog = fog; scene.environmentIntensity = env; R.shadowMap.autoUpdate = auto; R.shadowMap.needsUpdate = need
      for (const q of lamps) q.l.intensity = q.i
      x.key.position.copy(keyWas.p); x.key.target.position.copy(keyWas.t); x.key.color.copy(keyWas.c); x.key.updateMatrixWorld(true); x.key.target.updateMatrixWorld(true); x.hemi.color.copy(hemiWas.c); x.hemi.groundColor.copy(hemiWas.g)
      people.forEach(({f, h}, i) => { const b = was[i]!; f.position.copy(b.p); f.rotation.y = b.r; f.visible = b.v; if (b.seat === undefined) delete f.userData.seatY; else f.userData.seatY = b.seat; if (b.whole === undefined) delete f.userData.whole; else f.userData.whole = b.whole; f.userData.noFloor = false; h.s.fresh = true; f.updateMatrixWorld(true) })
    }
  }
  return {shoot, dispose: () => { target?.dispose(); target = null }}
}

type Marks = readonly (readonly [StillMark, readonly [number, number]])[]
const V = new THREE.Vector3()
/** his neck, his shoulders, his eyes and his hands in the shot, in metres from its lower left corner */
function marksOf(f: THREE.Object3D, h: Human, x0: number): Marks {
  const out: [StillMark, [number, number]][] = [], put = (k: StillMark) => { out.push([k, [V.x - x0, V.y - UP + FOOT]]) }
  for (const k of ['eyes', 'neck', 'shoulderL', 'shoulderR'] as const) if (humanPoint(f, k, V)) put(k)
  for (const [k, n] of [['handL', 'hand_l'], ['handR', 'hand_r']] as const) { const b = h.model?.getObjectByName(n); if (b) { b.getWorldPosition(V); put(k) } }
  return out
}
/** one person out of the shot: his own box, the edge of him clean, and the cloth apart */
function cut(a: StillAsk, black: Uint8Array, white: Uint8Array | null, W: number, H: number, ppm: number, x0: number, cw: number, footM: number, tall: number, marks: Marks): Still | null {
  const low = a.bust ? Math.round((FOOT + tall * 0.5) * ppm) : 0, x1 = Math.min(W, x0 + cw)
  let l = x1, r = x0, top = low, bot = H
  for (let y = low; y < H; y++) for (let x = x0; x < x1; x++) if (black[(y * W + x) * 4 + 3]! > 20) { if (x < l) l = x; if (x > r) r = x; if (y > top) top = y; if (y < bot) bot = y }
  const w = r - l + 1, h = top - bot + 1; if (w < 8 || h < 8) return null
  const rgba = new Uint8ClampedArray(w * h * 4), cloth = white ? new Float32Array(w * h * 3) : null
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // (the card reads from the floor up)
    const s = ((top - y) * W + l + x) * 4, d = (y * w + x) * 4, al = black[s + 3]! / 255
    rgba[d + 3] = black[s + 3]!; if (al < 0.01) continue
    for (let q = 0; q < 3; q++) { const b = LIN[black[s + q]!]! / al; rgba[d + q] = toByte(b); if (cloth) cloth[(y * w + x) * 3 + q] = Math.max(0, LIN[white![s + q]!]! / al - b) } }
  const at: Still['at'] = {}; for (const [k, m] of marks) at[k] = [(m[0] * ppm - l) / w, (top - m[1] * ppm) / h]
  return {id: a.id, w, h, at, metres: h / ppm, mid: Math.min(1, Math.max(0, (footM * ppm - l) / w)), rgba, cloth}
}
