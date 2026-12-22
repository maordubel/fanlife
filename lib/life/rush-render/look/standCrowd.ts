/**
 * LIFE · the supporters round him on an away stand (docs/rules/life-three-away-grounds.md). The bodies are the characters'
 * own (`standPeople.ts`: a light body of the kit posed once and drawn instanced); this only chooses who is near enough to
 * be one, and moves the choice along with him. Until every body has arrived `taken` is empty, so the cheap figures stay.
 */
import * as T from 'three'
import {loadLodBody, type CastId, type CharAsset} from '../human/kit'
import {bakePose} from './standPeople'
import type {GroundLight, Slot} from '@/lib/life/hood/away/slots'

/** how many real bodies stand round him */
export const CROWD_NEAR = {lite: 30, desk: 84} as const
const IDS: readonly CastId[] = ['father', 'teen', 'mother', 'father_heavy']
const POSES = {up: ['cheer', 0.25], down: ['idle_3', 0.4]} as const
/** a step towards the pitch counts less than one away from it: he looks at the pitch, over the heads in front */
const away2 = (s: Slot, x: number, z: number) => { const dx = s.x - x, dz = s.z - z; return dx * dx * 0.55 + dz * dz * (dz < 0 ? 0.6 : 2.6) }

/** who is near him: the closest places, nobody inside his own step */
export function nearest(slots: readonly Slot[], hero: {x: number; z: number}, n: number): number[] {
  return slots.map((s, i) => [i, away2(s, hero.x, hero.z)] as const).filter(([i]) => Math.hypot(slots[i]!.x - hero.x, slots[i]!.z - hero.z) > 0.62).sort((a, b) => a[1] - b[1]).slice(0, n).map(e => e[0])
}

export type StandCrowd = {group: T.Group; /** the places drawn here, by index: the caller draws nobody there */ taken: () => readonly number[]
  /** he moved, or the end rose; true when `taken` changed */ update(t: number, roar: number, hero: {x: number; z: number}): boolean; dispose(): void}

export function standCrowd(o: {slots: readonly Slot[]; light: GroundLight; dim: number; hero: {x: number; z: number}; lite: boolean; tops: readonly string[]; /** the tops of one place's own side, where a road has several */ topsOf?: (i: number) => readonly string[] | undefined; /** fewer than the stand's */ most?: number; load?: (id: CastId) => Promise<CharAsset>}): StandCrowd {
  const group = new T.Group(), N = Math.min(o.most ?? 1e9, o.lite ? CROWD_NEAR.lite : CROWD_NEAR.desk), trash: {dispose(): void}[] = [], uT = {value: 0}, uRoar = {value: 0}
  group.name = 'away-near'; let alive = true, taken: number[] = [], at = {x: 1e9, z: 1e9}, rose = -1, dirty = true
  const sets = new Map<string, T.InstancedMesh[]>(), cols = o.tops.map(h => new T.Color(h)), light = new T.Color(o.light.tint).multiplyScalar(o.dim)
  const seedOf = (i: number) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s) }
  const load = o.load ?? loadLodBody
  void Promise.all(IDS.map(id => load(id).catch(() => null))).then(list => {
    if (!alive) return
    IDS.forEach((id, k) => { const a = list[k]; if (!a) return
      for (const pose of ['up', 'down'] as const) { const parts = bakePose(a, POSES[pose][0], POSES[pose][1]); if (!parts) continue
        sets.set(`${id}|${pose}`, parts.map(p => { const m = new T.MeshBasicMaterial({map: p.map, vertexColors: true, alphaTest: p.cut, side: p.double ? T.DoubleSide : T.FrontSide, fog: false, toneMapped: false, color: light})
          m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.uniforms.uRoar = uRoar
            sh.vertexShader = `${p.tint === 'mask' ? 'attribute vec3 aMask;\n' : ''}uniform float uT;\nuniform float uRoar;\n` + sh.vertexShader
              .replace('#include <color_vertex>', p.tint === 'mask' ? 'vColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, aMask.r) * mix(vec3(1.0), instanceColor.xyz * 0.62, aMask.b);' : p.tint ? 'vColor.xyz = color.xyz * instanceColor.xyz;' : 'vColor.xyz = color.xyz;')
              .replace('#include <begin_vertex>', `vec3 transformed = vec3(position); float who = fract(sin(dot(instanceMatrix[3].xz, vec2(12.99, 78.23))) * 437.58);
                transformed.x += sin(uT * 1.5 + who * 9.0) * 0.02 * position.y; transformed.z += cos(uT * 1.1 + who * 7.0) * 0.012 * position.y;
                transformed.y += abs(sin(uT * (3.1 + who) + who * 20.0)) * (0.008 + 0.1 * uRoar * step(0.3, who));`) }
          m.customProgramCacheKey = () => 'life-stand-crowd-' + (p.tint ?? 'plain')
          const im = new T.InstancedMesh(p.geo, m, N); im.count = 0; im.frustumCulled = false; im.userData = {role: 'crowd', dayFixed: true}
          im.setColorAt(0, cols[0]!); trash.push(p.geo, m, im); group.add(im); return im })) } })
    dirty = sets.size > 0
  })
  const one = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p3 = new T.Vector3(), s3 = new T.Vector3()
  return {group, taken: () => taken,
    update(t, roar, hero) {
      uT.value = t; uRoar.value = roar
      const high = roar > 0.5 ? 1 : 0; if (!sets.size || (!dirty && high === rose && Math.hypot(hero.x - at.x, hero.z - at.z) < 0.9)) return false
      dirty = false; rose = high; at = {x: hero.x, z: hero.z}; taken = nearest(o.slots, hero, N)
      for (const l of sets.values()) for (const im of l) im.count = 0
      const keys = [...sets.keys()]
      for (const i of taken) { const s = o.slots[i]!, r = seedOf(i), pose = r < (high ? 0.8 : 0.3) ? 'up' : 'down', want = `${IDS[Math.floor(seedOf(i + 0.5) * IDS.length)]!}|${pose}`, l = sets.get(want) ?? sets.get(keys[0]!)!
        const h = 0.95 + seedOf(i + 0.2) * 0.1, own = o.topsOf?.(i), c = own ? one.set(own[Math.floor(seedOf(i + 0.7) * own.length)]!) : cols[Math.floor(seedOf(i + 0.7) * cols.length)]!
        for (const im of l) { im.setMatrixAt(im.count, m4.compose(p3.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.yaw + (r - 0.5) * 0.5), s3.setScalar(h))); im.setColorAt(im.count, c); im.count++ } }
      for (const l of sets.values()) for (const im of l) { im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true }
      return true
    },
    dispose() { alive = false; trash.forEach(d => d.dispose()); group.removeFromParent() }}
}

