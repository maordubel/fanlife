/**
 * LIFE · the city — THE FRAME: the real city laid round the playable district, for the illustrated map and the street's
 * horizon. The district (the level) keeps its own geometry; the city past it is DRAWN, never walked. Everything keeps its
 * real compass relation to the ground: a place's bearing from the ground, turned so that "up the street toward the ground"
 * is the way the family's street really runs (`approach`), and its distance squeezed onto the page (near things near,
 * the mountains at the page's edge) and always outside the district. Pure.
 */
import {approach, bearingKm, cityOf, groundAt, landmarkState, relBearing, relDir} from './index'
import type {CityProfile, Glyph, GroundEra, LandmarkState} from './types'
import {drawing} from './glyphs'

type Box = {x0: number; x1: number; z0: number; z1: number}
type V = {x: number; z: number}
export type FrameLandmark = {id: string; glyph: Glyph; state: LandmarkState; x: number; z: number; rel: number; km: number; height: number; lit: boolean; horizon: boolean
  /** the drawing's scale on the map (drawing metres to map metres) */ s: number}
export type CityFrame = {
  club: string; city: string; year: number
  /** the compass bearing the street runs toward the ground, and where north lies from up the page (degrees, clockwise) */
  approach: number; north: number
  /** the ground's centre in the world (the map's bowl) */ anchor: V
  ground: GroundEra
  /** the district of the ground and of home, placed for their labels */ labels: {key: string; x: number; z: number; kind: 'district' | 'home' | 'water' | 'feature'}[]
  sea: {id: string; n: V; d: number} | null
  rivers: {id: string; p: V; dir: V; w: number}[]
  ports: {id: string; x: number; z: number; n: V}[]
  hills: {id: string; x: number; z: number; r: number}[]
  parks: {id: string; x: number; z: number; r: number}[]
  landmarks: FrameLandmark[]
  /** everything drawn, for the page */ extent: Box
}

const SHORE_GLYPHS: readonly Glyph[] = ['lighthouse', 'cranes', 'promenade', 'hammerhead']
const WATER_GLYPHS: readonly Glyph[] = ['ferry']

/** how far a ray from p inside the box runs before it leaves it */
function exit(b: Box, p: V, d: V): number {
  const tx = d.x > 1e-6 ? (b.x1 - p.x) / d.x : d.x < -1e-6 ? (b.x0 - p.x) / d.x : Infinity
  const tz = d.z > 1e-6 ? (b.z1 - p.z) / d.z : d.z < -1e-6 ? (b.z0 - p.z) / d.z : Infinity
  return Math.max(0, Math.min(tx, tz))
}
/** a real distance squeezed onto the page: past the district's edge, near things near, far things at the page's rim */
export const squeeze = (km: number) => 20 + 290 * (1 - Math.exp(-km / 2.5))

export function cityFrame(club: string | null | undefined, year: number, district: Box, anchor: V): CityFrame | null {
  const p = cityOf(club); return p ? frameOf(p, year, district, anchor) : null
}

