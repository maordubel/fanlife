/**
 * LIFE · the look: RAIN (rule life-rain-is-seen). One drawing, nothing uploaded a frame: a field of thin streaks stacked twice, sliding
 * down by its own height and starting again round the lens, and the rings the drops leave on the pavement under them. A streak is a
 * hair on the screen at every distance (the near ones were white bars across his face) and none falls within a step of the lens.
 * Under a roof nothing falls. With reduced motion the sky and the road tell it, and nothing moves.
 */
import * as THREE from 'three'

const W = 24, H = 13, FALL = 11.5, RINGS = 11
export type Rain = {/** `k` 0 dry … 1 raining; `covered` = the lens is under a roof; `floor` = the ground he stands on */ update(o: {k: number; dt: number; cam: THREE.PerspectiveCamera; covered: boolean; floor: number}): void}
export function createRain(o: {scene: THREE.Scene; keep: <T extends {dispose(): void}>(x: T) => T; lite: boolean; rnd: () => number}): Rain {
  let mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null = null, y = 0
  const f = new THREE.Vector3(), u = {uFall: {value: 0}, uFloor: {value: 0}, uT: {value: 0}, uAsp: {value: 0.46}}
  const build = () => {
    const n = o.lite ? 1000 : 2200, r = o.lite ? 260 : 520, all = n * 2 + r, p = new Float32Array(all * 12), a = new Float32Array(all * 12), ix = new Uint16Array(all * 6)
    const quad = (i: number, at: readonly number[], how: readonly number[]) => { p.set(at, i * 12); a.set(how, i * 12); const v = i * 4; ix.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6) }
    // (how: across −1/1, along 0/1, and for a ring on the ground its own moment 1…2)
    for (let i = 0; i < n; i++) { const x = (o.rnd() - 0.5) * W, z = (o.rnd() - 0.5) * W, y0 = o.rnd() * H, long = 0.45 + o.rnd() * 0.4, lean = 0.05
      for (const s of [0, 1]) { const b = y0 + s * H; quad(i * 2 + s, [x, b, z, x, b, z, x + lean, b + long, z, x + lean, b + long, z], [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]) } }
    for (let i = 0; i < r; i++) { const x = (o.rnd() - 0.5) * RINGS, z = (o.rnd() - 0.5) * RINGS, m = 1 + o.rnd() * 0.999; quad(n * 2 + i, [x, 0, z, x, 0, z, x, 0, z, x, 0, z], [-1, -1, m, 1, -1, m, 1, 1, m, -1, 1, m]) }
    const g = o.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aHow', new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1))
    const m = o.keep(new THREE.MeshBasicMaterial({color: '#dbe4ef', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false}))
    m.userData.dayFixed = true
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u)
      sh.vertexShader = 'attribute vec3 aHow; uniform float uFall, uFloor, uT, uAsp; varying vec3 vHow; varying float vK;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `vHow = aHow; float life = fract(uT * 1.9 + aHow.z * 7.0); vec3 transformed = position;
          if (aHow.z > 0.5) { float size = 0.02 + 0.075 * life; transformed.xz += aHow.xy * size; transformed.y = uFloor; vHow.z = 1.0 + life; } else transformed.y -= uFall;`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          float d = gl_Position.w; if (aHow.z < 0.5) { gl_Position.x += aHow.x * d * clamp(0.0085 / max(d, 0.1), 0.0011, 0.0024) / uAsp; vK = smoothstep(1.5, 3.4, d); } else vK = 1.0 - smoothstep(5.0, 8.5, d);`)
      sh.fragmentShader = 'varying vec3 vHow; varying float vK;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          if (vHow.z > 0.5) { float q = length(vHow.xy); diffuseColor.a *= vK * 1.15 * (2.0 - vHow.z) * smoothstep(0.5, 0.8, q) * (1.0 - smoothstep(0.82, 1.0, q)); }
          else diffuseColor.a *= vK * (1.0 - vHow.y * 0.8);`) }
    m.customProgramCacheKey = () => 'rain'
    mesh = new THREE.Mesh(g, m); mesh.name = 'rain'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.castShadow = mesh.receiveShadow = false; o.scene.add(mesh)
  }
  return {update({k, dt, cam, covered, floor}) {
    const on = k > 0.02 && !covered
    if (!mesh) { if (!on) return; build() }
    mesh!.visible = on
    if (!on) return
    y = (y + dt * FALL) % H; u.uFall.value = y; u.uT.value = (u.uT.value + dt) % 1000
    // (it stands before the lens, a step at a time: a streak lives for two frames, nobody sees the field move)
    cam.getWorldDirection(f); const yaw = Math.atan2(f.x, f.z), ahead = W * 0.3, foot = cam.position.y - H * 0.55
    mesh!.position.set(Math.round((cam.position.x + Math.sin(yaw) * ahead) / 3) * 3, foot, Math.round((cam.position.z + Math.cos(yaw) * ahead) / 3) * 3)
    u.uFloor.value = floor + 0.02 - foot; u.uAsp.value = cam.aspect
    mesh!.material.opacity = 0.42 * k
  }}
}
