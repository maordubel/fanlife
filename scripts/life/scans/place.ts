/**
 * LIFE · street scans — where each scan stands: public/life/scans/manifest.json, in the LEVEL's frame (the district's
 * frame, build.ts `districtFrame`, moved so the ground's door is x = 0, level.ts `centred`). Run after build.mjs:
 *
 *   node --import tsx scripts/life/scans/place.ts <sketchfab-meta-dir>
 *
 * <sketchfab-meta-dir>/<uid>.json is each model's own page as the Sketchfab API v3 returns it (GET /v3/models/{uid}):
 * the licence, the author and the name are read from there, never typed by hand. A row whose licence is not
 * "CC Attribution" or that is not downloadable is refused (rule life-real-scans-cc-by); the one exception is the Old
 * Jaffa square from arrival.space, carried with the creator's permission as the owner stated it.
 *
 * Kinds of place: `osm` (its real spot, OSM metres, and the compass bearing its front faces), `corner` (a shopfront corner
 * skinned onto a district block's street corner), `edge` (a facade skinned onto a block's face on the named street),
 * `kerb` (props on the pavement's back edge near home or along the walk), `beach` (props in the sand).
 * `replace` hides the district blocks under the scan; a skin keeps its block and stands just proud of its wall.
 */
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {districtFrame, inPoly, nearestOn, toLocal, DISTRICT_ROUTE_SIDE, DISTRICT_SQUEEZE, type District, type OsmExtract} from '@/lib/life/hood/district/build'
import {centred} from '@/lib/life/hood/district/level'
import {cityOf} from '@/lib/life/hood/city'
import type {ScanManifest, ScanRow} from '@/lib/life/rush-render/look/scans'

type V = {x: number; z: number}
type Piece = {slug: string; city: 'tlv' | 'ath'; role: 'place' | 'dress'; source: 'sketchfab' | 'arrival'; uid: string; name?: string; author?: string; authorName?: string; url?: string; licence?: string; licenceNote?: string; from?: number
  place: {kind: 'osm' | 'corner' | 'edge' | 'kerb' | 'beach'; at?: [number, number]; heading?: number; replace?: boolean; skin?: boolean; hide?: [number, number]; near?: 'home' | 'route'; radius?: number; street?: string[]; width?: number; nth?: number; count?: number; label: string; lat?: number; lon?: number}}
type Built = {slug: string; originalSha256: string | null; originalTriangles: number; triangles: number; size: [number, number, number]; min: [number, number, number]; texture: number; bytes: number; deyellowed: number}

const META = process.argv[2]
if (!META) { console.error('usage: place.ts <sketchfab-meta-dir>'); process.exit(1) }
const {pieces} = JSON.parse(readFileSync('scripts/life/scans/pieces.json', 'utf8')) as {pieces: Piece[]}
const built = new Map((JSON.parse(readFileSync('scripts/life/scans/build.json', 'utf8')).rows as Built[]).map(r => [r.slug, r]))
const CLUB = {tlv: 'hapoel-tel-aviv', ath: 'panathinaikos'} as const
const r1 = (v: number) => Math.round(v * 100) / 100

/** a seeded random, so the props stand where they stood last time */
function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
const hash = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

