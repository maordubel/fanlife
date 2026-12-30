import {BAKED_STOCK} from '@/lib/life/hood/places/shopSet'
import * as THREE from 'three'
import {roomEnv} from './surfaces'
import {wallArt} from './wallArt'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/**
 * LIFE · the FAN LIFE store as one baked Blender set (scripts/life/blender/rooms/shop_set.py → shop_export.py → pack;
 * rule life-visual-target §4, target pictures 04 and 05). The whole room is a handful of meshes, one draw each:
 *
 *   shell     floor, walls, ceiling slab, pillars and window frames
 *   fixtures  tables, shelves, rails, counter, frames, stickers, the white wall and its words, the duct and the spots
 *   goods     the dressing: shirts, folded piles, caps, scarves, flags, the curtain, the window busts
 *   glass     the side windows (not baked: drawn see-through)
 *   mirror    the tall mirror (not baked: a polished surface)
 *
 * Each baked group carries four maps on its one UV (1024 on the desk, 512 on the phone): the colour alone, the light
 * Cycles put there (grey: rule 8, no colour baked; the sun's patches, the spots' pools, every contact shadow; 0.5 is the
 * room's median light), the relief and the roughness. The light is three's light map, so the stage's one interior lamp
 * and the hour still play on top. The shopfront is not in the file: the street's own front (look/shop.ts) stands there
 * and comes down with the cut while he is inside.
 *
 * Built in the set's frame (x across from the window wall, y in from the front, z up; glTF turns y into −z). Nothing
 * waits on it: the shop drawn in code stands until it comes, and stays if it never does.
 */
export const SHOP_SET_ROOT = '/life/blender/rooms/'
export const SHOP_SET_GROUPS = ['shell', 'fixtures', 'goods'] as const
export const SHOP_SET_MAPS = ['albedo', 'light', 'normal', 'rough'] as const
export const setFile = (tag: string, lite: boolean) => `${SHOP_SET_ROOT}${tag}-lod${lite ? 1 : 0}.glb`
export const setMap = (tag: string, group: string, map: string, lite: boolean) => `${SHOP_SET_ROOT}${tag}-${group}-${map}-${lite ? 512 : 1024}.webp`
export const shopSetFile = (lite: boolean) => setFile('shop-fanlife', lite)
export const shopSetMap = (group: string, map: string, lite: boolean) => setMap('shop-fanlife', group, map, lite)
/** the family's flat as one set (scripts/life/blender/rooms/home_set.py): the same four maps on each baked group */
export const HOME_SET_GROUPS = ['shell', 'furniture', 'dressing'] as const
/** groups a set may also carry (baked from the next bake on) */
const OPTIONAL_GROUPS = ['floor']

export type ShopSet = {group: THREE.Group; dispose(): void; tris: number; /** the world height of the set's floor (the shell's cement tiles are laid on it) */ floorY: {value: number}}
/** the two maps an unlit baked surface reads. They were asked for at 512 on a phone, with a normal and a roughness map
 *  nothing used: walls and furniture a metre from the lens were a blur (phone frames, 23.12.2026). Now the phone gets
 *  these two at 1024 and does not fetch the others. */
const DRAWN_MAPS = ['albedo', 'light'] as const

