/**
 * LIFE · rush-render — THE CLOSE THING of a mood cut (hood/mood.ts, rule life-mood-cuts): the packet of MAVRO with one of it
 * drawn out, the match and what he breathes out; the bottle of SUNNY, its opener and its cap in the air. The packet and the
 * bottle are the product's own models (public/life/products), asked for when the hours begin to go by and not before; the small
 * parts are painted here. Everything goes into the palms and to the lips as they are posed in this frame.
 */
import * as THREE from 'three'
import type {MoodNow} from '@/lib/life/hood/mood'
import {productProp} from '@/lib/life/products'
import {paintedParts} from './human/print'
import {loadProp} from './look/props'

export type MoodGrip = (side: 'l' | 'r' | 'tr' | 'm', at: THREE.Vector3, axis: THREE.Vector3) => boolean
export type MoodThing = {/** the models a mood cut needs: true once they are here (or are not to be had) */ ready(of: MoodNow['of']): boolean
  place(now: MoodNow | null, grip: MoodGrip, eye: THREE.Vector3, /** the hero's own hands */ his?: MoodGrip): void
  /** how high a match burns in this frame (0: none), and its light on his face */ readonly fire: {at: THREE.Vector3; k: number}; shine(light: THREE.PointLight, eye: THREE.Vector3): void}
/** the packet's own sizes (scripts/life/products/build.py → mavro): the one that stands out of the first row, and how the model sits on its pivot */
const PACK = {x: 0.0074, z: 0.0201, top: 0.083, rest: 0.068, tall: 0.0765}
/** the bottle's: where its cap begins, and its height */
const CAP_FROM = 0.2145, LEAH_TOP = 0.1785
const CIG = 0.084

