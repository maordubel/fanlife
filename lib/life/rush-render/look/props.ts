import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type {ProductModel} from '../../products'
import {loadForDevice} from './packed'
import {onPhone} from './diet'

/**
 * The rooms' and the streets' real things: CC0 pieces from Poly Haven, rebuilt for a phone by `scripts/life/props/build.mjs`
 * (the list is `scripts/life/props/pieces.json`, in its order; each piece's use is written there)
 * (`public/life/props/manifest.json` holds each piece's page, authors, original hash and triangle count).
 *
 * A room never waits for them. It draws its own furniture in code as it always has; when a piece arrives
 * it stands exactly where that furniture stood, fitted to the same footprint and height, and the drawn
 * one leaves. A piece that fails to load leaves the drawn one in place, so a slow line or a missing file
 * costs a little realism and nothing else.
 *
 * Every model faces +z in its file. `face` turns it to the room: the side a person sits or stands on.
 */
export const PROPS = [
  'armchair', 'sofa', 'sofa-leather', 'coffee-table', 'coffee-table-round', 'vitrine', 'dresser', 'bookshelf', 'tv-wood', 'tv-crt', 'clock', 'frame',
  'plant', 'side-table', 'pillows', 'vase', 'chair-white', 'chair-blue', 'pot', 'jug', 'kettle', 'clay-pot', 'ball', 'nightstand', 'walkman',
  'a-board', 'steel-shelves', 'crate', 'box', 'stationery', 'pub-table', 'monobloc', 'bench', 'stool', 'wall-shelf', 'basket', 'photo-stand',
  'kitchen-table', 'low-table', 'office-desk', 'day-bed', 'school-desk', 'school-chair', 'ceiling-fan', 'microwave', 'stove', 'boombox',
  'cassette-player', 'gamepad', 'laptop', 'desk-lamp', 'alarm-clock', 'mirror', 'frame-fancy', 'frame-hanging', 'frame-standing', 'vase-ceramic',
  'vase-tall', 'potted-plant-2', 'planter', 'planter-2', 'basket-wicker', 'tea-set', 'bowl-wood', 'cutting-board', 'lemon', 'dining-table',
  'dining-chair', 'wooden-chair', 'round-table', 'tall-side-table', 'ottoman', 'rocking-chair', 'sofa-3', 'lounge-chair', 'modern-armchair',
  'modern-coffee-table', 'nightstand-classic', 'drawers', 'cabinet-painted', 'shelf-plain', 'display-shelves', 'bed', 'ceiling-lamp', 'suitcase',
  'postcards', 'binder', 'notepads', 'clipboard', 'stapler', 'dartboard', 'wall-clock-phone', 'spectacles', 'broom', 'dustpan', 'cleaner',
  'trash-bag', 'watering-can', 'cash-register', 'crate-wood', 'crate-wood-2', 'food-cans', 'long-life-food', 'bottles', 'metal-jug', 'metal-stool',
  'wooden-stool', 'folding-stool', 'picnic-table', 'wet-floor', 'fire-alarm', 'extinguisher', 'security-camera', 'fluorescent', 'projector-screen',
  'hanging-lamp', 'caged-lamp', 'trash-can', 'aircon', 'utility-box', 'utility-box-2', 'street-lamp', 'street-lamp-2', 'manhole', 'shutter-door',
  'shutter-window', 'barrier', 'tyre', 'covered-car', 'gas-bottle', 'cement-bag', 'ladder', 'toolbox', 'security-light', 'hydrant'] as const
/** a piece by its name, or one of FAN LIFE's own products (lib/life/products.ts), which live in their own folder */
export type PropId = (typeof PROPS)[number] | `product:${ProductModel}`
export type Face = 'x+' | 'x-' | 'z+' | 'z-'

export interface PropPlace { /** a bottle somebody is drinking from: its cap is off */ open?: boolean;
  x: number; y: number; z: number
  /** the way its front looks (default +z) */
  face?: Face
  /** a turn added on top of `face`, for the odd chair left at an angle */
  turn?: number
  /** the size to fill, in the piece's own frame: w across its front, d front to back, h up. A piece keeps its
   *  proportions to within 18% on any axis, so a chair is never stretched into a bench. */
  w?: number; d?: number; h?: number
  /** multiply every colour toward this one (the family's cloth, the house's paint) by `tintK` (default .75) */
  tint?: string; tintK?: number
  shadow?: boolean
  /** the drawn stand-ins this piece takes over: taken out of the room when it is first drawn in their place */
  replaces?: THREE.Object3D[]
  /** called when it is first drawn in their place, for stand-ins that live in a pack (venue.ts) */
  shown?: () => void
  /** called once it stands (to hang it with the walls, to light it) */
  ready?: (g: THREE.Group) => void
}

