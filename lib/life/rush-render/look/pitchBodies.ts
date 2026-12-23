/**
 * LIFE · the men on the grass: the cast's own young man in a football kit (shirt, shorts, bare knees, socks, painted by
 * height), running on the captured run. One draw for all of them, about 650 triangles a man. No face, no number, no name
 * (hood/pitchPlay.ts). Before the match they jog and pass in front of the stand; the plain shapes stand until the body arrives.
 */
import * as T from 'three'
import {loadLodBody} from '../human/kit'
import {bakeLod} from './crowd'
import {lists} from './terracePeople'

export type Player = {x: number; z: number; face: number; run: number; side: 0 | 1}
export type PitchBodies = {readonly up: boolean; lay(men: readonly Player[], y: number, t: number): void; hide(): void; dispose(): void}
/** the captured run at five moments of one stride */
const RUN = [0, 0.2, 0.4, 0.6, 0.8] as const

/** eighteen men warming up on `cx,cz`: they jog a small round each, and stop a while */
export function warmUpMen(cx: number, cz: number, t: number): Player[] {
  return Array.from({length: 18}, (_, i) => {
    const side = (i % 2) as 0 | 1, sd = side ? 1 : -1, a = t * (0.25 + (i % 5) * 0.03) + i * 2.4, r = 1.6 + (i % 4) * 0.7, still = i % 3 === 0
    const x = cx + sd * (9 + (i * 5) % 19), z = cz - 16 + (i * 11) % 36
    return still ? {x, z, side, run: 0, face: a * 0.2} : {x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, side, run: 0.7, face: Math.atan2(-Math.sin(a), Math.cos(a))}
  })
}

export function pitchBodies(parent: T.Object3D, kit: {ours: string; theirs: string; keeper: [string, string]; arrived(): void}): PitchBodies {
  let im: T.InstancedMesh | null = null, live = true, owned: {dispose(): void}[] = []
  const clock = {value: 0}, m4 = new T.Matrix4(), q = new T.Quaternion(), up3 = new T.Vector3(0, 1, 0), p3 = new T.Vector3(), s3 = new T.Vector3()
  const colour = [new T.Color(kit.ours), new T.Color(kit.theirs)], keeper = kit.keeper.map(c => new T.Color(c))
  void Promise.all([lists(), loadLodBody('teen').catch(() => null)]).then(([ls, a]) => {
    if (!live || !ls || !a) return
    const still = bakeLod(a, 'idle_2', 0.3), run = RUN.map(k => bakeLod(a, 'run', k)), all = [still, ...run]
    if (all.some(b => !b) || !still!.map) { all.forEach(b => b?.geo.dispose()); return }
    const g = still!.geo; run.forEach((b, i) => g.setAttribute('aRun' + i, b!.geo.attributes.position!)); g.setIndex(new T.BufferAttribute(ls.get('teen')![1]!, 1))
    g.setAttribute('aMan', new T.InstancedBufferAttribute(new Float32Array(44 * 2), 2))
    const m = new T.MeshStandardMaterial({map: still!.map, roughness: 0.8})
    m.onBeforeCompile = sh => {
      sh.uniforms.uTime = clock
      sh.vertexShader = `uniform float uTime; attribute vec3 aRun0; attribute vec3 aRun1; attribute vec3 aRun2; attribute vec3 aRun3; attribute vec3 aRun4; attribute vec2 aMan; varying float vH; varying float vArm; varying vec3 vKit;\n` + sh.vertexShader
        .replace('#include <begin_vertex>', `
          float f = fract(uTime * 1.45 + aMan.x) * 5.; float k = fract(f);
          vec3 r = f < 1. ? mix(aRun0, aRun1, k) : f < 2. ? mix(aRun1, aRun2, k) : f < 3. ? mix(aRun2, aRun3, k) : f < 4. ? mix(aRun3, aRun4, k) : mix(aRun4, aRun0, k);
          vec3 transformed = mix(position, r, aMan.y);
          vH = position.y; vArm = abs(position.x); vKit = instanceColor;`)
        .replace('#include <color_vertex>', '')
      sh.fragmentShader = 'varying float vH; varying float vArm; varying vec3 vKit;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec3 skinC = vec3(.62, .40, .27);
        vec3 shortsC = dot(vKit, vec3(.333)) > .5 ? vec3(.02) : vec3(.86);
        if (vH < .06) diffuseColor.rgb = vec3(.02);
        else if (vH < .42) diffuseColor.rgb = vKit;
        else if (vH < .60) diffuseColor.rgb = skinC;
        else if (vH < .98 && vArm < .24) diffuseColor.rgb = shortsC;
        else if (vH < 1.18 && vArm >= .24) diffuseColor.rgb = skinC;
        else if (vH < 1.46) diffuseColor.rgb = vKit;`).replace('#include <color_fragment>', '')
    }
    m.customProgramCacheKey = () => 'life-pitch-men'
    im = new T.InstancedMesh(g, m, 44); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(44 * 3), 3); im.count = 0; im.frustumCulled = false; im.name = 'pitch-men'; im.userData.noMirror = true
    owned = [g, m, im]; parent.add(im); kit.arrived()
  })
  return {
    get up() { return !!im },
    lay(men, y, t) {
      if (!im) return
      clock.value = t; im.visible = true; im.count = Math.min(44, men.length)
      const one = im.geometry.attributes.aMan as T.InstancedBufferAttribute
      for (let i = 0; i < im.count; i++) { const m = men[i]!
        im.setMatrixAt(i, m4.compose(p3.set(m.x, y, m.z), q.setFromAxisAngle(up3, m.face), s3.setScalar(1.02 + (i % 4) * 0.02)))
        im.setColorAt(i, men.length === 22 && i % 11 === 0 ? keeper[m.side]! : colour[m.side]!); one.setXY(i, (i * 0.37) % 1, Math.min(1, m.run)) }
      im.instanceMatrix.needsUpdate = im.instanceColor!.needsUpdate = one.needsUpdate = true
    },
    hide() { if (im) im.visible = false },
    dispose() { live = false; im?.removeFromParent(); owned.forEach(o => o.dispose()); im = null },
  }
}