export function frameOf(p: CityProfile, year: number, district: Box, anchor: V): CityFrame {
  const g = groundAt(p, year), appr = approach(p, year), pad = {x0: district.x0 - 8, x1: district.x1 + 8, z0: district.z0 - 8, z1: district.z1 + 8}
  const place = (b: number, km: number): V & {rel: number} => { const rel = relBearing(b, appr), d = relDir(rel), D = exit(pad, anchor, d) + squeeze(km); return {x: anchor.x + d.x * D, z: anchor.z + d.z * D, rel} }
  const at = (ll: readonly [number, number]) => { const q = bearingKm(g.at, ll); return {...place(q.bearing, q.km), km: q.km, bearing: q.bearing} }
  // the sea: the shore as a line across its bearing, and never over a corner of the streets
  const s0 = p.water.find(w => w.kind === 'sea')
  const sea = s0 && s0.kind === 'sea' ? (() => { const n = relDir(relBearing(s0.toward, appr)), q = place(s0.toward, s0.shore); return {id: s0.id, n, d: Math.max((q.x - anchor.x) * n.x + (q.z - anchor.z) * n.z, ...[pad.x0, pad.x1].flatMap(x => [pad.z0, pad.z1].map(z => (x - anchor.x) * n.x + (z - anchor.z) * n.z + 4)))} })() : null
  const along = (v: V) => sea ? (v.x - anchor.x) * sea.n.x + (v.z - anchor.z) * sea.n.z : 0
  const toShore = (v: V, off: number): V => { if (!sea) return v; const k = sea.d + off - along(v); return {x: v.x + sea.n.x * k, z: v.z + sea.n.z * k} }
  // the rivers: a line through their point, along their course, moved clear of the district
  const corners = [[pad.x0, pad.z0], [pad.x1, pad.z0], [pad.x0, pad.z1], [pad.x1, pad.z1]] as const
  const rivers = p.water.flatMap(w => {
    if (w.kind !== 'river') return []
    const q = at(w.through), dir = relDir(relBearing(w.course, appr)), nrm = {x: -dir.z, z: dir.x}, wm = Math.max(6, Math.min(24, w.width / 22))
    const side = Math.sign(nrm.x * (q.x - anchor.x) + nrm.z * (q.z - anchor.z)) || 1, c = nrm.x * q.x + nrm.z * q.z
    const need = side * Math.max(...corners.map(([x, z]) => side * (nrm.x * x + nrm.z * z))) + side * (wm / 2 + 6)
    const shift = side * c < side * need ? need - c : 0
    return [{id: w.id, p: {x: q.x + nrm.x * shift, z: q.z + nrm.z * shift}, dir, w: wm}]
  })
  const onRiver = (v: V): V | null => { let best: V | null = null, bd = Infinity; for (const r of rivers) { const t = (v.x - r.p.x) * r.dir.x + (v.z - r.p.z) * r.dir.z, q = {x: r.p.x + r.dir.x * t, z: r.p.z + r.dir.z * t}, d = Math.hypot(q.x - v.x, q.z - v.z); if (d < bd) { bd = d; best = q } } return best }
  const ports = p.features.filter(f => f.kind === 'port').map(f => { const q = at(f.at); const v = sea ? toShore(q, 2) : onRiver(q) ?? q; return {id: f.id, x: v.x, z: v.z, n: sea ? sea.n : relDir(q.rel)} })
  const hills = p.features.filter(f => f.kind === 'hill').map(f => { const q = at(f.at); return {id: f.id, x: q.x, z: q.z, r: Math.max(10, Math.min(46, (f.size ?? 1) * 12))} })
  const parks = p.features.filter(f => f.kind === 'park').map(f => { const q = at(f.at); return {id: f.id, x: q.x, z: q.z, r: Math.max(8, Math.min(26, (f.size ?? 0.5) * 22))} })
  const landmarks: FrameLandmark[] = p.landmarks.flatMap(l => {
    const state = landmarkState(l, year); if (state === 'gone') return []
    const q = at(l.at); if (q.km < 0.25) return []
    let v: V = q
    if (sea && WATER_GLYPHS.includes(l.glyph)) v = toShore(q, 14)
    else if (sea && SHORE_GLYPHS.includes(l.glyph)) v = toShore(q, -3)
    else if (sea && along(q) > sea.d - 10) v = toShore(q, -12)
    if (l.glyph === 'archBridge') v = onRiver(q) ?? v
    else if (!sea && (WATER_GLYPHS.includes(l.glyph) || l.glyph === 'cranes' || l.glyph === 'hammerhead')) { const r = onRiver(q); if (r) v = {x: r.x + (q.x - r.x) * 0.15, z: r.z + (q.z - r.z) * 0.15} }
    const s = l.glyph === 'mountain' ? 2.2 : l.glyph === 'acropolis' || l.glyph === 'walledTown' ? 2.6 : l.glyph === 'archBridge' ? 2.6 : 2.2
    return [{id: l.id, glyph: l.glyph, state, x: v.x, z: v.z, rel: q.rel, km: q.km, height: l.height, lit: !!l.lit, horizon: l.horizon, s}]
  })
  // the labels: the ground's district by the ground, home's at the foot of the street, the water and the features by their own
  const labels: CityFrame['labels'] = [
    {key: `city.place.${p.district}`, x: anchor.x + district.x1 - 30, z: anchor.z + 30, kind: 'district'},
    {key: `city.place.${p.home.id}`, x: 0, z: district.z1 + 4, kind: 'home'},
    ...(sea ? [{key: `city.water.${sea.id}`, x: anchor.x + sea.n.x * (sea.d + 40) - sea.n.z * 30, z: anchor.z + sea.n.z * (sea.d + 40) + sea.n.x * 30, kind: 'water' as const}] : []),
    ...rivers.map(r => ({key: `city.water.${r.id}`, x: r.p.x + r.dir.x * 30, z: r.p.z + r.dir.z * 30, kind: 'water' as const})),
    ...hills.filter(h => !landmarks.some(l => Math.hypot(l.x - h.x, l.z - h.z) < 20)).map(h => ({key: `city.feat.${h.id}`, x: h.x, z: h.z + h.r * 0.3, kind: 'feature' as const})),
    ...parks.map(h => ({key: `city.feat.${h.id}`, x: h.x, z: h.z + h.r + 4, kind: 'feature' as const})),
  ]
  // the page: the district and everything drawn round it
  let x0 = district.x0, x1 = district.x1, z0 = district.z0, z1 = district.z1
  const grow = (x: number, z: number, r = 0) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r) }
  for (const l of landmarks) { const d = drawing(l.glyph, l.state); grow(l.x, l.z, (d?.w ?? 10) * l.s + 6); grow(l.x, l.z - (d?.h ?? 10) * l.s, 4) }
  for (const h of [...hills, ...parks]) grow(h.x, h.z, h.r + 4)
  for (const q of ports) grow(q.x, q.z, 30)
  if (sea) grow(anchor.x + sea.n.x * (sea.d + 60), anchor.z + sea.n.z * (sea.d + 60))
  return {club: p.club, city: p.city, year, approach: appr, north: relBearing(0, appr), anchor, ground: g, labels, sea, rivers, ports, hills, parks, landmarks, extent: {x0, x1, z0, z1}}
}