/** a shell's near detail: the plaster's own grain over the walls, square cement tiles underfoot, in world metres */
type ShellDetail = {plaster: THREE.Texture; tiles: THREE.Texture}
const WALL_TILE = 1.7, CEMENT = 1
/** sixteen cement tiles of 25 cm with a small grey diamond where four corners meet (home_set.py `cement_tiles`) */
function cementTiles(): THREE.CanvasTexture {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, q = N / 4
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 196 + Math.floor(r() * 16); g.fillStyle = `rgb(${v},${v - 3},${v - 11})`; g.fillRect(i * q, j * q, q, q) }
  for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 90 : 245; g.fillStyle = `rgba(${v},${v - 4},${v - 10},${0.05 + r() * 0.09})`; g.fillRect(r() * N, r() * N, 1 + r() * 3, 1 + r() * 3) }
  g.fillStyle = '#7f8081'; for (let j = 0; j <= 4; j++) for (let i = 0; i <= 4; i++) { const x = i * q, y = j * q, d = 21; g.beginPath(); g.moveTo(x, y - d); g.lineTo(x + d, y); g.lineTo(x, y + d); g.lineTo(x - d, y); g.closePath(); g.fill() }
  g.fillStyle = 'rgba(70,66,60,.55)'; for (let i = 0; i <= 4; i++) { g.fillRect(i * q - 1, 0, 2, N); g.fillRect(0, i * q - 1, N, 2) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t
}
function detailShell(m: THREE.MeshBasicMaterial, d: ShellDetail, floorY: {value: number}) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uPlaster = {value: d.plaster}; sh.uniforms.uTiles = {value: d.tiles}; sh.uniforms.uFloorY = floorY
    sh.vertexShader = 'varying vec3 vShellP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShellP = (modelMatrix * vec4(position, 1.0)).xyz;')
    // which way a face looks comes from its own plane (the file carries no normals: nothing here is lit)
    sh.fragmentShader = 'varying vec3 vShellP;\nuniform sampler2D uPlaster;\nuniform sampler2D uTiles;\nuniform float uFloorY;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 fn = abs(normalize(cross(dFdx(vShellP), dFdy(vShellP))));
  if (fn.y > 0.7) { if (abs(vShellP.y - uFloorY) < 0.04) diffuseColor.rgb = texture2D(uTiles, vShellP.xz * ${(1 / CEMENT).toFixed(3)}).rgb; }
  else { vec3 g = texture2D(uPlaster, (fn.x > fn.z ? vShellP.zy : vShellP.xy) * ${(1 / WALL_TILE).toFixed(4)}).rgb; /* a painted wall at home: a third of the plaster's own marks, or it reads as raw concrete */ diffuseColor.rgb *= mix(vec3(1.0), clamp(g / vec3(0.871, 0.815, 0.687), 0.55, 1.15), 0.34); } }`)
  }
  m.customProgramCacheKey = () => 'set-shell-detail'
}

let LOADER: GLTFLoader | null = null
const tl = new THREE.TextureLoader()
const tex = (url: string, srgb: boolean) => new Promise<THREE.Texture | null>(res => tl.load(url, t => {
  t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.channel = 0; res(t)
}, undefined, () => res(null)))

/** `lit`: how bright the baked light reads (1: the median surface shows its own colour at ~0.8) */
export const loadShopSet = (lite: boolean, lit = 1, red: string | null = null) => loadBakedSet('shop-fanlife', SHOP_SET_GROUPS, lite, lit, null, null, red)
/** the bake's nameless shirts, stacks and caps come out of its `goods`: the shop's own stand there (places/shopSet.ts, look/shopGoods.ts) */
function bareGoods(geo: THREE.BufferGeometry, world: THREE.Matrix4): void {
  const P = geo.attributes.position!, I = geo.index; if (!I) return
  const v = new THREE.Vector3(), keep: number[] = []
  for (let i = 0; i < I.count; i += 3) { let x = 0, y = 0, z = 0; for (let q = 0; q < 3; q++) { v.fromBufferAttribute(P, I.getX(i + q)).applyMatrix4(world); x += v.x / 3; z += v.y / 3; y -= v.z / 3 }
    if (!BAKED_STOCK.some(b => x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5])) keep.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)) }
  geo.setIndex(keep)
}
/** the set was baked with FAN LIFE's red cloth on its shelves; where red is a rival's, the cloth is this club's own. The red
 *  of the bake (#c8102e) has more blue than green in it, the wood and the brick more green than blue: only the cloth turns */
function clothOf(m: THREE.MeshBasicMaterial, hex: string): void {
  const c = new THREE.Color(hex), top = Math.max(c.r, c.g, c.b, 0.02), cloth = {value: new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(Math.min(1, 0.5 / top + 0.5))}
  m.onBeforeCompile = sh => { sh.uniforms.cloth = cloth
    sh.fragmentShader = 'uniform vec3 cloth;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 q = diffuseColor.rgb; float lo = max(q.g, q.b), red = max(0., q.r - lo) * smoothstep(-.012, .004, q.b - q.g); if (red > .002) diffuseColor.rgb = vec3(q.r - red, q.g, q.b) + cloth * red * 1.15; }`) }
  m.customProgramCacheKey = () => 'shop-cloth-1'
}
/** the three radios the flat's bake holds (home_set.py: on the divider, on the shelf by the window, over his bed): while he
 *  is small they are taken off, there is one radio in his house and it is his father's; where that one stands instead */
