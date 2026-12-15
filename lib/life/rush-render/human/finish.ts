import * as THREE from 'three'
import {contour, shadeSkin} from './skin'

type Finish = 'skin' | 'hair' | 'cloth' | 'leather' | 'eye' | 'metal'
export function surface(name: string): Finish | null {
  if (name === 'skin') return 'skin'
  if (name === 'hair' || /_(hair2?|brows|lashes|beard|moustache)$/.test(name)) return 'hair'
  if (name.endsWith('_eyes')) return 'eye'
  if (name.endsWith('_shoes') || name === 'acc_backpack') return 'leather'
  if (name.startsWith('acc_glasses') || name === 'look_bangles') return 'metal'
  if (/^tint_|_clothes|^acc_(cap|beanie)|^look_apron/.test(name)) return 'cloth'
  return null
}

const finished = new WeakSet<THREE.Material>()
// A troupe owns these clones. Reuse the same program for every face, haircut and outfit of a given kind.
export function detail(m: THREE.MeshStandardMaterial, lite = false, finish = surface(m.name)) {
  if (!finish || finished.has(m)) return
  finished.add(m)
  if (finish === 'skin') { shadeSkin(m, true); return }
  if (finish === 'eye') {
    m.roughness = .19; m.envMapIntensity = 1.12
    m.color.multiplyScalar(.94)
    // Reflected sky on the cornea stays proportional to the incident light.
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 eyeRay = reflect(-normalize(vViewPosition), normal);
        float skyDot = max(0.0, dot(eyeRay, normalize(vec3(-.44, .54, .72))));
        float lightLevel = min(.6, dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(.3, .6, .1)));
        outgoingLight += vec3(.72,.86,1.) * lightLevel * (.16 * smoothstep(.1,.8,eyeRay.y) + 1.65 * pow(skyDot, 60.));
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => 'life-cornea'
    m.needsUpdate = true
    return
  }
  if (finish === 'metal') { m.roughness = .34; m.metalness = .38; return }
  if (finish === 'hair') {
    const fine = /_(brows|lashes)$/.test(m.name)
    if (!fine || m.alphaTest > 0) {
      m.alphaTest = fine ? .33 : .37
      m.alphaToCoverage = false
      m.transparent = false
      m.depthWrite = true
      m.side = THREE.DoubleSide
    }
    m.roughness = fine ? .86 : .76
    if (/_(beard|moustache)$/.test(m.name)) m.color.lerp(new THREE.Color('#493229'), .25)
  }
  if (finish === 'cloth') m.roughness = .88
  if (finish === 'leather') m.roughness = .53
  m.metalness = 0
  m.onBeforeCompile = shader => {
    shader.fragmentShader = contour(shader.fragmentShader, true)
    // Anchor the threads to the original UVs so the pattern follows animation.
    // Filter away the weave before a thread projects to less than two pixels.
    if (finish === 'cloth' && !lite) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          vec2 loom = vMapUv * vec2(256.0, 328.0);
          vec2 stepSize = fwidth(loom);
          float detailFade = 1.0 - smoothstep(.18, .49, max(stepSize.x, stepSize.y));
          float yarn = sin(6.28318 * loom.x) * cos(6.28318 * loom.y);
          diffuseColor.rgb *= 1.0 + .095 * yarn * detailFade;
        #endif`)
    }
    if (finish === 'leather') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        outgoingLight *= mix(.74, 1.08, smoothstep(-.45, .45, lifeUp));
        outgoingLight += vec3(.22,.19,.16) * lifeLight * pow(lifeEdge, 3.);
        #include <opaque_fragment>`)
    }
    if (finish === 'hair') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb += vec3(.017,.011,.008) * (1.0 - smoothstep(.0,.11,diffuseColor.g));`)
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float sheenBand = pow(max(0.0, 1.0 - abs(lifeUp - .52)), 5.0);
        outgoingLight += sheenBand * (outgoingLight * .25 + vec3(.085, .075, .063) * lifeLight);
        #include <opaque_fragment>`)
    }
  }
  m.customProgramCacheKey = () => 'life-detail-' + finish + (lite ? '-lite' : '')
  m.needsUpdate = true
}