/** the figure for the rows farther off: round head and hair, shoulders, two arms that can rise, two legs. `aPart`: 0 trousers, 1 top, 2 skin, 3 hair; `aArm`: the side */
export function rowBody(): T.BufferGeometry {
  const P: number[] = [], K: number[] = [], A: number[] = [], I: number[] = []
  const tube = (rings: readonly (readonly [number, number, number, number, number])[], n: number, part: number, arm = 0, capTop = false) => { const b = P.length / 3   // x, y, z, rx, rz
    for (const [x, y, z, rx, rz] of rings) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + Math.PI / n; P.push(x + Math.cos(a) * rx, y, z + Math.sin(a) * rz); K.push(part); A.push(arm) }
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const q = b + r * n + i, s = b + r * n + (i + 1) % n; I.push(q, q + n, s, s, q + n, s + n) }
    if (capTop) { const c = P.length / 3, t = rings[rings.length - 1]!, l = b + (rings.length - 1) * n; P.push(t[0], t[1] + 0.012, t[2]); K.push(part); A.push(arm); for (let i = 0; i < n; i++) I.push(l + i, c, l + (i + 1) % n) } }
  for (const s of [-1, 1]) { tube([[s * 0.095, 0, 0.02, 0.055, 0.085], [s * 0.095, 0.5, 0, 0.066, 0.07], [s * 0.085, 0.93, 0, 0.088, 0.1]], 5, 0)
    tube([[s * 0.24, 1.42, 0, 0.055, 0.06], [s * 0.285, 1.12, 0.01, 0.046, 0.05]], 5, 1, s); tube([[s * 0.285, 1.13, 0.01, 0.038, 0.042], [s * 0.29, 0.82, 0.05, 0.032, 0.036]], 4, 2, s) }
  tube([[0, 0.86, 0, 0.165, 0.115], [0, 1.12, 0, 0.165, 0.11], [0, 1.36, 0, 0.215, 0.12], [0, 1.45, 0, 0.16, 0.09], [0, 1.49, 0, 0.06, 0.06]], 8, 1, 0, true)
  tube([[0, 1.46, 0, 0.05, 0.052], [0, 1.53, 0.012, 0.062, 0.07], [0, 1.62, 0.016, 0.077, 0.092], [0, 1.7, 0.006, 0.07, 0.084]], 7, 2, 0, true)
  // the hair sits back: low on the neck, high over the brow
  const from = P.length / 3; tube([[0, 1.56, -0.028, 0.079, 0.078], [0, 1.67, -0.014, 0.084, 0.096], [0, 1.745, -0.004, 0.06, 0.074]], 7, 3, 0, true)
  for (let i = from; i < P.length / 3; i++) { const z = P[i * 3 + 2]!, y = P[i * 3 + 1]!; if (z > 0 && y < 1.7) P[i * 3 + 1] = Math.min(1.715, y + z * 1.6) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aPart', new T.Float32BufferAttribute(K, 1)); g.setAttribute('aArm', new T.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeVertexNormals()
  return g
}