const ROOT = '/life/props/'
let LOADER: GLTFLoader | null = null
const loader = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
/** one parse per piece for the whole visit: every room that uses a sofa clones the same one */
const CACHE = new Map<PropId, Promise<THREE.Object3D | null>>()

/** test seam: lets a test or a harness hand in its own loader */
export function setPropLoader(l: ((id: PropId) => Promise<THREE.Object3D | null>) | null) { CACHE.clear(); LOAD = l ?? fetchPiece }
let LOAD: (id: PropId) => Promise<THREE.Object3D | null> = fetchPiece
function fetchPiece(id: PropId): Promise<THREE.Object3D | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  return loadForDevice(loader(), (id.startsWith('product:') ? '/life/products/' + id.slice(8) : ROOT + id) + '.glb').then(g => {
    // a piece's pivot is the middle of its floor print, so `y` is the floor it stands on
    const box = new THREE.Box3().setFromObject(g.scene), c = box.getCenter(new THREE.Vector3())
    const pivot = new THREE.Group(); g.scene.position.set(-c.x, -box.min.y, -c.z); pivot.add(g.scene)
    pivot.userData.size = box.getSize(new THREE.Vector3())
    g.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) { const m = o as THREE.Mesh; m.receiveShadow = true
      for (const mat of ([] as THREE.Material[]).concat(m.material)) { const s = mat as THREE.MeshStandardMaterial; if (s.map) s.map.anisotropy = 4; s.envMapIntensity = 0.45 } } })
    return pivot
  }).catch(() => null)
}
export function loadProp(id: PropId) { let p = CACHE.get(id); if (!p) { p = LOAD(id); CACHE.set(id, p) } return p }

const TURN: Record<Face, number> = {'z+': 0, 'z-': Math.PI, 'x+': Math.PI / 2, 'x-': -Math.PI / 2}

/** the scale that fills a footprint without distorting the piece: per-axis scales pulled to within 18% of their mean */
export function fitScale(size: {x: number; y: number; z: number}, o: Pick<PropPlace, 'w' | 'd' | 'h'>): [number, number, number] {
  const want = [o.w && o.w / size.x, o.h && o.h / size.y, o.d && o.d / size.z].map(v => (v && isFinite(v) && v > 0 ? v : 0))
  const given = want.filter(v => v > 0)
  if (!given.length) return [1, 1, 1]
  const mean = Math.exp(given.reduce((a, v) => a + Math.log(v), 0) / given.length)
  return want.map(v => (v ? Math.min(mean * 1.18, Math.max(mean / 1.18, v)) : mean)) as [number, number, number]
}

/** what the stage says of a material: true once it has been compiled off the camera and shown (stage.ts `warmNew`) */
export type Settled = (m: THREE.Material) => boolean
const rootOf = (o: THREE.Object3D) => { let r = o; while (r.parent) r = r.parent; return r }

/**
 * Run `then` when the piece is drawn on the camera for good. The stage holds new things off the camera while their
 * materials compile and their pictures upload (stage.ts `warmNew`), and a piece can be drawn for a moment before it is
 * held: a stand-in taken away on that moment left a hole in the room for seconds on a slow phone (frames of 22.12.2026:
 * no television, no chairs). So a draw counts only when the scene says every material of the piece has settled; a scene
 * that says nothing (no stage) counts the first draw.
 */
export function onceDrawn(piece: THREE.Object3D | readonly THREE.Object3D[], then: () => void): void {
  const meshes: THREE.Mesh[] = []
  for (const p of Array.isArray(piece) ? piece as readonly THREE.Object3D[] : [piece as THREE.Object3D]) p.traverse(x => { if ((x as THREE.Mesh).isMesh) meshes.push(x as THREE.Mesh) })
  if (!meshes.length) { then(); return }
  let done = false
  const drawn = (_r: unknown, scene: THREE.Object3D | null) => {
    if (done) return
    const settled = scene?.userData.settled as Settled | undefined
    // (its material is asked now, not when it arrived: the light or the hour may have given it another since)
    if (settled) for (const n of meshes) for (const m of ([] as THREE.Material[]).concat(n.material)) if (!settled(m)) return
    done = true
    for (const n of meshes) n.onBeforeRender = () => {}
    then()
  }
  for (const m of meshes) m.onBeforeRender = drawn as unknown as THREE.Mesh['onBeforeRender']
}

