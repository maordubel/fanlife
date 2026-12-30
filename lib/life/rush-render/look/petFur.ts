/**
 * LIFE · short hair that stands off the body (owner, 30.12.2026: "he looks like a china doll"): the animal's own mesh drawn again
 * a few times, each a little further out along the skin and cut to strands, so the edge of him is hair against the street and not
 * a line. One draw, its skeleton and shape his own; only on the animal the hero stands beside (the painted hair does the rest).
 * Where the hair is long and which way it lies comes from the resting body: long on the chest and under the tail, short on the face and the paws.
 */
import * as THREE from 'three'

type Keep = <T extends {dispose(): void}>(x: T) => T
export const FUR = {layers: 7, long: 0.0105, strands: 1700} as const
/** `tall`: the resting animal's height in metres (its mesh is kept in numbers of its own) */
export function furLayers(body: THREE.SkinnedMesh, keep: Keep, tall: number): THREE.SkinnedMesh {
  const from = body.geometry, g = keep(new THREE.InstancedBufferGeometry()); g.index = from.index
  for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) { const a = from.getAttribute(k); if (a) g.setAttribute(k, a) }
  g.instanceCount = FUR.layers; g.setAttribute('aLayer', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({length: FUR.layers}, (_, i) => (i + 1) / FUR.layers)), 1))
  from.computeBoundingBox(); const b = from.boundingBox!, unit = (b.max.y - b.min.y) / tall
  const was = body.material as THREE.MeshStandardMaterial, m = keep(was.clone()); m.side = THREE.FrontSide; m.metalness = 0; m.metalnessMap = null; m.roughnessMap = null; m.roughness = 0.64; m.envMapIntensity = 0.5
  m.onBeforeCompile = s => {
    s.uniforms.uUnit = {value: unit}; s.uniforms.uLow = {value: b.min.y}; s.uniforms.uMid = {value: (b.min.x + b.max.x) / 2}; s.uniforms.uHead = {value: b.max.z}
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLayer; uniform float uUnit, uLow, uMid, uHead; varying float vLayer, vLong; varying vec2 vHair;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 r = vec3(position.x - uMid, position.y - uLow, uHead - position.z) / uUnit; // metres: across, up, back from his nose
        float leg = 1. - smoothstep(.20, .34, r.y), face = 1. - smoothstep(.13, .24, r.z), chest = smoothstep(.20, .26, r.z) * (1. - smoothstep(.30, .42, r.z)) * smoothstep(.2, .75, objectNormal.z) * (1. - leg), rump = smoothstep(.1, .8, -objectNormal.z) * smoothstep(.7, .8, r.z);
        float ln = mix(1., .30, leg) * mix(1., .22, face) + .7 * chest + .45 * rump;
        vec3 lie = vec3(0., -.42 - .9 * leg - .9 * chest, -1. + .85 * leg + .9 * chest); lie = normalize(lie - objectNormal * dot(lie, objectNormal) + 1e-4);
        vLayer = aLayer; vLong = ln; vHair = uv * ${FUR.strands.toFixed(1)};
        transformed += (objectNormal * aLayer * .62 + lie * aLayer * aLayer * 1.1) * ln * ${FUR.long} * uUnit; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vLayer, vLong; varying vec2 vHair;
      float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 cell = floor(vHair), in1 = fract(vHair) - .5; float hr = h12(cell), hh = h12(cell + 71.);
      { float tall = mix(.35, 1., hr), thick = .52 * (1. - vLayer / tall * .75); vec2 off = (vec2(hh, h12(cell + 13.)) - .5) * .4;
        // (his collar, his eyes and his nose have no hair: the sheet's foot, and what is not coat)
        if (vMapUv.y < .05 || vLong < .3 || diffuseColor.r > .055 || vLayer > tall || length(in1 - off) > thick) discard;
        diffuseColor.rgb = diffuseColor.rgb * mix(.7, 1.25, vLayer) * mix(.85, 1.15, hh) + vec3(.004, .0037, .0034) * vLayer; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n      normal = normalize(normal + (vec3(hh, hr, .5) - .5) * .28);')
  }
  m.customProgramCacheKey = () => 'pet-fur-layers'
  const f = new THREE.SkinnedMesh(g, m); f.name = 'pet-fur'; f.bind(body.skeleton, body.bindMatrix); f.bindMode = body.bindMode; f.castShadow = false; f.receiveShadow = true; f.frustumCulled = false
  f.position.copy(body.position); f.quaternion.copy(body.quaternion); f.scale.copy(body.scale); body.parent!.add(f); return f
}
