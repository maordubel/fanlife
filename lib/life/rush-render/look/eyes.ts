/**
 * LIFE · through his eyes: the look on the glass and the body under it (hood/eyes.ts holds the rules, pure).
 *
 * There is no second pair of hands. The one body the game draws of him stays where it is, with his skin, his sleeves, his
 * watch and his shoes; only what grows on his head is off the lens while the lens is in it (it still throws its shadow),
 * and his own two hands are asked into the foot of the picture as he goes.
 */
import * as THREE from 'three'
import {eyesFov, handAt, lookBy, lookFrom, lookStep, type Look} from '../../hood/eyes'

type P3 = {x: number; y: number; z: number}
const HEAD_BONE = /^(head|eye_|jaw|hair_|neck_01$)/i
export type Eyes = {
  /** the lens is in his head now (a move in or out counts from the first frame of it) */ readonly on: boolean
  readonly yaw: number
  open(yaw: number): void; close(): void
  by(dyaw: number, dpitch: number): void
  step(dt: number, side: number, speed: number, quick: boolean, reduced: boolean): void
  /** where his hands go this frame, for `pose`; null when they are his own (a pose of its own, the bicycle) */
  hands(eye: P3, tall: number, aspect: number): {reach: P3; reachL: P3; palm: true}
  /** the lens itself. `eye`: between his eyes, standing */
  lens(cam: THREE.PerspectiveCamera, eye: P3): void
  /** his head and what is on it, off the lens or on it */
  head(fig: THREE.Object3D, off: boolean, shade: number): void
}

/** does this mesh live on his head: a skinned one by the bones that carry it, a plain one by what it hangs from */
function onHead(o: THREE.Object3D): boolean {
  const u = o.userData as {onHead?: boolean}; if (u.onHead !== undefined) return u.onHead
  const sk = o as THREE.SkinnedMesh
  if (sk.isSkinnedMesh) {
    const wi = sk.geometry.getAttribute('skinIndex'), ww = sk.geometry.getAttribute('skinWeight'); if (!wi || !ww) return (u.onHead = false)
    let head = 0, all = 0; const step = Math.max(1, Math.floor(wi.count / 160))
    for (let i = 0; i < wi.count; i += step) { let best = 0, w = -1; for (let k = 0; k < 4; k++) { const v = ww.getComponent(i, k); if (v > w) { w = v; best = wi.getComponent(i, k) } } all++; if (HEAD_BONE.test(sk.skeleton.bones[best]?.name ?? '')) head++ }
    return (u.onHead = head > all * 0.6)
  }
  for (let p = o.parent; p; p = p.parent) if ((p as THREE.Bone).isBone) return (u.onHead = HEAD_BONE.test(p.name))
  return (u.onHead = false)
}

export function createEyes(): Eyes {
  let look: Look = lookFrom(0), on = false, beat = 0, up = 0, quickK = 0, bob = 0
  const off: THREE.Object3D[] = []; let of: THREE.Object3D | null = null, shadeAt = 0
  const back = () => { for (const o of off) { o.layers.enable(0); o.layers.disable(shadeAt) } off.length = 0; of = null }
  return {
    get on() { return on }, get yaw() { return look.y },
    open(yaw) { if (!on) { look = lookFrom(yaw); up = 0; beat = 0; quickK = 0 } on = true },
    close() { on = false },
    by(dyaw, dpitch) { look = lookBy(look, dyaw, dpitch) },
    step(dt, side, speed, quick, reduced) {
      look = lookStep(look, dt, side, speed > 0.4)
      beat += dt * (5.4 + speed * 1.15)
      const want = speed < 0.4 ? 0 : quick ? 1 : 0.86; up += (want - up) * Math.min(1, dt * (want > up ? 5 : 2.2)); if (up < 0.002) up = 0
      quickK += ((quick ? 1 : 0) - quickK) * Math.min(1, dt * 3)
      bob = reduced ? 0 : Math.sin(beat * 2) * 0.011 * Math.min(speed / 4, 1.3)
    },
    hands(eye, tall, aspect) {
      const k = tall / 1.78, half = (eyesFov(aspect) * Math.PI) / 360, sx = Math.sin(look.y), cz = Math.cos(look.y)
      const at = (s: 1 | -1): P3 => { const h = handAt(s, up, beat, half); return {x: eye.x + (sx * h.ahead - cz * h.side) * k, y: eye.y - h.down * k, z: eye.z + (cz * h.ahead + sx * h.side) * k} }
      return {reach: at(1), reachL: at(-1), palm: true}
    },
    lens(cam, eye) {
      const sx = Math.sin(look.y), cz = Math.cos(look.y), lean = 0.07 + 0.09 * Math.max(0, -look.p)
      cam.position.set(eye.x + sx * lean, eye.y + bob, eye.z + cz * lean)
      cam.rotation.order = 'YXZ'; cam.rotation.set(look.p, look.y + Math.PI, 0)
      cam.fov = eyesFov(cam.aspect, quickK)
    },
    head(fig, hide, shade) {
      if (of && (!hide || of !== fig)) back()
      if (!hide) return
      of = fig; shadeAt = shade
      // (every frame: a look, a hat or a new cut of hair comes in on the lens's own layer)
      fig.traverse(o => { if ((o as THREE.Mesh).isMesh && o.layers.isEnabled(0) && onHead(o)) { o.layers.disable(0); o.layers.enable(shade); off.push(o) } })
    },
  }
}