export const BAKED_RADIOS: readonly (readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number])[] = [
  [-8.25, -7.62, 0.955, 1.5, 3.02, 3.58], [-9.5, -9.1, 1.655, 2.15, 0.4, 1.0], [-8.2, -7.3, 1.752, 2.3, -6.62, -6.28],
]
export const HOME_RADIO = {x: -7.9, y: 0.962, z: 3.3} as const
export async function loadHomeSet(lite: boolean, lit = 0.74, oneRadio = false): Promise<ShopSet | null> {
  // the flat's terrazzo (ambientCG Terrazzo005, the rooms kit's CC0 set: 1.6 m a tile) over the baked floor
  const [color, plaster, normal] = await Promise.all([tex(`${SHOP_SET_ROOT}terrazzo-il-color-1024.webp`, true), tex('/life/town/tex/scn/plaster/basecolor-512.webp', true), lite ? Promise.resolve(null) : tex(`${SHOP_SET_ROOT}terrazzo-il-normal-1024.webp`, false)])
  for (const t of [color, normal]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.channel = 1 }
  const floor = color ? {color, normal: normal ?? undefined, metres: 1.6} : null
  if (plaster) plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping
  const k = await loadBakedSet('home-flat', HOME_SET_GROUPS, lite, lit, floor, plaster ? {plaster, tiles: cementTiles()} : null, null, oneRadio)
  if (!k) { color?.dispose(); normal?.dispose(); plaster?.dispose() }
  return k
}