/** how near he is when a place's things are fetched: well before a door is reached on foot or by car */
export const WAKE = 48
/** on a phone a small piece (a kettle, a chair) is asked for later than a wardrobe: it is a speck from farther, and mostly behind a wall */
export const wakeOf = (o: Pick<PropPlace, 'w' | 'h' | 'd'>, phone: boolean): number => !phone ? WAKE : Math.min(WAKE, Math.max(18, 12 + 14 * Math.max(o.w ?? 0, o.h ?? 0, o.d ?? 0)))
type Waiting = {g: THREE.Group; go: () => void; wake: number}
let waiting: Waiting[] = []
const keepers = new Set<THREE.Object3D>()
/**
 * The stage's hold on the fetching: every room of the neighbourhood is built when the stage is, and without this each of
 * them fetched its furniture at once (8 MB of it for a street he only walks through). A place's pieces are fetched when he
 * comes within `WAKE` metres; until then it stands in what the code drew. With no keeper a piece is fetched at once.
 */
export function keepProps(scene: THREE.Object3D): {near(x: number, z: number): number; end(): void} {
  keepers.add(scene)
  const at = new THREE.Vector3()
  return {
    near(x, z) {
      if (!waiting.length) return 0
      const rest: Waiting[] = [], now: Waiting[] = []
      for (const w of waiting) {
        const root = rootOf(w.g)
        if (root !== scene) { (keepers.has(root) || !(root as THREE.Scene).isScene ? rest : now).push(w); continue }
        w.g.getWorldPosition(at); (Math.hypot(at.x - x, at.z - z) <= w.wake ? now : rest).push(w)
      }
      waiting = rest; now.forEach(w => w.go())
      return now.length
    },
    end() { keepers.delete(scene); waiting = keepers.size ? waiting.filter(w => rootOf(w.g) !== scene) : [] },
  }
}

/** where our bottles' crown cap begins, of the bottle's height (scripts/life/products: the glass closes under it) */
export const CAP_FROM = 0.95
/**
 * A bottle on a table is an open one; on a shelf, in a crate or in a fridge it is closed (owner, 31.12.2026). The crown cap is
 * its own ring of the same mesh: its sides go, and its lid comes down into the neck and takes the dark of the glass, so an
 * open bottle costs no new mesh, material or picture.
 */
export function openBottle(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.clone(), p = g.getAttribute('position'), uv = g.getAttribute('uv'), ix = g.getIndex()
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)) }
  const from = lo + (hi - lo) * CAP_FROM, lid = hi - (hi - lo) * 0.004
  // the cap is told from the glass that passes inside it by its width: at the mouth the glass is the narrowest ring there is
  let mouth = Infinity; for (let i = 0; i < p.count; i++) if (p.getY(i) >= from && p.getY(i) < lid) mouth = Math.min(mouth, Math.hypot(p.getX(i), p.getZ(i)))
  const cap = (i: number) => p.getY(i) >= from && (p.getY(i) >= lid || Math.hypot(p.getX(i), p.getZ(i)) > mouth + (hi - lo) * 0.002)
  let dark = -1; if (uv) for (let i = 0; i < p.count; i++) if (!cap(i) && (dark < 0 || Math.abs(p.getY(i) - (lo + (hi - lo) * 0.7)) < Math.abs(p.getY(dark) - (lo + (hi - lo) * 0.7)))) dark = i
  const keepI: number[] = [], n = ix ? ix.count : p.count, at = (k: number) => (ix ? ix.getX(k) : k)
  for (let k = 0; k < n; k += 3) { const t = [at(k), at(k + 1), at(k + 2)], c = t.filter(cap).length; if (c === 0 || (c === 3 && t.every(i => p.getY(i) >= lid))) keepI.push(...t) }
  for (let i = 0; i < p.count; i++) if (p.getY(i) >= lid) { p.setY(i, from + (hi - lo) * 0.005); if (dark >= 0) uv.setXY(i, uv.getX(dark), uv.getY(dark)) }
  g.setIndex(keepI); return g
}
const OPENED = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>()
const uncap = (piece: THREE.Object3D, keep?: <T extends {dispose(): void}>(x: T) => T) => piece.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return
  let g = OPENED.get(m.geometry); if (!g) { g = openBottle(m.geometry); OPENED.set(m.geometry, g) } keep?.(g); m.geometry = g })

/**
 * Stand a piece in a room. Returns its group at once (empty until the piece arrives) so the caller can
 * hang it, hide it with the room or move it like anything else it drew.
 */