const frames = new Map<string, {T: (q: [number, number]) => V; ang: number; dx: number; d: District; raw: District}>()
function frame(club: string) {
  let f = frames.get(club); if (f) return f
  const osm = JSON.parse(readFileSync(`content/life/city/${club}.osm.json`, 'utf8')) as OsmExtract
  const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
  const city = cityOf(club)!, g = city.grounds[city.grounds.length - 1]!
  const {T, ang} = districtFrame(toLocal(osm, city.home.at[0], city.home.at[1]), toLocal(osm, g.at[0], g.at[1]), DISTRICT_SQUEEZE[club] ?? 1)
  const d = centred(raw), dx = d.rooms.find(r => r.id === 'ground')!.door.x - raw.rooms.find(r => r.id === 'ground')!.door.x
  f = {T, ang, dx, d, raw}; frames.set(club, f); return f
}
/** the compass bearing a front faces (0 = north, clockwise) → three.js rotation.y in the level's frame */
function bearingToRy(ang: number, bearing: number) {
  const b = bearing * Math.PI / 180, ox = Math.sin(b), oz = -Math.cos(b), c = Math.cos(ang), s = Math.sin(ang)
  return Math.atan2(ox * c + oz * s, -ox * s + oz * c)
}
const ryFacing = (dir: V) => Math.atan2(dir.x, dir.z)
const centroid = (p: V[]) => ({x: p.reduce((a, q) => a + q.x, 0) / p.length, z: p.reduce((a, q) => a + q.z, 0) / p.length})
/** the level-frame corners of a scan's footprint (`w` × `d` about its pivot, turned by ry) */
function footprint(at: V, ry: number, w: number, d: number): V[] {
  const c = Math.cos(ry), s = Math.sin(ry)
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => ({x: at.x + x! * c + z! * s, z: at.z - x! * s + z! * c}))
}
const inCorridor = (d: District, q: V) => nearestOn(d.route ?? [], q).d <= DISTRICT_ROUTE_SIDE
const near = (d: District, q: V, r: number) => d.streets.some(s => nearestOn(s.p, q).d < r)

