import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

/**
 * The rooms' real furniture: CC0 pieces from Poly Haven, rebuilt for a phone by `scripts/life/props/build.mjs`
 * (`public/life/props/manifest.json` holds each piece's page, authors, original hash and triangle count).
 *
 * A room never waits for them. It draws its own furniture in code as it always has; when a piece arrives
 * it stands exactly where that furniture stood, fitted to the same footprint and height, and the drawn
 * one leaves. A piece that fails to load leaves the drawn one in place, so a slow line or a missing file
 * costs a little realism and nothing else.
 *
 * Every model faces +z in its file. `face` turns it to the room: the side a person sits or stands on.
 */
export const PROPS = ['armchair', 'sofa', 'sofa-leather', 'coffee-table', 'coffee-table-round', 'vitrine', 'dresser', 'bookshelf', 'tv-wood', 'tv-crt',
  'clock', 'frame', 'plant', 'side-table', 'pillows', 'vase', 'chair-white', 'chair-blue', 'pot', 'jug', 'kettle', 'clay-pot', 'ball', 'nightstand',
  'walkman', 'a-board', 'steel-shelves', 'crate', 'box', 'stationery', 'pub-table', 'monobloc', 'bench', 'stool', 'wall-shelf', 'basket',
  'photo-stand', 'kitchen-table', 'low-table', 'office-desk', 'day-bed', 'school-desk', 'school-chair'] as const
export type PropId = (typeof PROPS)[number]
export type Face = 'x+' | 'x-' | 'z+' | 'z-'

export interface PropPlace {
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
  /** the drawn stand-ins this piece takes over: taken out of the room when it arrives */
  replaces?: THREE.Object3D[]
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
  return loader().loadAsync(ROOT + id + '.glb').then(g => {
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

/**
 * Stand a piece in a room. Returns its group at once (empty until the piece arrives) so the caller can
 * hang it, hide it with the room or move it like anything else it drew.
 */
export function placeProp(parent: THREE.Object3D, id: PropId, o: PropPlace, keep?: <T extends {dispose(): void}>(x: T) => T): THREE.Group {
  const g = new THREE.Group(); g.name = 'prop:' + id
  g.position.set(o.x, o.y, o.z); g.rotation.y = TURN[o.face ?? 'z+'] + (o.turn ?? 0)
  parent.add(g)
  void loadProp(id).then(src => {
    if (!src || !g.parent) return
    const piece = src.clone(true), size = src.userData.size as THREE.Vector3
    piece.scale.set(...fitScale(size, o))
    const tint = o.tint ? new THREE.Color(o.tint) : null, k = o.tintK ?? 0.75
    piece.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return
      m.castShadow = o.shadow ?? false
      // a mesh keeps the shape of its material: an array only where the geometry has groups to draw it by
      if (tint) { const paint = (mat: THREE.Material) => { const c = mat.clone() as THREE.MeshStandardMaterial; c.color.lerp(tint, k); keep?.(c); return c }
        m.material = Array.isArray(m.material) ? m.material.map(paint) : paint(m.material) } })
    g.add(piece)
    for (const r of o.replaces ?? []) r.removeFromParent()
    o.ready?.(g)
  })
  return g
}

/** the pieces a room stands, by name, so a room can be asked what it holds (tests, the QA sheet) */
export function propsIn(root: THREE.Object3D): PropId[] {
  const out: PropId[] = []; root.traverse(o => { if (o.name.startsWith('prop:')) out.push(o.name.slice(5) as PropId) }); return out
}