export function placeProp(parent: THREE.Object3D, id: PropId, o: PropPlace, keep?: <T extends {dispose(): void}>(x: T) => T): THREE.Group {
  const g = new THREE.Group(); g.name = 'prop:' + id
  g.position.set(o.x, o.y, o.z); g.rotation.y = TURN[o.face ?? 'z+'] + (o.turn ?? 0)
  parent.add(g)
  const go = () => void loadProp(id).then(src => {
    if (!src || !g.parent) return
    const piece = src.clone(true), size = src.userData.size as THREE.Vector3
    piece.scale.set(...fitScale(size, o))
    if (o.open) uncap(piece, keep)
    const tint = o.tint ? new THREE.Color(o.tint) : null, k = o.tintK ?? 0.75
    piece.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return
      m.castShadow = o.shadow ?? false
      // a mesh keeps the shape of its material: an array only where the geometry has groups to draw it by
      if (tint) { const paint = (mat: THREE.Material) => { const c = mat.clone() as THREE.MeshStandardMaterial; c.color.lerp(tint, k); keep?.(c); return c }
        m.material = Array.isArray(m.material) ? m.material.map(paint) : paint(m.material) } })
    g.add(piece)
    onceDrawn(piece, () => { for (const r of o.replaces ?? []) r.removeFromParent(); o.shown?.() })
    o.ready?.(g)
  })
  if (keepers.size) waiting.push({g, go, wake: wakeOf(o, onPhone())}); else go()
  return g
}

/** the pieces a room stands, by name, so a room can be asked what it holds (tests, the QA sheet) */
export function propsIn(root: THREE.Object3D): PropId[] {
  const out: PropId[] = []; root.traverse(o => { if (o.name.startsWith('prop:')) out.push(o.name.slice(5) as PropId) }); return out
}

/** one placement of a street piece: the box it fills (centre and size, as the district's batches put their boxes) */
export type PropPut = {x: number; y: number; z: number; ry?: number; sx?: number; sy?: number; sz?: number}

/**
 * A street piece stood many times in one draw per part (the district's air-conditioners, bins, cabinets): every
 * placement fills its box as `placeProp` fills a footprint, its floor on the box's floor. Returns at once; the parts
 * join `parent` when the piece arrives and `shown` takes the drawn stand-ins away when they are first drawn. Nothing arrives, nothing changes.
 * Instances are cut by area (`cell` metres) so a long street is culled a block at a time.
 */
export function instanceProp(parent: THREE.Object3D, id: PropId, puts: readonly PropPut[], o: {name?: string; shadow?: boolean; cell?: number; tint?: string; tintK?: number; shown?: () => void} = {}, keep?: <T extends {dispose(): void}>(x: T) => T): void {
  if (!puts.length) return
  void loadProp(id).then(src => {
    if (!src || !parent) return
    const size = src.userData.size as THREE.Vector3
    src.updateMatrixWorld(true)
    // every part of the piece in the pivot's frame (its floor at 0, centred), one geometry each
    const parts: {g: THREE.BufferGeometry; m: THREE.Material}[] = []
    src.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld); keep?.(g)
      const mats = ([] as THREE.Material[]).concat(m.material)
      const tint = o.tint ? new THREE.Color(o.tint) : null
      const paint = (mat: THREE.Material) => { if (!tint) return mat; const c = mat.clone() as THREE.MeshStandardMaterial; c.color.lerp(tint, o.tintK ?? 0.6); keep?.(c); return c }
      // (a part drawn by groups takes its first material: street pieces are one material each after the build)
      parts.push({g, m: paint(mats[0]!)}) })
    const cell = o.cell ?? 96, cells = new Map<string, PropPut[]>()
    for (const p of puts) { const k = Math.floor(p.x / cell) + ':' + Math.floor(p.z / cell); const c = cells.get(k); if (c) c.push(p); else cells.set(k, [p]) }
    const M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
    // the piece's radius at its largest placement: what the district's detail cut reads (look/district.ts cityDetail)
    let rad = 0; for (const p of puts) rad = Math.max(rad, Math.hypot(p.sx ?? size.x, p.sy ?? size.y, p.sz ?? size.z) / 2)
    const made: THREE.Object3D[] = []
    for (const list of cells.values()) for (const part of parts) {
      const im = new THREE.InstancedMesh(part.g, part.m, list.length); keep?.(im as unknown as {dispose(): void})
      list.forEach((p, i) => { const [sx, sy, sz] = fitScale(size, {w: p.sx, h: p.sy, d: p.sz})
        im.setMatrixAt(i, M.compose(P.set(p.x, p.y - (p.sy ?? size.y * sy) / 2, p.z), Qn.setFromAxisAngle(up, p.ry ?? 0), S.set(sx, sy, sz))) })
      im.computeBoundingSphere(); im.castShadow = o.shadow ?? false; im.receiveShadow = true; im.name = o.name ?? 'prop:' + id
      if (rad > 0 && rad <= 2.6) im.userData.detail = Math.max(0.4, rad)
      parent.add(im); made.push(im)
    }
    if (o.shown) onceDrawn(made, o.shown)
  })
}
