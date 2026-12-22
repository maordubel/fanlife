/**
 * LIFE · the far body: a person past the middle distance as one low shape in his shirt's colour (about a hundred
 * triangles), instanced, so a street of far people is one draw and a few thousand triangles (rule life-day-and-weight §5,
 * skill life-street-weight: "a far thing drawn as a near thing"). The street's crowd (look/crowd.ts), the troupe's people
 * past FAR_BODY (human.ts) and the stage's plain people past it all wear this one shape.
 * Vertex colours carry the trousers, the skin and the hair; `aTint` marks the top, which takes the instance's colour.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {HAIR, PANTS, SKIN_TONES} from '../palette'

/** past this many metres from the lens a person who is not skinned wears the far body: a phone's alone (a desk draws
 *  every person as he was drawn before, review of #898) */
export const FAR_BODY = {lite: 25} as const
/** the far body's own height, metres (an instance scale of height / FAR_BODY_H stands him at his height) */
export const FAR_BODY_H = 1.74

/** the shape, merged once: legs, a tapered top, arms, a head and a hair cap */
export function farBodyGeometry(): THREE.BufferGeometry {
  const part = (g: THREE.BufferGeometry, col: string, tint: number) => {
    const n2 = g.toNonIndexed(); g.dispose()
    const n = n2.attributes.position!.count, c = new THREE.Color(col), cs = new Float32Array(n * 3), ts = new Float32Array(n)
    for (let i = 0; i < n; i++) { cs.set([c.r, c.g, c.b], i * 3); ts[i] = tint }
    n2.setAttribute('color', new THREE.BufferAttribute(cs, 3)); n2.setAttribute('aTint', new THREE.BufferAttribute(ts, 1)); n2.deleteAttribute('uv'); return n2
  }
  const parts = [
    part(new THREE.BoxGeometry(0.15, 0.82, 0.17).translate(-0.1, 0.41, 0), PANTS[1]!, 0), part(new THREE.BoxGeometry(0.15, 0.82, 0.17).translate(0.1, 0.41, 0), PANTS[1]!, 0),
    part(new THREE.CylinderGeometry(0.2, 0.17, 0.6, 6).translate(0, 1.1, 0), '#ffffff', 1),
    part(new THREE.BoxGeometry(0.09, 0.56, 0.1).translate(-0.26, 1.08, 0), '#ffffff', 1), part(new THREE.BoxGeometry(0.09, 0.56, 0.1).translate(0.26, 1.08, 0), '#ffffff', 1),
    part(new THREE.IcosahedronGeometry(0.115, 0).translate(0, 1.58, 0), SKIN_TONES[2]!, 0), part(new THREE.BoxGeometry(0.2, 0.09, 0.2).translate(0, 1.68, -0.01), HAIR[1]!, 0),
  ]
  const g = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); g.computeVertexNormals(); return g
}

/** the vertex shader's colour: the vertex colour, its top (`aTint`) multiplied by the instance's colour */
export const TINT_VERTEX = `vColor = vec3(1.0);
    #ifdef USE_COLOR
    vColor *= color;
    #endif
    #ifdef USE_INSTANCING_COLOR
    vColor.xyz = mix(vColor.xyz, vColor.xyz * instanceColor.xyz, aTint);
    #endif`

/** a plain lit material for the far body (the crowd keeps its own, which also relights) */
export function farBodyMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.82})
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute float aTint;\n' + sh.vertexShader.replace('#include <color_vertex>', TINT_VERTEX) }
  m.customProgramCacheKey = () => 'life-far-body'
  return m
}

/**
 * A pool of far bodies drawn in one call: `begin()` each frame, `put()` everyone past the distance, `end()`. The slots
 * are packed (`count` = who is drawn; never an instance scaled to nothing), and a slot is re-coloured only when somebody
 * else moves into it or his top's colour (the Color passed) changes.
 */
export function farBodies(cap: number, geo: THREE.BufferGeometry = farBodyGeometry(), mat: THREE.Material = farBodyMaterial()) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, cap))
  im.name = 'people-far'; im.count = 0; im.frustumCulled = false; im.castShadow = false
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  im.setColorAt(0, new THREE.Color('#ffffff'))
  const owner: unknown[] = new Array(Math.max(1, cap)).fill(null), tone: (THREE.Color | null)[] = new Array(Math.max(1, cap)).fill(null), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  let n = 0, dirty = false
  return {
    mesh: im,
    begin() { n = 0; dirty = false },
    /** false when the pool is full (the caller draws him its own way) */
    put(who: unknown, x: number, y: number, z: number, yaw: number, height: number, top: THREE.Color): boolean {
      if (n >= cap) return false
      const k = height / FAR_BODY_H
      im.setMatrixAt(n, m4.compose(p3.set(x, y, z), q.setFromAxisAngle(up, yaw), s3.set(k, k, k)))
      if (owner[n] !== who || tone[n] !== top) { owner[n] = who; tone[n] = top; im.setColorAt(n, top); dirty = true }
      n++
      return true
    },
    end() { im.count = n; im.instanceMatrix.needsUpdate = true; if (dirty && im.instanceColor) im.instanceColor.needsUpdate = true },
    get count() { return n },
    dispose() { im.removeFromParent(); im.dispose() },
  }
}