/** a printed picture on cream paper: a cut-out photograph has no paper of its own, and the bake printed it black */
function print(url: string, w: number, h: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = Math.round(512 * w / h); c.height = 512
  const g = c.getContext('2d')!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  g.fillStyle = '#e9e2d3'; g.fillRect(0, 0, c.width, c.height)
  const im = new Image(); im.onload = () => { const k = Math.min(c.width * 0.86 / im.width, c.height * 0.9 / im.height); g.drawImage(im, (c.width - im.width * k) / 2, (c.height - im.height * k) / 2, im.width * k, im.height * k); t.needsUpdate = true }
  im.src = url
  return t
}
/** what the flat's bake got wrong, put right over it (scripts/life/blender/rooms/home_set.py has the same places) */
function finishHome(group: THREE.Group, owned: {dispose(): void}[], oneRadio: boolean): number {
  const hang = (name: string, map: THREE.Texture, w: number, h: number, at: [number, number, number], ry: number, rz = 0) => {
    const g = new THREE.PlaneGeometry(w, h), m = new THREE.MeshBasicMaterial({map, color: '#d8d2c8'}), pic = new THREE.Mesh(g, m)
    pic.name = `home-flat.${name}`; pic.position.set(...at); pic.rotation.set(0, ry, rz); group.add(pic); owned.push(map, g, m) }
  hang('kitchen-picture', wallArt('sea', '#b3261e', '#f2ead8', 3), 0.31, 0.21, [-7.2, 2.15, 6.56], Math.PI) // k.blessing hung with its face to the wall
  hang('wardrobe-poster', print('/brand/magazine/photos/father-son.webp', 0.44, 0.62), 0.44, 0.62, [-4.43, 1.4, -5.926], 0, -0.04)
  // the dresser's glass was baked as a grey board over its plates: that board is taken off, the shelves stand open
  const inside = (p: THREE.Vector3) => p.x > -7.86 && p.x < -6.54 && p.y > 0.92 && p.y < 1.71 && p.z > 6.283 && p.z < 6.304
  // (a wall is not drawn from behind, and what hangs on it was: the telephone's white back stood in the air at his shoulder, 30.12.2026. The side it turns to its wall is taken off)
  const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), c3 = new THREE.Vector3()
  const toWall = (p: THREE.Vector3, d: THREE.Vector3) => p.y > 0.9 && p.y < 2.6 && ((p.x < -2.79 && p.x > -2.96 && d.x > 0.6 && Math.abs(p.z) > 1.1) || (p.x > -2.8 && ((p.z > 0.94 && p.z < 1.11 && d.z > 0.6) || (p.z < -0.94 && p.z > -1.11 && d.z < -0.6))))
  for (const o of group.children) { const mesh = o as THREE.Mesh; if (!/^home-flat\.(furniture|dressing|props|decor)/.test(mesh.name) || !mesh.geometry.index) continue
    mesh.updateMatrix()
    // Dad's armchair was baked in front of his room's doorway: it stands behind the table, still turned to the television (places/home.ts `set-armchair`)
    { const P = mesh.geometry.attributes.position!, back = mesh.matrix.clone().invert(), turn = new THREE.Matrix4().makeTranslation(-6.75, 0, 1.95).multiply(new THREE.Matrix4().makeRotationY(-1.58)).multiply(new THREE.Matrix4().makeTranslation(3.4, 0, 2.2))
      for (let i = 0; i < P.count; i++) { a.fromBufferAttribute(P, i).applyMatrix4(mesh.matrix); if (a.x < -3.95 || a.x > -2.82 || a.z < -2.68 || a.z > -1.7 || a.y < 0.004 || a.y > 1.15) continue; a.applyMatrix4(turn).applyMatrix4(back); P.setXYZ(i, a.x, a.y, a.z) }
      P.needsUpdate = true; mesh.geometry.computeBoundingSphere(); mesh.geometry.computeBoundingBox() }
    const ix = mesh.geometry.index, pos = mesh.geometry.attributes.position!, keep: number[] = []
    for (let i = 0; i < ix.count; i += 3) { const tri = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; a.fromBufferAttribute(pos, tri[0]!).applyMatrix4(mesh.matrix); b.fromBufferAttribute(pos, tri[1]!).applyMatrix4(mesh.matrix); v.fromBufferAttribute(pos, tri[2]!).applyMatrix4(mesh.matrix)
      const mid = c3.set((a.x + b.x + v.x) / 3, (a.y + b.y + v.y) / 3, (a.z + b.z + v.z) / 3), glass = mesh.name === 'home-flat.furniture' && inside(a) && inside(b) && inside(v), radio = oneRadio && BAKED_RADIOS.some(q => [a, b, v].every(p => p.x > q[0] && p.x < q[1] && p.y > q[2] && p.y < q[3] && p.z > q[4] && p.z < q[5]))
      if (!glass && !radio && !toWall(mid, n.crossVectors(b.sub(a), v.sub(a)).normalize())) keep.push(...tri) }
    if (keep.length < ix.count) mesh.geometry.setIndex(keep) }
  return 4
}