const rows: ScanRow[] = []
for (const p of pieces) {
  const club = CLUB[p.city], f = frame(club), b = built.get(p.slug)
  if (!b) throw new Error(`${p.slug}: not built (run build.mjs)`)
  // the licence, from the model's own page
  let credit: Pick<ScanRow, 'name' | 'author' | 'authorName' | 'url' | 'licence' | 'licenceUrl' | 'licenceNote'>
  if (p.source === 'sketchfab') {
    const m = JSON.parse(readFileSync(`${META}/${p.uid}.json`, 'utf8'))
    if (m.license?.label !== 'CC Attribution' || m.isDownloadable !== true) throw new Error(`${p.slug}: licence ${m.license?.label} / downloadable ${m.isDownloadable}: refused`)
    credit = {name: m.name, author: m.user.username, authorName: m.user.displayName || m.user.username, url: `https://sketchfab.com/3d-models/${p.uid}`, licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', licenceNote: null}
  } else credit = {name: p.name!, author: p.author!, authorName: p.authorName!, url: p.url!, licence: 'creator-permission', licenceUrl: null, licenceNote: p.licenceNote ?? null}

  const d = f.d, pl = p.place, R = rng(hash(p.slug)), puts: {x: number; z: number; ry: number}[] = []
  let hide: number[] = [], zone: 'district' | 'city' = 'district'
  const home = d.rooms.find(r => r.id === 'home')!.door
  const W = b.size[0], D = b.size[2], fp = (at: V, ry: number) => footprint(at, ry, pl.hide?.[0] ?? W, pl.hide?.[1] ?? D)
  const doors = d.rooms.map(r => r.door)
  if (pl.kind === 'osm') {
    const q = f.T(pl.at!), at = {x: q.x + f.dx, z: q.z}, ry = bearingToRy(f.ang, pl.heading ?? 0)
    puts.push({x: at.x, z: at.z, ry})
    zone = inCorridor(d, at) ? 'district' : 'city'
    if (pl.replace) { const box = fp(at, ry); hide = d.buildings.filter(bl => inPoly(box, centroid(bl.p)) || bl.p.some(v => inPoly(box, v))).map(bl => bl.id) }
  } else if (pl.kind === 'corner' || pl.kind === 'edge') {
    // the blocks on the street the scan belongs to, nearest home (a corner) or along the named street (a face)
    const want = pl.kind === 'corner' ? 2 : 1, cands: {at: V; out: V; score: number; id: number}[] = []
    const onStreet = pl.street ? d.streets.filter(s => pl.street!.some(n => (s.name ?? '').includes(n))) : d.streets
    for (const bl of d.buildings) {
      if (bl.src === 'fill' || bl.p.length < 4) continue
      const P = bl.p[0]!.x === bl.p[bl.p.length - 1]!.x && bl.p[0]!.z === bl.p[bl.p.length - 1]!.z ? bl.p.slice(0, -1) : bl.p, n = P.length
      const ctr = centroid(P)
      for (let i = 0; i < n; i++) {
        const a = P[(i + n - 1) % n]!, v = P[i]!, c = P[(i + 1) % n]!
        if (want === 2) {
          const e1 = {x: a.x - v.x, z: a.z - v.z}, e2 = {x: c.x - v.x, z: c.z - v.z}, l1 = Math.hypot(e1.x, e1.z), l2 = Math.hypot(e2.x, e2.z)
          if (l1 < 6 || l2 < 6) continue
          const cos = (e1.x * e2.x + e1.z * e2.z) / l1 / l2; if (Math.abs(cos) > 0.3) continue
          const out = {x: -(e1.x / l1 + e2.x / l2), z: -(e1.z / l1 + e2.z / l2)}, L = Math.hypot(out.x, out.z); out.x /= L; out.z /= L
          if ((v.x - ctr.x) * out.x + (v.z - ctr.z) * out.z <= 0) continue // a convex corner only
          const tip = {x: v.x + out.x * 4, z: v.z + out.z * 4}
          if (!near({...d, streets: onStreet}, tip, 9)) continue
          const dh = Math.hypot(v.x - home.x, v.z - home.z); if (dh < 25 || dh > (pl.radius ?? 220)) continue
          if (doors.some(q => Math.hypot(q.x - v.x, q.z - v.z) < 14)) continue
          cands.push({at: {x: v.x + out.x * 0.15, z: v.z + out.z * 0.15}, out, score: dh, id: bl.id})
        } else {
          const e = {x: c.x - v.x, z: c.z - v.z}, l = Math.hypot(e.x, e.z); if (l < (pl.width ?? W) * 0.85) continue
          const mid = {x: (v.x + c.x) / 2, z: (v.z + c.z) / 2}
          let out = {x: e.z / l, z: -e.x / l}; if ((mid.x - ctr.x) * out.x + (mid.z - ctr.z) * out.z < 0) out = {x: -out.x, z: -out.z}
          const tip = {x: mid.x + out.x * 5, z: mid.z + out.z * 5}
          if (!near({...d, streets: onStreet}, tip, 14)) continue
          if (doors.some(q => Math.hypot(q.x - mid.x, q.z - mid.z) < 18)) continue
          cands.push({at: {x: mid.x + out.x * 0.15, z: mid.z + out.z * 0.15}, out, score: nearestOn(d.route ?? [], mid).d, id: bl.id})
        }
      }
    }
    cands.sort((a, b) => a.score - b.score)
    // a second face of the same kind stands on another block, well apart from the first scan of the street
    const taken = rows.filter(r => r.club === club && r.role === 'place').flatMap(r => r.puts)
    const pick = cands.filter(c => taken.every(t => Math.hypot(t.x - c.at.x, t.z - c.at.z) > 60))[pl.nth ?? 0] ?? cands[0]
    if (!pick) throw new Error(`${p.slug}: no ${pl.kind} found`)
    puts.push({x: pick.at.x, z: pick.at.z, ry: ryFacing(pick.out)})
    if (!pl.skin) hide = [pick.id]
  } else if (pl.kind === 'kerb') {
    // the pavement's back edge (by the house walls), near home or along the walk, clear of doors and of each other
    const route = d.route ?? [], anchor = pl.near === 'home' ? [home] : route
    const segs = d.streets.filter(s => s.road > 0 && s.kind !== 'promenade').flatMap(s => s.p.slice(1).map((q, i) => ({a: s.p[i]!, b: q, s})))
      .filter(g => anchor.some(an => nearestOn([g.a, g.b], an).d < (pl.near === 'home' ? (pl.radius ?? 140) : 30)) && Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z) > 8)
    const already = rows.filter(r => r.club === club).flatMap(r => r.puts)
    for (let tries = 0; puts.length < (pl.count ?? 1) && tries < 4000; tries++) {
      const g = segs[Math.floor(R() * segs.length)]; if (!g) break
      const t = 0.15 + R() * 0.7, L = Math.hypot(g.b.x - g.a.x, g.b.z - g.a.z), dir = {x: (g.b.x - g.a.x) / L, z: (g.b.z - g.a.z) / L}, sd = R() < 0.5 ? 1 : -1
      const off = g.s.road / 2 + g.s.walk - 0.45, nrm = {x: -dir.z * sd, z: dir.x * sd}
      const at = {x: g.a.x + (g.b.x - g.a.x) * t + nrm.x * off, z: g.a.z + (g.b.z - g.a.z) * t + nrm.z * off}
      if (doors.some(q => Math.hypot(q.x - at.x, q.z - at.z) < 5)) continue
      if ([...already, ...puts].some(q => Math.hypot(q.x - at.x, q.z - at.z) < 9)) continue
      if (d.buildings.some(bl => Math.abs(bl.p[0]!.x - at.x) < 60 && Math.abs(bl.p[0]!.z - at.z) < 60 && inPoly(bl.p, at))) continue
      // its back to the wall, its front to the street
      puts.push({x: r1(at.x), z: r1(at.z), ry: r1(ryFacing({x: -nrm.x, z: -nrm.z}))})
    }
  } else if (pl.kind === 'beach') {
    const sand = d.green.filter(g => g.kind === 'beach')
    const already = rows.filter(r => r.club === club).flatMap(r => r.puts)
    for (let tries = 0; puts.length < (pl.count ?? 1) && tries < 4000; tries++) {
      const g = sand[Math.floor(R() * sand.length)]; if (!g) break
      const xs = g.p.map(q => q.x), zs = g.p.map(q => q.z)
      const at = {x: Math.min(...xs) + R() * (Math.max(...xs) - Math.min(...xs)), z: Math.min(...zs) + R() * (Math.max(...zs) - Math.min(...zs))}
      if (!inPoly(g.p, at) || near(d, at, 12)) continue
      if ([...already, ...puts].some(q => Math.hypot(q.x - at.x, q.z - at.z) < 2.2)) continue
      puts.push({x: r1(at.x), z: r1(at.z), ry: r1(R() * Math.PI * 2)})
    }
  }
  if (!puts.length) throw new Error(`${p.slug}: nowhere to stand`)
  rows.push({slug: p.slug, club, city: p.city, role: p.role, file: `/life/scans/${p.city}/${p.slug}.glb`, source: p.source, uid: p.uid, ...credit,
    place: pl.label, zone, skin: !!pl.skin, ...(pl.lat != null ? {lat: pl.lat, lon: pl.lon!} : {}), ...(p.from ? {from: p.from} : {}),
    puts: puts.map(q => ({x: r1(q.x), z: r1(q.z), ry: r1(q.ry)})), hide, size: b.size, originalTriangles: b.originalTriangles, triangles: b.triangles, bytes: b.bytes, texture: b.texture, originalSha256: b.originalSha256})
  console.log(p.slug.padEnd(24), zone.padEnd(8), puts.length, 'put(s)', hide.length ? `hides ${hide.length}` : '', JSON.stringify(puts[0]))
}
const out: ScanManifest = {note: 'LIFE street scans (rule life-real-scans-cc-by): written by scripts/life/scans/place.ts from pieces.json, build.json and each model\'s own Sketchfab page. Positions in the level frame (metres, the ground\'s door at x 0); ry = three.js rotation.y.', rows}
writeFileSync('public/life/scans/manifest.json', JSON.stringify(out, null, 1) + '\n')
if (existsSync('scripts/life/scans/build.json')) console.log('manifest rows', rows.length)
