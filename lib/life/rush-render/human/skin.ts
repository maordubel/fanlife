/**
 * LIFE · how a person's surfaces are lit (people round, 1.12.2026: "the graphics are still creepy and strange").
 *
 * Measured before: the skin carried a warm self-glow (`#ff9a70` × its own picture) that the day's lamps scaled with the
 * dusk (`daylight.ts` treats every emissive as a lit sign), so at 19:00 every face lit itself orange and lost its shape; the
 * eyes' and teeth's self-glow did the same (glowing eyes and teeth after dark); a shirt glowed at 0.4. A face is shaped by
 * light, not by itself. Here:
 *   - skin is never emissive; instead a soft WRAP of the key light round the terminator, tinted toward blood red, stands in
 *     for light under the skin (the cheap form of subsurface: no extra pass, no extra texture);
 *   - eyes and teeth keep a small FIXED lift (never scaled by the hour) so the whites read as off-white, not grey and not lit;
 *   - clothes keep a small fixed lift so a colour holds at dusk without glowing.
 * Pure three.js; one shader variant per kind (`customProgramCacheKey`), so every person shares a program.
 */
import * as THREE from 'three'

/** how far the key light wraps past the terminator (0 Lambert; 0.5 very soft). Skin in the canon plates is soft-lit. */
export const SKIN_WRAP = 0.38
/** the colour light takes under skin, by the terminator (red carries furthest) */
export const SKIN_SCATTER = new THREE.Color('#ff7a5c')
/** a person's eyes and teeth: a fixed lift so the whites are white in shade, never a light of their own */
export const EYE_LIFT = 0.06, TEETH_LIFT = 0.04
/** what a garment may give of itself at most (shirts held their colour at dusk with 0.4: they glowed) */
export const CLOTH_LIFT = 0.12
/** a FILL, not a glow: the skin's own picture at this fixed level stands in for the sky and the street bouncing into a face
 *  (lite draws no environment light; without it a face in the dusk went black). The hour never scales it (it was 0.2 × the
 *  lamps, orange). Tests hold every skin at or under SKIN_EMISSIVE_MAX. */
export const SKIN_FILL = 0.06
export const SKIN_EMISSIVE_MAX = 0.07
/** how much of its colour a lit face keeps (1: all of it) */
export const SKIN_CALM = 0.74

// the diffuse stays Lambert where the light is full on, and gains a red-tinted wrap that is largest at the terminator and fades
// to nothing at full light and SKIN_WRAP past the edge (wrapNL − dotNL): shape is kept, the shadow edge goes soft and warm
const WRAP_GLSL = `float ndlRaw = dot( geometryNormal, directLight.direction );
	float dotNL = saturate( ndlRaw );
	vec3 irradiance = dotNL * directLight.color;
	float wrapNL = saturate( ( ndlRaw + ${SKIN_WRAP.toFixed(3)} ) / ${(1 + SKIN_WRAP).toFixed(3)} );
	vec3 skinIrr = ( dotNL + max( wrapNL - dotNL, 0.0 ) * uSkinScatter ) * directLight.color;`

// Grazing skylight on upward-facing contours. Modulate by the actual scene
// lighting so silhouettes disappear into darkness when the key goes out.
export function contour(source: string, fabric: boolean) {
  return source.replace('#include <opaque_fragment>', `
    float lifeEdge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
    float lifeSky = smoothstep(-0.45, 0.65, inverseTransformDirection(normal, viewMatrix).y);
    // Retain shadows under the chin and cuffs, with soft sky bounce above.
    float lifeUp = inverseTransformDirection(normal, viewMatrix).y;
    outgoingLight *= mix(vec3(0.75, 0.72, 0.71), vec3(1.05, 1.035, 1.02), smoothstep(-0.85, 0.38, lifeUp));
    // Signed curvature of the deformed surface. Fade out at silhouette edges and at distance.
    vec3 lifeDx = dFdx(-vViewPosition), lifeDy = dFdy(-vViewPosition);
    float lifeBend = dot(dFdx(normal), lifeDx) + dot(dFdy(normal), lifeDy);
    float lifeArea = dot(lifeDx,lifeDx) + dot(lifeDy,lifeDy);
    float lifeFold = clamp(lifeBend * 0.009 / max(lifeArea, 0.0000001), -1.0, 1.0);
    float lifeClose = (1.0 - smoothstep(1.0, 5.5, length(vViewPosition))) * (1.0 - lifeEdge * lifeEdge);
    outgoingLight *= 1.0 + lifeClose * (min(lifeFold, 0.0) * 0.34 + max(lifeFold, 0.0) * 0.105);
    ${fabric ? '' : `
    // Preserve the actor's complexion. Extra warmth only in the curved half-tones.
    outgoingLight *= mix(vec3(1.0), vec3(1.025, .945, .929), lifeClose * (1.0 - abs(lifeUp)));
    `}
    float lifeLight = min(0.65, dot(outgoingLight, vec3(0.25, 0.60, 0.15)));
    outgoingLight += lifeEdge * lifeEdge * lifeSky * lifeLight *
      ${fabric ? 'vec3(0.47, 0.59, 0.75)' : 'vec3(0.42, 0.44, 0.48)'};
    #include <opaque_fragment>`)
}

