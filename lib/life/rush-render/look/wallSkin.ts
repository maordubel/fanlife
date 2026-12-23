/**
 * LIFE · a painted plaster wall seen from a metre away: the same plaster the town's fronts are made of, laid in WORLD
 * metres on every upright face of the room's instanced walls (a unit box stretched to a wall would stretch its picture).
 * The wall's own paint stays the instance colour; until the pictures arrive, or if they never do, it is the plain paint.
 */
import * as THREE from 'three'

const TILE = 1.7, ROOT = '/life/town/tex/scn/plaster'
/** the picture's mean is a warm off-white (240, 233, 216): the paint is lifted by as much, so a wall keeps its tone */
const LIFT = new THREE.Color().setRGB(1.13, 1.2, 1.4)

export function wallSkin(std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial, keep: <T extends {dispose(): void}>(x: T) => T, lite: boolean, paint = '#ffffff'): THREE.MeshStandardMaterial {
  const mat = keep(std(paint, {roughness: 0.88}))
  if (typeof document === 'undefined') return mat
  let gone = false; keep({dispose: () => { gone = true }})
  const size = lite ? 512 : 1024, L = new THREE.TextureLoader()
  void Promise.all([L.loadAsync(`${ROOT}/basecolor-${size}.webp`), L.loadAsync(`${ROOT}/normal-${size}.webp`)]).then(([map, normal]) => {
    if (gone) { map.dispose(); normal.dispose(); return }
    for (const t of [map, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; keep(t) }
    map.colorSpace = THREE.SRGBColorSpace
    mat.map = map; mat.normalMap = normal; mat.normalScale.set(0.9, 0.9); mat.color.multiply(LIFT)
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
vec4 wallP = vec4(position, 1.0);
#ifdef USE_INSTANCING
wallP = instanceMatrix * wallP;
#endif
wallP = modelMatrix * wallP;
vec2 wallUv = (abs(normal.x) > 0.5 ? wallP.zy : abs(normal.y) > 0.5 ? wallP.xz : wallP.xy) * ${(1 / TILE).toFixed(4)};
#ifdef USE_MAP
vMapUv = wallUv;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv = wallUv;
#endif`)
    }
    mat.customProgramCacheKey = () => 'room-wall'
    mat.needsUpdate = true
  }, () => { /* the plain paint stays */ })
  return mat
}
