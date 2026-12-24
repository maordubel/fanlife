/**
 * LIFE · a painted plaster wall seen from a metre away: the same plaster the town's fronts are made of, laid in WORLD
 * metres on every upright face of the room's instanced walls (a unit box stretched to a wall would stretch its picture).
 * The wall's own paint stays the instance colour; until the pictures arrive, or if they never do, it is the plain paint.
 */
import * as THREE from 'three'

const TILE = 1.7, ROOT = '/life/town/tex/scn/plaster'
/** the picture's mean is a warm off-white (240, 233, 216): the paint is lifted by as much, so a wall keeps its tone */
const LIFT = new THREE.Color().setRGB(1.13, 1.2, 1.4)

/** one pair of pictures for every wall in the world, let go with the last room that wears it (each room had its own copy) */
type Pair = {pics: Promise<[THREE.Texture, THREE.Texture]>; users: number}
const pairs = new Map<number, Pair>()
function wear(size: number): {pics: Pair['pics']; dispose(): void} {
  let p = pairs.get(size)
  if (!p) { const L = new THREE.TextureLoader(), mine: Pair = {users: 0, pics: Promise.all([L.loadAsync(`${ROOT}/basecolor-${size}.webp`), L.loadAsync(`${ROOT}/normal-${size}.webp`)]).then(([map, normal]) => {
    for (const t of [map, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4 }
    map.colorSpace = THREE.SRGBColorSpace; return [map, normal] })}
    // (a picture that did not come is asked for again by the next room)
    mine.pics.catch(() => { if (pairs.get(size) === mine) pairs.delete(size) }); p = mine; pairs.set(size, p) }
  const held = p; held.users++; let left = false
  return {pics: held.pics, dispose: () => { if (left) return; left = true; if (--held.users > 0) return; if (pairs.get(size) === held) pairs.delete(size); held.pics.then(ts => ts.forEach(t => t.dispose()), () => {}) }}
}

export function wallSkin(std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial, keep: <T extends {dispose(): void}>(x: T) => T, lite: boolean, paint = '#ffffff', /** the floor's and the ceiling's height: the wall darkens a little towards both, as a real one does */ room?: {y: number; top: number}): THREE.MeshStandardMaterial {
  const mat = keep(std(paint, {roughness: 0.88}))
  if (typeof document === 'undefined') return mat
  let gone = false; keep({dispose: () => { gone = true }})
  void keep(wear(lite ? 512 : 1024)).pics.then(([map, normal]) => {
    if (gone) return
    mat.map = map; mat.normalMap = normal; mat.normalScale.set(0.9, 0.9); mat.color.multiply(LIFT)
    mat.onBeforeCompile = sh => {
      if (room) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWallH;').replace('#include <project_vertex>', '#include <project_vertex>\nvWallH = wallP.y;')
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWallH;').replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(${(room.y - 0.05).toFixed(3)}, ${(room.y + 0.75).toFixed(3)}, vWallH)) * mix(0.8, 1.0, 1.0 - smoothstep(${(room.top - 0.8).toFixed(3)}, ${(room.top + 0.02).toFixed(3)}, vWallH));`)
      }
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
    mat.customProgramCacheKey = () => room ? `room-wall-${room.y.toFixed(3)}-${room.top.toFixed(3)}` : 'room-wall'
    mat.needsUpdate = true
  }, () => { /* the plain paint stays */ })
  return mat
}