const fibres = new WeakSet<THREE.Material>()
export function fibre(m: THREE.MeshStandardMaterial) {
  if (fibres.has(m)) return
  fibres.add(m)
  m.onBeforeCompile = sh => { sh.fragmentShader = contour(sh.fragmentShader, true) }
  m.customProgramCacheKey = () => 'life-fibre-v1'
  m.needsUpdate = true
}

/** the high tier's light through thin skin (ears, nostrils, lids, fingers lit from behind): how much, how tight round the
 *  line from the light, and how far the surface bends it (the cheap form of transmitted subsurface light) */
export const SKIN_THROUGH = {k: 0.85, power: 3.0, distort: 0.3} as const
// thickness is the ORM picture's blue channel (hi_tier.py bakes occlusion seen from inside the body); metalness stays 0
const THROUGH_GLSL = `
	vec3 skinBack = directLight.direction + geometryNormal * ${SKIN_THROUGH.distort.toFixed(2)};
	float skinThrough = pow( saturate( dot( geometryViewDir, -skinBack ) ), ${SKIN_THROUGH.power.toFixed(1)} ) * gSkinThin;
	skinIrr += skinThrough * ${SKIN_THROUGH.k.toFixed(2)} * uSkinScatter * directLight.color;`

const SHADED = new WeakSet<THREE.Material>()
/** the key-light diffuse of three's physical material, made to wrap and blush at the terminator; `through` (the high
 *  tier, whose skin carries a thickness map) also lets the light pass where the skin is thin */
export function shadeSkin(m: THREE.MeshStandardMaterial, edge = false, through = false): THREE.MeshStandardMaterial {
  // a clone keeps userData but not onBeforeCompile: the mark is the material itself
  if (SHADED.has(m)) return m
  SHADED.add(m); m.userData.skin = true
  // a face is lit by the street, never by itself; the day's lamps leave it alone (daylight.ts skips dayFixed)
  m.emissive.set('#ffe6d6'); m.emissiveIntensity = SKIN_FILL; m.emissiveMap = m.map
  m.userData.dayFixed = true
  m.roughness = Math.max(m.roughness, 0.55)
  const scatter = SKIN_SCATTER.clone()
  const thin = through && !!m.metalnessMap
  m.onBeforeCompile = sh => {
    sh.uniforms.uSkinScatter = {value: scatter}
    const chunk = THREE.ShaderChunk.lights_physical_pars_fragment
      .replace(/float dotNL = saturate\( dot\( geometryNormal, directLight\.direction \) \);\s*vec3 irradiance = dotNL \* directLight\.color;/, WRAP_GLSL + (thin ? THROUGH_GLSL : ''))
      .replace(/reflectedLight\.directDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);/, 'reflectedLight.directDiffuse += skinIrr * BRDF_Lambert( material.diffuseColor );')
      // the light behind his head glances off the last pixel of a jaw, a lid and a lip: from the front that was a line of white dots round the face (29.12.2026)
      .replace('reflectedLight.directSpecular += irradiance * BRDF_GGX(', 'reflectedLight.directSpecular += smoothstep( .05, .42, saturate( dot( geometryNormal, geometryViewDir ) ) ) * irradiance * BRDF_GGX(')
    sh.fragmentShader = 'uniform vec3 uSkinScatter;\n' + (thin ? 'float gSkinThin = 0.0;\n' : '') + sh.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk)
    if (thin) sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tgSkinThin = 1.0 - texture2D( metalnessMap, vMetalnessMapUv ).b;\n\tmetalnessFactor = 0.0;')
    if (edge) sh.fragmentShader = contour(sh.fragmentShader, false)
    // a warm sun on a warm skin under a filmic tone came out orange (owner's street, 23.12.2026): the light keeps its warmth
    // on the wall, and a face gives a part of it back, so it reads as skin beside a white shirt
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ float skinL = dot(outgoingLight, vec3(.2126, .7152, .0722)); outgoingLight = mix(vec3(skinL), outgoingLight, ${SKIN_CALM.toFixed(2)}); }\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => (edge ? 'life-skin-edge3' : 'life-skin-wrap3') + (thin ? '-through' : '')
  m.needsUpdate = true
  return m
}

/** a mouth is in the shade of its own lips: teeth take how bright the light is and none of its colour (under a night sky white
 *  teeth came out blue, and every laugh after dark was a blue mouth, 25.12.2026) */
export function shadeTeeth<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '{ float toothL = dot(outgoingLight, vec3(.2126, .7152, .0722)); outgoingLight = toothL * vec3(.92, .77, .62); }\n#include <opaque_fragment>') }
  m.customProgramCacheKey = () => 'life-teeth'
  m.needsUpdate = true
  return m
}

/** a fixed, small lift (never scaled by the hour): eyes, teeth, cloth */
export function lift(m: THREE.MeshStandardMaterial, k: number, colour?: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  if (colour !== undefined) m.emissive.set(colour)
  m.emissiveIntensity = k
  m.userData.dayFixed = true
  return m
}
