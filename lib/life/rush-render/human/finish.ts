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

/** the trousers of a look (`<look>_clothes_0`, `<look>_clothes`): the bottom half MakeHuman dressed, worn as denim */
export const denim = (name: string) => /_clothes(_0)?$/.test(name)
/** how far a dyed trouser's indigo texels are lifted to the cloth's light grey before the colour multiplies them */
export const DYE_GAIN = 4.2

const finished = new WeakSet<THREE.Material>()
// A troupe owns these clones. Reuse the same program for every face, haircut and outfit of a given kind.
export function detail(m: THREE.MeshStandardMaterial, lite = false, finish = surface(m.name)) {
  if (!finish || finished.has(m)) return
  finished.add(m)
  if (finish === 'skin') { shadeSkin(m, true); return }
  if (finish === 'eye') {
    m.roughness = .3; m.envMapIntensity = .5 // (the sky in them turned the whites of brown eyes blue in the street, 27.12.2026)
    m.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute vec2 irisPlane; varying vec2 vIris;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvIris = irisPlane;')
      shader.fragmentShader = 'varying vec2 vIris;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec2 irisPos = vIris - vec2(0.,.016);
        float radius = length(irisPos);
        float spokes = sin(atan(irisPos.y,irisPos.x+.00001)*31.0+radius*28.0);
        float irisAA = clamp(.5 * fwidth(radius), .02, .08);
        float iris = 1.0 - smoothstep(.2 - irisAA, .2 + irisAA, radius);
        float pupilAA = clamp(.5 * fwidth(radius), .014, .045);
        float pupil = 1.0 - smoothstep(.078 - pupilAA, .078 + pupilAA, radius);
        float limbus = smoothstep(.143,.19,radius);
        // the colour of his eyes is his, whatever colour the kit's own picture of an eye is
        vec3 seen = diffuseColor.rgb; seen = mix(seen, diffuse * dot(seen, vec3(.33)) / max(.001, dot(diffuse, vec3(.33))), 1.0 - step(.98, min(diffuse.r, min(diffuse.g, diffuse.b))));
        vec3 pigment = clamp(seen * .5 + vec3(.042,.022,.013), vec3(.03), vec3(.29,.215,.16));
        pigment *= (1.0 - .64 * limbus) * (1.01 - vIris.y * 1.55 + .073*spokes);
        vec3 sclera = mix(diffuseColor.rgb,vec3(.56,.525,.49),.72);
        diffuseColor.rgb = mix(sclera, mix(pigment,vec3(.009,.006,.005),pupil),iris);
        diffuseColor.rgb *= 1.0 - .44 * smoothstep(.018,.19,vIris.y);
      `).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance = mix(totalEmissiveRadiance, diffuseColor.rgb * dot(emissive, vec3(.33)), iris); // nor does the kit's picture glow through it
      `).replace('#include <opaque_fragment>', `
        float glintWidth = clamp(.5 * fwidth(vIris.x), .012, .05);
        float catchlight = (1.0 - smoothstep(max(0., .02 - glintWidth), .02 + glintWidth, length(vIris - vec2(.061,.076)))) * (.032 / (.02 + glintWidth));
        outgoingLight += vec3(.9,.95,1.) * catchlight * min(.9, .8 * length(irradiance));
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => 'life-cornea'
    m.needsUpdate = true
    return
  }
  if (finish === 'metal') { m.roughness = .34; m.metalness = .38; return }
  if (finish === 'hair') {
    const fine = /_(brows|lashes|moustache|beard)$/.test(m.name)
    if (!fine || m.alphaTest > 0) {
      m.alphaTest = fine ? .105 : .34
      m.alphaToCoverage = false
      m.transparent = fine
      if (fine) { m.opacity = .86; m.forceSinglePass = true }
      m.depthWrite = true
      m.side = THREE.DoubleSide
    }
    m.roughness = 1 // hair is matt: a card that mirrors the sky reads as glass (rule life-hair-grows)
    if (/_(beard|moustache)$/.test(m.name)) m.color.lerp(new THREE.Color('#493229'), .25)
  }
  if (finish === 'cloth') m.roughness = .88
  if (finish === 'leather') m.roughness = .53
  m.metalness = 0
  const groom = finish === 'hair' && /^(hair|.*_hair2?)$/.test(m.name)
  const dyed = finish === 'cloth' && denim(m.name) && !!m.userData.dye
  m.onBeforeCompile = shader => {
    shader.fragmentShader = contour(shader.fragmentShader, true)
    // Anchor the threads to the original UVs so the pattern follows animation.
    // Filter away the weave before a thread projects to less than two pixels.
    if (finish === 'cloth' && !lite) {
      // the denim of the trousers (the indigo texels of the atlas alone) takes a right-hand twill, the warp diagonal;
      // tops keep the plain weave
      const twill = denim(m.name)
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          vec2 loom = vMapUv * vec2(256.0, 328.0);
          vec2 stepSize = fwidth(loom);
          float detailFade = 1.0 - smoothstep(.18, .49, max(stepSize.x, stepSize.y));
          ${twill ? `float yarn = sin(6.28318 * (loom.x + loom.y) * 1.4);
          float slub = fract(sin(floor(loom.y * .5) * 12.9898) * 43758.5453);
          float indigo = smoothstep(.03, .14, diffuseColor.b - diffuseColor.r);
          diffuseColor.rgb *= 1.0 + (.11 * yarn + .05 * (slub - .5)) * detailFade * indigo;` : `float yarn = sin(6.28318 * loom.x) * cos(6.28318 * loom.y);
          diffuseColor.rgb *= 1.0 + .095 * yarn * detailFade;`}
        #endif`)
    }
    // trousers DYED in the person's own colour (`userData.dye`, set where human.ts tints them): the atlas's indigo texels
    // keep their shading but lose their blue, so khaki, brown, black and grey trousers read as such (the multiply alone left
    // every pair blue jeans whatever colour he was given; the atlas's denim is ~0.13 linear luminance, so ×4.2 brings it to
    // the light-grey cloth level the tops' tint expects)
    if (dyed) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          float dyeMask = smoothstep(.02, .1, sampledDiffuseColor.b - sampledDiffuseColor.r);
          float dyeLum = dot(sampledDiffuseColor.rgb, vec3(.3, .59, .11));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * min(1.0, dyeLum * ${DYE_GAIN.toFixed(2)}), dyeMask);
        #endif`)
    if (finish === 'leather') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        outgoingLight *= mix(.74, 1.08, smoothstep(-.45, .45, lifeUp));
        outgoingLight += vec3(.22,.19,.16) * lifeLight * pow(lifeEdge, 3.);
        #include <opaque_fragment>`)
    }
    if (finish === 'hair') {
      if (groom) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      // strands: every card carries lighter and darker hairs across its width, so a head is not one flat colour (a phone
      // keeps the flat colour: no extra texture read, just a hash)
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb += vec3(.017,.011,.008) * (1.0 - smoothstep(.0,.11,diffuseColor.g));
        ${groom && !lite ? `#ifdef USE_MAP
          float lock = fract(sin(floor(vMapUv.x * 380.0) * 12.9898 + floor(vMapUv.y * 6.0) * 4.1414) * 43758.5453);
          float strandFade = 1.0 - smoothstep(.18, .5, fwidth(vMapUv.x) * 380.0);
          diffuseColor.rgb *= 1.0 + .28 * (lock - .5) * strandFade;
        #endif` : ''}`)
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float sheenBand = pow(max(0.0, 1.0 - abs(lifeUp - .52)), 5.0);
        outgoingLight -= reflectedLight.indirectSpecular * .85 + reflectedLight.directSpecular * .6;
        outgoingLight += sheenBand * outgoingLight * .16;
        #include <opaque_fragment>`)
    }
  }
  m.customProgramCacheKey = () => 'life-detail-' + finish + (groom ? '-groom' : '') + (finish === 'cloth' && denim(m.name) ? '-denim' : '') + (dyed ? '-dye' : '') + (lite ? '-lite' : '')
  m.needsUpdate = true
}

/**
 * A football shirt's cloth (`jersey.ts`): a fine knit seen only from close by, the light raking over its folds, and the
 * soft sheen of polyester at the edge. Its picture is painted flat; everything that is light is done here.
 */
export function knit(m: THREE.MeshStandardMaterial, lite = false) {
  if (finished.has(m)) return
  finished.add(m); m.roughness = 0.74; m.metalness = 0
  m.onBeforeCompile = shader => {
    shader.fragmentShader = contour(shader.fragmentShader, true)
    if (!lite) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
        vec2 loop = vMapUv * vec2(760.0, 760.0);
        float loopFade = 1.0 - smoothstep(.16, .46, max(fwidth(loop.x), fwidth(loop.y)));
        diffuseColor.rgb *= 1.0 + .07 * sin(6.28318 * loop.x) * sin(6.28318 * (loop.y + .25 * sin(6.28318 * loop.x))) * loopFade;
      #endif`)
  }
  m.customProgramCacheKey = () => 'life-knit' + (lite ? '-lite' : '')
  m.needsUpdate = true
}
