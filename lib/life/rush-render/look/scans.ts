import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {loadForDevice} from './packed'
import type {DueFiles} from './due'
import type {District} from '@/lib/life/hood/district/build'
import manifest from '@/public/life/scans/manifest.json'

/**
 * LIFE · the street scans (owner, 19.12.2026, rule life-real-scans-cc-by): real photogrammetry and laser scans of Tel
 * Aviv-Yafo and Athens, each credited on /credits and in docs/fanlife/import-register.md, stood where they really are
 * (or, where the author gives no address, as a stand-in on a matching street, said so in the row's `place`).
 *
 * `public/life/scans/manifest.json` (scripts/life/scans/place.ts) holds every row in the level's frame. The scans never
 * hold up the street: they are fetched a moment after it opens, one at a time, and a scan that fails to arrive leaves the
 * district as it was. A `replace` scan's district blocks are left out of the drawn district from the start (the sim keeps
 * them, so the walls still stop him); a skin stands just proud of its block's wall and keeps the block.
 */
export type ScanPut = {x: number; z: number; ry: number}
export type ScanRow = {
  slug: string; club: string; city: 'tlv' | 'ath'; role: 'place' | 'dress'; file: string; source: 'sketchfab' | 'arrival'; uid: string
  name: string; author: string; authorName: string; url: string
  /** 'CC BY 4.0' (Sketchfab, checked on the model's own page) or 'creator-permission' (the Old Jaffa square) */
  licence: string; licenceUrl: string | null; licenceNote: string | null
  /** where it stands, in words (a stand-in says so) */ place: string
  /** inside the playable district, or out in the full city round it (look/wideCity.ts) */ zone: 'district' | 'city'
  skin: boolean; lat?: number; lon?: number
  /** the first story year it is drawn in */ from?: number
  puts: ScanPut[]; hide: number[]
  size: [number, number, number]; originalTriangles: number; triangles: number; bytes: number; texture: number; originalSha256: string | null
}
export type ScanManifest = {note: string; rows: ScanRow[]}

const ROWS = (manifest as ScanManifest).rows
/** the side of the cells a small scanned prop's copies are cut into, metres (the district's small things' cells) */
const SCAN_CELL = 96
export const scanRows = (club: string): ScanRow[] => ROWS.filter(r => r.club === club)
/** the district blocks the scans stand in place of (drawn district only) */
export function scanHidden(club: string): Set<number> { return new Set(scanRows(club).flatMap(r => r.hide)) }
/** where a scan out in the full city stands: the wide city leaves its block out (look/wideCity.ts) */
export function scanCovers(club: string): {x: number; z: number; r: number}[] {
  return scanRows(club).filter(r => r.zone === 'city' && r.role === 'place').flatMap(r => r.puts.map(p => ({x: p.x, z: p.z, r: Math.hypot(r.size[0], r.size[2]) / 2})))
}

let LOADER: GLTFLoader | null = null
const loader = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))

export type ScanDress = {/** QA: the scans standing now */ probe(): {slug: string; puts: number; triangles: number}[]; dispose(): void}

/**
 * Stand the club's scans. Returns at once; each arrives after `delay` ms, in turn. A placed scan is one mesh per piece;
 * a prop stood many times is one instanced draw per part, every slot used (never a hidden instance).
 */
