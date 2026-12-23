'use client'
/**
 * LIFE · the game — THE REAL CITY round the district on the illustrated map (round 5; owner, 8.12.2026: "the map of the
 * game's city and of the real stadium area"). Drawn in the atlas's own hand from `lib/life/hood/city/frame.ts`: the city's
 * roofs as a fine pattern past the district's sheet, the sea past its shore with a strip of beach and a line of foam,
 * the rivers, the hills as inked mounds, the parks, the port's piers with ships at them, and every landmark as an inked
 * elevation standing at its real compass relation to the ground (`city/glyphs.ts`, the same drawing the street's horizon
 * uses). Nothing here can be walked: the district is the level, the city is paper. Colours are map tokens (map.module.css).
 */
import {memo} from 'react'
import {project, type Atlas, type Rect} from '@/lib/life/hood/map/atlas'
import {drawing, type Tone} from '@/lib/life/hood/city/glyphs'
import type {CityFrame, FrameLandmark} from '@/lib/life/hood/city/frame'
import css from './map.module.css'

type V = {x: number; z: number}
const P = (x: number, z: number, h = 0) => { const p = project(x, z, h); return `${p.x.toFixed(2)},${p.y.toFixed(2)}` }
const poly = (pts: V[], h = 0) => pts.map(p => P(p.x, p.z, h)).join(' ')
const TONE: Record<Tone, string> = {rock: css.cRock!, hill: css.cHill!, far: css.cFar!, light: css.cStone!, mass: css.cMass!, dark: css.cDark!, roof: css.cRoof!, copper: css.cCopper!, lit: css.cLit!, signal: css.cSignal!, water: css.cWater!, green: css.cGreen!, brick: css.cBrick!, glass: css.cGlass!, sand: css.cSand!}

/** a convex polygon cut by a half-plane: keep where n·(p − o) ≥ d */
function clip(pts: V[], o: V, n: V, d: number): V[] {
  const out: V[] = [], f = (p: V) => (p.x - o.x) * n.x + (p.z - o.z) * n.z - d
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]!, fa = f(a), fb = f(b)
    if (fa >= 0) out.push(a)
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t}) } })
  return out
}
const rectPts = (r: Rect): V[] => [{x: r.x0, z: r.z0}, {x: r.x1, z: r.z0}, {x: r.x1, z: r.z1}, {x: r.x0, z: r.z1}]
const circle = (c: V, r: number, n = 18): V[] => Array.from({length: n}, (_, i) => ({x: c.x + Math.cos(i / n * Math.PI * 2) * r, z: c.z + Math.sin(i / n * Math.PI * 2) * r}))

/** the city's ground past the district's sheet: its roofs as a fine pattern, its hills and its parks */
export const CityUnder = memo(function CityUnder({a}: {a: Atlas}) {
  const c = a.city; if (!c) return null
  const pg = a.page
  return (
    <g>
      <defs>
        <pattern id="lgCityRoofs" width="40" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
          <rect x="2" y="2" width="15" height="11" rx="1" className={css.cRoofs} /><rect x="20" y="2" width="9" height="11" rx="1" className={css.cRoofsDark} /><rect x="31" y="2" width="7" height="6" rx="1" className={css.cRoofs} />
          <rect x="2" y="17" width="8" height="15" rx="1" className={css.cRoofsDark} /><rect x="13" y="17" width="16" height="7" rx="1" className={css.cRoofs} /><rect x="13" y="26" width="10" height="6" rx="1" className={css.cRoofs} /><rect x="31" y="12" width="7" height="20" rx="1" className={css.cRoofsDark} />
        </pattern>
      </defs>
      <rect x={pg.x0} y={pg.z0 * 0.82} width={pg.x1 - pg.x0} height={(pg.z1 - pg.z0) * 0.82} rx={18} className={css.cCity} />
      <rect x={pg.x0} y={pg.z0 * 0.82} width={pg.x1 - pg.x0} height={(pg.z1 - pg.z0) * 0.82} rx={18} fill="url(#lgCityRoofs)" />
      {c.parks.map(p => <g key={p.id}><polygon points={poly(circle(p, p.r))} className={css.cPark} />{circle(p, p.r * 0.55, 7).map((t, i) => <circle key={i} cx={project(t.x, t.z, 1.6).x} cy={project(t.x, t.z, 1.6).y} r={2.2} className={css.mTree} />)}</g>)}
      {c.hills.map(h => <g key={h.id}><polygon points={poly(circle(h, h.r))} className={css.cHillFoot} /><polygon points={poly(circle({x: h.x - h.r * 0.08, z: h.z - h.r * 0.12}, h.r * 0.66), h.r * 0.18)} className={css.cHillMid} /><polygon points={poly(circle({x: h.x - h.r * 0.14, z: h.z - h.r * 0.2}, h.r * 0.3), h.r * 0.34)} className={css.cHillTop} /></g>)}
    </g>
  )
})