export function createMood(o: {scene: THREE.Scene; keep: <T extends {dispose(): void}>(x: T) => T; /** a red and a blue nobody wears here go into the club's one ink (rule life-own-products 7) */ ink: string | null}): MoodThing {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(), n = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), q = new THREE.Quaternion()
  const fire = {at: new THREE.Vector3(), k: 0}
  type Main = {body: THREE.Object3D; cap?: THREE.Object3D | null; /** the second of two */ twin?: THREE.Object3D}
  const MODEL = {mavro: 'mavro-pack', sunny: 'sunny-bottle', leah: 'leah-bottle', seeds: 'gate5-seeds', /* nobody's product: painted below */ wave: null} as const
  const got = new Map<MoodNow['of'], Main | 'wait' | 'none'>()
  let bits: {cig: THREE.Mesh; ember: THREE.Sprite; match: THREE.Mesh; flame: THREE.Mesh; core: THREE.Mesh; glow: THREE.Sprite; puffs: THREE.Sprite[]; key: THREE.Mesh; seed: THREE.Mesh; shells: THREE.Mesh[]} | null = null
  const each = (g: THREE.Object3D, f: (m: THREE.Mesh) => void) => g.traverse(v => { if ((v as THREE.Mesh).isMesh) f(v as THREE.Mesh) })
  const inked = (tex: THREE.Texture | null): THREE.Texture | null => { const im = tex?.image as (CanvasImageSource & {width: number; height: number}) | undefined; if (!tex || !im || !o.ink || typeof document === 'undefined') return tex
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d', {willReadFrequently: true}); if (!g) return tex
    g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, i0 = new THREE.Color(o.ink).getHex(THREE.SRGBColorSpace), R = i0 >> 16 & 255, G = i0 >> 8 & 255, B = i0 & 255
    for (let i = 0; i < p.length; i += 4) { const r = p[i]!, gr = p[i + 1]!, bl = p[i + 2]!, hi = Math.max(r, gr, bl), lo = Math.min(r, gr, bl), s = hi ? (hi - lo) / hi : 0
      // (a printed red or blue, not the brown of the glass)
      if (s > 0.5 && hi > 120 && (bl === hi || (r === hi && Math.abs(gr - bl) < 60))) { const k = hi / 255, w = 1 - s; p[i] = 255 * w * k + R * (1 - w); p[i + 1] = 255 * w * k + G * (1 - w); p[i + 2] = 255 * w * k + B * (1 - w) } }
    g.putImageData(d, 0, 0); const t = o.keep(new THREE.CanvasTexture(cv)); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.anisotropy = tex.anisotropy; return t }
  /** half of a mesh, by a height of its own */
  const part = (s: THREE.Mesh, keepIt: (yy: number) => boolean): THREE.Mesh => { const g = s.geometry.clone(), P = g.getAttribute('position'), I = g.index, tri: number[] = [], count = I ? I.count : P.count, at = (i: number) => (I ? I.getX(i) : i)
    for (let i = 0; i < count; i += 3) { const v = [at(i), at(i + 1), at(i + 2)]; if (keepIt((P.getY(v[0]!) + P.getY(v[1]!) + P.getY(v[2]!)) / 3)) tri.push(...v) }
    g.setIndex(tri); const r = new THREE.Mesh(o.keep(g), s.material); r.castShadow = true; return r }
  const ask = (of: MoodNow['of']): void => { if (got.has(of)) return
    got.set(of, 'wait')
    const model = MODEL[of]; if (!model) { got.set(of, {body: transistor()}); return }
    void loadProp(productProp(model)).then(src => {
      if (!src) { got.set(of, 'none'); return }
      const body = src.clone(true); let cap: THREE.Object3D | null = null; body.visible = false; body.name = `mood:${of}`
      each(body, s => { s.castShadow = true; s.frustumCulled = false
        if (of === 'mavro') { // the one that is drawn is a piece of its own: in the packet it is as low as the rest
          const g = s.geometry.clone(), P = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) if (P.getY(i) > PACK.tall && P.getZ(i) > -0.012) P.setY(i, PACK.rest)
          s.geometry = o.keep(g); return }
        if (o.ink) { const mt = (s.material as THREE.MeshStandardMaterial).clone(); mt.map = inked(mt.map); s.material = o.keep(mt) }
        // (an open bottle; and the bag without the seeds that lie round it on a table)
        if (of === 'leah') { s.geometry = part(s, v => v <= LEAH_TOP).geometry; return }
        if (of === 'seeds') { s.geometry = part(s, v => v > 0.008).geometry; return }
        const top = part(s, v => v > CAP_FROM), rest = part(s, v => v <= CAP_FROM); s.geometry = rest.geometry
        const hold = new THREE.Group(); top.position.set(0, -CAP_FROM, 0); hold.add(top); cap = hold })
      if (cap) { (cap as THREE.Object3D).visible = false; o.scene.add(cap) }
      const twin = of === 'leah' ? body.clone(true) : undefined; if (twin) o.scene.add(twin)
      o.scene.add(body); got.set(of, {body, cap, twin}) })
  }
  /** the small set: a cream case with a cloth of holes, a lit window with its needle, the wheel at its side, and a rod that runs out of its corner */
  let wave: {needle: THREE.Mesh; rod: THREE.Mesh; tip: THREE.Mesh; window: THREE.MeshStandardMaterial} | null = null
  const transistor = (): THREE.Object3D => { const g = new THREE.Group(); g.visible = false; g.name = 'mood:wave'
    const add = (q: THREE.BufferGeometry, mt: THREE.Material) => { const r = new THREE.Mesh(o.keep(q), o.keep(mt)); r.castShadow = true; r.frustumCulled = false; g.add(r); return r }, box = (w: number, h: number, d: number, px = 0, py = 0, pz = 0) => new THREE.BoxGeometry(w, h, d).translate(px, py, pz)
    const holes: [THREE.BufferGeometry, string][] = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) holes.push([new THREE.CylinderGeometry(0.0021, 0.0021, 0.0012, 8).rotateX(Math.PI / 2).translate(-0.024 + i * 0.008, -0.042 + j * 0.008, 0.0147), '#2a2521'])
    add(paintedParts([[box(0.074, 0.118, 0.026), '#d9cdb2'], [box(0.066, 0.056, 0.0012, 0, -0.022, 0.0135), '#8d6b4a'], ...holes, [box(0.066, 0.026, 0.0012, 0, 0.036, 0.0134), '#3a342e'], [box(0.066, 0.0025, 0.0016, 0, 0.0135, 0.0135), '#b9a26c'],
      [new THREE.CylinderGeometry(0.0125, 0.0125, 0.005, 20).rotateZ(Math.PI / 2).translate(-0.0378, 0.03, 0.004), '#2c2824'], [new THREE.CylinderGeometry(0.0032, 0.0032, 0.004, 10).translate(-0.03, 0.061, -0.006), '#b8bcc2']]), new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.55}))
    const window = new THREE.MeshStandardMaterial({color: '#e9dcb8', emissive: '#ffb45c', emissiveIntensity: 0, roughness: 0.4}); add(box(0.058, 0.016, 0.0008, 0, 0.036, 0.0143), window)
    const marks: [THREE.BufferGeometry, string][] = []; for (let i = 0; i < 13; i++) marks.push([box(0.0007, i % 3 ? 0.004 : 0.0075, 0.0004, -0.025 + i * 0.00417, 0.0395, 0.0149), '#3a342e']); add(paintedParts(marks), new THREE.MeshStandardMaterial({vertexColors: true}))
    const needle = add(box(0.0013, 0.0145, 0.0007, 0, 0.036, 0.0153), new THREE.MeshStandardMaterial({color: '#a5331f', roughness: 0.5})), steel = new THREE.MeshStandardMaterial({color: '#c3c8ce', roughness: 0.25, metalness: 0.8})
    const rod = add(new THREE.CylinderGeometry(0.0013, 0.0019, 1, 8).translate(0, 0.5, 0), steel), tip = add(new THREE.SphereGeometry(0.0032, 10, 8), steel)
    wave = {needle, rod, tip, window}; o.scene.add(g); return g }
  const small = () => { if (bits) return bits
    const mesh = (g: THREE.BufferGeometry, mt: THREE.Material) => { const r = new THREE.Mesh(o.keep(g), o.keep(mt)); r.visible = false; r.frustumCulled = false; o.scene.add(r); return r }, paint = (rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({vertexColors: true, roughness: rough, metalness: metal})
    const soft = o.keep(round()), sprite = (color: string, add: boolean) => { const r = new THREE.Sprite(o.keep(new THREE.SpriteMaterial({map: soft, color, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending}))); r.visible = false; o.scene.add(r); return r }
    // along +y: the filter below, the tobacco above
    const cig = mesh(paintedParts([[new THREE.CylinderGeometry(0.0037, 0.0037, CIG - 0.024, 12).translate(0, 0.012, 0), '#f4f1ea'], [new THREE.CylinderGeometry(0.0038, 0.0038, 0.0236, 12).translate(0, -CIG / 2 + 0.0122, 0), '#9c5238'], [new THREE.CylinderGeometry(0.0036, 0.0036, 0.001, 12).translate(0, -CIG / 2 + 0.0003, 0), '#dcc6a8'], [new THREE.CylinderGeometry(0.0034, 0.0034, 0.0012, 12).translate(0, CIG / 2 + 0.0002, 0), '#5a4432']]), paint()); { const w = cig.material as THREE.MeshStandardMaterial; w.emissive.set('#f0e6d6'); w.emissiveIntensity = 0.16 } // (white paper in the shade took the whole sky, and was blue between his lips: seen in the street 28.12.2026)
    const match = mesh(paintedParts([[new THREE.BoxGeometry(0.0022, 0.046, 0.0022).translate(0, 0.003, 0), '#d9b98a'], [new THREE.SphereGeometry(0.0026, 8, 6).translate(0, 0.027, 0), '#3a2420']]), paint())
    const tongue = (r: number, h: number) => new THREE.LatheGeometry([0, 0.16, 0.34, 0.55, 0.78, 1].map(v => new THREE.Vector2(r * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.1)) * (1 - v * 0.35) * (v === 1 ? 0 : 1), h * v)), 12)
    const flame = mesh(tongue(0.0068, 0.032), new THREE.MeshBasicMaterial({color: '#ff9a2e', transparent: true, opacity: 0.94, depthWrite: false, toneMapped: false})), core = mesh(tongue(0.0026, 0.013), new THREE.MeshBasicMaterial({color: '#fff1c4', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false}))
    // the opener: a bar with an eye at its end
    const key = mesh(paintedParts([[new THREE.BoxGeometry(0.076, 0.0032, 0.014).translate(0.05, 0, 0), '#aab0b8'], [new THREE.TorusGeometry(0.0135, 0.0032, 8, 20).rotateX(Math.PI / 2), '#aab0b8'], [new THREE.BoxGeometry(0.03, 0.0042, 0.0155).translate(0.074, 0, 0), '#2c2f36']]), paint(0.35, 0.6))
    const husk = (half: number) => { const h = mesh(paintedParts([[new THREE.SphereGeometry(1, 10, 8, 0, Math.PI * 2, 0, Math.PI / half).scale(0.0036, 0.0022, 0.0072), '#26221f'], [new THREE.SphereGeometry(1, 6, 6, 0, Math.PI * 2, 0, Math.PI / half).scale(0.001, 0.00235, 0.0068), '#e9e4d8']]), new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.6, side: THREE.DoubleSide})); h.scale.setScalar(1.35); return h }
    return (bits = {seed: husk(1), shells: [husk(2), husk(2)], cig, ember: sprite('#ff4412', true), match, flame, core, glow: sprite('#ff7a34', true), puffs: Array.from({length: 9}, () => sprite('#dfe2e6', false)), key}) }
  const hide = () => { for (const g of got.values()) if (typeof g !== 'string') { g.body.visible = false; if (g.cap) g.cap.visible = false; if (g.twin) g.twin.visible = false }
    if (bits) for (const v of [bits.cig, bits.ember, bits.match, bits.flame, bits.core, bits.glow, bits.key, bits.seed, ...bits.shells, ...bits.puffs]) v.visible = false }
  /** upright, its face to the lens, its top leaned `lean` to it */
  const faceLens = (t: THREE.Object3D, at: THREE.Vector3, eye: THREE.Vector3, lean: number, side = 0) => { z.subVectors(eye, at).setY(0).normalize(); x.crossVectors(up, z).normalize(); t.quaternion.setFromRotationMatrix(M.makeBasis(x, up, z)); t.rotateX(lean); if (side) t.rotateY(side) }
  const cloud = (list: THREE.Sprite[], k: number, from: THREE.Vector3, way: THREE.Vector3, size: number, dark: number) => list.forEach((s, i) => { const u = k * 1.6 - i * 0.075, on = u > 0 && u < 1; s.visible = on; if (!on) return
    s.position.copy(from).addScaledVector(way, (0.01 + 0.26 * u ** 0.75) * size).addScaledVector(up, (0.1 * u * u + 0.03 * u * Math.sin(i * 2.4)) * size); s.scale.setScalar((0.02 + 0.17 * u) * size); s.material.opacity = dark * Math.sin(Math.PI * Math.min(1, u * 0.76 + 0.24)) })
  /** a bottle in a fist: upright, its name to the lens, its mouth to his lips when the hand has brought it there; `low` is how far its foot is under the palm */
  const bottleIn = (t: THREE.Object3D, palm: THREE.Vector3, hand: MoodGrip, eye: THREE.Vector3, low: number, side: number, sips: boolean) => { faceLens(t, palm, eye, 0.04, side); t.visible = true
    const k = sips && hand('m', m, n) ? 1 - Math.min(1, Math.max(0, (palm.distanceTo(m) - 0.2) / 0.16)) : 0
    if (k > 0) { y.subVectors(m, palm).normalize(); const turn = q.setFromUnitVectors(up, y); t.quaternion.slerp(turn.multiply(t.quaternion.clone()), k) }
    y.set(0, 1, 0).applyQuaternion(t.quaternion); t.position.copy(palm).addScaledVector(y, -low) }
  return {fire,
    // (the light stands off the flame, toward the lens: a hand's breadth from a face it would burn it white)
    shine(light, eye) { light.color.set('#ff9d4d'); light.distance = 3; light.intensity = 0.5 * fire.k; light.position.copy(fire.at).addScaledVector(z.subVectors(eye, fire.at).normalize(), 0.34).addScaledVector(up, -0.05) },
    ready(of) { ask(of); return got.get(of) !== 'wait' },
    place(now, grip, eye, his) {
      fire.k = 0; hide(); if (!now) return
      ask(now.of); const main = got.get(now.of); if (!main || typeof main === 'string') return
      const p = small(); if (!grip('l', a, n)) return
      if (now.of === 'mavro') {
        // in his left hand by its foot, the name to the lens
        if (!now.lips) { faceLens(main.body, a, eye, 0.2, -0.12); z.set(0, 0, 1).applyQuaternion(main.body.quaternion); y.set(0, 1, 0).applyQuaternion(main.body.quaternion); main.body.position.copy(a).addScaledVector(z, 0.012).addScaledVector(y, -0.018); main.body.visible = true
          // the one that stands out: where it is in the row, then in his two fingers
          c.set(PACK.x, PACK.top - CIG / 2, PACK.z).applyQuaternion(main.body.quaternion).add(main.body.position); p.cig.quaternion.copy(main.body.quaternion).multiply(q.setFromAxisAngle(x.set(1, 0, 0), Math.PI))
          if (now.drawn > 0 && grip('tr', b, n)) { const k = Math.min(1, now.drawn * 1.6); b.addScaledVector(y, -CIG / 2 + 0.012); p.cig.position.copy(c).lerp(b, k * k * (3 - 2 * k)) } else p.cig.position.copy(c)
          p.cig.visible = true; return }
        if (!grip('m', m, n)) return
        // between his lips: it points where he looks, a little down
        y.copy(n).addScaledVector(up, -0.12).normalize(); p.cig.quaternion.setFromUnitVectors(up, y); p.cig.position.copy(m).addScaledVector(y, CIG / 2 - 0.012); p.cig.visible = true
        c.copy(m).addScaledVector(y, CIG - 0.011)
        if (now.ember > 0) { p.ember.visible = true; p.ember.position.copy(c); p.ember.scale.setScalar(0.022 + 0.014 * now.ember); p.ember.material.opacity = now.ember }
        if (now.flame > 0 && grip('tr', b, n)) { // the match stands in his fingers, its flame straight up whatever the hand does
          x.subVectors(c, b).normalize().addScaledVector(up, 0.7).normalize(); p.match.quaternion.setFromUnitVectors(up, x); p.match.position.copy(b).addScaledVector(x, 0.018); p.match.visible = true
          const w = performance.now() / 1000, f = now.flame * (0.92 + 0.09 * Math.sin(w * 23) + 0.05 * Math.sin(w * 41)); fire.at.copy(b).addScaledVector(x, 0.044); fire.k = f
          for (const v of [p.flame, p.core]) { v.visible = true; v.position.copy(fire.at); v.rotation.set(0.05 * Math.sin(w * 13), 0, 0.09 * Math.sin(w * 9)); v.scale.set(f, f * (1 + 0.16 * Math.sin(w * 17)), f) }
          p.glow.visible = true; p.glow.position.copy(fire.at).addScaledVector(up, 0.012); p.glow.scale.setScalar(0.2 * f); p.glow.material.opacity = 0.26 * f }
        if (now.puff > 0) cloud(p.puffs, now.puff, m, n, 1, 0.32)
        return }
      if (now.of === 'wave') { const w = wave! // held by its foot, its window to the lens; at his ear it is the same hand
        faceLens(main.body, a, eye, 0.1 * (1 - now.ear), -0.12 - 0.5 * now.ear); z.set(0, 0, 1).applyQuaternion(main.body.quaternion); y.set(0, 1, 0).applyQuaternion(main.body.quaternion); main.body.position.copy(a).addScaledVector(z, 0.02).addScaledVector(y, 0.028); main.body.visible = true
        w.needle.position.x = -0.026 + 0.052 * now.dial; w.window.emissiveIntensity = 0.9 * now.glow
        // the rod: where it stands when it is out, and while it is drawn as far as his two fingers have it
        const k = Math.min(1, now.rod); x.set(-0.29 * k, 0.957, 0).normalize().multiplyScalar(0.012 + 0.195 * k)
        if (k > 0 && k < 1 && grip('tr', b, n)) { main.body.updateMatrixWorld(true); c.copy(b); main.body.worldToLocal(c).sub(m.set(-0.03, 0.06, -0.006)); if (c.y > 0.004 && c.length() < 0.26) x.lerp(c, Math.min(1, 6 * k, 6 * (1 - k))) }
        const long = x.length(); w.rod.position.set(-0.03, 0.06, -0.006); w.rod.scale.set(1, long, 1); w.tip.position.copy(w.rod.position).add(x); w.rod.quaternion.setFromUnitVectors(up, x.normalize()); return }
      if (now.of === 'leah') { // both of them his friend's to bring; then one each
        const twin = main.twin!; if (grip('r', b, n)) bottleIn(main.body, b, grip, eye, 0.07, 0.1, now.sip)
        if (!now.mine) bottleIn(twin, a, grip, eye, 0.07, -0.1, false); else if (his?.('r', a, n)) bottleIn(twin, a, his, eye, 0.07, -0.1, now.sip)
        return }
      if (now.of === 'seeds') { faceLens(main.body, a, eye, 0.12, -0.1); z.set(0, 0, 1).applyQuaternion(main.body.quaternion); y.set(0, 1, 0).applyQuaternion(main.body.quaternion); main.body.position.copy(a).addScaledVector(z, 0.066).addScaledVector(y, -0.07); main.body.visible = true
        if (now.seed && grip('tr', b, n)) { p.seed.visible = true; p.seed.position.copy(b); p.seed.rotation.set(0.5, 0.8, 0.9) }
        if (now.fall > 0 && now.fall < 1 && grip('m', m, n)) p.shells.forEach((h, i) => { const t = now.fall * 0.7, w = i ? 1 : -1; h.visible = true; x.crossVectors(up, n).normalize(); h.position.copy(m).addScaledVector(n, 0.02 + 0.28 * t).addScaledVector(x, w * (0.008 + 0.09 * t)).addScaledVector(up, 0.12 * t - 2.6 * t * t); h.rotation.set(9 * t * w, 5 * t, 7 * t) })
        return }
      // the bottle: his fist is round its body
      bottleIn(main.body, a, grip, eye, 0.085, -0.2, now.away && now.off >= 1)
      c.copy(main.body.position).addScaledVector(y, CAP_FROM)
      const cap = main.cap
      if (cap && now.off < 1) { cap.visible = true; cap.quaternion.copy(main.body.quaternion); cap.position.copy(c)
        if (now.off > 0) { const t = now.off * 1.1; z.subVectors(eye, a).setY(0).normalize(); x.crossVectors(up, z); cap.position.addScaledVector(x, -0.34 * t).addScaledVector(up, 0.75 * t - 1.35 * t * t).addScaledVector(z, 0.16 * t); cap.rotateX(9 * t); cap.rotateZ(6 * t) }
        else if (now.lever > 0) { cap.rotateZ(0.32 * now.lever); cap.position.addScaledVector(y, 0.004 * now.lever) } }
      if (!now.away && grip('tr', b, n)) { p.key.visible = true
        // its eye is on the cap until the cap has gone; its bar runs to his hand
        const on = 1 - Math.min(1, now.off * 6); x.copy(c).addScaledVector(y, 0.012); m.copy(b).lerp(x, on); z.subVectors(b, x); if (z.lengthSq() < 1e-6) z.set(1, 0, 0); z.normalize(); if (on < 1) z.lerp(n, (1 - on) * 0.5).normalize()
        p.key.quaternion.setFromUnitVectors(x.set(1, 0, 0), z); p.key.position.copy(b).addScaledVector(z, -0.05).lerp(m, on) }
      if (now.mist > 0 && now.mist < 1) cloud(p.puffs, now.mist, c, z.copy(up), 0.3, 0.5)
    }}
}
/** a soft round of breath, or of light */
function round(): THREE.DataTexture {
  const s = 48, px = new Uint8Array(s * s * 4); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const d = Math.hypot(i - s / 2 + 0.5, j - s / 2 + 0.5) / (s / 2), k = Math.max(0, 1 - d), e = (j * s + i) * 4; px[e] = px[e + 1] = px[e + 2] = 255; px[e + 3] = 255 * k * k * (3 - 2 * k) }
  const t = new THREE.DataTexture(px, s, s); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t }