export function dressScans(x: {group: THREE.Group; district: District; year: number | null; /** a phone: small props in cells that leave the lens */ lite?: boolean; /** when each is read (due.ts) */ due?: DueFiles; delay?: number; onSolid?: (list: {x: number; z: number; r: number}[]) => void}): ScanDress {
  const rows = scanRows(x.district.club).filter(r => x.year == null || r.from == null || x.year >= r.from)
  const made: {slug: string; puts: number; triangles: number; objs: THREE.Object3D[]}[] = []
  const owned: {dispose(): void}[] = []
  let gone = false
  const one = async (r: ScanRow) => {
    if (typeof window === 'undefined') return
    const g = await loadForDevice(loader(), r.file).catch(() => null)
    if (!g || gone) return
    const parts: THREE.Mesh[] = []
    g.scene.updateMatrixWorld(true)
    g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) parts.push(m) })
    let tris = 0
    const objs: THREE.Object3D[] = []
    for (const m of parts) {
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); geo.computeBoundingSphere(); owned.push(geo)
      const mats = ([] as THREE.Material[]).concat(m.material)
      for (const mat of mats) { const s = mat as THREE.MeshStandardMaterial; s.envMapIntensity = 0.4; if (s.map) s.map.anisotropy = 4; owned.push(mat) }
      const n = (geo.index ? geo.index.count : geo.attributes.position!.count) / 3
      if (r.puts.length === 1) {
        const p = r.puts[0]!, mesh = new THREE.Mesh(geo, m.material)
        mesh.position.set(p.x, 0, p.z); mesh.rotation.y = p.ry; mesh.receiveShadow = true; mesh.castShadow = r.role === 'dress'
        mesh.name = 'scan:' + r.slug; mesh.userData.dayWall = r.role === 'place'; mesh.updateMatrix(); mesh.matrixAutoUpdate = false
        x.group.add(mesh); objs.push(mesh)
      } else {
        // on a phone a small prop (a chair, a crate) is a small thing of the street: its copies in the district's 96 m cells, each cell
        // leaving the lens past the small things' distance (look/district.ts cityDetail), as the street's own pieces do;
        // one instanced mesh over the whole district was drawn from anywhere (a phone's evening walk: 49k triangles of chairs)
        const rad = Math.hypot(r.size[0], r.size[1], r.size[2]) / 2, small = !!x.lite && r.role === 'dress' && rad > 0 && rad <= 2.6
        const cells = new Map<string, ScanPut[]>()
        for (const p of r.puts) { const k = small ? Math.floor(p.x / SCAN_CELL) + ':' + Math.floor(p.z / SCAN_CELL) : 'all'; const c = cells.get(k); if (c) c.push(p); else cells.set(k, [p]) }
        for (const list of cells.values()) {
          const im = new THREE.InstancedMesh(geo, m.material, list.length), q = new THREE.Object3D()
          list.forEach((p, i) => { q.position.set(p.x, 0, p.z); q.rotation.set(0, p.ry, 0); q.updateMatrix(); im.setMatrixAt(i, q.matrix) })
          im.count = list.length; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere()
          im.receiveShadow = true; im.castShadow = false; im.name = 'scan:' + r.slug
          if (small) im.userData.detail = Math.max(0.4, rad)
          x.group.add(im); objs.push(im); owned.push({dispose: () => im.dispose()})
        }
      }
      tris += n * r.puts.length
    }
    // a prop stands in the way like a bin or a post (footprints.addSolids); a placed scan's walls are the district's own
    if (r.role === 'dress') x.onSolid?.(r.puts.map(p => ({x: p.x, z: p.z, r: Math.max(0.25, Math.min(r.size[0], r.size[2]) * 0.42)})))
    made.push({slug: r.slug, puts: r.puts.length, triangles: Math.round(tris), objs})
  }
  const timer = setTimeout(() => { if (x.due) { let line: Promise<unknown> = Promise.resolve(); for (const r of rows) x.due.when(r.puts, 90 + Math.hypot(r.size[0], r.size[1], r.size[2]) * 4, () => { line = line.then(() => (gone ? undefined : one(r))) }); return }
    void rows.reduce((p, r) => p.then(() => (gone ? undefined : one(r))), Promise.resolve()) }, x.delay ?? 2200)
  return {
    probe: () => made.map(({slug, puts, triangles}) => ({slug, puts, triangles})),
    dispose() {
      gone = true; clearTimeout(timer)
      for (const m of made) for (const o of m.objs) o.removeFromParent()
      for (const o of owned) o.dispose()
      made.length = 0; owned.length = 0
    },
  }
}