/** the water: the sea past its shore (a strip of beach, a line of foam), the rivers, the piers and the ships at them */
export const CityWater = memo(function CityWater({a}: {a: Atlas}) {
  const c = a.city; if (!c) return null
  const pg = rectPts({x0: a.page.x0 + 4, x1: a.page.x1 - 4, z0: a.page.z0 + 4, z1: a.page.z1 - 4}), o = c.anchor
  const sea = c.sea, nrm = sea ? sea.n : null
  return (
    <g>
      {sea && nrm && <g>
        <polygon points={poly(clip(clip(pg, o, nrm, sea.d - 5), o, {x: -nrm.x, z: -nrm.z}, -sea.d - 0.5))} className={css.cBeach} />
        <polygon points={poly(clip(pg, o, nrm, sea.d))} className={css.cSea} />
        <polygon points={poly(clip(pg, o, nrm, sea.d + 26))} className={css.cSeaDeep} />
        {[3, 9, 16].map((k, i) => { const p0 = {x: o.x + nrm.x * (sea.d + k), z: o.z + nrm.z * (sea.d + k)}, t = {x: -nrm.z, z: nrm.x}; return <line key={i} x1={project(p0.x - t.x * 900, p0.z - t.z * 900).x} y1={project(p0.x - t.x * 900, p0.z - t.z * 900).y} x2={project(p0.x + t.x * 900, p0.z + t.z * 900).x} y2={project(p0.x + t.x * 900, p0.z + t.z * 900).y} className={css.cFoam} data-k={i} /> })}
        <line x1={project(o.x + nrm.x * sea.d - nrm.z * 900, o.z + nrm.z * sea.d + nrm.x * 900).x} y1={project(o.x + nrm.x * sea.d - nrm.z * 900, o.z + nrm.z * sea.d + nrm.x * 900).y} x2={project(o.x + nrm.x * sea.d + nrm.z * 900, o.z + nrm.z * sea.d - nrm.x * 900).x} y2={project(o.x + nrm.x * sea.d + nrm.z * 900, o.z + nrm.z * sea.d - nrm.x * 900).y} className={css.cShore} />
      </g>}
      {c.rivers.map(r => { const t = {x: -r.dir.z, z: r.dir.x}, L = 1400, q = (s: number, k: number) => ({x: r.p.x + r.dir.x * s + t.x * k, z: r.p.z + r.dir.z * s + t.z * k})
        const band = [q(-L, -r.w / 2), q(L, -r.w / 2), q(L, r.w / 2), q(-L, r.w / 2)]
        return <g key={r.id}><polygon points={poly(band)} className={css.cRiver} /><polyline points={poly([q(-L, 0), q(L, 0)])} className={css.cRiverLine} /></g> })}
      {c.ports.map(pt => { const n = pt.n, t = {x: -n.z, z: n.x}, at = (s: number, k: number, h = 0) => P(pt.x + n.x * s + t.x * k, pt.z + n.z * s + t.z * k, h)
        return <g key={pt.id}>
          <polygon points={[at(-2, -3), at(24, -3), at(24, 3), at(-2, 3)].join(' ')} className={css.cPier} />
          <polygon points={[at(-2, 14), at(16, 14), at(16, 19), at(-2, 19)].join(' ')} className={css.cPier} />
          {[[10, -8], [14, 9]].map(([s, k], i) => <polygon key={i} points={[at(s! - 6, k! - 1.6, 0), at(s! + 6, k! - 1.6, 0), at(s! + 7.5, k!, 0), at(s! + 6, k! + 1.6, 0), at(s! - 6, k! + 1.6, 0)].join(' ')} className={css.cShip} />)}
        </g> })}
    </g>
  )
})

/** a landmark standing at its place, in ink; the one the story points at carries a ring at its foot */
export function CityLandmark({l, beat}: {l: FrameLandmark; beat?: boolean}) {
  const d = drawing(l.glyph, l.state); if (!d) return null
  const s = l.s
  return (
    <g className={css.cInk} data-beat={beat || undefined}>
      <ellipse cx={project(l.x + 2, l.z).x} cy={project(l.x + 2, l.z).y} rx={d.w * s * 0.9 + 2} ry={(d.w * s * 0.9 + 2) * 0.28} className={beat ? css.cBeatFoot : css.mShadow} />
      {d.parts.map((p, i) => <polygon key={i} points={p.pts.map(([x, y]) => P(l.x + x * s, l.z, y * s)).join(' ')} className={TONE[p.tone]} />)}
    </g>
  )
}

/** the drawing alone, for a place card (`MapScreen` PlaceArt) */
export function LandmarkArt({l}: {l: Pick<FrameLandmark, 'glyph' | 'state'>}) {
  const d = drawing(l.glyph, l.state); if (!d) return null
  const k = Math.min(100 / (d.w * 2 + 8), 52 / (d.h + 4))
  return <g transform={`translate(60 ${58}) scale(${k} ${-k})`} className={css.cInk}><LandmarkParts parts={d.parts} /></g>
}
export const LandmarkParts = ({parts}: {parts: NonNullable<ReturnType<typeof drawing>>['parts']}) => <>{parts.map((p, i) => <polygon key={i} points={p.pts.map(([x, y]) => `${x},${y}`).join(' ')} className={TONE[p.tone]} />)}</>

export type {CityFrame}