/** what stands on the street's horizon: each landmark's real bearing from the ground (street-relative) and its distance */
/**
 * Where a landmark is SHOWN on the street's horizon: its real street-relative bearing, drawn halfway toward the nearest of
 * the street's four open views (up the street past the ground, back past home, down the side streets either way), so that
 * it stands in the sky the roofs leave open. It keeps its side and its order: a thing to the right stays to the right.
 */
export const viewRel = (rel: number): number => { const axis = Math.round(rel / 90) * 90; return axis + (rel - axis) * 0.5 }

export function horizonOf(p: CityProfile, year: number): {landmarks: {id: string; glyph: Glyph; state: LandmarkState; rel: number; view: number; km: number; height: number; lit: boolean}[]; sea: {rel: number; view: number; km: number} | null} {
  const g = groundAt(p, year), appr = approach(p, year)
  const landmarks = p.landmarks.filter(l => l.horizon).flatMap(l => { const state = landmarkState(l, year); if (state === 'gone') return []; const q = bearingKm(g.at, l.at); if (q.km < 0.25) return []; const rel = relBearing(q.bearing, appr); return [{id: l.id, glyph: l.glyph, state, rel, view: viewRel(rel), km: q.km, height: l.height, lit: !!l.lit}] })
  const s = p.water.find(w => w.kind === 'sea')
  return {landmarks, sea: s && s.kind === 'sea' ? (() => { const rel = relBearing(s.toward, appr); return {rel, view: viewRel(rel), km: s.shore} })() : null}
}