/** a baked Blender set by its file tag and its baked groups (anything else in the file is glass or a mirror) */
/** a tiled floor laid over a set's `floor` group (its colour and relief at full sharpness, `metres` a tile) */
export type FloorTiles = {color: THREE.Texture; normal?: THREE.Texture; metres: number}
export async function loadBakedSet(tag: string, groups: readonly string[], lite: boolean, lit = 1, floorTiles?: FloorTiles | null, detail?: ShellDetail | null, red?: string | null, oneRadio = false): Promise<ShopSet | null> {
  if (typeof window === 'undefined') return null
  const maps = groups.flatMap(g => DRAWN_MAPS.map(m => [g, m] as const))
  const extra = floorTiles ? OPTIONAL_GROUPS : []
  const [gltf, ...got] = await Promise.all([
    (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)).loadAsync(setFile(tag, lite)).catch(() => null),
    ...maps.map(([g, m]) => tex(setMap(tag, g, m, false), m === 'albedo')),
  ])
  if (!gltf || got.some(t => !t)) { for (const t of got) t?.dispose(); return null }
  const opt = await Promise.all(extra.map(g => tex(setMap(tag, g, 'light', false), false)))
  const byGroup: Record<string, Record<string, THREE.Texture>> = {}
  maps.forEach(([g, m], i) => { (byGroup[g] ??= {})[m] = got[i]! })
  extra.forEach((g, i) => { const t = opt[i]; if (t) byGroup[g] = {light: t} })
  const owned: {dispose(): void}[] = [...(got as THREE.Texture[]), ...opt.filter((t): t is THREE.Texture => !!t), ...(floorTiles ? [floorTiles.color, ...(floorTiles.normal ? [floorTiles.normal] : [])] : [])]
  if (detail) owned.push(detail.plaster, detail.tiles)
  const group = new THREE.Group(), floorY = {value: 0}
  let tris = 0
  const parts: THREE.Mesh[] = []
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) parts.push(o as THREE.Mesh) })
  for (const src of parts) {
    const name = (Array.isArray(src.material) ? src.material[0]! : src.material).name.replace(`${tag}.`, '')
    if (name === 'front') continue
    const geo = src.geometry
    if (tag === 'shop-fanlife' && name === 'goods') bareGoods(geo, src.matrixWorld)
    owned.push(geo)
    tris += (geo.index ? geo.index.count : geo.attributes.position!.count) / 3
    let m: THREE.Material
    const t = byGroup[name]
    if (t && name === 'floor' && floorTiles) {
      // the floor: the tiled terrazzo at full sharpness (its own UVs from the floor's metres), only the bake's light on it
      const pos = geo.attributes.position!, uv1 = new Float32Array(pos.count * 2), v = new THREE.Vector3()
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(src.matrixWorld); uv1[i * 2] = v.x / floorTiles.metres; uv1[i * 2 + 1] = v.z / floorTiles.metres }
      geo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2))
      m = new THREE.MeshLambertMaterial({map: floorTiles.color, lightMap: t.light, lightMapIntensity: 2 * Math.PI * 0.8 * lit * 0.5, ...(floorTiles.normal ? {normalMap: floorTiles.normal} : {})})
    }
    /* unlit: the baked light is the room's whole light (the live lamps and the street's sun would light it twice and burn
       it white, frames run 51080113938); the colour reads as the Blender render's */
    else if (t) { const b = new THREE.MeshBasicMaterial({map: t.albedo, lightMap: t.light, lightMapIntensity: 2 * Math.PI * 0.8 * lit}); if (detail && name === 'shell') detailShell(b, detail, floorY); else if (red && name !== 'shell') clothOf(b, red); m = b }
    else if (name === 'mirror') m = new THREE.MeshStandardMaterial({color: '#c9d2d6', roughness: 0.16, metalness: 0.45, emissive: '#77838a', emissiveIntensity: 0.55, envMap: roomEnv(), envMapIntensity: 1.1}) /* with nothing to mirror a polished sheet is black */
    else m = new THREE.MeshStandardMaterial({color: '#cfe0ea', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false})
    m.name = `${tag}.${name}`
    owned.push(m)
    const mesh = new THREE.Mesh(geo, m)
    src.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
    mesh.name = m.name
    mesh.receiveShadow = !t
    mesh.renderOrder = name === 'glass' ? 2 : 0
    group.add(mesh)
  }
  if (tag === 'home-flat') { const done = finishHome(group, owned, oneRadio); tris += done }
  return {group, tris, floorY, dispose: () => { group.removeFromParent(); for (const c of [...group.children]) c.removeFromParent(); for (const o of owned) o.dispose() }}
}
