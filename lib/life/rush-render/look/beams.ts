/**
 * LIFE · what a car's lamps lay on the road after dark: the two headlamps' pool in front of it, and the red wash behind it
 * while it brakes. The road's own picture made brighter by the lamp (its stones and its patches show in the light, it is
 * not a pale sheet laid over them): one draw for every car in the picture, and not one more lamp in the scene (a lamp more
 * or less rebuilds every shader, `lightKeeper.ts`). No yellow in it (rule life-light-no-yellow).
 */
import * as THREE from 'three'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type Beams = {begin(): void; /** a car's lamps: its place, the way it is drawn (nose to +x at 0), half its length, how hard it brakes, metres from the lens */ lay(x: number, z: number, yaw: number, nose: number, brake: number, far: number): void; end(): void; readonly count: number}

/** how much light falls at `u` metres ahead of the bumper and `s` metres to the side: two cones that meet, brightest just ahead */
export function beamAt(u: number, s: number): number {
  if (u <= 0) return 0
  const one = (o: number) => { const w = 0.4 + u * 0.17, d = (s - o) / w; return Math.exp(-d * d * 1.6) }
  const near = 1 - Math.exp(-u * 1.1), far = Math.exp(-((u / 6.2) ** 2))
  return Math.min(1, (one(0.55) + one(-0.55)) * 0.62) * near * far
}
export const BEAM = {long: 13, wide: 7.5} as const

export function createBeams(scene: THREE.Object3D, keep: Keep, cars: number, reach: number, /** the wash behind it: never a colour the club bans */ stop = '#ff2a18'): Beams {
  // one small picture: the light alone, black where there is none
  const W = 32, H = 64, px = new Uint8Array(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const edge = Math.min(1, x / 3, (W - 1 - x) / 3, y / 3, (H - 1 - y) / 5), v = beamAt((y + 0.5) / H * BEAM.long, ((x + 0.5) / W - 0.5) * BEAM.wide) * edge, i = (y * W + x) * 4
    px[i] = px[i + 1] = px[i + 2] = Math.round(255 * v); px[i + 3] = 255
  }
  const map = keep(new THREE.DataTexture(px, W, H)); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true
  // lies on the road, its foot at the bumper, its length along +x (a car is drawn nose to +x)
  const g = keep(new THREE.PlaneGeometry(BEAM.wide, BEAM.long).translate(0, BEAM.long / 2, 0).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2))
  const im = new THREE.InstancedMesh(g, keep(new THREE.MeshBasicMaterial({map, transparent: true, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})), cars * 2)
  im.name = 'car-beams'; im.frustumCulled = false; im.renderOrder = 2; im.count = 0; im.visible = false; im.userData.noMirror = true
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color()
  im.setColorAt(0, c.set('#ffffff')); scene.add(im)
  let n = 0
  const put = (x: number, z: number, yaw: number, off: number, long: number, wide: number) => { q.setFromAxisAngle(up, yaw); im.setMatrixAt(n, m.compose(p.set(x + Math.cos(yaw) * off, 0.07, z - Math.sin(yaw) * off), q, s.set(long, 1, wide))) }
  return {
    get count() { return n },
    begin() { n = 0 },
    lay(x, z, yaw, nose, brake, far) {
      const k = 1 - THREE.MathUtils.smoothstep(far, reach * 0.6, reach); if (k <= 0.01 || n >= cars * 2) return
      put(x, z, yaw, nose, 1, 1); im.setColorAt(n++, c.set('#ffe6d6').multiplyScalar(8 * k))
      if (brake > 0.15 && n < cars * 2) { put(x, z, yaw + Math.PI, nose, 0.42, 0.7); im.setColorAt(n++, c.set(stop).multiplyScalar(4.5 * k * brake)) }
    },
    end() { im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true } },
  }
}
